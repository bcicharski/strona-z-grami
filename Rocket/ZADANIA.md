# Zadania

Lista rzeczy do zrobienia w grze rocket_game, od tego, co blokuje zabawę, po pomysły na później.

## Do zrobienia
- [ ] **[P1]** Zagrać z siedmiolatkiem i sprawdzić, czy po jednej rundzie bez tłumaczenia potrafi powiedzieć, co jest dobre, a co złe — to jedyny prawdziwy test tego wdrożenia.
- [ ] **[P1]** Przetestować sterowanie palcem na prawdziwym tablecie lub telefonie — dotyk sprawdzony był tylko w symulacji.
- [ ] **[P2]** Sprawdzić balans na pełnej płynności: czy poziom co 350 punktów i kamień milowy co 1000 metrów wypadają w dobrym tempie — pomiary robione przy zdławionej karcie przeglądarki są niemiarodajne. Auto-pauza przy `blur` zatrzymuje grę po kliknięciu w DevTools, więc do pomiarów trzeba to obejść.
- [ ] **[P2]** Klamra `dt` wynosi 0.033 sekundy, więc przy spadku płynności gra zwalnia w czasie zamiast gubić klatki — zdecydować, czy to zostaje.
- [ ] **[P2]** Dograć muzykę tła generowaną oscylatorami — prosta pętla, bez plików audio.
- [ ] **[P3]** Zapisywać pięć najlepszych wyników zamiast jednego rekordu.
- [ ] **[P3]** Dodać przeciwnika, który porusza się inaczej niż w linii prostej, na przykład leci falą w stronę rakiety.
- [ ] **[P3]** Dodać licznik zebranych przedmiotów na ekranie końca gry.
- [ ] **[P1]** Sprawdzić pauzę na tablecie: czy dotknięcie paska adresu albo powiadomienie nie wywołuje fałszywej pauzy co kilka sekund. Gdyby tak było, zostaje sam `visibilitychange`, bez `blur`.
- [ ] **[P2]** Sprawdzić, czy dziecko ciągnące rakietę palcem nie łapie przypadkiem przycisku pauzy w prawym dolnym rogu. Reakcja to przesunięcie przycisku, nie rezygnacja z niego.
- [ ] **[P3]** Po sesji z dzieckiem zdecydować o „taranie" z tarczy — punkty za zniszczenie przeszkody i napis „BUM!". Wdrażać tylko, jeśli dziecko celowo wlatuje w przeszkody albo narzeka na bezradność.

## W toku
Nic w toku.

## Zrobione
- [x] **[P1]** Niewidzialny balon — zła nazwa pliku z obrazkiem, naprawiona. (2026-11-22)
- [x] **[P1]** Leczenie kwiatka i samolotu — 60-sekundowa blokada po drzewie, naprawiona. (2026-11-22)
- [x] **[P1]** Znikające życie co około 33 sekundy — wyczerpanie paliwa bez sygnału, naprawione. (2026-11-22)
- [x] **[P1]** Zamarznięcie na czarnym ekranie przy nieudanym wczytaniu obrazka, naprawione. (2026-11-22)
- [x] **[P1]** Restart po przegranej wymagał F5, naprawione. (2026-11-22)
- [x] **[P1]** Strzałki przewijały stronę zamiast sterować rakietą, naprawione. (2026-11-22)
- [x] **[P1]** Rakieta leciała sama po przełączeniu okna, naprawione. (2026-11-22)
- [x] **[P1]** Drzewa unosiły się na losowej wysokości, naprawione. (2026-11-22)
- [x] **[P1]** Trafienia liczone mimo minięcia przeszkody (przezroczyste marginesy), naprawione. (2026-11-22)
- [x] **[P1]** Dopasowanie do małych ekranów i ostrość na wysokiej rozdzielczości, naprawione. (2026-11-22)
- [x] **[P2]** Ekrany startowy i restart. (2026-11-22)
- [x] **[P2]** Punkty i poziomy. (2026-11-22)
- [x] **[P2]** HUD — serca i słupek paliwa. (2026-11-22)
- [x] **[P2]** Feedback — pływające napisy, błysk, wstrząs i iskry. (2026-11-22)
- [x] **[P2]** Dźwięk, z wyciszeniem klawiszem M. (2026-11-22)
- [x] **[P2]** Power-upy: tarcza, magnes, zegar. (2026-11-22)
- [x] **[P2]** Tło i animacje — warstwy paralaksy, zmiana nieba, smuga ognia. (2026-11-22)
- [x] **[P2]** Sterowanie dotykiem i myszą. (2026-11-22)
- [x] **[P2]** Tryb bez przegrywania, klawisz K. (2026-11-22)
- [x] **[P2]** Decyzja zapadła: nowa semantyka zostaje — balon daje punkty, samolot jest przeszkodą. (2026-11-23)
- [x] **[P3]** Ekran pauzy pod klawiszem P — pauza działa: klawisz P lub Escape, przycisk dotykowy i automatyczne zatrzymanie przy utracie fokusu. (2026-11-23)
- [x] **[P2]** Decyzja: strzelanie do przeszkód i przełącznik trybu w menu odrzucone; jeśli walka kiedyś wejdzie, to jako „taran" z tarczy. Uzasadnienie w CLAUDE.md. (2026-11-23)
