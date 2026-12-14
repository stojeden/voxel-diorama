# Miasto — start kolejnego wątku

14 grudnia 2026 · Osiedle Słoneczne · gałąź `codex/miasto-art-lab`.
**Piotr zaakceptował P0–P5 i challenge wizualny do C7.6 włącznie. Piotr zlecił zabezpieczenie P6.1–P6.8 na gałęzi roboczej, aktualizację planu i P6.9. [Plan do premiery i po niej](ROADMAP.md#plan-wydań).**

## P6.8 · z poziomu trawy · punkt kontrolny

[Spacer w deszczu](http://127.0.0.1:4190/art-lab.html?study=sunny-quarter&seed=20260722&moment=morning&weather=rain&pilot=6.8&scene=49&clock=07:49:54). Shift+P powtarza spacer. Żeby sprawdzić dolny limit, ustaw orbitę poziomo i przeciągnij w górę prawym przyciskiem. Kamera sunny-quarter zachowuje 6,5 cm zapasu nad zerem, a w wariantach z nawigacją także nad wykrytą nawierzchnią. Korekta obejmuje śledzenie pasażera i bliską płaszczyznę odcinania. Ściany pozostają przenikalne.

W pilot=6.8 trawa i kwiaty dochodzą lokalnie wokół alejki i ławki. Dodatkowe liście krzewów z grupy courtyard-hedge wygasają między 13 a 23 m od kamery. Chrome High 1585 × 992, DPR 1, scene=48, freeze=1, 07:50, pogodnie, 180 próbek. P6.7 → P6.8 wywołania 1635 → 1641, trójkąty 8 890 919 → 9 089 913, tekstury 72 → 72, p95 17,6 → 17,5 ms, CPU p95 8,4 → 9,6 ms. Krótka próba bez pomiaru GPU. Sprawdzone również Low w deszczu, dwa zbliżenia przy ziemi i przejście do śledzenia.

## P6.7 · rytm podwórka

[Spacer przy ławce](http://127.0.0.1:4190/art-lab.html?study=sunny-quarter&seed=20260722&moment=morning&weather=rain&pilot=6.7&scene=49&clock=07:49:54). Shift+P powtarza poranny spacer. Na tej samej kamerze ustaw moment=day&clock=12:29:55 albo moment=golden&clock=18:19:53. Pies idzie obok opiekuna, węszy, a w deszczu otrzepuje głowę. Trzy przejścia między blokami 27 i 18 różnią się tempem, kierunkiem i długością postoju. Smycz jest animowana pomiędzy dłonią i obrożą, nie ma własnej fizyki.

Sąsiedzi z 21/G i 21/H spotykają się o 08:00, 12:10 i 18:10. Czytelnicy są na ławkach od 07:15 do 09:00 i od 16:00 do 19:45. Shift+B w razie potrzeby ustawia 08:00, aby pokazać czytelnika. Gazeta jest zadrukowana z obu stron, górna krawędź odchylona od twarzy. Grafik dotyczy tych scen, reszta statycznych mieszkańców pozostaje bez harmonogramu. Na granicach przedziałów postacie pojawiają się lub znikają bez animacji wejścia do domu.

Chrome High 1585 × 992, DPR 1, scene=48, freeze=1, 07:50, pogodnie, 180 próbek przed końcową optymalizacją pauzy. P6.6 → P6.7 wywołania 1627 → 1635, trójkąty 8 873 007 → 8 890 919, p95 17,4 → 17,4 ms, CPU p95 8,8 → 9,5 ms. Krótka próba bez pomiaru GPU. Sprawdzone High i Low, deszcz, obrót w ruchu, noc, powrót do ławki i przerwa między spotkaniami. TypeScript i 413 testów Art Lab zaliczone.

## P6.6 · sąsiedzi w deszczu

[Wyjście z 21/G](http://127.0.0.1:4190/art-lab.html?study=sunny-quarter&seed=20260722&moment=morning&weather=rain&pilot=6.6&scene=47&clock=07:59:35). Shift+H powtarza wyjście, Shift+Y pokazuje spotkanie sąsiadów z 21/G i 21/H, Shift+B czytelnika na ławce (scene 47, 46, 48). Shift+J wraca do autobusu. Pogodę zmieniaj w menu. Dwie ławki mają czytelników. Spotkanie na chodniku jest minutową pętlą. Przy klatkach spacer zaczyna się przy krawędzi daszku na przechodnim odcinku, bez animacji drzwi. Zastąpiono statycznego mieszkańca stojącego na trasie.

Parasole korzystają z natężenia opadów, dwóch progów i wspólnej geometrii instancjonowanej. Osłony obejmują dachy z kontraktu, zadaszenia wejść, wiaty, peron, galerię i markizy. Pozycje nieruchomych mieszkańców są sprawdzane przy składaniu sceny. Ruchomi korzystają z bieżącego położenia i fazy podróży. Parasole znikają na granicy osłony oraz przed wejściem do pojazdu. Nie ma symulacji kolizji czaszy z otoczeniem, drzewa nie liczą się jako dach.

Chrome High, 1585 × 992, DPR 1, scene=45, deszcz, freeze=1, 08:00, po 180 próbek. P6.5 → P6.6 wywołania 952 → 966, trójkąty 5 507 680 → 5 560 984, geometrie 185 → 192, tekstury 51 → 55, p95 18,4 → 18,0 ms, CPU p95 5,6 → 5,8 ms. Krótka próba bez pomiaru GPU. Sprawdzone High, Low, obrót, start na sucho i w deszczu, ponowne otwarcie, wybór kamer i wsiadanie. TypeScript OK. Pełne 412 testów Art Lab przed dodaniem czytelników, po tej zmianie powtórzono testy mieszkańców, osłon i podróży.

## P6.5 · poranna kolejka

[Poranny kurs](http://127.0.0.1:4190/art-lab.html?study=sunny-quarter&seed=20260722&moment=morning&weather=clear&pilot=6.5&scene=32&trip=stop). Shift+J odtwarza dojście, Shift+D otwarcie drzwi. Zostaw mysz w spokoju do odjazdu, żeby zobaczyć automatyczną kamerę. Q daje plan ogólny. Dwie osoby z wiaty zajmują oddzielne miejsca za bohaterem w kolejności wejścia. Przednimi drzwiami wysiada pasażerka i wraca przez wschodnią rampę i pawilony do 21/F po odwróconej trasie bohatera. Drzwi pozostają otwarte do zajęcia miejsc. Scenariusz jednego kursu na P0, bez symulacji całej sieci i bez przebudowy statycznego kontraktu nawigacji. W trybie review z fastClock pozostają statyczne grupy P6.4. Po ręcznym obrocie kamera nie wykrywa przesłon.

Chrome High, 1585 × 992, DPR 1, Q, zatrzymane 08:00:02,7, 180 próbek. P6.4 → P6.5 wywołania 1308 → 1324, trójkąty 6 547 069 → 6 556 225, geometrie 295 → 303, tekstury 56 → 60, p95 16,9 → 16,8 ms, CPU p95 6,1 → 7,5 ms. Krótka próba bez pomiaru GPU. Obrót w Low i włączenie deszczu bez błędów konsoli. TypeScript i 411 testów Art Lab zaliczone. Test sprawdza pozycje czterech osób co 25 ms przez 20 s od 07:59:56, odstęp środków powyżej 58 cm, powrót zegara i miejsca w ruchu. Nie mierzy kolizji kończyn i bagażu.

## P6.4 · ludzie na przystanku

[Poranny kurs](http://127.0.0.1:4190/art-lab.html?study=sunny-quarter&seed=20260722&moment=morning&weather=clear&pilot=6.4&scene=32&trip=stop). Shift+J powtarza dojście, Shift+F pokazuje marsz od domu. Porównanie z pilot=6.3 w jednej karcie. Pięć osób na P0 w kierunku centrum porusza głowami w rytmie przyjazdu autobusu. To jeden wspólny materiał grupy z osobnym wariantem shadera. Nogi pozostają na miejscu, osoby z wiaty nie wsiadają. Bohater ma torbę, szalik, zmienioną fryzurę, chód i gest trzymania paska. Miękki cień kontaktowy pod sylwetką działa do rozpoczęcia wsiadania.

Chrome High, 1585 × 992, DPR 1, zatrzymane 07:59:58 z kamerą trip=stop, 180 próbek. P6.3 → P6.4 przed końcową korektą ręki i kroku przy drzwiach, 1473 → 1478 wywołań, 5 925 731 → 5 928 911 trójkątów, 270 → 273 geometrie, 46 tekstur, p95 16,8 → 17,9 ms, CPU p95 7,4 → 7,5 ms. Krótka próba bez pomiaru GPU. TypeScript i 411 testów Art Lab zaliczone (limit 15 s na test). Chrome High i Low, obrót i włączenie deszczu bez błędów konsoli. Przy dalszych zmianach sprawdzić w WebGL kompilację materiału P0 z oświetleniem osiedla.

## P6.3 · poranny kurs

[Osiem sekund przed ósmą](http://127.0.0.1:4190/art-lab.html?study=sunny-quarter&seed=20260722&moment=morning&weather=clear&pilot=6.3&scene=32&trip=stop). Shift+F zaczyna przed 21/F, Shift+J przy przystanku, Shift+D o 08:00 (trip=home, stop, board). Skrót uruchamia zegar w zwykłym tempie. Obrót myszą oddaje kontrolę nad kątem i odległością, Esc odłącza kamerę, Q przywraca plan ogólny. Przejazd bazuje na istniejącym rozkładzie i jednej postaci. Kierunek chodu wynika z wycinka trasy ±0,26 s. Pozycje i czasy przejścia pozostają bez zmian.

Chrome High, scene=32, clock=07:59:56, freeze=1, 1585 × 992, DPR 1, po 180 próbek. P6.2 i P6.3 po 1305 wywołań, 6 543 937 trójkątów, 272 geometrie i 50 tekstur. Klatka p95 17,4 → 17,6 ms, CPU p95 po 6,9 ms. To porównanie nieruchomego kadru. W ruchu sprawdzono start, dojście, wejście, odjazd, obrót, Low z włączonym deszczem i powrót do Q. Kamera nie wykrywa przesłon na całym spacerze. W zbliżeniu brakuje kontaktu pod butami bohatera. Pozostali oczekujący są statyczni. TypeScript OK. 409/410 testów w przebiegu zbiorczym, ServiceDetail po przekroczeniu 5 s przeszedł osobno. Test przechodzi pełną trasę co 40 ms dla obu długości autobusu.

## P6.2 · usługi i obrzeża

[Skwer RTV](http://127.0.0.1:4190/art-lab.html?study=sunny-quarter&seed=20260722&moment=morning&weather=clear&pilot=6.2&scene=41). Shift+4–8 pokazują skwer, market, parking strzeżony, ciepłownię i pawilony (scene 41–45). Porównuj z pilot=6 w tej samej karcie.

Cienie kontaktowe pod 35 autami usługowymi, przy ławkach skweru i ścianach 13 brył. Zastosowano modele osiedlowe dla 9 aut marketu i 20 na parkingu strzeżonym. Zachowano pierwotne pozycje i kontrakt nawigacji sprzed wymiany aut. Siedem drzew przy ławkach i pasy nasadzeń korzystają z rezerwacji terenu. Mapa kontaktu rośnie do 2816 × 1280, czyli dodatkowe 3,75 MiB bufora CPU i około 5 MiB GPU z mipmapami.

TypeScript i 409 testów Art Lab zaliczone. Chrome High 1585 × 992, DPR 1, poranek, freeze=1, skwer, 180 próbek. P6.1 → P6.2 wywołania 1451 → 1460, trójkąty 7 064 181 → 7 436 997, tekstury 40 → 40, p95 klatki 17,7 → 17,6 ms, CPU p95 8,9 → 7,4 ms. Przy obrocie Low p95 odstępów requestAnimationFrame 16,8 → 16,7 ms. Krótka próba bez osobnego pomiaru GPU. Sprawdzono także początek deszczu. Do pełnej weryfikacji P6 pozostają zachowania i koszt na docelowych urządzeniach.

## P6.1 · cienie kontaktowe i korony

[Parking 19](http://127.0.0.1:4190/art-lab.html?study=sunny-quarter&seed=20260722&moment=morning&weather=clear&pilot=6&scene=38) · Shift+1, Shift+2, Shift+3 pokazują kolejno 19, 25/26 i 8 (scene 38–40). Do porównań z tymi samymi kamerami w bieżącym worktree użyj `pilot=5&challenge=7.6` oraz `freeze=1` po obu stronach. Ostatni zaakceptowany commit to `01b0c56`.

Mapa kontaktu obejmuje 27 bloków, sklep osiedlowy, zajęte miejsca parkingowe i ławki z planu osiedla. Mapa koron obejmuje całe U4 po montażu zieleni. C7.6 zachowuje oryginalne mapy. P6.1 zmienia rozdzielczość kontaktu z 12,5 na 25 cm na piksel i zwiększa szacowany koszt obu map RGBA8 z mipmapami o 14,7 MiB na GPU oraz 11 MiB w buforach CPU. Tych samych map używają oba profile jakości. Pozostałe obiekty usługowe i przemysłowe wymagają osobnego sprawdzenia.

TypeScript i 407 testów Art Lab zaliczone. Chrome 1585 × 992, DPR 1, High, kadr 38, rano, 180 próbek. C7.6 i P6.1 mają po 971 wywołań, 6 343 867 trójkątów, 38 tekstur, p95 klatki 16,8 ms. CPU p95 5,6 → 5,5 ms. Przy krótkim obrocie na Low p95 odstępów requestAnimationFrame 16,8 ms w obu wersjach. Sprawdzono także początek deszczu. Bez osobnego pomiaru GPU i testu fizycznego telefonu. Czasy otwarcia w kolejnych nawigacjach nie są porównywalne ze względu na pamięć podręczną.

## Zaakceptowana baza

[Otwórz C7.6 przy szkole](http://127.0.0.1:4190/art-lab.html?study=sunny-quarter&seed=20260722&moment=morning&weather=clear&pilot=5&scene=15&challenge=7.6) · [Zaakceptowany kadr z Chrome](checkpoints/C76-school.png). W razie potrzeby uruchom w tym worktree `npm run dev -- --config vite.art-lab.config.ts --host 127.0.0.1 --port 4190 --strictPort`. Używaj jednej karty. Po kliknięciu sceny wybierz 1 dla podwórka, O dla pociągu, X dla graffiti, Z dla peronu, S dla szkoły.

Kontrola końcowa C5–C7.6 po poprawkach obejmowała TypeScript, 1185 zaliczonych testów w 157 plikach i kompilację Vite z `vite.art-lab.config.ts`. Build zawiera `rosa.webp`. Główny plik JS laboratorium ma 1,43 MB po minifikacji (458 kB gzip). Vite ostrzega o przekroczeniu 500 kB. W P6 warto oddzielnie sprawdzić koszt startu i koszt renderowania w ruchu.

To nie jest wydanie produkcyjne. Piotr zatwierdza każdy etap osobno po obejrzeniu działającej sceny.

Kontrola P5 obejmowała 586 zaliczonych testów w 70 plikach, kontrolę typów i kadry w Chrome. W krótkiej próbie 960 × 600, DPR 1, High, deszcz, p95 wyniósł 17,2 ms.

## Challenge przed P6 · 13 grudnia 2026

Piotr zaakceptował [C1 po korektach](http://127.0.0.1:4190/art-lab.html?study=sunny-quarter&seed=20260722&moment=morning&weather=clear&pilot=5&scene=1&challenge=1) oraz [C2 · kontakt i światło odbite](http://127.0.0.1:4190/art-lab.html?study=sunny-quarter&seed=20260722&moment=morning&weather=clear&pilot=5&scene=1&challenge=2). Piotr zaakceptował również [C3 · warstwy powietrza i chmury](http://127.0.0.1:4190/art-lab.html?study=sunny-quarter&seed=20260722&moment=morning&weather=clear&pilot=5&scene=1&challenge=3) oraz [C4 · korony, krzewy i trawy](http://127.0.0.1:4190/art-lab.html?study=sunny-quarter&seed=20260722&moment=morning&weather=clear&pilot=5&scene=1&challenge=4). Porównuj kolejno w jednej karcie przy 1585 × 992, DPR 1, High, z dodatkowym freeze=1. Bez challenge pozostaje P5.

[Zaakceptowany render C4 z Chrome](checkpoints/C4-yard.png) przedstawia podwórko przy 27, lato, godz. 07:50, seed 20260722. W próbie 180 klatek z zatrzymaną symulacją na M1 Pro zarejestrowano 2529 wywołań, 7 209 799 trójkątów, 773 geometrie i 39 tekstur. Czas klatki p95 wyniósł 16,8 ms, CPU p95 8,6 ms. Przy C5 zachowaj dostęp do wariantu challenge=4.

### C5 · elewacja podwórkowa bloku 27 · zaakceptowane

[Otwórz C5](http://127.0.0.1:4190/art-lab.html?study=sunny-quarter&seed=20260722&moment=morning&weather=clear&pilot=5&scene=1&challenge=5). Po kliknięciu sceny wybierz 0 dla zbliżenia okien w C4 lub C5, 1 dla podwórka, 2 dla ulicy. Zmiany dotyczą tylko strony rear-0 bloku 27. Wnętrza i odbicia są symulowane w shaderze, nocne światła nadal mają osobne płaszczyzny. Kontrola typów i 388 testów Art Lab zaliczone. Kadr 1, parametry jak C4, 180 próbek, 2529 wywołań, 7 262 359 trójkątów, 773 geometrie, 39 tekstur, p95 klatki 17,4 ms i CPU 8,9 ms.

### C6 · nawierzchnie przy bloku 27 · zaakceptowane

[Ulica](http://127.0.0.1:4190/art-lab.html?study=sunny-quarter&seed=20260722&moment=morning&weather=clear&pilot=5&scene=2&challenge=6). Po kliknięciu sceny wybierz 1 dla podwórka, 2 dla przejścia lub 6 dla płyt chodnikowych. Materiały nakładane na istniejące powierzchnie przed śniegiem i deszczem. Krawężniki i wpusty w jednej grupie instancji na dwóch ulicach pilota. W C6 zachowany kadr 0. Kontrola typów i 391 testów Art Lab zaliczone. Kadr 1 jak w C5, 180 próbek, 2532 wywołania, 7 293 859 trójkątów, 774 geometrie, 39 tekstur, p95 klatki 17,5 ms i CPU 9,4 ms.

### C7 · pozostałe bloki i ulica · zaakceptowane z C7.1

[Obejrzyj osiedle](http://127.0.0.1:4190/art-lab.html?study=sunny-quarter&seed=20260722&moment=morning&weather=clear&pilot=5&scene=2&challenge=7). W C6 i C7 po kliknięciu sceny B pokazuje blok 19, P parking (scene=10 i 11). 27 zachowuje własną elewację. Pozostałe 26 bloków korzysta z EstateFacades, z wariantami kolorów, śladami pogody i firankami. Jeden atlas na numery i szyld, cztery grupy instancji aut, wspólna geometria ławek i detali sklepu. Bez przebudowy obiektów przemysłowych i usługowych.

Typy i 393 testy Art Lab zaliczone. Kadr 1, parametry jak w C6, 180 próbek, 2571 wywołań, 6 101 639 trójkątów, 779 geometrii, 40 tekstur, p95 klatki 17,4 ms i CPU 9,5 ms. Bez osobnego pomiaru GPU. Sprawdzone obrót, deszcz, złota godzina, noc i start zaćmienia.

### C7.1 · architektura mieszkalna · zaakceptowane

[Blok 19](http://127.0.0.1:4190/art-lab.html?study=sunny-quarter&seed=20260722&moment=morning&weather=clear&pilot=5&scene=10&challenge=7.1). W C7 i C7.1 skróty B, K, D, L pokazują kolejno balkony 19, wejście 19 B, dach i front 27 (scene=10, 12, 13, 14). W C7.1 wszystkie bloki mają detale wejść, balkonów, pokryć dachowych i anten. Tył 27 korzysta z osobnej geometrii C5. Wnętrza pozostałych mieszkań są symulowane w shaderze. Pokrycie dachów wykorzystuje istniejącą teksturę szumu.

Kontrola typów i 395 testów Art Lab zaliczone. Kadr 1, parametry jak w C7, 180 próbek, 2564 wywołania, 6 918 443 trójkąty, 779 geometrii, 40 tekstur, p95 klatki 18,2 ms i CPU 9,3 ms. Bez osobnego pomiaru GPU. Sprawdzone obrót, złota godzina, deszcz, noc i start zaćmienia. W kolejnych dzielnicach ograniczać drobne detale oddalonych bloków.

### C7.2 · szkoła, boisko i usługi · po przeglądzie

[Wejście do szkoły](http://127.0.0.1:4190/art-lab.html?study=sunny-quarter&seed=20260722&moment=morning&weather=clear&pilot=5&scene=15&challenge=7.2). W C7.1 i C7.2 po kliknięciu sceny S szkoła, F boisko, W pawilony, A przychodnia, M market, N Ćma, U szkoła z góry, G spożywczy (scene=15–22). W C7.2 sześć zestawów detali współdzieli geometrię i materiał. Mozaika z papierowymi samolotami ma własną teksturę. Boisko i dojścia zachowują geometrię U4 oraz reakcje pogodowe. Oryginalne wnętrza sklepów za przezroczystymi szybami.

Kontrola typów i 396 testów Art Lab zaliczone. Chrome High 1585 × 992, DPR 1, freeze=1, 180 próbek. Pod szkołą C7.1 → C7.2 wywołania 2410 → 2420, trójkąty 5 839 687 → 5 876 843, geometrie 745 → 747, tekstury 42 → 43, p95 klatki 18,2 → 18,5 ms i CPU 8,1 → 8,6 ms. C7.2 kadr 1, 2572 wywołania, 6 937 691 trójkątów, 780 geometrii, 40 tekstur, p95 klatki 18,1 ms i CPU 9,2 ms. Bez osobnego pomiaru GPU. Sprawdzone obrót, złota godzina, deszcz, noc i start zaćmienia. Korekty poniżej. P6 nadal czeka.

### C7.3 · wieża RTV, ciepłownia, transport · pociąg poprawiony w C7.4

[Poranny kurs przegubowca](http://127.0.0.1:4190/art-lab.html?study=sunny-quarter&seed=20260722&moment=morning&weather=clear&pilot=5&scene=32&clock=07:59:55&challenge=7.3) · [Korona RTV](http://127.0.0.1:4190/art-lab.html?study=sunny-quarter&seed=20260722&moment=morning&weather=clear&pilot=5&scene=24&challenge=7.3). Po kliknięciu sceny w C7.2 i C7.3 skróty T wieża, R korona, H hala, J komin, V pętla, C peron, O skład, I przystanek, Y podstawa RTV, Q widok kursu z drugiej strony (scene=23–32). Zwykła godzina początkowa 07:50. Zegar 08:00:03 i freeze=1 pozwalają ocenić postój.

Na życzenie Piotra w C7.3 oba autobusy mają dwa człony, trzy osie i trzy pary drzwi. Zatoka PT ma 18 m. Autobus na pętli stoi. Na kursie do centrum tylny człon podąża za przednim, przegub ugina się lekko na łagodnym łuku przy przystanku. Zachowana trasa pasażera i czas otwarcia drzwi. Dodatkowe 8 m przejazdu przy wyjeździe poza mapę. Wcześniejsze warianty zachowują krótki autobus.

TypeScript i 398 testów Art Lab zaliczone. W Chrome sprawdzone przyjazd, postój i odjazd, obrót kamery, deszcz, noc i start zaćmienia. Kadr R, 1585 × 992, DPR 1, High, freeze=1, 180 próbek. C7.2 → C7.3 wywołania 1954 → 1788, trójkąty 5 063 105 → 5 103 417, geometrie 750 → 671, tekstury 35 → 35. Klatka p95 około 18 ms, CPU p95 około 7 ms. Bez osobnego pomiaru GPU. P6 nadal czeka.

### C7.4 · zieleń dzielnicy i kolejka

[Kolejka z graffiti ROSA](http://127.0.0.1:4190/art-lab.html?study=sunny-quarter&seed=20260722&moment=morning&weather=clear&pilot=5&scene=29&challenge=7.4) · O widok od torów, C peron, U teren szkoły, S wejście, 1 podwórko. Skład pozostaje statyczny. Zmienione poszycie, czoła i dach, szyby, reflektory i tablice. Jeden atlas napisów. Zachowane drzwi, koła i pantografy.

Dawne korony poza ogrodem C4 zastąpione na istniejących osiach wiatru. Trawniki korzystają z dodatkowej mapy R8 dla cienia pod roślinami i z kafli trawy C4. Kępy respektują rezerwacje terenu. Przy rozbudowie wydziel mapę i grupy roślin na dzielnicę.

TypeScript i 400 testów Art Lab zaliczone. Chrome High 1585 × 992, DPR 1, freeze=1, 180 próbek w kadrze 1. C7.3 → C7.4 wywołania 2364 → 2363, trójkąty 6 976 995 → 7 688 403, tekstury 40 → 41, p95 klatki 17,8 → 16,9 ms, CPU p95 8,8 → 8,5 ms. Przy obrocie nad szkołą p95 odstępów requestAnimationFrame 16,8 ms (94 próbki). Krótka próba nie dowodzi przyspieszenia. Bez osobnego pomiaru GPU. P6 nadal czeka.

### C7.5 · mieszkańcy i ROSA · dalsze poprawki odłożone

[Peron](http://127.0.0.1:4190/art-lab.html?study=sunny-quarter&seed=20260722&moment=morning&weather=clear&pilot=5&scene=33&challenge=7.5) · Z pasażerowie, X graffiti, E szkoła (scene 33–35). Te same kadry dostępne od C7.4. O widok całego pociągu. Nowa wygenerowana grafika rosa.webp jest lokalna, trafia do wspólnego atlasu z CENTRUM. W C7.4 zachowany stary napis.

Sylwetki stojące i siedzące grupowane przestrzennie, sześć wariantów stroju, subtelny ruch tułowia, czas związany z symulacją. Kontrakt kolizji powstaje przed podmianą figur. Podróżny wsiadający do autobusu ma nadal własny szkielet. Brak autonomicznych tras dla pozostałych postaci. Korekta szkoły w C7.6.

Chrome, High, DPR 1, 1585 × 992, freeze=1, kadr 1. C7.4 → C7.5 wywołania 2363 → 1359, trójkąty 7 688 403 → 8 104 655, geometrie 687 → 268, tekstury 41 → 41. W C7.5 p95 klatki 17,5 ms, CPU p95 7,4 ms (180 próbek). Bez pomiaru GPU. Sprawdzone obrót, noc i deszcz. TypeScript OK. 402/403 testy w pełnej próbie, po dołączeniu pociągu do stacji w teście 3/3 testy Residents OK. P6 nadal czeka.

### C7.6 · szkoła · zaakceptowane

[Wejście do szkoły](http://127.0.0.1:4190/art-lab.html?study=sunny-quarter&seed=20260722&moment=morning&weather=clear&pilot=5&scene=15&challenge=7.6) · S wejście, U boisko, Shift+L zegar (36), Shift+G sala gimnastyczna (37). Kadry 36 i 37 także w C7.5. Zachowana mozaika. Zegar korzysta z czasu symulacji. Ceramiczne pasy, obudowa drzwi, przeszklenia i wnętrza klas z paralaksą. Poprawione połączenie dachów i tablica sali.

TypeScript i 19 testów w czterech plikach zaliczone. Kadr S, High, freeze=1, 1585 × 992, DPR 1, po 180 próbek przed końcową korektą szyb drzwi i kadru 36. C7.5 → C7.6 wywołania 1399 → 1401, trójkąty 6 890 707 → 6 897 531, tekstury 44 → 44, p95 klatki 18,1 → 17,9 ms, CPU p95 6,7 → 7,1 ms. Bez odrębnego pomiaru GPU.

### Lista korekt po przeglądzie C7.2

Piotrowi podoba się obecny kierunek. Po C7.4 Piotr poprosił o zmianę graffiti i kontynuację.

- [x] C7.6 · szkoła odebrana wraz z korektami dachów, okien i wejścia.
- [x] C7.4 · Drzewa — zastąpić uproszczone korony bardziej naturalnymi, zróżnicowanymi sylwetkami.
- [x] C7.4 · Trawniki — przełamać płaskie powierzchnie kępami traw i różnicami wysokości oraz koloru.
- [ ] Po decyzji Piotra poprawki w kolejnych iteracjach · Postacie — poprawić proporcje, sylwetki i pozy, żeby mieszkańcy wyglądali naturalniej.

## Tryb pracy na Plus

- Zacznij od GPT-6.3 Astra, poziom Średni, prędkość Standard. Audyt względem referencji 03 zakończony.
- Przy wdrożeniach, testach i poprawkach domyślnie zalecaj Średni. Wyższy poziom proponuj dla konkretnej trudnej decyzji. Ultra rezerwuj na pojedynczy problem, gdy tańsza próba nie wystarczyła. Przed takim zadaniem podaj cel i kryterium zakończenia. Po nim przypomnij o powrocie na Średni.
- Po każdym zadaniu zakończ odpowiedź wierszem „**Następny tryb — [poziom]** · [kolejne zadanie i krótkie uzasadnienie]”. Wskaż też, kiedy wrócić na Średni. Tryb przełącza Piotr. Zaczekaj na jego sygnał przed kolejnym etapem.
- Ograniczaj powtarzanie analiz, liczbę renderów i zakres pracy agentów. Nie zgaduj pozostałego limitu. Przed Ultra przypomnij Piotrowi o sprawdzeniu zużycia w ustawieniach.

## Prompt do wklejenia

> Kontynuujemy Miasto w /Users/piotr/.codex/worktrees/city-scalability/voxel-diorama na codex/miasto-art-lab. Sprawdź stan worktree i ostatni commit. Przeczytaj docs/miasto/HANDOVER.md oraz trzy powiązane dokumenty i obejrzyj trzy PNG z references. P0–P5 i C1–C7.6 zaakceptowane. Bazą jest pilot=5&challenge=7.6. P6.8 jest lokalnie w pilot=6.8&weather=rain&scene=49&clock=07:49:54, porównuj z pilot=6.7 na wspólnych kamerach. Zaczekaj na mój odbiór przed dalszą pracą. Poprawki mieszkańców zostają na kolejne iteracje. Jedna instancja dioramy, tryb Średni, oszczędzaj limit. Bez merge, push i deployu bez mojego nowego polecenia.

## Wcześniejsze etapy i skróty

[P5 · powidok miasta za torami](http://127.0.0.1:4190/art-lab.html?study=sunny-quarter&seed=20260722&moment=golden&weather=clear&pilot=5&scene=9) · zaakceptowane. Piotr określił układ miasta. Osiedle zamyka miasto od południa. Za południową łąką nie stawiać dzielnic. Miasto będzie rosło na północ, dzielnica po dzielnicy. Po kliknięciu sceny 7 i 8 pokazują wyjazdy Słonecznej, 9 widok na północ, 4 otwartą łąkę. CityBeyond i RailVerge to wizualna zapowiedź, bez adresów, nawigacji i zmian rozkładów. Usunąć odpowiednie fragmenty przy budowie realnych dzielnic. Cel orbity ograniczono do obszaru U4. Kamera może nadal orbitować za obrysem osiedla.

Po uwagach Piotra o pionowych pasach deszczu i efekcie naklejonego zaćmienia poprawiono P5. Sprawdź klawisz 1, oddalenie za granicę osiedla i powrót, następnie 5 i Zaćmienie. EstateHorizon to dekoracyjne przedłużenie łąki i kępy drzew poza mapą, bez zmian nawigacji. W P5 zaćmienie wycina światło tarczy w warstwie słonecznej, rozproszenie i chmury pozostawia na niebie. P6.1 opisano na początku dokumentu.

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
3. Otwórz [Słoneczne U4](http://127.0.0.1:4190/art-lab.html?study=sunny-quarter&pilot=5&challenge=7.6&scene=1&seed=20260722&moment=morning&weather=clear). To pełna makieta 27 bloków w Art Lab, nie strona główna, historyczne próbki quarter/courtyard ani dawne ?layout=sloneczne. Najpierw utrwal bazę. Nie generuj kolejnej ilustracji zamiast działającego 3D.
4. Po odbiorze aktualizuj w tym miejscu stan, decyzję Piotra i następny krok. Nie dopisuj akceptacji za niego.

## Co zachować

Miasto wyrasta z „Kropli Rosy i Ostatniego Państwa”. Widz może przystanąć przy kiosku, obserwować okna albo iść wzrokiem za kimś do autobusu. Bez panelu startowego, przymusowego kadru i odtwarzacza. Bohater mieszka na dziewiątym piętrze w bloku 21, klatka F (szósta). Bohaterem przestrzeni jest całe osiedle.

Zachowaj układ U4: wysokie łamańce inspirowane Ratajami (parter + 11 pięter), niższe wyjątki i narożniki, dziedzińce, szkołę, pawilon, sklepik, Ćmę przy 24, RTV, ciepłownię, supermarket i pętlę za nim. Auta mogą wjechać między bloki; autobus pozostaje przy głównej ulicy. Jedna stacja kolejki. Łąka za blokami, bajorko i większe jezioro to dwa miejsca.

Poranny kurs 21/F do miasta około 08:00 działa w czasie świata. Nie oznacza to kompletnej wymiany pasażerów. **Listopadowe P0 parytetu i P1 symulacji to osobny plan.** Nie uznawaj za ukończone na podstawie istnienia modeli: kolejki z portalami, pełnych podróży, listonosza z psem, UFO i krowy z rolnikiem, kradzieży w sklepie, sezonowego wędkarza, Cyberpunku ani pozostałych funkcji pierwowzoru. Osobno wrócą rytmy mieszkańców, parkowanie i ruch uliczny, później ewentualnie Zielone i centrum. AR zamrożone, dźwięk na końcu.

Źródła: [plan U4](../superpowers/specs/2026-11-02-sloneczne-plac-u4.md), [transport U3](../superpowers/specs/2026-11-02-sloneczne-transport-u3.md), [wizja i parytet](../superpowers/plans/2026-11-05-miasto-wizja-i-parytet.md), [historia Art Lab](../../src/art-lab/README.md). Historyczne pomiary dotyczą opisanych tam próbek.
