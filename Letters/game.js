"use strict";
// Literkowy Trener: znajdź literę na klawiaturze.

// ===== Ustawienia rozgrywki =====
const TASKS_PER_ROUND = 5;
const LETTERS_PER_TASK = 5;               // poziomy 1 i 2: tyle liter do jednej gwiazdki
const LONGEST_WORD = 6;                   // poziom 3: dłuższych słów nie losujemy
const HINT_AFTER_SEC = { 1: 0, 2: 5, 3: 6 };  // po tym czasie klawisz się podświetla
const TURTLE_SEC_PER_LETTER = { 1: 4.5, 2: 5, 3: 4 };
const NEXT_LETTER_SEC = 0.55;
const NEXT_TASK_SEC = 1.6;
const ROWS = ["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"];
const RIGHT_HAND = "YUIOPHJKLNM";

const { pic, el, sounds, react, random, pick, shuffled } = GameKit;
const $ = (id) => document.getElementById(id);
const wordEl = $("word"), picEl = $("taskPic"), keyboardEl = $("keyboard"), trackEl = $("track");

const kit = GameKit.create({
  id: "letters",
  title: "Literkowy Trener",
  intro: "Znajdź na klawiaturze literę z żółtego pola i naciśnij ją.",
  levels: ["Klawisz się świeci", "Szukam bez pomocy", "Piszę całe słowa"],
  options: [
    { key: "turtle", label: "Ścigam się z żółwiem" },
    { key: "blank", label: "Klawiatura na ekranie bez liter" }
  ],
  roundSize: TASKS_PER_ROUND,
  onStart: () => { results = []; keyboardEl.classList.toggle("is-blank", settings.blank); nextTask(); },
  onTick: (dt) => update(dt)
});
const { settings } = kit;

// ===== Stan =====
let results = [], deck = [], current = null;
let position = 0;                         // którą literę słowa trzeba nacisnąć
let typed = 0, needed = 1;                // postęp zadania, w literach
let turtleTime = 0, idle = 0, wait = 0, afterWait = null;
let runner, turtle;

// ===== Klawiatura na ekranie =====
const keyEls = new Map();
for (const row of ROWS) {
  const rowEl = el("div", "keyboard__row");
  for (const letter of row) {
    const b = el("button", "key" + (RIGHT_HAND.includes(letter) ? " key--right" : ""), letter);
    b.type = "button"; b.tabIndex = -1;   // gra słucha prawdziwej klawiatury, Tab ma omijać te przyciski
    b.addEventListener("pointerdown", () => press(letter));
    keyEls.set(letter, b);
    rowEl.append(b);
  }
  keyboardEl.append(rowEl);
}
function flash(letter, className) {
  const b = keyEls.get(letter);
  b.classList.add(className, "is-down");
  setTimeout(() => b.classList.remove(className, "is-down"), 260);
}
function showHint(on) {
  for (const [letter, b] of keyEls) b.classList.toggle("is-hint", on && letter === current.word[position]);
}

// ===== Zadania =====
function nextWord() {
  if (!deck.length) deck = shuffled(settings.level === 3 ? WORDS.filter((w) => w.word.length <= LONGEST_WORD) : WORDS);
  const next = deck.pop();
  // na poziomach 1 i 2 pytamy o jedną literę słowa, inną niż przed chwilą
  const before = current && current.word[position];
  current = next;
  position = settings.level === 3 ? 0 : pick([...next.word].map((l, i) => i).filter((i) => next.word[i] !== before));
  picEl.replaceChildren(pic(next));
  drawWord();
  idle = 0;
  showHint(HINT_AFTER_SEC[settings.level] === 0);
  kit.say(`${next.word}. Naciśnij ${next.word[position]}.`);
}
function nextTask() {
  deck = results.length ? deck : [];
  typed = 0; turtleTime = 0; wait = 0;
  trackEl.replaceChildren(el("div", "track__finish"));
  runner = el("div", "runner"); runner.append(pic(pick(RUNNERS)));
  turtle = el("div", "runner runner--turtle"); turtle.append(pic(TURTLE));
  turtle.hidden = !settings.turtle;
  trackEl.append(turtle, runner);
  nextWord();
  needed = settings.level === 3 ? current.word.length : LETTERS_PER_TASK;
  drawTrack();
  kit.setStars(results);
}
function drawWord() {
  wordEl.replaceChildren(...[...current.word].map((letter, i) => {
    const done = settings.level === 3 && i < position;
    return el("span", "letter" + (i === position ? " is-now" : done ? " is-done" : ""), letter);
  }));
}
function place(node, part) { node.style.left = `calc(2vw + ${Math.min(1, part)} * (91vw - 74px))`; }
function drawTrack() {
  place(runner, typed / needed);
  place(turtle, turtleTime / (needed * TURTLE_SEC_PER_LETTER[settings.level]));
}

function press(letter) {
  if (!kit.running || kit.paused || wait > 0 || !keyEls.has(letter)) return;
  if (letter !== current.word[position]) {
    sounds.no();
    flash(letter, "is-bad");
    react(wordEl, "is-no");
    return;
  }
  flash(letter, "is-good");
  GameKit.tone(500 + typed * 60, 0, 0.12);
  typed++; idle = 0;
  if (settings.level === 3) position++;
  else wordEl.children[position].className = "letter is-done";
  if (settings.level === 3) drawWord();
  showHint(false);
  drawTrack();
  if (typed >= needed) finishTask();
  else if (settings.level === 3) showHint(HINT_AFTER_SEC[3] === 0);
  else { wait = NEXT_LETTER_SEC; afterWait = nextWord; }
}
function finishTask() {
  const first = !settings.turtle || turtleTime < needed * TURTLE_SEC_PER_LETTER[settings.level];
  results.push(first);
  kit.addWin();
  kit.setStars(results);
  react(picEl, "is-yes");
  if (first) sounds.happy(); else sounds.ready();
  wait = NEXT_TASK_SEC;
  afterWait = () => { if (results.length < TASKS_PER_ROUND) nextTask(); else endRound(); };
}
function endRound() {
  const won = results.filter(Boolean).length;
  kit.finish(settings.turtle && won < TASKS_PER_ROUND ? "Dobry bieg!" : "Wszystkie litery znalezione!", settings.turtle
    ? `Szybciej od żółwia: ${won} z ${TASKS_PER_ROUND}. Zadania od początku: ${kit.total}.`
    : `Zadania zrobione od początku: ${kit.total}.`);
}

window.addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.key.length !== 1 || !kit.running || kit.paused || e.repeat) return;
  // ą, ć, ł... liczymy jak a, c, l, żeby przypadkowy Alt nie przeszkadzał
  const letter = e.key.toUpperCase().replace("Ł", "L").normalize("NFD")[0];
  if (keyEls.has(letter)) { e.preventDefault(); press(letter); }
});

// ===== Zegar gry =====
function update(dt) {
  if (wait > 0) {
    wait -= dt;
    if (wait <= 0) { wait = 0; afterWait(); }
    return;
  }
  idle += dt;
  if (idle >= HINT_AFTER_SEC[settings.level]) showHint(true);
  if (settings.turtle) { turtleTime += dt; drawTrack(); }
}

// Przykład widoczny za ekranem startowym
current = WORDS[0]; position = 0;
picEl.append(pic(current));
drawWord();
