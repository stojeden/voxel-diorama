# Osiedle Słoneczne Specyfikacja przebudowy

Aktualizacja 2026-11-02: geografię rozwija zatwierdzony [U2](2026-11-02-sloneczne-urban-plan-u2.md),
a kontrakt autobusów zastępuje [poprawka U3](2026-11-02-sloneczne-transport-u3.md).
**Nie realizować opisanej niżej historycznej linii przez P1/P2/P3 i południowej
pętli. Autobusy pozostają przy Słonecznej; wewnętrzne drogi są dla samochodów.**

Status: **specyfikacja zatwierdzona przez Piotra 2026-10-28**.
Potwierdzenie autora: „Zatwierdzam specyfikację.” Wcześniej zaakceptowano układ B3.
Dokument stanowi uzgodnioną podstawę developmentu. Pierwsza implementacja jest
dostępna do oceny na gałęzi `codex/osiedle-sloneczne`, pod `?layout=sloneczne`.
Akceptacja specyfikacji nie oznacza automatycznej zgody na publikację implementacji;
domyślny układ, main i produkcja nie zostały przełączone.
**AR jest zamrożone.**

## Cel i zakres

Przebudować obecne Miasto w Osiedle Słoneczne inspirowane książką Piotra Siwińskiego
„Krople Rosy”. Zachować zaakceptowaną estetykę, życie miasta i efekty, a zmienić
geografię, kompozycję zabudowy oraz transport. Jest to jedno większe, kompletne
osiedle na południowym skraju miasta, otwarte na późniejszą rozbudowę.

Teraz nie budujemy Zielonego, centrum ani czterech kopii istniejącej dzielnicy.
Dalsze przestrzenie są niewidoczne; zapowiadają je drogi i kolejka wychodzące ze
sceny. `?districts=4` pozostaje próbą renderera, nie docelową mapą.

## Zatwierdzony materiał wizualny

![Osiedle Słoneczne wariant B3](assets/2026-10-28-osiedle-sloneczne-b3.png)

- Obraz: `assets/2026-10-28-osiedle-sloneczne-b3.png`.
- SHA-256: `df8c3599b209434192aeba425a407e33c5f31c544603a03361af17a85b0de318`.
- Wersja B3 zawiera duży łamaniec na południowym zachodzie, pętlę odsuniętą na
  wschód oraz dodatkowy sklepik w klombie wewnątrz osiedla.
- Raster określa kompozycję, nie metry, wysokości, dokładną liczbę mieszkań ani
  geometrię skrętów. Liczba ikon autobusów nie określa wielkości floty.
- Wymagania tekstowe rozstrzygają niejednoznaczności rysunku: strzałki nie mogą
  uzasadniać jazdy po trawniku, a drobna etykieta nie jest dodatkowym przystankiem.
- Portale przy granicach sceny są wymaganiem dopisanym po obrazie B3; ich brak
  na rastrze nie jest poleceniem usunięcia ich z produktu.

## Książka i świadoma adaptacja

Źródło: dostarczony przez autora `Manuskrypt_Siwinski_Krople_Rosy.docx`.
Nie kopiować całego manuskryptu ani fabularnych spoilerów do repozytorium.

Potwierdzone w tekście: gęste żółte blokowisko z długimi łamanymi budynkami,
powtarzalne klatki i oznaczenie 21F, małe ogródki z żywopłotami, rozległa łąka
za domem bohatera, usługi na skraju osiedla, pobliska szkoła i autobus do centrum.
Opis podróży wymienia kolejno Słoneczną, Warszawską, Dworcową, przecięcie Polskiej,
okolice Sportowej i Wyszyńskiego. To kolejność podróży, nie zwymiarowana mapa.

Autor ustalił dla projektu południowe położenie Słonecznego. Szczegółowy układ
ulic i działek, kolejka miejska, jezioro, infrastruktura i smaczki są adaptacją.
Nie zakładać układu „Słoneczne → Zielone → centrum”: Zielone opisano jako inną
peryferyjną część miasta z długim dojazdem. Jego dokładne położenie ustalimy później.

## Geografia i kompozycja

1. Północ u góry planu; niewidoczna dalsza część miasta leży po stronie północnej.
   Przy przeniesieniu na świat zapisać jeden jawny transform plan → X/Z, z północą
   w +Z i wschodem w +X; sprawdzić zgodność z kamerą, słońcem i nazwami stron.
2. Słoneczna biegnie przy północnej krawędzi zabudowy. Zachować czytelny wjazd
   na osiedle, wlot/wyjazd miasta i kontynuację ku Warszawskiej/centrum.
3. Ulica osiedlowa przecina wnętrze; zabudowa znajduje się po obu stronach.
   Boczne drogi, krótkie dojazdy i parkingi tworzą połączoną sieć.
4. Łąka zajmuje otwarty południowy skraj. Nie zamieniać jej w parking, nową
   dzielnicę ani korytarz torów. Południowa elewacja kompleksu 21F ma otwarty widok.
5. Jezioro z parkiem pozostaje po wschodniej stronie, a wieża RTV i komin w
   bocznym narożniku infrastrukturalnym. Nie zasłaniają osi 21F → łąka.
6. Głównym tematem kadru jest całe wnętrze osiedla, nie mieszkanie bohatera.
   Bez obowiązkowego zbliżenia na 21F, ogromnego podpisu i narracyjnego panelu.

## Zabudowa i dojazdy

- Mieszanka długich łamańców oraz kilku pojedynczych prostych bloków (orientacyjnie
  około 4–5, jako wskazówka kompozycyjna B3, nie liczba kanoniczna ani twarda bramka).
  Nie wszystkie działki mają identyczny typ ani wysokość; nie zastępować osiedla willami.
- Klasyczny motyw: żółcie, ochra, beton, powtarzalna wielka płyta, oszczędne
  graffiti, tabliczki, ogródki, żywopłoty i drobne różnice użytkowania.
- Kompleks 21F: duży, ciągły budynek z kilkoma załamaniami i podobnymi klatkami,
  wiarygodny jako labirynt dla gościa. 21F jest adresem jednej klatki, nie liczbą
  pięter, indeksem tablicy ani nazwą wszystkich wejść.
- Wejścia i dojazd do 21F od strony osiedla; za budynkiem łąka, bez tylnej ulicy.
  Pętla autobusowa jest wyraźnie dalej, we wschodniej części zabudowy.
- **Każdy blok ma dojazd pojazdów**, a wejścia mają ciągłe dojścia piesze.
  Chodnik nie może udawać jezdni. Dostawy nie jadą przez klomb ani przystanek.
- Łamane budynki wymagają poprawnych połączeń skrzydeł, dachów, kilku wejść
  i obwiedni kolizji. Nie składać ich z przecinających się pełnych brył z oknami
  na wewnętrznych ścianach połączenia.
- Jedna tożsamość budynku nie wymaga jednej olbrzymiej geometrii GPU. Długi blok
  można renderować w segmentach zgodnych z istniejącym podziałem przestrzennym.

## Transport i granice sceny

| Element | Ustalony kontrakt |
| --- | --- |
| Kolejka miejska | Jedna stacja „Słoneczne” na północnym obrzeżu; trasa wychodzi poza scenę. To rozwinięcie obecnego pociągu, nie nowy niezależny renderer. |
| Linia przelotowa | Biegnie po Słonecznej, zatrzymuje się tylko przy P0, nie wjeżdża do osiedla. |
| Linia osiedlowa | Przyjeżdża od miasta, wjeżdża przez prawdziwe skrzyżowanie, obsługuje P1, P2 i P3, zawraca na odsuniętej wschodniej pętli i wraca. |
| P0 | Główny przystanek linii przelotowej z bezpiecznym dojściem do kolejki i osiedla. |
| P1–P3 | Trzy lokalizacje obsługi wnętrza; P3 przy pętli. Rozwiązanie słupków i stron jezdni w obu kierunkach ustalić na planie technicznym. |
| Samochody | Poruszają się po realnej sieci ulic, dojazdów i parkingów, nie po dekoracyjnych ścieżkach. |

Dwie linie autobusowe są zatwierdzonym zakresem. Rozsądny pierwszy wariant to po
jednym pojeździe na linię; nie dodawać trzeciej linii na podstawie liczby ikon.
Nie wymuszać dodatkowego postoju linii osiedlowej na P0, którego autor nie ustalił.

Szerokości ulic, obwiednie zakrętów, zatoki i perony wynikają z rzeczywistych
rozmiarów modeli pojazdów. Odległości na rastrze nie są podstawą fizyki ruchu.
Drogi obu linii muszą być ciągłe, z kierunkiem jazdy i miejscem na mijanie;
pojazdy nie przecinają skrzydeł budynków, zieleni, przystanków i siebie nawzajem.

### Portale kwantowe

- **Zachować istniejące portale kolejowe**, ich oprawę i poprawne przejście całego
  składu przez granicę. Obecny `PortalGlow` reaguje na pociąg; nie przedstawiać
  go jako gotowego systemu dla samochodów lub autobusów.
- Wlot i wyjazd drogowy zachowują motyw portali kwantowych jako wymaganie tej
  adaptacji; ich obsługa dopiero powstanie. Zaplanować spójną oprawę oraz osobną
  obsługę przekroczenia granicy dla pojazdów
  drogowych, zamiast usuwać portale w imię realizmu książki.
- Wyznaczyć dane przyłącza: stabilne ID, pozycja, kierunek/pasy, typ transportu,
  obszar ukrycia lub przekazania pojazdu, przyszły cel. Cele poza sceną są jawnie
  niezaimplementowane, nie wymagają zbudowania niewidocznego centrum.
- W tej wersji granica może stosować deterministyczny powrót/obieg poza widokiem;
  bez mignięć, duplikacji i zgubienia pasażerów. Efekt wizualny nie steruje zegarem
  ani logiką trasy. **Nie wprowadzać dylatacji czasu.**
- Kolejne dzielnice mają później podłączyć się do tych samych przyłączy. Nie
  wymagać wtedy od nowa losowania lub przemieszczania całego Słonecznego.

## Usługi i życie miejsca

- Przy Słonecznej: przychodnia, piekarnia, warzywniak, nocny i osobny spożywczy.
  Szkoła z własnym dojazdem i dojściem znajduje się w zachodniej części osiedla.
- Istniejący spożywczy **06:00–23:00** zachowuje charakter bezmarkowego sklepu
  osiedlowego oraz scenkę kradzieży przez UFO. Szyld nie jest cięty przez markizę.
  Po kradzieży zachować zaakceptowane wygaszenie witryny i cykl uzupełnienia.
- Nocny jest odrębnym lokalem, musi móc działać około 03:00. Dokładny harmonogram
  pozostałych nowych usług określić jawnie; nie zakładać, że wszystkie mają 06–23.
- **Nowy mały sklepik w klombie**: wolnostojący pawilon między blokami na zachód
  od ulicy osiedlowej, w pobliżu P2 i dojścia od 21F; krótka ścieżka i dostawy
  z istniejącego dojazdu. Bez marki. To dodatkowy punkt, nie zamiennik pawilonów.
  Jego dokładne godziny pozostają do ustalenia, bez niezamówionego nowego mechanizmu.
- Zachować krowę pasącą się na łące i jej scenkę porwania przez UFO. Między
  zdarzeniami krowa żyje na łące; nie wisi stale w promieniu. Scena sklepu i scena
  krowy mają oddzielne kotwice i zachowują istniejące reguły planowania zdarzeń.
- Zachować balon, jezioro i jego życie, listonosza z dostawami, mieszkańców,
  światła, pogodę, pory dnia/roku, zaćmienie, dym i wiatr oraz obecne motywy.
  Przenieść kotwice, nie wycinać funkcji dla łatwiejszego layoutu.
- Cyberpunk obejmuje nową zabudowę, sklepiki, transport i infrastrukturę bez
  przebijających balkonów i podwójnych brył. Nie zamienia wieży RTV w megablok.

## Architektura umożliwiająca dalszą rozbudowę

Rozszerzać obecny silnik tylko tam, gdzie wymaga tego Słoneczne. Nie budować
teraz uniwersalnego edytora miasta, backendu, systemu sieciowego streamingu ani ECS.

- Jedna deterministyczna definicja dzielnicy opisuje granice, budynki i skrzydła,
  wejścia, ulice i dojazdy, chodniki, przystanki, trasy, usługi i kotwice zdarzeń.
- Stabilne semantyczne identyfikatory, np. `sloneczne/building-21/entrance-f`,
  `sloneczne/stop-p2`, `sloneczne/shop-inner`, zamiast odwołań do indeksów tablic.
- Niezależne strumienie losowe po ID dzielnicy/obiektu, nie jedno RNG zależne od
  kolejności generacji. Dodanie nowej dzielnicy nie zmienia wyglądu starej.
- Zbudowane dane czytają wspólnie renderer, ruch, kolizje, LOD, światła,
  zdarzenia, tour i checkpointy. Nie utrzymywać drugiej ręcznej mapy do testów.
- Zachować komórki przestrzenne, workera, porcjowane uploady i zwalnianie GPU.
  Limit 48 dotyczy zestawów detalu, nie całej pamięci świata. Uwzględnić koszt
  geometrii bazowej, terenu, usług, świateł i Cyberpunku.
- Logika harmonogramów działa poza kadrem; rzadsza prezentacja nie zmienia
  zdarzeń, trasy pasażera ani losowości. Jeden aktywny renderer/canvas/pętla.
- Wersjonować layout i checkpointy. Stare punkty kamery odnoszą się do starej
  geografii: jawna migracja lub jawnie nieobsługiwana wersja, nie ciche odtworzenie
  nad pustą działką. Nie dodawać przy tym funkcji pocztówek.

## Odbiór i granice zakresu

Wymagane kadry: całość z góry, wnętrze osiedla przy P1/P2 i sklepiku, łamaniec
21F z dojazdem, widok ku łące, pętla z pełnym przejazdem, stacja/P0 i granice
z portalami. Obejrzeć dzień, noc, deszcz/śnieg i Cyberpunk na Low/High.

Warunki odbioru: dojazd do każdego bloku, poprawne wszystkie skrzydła i wejścia,
ciągłość obu linii i obu granic transportu, jedna stacja, brak kolizji i znikania,
spójne smaczki, stabilny powrót geometrii po oddaleniu oraz pamięć bez narastania
po powtarzanej trasie. Kamera automatyczna nadal natychmiast ustępuje użytkownikowi.

Budżety w aktualnych harnessach obowiązują; nie przepisywać historycznych
wartości z wrześniowych specyfikacji ani nie podnosić progów dla uzyskania PASS.
Używać p95, czasu CPU/GPU, pamięci i zimnego startu, nie samego FPS pod vsync.
Sprawdzić fizyczny iPhone/Safari i co najmniej jeden reprezentatywny Android;
mobilny viewport w desktopowym Chrome nie zastępuje takiego odbioru.

Poza zakresem: AR, Zielone, centrum, pocztówki, nowy dźwięk, nowe easter eggi,
rozbudowa eksperymentu leniwego zaćmienia i wielki refaktor niezwiązany z planem.
Nowe wymagania dopisywać oddzielnie, nie przy okazji budowy.

## Punkt startowy i znane ograniczenie

Baza produkcyjna: `f64d945` (2026-10-28), PR #3; 723 testy, zielone CI i Pages,
sprawdzony publiczny start/workery/kamera oraz mobilny viewport. AR nie weszło
do tego wydania. To zapis historyczny bazy, nie wynik przyszłej implementacji.

Pełny lokalny odbiór bazy: **11 PASS / 1 FAIL**. Otwarty test `postman-in-world`
ma 37,2% kontrastu ramy przy bramce 50%; problem odtworzono przed zmianami
skalowania. Nie został naprawiony ani objęty nowym odstępstwem. Istniejące wąskie
odstępstwo `postman-side` pozostaje odrębną decyzją. Nie przedstawiać przyszłego
odbioru jako całkowicie zielonego z pominięciem tego przypadku.

Realizacja według [planu prac](../plans/2026-10-28-osiedle-sloneczne.md).
