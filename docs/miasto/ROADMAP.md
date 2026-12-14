# Etapy wizualne — od próbki do całego Słonecznego

Stan 14.12.2026. Każdy etap kończy się pokazem i pauzą do wyraźnej decyzji Piotra. Numery dotyczą grafiki, nie listopadowego planu zachowań. Kolejność zatwierdzona; rozwiązania techniczne poniżej są propozycjami do sprawdzenia.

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

P6.8 · dolny limit kamery, trawa i kwiaty przy alejce, szczegółowe liście pobliskich krzewów. Piotr zlecił zabezpieczenie wersji i dalszą pracę.

Rozprowadzić styl, zweryfikować 27 bloków, usługi i obrzeża, obie jakości, zachowania i koszt na docelowych urządzeniach. Oddzielić regresje od starszych braków parytetu. Odbiór osiedla nie jest zgodą na publikację.

## Plan wydań

Propozycja z 14.12.2026. Kolejność i szacunki służą planowaniu. Każdy etap podlega osobnemu odbiorowi. Zapis na gałęzi roboczej, merge oraz publikacja to osobne decyzje Piotra. Przed zmianą trybu uzgodnić ją z Piotrem. Domyślnie Średni.

### Domknięcie P6

- P6.9 — trawniki i runo, kontakt z chodnikami, kwiaty, przegląd koron i kosztu zieleni.
- P6.10 — sylwetki, twarze, dłonie, chód, siadanie, kontakt z przedmiotami i ubiór mieszkańców.
- P6.11 — szkoła, zaplecza usług, dachy, elewacje boczne, obchód 27 bloków i obrzeży.
- P6.12 — ślady życia na balkonach, przy wejściach i na podwórkach. Zachować wolne przejścia.
- P6.13 — odbiór na tle trzech konceptów. Panorama i poziom człowieka w ruchu, cykl dobowy, deszcz, wysychanie i zima. Zamknięcie kierunku wizualnego 2.0.

### P7 · publiczne Preview

1. Audyt CPU, GPU, pamięci, startu, deszczu, cieni, szybkich przejazdów i długiej sesji.
2. Sektory, poziomy szczegółowości, współdzielone zasoby i ograniczenie aktualizacji odległych obiektów. Podróże trwają również poza kadrem.
3. Low, Balanced i High. Cele do weryfikacji na sprzęcie to odpowiednio 30, 45–60 i 60 FPS przy zachowaniu zachowań świata.
4. Dyskretny interfejs, dotyk, pogoda, zegar, reset kamery, pełny ekran, ukrywanie UI i zapis ustawień. Wejście prosto do świata.
5. Oddzielić publiczne wejście od Art Lab. Zbudować i sprawdzić finalny pakiet, zasoby, obsługę utraty WebGL, testy CI i procedurę wycofania. Obecne Pages publikuje dist z main, laboratorium buduje dist-art-lab.
6. Chrome, Safari, Firefox i Edge, macOS i Windows, fizyczne urządzenia iOS, iPadOS i Android. Odnotować nieprzetestowane konfiguracje.
7. Po odrębnej zgodzie równoległa publikacja Preview z zachowaniem obecnej dioramy. Adres do ustalenia.

### P8 · funkcje pierwowzoru

Wykorzystać [listopadowy plan parytetu](../superpowers/plans/2026-11-05-miasto-wizja-i-parytet.md). Najpierw rejestr funkcji z warunkiem uruchomienia, stanem obu wersji i dowodem z ruchu. Następnie osobno odebrać autobus w obu kierunkach z dojściami i powrotem, kolej z peronem i portalami, listonosza z psem, UFO z krową i rolnikiem, kradzież w sklepiku, sezonowego wędkarza i przyrodę, Cyberpunk i pozostałe tryby. Na końcu powtórzyć pełny cykl środowiska i wydarzenia w Low i High.

### P9 · Miasto 2.0

Testy długotrwałe, pamięć, wznowienie karty, zmiana rozmiaru, odzyskanie kontekstu i regresje. Autorski obchód osiedla. Dokumentacja, changelog, archiwum pierwszej dioramy, test pakietu i wycofania. Po osobnej zgodzie publikacja oraz sprawdzenie wydania. Proponowana archiwalna wersja Classic.

### Po premierze

- P10 / 2.1 — ciągłe podróże mieszkańców, sklepy, szkoła, spacery, reakcje na pogodę, światła i życie w oknach. Ruch i parkowanie od jednej ulicy.
- P11 / 2.2 — miejsca i sceny bohatera z 21/F oraz studentki wyłącznie na podstawie rękopisu i decyzji autora.
- P12 / 3.0 — po potwierdzeniu zapasu wydajności Osiedle Zielone na północy, transport i ładowanie sektorów. Zachować południową łąkę.
- P13 — centrum i dalsze dzielnice zgodne z geografią powieści.
- P14 — przestrzenny dźwięk zależny od czasu, pogody i położenia. AR pozostaje zamrożone.

Szacunek od P6.8 przy dotychczasowym tempie to 9–13 iteracji do Preview i 20–30 łącznie do 2.0. Zaktualizować po audycie wydajności i spisie braków parytetu.
