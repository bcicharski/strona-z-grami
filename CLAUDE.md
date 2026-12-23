# Strona z grami: zasady projektu

Statyczna strona z grami przeglądarkowymi dla 7-latka. Gry ćwiczą motorykę małą, mysz i klawiaturę.
Struktura i zapis postępów: `docs/architecture.md`. Zasady gier: `docs/GRY.md`. Grafiki: `docs/GRAFIKI.md`.

## Istniejące gry są nietykalne

Dotyczy `Snake/` i `Rocket/`.

- **Nie zmieniaj** logiki, fizyki, sterowania ani warunków wygranej i przegranej.
- **Nie zmieniaj** struktury ani nazw plików w `Rocket/images/`. Obrazek balonu nazywa się `baloon.png` i tak ma zostać.
- Dozwolone są tylko: przycisk powrotu do menu, podpięcie `shared/theme.css` i `shared/timer.js` (minutnik) oraz kolory otoczenia gry.
- `Rocket/game.js` nie wymaga żadnych zmian. Rekordy obu gier czyta `shared/progress.js` z ich własnych kluczy `localStorage`.
- `Rocket/CLAUDE.md` zawiera szczegółowe ustalenia gry o rakiecie. Przeczytaj go, zanim cokolwiek tam zmienisz.

Wyjątki uzgodnione z użytkownikiem (23.12.2026): suwak prędkości i zmiana szerokości planszy w Wężu.

## Technika

- Strona musi działać z dysku (`file://`) i na GitHub Pages.
- **Tylko ścieżki względne.** Żadnych ścieżek od `/`.
- Linkuj do pliku, nie do folderu: `Snake/index.html`, a nie `Snake/` (z dysku folder pokazałby listę plików).
- Pilnuj wielkości liter w ścieżkach. Windows ją ignoruje, GitHub Pages nie.
- Czysty HTML, CSS i JS. Bez bibliotek, frameworków, bundlera, npm i CDN.
- Bez `fetch()` do lokalnych plików i bez `<script type="module">`. Oba są blokowane na `file://`.
- `localStorage` zawsze w `try/catch`, bo na `file://` dostęp może rzucić wyjątek.
- Komentarze po polsku, nazwy zmiennych i funkcji po angielsku.

## Wspólny styl

- `shared/theme.css` jest podpinany także w grach, więc zawiera wyłącznie zmienne `--gz-*` i klasy `.gz-*`. Bez selektorów elementów (`body`, `button`), bo zmieniłyby wygląd gier.
- Style samego menu są w `shared/menu.css`, a wspólny wygląd nowych gier w `shared/game-kit.css`. Starych gier nie podpinamy do żadnego z nich.
- Minutnik (`shared/timer.js`) jest w `<head>` każdej strony, przed skryptem gry. Zatrzymuje `requestAnimationFrame`, więc ruch w grze nie może iść z `setInterval`.
- Nowe gry używają `shared/game-kit.js`: ekran startowy, trzy poziomy, opcje trudności, gwiazdki, pauza i zapis. Nie pisz tego od nowa w grze.
- Motyw wyglądu to klawiatura: przyciski wyglądają jak klawisze. Bez emoji jako ikon, bez gradientów i rozmyć.
- Każda grafika nowej gry to plik PNG wpisany w `graphics.js` i opisany w `images/README.md`, żeby dało się go podmienić.

## Interfejs dla 7-latka

- Duże przyciski: co najmniej 50 px wysokości, w nowych grach najlepiej 64 px i więcej.
- Krótkie teksty, proste słowa, obrazek obok napisu.
- Każda akcja daje od razu widoczną reakcję.
- Przegrana nie kończy zabawy: ponowna próba jednym kliknięciem lub klawiszem.
- Trudność rośnie łagodnie. Bez ukrytych kar.
- W każdej grze przycisk powrotu do menu w tym samym miejscu: lewy górny róg.
