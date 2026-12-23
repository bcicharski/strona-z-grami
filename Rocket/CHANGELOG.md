# Changelog

Dziennik zmian gry rocket_game, czyli tego, co gracz zobaczy, usłyszy i poczuje w każdej wersji.

## [0.3.0] - 2026-11-23

### Dodane
- Grę można zatrzymać klawiszem P albo Escape, a na ekranie dotykowym przyciskiem pauzy w prawym dolnym rogu.
- Na ekranie pauzy świat jest widoczny pod przyciemnieniem, więc widać, gdzie są przeszkody, zanim gra ruszy dalej.
- Wznowienie jednym dotknięciem w dowolne miejsce ekranu, spacją albo klawiszem P.
- Duże zielone koło ze strzałką „graj dalej" — czytelne dla dziecka, które jeszcze nie czyta płynnie.
- Po wznowieniu rakieta jest przez chwilę nietykalna, więc powrót do gry nie kosztuje serca.
- Dźwięk przy zatrzymaniu i przy wznowieniu gry.

### Zmienione
- Gra zatrzymuje się sama, gdy okno straci fokus albo karta przejdzie w tło. Wcześniej rakieta stawała, ale przeszkody leciały dalej i dziecko wracało do przegranej.
- Czas działania tarczy, magnesu i spowolnienia liczy się teraz tempem gry, a nie zegarem. Na wolniejszym sprzęcie power-up trwa tyle, ile powinien, a w pauzie w ogóle nie upływa.

### Naprawione
- Power-upy nie wygasają już podczas pauzy, a ich pierścienie odliczania nie opróżniają się przy zatrzymanej grze.

## [0.2.0] - 2026-11-22

### Dodane
- Pojawił się ekran startowy z tytułem, legendą przedmiotów i zachętą do gry.
- Po przegranej można zagrać ponownie, naciskając spację albo klikając, bez odświeżania strony.
- Pojawiły się punkty, poziomy trudności i licznik przebytych metrów.
- Najlepszy wynik zostaje zapisany i pamiętany między kolejnymi wizytami w grze.
- Zamiast samego tekstu w rogu ekranu pojawiły się serca i słupek paliwa.
- Nad rakietą wyskakują napisy "-1", "+25" i "+PALIWO" przy każdej zmianie stanu.
- Przy trafieniu ekran błyska, drga i wybucha chmura iskier.
- Przy każdej zbiórce wybuchają iskry w kolorze zebranego przedmiotu.
- Pojawiły się dźwięki zbiórki, leczenia, trafienia, ostrzeżenia o paliwie, awansu na nowy poziom i końca gry; klawisz M wycisza grę.
- Pojawiły się trzy power-upy: tarcza daje chwilową nietykalność, magnes przyciąga dobre przedmioty do rakiety, a zegar spowalnia czas.
- Co tysiąc metrów przychodzi bonus punktowy i rozbrzmiewa fanfara.
- Na ekranie startowym klawisz K włącza tryb bez przegrywania.
- Rakietę można sterować myszą i palcem; płynnie podąża za dotykiem, a gra działa na tablecie.
- Rakietę można prowadzić w dwóch osiach, strzałkami albo klawiszami WASD.
- Tło zyskało głębię: chmury, wzgórza, pas ziemi i trawę, a każda warstwa przesuwa się z inną prędkością.
- Niebo zmienia się z poziomem: najpierw dzień, potem zachód słońca, a na końcu kosmos z gwiazdami.
- Za rakietą zostaje smuga ognia i dym.
- Rakieta przechyla się przy zmianie wysokości, a ptaki i balony falują w locie, ogień pulsuje.
- Ekran końca gry pokazuje powód przegranej, na przykład "Wpadłeś w ogień!".
- Po trafieniu rakieta przez chwilę miga i jest nietykalna, dając chwilę na ochłonięcie.

### Zmienione
- Serc jest pięć zamiast dziesięciu, a na starcie trzy — tyle dziecko policzy wzrokiem.
- Balon daje punkty zamiast zabierać życie, a samolot stał się przeszkodą, której trzeba unikać.
- Gra zaczyna się wolniej i przyspiesza stopniowo z każdym poziomem.
- Paliwo starcza na około 45 sekund, a po wyczerpaniu bak napełnia się tylko do połowy.
- Dobre przedmioty łapie się z większej odległości, a przeszkody gryzą tylko przy wyraźnym zderzeniu.
- Gra skaluje się do rozmiaru okna i jest ostra na ekranach o wysokiej rozdzielczości.

### Naprawione
- Balon był niewidoczny, a mimo to zabierał życie.
- Kwiatek i samolot przestawały leczyć po pierwszym zderzeniu z drzewem.
- Co około 33 sekundy znikało jedno życie bez żadnego sygnału, a gracz nie wiedział dlaczego.
- Gra zamierała na czarnym ekranie bez komunikatu, gdy któryś obrazek się nie wczytał.
- Po przegranej nową grę dało się zacząć tylko po odświeżeniu strony klawiszem F5.
- Strzałki przewijały stronę zamiast sterować rakietą.
- Po przełączeniu na inne okno rakieta leciała dalej sama i wpadała w krawędź ekranu.
- Drzewa unosiły się w powietrzu na losowej wysokości.
- Trafienia liczyły się, mimo że rakieta wyraźnie minęła przeszkodę.
- Gra nie mieściła się na małych ekranach i była rozmyta na ekranach o wysokiej rozdzielczości.

### Usunięte
- Po zderzeniu z drzewem leczenie na minutę przestawało działać.
