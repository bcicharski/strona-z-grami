# Sesja 3: cztery nowe gry, nowe menu, przegląd wyglądu

Data: 2026-12-23

## Co powstało

- Labirynt, Wyścig, Literkowy Trener i Fotosafari. Strona ma komplet siedmiu gier.
- Naleśnikarnia przeniesiona na wspólną obudowę `GameKit`. Zasady bez zmian.
- Menu w kształcie klawiatury. Cyfry 1–7 otwierają gry, spacja losuje.
- Opisy: `GRY.md` (zasady), `GRAFIKI.md` (podmiana), `README.md` w każdym folderze grafik.

Wspólne dla pięciu nowych gier: trzy poziomy oraz opcje do dowolnego łączenia, domyślnie wyłączone. Nie da się przegrać: nieudane zadanie nie dostaje gwiazdki, a runda idzie dalej. Esc to pauza. Poziom i opcje się zapamiętują, a wynik to łączna liczba ukończonych zadań, więc nigdy nie spada.

### Naleśnikarnia (`Pancakes/`)

- **Ćwiczy:** przeciąganie myszą (Drag&Drop), liczenie do 6.
- **Zasady:** ciasto na patelnię, złoty naleśnik na talerz, dodatki z obrazka, talerz do klienta. Runda to 5 klientów. Zły dodatek wraca na półkę.
- **Poziomy:** jeden dodatek; kilka dodatków; liczenie sztuk.
- **Opcje:** kilku klientów naraz; klienci się spieszą (60–90 s); naleśnik może się przypalić.

### Labirynt (`Maze/`)

- **Ćwiczy:** precyzyjne prowadzenie myszy.
- **Zasady:** jedno kliknięcie zwierzaka, potem idzie za kursorem. Cel to jego smakołyk. Runda to 5 losowych plansz, każda ma przejście. Przez ścianę nie da się przejść, można się po niej ślizgać. Działają też strzałki.
- **Poziomy:** od 4×3 do 6×4 pól; od 7×4 do 9×5; od 10×6 do 13×7.
- **Opcje:** dotknięcie ściany cofa (do początku lub ostatniej gwiazdki); goni duszek (rusza po 5 s, złapanie cofa); na czas.
- **Pomoc:** po 9 s bez postępu kropki pokazują drogę.

### Wyścig (`Race/`)

- **Ćwiczy:** dwie ręce na klawiaturze: WSAD lewą, spacja drugą.
- **Zasady:** W gaz, S hamulec, A i D skręt, spacja skok przez kłodę. Zderzenie i trawa tylko spowalniają. Bez gazu auto jedzie samo, wolniej. Runda to 3 wyścigi. Działają też strzałki i przyciski na dotyku.
- **Poziomy:** spokojna droga 320 m; szybciej i kręto 480 m; rajd 640 m.
- **Opcje:** wyścig z niebieskim autem; na czas.

### Literkowy Trener (`Letters/`)

- **Ćwiczy:** położenie liter na klawiaturze i pierwsze słowa.
- **Zasady:** nacisnąć literę z żółtego pola. Na ekranie jest klawiatura: niebieskie klawisze dla lewej ręki, pomarańczowe dla prawej. Zły klawisz tylko się zaczerwieni. Runda to 5 zadań.
- **Poziomy:** klawisz się świeci; bez pomocy (podpowiedź po 5 s); całe słowa (podpowiedź po 6 s).
- **Opcje:** wyścig z żółwiem; klawiatura na ekranie bez liter.
- **Słowa:** 19, tylko bez polskich znaków.

### Fotosafari (`Aim/`)

- **Ćwiczy:** celowanie myszą jedną ręką i spację drugą.
- **Zasady:** kadr aparatu chodzi za myszą, spacja robi zdjęcie zwierzakowi wyglądającemu zza krzaka. Trzy zdjęcia to strona albumu, runda to 5 stron. Bez strzelania. Działają też strzałki i przycisk na dotyku.
- **Poziomy:** każdy zwierzak; szukany konkretny; mniejszy kadr, zwierzaki chodzą i szybciej się chowają.
- **Opcje:** ptak wchodzi w kadr i psuje zdjęcie; na czas (24–30 s na stronę).

### Wąż i Rakieta

Zasady bez zmian. Zmieniony tylko przycisk powrotu, krój pisma w Wężu i kolory otoczenia.

## Przegląd wyglądu

| Było | Jest | Powód |
|---|---|---|
| siatka jednakowych kafelków z etykietą „Wkrótce” | klawiatura z siedmioma działającymi klawiszami | strona uczy klawiatury i myszy, więc menu samo jest ćwiczeniem |
| emoji jako ikony | własne rysunki w jednym stylu, ikony SVG | emoji wyglądają inaczej na każdym systemie |
| domyślny krój systemowy | Bahnschrift | proste, wyraźne litery, podobne do nadruku na klawiszach |
| jednakowe zaokrąglone przyciski | klawisze, które się zapadają | dziecko od razu widzi reakcję |

Poprawione przy okazji: przewijanie w bok na telefonie w Literkach i Fotosafari oraz zbyt ciemne gwiazdki.

Zostawione świadomie: emoji w Wężu (wpisuje je jego kod), napisy i emoji-podobne grafiki Rakiety, ciemne tło menu (jasna klawiatura dobrze się od niego odcina), emoji jako zapas przy braku pliku.

## Sprawdzone

- Skrypt przeszedł pełne rundy wszystkich pięciu nowych gier: każdy poziom, z opcjami i bez. Za wolna gra traci gwiazdkę, ale runda dochodzi do końca.
- Labirynt: 1791 losowych przejść między polami, żadnego przez ścianę.
- Prawdziwe klawisze i mysz: skróty w menu, litery, chwytanie zwierzaka, zdjęcie, skok.
- Układ przy szerokości 360, 600, 1024 i 1366 px. Kontrast tekstów co najmniej 4,5:1.
- Start z dysku (`file://`), brak grafik (pokazują się emoji), import dobrego i złego pliku, wszystkie ścieżki.

## Nie sprawdzone

- Firefox i Safari.
- Tablet z prawdziwym dotykiem.
- Trudność: czasy i prędkości dobrał program, nie dziecko. Ustawienia są na górze każdego `game.js`.
