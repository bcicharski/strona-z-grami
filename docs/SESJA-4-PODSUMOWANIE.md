# Sesja 4: minutnik i zmiany w Wężu (23.12.2026)

## Co doszło

- Przycisk **Ustawienia** w menu: włączenie minutnika, czas od 1 do 240 minut, pokazywanie czasu, PIN (4–6 cyfr, nieobowiązkowy).
- Mały licznik minut i sekund na każdej stronie. Kliknięcie w czas go ukrywa, zostaje sama ikona zegara. W ostatnich 2 minutach robi się żółty.
- Przerwa z każdej strony: gra i czas stoją, ekran jest prawie czarny i szary, na środku tylko „Gram dalej”.
- Koniec czasu: ten sam ciemny ekran z polem na PIN. Po PIN-ie dorosły dodaje 5, 10, 15, 30 minut, cały czas albo wyłącza minutnik.

## Decyzje

- Czas ubywa też w menu, ale nie wtedy, gdy karta jest schowana lub przeglądarka zamknięta.
- Odświeżenie strony ani zmiana gry nie omija przerwy i końca czasu.
- Następnego dnia czas sam się nie odnawia.
- Bez PIN-u po końcu czasu każdy może dodać minuty.
- PIN i czas są zapisane w przeglądarce, nie w pliku: strona nie może sama pisać plików na dysku. Zapomniany PIN: `docs/architecture.md`, część „Minutnik”.
- Minutnik nie zmienił logiki Węża i Rakiety. W ich `index.html` doszedł tylko skrypt i miejsce na licznik.

## Pliki

Nowe: `shared/timer.js`, `shared/settings.js`. Zmienione: `index.html`, `shared/` (`theme.css`, `menu.css`, `menu.js`, `game-kit.js`, `game-kit.css`), `index.html` każdej gry, `CLAUDE.md`, `docs/architecture.md`.

## Sprawdzone

Chrome: ustawienia, zły i dobry PIN, zatrzymanie i wznowienie, koniec czasu w trakcie gry, przejście na inną stronę w czasie przerwy, wygląd od 360 do 1366 px.

Niesprawdzone: Firefox, Safari, prawdziwy ekran dotykowy.

## Wąż: suwak i szeroka plansza

- Suwak prędkości zamiast czterech przycisków. Tempa i klawisze 1–4 bez zmian.
- Planszę poszerza się, ciągnąc za lewą lub prawą krawędź. Rośnie w obie strony naraz, bo stoi na środku. Szerokość się zapamiętuje i trafia do eksportu postępów.
- Przeciąganie w trakcie gry włącza pauzę. Planszy nie da się wtedy zwęzić tak, żeby ucięła węża.
- Zmiana mechaniki Węża na wyraźne życzenie, zapisana jako wyjątek w `CLAUDE.md`.
