"use strict";
// Naleśnikarnia: przeciąganie myszą lub palcem. Grafiki są opisane w graphics.js.

// ===== Ustawienia rozgrywki =====
const CUSTOMERS_PER_ROUND = 5;
const COOK_SEC = 4;                       // surowy -> złoty
const SMOKE_SEC = 9;                      // złoty -> dymi (tylko z włączonym przypalaniem)
const BURN_SEC = 15;                      // złoty -> przypalony
const PATIENCE_SEC = { 1: 60, 2: 75, 3: 90 };
const DROP_MARGIN = 45;                   // o ile px obok celu można upuścić
const CLICK_DISTANCE = 8;                 // mniejszy ruch to kliknięcie, nie przeciąganie
const HINT_AFTER_SEC = 7;
const NEXT_CUSTOMER_SEC = 1.9;            // przerwa, zanim na wolne miejsce przyjdzie następny
// Opcja "kilku klientów naraz"
const CROWD_SEATS = { 1: 2, 2: 3, 3: 3 };
const CROWD_ARRIVAL_SEC = 2.5;            // na początku rundy przychodzą po kolei
const CROWD_PATIENCE = 1.7;               // mnożnik cierpliwości, bo czekają w kolejce
// Miejsca dodatków na naleśniku, w % talerza
const TOPPING_SPOTS = [[50, 32], [35, 58], [65, 58], [32, 38], [68, 38], [50, 72]];

const $ = (id) => document.getElementById(id);
const guestsEl = $("guests");
const plateEl = $("plate"), panEl = $("pan"), shelfEl = $("shelf"), overlayEl = $("overlay");
const cookBar = $("cookBar"), mainBtn = $("mainBtn"), secondBtn = $("secondBtn");

// ===== Zapis =====
// Ustawienia i licznik trzymamy też w pamięci, żeby gra działała bez localStorage.
const saved = GameProgress.load().games.pancakes;
const settings = {
  level: [1, 2, 3].includes(saved.level) ? saved.level : 1,
  timer: saved.timer === true,
  burn: saved.burn === true,
  crowd: saved.crowd === true
};
let servedTotal = saved.best || 0;

function saveProgress() {
  const progress = GameProgress.load();
  servedTotal = Math.max(servedTotal, progress.games.pancakes.best || 0);
  progress.games.pancakes = { ...progress.games.pancakes, ...settings, best: servedTotal };
  try { GameProgress.save(progress); } catch { /* bez zapisu gra działa dalej */ }
}

// ===== Obrazki =====
function makePic(item, className) {
  const img = document.createElement("img");
  img.className = "pic" + (className ? " " + className : "");
  img.alt = "";
  img.draggable = false;
  img.onerror = () => {                   // brak pliku: pokaż emoji
    img.onerror = null;
    img.src = "data:image/svg+xml," + encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text x="50" y="54" font-size="76" text-anchor="middle" dominant-baseline="middle">${item.emoji}</text></svg>`);
  };
  img.src = item.file;
  return img;
}
// Wczytaj wszystko z góry, żeby nic nie mrugało w trakcie gry
const preloaded = [...CUSTOMERS, ...TOPPINGS, ...Object.values(KITCHEN)].map((item) => makePic(item));

// ===== Dźwięk =====
let audio = null, soundOn = true;
function tone(freq, start, dur, type = "sine", volume = 0.08) {
  if (!soundOn) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === "suspended") audio.resume();
    const t = audio.currentTime + start, osc = audio.createOscillator(), gain = audio.createGain();
    osc.type = type; osc.frequency.value = freq;
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain).connect(audio.destination);
    osc.start(t); osc.stop(t + dur);
  } catch { /* gra bez dźwięku */ }
}
const sounds = {
  pick: () => tone(520, 0, 0.08),
  drop: () => { tone(420, 0, 0.09); tone(640, 0.06, 0.12); },
  no: () => tone(190, 0, 0.18, "triangle", 0.12),
  ready: () => { tone(880, 0, 0.15); tone(1175, 0.12, 0.25); },
  smoke: () => { tone(300, 0, 0.12, "square", 0.04); tone(300, 0.2, 0.12, "square", 0.04); },
  happy: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.1, 0.22)),
  bye: () => { tone(440, 0, 0.2); tone(349, 0.18, 0.3); }
};

// ===== Stan gry =====
let running = false, paused = false;      // running: trwa runda
let arrived = 0, results = [];            // ilu przyszło; kto dostał naleśnik (true) lub wyszedł (false)
let seats = [];                           // miejsca dla klientów, patrz makeSeat()
let plate = { cake: false, toppings: [] };
let pan = { state: null, time: 0 };       // null | raw | golden | burnt
let idle = 0, smoked = false;

function random(n) { return Math.floor(Math.random() * n); }
function shuffled(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = random(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
function makeOrder(level) {
  const mix = shuffled(TOPPINGS);
  if (level === 1) return [{ item: mix[0], count: 1 }];
  if (level === 2) return mix.slice(0, 2 + random(2)).map((item) => ({ item, count: 1 }));
  // poziom 3: razem najwyżej 6 sztuk, tyle jest miejsc na naleśniku
  return [{ item: mix[0], count: 2 + random(3) }, { item: mix[1], count: 1 + random(2) }];
}
const placed = (item) => plate.toppings.filter((t) => t === item).length;
const waiting = () => seats.filter((s) => s.order);
const missing = (order) => order.filter((n) => placed(n.item) < n.count);
// Czy to, co leży na talerzu, pasuje do zamówienia (może być jeszcze niepełne)
const fits = (order, toppings = plate.toppings) => toppings.every((t) => {
  const need = order.find((n) => n.item === t);
  return need && toppings.filter((x) => x === t).length <= need.count;
});
const isReady = (order) => plate.cake && fits(order) && missing(order).length === 0;

// ===== Rysowanie =====
function react(el, name) {                // jednorazowa animacja
  el.classList.remove("is-no", "is-yes");
  void el.offsetWidth;
  el.classList.add(name);
  setTimeout(() => el.classList.remove(name), 550);
}
function say(text) { $("live").textContent = text; }

function drawStars() {
  $("stars").replaceChildren(...Array.from({ length: CUSTOMERS_PER_ROUND }, (_, i) => {
    const s = document.createElement("span");
    s.textContent = "★";
    s.className = results[i] ? "is-served" : i === results.length && running ? "is-now" : "";
    return s;
  }));
}
function makeNeed(item, done, count) {
  const el = document.createElement("span");
  el.className = "need" + (settings.level === 3 ? " need--row" : "") + (done ? " is-done" : "");
  if (count) {
    const number = document.createElement("span");
    number.className = "need__count";
    number.textContent = count;
    el.append(number);
  }
  el.append(makePic(item));
  return el;
}
// Naleśnik i dodatki. Odhaczamy tylko tam, gdzie talerz pasuje do zamówienia.
function drawOrders() {
  for (const s of waiting()) {
    const match = fits(s.order);
    s.bubble.replaceChildren(
      makeNeed(KITCHEN.pancake, plate.cake && match),
      ...s.order.map((n) => makeNeed(n.item, match && placed(n.item) >= n.count, settings.level === 3 ? n.count : 0)));
    s.bubble.classList.toggle("is-ready", isReady(s.order));
  }
}
function drawPlate() {
  const parts = [makePic(KITCHEN.plate)];
  if (plate.cake) parts.push(wrap(KITCHEN.pancake, "plate__cake"));
  plate.toppings.forEach((item, i) => {
    const el = wrap(item, "plate__topping");
    [el.style.left, el.style.top] = TOPPING_SPOTS[i].map((v) => v + "%");
    parts.push(el);
  });
  plateEl.replaceChildren(...parts);
}
function wrap(item, className) {
  const el = document.createElement("span");
  el.className = className;
  el.append(makePic(item));
  return el;
}
function panItem() {
  return { raw: KITCHEN.pancakeRaw, golden: KITCHEN.pancake, burnt: KITCHEN.pancakeBurnt }[pan.state];
}
function drawPan() {
  const parts = [makePic(KITCHEN.pan)];
  if (pan.state) parts.push(wrap(panItem(), "pan__cake"));
  panEl.replaceChildren(...parts);
}
function setBar(bar, part, warn) {
  bar.firstElementChild.style.transform = `scaleX(${Math.max(0, Math.min(1, part))})`;
  bar.classList.toggle("is-warn", warn);
}

// ===== Półka =====
function makeShelfItem(item, kind) {
  const el = document.createElement("button");
  el.type = "button";
  el.className = "slot " + kind;
  el.setAttribute("aria-label", item.name);
  el.append(makePic(item));
  el.dataset.kind = kind;
  return el;
}
const batterEl = makeShelfItem(KITCHEN.batter, "batter");
const trashEl = makeShelfItem(KITCHEN.trash, "trash");
const toppingEls = new Map(TOPPINGS.map((item) => [makeShelfItem(item, "topping"), item]));
shelfEl.append(batterEl, ...toppingEls.keys(), trashEl);

// ===== Miejsca dla klientów =====
function makeSeat() {
  const root = document.createElement("div");
  root.className = "guest";
  const customerEl = document.createElement("button");
  customerEl.type = "button";
  customerEl.className = "slot customer";
  const pic = document.createElement("span");
  pic.className = "customer__pic";
  const bar = document.createElement("span");
  bar.className = "bar";
  bar.append(document.createElement("span"));
  bar.firstElementChild.className = "bar__fill";
  bar.hidden = !settings.timer;
  customerEl.append(pic, bar);
  const bubble = document.createElement("div");
  bubble.className = "bubble";
  root.append(customerEl, bubble);
  // order === null: nikt nie czeka. wait: za ile sekund ktoś przyjdzie na to miejsce
  return { root, customerEl, pic, bar, bubble, customer: null, order: null, patience: 0, wait: 0 };
}
function setSeats(count) {
  seats = Array.from({ length: count }, makeSeat);
  guestsEl.replaceChildren(...seats.map((s) => s.root));
  document.body.classList.toggle("is-crowd", count > 1);
}
const patienceTime = () => PATIENCE_SEC[settings.level] * (settings.crowd ? CROWD_PATIENCE : 1);

// ===== Co skąd i dokąd =====
const TARGETS = { batter: panEl, cake: plateEl, burnt: trashEl, topping: plateEl };
function targetsOf(kind) {                // talerz można podać każdemu, kto czeka
  return kind === "plate" ? waiting().map((s) => s.customerEl) : [TARGETS[kind]];
}

function sourceAt(el) {                   // co można podnieść z tego miejsca
  if (el === batterEl) return { kind: "batter", item: KITCHEN.batter };
  if (toppingEls.has(el)) return { kind: "topping", item: toppingEls.get(el) };
  if (el === panEl && pan.state === "golden") return { kind: "cake", item: KITCHEN.pancake };
  if (el === panEl && pan.state === "burnt") return { kind: "burnt", item: KITCHEN.pancakeBurnt };
  if (el === plateEl && plate.cake) return { kind: "plate", item: null };
  return null;
}

// Zwraca true, gdy upuszczenie się udało
function drop(source, target) {
  const { kind, item } = source;
  if (kind === "batter") {
    if (pan.state) return refuse(panEl);
    pan = { state: "raw", time: 0 };
    drawPan();
  } else if (kind === "cake") {
    if (plate.cake) return refuse(plateEl);
    plate.cake = true;
    emptyPan(); drawPlate(); drawOrders();
  } else if (kind === "burnt") {
    emptyPan();
  } else if (kind === "topping") {
    if (!plate.cake) return refuse(pan.state ? panEl : batterEl);   // najpierw naleśnik
    const next = [...plate.toppings, item];
    if (!waiting().some((s) => fits(s.order, next))) {              // nikt takiego nie zamówił
      waiting().forEach((s) => react(s.customerEl, "is-no"));
      return refuse(plateEl);
    }
    plate.toppings = next;
    drawPlate(); drawOrders();
  } else if (kind === "plate") {
    const seat = waiting().find((s) => s.customerEl === target);
    if (!seat) return false;
    if (!isReady(seat.order)) { react(seat.customerEl, "is-no"); return refuse(seat.bubble); }
    serve(seat);
    return true;
  }
  sounds.drop();
  react(TARGETS[kind], "is-yes");
  return true;
}
function refuse(el) { sounds.no(); react(el, "is-no"); return false; }
function emptyPan() { pan = { state: null, time: 0 }; smoked = false; drawPan(); }

// ===== Sterowanie: przeciąganie albo klik + klik =====
let drag = null, selected = null;

function highlight(source, on) {
  document.querySelectorAll(".is-target").forEach((el) => el.classList.remove("is-target"));
  if (on) targetsOf(source.kind).forEach((el) => el.classList.add("is-target"));
}
// Dymek należy do klienta, więc kliknięcie i upuszczenie na dymek też się liczy
function slotAt(node) {
  const seat = seats.find((s) => s.bubble.contains(node));
  return seat ? seat.customerEl : node.closest(".slot");
}
function clearSelection() {
  if (!selected) return;
  selected.el.classList.remove("is-selected");
  highlight(selected, false);
  selected = null;
}
function select(source) {
  clearSelection();
  selected = source;
  source.el.classList.add("is-selected");
  highlight(source, true);
}
function cancelInput() {
  clearSelection();
  if (drag) { endDrag(); }
}
function endDrag() {
  drag.ghost.remove();
  drag.el.classList.remove("is-lifted");
  highlight(drag, false);
  drag = null;
}
function wake() { idle = 0; showHint(null); }

function pressEmpty(el) {                 // kliknięto miejsce, z którego nic nie da się wziąć
  if (el === panEl && pan.state === "raw") react(panEl, "is-no");
  clearSelection();
}

function makeGhost(source) {
  const from = source.kind === "cake" || source.kind === "burnt" ? panEl.querySelector(".pan__cake") : source.el;
  const r = from.getBoundingClientRect();
  const ghost = document.createElement("div");
  ghost.className = "ghost";
  ghost.style.width = r.width + "px"; ghost.style.height = r.height + "px";
  if (source.kind === "plate") ghost.append(...[...plateEl.children].map((c) => c.cloneNode(true)));
  else ghost.append(makePic(source.item));
  document.body.append(ghost);
  return { ghost, homeX: r.left, homeY: r.top, w: r.width, h: r.height };
}
function moveGhost(x, y) { drag.ghost.style.transform = `translate(${x}px, ${y}px)`; }

document.addEventListener("pointerdown", (e) => {
  if (!running || paused || drag || !e.isPrimary || e.button !== 0) return;
  const el = slotAt(e.target);
  if (!el) { clearSelection(); return; }
  wake();
  if (selected && targetsOf(selected.kind).includes(el)) {
    const s = selected; clearSelection(); drop(s, el);
    return;
  }
  const source = sourceAt(el);
  if (!source) { pressEmpty(el); return; }
  clearSelection();
  sounds.pick();
  drag = { ...source, el, pointerId: e.pointerId, startX: e.clientX, startY: e.clientY, moved: false, ...makeGhost({ ...source, el }) };
  moveGhost(drag.homeX, drag.homeY);
  el.classList.add("is-lifted");
  highlight(drag, true);
});

document.addEventListener("pointermove", (e) => {
  if (!drag || e.pointerId !== drag.pointerId) return;
  idle = 0;
  if (!drag.moved && Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) < CLICK_DISTANCE) return;
  drag.moved = true;
  moveGhost(e.clientX - drag.w / 2, e.clientY - drag.h / 2);
});

function distanceTo(el, x, y) {           // 0, gdy punkt leży na elemencie
  const r = el.getBoundingClientRect();
  return Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom));
}
function targetAt(kind, x, y) {           // najbliższy cel w zasięgu marginesu
  let best = null, bestDistance = DROP_MARGIN;
  for (const el of targetsOf(kind)) {
    const seat = seats.find((s) => s.customerEl === el);
    const d = Math.min(distanceTo(el, x, y), seat ? distanceTo(seat.bubble, x, y) : Infinity);
    if (d <= bestDistance) { best = el; bestDistance = d - 0.001; }
  }
  return best;
}
function flyBack(d) {
  d.ghost.classList.add("is-back");
  d.ghost.style.transform = `translate(${d.homeX}px, ${d.homeY}px)`;
  setTimeout(() => d.ghost.remove(), 260);
}

document.addEventListener("pointerup", (e) => {
  if (!drag || e.pointerId !== drag.pointerId) return;
  const d = drag;
  if (!d.moved) {                         // samo kliknięcie: wybierz i czekaj na cel
    endDrag();
    select({ kind: d.kind, item: d.item, el: d.el });
    return;
  }
  const target = targetAt(d.kind, e.clientX, e.clientY);
  d.el.classList.remove("is-lifted");
  highlight(d, false);
  drag = null;
  if (target && drop(d, target)) d.ghost.remove();
  else flyBack(d);
});
document.addEventListener("pointercancel", (e) => {
  if (drag && e.pointerId === drag.pointerId) endDrag();
});

// Klawiatura: Tab i Enter lub spacja (kliknięcie bez myszy ma detail === 0)
document.addEventListener("click", (e) => {
  if (e.detail !== 0 || !running || paused) return;
  const el = slotAt(e.target);
  if (!el) return;
  wake();
  if (selected && targetsOf(selected.kind).includes(el)) { const s = selected; clearSelection(); drop(s, el); return; }
  const source = sourceAt(el);
  if (source) { sounds.pick(); select({ ...source, el }); } else pressEmpty(el);
});
document.addEventListener("contextmenu", (e) => { if (e.target.closest(".slot")) e.preventDefault(); });

// ===== Podpowiedź po chwili bezczynności =====
function nextStep() {
  if (pan.state === "burnt") return panEl;
  if (!plate.cake) return pan.state === null ? batterEl : pan.state === "golden" ? panEl : null;
  // podpowiadaj temu, komu najmniej brakuje; przy remisie temu, kto czeka najdłużej
  const best = waiting().filter((s) => fits(s.order))
    .sort((a, b) => missing(a.order).length - missing(b.order).length || a.patience - b.patience)[0];
  if (!best) return null;
  const need = missing(best.order)[0];
  if (!need) return plateEl;
  for (const [el, item] of toppingEls) if (item === need.item) return el;
  return null;
}
let hinted = null;
function showHint(el) {
  if (el === hinted) return;
  if (hinted) hinted.classList.remove("is-hint");
  if (el) el.classList.add("is-hint");
  hinted = el;
}

// ===== Przebieg rundy =====
function startRound() {
  cancelInput();
  running = true; paused = false;
  arrived = 0; results = [];
  plate = { cake: false, toppings: [] };
  emptyPan(); drawPlate();
  trashEl.hidden = !settings.burn;
  overlayEl.hidden = true;
  saveProgress();
  setSeats(settings.crowd ? CROWD_SEATS[settings.level] : 1);
  seats.forEach((s, i) => { s.wait = i * CROWD_ARRIVAL_SEC; s.root.classList.add("is-empty"); });
  arrive(seats[0]);
}
function arrive(seat) {
  arrived++;
  const busy = seats.map((s) => s.customer);
  const free = CUSTOMERS.filter((c) => !busy.includes(c));
  seat.customer = (free.length ? free : CUSTOMERS)[random(free.length || CUSTOMERS.length)];
  seat.order = makeOrder(settings.level);
  seat.patience = patienceTime();
  seat.root.classList.remove("is-empty");
  seat.pic.replaceChildren(makePic(seat.customer));
  seat.customerEl.setAttribute("aria-label", "Klient: " + seat.customer.name);
  wake();
  drawOrders(); drawStars();
  react(seat.customerEl, "is-yes");
  say(seat.customer.name + " prosi o naleśnik. Dodatki: " + seat.order.map((n) => n.item.name + " " + n.count).join(", "));
}
function finishCustomer(seat, served, face) {
  // klient się zmienia, więc podświetlone cele i niesiony talerz tracą ważność
  if ((drag && drag.kind === "plate") || (selected && selected.kind === "plate")) cancelInput();
  showHint(null);
  results.push(served);
  seat.order = null;
  seat.wait = NEXT_CUSTOMER_SEC;
  const el = document.createElement("span");
  el.className = "bubble__happy"; el.textContent = face;
  seat.bubble.classList.remove("is-ready");
  seat.bubble.replaceChildren(el);
  drawOrders(); drawStars();
}
function serve(seat) {
  servedTotal++;
  saveProgress();
  sounds.happy();
  react(seat.customerEl, "is-yes");
  plate = { cake: false, toppings: [] };
  drawPlate();
  say("Pyszne! Dziękuję!");
  finishCustomer(seat, true, "😋");
}
function customerLeaves(seat) {
  sounds.bye();
  say(seat.customer.name + " nie może dłużej czekać.");
  finishCustomer(seat, false, "👋");
  // dodatki, których nikt inny nie chce, znikają; naleśnik zostaje dla następnego
  if (!waiting().some((s) => fits(s.order))) { plate.toppings = []; drawPlate(); drawOrders(); }
}
function tickSeats(dt) {
  for (const s of seats) {
    if (s.order) {
      if (!settings.timer) continue;
      s.patience -= dt;
      const part = s.patience / patienceTime();
      setBar(s.bar, part, part < 0.25);
      if (s.patience <= 0) customerLeaves(s);
    } else if (s.wait > 0) {
      s.wait -= dt;
      if (s.wait > 0) continue;
      if (arrived < CUSTOMERS_PER_ROUND) arrive(s);
      else s.root.classList.add("is-empty");
    }
  }
  if (results.length === CUSTOMERS_PER_ROUND && seats.every((s) => s.wait <= 0)) endRound();
}

// ===== Ekrany =====
function showOverlay({ title, text, main, onMain, second, onSecond, setup }) {
  $("ovTitle").textContent = title;
  $("ovText").textContent = text;
  $("setup").hidden = !setup;
  mainBtn.textContent = main; mainBtn.onclick = onMain;
  secondBtn.hidden = !second;
  if (second) { secondBtn.textContent = second; secondBtn.onclick = onSecond; }
  overlayEl.hidden = false;
  mainBtn.focus({ preventScroll: true });
}
function showStart() {
  cancelInput();
  running = false; paused = false;
  drawSettings();
  showOverlay({ title: "Naleśnikarnia", text: "Przeciągaj myszą i zrób naleśnik z obrazka.", main: "GRAJ", onMain: startRound, setup: true });
}
function endRound() {
  running = false;
  const served = results.filter(Boolean).length;
  drawStars();
  drawSettings();
  showOverlay({
    title: served === CUSTOMERS_PER_ROUND ? "Brawo!" : "Koniec zmiany!",
    text: `Najedzeni klienci: ${served} z ${CUSTOMERS_PER_ROUND}. Razem od początku: ${servedTotal}.`,
    main: "JESZCZE RAZ", onMain: startRound, setup: true
  });
}
function pause() {
  if (!running || paused) return;
  cancelInput();
  paused = true;
  showOverlay({
    title: "Pauza", text: "Naleśniki poczekają.",
    main: "DALEJ", onMain: () => { paused = false; overlayEl.hidden = true; },
    second: "Od nowa", onSecond: showStart
  });
}
function drawSettings() {
  for (const b of document.querySelectorAll("[data-level]")) b.setAttribute("aria-pressed", String(+b.dataset.level === settings.level));
  $("optTimer").checked = settings.timer;
  $("optBurn").checked = settings.burn;
  $("optCrowd").checked = settings.crowd;
}
$("levels").addEventListener("click", (e) => {
  const b = e.target.closest("[data-level]");
  if (b) { settings.level = +b.dataset.level; drawSettings(); }
});
$("optTimer").addEventListener("change", (e) => { settings.timer = e.target.checked; });
$("optBurn").addEventListener("change", (e) => { settings.burn = e.target.checked; });
$("optCrowd").addEventListener("change", (e) => { settings.crowd = e.target.checked; });
$("pauseBtn").addEventListener("click", pause);
$("soundBtn").addEventListener("click", (e) => {
  soundOn = !soundOn;
  e.currentTarget.textContent = soundOn ? "🔊" : "🔇";
  e.currentTarget.setAttribute("aria-pressed", String(soundOn));
});
document.addEventListener("visibilitychange", () => { if (document.hidden) pause(); });

// ===== Zegar gry =====
function tickPan(dt) {
  if (!pan.state || pan.state === "burnt" || (drag && drag.el === panEl)) return;
  pan.time += dt;
  if (pan.state === "raw" && pan.time >= COOK_SEC) {
    pan = { state: "golden", time: 0 };
    drawPan(); sounds.ready();
  } else if (pan.state === "golden" && settings.burn) {
    if (!smoked && pan.time >= SMOKE_SEC) { smoked = true; sounds.smoke(); }
    if (pan.time >= BURN_SEC) {
      if (selected && selected.el === panEl) clearSelection();
      pan = { state: "burnt", time: 0 };
      smoked = false;
      drawPan(); sounds.no();
    }
  }
}
function update(dt) {
  tickPan(dt);
  panEl.classList.toggle("is-smoking", smoked);
  if (pan.state === "raw") setBar(cookBar, pan.time / COOK_SEC, false);
  else if (pan.state === "golden") setBar(cookBar, settings.burn ? 1 - pan.time / BURN_SEC : 1, smoked);
  else setBar(cookBar, 0, false);
  tickSeats(dt);
  if (!running || waiting().length === 0) return;
  idle += dt;
  showHint(idle >= HINT_AFTER_SEC && !drag && !selected ? nextStep() : null);
}
let last = 0;
function loop(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (running && !paused) update(dt);
  requestAnimationFrame(loop);
}

setSeats(1);
seats[0].pic.append(makePic(CUSTOMERS[0]));
drawPlate(); drawPan(); drawStars();
trashEl.hidden = !settings.burn;
showStart();
requestAnimationFrame(loop);
