# rocket_game — ustalenia projektowe

## Czym to jest
Prosta gra przeglądarkowa: rakieta leci przez ekran i zbiera lecące na nią przedmioty — część pomaga, część szkodzi.
**Odbiorca: 7-letni chłopiec.** Każda decyzja projektowa podporządkowana temu: ma być zrozumiałe, kolorowe, nagradzające i bez frustracji.

## Stack i ograniczenia twarde
- Statyczne pliki. Gra odpala się przez otwarcie `index.html` z dysku (`file://`) — bez serwera.
- Zero npm, zero bundlera, zero CDN, zero zewnętrznych bibliotek.
- Zero nowych plików graficznych. Istniejące PNG z `images/` zostają; wszystko inne rysowane kształtami na canvasie.
- Dźwięk tylko generowany przez WebAudio API (oscylatory) — żadnych plików audio.
- Cała logika w jednym `game.js`. Canvas 2D.

## Struktura plików
```
index.html      — szkielet, style, canvas 800x600
game.js         — cała logika gry
images/         — baloon.png, bird.png, fire.png, flower.png, fuel.png, plane.png, rocket.png, tree.png
CLAUDE.md       — ten plik: kluczowe ustalenia
ZADANIA.md      — rejestr zadań (prowadzi kronikarz)
CHANGELOG.md    — historia zmian (prowadzi kronikarz)
.claude/agents/ — definicje agentów
```
**Uwaga na nazwę pliku:** obrazek balonu nazywa się `baloon.png` (jedno „l"), nie `balloon.png`.

**Orientacja grafik:** kod obraca wyłącznie sprite rakiety (`ROCKET_SPRITE_ROT`, bo `rocket.png` celuje w górę, a gra leci w prawo). Każdy inny PNG jest rysowany dokładnie tak, jak leży na dysku. Grafiki obiektów mają więc być narysowane już w pozycji lotu — poziomo, zwrócone w lewo, bo w tę stronę się poruszają. Proporcje pliku mają pasować do `w`/`h` z tablicy `TYPES`; samolot ma box 84×52, więc pionowa grafika byłaby w nim ściskana (dlatego `plane.png` został obrócony o 90° w wersji 0.3.0).

## Mechanika — założenia bazowe (niezmienne)
- Rakieta porusza się po ekranie.
- Rakieta ma określoną liczbę żyć i poziom paliwa.
- Paliwo spada z upływem czasu.
- Część przedmiotów lecących przez ekran odbiera życia.
- Życia i paliwo można odzyskać, zbierając wybrane przedmioty.

## Zasady projektowe dla 7-latka
1. **Zawsze widać, co się stało i dlaczego** — każda zmiana życia/paliwa ma natychmiastowy sygnał wizualny i dźwiękowy.
2. **Żadnych ukrytych kar** — jeśli coś blokuje leczenie albo obniża statystykę, musi to być widoczne na HUD.
3. **Brak ścian trudności** — trudność rośnie łagodnie, nigdy skokowo.
4. **Przegrana nie kończy zabawy** — restart jednym klawiszem/kliknięciem, bez menu.
5. **HUD ikonami, nie tekstem** — serca i słupek paliwa; dziecko nie musi czytać liczb.
6. **Nagroda za zabawę, nie tylko za przeżycie** — punkty, poziomy, odległość.
7. **Sterowanie wieloma sposobami** — klawiatura, mysz/dotyk, spacja do startu.

## Zespół agentów (`.claude/agents/`)
| Agent | Model | Uprawnienia | Rola |
|---|---|---|---|
| `analityk` | Opus | tylko czytanie | analizuje kod, projektuje rozwiązania i plan wdrożenia |
| `wdrozeniowiec` | Sonnet | modyfikuje pliki | wdraża plan analityka dosłownie, nie wymyśla mechanik |
| `kronikarz` | Haiku | pisze tylko docs | prowadzi ZADANIA.md i CHANGELOG.md, raportuje użytkownikowi |

**Przepływ pracy:** analityk diagnozuje i projektuje → wdrożeniowiec wdraża → kronikarz zapisuje i raportuje.

Granice: wdrożeniowiec nie dotyka `ZADANIA.md`, `CHANGELOG.md`, `CLAUDE.md`. Kronikarz nie dotyka kodu. Analityk nie dotyka niczego.

**Kronikarz w rozmowie z użytkownikiem używa minimum słów i nie powtarza treści, którą zapisał w plikach.**

Rejestr agentów ładuje się przy starcie sesji — nowe pliki w `.claude/agents/` działają dopiero po restarcie Claude Code.

## Ustalenia mechaniki (po analizie, wdrożenie 0.2.0)

### Zmiana semantyki przedmiotów — POTWIERDZONA 2026-11-23
Pierwotnie balon zabierał życie, a samolot i kwiatek leczyły. To odwrotnie do intuicji 7-latka (balon czyta się jako nagrodę, samolot jako coś, w co się wbija) — dziecko nie nauczyłoby się zasad przez próbowanie.

Bartosz zatwierdził nowy układ. Nie wracamy do poprzedniego bez jego wyraźnej decyzji.

Nowy układ:
- **nagrody:** beczka paliwa (+paliwo), kwiatek (+1 serce), balon (+25 pkt), tarcza/magnes/zegar (power-upy)
- **przeszkody:** ptak (-1), samolot (-1), drzewo (-1), ogień (-2)

Powrót do starego układu to zmiana jednej linii: przełączniki `BALLOON_IS_GOOD` i `PLANE_IS_GOOD` w bloku CONFIG.

### Usunięte mechaniki
- **Blokada leczenia 60 s po drzewie** (`HEAL_BLOCK_MS`) — drzewo pojawiało się ~10 razy na minutę, więc blokada praktycznie na stałe wyłączała leczenie, i to niewidocznie. Zastąpiona **widoczną nietykalnością 1,2 s** po trafieniu (rakieta migocze).
- **Paliwo wracające do pełna po wyczerpaniu** — kara -1 życie co 33 s bez żadnego sygnału na ekranie. Teraz paliwo wraca do 45%, a utrata serca ma napis, dźwięk i błysk.

### Balans
Życia 3 na start / 5 maksimum (zamiast 10 — tyle serc dziecko policzy wzrokiem). Paliwo na ~45 s lotu. Spawn co 1,2 s na poziomie 1, schodzi do 0,55 s. Poziom co 350 punktów. Rozkład wag: ~51% przedmiotów dobrych, ~49% złych — zamierzona przewaga nagrody nad karą.

Pełna tabela przedmiotów, wartości stałych i uzasadnienia: patrz blok CONFIG w `game.js`.

### Dodane dla 7-latka
Ekran startu i restart jednym klawiszem, punkty + poziomy + metry, ruch w dwóch osiach, sterowanie myszą i dotykiem, HUD z sercami i słupkiem paliwa, pływające napisy `-1` / `+25`, błysk i wstrząs ekranu, cząsteczki, dźwięk z WebAudio (oscylatory, bez plików), power-upy (tarcza / magnes / zwolnienie czasu), tło z parallaksą zmieniające się z poziomem, smuga ognia rakiety, tryb bez przegrywania (klawisz `K`), wyciszenie (`M`), rekord w localStorage.

## Pauza (0.3.0)

**Czas gry jest akumulacyjny, nie ścienny.** `gameTimeMs` rośnie jako suma `dt` i jest czytany przez `gameNow()`. `performance.now()` nie występuje już w pliku ani razu — kontrola: `grep -n "performance.now" game.js` ma dawać zero trafień.

Powód: siedem zmiennych trzyma terminy czasowe (`invulnUntil`, `shieldUntil`, `magnetUntil`, `slowUntil`, `lastPowerupAt`, `overSince`, `heartPulseAt`). Przy zegarze ściennym pauza oznaczałaby, że tarcza wygasa w jej trakcie, a `draw()` czytając te same zmienne pokazywałby opróżniający się pierścień tarczy na oczach dziecka. Odrzucony wariant: przesuwanie wszystkich terminów o długość pauzy — wymaga pamiętania o każdej przyszłej zmiennej czasowej i nie naprawia opróżniających się pierścieni.

Efekt uboczny, zamierzony: 6 s tarczy to teraz 6 s **ruchu świata**, nie zegara. Na słabym sprzęcie power-up trwa tyle, ile trzeba.

**`clock` zostaje na zegarze ściennym** i chodzi także w pauzie — napędza wyłącznie animacje interfejsu (pulsowanie koła „GRAJ").

**Zegar nalicza się w `loop()`, nie w `update()`.** To nie jest kosmetyka: gałąź `crashed` nie wywołuje `update()`, więc przy naliczaniu w `update()` warunek `OVER_LOCK_MS` nigdy by nie minął i **ekran awarii przestałby dać się zrestartować spacją**.

**Pauza to flaga `paused`, nie czwarty stan `STATE`.** `state` jest czytany w 11 miejscach; czwarty stan groziłby cichą zmianą znaczenia warunków `state !== STATE.PLAY`. Flaga obowiązuje wyłącznie przy `state === STATE.PLAY` i jest gated w jednym miejscu — w `loop()`.

**Auto-pauza przy `blur` i `visibilitychange`** jest dla 7-latka ważniejsza niż klawisz. Wcześniej przy Alt-Tab klawisze były zwalniane, ale świat leciał dalej i dziecko wracało do przegranej.

Sterowanie: `P` / `Escape` przełączają, spacja i Enter wznawiają, przycisk pauzy w prawym dolnym narożniku jest jedynym sposobem na pauzę bez klawiatury. **Pierwszy dotyk w pauzie tylko wznawia i nie ustawia `pointerActive`** — inaczej rakieta skoczyłaby do miejsca kliknięcia napisu, prosto na przeszkodę.

Bez odliczania 3-2-1: świat jest widoczny pod przezroczystą nakładką, a wznowienie daje 1,2 s nietykalności. Spam `P` daje przez to nieśmiertelność — świadomie zaakceptowane.

`AudioContext` nie jest wstrzymywany (`suspend()` zamroziłby `currentTime` i ogony `setTimeout` zagrałyby naraz po wznowieniu), ale `resumeGame()` woła `audioCtx()`, bo przeglądarka mobilna sama wstrzymuje kontekst w tle.

## Walka z przeszkodami — ODRZUCONE w obecnej formie (2026-11-23)

Rozważane: power-upy pozwalające niszczyć przeszkody, z przełącznikiem w menu. **Nie wdrażamy strzelania ani przełącznika trybu.**

Powody:
- Rdzeń gry to „unikaj i zbieraj"; tabela wag i `MAX_OBJECTS` są pod to wyskalowane. Autostrzał czyści ekran szybciej, niż spawn go zapełnia, więc trzeba by zrobić drugi, równoległy balans.
- Przycisk ognia na tablecie wymaga refaktoru wejścia. Dziś jest jeden wskaźnik z `setPointerCapture`; drugi palec przechwyciłby sterowanie i przeciągnął rakietę.
- Przełącznik w menu rozdwaja utrzymanie: dwa zestawy wag, dwa zestawy playtestów przy każdej zmianie trudności.

**Jeśli walka kiedyś ma być, to jako „taran" — i on już technicznie istnieje.** Przy aktywnej tarczy kolizja kasuje przeszkodę, a `damageRocket` wychodzi bez obrażeń. Brakuje wyłącznie odczytu: punktów za zniszczenie, napisu „BUM!" zamiast „TARCZA!" i większego wybuchu. To ~5 linii, zero nowego wejścia, zero przełącznika.

Kiedy: dopiero po sesji z dzieckiem i tylko przy jednym z dwóch objawów — celowe wlatywanie w przeszkody albo narzekanie na bezradność. Jeśli zamiast tego będzie frustracja trafieniami, odpowiedzią jest większa waga tarczy albo dłuższe `SHIELD_SEC`, nie nowa mechanika.

Czego nie robić w żadnym wariancie: stałego taranu bez power-upa (likwiduje unikanie, czyli całą grę), pocisków jako obiektów w `objects[]` (nowa pętla kolizji i nowe hitboxy) oraz odłamków do zbierania po zestrzeleniu (nagroda w miejscu przeszkody uczy lecenia w niebezpieczeństwo).

### Decyzje techniczne
- Układ logiczny **`VIEW_W` × `VIEW_H` = 800×600**. `canvas.width`/`canvas.height` to piksele urządzenia i wolno ich dotykać **tylko** w `resizeCanvas()`. Wszystkie obliczenia w jednostkach logicznych.
- Każde rysowanie sprite przez `drawSprite()` — przy braku obrazka rysuje kolorową elipsę. Nic nie może być niewidzialne, a `drawImage(undefined)` zamrażał całą grę.
- Ciało `loop()` w `try/catch`, `requestAnimationFrame` wywoływane bezwarunkowo — wyjątek nie zabija pętli.
- `localStorage` zawsze w `try/catch` — na `file://` origin to `null` i dostęp może rzucić `SecurityError`.
- `AudioContext` tworzony leniwie przy pierwszym geście użytkownika (polityka autoplay).
- Hitboxy zwężone względem sprite: nagrody luźne (łatwo zebrać), przeszkody ciasne (sprawiedliwie unikać).

## Konwencje kodu
- Komentarze po polsku, nazwy zmiennych i funkcji po angielsku.
- Stałe konfiguracyjne UPPER_SNAKE_CASE w bloku CONFIG na górze pliku. Zero magicznych liczb w ciele funkcji — wyjątkiem są proporcje geometryczne kształtów rysowanych ręcznie (serce, ikony power-upów, trawa), bo wyniesienie ich do CONFIG zaciemniłoby kod.
- Ruch liczony w px/s i mnożony przez `dt` — nigdy na klatkę.
- Po każdej zmianie w kodzie: `node --check game.js`.
- Kontrola po zmianie skalowania: `grep -n "canvas\.\(width\|height\)" game.js` — trafienia dozwolone wyłącznie w `resizeCanvas()`.

## Jak testować
Gra docelowo działa z `file://`, ale **do testów uruchamiaj ją przez lokalny serwer** — podgląd pliku z dysku w panelu przeglądarki renderuje się jako statyczny snapshot i skrypt nie wystartuje:

```powershell
python -m http.server 8899 --bind 127.0.0.1
```

Potem `http://127.0.0.1:8899/index.html`.

**Pułapka pomiarowa:** gdy karta przeglądarki jest ukryta albo w tle, `requestAnimationFrame` jest dławiony. Przy klamrze `dt = Math.min(0.033, dt)` symulacja zwalnia w czasie rzeczywistym kilkunastokrotnie, więc pomiary punktów na sekundę czy metrów na sekundę z zegara ściennego są wtedy bezwartościowe. Balans mierz przy widocznej karcie albo licz deterministycznie — np. wywołując `spawnObject(now)` w pętli i zliczając rozkład typów.

## Historia pracy

**0.2.0 (2026-11-22)** — pierwszy przebieg zespołu agentów. Analityk znalazł 9 bugów i zaprojektował 23-krokowy plan, wdrożeniowiec przepisał `game.js` od zera (201 → 1143 linii), gra sprawdzona w przeglądarce: start, kolizje, leczenie, paliwo, koniec gry z powodem, rekord, restart, power-upy. Zero błędów w konsoli.

Plan wdrożenia 0.2.0 był plikiem roboczym w katalogu tymczasowym — nie przetrwał sesji. Jeśli potrzebny ponownie, trzeba go odtworzyć z `CHANGELOG.md` i bloku CONFIG.
