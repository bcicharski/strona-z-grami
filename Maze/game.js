"use strict";
// Labirynt: prowadzenie zwierzaka myszą. Pozycje liczymy w polach labiryntu
// (środek pierwszego pola to 0.5, 0.5), a na piksele przelicza dopiero rysowanie.

// ===== Ustawienia rozgrywki =====
const BOARDS_PER_ROUND = 5;
// Kolejne plansze rundy: [kolumny, wiersze]
const SIZES = {
  1: [[4, 3], [5, 3], [5, 3], [6, 4], [6, 4]],
  2: [[7, 4], [8, 5], [8, 5], [9, 5], [9, 5]],
  3: [[10, 6], [11, 6], [11, 6], [12, 7], [13, 7]]
};
const WALL = 0.2;                         // grubość żywopłotu
const HERO_R = 0.21;                      // promień do zderzeń, mniejszy niż rysunek
const HERO_SIZE = 0.62;
const GRAB_R = 0.75;                      // z tak daleka można chwycić zwierzaka
const MAX_SPEED = 16;                     // pola na sekundę
const KEY_SPEED = 3;
const GHOST_SPEED = { 1: 0.7, 2: 1, 3: 1.3 };
const GHOST_WAIT_SEC = 5;                 // tyle duszek czeka na starcie
const CATCH_R = 0.5;
const SAFE_SEC = 1.5;                     // po cofnięciu nic nie grozi
const TIME_PER_CELL = { 1: 2.2, 2: 1.6, 3: 1.3 };
const TIME_EXTRA = 12;
const HINT_AFTER_SEC = 9;
const NEXT_BOARD_SEC = 1.8;

const { pic, draw, sounds, random, shuffled, setBar } = GameKit;
const canvas = document.getElementById("canvas"), ctx = canvas.getContext("2d");
const timeBar = document.getElementById("timeBar");
const heroPics = HEROES.map((h) => pic(h)), treatPics = HEROES.map((h) => pic(h.treat));
const starPic = pic(STAR), ghostPic = pic(GHOST);

const kit = GameKit.create({
  id: "maze",
  title: "Labirynt",
  intro: "Kliknij zwierzaka i prowadź go myszą do smakołyka.",
  levels: ["Szerokie ścieżki", "Więcej zakrętów", "Duży labirynt"],
  options: [
    { key: "walls", label: "Uwaga na ściany: dotknięcie cofa" },
    { key: "ghost", label: "Goni mnie duszek" },
    { key: "timer", label: "Na czas" }
  ],
  roundSize: BOARDS_PER_ROUND,
  onStart: () => { results = []; heroIndex = random(HEROES.length); nextBoard(); },
  onTick: (dt) => update(dt),
  onPause: () => { letGo(); keys.clear(); }
});
const { settings } = kit;

// ===== Stan =====
let results = [], heroIndex = 0;
let maze = null;                          // { cols, rows, open, walls }
let hero, goal, stars, checkpoint, ghost, trail, bumps;
let leading = false, target = null;       // leading: zwierzak idzie za kursorem
let timeLeft = 0, timeMax = 1, safe = 0, idle = 0, clock = 0, done = 0;
const keys = new Set();

// ===== Labirynt =====
const key = (x, y) => y * maze.cols + x;
const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];

function makeMaze(cols, rows) {
  // open[pole] = zbiór sąsiednich pól, do których jest przejście
  maze = { cols, rows, open: Array.from({ length: cols * rows }, () => new Set()), walls: [] };
  const seen = new Set([0]), stack = [[0, 0]];
  while (stack.length) {
    const [x, y] = stack[stack.length - 1];
    const next = shuffled(DIRS).map(([dx, dy]) => [x + dx, y + dy])
      .find(([a, b]) => a >= 0 && b >= 0 && a < cols && b < rows && !seen.has(key(a, b)));
    if (!next) { stack.pop(); continue; }
    maze.open[key(x, y)].add(key(...next));
    maze.open[key(...next)].add(key(x, y));
    seen.add(key(...next));
    stack.push(next);
  }
  // Ściany jako prostokąty [x, y, szerokość, wysokość]
  const h = WALL / 2;
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    if (x + 1 === cols || !maze.open[key(x, y)].has(key(x + 1, y))) maze.walls.push([x + 1 - h, y - h, WALL, 1 + WALL]);
    if (y + 1 === rows || !maze.open[key(x, y)].has(key(x, y + 1))) maze.walls.push([x - h, y + 1 - h, 1 + WALL, WALL]);
    if (x === 0) maze.walls.push([-h, y - h, WALL, 1 + WALL]);
    if (y === 0) maze.walls.push([x - h, -h, 1 + WALL, WALL]);
  }
}
const cellOf = (p) => key(
  Math.max(0, Math.min(maze.cols - 1, Math.floor(p.x))),
  Math.max(0, Math.min(maze.rows - 1, Math.floor(p.y))));
const centerOf = (cell) => ({ x: cell % maze.cols + 0.5, y: Math.floor(cell / maze.cols) + 0.5 });

function pathBetween(from, to) {          // lista pól od from do to, razem z oboma
  const previous = new Map([[from, null]]), queue = [from];
  for (const cell of queue) {
    if (cell === to) break;
    for (const n of maze.open[cell]) if (!previous.has(n)) { previous.set(n, cell); queue.push(n); }
  }
  const path = [];
  for (let c = to; c !== null && c !== undefined; c = previous.get(c)) path.unshift(c);
  return path;
}

function nextBoard() {
  let [cols, rows] = SIZES[settings.level][results.length];
  if (canvas.clientHeight > canvas.clientWidth) [cols, rows] = [rows, cols];
  makeMaze(cols, rows);
  // Meta w najdalszym polu od startu
  let far = 0, length = 0;
  for (let c = 0; c < cols * rows; c++) {
    const l = pathBetween(0, c).length;
    if (l > length) { length = l; far = c; }
  }
  heroIndex = (heroIndex + 1) % HEROES.length;
  hero = centerOf(0); goal = centerOf(far); checkpoint = centerOf(0);
  const cells = shuffled(maze.open.map((_, i) => i).filter((c) => c !== 0 && c !== far));
  stars = cells.slice(0, 3).map((c) => ({ ...centerOf(c), taken: false }));
  trail = new Set([0]); bumps = 0;
  ghost = settings.ghost ? { ...centerOf(0), wait: GHOST_WAIT_SEC } : null;
  timeMax = timeLeft = length * TIME_PER_CELL[settings.level] + TIME_EXTRA;
  timeBar.hidden = !settings.timer;
  done = 0; safe = 0; idle = 0;
  letGo();
  kit.setStars(results);
  kit.say(`${HEROES[heroIndex].name} szuka ${HEROES[heroIndex].treat.name}.`);
}

// ===== Ruch =====
function hits(x, y) {
  return maze.walls.some(([wx, wy, w, h]) =>
    Math.hypot(x - Math.max(wx, Math.min(x, wx + w)), y - Math.max(wy, Math.min(y, wy + h))) < HERO_R);
}
// Przesuwa zwierzaka małymi krokami, więc nie przeskoczy ściany. Zwraca true, gdy dotknął.
function moveHero(dx, dy) {
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 0.04));
  let touched = false;
  for (let i = 0; i < steps; i++) {
    if (!hits(hero.x + dx / steps, hero.y)) hero.x += dx / steps; else touched = true;
    if (!hits(hero.x, hero.y + dy / steps)) hero.y += dy / steps; else touched = true;
    if (touched && settings.walls) return true;
  }
  return touched;
}
function sendBack() {
  sounds.no();
  hero = { ...checkpoint };
  safe = SAFE_SEC;
  if (ghost) ghost = { ...centerOf(0), wait: GHOST_WAIT_SEC };
  letGo();
}
function letGo() { leading = false; target = null; canvas.classList.remove("is-leading"); }

let view = { size: 1, x: 0, y: 0, w: 0, h: 0 };
function toMaze(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left - view.x) / view.size, y: (e.clientY - r.top - view.y) / view.size };
}
canvas.addEventListener("pointerdown", (e) => {
  if (!kit.running || kit.paused || done || !e.isPrimary) return;
  const p = toMaze(e);
  if (Math.hypot(p.x - hero.x, p.y - hero.y) > GRAB_R) return;
  if (!leading) sounds.pick();
  leading = true; target = p;
  canvas.classList.add("is-leading");
});
canvas.addEventListener("pointermove", (e) => { if (leading && e.isPrimary) target = toMaze(e); });
canvas.addEventListener("pointerleave", letGo);
canvas.addEventListener("pointercancel", letGo);
canvas.addEventListener("pointerup", (e) => { if (e.pointerType !== "mouse") letGo(); });

const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
window.addEventListener("keydown", (e) => {
  if (!ARROWS[e.key] || !kit.running || kit.paused) return;
  e.preventDefault(); keys.add(e.key); letGo();
});
window.addEventListener("keyup", (e) => keys.delete(e.key));
window.addEventListener("blur", () => keys.clear());

// ===== Zegar gry =====
let touching = false;
function update(dt) {
  clock += dt;
  if (done) {
    done -= dt;
    if (done <= 0) { done = 0; if (results.length < BOARDS_PER_ROUND) nextBoard(); else endRound(); }
    render();
    return;
  }
  safe = Math.max(0, safe - dt);
  idle += dt;

  let dx = 0, dy = 0;
  if (leading && target) {
    dx = target.x - hero.x; dy = target.y - hero.y;
    const d = Math.hypot(dx, dy), limit = MAX_SPEED * dt;
    if (d > limit) { dx *= limit / d; dy *= limit / d; }
  } else for (const k of keys) { dx += ARROWS[k][0] * KEY_SPEED * dt; dy += ARROWS[k][1] * KEY_SPEED * dt; }
  if (Math.hypot(dx, dy) > 0.001) {
    if (Math.hypot(dx, dy) > 0.01) idle = 0;
    const touched = moveHero(dx, dy);
    if (touched && settings.walls && !safe) sendBack();
    else if (touched && !touching) { bumps++; GameKit.tone(240, 0, 0.05, "triangle", 0.05); }
    touching = touched;
  }
  trail.add(cellOf(hero));

  for (const s of stars) {
    if (s.taken || Math.hypot(s.x - hero.x, s.y - hero.y) > 0.45) continue;
    s.taken = true;
    checkpoint = { x: s.x, y: s.y };
    sounds.star();
  }
  if (ghost) moveGhost(dt);
  if (settings.timer) {
    timeLeft = Math.max(0, timeLeft - dt);
    setBar(timeBar, timeLeft / timeMax, timeLeft / timeMax < 0.25);
  }
  if (Math.hypot(goal.x - hero.x, goal.y - hero.y) < 0.45) finishBoard();
  render();
}
function moveGhost(dt) {
  if (ghost.wait > 0) { ghost.wait -= dt; return; }
  if (!safe && Math.hypot(ghost.x - hero.x, ghost.y - hero.y) < CATCH_R) { sendBack(); return; }
  // duszek idzie ścieżkami do pola, w którym jest zwierzak
  const path = pathBetween(cellOf(ghost), cellOf(hero));
  const next = path.length > 1 ? centerOf(path[1]) : hero;
  const d = Math.hypot(next.x - ghost.x, next.y - ghost.y) || 1;
  const step = Math.min(d, GHOST_SPEED[settings.level] * dt);
  ghost.x += (next.x - ghost.x) / d * step;
  ghost.y += (next.y - ghost.y) / d * step;
}
function finishBoard() {
  results.push(!settings.timer || timeLeft > 0);
  kit.addWin();
  kit.setStars(results);
  sounds.happy();
  letGo();
  hero = { ...goal };
  done = NEXT_BOARD_SEC;
}
function endRound() {
  const onTime = results.filter(Boolean).length;
  kit.finish("Wszyscy najedzeni!", settings.timer
    ? `Na czas: ${onTime} z ${BOARDS_PER_ROUND} labiryntów. Razem od początku: ${kit.total}.`
    : `Labirynty ukończone od początku: ${kit.total}.`);
}

// ===== Rysowanie =====
function render() {
  const { w, h } = view;
  ctx.fillStyle = "#7cbf63";
  ctx.fillRect(0, 0, w, h);
  if (!maze) return;
  const s = view.size = Math.min((w - 24) / (maze.cols + WALL), (h - (settings.timer ? 56 : 24)) / (maze.rows + WALL));
  view.x = (w - s * maze.cols) / 2;
  view.y = (h - s * maze.rows) / 2 + (settings.timer ? 14 : 0);
  ctx.save();
  ctx.translate(view.x, view.y);

  ctx.fillStyle = "#ecd9a6";               // żwirowa ścieżka
  ctx.fillRect(0, 0, s * maze.cols, s * maze.rows);
  ctx.fillStyle = "#d9c083";               // ślady: tu już byliśmy
  for (const c of trail) {
    const p = centerOf(c);
    for (const [ox, oy] of [[-0.1, 0.07], [0.1, -0.07]]) {
      ctx.beginPath(); ctx.ellipse((p.x + ox) * s, (p.y + oy) * s, s * 0.05, s * 0.075, 0, 0, 7); ctx.fill();
    }
  }
  if (idle > HINT_AFTER_SEC) {             // podpowiedź: kilka kropek w stronę mety
    ctx.fillStyle = "#d1482f";
    pathBetween(cellOf(hero), cellOf(goal)).slice(1, 5).forEach((c, i) => {
      const p = centerOf(c);
      ctx.beginPath(); ctx.arc(p.x * s, p.y * s, s * (0.09 + 0.03 * Math.sin(clock * 5 - i)), 0, 7); ctx.fill();
    });
  }
  // Żywopłot: ciemny spód, jasny wierzch i kwiatki co kilka ścian
  for (const [color, lift] of [["#276b33", 0], ["#3f9447", 0.05]]) {
    ctx.fillStyle = color;
    for (const [x, y, ww, hh] of maze.walls) {
      ctx.beginPath(); ctx.roundRect(x * s, (y - lift) * s, ww * s, hh * s, s * 0.09); ctx.fill();
    }
  }
  maze.walls.forEach(([x, y, ww, hh], i) => {
    if (i % 4) return;
    ctx.fillStyle = i % 8 ? "#ffffff" : "#ffd23f";
    ctx.beginPath(); ctx.arc((x + ww / 2) * s, (y + hh / 2 - 0.05) * s, s * 0.045, 0, 7); ctx.fill();
  });

  if (!done) draw(ctx, treatPics[heroIndex], goal.x * s, goal.y * s, s * (0.6 + 0.03 * Math.sin(clock * 4)));
  for (const star of stars) if (!star.taken) draw(ctx, starPic, star.x * s, star.y * s, s * 0.42);
  if (!leading && !done && !keys.size) {   // obwódka: tu kliknij
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = Math.max(4, s * 0.05);
    ctx.beginPath(); ctx.arc(hero.x * s, hero.y * s, s * (0.37 + 0.02 * Math.sin(clock * 5)), 0, 7); ctx.stroke();
  }
  ctx.globalAlpha = safe && Math.floor(clock * 8) % 2 ? 0.5 : 1;
  draw(ctx, heroPics[heroIndex], hero.x * s, hero.y * s - (done ? Math.abs(Math.sin(clock * 8)) * s * 0.12 : 0), s * HERO_SIZE);
  ctx.globalAlpha = 1;
  if (ghost && ghost.wait <= 0) draw(ctx, ghostPic, ghost.x * s, (ghost.y + 0.04 * Math.sin(clock * 3)) * s, s * 0.6);
  ctx.restore();
}
function resize() { Object.assign(view, GameKit.fitCanvas(canvas)); render(); }
window.addEventListener("resize", resize);
// Na ekranie startowym widać przykładowy ogród
makeMaze(6, 4);
hero = centerOf(0); goal = centerOf(23); stars = []; trail = new Set();
resize();
for (const p of [...heroPics, ...treatPics]) p.addEventListener("load", () => { if (!kit.running) render(); });
