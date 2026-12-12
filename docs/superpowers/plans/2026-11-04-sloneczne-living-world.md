# Żywe Słoneczne — mieszkańcy, ptaki i zachowanie środowiska

Aktualna kolejność dalszych prac i kryteria parytetu: [Miasto — wizja i plan](2026-11-05-miasto-wizja-i-parytet.md).
Poniższe wpisy zachowują historię poprzednich etapów.

Decyzja autora2026-11-04: makieta całego osiedla zaakceptowana. Nie zmieniamy
geografii ani zaakceptowanej estetyki. Rozpoczynamy etap6 w oddzielnych porcjach,
nadal w podglądzie; bez zgody na main/push/deploy. AR zamrożone, dźwięk na końcu.

## Wymagania autora

- Nowy, bardziej ludzki model mieszkańca pasujący do miękkiej makiety: sensowna
  skala głowy, ciała, rąk, dłoni, nóg i butów, nie dawne manekiny z kapsuł.
- Jeden wspólny szkielet i zgodne stawy dla chodu, stania, siedzenia, wchodzenia
  na stopień, wsiadania/wysiadania oraz reakcji na wydarzenia. Role przez ubranie
  i rekwizyty, bez osobnego silnika animacji dla każdego zawodu.
- Role: mieszkańcy/pasażerowie, listonosz z rowerem i doręczaniem, rolnik przy
  łące/krowie, wędkarz. Bohater powieści i studentka spotykający się wcześnie rano
  na przystanku. Nie wymyślać ich imion, dialogu, ubioru kanonicznego ani godziny:
  przed sceną przeczytać odpowiednie fragmenty manuskryptu. Strój w studium jest próbą.
- Odświeżone modele ptaków, zachowujące start/lądowanie, szybowanie, machanie,
  złożenie skrzydeł i dotychczasowe zachowanie, w tym reakcję na zaćmienie.
- Zachować całą istniejącą symulację światła i pogody, tęczę, zaćmienie,
  fizykę/ruch wynikający z istniejących mechanizmów, balon oraz latające ptaki.
  Nie zastępować ich prostszymi dekoracjami tylko dlatego, że mapa jest nowa.

## Kolejność i warunki zakończenia

1. **Studium modeli:** osobny `art-lab.html?study=actors`, sześć ról, chód,
   oczekiwanie, siedzenie na prawdziwym siedzisku46cm, próba stopnia18cm i nowe
   ptaki w locie/na podłożu. Zatwierdzenie wyglądu przed wymianą całej populacji.
2. **Kontrakt nowego świata:** prawdziwe nawierzchnie, wysokości i przeszkody,
   drzwi/klatki, przystanki, strony drzwi pojazdów, perony, skrzynki, jezioro,
   dachy/maszty oraz uchwyty materiałów i świateł dla cyklu dobowego.
3. **Oryginalne środowisko:** adapter do istniejącego renderera i zegara, nie
   drugi zegar/słońce. Odbiór świtu, dnia, golden hour, nocy, deszczu/tęczy,
   zimy/śniegu oraz zaćmienia na nowej makiecie. Balon, dym i rośliny czytają
   ten sam wiatr. Zachować seed, checkpointy, sterowanie i reakcje świata.
4. **Jeden pełny przejazd:** klatka→połączony chodnik→przystanek→oczekiwanie→
   otwarte drzwi→wejście→jazda w pojeździe→wyjście. Bez teleportacji, przenikania
   przez szybę, wskakiwania przez koło lub przypisywania dwóch osób jednemu miejscu.
5. **Poranek powieści:** na działającym cyklu podróży i po kontroli manuskryptu,
   wyjście bohatera z21F, dojście na przystanek, spotkanie studentki, dalsza podróż.
   To kameralna scena obserwowana w świecie, nie przymusowy panel na starcie.
6. **Pozostałe role i populacja:** listonosz, rolnik, wędkarz; dopiero potem więcej
   ludzi. Instancjonowanie i ograniczenie prezentacji dalekich aktorów nie może
   spowalniać czasu symulacji, podróży ani terminów wydarzeń.

## Pułapki integracji potwierdzone w aktualnych źródłach

- `Weather`: opady ±150m i start na42m, chmury również mają stałą dawną domenę;
  osiedle690×460m ma budynki36m i wieżę66m. Parametryzować domenę, a opady
  lokalizować przy obserwowanym fragmencie zamiast mnożyć cząstki przez całą mapę.
- `Balloon`: dawna granica115m; zachować istniejące planowanie przelotu i zależność
  od wektora wiatru oraz pogody, zmienić zasięg i przeszkody.
- `Birds`: wykorzystać `setRoofs(roofs,masts)`, ale usunąć także zależność celów
  lotu od starego `LAKE/WORLD_HALF_SIZE`. Maszty nie są dachami do siadania.
- `DayNightCycle`: nowa makieta musi wystawić `DayNightHooks`, w tym lampy,
  okna, przystanki i stację. Nie rozjaśniać wszystkiego równocześnie jednym emissive.
- `Rainbow`: zachować przekazywanie słońca, wilgoci, opadu, wiatru i kamery,
  leniwe ładowanie oraz warmup. To nie sam kolorowy łuk przypięty do mapy.
- `EclipseTimeline/Schedule/WorldReaction`: zachować harmonogram, oświetlenie
  i reakcje ludzi/ptaków. Nie uruchamiać dwóch harmonogramów równolegle.
- `Fisherman/Postman/Train` mają jeszcze zależności od tras i miejsc starego layoutu.
  Autobus już przyjmuje konfigurację trasy/przystanków/przeszkód. Reużywać
  sterowniki i kontrakty stanów zamiast pisać wszystko od nowa.

## Pierwsza porcja wykonawcza

Nowe `MiniaturePeople`: sześć ról, nazwane stawy, deterministyczne pozy na podstawie
czasu, IK nóg, odrębne kolana/łokcie/dłonie i dynamiczne instancjonowanie. Model
175cm z głową23×27cm i rozstawem ramion45cm. Ubrania w stonowanej palecie makiety.
Nowy model mewy: zamknięte, miękkie bryły, kolor wierzchołków skrzydeł zamiast
nakładających się płaszczyzn, tryby machania/szybowania/siadania.

Studium pokazuje ruch na krótkich pętlach, nie jest nawigacją osiedla ani gotowym
wsiadaniem do autobusu. Dotychczasowi statyczni ludzie i produkcyjne ptaki
pozostają nietknięci do odbioru nowych modeli. Wygląd ludzi i ptaków wymaga
akceptacji autora; fizyczne telefony i budżet całej populacji jeszcze nie odebrane.

## Korekta po pierwszym odbiorze modeli — 2026-11-04

Autor zaakceptował ptaki. **Modeli ptaków nie zmieniamy w tej porcji.** Ludzie
nie są jeszcze zaakceptowani: sylwetka za mało ludzka, niewiarygodny chwyt
rekwizytów i dłonie wiszące przed siedzącą postacią.

Zakres poprawki: talia i miękkie barki zamiast pudełkowego tułowia/kulowych
zawiasów, zwężone rękawy, bardziej zaokrąglone buty, mniej regularna linia włosów
i drobna korekta twarzy. Wysokość175cm i skala głowy bez zmian; środki ramion
zbliżone do41cm zamiast45cm. Wspólna geometria i instancjonowanie zachowane.

Pozy: rzeczywisty kontakt otwartych dłoni z udami podczas siedzenia, naturalna
orientacja nadgarstka. Narzędzia odłożone poza obrys ławki przy siadaniu;
przy noszeniu chwyt za trzonek/uchwyt z zaciśniętymi palcami i osobną pozą
zajętej ręki, zamiast narzędzia przyklejonego do machającej dłoni.
To nadal studium póz — płynne odkładanie przedmiotu należy do przyszłych akcji.

Poprawka wykonana lokalnie. Kontakt dłoni z udami sprawdzany na rzeczywistej
geometrii, chwyt ma jawne kotwice i zgięte palce. Listonosz utrzymuje rękę przed
torbą, a pasek prowadzi przez bark i bok do torby. Plecak studentki przy siadaniu
staje obok ławki wraz ze swoimi paskami, nie przecina oparcia.

Weryfikacja celowana:13/13 testów postaci, sylwetki i studium; typecheck/build
oraz diff-check przechodzą. Oględziny wszystkich sześciu ról w IAB1066×954,
siedzenie również390×844; sprawdzone noszenie łopaty/wędki, odłożenie sprzętu,
torba, plecak i dłonie na udach. Po pełnym przeładowaniu brak nowych błędów
konsoli. W historii karty pozostał przejściowyReferenceError starej nazwy
`fishingGear` z pośredniego odświeżenia podczas przebudowy; w końcowych źródłach
i czystym uruchomieniu nie występuje. Ptaki bez zmian. Wygląd ludzi nadal do
odbioru autora, nie jest to wdrożenie całej populacji ani gotowy system podróży.

Kontrole pierwszej porcji:276/276 testów art-lab w37 plikach, typecheck/build
i diff-check przechodzą. Oględziny w jednej karcie IAB1066×954 oraz390×844:
wybór roli, galeria wszystkich sześciu, chód, czekanie, siedzenie, stopień i ptaki.
Stopy i siedzisko wizualnie połączone; przy siadaniu na podłożu skrzydła złożone
do tyłu, podczas machania oba poruszają się lustrzanie. Kadry nie chowają stóp
za przyciskami; brak overflow, nakładki błędów i błędów konsoli, jeden canvas.
Wygląd pozostaje do odbioru autora. Brak pomiaru wydajności docelowej populacji
i fizycznego telefonu. Ostrzeżenie dużej paczki laboratorium>500kB pozostaje jawne;
nie zmieniono limitów produktu. Nie podłączono jeszcze środowiska ani sceny powieści.

## Punkt 2 — kontrakt osiedla, 2026-11-04

Wykonany lokalnie fundament integracyjny, bez zmiany geografii, estetyki,
uruchamiania mieszkańców, pogody ani publikowania. `createSunnyQuarterStudy()`
udostępnia buforowane `getWorldContract()`: koszt przygotowania dopiero przy
pierwszym wywołaniu, bez skanowania świata w zwykłej pętli renderowania.

- `SunnyWorldContract`: wejścia wszystkich bloków i usług, oddzielne wysokości
  drzwi/progów, normalsy stron wejścia, P0/PT/kolej, pozycje oczekiwania i drzwi
  pojazdów. Transformacje usług odczytywane z rzeczywiście złożonych modeli.
  P0 nie ma jeszcze autobusu; jego drzwi to pozycja dokowania wzorca, nie
  stwierdzenie obecności pojazdu. Osobna konwencja osi produkcyjnego autobusu
  wymaga konwersji w adapterze. Szósta klatka pozostaje21/F.
- `SunnyWorldNavigation`: faktycznie rozdzielone nawierzchnie, powierzchnie ramp
  i peronów z geometrii, pełne przejścia odtworzone z namalowanych pasów,
  statyczne przeszkody i kontrola miejsca na obrys człowieka. Jezdnia/parking
  nie stają się dowolnie chodnikiem. Indeks przestrzenny ogranicza zakres zapytań.
- `SunnyWorldLandmarks`: dachy27 bloków i usług, wysokości i przeszkody dachowe,
  komin/RTV, oba zbiorniki wody, granice i jawny origin. Bezpieczne fragmenty
  dachów dla obecnego API ptaków nie obejmują pustego wnętrza łamańców.
  Opublikowany seed203071 dotyczy krajobrazu; nie oznacza jeszcze ujednolicenia
  wszystkich generatorów losowości świata.
- `SunnyWorldLighting`: istniejące materiały szyb, światło Ćmy i osobno lampka
  przeszkodowa RTV. Brakujące riggi ulic/przystanków/stacji i niezależne grupy
  okien jawnie niegotowe. Planowane obszary montażu nie są nowymi lampami;
  trzeba dobrać ich odsunięcie od jezdni i rozstaw w kroku3.
- Doręczanie: kotwice planowanego montażu przy klatkach, bez deklarowania
  nieistniejących modeli skrzynek. Faktyczne skrzynki i interakcje powstaną przy
  integracji listonosza, z kontrolą kolizji przy drzwiach.

Granice odbioru: brak globalnego wyszukiwania tras i zweryfikowanej podróży21F→P0,
brak kolizji ruchomych pojazdów, brak nawigacji po górnej galerii pawilonu.
Wejście klubu na piętrze nie może uznać chodnika pod galerią za poprawne dojście;
ma `supported:false`. Nawigacja jest statyczną migawką, do odbudowania po zmianie
geometrii. To nie jest jeszcze zmierzony wydajnościowo solver całego tłumu.
`localToPlanWorld`/`planWorldToLocal` dotyczą archiwalnego planu urbanistycznego,
nie macierzy świata Three.js. Kontraktu nie można serializować jako pocztówki:
zawiera funkcje i uchwyty zasobów; checkpoint musi przechowywać same dane.

Weryfikacja:22 nowe testy kontraktów, pełny art-lab303/303 w42 plikach,
typecheck/build przechodzą. Kontrola obejmuje wysokości P0/PT=.18m,
kolej=.775m, rampę kolejową=.41m w punkcie kontrolnym, normalsy drzwi i rotacje,
zachowanie wszystkich klatek, brak fikcyjnego oświetlenia nocnego i brak dostępu
do klubu przez parter. Po końcowej korekcie dodatkowo20/20 testów kontraktu
i terminalu. Build laboratorium909,48kB JS (ostrzeżenie>500kB pozostaje),
bez zmiany bramek produktu. Ten krok jest warstwą danych; nie oznacza nowego
odbioru wyglądu, wydajności tłumu, fizycznego telefonu ani release'u.

Następny krok:3 — adapter oryginalnego zegara, światła i pogody do nowego osiedla,
z jawnym montażem brakujących riggów; nie drugi, uproszczony silnik środowiska.

## Punkt 3 — środowisko na makiecie, 2026-11-04

**Działa w lokalnym laboratorium; do odbioru wizualnego autora. Nie jest gotowe
do merge'a/release'u.** Jedna scena, renderer, canvas, pętla i zegar na stronie.
Nowe `SunnyEnvironment` łączy oryginalne `ExperienceDirector`, `DayNightCycle`,
`Weather`, `EclipseTimeline/Schedule`, `Birds`, `Balloon`, `ChimneySmoke` oraz
leniwie ładowane `RainbowAtmosphere`. Nie importuje produkcyjnego `main.ts`.
Makietowe słońce/hemisphere i stary dym są wyłączone, nie świecą/ruszają obok
podłączonych kontrolerów. Lab używa oryginalnych efektów SSAO, selective bloom,
gradingu i SMAA w swoim łańcuchu renderowania, nie kopii wzorów fizyki.

Wykonane:

- Świt, dzień, złota godzina i noc, rzeczywista sezonowa deklinacja słońca,
  księżyc/gwiazdy/zorza zgodnie z oryginalnym kontrolerem. Lato/zima to na razie
  dwa jawne sezony próbne, nie nowy real-time/geolokalizacja. Sonda odbić jest
  przygotowana w neutralne południe jak w produkcyjnym warm-upie: otwarcie
  złotej godziny nie może utrwalić pomarańczowych odbić na cały późniejszy dzień.
- Rzeczywiste uliczne słupy/oprawy i świetlne plamy, oświetlenie obu przystanków
  oraz stacji. Maksymalnie4 uliczne+2 przystankowe+2 kolejowe PointLight; okna
  bez dodatkowych świateł fizycznych. Istniejąca osobna lampka wnętrza Ćmy
  zachowana i reaguje na noc, podobnie szyld/oprawa. Lampka RTV pozostaje osobna.
- Pięć niezależnych grup szyb korzysta z oryginalnego `CityRhythm`. Stały wybór
  około62% szyb może świecić wieczorem — nie wszystkie mieszkania naraz. Drzwi,
  klatki i współdzielona paleta szkła nie są rozświetlane. Materiały hooków muszą
  zachować tożsamość: adapter śniegu nie może ich klonować i odpiąć od kontrolera.
- Deszcz/śnieg mają stałą liczbę cząstek i lokalny obszar śledzący oglądane miejsce;
  chmury obejmują większą mapę bez zwiększania liczby. Opady do82m, chmury86–108m,
  nad obecną wieżą66m. Jawna kalibracja mgły dla odległych panoram=.08; nie
  zmienia gęstości w starym produkcie. Tryb mgły nadal ogranicza widoczność.
- Oryginalne narastanie/topnienie pokrywy i mokrość sterują nowymi materiałami:
  bielenie powierzchni skierowanych w górę oraz zmiana szorstkości mokrych
  powierzchni. Bez śniegu na pionowych ścianach, szybach i ludziach. To shaderowa
  adaptacja makiety, nie przeniesienie voxelowych brył czap śnieżnych.
- Korony drzew i oryginalny dym czytają wiatr pogody; stary prywatny kierunek
  makietowego dymu nie jest widoczny. Balon otrzymuje ten sam kierunek, granice
  prostokąta i profil80/103m, omijający obecne dachy/RTV.
- Oryginalny kontroler ptaków używa zaakceptowanego miękkiego modelu, nowych
  dachów/masztów i jeziora. Składanie skrzydeł/nóg odwzorowuje ciągłe `foldedness`,
  zamiast przeskoku między lotem i siadaniem. Zachowane reakcje na zaćmienie.
- Zaćmienie używa oryginalnej osi czasu i `eclipseClockAt`; zdarzenie naturalne
  płynnie dojeżdża zegarem przez `eclipseClockApproach`, bez komendy dla kamery.
  Oryginalny harmonogram nie uruchamia go pierwszego dnia ani dzień po dniu.
- Tęcza pozostaje oryginalnym efektem optycznym, zależnym od słońca, kamery,
  wilgoci i opadów; obszary wilgoci przeniesione nad nowe wody. Promise ładowania
  jest pojedynczy, z obsłużonym błędem — bez ponawiania importu co klatkę.

Sterowanie: zwinięte na starcie „Świat”, pory dnia/pogoda/lato-zima, zaćmienie,
pauza/wznowienie. To narzędzia laboratorium, nie docelowy panel startowy produktu.
Na390px wybór miejsc jest poziomo przewijany, zamiast zajmować cztery rzędy.
Zmiana pory dnia działa także podczas pauzy, bez pozostawienia starego światła.
Po opuszczeniu zaćmienia wraca wcześniejsze ręczne ustawienie pogody.

Powtarzalne kadry laboratoryjne: `seed`, `moment=dawn|day|golden|night`,
`weather=clear|cloudy|rain|snow|fog`, `season=summer|winter`, `freeze=1`,
opcjonalnie `eclipse=0..1`. Jawny tryb pogody przy otwarciu stosuje oryginalny
setter checkpointu (stan natychmiastowy), wybór na żywo zachowuje przejścia.
Seed dotyczy strumieni środowiska; statyczne nasadzenia nadal mają własne seedy
opisane w punkcie2. Nie jest to deklaracja pełnej migracji wszystkich starych
checkpointów pojazdów/scenek/pocztówek.

Weryfikacja:

-663/663 testów w72 plikach: art-lab, środowisko, Birds/Balloon, zegar i zaćmienia.
  Po końcowych poprawkach24/24 kontroli celowanych, w tym nowe testy zachowania
  domyślnego512px cienia w produkcie, jawnego2048px dla szerokiej makiety,
  zatrzymanego zegara i tożsamości materiałów świateł.
- Typecheck, build produktu, build art-lab i diff-check przechodzą. Build nie
  oznacza zaliczenia bramek rozmiaru ani benchmarku.
- IAB1066×954 oraz390×844: świt/dzień/złota godzina/noc, zimowe powierzchnie,
  opady przy pętli, kulminacja zaćmienia; zmiany widoków, High/Low i sterowanie
  porą dnia przy zatrzymanym czasie. Przywrócono zwykły viewport. Jedna karta,
  jeden canvas; końcowe czyste otwarcie bez błędów/ostrzeżeń konsoli, pustego
  ekranu, nakładki błędu i poziomego overflow. Usunięto nadmierną mgłę panoramy
  i niezamierzone ograniczenie jej cieni do512px po podłączeniu starego kontrolera.

**Otwarta blokada publikacji:** końcowy build produktu
`index-DYBBeV3x.js`250145B przy niezmienionym limicie245500B — przekroczenie4645B.
Opcjonalne rozszerzenia wspólnych kontrolerów kosztują bajty także stary produkt.
Nie podniesiono progu ani nie ogłoszono pełnego smoke/acceptance. Przed wydaniem
potrzebne wydzielenie/odchudzenie tego kosztu i ponowny pomiar. Laboratorium
`art-lab-BLoyqxtg.js`1252273B, oddzielny chunk tęczy11868B; znane ostrzeżenie
>500kB pozostaje. Nie są to liczby zaakceptowanego budżetu produkcji.

Pozostaje: odbiór wyglądu i płynności w ruchu, fizyczny telefon, pomiar GPU/p95
nowego zestawu, optyczny odbiór konkretnego widoku tęczy po przejściu opadu
w przejaśnienie oraz pełny naturalny przelot balonu/pełne zaćmienie w czasie.
Obejrzano stan kulminacji, nie cały96-sekundowy przebieg. Mieszkańcy pozostają
statyczną populacją makiety; UFO, podróże i pozostałe scenki nie zostały przez
ten adapter uznane za zmigrowane. Cyberpunk i pozostałe motywy nowej architektury
również wymagają osobnej integracji. AR nadal zamrożone, dźwięk na końcu.

Bez commita, merge'a, pushu ani deployu. Kolejna porcja funkcjonalna po odbiorze
środowiska:4 — jedna rzeczywista podróż od klatki do pojazdu; nie masowe
uruchomienie tłumu na niezweryfikowanych trasach.
