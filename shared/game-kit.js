"use strict";
// Wspólne elementy nowych gier: pasek z gwiazdkami, ekran startowy, ustawienia,
// zapis, dźwięki, obrazki i zegar. Wymaga progress.js wczytanego wcześniej.
(function () {
  const random = (n) => Math.floor(Math.random() * n);
  const pick = (list) => list[random(list.length)];
  function shuffled(list) {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) { const j = random(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  // item = { file, emoji }. Gdy pliku brakuje, pokazuje się emoji.
  function pic(item, className) {
    const img = el("img", "pic" + (className ? " " + className : ""));
    img.alt = "";
    img.draggable = false;
    img.onerror = () => {
      img.onerror = null;
      img.src = "data:image/svg+xml," + encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 100 100"><text x="50" y="54" font-size="76" text-anchor="middle" dominant-baseline="middle">${item.emoji}</text></svg>`);
    };
    img.src = item.file;
    return img;
  }

  // Rysuje obrazek na canvasie, wpisany w prostokąt o środku x, y
  function draw(ctx, img, x, y, w, h = w, angle = 0) {
    if (!img.complete || !img.naturalWidth) return;
    const s = Math.min(w / img.naturalWidth, h / img.naturalHeight);
    const iw = img.naturalWidth * s, ih = img.naturalHeight * s;
    ctx.save();
    ctx.translate(x, y);
    if (angle) ctx.rotate(angle);
    ctx.drawImage(img, -iw / 2, -ih / 2, iw, ih);
    ctx.restore();
  }

  // Dopasowuje canvas do jego miejsca na stronie. Dalej liczymy w pikselach CSS.
  function fitCanvas(canvas) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth, h = canvas.clientHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.getContext("2d").setTransform(dpr, 0, 0, dpr, 0, 0);
    return { w, h };
  }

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
    star: () => { tone(784, 0, 0.1); tone(1175, 0.08, 0.2); },
    happy: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.1, 0.22)),
    bye: () => { tone(440, 0, 0.2); tone(349, 0.18, 0.3); }
  };

  function react(node, name) {            // jednorazowa animacja: is-no albo is-yes
    node.classList.remove("is-no", "is-yes");
    void node.offsetWidth;
    node.classList.add(name);
    setTimeout(() => node.classList.remove(name), 550);
  }
  function setBar(bar, part, warn) {
    bar.firstElementChild.style.transform = `scaleX(${Math.max(0, Math.min(1, part))})`;
    bar.classList.toggle("is-warn", Boolean(warn));
  }
  function makeBar() {
    const bar = el("span", "bar");
    bar.append(el("span", "bar__fill"));
    return bar;
  }

  /* config:
     id         id gry w postępach
     title      nazwa na ekranie startowym
     intro      jedno zdanie, co zrobić
     levels     trzy nazwy poziomów
     options    [{ key, label }] dodatkowe utrudnienia, domyślnie wyłączone
     roundSize  ile gwiazdek w rundzie
     onStart()  początek rundy, ustawienia są w kit.settings
     onTick(dt) co klatkę, tylko gdy runda trwa i nie ma pauzy
     onPause()  opcjonalnie: puść klawisze i mysz */
  function create(config) {
    const saved = GameProgress.load().games[config.id];
    const settings = { level: [1, 2, 3].includes(saved.level) ? saved.level : 1 };
    for (const o of config.options) settings[o.key] = saved[o.key] === true;
    const kit = { settings, running: false, paused: false, total: saved.best || 0 };

    kit.save = () => {
      const progress = GameProgress.load();
      kit.total = Math.max(kit.total, progress.games[config.id].best || 0);
      progress.games[config.id] = { ...progress.games[config.id], ...settings, best: kit.total };
      try { GameProgress.save(progress); } catch { /* bez zapisu gra działa dalej */ }
    };
    kit.addWin = () => { kit.total++; kit.save(); };

    // Pasek na górze
    const top = el("header", "top");
    const home = el("a", "gz-home gz-home--corner");
    home.href = "../index.html"; home.title = "Menu";
    home.setAttribute("aria-label", "Menu");
    home.append(el("span", "gz-home__label", "Menu"));
    const stars = el("div", "stars");
    const buttons = el("div", "top__buttons");
    const soundBtn = el("button", "icon icon--sound"), pauseBtn = el("button", "icon icon--pause");
    soundBtn.type = pauseBtn.type = "button";
    soundBtn.title = "Dźwięk"; pauseBtn.title = "Pauza (Esc)";
    soundBtn.setAttribute("aria-label", "Dźwięk"); soundBtn.setAttribute("aria-pressed", "true");
    pauseBtn.setAttribute("aria-label", "Pauza");
    buttons.append(soundBtn, pauseBtn);
    const timerSlot = el("div", "top__timer");   // tu wstawia się minutnik z timer.js
    timerSlot.dataset.gzTimer = "";
    top.append(home, stars, timerSlot, buttons);

    // Ekran startowy, pauza i koniec rundy
    const overlay = el("div", "overlay"), card = el("div", "card");
    card.setAttribute("role", "dialog"); card.setAttribute("aria-labelledby", "ovTitle");
    const title = el("h1", "", config.title), text = el("p");
    title.id = "ovTitle";
    const setup = el("div"), levels = el("div", "levels"), options = el("div", "options");
    levels.setAttribute("role", "group"); levels.setAttribute("aria-label", "Poziom");
    const levelBtns = config.levels.map((name, i) => {
      const b = el("button");
      b.type = "button";
      b.append(el("b", "", String(i + 1)), name);
      b.onclick = () => { settings.level = i + 1; drawSettings(); };
      return b;
    });
    levels.append(...levelBtns);
    const checks = config.options.map((o) => {
      const label = el("label", "option"), input = el("input");
      input.type = "checkbox";
      input.onchange = () => { settings[o.key] = input.checked; };
      label.append(input, el("span", "", o.label));
      options.append(label);
      return input;
    });
    setup.append(levels, el("p", "options__title", "Trudniej? Zaznacz:"), options);
    const actions = el("div", "card__buttons"), mainBtn = el("button", "big"), secondBtn = el("button", "big big--second");
    mainBtn.type = secondBtn.type = "button";
    actions.append(mainBtn, secondBtn);
    card.append(title, text, setup, actions);
    overlay.append(card);
    const live = el("p", "sr-only");
    live.setAttribute("role", "status");
    document.body.prepend(top);
    document.body.append(overlay, live);

    kit.say = (message) => { live.textContent = message; };
    kit.setStars = (results) => {          // results: true/false za każdą skończoną część rundy
      stars.replaceChildren(...Array.from({ length: config.roundSize }, (_, i) =>
        el("span", "star" + (results[i] ? " is-won" : i < results.length ? " is-lost" : i === results.length && kit.running ? " is-now" : ""))));
      stars.setAttribute("role", "img");
      stars.setAttribute("aria-label", `Gwiazdki: ${results.filter(Boolean).length} z ${config.roundSize}`);
    };

    function drawSettings() {
      levelBtns.forEach((b, i) => b.setAttribute("aria-pressed", String(settings.level === i + 1)));
      checks.forEach((c, i) => { c.checked = settings[config.options[i].key]; });
    }
    function show(o) {
      title.textContent = o.title; text.textContent = o.text;
      setup.hidden = !o.setup;
      mainBtn.textContent = o.main; mainBtn.onclick = o.onMain;
      secondBtn.hidden = !o.second;
      secondBtn.textContent = o.second || ""; secondBtn.onclick = o.onSecond || null;
      drawSettings();
      overlay.hidden = false;
      mainBtn.focus({ preventScroll: true });
    }
    function start() {
      kit.running = true; kit.paused = false;
      overlay.hidden = true;
      mainBtn.blur();
      kit.save();
      kit.setStars([]);
      config.onStart();
    }
    kit.start = start;
    kit.showStart = () => {
      if (kit.running && config.onPause) config.onPause();
      kit.running = false; kit.paused = false;
      show({ title: config.title, text: config.intro, main: "Graj", onMain: start, setup: true });
    };
    kit.finish = (heading, message) => {
      kit.running = false;
      show({ title: heading, text: message, main: "Jeszcze raz", onMain: start, setup: true });
    };
    kit.pause = () => {
      if (!kit.running || kit.paused) return;
      if (kit.running && config.onPause) config.onPause();
      kit.paused = true;
      show({
        title: "Pauza", text: "Gra poczeka.",
        main: "Gram dalej", onMain: kit.resume,
        second: "Od nowa", onSecond: kit.showStart
      });
    };
    kit.resume = () => { kit.paused = false; overlay.hidden = true; mainBtn.blur(); };

    pauseBtn.onclick = () => { pauseBtn.blur(); kit.pause(); };
    soundBtn.onclick = () => {
      soundOn = !soundOn;
      soundBtn.classList.toggle("is-off", !soundOn);
      soundBtn.setAttribute("aria-pressed", String(soundOn));
      soundBtn.blur();
    };
    window.addEventListener("keydown", (e) => {
      if (e.key !== "Escape" || !kit.running) return;
      if (kit.paused) kit.resume(); else kit.pause();
    });
    document.addEventListener("visibilitychange", () => { if (document.hidden) kit.pause(); });

    let last = 0;
    function loop(now) {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (kit.running && !kit.paused) config.onTick(dt);
      requestAnimationFrame(loop);
    }
    kit.setStars([]);
    kit.showStart();
    requestAnimationFrame(loop);
    return kit;
  }

  window.GameKit = { create, pic, draw, fitCanvas, tone, sounds, react, setBar, makeBar, el, random, pick, shuffled };
})();
