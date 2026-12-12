# Miasto (voxel-diorama) — żywe Słoneczne, potem miasto z książki

Status: wizja i plan do realizacji w kolejnych porcjach. Nie jest to odbiór funkcji,
zgoda na wdrożenie ani formalny Human Commit. Powiązanie: [Żywe Słoneczne](2026-11-04-sloneczne-living-world.md).

## Wizja

Miasto to obserwowalny, żyjący świat z „Kropli Rosy i Ostatniego Państwa”.
Zaczyna się od Osiedla Słonecznego: wysokich bloków, klatek, łąki i dwóch wód,
przy których świat wygląda inaczej rano, po deszczu i zimą. Widz wchodzi od razu
do makiety i może zostać na przystanku albo obserwować kogoś z okna. Miasto
nie czeka na przycisk Start i nie zabiera kamery. Podobne rytmy mogą się
powtarzać bez kalendarza tygodniowego; powroty mają sens, bo pora, pogoda i
ludzie zmieniają to, co można zobaczyć. Codzienność kontrastuje z absurdem:
listonosz i pies, UFO i krowa. Estetyka Słonecznego jest nowa, zachowania
i klimat pierwszej dioramy pozostają punktem odniesienia.

## P0 — odzyskać i udowodnić parytet

1. **Rejestr funkcji i plama po deszczu.** Spisać wszystko z działającej wersji
   odniesienia: środowisko, tryby wizualne, sterowanie, transport, zwierzęta,
   wydarzenia i drobne interakcje. Dla każdej funkcji: stan starej i nowej sceny,
   warunek uruchomienia i dowód odbioru; odróżnić „ma model” od „działa w ruchu”.
   Plama przy mniejszym jeziorku jest objawem, nie zdiagnozowaną tęczą. Odtworzyć
   ten sam seed, kamerę i sekwencję przed/w trakcie/po deszczu; osobno odizolować
   tęczę i obszar wilgoci, mokrość i materiały, cienie/AO oraz wodę i mgłę.
   Odebrać brak plamy z kilku kątów oraz tęczę pojawiającą się przy właściwym
   świetle i wilgoci. Nie wyłączać efektu, żeby ukryć regresję.
2. **Autobus.** Pasażerowie dochodzą, czekają, wysiadają i wsiadają przy
   właściwych drzwiach. Po wyjściu rozchodzą się po chodnikach, nie stoją
   bez końca przy klatce. Zachować poranny kurs bohatera z 21/F około 08:00
   do centrum, dwa kierunki po przeciwnych stronach ulicy i pętlę poza wnętrzem
   osiedla. Ten jeden działający kurs nie jest jeszcze pełną obsługą pasażerów.
3. **Kolej miejska.** Poczekalnia/peron, podjazd, wysiadanie, wsiadanie, odjazd
   i przejście składu przez portale na obrzeżach. Zachować stronę drzwi,
   rzeczywiste poziomy peronu, ciągłość składu oraz pasażerów w pojeździe.
   Na mapie jest jedna stacja; nie udawać ukończonego centrum ani sąsiednich
   dzielnic. Klatki i peron mają ruch wynikający z podróży, nie atrapy tłumu.
4. **Scenki i przyroda.** Listonosz jeździ, doręcza i reaguje na goniącego
   go psa. Krowa pasie się; UFO przylatuje i ją porywa, zachowując reakcję
   odgrażającego się człowieka. Sprawdzić także osobną, istniejącą kradzież
   towaru ze spożywczaka. Wędkarz przy otwartej wodzie stoi na brzegu;
   zimą, dopiero po zamarznięciu, siada na stołku przy przeręblu. W obu stanach
   stopy/siedzisko, chwyt wędki, żyłka i kontakt z wodą pasują do geometrii.
5. **Odbiór parytetu.** Świt/dzień/złota godzina/noc, pogoda i przejścia,
   opady/mokrość/śnieg, tęcza, woda/lód, wiatr, dym, chmury, ptaki, balon,
   zaćmienie i jego reakcje, Cyberpunk oraz pozostałe mechaniki ze spisu.
   Powtarzalne checkpointy plus oględziny w ruchu, osobno Low/High; porównać
   klatki, skoki czasu klatki, start i zasoby z wersją odniesienia, także na
   słabszym urządzeniu. Brak zweryfikowanego wiersza nie oznacza parytetu.

## Zasada architektury — zmieniamy mapę, nie prawa świata

`SunnyEnvironment` już łączy część oryginalnych kontrolerów, a
`SunnyWorldContract` wystawia dane nowej makiety. Nie budujemy od zera drugiego
silnika. Stopniowo oddzielamy **reguły** (pogoda, pojazd, pasażer, zdarzenie)
od **mapy** (drogi, kotwice drzwi, perony, portale, woda, dachy) i **oprawy**
(modele, światła i dźwięk). Zostaje jeden autorytatywny zegar na instancję.
Integrujemy po jednym zachowaniu: ta sama reguła na obu scenach, różne dane
i modele; utrwalamy ją testem, zanim ruszymy następną. Nie wydzielamy modułu,
jeśli nie usuwa konkretnej zależności od mapy lub nie daje użytecznego testu.

## P1 — codzienne życie Słonecznego

1. Jeden czytelny cykl: klatka → przystanek → pojazd → wysiadka → cel;
   osobno powrót z przystanku do bloku. Potem krótki spacer z psem i kilka
   rutyn do sklepu, na ławkę czy na łąkę. Bohater i studentka: osobna scena
   oparta na manuskrypcie, bez wymyślania dialogu czy szczegółów kanonicznych.
2. Samochody: wjazd, przejazd po ulicach i dojazdach, ustąpienie, zajęcie
   wolnego miejsca, postój, wyjazd. Krótki korek ma wynikać z ruchu i reguł,
   nie z dekoracji ani losowego zatrzymania. Najpierw jedna ulica i parking.
3. Zegar + seed + proste okna czasowe (poranek, popołudnie, wieczór), bez
   dni tygodnia i bez pisania biografii całej populacji. Blisko animujemy
   szczegółowo, daleko rzadziej aktualizujemy wygląd, ale ciągłość podróży,
   miejsca w pojazdach i parkingi nie zależą od położenia kamery.

## Później — kolejne dzielnice

Po odbiorze Słonecznego i sprawdzeniu zapasu wydajności: Osiedle Zielone i
dojazd do centrum, dalej centrum i reszta miasta według geografii książki.
Łączyć je drogami i kolejką; symulować pełny detal tylko tam, gdzie ma znaczenie.
Rozmiar i zakres następnej dzielnicy pozostają otwarte. AR pozostaje
zamrożone, dźwięk na sam koniec. Ten plan nie uruchamia implementacji.
