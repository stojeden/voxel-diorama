# B3 — stopniowa budowa nowej dioramy

Status: podwórko i estetyka zaakceptowane przez Piotra; próba skali działa lokalnie,
bramka urządzeń pozostaje otwarta. **Decyzja autora: przed składaniem całej mapy
przygotowujemy bibliotekę miejsc charakterystycznych; pawilony i supermarket są
w podglądzie; wiata i pętla autobusowa zaakceptowane po korekcie drzwi i szyldu.
Kolejka miejska i szkoła zaakceptowane; wieża RTV w podglądzie bez szyldu.
Duża ciepłownia zaakceptowana po naprawie rur i podpór. Osobny sklep „Ćma” w podglądzie.
Zespół pawilonów z przychodnią POZ zaakceptowany, balustrada galerii uzupełniona.
Południowa łąka z rosą i poprawioną ścieżką zaakceptowana.
Łamańce inspirowane Ratajami i pierwszy złożony kwartał zaakceptowane jako kierunek
dalszej kompozycji. Bieżąca decyzja: aktualizacja planu, bez dalszego kodowania.**
Gałąź: `codex/miasto-art-lab`. Bez merge'a, pushu i publikacji.
Podstawa: zatwierdzony [szkic B3](../specs/assets/2026-10-28-osiedle-sloneczne-b3.png)
i zaakceptowana estetyka próbki 3D (`42bcb0e`, cztery elewacje `220d139`).
Nie tworzymy alternatywnego stylu ani kolejnych obrazków koncepcyjnych.

Zasada oznaczeń autora: szyldy nie są obowiązkową dekoracją modeli. Nazwy sklepów
i potrzebne informacje orientacyjne mają sens; wieża RTV pozostaje całkowicie
bez szyldu i tablicy nad wejściem. Nie usuwamy automatycznie przydatnych oznaczeń
przystanków ani innych miejsc — oceniamy ich funkcję, zamiast dodawać je wszędzie.

## Zasady i oszczędność pracy

- Jeden zamknięty zakres na porcję pracy: zmiana, rzeczy do zachowania, dowód
  zakończenia i wyłączenia. Nie analizujemy całej historii/repozytorium od nowa.
- Wspólne materiały, detale i parametryczne rodziny zamiast kopiowania gotowych
  kostek z trawnikiem. Geografia całego osiedla pozostaje zgodna z B3.
- Estetyka próbki jest wzorcem. Nie zmieniamy samowolnie skali pięter, okien,
  balkonów, palety ani charakteru roślinności przy dodawaniu wariantu.
- Testy odpowiadają ryzyku: po lokalnej zmianie testy dotkniętych kontraktów,
  typecheck/build i oględziny w przeglądarce. Pełniejszy odbiór na granicach etapów,
  nie po każdej doniczce. Zmiana podpisu nie uruchamia całej serii benchmarków.
- Jeden renderer/karta podglądu. Agenci dostają rozłączne pliki; niezależna
  kontrola przy istotnej zmianie geometrii/łączenia, nie stały wieloosobowy audyt.
- Każdy etap zostawia działający fragment i krótki zapis: co, rewizja, kontrole,
  ograniczenia, następny krok. Działający podgląd nie oznacza odbioru produkcyjnego.
- Nie podnosimy limitów wydajności, nie ukrywamy ubożenia panoramy, nie deklarujemy
  wydajności osiedla na podstawie małej próbki. AR i nowe dzielnice są zamrożone.

## 1. Rodzina bloków — bieżąca porcja

- [x] Krótki blok, długi blok i narożny łamaniec w jednym podglądzie.
- [x] Te same rozmiary pięter/otworów i materiały; długość przez powtarzalne
  moduły, nie rozciąganie gotowego modelu razem z oknami.
- [x] Pełne elewacje: balkony od podwórka, spokojniejsze szczyty, okna mieszkań
  i doświetlenie klatek z tyłu, logiczne wejścia.
- [x] Łamaniec ma ciągłą bryłę i dach; brak wewnętrznych elewacji, attyk,
  przecinających się balkonów oraz nakładających się pokryć przy łączeniu.
- [x] Testy rzeczywistej geometrii/układu, typecheck i osobny build próbki.
- [x] Oględziny przód/tył/góra, narożnik z bliska i całość z oddalenia.
- [x] Odbiór autora trzech wariantów; po korekcie skali sklepiku autor zlecił etap 2.

Poza zakresem: nowe dekoracje, całe podwórko, transport, pogoda, migracja silnika.
Wzorcowy wycinek 16 × 16 m pozostaje dostępny do porównania.

Podgląd: http://127.0.0.1:4190/art-lab.html?study=family. Trzy bryły obok siebie
lub osobno; 8 × 5 m, 24 × 5 m i obwiednia 24 × 16 m, wysokość 12 m. Wspólna
paleta wzorca i rodziny, instancjonowane detale, buforowane geometrie korpusów.
Zewnętrzny obrys łamańca jest jedną sumą skrzydeł, nie złożeniem pełnych pudeł.

Kontrole 2026-10-29: 19 testów próbki (10 rodziny + 9 dotychczasowych), typecheck,
osobny build próbki i zwykły build produktu przechodzą. Oględziny w jednej karcie
wbudowanej przeglądarki: panorama przód/tył, narożnik i wspólny dach, wybór wariantu,
powrót do wzorca, viewport 390 × 844; jeden canvas, brak nakładki błędów i nowych
błędów konsoli. Fizyczne telefony i wydajność osiedla nie zostały tym odebrane.
Niezależny przegląd geometrii wykrył i pomógł zamknąć rozminięte osie tylnych klatek
oraz współpłaszczyznowy cokół; testy obejmują osie wejść i rzeczywiste trójkąty.

## 2. Jedno kompletne podwórko

Bieżąca porcja: jeden fragment 76 × 64 m z długim blokiem, łamańcem i krótkim
blokiem. Obrzeżny dojazd i rzeczywiste zatoki postojowe; wnętrze piesze, z osobnym
pawilonem spożywczym, grupowaną zielenią i wolnymi podejściami do ławek. Metry
i elementy rodziny pozostają bez skalowania. Bez ruchu pojazdów, pogody, scenek,
nowych dzielnic i bez migracji całego miasta. Wzorzec i rodzina bloków pozostają
osobnymi widokami tego samego lokalnego podglądu.

Przed rozpoczęciem: korekta proporcji wzorca zgłoszona przez autora. Sklepik
5,25 m² był zbyt małą budką; zastąpiono go pawilonem 5,5 × 4,5 m bez skalowania
drzwi/bloku. Wspólna jednostka metr, sylwetki dorosłych 175 cm, realna przestrzeń
na półki, ladę, obsługę i dojście. Estetyka B3 i rodzina bloków pozostają bez zmian.
Przy każdej kolejnej usłudze weryfikować funkcjonalny obrys i człowieka wewnątrz,
nie tylko ładny kadr z góry. Korekta nie oznacza realizacji całego etapu 2.

- [x] Dwa–trzy zatwierdzone bloki, wejścia, dojazd i parking, sklepik i zieleń.
- [x] Ciągłe dojścia do drzwi; rośliny nie blokują jezdni, chodników i mebli.
- [x] Kompozycja przygotowana i obejrzana z poziomu mieszkańca i w panoramie; ocena estetyki pozostaje po stronie autora.
- [x] Odbiór autora przed powielaniem zasad (akceptacja stylizacji i zlecenie etapu 3).

Podgląd: http://127.0.0.1:4190/art-lab.html?study=courtyard.
Trzy bloki, siedem wejść z dojściami, pawilon, 26 drzew, cztery ławki,
17 miejsc postojowych i osiem statycznych aut. Obrzeżny dojazd ma włączenie
przy krawędzi fragmentu, przejścia piesze i połączenia z parkingami.
To jeden demonstracyjny kwartał, nie całe osiedle ani nowy zatwierdzony plan B3.

Kontrole 2026-10-29: 40 testów próbki, typecheck, osobny build próbki i zwykły
build produktu przechodzą. Testy obejmują rzeczywiste obwiednie samochodów,
roślin, obróconych budynków i dojść do drzwi, wspólne obrysy chodników oraz
połączenia podestów ławek. Niezależna kontrola przestrzenna pomogła usunąć
trawiaste przerwy przy ławkach. Sprawdzono też prześwit markizy i odsunięcie
szyldu przed jego podkład, żeby nie chował się wewnątrz geometrii.

Przegląd jednej karty: panorama, poziom chodnika, rzut z góry oraz viewport
390 × 844; jeden canvas, brak poziomego przepełnienia i nakładki błędów.
Po końcowym przeładowaniu brak nowych ostrzeżeń/błędów konsoli; wcześniejsze
błędy importu podczas równoległego pisania plików zostały usunięte.
Samochody i sylwetki są nieruchomymi wzorcami skali, nie podłączonym ruchem.
Bez pomiarów wydajności większej mapy, fizycznych telefonów i odbioru autora.

## 3. Próba większej skali — bramka przed budową całości

- [x] Trzy podwórka jako lokalna próbka obciążenia; pomiar kosztu w nazwanych kadrach.
- [x] Rytm balkonów i charakter fasad zachowane z daleka — bez upraszczania geometrii w tej próbie.
- [x] Lokalnie obejrzano panoramę, średni dystans, ulicę i ręczny obrót; nie zaobserwowano gwałtownego ubożenia ani migotania.
- [ ] Kontrola telefonu; ograniczenia i brak dowodów zapisane jawnie.

Nie budujemy całej mapy przed rozstrzygnięciem tej bramki.

Podgląd: http://127.0.0.1:4190/art-lab.html?study=scale.
To **próbka obciążeniowa**, trzy obrócone kopie zaakceptowanego podwórka,
nie trzy docelowe projekty urbanistyczne ani zmiana geografii B3. Obrys 156 × 144 m,
9 bloków, 3 sklepy, 78 drzew, 12 ławek, 51 miejsc i 24 statyczne auta.
Szczeliny między kaflami są celowe; drogi między kwartałami nie są jeszcze siecią.
Docelowe wnętrza kwartałów będą zróżnicowane w etapie 4, nie powielane w ten sposób.

Geometrie i materiały kopii są współdzielone, szczegóły pozostają pełne.
Brak LOD i nagłego znikania balkonów; nie twierdzimy, że pełny detal jest już
właściwą strategią całego osiedla. Wiatr kopiuje wyłącznie bujanie koron.
Obwiednia do kadrowania jest buforowana, zamiast przeliczać całe drzewo sceny
w każdej klatce automatycznego przejazdu kamery.

Przełączniki 1/3 i pełny/lżejszy obraz działają w jednym rendererze. Jeden
kwartał oznacza ukrycie dwóch pozostałych, **nie zwolnienie pamięci**. Porównanie
dotyczy pracy renderowania, nie zimnego startu czy rezydentnej pamięci.
Pełny obraz: SSAO, cienie 2048, DPR do 1,75. Lżejszy: bez SSAO, cienie 1024,
DPR 1; ta sama geometria i materiały. To ustawienia próbki, nie profile produktu.

Odczyty diagnostyczne 2026-10-29, lokalny Vite, jedna karta wbudowanej przeglądarki,
1507 × 954, DPR 1, dokument widoczny. Po 45 klatkach rozgrzewki, okno 180 klatek.
Kolejność panoramy: 3 pełny → 1 pełny → 3 lżejszy → 1 lżejszy. Każda panorama
mieści aktualny zestaw; nie są to identyczne piksele/kamery między 1 i 3.

| Panorama | Wywołania / klatkę | Trójkąty / klatkę | Klatka p95 | CPU p95 |
| --- | ---: | ---: | ---: | ---: |
| 3, pełny | 2355 | 2 992 100 | 17,5 ms | 5,4 ms |
| 1, pełny | 789 | 997 372 | 17,5 ms | 4,3 ms |
| 3, lżejszy | 1178 | 1 496 121 | 17,6 ms | 3,1 ms |
| 1, lżejszy | 394 | 498 709 | 19,2 ms | 4,7 ms |

Pełny obraz, 3 kwartały: średni kadr 1711 wywołań, p95 17,5 ms / CPU 4,3 ms;
ulica 1451 wywołań, p95 19,3 ms / CPU 4,1 ms. 95 geometrii i 11 tekstur
rezydentnych w każdym wariancie. Liczniki obejmują wszystkie przebiegi renderera,
w tym SSAO i cienie; to nie liczba unikalnych trójkątów świata. Dlatego wyłączenie
SSAO zmniejsza licznik, choć żadnego detalu sceny nie usuwamy.

To krótkie odczyty, nie kontrolowany benchmark ani gwarancja 60 FPS. Vsync ogranicza
wnioskowanie o zapasie GPU; CPU mierzy aktualizację/wysłanie renderowania, nie czas
GPU. Gorszy odczyt jednego lżejszego kwartału pokazuje szum środowiska — nie dowód
regresji. Koszt wywołań rośnie niemal liniowo z liczbą kwartałów: przed znacznie
większą mapą potrzebne będzie grupowanie powtarzalnych obiektów między kwartałami
i sprawdzenie na urządzeniu docelowym, nie samo klonowanie.

Kontrole: 43 testy próbki, typecheck, osobny build; brak błędów/ostrzeżeń konsoli,
nakładki błędów i poziomego przepełnienia; jeden canvas. Obejrzano również
390 × 844 (emulacja rozmiaru, **nie fizyczny telefon**). Niezależny przegląd
integracji nie znalazł blokera. Fizyczny telefon, dłuższy profil GPU, pamięć/start,
docelowe zróżnicowanie kwartałów i powrót wszystkich efektów miasta pozostają poza
tym dowodem. W chwili zamknięcia próby skali etap 4 nie był rozpoczęty.

## 4. Zabudowa całego B3

Decyzja autora 2026-10-31: rozszerzyć rodzinę o wieloklatkowe, wielokrotnie
łamane bloki inspirowane przekazanymi zdjęciami Rataj w Poznaniu, następnie
realizować kolejny główny etap. Obecny narożnik 24 × 16 m nie zastępuje takiej
wstęgi. Najpierw osobny podgląd `?study=ribbons`, bez zmiany zaakceptowanych
modeli oraz domyślnego miasta. To interpretacja typologii, nie rekonstrukcja
konkretnego poznańskiego adresu ani pomiar budynku z fotografii.

- Dwa uzupełniające warianty: niski, rozległy łamaniec i wysoka wstęga.
- Wielokrotne, łagodniejsze załamania zamiast powielania jednego narożnika L.
- Jedna ciągła bryła i dach, elewacje tylko po zewnętrznym obwodzie.
- Rytm klatek, piony loggii, spokojniejsze tyły, nadbudówki i wentylacja dachowa.
- Kondygnacje i okna w stałej skali; wyższy model przez kolejne piętra,
  nie rozciąganie niskiego. Bez kopiowania współczesnych jaskrawych termomodernizacji.
- Osobny odbiór wariantów, zanim zastąpią konkretne bryły w geografii B3.

Zlecenie przejścia do następnego etapu nie jest zgodą na main ani wdrożenie.
Otwartej bramki fizycznego telefonu nie oznaczamy jako zaliczonej. Przygotowanie
kompozycji i danych rozmieszczenia oddzielamy od pełnego uruchomienia całej mapy.

Decyzja autora: osiedle będzie większe od wcześniejszej dioramy. Powiększamy teren,
nie zmniejszamy budynków, okien ani odległości tylko po to, by zmieścić modele
w starym obrysie. B3 zachowuje relacje miejsc, a granice metryczne wyznaczamy
z rzeczywistych, obróconych obwiedni modeli, dojazdów i rezerw zieleni.

### Decyzja autora — liczba i skala łamańców, 2026-10-31

Aktualizacja 2026-11-02: zatwierdzone U2 zwiększa liczbę do **26 budynków**
(dodatkowe 25/26 w dawnym miejscu jeziora). Poniższe 23–24 to wcześniejszy zapis
decyzji; aktualny kontrakt opisuje [zatwierdzone U2](../specs/2026-11-02-sloneczne-urban-plan-u2.md).

- **Adres kanoniczny: Osiedle Słoneczne 21, klatka F.** F jest szóstą klatką
  budynku (A, B, C, D, E, F), nie osobnym numerem bloku. Zapis „21F” w starszych
  notatkach jest wyłącznie skrótem tego adresu, nie nazwą całego łamańca.
- **Plan urbanistyczny obejmuje 23–24 osobno numerowane budynki mieszkalne**,
  roboczo przygotowujemy wariant 24 budynków z numerami 1–24. Wariant 23 budynków
  jest dopuszczony do porównania kompozycji. To decyzja autora o skali osiedla,
  nie wniosek, że sam numer 21 wymusza matematycznie taką liczbę budynków.
  Numer 21 musi istnieć w tej rzeczywistej strukturze adresowej.
- Jeden duży, ciągły łamaniec z wieloma skrzydłami i klatkami liczymy jako
  **jeden budynek z jednym numerem**, nie jako kilka bloków. Numeracja klatek
  jest odrębna od numeracji budynków. Obiekty usługowe, szkoła, ciepłownia i RTV
  nie zastępują brakujących bloków mieszkalnych w tej liczbie.
- Docelowo **co najmniej dwa duże łamańce; rozpatrujemy układ z dwoma lub trzema**,
  uzupełniony innymi, pojedynczymi blokami. Budynek 21 z klatką F jest jednym
  z tych łamańców, nie jedyną dużą wstęgą całego osiedla.
- Docelowy duży łamaniec z adresem 21 ma **7 albo 8 rzeczywistych klatek**:
  A–G lub A–H. F pozostaje klatką bohatera, nie nazwą całego budynku ani
  ostatnią możliwą klatką. Osobne wejścia i piony klatek muszą wynikać z modelu,
  nie z samych tabliczek doklejonych do elewacji.
- Zachować jego długi, wielokrotnie załamany charakter i trudną orientację
  opisaną w książce, ale zapewnić logiczne dojścia i dojazdy do wszystkich klatek.
  21F nie jest centralnym punktem ani dominantą kompozycji.
- Pozostałe duże łamańce mają współtworzyć różne wnętrza osiedla, nie być
  kopiami ustawionymi w szeregu. Ich dokładną liczbę klatek ustalamy przy
  rozmieszczeniu; decyzja 7–8 dotyczy obecnie budynku 21.
- To będzie duży fragment mapy. Rozmiar terenu wynika z poprawnych proporcji
  budynków, odległości, zieleni oraz połączonych dróg i chodników. Nie ściskamy
  całości do rozmiaru starej dioramy ani próbki kwartału 143 × 172 m.
- Najpierw zatwierdzamy logiczne rozmieszczenie 2–3 dużych łamańców i innych
  bloków w geografii B3; dopiero potem realizujemy kolejne fragmenty. Rozwijamy
  zatwierdzony szkic w **całościowy plan urbanistyczny 23–24 budynków**, nie
  mnożymy kopii podwórka, żeby dobić do numeru. Plan ma zawierać tabelę adresów,
  obrysy budynków, liczbę i kolejność klatek, dojazdy, dojścia, odległości,
  zróżnicowane wnętrza osiedla i rezerwy usług. Adres bohatera pozostaje zwykłym
  adresem w tym układzie, bez sztucznego podporządkowania mu całej kompozycji.
- **Na razie bez kodowania:** ta decyzja zmienia plan, nie modele, renderer,
  bieżący podgląd ani produkcję. Nie zamyka bramek urządzeń i wydajności.

Kolejne porcje etapu 4:
1. Wspólny opis rozmieszczenia: identyfikator modelu, transformacja w skali 1:1,
   obrys, kotwice wejść oraz rezerwy dojazdu i dojścia. Jedno źródło dla renderu,
   ruchu i kontroli kolizji; bez odziedziczonego mnożnika wysokości starego layoutu.
2. Północ świata pozostaje +Z, łąka na południu (−Z). Studium łąki wymaga jawnego
   obrotu i użycia samego krajobrazu, bez powielania demonstracyjnego bloku.
3. Najpierw jeden złożony kwartał: łamaniec, pojedynczy blok, droga, dojścia,
   sklepik i widok na łąkę. Zachować relacje 21F, pętli i północnej kolejki.
4. Sprawdzić wspólne instancjonowanie między obiektami, nie samo clone(true),
   następnie wydajność i fizyczny telefon. Dopiero później składać resztę osiedla.

- [x] Łamańce, pojedyncze bloki i 21F według zatwierdzonej geografii —27 adresów w podglądzie.
- [x] Wspólne elementy i zróżnicowane wnętrza kwartałów z usługami oraz placem zabaw.
- [ ] Odbiór kompozycji i dostępności całego osiedla.

### 4a. Pierwszy złożony kwartał — 2026-10-31

Zlecenie autora: „no to składaj”. Osobny podgląd `?study=quarter`, bez zmiany
domyślnego miasta, maina i produkcji. To pierwsza porcja etapu 4, nie odbiór mapy.

- Łamaniec pięciokondygnacyjny w skali 1:1, mniejszy blok z wejściami do podwórka,
  zaakceptowany sklepik, dojazd w pętli, parkingi, ławki i grupy zieleni.
- `QuarterLayout.ts`: jedno źródło transformacji, rzeczywistych obrysów,
  kotwic drzwi, sieci dojazdów/dojść i rezerw nasadzeń. Północ +Z, łąka na −Z.
- Wycinek 143 × 172 m. **Nie jest granicą całego nowego osiedla** ani twierdzeniem,
  że już zbudowano mapę większą od poprzedniej dioramy 320 × 320 m.
- Południowy pas traw to przejście krajobrazowe do kompozycji. Pełne studium
  łąki z rosą i bajorkiem pozostaje osobno; nie zastępujemy go tym uproszczeniem.
- Powtarzalne pudełkowe detale architektury scalane między modelami, ze
  zachowaniem transformacji, materiałów, cieni i warstw; szkło pomijane.
  Scalanie małego kwartału nie dowodzi wydajności całego B3.
- Nawierzchnie dzielone na rozłączne fragmenty i łączone materiałami; brak
  konkurujących, współpłaszczyznowych łat na skrzyżowaniach ścieżek.
- Bez pogody, scenek, ruchu pojazdów i AR. Urządzenie fizyczne oraz profilowanie
  pełnej mapy pozostają otwartą bramką przed składaniem całego osiedla.

Odbiór autora: „mega mi się podoba, to jest ten kierunek”. Kwartał zaakceptowany
jako wzorzec stylu i relacji przestrzennych, nie odbiór całego osiedla.
Po nim dopiero kolejne wnętrza osiedla i rozmieszczenie pozostałych miejsc B3;
duże jezioro z parkiem nadal pozostaje niezamkniętym elementem biblioteki.

Kontrole porcji: 160 testów art-lab, typecheck i oba buildy przechodzą; oględziny
1100 × 853 i 390 × 844, pełny/lżejszy obraz, pięć kadrów i ręczny obrót. Jedna
karta/canvas, brak błędów konsoli. Usunięto kolizję chodnika z autem/ścianą sklepu,
pasy trawy odcinające parking od asfaltu i poziomy dekiel powodujący migotanie
gruntu. Testy obejmują pełne szerokości dojść i rzeczywiste trójkąty powierzchni.
Stary test łąki przyspieszono bez zmiany zakresu kontroli ani timeoutu; ograniczono
narzut osobnych matcherów dla każdego wierzchołka. Brak pomiaru fizycznego telefonu
lub GPU — nie oznaczamy tych bramek jako zaliczonych.

## 5. Miejsca charakterystyczne — osobne porcje

Zmiana kolejności zaakceptowana 2026-10-29: najpierw opracowujemy i odbieramy
samodzielne miejsca, tak jak rodzinę bloków. Dopiero potem osadzamy je w geografii
B3. To nie znosi bramki wydajności przed całym osiedlem; samodzielne modele
nie są wdrożeniem pełnej mapy etapu 4.
Kolejność biblioteki: pawilony/plac → przystanek i pętla → przystanek kolejki →
szkoła/boisko → ciepłownia i RTV → jezioro/park. Pozostałe miejsca są planem,
nie zgodą na ich równoczesną implementację.

Odbiór samodzielnych modeli (nie osadzenie na całej mapie):

- [x] Szkoła i boisko.
- [x] Pas usługowy i osiedlowe sklepy, uzupełnione o pawilony z POZ i Ćmę.
- [ ] Duże jezioro i park — bajorko łąki nie zamyka tego punktu.
- [x] Pętla i kolejka.
- [x] RTV i ciepłownia.
- [x] Południowa łąka; ścieżka przyjęta po korekcie migotania.

Każde miejsce najpierw osobno, potem w relacji z otoczeniem; bez zmiany stylu B3.

### 5a. Pawilony i mały plac — pierwsza porcja biblioteki

Podgląd: http://127.0.0.1:4190/art-lab.html?study=services.

- Spożywczy o charakterze zaakceptowanego zielonego sklepiku, bez marki sieci.
- Piekarnia i serwis rowerowy: własne witryny i wyposażenie, nie trzy kopie budki.
- Wspólna skala metrów i człowiek 175 cm; wejścia 2,35 m, użyteczna przestrzeń lokali.
- Wolne piesze przedpole witryn, mały plac z ławkami i zielenią, zaplecze dostaw.
- Model budynków oddzielony od poglądowego otoczenia; kotwice wejść/dojazdu,
  obrysy i strefy wolne do ponownego wykorzystania przy układaniu mapy.
- Odbiór autora z góry, ze średniego dystansu i z poziomu człowieka przed osadzeniem.

Realizacja 2026-10-29: zestaw do podglądu, **czeka na odbiór autora**. Trzy
samodzielne pawilony: spożywczy 5,5 × 4,5 m, piekarnia 5,8 × 5,3 m i serwis
6 × 5,5 m; pokazowe otoczenie 34 × 26 m, cztery drzewa, dwie ławki, trzy sylwetki
skali. Sześć kotwic drzwi, przedpole piesze i 4-metrowy pas dostaw od tyłu.
Funkcja `createServicePavilions()` nie zawiera gruntu ani zieleni, więc zestaw
można osadzić bez kopiowania kafla. Półki/stanowisko nie zwężają podejść do drzwi;
rośliny wykluczone również z ramp. Piekarnia ma zaokrąglone bochenki, serwis rower
o średnicy kół 75 cm ze spodem opon na poziomie podłogi.

Kontrole: 51 testów laboratorium, w tym 8 usług, typecheck i oba buildy przechodzą.
Testy obejmują faktyczne części ścian, otwory witryn, wolne podejścia do obu rodzajów
wejść, obrócone markizy oraz 27 promieni widoczności dolnej krawędzi szyldów.
Oryginalny pakiet miasta pozostaje poza importami tego laboratorium.
Oględziny: plac, poziom człowieka, zaplecze dostaw i rzut z góry, desktop
1507 × 954 oraz viewport 390 × 844. Jeden canvas, brak nakładki błędów,
poziomego przepełnienia i nowych błędów/ostrzeżeń po końcowym przeładowaniu.
Wcześniejszy brak importu podczas równoległego tworzenia pliku został usunięty.
Odbiór fizycznego telefonu i wydajności całego miasta pozostaje otwarty.

Poprawka po zgłoszeniu autora: migotanie chodnika wynikało z nakładających się
nawierzchni placu, bocznego dojścia i dostaw (wspólna wysokość, różne kolory).
`servicePaving()` emituje teraz rozłączne fragmenty o tej samej łącznej powierzchni.
Usunięto również 2 mm nakładki pasów markiz oraz współpłaszczyznowe fragmenty
ścian/progów i podłogi; narożne ściany stykają się zamiast przenikać.
Trzy testy regresji mierzą rozłączność nawierzchni, współpłaszczyznowe ściany
oraz pasy markiz. 54 testy laboratorium i typecheck przechodzą. Autor potwierdził,
że migotanie dotyczyło chodnika i po poprawce zniknęło. Nie zmieniano ustawień
renderowania ani domyślnego miasta.

Poza zakresem: działające zakupy, harmonogram markiz, dostawcy/ruch pojazdów,
pogoda, noc, scenka UFO i zmiana istniejącego sklepu w działającym mieście.
Zielony sklep i jego dotychczasowe scenki pozostają nietknięte; nowy zestaw jest
prototypem do późniejszej integracji, nie automatycznym zamiennikiem zdarzeń.

### 5b. Supermarket z parkingiem — kolejny model do zatwierdzenia

Zlecenie autora: osobny supermarket z estetycznym parkingiem, nadal w stylu B3.
Nie skalujemy małego sklepu razem z drzwiami i wyposażeniem. Przyjmujemy budynek
24 × 14 m: szerokie wejście, witryny, czytelne wnętrze handlowe i osobne zaplecze.
Parking ma dwa rzędy stanowisk, 6,5 m pasa manewrowego, szersze miejsca blisko
wejścia, wydzielone dojście piesze i zielone wyspy. Wjazd i dojazd dostaw dochodzą
do krawędzi pokazowego terenu; nie tworzymy zamkniętego parkingu bez dojazdu.

Budynki i otoczenie są oddzielnymi elementami do późniejszego osadzenia na mapie.
Podgląd docelowy: http://127.0.0.1:4190/art-lab.html?study=supermarket.
Poza zakresem: działający sklep, automatyczne drzwi, ruch samochodów/dostawców,
noc, pogoda i podłączenie scenek. Nie jest to jeszcze zatwierdzenie lokalizacji
supermarketu na mapie B3 ani zwiększenie budżetu produkcyjnego.

Realizacja 2026-10-29: **lokalny model do odbioru autora**. Budynek 336 m² obrysu,
wejście 3 m, drzwi zaplecza 2,5 m; witryny, cztery gondole i dwie kasy. Pokazowy
teren 54 × 54 m: 24 miejsca (22 po 2,6 × 5,2 m i dwa po 3,6 × 5,2 m),
9 statycznych aut, 10 drzew, dojście 2,4 m, zebra i wiata z czterema wózkami.
Pas manewrowy ma 6,5 m i dochodzi do granic terenu; dostawy mają osobny dojazd
od tyłu. To proporcje prototypu, nie certyfikacja przepisów parkingowych.

`createSupermarketBuilding()` eksportuje budynek bez kafla, `createSupermarketStudy()`
dodaje teren do prezentacji. Powtarzalne części, samochody, oznakowanie i elementy
otoczenia są instancjonowane. Granice aut wynikają z rzeczywistych macierzy i geometrii,
nie z deklaracji rozmiaru; obrót stanowisk jest uwzględniany. Opony kończą się na
górze asfaltu. Nawierzchnie są rozłączne, nie nakładają się jak dawny chodnik usług.
Szyld sprawdzony z poziomu oczu; niezależny przegląd wykrył szczeliny nad witrynami
i na skrajach frontu, które zamknięto ramami i słupkami oraz testem promieniowym.

Kontrole: 63 testy laboratorium, w tym 9 supermarketu, typecheck i osobny build
przechodzą; zwykły build miasta nadal ma ten sam entry `index-vUnzvOvy.js`.
Pełna migracja i odbiór urządzeń/wydajności pozostają osobnymi bramkami.
Oględziny wbudowanej przeglądarki: 1280 × 720 oraz 390 × 844, panorama parkingu,
wejście z poziomu człowieka, rzut z góry, ręczny obrót i zaplecze dostaw.
Jeden canvas w podglądzie, brak poziomego przepełnienia, nakładki błędów i błędów
lub ostrzeżeń konsoli. Lokalny serwer podglądu wymagał ponownego uruchomienia;
odbiór wykonano po przywróceniu połączenia w świeżej karcie. Nie testowano
fizycznego telefonu ani działania sklepu jako elementu pełnego miasta.

### 5c. Przystanek, wiata i pętla autobusowa — kolejny zestaw biblioteki

Autor szczególnie zgłasza uwagi do produkcyjnych wiat. Nowy zestaw powstaje
oddzielnie, bez zmiany przystanków i zachowania pasażerów w działającym mieście.
Najpierw odbieramy konstrukcję i przestrzeń użytkową, nie sam kadr pustego dachu.

- Wiata w stylistyce B3: czytelny dach, osłona od wiatru, ławka, słupek i rozkład.
- Dorośli 175 cm czekają pod rzeczywistym obrysem dachu, a nie poza nim.
- Sylwetka siedząca dopasowana do ławki, wolne miejsce na wózek oraz ciąg pieszy.
- Dojścia do obu drzwi autobusu nie prowadzą przez słupki, szybę ani ławkę.
- Autobus odniesienia zachowuje obecną skalę: 8 m długości, 2,3 m szerokości,
  około 2,95 m rzeczywistej wysokości. Nie powiększamy wiaty pod błędną skalę auta.
- Osobny wariant pętli: podłączenie do drogi i sprawdzenie obwiedni całego autobusu
  na zakręcie, nie tylko przejazdu punktu środka.

Podgląd docelowy: http://127.0.0.1:4190/art-lab.html?study=transit.
Przystanek i pętla są dwiema prezentacjami tego samego zestawu; jeden renderer.
Samą wiatę można będzie osadzić bez przenoszenia gruntu sceny poglądowej.
Na tym etapie pasażerowie i autobus są statycznymi odniesieniami. Animowane
czekanie, przyjazd, wymiana pasażerów, rozkłady i włączenie tras do miasta będą
osobną integracją po odbiorze geometrii. Nie deklarujemy zgodności budowlanej.

Wykonano lokalnie: dach 6,8 × 3,2 m, prześwit 2,60 m nad peronem,
cztery stojące osoby i jedna siedząca; siedzisko 45 cm nad peronem.
Wolna zatoka 1,4 × 1,2 m i obejście szerokości 1,6 m. Testy sprawdzają
rzeczywiste obwiednie sylwetek, kontakt z ławką, dojścia do drzwi i obrys autobusu
na 160 pozycjach łuku względem tej samej geometrii drogi, którą rysuje podgląd.
Usunięto również współpłaszczyznowe pasy nadwozia autobusu odniesienia.

Kontrola: 72/72 testy art-lab, typecheck i build produktu przechodzą.
Oględziny 1100 × 853 oraz 390 × 844: oba warianty i kadry działają,
brak poziomego przepełnienia, jeden canvas, brak błędów/ostrzeżeń konsoli
i nakładki błędu. To kontrola rozmiaru ekranu, nie test fizycznego telefonu.
Entry produktu nadal `index-vUnzvOvy.js`; produkcyjne wiaty i ruch nietknięte.
Autor zaakceptował estetykę po korekcie drzwi autobusu i proporcji szyldu
(`0ce169b`). Sylwetki ludzi celowo zostają do wspólnej poprawy na końcu:
proporcje, pozy, ubrania i animacje. Obecnie są odniesieniem skali.
Integracja z mapą pozostaje otwarta.

### 5d. Przystanek kolejki miejskiej — bieżący zakres

Decyzja autora 2026-10-30: następny model biblioteki to kolejka miejska,
peron z pasażerami i mała kasa biletowa. Zachowujemy styl B3, jeden przystanek
Osiedla Słonecznego i możliwość dalszego przedłużenia torów między dzielnicami.
Model nie ustala nowej geografii całej mapy.

- Jeden boczny peron, zadaszenie, ławki, rozkład i oznaczenie stacji.
- Dwuczłonowa kolejka jako statyczny wzorzec transportu, nie dalekobieżny pociąg.
- Kasa od strony osiedla: wejście dla obsługi, okienko i miejsce dla kupującego.
- Dojście od strony osiedla i rampa, bez prowadzenia pieszych przez tor.
- Drzwi zgodne z poziomem peronu; koła, wózki i drzwi bez wzajemnych kolizji.
- Ludzie stoją/siedzą na właściwej powierzchni; przejście wzdłuż peronu wolne.
- Roślinność poza dojściami, rampą i torowiskiem; brak nakładających się płaszczyzn.

Podgląd: http://127.0.0.1:4190/art-lab.html?study=rail.
Nie podłączamy jeszcze ruchu, wymiany pasażerów, sprzedaży biletów ani produkcji.
Odbiór wizualny, kontrola geometrii i docelowa integracja to osobne kroki.

Wykonany model: teren pokazowy 56 × 26 m, peron 48 × 7 m na wysokości 75 cm,
zadaszenie około 29 m. Dwa człony po 15,5 m, cztery wejścia od strony peronu,
odstęp progu od krawędzi 10 cm; koła na szynach, pantografy i prosta sieć trakcyjna.
Na peronie pięć osób stojących i dwie siedzące; przy kasie klient i kasjer.
Pasażer przy dolnym podejściu stoi na płaskim placu, nie przecina pochylni.
Kasa 6 × 4 m ma rzeczywisty otwór okienny i przeszklone okienko.
Rampa 2,4 × 9 m łączy plac z peronem; poręcze pozostają poza wolnym przejściem.
To proporcje studium, nie projekt budowlany ani certyfikacja dostępności.

Kadry: Stacja / Peron / Kasa / Tory / Z góry. Obejrzano 1100 × 853 i 390 × 844;
jeden canvas, brak poziomego przepełnienia, nakładki błędu i błędów konsoli.
Emulacja rozmiaru nie jest dowodem działania na fizycznym telefonie ani
wydajności pełnego osiedla. Autor odbiera wygląd przed osadzaniem na mapie.

Kontrola końcowa: 82/82 testy laboratorium (9 kolejki), typecheck i oba buildy
przechodzą. Testy mierzą rzeczywiste obwiednie pasażerów, kół i szyn; sprawdzają
drzwi, podłogi wagonów, ławki, przejście między członami i wolne dojścia.
Powierzchnia rampy trafiana promieniem w 63 punktach, z poprawną stroną geometrii
i ciągłością podestów. Usunięto 14 współpłaszczyznowych styków różnych materiałów;
regresja nie obejmuje niewidocznych spodów w gruncie ani złączy tego samego materiału.
Entry produktu pozostaje `index-vUnzvOvy.js`; model nie wchodzi do zwykłego buildu.
Osobny pakiet laboratorium nadal zgłasza ostrzeżenie wielkości >500 kB,
bez podnoszenia limitów i bez przypisywania mu dowodu wydajności produkcyjnej.

### 5e. Duża szkoła — bieżący zakres

Decyzja autora 2026-10-30: duża szkoła z dwoma piętrami; przyjęto parter i dwa
piętra, czyli trzy kondygnacje. Kontynuujemy bibliotekę miejsc przed geografią
całego B3. Niższa sala gimnastyczna i boisko uzupełniają funkcję szkoły.
Podgląd: http://127.0.0.1:4190/art-lab.html?study=school.

- Czytelny budynek szkolny, rytm sal na trzech poziomach i opracowane elewacje.
- Wejście główne z dojściem, daszkiem, szyldem i ludźmi pokazującymi skalę.
- Sala gimnastyczna połączona ze szkołą, osobne wejście od boiska.
- Korekta autora w trakcie odbioru: sala odsunięta od głównego skrzydła
  i połączona niższym, przeszklonym łącznikiem. Okna szkoły nie mogą być
  zasłonięte przez łącznik ani wpadać w wewnętrzne załamanie skrzydeł;
  ponad niższym dachem pozostają dopuszczone.
- Boisko z liniami, wyposażeniem i logiczną furtką, nie zamknięte ogrodzenie
  wymagające przechodzenia przez siatkę.
- Ławki, stojaki rowerowe i zieleń poza drogami pieszymi oraz strefami gry.
- Ludzie nadal są statycznymi wzorcami skali; ich nowy wygląd jest osobnym etapem.

To osobny model do odbioru autora, nie szkoła już osadzona w docelowej geografii.
Bez ruchu dzieci, dzwonków, wnętrz wszystkich sal i przebudowy produkcji.
Kolejka została zaakceptowana; ślady użytkowania całego świata zostają do wspólnej
warstwy wykończenia później, bez celowego brudzenia każdego nowego modelu.

Wykonano: skrzydło główne 40 × 12 m i boczne 12 × 16 m, wysokość 10,8 m;
trzy kondygnacje co 3,6 m. Sala 20 × 14 m, wysokość 6,5 m; łącznik 5 × 6 m
niższy od sali. Boisko 28 × 18 m z bramkami, koszami i ogrodzeniem z wejściem.
Teren pokazowy 84 × 64 m, bez przesądzania położenia na mapie. Dojścia,
utwardzone miejsca ławek i stojaków oraz zieleń mają wspólne wykluczenia.

91/91 testów laboratorium (9 szkoły), typecheck i oba buildy przechodzą.
Testy sprawdzają rzeczywiste bryły i przeszkody: brak okien wewnątrz drugiego
skrzydła/łącznika, połączenie budynków, skalę wejść, sieć dojść, wyposażenie,
kontakt stóp z nawierzchnią, bramę i pole gry oraz współpłaszczyznowe styki
różnych materiałów. Nie obejmują niewidocznych spodów w gruncie i złączy tego
samego materiału. Obejrzano widoki Szkoła/Wejście/Boisko/Łącznik/Z góry,
1507 × 954 i 390 × 844. Jeden renderer, brak przepełnienia i błędów aplikacji.
Pakiet produktu pozostaje `index-vUnzvOvy.js`; niezależny pakiet laboratorium
nadal ma ostrzeżenie >500 kB. Telefon fizyczny, pełna mapa i odbiór autora otwarte.

### 5f. Wieża RTV — symbol Miasta

Decyzja autora 2026-10-30: najpierw wieża, przed ciepłownią. Inspiracje:
poznańskie wieże RTV i berlińska Fernsehturm; cel to ładna, symboliczna dominanta,
nie wierna rekonstrukcja konkretnego obiektu. Proponowany model własny B3:
smukły betonowy trzon, obła fasetowana głowica z pasem szkła, iglica i oszczędnie
rozmieszczone anteny. Ciepła paleta wspólna z osiedlem, nie fotorealny srebrny model.

Korekta autora podczas podglądu: wieża jest starsza od osiedla. Powstała jeszcze
na otwartym terenie, a zabudowa z końca lat 70./początku 80. otoczyła ją później.
Język obiektu: europejska infrastruktura nadawcza XX wieku, roboczo lata 60.–70.,
nie nowa atrakcja turystyczna. Matowy beton, stalowe pomosty i anteny,
techniczne zaplecze, bez szyldu. Głowica pozostaje
elementem sylwetki; nie deklarujemy w niej restauracji ani tarasu dla zwiedzających.
Kolejność urbanistyczna i wiek są założeniem fikcyjnego Miasta, nie datowaniem
rzeczywistej wieży. Nie dodajemy futurystycznych LED-ów ani losowych zniszczeń.

Punkt odniesienia sylwetki: [oficjalny opis berlińskiej wieży](https://www.berlin.de/en/attractions-and-sights/3560707-3104052-berlin-tv-tower.en.html).
Nie przypisujemy modelowi rzeczywistych wymiarów, programu ani historii zabytku.

Osobny podgląd: http://127.0.0.1:4190/art-lab.html?study=tower.
Wejście i ludzie przy podstawie pokazują skalę; zaplecze techniczne i dojazd
mają sens przestrzenny. Bez lokowania w zatwierdzonej geografii, ruchu windy,
wnętrza restauracji ani nowego trybu pogodowego/Cyberpunk. Lampki przeszkodowe
mogą być geometrią emisyjną bez dokładania kosztownych świateł punktowych.

Wykonano model około 66 m (66,2 m do szczytu lampki), trzon do 44 m,
głowicę z oddzielnymi powierzchniami dolną, szklaną i górną. Dolna część anteny
to stalowa kratownica 52–60 m, wyżej trzy pasowane sekcje do 66 m i odsłonięta
lampka. Lokalne materiały betonu, szkła i stali nie zmieniają palety innych modeli.
Teren pokazowy 48 × 40 m: piesze dojście, ławki, pawilon, brama i dojazd obsługi.
Nie oznacza to udostępnienia głowicy turystom ani wyboru docelowego miejsca w B3.

Kontrole: 99/99 testów laboratorium (8 wieży), typecheck i oba buildy przechodzą.
Testy obejmują rzeczywistą widoczność pasa szkła promieniami, ciągłość trzonu,
głowicy, kratownicy i anteny, odsłonięcie lampki z góry i z boku, skalę wejść,
drożność dojść/bramy, kontakt stóp z nawierzchnią i poprawność geometrii.
Obejrzano panoramę, podstawę, głowicę i zaplecze przy 1507 × 954 oraz 390 × 844;
jeden canvas, brak błędów konsoli, nakładki błędów i poziomego przepełnienia.
Po restarcie aplikacji uruchomiono ponownie lokalny serwer; podgląd działa.
Pakiet produktu nadal `index-vUnzvOvy.js`; laboratorium nadal zgłasza ostrzeżenie
>500 kB. Bez zmian limitów, produkcji i domyślnego świata. Odbiór autora,
fizyczny telefon i wydajność całej mapy pozostają otwarte.

### 5g. Duża ciepłownia — bieżący zakres

Decyzja autora: najpierw ciepłownia, potem sklep nocny. Ciepłownia ma być dużym
obiektem z ogrodzeniem i parkingiem, nie niewielkim pawilonem z kominem.
Styl infrastruktury przemysłowej osiedla lat 70.–80., spójny z B3:
hala kotłowni, niższe zaplecze, wysoki komin, instalacje i plac techniczny.
Bez dekoracyjnego szyldu na każdym budynku. Osobny podgląd przed osadzeniem na mapie:
http://127.0.0.1:4190/art-lab.html?study=heating.

- Ogrodzony teren, szeroka brama pojazdów i niezależne przejście piesze.
- Parking w skali samochodów, oznaczone stanowiska, pas manewrowy i dojazd.
- Wejścia i bramy hali dostępne bez przechodzenia przez sprzęt lub samochody.
- Rurociągi i osprzęt jako czytelne elementy przemysłowej funkcji.
- Zieleń na obrzeżach, nie w torze bramy ani pośrodku instalacji.
- Ewentualny delikatny dym to demonstracja modelu, nie integracja pogody osiedla.

Nie rozpoczynamy równocześnie sklepu nocnego ani pełnej migracji mapy.

Wykonano model: teren 84 × 70 m, hala 34 × 20 m o wysokości 13 m,
niższe zaplecze 20 × 10 m i komin 46 m. Ogrodzenie ma oddzielną bramę
pojazdów 8 m oraz furtkę 2,4 m. Parking obejmuje 12 stanowisk 2,6 × 5,2 m,
6 m pasa manewrowego i sześć samochodów. Instalacje obejmują dwa zbiorniki,
pompy, rurociągi i połączenie hali z kominem. Bez szyldów i nowych świateł.
Trzy sylwetki pokazują skalę; drzewa pozostają na obrzeżu zakładu.
Delikatny dym korzysta ze stałej puli 18 instancji, z demonstracyjnym dryfem;
nie jest jeszcze sterowany pogodą ani rzeczywistym wiatrem.

Kontrola 2026-10-30: 108/108 testów biblioteki art-lab (16 plików),
typecheck, osobny build oraz zwykły build produktu przechodzą. Wejście produktu
pozostaje `index-vUnzvOvy.js`; model nie został podłączony do miasta.
W przeglądarce sprawdzono panoramę, wejście, instalacje i parking oraz układ
390 × 844 bez przewijania poziomego; jedna karta, jeden canvas, bez ostrzeżeń
i błędów konsoli w tej sesji. To nie jest pomiar wydajności całego osiedla ani
odbiór na fizycznym telefonie. Odbiór wizualny autora pozostaje otwarty.

Korekta po uwagach autora: poprzedni model miał urwaną rurę przy zbiorniku,
podpory obok trasy, nieosiowe połączenie jednej pompy i niepodłączoną trzecią.
Wspólne `heatingPipeRoutes()` steruje teraz geometrią przewodów; rozgałęzienie
łączy halę z oboma zbiornikami, a kolektor łączy wszystkie trzy pompy.
Podpory dotykają spodów rur i stoją na właściwej wysokości placu/płyty.
Odbojnice otrzymały mocniejszy przekrój, pas i płyty kotwiące; nie były zawieszone,
ale poprzedni wygląd sugerował przypadkowe patyczki. Dodano trzy regresje:
rzeczywiste końce renderowanych rur i ciągłość sieci, kontakt podpór oraz
osadzenie odbojnic. Kontrola podglądu: kadr Instalacje, brak błędów konsoli.
Po korekcie: 111/111 testów art-lab, typecheck i osobny build przechodzą.

### 5h. Ćma — osiedlowy sklep z nocnym charakterem

Decyzja autora: własna nazwa i logo zamiast szyldu „sklep nocny”; asortyment
to alkohol (w tym wódka), papierosy i przekąski. Robocza identyfikacja: **ĆMA**,
znak ćmy i ciepła witryna. Bez marek prawdziwych sklepów lub produktów.
Osobny podgląd `art-lab.html?study=night-shop`, nie zmiana istniejącego
spożywczego, jego godzin otwarcia ani scenki UFO.

- Kameralny pawilon w zatwierdzonym stylu B3, nie budka wielkości drzwi.
- Rzeczywiste otwory drzwi i witryn, lada ze sprzedawcą, butelki na półkach,
  papierosy za ladą, osobny regał przekąsek; dostępne przejście klienta i obsługi.
- Czytelny szyld i własny znak, daszek poniżej szyldu bez przycinania liter.
- Chodnik doprowadzony do drzwi, dostawy od zaplecza, zieleń poza dojściami.
- Dzień/noc jako ręczne oświetlenie podglądu, nie nowy zegar ani system pogody.
- Odbiór skali, witryny i wyposażenia przed osadzeniem na dużej mapie.

Wykonano pawilon 8 × 6 m, ściany 3,5 m, drzwi 1,2 × 2,4 m, teren podglądu
22 × 18 m. Znak ćmy jest geometrią, napis i kategorie asortymentu teksturą
o naturalnych proporcjach. Szyld ma ok. 5,9 cm prześwitu nad daszkiem.
Półki z butelkami, papierosy za ladą i przekąski są geometrią, nie obrazkiem
wnętrza. Klient i sprzedawca mają skalę 175 cm. Poprawiono metrowy korytarz
dostaw przy lodówce i tylnych drzwiach. Noc korzysta z lokalnych materiałów
i jednego światła bez cieni; nie jest integracją cyklu dobowego produktu.

Osiem testów modelu obejmuje otwory w ścianach, prześwity, asortyment na półkach,
przejście, stopy ludzi, roślinność i izolację nocnych materiałów.
W IAB sprawdzono panoramę, witrynę, ladę, dostawy i dzień/noc oraz układ
390 × 844 bez przewijania poziomego i nakładania sterowania. Jedna istniejąca
karta, jeden renderer, bez błędów konsoli. Fizyczny telefon i pełna mapa nadal
poza tym odbiorem. Żadnych zmian w produkcyjnym spożywczym lub scenkach UFO.
Kontrola końcowa: 119/119 testów art-lab (17 plików), typecheck i oba buildy
przechodzą. Produkcyjne wejście nadal `index-vUnzvOvy.js`; ostrzeżenie o dużej
paczce osobnego laboratorium pozostaje jawne, limitów produktu nie zmieniano.

### 5i. Przychodnia POZ i zespół pawilonów osiedlowych

Autor rozszerzył pojedynczą przychodnię do wspólnego zespołu usługowego.
Odniesienie: cztery przekazane fotografie pawilonów osiedlowych — płaskie dachy,
poziome pasy witryn, piętrowy akcent, zewnętrzne schody i galeria/podcień.
Przenosimy architekturę, nie ruinę, graffiti ani fotograficzny realizm;
zatwierdzona estetyka B3 i jej skala pozostają bez zmian. To interpretacja
typologii, nie kopia konkretnego budynku ani nowa geografia osiedla.

Zakres jednego modelu `art-lab.html?study=pavilion`:

- Przychodnia POZ na parterze, dojście bez schodów, rejestracja/poczekalnia
  i osłonięcie prywatności zamiast witryny eksponującej gabinety.
- Klub osiedlowy na piętrze wyższego skrzydła, połączony rzeczywistymi schodami
  i galerią z balustradami. Nie dekoracyjne schody prowadzące w pełną ścianę.
- W niższym skrzydle: apteka, warzywniak, kiosk, artykuły z Niemiec,
  bar mleczny i zabawki. Rozpoznawalna funkcja, nie osiem identycznych szyldów.
- Wspólna architektura, plac i podcień; osobne wejścia i zaplecze dostaw.
- Szyldy informacyjne i detale wyposażenia w naturalnej skali, bez marek sieci.
- Osobny odbiór przed osadzeniem na mapie. Bez symulacji opieki medycznej,
  działalności sklepów, przebudowy transportu lub zmian produkcyjnych.

Model nie jest projektem budowlanym ani deklaracją zgodności z przepisami
przychodni/dostępności. Sprawdzamy logiczne połączenia i geometrię dioramy.

Wykonano jeden zespół o szerokości 46,4 m: skrzydło POZ/klubu 14 × 11 m,
niższy ciąg sześciu lokali 32,4 × 8 m. Poziom klubu 3,72 m; 20 stopni
po 18 cm prowadzi na podpartą galerię, której balustrada pozostawia otwarte
wyjście ze schodów. Przedpole i wejścia parteru mają wspólny poziom 12 cm,
bez osobnego podestu ze schodkiem przy POZ. Podgląd na terenie 64 × 40 m.

Detale funkcji: rejestracja, krzesła poczekalni i częściowo matowe szklenie POZ;
krzyż i opakowania apteki; owoce w skrzynkach; prasa kiosku; butelki chemii;
stoliki i krzesła baru mlecznego; zabawki z misiem; stoły i tablica klubu.
Wnętrza są poglądowe, nie kompletnymi układami pomieszczeń.

Kontrola 2026-10-30: 126/126 testów art-lab (18 plików), w tym siedem modelu,
typecheck i oba buildy przechodzą. Naprawiono szczelinę 20 cm między dachami,
balustradę zamykającą dojście ze schodów, kontakt słupków z pochyłą poręczą
oraz deklarowaną szerokość dojścia do tylnych drzwi POZ. Kamery skorygowano
po oględzinach, aby nie zasłaniały sklepów drzewem ani szyldu POZ kolumną.
W IAB sprawdzono panoramę, przychodnię, sklepy i klub, plus 390 × 844;
jedna karta i canvas, bez błędów konsoli. Bez fizycznego telefonu, pomiaru
wydajności całego osiedla i wdrożenia. Wejście produktu nadal `index-vUnzvOvy.js`.

Po odbiorze autor wskazał nieosłoniętą tylną krawędź galerii wystającą poza
obrys ściany. Dodano powrót poręczy do budynku i sześć słupków (`29f15ef`),
pozostawiając wolne wejście ze schodów. Ósmy test pawilonu sprawdza pokrycie
wszystkich odsłoniętych krawędzi, nie tylko przodu i wejścia ze schodów.
Sprawdzone w renderze od tyłu, w zbliżeniu odpowiadającym zdjęciu autora.

### 5j. Południowa łąka — krople rosy i otwarta przestrzeń

Pawilony przyjęte przez autora; zróżnicowanie kolorów i absurd osiedlowych
przeróbek świadomie odłożone. Następna decyzja: duża łąka na końcu osiedla,
robiąca wrażenie nieskończonej, z mieniącymi się kroplami rosy. Dopuszczone
niewielkie bajorko. Okna bloku mają wychodzić na łąkę.

Osobny podgląd `art-lab.html?study=meadow`; nie zmienia geografii całej mapy.

- Łąka rozciąga się na południe, budynek przy północnej krawędzi. Korekta autora:
  to **tyły bloków** — spokojniejsze tylne elewacje i okna wychodzą na łąkę,
  główne wejścia są po stronie osiedla. Dojście obchodzi budynek, nie przenika go.
  Blok stanowi
  odniesienie skali i punkt widokowy, nie główny bohater kompozycji ani wyróżnione 21F.
- Niska, niejednorodna roślinność, delikatna rzeźba, kępy i otwarta dal.
  Bez ściany lasu zamykającej widok i bez twardego końca kwadratowej płytki.
- Gęstszy bliski plan i lekka kontynuacja w oddali; mgiełka łączy teren z horyzontem.
- Rosa korzysta ze światła i kąta patrzenia, nie losowego migania białych pikseli.
- Niewielkie nieregularne bajorko, osadzone w obniżeniu z logicznym brzegiem.
- Wspólna skala B3, aktualny model bloku i rzeczywista kotwica okna dla kadru
  „Z okna”. To punkt widokowy przy szybie, nie symulacja wnętrza mieszkania.
- Deterministyczne rozmieszczenie i stałe pule instancji; animacja nie tworzy
  nowych kęp/kropel co klatkę. Szczegół nie narasta bez końca wraz z odległością.

Nie uruchamiamy teraz scenek UFO/krowy, nowej pogody, zegara ani AR. Zachowanie
istniejących scenek podczas późniejszego składania mapy pozostaje wymaganiem.

Wykonano szczegółowy teren 220 × 255 m i lekką kontynuację w oddali, niewielkie
bajorko ok. 18 × 11 m z nieregularnym brzegiem, zagłębieniem i rzeczywistym
otworem terenu. Poranna mgiełka i delikatny gradient nieba zacierają daleki koniec.
Blok obrócono zgodnie z korektą autora: tylne okna ku łące, wejścia ku osiedlu;
rzeczywiste dojście prowadzi wokół narożnika. To fragment relacji przestrzennej,
nie zmiana zatwierdzonej geografii 21F ani pełne osadzenie osiedla.

Stałe pule 12 500 kęp i 680 kropli, seed 203071. Po oględzinach zastąpiono
szerokie trójkąty cienkimi, zakrzywionymi liśćmi i zmniejszono krople do
promienia 2,5–5,5 mm. Kadr „Rosa” wybiera rzeczywistą kroplę; „Z okna” jest
zakotwiczony przy rzeczywistym tylnym oknie. Nie stosujemy losowego migania
ani nieskończonej geometrii — nieskończoność jest wrażeniem w standardowych kadrach.

Siedem testów łąki obejmuje seed, kontakt instancji z rzeczywistą siatką,
kontakt kropli z liśćmi, otwór bajorka, orientację tylnej elewacji, ścieżkę poza
bryłą, tanie otoczenie i stałość geometrii podczas animacji. Zagęszczono teren
z 8 do 2 m, bo pierwsza siatka dawała do 4,84 cm odchylenia korzeni od gruntu;
próbkowany błąd pozostaje poniżej 1,2 cm. Kontrola: 134/134 testy art-lab,
typecheck i oba buildy przechodzą. Produkcyjne wejście nadal `index-vUnzvOvy.js`.
Bez merge'a, pushu, publikacji i deklaracji wydajności pełnego osiedla.
Oględziny końcowe IAB: panorama, makro rosy, bajorko i tylne okno;
sprawdzono również 390 × 844 (brak przepełnienia poziomego), jedną kartę/canvas
i brak błędów konsoli. Kadry są punktami widokowymi, nie spacerem z kolizjami.

Korekta migającej ścieżki: usunięto osobną wstążkę znajdującą się 8 mm nad
analitycznym gruntem, która przecinała rzeczywistą triangulację. Kolor wydeptanej
ziemi jest teraz częścią tej samej siatki, z wygaszeniem krawędzi i końca.
Lokalne zagęszczenie do 0,4 m poprawia czytelność koloru, zachowując interpolowaną
wysokość istniejących trójkątów, aby nie tworzyć szczelin przy rzadszym sąsiedzie.
Bez polygonOffset, podnoszenia ścieżki i zmian kamery. Ósmy test łąki sprawdza
brak nakładki, faktyczne kolory gruntu na odcinku i zakręcie oraz wygaszenie.
Po korekcie: 8/8 testów łąki, typecheck, osobny build i diff check przechodzą;
podgląd IAB bez błędów konsoli. Bez zmian produktu i publikacji.

## 6. Życie miasta i końcowy odbiór

**Makieta U4 zaakceptowana przez autora2026-11-04. Następny etap: nowi mieszkańcy,
odświeżone ptaki i zachowanie pełnego istniejącego środowiska.** Szczegółowy zakres:
[Żywe Słoneczne](2026-11-04-sloneczne-living-world.md).

- [ ] Stopniowe podłączanie istniejących mieszkańców i transportu.
- [ ] Pogoda, noc, motywy, scenki i stabilne checkpointy.
- [ ] Sprawdzenie dotychczasowych atrakcji na nowej geometrii i mapie.
- [ ] Pełny uzgodniony odbiór funkcjonalny, wizualny, urządzeń i wydajności.
- [ ] Dopiero osobna zgoda autora na main, push i wdrożenie sprawdzonej wersji.

## Bieżący następny krok

### Domknięcie kompozycji całego osiedla — 2026-11-04

Autor zlecił dokończenie osiedla. Zakres tej porcji: **pełna makieta U4 w art-lab**,
nie automatyczna migracja produkcyjnej symulacji. Wszystkie27 adresów, szkoła,
pawilony POZ, wewnętrzny sklepik, market/pętla, RTV i ciepłownia pozostają.
Dołożono Ćmę przy24 (świat133,29, front ku kolektorowi), spożywczy przy pawilonach
(120,138), parking strzeżony42×36m z32 stanowiskami i24 autami, stację jednej
kolejki miejskiej z kasą i peronem, pełny korytarz torowy oraz główny przystanek P0.
Pętla pozostaje na skraju głównej drogi, bez autobusów wewnątrz osiedla.

Pełna granica U4: lokalnieX[-80,610],Z[-150,310] (świat[-260,430]×[-240,220]).
Jezioro w południowej łące w świecie(177,-183), promienie38×31m; małe bajorko
(-85,-170) zachowane. Jeden właściciel gruntu z zagłębieniami pod wodą, trawa
instancjonowana, rosa, drzewa, statyczny wędkarz i pasąca się krowa. Bez osobnego
pełnego terenu pod wodą. Nowe widoki: Ćma/Kolejka/Parking/Jezioro.

Zgłoszony zdublowany środkowy chodnik: pozostaje promenadaZ133, usunięty równoległy
pasZ136,1;3 krótkie dojścia do tyłów parkingów. Zachodni dojazd omija bryłę8.
Analogiczna duplikacja przy19/20 usunięta: ciągZ59 i2 krótkie dojścia do zatok
zamiast osobnego równoległego pasaZ53,9; dojście z przejścia wydłużone doZ59.
Test placu zabaw korzysta teraz z jednej sceny zamiast trzykrotnej budowy tego
samego osiedla w jednym teście; asercje i limit5s zachowane.

Zgłoszone podczas oględzin: Ćma miała drugą pełną miedzianą płytę dachu4cm nad
pierwszą oraz blisko umieszczony szyld. Miedziane wykończenie należy teraz do
dachu, obróbka jest tylko obrzeżem; szyld i emblemat mają lokalny porządek
głębokości jak dekoracja elewacji. Jezioro: stara warstwa trawy osiedla dostała
tę samą rezerwę wodną co nowa łąka — nie rysuje już źdźbeł ponad wodą.
Dalsza kontrola ujawniła niezależny shadow acne: nie tylko dachu Ćmy, lecz
odbioru cienia na płaskich powierzchniach dużego osiedla. Dawne stałe ustawienia
małej próbki nie odpowiadały zasięgowi obecnej mapy. W podglądzie Słonecznego
offset głębokości wynosi stałe2mm w przestrzeni świata, normalBias jest połową
rozmiaru teksela cienia, a promieńPCF1 zamiast3 nie pobiera próbek przez cienkie
dachy z obszaru kilku metrów. Aktualizacja również po zmianieHigh/Low; bez
zwiększania2048/1024, bez wyłączania cieni dachów lub globalnego depthTest.
W oględzinach dach stał się gładki, zachowując cień sąsiednich budynków.

Końcowy test panoramy ujawnił także utratę precyzji głębi przy stałymnear0,5
i bardzo dużej odległości. Kamera podglądu Słonecznego dopasowuje teraznear
do odległości orbitalnej:0,5m dla zbliżeń, do8m dla pełnego oddalenia; far4000
bez zmian. Dzięki temu zanurzony grunt nie przebija już tafli jeziora w panoramie.
Bez zmiany kamer produktu ani innych studiów. Test precyzji obejmuje3200m.

Weryfikacja końcowa: pełny przebieg264/264 w33 plikach, po ostatniej korekcie
kamery/cieni dodatkowo4/4 testy celowane, typecheck, build i diff-check OK.
Paczka podglądu877,05kB/gzip241,11kB, znane ostrzeżenie>500kB jawne.
IAB700×954 i390×844: panorama, Ćma, peron/kasa, parking32 stanowiska, jezioro;
zoom bliżej/dalej, High/Low, brak overflow i błędów konsoli, jedna karta/canvas.
W końcowej panoramie jezioro jest jednolite, dach Ćmy bez wcześniejszych pasów.
Pozostaje odbiór autora, fizyczne urządzenia i zapas wydajności — nie zmierzonoFPS.

Pozostaje osobny etap6: uruchomienie transportu i mieszkańców, cykl czasu/pogoda,
motywy oraz istniejące scenki UFO/portale/checkpointy na nowej mapie, pełny pomiar
wydajności i urządzeń. AR nadal zamrożone. Brak zgody na merge/push/deploy.

### Osadzenie ciepłowni i RTV — 2026-11-04

Po akceptacji frontu supermarketu składamy przygotowane wcześniej modele
ciepłowni i wieży, bez zmiany ich estetyki ani skali. Ciepłownia trafia na skraj
wschodni na wysokości pętli, z pełnym ogrodzeniem, parkingiem i odrębnymi
wejściami pieszym oraz technicznym. RTV zajmuje środek wschodniej wolnej części;
powstaje połączony z osiedlem skwer z drzewami i ławkami. Rezerwa pod parking
strzeżony pozostaje wolna — jego wykonanie jest kolejną, osobną porcją.

Wschodnia granica podglądu i Słoneczna wydłużają się do granicy U4 (świat X430),
nie przesuwamy przyjętych 27 bloków, supermarketu ani pętli. Jedna wspólna
warstwa nawierzchni, bez doklejania osobnych podstaw makiet. Kontrola obejmuje
rzeczywiste bramy i drzwi, ciągłość nawierzchni, roślinność, wysokości i widoki
obu obiektów na High/Low. Wyniki odbioru dopisujemy po wykonaniu, nie z góry.

Wykonane lokalnie: ciepłownia z12 stanowiskami i6 autami,66,2m wieża bez szyldu,
13 drzew i4 nowe ławki skweru (plus2 z modelu wieży),6 statycznych postaci.
Dojście ciepłowni po południowej stronie Słonecznej z2 przejściami, dojazdy
trafiają w rzeczywiste bramy, RTV połączone pieszo z dojściem przy bloku26.
W przeglądzie zamknięto przerwane dojścia ławek, unoszące się nogi, niewidoczne
drzewa, próg biura i nakładający się chodnik/fundament wieży.

Odbiór techniczny:255/255 testów art-lab w32 plikach (przebieg kolejny, jeden
worker), typecheck, build i diff-check przechodzą. Pierwszy równoległy przebieg
ujawnił zbyt szeroki historyczny selektor drzew (łapał teraz RTV), poprawiony
na dokładne4 pozycje; dwa testy przekroczyły5s przy równoległym buildzie.
Nie zwiększano limitów. Testy nowych modułów poprawione pod istniejący target
TypeScript (indeksowanie zamiastArray.at). IAB642×954 i390×844: nowe przyciski,
High/Low, obrót, panorama, jeden canvas, brak overflow/nakładki/błędów konsoli.
12 przycisków w siatce4×3 do1100px; przywrócony zwykły rozmiar okna.
Paczka podglądu861,82kB/gzip235,98kB; istniejące ostrzeżenie>500kB pozostaje.
Nie mierzono zapasuFPS ani fizycznych telefonów. Bez commitów i publikacji.

**Następna osobna porcja po odbiorze autora: parking strzeżony w zachowanej
rezerwie przy dojeździe RTV, potem osadzenie sklepu „Ćma”.**

Poprawka po zgłoszeniu migotania podczas zoomu (2026-11-04): ciepłownia miała
pełne płytki ram7mm za szybami i stalową ścianę świetlika2cm za szkłem;
zaplecze RTV analogiczną płytkę3mm za taflą. Zastąpione otwartymi ramami,
szyby ciepłowni rozdzielone między szprosami, świetlik bez pełnej ściany za szkłem.
Korona RTV ma32 osobne pola szkła, kończące się przed szprosami i obręczami.
Tylko drobne szprosy korony nie rzucają już nierozdzielalnego w skali osiedla
cienia; cienie pełnej wieży i dachów zachowane. Bez globalnej zmiany kamery,
materiałów ani depth/bias.32/32 testów celowanych (ciepłownia, RTV, integracja),
typecheck/build/diff-check OK. IAB642×954 i390×844, zoom bliżej/dalej,
High/Low i obrót, bez błędów konsoli. Oględziny nie są dowodem usunięcia każdego
możliwego subpikselowego migotania przy dowolnej odległości/urządzeniu;
poprawka zamyka wskazane konkurujące powierzchnie. Do ponownego odbioru autora.

### Korekta frontu supermarketu — 2026-11-04

Autor zmienił orientację samego budynku, nie całego parkingu. Sklep patrzy
wejściem i szyldem na Słoneczną; osobna poza lokalna(368,233,0), środek bryły
4m na zachód od poprzedniego. Zachowany3m przesmyk obok parkingu i2m chodnik.
24 stanowiska, auta, wózki, drzewa i pętla na dotychczasowych miejscach.
Nowe dojście od ulicy, połączenie boczne z parkingiem i tylne zaplecze dostaw;
usunięte stare płyty zaplecza i fragmenty chodnika przecinające obróconą bryłę.
Nie powiększano parkingu w tej porcji. Dokładne współrzędne w nowszej korekcie
specyfikacji U4; wcześniejsza poza z JSON jest bazą zachowanego parkingu.

245/245 testów art-lab, typecheck, build i diff-check przechodzą. Przy aktywnym
rendererze dwa wcześniejsze testy przekroczyły5s; końcowy przebieg po zwolnieniu
renderowania przeszedł bez zmiany limitów. IAB642×954 i390×844, High/Low,
wejście skierowane do głównej ulicy, jeden canvas i bez błędów konsoli.
Panel podglądu przechodzi na dwa rzędy do900px, aby nie ucinać przycisków
w wąskim oknie aplikacji. Paczka podglądu857,05kB, znane ostrzeżenie>500kB
pozostaje. Bez pomiaru fizycznego telefonu/FPS, merge'a, pushu i publikacji.

Łąka, ścieżka, kierunek łamańców i pierwszy złożony kwartał przyjęte.
**U2 zatwierdzone 2026-11-02: „jest super zatwierdzam”.**
Nowsza decyzja transportowa autora: **bez autobusów między blokami**.
Obowiązuje [poprawka U3](../specs/2026-11-02-sloneczne-transport-u3.md): pętla
na uboczu Słonecznej, P0/PT zamiast P1/P2/P3 wewnątrz, dojazdy samochodów
zachowane. Najnowsza korekta: **supermarket i pętla za nim na wspólnym placu,
ciepłownia dalej na zewnętrznym skraju na wysokości pętli**. Pozostały układ
przyjęty. Wspólny plac wymaga rozdzielenia ruchu autobusów, parkingu, dostaw
i pieszych; ciepłownia zachowuje osobny dojazd techniczny i pełną działkę.
Dokładny rzut korekty: [U4 — wspólny plac](../specs/2026-11-02-sloneczne-plac-u4.md).
Wjazd klientów rozdzielony od chodnika; dostawy i ciepłownia mają osobne dojazdy.
U4 przyjęte przez autora jako finalny układ osiedla; nie jest jeszcze pełną sceną 3D.
Kolejna korekta autora: RTV pośrodku pustej wschodniej części, ścieżki spacerowe
i parking strzeżony bliżej dojazdu; zapisane i rozrysowane w U4.
Wokół RTV zielony skwer: grupy drzew, polany i ławki w zatokach przy ścieżkach,
bez kolizji roślinności z przejściami i siedziskami; zachować ekspozycję wieży.
U2 poniżej jest podstawą geografii, nie dawnej trasy busa.
Obowiązuje [plan U2](../specs/2026-11-02-sloneczne-urban-plan-u2.md): 26 adresów,
jezioro w południowej łące i ścieżka wędkarza, dodatkowe 25/26 na dawnym miejscu
jeziora, spożywczy w miejscu Ćmy, Ćma obok 24. Trzy duże łamańce 7/14/21;
budynek 21 ma osiem klatek A–H, F szósta. U2 miało teren 520 × 460 m;
propozycja przyłącza U3 przed korektą placu/ciepłowni miała 570 × 460 m.
U4 po pomieszczeniu pełnej ciepłowni i buforów ma **690 × 460 m**.
U1 zachowane do porównania, nie do realizacji zamiast U2.
Następna porcja wykonawcza: parametry rodziny i niski ośmioklatkowy 21, następnie
fragment 21/17/18 z dojściem do sklepiku. Nie składać wszystkich 26 budynków naraz.
Po akceptacji autor osobno uruchomił etapowe kodowanie („działaj”); brak zgody na wdrożenie.
Nie wyznaczamy granic całego osiedla przez obrys obecnej próbki.
Duże jezioro w łące pozostaje osobnym zadaniem krajobrazowym, nie bajorkiem. Fizyczny telefon
i wydajność grupowania w większej scenie nadal wymagają dowodu przed pełną mapą;
nie budować całego B3 na podstawie samych statycznych miejsc i jednej panoramy.

### Pierwsza porcja wykonawcza U4 — blok 21

Podgląd: `/art-lab.html?study=block21`. Pełny zatwierdzony obrys 96 m w osi X,
głębokość 9 m, pięć kondygnacji po 3 m, osiem klatek A–H. F jest szóstym
rzeczywistym wejściem. Nie skalujemy okien, loggii ani całego modelu.
Generator przyjmuje metryczną definicję; cache rozróżnia cały obrys i wymiary,
a zbyt krótkie załamania niemieszczące modułu są odrzucane przed budową.
Stare próbki low/high i pierwszy kwartał nie zostały zastąpione blokiem 21.

Dodano tabliczki adresowe z jednego atlasu, dojścia do drzwi i wspólny chodnik.
Chodnik i trawnik są rozłącznymi fragmentami jednej powierzchni, nie nakładkami.
Przy oględzinach poprawiono położenie tabliczek i domofonów poza sąsiednie okno.
Otoczenie jest celowo roboczym wycinkiem, nie gotowym podwórkiem 21/17/18.

Kontrola: 163/163 testy art-lab, typecheck, build produktu i osobny build art-lab
przechodzą. Wejście produktu pozostaje `index-vUnzvOvy.js`; zmiany źródeł tylko
w art-lab. Osobny build laboratorium ostrzega o dużym wspólnym chunku (~803 kB,
obejmuje bibliotekę miejsc i Three.js); nie jest to wynik wydajności całego osiedla.
IAB: całość, F i tyły, desktop 736 × 1000 oraz 390 × 844, jeden canvas,
brak błędów/ostrzeżeń konsoli i poziomego przepełnienia w podglądzie mobilnym.
Nie wykonano odbioru fizycznego telefonu ani pomiaru wydajności pełnej mapy.
Bez merge'a, pushu i publikacji. Następna porcja: fragment 21/17/18.

### Druga porcja wykonawcza U4 — fragment 21/17/18

Podgląd: `/art-lab.html?study=sunny-quarter`; poprzedni `?study=quarter`
pozostaje osobną próbką. Wycięto 165 × 160 m planu i przesunięto jedynie początek
układu współrzędnych do (-180,-90), bez przesuwania budynków względem U4.
21 zachowuje 8 klatek i 5 kondygnacji; 17 ma 24 × 5 m, 4 kondygnacje i 3 klatki;
18 ma 32 × 9 m, 5 kondygnacji i 3 klatki. Liczba klatek jest parametrem generatora,
z kontrolą miejsca na moduły; żadnego rozciągania okien ani całego modelu.

Wykonano 14 dojść do rzeczywistych drzwi, połączoną sieć pieszą, fragmenty trzech
zatwierdzonych dróg, dwa przejścia, 16 miejsc parkingowych (8 aut w podglądzie),
21 drzew, krzewy, kwiaty i 3 ławki. Kontrola pełnych szerokości tras i rezerw
nasadzeń wyklucza ściany, miejsca parkingowe i siedziska. Łąka jest z tyłu 21;
dojście prowadzi do niej wokół wschodniego końca. To nadal lokalny wycinek łąki,
nie gotowe duże jezioro ani jej nieskończony horyzont. Nie przeniesiono tu sklepu
poza jego zatwierdzoną lokalizację.

Renderer korzysta ze wspólnej obsługi kwartałów. Architektura jest grupowana
według materiałów; test potwierdza maks. 10 współdzielonych buforów i poniżej
30 meshy architektury bez tabliczek. Liczby nie obejmują roślin i mieszkańców.
Tabliczki mają jeden atlas na adres. Dotychczasowe postacie pozostają robocze.

Kontrola: 170/170 testów art-lab, typecheck, build produktu oraz osobny build
laboratorium przechodzą. Produkcyjne wejście nadal `index-vUnzvOvy.js`.
Laboratorium ma wspólną paczkę ok. 808 kB i nadal ostrzeżenie rozmiaru; bez zmiany
limitów produktu. Niezależny przegląd danych i integracji nie znalazł blokady.
IAB: panorama, F, podwórko, wyjście na łąkę, High/Low i ekran 390 × 844;
jeden canvas, brak błędów konsoli i przepełnienia poziomego. Poprawiono kamery,
które początkowo zasłaniała ściana albo korona drzewa; test sprawdza teraz
pozycje kadrów bliskich poza obrysami budynków i rzeczywistymi koronami.
Nie jest to dowód FPS pełnego osiedla ani odbiór fizycznego telefonu.
Bez merge'a, pushu i publikacji. Do odbioru autora: kompozycja pierwszego wycinka U4.

### Trzecia porcja U4 — blok 22 i sklepik w klombie

Rozszerzenie tego samego podglądu `?study=sunny-quarter` do wycinka 275 × 200 m.
Pierwotne pozycje 21/17/18 bez zmian. Dodano blok 22: 32 × 9 m, pięć kondygnacji,
trzy klatki, środek świata (-45,-108); współdzieli bufory bryły z 18.
Zaakceptowany model spożywczaka osadzony środkiem w (-65,-26), w pełni wewnątrz
zatwierdzonej działki 12 × 12 m. Rysunkowe wejście na działkę nie zastępuje
rzeczywistych drzwi: chodnik dochodzi do modelowych drzwi po transformacji.
Dostawy mają osobny dojazd i 2,9 m odstępu od pełnej szerokości dojścia pieszego.

Łącznie w wycinku: cztery bloki, 17 wejść mieszkalnych i drzwi sklepu,
28 miejsc parkingowych (14 aut w podglądzie), 32 drzewa i pięć ławek.
Drogi osiedlowe są przyciętymi fragmentami U4 z zachowaniem jego szerokości;
małe dojazdy sklepu są osobno nazwanymi połączeniami obsługi działki.
Sklep ma własny kadr, dopasowany również do pionowego ekranu.
Postacie i samochody nadal są elementami skali, nie uruchomioną symulacją ruchu.

Kontrola: 171/171 testów art-lab, typecheck i oba buildy przechodzą. Podgląd IAB:
panorama, sklep, High/Low, desktop i 390 × 844; jeden canvas, bez błędów konsoli
i poziomego przepełnienia. Paczka laboratorium ok. 810 kB, ostrzeżenie pozostaje;
nie zmieniono progów produktu ani produkcyjnego `index-vUnzvOvy.js`.
Bez merge'a, pushu i publikacji. To nie odbiór wydajności pełnego osiedla.

**Wykryty konflikt U4 przed dalszą zabudową zachodu:** blok 12 ma obrys
X=-251…-219, Z=-31,5…-22,5, a oś `west-collector` biegnie przez niego na X=-240.
Bloku 12 nie dodano, nie zmieniono jego pozycji ani drogi bez decyzji autora.
Obecne przedłużenie północnej drogi kończy się przed tym obszarem.
Rekomendacja do zatwierdzenia: lokalne odgięcie drogi na zachód od 12 zamiast
przestawiania budynku; dokładne łuki i miejsce na skręt sprawdzić po decyzji.

### Czwarta porcja — ławki i blok 12

Autor zgłosił lewitujące oparcia i polecił kontynuować po propozycji odgięcia
drogi. Dodano rzeczywiste tylne wsporniki i ramy pod siedziskami, połączone
z nogami. Wspólna geometria stelaża obsługuje ławki kwartału oraz biblioteki:
szkołę, kolej, RTV, wiatę i plac usługowy. Testy sprawdzają kontakt każdej deski
z dwoma wspornikami, ciągłość połączenia do nóg i brak współpłaszczyznowych
powierzchni drewna/stali. Te same istniejące materiały — bez nowych grup materiałów.

Blok 12 dodany w oryginalnym położeniu (-235,-27), 32 × 9 m, pięć kondygnacji,
trzy klatki. Współdzieli bryłę z 18/22. Kolektor zachodni odgięty na X=-255
pomiędzy Z=-5 i Z=-45; pełna jezdnia 5,5 m zostawia 1,25 m od ściany 12.
Nowy dojazd obsługowy od północy biegnie po wschodniej stronie bloku; chodnik
przecina go jednym oznaczonym przejściem. Bez przesuwania pozostałych budynków,
bez powiększania wycinka. Łącznie pięć bloków, 20 wejść mieszkalnych i sklep.
Zaktualizowano również U4 JSON/rzut, status zatwierdzenia i przypisanie
północnej drogi dojazdowej 12. Historycznych wersji nie przepisywano.

Testy konstrukcji ławek i nowego układu przechodzą; pełny zestaw art-lab:
178/178, typecheck, oba buildy. Produkcyjne wejście nadal `index-vUnzvOvy.js`.
W laboratorium pozostaje ostrzeżenie rozmiaru wspólnej paczki (~812 kB).
Podgląd pokazuje pełne podpory oparcia; brak błędów konsoli. To nie odbiór
dynamicznego ruchu: łuki skrętu i obwiednie samochodów przed jego uruchomieniem.
Bez merge'a, pushu i publikacji.

### Odbiór podglądu supermarketu i pętli — 2026-11-04

Złożone w tym samym świecie: supermarket,24 miejsca (2 szersze),9 statycznych
samochodów, cztery wózki pod wiatką, dwie rampy do oryginalnego poziomu posadzki.
Okrągła pętla z zieloną wyspą, trzema drzewami, autobusem8m, peronem18cm,
wiatą i pięcioma oczekującymi. Zachowano wolną strefę oczekiwania na wózku.
Cały hub dodaje13 drzew. Bez podstawek ze studiów i bez zmiany skali pojazdu.

Usunięte w przeglądzie: słupek na jezdni, dojście przez tylną szybę,
niepodparta część szerokości podejścia do peronu oraz7m przerwy do istniejącego
chodnika. Dwie trasy piesze dzielą końcowy odcinek zamiast tworzyć wąski klin
trawy. Oddzielny krótki wyjazd parkingu na Słoneczną zapobiega ślepej alejce.
Sprawdzone rzeczywiste wierzchołki autobusu, pozycje wiaty i oczekujących,
wolny korytarz na peronie oraz obrys8m pojazdu na dojeździe.

Pełne art-lab243/243, typecheck, build i diff-check przechodzą.
Stary test podpór ławek poprawiony tak, by obracał obwiednię grupowania
razem z rzeczywistym siedziskiem; wymagania połączeń i podpór nie obniżone.
IAB: przyciski Market/Pętla, komputer779×853 i rozmiar390×844, High/Low,
jeden canvas, brak przepełnienia i błędów konsoli. Nie jest to test fizycznego
telefonu ani nowy benchmark FPS. Paczka podglądu856,55kB/gzip234,41kB,
znane ostrzeżenie >500kB jawne. Produkcyjna trasa bez zmian; bez publikacji.

### Następny składany fragment — supermarket i pętla na wspólnym placu

Po akceptacji szkolnych dojść autor polecił iść dalej. Składamy zaakceptowany
supermarket i parking na pozie U4 (świat203,132, obrót90°), z pętlą za nim
(świat282,139, promień osi18m, jezdnia7m), bez autobusów wewnątrz osiedla.
Nie przenosić prostokątnej podstawki osobnego studium przystanku zamiast okrągłej
pętli. Ponownie wykorzystać zatwierdzone modele sklepu, samochodów, autobusu,
wiaty i oczekujących, bez zmiany ich skali.

Podgląd rozszerza się na wschód do lokalnegoX510 (świat330), pozostając wycinkiem
pełnego U4. KolektorX325 dochodzi do SłonecznejZ255 zgodnie z pełnym planem;
Słoneczna zostaje pokazana do nowej krawędzi. Wszystkie27 adresów bez przesunięć.
Wspólna nawierzchnia ma jednego właściciela; dostawy, parking klientów i ruch
autobusów są rozdzielone. Drogi piesze łączą plac z osiedlem i peronem,
z oznaczeniem miejsc przekraczania ruchu samochodowego. Drzwi pojazdu mają
rzeczywiste podejście do peronu; przesunięcie wiaty nie może wrzucić słupka
przystanku w jezdnię albo pozostawić ścieżki przechodzącej przez tylną szybę.
W tej porcji autobus jest statycznym podglądem stanowiska, nie wdrożoną linią
z rozkładem jazdy. Sterowanie miastem, animacje produkcyjne i AR poza zakresem.
Osobne ujęcia „Market” i „Pętla” służą ocenie nowego fragmentu.
Bez merge'a, pushu i wdrożenia.

### Korekta profilu wysokości — 2026-11-03 (obowiązuje ponad dawnymi próbkami)

Decyzja autora: Słoneczne jest przede wszystkim osiedlem wysokiej wielkiej płyty,
**parter + 11 pięter = 12 kondygnacji**. Blok 21 również ma 12 kondygnacji:
dziewiąte piętro bohatera musi faktycznie istnieć. W bieżącej scenie wysokie są
8–12, 18, 21, 22 i 27; 17 pozostaje pojedynczym niższym kontrapunktem z parterem
i czterema piętrami (5 kondygnacji). W planie pełnym jako niskie wyjątki
proponowane są 3, 6, 17; pozostałe adresy mają 12 kondygnacji.

Obrysy, klatki, położenia, drogi, miejsca postojowe i drzewa bez przesunięć.
Każda kondygnacja jest generowana, nie rozciągana skalowaniem modelu. Rodzina
prostych bloków dostała parametr liczby kondygnacji i klucz cache z wysokością;
dawne osobne próbki biblioteki pozostają niezmienione. Aktualne dane/rzut U4
przeliczone; historyczne U1/U2/U3 zachowane. Poprzednie opisy pięciu kondygnacji
w relacjach kolejnych porcji są historią, nie bieżącą specyfikacją.

Kontrola tej korekty: 187/187 testów art-lab, typecheck i build laboratorium
przechodzą. IAB: panorama, klatka F, High/Low, 390 × 844, bez błędów konsoli,
jeden canvas i bez poziomego przepełnienia. Plan pokazuje dla 21 dwanaście
kondygnacji i osiem klatek A–H. Bufory brył: 15 współdzielonych geometrii,
30 meshy dla dziesięciu bloków; detale nadal grupowane. To nie jest odbiór
wydajności pełnej mapy. Bez merge'a, pushu i publikacji.

### Piąta porcja U4 — długi blok między 18 a sklepikiem i dodatkowe parkingi

Na nowe polecenie autora dodano blok 27: 48 × 9 m, pięć kondygnacji i pięć klatek,
środek świata (-110,-63). Domyka lukę w pasie 17/18, pozostawiając 20 m od 18.
Nie wydłużano istniejących modeli przez skalowanie. Poprzednie pięć budynków
zachowuje pozycje; dwa kolidujące drzewa i odpowiadające im krzewy przesunięto.
Nowy obrys i numer 27 są propozycją wykonawczą rozmiaru w ramach decyzji autora;
aktualny rzut ma 27 adresów, wcześniejsza zaakceptowana baza miała 26.

Dodano 17 stanowisk w dwóch zatokach (5 + 12), przy istniejącej drodze,
bez nowej ulicy. Chodnik do sklepiku przechodzi pomiędzy nimi; od pełnej
szerokości chodnika do stanowisk zostaje odpowiednio 2,85 i 4,1 m.
Przedłużono chodnik frontowy do rzeczywistych pięciu wejść i ciąg za parkingami.
Wycinek obejmuje teraz sześć bloków, 25 drzwi mieszkalnych i sklep, 45 miejsc
parkingowych (23 auta w podglądzie), 32 drzewa i pięć ławek.

Nowa długość dodaje trzy bufory bryły, nie setki pojedynczych meshy okien;
budżet mieszkaniowy w teście: 12 współdzielonych buforów, 18 meshy bryłowych.
Kontrola: 179/179 testów art-lab, typecheck i oba buildy przechodzą. Produkcyjne
wejście niezmienione (`index-vUnzvOvy.js`), laboratorium ~812 kB z dotychczasowym
ostrzeżeniem rozmiaru. IAB: panorama, rzut z góry, High/Low, ekran 390 × 844,
jeden canvas, brak błędów konsoli i poziomego przepełnienia. Rzut i JSON U4
zsynchronizowane z nowym blokiem i zatokami. Bez publikacji, merge'a i pushu.

### Szósta porcja U4 — północny pas 8–11 (2026-11-03)

Na polecenie dalszej budowy dołożono 8, 9, 10 i 11 w dokładnych pozycjach,
wymiarach i orientacjach U4. Poprzednich sześciu bloków ani sklepiku nie
przesuwano. Wycinek ma 275 × 255 m, dziesięć bloków, 38 rzeczywistych wejść
łącznie ze sklepem, 69 miejsc parkingowych, 41 drzew i siedem ławek.
Nowy pas ma 24 miejsca przy istniejącej osi west-middle, chodnik za stanowiskami
i dwa łączniki przez przerwy w zatokach; nie wymaga przechodzenia po trawniku.
Drogi pozostają fragmentami U4, bez autobusów wewnątrz osiedla.

Współdzielone bufory brył nadal mają 12 sztuk dla dziesięciu bloków
(30 meshy bryłowych); detale są grupowane, nie kopiowane jako tysiące meshy.
Niezależny przegląd wykrył ucięcie cieni nowych 10/11 przez dawny stały obszar
cieni. Dodano dopasowanie istniejącej jednej mapy cieni do granic sceny,
bez zwiększania rozdzielczości, z testem wszystkich narożników i kierunku słońca.
Skorygowano też limit oddalenia kamery i daleką płaszczyznę w tym podglądzie:
pełny kadr nie jest już obcinany na ekranie 390 × 844.

Kontrola: 183/183 testy art-lab, typecheck i oba buildy przechodzą. IAB:
panorama, rzut z góry, High/Low, 390 × 844, jeden canvas, bez błędów konsoli
i poziomego przepełnienia. To kontrola widoku, nie dowód wydajności fizycznego
telefonu ani pełnej mapy. Laboratorium nadal ma wcześniejsze ostrzeżenie
rozmiaru paczki (~814 kB); produkcyjne wejście `index-vUnzvOvy.js` bez zmian.

Otwarta uwaga urbanistyczna: U4 zostawia 0,25 m między zachodnią ścianą 8
a krawędzią kolektora. Nie ma przecięcia ani wejścia na tej ścianie, ale to
ciasne miejsce do oceny autora; nie zmieniano zatwierdzonej geografii po cichu.
Pełna mapa, ruch pojazdów i odbiór wydajności nadal przed nami.
Bez merge'a, pushu i publikacji.

### Siódma porcja — połączone nawierzchnie i osiedlowy plac zabaw (2026-11-03)

Po uwagach autora i trzech zrzutach poprawiono składanie ulic/chodników:
mitry domykają narożniki również między osobnymi trasami, nie tylko wewnątrz
jednej polilinii. Różne szerokości 5,5/6 m spotykają się bez dawnego pustego
uskoku; ostre nawroty mają ograniczone ścięcie. Partycjonowanie nadal usuwa
nakładające się współpłaszczyznowe fragmenty. Rezerwacja nasadzeń i testy
kolizji korzystają z rzeczywistych powierzchni nowej sieci, razem z narożnikami.

W pokazanym wewnętrznym trawniku dodano plac 36 × 18 m, środek lokalny (25,68),
czyli świat (-155,-22). Huśtawka dwuosobowa, zjeżdżalnia z drabinką/podestem
i piaskownica stoją na jednej piaskowej powierzchni. Urządzenia mają 8
statycznych batchy; nie mają osobnych konkurujących płaszczyzn podłoża.
Obwodowe chodniki i dwa wejścia dochodzą do piasku; trzy ławki zwrócone ku
urządzeniom, cztery nowe drzewa poza urządzeniami/dojściami. Razem 45 drzew,
10 ławek; budynki i 69 miejsc parkingowych bez przesunięć. Rezerwy urządzeń
służą kontroli kompozycji modelu, nie są deklaracją certyfikowanej normy placu.

Dodano przycisk „Plac zabaw”. Kamera skorygowana po oględzinach, żeby nie
wchodziła w wysokie bloki. Sześć przycisków na telefonie mieści się w dwóch
rzędach zamiast uciekać poza ekran. IAB: panorama/plan/plac, High/Low,
390 × 844, bez błędów konsoli, jeden canvas; sprawdzone połączenia i urządzenia.
198/198 testów art-lab, typecheck i oba buildy przechodzą. Laboratorium ~820 kB
z wcześniejszym ostrzeżeniem rozmiaru. Bez publikacji, merge'a ani pushu;
fizyczny telefon i wydajność pełnego osiedla nadal nieodebrane.

### Domknięcie placu zabaw — płotek, dodatkowe urządzenie i ławka (2026-11-03)

Na polecenie autora plac otoczony zielonym płotkiem ok. 1 m wysokości.
Dwie furtki stoją dokładnie na osiach wejść; w podglądzie są domknięte
z zawiasami i zasuwkami, zgodnie z intencją oddzielenia psów. Stan otwarty
jest parametrem modelu do przyszłej obsługi, nie interaktywną funkcją podglądu.
Po otwarciu światło dojścia 1,8 m pozostaje wolne. Ogrodzenie to 3 batche,
bez nowego podłoża ani drugiego renderera; obrys słupków do 6,5 cm poza piaskiem.

Dodano huśtawkę wagową z dwoma siedziskami, uchwytami, osią, trójkątnymi
podporami i gruntowymi odbojami. Rezerwa urządzenia nie nachodzi na pozostałe;
liczba batchy urządzeń pozostaje 8. Wewnątrz przy wschodnim płocie stanęła
czwarta ławka placu, środek lokalny (41.6,73.5), zwrócona do środka. Jej
cała zatoka mieści się za płotem, z 45 cm odstępu do linii ogrodzenia;
dojście po piasku omija rezerwy urządzeń. Łącznie 11 ławek w wycinku osiedla.

Kontrola: 204/204 testy art-lab, typecheck i build laboratorium przechodzą;
IAB: plac z bliska, furtki i nowa ławka widoczne, konsola bez błędów.
Testy sprawdzają zamknięcie otworów, zawiasy/zasuwki, prześwit po otwarciu,
podparcia zabawki i rzeczywiste obrysy. Laboratorium ~823,5 kB nadal z wcześniej
znanym ostrzeżeniem rozmiaru. Bez merge'a, pushu i publikacji.

### Następny łamaniec — blok 7 i tylny ogród (2026-11-03)

Na polecenie kontynuacji dołożono 7 w dokładnym obrysie U4: 12 kondygnacji,
9 m głębokości, osiem klatek A–H. Model ma odwróconą kolejność osi i obrót π,
więc zachowuje współrzędne planu, a drzwi rzeczywiście wychodzą na południe.
Nie rozciągano modeli ani nie przestawiano poprzednich dziesięciu adresów.

Chodnik frontowy Z150 ma osiem rzeczywistych odnóg do drzwi. Dwa połączenia
przy X28/145 przechodzą przez istniejącą ulicę i omijają zatoki parkingowe;
przejścia mają oznakowanie. Obejścia obu końców prowadzą do tylnego ogrodu:
ścieżka Z182, osiem dodatkowych drzew, dwie ławki. Nie dodano nowej drogi.
Wycinek ma teraz 275 × 300 m, 11 bloków, 46 wejść łącznie ze sklepem,
53 drzewa, 13 ławek i nadal 69 miejsc parkingowych. Plac zabaw bez przesunięć.
Architektura: 33 meshe bryłowe, 18 współdzielonych geometrii; detale grupowane.

Oględziny szerszego rzutu ujawniły konflikt głębi asfalt/trawnik na dalekim
kadrze. Nawierzchnie dostały polygon offset, a farba drogowa osobny silniejszy
offset; geometria, wysokości progów i krawężników bez zmiany. Porównanie
przed/po w tym samym rzucie potwierdza zniknięcie plam z zachowaniem pasów.
Regresja testowa sprawdza rozdzielenie nawierzchni i materiałów oznakowania.

Kontrola: 205 testów art-lab, typecheck, build produktu i laboratorium.
IAB: panorama, plan z góry, High/Low, 390 × 844, jeden canvas, bez błędów
konsoli i przepełnienia poziomego. Niezależny przegląd obrysów, wejść,
połączeń, koron drzew i zachowania wcześniejszej sceny bez nowych blokad.
Nie jest to pomiar FPS pełnej mapy ani dowód fizycznego telefonu.
Bez merge'a, pushu i publikacji. Kolejne duże fragmenty pozostają osobnymi
porcjami: północne bloki/usługi i wschodni łamaniec 14, bez składania całej mapy naraz.

### Trzeci duży łamaniec — blok 14 (2026-11-03)

Dołożono 14 w dokładnej osi U4: 12 kondygnacji, głębokość 9 m, osiem klatek
A–H i rzeczywiste wejścia od północy. Poprzednich 11 bloków, placu zabaw,
parkingów i drzew nie przesuwano. Chodnik frontowy Z89 połączony jest z dawną
siecią przez przejście na osi osiedlowej ulicy; obejścia końców prowadzą do
tylnego ogrodu Z59. Dodano osiem drzew i dwie ławki poza rezerwami przyszłych
budynków. Wycinek 415 × 300 m obejmuje 12 bloków, 54 wejścia ze sklepem,
61 drzew, 15 ławek, 69 miejsc parkingowych. Bryły: 36 meshy i 21 współdzielonych
geometrii. Kamera panoramy uwzględnia środek rzeczywistych granic; limit
oddalenia i far dopasowane do szerszego kadru na małym ekranie.

Dołożono zatwierdzony east-middle, odcinek wschodniego kolektora i przedłużenie
south-cross. **Nie dobudowano wschodniego odcinka west-middle**: niezależny
przegląd ujawnił odziedziczony konflikt U4. Oś świata Z55 i szerokość 6 m dają
północną krawędź Z58, a południowe ściany przyszłych 16/23 leżą na Z57,5 —
przecięcie wynosi 0,5 m. Zachowano poprzedni koniec przy świecie X10 (lokalne
X190). Czternastka ma dojazd innymi połączonymi ulicami. Przed budową 16/23
uzgodnić korektę tego fragmentu drogi; nie przesuwać zatwierdzonych adresów
ani nie przerabiać U4 po cichu. Nowy test kontroluje rzeczywiste powierzchnie
nowych/przedłużonych dróg względem wszystkich przyszłych działek, nie tylko
aktywnych budynków; obejmuje też narożniki i jawnie wymaga rezerw 16/23.

Kontrola: 206 testów art-lab, typecheck, build laboratorium; IAB: panorama,
plan, High/Low i 390 × 844, jeden canvas, brak błędów konsoli i przepełnienia.
To odbiór lokalnego podglądu, nie wydajności pełnej mapy/fizycznego telefonu.
Laboratorium nadal z wcześniejszym ostrzeżeniem rozmiaru. Bez merge'a,
pushu i publikacji.

### Wschodni kwartał — bloki 19/20 i parkingi (2026-11-03)

Na kolejne polecenie kontynuacji dodano 19 i 20 w dokładnych pozycjach U4:
po 12 kondygnacji i trzy klatki. Nie zmieniano obrysów ani nie skalowano modeli.
Dotychczasowe 12 budynków, 61 drzew i plac zabaw pozostały na miejscu.
Scena nie rośnie tym razem poza dotychczasowe 415 × 300 m — zagęszczamy
już otwarty wschodni fragment.

Dwie zatoki po osiem stanowisk dają 16 nowych miejsc (razem 85). Stanowiska
mają 2,5 × 5 m; chodnik Z53,9 styka się z ich tyłami i łączy z obejściem 14.
Bezpośrednie dojście przy X260 łączy chodnik frontowy Z39 z parkingami,
przez oznakowane przejście na ulicy Z45, bez przecinania zaparkowanych aut.
Cień koron nad parkingiem jest dozwolony: sprawdzamy rzeczywiste obwiednie
3D aut i koron w skrajnych wychyleniach wiatru, a nie zakaz nakładania samych
rzutów XZ. Pnie pozostają poza stanowiskami i przejściami.

Tylny ogród ma ścieżkę Z15 z obejściami obu końców oraz cztery nowe drzewa
i dwie ławki poza rezerwami przyszłych adresów. Łącznie 14 bloków, 60 wejść
ze sklepem, 65 drzew, 17 ławek. Bryły: 42 meshe i nadal 21 współdzielonych
geometrii — oba nowe modele korzystają z już istniejących buforów.
Wstrzymany wschodni odcinek west-middle nadal kończy się przy X190;
konflikt przyszłych 16/23 nie został ukryty ani uznany za rozwiązany.

Kontrola: 207 testów art-lab, typecheck i oba buildy; IAB: panorama, rzut,
High/Low, 390 × 844, bez błędów konsoli i przepełnienia, jedna scena.
Niezależny przegląd bez nowych blokad. Test drzew 14 ma jawne tożsamości
współrzędnych zamiast kruchego slice(-8); weryfikacja skończoności nadal
sprawdza każdą wartość buforów, lecz zbiorczo, bez tysięcy wywołań expect.
Brak publikacji, merge'a i pushu; wydajność fizycznego telefonu/pełnej mapy
nadal nieodebrana.

## Korekta orientacji — 2026-11-03

W bieżącym podglądzie Słonecznego przegląd wszystkich 14 adresów kończy się
czterema celowymi zmianami: 17/18 wejściami na południe ku 21, 10 osią N–S
i wejściami na zachód, 22 osią N–S i wejściami na wschód. Zachować środki
działek, parametry modeli i widok z tyłu 21 na łąkę. Przeprowadzić nowe dojścia
do rzeczywistych drzwi, bez ślepych odnóg po dawnych wejściach i bez cięcia
parkingu 22. Aktualizować równocześnie U4 JSON, rzut 2D i testy geometrii.
Nie obracać mechanicznie łamańców ani pozostałych bloków. Ruch słońca i analiza
nasłonecznienia pozostają późniejszym etapem. Zakres nadal wyłącznie art-lab,
bez maina i produkcji.

Weryfikacja tej korekty: 208/208 testów art-lab (w tym 18 layoutu), typecheck
i build art-lab przechodzą. Niezależny przegląd wychwycił przecięcie brył liniami
dojść na rzucie 2D; poprawiono obejścia. Podgląd desktop i 390×844, High/Low,
rzut z góry i wybór adresu na mapie sprawdzone w jednej karcie, bez błędów konsoli.
Pozostaje znane ostrzeżenie o wielkości paczki laboratorium (~827 kB);
ta runda nie mierzy zapasu FPS ani nasłonecznienia i nie stanowi odbioru produkcji.

### Uzupełnienie urbanistyczne — wejścia i grupy budynków

Na kolejną uwagę autora para 18/27 otrzymuje wspólną stronę wejść na południe;
27 dołącza do zielonego ciągu dojść, zachowując dostęp do parkingu przez przerwy
między blokami. 8 obraca się osią N–S wejściami na wschód (ku wnętrzu przy 9/10).
19 obraca się osią N–S wejściami na wschód i przesuwa o 5 m na południe,
aby zostawić odstęp od ulicy. Cztery proste bloki 8/10/19/22 mają oś N–S;
pozostałe proste bloki i łamańce tworzą poprzeczne krawędzie otwartych wnętrz.
Przenieść jedną ławkę i jedno drzewo przy 19 z podsadzeniem; nie zmniejszać
liczby miejsc parkingowych ani drzew. Zachować działkę 21 F i tylną łąkę.
Nie obracać 20 w ulicę ani 11 w istniejące drzewo tylko dla różnorodności.
Dokładne korekty i ich uzasadnienie są w specyfikacji U4; ta sekcja zastępuje
wcześniejszą zasadę zachowania środka 19. Bez analizy nasłonecznienia i bez
publikacji produkcyjnej.

Odbiór lokalny uzupełnienia: 208/208 testów art-lab, typecheck i build przechodzą;
niezależny przegląd ponownie zaliczył 18 testów layoutu. Końcowa kontrola IAB
objęła rzut z góry, High/Low i 390×844. W trakcie edycji mechanizm kontroli
wykrył kolizję drzewa przy 19; przesadzenie usunęło przyczynę, a nie asercję.
Budżet brył nadal 42 meshe / 21 geometrii; 60 wejść, 85 stanowisk i 65 drzew.
Ostrzeżenie paczki art-lab >500 kB pozostaje jawne; nie mierzono zapasu FPS.

### Zwartość i narożniki — korekta autora na podstawie podwórka B3

Nie utożsamiać większej mapy z rozproszeniem wszystkich budynków. Zachować
przestronną łąkę i główne korytarze zieleni, ale mieszkalne grupy składać
w czytelne, gęściej zagospodarowane podwórka. Wzorzec: `study=courtyard`.
Pierwszy wykonany krok: 17 zmieniony w narożnik 5-kondygnacyjny; 11 w narożnik
12-kondygnacyjny na X78/Z108; 10 przesunięty o 20 m na zachód.
Szerokość zespołu 8–11: 181,5 → 149,5 m (−17,63%), bez skalowania modeli.
Do obu elewacji wejściowych narożników poprowadzić rzeczywiste dojścia.
Środkowa alejka przechodzi przez X70, ławka na X66/Z102,3; drzewo przy 17
przesunięte z X−48/Z15 na X−46/Z14 wraz z podsadzeniem.

U4 otrzymuje jawne wklęsłe obrysy i pozycje wejść narożników; historyczne
wersje pozostają nienaruszone. Zachowane 14 adresów, 60 wejść, 85 stanowisk,
65 drzew, wszystkie drogi, plac zabaw i 21 F. Nie jest to jeszcze kompakcja
całych 27 adresów: po akceptacji tego fragmentu składać następne grupy
według tej samej zasady, z oceną cieni wysokich ścian.

Kontrola: 209 testów art-lab, typecheck i build przechodzą, niezależny przegląd
19 testów layoutu bez blokera. 42 meshe brył bez zmian; 24 zamiast 21 geometrii
współdzielonych, ponieważ dochodzą warianty narożne. Brak pomiaru zapasu FPS.

### Następna grupa — 13 i 15

Dodane dwa adresy w dotychczasowych współrzędnych U4, oba 12-kondygnacyjne,
wejściami na południe. Uruchomiony zatwierdzony odcinek east-north na lokalnym
Z178 oraz przedłużone istniejące łączniki do niego. Bounds podglądu maxZ210;
pełny plan osiedla i współrzędne JSON bez zmian. West-middle nadal nie jest
przedłużony w kolizję przyszłych 16/23.

Sześć nowych wejść ma połączone dojścia; parkingi (16 stanowisk) są po drugiej,
południowej stronie uliczki. Dodane przejścia piesze, ogród, 6 drzew, 2 ławki.
Tylny chodnik pozostawia 2,1 m do rezerwy pawilonu POZ; nowe nasadzenia
i pełne powierzchnie sprawdzono także względem przyszłych 16/23.

Stan: 16 bloków, 66 wejść, 101 miejsc parkingowych, 71 drzew, 19 ławek.
Bryły: 48 meshy / nadal 24 współdzielone geometrie. Kontrola: 210 testów
art-lab, typecheck i build przechodzą; niezależnie 22 testy layoutu i cieni.
IAB desktop i 390×844, rzut z góry oraz High/Low bez błędów w końcowym
przebiegu, jedna karta i jeden canvas. Pozostaje znane ostrzeżenie o paczce
laboratorium >500 kB; nie zmierzono zapasu wydajności fizycznego telefonu.
Bez merge'a, pushu i wdrożenia.

### Środkowy zespół 24, 16 i 23 oraz zatwierdzona korekta ulicy

Autor potwierdził przesunięcie wyłącznie wschodniego łącznika o 4 m
na południe, zamiast ruszania działek 16/23. Nowy east-central przebiega
lokalnie X190..325/Z141 (świat X10..145/Z51), szerokość 6 m.
Zachodni west-middle nadal kończy się na X190/Z145. Dalszy dojazd RTV
ma osobny identyfikator w U4 i nie został jeszcze wykonany w podglądzie.
Ta decyzja zamyka wcześniejszy problem kolizji łącznika z 16/23.

Dodane 24 (40×9 m, cztery klatki) oraz 16 i 23 (32×9 m, po trzy klatki),
każdy 12-kondygnacyjny, wejściami na południe, bez zmian zatwierdzonych
środków brył. Parking przy 24 od istniejącej ulicy Z95, parking przy
16/23 po południowej stronie poprawionego łącznika. Wspólne dojścia
i ogród połączone przejściami poza stanowiskami parkingowymi.

Doszły 32 stanowiska, 6 drzew i 2 ławki. Dwa nowe drzewa i obie nowe
ławki skorygowano po kontroli konfliktów z chodnikami; istniejących
obiektów nie usunięto. Rezerwa Ćmy i przyszłe działki 25/26 zachowane.
Stan: 19 budynków, 76 wejść, 133 stanowiska, 77 drzew, 21 ławek.
Bryły: 57 meshy / 27 współdzielonych geometrii; nowy wariant 40 m
dodaje trzy bufory, 16/23 korzystają ze wspólnego wariantu 32 m.

Weryfikacja: 212/212 testów art-lab w przebiegu z jednym workerem,
typecheck i build przechodzą. Pierwszy równoległy przebieg przekroczył
5-sekundowe limity dwóch ciężkich testów (łąka i plac zabaw); nie podnoszono
progów, powtórzono bez konkurujących testów i bez aktywnego renderowania 3D.
Niezależnie 24 testy layoutu i cieni przechodzą. Końcowy IAB: desktop,
390×844, High/Low, rzut i interakcje bez błędów konsoli, jeden canvas.
U4 JSON i rzut odzwierciedlają zatwierdzoną korektę. Znane ostrzeżenie
o paczce laboratorium >500 kB pozostaje; brak nowego benchmarku zapasu FPS.
Bez merge'a, pushu ani wdrożenia.

### Grupa 4/5/6 — trzeci narożnik w osiedlu

Dodane 4 (narożnik 12-kondygnacyjny), 5 (32 m, 12 kondygnacji) i 6
(24 m, 5 kondygnacji). Narożnik 4 ma lokalną pozę X17/Z208/+90°,
zachowuje środek zatwierdzonej działki i otwiera ogród na E/N.
Rzut oraz U4 JSON zawierają jawny wklęsły obrys, rzeczywiste wejścia
i ich normalne. 5/6 zachowują dotychczasowe środki i północne wejścia.

Zrealizowany poziomy fragment west-north na Z212 i przedłużona istniejąca
estate-spine, bez przesuwania ulicy. Dojścia połączone z ogrodem za 7;
chodnik Z203,35 dotyka tyłów nowych zatok. Dodane 16 stanowisk, 4 drzewa
i 2 ławki; dwa wcześniejsze drzewa przeniesione z podsadzeniami:
(18,190)→(13,178), (151,191)→(151,187). Szkoła oraz rezerwy 1/2/3 wolne.
Niezależny przegląd wyłapał brak malowanego przejścia na X180/Z145;
uzupełniono przejście i test, zamiast pomijać przecięcie z dawną ulicą.

Stan: 22 budynki, 85 wejść, 149 stanowisk, 81 drzew, 23 ławki.
Bryły: 66 meshy / 30 współdzielonych geometrii. Nowy 4 korzysta z istniejącego
narożnika 12-kondygnacyjnego; trzy nowe bufory wynikają z powrotu niskiego
prostego wariantu użytego przez 6.

Nowe zastrzeżenie na kolejny etap: pionowy wjazd west-north w pełnym planie
przecina przyszłą działkę 1. Tego odcinka nie wykonano. Przed budową 1
rozstrzygnąć korektę wjazdu; nie uznawać całej komunikacji za odebraną.

Weryfikacja: pełne art-lab 213/213 przy jednym workerze, końcowe testy
layoutu po dodaniu przejścia 23/23; typecheck i końcowy build przechodzą.
Niezależny przegląd statyczny bez pozostałych blokerów obecnego etapu.
IAB desktop oraz390×844, High/Low, rzut z góry i panorama bez błędów
w końcowym przebiegu; pojedynczy canvas. Poprawiono odmianę licznika
w nagłówku (22 bloki). Pozostaje znane ostrzeżenie paczki art-lab >500 kB
i brak nowego pomiaru zapasu FPS. Bez merge'a, pushu i wdrożenia.

### Domknięcie zabudowy mieszkaniowej — 27/27 adresów

Autor polecił wykonać razem 1/2/3/25/26, dodać kolejny narożnik i poprawić
wjazd. Wszystkie pięć środków działek pozostaje zgodne z U4. 1 ma 40 m
i cztery klatki, 2 ma 32 m i trzy; 25/26 po 48 m i pięć klatek.
Wszystkie cztery wysokie modele mają 12 kondygnacji. 3 to niski narożnik
5-kondygnacyjny, poza lokalna (145,233,PI), otwarcie na S/E, trzy klatki.
U4 ma jawny obrys L i rzeczywiste wejścia na obu fasadach.

Wjazd west-entry przeniesiony z kolizyjnego X15 na X53 (świat X−127),
między1i2, Z212..255, szerokość5,5m. Poziomy west-north bez zmian.
Wykonany fragment Słonecznej na Z255, spine przedłużona do tej ulicy,
a wschodnia grupa podłączona odcinkiem rtv-connector X325..390/Z145.
Parkingi1/2/3 po południowej stronie Słonecznej, nie w zbyt ciasnym pasie
między wejściami a uliczką Z212. Nowe dojścia, ogródki i oznaczone przejścia
mają respektować pełne szerokości jezdni oraz rezerwy usług, nie tylko bryły.

To zakończenie kompletu adresów mieszkaniowych, NIE całej dioramy:
pawilony, szkoła, transport i inne zaakceptowane modele usługowe nie stają
się automatycznie zintegrowane tylko dlatego, że są na pełnym rzucie U4.
Zachować ich rezerwy; pełny pomiar wydajności i analiza nasłonecznienia
pozostają osobnym odbiorem. Bez merge'a, pushu i wdrożenia.

Wykonany komplet: 27 unikalnych adresów 1..27, 105 wejść, 197 stanowisk,
90 drzew i 27 ławek. Bryły mieszkaniowe: 81 meshy i nadal 30 współdzielonych
geometrii — pięć ostatnich budynków korzysta z już używanych wariantów.
Narożniki: 3/4/11/17. Zaktualizowane U4 JSON oraz rzut.

Kontrole końcowe nie opierają się na pustych rezerwach przyszłych bloków:
jawny zbiór 1..27, każda para rzeczywistych obrysów, pełne nawierzchnie,
dojścia do 105 drzwi. Sprawdzone 8 rezerw usług i 6 konkretnych składowych hub
supermarketu (bryła, alejka i cztery banki parkingu), razem 14 obwiedni,
wraz z koronami i gotowymi ławkami. Naprawione drobne odłączenie dojścia 3
oraz zachodni chodnik 25/26 poprowadzony pierwotnie w jezdni; teraz połączenie
przecina kolektor prostopadle przy Z153,9 z oznaczonym przejściem.
Dodano także przejście X180/Z212 na dojściu od wcześniejszej grupy.

Końcowa weryfikacja: 214/214 testów art-lab (jeden worker), typecheck
i build przechodzą. Niezależny przegląd statyczny zamknięty po poprawkach
chodnika i przejść. IAB: całość z góry i panorama, High/Low oraz 390×844,
bez błędów konsoli w końcowym przebiegu i bez poziomego przepełnienia;
jedna karta i jeden canvas. Sprawdzony wybór narożnika 3 w rzucie.
Znane ostrzeżenie o paczce art-lab >500 kB pozostaje (około 835 kB);
nie zmieniono progów ani nie wykonano nowego benchmarku zapasu FPS.
Podgląd gotowy do oceny wizualnej, nie do automatycznej publikacji.

### Pierwsza integracja usług — szkoła i pawilon POZ (2026-11-03)

Po komplecie 27 adresów kolejny fragment to zaakceptowane modele szkoły i pawilonu,
osadzone w U4 bez przesuwania bloków i bez kopiowania podstawek ze studiów.
Szkoła zachowuje parter i dwa piętra, osobną salę gimnastyczną z łącznikiem,
ogrodzone boisko, ławki i stojaki. Pawilon zachowuje POZ, aptekę, warzywniak,
kiosk, artykuły z Niemiec, bar mleczny, zabawki i klub na piętrze z balustradami.

Środki działek w układzie świata: szkoła (-215,95), pawilon (60,133).
Chodniki usług i osiedla mają jednego właściciela powierzchni; bez dublowania
poziomych płyt i bez zasypywania boiska chodnikiem. Rzeczywiste drzwi,
wejście na schody klubu i tylne dostawy muszą łączyć się z siecią osiedla.
Nie dodawać fikcyjnych drzwi technicznych do szkoły w celu uzasadnienia drogi.
Niskie progi pawilonu wyrównać podejściami, a ludzi oprzeć na faktycznej podłodze.

Osobne przyciski „Szkoła” i „Pawilony” służą wyłącznie ocenie tego podglądu.
Zieleń uwzględnia nowe bryły, dojścia i place. Statyczne części modeli są
grupowane bez zmiany wyglądu; nie oznacza to nowego pomiaru zapasu FPS.
Pozostałe usługi, transport, RTV i pełna łąka nadal czekają na integrację.
Bez merge'a, pushu i wdrożenia; AR nadal zamrożone.

Weryfikacja tej integracji: 224/224 testów art-lab, typecheck i osobny build
art-lab przechodzą; diff bez błędów białych znaków. Jeden wcześniejszy przebieg
przekroczył 5-sekundowy limit starego testu placu zabaw przy działającym podglądzie;
końcowy pełny przebieg po zwolnieniu renderera przeszedł bez zmiany limitów.
Niezależny przegląd statyczny zamknięty bez blokad. Kontrole obejmują rzeczywiste
14 podjazdów, 17 wejść parterowych, galerię klubu, wszystkie parkingi i pozostałe
rezerwy usług, połączenia chodników oraz zachowanie geometrii po grupowaniu osób.
Dziewięć nowych osób: 4 meshe zamiast 99; podjazdy: 1 mesh zamiast 14.
Dodano 13 drzew i 3 szkolne ławki. Linie boiska mają osobny materiał farby,
żeby nie znikały pod przesuniętą w buforze głębokości nawierzchnią.

IAB: widoki szkoły i pawilonu, High/Low, 1280×720 oraz 390×844,
bez błędów konsoli, jeden canvas, bez poziomego przepełnienia na telefonie.
Przyciski mobilne mają co najmniej 44 px wysokości; kadry usług oddalają się
w pionie, bez zmiany skali modeli. To kontrola rozmiaru ekranu, nie test na
fizycznym telefonie ani benchmark FPS. Paczka podglądu 840,48 kB (gzip 229,43 kB),
znane ostrzeżenie >500 kB pozostaje jawne; progów nie podnoszono.

### Korekta usług po uwagach autora — migotanie przy oddalaniu

Kontrola z bliska nie wychwyciła konkurujących powierzchni z daleka.
Okna szkoły miały pełne nieprzezroczyste płyty ram pod szybami oraz szyby
pod szprosami. Zastąpione rzeczywistymi listwami i dwiema osobnymi szybami.
Dach klubu ma usunięte zakryte płaszczyzny styku pod nakrywą; zachowany
widoczny spód okapu. Połać handlowa i przednia obróbka są teraz sąsiednimi
obszarami zamiast dwóch prawie nakładających się warstw.
Bez zmiany kamery, kolorów, globalnej precyzji głębokości i bez sztucznego
przesuwania tych materiałów przed inną geometrię.

29/29 testów szkoły, pawilonu i integracji usług, typecheck i build art-lab
przechodzą. Nowe testy sprawdzają otwarte ramy i faktyczne powierzchnie dachów.
IAB: oddalanie oraz obrót obu obiektów, widok bliski/średni/daleki,
High/Low, bez zaobserwowanego ponownego przebijania i bez błędów konsoli.
Nie oznacza to testu każdej możliwej odległości ani fizycznego telefonu.
Bez publikacji; znane ostrzeżenie o wielkości paczki podglądu pozostaje.

### Korekta szkolnych dojść i miejsc odpoczynku po zdjęciu autora

Połączenie osi chodników nie gwarantowało równych narożników: poprawiono
zewnętrzne krawędzie przy skrzydle szkoły, sali i bramce boiska.
Przejście przez bramkę dochodzi do nawierzchni boiska we wspólnym modelu szkoły,
bez osobnej łatki dostępnej tylko w złożonym osiedlu. Przy połączeniu z osiedlem
pełne 6 m szkolnego dojścia dochodzi do zewnętrznej krawędzi poprzecznej ścieżki.

Trzy osobne palczaste podesty z ławkami zastępuje jeden placyk 12×10 m,
połączony z dojściem głównym i zatoką rowerową. Trzy ławki ustawione z trzech
stron ku wspólnemu środkowi, razem z obróconymi nogami i podparciami oparć.
Bez przestawiania drzew i bez blokowania drzwi, stojaków lub głównego ruchu.
Nowe kontrole sprawdzają pełne krawędzie, rzeczywiste części ławek i ich oparcie.
32/32 testy szkoły, pawilonu i integracji usług, typecheck oraz build przechodzą.
Podgląd IAB oceniony w ujęciu całego szkolnego terenu z góry; konsola bez błędów.
Bez merge'a, pushu i publikacji.
