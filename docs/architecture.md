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
  SESJA-<n>-PODSUMOWANIE.md
Pancakes/                Naleśnikarnia
  index.html, style.css  strona i wygląd
  graphics.js            lista klientów, składników i sprzętów z nazwami plików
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
    "pancakes": { "best": 15, "level": 2, "timer": false, "burn": true, "crowd": false },
    "maze": {}, "race": {}, "letters": {}, "aim": {}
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

### Naleśnikarnia

`best` to łączna liczba obsłużonych klientów. `level` (1–3), `timer` (klienci się spieszą), `burn` (przypalanie) i `crowd` (kilku klientów naraz) to ustawienia gry.

### Eksport i import

Przeglądarka nie może sama nadpisywać pliku na dysku, dlatego plik `.json` jest opcjonalną kopią, a nie głównym zapisem.

- **Eksport** pobiera plik `postepy-gry-RRRR-MM-DD.json`.
- **Import** wczytuje plik wybrany przez użytkownika (`FileReader`, bez `fetch()`).
- Import łączy dane: z rekordów zostaje wyższy, a ustawienia pochodzą z pliku.
- Zły plik jest odrzucany w całości, z komunikatem w menu.

### Ograniczenia

- Postępy są osobne dla każdej przeglądarki i każdego adresu. Wersja z dysku i wersja z GitHub Pages nie widzą swoich zapisów. Do przenoszenia służy eksport i import.
- Dostęp do `localStorage` na `file://` zależy od przeglądarki. Jeśli menu nie pokazuje rekordów z gier, użyj Chrome lub Edge albo wersji z GitHub Pages.

## Naleśnikarnia

- **Cel gry:** złożyć naleśnik z obrazka i podać go klientowi. Runda to 5 klientów.
- **Kolejność:** ciasto na patelnię, złoty naleśnik na talerz, dodatki, talerz do klienta. Następny naleśnik można smażyć wcześniej.
- **Poziomy:** 1 dodatek; 2–3 różne dodatki; liczenie sztuk (razem najwyżej 6, tyle jest miejsc na naleśniku).
- **Bez przegranej.** Zły dodatek wraca na półkę, a klient kręci głową.
- **Kilku klientów naraz** (opcja, domyślnie wyłączona): na poziomie 1 czeka do 2 osób, na poziomach 2 i 3 do 3. Każdy ma własne zamówienie, a talerz i patelnia są wspólne. Dodatek jest przyjęty, gdy talerz nadal pasuje do zamówienia któregoś z czekających. Runda nadal ma 5 klientów.
- **Dwie pozostałe opcje, domyślnie wyłączone:** klienci się spieszą (60, 75 lub 90 s, potem klient wychodzi bez gwiazdki; przy kilku klientach czas jest 1,7 raza dłuższy) oraz przypalanie (po 9 s dym, po 15 s przypalony naleśnik do kosza).
- **Sterowanie:** Pointer Events, bez wbudowanego Drag&Drop przeglądarki, bo ten nie działa dobrze na dotyku. Działa też klik w rzecz i klik w cel oraz Tab i Enter.
- **Każda rzecz ma jeden cel** (`TARGETS` w `game.js`). Wyjątkiem jest talerz, który można podać każdemu czekającemu. Upuścić można z marginesem 45 px.
- **Grafiki:** podmiana przez nadpisanie pliku PNG. Brak pliku oznacza emoji z `graphics.js`.

## Przycisk powrotu w istniejących grach

- **Wąż:** na oknach od 900 px przycisk jest w rogu, na węższych w nagłówku. Nie zajmuje dodatkowej wysokości, bo gra sama wylicza rozmiar planszy.
- **Rakieta:** przycisk jest w rogu. W oknach o proporcjach od 1:1 do 8:5 plansza jest wizualnie pomniejszona do 88%, żeby nie zasłaniał serc. Pozycja myszy i dotyku nadal się zgadza.
- Enter na zaznaczonym przycisku nie trafia do gry, bo obie gry przechwytują ten klawisz.
