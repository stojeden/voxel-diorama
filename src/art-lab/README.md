# Fragment B3 — lokalne studium 3D

Nowi mieszkańcy i ptaki: http://127.0.0.1:4190/art-lab.html?study=actors.
Wybór sześciu ról, chód, czekanie, siedzenie i próba stopnia18cm; osobny widok
ptaków. To studium modelu i szkieletu, nie gotowa podróż ani scena powieściowa.
Istniejąca populacja i produkcyjne efekty nie zostały jeszcze podmienione.
Kontrakt zachowania środowiska i kolejne porcje: [Żywe Słoneczne](../../docs/superpowers/plans/2026-11-04-sloneczne-living-world.md).

Łąka: http://127.0.0.1:4190/art-lab.html?study=meadow — południowe tyły osiedla,
rozległy teren z rosą i nieregularnym bajorkiem. Szczegółowy fragment 220 × 255 m
przechodzi w tani daleki teren, zamknięty wizualnie poranną mgiełką, nie krawędzią
płytki. `getBounds()` celowo opisuje obszar kadrowania, nie cały daleki horyzont.
`MEADOW.seed`, `meadowPlacements()` i publiczne kotwice terenu/ścieżki/okna
zapewniają powtarzalność. Stałe pule: 12 500 kęp i 680 małych kropli.
Źdźbła są cienkie, segmentowane i zakrzywione; krople 2,5–5,5 mm promienia
dotykają rzeczywistych liści. Światło daje połysk, nie losowy generator błysków.
Istniejący blok pokazuje relację skali: **tylne okna ku łące, wejścia ku osiedlu**.
Ścieżka od wejścia obchodzi wschodni narożnik. Kadr „Z okna” jest przy rzeczywistej
szybie górnego piętra, nie wewnątrz symulowanego mieszkania. Bez integracji mapy,
nowej pogody, AR ani scenek. Po korekcie ścieżki osiem testów łąki, typecheck
i build laboratorium przechodzą. Ścieżka jest kolorem tej samej siatki gruntu,
nie nakładką konkurującą z nią o głębokość. To nie jest odbiór pełnej mapy na telefonie.

Gałąź `codex/miasto-art-lab`. Jedyny wzorzec: zatwierdzony
`docs/superpowers/specs/assets/2026-10-28-osiedle-sloneczne-b3.png`.
Nie jest to nowa propozycja urbanistyczna ani zamiennik całej dioramy.

Kolejność rozbudowy i bieżący stan:
[plan B3](../../docs/superpowers/plans/2026-10-29-b3-diorama-incremental.md).
Etap 1: http://127.0.0.1:4190/art-lab.html?study=family — krótki blok 8 × 5 m,
długi 24 × 5 m i narożny o obwiedni 24 × 16 m, wszystkie po cztery kondygnacje.
Można je oglądać razem lub osobno, z przodu, tyłu i góry. To studium architektury,
bez zagospodarowania podwórka (etap 2). `ArtMaterials.ts` jest wspólną paletą
wzorca i rodziny; modele nie skalują rozmiaru okien razem z długością budynku.

Etap 2: http://127.0.0.1:4190/art-lab.html?study=courtyard — jeden fragment
76 × 64 m z trzema blokami z tej rodziny, pawilonem, obrzeżnym dojazdem,
17 miejscami postojowymi i ośmioma statycznymi samochodami. Wnętrze piesze:
dojścia do siedmiu wejść i sklepu, cztery ławki, 26 drzew i grupowana zieleń.
`CourtyardLayout.ts` jest wspólnym źródłem obrysów i wykluczeń dla renderera
oraz testów; uwzględnia szerokości chodników, obrócone bryły i wolne podejście
do ławek. `CourtyardLandscape.ts` rysuje teren i instancjonowane wyposażenie,
`CourtyardStudy.ts` składa je z zatwierdzoną architekturą.
To podgląd do odbioru autora, nie całe osiedle. Bez ruchu aut, pogody i scenek.
40 testów próbki, typecheck i oba buildy przechodzą; obejrzano panoramę, ulicę,
górę i viewport 390 × 844. Nie jest to test fizycznego telefonu ani dowód
wydajności większej mapy — temu służy osobny etap 3 po akceptacji podwórka.

Etap 3: http://127.0.0.1:4190/art-lab.html?study=scale — próbka obciążeniowa
trzech obróconych kopii podwórka, nie docelowy plan osiedla. Przełącznik 1/3,
pełny/lżejszy obraz, panorama, średni kadr i ulica. Kopie współdzielą geometrie
i materiały, ale nie łączą wywołań rysowania między kwartałami. Przełącznik jednego
podwórka nie zwalnia pamięci klonów. Geometria identyczna w obu jakościach;
lżejszy obraz wyłącza SSAO, zmniejsza cienie 2048→1024 i DPR do 1.
Diagnostyka ma 45 klatek rozgrzewki i okno 180 próbek; p95 klatki obejmuje vsync,
CPU nie jest pomiarem GPU. Odczyty i ograniczenia zapisano w planie.
43 testy próbki i typecheck przechodzą. Fizyczny telefon i zapas GPU nadal otwarte;
nie należy uznawać tego za zgodę na budowę całej mapy ani migrację produktu.

Biblioteka miejsc, pierwszy zestaw:
http://127.0.0.1:4190/art-lab.html?study=services — spożywczy, piekarnia i serwis
rowerowy z małym placem. To osobny podgląd do odbioru autora, jeszcze bez osadzenia
w geografii B3. `createServicePavilions()` eksportuje budynki bez gruntu;
`createServicePlace()` dodaje pokazowy plac 34 × 26 m. Wspólne kotwice i części
geometrii: `SERVICE_PLACE`, `serviceEntrances()`, `serviceParts()`.
Sześć wejść, witryny z otworami w ścianach, zaplecze i pas dostaw, ławki i drzewa.
Prześwit markiz 2,65 m, drzwi 1,1 × 2,35 m, sylwetki 175 cm. Rowery i wnętrza
pokazują funkcję, nie działające sklepy. Markizy, drzwi i ludzie są statyczni;
bez godzin otwarcia, pogody i scenek. Istniejący sklep z UFO nie został zmieniony.
51 testów całego laboratorium (w tym 8 zestawu usług), typecheck i oba buildy
przechodzą. Nie jest to odbiór wydajności mapy ani projekt budowlany.
Po zgłoszeniu migotania chodnika: nawierzchnie mają rozłączne obrysy, pasy markiz
nie zachodzą na siebie, ściany nie dublują powierzchni podłogi. Trzy dodatkowe
testy regresji: łącznie 54 testy laboratorium. Autor potwierdził ustąpienie migotania.

Następny model biblioteki:
http://127.0.0.1:4190/art-lab.html?study=supermarket — supermarket 24 × 14 m
z pokazowym parkingiem 24 stanowisk, w tym dwóch szerszych. 9 statycznych aut,
10 drzew, dojście piesze 2,4 m z zebrą, pas manewrowy 6,5 m, zaplecze dostaw
i wiata z wózkami. `createSupermarketBuilding()` jest niezależny od otoczenia;
`createSupermarketStudy()` dodaje poglądowy teren 54 × 54 m. Układ w `MARKET`,
części w `marketBuildingParts()`, nawierzchnie w `marketPaving()`, zatoki
w `marketParking()`. `createMarketCars()` zapisuje obwiednie z faktycznych
geometrii i macierzy instancji; opony kończą się na asfalcie, auta mieszczą w zatokach.
63 testy laboratorium, w tym 9 marketu, typecheck i oba buildy przechodzą.
Bez integracji z miastem, działającego handlu, animacji drzwi/ruchu i pogody.
Autor odbiera wygląd przed wyznaczeniem miejsca na mapie; sama płynność tego
modelu nie zamyka bramki wydajności całej dioramy.

Komunikacja autobusowa:
http://127.0.0.1:4190/art-lab.html?study=transit — wiata z oczekującymi
pasażerami oraz osobny wariant pętli. `createBusShelter()` eksportuje konstrukcję
bez kafla. `createTransitStudy()` składa pokazy 32 × 22 m i 60 × 44 m; przełącznik
zmienia aktywny wariant w jednym rendererze. Z chodnika można obejrzeć ludzi pod
dachem, ławkę, rozkład i wolne miejsce na wózek. Autobus 8 m jest statycznym
wzorcem skali, a nie zamiennikiem produkcyjnego pojazdu. Pasażerowie również są
statyczni: późniejsze wsiadanie i synchronizacja z ruchem to osobny zakres.
Kotwice, części konstrukcji, miejsca oczekiwania i przykładowe dojścia są wspólne
dla geometrii i kontroli przestrzennych. Pętla sprawdzana jest z obwiednią autobusu,
nie tylko jego środkiem; nie oznacza to jeszcze działającej trasy w mieście.
Odbiór techniczny tej porcji: 72/72 testy art-lab, typecheck i build produktu.
Oba warianty obejrzane przy 1100 × 853 i 390 × 844, bez przepełnienia poziomego
i błędów konsoli; jeden canvas. Fizyczny telefon pozostaje otwarty.
Autor zaakceptował wiatę po korekcie drzwi i szyldu (`0ce169b`); ludzie zostają
do wspólnego etapu poprawy sylwetek i animacji na końcu prac.

Kolejka miejska:
http://127.0.0.1:4190/art-lab.html?study=rail — osobny model przystanku
Osiedle Słoneczne z dwuczłonowym składem, bocznym peronem, zadaszeniem,
pasażerami i małą kasą. Dojście oraz rampa są od strony osiedla, bez przejścia
przez tory. To statyczne studium miejsca i skali; bez jazdy, wymiany pasażerów,
sprzedaży biletów ani zmiany pociągu w produkcie. `createRailStation()` pozwala
osadzić infrastrukturę bez kafla pokazowego, `createRailTrain()` eksportuje skład,
a `createRailStudy()` dodaje poglądowe otoczenie. Styl pozostaje wspólny z B3.
Kontrola: 82/82 testy laboratorium, w tym 9 kolejki; typecheck i oba buildy.
Kadry Stacja/Peron/Kasa/Tory/Z góry oraz ręczny obrót sprawdzone w przeglądarce,
także przy 390 × 844. Jeden canvas, brak błędów konsoli i przepełnienia poziomego.
To nadal model do odbioru autora, nie integracja transportu ani test telefonu.

Szkoła:
http://127.0.0.1:4190/art-lab.html?study=school — duża szkoła w układzie L,
parter i dwa piętra, niższa sala gimnastyczna oraz boisko. `createSchoolBuilding()`
eksportuje budynki bez terenu pokazowego; `createSchoolStudy()` składa całe miejsce.
Sala odsunięta od szkoły o 5 m, z niższym przeszklonym łącznikiem. Okna
uwzględniają rzeczywistą widoczność elewacji i wewnętrzny narożnik skrzydeł.
Osobne kadry wejścia, boiska, łącznika i góry. Układ jest modelem biblioteki B3,
nie nową geografią osiedla. Bez lekcji, symulacji uczniów, pogody i zmian produkcji.
Ludzie pozostają wzorcami skali; wspólna przebudowa ich wyglądu jest odłożona.
Kontrole: 91/91 testów laboratorium (9 szkoły), typecheck i oba buildy.
Obejrzano 1507 × 954 i 390 × 844; jeden canvas, brak nakładki błędu,
przepełnienia poziomego i błędów aplikacji. Nie jest to test fizycznego telefonu
ani akceptacja wydajności całej mapy. Model czeka na odbiór autora.

Wieża RTV:
http://127.0.0.1:4190/art-lab.html?study=tower — własny symbol Miasta inspirowany
smukłą sylwetką berlińskiej wieży i infrastrukturą nadawczą, nie replika zabytku.
Trzon, obła głowica z rzeczywistym pasem szkła i iglica; ciepła paleta B3.
Założenie autora: to infrastruktura nadawcza lat 60.–70., postawiona na polu
przed późniejszym osiedlem. Matowy beton, stalowe pomosty i techniczna iglica,
nie nowa atrakcja turystyczna. Chronologia fikcyjna, bez deklarowania repliki
konkretnej wieży; bez kosztownego, losowego postarzania całego materiału.
Wieża bez szyldu i tablicy nad wejściem. Oznaczenia w bibliotece mają uzasadniać
się funkcją (np. nazwa sklepu lub przystanku), nie być domyślną dekoracją.
`createBroadcastTower()` eksportuje model bez kafla, `createTowerStudy()` dodaje
dojścia, zaplecze techniczne i teren pokazowy. Nie zmienia produkcyjnej wieży
ani jej zachowania w Cyberpunku. Nie dodaje działającej windy i wnętrz głowicy.
Kontrole: 99/99 testów laboratorium (8 wieży), typecheck i oba buildy;
1507 × 954 oraz 390 × 844, bez błędów konsoli i przepełnienia, jeden canvas.
Pas szkła i lampka szczytowa mają test rzeczywistej widoczności, nie tylko obecności
w drzewie sceny. Autor odbiera wygląd; test fizycznego telefonu pozostaje otwarty.

Ciepłownia:
http://127.0.0.1:4190/art-lab.html?study=heating — duży zakład przemysłowy
z kotłownią, kominem, niższym zapleczem, ogrodzeniem i parkingiem.
`createHeatingPlant()` eksportuje zakład bez terenu pokazowego,
`createHeatingStudy()` składa całość do odbioru. Osobna furtka piesza i brama
pojazdów mają prowadzić do odpowiednich wejść i placu technicznego.
Bez dekoracyjnego szyldu, integracji pogody i zastępowania produkcyjnej ciepłowni.
Następną uzgodnioną porcją jest osobny sklep nocny — jeszcze nie rozpoczęty.

Uruchom `npm run dev -- --host 127.0.0.1 --port 4190 --strictPort`, a następnie
http://127.0.0.1:4190/art-lab.html. Jedna karta, jeden renderer.
Widoki: dziedziniec, ulica, tył, góra; ręczna kamera natychmiast przerywa zmianę kadru.
Przycisk szkicu otwiera oryginalne B3, nie kolejną wygenerowaną koncepcję.

Ćma: http://127.0.0.1:4190/art-lab.html?study=night-shop — osobny osiedlowy
pawilon 8 × 6 m, ściany 3,5 m, drzwi klienta i dostaw 1,2 × 2,4 m.
Własny geometryczny znak ćmy i szyld o naturalnych proporcjach; alkohol na
półkach, papierosy za ladą, regał przekąsek, lodówka, sprzedawca i klienci.
`nightShopParts()` i `nightShopEntrances()` opisują geometrię; metrowy
`nightShopWalkPaths()` omija wyposażenie i prowadzi przez oba wejścia.
`createNightShop()` nie zawiera terenu, `createNightShopStudy()` dodaje
pokazowy fragment 22 × 18 m. Obie funkcje przyjmują `withSigns=false` do testów.
Ręczny podgląd dzień/noc zmienia oświetlenie i lokalne materiały modelu;
jedno światło bez cieni. Nie określa godzin otwarcia i nie zmienia sklepu z UFO.
Bez osadzenia na mapie i publikacji. Estetyka jest kontynuacją B3, nie nową
koncepcją obrazkową; nazwa i znak pozostają do odbioru autora.

Pawilony z POZ: http://127.0.0.1:4190/art-lab.html?study=pavilion — jeden
połączony zespół usługowy inspirowany przekazanymi zdjęciami pawilonów osiedlowych.
Przychodnia na parterze, klub na piętrze, zewnętrzne schody i galeria;
niższy ciąg witryn mieści aptekę, warzywniak, kiosk, artykuły z Niemiec,
bar mleczny oraz zabawki. Wspólna architektura zamiast oddzielnych kiosków.
To model B3 z czytelną funkcją lokali, nie rekonstrukcja konkretnego adresu
ani projekt medyczny/budowlany. Wejście POZ bez schodów; teren i wyposażenie
służą odbiorowi skali i logiki połączeń przed osadzeniem na dużej mapie.
`pavilionParts()` opisuje rzeczywiste instancje, `pavilionEntrances()` kotwice
drzwi, `pavilionPaving()` powierzchnie dojść, a `pavilionWalkPaths()` ich szerokość.
`createPavilion()` oddziela budynek od terenu `createPavilionStudy()`;
`withSigns=false` pozwala sprawdzić geometrię bez środowiska przeglądarkowego.
Zespół 46,4 m szerokości, poziom klubu 3,72 m i 20 stopni; teren 64 × 40 m.
Siedem testów modelu; łącznie 126 testów art-lab, typecheck i oba buildy przechodzą.
Sprawdzono panoramę, POZ, klub i sklepy w IAB oraz układ 390 × 844;
odbiór autora, fizyczne urządzenie i mapa pozostają oddzielnymi krokami.

Zakres: teren 16 × 16 m, fragment kremowo-żółtego bloku, mały osobny zielony
sklepik, zaokrąglone warstwowe drzewa, krzewy, ścieżki i ławka. Wymiary elewacji
są interpretacją 3D poglądowego rzutu B3, nie dokumentacją budowlaną z książki.
Bez zewnętrznych modeli; geometria proceduralna, powtarzalne elementy instancjonowane.
To studium wyglądu, bez ruchu miasta, scenek, pogody i pełnego cyklu oświetlenia.

Blok ma cztery opracowane elewacje: front z balkonami, spokojniejsze szczyty po
jednym pionie mniejszych okien oraz tył z oknami mieszkań i pionem doświetlenia
klatki w osi wejścia. To spójny szkic architektoniczny, nie zweryfikowany rzut
mieszkań. `FacadeLayout.ts` emituje te same części okien, które sprawdzają testy.

Skala sklepiku została skorygowana po odbiorze autora: zamiast budki 2,5 × 2,1 m
jest pawilon 5,5 × 4,5 m (24,75 m² obrysu; ok. 21,84 m² wewnątrz). Ściany mają
3,25 m, drzwi 1,1 × 2,35 m, a prześwit pod markizą co najmniej 2,65 m. `ShopLayout.ts`
jest wspólnym źródłem wymiarów i kotwicy dojścia. Wnętrze ma półki, ladę i wolne
przejście; trzy sylwetki 175 cm pokazują skalę przy obu wejściach i za ladą.
Testy mierzą rzeczywistą geometrię ludzi i sprawdzają wolne miejsce sprzedawcy,
markizę/szyld oraz brak kolizji przeniesionych drzew ze sklepem. To studium
proporcji, nie projekt budowlany ani certyfikacja przepisów.

`Layout.ts` jest wspólnym źródłem kotwic drzwi, ścieżek i wolnej przestrzeni ławki.
Rośliny uwzględniają obwiednię, nie tylko punkt posadzenia. Korony mogą znajdować
się nad ścieżką; pień i niska roślinność nie mogą blokować przejścia.

Kontrole: `npm run typecheck`, `npx vitest run src/art-lab`.
Osobny build: `npx vite build --config vite.art-lab.config.ts`.
Zwykły build produktu nie importuje tego entry. Pliki istniejącego miasta i jego
renderer pozostają nietknięte; żadnej migracji, merge'a ani publikacji.
Płynność tego małego fragmentu nie stanowi dowodu wydajności całego osiedla.

Kontrola ciepłowni (2026-10-30): 108/108 testów art-lab, typecheck i oba buildy
przechodzą. Przejrzano panoramę, wejście, instalacje i parking oraz układ
390 × 844; bez poziomego przepełnienia i bez błędów/ostrzeżeń konsoli w sesji.
Teren 84 × 70 m, hala 34 × 20 × 13 m, komin 46 m, 12 miejsc i sześć aut.
Dym to stała pula 18 instancji z demonstracyjnym dryfem, nie integracja pogody.
Testy obejmują rzeczywiste obwiednie aut, kontakt kół i stóp z podłożem,
dostępność bram i powtarzalność animacji. Fizyczny telefon i wydajność pełnej
mapy pozostają osobnymi zadaniami; ta kontrola dotyczyła ciepłowni, nie Ćmy.

### Łamańce inspirowane Ratajami — 2026-10-31

Podgląd: `art-lab.html?study=ribbons`. Wariant niski ma 5 kondygnacji / 15 m,
wysoki 11 / 33 m; grubość obu 9 m, długość osi w rzucie około 72 / 96 m.
To interpretacja typologii, nie rekonstrukcja konkretnego budynku. Jeden ciągły
korpus, wielokrotne załamania, elewacje zewnętrzne, klatki, okna i nadbudówki.
Obudowane projekcje loggii nie są fizycznymi wycięciami w ścianach.

Sprawdzone: oba warianty, wspólny widok i rzut, elewacja i tył, obrót kamery,
390 × 844 bez poziomego przepełnienia; jeden canvas, bez błędów/ostrzeżeń konsoli
i nakładki błędu. 143/143 testów art-lab, typecheck i oba buildy przechodzą.
Końcowy przebieg testów wykonano z `--maxWorkers=1`; równoległa powtórka
przekroczyła 5-sekundowy timeout istniejącego testu animacji łąki (bez zmiany
jego asercji ani limitu). To ograniczenie tej sesji, nie zaliczony pomiar GPU.
Niezależny przegląd geometrii doprowadził do korekt cokołu, pasa klatki
i odstępów przy załamaniach; po oględzinach uzupełniono rytm okien niskiej bryły.
Build art-lab nadal ostrzega o paczce ponad 500 kB; limitu nie zmieniano.
Entry zwykłego miasta nadal `index-vUnzvOvy.js` (245 364 B).

Nie jest to jeszcze całe osiedle ani dowód jego wydajności. Następny krok:
rozmieszczenie w większym terenie zgodnie z B3, następnie jeden złożony kwartał.
Fizyczny telefon i profilowanie pełnej mapy nadal otwarte. Bez main/push/deploy.

### Pierwszy złożony kwartał — 2026-10-31

Podgląd: `art-lab.html?study=quarter`. Dwa zaakceptowane modele mieszkalne
(niski łamaniec i krótszy względem niego blok 24 m), sklepik, 18 miejsc
parkingowych (9 zajętych), pętla dojazdowa, droga wyprowadzona na oba boki,
27 drzew, ławki i południowe przejście w łąkę. Skala modeli 1:1; teren próbki
143 × 172 m nie określa rozmiaru całego przyszłego osiedla.

`QuarterLayout.ts` jest wspólnym źródłem rozmieszczenia, kotwic drzwi, obrysów
i komunikacji. `StaticBoxBatch.ts` scala identyczne pudełkowe detale różnych
modeli z tym samym materiałem; nie przenosi szkła ani animowanej roślinności.
`QuarterPaving.ts` odejmuje przecinające się fragmenty przed scaleniem nawierzchni.
Grunt ma jedną poziomą powierzchnię; podstawa zawiera tylko boki, co usunęło
widoczne z dużej odległości na małym ekranie migotanie trawnika.

Oględziny: panorama, podwórko, sklepik, kierunek łąki, rzut, obrót/przerwanie
kadrowania, pełny/lżejszy obraz oraz 390 × 844 i powrót do 1100 × 853.
Jedna karta i canvas, bez błędów/ostrzeżeń konsoli, nakładki błędu i poziomego
przepełnienia. Chodnik przy sklepie skorygowany tak, by pełną szerokością
omijał auta i ściany; parkingi stykają się z drogą bez pasków trawy.

160/160 testów art-lab (`--maxWorkers=1`), typecheck i oba buildy przechodzą.
Istniejący test łąki przekroczył wcześniej 5 s: zachowano kontrolę każdego
wierzchołka, zastępując kosztowny matcher per wierzchołek jednym wynikiem na
atrybut. Nie zwiększono timeoutu ani nie pominięto geometrii. Testy nowego kwartału
obejmują rzeczywiste powierzchnie, pełne szerokości dojść, parkowanie, nasadzenia,
kontakt z gruntem i brak poziomego dekla pod trawą. Utility batchingu ma osobne
testy transformacji świata, materiałów, warstw i wykluczeń.

Build art-lab: 800,64 kB JS, znane ostrzeżenie ponad 500 kB pozostaje. Produkt
nadal buduje entry `index-vUnzvOvy.js` (245 364 B); nowy kwartał nie jest importowany
przez produkt. Bez main/push/deploy. To odbiór kompozycji próbki, nie pomiar FPS/GPU,
fizyczny telefon, pełne B3 ani powrót pogody, ruchu i scenek. Pełna zaakceptowana
łąka z rosą/bajorkiem pozostaje w `?study=meadow`; tutaj tylko pas przejściowy.
## Poranny dojazd 21/F → P0 → centrum

W `art-lab.html?study=sunny-quarter` bohater idzie z 21/F do północnego P0.
Autobus do centrum otwiera drzwi o 08:00 i odjeżdża poza zachodnią krawędź.
Południowy P0 pozostaje przystankiem w kierunku pętli. Scena jest częścią
zegara osiedla: nie ma odtwarzacza i nie steruje kamerą. Normalny podgląd
liczy minuty w rzeczywistym tempie, a `review=1&fastClock=1` przywraca
krótki cykl do testów oświetlenia, bez porannego przejazdu.
Do oglądania podjazdu użyj `&view=stops&clock=07:59:52&weather=clear`.
