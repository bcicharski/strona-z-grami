"use strict";
// Wyścig: WSAD (albo strzałki) steruje, spacja skacze. Odległości w metrach:
// y rośnie w stronę mety, x = 0 to środek drogi.

// ===== Ustawienia rozgrywki =====
const RACES_PER_ROUND = 3;
const LEVELS = {
  1: { length: 320, max: 13, road: 10,  bend: 1.5, gap: 17, logEvery: 5 },
  2: { length: 480, max: 17, road: 9,   bend: 3,   gap: 15, logEvery: 4 },
  3: { length: 640, max: 21, road: 8.5, bend: 4.5, gap: 14, logEvery: 3 }
};
const CRUISE = 0.5;                       // bez gazu auto i tak jedzie, wolniej
const BRAKE = 0.2;
const GRASS = 0.4;                        // na trawie zwalnia do tej części prędkości
const STEER = 9;                          // m/s w bok
const JUMP_SEC = 0.75;
const HIT_SEC = 1.1;                      // tyle trwa zwolnienie po zderzeniu
const RIVAL_PACE = { 1: 0.7, 2: 0.76, 3: 0.82 };   // część prędkości maksymalnej
const TIME_PACE = { 1: 0.66, 2: 0.7, 3: 0.75 };    // średnia potrzebna, żeby zdążyć
const VIEW_M = 21;                        // tyle metrów widać na wysokość
const CAR_AT = 0.26;                      // auto stoi tak wysoko od dołu ekranu
const FINISH_SEC = 2.2;

const { pic, draw, tone, sounds, random } = GameKit;
const canvas = document.getElementById("canvas"), ctx = canvas.getContext("2d"), tip = document.getElementById("tip");
const pics = Object.fromEntries(Object.entries(PICS).map(([k, v]) => [k, pic(v)]));

const kit = GameKit.create({
  id: "race",
  title: "Wyścig",
  intro: "W: gaz, A i D: skręcanie, S: hamulec, spacja: skok przez kłodę.",
  levels: ["Spokojna droga", "Szybciej i kręto", "Rajd"],
  options: [
    { key: "rival", label: "Ścigam się z niebieskim autem" },
    { key: "timer", label: "Na czas" }
  ],
  roundSize: RACES_PER_ROUND,
  onStart: () => { results = []; coins = 0; nextRace(); },
  onTick: (dt) => update(dt),
  onPause: () => held.clear()
});
const { settings } = kit;

// ===== Stan =====
let results = [], coins = 0;
let level = LEVELS[1], bendSeed = 0;
let car, rival, things, trees, timeLeft = 0, timeMax = 1, countdown = 0, done = 0, clock = 0;

const roadCenter = (y) => level.bend * (Math.sin(y / 31 + bendSeed) + 0.6 * Math.sin(y / 17 + bendSeed * 2)) * Math.min(1, y / 40);

function nextRace() {
  level = LEVELS[settings.level];
  bendSeed = Math.random() * 6;
  car = { x: roadCenter(0) - (settings.rival ? 2 : 0), y: 0, speed: 0, jump: 0, hit: 0, tilt: 0 };
  rival = settings.rival ? { side: 2, y: 0, speed: 0, wait: 0 } : null;
  things = [];
  let row = 0;
  for (let y = 34; y < level.length - 15; y += level.gap) {
    row++;
    const half = level.road / 2 - 1.2, x = (Math.random() * 2 - 1) * half;
    if (row % level.logEvery === 0) {
      things.push({ kind: "log", x: 0, y });             // w poprzek całej drogi: trzeba skoczyć
      things.push({ kind: "coin", x: 0, y: y + 0.5, high: true });
    } else {
      things.push({ kind: random(3) ? "cone" : "puddle", x, y });
      // monety po drugiej stronie, żeby pokazywały bezpieczną drogę
      const side = x > 0 ? -half * 0.6 : half * 0.6;
      for (let i = 0; i < 3; i++) things.push({ kind: "coin", x: side, y: y - 2 + i * 2 });
    }
  }
  for (const t of things) t.x += roadCenter(t.y);
  trees = [];
  for (let y = -10; y < level.length + 30; y += 5) {
    const side = random(2) ? 1 : -1;
    trees.push({ x: roadCenter(y) + side * (level.road / 2 + 3 + Math.random() * 9), y, size: 3 + Math.random() * 1.6 });
  }
  timeMax = timeLeft = level.length / (level.max * TIME_PACE[settings.level]);
  countdown = 3; done = 0;
  kit.setStars(results);
}

// ===== Sterowanie =====
const held = new Set();
const KEYS = {
  KeyA: "left", ArrowLeft: "left", KeyD: "right", ArrowRight: "right",
  KeyW: "gas", ArrowUp: "gas", KeyS: "brake", ArrowDown: "brake", Space: "jump"
};
function press(action) {
  held.add(action);
  if (action === "jump" && car.jump <= 0 && countdown <= 0 && !done) {
    car.jump = JUMP_SEC;
    tone(320, 0, 0.12); tone(520, 0.08, 0.16);
  }
}
window.addEventListener("keydown", (e) => {
  const action = KEYS[e.code];
  if (!action || !kit.running || kit.paused) return;
  e.preventDefault();
  if (!e.repeat) press(action);
});
window.addEventListener("keyup", (e) => held.delete(KEYS[e.code]));
window.addEventListener("blur", () => held.clear());
for (const b of document.querySelectorAll("[data-hold]")) {
  b.addEventListener("pointerdown", (e) => { e.preventDefault(); if (kit.running && !kit.paused) press(b.dataset.hold); });
  for (const type of ["pointerup", "pointerleave", "pointercancel"]) b.addEventListener(type, () => held.delete(b.dataset.hold));
  b.addEventListener("contextmenu", (e) => e.preventDefault());
}

// ===== Zegar gry =====
function update(dt) {
  clock += dt;
  if (countdown > 0) {
    const before = Math.ceil(countdown);
    countdown -= dt;
    if (countdown <= 0) tone(880, 0, 0.3); else if (Math.ceil(countdown) !== before) tone(440, 0, 0.12);
    render();
    return;
  }
  if (done) {
    done -= dt;
    car.y += car.speed * dt;
    if (done <= 0) { done = 0; if (results.length < RACES_PER_ROUND) nextRace(); else endRound(); }
    render();
    return;
  }
  // Prędkość
  const grass = Math.abs(car.x - roadCenter(car.y)) > level.road / 2 && car.jump <= 0;
  car.hit = Math.max(0, car.hit - dt);
  let goal = held.has("brake") ? BRAKE : held.has("gas") ? 1 : CRUISE;
  if (grass) goal = Math.min(goal, GRASS);
  if (car.hit) goal = Math.min(goal, 0.25);
  const wanted = goal * level.max;
  car.speed += Math.max(-26 * dt, Math.min(11 * dt, wanted - car.speed));
  car.jump = Math.max(0, car.jump - dt);
  // Skręt
  const turn = (held.has("right") ? 1 : 0) - (held.has("left") ? 1 : 0);
  car.x += turn * STEER * dt * Math.min(1, 0.35 + car.speed / level.max);
  const edge = level.road / 2 + 3, center = roadCenter(car.y);
  car.x = Math.max(center - edge, Math.min(center + edge, car.x));
  car.tilt += (turn * 0.22 - car.tilt) * Math.min(1, dt * 10);
  car.y += car.speed * dt;

  hitThings();
  if (rival) moveRival(dt);
  if (settings.timer) timeLeft = Math.max(0, timeLeft - dt);
  if (car.y >= level.length) finishRace();
  render();
}
function hitThings() {
  for (const t of things) {
    if (t.gone || Math.abs(t.y - car.y) > 1.5) continue;
    const dx = Math.abs(t.x - car.x);
    if (t.kind === "coin") {
      if (dx < 1.5 && (!t.high || car.jump > 0)) { t.gone = true; coins++; tone(1050, 0, 0.09); tone(1400, 0.05, 0.12); }
    } else if (car.jump <= 0 && !car.hit && (t.kind === "log" ? dx < level.road / 2 + 0.4 : dx < 1.5 && Math.abs(t.y - car.y) < 1.2)) {
      t.gone = t.kind === "cone";
      t.passed = true;
      car.hit = HIT_SEC;
      if (t.kind === "log") { t.gone = true; }          // kłoda się odtacza, żeby nie blokować
      sounds.no();
    }
  }
}
function moveRival(dt) {
  // jedzie równo, z lekkim falowaniem, i zwalnia, gdy bardzo ucieknie
  let pace = RIVAL_PACE[settings.level] + 0.06 * Math.sin(clock * 0.8);
  if (rival.y - car.y > 18) pace *= 0.8;
  rival.speed += Math.max(-8 * dt, Math.min(8 * dt, pace * level.max - rival.speed));
  rival.y += rival.speed * dt;
}
function finishRace() {
  const first = !rival || rival.y < level.length, onTime = !settings.timer || timeLeft > 0;
  results.push(first && onTime);
  kit.addWin();
  kit.setStars(results);
  if (first && onTime) sounds.happy(); else sounds.ready();
  done = FINISH_SEC;
}
function endRound() {
  const won = results.filter(Boolean).length;
  kit.finish(won === RACES_PER_ROUND ? "Mistrz kierownicy!" : "Meta!",
    `Gwiazdki: ${won} z ${RACES_PER_ROUND}. Zebrane monety: ${coins}. Wyścigi od początku: ${kit.total}.`);
}

// ===== Rysowanie =====
let view = { w: 0, h: 0 };
function render() {
  const { w, h } = view, m = Math.min(h / VIEW_M, w / (level.road + 5));   // piksele na metr
  const camX = roadCenter(car.y + 4) * 0.8;
  const X = (x) => w / 2 + (x - camX) * m, Y = (y) => h * (1 - CAR_AT) - (y - car.y) * m;
  const bottom = car.y - h * CAR_AT / m - 3, topY = car.y + h * (1 - CAR_AT) / m + 3;

  ctx.fillStyle = "#6db35c"; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#64a854";                             // pasy skoszonej trawy pokazują prędkość
  for (let y = Math.floor(bottom / 8) * 8; y < topY; y += 8) ctx.fillRect(0, Y(y + 4), w, 4 * m);

  const strip = (half, color) => {
    ctx.fillStyle = color; ctx.beginPath();
    for (let y = bottom; y <= topY; y += 1) ctx.lineTo(X(roadCenter(y) - half), Y(y));
    for (let y = topY; y >= bottom; y -= 1) ctx.lineTo(X(roadCenter(y) + half), Y(y));
    ctx.fill();
  };
  strip(level.road / 2 + 0.45, "#ffffff");
  strip(level.road / 2, "#7d8794");
  ctx.strokeStyle = "#c22f1c"; ctx.lineWidth = 0.45 * m;  // krawężnik w biało-czerwone pasy
  for (const side of [-1, 1]) for (let y = Math.floor(bottom / 4) * 4; y < topY; y += 4) {
    ctx.beginPath();
    for (let i = 0; i <= 2; i += 0.5) ctx.lineTo(X(roadCenter(y + i) + side * (level.road / 2 + 0.22)), Y(y + i));
    ctx.stroke();
  }
  ctx.strokeStyle = "#e9eef3"; ctx.lineWidth = 0.22 * m;
  for (let y = Math.floor(bottom / 6) * 6; y < topY; y += 6) {
    ctx.beginPath(); ctx.moveTo(X(roadCenter(y)), Y(y)); ctx.lineTo(X(roadCenter(y + 2.6)), Y(y + 2.6)); ctx.stroke();
  }
  for (const line of [2, level.length]) {                // start i meta: szachownica
    if (line < bottom || line > topY) continue;
    const c = roadCenter(line), cell = level.road / 12;
    for (let i = 0; i < 12; i++) for (let j = 0; j < 2; j++) {
      ctx.fillStyle = (i + j) % 2 ? "#ffffff" : "#1c2430";
      ctx.fillRect(X(c - level.road / 2 + i * cell), Y(line + j * cell + cell), cell * m + 1, cell * m + 1);
    }
  }
  for (const t of things) {
    if (t.gone || t.y < bottom || t.y > topY) continue;
    if (t.kind === "log") for (let i = -1; i <= 1; i++) draw(ctx, pics.log, X(t.x + i * level.road / 3), Y(t.y), level.road / 3 * m * 1.08);
    else draw(ctx, pics[t.kind], X(t.x), Y(t.y) - (t.high ? 1.6 * m : 0), (t.kind === "coin" ? 1.3 : t.kind === "puddle" ? 3 : 2.1) * m);
  }
  if (rival) draw(ctx, pics.rival, X(roadCenter(rival.y) + rival.side), Y(rival.y), 3.3 * m);
  // Auto w skoku rośnie i zostawia cień na drodze
  const lift = car.jump > 0 ? Math.sin(Math.PI * (1 - car.jump / JUMP_SEC)) : 0;
  if (lift) { ctx.fillStyle = "rgba(20,30,40,.35)"; ctx.beginPath(); ctx.ellipse(X(car.x), Y(car.y) + 0.8 * m, 1.1 * m, 1.5 * m, 0, 0, 7); ctx.fill(); }
  const wobble = car.hit ? Math.sin(clock * 30) * 0.18 : 0;
  draw(ctx, pics.car, X(car.x), Y(car.y) - lift * 1.6 * m, 3.3 * m * (1 + lift * 0.3), undefined, car.tilt + wobble);
  for (const t of trees) if (t.y > bottom - 2 && t.y < topY + 2) draw(ctx, pics.tree, X(t.x), Y(t.y), t.size * m);

  drawProgress(w, h);
  if (settings.timer) drawTime(w);
  if (countdown > 0) bigText(String(Math.ceil(countdown)), w, h);
  else if (done) bigText(results[results.length - 1] ? "Meta!" : rival && rival.y >= level.length ? "Drugie miejsce" : "Meta! Za wolno", w, h);
  updateTip();
}
function bigText(text, w, h) {
  ctx.font = `700 ${Math.min(h * 0.24, w / text.length * 1.4)}px ${getComputedStyle(document.body).fontFamily}`;
  ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.lineJoin = "round";
  ctx.lineWidth = 14; ctx.strokeStyle = "#06182e"; ctx.fillStyle = "#ffffff";
  ctx.strokeText(text, w / 2, h * 0.36); ctx.fillText(text, w / 2, h * 0.36);
}
function drawProgress(w, h) {              // pionowa mapka: gdzie jestem na trasie
  const x = w - 34, y0 = h * 0.72, y1 = 46, at = (y) => y0 + (y1 - y0) * Math.min(1, y / level.length);
  ctx.lineCap = "round"; ctx.lineWidth = 14; ctx.strokeStyle = "#06182e";
  ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y1); ctx.stroke();
  ctx.lineCap = "butt";
  for (let i = 0; i < 8; i++) { ctx.fillStyle = (i + (i >> 2)) % 2 ? "#fff" : "#06182e"; ctx.fillRect(x - 14 + (i % 4) * 7, y1 - 26 + (i >> 2) * 7, 7, 7); }
  if (rival) draw(ctx, pics.rival, x, at(rival.y), 34);
  draw(ctx, pics.car, x, at(car.y), 38);
}
function drawTime(w) {
  const bw = Math.min(360, w * 0.5), x = (w - bw) / 2, part = timeLeft / timeMax;
  ctx.fillStyle = "#06182e"; ctx.beginPath(); ctx.roundRect(x - 4, 8, bw + 8, 26, 8); ctx.fill();
  ctx.fillStyle = part < 0.25 ? "#ff7a5c" : "#7be04a"; ctx.fillRect(x, 12, bw * part, 18);
}
function updateTip() {                     // podpowiedź, który klawisz teraz
  let text = "";
  if (kit.running && !done) {
    const log = things.find((t) => t.kind === "log" && !t.gone && t.y > car.y);
    if (countdown > 0) text = "Trzymaj W, żeby jechać szybciej";
    else if (log && log.y - car.y < Math.max(8, car.speed * 0.9) && car.jump <= 0) text = "Spacja!";
    else if (car.y < 60 && !held.has("gas")) text = "Trzymaj W, żeby jechać szybciej";
  }
  if (tip.textContent !== text) tip.textContent = text;
  tip.hidden = !text;
}
function resize() { Object.assign(view, GameKit.fitCanvas(canvas)); render(); }
window.addEventListener("resize", resize);
nextRace();
countdown = 0;
resize();
for (const p of Object.values(pics)) p.addEventListener("load", () => { if (!kit.running) render(); });
