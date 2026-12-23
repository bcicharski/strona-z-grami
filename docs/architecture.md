# Architektura strony z grami

## Struktura plików

```
index.html               menu główne: kafelki gier, eksport i import postępów
CLAUDE.md                zasady projektu
shared/
  theme.css              wspólne kolory (--gz-*) i przycisk powrotu (.gz-home)
  progress.js            zapis, eksport i import postępów (window.GameProgress)
docs/
  architecture.md        ten plik
  SESJA-1-PODSUMOWANIE.md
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
| `pancakes` | Naleśnikarnia | przeciąganie myszą (Drag&Drop) | `Pancakes/` | plan |
| `maze` | Labirynt | precyzyjne prowadzenie myszy | `Maze/` | plan |
| `race` | Wyścig | WSAD i spacja, dwie ręce | `Race/` | plan |
| `letters` | Literkowy Trener | położenie liter na klawiaturze | `Letters/` | plan |
| `aim` | Celuj i działaj (nazwa robocza) | celowanie myszą i akcja spacją | `Aim/` | plan |

Każda nowa gra dostaje własny folder z plikiem `index.html`, więc powrót do menu to zawsze `../index.html`.

### Jak dodać nową grę

1. Utwórz folder z `index.html` i podepnij `../shared/theme.css`.
2. Dodaj link `.gz-home .gz-home--corner` do `../index.html`. Zostaw na niego miejsce w lewym górnym rogu.
3. Podepnij `../shared/progress.js` i zapisuj wynik we wspólnym obiekcie (niżej).
4. W menu zamień kafelek „Wkrótce” na link i dodaj `data-best` z id gry.

## Zapis postępów

Główny zapis to `localStorage`, klucz `gry-postepy`:

```json
{
  "app": "strona-z-grami",
  "version": 1,
  "games": {
    "snake": { "best": 12, "speed": 1 },
    "rocket": { "best": 840, "kidMode": false },
    "pancakes": {}, "maze": {}, "race": {}, "letters": {}, "aim": {}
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
| `rocketBest` | `rocket.best` |
| `rocketKid` | `rocket.kidMode` |

Przy odczycie klucze gier mają pierwszeństwo, bo są najświeższe.

### Eksport i import

Przeglądarka nie może sama nadpisywać pliku na dysku, dlatego plik `.json` jest opcjonalną kopią, a nie głównym zapisem.

- **Eksport** pobiera plik `postepy-gry-RRRR-MM-DD.json`.
- **Import** wczytuje plik wybrany przez użytkownika (`FileReader`, bez `fetch()`).
- Import łączy dane: z rekordów zostaje wyższy, a ustawienia pochodzą z pliku.
- Zły plik jest odrzucany w całości, z komunikatem w menu.

### Ograniczenia

- Postępy są osobne dla każdej przeglądarki i każdego adresu. Wersja z dysku i wersja z GitHub Pages nie widzą swoich zapisów. Do przenoszenia służy eksport i import.
- Dostęp do `localStorage` na `file://` zależy od przeglądarki. Jeśli menu nie pokazuje rekordów z gier, użyj Chrome lub Edge albo wersji z GitHub Pages.

## Przycisk powrotu w istniejących grach

- **Wąż:** na oknach od 900 px przycisk jest w rogu, na węższych w nagłówku. Nie zajmuje dodatkowej wysokości, bo gra sama wylicza rozmiar planszy.
- **Rakieta:** przycisk jest w rogu. W oknach o proporcjach od 1:1 do 8:5 plansza jest wizualnie pomniejszona do 88%, żeby nie zasłaniał serc. Pozycja myszy i dotyku nadal się zgadza.
- Enter na zaznaczonym przycisku nie trafia do gry, bo obie gry przechwytują ten klawisz.
