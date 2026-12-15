# Etapy wizualne — od próbki do całego Słonecznego

Stan 15.12.2026. Każdy etap kończy się pokazem i pauzą do wyraźnej decyzji Piotra. Numery dotyczą grafiki, nie listopadowego planu zachowań. Kolejność zatwierdzona; rozwiązania techniczne poniżej są propozycjami do sprawdzenia.

## P0 · Stabilizacja — wykonane

Ujednolicono format buforów głębi, rozdzielono wygaszanie cieni kontaktowych i poświaty, usunięto owalne przyciemnienie mokrej łąki bez ukrywania tęczy. [Zakres dowodów](TECHNICAL_CONSTRAINTS.md). Nie oznacza braku wszystkich błędów w dowolnym kadrze.

## P1 · Filmowe Miasto — pierwszy fragment, zaakceptowany 12.12.2026

1. W prawdziwym U4 znajdź początkowy widok z placem zabaw, wysokim blokiem po lewej, parkingiem i łąką w głębi. Ustal faktyczny adres w kodzie; nie zakładaj, że to 21. Zapisz poranek i południe przed zmianą.
2. Ogranicz pilota do jednego bloku i kawałka podwórka. Zachowaj istniejący wariant do porównań, np. przez parametr URL tylko w laboratorium. Bez nowego panelu. Nie zmieniaj planu ulic ani pozostałych bloków.
3. Najpierw bryła: zagłębione optycznie okna, piony klatek, ciemniejsza podstawa i skromne ślady prefabrykacji. Potem życie: kilka odmiennych mieszkań, akcent czerwieni, grupa drzew o różnych sylwetkach, przejście trawnika w wydeptany skrót. Sprawdź dojścia, ławki i parkowanie.
4. Pokaż próbę światła ze wzorca 03: ciepła fasada, chłodniejszy dół, czytelna dal. Użyj rzeczywistego kierunku słońca. Nie zamrażaj artystycznego cienia w teksturze. Bez pełnej przebudowy pogody, tłumu, symulacji czy materiałów całego świata.
5. Odbiór: lokalny link, prawdziwe kadry A/B z tymi samymi ustawieniami, krótki obrót i zoom, różnica kosztu, co nadal odbiega od wzorca. Zachować powtarzalność, płynność i czytelność z dystansu. **Stop.** Nie rozprowadzać pilota na całe osiedle przed decyzją.

## P2 · Materiały i ślady mieszkańców — zaakceptowane 12.12.2026

Rozwinąć udane rozwiązania w rodzinach elewacji: beton, remonty, lokalna pasteloza, dachy, balkony i szyby. Detal zależy od adresu, nie od kolejności rysowania. Odbiór: łamaniec, narożnik i niższy blok z obu stron, bez pustych styków, regularnej szachownicy firan i migotania.

## P3 · Zieleń i podłoże — zaakceptowane 12.12.2026

Grupy topól, brzóz, jarzębin, ogrody parterów, trawniki i rosa, wiatr. Odbiór: czytelne przejścia między chodnikiem, podwórkiem i łąką; wolne przejścia i siedzenia; w oddaleniu brak migotania drobnej zieleni.

## P4 · Światło filmowe w cyklu dobowym — punkt kontrolny ac2a0f1

Skalibrować światło bezpośrednie i odbite, ekspozycję, refleksy, cienie chmur, latarnie i mgłę. Odbiór: świt, poranek, południe, złota godzina i noc w jednym kadrze oraz ciągłe przejście. Zachować detal w jasnym tynku i cieniu.

## P5 · Zjawiska i powidok miasta — zaakceptowane 12.12.2026

Deszcz, stopniowe wysychanie, tęcza zależna od kąta widzenia, śnieg, zaćmienie z jasnym horyzontem i czytelnym podwórkiem. Odbiór: przed, w trakcie, po; obie wody, ruch kamery, pierwsze uruchomienie i powtórka. Sierpy światła pod drzewami to pomysł, nie warunek.

## Challenge wizualny C1–C7.6 · zaakceptowany 13.12.2026

Punktem wyjścia był kadr przy bloku 27 i referencja 03. C1–C4 objęły światło, atmosferę i ogród. C5–C6 rozwinęły elewacje i nawierzchnie. C7–C7.6 objęły pozostałe bloki, usługi, przemysł, transport, zieleń, mieszkańców i szkołę. [Kadry, pomiary i skróty](HANDOVER.md). Dalsze korekty postaci pozostają na późniejsze iteracje.

Bazą do porównań jest `pilot=5&challenge=7.6`. Dalsza zabudowa tylko na północy. Południowa łąka zamyka miasto.

## P6 · Pełne U4 · rozpoczęte 14.12.2026

P6.1 · rozszerzone cienie kontaktowe zabudowy mieszkaniowej i koron drzew. [Wyniki i kadry do odbioru](HANDOVER.md).

P6.2 · parkingi usługowe, cienie przy budynkach, skwer RTV i nasadzenia przy dojściach. Sprawdzone kadry High i Low.

P6.3 · [poranny kurs z 21/F](HANDOVER.md), płynne skręty, kamera pasażera i kontrola ciągłości podróży przegubowcem.

P6.4 · pasażer i pięć osób oczekujących na P0 do centrum. Ruch głowy, chód, ubiór, gest dłoni i cień kontaktowy.

P6.5 · kolejka i wymiana pasażerów na P0 do centrum. Dwa dodatkowe miejsca, wyjście przednimi drzwiami, odejście do 21/F.

P6.6 · spotkanie sąsiadów, czytelnicy na ławkach i parasole zależne od deszczu oraz osłony. [Kadry i pomiary](HANDOVER.md).

P6.7 · trzy spacery z psem, harmonogram spotkań i czytania, zachowanie psa w deszczu. Piotr zlecił kontynuację.

P6.8 · dolny limit kamery, trawa i kwiaty przy alejce, szczegółowe liście pobliskich krzewów. Punkt kontrolny `3ac8568` na GitHubie.

Rozprowadzić styl, zweryfikować 27 bloków, usługi i obrzeża, obie jakości, zachowania i koszt na docelowych urządzeniach. Oddzielić regresje od starszych braków parytetu. Odbiór osiedla nie jest zgodą na publikację.

## Plan wydań

Propozycja z 14.12.2026. Kolejność i szacunki służą planowaniu. Każdy etap podlega osobnemu odbiorowi. Zapis na gałęzi roboczej, merge oraz publikacja to osobne decyzje Piotra. Przed zmianą trybu uzgodnić ją z Piotrem. Domyślnie Średni.

### Domknięcie P6

- P6.9 — trawniki i runo, kontakt z chodnikami, kwiaty i korekta liści. Piotr zlecił kontynuację.
- P6.10 — sylwetki, twarze, dłonie, chód, siadanie, kontakt z przedmiotami i ubiór mieszkańców. Piotr zlecił kontynuację.
- P6.10b — WF zależny od czasu i pogody, pusta płyta poza lekcjami, gesty i mimika rozmówców przy bloku 21.
- P6.10c — alternatywny styl postaci, pilotaż na dwóch sąsiadach zaakceptowany.
- P6.10d — malowane postacie na osiedlu, uczniowie, pasażerowie, chwyty i postawa. Piotr zlecił kontynuację.
- P6.11a — szkoła, sztafeta na sali gimnastycznej i wystawa prac uczniów. Piotr zaakceptował etap 14.12.2026.
- P6.11b — zaplecza usług. Potem dachy, elewacje boczne, obchód 27 bloków i obrzeży.
- P6.12 — ślady życia na balkonach, przy wejściach i na podwórkach. Zachować wolne przejścia.
- P6.13 — odbiór na tle trzech konceptów. Panorama i poziom człowieka w ruchu, cykl dobowy, deszcz, wysychanie i zima. Zamknięcie kierunku wizualnego 2.0.

### C8 · Filmowe światło

**Global Illumination Lab** · kierunek zatwierdzony 14.12.2026 przed premierą. Audyt wykonany. Piotr zlecił przejście do pierwszej próby. P6.11b pozostaje w planie.

1. Audyt w Chrome objął [konfigurator Jacka](https://tylko-sideboard-studio-jm-26.ablesloth2048.chatgpt.site/) w ruchu i po zatrzymaniu. Przy obrocie gradienty pozostawały stabilne, a po zmianie światła widoczna była faza przejściowa. Parametry ze zrzutu pozostają deklaracjami. Autor opisuje WebGL 2, własne shadery GLSL ES 3.0, BVH, progresywne śledzenie promieni na GPU z jednym odbiciem rozproszonym, atlas irradiancji 1024 × 1024 i do 128 próbek. To parametry referencji, bez decyzji o ich przeniesieniu.
2. Po porównaniu z wizualizacją 03 zostajemy przy Three.js. Ocenić koszt aktualizacji światła w skali dzielnicy. Rozważyć uproszczoną geometrię statyczną dla BVH, lokalne atlasy światła odbitego, próbkowanie dla ludzi i pojazdów oraz aktualizacje przy zmianach słońca i pogody. Unikać podwajania obecnych symulowanych odbić.
3. [C8.1 · dostęp światła nieba na bloku 27](HANDOVER.md) — zaakceptowane 14.12.2026.
4. [C8.2 · jedno odbicie](HANDOVER.md) — zaakceptowane z uwagą o mruganiu podczas ruchu światła. Porównano B i C w jednej karcie, w słońcu, o zmierzchu, w nocy, przy zmianie pogody i podczas ruchu. Wyniki CPU, GPU, pamięć map i liczba wywołań w HANDOVER.
5. [C8.2b · stabilizacja ruchu cieni](HANDOVER.md) — punkt odniesienia dla C8.2c. Ograniczono skoki na bloku 27 i podwórku. Pozostaje migotanie odległych detali przy pełnym cyklu.
6. [C8.2c · szeroki kadr i krawędzie](HANDOVER.md) — punkt odniesienia dla poprawki cieni drzew. Poprawiono stabilność cieni i okien. Zweryfikować przy niskim słońcu po 18:40.
7. [C8.2d · cienie drzew](HANDOVER.md) — punkt odniesienia dla C8.2e.
8. [C8.2e · stabilizacja elewacji, rabat i cieni pod drzewami](HANDOVER.md) — zaakceptowane przez Piotra.
9. C8.2w · [wnęki według tylnej ściany bloku 27](ART_DIRECTION.md#okna-osadzone-w-elewacji--15122026) — 27 adresów, usługi i infrastruktura w [pilocie zaakceptowanym przez Piotra](HANDOVER.md). Przy następnym rozszerzeniu kontrolować koszt GPU podczas obrotu nad osiedlem.
10. [C8.3 · wpływ cienia koron na światło odbite od gruntu przy 27](HANDOVER.md) — Piotr zaakceptował 15.12.2026 wraz z poprawkami deszczu, okien szkoły i cieni. Kadry kontrolne 66, 15 i 1 oraz pomiary opisano w HANDOVER. Rozszerzenie poza blok 27 wymaga osobnej decyzji. Przerwa do sygnału Piotra.

### P7 · publiczne Preview

1. Audyt CPU, GPU, pamięci, startu, deszczu, cieni, szybkich przejazdów i długiej sesji.
2. Sektory, poziomy szczegółowości, współdzielone zasoby i ograniczenie aktualizacji odległych obiektów. Podróże trwają również poza kadrem.
3. Low, Balanced i High. Cele do weryfikacji na sprzęcie to odpowiednio 30, 45–60 i 60 FPS przy zachowaniu zachowań świata.
4. Dyskretny interfejs, dotyk, pogoda, zegar, reset kamery, pełny ekran, ukrywanie UI i zapis ustawień. Wejście prosto do świata.
5. Oddzielić publiczne wejście od Art Lab. Zbudować i sprawdzić finalny pakiet, zasoby, obsługę utraty WebGL, testy CI i procedurę wycofania. Obecne Pages publikuje dist z main, laboratorium buduje dist-art-lab.
6. Chrome, Safari, Firefox i Edge, macOS i Windows, fizyczne urządzenia iOS, iPadOS i Android. Odnotować nieprzetestowane konfiguracje.
7. Po odrębnej zgodzie równoległa publikacja Preview z zachowaniem obecnej dioramy. Adres do ustalenia.

### P8 · domknięcie świata 3D i smaczki pierwowzoru

Przed pierwszą sceną literacką Piotr odbiera kompletne Słoneczne w ruchu. Punktem odniesienia jest działająca stara diorama oraz [listopadowy plan parytetu](../superpowers/plans/2026-11-05-miasto-wizja-i-parytet.md). Dla każdego zdarzenia zapisać warunek uruchomienia, miejsce, przebieg, zakończenie, stan obu wersji i dowód z działającej sceny. Obejrzeć także drobiazgi spoza listy i dopisać je do rejestru.

- [ ] Autobus w obu kierunkach, droga z klatki na przystanek, wymiana pasażerów i powrót.
- [ ] Kolej miejska, peron, pasażerowie i przejazd całego składu przez portale.
- [ ] UFO nad łąką, pasąca się krowa, porwanie, reakcja rolnika i powrót spokoju.
- [ ] Wędkarz nad jeziorem. Przy otwartej wodzie stoi na brzegu, po zamarznięciu siedzi na stołku przy przeręblu. Sprawdzić wędkę, żyłkę i kontakt z wodą w obu wariantach.
- [ ] Listonosz doręcza przesyłki, pies go goni, po pościgu trasa trwa dalej.
- [ ] Kradzież w sklepiku i powrót do codzienności.
- [ ] Ptaki, balon, pozostałe zwierzęta, drobne interakcje, Cyberpunk i inne tryby ze spisu.
- [ ] Świt, dzień, zmierzch i noc, zmiany pogody, mokrość, tęcza, lód, śnieg, wiatr, dym, chmury i zaćmienie. Odbiór w ruchu na Low i High.

Te zdarzenia pozostają częścią swobodnie oglądanego świata. Ich odkrywanie nie wymaga otwierania scen literackich.

### P8L · sceny literackie przed premierą

**Po odbiorze P6–P8, przed pełnym wydaniem 2.0.** Preview z P7 może pokazać samo osiedle. Pierwsze wejścia w sceny z książki należą do zakresu pełnej premiery. [Kierunek wizualny i pomysły](ART_DIRECTION.md#sceny-literackie--pixel-art-3d).

1. Wspólnie z Piotrem wybrać fragmenty rękopisu, warunki odkrycia scen i muzykę. Ustalić dla każdej sceny sposób wejścia, dostępność przy ponownej wizycie i zachowanie zegara miasta.
2. Przygotować jedną pełną próbę przejścia. Proponowany kadr to wieczorne kliknięcie bloku 21, wnętrze mieszkania bohatera przy klatce F, księżyc, muzyka i powrót pod blok. Odbiór stylu w ruchu przed rozwijaniem kolejnych scen.
3. Drugi pomysł to spotkanie bohatera ze studentką na przystanku, odegrane na czarnym tle z muzyką i cytatem z książki. Do decyzji autora pozostaje, czy wejście następuje w chwili spotkania, czy po działaniu czytelnika.
4. Sprawdzić wejście, wyjście w trakcie, zakończenie i ponowne wejście myszą i dotykiem. Po powrocie zachować kadr, sterowanie, pogodę i uzgodnioną ciągłość czasu. Sprawdzić, czy muzyka się nie nakłada i czy wielokrotne przejścia nie zwiększają stale zużycia pamięci. Jedna instancja dioramy.
5. Piotr odbiera na działającej wersji pierwszy zestaw scen, muzykę, teksty i powrót do eksploracji. Liczba scen do uzgodnienia po próbie.

### P9 · Miasto 2.0 i samodzielny hosting

- **Odbiór wydania.** Testy długotrwałe, pamięć, wznowienie karty, zmiana rozmiaru, odzyskanie kontekstu i regresje. Autorski obchód osiedla wraz z wydarzeniami P8 i wejściami P8L.
- **Przygotowanie hostingu.** Docelowo aplikacja działa na zwykłym hostingu niezależnie od GitHub Pages i automatyzacji GitHub Actions. Przygotować samodzielny pakiet strony z zasobami scen, muzyką i tekstami. Na docelowym serwerze sprawdzić HTTPS, ścieżki, ładowanie zasobów, odświeżanie i możliwość przywrócenia poprzedniej wersji.
- **Przełączenie.** Po osobnej zgodzie Piotra opublikować sprawdzony pakiet i potwierdzić działanie publicznego adresu. Zachować archiwum pierwszej dioramy. Wersja Classic pozostaje propozycją.
- **Repozytorium.** Piotr planuje docelowo ustawić repozytorium GitHub jako prywatne. Najpierw potwierdzić niezależne działanie hostingu i ustalić los dotychczasowych linków. Zmiana widoczności i wyłączenie dawnej publikacji wymagają osobnej decyzji. Obecny wpis opisuje plan.

### Po premierze

- P10 / 2.1 — ciągłe podróże mieszkańców, sklepy, szkoła, spacery, reakcje na pogodę, światła i życie w oknach. Ruch i parkowanie od jednej ulicy.
- P11 / 2.2 — rozszerzenie zestawu P8L o kolejne miejsca i sceny wybrane przez autora na podstawie rękopisu.
- P12 / 3.0 — po potwierdzeniu zapasu wydajności Osiedle Zielone na północy, transport i ładowanie sektorów. Zachować południową łąkę.
- P13 — centrum i dalsze dzielnice zgodne z geografią powieści.
- P14 — przestrzenny dźwięk całego osiedla zależny od czasu, pogody i położenia. Muzyka scen literackich wchodzi wcześniej, w P8L. AR pozostaje zamrożone.

Wstępny szacunek od P6.8 do Preview wynosił 9–13 iteracji. Poprzedni szacunek pełnej premiery nie obejmował P8L i samodzielnego hostingu. Zaktualizować go po audycie wydajności, rejestrze funkcji, pierwszej próbie sceny literackiej i wyborze hostingu.
