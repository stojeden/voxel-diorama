# Miasto — start kolejnego wątku

13 grudnia 2026 · Osiedle Słoneczne · gałąź `codex/miasto-art-lab`.
**Piotr zaakceptował P0–P5 i C1–C4. Obecna wersja odniesienia to C4.**
To nie jest wydanie produkcyjne. Piotr zatwierdza każdy etap osobno po obejrzeniu działającej sceny.

Kontrola P5 obejmowała 586 zaliczonych testów w 70 plikach, kontrolę typów i kadry w Chrome. W krótkiej próbie 960 × 600, DPR 1, High, deszcz, p95 wyniósł 17,2 ms.

## Challenge przed P6 · 13 grudnia 2026

Piotr zaakceptował [C1 po korektach](http://127.0.0.1:4190/art-lab.html?study=sunny-quarter&seed=20260722&moment=morning&weather=clear&pilot=5&scene=1&challenge=1) oraz [C2 · kontakt i światło odbite](http://127.0.0.1:4190/art-lab.html?study=sunny-quarter&seed=20260722&moment=morning&weather=clear&pilot=5&scene=1&challenge=2). Piotr zaakceptował również [C3 · warstwy powietrza i chmury](http://127.0.0.1:4190/art-lab.html?study=sunny-quarter&seed=20260722&moment=morning&weather=clear&pilot=5&scene=1&challenge=3) oraz [C4 · korony, krzewy i trawy](http://127.0.0.1:4190/art-lab.html?study=sunny-quarter&seed=20260722&moment=morning&weather=clear&pilot=5&scene=1&challenge=4). Porównuj kolejno w jednej karcie przy 1585 × 992, DPR 1, High, z dodatkowym freeze=1. Bez challenge pozostaje P5. C5 (materiały elewacji i okna) zaczynamy dopiero na sygnał Piotra po odnowieniu limitu. P6 nadal czeka.

[Zaakceptowany render C4 z Chrome](checkpoints/C4-yard.png) przedstawia podwórko przy 27, lato, godz. 07:50, seed 20260722. W próbie 180 klatek z zatrzymaną symulacją na M1 Pro zarejestrowano 2529 wywołań, 7 209 799 trójkątów, 773 geometrie i 39 tekstur. Czas klatki p95 wyniósł 16,8 ms, CPU p95 8,6 ms. Przy C5 zachowaj dostęp do wariantu challenge=4.

## Tryb pracy na Plus

- Zacznij od GPT-6.3 Astra, poziom Średni, prędkość Standard. Audyt względem referencji 03 zakończony.
- Przy wdrożeniach, testach i poprawkach domyślnie zalecaj Średni. Wyższy poziom proponuj dla konkretnej trudnej decyzji. Ultra rezerwuj na pojedynczy problem, gdy tańsza próba nie wystarczyła. Przed takim zadaniem podaj cel i kryterium zakończenia. Po nim przypomnij o powrocie na Średni.
- Po każdym zadaniu zakończ odpowiedź wierszem „**Następny tryb — [poziom]** · [kolejne zadanie i krótkie uzasadnienie]”. Wskaż też, kiedy wrócić na Średni. Tryb przełącza Piotr. Zaczekaj na jego sygnał przed kolejnym etapem.
- Ograniczaj powtarzanie analiz, liczbę renderów i zakres pracy agentów. Nie zgaduj pozostałego limitu. Przed Ultra przypomnij Piotrowi o sprawdzeniu zużycia w ustawieniach.

## Prompt do wklejenia

> Pracuj w istniejącym /Users/piotr/.codex/worktrees/city-scalability/voxel-diorama na codex/miasto-art-lab. Przeczytaj docs/miasto/HANDOVER.md i trzy podlinkowane dokumenty, obejrzyj wszystkie trzy PNG. P5 zakończone. Stosuj sekcję „Tryb pracy na Plus”. Audyt zakończony, C1–C4 zaakceptowane. Po sygnale Piotra przejdź do C5 w trybie Średnim. Porównaj wynik z zapisanym kadrem C4. Jedna działająca instancja. Bez merge, push i deployu.

[P5 · powidok miasta za torami](http://127.0.0.1:4190/art-lab.html?study=sunny-quarter&seed=20260722&moment=golden&weather=clear&pilot=5&scene=9) · zaakceptowane. Piotr określił układ miasta. Osiedle zamyka miasto od południa. Za południową łąką nie stawiać dzielnic. Miasto będzie rosło na północ, dzielnica po dzielnicy. Po kliknięciu sceny 7 i 8 pokazują wyjazdy Słonecznej, 9 widok na północ, 4 otwartą łąkę. CityBeyond i RailVerge to wizualna zapowiedź, bez adresów, nawigacji i zmian rozkładów. Usunąć odpowiednie fragmenty przy budowie realnych dzielnic. Cel orbity ograniczono do obszaru U4. Kamera może nadal orbitować za obrysem osiedla.

Po uwagach Piotra o pionowych pasach deszczu i efekcie naklejonego zaćmienia poprawiono P5. Sprawdź klawisz 1, oddalenie za granicę osiedla i powrót, następnie 5 i Zaćmienie. EstateHorizon to dekoracyjne przedłużenie łąki i kępy drzew poza mapą, bez zmian nawigacji. W P5 zaćmienie wycina światło tarczy w warstwie słonecznej, rozproszenie i chmury pozostawia na niebie. P6 jeszcze nie rozpoczęto.

[P5 · deszcz przy 27](http://127.0.0.1:4190/art-lab.html?study=sunny-quarter&seed=20260722&moment=morning&weather=rain&pilot=5&scene=2). Po kliknięciu sceny klawisze 1–6 wybierają podwórko, ulicę, jezioro, staw, widok w stronę zaćmienia i ogródki. W menu wybierz Pogodnie po ulewie i po około 8 sekundach obejrzyj oba zbiorniki. W ujęciach 3 i 4 strefa wilgoci jest zakotwiczona nad wybraną wodą dla powtarzalności, nadal potrzebuje światła, odpowiedniego kąta i wilgoci po deszczu. Inne ujęcia zwalniają blokadę. Śnieg narasta stopniowo. Klawisz 5 i przycisk Zaćmienie uruchamiają widok tarczy i 96 sekund przebiegu, klawisz 1 pozwala obejrzeć podwórko w tym samym czasie. Przycisk Zakończ przywraca wybraną porę. Do A/B z P4 używaj tego samego parametru grove=1 w obu wersjach. W trybie review=1 pozostają dotychczasowe przyciski laboratorium.

[P4 · widok przy 18](http://127.0.0.1:4190/art-lab.html?study=sunny-quarter&seed=20260722&moment=morning&weather=clear&pilot=4&streetview=7). W P3 i P4 wszystkie 27 bloków ma wysoki parter i okienka piwniczne. W trybie streetview klawisze 7, 8, 9 pokazują kolejno 18, 17 i 26. Usługi bez zmian. Po rozszerzeniu przeszło 371 testów Art Lab i kontrola typów. Pomiary światła poniżej pochodzą sprzed dodania pozostałych 23 piwnic. Powyższy opis dotyczy etapu P4.

[P4 · złota godzina na podwórku](http://127.0.0.1:4190/art-lab.html?study=sunny-quarter&seed=20260722&moment=golden&weather=clear&pilot=4&grove=1). W menu „Pora dnia” dostępne jest pięć ujęć czasowych oraz „Pełna doba” od świtu, 90 sekund czasu symulacji na dobę. Wybór pojedynczej pory przywraca zwykłe tempo. Klawisze 1–6 zmieniają kadr jak w P3. Do porównań z nieruchomą kamerą użyj `freeze=1` i zmieniaj `pilot=3` / `pilot=4`. Bez rozprowadzania detalu na pozostałe bloki.

P4 dostraja istniejący cykl oświetlenia i niebo. W podwórku 27 dodatkowe smugi światła, cienie koron i odbicie na górnych kondygnacjach są stylizowane. Horyzont, dalsze drzewa i skala detalu trawnika nadal odbiegają od ilustracji. W Chrome przy 960 × 600, DPR 1, High, na trasie świt → poranek → południe → złota godzina → noc w kadrze 1 obie wersje przy złotej godzinie raportowały 2516 wywołań, 6 762 649 trójkątów, 768 geometrii, 37 tekstur, p95 klatki 18,5 ms i CPU 7,5 ms. Krótka próbka z synchronizacją, bez wniosków o zapasie GPU. Do 40. klatki od nawigacji około 5,6 s P3 i 5,5 s P4 w oddzielnych uruchomieniach Chrome.

Zaakceptowany pilot `pilot=1` obejmuje tylną elewację bloku 27 i fragment podwórka. Bez parametru pozostaje P0.

P2 zaakceptowane. [Otwórz blok 6](http://127.0.0.1:4190/art-lab.html?study=sunny-quarter&seed=20260722&moment=morning&weather=clear&freeze=1&pilot=2&facade=5). W tej samej karcie po kliknięciu sceny klawisze 1 i 2 pokazują blok 21, 3 i 4 blok 11, 5 i 6 blok 6. Pierwsze ujęcie każdej pary jest od strony wejść. Skróty działają tylko z parametrem `facade`. Do A/B zmień `pilot=2` na `pilot=1`. Zmiany dotyczą tych trzech adresów i zachowują próbkę P1 na 27.


P3 zaakceptowane. [Wysoki parter](http://127.0.0.1:4190/art-lab.html?study=sunny-quarter&seed=20260722&moment=morning&weather=clear&pilot=3&streetview=1) pierwotnie obejmował bloki 6, 11, 21 i 27. Klawisze 1–6 pokazują wejście i tył 6, ogródki 27, wejścia 21 i 11 oraz całą 6. Porównanie w P3 z parametrem `basement=0` przywraca poprzedni parter. Widoczna część piwnicy ma w makiecie 1,35 m. Wejścia pozostają przy chodniku. Inspiracją były [zdjęcia E i F na s. 85](https://repozytorium.biblos.pk.edu.pl/redo/resources/46943/file/resourceFiles/KranskaA_ProblematykaPoznanskich.pdf#page=9).

 [Poranek z ruchem traw i koron](http://127.0.0.1:4190/art-lab.html?study=sunny-quarter&seed=20260722&moment=morning&weather=clear&pilot=3&grove=1). Klawisze 1–6 wybierają podwórko, skrót, ogródki, łąkę, rosę i widok z góry. Do porównań z tym samym czasem dodaj `freeze=1` i zmieniaj `pilot=2` / `pilot=3`. Parametr `grove` wybiera zestaw ujęć zamiast `facade`. Bez rozprowadzania na całe U4.

## Jak wejść w projekt

1. Sprawdź `pwd`, `git status -sb`, `git log -2 --oneline`. Zwykły katalog projektu to inny checkout. Nie przełączaj go, nie resetuj zmian ani nie zakładaj, że lokalne commity są na serwerze.
2. Przeczytaj [kierunek artystyczny](ART_DIRECTION.md) i otwórz obrazy, następnie [etapy i kryteria odbioru](ROADMAP.md) i [techniczne zasady pracy](TECHNICAL_CONSTRAINTS.md).
3. Otwórz [Słoneczne U4](http://127.0.0.1:4190/art-lab.html?study=sunny-quarter). To pełna makieta 27 bloków w Art Lab, nie strona główna, historyczne próbki quarter/courtyard ani dawne ?layout=sloneczne. Najpierw utrwal bazę. Nie generuj kolejnej ilustracji zamiast działającego 3D.
4. Po odbiorze aktualizuj w tym miejscu stan, decyzję Piotra i następny krok. Nie dopisuj akceptacji za niego.

## Co zachować

Miasto wyrasta z „Kropli Rosy i Ostatniego Państwa”. Widz może przystanąć przy kiosku, obserwować okna albo iść wzrokiem za kimś do autobusu. Bez panelu startowego, przymusowego kadru i odtwarzacza. Bohater mieszka na dziewiątym piętrze w bloku 21, klatka F (szósta). Bohaterem przestrzeni jest całe osiedle.

Zachowaj układ U4: wysokie łamańce inspirowane Ratajami (parter + 11 pięter), niższe wyjątki i narożniki, dziedzińce, szkołę, pawilon, sklepik, Ćmę przy 24, RTV, ciepłownię, supermarket i pętlę za nim. Auta mogą wjechać między bloki; autobus pozostaje przy głównej ulicy. Jedna stacja kolejki. Łąka za blokami, bajorko i większe jezioro to dwa miejsca.

Poranny kurs 21/F do miasta około 08:00 działa w czasie świata. Nie oznacza to kompletnej wymiany pasażerów. **Listopadowe P0 parytetu i P1 symulacji to osobny plan.** Nie uznawaj za ukończone na podstawie istnienia modeli: kolejki z portalami, pełnych podróży, listonosza z psem, UFO i krowy z rolnikiem, kradzieży w sklepie, sezonowego wędkarza, Cyberpunku ani pozostałych funkcji pierwowzoru. Osobno wrócą rytmy mieszkańców, parkowanie i ruch uliczny, później ewentualnie Zielone i centrum. AR zamrożone, dźwięk na końcu.

Źródła: [plan U4](../superpowers/specs/2026-11-02-sloneczne-plac-u4.md), [transport U3](../superpowers/specs/2026-11-02-sloneczne-transport-u3.md), [wizja i parytet](../superpowers/plans/2026-11-05-miasto-wizja-i-parytet.md), [historia Art Lab](../../src/art-lab/README.md). Historyczne pomiary dotyczą opisanych tam próbek.
