# Miasto — start kolejnego wątku

15 grudnia 2026 · Osiedle Słoneczne · gałąź `codex/miasto-art-lab`.
**Piotr zaakceptował wszystkie dotychczasowe zmiany, w tym C8.3 i poprawki stabilności obrazu. Prace wstrzymane do kolejnego sygnału Piotra. [Plan do premiery i po niej](ROADMAP.md#plan-wydań).**

## Decyzja autora · 14.12.2026

Najpierw domknąć osiedle 3D, łącznie z [wydarzeniami starej dioramy](ROADMAP.md#p8--domknięcie-świata-3d-i-smaczki-pierwowzoru), szczególnie UFO i wędkarzem nad jeziorem. Dopiero po tym odbiorze przygotować [P8L](ROADMAP.md#p8l--sceny-literackie-przed-premierą), czyli pierwsze [sceny pixel art 3D](ART_DIRECTION.md#sceny-literackie--pixel-art-3d) z muzyką, tekstem i powrotem do miasta. Piotr potwierdził spotkanie bohatera ze studentką na przystanku. P8L wchodzi przed pełną premierą 2.0. P11 rozszerza ten zestaw. Docelowo osobny hosting i prywatne repozytorium GitHub. To plan, bez zgody na migrację, zmianę widoczności lub publikację. Po P6.9 Piotr zlecił dalszą pracę nad mieszkańcami.

## C8.3 · poprawki stabilności obrazu · 15.12.2026 · zaakceptowane przez Piotra

W tej samej karcie sprawdzić [deszcz nad blokami 5 i 7](http://127.0.0.1:4190/art-lab.html?study=sunny-quarter&seed=20260722&moment=morning&weather=rain&pilot=8.3&scene=66&clock=21:00:00), [szkołę w ruchu](http://127.0.0.1:4190/art-lab.html?study=sunny-quarter&seed=20260722&moment=morning&weather=clear&pilot=8.3&scene=15&clock=08:00:00) i [podwórko o zachodzie](http://127.0.0.1:4190/art-lab.html?study=sunny-quarter&seed=20260722&moment=morning&weather=clear&pilot=8.3&scene=1&clock=18:48:00). Kadr 66 dostępny przez URL. Zakres odbicia od koron nadal tylko przy 27.

- Czarne kreski na tle deszczu i mgły pochodziły ze szkoły. Przy odejmowaniu wnęk stykające się bryły dzieliły ścianę na fragmenty o zerowej grubości. Po poprawce School / cream ma 185 zamiast 1129 instancji. Oddzielono też płaszczyzny poprzeczek i słupków, a drobne fałdy zasłon wygasają z odległością.
- Przy niskim słońcu przesunięto część wag filtra cieni na zewnątrz. Zostało 9 lub 16 próbek, zależnie od materiału. Przy ruchu kamery trawa używa interpolacji centroid i łagodniejszego kontrastu jasnych końcówek w oddali. Ostatni przebieg wygładza lokalne ekstrema na cienkich krawędziach z użyciem tych samych sąsiednich pikseli. Nie dodano tekstur ani przebiegów. Nie mierzono osobno czasu GPU poprawek.
- Chrome 1080 × 675, DPR 1, 18 klatek na próbę. Po naprawie geometrii porównano obraz przed filtrowaniem i po nim. Liczono średnią liczbę pikseli na trójkę klatek ze zmianą kanału R o ponad 5/255 i natychmiastowym powrotem o ponad 5/255. Zegar od 18:48 co 16 s przy nieruchomej kamerze dał 127,7 → 56,5 na podwórku i 76,9 → 31,2 na blokach. O 08:00 przy zatrzymanym czasie i przesuwie bocznym o 2 mm na klatkę przy szkole było 583,8 → 462,0, a o 4 mm na podwórku 9551,5 → 5968,1. To wskaźnik obejmujący też naturalny ruch krawędzi. Nadal możliwe migotanie cienkich detali, zwłaszcza w oddali. TypeScript, 462 testy Art Lab w 80 plikach i git diff --check przeszły.

## C8.3 · cień koron w świetle odbitym przy 27 · 15.12.2026 · zaakceptowane przez Piotra

[Wejście 27E o 16:30](http://127.0.0.1:4190/art-lab.html?study=sunny-quarter&seed=20260722&moment=morning&weather=clear&pilot=8.3&scene=64&clock=16:30:00). W jednej karcie po kliknięciu sceny użyj Shift+\ lub menu „Światło · 27”, żeby porównać C (zatwierdzone odbicie) i D (z cieniem koron, domyślne w 8.3). Patrz na tynk nad żółtymi kwiatami i obok daszku. Shift+5 przywraca kadr 64, Shift+6 pokazuje podwórko (65, warto ustawić 12:15). Sam \ nadal przełącza wszystkie warianty. Do nieruchomej pary dopisz &freeze=1. Dotychczasowy pilot 8.2w jest dostępny z trzema ustawieniami A/B/C.

Dla bloku 27 GroundBounce odczytuje na CPU istniejącą mapę Canopy, utworzoną po nasadzeniach. W nasłonecznionych komórkach gruntu próbkuje biliniowo trzy wysokości koron w kierunku słońca (5, 9,5 i 15 m). Maksimum ogranicza podwójne tłumienie jednej korony. Maska wagi światła ma nadal jeden bajt na komórkę. Waga zmniejsza jednocześnie RGB odbicia i wkład śniegu. Bez nowych tekstur, przebiegów, zmian shaderów i dodatkowej mapy cieni. Dwie mapy 64 × 40 nadal zajmują łącznie 20 KiB danych GPU. C/D odświeża obie przy zmianie ustawienia, a ruch kamery pozostawia je w pamięci. Podczas płynnego upływu czasu wymienia się jedna mapa na kwadrans.

Ograniczenia. Korony są uśrednione w przestrzeni, bez przenoszenia drgań liści na tynk. Przy niskim słońcu nachylenie promienia ograniczono jak w shaderze trawy. Pominięto pnie, krzewy i pojazdy. Efekt pozostaje lokalny i zależy od godziny. W kadrze 58 o 07:30 różnicy nie było. Bez decyzji Piotra nie rozszerzać na inne adresy i nie usuwać poprzednich wersji.

Chrome High, 1080 × 675, DPR 1, seed 20260722. W kadrze 64 o 16:30 przy zatrzymanym czasie C i D dały po 1144 wywołania, 6 987 981 trójkątów i 48 tekstur. Największa różnica obrazu to 12/255 w kanale. Przy krokach 16:29:59 → 16:30:00 → 16:30:01 kanał czerwony na wycinku ściany (360,116)–(515,236) zmienił się o najwyżej 1/255. W nocy i w pełnym deszczu pary identyczne, w zimowym południu różnica do 1/255. Sprawdzono zmianę kamery przy działającym zegarze, skróty i powrót do 8.2w.

Osobna próba z przyspieszonym zegarem od 16:15, po jednym przebiegu C/D, 114 i 115 próbek GPU. Mediana GPU 15,63 → 17,46 ms, p95 25,03 → 27,96 ms. CPU p95 6,6 → 6,8 ms, odstęp klatek p95 16,8 → 17,0 ms. Powtórka D/C na świeżej stronie, 115 i 114 próbek. GPU p50 15,77 → 17,22 ms, p95 23,94 → 25,60 ms, CPU p95 6,2 → 6,3 ms, odstęp klatek p95 17,5 → 17,3 ms. Oba razy wolniejszy był drugi przebieg. Ten sam program GPU i liczba wywołań. Pierwszą parę poprzedzały próby pogody i ruchu kamery. Brak podstaw, by przypisać różnicę samemu D. Mediana obliczenia jednej mapy na CPU po rozgrzaniu w osobnym pomiarze 1,0 → 1,1 ms (46 kolejnych kwadransów na wariant, bez przesyłania do GPU). TypeScript, 34 testy w 7 plikach i git diff --check przeszły.

## C8.2w · okna całego Słonecznego · 15.12.2026 · zaakceptowane przez Piotra

C8.2w jest zatwierdzonym punktem odniesienia. Z usuwaniem poprzednich wariantów czekamy do zakończenia przełączenia całego podglądu.

Piotr zaakceptował C8.2e i poprosił o przeniesienie wzorca z tylnej ściany 27 na całe osiedle. [Otwórz blok 19 o 16:30](http://127.0.0.1:4190/art-lab.html?study=sunny-quarter&seed=20260722&moment=morning&weather=clear&pilot=8.2w&scene=60&clock=16:30:00). Jedna karta. Shift+1–4 otwierają ujęcia 60–63. Kolejno narożnik, zbliżenie, widok od balkonów i kolejna elewacja. Klawisz 0 pokazuje wzorzec, 1 podwórko, Shift+9 jarzębinę. Warto obejrzeć też zbliżenie o 21:30. Widoki 60–63 należą do pilota 8.2w. Do porównań z 8.2e w tej samej karcie można użyć wspólnych kadrów 1, 15, 17 i 56. A/B/C nadal steruje badaniem światła przy 27.

- 27 adresów. W osadzonych modułach 12 872 szyby łącznie z klatkami, przeszkleniami balkonów, loggiami i uzupełnieniami. Osobno 366 okien piwnic. Liczby pomijają oryginalny moduł tylnej ściany 27 i drzwi wejściowe. Wnęki w tynku mają 26,5 lub 27,5 cm do szkła. Pierwotna geometria tylnej ściany 27 pozostaje wzorcem.
- WindowRecess wycina otwory w pionowych odcinkach ścian. Dachy, skosy i obrys pochodzą z oryginalnej bryły. Powtarzalne moduły współdzielą geometrię. Mapa cienia używa zamkniętego obrysu, a drobne elementy odrzucane przez filtr C8.2e są pomijane już przy wysyłaniu instancji. Cień ościeży na szkle jest przybliżony w shaderze. Pokoje opierają się na paralaksie. W nocy zachowano grupy mieszkań, harmonogramy i wspólne zapalanie par balkonowych. Na płaszczyznach światła widać firanki, rolety i lampy.
- Szkoła, ciepłownia, zaplecze wieży i stacja mają wnęki w pełnych ścianach. Witryny pawilonu, Ćmy, supermarketu, obu spożywczych i okienko kasy osadzono w istniejących otworach. Zachowano wejścia, łącznik szkoły i świetliki. Testy obejmują m.in. drzwi klubu, przesłonę przychodni i wyposażenie sklepów.

Chrome High 1585 × 992, DPR 1, seed 20260722. Po jednym obrocie ze zbliżeniem na wersję przy działającym zegarze od 17:00, po 186 próbek GPU. Końcowy kadr w obu próbach ma 1543 wywołania i 55 tekstur. Liczba trójkątów 8 757 409 → 8 107 617, geometrii 388 → 389. GPU p50 30,90 → 33,85 ms, p95 40,48 → 44,36 ms. CPU p95 9,3 → 9,8 ms. Odstęp klatek p95 17,7 → 18,3 ms. Mniej pracy w przebiegu cieni nie zrównoważyło kosztu szczegółów w tym pomiarze. 21 unikalnych geometrii ścian i cokołów zajmuje 5 030 696 bajtów w tablicach atrybutów i indeksów. To rozmiar tych buforów, nie przyrost pamięci całej sceny.

Sprawdzono TypeScript, 457 testów Art Lab, git diff --check, start z URL, Shift+1–4, deszcz i zimę ze śniegiem na Low. Test promieni sprawdza każdą nową wnękę mieszkalną i piwniczną. Kontrola migotania w Chrome 960 × 600, 20 klatek, ręczny krok 16 s przy zatrzymanej animacji, próg 5/255 jak w C8.2e. Na bloku 19 o 16:30 wynik 0,33 → 0,33, na podwórku o 18:48 wynik 124,67 → 117,44. To pomiar dwóch ujęć, nie gwarancja stabilności każdej krawędzi w ruchu. Odbiór C8.2w zakończony.

## C8.2e · migotanie na elewacjach i pod kwiatami · 15.12.2026 · zaakceptowane przez Piotra

[Podwórko o 18:48](http://127.0.0.1:4190/art-lab.html?study=sunny-quarter&seed=20260722&moment=morning&weather=clear&pilot=8.2e&scene=1&clock=18:48:00). Obejrzeć dwa bloki po prawej i ogrodzenie placu zabaw. Shift+9 pod jarzębiną, 0 tylna ściana 27, 1 powrót na podwórko. Sprawdzić „Pełną dobę”. Do porównań zmieniać pilot=8.2d / 8.2e w tej samej karcie. A/B/C nadal dotyczy światła odbitego i nieba na bloku 27.

- EstateFacades przekazuje do shadera skierowane końce odcinka ściany. Dla detali i szyb oblicza, czy promień w stronę słońca mija dach lub narożnik. Działa również na obróconych i załamanych skrzydłach. Blok 27 zachowuje dotychczasowe obliczenie. To lokalny test pojedynczej ściany. Cienie sąsiednich brył nadal pochodzą z mapy osiedla.
- CourtyardGarden zachowuje wszystkie kępy i wiatr. Do mapy cieni trafiają zamknięte rdzenie zamiast wachlarzy pojedynczych liści. QuarterShadow pomija cienkie łodygi, obrzeża, pręty i płytkie detale. CourtyardContact przybliża ażurowy płot w dotychczasowej mapie kontaktu. Brak osobnych cieni pojedynczych sztachet. CourtyardSun rozszerza filtr 16 odczytów na gałęzie i rośliny rabat. Ziarno filmowe zachowuje stałą pozycję na ekranie, aby nie iskrzyło w ciemnej trawie.
- Sprawdzono alternatywne kotwiczenie siatki na gruncie. Pogorszyło część kadrów o niskim słońcu. Został poprzedni punkt odniesienia.

Chrome High, 960 × 600, DPR 1, lato, clear, seed 20260722. Działały zegar „Pełna doba”, wiatr i animacja. W kontrolowanym porównaniu krok aktualizacji środowiska ustawiono na 1/60 s w narzędziu pomiarowym, co przesuwało zegar o 16 s na klatkę. Dla trzech kolejnych klatek liczymy piksele, w których kanał czerwony zmienia się o ponad 5/255 i wraca o ponad 5/255. Średnia dla N−2 trójek. Wskaźnik obejmuje także prawdziwy ruch, szczególnie trawy, i zmianę ziarna. Nie zestawiać wprost z zamrożonym światem C8.2d.

| Ujęcie | Start | Klatki | 8.2d | 8.2e |
| --- | --- | ---: | ---: | ---: |
| 59, jarzębina | 08:00 | 30 | 154,5 | 32,3 |
| Rabata, kamera (62,4,75), cel (66,0.3,71) | 08:00 | 30 | 150,5 | 55,0 |
| 1, podwórko | 18:48 | 30 | 703,9 | 164,0 |
| Bloki, kamera (183,22,92), cel (220,18,30) | 18:48 | 20 | 217,0 | 62,8 |
| 0, okna 27 | 08:00 | 20 | 14,4 | 0,4 |
| 0, okna 27 | 18:48 | 20 | 68,3 | 0 |

W kontrolnej próbie bez wiatru i animowanego ziarna, 1 o 17:00 przy kroku 16 s, 20 klatek, wskaźnik spadł ze 171,6 do 40,8. Przy działającym świecie i ostrzejszym progu 22/255 zbliżenie rabaty pozostało na poziomie 7,6 → 7,5. Pozostały pojedyncze zmiany na poruszających się źdźbłach, krawędziach koron i cieniach przy podstawie dalekiego bloku o zachodzie. Zweryfikować podczas odbioru.

Osobny obrót ze zbliżeniem, od 17:00 z działającym zegarem bez wymuszenia kroku, Chrome High 1585 × 992, DPR 1. Jeden przejazd na wersję, 186 próbek GPU na wersję. GPU p50 34,03 → 33,96 ms, p95 44,05 → 42,77 ms. CPU p95 9,0 → 9,9 ms, odstęp klatek p95 17,7 → 17,6 ms. Końcowe wywołania 1547 → 1543, trójkąty 8 997 975 → 8 757 409, geometrie 348 → 388, tekstury 55 w obu. Dane odcinków to 983 800 bajtów w buforach instancji oraz kopia CPU, dodatkowo geometrie jednostkowych prostopadłościanów. Bez drugiej mapy cieni. Brak podstaw do wniosku o przyspieszeniu. Sprawdzono też deszcz, zimę na Low, zwykły start i Shift+9. TypeScript, 452 testy Art Lab, git diff --check przeszły.

Kontynuacja w C8.2w powyżej.

## C8.2d · cienie drzew · 15.12.2026 · punkt odniesienia dla C8.2e

[Pod jarzębiną](http://127.0.0.1:4190/art-lab.html?study=sunny-quarter&seed=20260722&moment=morning&weather=clear&pilot=8.2d&scene=59&clock=08:00:00). Shift+9 kadr 59, 1 szeroki plan, 0 wzorzec wnęk. Sprawdzić „Pełną dobę”. W pilocie trawniki, nawierzchnie i materiał koron używają 16 odczytów PCF zamiast 9. Pozostałe materiały zachowują filtr C8.2c. Korony, wiatr i rozmiar mapy bez zmian. Uproszczenie koron w przebiegu cieni pogorszyło zbliżenie i zostało odrzucone.

Chrome High, 960 × 600, clear, lato, krok 16 s przy zatrzymanym świecie. W tej próbie dla drobnych drgań użyto czulszego progu 5/255 na kanale czerwonym zamiast wcześniejszego 10/255. Nie porównywać wprost z tabelą C8.2c. Średnia liczba pikseli ze zmianami o przeciwnym znaku w kolejnych klatkach C8.2c → C8.2d. Zbliżenie o 8:00 (24 klatki) 23,2 → 6,6. Przy kroku 1 s w tym kadrze oba warianty dały zero. W szerokim kadrze o 18:48 (19 klatek) 672 → 505, nadal możliwe drżenie w przyspieszonej dobie. Wskaźnik obejmuje także ruch innych cieni.

Pojedynczy obrót kamery z pełną dobą, 1585 × 992, DPR 1. Na końcu obu przejazdów 1462 wywołania, 8 877 107 trójkątów. Klatka p50 16,7 ms w obu. CPU p95 11,2 → 12,4 ms. Mediany GPU 33,0 → 26,6 ms, p95 72,6 → 34,2 ms przy różnej liczbie próbek i innych godzinach końcowych. Zbyt duży rozrzut, żeby przypisać zmianę wydajności filtrowi. TypeScript, 24 testy w sześciu plikach i git diff --check przeszły.

Piotr wskazał osadzenie okien jak na tylnej ścianie bloku 27 jako kierunek dla pozostałych adresów. Wpisane w ART_DIRECTION i ROADMAP. Bez rozszerzania geometrii i bez uruchamiania C8.3.

## C8.2c · stabilizacja szerokiego kadru · 15.12.2026 · punkt odniesienia dla C8.2d

[Podwórko o 8:00](http://127.0.0.1:4190/art-lab.html?study=sunny-quarter&seed=20260722&moment=morning&weather=clear&pilot=8.2c&scene=1&clock=08:00:00). Włącz „Pełna doba” i sprawdź też niskie słońce około 18:48, Shift+V loggie i 0 tylną elewację. Do porównania w tej samej karcie zmień pilot na 8.2b. A/B/C nadal wybiera materiały. Piotr zlecił usunięcie pozostałego migotania przed C8.3.

QuarterShadow stabilizuje kierunek siatki mapy względem gruntu. Przy niskim słońcu ogranicza rozciągnięcie do 4×. Rozmiar mapy bez zmian. CourtyardSun stosuje dziewięć odczytów PCF zamiast czterech. Miękkość przy chmurach zależy od rozkładu wag, odsunięcie punktu próbkowania rośnie z odległością od kamery. FacadeSky uwzględnia teraz obie strony 27 w B/C. W próbie kontrolnej z wyłączonymi cieniami nadal mrugały okna. W pilocie CourtyardEdges zastępuje SMAA łagodnym wygładzaniem wzdłuż krawędzi w ostatnim przebiegu, przy zachowanym MSAA 4×. Możliwe ostrzejsze krawędzie na cienkich liniach. Brak historii obrazu i dodatkowej mapy cieni.

Chrome High, DPR 1, 960 × 600, clear, lato, seed=20260722, scena 1. Porównanie pilotów 8.2b → 8.2c w C przy nieruchomej kamerze i zatrzymanej animacji świata. Wskaźnik to średnia liczba pikseli na przejście, gdzie kanał czerwony zmienia się o ponad 10/255 i w następnej klatce o ponad 10/255 w przeciwnym kierunku. Pierwsze przejście liczone jako zero. Wskaźnik obejmuje także rzeczywisty ruch drobnych cieni.

| Start | Krok zegara | Klatki | 8.2b | 8.2c |
| --- | ---: | ---: | ---: | ---: |
| 08:00 | 1 s | 30 | 35,5 | 0 |
| 08:00 | 16 s | 30 | 878 | 3,3 |
| 17:00 | 16 s | 18 | 2537 | 26 |
| 18:48 | 16 s | 24 | 2236 | 114 |

O 18:48 nadal widać drobne zmiany w zieleni i na nawierzchniach. Sprawdzone również loggie, deszcz i śnieg. Przejazd z przyspieszoną dobą, Chrome High 1585 × 992, DPR 1. GPU 232/230 próbek, mediana 26,38 → 22,78 ms, p95 28,60 → 31,37 ms. CPU p95 9,3 → 8,2 ms, klatka p95 25,9 → 25,2 ms. Na końcu 1437 → 1435 wywołań. Jeden przejazd na wersję przy nieco innych końcowych godzinach, bez wniosku o przyspieszeniu. Pomiar przed ostatnią zmianą wag dla zachmurzenia.

Po końcowym dostrojeniu półcieni powtórzono serię o 8:00 z krokiem 16 s. Pogodnie 3,3, pochmurno 0. Przejście w deszcz podczas obrotu kamery bez błędów konsoli. TypeScript, 452 testy i git diff --check przeszły. C8.3 czeka na decyzję Piotra.

## C8.2b · stabilizacja cieni w ruchu · 15.12.2026 · punkt odniesienia dla C8.2c

[Loggie o 7:21](http://127.0.0.1:4190/art-lab.html?study=sunny-quarter&seed=20260722&moment=morning&weather=clear&pilot=8.2b&scene=56&clock=07:21:00). Zacznij od C, włącz „Pełna doba” i obracaj kamerę. W tej samej karcie porównaj z pilot=8.2. A/B/C nadal porównują materiały, zmiana pilota porównuje stabilizację. Shift+M parter, 0 tylna ściana, 1 szeroki kadr. Pozostałe etapy zachowują poprzednie światło.

W C8.2 występowały niemal identyczne skoki na loggiach w B i C. W C8.2b przy zmianie kąta słońca QuarterShadow zachowuje położenie oglądanego punktu względem siatki mapy cieni, z dokładnością do całego teksela. Oblicza oba rzuty dla bieżącego celu kamery, zachowując pokrycie osiedla. CourtyardSun stosuje stały filtr PCF na materiałach objętych badaniem. Po aktualizacji Three.js zweryfikować podmianę fragmentu shadowmap_pars_fragment. Detale okuć płytsze niż 58 cm i węższe lub niższe niż 29 cm pomijamy w mapie cieni kierunkowych dwóch grup instancji. Nadal widać ich geometrię. Kontrast cienia maleje przed wyłączeniem słońca. W B i C dodatkowo ograniczamy przecieki światła na froncie 27, sprawdzając, czy promień mija dach albo szczyt bloku. Złoty brzeg loggii gaśnie wcześniej.

Chrome High, 960 × 600, clear, lato, seed=20260722, 30 klatek na serię z zamrożonym ruchem, przesunięcie zegara o 1 s. Średnia liczba pikseli, których kanał czerwony zmienił się o ponad 20/255 względem poprzedniej klatki w C8.2 → C8.2b. Kadr 56 o 7:30 7710 → 0, parter 2803 → 0, tył 27 o 8:00 587 → 12, podwórko 729 → 92. Przy kroku 16 s podwórko 2792 → 1336, szybkie odwrócenia zmian o ponad 10/255 w obu kierunkach 3023 → 870. To wskaźnik zmian, obejmuje też właściwy ruch cieni. Pozostało migotanie w szerokim kadrze, szczególnie przy przyspieszonej dobie. Sprawdzić również przy innych kątach i adresach przed skalowaniem.

Ruch kamery i przyspieszony zegar od 7:21, Chrome High 1585 × 992, DPR 1. Jeden przejazd na wersję po 224 próbki GPU. Mediana GPU 19,21 → 15,98 ms, CPU p95 6,2 → 6,3 ms, klatka p95 18,7 → 17,8 ms. Na końcu 1180 wywołań i 7 976 489 trójkątów w obu wersjach. Bez dodatkowej mapy. Różne końcowe czasy symulacji, bez wniosku o przyspieszeniu. TypeScript, 450 testów Art Lab i DayNightCycle.warmup oraz git diff --check przeszły. C8.3 czeka na decyzję Piotra.

## C8.2 · jedno odbicie na bloku 27 · zaakceptowane z uwagą o migotaniu

[Parter o 7:30](http://127.0.0.1:4190/art-lab.html?study=sunny-quarter&seed=20260722&moment=morning&weather=clear&pilot=8.2&scene=58&clock=07:30:00). W jednej karcie wybierz „Światło · 27”. A przywraca oryginał, B pokazuje zaakceptowane C8.1, C dodaje odbicie. Po kliknięciu sceny klawisz `\` przełącza kolejno A/B/C. Shift+M parter, Shift+N wejście, Shift+V loggie, 0 strona podwórka. Dopisz &freeze=1 do porównania w tej samej chwili. Warto też sprawdzić clock=17:00:00.

GroundBounce.ts próbuje 256 kierunków na punkt pionowej ściany. Dwa pasy po 18 m obejmują trawnik, chodnik i jezdnię. Kolory nawierzchni pochodzą z planu, trawnik ma wspólne albedo. Obrysy i wysokości budynków wyznaczają cień na gruncie. Dwie mapy RGBA8 po 64 × 40 zajmują łącznie 20 KiB danych GPU i tyle samo w kopiach CPU. Dodatkowe bufory CPU przechowują kolory, maskę oraz kierunki. Mapy dla sąsiednich kwadransów czasu świata są interpolowane co klatkę. Przy przejściu granicy wymieniana jest jedna mapa. Moc i kolor słońca, mokra nawierzchnia oraz śnieg reagują w shaderze. FacadeSky.ts dodatkowo przybliża odbicie tynku na prostopadłych powierzchniach wnęk. C wygasza wcześniejsze ocieplenie od gruntu w zakresie nowego odbicia. Szyby pozostają bez zmian.

Ograniczenia pilota. Odbicie gruntu zanika między 11 a 19,5 m wysokości. Brak lokalnych cieni koron i pojazdów w obliczeniu odbicia, próbek koloru poszczególnych płyt elewacji i wielokrotnych odbić. Zmiany położenia cienia w ciągu kwadransa są przybliżone. Przełączanie A/B/C w pilocie zachowuje zasoby i aktualizacje map w tle. Samodzielne pilot=8.1 nie tworzy map odbicia.

Chrome High 1585 × 992, DPR 1, 07:30, pogodnie, kadr 58, freeze=1. Obrót w obie strony B/C/C/B, 219–220 próbek GPU na przebieg, EXT_disjoint_timer_query_webgl2. Mediany GPU 18,98 / 18,54 / 18,44 / 17,88 ms, p95 GPU 25,70 / 23,72 / 23,97 / 23,23 ms. Klatka p95 17,4 / 17,5 / 17,5 / 17,6 ms, CPU p95 6,7 / 6,4 / 6,4 / 6,1 ms. Przy końcu każdego przejazdu 1172 wywołania i 8 024 937 trójkątów. Rozrzut nie pozwala wyodrębnić kosztu shadera C. Osobna próba z aktywnym zegarem i zmianami czasu dała 5,9 i 2,3 ms na pierwsze dwie mapy, następnie 0,8–1,3 ms na mapę CPU, bez przesyłania na GPU.

Sprawdzone pary poranne, południe, 17:00, zmierzch, noc, deszcz, przejazdy o zmierzchu i przy narastaniu opadu. Na fragmencie tynku przy przejściu 07:29:59 → 07:30:00 → 07:30:01 różnice do 1 poziomu na kanał. W nocy i pełnym deszczu zamrożone pary B/C identyczne. TypeScript i 439 testów Art Lab przeszły. Po odbiorze proponowane C8.3, osobna próba wpływu koron drzew na światło odbite na tym samym fragmencie. Bez rozszerzania na inne adresy przed decyzją Piotra. P6.11b pozostaje w planie.

## C8.1 · dostęp światła nieba · zaakceptowane 14.12.2026

[Loggie 27 w deszczu](http://127.0.0.1:4190/art-lab.html?study=sunny-quarter&seed=20260722&moment=morning&weather=rain&pilot=8.1&scene=56&clock=08:00:00). W jednej karcie przełączaj „Światło · 27” (A bazowe, B wnęki) albo po kliknięciu sceny użyj klawisza `\`. Shift+V loggie (56), Shift+N wejście 27 C (57), 0 tylne okna, 1 podwórko. Dla par zamrożonych kadrów dodaj freeze=1. P6.11a nadal działa oddzielnie.

Po audycie konfiguratora Jacka Piotr zlecił próbę przy bloku 27. FacadeSky wyznacza lokalne przesłonięcie nieba z dwóch grup brył przy starcie. R8 480 × 384 × 23 przy pełnej rozdzielczości, ok. 4,04 MiB surowych danych, osobna kopia CPU. Jeden odczyt na fragment objętych materiałów. B tłumi rozproszoną składową pośrednią i wygasa nocą oraz w oddali. Szyby, cienie bezpośrednie i pozostałe adresy zachowują dotychczasowe materiały. A przywraca oryginały, ale mapa B pozostaje w pamięci. Przy niskim słońcu w obu wariantach widać schodki na wewnętrznych ściankach loggii. Sprawdzić osobno mapę cienia kierunkowego przed rozszerzeniem. Nie powielać objętości na całe miasto.

Chrome High 1585 × 992, DPR 1, scena 56, 08:00, deszcz, freeze=1. Po 180 próbek A → B, 434 wywołania, 4 580 492 trójkąty, mediana 16,8 → 16,7 ms, p95 17,9 → 18,1 ms, CPU p95 5,1 → 5,0 ms. TypeScript i 34 testy obszaru elewacji oraz podwórka przeszły. P6.11b w planie.

W ruchu, obrót od kadru 56 w obu kierunkach, 4 przebiegi A/B/B/A. EXT_disjoint_timer_query_webgl2 wokół wywołania renderowania, 219–220 próbek na przebieg. Mediany GPU kolejno 11,63 / 13,21 / 13,18 / 11,01 ms, p95 15,74 / 14,70 / 14,17 / 12,40 ms. CPU p95 4,5–4,6 ms, klatka p95 18,1–18,4 ms. Przy bliskiej kamerze spodziewać się kosztu GPU mimo podobnego czasu klatki. Przed skalowaniem sprawdzić tańsze próbkowanie i współdzielenie danych między modułami. To pomiar lokalny jednej karty, bez izolacji poszczególnych przebiegów shadera. Od otwarcia strony do co najmniej 5 klatek w ostatniej próbie 4,82 s, bez osobnego pomiaru startu P6.11a.

## P6.11a · szkoła · zaakceptowana 14.12.2026

[Wejście](http://127.0.0.1:4190/art-lab.html?study=sunny-quarter&seed=20260722&moment=morning&weather=clear&pilot=6.11a&scene=15&clock=08:00:00). Shift+W boisko z lekcją, Shift+L zegar i prace na klatce. Porównanie pilot=6.10d, jedna karta. Cztery ceramiczne panele sztafety, osiem motywów rysunków w gablocie i oknach, parapety i kwiaty. Jeden atlas 1024 × 512. Zachowane zachowanie WF-u. Zaplecza usług pozostają w P6.11b.

Chrome High, scene=15, 08:00, pogodnie, 1585 × 992, DPR 1, po 180 próbek przed końcowym przesunięciem kartek między szprosami. P6.10d → P6.11a wywołania 1486 → 1488, trójkąty 7 860 041 → 7 893 709, geometrie 306 → 307, tekstury 50 → 51, mediana 16,7 ms, p95 17,4 → 17,3 ms, CPU p95 7,3 → 8,3 ms. Bez pomiaru GPU. Sprawdzono boisko również w deszczu na Low. TypeScript i 20 testów szkoły oraz detali usług zaliczone.

## P6.10d · mieszkańcy, uczniowie i pasażerowie · Piotr zlecił kontynuację

[Ławka o ósmej](http://127.0.0.1:4190/art-lab.html?study=sunny-quarter&seed=20260722&moment=morning&weather=clear&pilot=6.10d&scene=50&clock=08:00:00). Jedna karta. Shift+F rozmowa, Shift+A i Shift+S portrety, Shift+P spacer z psem, Shift+J pasażer, Shift+G boisko (sucho, 09:15). Wariant porównawczy 6.10c.

Po akceptacji P6.10c wspólny styl obejmuje sześć wariantów mieszkańców, grupy na przystanku i peronie, dzieci oraz nauczyciela. Pasażer z 21/F zachowuje ruchomy szkielet, ma osobny portret i zaokrąglone palce. Chwyty dłoni w pozostałych modelach są wbudowane w pozy. Brak symulacji kontaktu palców z rekwizytami. Po odbiorze P6.11.

Chrome High, scene=50, 08:00, pogodnie, 1585 × 992, DPR 1, po 180 próbek. P6.10c → P6.10d wywołania 1706 → 1685, trójkąty 8 707 045 → 8 917 719, geometrie 342, tekstury 74, mediana 16,7 ms, p95 18,2 → 16,9 ms, CPU p95 8,6 → 9,6 ms. Jedno porównanie nieruchomego kadru, bez pomiaru GPU i pamięci w bajtach. Sprawdzono też deszcz na Low. TypeScript i 433 testy Art Lab przeszły.

## P6.10c · malowane postacie · kierunek zatwierdzony

[Spotkanie przy bloku 21](http://127.0.0.1:4190/art-lab.html?study=sunny-quarter&seed=20260722&moment=morning&weather=clear&pilot=6.10c&scene=51&clock=07:59:56). Shift+F pokazuje rozmowę, Shift+A i Shift+S ustawiają pojedyncze portrety. Wariant porównawczy pilot=6.10b. Do porównań ustawić freeze=1 i clock=08:00:00. W obu wersjach trzymać jedną kartę.

Piotr chce odejść od efektu plastikowych figurek. Tylko para sąsiadów z 21/G i 21/H otrzymała próbny krój i paletę. EstatePortrait modeluje profil twarzy, powieki, włosy, płaszcze i skórzane torby. Zachowane animacje rozmowy i chwyty parasoli. To sąsiedzi, nie kanoniczna scena spotkania ze studentką. Rozszerzenie stylu opisano w P6.10d.

Chrome High, scene=51, godz. 08:00, pogodnie, 1585 × 992, DPR 1, 180 próbek. P6.10b → P6.10c wywołania 941 → 941, trójkąty 6 226 303 → 6 239 491, p95 16,8 → 16,9 ms, CPU p95 5,7 → 5,5 ms. Krótka próba dwóch modeli, bez pomiaru GPU. Obejrzano portrety, gesty, odchodzenie i deszcz na Low. TypeScript i 9 testów mieszkańców oraz parasoli zaliczone.

## P6.10b · boisko i rozmowa sąsiadów

[WF o 09:15](http://127.0.0.1:4190/art-lab.html?study=sunny-quarter&seed=20260722&moment=morning&weather=clear&pilot=6.10b&scene=52&clock=09:15:00). Shift+W ustawia 09:15 i widok boiska, Shift+G zbliża kamerę bez zmiany zegara. Skróty nie wymuszają pogody. Shift+F prowadzi do rozmowy przy 21/G i 21/H. Tam działają mruganie, ruch ust, skinienia i gest wolnej ręki. Pozostałe postacie zachowują animacje P6.10.

Dwie stałe pozy w SunnyQuarterServices przeniesiono z płyty i wejścia na chodniki we wszystkich wersjach Słonecznego. W pilot=6.10b dodano ruchową rozgrzewkę sześciu uczniów i nauczyciela. Robocze codzienne okna 09:00–09:45 i 11:00–11:45 bez kalendarza tygodniowego. Deszcz, opady śniegu, mokrość powyżej 0,15 lub pokrywa śnieżna powyżej 0,01 wyłączają zajęcia. Grupa pojawia się i znika bez przejścia przez furtkę. Pierwsza wersja obejmuje obieg boiska, bez gry zespołowej.

TypeScript i 428 testów Art Lab zaliczone. Chrome High 1585 × 992, DPR 1, scene=52, pogodnie, 09:15, zatrzymany czas, 180 próbek. 1481 wywołań, 7 528 905 trójkątów, p95 17,5 ms, CPU p95 8,5 ms. Przy 10:00 w tym samym kadrze 1446 wywołań. Bez pomiaru GPU. Obejrzano deszcz, suchą płytę, przerwę, zbliżenie WF i rozmowę pod parasolami w Low. Następny etap po odbiorze to P6.11.

## P6.10 · mieszkańcy

[Czytelnik w deszczu](http://127.0.0.1:4190/art-lab.html?study=sunny-quarter&seed=20260722&moment=morning&weather=rain&pilot=6.10&scene=50&clock=08:00:00). Shift+D ustawia ławkę, Shift+F spotkanie sąsiadów z bloku 21 o 08:00. Obie kamery działają również z pilot=6.9. Shift+P powtarza spacer z psem, Shift+J przenosi do kursu. P6.9 i P6.10 są lokalne. GitHub kończy się na 3ac8568.

Residents, MorningPassenger i Tailoring. Zmienione sylwetki, twarze, oprawki, włosy, kaszkiety, chód, buty, dłonie i kontakt z rekwizytami. Profilowane ubrania ze zgięciami na rękawach i spodniach, faktura tkanin przypisana do pozy spoczynkowej. Zachowano sześć rodzin ubiorów, osobny model pasażera i uproszczone dłonie. Brak mimiki i pełnej sezonowej wymiany ubrań. Dalsza praca po decyzji Piotra.

Chrome High, scene=50, freeze=1, 08:00, pogodnie, 1585 × 992, DPR 1, 180 próbek. P6.9 → P6.10 wywołania 1706 → 1706, trójkąty 8 376 225 → 8 702 649, geometrie 336 → 342, tekstury 74 → 74, p95 17,4 → 17,6 ms, CPU p95 9,8 → 9,4 ms. To próba pojedynczego kadru, bez pomiaru GPU. Sprawdzone również Low, parasole, gazeta, sąsiedzi, smycz i ruch pasażera. TypeScript i 424 testy Art Lab zaliczone.

## P6.9 · trawniki i obrzeża alejek

P6.1–P6.8 i plan wydań zabezpieczone na GitHubie w `3ac8568` na gałęzi roboczej. 420 testów Art Lab przed zapisem. Bez merge i deployu.

[Spacer P6.9](http://127.0.0.1:4190/art-lab.html?study=sunny-quarter&seed=20260722&moment=morning&weather=rain&pilot=6.9&scene=49&clock=07:49:54). Porównanie z pilot=6.8. LawnDetail dodaje dwukanałową teksturę RG 512 × 512. Smugi źdźbeł na całym podłożu gasną w odległości 8–32 m. Ślady wydeptania obejmują centralny obszar 128 × 128 m, dodatkowe kępy rosną przy wschodniej ławce. Zmienione kwiaty, smuklejsze źdźbła i subtelna asymetria gęstych grup liści. Przy maksymalnym zbliżeniu wciąż widać uproszczenia geometrii.

Chrome High, scene=48, freeze=1, 07:50, pogodnie, 1585 × 992, DPR 1, 180 próbek. P6.8 → P6.9 wywołania 1641 → 1641, trójkąty 9 089 913 → 9 183 451, tekstury 72 → 73, p95 17,5 → 17,4 ms, CPU p95 9,6 → 8,9 ms. Krótka próba bez pomiaru GPU. Sprawdzone High, Low z deszczem, poziom gruntu i wejścia do bloku 21. TypeScript i 12 testów zieleni oraz kamery zaliczone.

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

> Kontynuujemy Miasto w /Users/piotr/.codex/worktrees/city-scalability/voxel-diorama na codex/miasto-art-lab. Sprawdź stan worktree i ostatni commit. Przeczytaj docs/miasto/HANDOVER.md oraz trzy powiązane dokumenty i obejrzyj trzy PNG z references. P0–P5 i C1–C7.6 zaakceptowane. Bazą jest pilot=5&challenge=7.6. P6.10c jest lokalnie w pilot=6.10c&weather=clear&scene=51&clock=08:00:00, porównuj z pilot=6.10b na wspólnych kamerach. Zaczekaj na mój odbiór przed dalszą pracą. Poprawki mieszkańców zostają na kolejne iteracje. Jedna instancja dioramy, tryb Średni, oszczędzaj limit. Bez merge, push i deployu bez mojego nowego polecenia.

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

Poranny kurs 21/F do miasta około 08:00 działa w czasie świata. Nie oznacza to kompletnej wymiany pasażerów. **Listopadowe P0 parytetu i P1 symulacji to osobny plan.** Nie uznawaj za ukończone na podstawie istnienia modeli: kolejki z portalami, pełnych podróży, listonosza z psem, UFO i krowy z rolnikiem, kradzieży w sklepie, sezonowego wędkarza, Cyberpunku ani pozostałych funkcji pierwowzoru. Osobno wrócą rytmy mieszkańców, parkowanie i ruch uliczny, później ewentualnie Zielone i centrum. AR zamrożone. Muzyka scen w P8L, przestrzenny dźwięk osiedla na końcu.

Źródła: [plan U4](../superpowers/specs/2026-11-02-sloneczne-plac-u4.md), [transport U3](../superpowers/specs/2026-11-02-sloneczne-transport-u3.md), [wizja i parytet](../superpowers/plans/2026-11-05-miasto-wizja-i-parytet.md), [historia Art Lab](../../src/art-lab/README.md). Historyczne pomiary dotyczą opisanych tam próbek.
