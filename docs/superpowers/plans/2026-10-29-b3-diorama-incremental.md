# B3 — stopniowa budowa nowej dioramy

Status: podwórko i estetyka zaakceptowane przez Piotra; próba skali działa lokalnie,
bramka urządzeń pozostaje otwarta. **Decyzja autora: przed składaniem całej mapy
przygotowujemy bibliotekę miejsc charakterystycznych; pawilony i supermarket są
w podglądzie; wiata i pętla autobusowa zaakceptowane po korekcie drzwi i szyldu.
Kolejka miejska i szkoła zaakceptowane; wieża RTV w podglądzie bez szyldu.
Duża ciepłownia zaakceptowana po naprawie rur i podpór. Osobny sklep „Ćma” w podglądzie.
Zespół pawilonów z przychodnią POZ zaakceptowany, balustrada galerii uzupełniona.
Południowa łąka z rosą i poprawioną ścieżką zaakceptowana.
Łamańce inspirowane Ratajami są w podglądzie; składamy pierwszy reprezentatywny
kwartał, nie całą mapę.**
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

- [ ] Łamańce, pojedyncze bloki i 21F według zatwierdzonej geografii.
- [ ] Wspólne elementy, ale zróżnicowane wnętrza kwartałów, nie kopie trawników.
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

Odbiór autora dotyczy teraz relacji przestrzennych i odczucia skali tego kwartału.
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

- [ ] Stopniowe podłączanie istniejących mieszkańców i transportu.
- [ ] Pogoda, noc, motywy, scenki i stabilne checkpointy.
- [ ] Sprawdzenie dotychczasowych atrakcji na nowej geometrii i mapie.
- [ ] Pełny uzgodniony odbiór funkcjonalny, wizualny, urządzeń i wydajności.
- [ ] Dopiero osobna zgoda autora na main, push i wdrożenie sprawdzonej wersji.

## Bieżący następny krok

Łąka i ścieżka przyjęte. Uzupełnić/odebrać wieloklatkowe łamańce inspirowane
Ratajami (etap 4), następnie przygotować kompozycję B3 i grupowanie powtarzalnych
elementów. Duże jezioro/park pozostaje osobnym modelem, nie bajorkiem łąki.
Fizyczny telefon i strategia grupowania nadal wymagają dowodu przed pełną mapą;
nie budować całego B3 na podstawie samych statycznych miejsc i jednej panoramy.
