# Sesja 1 (2026-12-23): etap 1, menu i wspólny styl

## Wymaga uwagi

- Folder ma własne repozytorium: `bcicharski/strona-z-grami` (publiczne), gałąź `main`.
- Strona działa na GitHub Pages: https://bcicharski.github.io/strona-z-grami/ (publikacja z `main`, każdy push ją aktualizuje).
- `Snake/` i `Rocket/` to na starcie identyczne kopie gier z katalogu nadrzędnego. Od teraz się różnią, więc dalej pracujemy na wersjach w tym folderze.

## Co powstało

- `index.html`: menu z 2 działającymi grami i 5 kafelkami „Wkrótce”, eksport i import postępów.
- `shared/theme.css`, `shared/progress.js`.
- `CLAUDE.md`, `docs/architecture.md`.
- `Snake/index.html`: przycisk powrotu i kolory. Skrypt gry bez zmian.
- `Rocket/index.html`: przycisk powrotu i kolory. `game.js` i `images/` bez zmian.

## Decyzje

- **Rekordy istniejących gier czyta menu**, z ich własnych kluczy `localStorage`. Odrzucone: dopisanie zapisu do kodu gier, bo to ingerencja w ich logikę.
- **Import zostawia wyższy rekord.** Odrzucone: pełne nadpisanie, bo stary plik kasowałby nowsze wyniki.
- **Przycisk powrotu nie zajmuje miejsca w układzie strony.** Odrzucone: pasek na całą szerokość, bo obie gry liczą rozmiar planszy z wysokości okna i plansza by się nie mieściła.
- **W oknach zbliżonych do 4:3 plansza Rakiety jest wizualnie pomniejszona do 88%**, żeby przycisk nie zasłaniał serc.
- **Wspólny plik stylu ma tylko klasy i zmienne z prefiksem `gz`**, żeby nie zmieniał elementów gier.

## Weryfikacja

| Sprawdzenie | Wynik |
|---|---|
| Menu i obie gry wyświetlają się z dysku (`file://`, Chrome) | OK |
| Menu widzi klucze rekordów zapisane przez inny plik z dysku (Chrome) | OK |
| Start i sterowanie Węża, start Rakiety (serwer lokalny) | OK |
| Pozycja myszy przy pomniejszonej planszy Rakiety | OK |
| Powrót do menu myszą (Rakieta) i Enterem (Wąż) | OK |
| Eksport, import na czystej przeglądarce, łączenie rekordów | OK |
| Import złych plików | odrzucony, dane bez zmian |
| GitHub Pages: menu, przejście do gry i powrót, wszystkie pliki | OK |
| Błędy w konsoli | brak |

Znaleziony i naprawiony błąd: kafelki pokazywały „Rekord: 0”, zanim ktokolwiek zagrał.

## Niesprawdzone

- Firefox i Safari.
- Prawdziwy dotyk na tablecie.
- Pełna ścieżka: pobicie rekordu w grze, powrót i rekord na kafelku. Klucze sprawdzono, wpisując wartości ręcznie.
- Okno wyboru pliku i pobieranie na dysk. Testowano kod, który za nimi stoi.

## Następny krok

Etap 2: nowe gry, po jednej. Instrukcja dodawania gry jest w `docs/architecture.md`.
