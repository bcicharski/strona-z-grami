"use strict";
// Menu główne: rekordy na klawiszach, skróty 1-7 i spacja, eksport i import postępów.
(function () {
  const statusEl = document.getElementById("status");
  const fileInput = document.getElementById("importFile");
  const randomBtn = document.getElementById("randomBtn");
  const games = [...document.querySelectorAll("a.key")];

  function showStatus(text, isError) {
    statusEl.textContent = text;
    statusEl.classList.toggle("status--error", Boolean(isError));
  }
  function refresh() {
    for (const k of document.querySelectorAll(".is-pressed")) k.classList.remove("is-pressed");
    opening = false;
    const progress = GameProgress.load();
    try { GameProgress.save(progress); } catch { /* bez zapisu menu nadal działa */ }
    for (const el of document.querySelectorAll("[data-best]")) {
      const best = progress.games[el.dataset.best].best || 0;
      el.hidden = best === 0;
      el.textContent = el.dataset.label + ": " + best;
    }
  }

  // Klawisz na ekranie wciska się tak samo jak prawdziwy, potem otwiera się gra
  let opening = false;
  function open(key) {
    if (opening) return;
    opening = true;
    key.classList.add("is-pressed");
    setTimeout(() => { location.href = key.href; }, 180);
  }
  function openRandom() {
    if (opening) return;
    randomBtn.classList.add("is-pressed");
    open(games[Math.floor(Math.random() * games.length)]);
  }
  randomBtn.addEventListener("click", openRandom);
  window.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey || e.repeat) return;
    if (document.querySelector("dialog[open]")) return;   // cyfry trafiają do ustawień
    const key = games.find((g) => g.dataset.key === e.key);
    if (key) open(key);
    // na zaznaczonym przycisku spacja ma zrobić to, co ten przycisk
    if (e.code === "Space" && !(document.activeElement instanceof HTMLButtonElement)) { e.preventDefault(); openRandom(); }
  });

  document.getElementById("exportBtn").addEventListener("click", () => {
    const url = URL.createObjectURL(new Blob([GameProgress.exportText()], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "postepy-gry-" + new Date().toISOString().slice(0, 10) + ".json";
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showStatus("Plik z postępami trafia do pobranych plików.");
  });
  document.getElementById("importBtn").addEventListener("click", () => fileInput.click());
  fileInput.addEventListener("change", () => {
    const file = fileInput.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        GameProgress.importText(reader.result);
        refresh();
        showStatus("Postępy wczytane. Z każdego rekordu został wyższy wynik.");
      } catch (err) {
        showStatus(err.message + " Nic nie zostało zmienione. Wybierz plik zapisany przyciskiem Eksportuj.", true);
      }
    };
    reader.onerror = () => showStatus("Nie udało się odczytać pliku. Spróbuj wybrać go jeszcze raz.", true);
    reader.readAsText(file);
    fileInput.value = "";                 // pozwala wybrać ten sam plik drugi raz
  });

  // pageshow działa też przy powrocie przyciskiem Wstecz
  window.addEventListener("pageshow", refresh);
})();
