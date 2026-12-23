# Sesja 1 — przebudowa gry rocket_game

**Data:** 2026-11-22
**Zakres:** powołanie zespołu agentów, analiza kodu, pełne wdrożenie poprawek, dokumentacja projektu.

---

## Czeka na Ciebie

1. **Decyzja o semantyce przedmiotów.** Balon zmienił rolę z przeszkody na nagrodę punktową, a samolot z leczącego na przeszkodę. To jedyna zmiana w tej sesji, która dotyka projektu rozgrywki, a nie naprawia błędu — reszta to bugfixy albo dodatki. Powrót do starego układu to zmiana dwóch przełączników `BALLOON_IS_GOOD` i `PLANE_IS_GOOD` w bloku CONFIG na górze `game.js`.
2. **Test z dzieckiem.** Gra została sprawdzona technicznie, ale nie przez siedmiolatka. Jedyny prawdziwy test: czy po jednej rundzie bez tłumaczenia potrafi powiedzieć, co jest dobre, a co złe.
3. **Test dotyku na prawdziwym urządzeniu.** Sterowanie palcem zostało napisane i sprawdzone w symulacji, nie na fizycznym tablecie.
4. **Restart Claude Code**, jeśli chcesz wołać agentów po nazwie (`analityk`, `wdrozeniowiec`, `kronikarz`). Rejestr agentów ładuje się przy starcie sesji, więc pliki utworzone w trakcie tej sesji zadziałają dopiero w następnej.

Brak ostrzeżeń bezpieczeństwa. Nic nie zostało commitowane — wszystkie zmiany są w katalogu roboczym.

---

## Co powstało

### Zespół agentów (`.claude/agents/`)

| Agent | Model | Uprawnienia | Rola |
|---|---|---|---|
| `analityk` | Opus | tylko czytanie | diagnozuje kod, projektuje rozwiązania i plan wdrożenia |
| `wdrozeniowiec` | Sonnet | modyfikuje pliki | wdraża plan dosłownie, nie wymyśla mechanik |
| `kronikarz` | Haiku | pisze tylko dokumentację | prowadzi ZADANIA.md i CHANGELOG.md, raportuje minimum słów |

Granice między nimi są wpisane w definicje: wdrożeniowiec nie dotyka dokumentacji, kronikarz nie dotyka kodu, analityk nie dotyka niczego.

### Pliki projektu

| Plik | Stan |
|---|---|
| `game.js` | przepisany od zera, 201 → 1143 linie |
| `index.html` | zmiany w CSS canvasa |
| `CLAUDE.md` | nowy — ustalenia, ograniczenia, konwencje, sposób testowania |
| `ZADANIA.md` | nowy — 10 zadań otwartych, 19 zamkniętych |
| `CHANGELOG.md` | nowy — wydanie 0.2.0, 37 wpisów |
| `SESJA-1-PODSUMOWANIE.md` | ten plik |

Katalog `images/` nietknięty — żadnego nowego pliku graficznego, zgodnie z ograniczeniem projektu.

---

## Znalezione błędy

Analityk znalazł dziesięć realnych usterek. Trzy najważniejsze:

**Niewidzialny balon.** Kod ładował `images/balloon.png`, a plik na dysku nazywa się `baloon.png` — jedno „l". Obrazek nigdy się nie wczytywał, ale pętla kolizji działała normalnie. Co siódmy obiekt na ekranie zabierał życie, nie będąc widoczny. Dla dziecka gra po prostu oszukiwała.

**Leczenie wyłączone na stałe, i to niewidocznie.** Zderzenie z drzewem blokowało leczenie na 60 sekund. Drzewo było jednym z siedmiu równo prawdopodobnych typów przy spawnie co 0,9 sekundy, czyli pojawiało się około dziesięć razy na minutę. Po pierwszym trafieniu blokada praktycznie nigdy nie wygasała — kwiatek i samolot przestawały cokolwiek robić. Nic tego nie pokazywało na ekranie, więc dziecko uczyło się, że kwiatki są bez znaczenia.

**Paliwo jako ukryty timer kary.** Paliwo spadało 3% na sekundę, a przy zerze gracz tracił życie i bak wracał do pełna. Czyli co 33 sekundy znikało jedno życie, bez żadnego sygnału — licznik tylko przeskakiwał z 0 na 100. Nie dało się zbudować związku przyczynowego.

Pozostałe siedem: `drawImage(undefined)` przy rakiecie zamrażał całą grę bez komunikatu, brak restartu poza F5, strzałki przewijające stronę, rakieta lecąca sama po Alt-Tab, drzewa lewitujące na losowej wysokości, kolizje liczone mimo widocznego minięcia przeszkody (przezroczyste marginesy w PNG), brak skalowania canvasa i rozmycie na ekranach HiDPI.

---

## Decyzje i uzasadnienia

### Balon do nagród, samolot do przeszkód
**Przyjęte.** Siedmiolatek czyta balon jako nagrodę, a samolot jako coś, w co się wbija. Stary układ był odwrotny do intuicji, więc dziecko nie nauczyłoby się zasad metodą prób — a to podstawowy sposób, w jaki dzieci poznają gry.
**Odrzucony wariant:** zostawienie starej semantyki i nadrobienie jej tutorialem. Odrzucone, bo tutorial w grze dla siedmiolatka to rzecz, którą się przeklikuje.
**Zabezpieczenie:** przełączniki w CONFIG, powrót to jedna linia na przedmiot.

### Blokada leczenia zastąpiona nietykalnością
**Przyjęte.** Blokada 60 sekund po drzewie zniknęła, w zamian jest 1,2 sekundy nietykalności po każdym trafieniu, z widocznym migotaniem rakiety.
**Dlaczego:** obie mechaniki chronią przed natłukiem obrażeń, ale nietykalność jest widoczna i zrozumiała, a blokada była niewidoczna i wyglądała jak zepsute leczenie.

### Pięć serc zamiast dziesięciu, trzy na start
**Przyjęte.** Tyle dziecko policzy wzrokiem, bez czytania ułamka „7/10". Trzy na start zostawiają zapas na rozwój — jest po co zbierać kwiatki.

### Paliwo wraca do 45%, nie do pełna
**Przyjęte.** Kara ma być odczuwalna, a beczka paliwa ma mieć sens. Bak starcza na około 45 sekund, co wymusza jedną–dwie świadome zbiórki na rundę.

### Wszystkie wodotryski wdrożone, nie tylko bugfixy
**Przyjęte.** Dźwięk, cząsteczki, parallaksa, power-upy i tryb bez przegrywania weszły w tej samej sesji co naprawy.
**Dlaczego:** sama naprawa błędów dałaby grę poprawną i nudną. Dla odbiorcy w tym wieku natychmiastowy feedback i krótkie okna mocy są ważniejsze niż czysta mechanika.

### Jeden plik `game.js`
**Utrzymane** mimo wzrostu do 1143 linii. Projekt ma odpalać się przez otwarcie `index.html` z dysku, bez serwera i bez bundlera — moduły ES na `file://` nie działają przez CORS.

---

## Weryfikacja

Testowane w przeglądarce na `http://127.0.0.1:8899`.

| Co | Wynik |
|---|---|
| `node --check game.js` | przeszło |
| `grep -n "canvas\.\(width\|height\)" game.js` | trafienia tylko w `resizeCanvas()` — brak wycieku pikseli urządzenia do logiki |
| Błędy w konsoli | zero |
| Ekran startowy, legenda z przełączników | działa, legenda zgadza się z rozgrywką |
| Start grą, kolizje, zbiórki | działa |
| Leczenie kwiatkiem | działa — 3 serca urosły do 4 |
| Zbiórka paliwa | działa — 77% urosło do 99% |
| Koniec gry z powodem przegranej | działa — „Wpadłeś w ogień!" |
| Rekord w localStorage | działa — „NOWY REKORD!" |
| Restart spacją | działa — punkty wyzerowane, tablice wyczyszczone, 3 serca |
| Spawn power-upów | 53 na 600 spawnów, czyli mniej więcej co 16 sekund |
| Rozkład typów przedmiotów | zgodny z wagami z CONFIG, około 55% dobrych do 45% złych |
| Rysowanie power-upów | tarcza, magnes i zegar widoczne; tarcza daje pierścień wokół rakiety i ikonę z odliczaniem w HUD |

**Czego nie sprawdzono:** dotyku na fizycznym urządzeniu, ostrości na ekranie 2× DPR, zachowania po pięciu minutach ciągłej gry, dźwięku (panel przeglądarki nie odtwarza audio w tym trybie).

---

## Pułapka, o której warto pamiętać

Podgląd pliku przez `file://` w panelu przeglądarki renderuje się jako statyczny snapshot — skrypt w ogóle nie startuje. Do testów trzeba podnieść lokalny serwer:

```powershell
python -m http.server 8899 --bind 127.0.0.1
```

Druga pułapka jest subtelniejsza. Gdy karta przeglądarki jest ukryta, `requestAnimationFrame` zostaje zdławiony. Gra ma klamrę `dt = Math.min(0.033, dt)`, więc przy dwóch klatkach na sekundę symulacja biegnie piętnaście razy wolniej od zegara ściennego. Pierwsze pomiary balansu w tej sesji były przez to zafałszowane — wyszło 50 metrów na sekundę zamiast 120. Wnioski o tempie poziomów i kamieni milowych trzeba potwierdzić przy widocznej karcie. Pomiary niezależne od płynności (jak rozkład spawnów liczony przez wywołanie `spawnObject()` w pętli) są wiarygodne.

Obie pułapki są opisane w `CLAUDE.md`.

---

## Co zostało otwarte

Pełna lista w `ZADANIA.md`. Najważniejsze: test z dzieckiem, test dotyku na tablecie, potwierdzenie balansu przy pełnej płynności, decyzja o klamrze `dt` (dziś gra zwalnia w czasie zamiast gubić klatki) i muzyka tła generowana oscylatorami.
