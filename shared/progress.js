// Postępy gracza: jeden obiekt w localStorage + eksport i import pliku JSON.
// Zwykły skrypt (nie moduł), bo moduły nie działają z file://.
(function () {
  "use strict";

  const STORAGE_KEY = "gry-postepy";
  const APP_ID = "strona-z-grami";
  const VERSION = 1;

  const GAME_IDS = ["snake", "rocket", "pancakes", "maze", "race", "letters", "aim"];

  // Istniejące gry zapisują dane pod własnymi kluczami i ich nie zmieniamy.
  // Tu jest opis, jak przełożyć te klucze na wspólny obiekt i z powrotem.
  const isScore = (v) => Number.isSafeInteger(v) && v >= 0;
  const LEGACY_FIELDS = [
    { game: "snake", field: "best", key: "snake-best", valid: isScore, read: Number, write: String },
    { game: "snake", field: "speed", key: "snake-speed", valid: (v) => isScore(v) && v <= 3, read: Number, write: String },
    { game: "snake", field: "cols", key: "snake-cols", valid: (v) => isScore(v) && v >= 17 && v <= 300, read: Number, write: String },
    { game: "rocket", field: "best", key: "rocketBest", valid: isScore, read: Number, write: String },
    { game: "rocket", field: "kidMode", key: "rocketKid", valid: (v) => typeof v === "boolean", read: (s) => s === "1", write: (v) => (v ? "1" : "0") }
  ];

  function readKey(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  }

  function isObject(v) {
    return v !== null && typeof v === "object" && !Array.isArray(v);
  }

  // Zwraca czysty obiekt: tylko znane gry, tylko poprawne pola.
  function normalize(raw) {
    const games = {};
    const source = isObject(raw) && isObject(raw.games) ? raw.games : {};
    for (const id of GAME_IDS) {
      games[id] = isObject(source[id]) ? { ...source[id] } : {};
      if ("best" in games[id] && !isScore(games[id].best)) delete games[id].best;
    }
    for (const f of LEGACY_FIELDS) {
      if (f.field in games[f.game] && !f.valid(games[f.game][f.field])) delete games[f.game][f.field];
    }
    return { app: APP_ID, version: VERSION, games };
  }

  // Wczytuje postępy i dociąga aktualne dane z kluczy istniejących gier.
  function load() {
    let raw = null;
    try { raw = JSON.parse(readKey(STORAGE_KEY)); } catch { /* uszkodzony zapis: zaczynamy od pustego */ }
    const progress = normalize(raw);
    for (const f of LEGACY_FIELDS) {
      const text = readKey(f.key);
      if (text === null) continue;
      const value = f.read(text);
      if (f.valid(value)) progress.games[f.game][f.field] = value;
    }
    return progress;
  }

  // Rzuca wyjątek, gdy przeglądarka nie pozwala zapisać.
  function save(progress) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    for (const f of LEGACY_FIELDS) {
      const value = progress.games[f.game][f.field];
      if (value !== undefined) localStorage.setItem(f.key, f.write(value));
    }
  }

  // Import łączy dane: ustawienia z pliku, a z rekordów zostaje wyższy.
  function merge(current, incoming) {
    const result = normalize(current);
    for (const id of GAME_IDS) {
      const best = Math.max(current.games[id].best || 0, incoming.games[id].best || 0);
      result.games[id] = { ...current.games[id], ...incoming.games[id] };
      if (best > 0) result.games[id].best = best;
    }
    return result;
  }

  function exportText() {
    return JSON.stringify({ ...load(), exportedAt: new Date().toISOString() }, null, 2);
  }

  function importText(text) {
    let raw;
    try { raw = JSON.parse(text); } catch { throw new Error("To nie jest plik JSON z postępami."); }
    if (!isObject(raw) || raw.app !== APP_ID || !isObject(raw.games)) {
      throw new Error("To nie jest plik z postępami z tej strony.");
    }
    if (raw.version !== VERSION) throw new Error("Ten plik pochodzi z innej wersji strony.");
    const merged = merge(load(), normalize(raw));
    try { save(merged); } catch { throw new Error("Przeglądarka nie pozwala zapisać postępów."); }
    return merged;
  }

  window.GameProgress = { load, save, exportText, importText };
})();
