// =====================================================================
// Rocket Game — czysty JS, canvas 2D, bez bundlera. Odpala się z file://.
// Układ pliku: CONFIG -> zasoby -> audio -> stan + reset -> wejście ->
// spawn -> kolizje -> efekty -> update -> rysowanie -> pętla -> bootstrap.
// Wszystkie parametry rozgrywki i wyglądu są w bloku CONFIG poniżej.
// (W funkcjach rysujących zostały tylko proporcje geometryczne kształtów.)
// =====================================================================

// ===== KONFIGURACJA — wszystkie liczby TYLKO tutaj =====
const VIEW_W = 800, VIEW_H = 600;

// Świat
const GROUND_H          = 70;     // pas ziemi na dole
const ROCKET_X_MAX      = VIEW_W * 0.45;

// Rakieta
const MAX_LIVES         = 5;      // 5 serc da się policzyć wzrokiem (było 10)
const START_LIVES       = 3;      // zapas na rozwój: można zbierać do 5
const ROCKET_SPEED      = 330;
const ROCKET_W          = 56, ROCKET_H = 56;
const INVULN_MS         = 1200;   // niewidzialna blokada leczenia zastąpiona widoczną nietykalnością
const INVULN_KID_MS     = 2000;

// Paliwo
const MAX_FUEL          = 100;
const FUEL_PER_SEC      = 2.2;    // ~45 s na baku (było 3 -> 33 s)
const FUEL_AFTER_EMPTY  = 45;     // nie do pełna — kara ma być odczuwalna
const FUEL_WARN         = 28;
const FUEL_PICKUP       = 34;

// Spawn i trudność
const SPAWN_BASE_SEC    = 1.20;   // było 0.9 — na start luźniej
const SPAWN_MIN_SEC     = 0.55;
const SPAWN_STEP_SEC    = 0.07;
const SPEED_MIN         = 150;
const SPEED_MAX         = 230;
const SPEED_MUL_STEP    = 0.08;
const SPEED_MUL_MAX     = 1.90;
const MAX_OBJECTS       = 14;

// Punkty i poziomy
const SCORE_PER_SEC     = 8;
const SCORE_PER_LEVEL   = 350;
const METERS_PER_SEC    = 60;
const METER_MILESTONE   = 1000;
const MILESTONE_BONUS   = 50;

// Power-upy
const POWERUP_MIN_GAP_S = 12;
const POWERUP_CHANCE    = 0.35;   // szansa na power-up przy kolejnym spawnie po upływie odstępu
const SHIELD_SEC        = 6;
const MAGNET_SEC        = 7;
const MAGNET_RADIUS     = 180;
const SLOWMO_SEC        = 5;
const SLOWMO_SCALE      = 0.5;

// Efekty
const PARTICLE_CAP      = 400;
const FLOATER_CAP       = 60;

// Przełączniki semantyki (łatwy powrót do starego układu)
const BALLOON_IS_GOOD   = true;   // balon = punkty (było: zabierał życie)
const PLANE_IS_GOOD     = false;  // samolot = przeszkoda (było: leczył)

// ----- Dodatkowe parametry (wynikają z planu, kroki 3-23) -----
const TAU               = Math.PI * 2;
const FONT              = "system-ui, Arial";
const MAX_DT            = 0.033;  // sufit kroku czasu (s)
const OVER_LOCK_MS      = 600;    // blokada restartu po śmierci (R4)
const ROCKET_START_X    = 60;
const ROCKET_X_MIN      = 10;
const POINTER_SMOOTH    = 0.0005; // im mniej, tym szybciej rakieta dogania palec
const VEL_SMOOTH        = 12;     // wygładzanie prędkości do przechyłu i smugi
const TILT_MAX          = 0.12;   // maks. przechył rakiety (rad)
const ROCKET_SPRITE_ROT = Math.PI / 2; // rocket.png celuje w GÓRĘ, gra leci W PRAWO
const BOB_AMP           = 2, BOB_FREQ = 3;       // bujanie w bezruchu
const WAVE_AMP          = 18, WAVE_FREQ = 3;     // falowanie ptaka i balonu
const FIRE_PULSE        = 0.12, FIRE_FREQ = 8;   // pulsowanie ognia
const SHADOW_BLUR       = 8;
const SPAWN_MARGIN      = 20;     // obiekt pojawia się tuż za prawą krawędzią
const SPAWN_Y_PAD       = 10;
const GROUND_SINK       = 8;      // pień drzewa wrośnięty w ziemię
const SPAWN_PER_FRAME   = 3;      // maks. spawnów na klatkę
const MAGNET_PULL       = 3;
const POWERUP_SCORE     = 15;
const KID_FUEL_MIN      = 10;     // tryb dziecięcy: paliwo po trafieniu
const KID_FUEL_K        = 0.5;
const PICKUP_BURST_N    = 14, HIT_BURST_N = 18, LEVEL_BURST_N = 30, OVER_BURST_N = 40;
const PARTICLE_GRAVITY  = 320;
const PARTICLE_FADE     = 0.4;
const SMOKE_PER_FRAME   = 2;
const FLOATER_LIFE      = 0.9, FLOATER_VY = -70, FLOATER_SIZE = 30;
const FLASH_DECAY       = 2.2, SHAKE_DECAY = 40, SHAKE_MIN = 0.2;
const BANNER_SEC        = 1.6, BANNER_POP_SEC = 0.25, BANNER_SIZE = 64;
const HIT_FLASH         = 0.35, HIT_SHAKE = 10, LEVEL_FLASH = 0.15, OVER_SHAKE = 16;
const BLINK_MS          = 80;     // migotanie rakiety podczas nietykalności
const BLINK_ALPHA       = 0.35;
const SHIELD_WARN_S     = 1.5;    // tarcza miga przed końcem
const FLAME_LEN         = 44, FLAME_W = 22, FLAME_PULSE = 0.25, FLAME_FREQ = 25, FLAME_VX_K = 0.5;
const FLAME_ANCHOR      = 0.8;    // gdzie na rakiecie zaczyna się smuga (ułamek połowy szerokości)
const FLAME_LAYERS = [            // 3 nachodzące elipsy: zewnętrzna -> rdzeń
  { len: 1.00, wid: 1.00, color: "#ff5722" },
  { len: 0.72, wid: 0.72, color: "#ffa726" },
  { len: 0.45, wid: 0.45, color: "#fff8e1" }
];
const SMOKE_COLOR       = "#cfd8dc";
const ROCKET_GLOW       = "rgba(255,255,255,.85)"; // czarny kontur rakiety ginie w kosmosie

// Tło
const LEVEL_SUNSET      = 4, LEVEL_SPACE = 7;
const SKY = {
  day:    ["#8ed6ff", "#4aa5da"],
  sunset: ["#ffb26b", "#6a4c93"],
  space:  ["#1a1a3e", "#05050f"]
};
const SKY_BLEND_K       = 0.25;   // im mniej, tym szybsza zmiana nieba (pow(k, dt))
const STAR_COUNT        = 60, STAR_SPEED = 8;
const CLOUD_COUNT       = 8,  CLOUD_SPEED = 22, CLOUD_COLOR = "rgba(255,255,255,.75)";
const HILL_SPEED        = 40, HILL_PERIOD = 420, HILL_HEIGHTS = [70, 105, 85, 120], HILL_COLOR = "rgba(70,130,90,.55)";
const GROUND_SPEED      = 120, GRASS_SPACING = 28, GRASS_H = 11, GROUND_EDGE_H = 8;
const GROUND_COLOR      = "#6ab04c", GROUND_EDGE = "#3d7a2a", GRASS_COLOR = "#4f9a35";
const SLOWMO_TINT       = "rgba(80,140,255,.14)";

// Pauza
const PAUSE_BTN        = { x: VIEW_W - 72, y: VIEW_H - 72, s: 56, pad: 14 }; // prawy dolny narożnik — rakieta nie sięga za ROCKET_X_MAX
const PAUSE_DIM        = "rgba(0,0,0,.5)";   // świat ma być widoczny pod nakładką
const PAUSE_PLAY_R     = 92;                 // promień zielonego koła "GRAJ"
const PAUSE_PLAY_COLOR = "#43d17a";
const PAUSE_TITLE_Y    = 120, PAUSE_PLAY_Y = 320, PAUSE_HINT_Y = 465, PAUSE_KEYS_Y = 505;

// Paleta / HUD
const PAL = {
  heart: "#ff4d6d", shield: "#4fc3f7", magnet: "#e53935", magnetTip: "#cfd8dc", clock: "#7e57c2",
  fuelA: "#ffd24a", fuelB: "#8bc34a", fuelWarnA: "#ff5252", fuelWarnB: "#ff8a80",
  panel: "rgba(10,22,40,.45)", panelEdge: "rgba(255,255,255,.25)",
  text: "#ffffff", textOutline: "rgba(0,0,0,.55)", hit: "#ff6b6b", heal: "#ff8fb1",
  fuelText: "#ffd24a", gold: "#ffd24a", dim: "rgba(0,0,0,.45)"
};
const HUD = {
  x: 12, y: 12, w: 236, h: 90, pad: 12, radius: 12,
  heartSize: 26, heartGap: 32, heartRowY: 10,
  fuelIcon: 22, fuelBarX: 34, fuelBarW: 190, fuelBarH: 18, fuelRowY: 52,
  powerY: 112, powerSize: 32, powerGap: 40,
  scoreX: VIEW_W - 16, scoreY: 52, scoreSize: 44, subSize: 18, subGap: 24,
  heartPulseMs: 300, heartPulseK: 0.35,
  fuelWarnPulse: 14
};
const LEGEND_ICON       = 36;

// Tabela hitboxów — PNG mają przezroczyste marginesy, a dziecko ocenia trafienie
// po tym, co widzi. Nagrody mają hitbox LUŹNY, przeszkody CIASNY.
const HITBOX_INSET = {
  rocket: 0.22,
  fuel: 0.05, flower: 0.05, balloon: 0.05, shield: 0.05, magnet: 0.05, clock: 0.05,
  bird: 0.16, plane: 0.18, fire: 0.18,
  tree: { x: 0.30, y: 0.08 }      // wąski pień, prawie pełna wysokość
};
const HITBOX_DEFAULT    = 0.15;

// Tabela przedmiotów. Semantyka balonu i samolotu zależy od przełączników wyżej.
const TYPES = [
  { type: "fuel",    w: 42, h: 42, weight: 20, fuel: FUEL_PICKUP, score: 5,  good: true },
  { type: "flower",  w: 44, h: 44, weight: 14, heal: 1,  score: 10, good: true },
  { type: "balloon", w: 46, h: 62, weight: 14, wave: true,
    ...(BALLOON_IS_GOOD ? { score: 25, good: true } : { damage: 1 }) },
  { type: "bird",    w: 44, h: 38, weight: 20, damage: 1, wave: true },
  { type: "plane",   w: 84, h: 52, weight: 12,
    ...(PLANE_IS_GOOD ? { heal: 2, good: true } : { damage: 1 }) },
  { type: "tree",    w: 64, h: 96, weight: 11, damage: 1, ground: true },
  { type: "fire",    w: 58, h: 58, weight:  9, damage: 2, pulse: true }
];
// Power-upy rysowane kształtami (bez PNG); w tej samej puli losowania, ale z odstępem czasowym.
const POWERUPS = [
  { type: "shield", w: 40, h: 40, weight: 3, score: POWERUP_SCORE, good: true, power: true },
  { type: "magnet", w: 40, h: 40, weight: 2, score: POWERUP_SCORE, good: true, power: true },
  { type: "clock",  w: 40, h: 40, weight: 1, score: POWERUP_SCORE, good: true, power: true }
];
const POWER_LABEL = { shield: "TARCZA!", magnet: "MAGNES!", clock: "ZWOLNIENIE!" };

const FALLBACK_COLOR = {
  rocket: "#e8eaed", balloon: "#ff5d5d", plane: "#cfd8dc", bird: "#4a4a4a",
  flower: "#ff8fd0", tree: "#2e7d32", fire: "#ff7043", fuel: "#ffd24a"
};

const DEATH_TEXT = {
  fuel: "Zabrakło paliwa!", fire: "Wpadłeś w ogień!", tree: "Trafiłeś w drzewo!",
  bird: "Zderzenie z ptakiem!", plane: "Zderzenie z samolotem!", balloon: "Trafiłeś w balon!"
};

// Pliki obrazków. UWAGA: "baloon.png" (jedno "l") to celowa literówka w nazwie
// pliku na dysku — nazwy plików w images/ się nie zmienia.
const images = {
  rocket: "images/rocket.png",
  balloon: "images/baloon.png",
  plane: "images/plane.png",
  bird: "images/bird.png",
  flower: "images/flower.png",
  tree: "images/tree.png",
  fire: "images/fire.png",
  fuel: "images/fuel.png"
};

// ===== Canvas + skalowanie (HiDPI) =====
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// Układ logiczny VIEW_W x VIEW_H. canvas.width/height wolno dotykać TYLKO tutaj —
// to piksele urządzenia, wszędzie indziej używamy VIEW_W / VIEW_H.
// Ustawienie rozmiaru resetuje też cały stan kontekstu (stos save/restore).
const DPR_MAX = 3, WINDOW_MARGIN = 16, SCALE_MIN = 0.1;
function resizeCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, DPR_MAX);
  const s = Math.max(SCALE_MIN, Math.min((innerWidth - WINDOW_MARGIN) / VIEW_W, (innerHeight - WINDOW_MARGIN) / VIEW_H));
  canvas.style.width  = Math.round(VIEW_W * s) + "px";
  canvas.style.height = Math.round(VIEW_H * s) + "px";
  canvas.width  = Math.round(VIEW_W * s * dpr);
  canvas.height = Math.round(VIEW_H * s * dpr);
  // ustawienie canvas.width kasuje transform, więc setTransform idzie PO nim
  ctx.setTransform(s * dpr, 0, 0, s * dpr, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
}
addEventListener("resize", resizeCanvas);
resizeCanvas();
canvas.style.touchAction = "none";

// ===== Narzędzia =====
function rand(min, max) { return Math.random() * (max - min) + min; }
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

// ===== Zasoby =====
const sprites = {};

function loadSprite(name, src) {
  const img = new Image();
  img.onload = () => { sprites[name] = img; };
  img.onerror = () => { console.error("Nie udało się wczytać obrazka: " + src); };
  img.src = src;
}
for (const key in images) loadSprite(key, images[key]);

// Rysuje sprite, a gdy go brak — zastępczy kształt, żeby nic nie było niewidzialne.
// Każdy sprite dostaje miękki cień (zawsze zerowany przez save/restore).
function drawSprite(name, x, y, w, h, shadowColor) {
  const img = sprites[name];
  ctx.save();
  ctx.shadowColor = shadowColor || "rgba(0,0,0,.35)";
  ctx.shadowBlur = SHADOW_BLUR;
  if (img) {
    ctx.drawImage(img, x, y, w, h);
  } else {
    ctx.fillStyle = FALLBACK_COLOR[name] || "#ff00ff";
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, TAU);
    ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = "rgba(0,0,0,.45)"; ctx.stroke();
  }
  ctx.restore();
}

// ===== Audio (WebAudio, zero plików) =====
let actx = null, muted = false;
function audioCtx() {
  if (!actx) {
    try { const C = window.AudioContext || window.webkitAudioContext; if (C) actx = new C(); } catch { actx = null; }
  }
  if (actx && actx.state === "suspended") actx.resume();
  return actx;
}
// muted sprawdzany WEWNĄTRZ tone(), bo ogony setTimeout grają po zmianie stanu
function tone(freq, dur = 0.12, type = "square", gain = 0.07, toFreq = null) {
  if (muted) return;
  const a = audioCtx(); if (!a) return;
  const t = a.currentTime;
  const osc = a.createOscillator(), g = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (toFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(40, toFreq), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(a.destination);
  osc.start(t); osc.stop(t + dur + 0.03);
}
function sfxPickup() { tone(660, 0.09, "square", 0.06); setTimeout(() => tone(990, 0.10, "square", 0.06), 70); }
function sfxHeal()   { tone(523, 0.10, "triangle", 0.07); setTimeout(() => tone(784, 0.14, "triangle", 0.07), 90); }
function sfxHit()    { tone(180, 0.22, "sawtooth", 0.09, 60); }
function sfxWarn()   { tone(300, 0.14, "square", 0.05); setTimeout(() => tone(300, 0.14, "square", 0.05), 190); }
function sfxLevel()  { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.12, "triangle", 0.07), i * 90)); }
function sfxOver()   { [440, 349, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.26, "sawtooth", 0.08), i * 170)); }

// ===== Rekord i ustawienia (localStorage na file:// może rzucić SecurityError) =====
function loadBest() { try { return +(localStorage.getItem("rocketBest") || 0); } catch { return 0; } }
function saveBest(v) { try { localStorage.setItem("rocketBest", String(v)); } catch {} }
function loadKid() { try { return localStorage.getItem("rocketKid") === "1"; } catch { return false; } }
function saveKid(v) { try { localStorage.setItem("rocketKid", v ? "1" : "0"); } catch {} }

// ===== Stan gry =====
const STATE = { MENU: "menu", PLAY: "play", OVER: "over" };
let state = STATE.MENU;

const rocket = { x: ROCKET_START_X, y: 0, w: ROCKET_W, h: ROCKET_H, speed: ROCKET_SPEED,
                 lives: START_LIVES, fuel: MAX_FUEL, vx: 0, vy: 0 };

const objects = [];
const particles = [];
const floaters = [];
const keys = Object.create(null);

let score = 0, level = 1, distance = 0, nextMilestone = METER_MILESTONE;
let best = 0, kidMode = false, isNewBest = false;
let spawnTimer = 0, lastTime = 0, clock = 0;
let invulnUntil = 0, shieldUntil = 0, magnetUntil = 0, slowUntil = 0, lastPowerupAt = 0;
let fuelWarned = false, deathCause = null, overSince = 0, crashed = false;
let heartPulseAt = 0;
let banner = null;
let flashColor = null, flashAmount = 0, shakeAmount = 0;

// Czas gry w ms: suma dt, NIE zegar ścienny. Stoi w pauzie, więc terminy tarczy,
// nietykalności i odstępu power-upów nie mijają, gdy świat jest zatrzymany.
let gameTimeMs = 0;
let paused = false;
function gameNow() { return gameTimeMs; }

function resetGame() {
  rocket.x = ROCKET_START_X;
  rocket.y = (VIEW_H - GROUND_H - ROCKET_H) / 2;
  rocket.vx = 0; rocket.vy = 0;
  rocket.lives = START_LIVES;
  rocket.fuel = MAX_FUEL;
  score = 0; level = 1; distance = 0; nextMilestone = METER_MILESTONE;
  objects.length = 0; particles.length = 0; floaters.length = 0;
  spawnTimer = 0;
  invulnUntil = 0; shieldUntil = 0; magnetUntil = 0; slowUntil = 0;
  lastPowerupAt = gameNow();      // pierwszy power-up dopiero po odstępie
  fuelWarned = false; deathCause = null; isNewBest = false;
  banner = null; flashAmount = 0; shakeAmount = 0;
  for (const k in keys) keys[k] = false;
  lastTime = 0;
  skySnap();
}

function startRun() {
  crashed = false;
  paused = false;
  resetGame();
  state = STATE.PLAY;
}

function endGame(cause) {
  state = STATE.OVER;
  overSince = gameNow();
  deathCause = cause;
  const finalScore = Math.floor(score);
  isNewBest = finalScore > best;
  if (isNewBest) { best = finalScore; saveBest(best); }
  burst(rocket.x + rocket.w / 2, rocket.y + rocket.h / 2, "#ffb74d", OVER_BURST_N, 300);
  shake(OVER_SHAKE);
  sfxOver();
}

// ===== Wejście =====
const HELD = new Set(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","w","s","a","d","W","S","A","D"," "]);

// Spacja / Enter / klik / tap: start z menu albo restart po przegranej.
function confirmPress() {
  audioCtx();                             // AudioContext tworzony przy pierwszym geście (R3)
  if (paused) { resumeGame(); return; }
  if (state === STATE.MENU) {
    startRun();
  } else if (state === STATE.OVER && gameNow() - overSince >= OVER_LOCK_MS) {
    startRun();
  }
}

addEventListener("keydown", (e) => {
  if (HELD.has(e.key)) { keys[e.key] = true; e.preventDefault(); }
  if (e.key === " " || e.key === "Enter") { e.preventDefault(); if (!e.repeat) confirmPress(); }
  if ((e.key === "p" || e.key === "P" || e.key === "Escape") && !e.repeat) { e.preventDefault(); togglePause(); }
  if ((e.key === "m" || e.key === "M") && !e.repeat) muted = !muted;
  if ((e.key === "k" || e.key === "K") && !e.repeat && state === STATE.MENU) { kidMode = !kidMode; saveKid(kidMode); }
}, { passive: false });

addEventListener("keyup", (e) => {
  if (HELD.has(e.key)) { keys[e.key] = false; e.preventDefault(); }
}, { passive: false });

// Alt-Tab / utrata fokusu: zwolnij klawisze I ZATRZYMAJ ŚWIAT. Bez pauzy dziecko
// wracało do przegranej — rakieta stała (klawisze zwolnione), a przeszkody leciały dalej.
function releaseAll() { for (const k in keys) keys[k] = false; pointerActive = false; }
addEventListener("blur", () => { pauseGame(); releaseAll(); });
document.addEventListener("visibilitychange", () => { if (document.hidden) { pauseGame(); releaseAll(); } });

// ===== Pauza =====
function pauseGame() {
  if (state !== STATE.PLAY || paused || crashed) return;
  paused = true;
  releaseAll();                              // żadnych wciśniętych klawiszy ani aktywnego palca
  tone(392, 0.10, "triangle", 0.06, 262);    // krótkie "stop" w dół
}
function resumeGame() {
  if (!paused) return;
  paused = false;
  audioCtx();            // po powrocie z tła przeglądarka bywa, że wstrzymała AudioContext
  lastTime = 0;          // pierwsza klatka po wznowieniu ma dt = 0
  // chwila nietykalności: dziecko nie traci serca za to, że wróciło do gry
  invulnUntil = Math.max(invulnUntil, gameNow() + (kidMode ? INVULN_KID_MS : INVULN_MS));
  tone(523, 0.10, "triangle", 0.06, 784);    // "start" w górę
}
function togglePause() { if (paused) resumeGame(); else pauseGame(); }
function inPauseButton(x, y) {
  const b = PAUSE_BTN;
  return x >= b.x - b.pad && x <= b.x + b.s + b.pad && y >= b.y - b.pad && y <= b.y + b.s + b.pad;
}

let pointerActive = false, pointerX = 0, pointerY = 0;
function viewPos(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * (VIEW_W / r.width),
           y: (e.clientY - r.top)  * (VIEW_H / r.height) };
}
canvas.addEventListener("pointerdown", (e) => {
  const p = viewPos(e);
  // 1) pauza: pierwszy dotyk TYLKO wznawia i nie ustawia pointerActive —
  //    inaczej rakieta skoczyłaby do miejsca kliknięcia napisu, prosto na przeszkodę
  if (paused) { resumeGame(); e.preventDefault(); return; }
  // 2) przycisk pauzy — jedyny sposób na pauzę bez klawiatury
  if (state === STATE.PLAY && inPauseButton(p.x, p.y)) { pauseGame(); e.preventDefault(); return; }
  if (canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId);
  pointerX = p.x; pointerY = p.y; pointerActive = true;
  confirmPress();
  e.preventDefault();
});
canvas.addEventListener("pointermove", (e) => {
  if (!pointerActive) return;
  const p = viewPos(e); pointerX = p.x; pointerY = p.y; e.preventDefault();
});
canvas.addEventListener("pointerup",     () => { pointerActive = false; });
canvas.addEventListener("pointercancel", () => { pointerActive = false; });

// ===== Spawn =====
const WEIGHT_SUM = TYPES.reduce((s, t) => s + t.weight, 0);
const POWERUP_SUM = POWERUPS.reduce((s, t) => s + t.weight, 0);

function pickFrom(list, sum) {
  let r = Math.random() * sum;
  for (const t of list) { r -= t.weight; if (r <= 0) return t; }
  return list[0];
}
// Power-up losowany OSOBNO: po upływie odstępu ma stałą szansę przy każdym spawnie,
// a wagi (tarcza/magnes/zegar) rozstrzygają tylko, który to będzie.
function pickType(now) {
  if (now - lastPowerupAt >= POWERUP_MIN_GAP_S * 1000 && Math.random() < POWERUP_CHANCE)
    return pickFrom(POWERUPS, POWERUP_SUM);
  return pickFrom(TYPES, WEIGHT_SUM);
}

function levelFor(sc) { return 1 + Math.floor(sc / SCORE_PER_LEVEL); }
function spawnIntervalFor(lvl) { return Math.max(SPAWN_MIN_SEC, SPAWN_BASE_SEC - SPAWN_STEP_SEC * (lvl - 1)); }
function speedMulFor(lvl)      { return Math.min(SPEED_MUL_MAX, 1 + SPEED_MUL_STEP * (lvl - 1)); }

function spawnObject(now) {
  const t = pickType(now);
  if (t.power) lastPowerupAt = now;
  const speed = rand(SPEED_MIN, SPEED_MAX) * speedMulFor(level);
  const y = t.ground
    ? VIEW_H - GROUND_H - t.h + GROUND_SINK          // pień wrośnięty w pas ziemi
    : rand(SPAWN_Y_PAD, VIEW_H - GROUND_H - t.h - SPAWN_Y_PAD);
  // spread PIERWSZY, żeby `...t` nie nadpisało wyliczonych pól
  objects.push({ ...t, x: VIEW_W + SPAWN_MARGIN, y, y0: y, phase: rand(0, TAU), vx: -speed,
                 damage: t.damage || 0, heal: t.heal || 0, fuel: t.fuel || 0, score: t.score || 0 });
}

// ===== Kolizje po zwężonym hitboksie =====
function hitbox(o, name) {
  const k = HITBOX_INSET[name] ?? HITBOX_DEFAULT;
  const kx = typeof k === "object" ? k.x : k;
  const ky = typeof k === "object" ? k.y : k;
  const ix = o.w * kx, iy = o.h * ky;
  return { x: o.x + ix, y: o.y + iy, w: o.w - ix * 2, h: o.h - iy * 2 };
}
function overlaps(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}
function collides(r, o) { return overlaps(hitbox(r, "rocket"), hitbox(o, o.type)); }

// ===== Efekty: cząsteczki, napisy, błysk, wstrząs =====
function burst(x, y, color, n, spd = 220) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * TAU, v = rand(spd * 0.3, spd);
    particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
                     life: rand(0.35, 0.8), r: rand(2, 5), color });
  }
}
function updateParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.g ?? PARTICLE_GRAVITY) * dt;
    p.vx *= 0.98; p.life -= dt;
    if (p.life <= 0) particles.splice(i, 1);
  }
  if (particles.length > PARTICLE_CAP) particles.splice(0, particles.length - PARTICLE_CAP);
}
function drawParticles() {
  for (const p of particles) {
    ctx.globalAlpha = Math.min(1, p.life / PARTICLE_FADE);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function addFloater(text, x, y, color) {
  floaters.push({ text, x, y, color, life: FLOATER_LIFE, vy: FLOATER_VY });
  if (floaters.length > FLOATER_CAP) floaters.shift();
}
function updateFloaters(dt) {
  for (let i = floaters.length - 1; i >= 0; i--) {
    const f = floaters[i];
    f.y += f.vy * dt; f.vy *= 0.94; f.life -= dt;
    if (f.life <= 0) floaters.splice(i, 1);
  }
}
function drawFloaters() {
  ctx.textAlign = "center";
  for (const f of floaters) {
    ctx.globalAlpha = Math.min(1, f.life / 0.45);
    ctx.font = "bold " + FLOATER_SIZE + "px " + FONT;
    ctx.lineWidth = 5; ctx.strokeStyle = "rgba(0,0,0,.6)";
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1; ctx.textAlign = "left";
}

function flash(color, amount) { flashColor = color; flashAmount = Math.max(flashAmount, amount); }
function shake(amount) { shakeAmount = Math.max(shakeAmount, amount); }

function showBanner(text, color) { banner = { text, color: color || PAL.text, age: 0 }; }

// ===== Obrażenia, nagrody, power-upy =====
function damageRocket(amount, cause) {
  const now = gameNow();
  if (now < invulnUntil) return;
  if (shieldUntil > now) {                // tarcza pochłania: błysk, dźwięk, zero obrażeń
    flash(PAL.shield, HIT_FLASH * 0.7);
    addFloater("TARCZA!", rocket.x + rocket.w / 2, rocket.y, PAL.shield);
    burst(rocket.x + rocket.w / 2, rocket.y + rocket.h / 2, PAL.shield, HIT_BURST_N);
    tone(880, 0.12, "triangle", 0.07, 440);
    return;
  }
  invulnUntil = now + (kidMode ? INVULN_KID_MS : INVULN_MS);
  if (kidMode) {
    rocket.fuel = Math.max(KID_FUEL_MIN, rocket.fuel * KID_FUEL_K);   // tryb dziecięcy: zamiast serca traci paliwo
  } else {
    rocket.lives -= amount;
  }
  heartPulseAt = now;
  addFloater(kidMode ? "OJ!" : "-" + amount, rocket.x + rocket.w / 2, rocket.y, PAL.hit);
  flash("#ff2d2d", HIT_FLASH);
  shake(HIT_SHAKE);
  burst(rocket.x + rocket.w / 2, rocket.y + rocket.h / 2, "#ff8a65", HIT_BURST_N);
  sfxHit();
  deathCause = cause;
  if (rocket.lives <= 0) { rocket.lives = 0; endGame(cause); }
}

function activatePower(type, now) {
  if (type === "shield") shieldUntil = now + SHIELD_SEC * 1000;
  if (type === "magnet") magnetUntil = now + MAGNET_SEC * 1000;
  if (type === "clock")  slowUntil   = now + SLOWMO_SEC * 1000;
}

function colorOf(o) {
  return o.power ? (PAL[o.type] || PAL.gold) : (FALLBACK_COLOR[o.type] || PAL.gold);
}

// Zebranie nagrody (kolizja z obiektem, który nie rani).
function collect(o, now) {
  const cx = o.x + o.w / 2, cy = o.y + o.h / 2;
  if (o.power) {
    activatePower(o.type, now);
    addFloater(POWER_LABEL[o.type], cx, cy, colorOf(o));
    sfxPickup();
  }
  if (o.heal > 0) {
    if (rocket.lives < MAX_LIVES) {
      const healed = Math.min(MAX_LIVES - rocket.lives, o.heal);
      rocket.lives += healed;
      heartPulseAt = now;
      addFloater("+" + healed + " ŻYCIE", cx, cy, PAL.heal);
      sfxHeal();
    } else {
      addFloater("+" + o.score, cx, cy, PAL.text);   // serca pełne: sam kwiatek daje punkty
      sfxPickup();
    }
  }
  if (o.fuel > 0) {
    rocket.fuel = Math.min(MAX_FUEL, rocket.fuel + o.fuel);
    addFloater("+PALIWO", cx, cy, PAL.fuelText);
    sfxPickup();
  }
  if (o.score > 0) {
    score += o.score;
    if (o.type === "balloon") { addFloater("+" + o.score, cx, cy, PAL.text); sfxPickup(); }
  }
  burst(cx, cy, colorOf(o), PICKUP_BURST_N);
}

// ===== Tło: kolory nieba, gwiazdy, chmury =====
function hexToRgb(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function skyTarget() {
  const key = level >= LEVEL_SPACE ? "space" : level >= LEVEL_SUNSET ? "sunset" : "day";
  return SKY[key].map(hexToRgb);
}
let skyCur = SKY.day.map(hexToRgb);
let starAlpha = 0;
function skySnap() { skyCur = skyTarget(); starAlpha = level >= LEVEL_SPACE ? 1 : 0; }

const stars = [];
for (let i = 0; i < STAR_COUNT; i++) {
  stars.push({ x: rand(0, VIEW_W), y: rand(0, VIEW_H - GROUND_H), r: rand(0.8, 2.2), seed: rand(0, TAU) });
}
const clouds = [];
for (let i = 0; i < CLOUD_COUNT; i++) {
  const parts = [];
  const n = 3 + Math.floor(Math.random() * 3);          // 3-5 kół w kłębku
  let dx = 0;
  for (let j = 0; j < n; j++) {
    const r = rand(18, 32);
    parts.push({ dx, dy: rand(-8, 8), r });
    dx += r * 0.9;
  }
  clouds.push({ x: rand(0, VIEW_W), y: rand(20, (VIEW_H - GROUND_H) * 0.55), w: dx + 30, parts });
}
let hillX = 0, groundX = 0;

function updateBackground(dt) {
  const target = skyTarget();
  const k = 1 - Math.pow(SKY_BLEND_K, dt);
  for (let i = 0; i < skyCur.length; i++)
    for (let c = 0; c < 3; c++) skyCur[i][c] += (target[i][c] - skyCur[i][c]) * k;
  starAlpha += ((level >= LEVEL_SPACE ? 1 : 0) - starAlpha) * k;
  for (const s of stars) { s.x -= STAR_SPEED * dt; if (s.x < 0) s.x += VIEW_W; }
  for (const c of clouds) { c.x -= CLOUD_SPEED * dt; if (c.x + c.w < 0) c.x += VIEW_W + c.w; }
  hillX = (hillX + HILL_SPEED * dt) % (HILL_PERIOD * HILL_HEIGHTS.length);
  groundX = (groundX + GROUND_SPEED * dt) % GRASS_SPACING;
}

function rgbStr(c) { return "rgb(" + Math.round(c[0]) + "," + Math.round(c[1]) + "," + Math.round(c[2]) + ")"; }

// ===== Ruch rakiety =====
function moveRocket(dt) {
  const ox = rocket.x, oy = rocket.y;
  let vx = 0, vy = 0;
  if (keys.ArrowUp    || keys.w || keys.W) vy -= 1;
  if (keys.ArrowDown  || keys.s || keys.S) vy += 1;
  if (keys.ArrowLeft  || keys.a || keys.A) vx -= 1;
  if (keys.ArrowRight || keys.d || keys.D) vx += 1;
  if (vx || vy) { const n = Math.hypot(vx, vy); vx /= n; vy /= n; }   // bez bonusu na skos
  rocket.x += vx * rocket.speed * dt;
  rocket.y += vy * rocket.speed * dt;

  if (pointerActive) {   // dotyk/mysz: płynne ciągnięcie, nie teleport
    const tx = pointerX - rocket.w / 2, ty = pointerY - rocket.h / 2;
    const k = 1 - Math.pow(POINTER_SMOOTH, dt);
    rocket.x += (tx - rocket.x) * k;
    rocket.y += (ty - rocket.y) * k;
  }
  rocket.x = Math.max(ROCKET_X_MIN, Math.min(ROCKET_X_MAX, rocket.x));
  rocket.y = Math.max(0,  Math.min(VIEW_H - GROUND_H - rocket.h, rocket.y));

  // prędkość faktyczna (po przycięciu) — do przechyłu sprite i długości smugi
  if (dt > 0) {
    const sk = Math.min(1, dt * VEL_SMOOTH);
    rocket.vx += ((rocket.x - ox) / dt - rocket.vx) * sk;
    rocket.vy += ((rocket.y - oy) / dt - rocket.vy) * sk;
  }
}

// ===== Update =====
function checkProgress() {
  const lvl = levelFor(score);
  if (lvl > level) {
    level = lvl;
    showBanner("POZIOM " + level + "!", PAL.gold);
    flash("#ffffff", LEVEL_FLASH);
    burst(rocket.x + rocket.w / 2, rocket.y + rocket.h / 2, "#ffffff", LEVEL_BURST_N, 300);
    sfxLevel();
  }
  if (distance >= nextMilestone) {
    showBanner(nextMilestone + " m!", PAL.text);
    score += MILESTONE_BONUS;
    addFloater("+" + MILESTONE_BONUS, rocket.x + rocket.w / 2, rocket.y, PAL.gold);
    sfxLevel();
    nextMilestone += METER_MILESTONE;
  }
}

function updateObjects(wdt, dt, now) {
  const magnetOn = magnetUntil > now;
  const rcx = rocket.x + rocket.w / 2, rcy = rocket.y + rocket.h / 2;
  for (let i = objects.length - 1; i >= 0; i--) {
    const o = objects[i];
    o.x += o.vx * wdt;
    if (magnetOn && o.good) {
      const dx = rcx - (o.x + o.w / 2), dy = rcy - (o.y + o.h / 2);
      if (Math.hypot(dx, dy) < MAGNET_RADIUS) {
        o.x += dx * MAGNET_PULL * dt;
        o.y0 += dy * MAGNET_PULL * dt;
      }
    }
    o.y = o.wave ? o.y0 + Math.sin(clock * WAVE_FREQ + o.phase) * WAVE_AMP : o.y0;

    if (collides(rocket, o)) {
      if (o.damage > 0) damageRocket(o.damage, o.type);
      else collect(o, now);
      objects.splice(i, 1);
      if (state !== STATE.PLAY) return;
      continue;
    }
    if (o.x + o.w < 0) objects.splice(i, 1);
  }
}

function update(dt) {
  const now = gameNow();
  updateBackground(dt);
  updateParticles(dt);
  updateFloaters(dt);
  if (banner) { banner.age += dt; if (banner.age >= BANNER_SEC) banner = null; }
  flashAmount = Math.max(0, flashAmount - dt * FLASH_DECAY);
  shakeAmount = Math.max(0, shakeAmount - dt * SHAKE_DECAY);

  if (state !== STATE.PLAY) return;

  const slow = slowUntil > now;
  const wdt = slow ? dt * SLOWMO_SCALE : dt;      // zegar spowalnia świat, nie rakietę

  moveRocket(dt);

  // paliwo jako prawdziwa mechanika
  rocket.fuel -= FUEL_PER_SEC * dt;
  if (rocket.fuel <= 0) {
    rocket.fuel = FUEL_AFTER_EMPTY;   // nie do pełna — presja ma być widoczna
    damageRocket(1, "fuel");          // z pełnym feedbackiem
    if (state !== STATE.PLAY) return;
  }
  if (rocket.fuel < FUEL_WARN && !fuelWarned) { fuelWarned = true; sfxWarn(); }
  if (rocket.fuel >= FUEL_WARN) fuelWarned = false;

  score += SCORE_PER_SEC * dt;
  distance += METERS_PER_SEC * speedMulFor(level) * dt;
  checkProgress();

  // dym z rakiety
  for (let i = 0; i < SMOKE_PER_FRAME; i++) {
    particles.push({ x: rocket.x + rocket.w * 0.1, y: rocket.y + rocket.h / 2 + rand(-5, 5),
                     vx: rand(-140, -60), vy: rand(-15, 15), g: 0,
                     life: rand(0.3, 0.6), r: rand(3, 6), color: SMOKE_COLOR });
  }

  // spawn
  const interval = spawnIntervalFor(level);
  spawnTimer += wdt;
  let spawned = 0;
  while (spawnTimer >= interval && spawned < SPAWN_PER_FRAME) {
    spawnTimer -= interval;
    spawned++;
    if (objects.length < MAX_OBJECTS) spawnObject(now);
  }
  if (spawnTimer > interval) spawnTimer = interval;   // bez zaległości po dużym kroku

  updateObjects(wdt, dt, now);
}

// ===== Rysowanie: tło =====
function drawSky() {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, rgbStr(skyCur[0]));
  g.addColorStop(1, rgbStr(skyCur[1]));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

function drawBackdrop(now) {
  const top = VIEW_H - GROUND_H;
  // gwiazdy (kosmos)
  if (starAlpha > 0.01) {
    ctx.fillStyle = "#ffffff";
    for (const s of stars) {
      ctx.globalAlpha = starAlpha * (0.55 + 0.45 * Math.sin(clock * 2 + s.seed));
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  // chmury: jeden path na kłębek, żeby półprzezroczystość się nie sumowała
  ctx.fillStyle = CLOUD_COLOR;
  ctx.globalAlpha = 1 - starAlpha * 0.7;
  for (const c of clouds) {
    ctx.beginPath();
    for (const p of c.parts) {
      ctx.moveTo(c.x + p.dx + p.r, c.y + p.dy);
      ctx.arc(c.x + p.dx, c.y + p.dy, p.r, 0, TAU);
    }
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // dalekie wzgórza
  ctx.fillStyle = HILL_COLOR;
  const startIdx = Math.floor(hillX / HILL_PERIOD);
  const base = -(hillX % HILL_PERIOD);
  for (let i = 0; base + i * HILL_PERIOD < VIEW_W; i++) {
    const x = base + i * HILL_PERIOD;
    const h = HILL_HEIGHTS[(startIdx + i) % HILL_HEIGHTS.length];
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.quadraticCurveTo(x + HILL_PERIOD / 2, top - h * 2, x + HILL_PERIOD, top);
    ctx.closePath();
    ctx.fill();
  }
  // pas ziemi + krawędź + trawa
  ctx.fillStyle = GROUND_COLOR;
  ctx.fillRect(0, top, VIEW_W, GROUND_H);
  ctx.fillStyle = GROUND_EDGE;
  ctx.fillRect(0, top, VIEW_W, GROUND_EDGE_H);
  ctx.fillStyle = GRASS_COLOR;
  for (let x = -groundX; x < VIEW_W + GRASS_SPACING; x += GRASS_SPACING) {
    ctx.beginPath();
    ctx.moveTo(x, top + 1);
    ctx.lineTo(x + GRASS_SPACING * 0.25, top - GRASS_H);
    ctx.lineTo(x + GRASS_SPACING * 0.5, top + 1);
    ctx.lineTo(x + GRASS_SPACING * 0.75, top - GRASS_H * 0.7);
    ctx.lineTo(x + GRASS_SPACING, top + 1);
    ctx.closePath();
    ctx.fill();
  }
  // zegar: tło lekko niebieszczeje
  if (slowUntil > now) { ctx.fillStyle = SLOWMO_TINT; ctx.fillRect(0, 0, VIEW_W, VIEW_H); }
}

// ===== Rysowanie: tekst, kształty pomocnicze =====
function drawText(txt, x, y, size, color, align, outline) {
  ctx.font = "bold " + size + "px " + FONT;
  ctx.textAlign = align || "center";
  ctx.textBaseline = "alphabetic";
  if (outline !== false) {
    ctx.lineWidth = Math.max(3, size * 0.14); ctx.lineJoin = "round";
    ctx.strokeStyle = PAL.textOutline; ctx.strokeText(txt, x, y);
  }
  ctx.fillStyle = color || PAL.text;
  ctx.fillText(txt, x, y);
  ctx.textAlign = "left";
}

function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function drawHeart(x, y, s, filled) {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.32);
  ctx.bezierCurveTo(x, y, x - s * 0.5, y, x - s * 0.5, y + s * 0.34);
  ctx.bezierCurveTo(x - s * 0.5, y + s * 0.62, x, y + s * 0.84, x, y + s);
  ctx.bezierCurveTo(x, y + s * 0.84, x + s * 0.5, y + s * 0.62, x + s * 0.5, y + s * 0.34);
  ctx.bezierCurveTo(x + s * 0.5, y, x, y, x, y + s * 0.32);
  ctx.closePath();
  if (filled) { ctx.fillStyle = PAL.heart; ctx.fill(); }
  ctx.lineWidth = 2.5; ctx.strokeStyle = "rgba(0,0,0,.5)"; ctx.stroke();
}
function drawFuelBar(x, y, w, h, pct, warn) {
  ctx.fillStyle = "rgba(0,0,0,.35)"; roundRect(x, y, w, h, h / 2); ctx.fill();
  const g = ctx.createLinearGradient(x, y, x + w, y);
  g.addColorStop(0, warn ? PAL.fuelWarnA : PAL.fuelA);
  g.addColorStop(1, warn ? PAL.fuelWarnB : PAL.fuelB);
  ctx.fillStyle = g;
  roundRect(x + 2, y + 2, Math.max(0, (w - 4) * pct), h - 4, (h - 4) / 2); ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = "rgba(255,255,255,.75)";
  roundRect(x, y, w, h, h / 2); ctx.stroke();
}

// Ikony power-upów rysowane kształtami (bez PNG). Środek (cx, cy), rozmiar s.
function drawPowerIcon(type, cx, cy, s) {
  ctx.save();
  ctx.lineCap = "butt";
  if (type === "shield") {
    ctx.beginPath(); ctx.arc(cx, cy, s / 2, 0, TAU);
    ctx.fillStyle = PAL.shield; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = "#ffffff"; ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, s * 0.28, -Math.PI * 0.8, Math.PI * 0.1); ctx.stroke();
  } else if (type === "magnet") {
    const r = s * 0.26;
    ctx.lineWidth = s * 0.2;
    ctx.strokeStyle = PAL.magnet;
    ctx.beginPath();
    ctx.moveTo(cx - r, cy - s * 0.12); ctx.lineTo(cx - r, cy);
    ctx.arc(cx, cy, r, Math.PI, 0, true);
    ctx.lineTo(cx + r, cy - s * 0.12);
    ctx.stroke();
    ctx.strokeStyle = PAL.magnetTip;
    ctx.beginPath();
    ctx.moveTo(cx - r, cy - s * 0.12); ctx.lineTo(cx - r, cy - s * 0.36);
    ctx.moveTo(cx + r, cy - s * 0.12); ctx.lineTo(cx + r, cy - s * 0.36);
    ctx.stroke();
  } else if (type === "clock") {
    ctx.beginPath(); ctx.arc(cx, cy, s / 2, 0, TAU);
    ctx.fillStyle = "#ffffff"; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = PAL.clock; ctx.stroke();
    ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx, cy - s * 0.28);
    ctx.moveTo(cx, cy); ctx.lineTo(cx + s * 0.2, cy); ctx.stroke();
  }
  ctx.restore();
}

// ===== Rysowanie: świat =====
function drawFlame(vxN) {
  const len = Math.max(0.4, (1 + FLAME_PULSE * Math.sin(clock * FLAME_FREQ)) * (1 + vxN * FLAME_VX_K)) * FLAME_LEN;
  ctx.save();
  for (const L of FLAME_LAYERS) {
    const l = len * L.len, w = FLAME_W * L.wid;
    const cx = -rocket.w / 2 * FLAME_ANCHOR - l / 2;
    ctx.save();
    ctx.translate(cx, 0);
    ctx.scale(l / 2, w / 2);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, L.color);
    g.addColorStop(1, L.color + "00");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, 1, 0, TAU); ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

// Sprite rakiety obrócony nosem w prawo (rocket.png celuje w górę).
function drawRocketSprite(w, h) {
  ctx.save();
  ctx.rotate(ROCKET_SPRITE_ROT);
  drawSprite("rocket", -w / 2, -h / 2, w, h, starAlpha > 0.3 ? ROCKET_GLOW : null);
  ctx.restore();
}

function drawRocket(now) {
  const vyN = clamp(rocket.vy / rocket.speed, -1, 1), vxN = clamp(rocket.vx / rocket.speed, -1, 1);
  const bob = Math.sin(clock * BOB_FREQ) * BOB_AMP * (1 - Math.abs(vyN));
  const cx = rocket.x + rocket.w / 2, cy = rocket.y + rocket.h / 2 + bob;
  const blink = !paused && now < invulnUntil && ((now / BLINK_MS) | 0) % 2 === 0;
  ctx.save();
  if (blink) ctx.globalAlpha = BLINK_ALPHA;
  ctx.translate(cx, cy);
  ctx.rotate(vyN * TILT_MAX);
  drawFlame(vxN);
  drawRocketSprite(rocket.w, rocket.h);
  ctx.restore();

  if (shieldUntil > now) {                 // pulsujący pierścień tarczy
    const left = (shieldUntil - now) / 1000;
    if (left > SHIELD_WARN_S || ((now / BLINK_MS) | 0) % 2 === 0) {
      const pr = rocket.w * 0.75 * (1 + 0.06 * Math.sin(clock * 8));
      ctx.beginPath(); ctx.arc(cx, cy, pr, 0, TAU);
      ctx.fillStyle = "rgba(79,195,247,.18)"; ctx.fill();
      ctx.lineWidth = 4; ctx.strokeStyle = PAL.shield; ctx.stroke();
    }
  }
}

function drawObjects() {
  for (const o of objects) {
    if (o.power) {
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,.35)"; ctx.shadowBlur = SHADOW_BLUR;
      const s = o.w * (1 + 0.08 * Math.sin(clock * 6 + o.phase));
      drawPowerIcon(o.type, o.x + o.w / 2, o.y + o.h / 2, s);
      ctx.restore();
    } else if (o.pulse) {
      const k = 1 + FIRE_PULSE * Math.sin(clock * FIRE_FREQ + o.phase);
      const w = o.w * k, h = o.h * k;
      drawSprite(o.type, o.x + (o.w - w) / 2, o.y + (o.h - h) / 2, w, h);
    } else {
      drawSprite(o.type, o.x, o.y, o.w, o.h);
    }
  }
}

// ===== Rysowanie: HUD =====
function drawSpeakerOff(x, y) {
  ctx.save();
  ctx.fillStyle = PAL.text;
  ctx.beginPath();
  ctx.moveTo(x, y + 7); ctx.lineTo(x + 7, y + 7); ctx.lineTo(x + 15, y); ctx.lineTo(x + 15, y + 22);
  ctx.lineTo(x + 7, y + 15); ctx.lineTo(x, y + 15); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = PAL.fuelWarnA; ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.moveTo(x - 3, y + 24); ctx.lineTo(x + 20, y - 2); ctx.stroke();
  ctx.restore();
}

function drawHUD(now) {
  // panel: serca + paliwo
  ctx.fillStyle = PAL.panel; roundRect(HUD.x, HUD.y, HUD.w, HUD.h, HUD.radius); ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = PAL.panelEdge; roundRect(HUD.x, HUD.y, HUD.w, HUD.h, HUD.radius); ctx.stroke();

  const pulseT = Math.max(0, 1 - (now - heartPulseAt) / HUD.heartPulseMs);
  const hs = 1 + HUD.heartPulseK * pulseT;
  for (let i = 0; i < MAX_LIVES; i++) {
    const hx = HUD.x + HUD.pad + HUD.heartSize / 2 + i * HUD.heartGap;
    const hy = HUD.y + HUD.heartRowY;
    ctx.save();
    ctx.translate(hx, hy + HUD.heartSize / 2); ctx.scale(hs, hs); ctx.translate(-hx, -(hy + HUD.heartSize / 2));
    drawHeart(hx, hy, HUD.heartSize, i < rocket.lives);
    ctx.restore();
  }

  const warn = rocket.fuel < FUEL_WARN;
  const fy = HUD.y + HUD.fuelRowY;
  drawSprite("fuel", HUD.x + HUD.pad - 4, fy - 2, HUD.fuelIcon, HUD.fuelIcon);
  ctx.save();
  if (warn) ctx.globalAlpha = 0.65 + 0.35 * Math.sin(clock * HUD.fuelWarnPulse);
  drawFuelBar(HUD.x + HUD.fuelBarX, fy, HUD.fuelBarW - HUD.pad, HUD.fuelBarH, clamp(rocket.fuel / MAX_FUEL, 0, 1), warn);
  ctx.restore();
  if (warn && state === STATE.PLAY && !paused) {
    ctx.save();
    ctx.globalAlpha = 0.6 + 0.4 * Math.sin(clock * HUD.fuelWarnPulse);
    drawText("PALIWO!", VIEW_W / 2, 130, 40, PAL.fuelWarnA);
    ctx.restore();
  }

  // punkty, poziom, metry
  drawText(String(Math.floor(score)), HUD.scoreX, HUD.scoreY, HUD.scoreSize, PAL.text, "right");
  drawText("POZIOM " + level, HUD.scoreX, HUD.scoreY + HUD.subGap, HUD.subSize, PAL.text, "right");
  drawText(Math.floor(distance) + " m", HUD.scoreX, HUD.scoreY + HUD.subGap * 2, HUD.subSize, PAL.text, "right");
  if (muted) drawSpeakerOff(VIEW_W - 36, HUD.scoreY + HUD.subGap * 2 + 14);
  if (kidMode) drawText("tryb bez przegrywania", VIEW_W - 16, HUD.scoreY + HUD.subGap * 3 + 14, HUD.subSize - 4, PAL.gold, "right");

  // aktywne power-upy: ikona + malejący pierścień czasu
  const act = [
    { type: "shield", until: shieldUntil, total: SHIELD_SEC },
    { type: "magnet", until: magnetUntil, total: MAGNET_SEC },
    { type: "clock",  until: slowUntil,   total: SLOWMO_SEC }
  ].filter((a) => a.until > now);
  act.forEach((a, i) => {
    const cx = HUD.x + HUD.powerSize / 2 + i * HUD.powerGap + 4, cy = HUD.powerY + HUD.powerSize / 2;
    const frac = clamp((a.until - now) / (a.total * 1000), 0, 1);
    ctx.fillStyle = PAL.panel; ctx.beginPath(); ctx.arc(cx, cy, HUD.powerSize / 2 + 5, 0, TAU); ctx.fill();
    drawPowerIcon(a.type, cx, cy, HUD.powerSize * 0.7);
    ctx.lineWidth = 3; ctx.strokeStyle = PAL.text;
    ctx.beginPath(); ctx.arc(cx, cy, HUD.powerSize / 2 + 3, -Math.PI / 2, -Math.PI / 2 + TAU * frac); ctx.stroke();
  });
}

// ===== Rysowanie: ekrany =====
function pulseAlpha(speed) { return 0.6 + 0.4 * Math.sin(clock * speed); }

function legendLabel(t) {
  if (t.fuel > 0) return "paliwo";
  if (t.heal > 0) return "+" + t.heal + " życie";
  return "punkty";
}

function drawMenu() {
  ctx.fillStyle = PAL.dim; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawText("RAKIETA", VIEW_W / 2, 95, 84, PAL.gold);

  // rakieta na środku (lekko buja się)
  ctx.save();
  ctx.translate(VIEW_W / 2, 175 + Math.sin(clock * BOB_FREQ) * 6);
  drawFlame(0);
  drawRocketSprite(ROCKET_W * 1.4, ROCKET_H * 1.4);
  ctx.restore();

  // legenda budowana z TYPES: zawsze zgadza się z rozgrywką (przełączniki balonu i samolotu)
  const I = LEGEND_ICON;
  const goods = TYPES.filter((t) => !t.damage);
  const bads = TYPES.filter((t) => t.damage > 0);
  goods.forEach((t, i) => {
    const y = 255 + i * 42;
    drawSprite(t.type, 150, y, I, I);
    drawText(legendLabel(t), 200, y + 27, 26, PAL.text, "left");
  });
  drawText("uważaj!", 575, 280, 30, PAL.fuelWarnA);
  bads.forEach((t, i) => {
    drawSprite(t.type, 470 + (i % 2) * 80, 295 + Math.floor(i / 2) * 55, I + 8, I + 8);
  });

  drawText("Strzałki / WASD albo palec — steruj rakietą", VIEW_W / 2, 425, 20, PAL.text);
  ctx.save();
  ctx.globalAlpha = pulseAlpha(4);
  drawText("NACIŚNIJ SPACJĘ albo KLIKNIJ", VIEW_W / 2, 485, 38, PAL.text);
  ctx.restore();
  drawText("Tryb bez przegrywania: " + (kidMode ? "WŁĄCZONY" : "wyłączony") + " (K)", VIEW_W / 2, 530, 20, kidMode ? PAL.gold : PAL.text);
  drawText("Dźwięk: " + (muted ? "WYŁĄCZONY" : "włączony") + " (M)", VIEW_W / 2, 558, 20, PAL.text);
}

function drawOver(now) {
  ctx.fillStyle = "rgba(0,0,0,.55)"; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawText("KONIEC GRY", VIEW_W / 2, 140, 64, "#ffdddd");
  drawText(String(Math.floor(score)), VIEW_W / 2, 270, 110, PAL.text);
  drawText("punkty", VIEW_W / 2, 305, 24, PAL.text);
  drawText(isNewBest ? "NOWY REKORD!" : "Rekord: " + best, VIEW_W / 2, 350, 32, PAL.gold);
  drawText(DEATH_TEXT[deathCause] || "Koniec lotu!", VIEW_W / 2, 405, 30, PAL.hit);
  const ready = now - overSince >= OVER_LOCK_MS;
  ctx.save();
  ctx.globalAlpha = ready ? pulseAlpha(4) : 0.25;
  drawText("NACIŚNIJ SPACJĘ albo KLIKNIJ", VIEW_W / 2, 500, 36, PAL.text);
  ctx.restore();
}

function drawBanner() {
  if (!banner) return;
  const fade = clamp((BANNER_SEC - banner.age) / 0.4, 0, 1);
  const pop = 1 + 0.4 * Math.max(0, 1 - banner.age / BANNER_POP_SEC);
  ctx.save();
  ctx.globalAlpha = fade;
  ctx.translate(VIEW_W / 2, 230); ctx.scale(pop, pop);
  drawText(banner.text, 0, 0, BANNER_SIZE, banner.color);
  ctx.restore();
}

// Przycisk pauzy — dwie białe belki w półprzezroczystym kole. Rysowany po restore(),
// więc nie trzęsie się z resztą świata.
function drawPauseButton() {
  const b = PAUSE_BTN, cx = b.x + b.s / 2, cy = b.y + b.s / 2;
  ctx.save();
  ctx.fillStyle = PAUSE_DIM;
  ctx.beginPath(); ctx.arc(cx, cy, b.s / 2, 0, TAU); ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = PAL.panelEdge;
  ctx.beginPath(); ctx.arc(cx, cy, b.s / 2, 0, TAU); ctx.stroke();
  ctx.fillStyle = PAL.text;
  ctx.fillRect(cx - b.s * 0.18, cy - b.s * 0.22, b.s * 0.11, b.s * 0.44);
  ctx.fillRect(cx + b.s * 0.07, cy - b.s * 0.22, b.s * 0.11, b.s * 0.44);
  ctx.restore();
}

// Ekran pauzy: zielone koło z trójkątem PLAY = "dotknij, żeby grać dalej".
// Symbol nośny dla dziecka, które jeszcze nie czyta płynnie; tekst jest dodatkiem.
function drawPause() {
  ctx.fillStyle = PAUSE_DIM; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawText("PAUZA", VIEW_W / 2, PAUSE_TITLE_Y, 64, PAL.gold);
  const cx = VIEW_W / 2, cy = PAUSE_PLAY_Y, r = PAUSE_PLAY_R * (1 + 0.04 * Math.sin(clock * 4));
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU);
  ctx.fillStyle = PAUSE_PLAY_COLOR; ctx.fill();
  ctx.lineWidth = 6; ctx.strokeStyle = "#ffffff"; ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.28, cy - r * 0.45);
  ctx.lineTo(cx - r * 0.28, cy + r * 0.45);
  ctx.lineTo(cx + r * 0.50, cy);
  ctx.closePath();
  ctx.fillStyle = "#ffffff"; ctx.fill();
  ctx.restore();
  ctx.save(); ctx.globalAlpha = pulseAlpha(4);
  drawText("DOTKNIJ, ŻEBY GRAĆ DALEJ", VIEW_W / 2, PAUSE_HINT_Y, 34, PAL.text);
  ctx.restore();
  drawText("albo SPACJA / P", VIEW_W / 2, PAUSE_KEYS_Y, 20, PAL.text);
}

function draw() {
  const now = gameNow();
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  drawSky();
  // świat z wstrząsem; HUD i ekrany rysujemy PO restore(), żeby się nie trzęsły
  ctx.save();
  if (shakeAmount > SHAKE_MIN) ctx.translate(rand(-shakeAmount, shakeAmount), rand(-shakeAmount, shakeAmount));
  drawBackdrop(now);
  drawObjects();
  drawParticles();
  if (state !== STATE.MENU) drawRocket(now);
  drawFloaters();
  ctx.restore();

  if (paused) drawPause();                   // nakładka PRZED HUD, żeby serca i paliwo zostały czytelne
  if (state === STATE.PLAY) drawHUD(now);    // ekran końca pokazuje tylko swoją treść
  if (state === STATE.PLAY && !paused) drawPauseButton();
  if (state === STATE.MENU) drawMenu();
  if (state === STATE.OVER) drawOver(now);
  if (!paused) drawBanner();                 // banner nie jest naliczany w pauzie — zamarzłby na "POZIOM 3!" na środku

  if (flashAmount > 0 && flashColor) {
    ctx.globalAlpha = Math.min(1, flashAmount);
    ctx.fillStyle = flashColor;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.globalAlpha = 1;
  }
}

// ===== Pętla =====
function drawCrash() {
  ctx.fillStyle = "rgba(0,0,0,.7)"; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawText("Ups! Coś poszło nie tak.", VIEW_W / 2, VIEW_H / 2 - 10, 36, PAL.text);
  drawText("Naciśnij spację, żeby zagrać jeszcze raz.", VIEW_W / 2, VIEW_H / 2 + 30, 22, PAL.text);
}

function loop(ts) {
  try {
    if (!lastTime) lastTime = ts;
    const dt = Math.min(MAX_DT, (ts - lastTime) / 1000);
    lastTime = ts;

    if (crashed) {
      // Po awarii świata nie liczymy, ale zegar gry musi iść — inaczej OVER_LOCK_MS
      // nigdy nie minie i ekran awarii nie da się zrestartować.
      gameTimeMs += dt * 1000;
      drawCrash();
    } else if (paused) {
      // Świat stoi: gameTimeMs zamrożony, więc tarcza, nietykalność i odstęp
      // power-upów nie mijają. clock chodzi dalej — tylko animacje UI.
      clock += dt;
      draw();
    } else {
      gameTimeMs += dt * 1000;
      clock += dt;
      update(dt);
      draw();
    }
  } catch (err) {
    state = STATE.OVER;
    overSince = gameNow();
    if (!crashed) {
      crashed = true;
      console.error("Błąd w pętli gry:", err);   // logujemy RAZ
      resizeCanvas();                             // czyści też stos save/restore po przerwanym rysowaniu
    }
  }
  requestAnimationFrame(loop);   // BEZWARUNKOWO — pętla nigdy nie umiera
}

// ===== Bootstrap =====
best = loadBest();
kidMode = loadKid();
resetGame();
state = STATE.MENU;
requestAnimationFrame(loop);
