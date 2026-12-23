# Architektura strony z grami

## Struktura plików

```
index.html               menu główne w kształcie klawiatury
CLAUDE.md                zasady projektu
shared/
  theme.css              kolory (--gz-*) i przycisk powrotu (.gz-home), także dla starych gier
  progress.js            zapis, eksport i import postępów (window.GameProgress)
  timer.js               minutnik na każdej stronie (window.GameTimer), style w theme.css
  menu.css, menu.js      wygląd i działanie menu głównego
  settings.js            okno ustawień minutnika w menu
  menu/                  obrazki na klawiszach menu
  game-kit.css           wspólny wygląd nowych gier
  game-kit.js            wspólna obudowa nowych gier (window.GameKit)
docs/
  architecture.md        ten plik
  GRY.md                 zasady i założenia gier
  GRAFIKI.md             jak podmienić grafiki
  SESJA-<n>-PODSUMOWANIE.md
Pancakes/ Maze/ Race/ Letters/ Aim/    nowe gry, wszystkie tak samo zbudowane:
  index.html, style.css  strona i wygląd
  graphics.js            lista grafik z nazwami plików i zapasowym emoji
  game.js                logika gry, ustawienia na górze pliku
  images/                grafiki do podmiany, opis w images/README.md
Snake/                   gra istniejąca
  index.html             cała gra w jednym pliku
  PODSUMOWANIE-2026-11-22.md
Rocket/                  gra istniejąca
  index.html             szkielet strony i canvas
  game.js                cała logika gry
  images/                baloon, bird, fire, flower, fuel, plane, rocket, tree (.png)
  CLAUDE.md              ustalenia projektowe tej gry
  ZADANIA.md, CHANGELOG.md, SESJA-1-PODSUMOWANIE.md
  .claude/agents/        definicje agentów
```

Na starcie etapu 1 były tylko foldery `Snake/` i `Rocket/`.

## Zestaw gier

| Id w postępach | Gra | Co ćwiczy | Folder | Stan |
|---|---|---|---|---|
| `snake` | Wąż | strzałki lub WSAD | `Snake/` | działa |
| `rocket` | Rakieta | strzałki lub WSAD, mysz, dotyk | `Rocket/` | działa |
| `pancakes` | Naleśnikarnia | przeciąganie myszą (Drag&Drop) | `Pancakes/` | działa |
| `maze` | Labirynt | precyzyjne prowadzenie myszy | `Maze/` | działa |
| `race` | Wyścig | WSAD i spacja, dwie ręce | `Race/` | działa |
| `letters` | Literkowy Trener | położenie liter na klawiaturze | `Letters/` | działa |
| `aim` | Fotosafari | celowanie myszą i zdjęcie spacją | `Aim/` | działa |

Każda nowa gra dostaje własny folder z plikiem `index.html`, więc powrót do menu to zawsze `../index.html`.

### Jak dodać nową grę

1. Skopiuj folder `Race/` i podmień tytuł oraz `<main>` w `index.html`.
2. W `game.js` wywołaj `GameKit.create({ id, title, intro, levels, options, roundSize, onStart, onTick, onPause })`. Dostajesz ekran startowy, gwiazdki, pauzę, dźwięk i zapis.
3. Dopisz id w `GAME_IDS` w `shared/progress.js`.
4. Zostaw w `<head>` gry `shared/timer.js`. Musi być przed skryptem gry.
5. W `index.html` dodaj klawisz `<a class="key">` z `data-key` i `data-best`.

## GameKit

- `kit.settings`: `level` i opcje. `kit.running`, `kit.paused`, `kit.total`.
- `kit.addWin()` zapisuje jedno ukończone zadanie, `kit.setStars(results)` rysuje gwiazdki, `kit.finish(nagłówek, tekst)` kończy rundę.
- `onTick(dt)` dostaje sekundy, najwyżej 0,1, i nie działa w czasie pauzy. Całą grę można więc przetestować, wołając `update(dt)` w pętli.
- `GameKit.pic(item)` tworzy obrazek z zapasowym emoji, `GameKit.draw(...)` rysuje go na canvas.

## Zapis postępów

Główny zapis to `localStorage`, klucz `gry-postepy`:

```json
{
  "app": "strona-z-grami",
  "version": 1,
  "games": {
    "snake": { "best": 12, "speed": 1 },
    "rocket": { "best": 840, "kidMode": false },
    "pancakes": { "best": 15, "level": 2, "timer": false, "burn": true, "crowd": false },
    "maze": { "best": 20, "level": 1, "walls": false, "ghost": true, "timer": false },
    "race": { "best": 9, "level": 1, "rival": true, "timer": false },
    "letters": { "best": 10, "level": 2, "turtle": false, "blank": false },
    "aim": { "best": 5, "level": 1, "bird": false, "timer": false }
  }
}
```

`best` to zawsze nieujemna liczba całkowita, w której więcej znaczy lepiej. Nowa gra może dodać własne pola.

Zapis z nowej gry:

```js
const progress = GameProgress.load();
progress.games.maze.best = Math.max(progress.games.maze.best || 0, score);
try { GameProgress.save(progress); } catch { /* gra działa dalej bez zapisu */ }
```

### Istniejące gry

Wąż i Rakieta zapisują dane pod własnymi kluczami i tego nie zmieniamy. `progress.js` tłumaczy je w obie strony:

| Klucz gry | Pole we wspólnym obiekcie |
|---|---|
| `snake-best` | `snake.best` |
| `snake-speed` | `snake.speed` |
| `snake-cols` | `snake.cols` (szerokość planszy, od 17 kolumn) |
| `rocketBest` | `rocket.best` |
| `rocketKid` | `rocket.kidMode` |

Przy odczycie klucze gier mają pierwszeństwo, bo są najświeższe.

### Nowe gry

`best` to łączna liczba ukończonych zadań: klientów, labiryntów, wyścigów, zadań z literami i stron albumu. Pozostałe pola to ostatnio wybrany poziom i opcje.

### Eksport i import

Przeglądarka nie może sama nadpisywać pliku na dysku, dlatego plik `.json` jest opcjonalną kopią, a nie głównym zapisem.

- **Eksport** pobiera plik `postepy-gry-RRRR-MM-DD.json`.
- **Import** wczytuje plik wybrany przez użytkownika (`FileReader`, bez `fetch()`).
- Import łączy dane: z rekordów zostaje wyższy, a ustawienia pochodzą z pliku.
- Zły plik jest odrzucany w całości, z komunikatem w menu.

### Ograniczenia

- Postępy są osobne dla każdej przeglądarki i każdego adresu. Wersja z dysku i wersja z GitHub Pages nie widzą swoich zapisów. Do przenoszenia służy eksport i import.
- Dostęp do `localStorage` na `file://` zależy od przeglądarki. Jeśli menu nie pokazuje rekordów z gier, użyj Chrome lub Edge albo wersji z GitHub Pages.

## Minutnik

- Ustawia go dorosły w menu (`Ustawienia`). Stan jest w `localStorage`, klucz `gry-minutnik`: `on`, `minutes`, `left` (ms), `at`, `paused`, `visible`, `pin`.
- Czas ubywa na każdej stronie, także w menu, ale tylko gdy karta jest widoczna. Otwarte ustawienia i przerwa zatrzymują odliczanie. Zamknięcie przeglądarki nie zeruje czasu.
- Nowy dzień sam nie odnawia czasu: robi to dorosły.
- **Przerwa** i **koniec czasu** zatrzymują grę z zewnątrz: `timer.js` podmienia `requestAnimationFrame` i nie przepuszcza naciśnięć klawiszy. Gry nic o tym nie wiedzą, więc logika Węża i Rakiety zostaje nietknięta. Warunek: ruch w grze musi iść z `requestAnimationFrame`, a nie z `setInterval`.
- Po dodaniu czasu gra stoi na przerwie, aż dziecko kliknie „Gram dalej”.
- Miejsce minutnika na stronie to element z atrybutem `data-gz-timer`. W nowych grach tworzy go `game-kit.js`.
- PIN leży w przeglądarce otwartym tekstem i nie trafia do eksportu postępów. To blokada dla dziecka, a nie zabezpieczenie.
- **Zapomniany PIN:** wyczyść dane tej strony w przeglądarce (najpierw eksportuj postępy) albo w konsoli (F12) wpisz `localStorage.removeItem("gry-minutnik")`.

## Wygląd

- Motyw to klawiatura, bo strona uczy jej używać. Przyciski wyglądają jak klawisze i zapadają się po naciśnięciu.
- W menu cyfry 1–7 otwierają gry, a spacja losuje. Na telefonie są dwie kolumny.
- Krój to Bahnschrift z systemu (Windows), z zapasem dla innych systemów. Nic się nie pobiera.
- Zasady i poziomy gier: `GRY.md`.

## Przycisk powrotu w istniejących grach

- **Wąż:** na oknach od 900 px przycisk jest w rogu, na węższych w nagłówku. Nie zajmuje dodatkowej wysokości, bo gra sama wylicza rozmiar planszy.
- **Rakieta:** przycisk jest w rogu. W oknach o proporcjach od 1:1 do 8:5 plansza jest wizualnie pomniejszona do 88%, żeby nie zasłaniał serc. Pozycja myszy i dotyku nadal się zgadza.
- Enter na zaznaczonym przycisku nie trafia do gry, bo obie gry przechwytują ten klawisz.
