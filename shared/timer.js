"use strict";
// Minutnik: ile czasu dziecko może grać. Działa na każdej stronie.
// Musi być wczytany w <head>, przed skryptem gry: przerwa zatrzymuje grę
// z zewnątrz (klatki animacji i klawisze), więc gry nic o niej nie wiedzą.
(function () {
  const STORAGE_KEY = "gry-minutnik";
  const MAX_MINUTES = 240;
  const WARN_MS = 2 * 60 * 1000;           // od tej chwili czas robi się żółty
  const ADD_MINUTES = [5, 10, 15, 30];     // przyciski po wpisaniu PIN-u

  const isMinutes = (v) => Number.isInteger(v) && v >= 1 && v <= MAX_MINUTES;
  const isPin = (v) => typeof v === "string" && /^\d{4,6}$/.test(v);

  // ===== Zapis =====
  // left: ile ms zostało, at: kiedy ostatnio odjęto czas, pin: "" to brak PIN-u
  let memory = null;                       // zapas, gdy przeglądarka nie daje zapisywać
  function load() {
    let raw = memory;
    if (!raw) try { raw = JSON.parse(localStorage.getItem(STORAGE_KEY)); } catch { /* brak dostępu albo uszkodzony zapis */ }
    raw = raw || {};
    const minutes = isMinutes(raw.minutes) ? raw.minutes : 30;
    return {
      on: raw.on === true,
      minutes,
      left: Number.isFinite(raw.left) ? Math.max(0, raw.left) : minutes * 60000,
      at: Number.isFinite(raw.at) ? raw.at : 0,
      paused: raw.paused === true,
      visible: raw.visible !== false,
      pin: isPin(raw.pin) ? raw.pin : ""
    };
  }
  function save(state) {                   // zwraca false, gdy nie udało się zapisać
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); memory = null; return true; } catch { memory = state; return false; }
  }
  function change(fields) {
    const ok = save({ ...load(), ...fields });
    refresh();
    return ok;
  }

  // ===== Zatrzymanie gry =====
  let locked = false;
  const waiting = [];
  const nextFrame = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (callback) => nextFrame((now) => {
    if (locked) waiting.push(callback); else callback(now);
  });
  // Puszczenie klawisza przechodzi dalej, żeby auto nie jechało samo po przerwie
  for (const type of ["keydown", "keypress"]) {
    window.addEventListener(type, (e) => { if (locked) e.stopImmediatePropagation(); }, true);
  }

  // ===== Odliczanie =====
  let lastTick = performance.now();
  let held = false;                        // otwarte ustawienia nie zużywają czasu
  function tick() {
    const now = performance.now(), passed = now - lastTick;
    lastTick = now;
    const state = load();
    if (state.on && !state.paused && !held && !document.hidden && state.left > 0) {
      // Druga otwarta karta też odlicza, dlatego liczy się czas od wspólnego "at"
      const at = Date.now(), shared = at - state.at;
      state.left = Math.max(0, state.left - Math.min(passed, shared >= 0 ? shared : passed, 5000));
      state.at = at;
      save(state);
    }
    refresh(state);
  }

  // ===== Widok =====
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function button(className, text, onClick) {
    const b = el("button", className, text);
    b.type = "button";
    b.addEventListener("click", onClick);
    return b;
  }
  function format(ms) {
    const s = Math.ceil(ms / 1000);
    return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
  }

  let widget, timeBtn, timeText, screen, view = "";

  function buildWidget() {
    widget = el("div", "gz-timer");
    timeBtn = button("gz-timer__time", undefined, () => { timeBtn.blur(); change({ visible: !load().visible }); });
    timeText = el("span", "gz-timer__text");
    timeBtn.append(timeText);
    const pauseBtn = button("gz-timer__pause", undefined, () => { pauseBtn.blur(); tick(); change({ paused: true }); });
    pauseBtn.title = "Przerwa";
    pauseBtn.setAttribute("aria-label", "Przerwa: zatrzymaj grę i czas");
    widget.append(timeBtn, pauseBtn);
    document.querySelector("[data-gz-timer]").append(widget);
  }

  // Ciemny ekran jest obok <body>, żeby dało się wyłączyć całą stronę pod spodem
  function buildScreen() {
    screen = el("div", "gz-break");
    screen.hidden = true;
    screen.setAttribute("role", "dialog");
    screen.setAttribute("aria-modal", "true");
    for (const type of ["pointerdown", "click"]) screen.addEventListener(type, (e) => e.stopPropagation());
    document.documentElement.append(screen);
  }

  function showPause() {
    screen.setAttribute("aria-label", "Przerwa");
    screen.replaceChildren(button("gz-break__btn gz-break__btn--big", "Gram dalej", () => change({ paused: false })));
    screen.firstElementChild.focus();
  }

  function showEnd() {
    screen.setAttribute("aria-label", "Koniec czasu");
    if (!load().pin) { showAddTime(); return; }
    const form = el("form", "gz-break__form"), label = el("label", "gz-break__label", "PIN dorosłego");
    const input = pinInput("gz-break__pin");
    const error = el("p", "gz-break__error");
    error.setAttribute("role", "alert");
    label.append(input);
    const submit = el("button", "gz-break__btn", "Odblokuj");
    form.append(el("p", "gz-break__title", "Koniec czasu"), label, error, submit);
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (checkPin(input.value)) { showAddTime(); return; }
      error.textContent = "Zły PIN. Spróbuj jeszcze raz.";
      input.value = "";
      input.focus();
    });
    screen.replaceChildren(form);
    input.focus();
  }

  // Po dodaniu czasu gra czeka na przerwie, aż dziecko samo kliknie "Gram dalej"
  function showAddTime() {
    const box = el("div", "gz-break__form"), row = el("div", "gz-break__row");
    const add = (minutes) => change({ left: minutes * 60000, at: Date.now(), paused: true });
    const full = load().minutes;
    for (const m of ADD_MINUTES) if (m !== full) row.append(button("gz-break__btn", m + " min", () => add(m)));
    row.append(button("gz-break__btn", "Cały czas: " + full + " min", () => add(full)));
    box.append(
      el("p", "gz-break__title", "Koniec czasu"), el("p", "gz-break__label", "Dorosły: ile czasu dodać?"), row,
      button("gz-break__btn", "Wyłącz minutnik", () => change({ on: false, paused: false })));
    screen.replaceChildren(box);
    row.firstElementChild.focus();
  }

  function refresh(state = load()) {
    const next = !state.on ? "" : state.left <= 0 ? "end" : state.paused ? "pause" : "";
    locked = next !== "";
    if (!locked) for (const callback of waiting.splice(0)) window.requestAnimationFrame(callback);
    if (!screen) return;                   // strona jeszcze się wczytuje

    widget.hidden = !state.on;
    timeText.hidden = !state.visible;
    timeText.textContent = format(state.left);
    timeBtn.classList.toggle("is-warn", state.visible && state.left <= WARN_MS);
    timeBtn.title = state.visible ? "Ukryj czas" : "Pokaż czas";
    timeBtn.setAttribute("aria-label", state.visible ? "Zostało " + format(state.left) + ". Ukryj czas" : "Pokaż czas");

    if (next === view) return;
    view = next;
    screen.hidden = !locked;
    document.body.inert = locked;
    if (next === "pause") showPause();
    else if (next === "end") showEnd();
    else screen.replaceChildren();
  }

  // Pole na PIN: tylko cyfry. Nie type="password", bo przeglądarka
  // zaproponowałaby zapamiętanie kodu i potem podpowiedziała go dziecku.
  function pinInput(className) {
    const input = el("input", className + " gz-pin");
    input.type = "text";
    input.inputMode = "numeric";
    input.autocomplete = "off";
    input.maxLength = 6;
    input.addEventListener("input", () => { input.value = input.value.replace(/\D/g, ""); });
    return input;
  }
  const checkPin = (text) => load().pin === "" || load().pin === text;

  window.GameTimer = {
    MAX_MINUTES, load, change, checkPin, isMinutes, isPin, format,
    hold(value) { tick(); held = value; }
  };

  refresh();
  document.addEventListener("DOMContentLoaded", () => { buildWidget(); buildScreen(); refresh(); });
  setInterval(tick, 500);
  document.addEventListener("visibilitychange", () => { lastTick = performance.now(); });
  window.addEventListener("pagehide", tick);
  window.addEventListener("pageshow", tick);
})();
