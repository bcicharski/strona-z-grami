# Snake — podsumowanie sesji (2026-11-22)

## Co powstało
`index.html` — kompletna gra w węża, jeden plik, zero zależności, działa z `file://` i z dowolnego hostingu statycznego.

## Założenia
- Gracz docelowy: 7-latek → duży kontrast, duże przyciski, polskie napisy, brak menu i ustawień.
- Niski koszt / szybko → jeden plik, czysty canvas 2D, bez bibliotek i build stepu.
- Długa grywalność → rosnąca prędkość, rekord w `localStorage`.

## Mechanika
- Plansza 17×17, start: wąż 3 segmenty na środku, kierunek w prawo.
- Cztery tempa do wyboru (ms na krok → minimum, przyspieszenie co 4 jabłka):
  | Tempo | Start | Minimum | Co 4 jabłka |
  |---|---|---|---|
  | 🐢 Bardzo wolno | 374 | 330 | −4 |
  | 🐾 Wolno (domyślne) | 260 | 200 | −6 |
  | 🏃 Normalnie | 200 | 130 | −8 |
  | 🐇 Szybko | 150 | 90 | −9 |
- Tempo zmienia się w locie (także w trakcie gry), wybór zapisany w `localStorage` pod `snake-speed`.
- Prędkość liczona zawsze ze wzoru `max(min, start − floor(wynik/4) × gain)`, więc zmiana tempa w trakcie gry nie gubi dotychczasowego przyspieszenia.
- Kolizja ze ścianą i z własnym ciałem = koniec. Ogon nie liczy się jako kolizja (klasyczne zachowanie).
- Zapełnienie planszy = ekran „WYGRANA!”.
- Jabłko losowane tylko z wolnych pól.
- Kolejka kierunków (maks. 2) — szybkie dwa skręty nie gubią się; zawrót o 180° zablokowany.

## Sterowanie
- Strzałki, WASD, 4 duże przyciski na ekranie, swipe po planszy.
- Tempo: cztery przyciski pod planszą albo klawisze 1–4.
- Spacja = pauza (gdy martwy: nowa gra), Enter = nowa gra, krótki tap w planszę = pauza.
- Ikona 🔊 wycisza piknięcia (WebAudio, oscylator — bez plików dźwiękowych).

## Wygląd
- Tło #06121f, plansza w szachownicę #071725 / #04101b, wąż #3ef000 / #28c000, głowa #caff5e z oczami, jabłko #ff3b30 z ogonkiem i refleksem.
- Canvas skalowany do okna (`devicePixelRatio`, maks. 540 px), kafelek zawsze całkowita liczba pikseli.

## Co zostało sprawdzone w przeglądarce
- Start, ruch, skręty, śmierć o ścianę + ekran „Koniec”.
- Restart (przycisk i Enter), pauza spacją i powrót przyciskiem „DALEJ”.
- Jedzenie: wynik wzrósł do 2, wąż urósł z 3 do 6 segmentów.
- Brak błędów w konsoli.

## Historia zmian
1. Pierwsza wersja gry (commit `3b34288` — repo git to cały folder `GitHub`, commit objął wyłącznie `Snake/`).
2. Wybór tempa gry (start był za szybki) — cztery presety, domyślnie „Wolno”, zapis w `localStorage`.
3. „Bardzo wolno” zwolnione o kolejne 10% (340 → 374 ms, minimum 300 → 330 ms).

## Nie zrobione / do rozważenia
- Zmiana tempa nie jest jeszcze zacommitowana.
- Rekord trzymany per przeglądarka — brak listy wyników.
- Brak trybu „przez ściany” (wrap), gdyby 7-latek się zbyt często frustrował — to ~5 linii w `step()`.
