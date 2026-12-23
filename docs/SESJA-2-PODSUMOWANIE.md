# Sesja 2 (2026-12-23): Naleśnikarnia

## Wymaga uwagi

- **Do zrobienia przez Bartosza:** własne grafiki zwierzaków i składników. Nazwy plików i format: `Pancakes/images/README.md`. Podmiana to nadpisanie pliku PNG.

## Co powstało

- `Pancakes/`: gra (`index.html`, `style.css`, `game.js`), lista grafik (`graphics.js`) i 18 grafik zastępczych.
- Menu: działający kafelek Naleśnikarni, 3 gry w górnym rzędzie, 4 „Wkrótce”.
- `docs/architecture.md`: zasady gry i zapisywane pola.

## Decyzje

- **Presja czasu i przypalanie to dwie osobne opcje**, domyślnie wyłączone, zapamiętywane między sesjami (decyzja Bartosza).
- **Klientami są zwierzaki** (decyzja Bartosza).
- **Klient, który się nie doczekał, wychodzi, a runda trwa dalej.** Odrzucone: koniec gry po upływie czasu.
- **Przypalony naleśnik trzeba przeciągnąć do kosza.** To dodatkowe ćwiczenie przeciągania zamiast kary.
- **Grafiki to pliki PNG o stałych nazwach.** Odrzucone: SVG w kodzie, bo podmiana wymagałaby zmian w grze.
- **Pointer Events zamiast wbudowanego Drag&Drop**, żeby działał też dotyk.
- **`best` to łączna liczba najedzonych klientów**, więc rośnie po każdym obsłużonym kliencie.

- **Kilku klientów naraz to trzecia osobna opcja** (prośba Bartosza), łączy się z każdym poziomem i z pozostałymi opcjami.
- **Jeden wspólny talerz.** Dziecko samo wybiera, komu robi naleśnik, a w dymkach odhaczają się tylko zamówienia pasujące do talerza. Odrzucone: osobny talerz dla każdego, bo na mniejszym ekranie cele byłyby za małe.
- **Gdy klient wyjdzie, a nikt inny nie chce jego dodatków, znikają one z talerza.** Naleśnik zostaje, więc gra nie może utknąć.

## Weryfikacja

| Sprawdzenie | Wynik |
|---|---|
| Przeciąganie prawdziwą myszą: ciasto, naleśnik, dodatek | OK |
| Cała runda do ekranu końcowego (symulowane zdarzenia) | OK |
| Zły dodatek, nadmiar, niepełny talerz, upuszczenie obok | odrzucone |
| Klik w rzecz i klik w cel | OK |
| Dym, przypalenie, kosz, wyjście klienta, pauza | OK |
| Kilku klientów: przychodzenie, wybór klienta, odrzucenie cudzego dodatku i złego klienta, wyjście jednego z trzech | OK (symulowane zdarzenia) |
| Pełne rundy na wszystkich poziomach, z jednym i z kilkoma klientami | 6 z 6 do końca |
| Układ z trzema klientami: 1366×680, 1024×768, 1920×950, 600×900 | OK |
| Brak pliku grafiki | pokazuje emoji |
| Okna 1366×680, 1024×768, 375×700 (jeden klient) | OK |
| Licznik na kafelku w menu po powrocie z gry | OK |
| Błędy w konsoli | brak |

## Niesprawdzone

- Prawdziwy dotyk na tablecie, Firefox i Safari.
- Obsługa samą klawiaturą.
- Tryb kilku klientów na telefonie.
- Czasy smażenia, przypalania i cierpliwości z dzieckiem. Zmienia się je na górze `game.js`.

## Na później

- Dodatki w konkretnych miejscach (poziom 4) i odblokowywanie nowych składników, po próbie z dzieckiem.
