"use strict";
// Fotosafari: mysz celuje aparatem, spacja robi zdjęcie.

// ===== Ustawienia rozgrywki =====
const ORDERS_PER_ROUND = 5;
const PHOTOS_PER_ORDER = 3;
// count: ile zwierzaków naraz, life: jak długo wyglądają zza krzaka (s),
// frame: wielkość kadru względem krzaka, walk: czy chodzą na boki, wanted: czy szukamy konkretnego
const LEVELS = {
  1: { count: 2, life: 7,   frame: 1.35, walk: 0,   wanted: false },
  2: { count: 3, life: 5.5, frame: 1.15, walk: 0,   wanted: true },
  3: { count: 4, life: 4.5, frame: 1,    walk: 0.7, wanted: true }
};
const TIME_PER_ORDER = { 1: 24, 2: 30, 3: 28 };
const BIRD_SPEED = { 1: 0.12, 2: 0.16, 3: 0.2 };   // szerokości ekranu na sekundę
const RELOAD_SEC = 0.45;
const NEXT_ORDER_SEC = 1.5;
const KEY_SPEED = 420;                    // px/s, celowanie strzałkami

const { pic, draw, el, tone, sounds, react, setBar, random, pick } = GameKit;
const $ = (id) => document.getElementById(id);
const canvas = $("canvas"), ctx = canvas.getContext("2d");
const tipEl = $("tip"), timeBar = $("timeBar"), orderEl = $("order"), photosEl = $("photos");
const animalPics = ANIMALS.map((a) => pic(a)), bushPic = pic(BUSH), birdPic = pic(BIRD);

const kit = GameKit.create({
  id: "aim",
  title: "Fotosafari",
  intro: "Wyceluj aparatem w zwierzaka i zrób zdjęcie spacją.",
  levels: ["Każdy zwierzak", "Szukam jednego", "Szybkie zwierzaki"],
  options: [
    { key: "bird", label: "Ptak wchodzi w kadr" },
    { key: "timer", label: "Na czas" }
  ],
  roundSize: ORDERS_PER_ROUND,
  onStart: () => { results = []; animals = []; nextOrder(); },
  onTick: (dt) => update(dt),
  onPause: () => keys.clear()
});
const { settings } = kit;

// ===== Stan =====
let results = [], animals = [], photos = [], wanted = null;
let bird = null, timeLeft = 0, reload = 0, wait = 0, clock = 0;
let tipText = "", tipTime = 0;
const view = { w: 0, h: 0 };
const aim = { x: 0, y: 0 };
const keys = new Set();

// ===== Krzaki =====
let spots = [], unit = 100;               // unit: szerokość krzaka w px
function placeBushes() {
  const { w, h } = view, wide = w > h;
  const rows = wide ? [3, 4, 3] : [2, 2, 2, 2];
  unit = Math.min(w / (Math.max(...rows) + 0.9), h / (rows.length * 1.05 + 0.6));
  spots = rows.flatMap((n, r) => Array.from({ length: n }, (_, i) => ({
    row: r,
    x: w * (i + 0.5 + (wide ? 0 : r % 2 ? 0.12 : -0.12)) / n,
    y: h - unit * 0.42 - (rows.length - 1 - r) * (h - unit * 1.75) / (rows.length - 1)
  })));
}

// ===== Zlecenia i zwierzaki =====
function nextOrder() {
  photos = []; wait = 0;
  wanted = LEVELS[settings.level].wanted ? pick(ANIMALS.filter((a) => a !== wanted)) : null;
  timeLeft = TIME_PER_ORDER[settings.level];
  timeBar.hidden = !settings.timer;
  bird = settings.bird ? bird || { x: -0.2, dir: 1, phase: 0 } : null;
  orderEl.replaceChildren(el("span", "", wanted ? "Szukam:" : "Zrób 3 zdjęcia"), ...(wanted ? [pic(wanted)] : []));
  drawAlbum();
  kit.setStars(results);
  kit.say(wanted ? `Szukamy: znajdź ${wanted.name} i zrób trzy zdjęcia.` : "Zrób trzy zdjęcia zwierzaków.");
}
function drawAlbum() {
  photosEl.replaceChildren(...Array.from({ length: PHOTOS_PER_ORDER }, (_, i) => {
    const photo = el("div", "photo" + (photos[i] ? "" : " is-empty")), inside = el("div", "photo__view");
    if (photos[i]) inside.append(pic(photos[i]));
    photo.append(inside);
    return photo;
  }));
}
function addAnimal() {
  const free = spots.map((_, i) => i).filter((i) => !animals.some((a) => a.spot === i));
  if (!free.length) return;
  // szukany zwierzak zawsze jest gdzieś na łące
  const needWanted = wanted && !animals.some((a) => ANIMALS[a.kind] === wanted && a.age < a.life - 1.5);
  const kind = needWanted ? ANIMALS.indexOf(wanted) : random(ANIMALS.length);
  animals.push({ kind, spot: pick(free), age: 0, life: LEVELS[settings.level].life * (0.85 + Math.random() * 0.3), phase: Math.random() * 6 });
}
function placeOf(a) {                     // out: 0 schowany, 1 cały nad krzakiem
  const out = Math.min(1, a.age / 0.35, Math.max(0, a.life - a.age) / 0.35), s = spots[a.spot];
  return { x: s.x + Math.sin(a.age * 1.8 + a.phase) * unit * 0.45 * LEVELS[settings.level].walk, y: s.y - unit * 0.52 * out, out, row: s.row };
}
const birdPlace = () => ({ x: bird.x * view.w, y: view.h * (0.42 + 0.3 * Math.sin(bird.phase)) });
const frameSize = () => unit * LEVELS[settings.level].frame;

// ===== Zdjęcie =====
function tip(text) { tipText = text; tipTime = 1.4; }
function snap() {
  if (!kit.running || kit.paused || wait || reload > 0) return;
  reload = RELOAD_SEC;
  tone(1500, 0, 0.03, "square", 0.05); tone(900, 0.06, 0.04, "square", 0.05);
  const size = frameSize();
  if (bird) {
    const b = birdPlace();
    if (Math.abs(b.x - aim.x) < size * 0.55 && Math.abs(b.y - aim.y) < size * 0.5) { sounds.no(); tip("Ptak zasłonił!"); return; }
  }
  const inFrame = animals.map((a) => ({ a, p: placeOf(a) }))
    .filter(({ a, p }) => p.out > 0.5 && !a.shot && Math.hypot(p.x - aim.x, p.y - aim.y) < size * 0.45)
    .sort((m, n) => (ANIMALS[n.a.kind] === wanted) - (ANIMALS[m.a.kind] === wanted) || Math.hypot(m.p.x - aim.x, m.p.y - aim.y) - Math.hypot(n.p.x - aim.x, n.p.y - aim.y));
  if (!inFrame.length) { tip("Nikogo w kadrze"); return; }
  const { a } = inFrame[0], animal = ANIMALS[a.kind];
  if (wanted && animal !== wanted) { sounds.no(); react(orderEl, "is-no"); tip("Szukamy kogoś innego"); return; }
  a.shot = true;
  a.life = Math.min(a.life, a.age + 0.7);  // zadowolony zwierzak się chowa
  photos.push(animal);
  sounds.star();
  drawAlbum();
  react(photosEl.children[photos.length - 1], "is-yes");
  if (photos.length === PHOTOS_PER_ORDER) finishOrder(true);
}
function finishOrder(done) {
  results.push(done);
  if (done) { kit.addWin(); sounds.happy(); } else { sounds.bye(); tip("Czas minął"); }
  kit.setStars(results);
  wait = NEXT_ORDER_SEC;
}
function endRound() {
  const won = results.filter(Boolean).length;
  kit.finish(won === ORDERS_PER_ROUND ? "Album pełny!" : "Koniec spaceru",
    `Gotowe strony albumu: ${won} z ${ORDERS_PER_ROUND}. Razem od początku: ${kit.total}.`);
}

// ===== Sterowanie =====
function aimAt(e) {
  const r = canvas.getBoundingClientRect();
  aim.x = e.clientX - r.left; aim.y = e.clientY - r.top;
}
canvas.addEventListener("pointermove", aimAt);
canvas.addEventListener("pointerdown", (e) => {
  aimAt(e);
  if (kit.running && !kit.paused && e.pointerType === "mouse") tip("Zdjęcie robi spacja");
});
$("snapBtn").addEventListener("pointerdown", (e) => { e.preventDefault(); snap(); });
window.addEventListener("keydown", (e) => {
  if (!kit.running || kit.paused) return;
  if (e.code === "Space") { e.preventDefault(); if (!e.repeat) snap(); }
  if (e.key.startsWith("Arrow")) { e.preventDefault(); keys.add(e.key); }
});
window.addEventListener("keyup", (e) => keys.delete(e.key));
window.addEventListener("blur", () => keys.clear());

// ===== Zegar gry =====
function update(dt) {
  clock += dt;
  reload = Math.max(0, reload - dt);
  tipTime = Math.max(0, tipTime - dt);
  aim.x = Math.max(0, Math.min(view.w, aim.x + (keys.has("ArrowRight") - keys.has("ArrowLeft")) * KEY_SPEED * dt));
  aim.y = Math.max(0, Math.min(view.h, aim.y + (keys.has("ArrowDown") - keys.has("ArrowUp")) * KEY_SPEED * dt));
  for (const a of animals) a.age += dt;
  animals = animals.filter((a) => a.age < a.life);
  if (wait > 0) {
    wait -= dt;
    if (wait <= 0) { wait = 0; if (results.length < ORDERS_PER_ROUND) nextOrder(); else endRound(); }
  } else {
    if (animals.length < LEVELS[settings.level].count) addAnimal();
    if (settings.timer) {
      timeLeft -= dt;
      const part = timeLeft / TIME_PER_ORDER[settings.level];
      setBar(timeBar, part, part < 0.25);
      if (timeLeft <= 0) finishOrder(false);
    }
  }
  if (bird) {
    bird.x += bird.dir * BIRD_SPEED[settings.level] * dt; bird.phase += dt * 0.7;
    if (bird.x > 1.2) bird.dir = -1; else if (bird.x < -0.2) bird.dir = 1;
  }
  render();
}

// ===== Rysowanie =====
function render() {
  const { w, h } = view;
  ctx.fillStyle = "#a9ddf0"; ctx.fillRect(0, 0, w, h);
  const horizon = h * 0.2;
  ctx.fillStyle = "#86b9a0";               // dalekie wzgórza
  ctx.beginPath(); ctx.ellipse(w * 0.25, horizon + h * 0.06, w * 0.38, h * 0.16, 0, 0, 7); ctx.ellipse(w * 0.8, horizon + h * 0.06, w * 0.42, h * 0.2, 0, 0, 7); ctx.fill();
  ["#a7d489", "#98c978", "#89bd69"].forEach((color, i) => {
    ctx.fillStyle = color; ctx.fillRect(0, horizon + (h - horizon) * [0, 0.3, 0.64][i], w, h);
  });
  const rows = spots.length ? spots[spots.length - 1].row + 1 : 0;
  for (let r = 0; r < rows; r++) {         // od najdalszych krzaków do najbliższych
    for (const a of animals) {
      const p = placeOf(a);
      if (p.row === r) draw(ctx, animalPics[a.kind], p.x, p.y, unit * 0.62);
    }
    for (const s of spots) if (s.row === r) draw(ctx, bushPic, s.x, s.y, unit);
  }
  if (bird) {
    const b = birdPlace();
    ctx.save(); ctx.translate(b.x, b.y); ctx.scale(bird.dir, 1 + 0.08 * Math.sin(clock * 12));
    draw(ctx, birdPic, 0, 0, unit * 0.7);
    ctx.restore();
  }
  if (kit.running) drawFrame();
  const text = tipTime > 0 ? tipText : "";
  if (tipEl.textContent !== text) tipEl.textContent = text;
  tipEl.hidden = !text;
}
function drawFrame() {                     // kadr aparatu: narożniki i krzyżyk
  const s = frameSize() / 2, c = s * 0.42;
  if (reload > RELOAD_SEC - 0.12) { ctx.fillStyle = "rgba(255,255,255,.75)"; ctx.fillRect(aim.x - s, aim.y - s, s * 2, s * 2); }
  for (const [color, width] of [["#06182e", 13], ["#ffffff", 6]]) {
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = ctx.lineJoin = "round";
    ctx.beginPath();
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      ctx.moveTo(aim.x + x * s, aim.y + y * (s - c)); ctx.lineTo(aim.x + x * s, aim.y + y * s); ctx.lineTo(aim.x + x * (s - c), aim.y + y * s);
    }
    ctx.moveTo(aim.x - 10, aim.y); ctx.lineTo(aim.x + 10, aim.y); ctx.moveTo(aim.x, aim.y - 10); ctx.lineTo(aim.x, aim.y + 10);
    ctx.stroke();
  }
}
function resize() {
  const old = { ...view };
  Object.assign(view, GameKit.fitCanvas(canvas));
  aim.x = old.w ? aim.x * view.w / old.w : view.w / 2;
  aim.y = old.h ? aim.y * view.h / old.h : view.h / 2;
  const count = spots.length;
  placeBushes();
  if (spots.length !== count) animals = [];
  render();
}
window.addEventListener("resize", resize);
drawAlbum();
orderEl.append(el("span", "", "Album"));
resize();
bushPic.addEventListener("load", () => { if (!kit.running) render(); });
