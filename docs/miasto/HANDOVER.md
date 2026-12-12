# Miasto — start kolejnego wątku

12 grudnia 2026 · Osiedle Słoneczne · ostatni zatwierdzony punkt P3 `9abe9c9`.
**Wizualne P3 wraz z wysokim parterem zaakceptowane 12.12.2026. P4 pokazane, po pozytywnej ocenie światła Piotr poprosił o piwnice w pozostałych blokach i zakończenie sesji.**
To nie jest wydanie produkcyjne. Piotr zatwierdza każdy etap osobno po obejrzeniu działającej sceny.

## Prompt do wklejenia

> Pracuj w istniejącym /Users/piotr/.codex/worktrees/city-scalability/voxel-diorama na codex/miasto-art-lab. Przeczytaj docs/miasto/HANDOVER.md i trzy podlinkowane dokumenty, obejrzyj wszystkie trzy PNG. Wróć do odbioru P4 z piwnicami. Po potwierdzeniu przez Piotra przejdź do P5 z ROADMAP.md w sunny-quarter. Pokaż mi działający fragment w jednej karcie oraz porównanie przed/po. Po P5 zatrzymaj się do mojej oceny. Bez merge, push i deployu.

[Koniec sesji · widok przy 18](http://127.0.0.1:4190/art-lab.html?study=sunny-quarter&seed=20260722&moment=morning&weather=clear&pilot=4&streetview=7). W P3 i P4 wszystkie 27 bloków ma wysoki parter i okienka piwniczne. W trybie streetview klawisze 7, 8, 9 pokazują kolejno 18, 17 i 26. Usługi bez zmian. Po rozszerzeniu przeszło 371 testów Art Lab i kontrola typów. Pomiary światła poniżej pochodzą sprzed dodania pozostałych 23 piwnic. P5 jeszcze nie rozpoczęto.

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
