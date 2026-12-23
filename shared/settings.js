"use strict";
// Okno ustawień minutnika w menu głównym. Samo odliczanie jest w timer.js.
(function () {
  const $ = (id) => document.getElementById(id);
  const dialog = $("settings"), gate = $("gateForm"), form = $("timerForm");
  const on = $("timerOn"), minutes = $("timerMinutes"), visible = $("timerVisible"), pin = $("timerPin");

  function digitsOnly(e) { e.target.value = e.target.value.replace(/\D/g, ""); }
  $("gatePin").addEventListener("input", digitsOnly);
  pin.addEventListener("input", digitsOnly);

  function drawPresets() {
    for (const b of document.querySelectorAll("[data-minutes]")) {
      b.setAttribute("aria-pressed", String(b.dataset.minutes === minutes.value));
    }
  }
  function showForm() {
    const state = GameTimer.load();
    gate.hidden = true;
    form.hidden = false;
    on.checked = state.on;
    minutes.value = state.minutes;
    visible.checked = state.visible;
    pin.value = state.pin;
    $("timerLeft").hidden = $("timerRestart").hidden = !state.on;
    $("timerLeft").textContent = "Teraz zostało: " + GameTimer.format(state.left);
    $("timerError").textContent = "";
    drawPresets();
    on.focus();
  }

  $("settingsBtn").addEventListener("click", () => {
    GameTimer.hold(true);
    const needsPin = GameTimer.load().pin !== "";
    $("gatePin").value = "";
    $("gateError").textContent = "";
    gate.hidden = !needsPin;
    form.hidden = needsPin;
    dialog.showModal();
    if (needsPin) $("gatePin").focus(); else showForm();
  });
  gate.addEventListener("submit", (e) => {
    e.preventDefault();
    if (GameTimer.checkPin($("gatePin").value)) { showForm(); return; }
    $("gateError").textContent = "Zły PIN. Spróbuj jeszcze raz.";
    $("gatePin").value = "";
    $("gatePin").focus();
  });

  for (const b of document.querySelectorAll("[data-minutes]")) {
    b.addEventListener("click", () => { minutes.value = b.dataset.minutes; on.checked = true; drawPresets(); });
  }
  minutes.addEventListener("input", drawPresets);

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const old = GameTimer.load(), value = Number(minutes.value);
    if (!GameTimer.isMinutes(value)) {
      $("timerError").textContent = "Wpisz czas od 1 do " + GameTimer.MAX_MINUTES + " minut.";
      minutes.focus();
      return;
    }
    if (pin.value !== "" && !GameTimer.isPin(pin.value)) {
      $("timerError").textContent = "PIN musi mieć od 4 do 6 cyfr. Puste pole oznacza brak PIN-u.";
      pin.focus();
      return;
    }
    const fields = { on: on.checked, minutes: value, visible: visible.checked, pin: pin.value, paused: false };
    // Zmiana samego PIN-u albo widoczności nie rusza odliczania
    const restart = e.submitter === $("timerRestart") || !old.on || old.minutes !== value;
    if (restart) Object.assign(fields, { left: value * 60000, at: Date.now() });
    if (!GameTimer.change(fields)) {
      $("timerError").textContent = "Ta przeglądarka nie pozwala zapisać ustawień. Minutnik nie zadziała w grach.";
      return;
    }
    dialog.close();
  });
  for (const b of dialog.querySelectorAll("[data-close]")) b.addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", () => GameTimer.hold(false));
})();
