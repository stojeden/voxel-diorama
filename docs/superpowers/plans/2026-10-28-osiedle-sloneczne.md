# Osiedle Słoneczne Plan prac

Status: **pierwszy funkcjonalny podgląd do oceny autora; odbiór końcowy otwarty**.
Specyfikacja zatwierdzona przez Piotra 2026-10-28, po wcześniejszej akceptacji B3.
Implementacja na `codex/osiedle-sloneczne`, baza main `f64d945`.
Podgląd: http://127.0.0.1:4190/?layout=sloneczne — jedna scena i jeden renderer.
Bez tego parametru pozostaje dotychczasowe miasto. Bez merge'a, pushu i deployu.

## Stan pierwszego podglądu — 2026-10-28

- [x] Dane Słonecznego: scena 320 × 320 m, 18 skrzydeł / 10 grup mieszkalnych,
  pięć samodzielnych bloków, duży pięcioskrzydłowy 21F na południowym zachodzie.
- [x] Połączone jezdnie i dojścia, dojazd do każdej grupy, szkoła, usługi,
  sklepik wewnętrzny, jezioro, łąka oraz odsunięta wschodnia pętla.
- [x] Łączenia skrzydeł bez wewnętrznych elewacji, wspólna paleta i dachy,
  stabilne semantyczne ID oraz deterministyczne przygotowanie danych.
- [x] Dwie niezależne linie autobusowe (3 przystanki osiedlowe / 1 przelotowy),
  jedna stacja kolejki, osiem aut, osobne drogowe przejścia portalowe.
- [x] 755 testów w 85 plikach, typecheck i build przechodzą. Limity bez zmian.
- [x] Kontrola przeglądarkowa: jeden canvas, ruch pojazdów, przeciąganie kamery,
  dzień, noc z deszczem, Cyberpunk, Low/High oraz viewport 390 × 844; zero błędów.
- [x] `browserSmoke` dla dotychczasowego, domyślnego miasta: exit 0 na `22bb7b8`,
  podpisany build `index-DA8GbH74.js` 245 169 B; `browserErrors: 0`.
  Pomiar nocnego przystanku 56,52 FPS to odczyt tej próby, nie obietnica 60 FPS.

Po tym odbiorze poprawiono wyłącznie rozdziały tekstowe trasy nowego layoutu
(„Stacja Słoneczne” zamiast starych nazw); 3 testy tego modułu, typecheck i build
przechodzą. Pełny `browserSmoke` dotyczy wskazanego wyżej commita, nie późniejszej
korekty podpisów. Nowy entry ma 245 364 B, nadal poniżej 245 500 B.

Przykładowe odczyty High (nie benchmark zapasu): panorama 729 draw calls /
658 949 trójkątów / 363 geometrie; Cyberpunk 537 / 684 851 / 363.
Nie jest to dowód stałego FPS ani pełny odbiór specyfikacji. Historyczne checklisty
poniżej pozostają bramkami końcowego odbioru, nie deklaracją zakończenia całości.

Otwarte: pełne scenki UFO i porwania krowy na nowej mapie, pory roku i checkpointy,
pełny cykl portali obserwowany w normalnym tempie, fizyczne Safari/iPhone i Android,
p95/CPU/GPU oraz dłuższa rezydencja i zimne powroty. Znany czerwony test czytelności
roweru nie został uchylony ani naprawiony tym zadaniem. Auta obsługują dwie główne
trasy, nie każdą boczną odnogę; pierwszeństwo pieszych wymaga osobnej kontroli.
Słupki nie są kompletną parą w obu kierunkach na każdym przystanku. Dodanie sąsiada
ma przygotowane przyłącza, ale test pełnej stabilności checkpointu pozostaje otwarty.
Jawne `world=voxel` nie stanowi odebranego wariantu nowej architektury.

Źródło wymagań: [specyfikacja](../specs/2026-10-28-osiedle-sloneczne-design.md)
i [zaakceptowany obraz B3](../specs/assets/2026-10-28-osiedle-sloneczne-b3.png).
Wymagania tekstowe są nadrzędne wobec niedokładności szkicu. AR zamrożone.

## Zasady wznowienia

1. Sprawdź `git status`, aktualny main, instrukcje repozytorium i cudze zmiany.
   Baza planu to `f64d945`; nie zakładaj, że pozostanie aktualnym HEAD.
2. Przeczytaj spec i obejrzyj B3. Nie implementuj wcześniejszych obrazów A/B/B2.
3. Użyj osobnej gałęzi/worktree zgodnie z aktualnymi instrukcjami. Nie przenoś
   nieopublikowanych gałęzi AR. Nie zmieniaj domyślnego produkcyjnego layoutu przed
   zatwierdzeniem kompletnego podglądu; zastosuj odwracalny wybór layoutu.
4. Audyt ma być ograniczony do mapy, zależności i rzeczywistych usterek. Wykorzystaj
   istniejące testy. Bez tygodnia benchmarków przed pierwszym widocznym fragmentem.
5. Każdy etap kończy się jednym krótkim podsumowaniem: co gotowe, dowód, otwarte
   ograniczenie, następny krok. Aktualizuj checkboxy i rewizje, nie dopisuj deklaracji
   PASS bez uruchomienia. Nie zmieniaj limitów ani zaakceptowanej estetyki po cichu.
6. Kod, merge, push i deploy mają osobne znaczenie. Ten plan nie daje automatycznej
   zgody na publikację przyszłych zmian. Po podglądzie poproś o odbiór.

## Etap 0 Ustalenie bazy i planu metrycznego

- [ ] Sprawdź aktualne `WorldLayout`, `CityModel`, rodziny, kotwice scenek, trasy,
  `Bus`/`Train`/pasażerów, `PortalGlow`, kamerę i checkpointy. Zapisz krótką listę
  miejsc wymagających adaptacji, bez audytu całego repozytorium.
- [ ] Ustal transform szkicu na X/Z, północ +Z i południową łąkę. Wymiary świata
  dobierz do obwiedni istniejących modeli, nie do liczby pikseli na PNG.
- [ ] Przygotuj prostą mapę danych/obrysów: sieć dróg, każdy dojazd, skrzydła,
  piesze połączenia, P0/P1–P3, kolejka, pętla i obszary portali. Sprawdź łuki
  autobusu oraz rozdzielenie 21F/pętli zanim powstanie detal elewacji.
- [ ] Zapisz aktualne budżety z wykonywalnych harnessów i wynik bazowy. Przyjmij
  jawnie istniejący czerwony test roweru jako otwarty, nie nową regresję i nie PASS.

Wyjście: mały plan techniczny z mierzalnym dojazdem i spójną siecią; bez nowych
dzielnic i bez kolejnej swobodnej reinterpretacji zaakceptowanego B3.

## Etap 1 Dane dzielnicy i poprawny łamaniec

- [ ] Wyodrębnij minimalną definicję dzielnicy, stabilne ID, przyłącza i wersję
  layoutu. Zachowaj adaptery istniejących modułów, zamiast przepisywać silnik.
- [ ] Dodaj budynek wieloskrzydłowy z wieloma wejściami, poprawnym dachem,
  pomijaniem wewnętrznych ścian i zgodnymi obwiedniami LOD/kolizji.
- [ ] Rozdziel tożsamość logiczną dużego bloku od przestrzennych segmentów
  renderowania. Uniknij olbrzymiego bufora, który blokuje porcjowany upload.
- [ ] Zrób pierwszy widoczny wycinek: duży łamaniec 21F, ogródki, dostęp od
  osiedla, mały sklepik w klombie, fragment ulicy i południowa łąka.
- [ ] Pokaż wycinek w normalnym rendererze, dzień/noc i Cyberpunk. Sprawdź wejścia,
  kontakt z gruntem oraz powrót segmentów z workera; bez wielkiej serii pomiarowej.

Wyjście: jeden działający reprezentatywny fragment. Korekty zgodności z B3 są
częścią etapu; znaczącą zmianę kompozycji pokaż autorowi przed powielaniem.

## Etap 2 Całe osiedle i sieć dostępu

- [ ] Rozmieść łamańce i kilka pojedynczych bloków (orientacyjnie około 4–5) według
  B3, z różnicami wysokości i oszczędną żółtą paletą klasycznego motywu.
- [ ] Zbuduj połączoną sieć Słonecznej, wjazdu, ulicy osiedlowej, dojazdów,
  parkingów i chodników. Każdy blok otrzymuje realny dojazd i dojścia do klatek.
- [ ] Umieść odsuniętą wschodnią pętlę, szkołę, pas usługowy, osobny nocny,
  istniejący spożywczy 06–23 i nowy wewnętrzny sklepik z dojściem/dostawami.
- [ ] Przenieś jezioro/park, komin i RTV zgodnie z kompozycją, chroniąc widok na
  łąkę i istniejący charakter miejsca. Nie dodawaj nowych wnętrz ani systemu handlu.
- [ ] Kontroluj każdy obrys jezdni/skrzydła/ścieżki i bezpieczną przestrzeń dla
  autobusu; nie ukrywaj braku dostępu dekoracyjnym chodnikiem.

Wyjście: cała scena jest poprawna przestrzennie i gotowa na prawdziwy ruch.

## Etap 3 Transport i portale

- [ ] Kolejka miejska: jeden przystanek Słoneczne, peron i dojście od P0, ciągła
  trasa z zachowanym portalowym przejściem wszystkich wagonów przez granicę.
- [ ] Przystosuj istniejącą logikę autobusu do dwóch niezależnych tras/instancji:
  przelotowa tylko Słoneczna/P0; osiedlowa P1/P2/P3 i wschodnia pętla, powrót do miasta.
- [ ] Ustal położenie słupków w obu kierunkach, drzwi, miejsca oczekiwania i
  przejścia pasażerów. Pojazd nie zatrzymuje drzwi na zebrze ani po złej stronie.
- [ ] Włącz ruch aut po rzeczywistej sieci, z poprawnym pasem i respektowaniem
  przystanków, przejść i innych pojazdów. Bez nowego pełnego symulatora ruchu.
- [ ] Zachowaj istniejące portale kolejowe, a dla wlotów/wyjazdów drogowych dodaj
  planowaną oprawę kwantową i osobny kontrakt granicy pojazdu. Nie traktuj reakcji
  `PortalGlow` na pociąg jako implementacji samochodów.
- [ ] Przetestuj ukrycie/przekazanie i deterministyczny powrót pojazdu: zero
  duplikacji, mignięć i utraty logicznego stanu. Przyłącza są gotowe na przyszły
  cel dzielnicowy, choć obecnie nie istnieje on jako wyrenderowana przestrzeń.

Wyjście: można obejrzeć pełne kursy obu autobusów, kolejki i ruch drogowy z granicami.
Nie ma zbudowanego centrum za portalem ani zmiany szybkości czasu symulacji.

## Etap 4 Życie i efekty na nowej mapie

- [ ] Przenieś listonosza, cele dostaw, mieszkańców, stacje oczekiwania, zwierzęta,
  wodę i pozostałe kotwice na stabilne ID nowego layoutu.
- [ ] Krowa pasie się na południowej łące; zachowaj jej porwanie oraz oddzielną
  kradzież towarów w istniejącym spożywczaku. Sprawdź ich pełne przebiegi.
- [ ] Zachowaj 06–23, markizy, czytelne szyldy i stan po kradzieży. Nocny jest
  osobny. Nie zmieniaj godzin nowego sklepiku bez jawnej decyzji.
- [ ] Sprawdź balon, dym/wiatr, pogodę, pory roku, światła, zaćmienie i wszystkie
  motywy na nowej geometrii; szczególnie brak przebijania elementów w Cyberpunku.
- [ ] Zaktualizuj tour/kadry/statusy i wersję checkpointów. Bez panelu startowego,
  automatycznego skupiania na 21F i odbierania użytkownikowi kamery.

Wyjście: nowe Słoneczne zachowuje dotychczasową funkcjonalność, nie tylko zabudowę.

## Etap 5 Ograniczony odbiór i poprawki

- [ ] Jednostkowe testy zmienionych kontraktów: segmenty i połączenia, wejścia,
  dojazdy, trasy i przystanki, przekroczenia portali, stabilność seedów/ID.
- [ ] Test dodania sztucznego sąsiada jako danych: istniejące ID, wygląd,
  harmonogramy i checkpoint Słonecznego pozostają niezmienione. Nie buduj sąsiada.
- [ ] Typecheck i testy projektu, potem wszystkie nazwane fazy odbioru. Raportuj
  znany test roweru oddzielnie; nie wyłączaj go i nie dopisuj cichego odstępstwa.
- [ ] Jedna zaplanowana seria renderów i pomiarów na czystej rewizji: Low/High,
  dzień/noc, pogoda, Cyberpunk, granice portali i kilka powrotów przez całe osiedle.
  Mierz startup, p95, CPU/GPU, geometrię, draw calls, programy i pamięć/rezydencję.
- [ ] Zmierz także panoramę i zimne odtworzenie segmentów; sam ciepły kadr 60 FPS
  nie dowodzi zapasu. Przy porównaniu baseline/kandydat kontroluj stan i kolejność.
- [ ] Odbiór na fizycznym iPhonie/Safari i reprezentatywnym Androidzie; jeśli
  brakuje urządzenia, oznacz brak dowodu i poproś autora o ten konkretny test.
- [ ] Popraw rzeczywiste błędy i ponów dotknięte testy. Bez uruchamiania całej
  wielominutowej serii po każdej zmianie podpisu, koloru lub pojedynczej ścieżki.

Wyjście: krótki uczciwy odbiór, kadry i konkretna rekomendacja, nie niekończąca się
pętla pomiarów ani deklaracja, że każdy parametr jest szybszy.

## Etap 6 Podgląd autora i dopiero później publikacja

- [ ] Udostępnij jedną instancję podglądu; pokaż całość, 21F, sklepik, pętlę,
  przejazdy, oba rodzaje portali, scenki i Cyberpunk. Nie mnoż kart z rendererami.
- [ ] Zbierz zatwierdzenie kompletnej adaptacji lub zamkniętą listę korekt.
- [ ] Dopiero po zgodzie przełącz domyślny layout, usuń zbędne ścieżki przejściowe
  i odśwież aktualny opis projektu. Nie przepisuj historycznych raportów jako nowych.
- [ ] Commit/PR/merge/push/deploy zgodnie z osobną zgodą i obowiązującymi kontrolami.
  Publikuj sprawdzony artefakt, potwierdź wersję i zachowanie na publicznym adresie.

## Warunek ukończenia

Zatwierdzone B3 działa jako spójne Słoneczne z dojazdami, dwiema liniami autobusowymi,
jedną stacją kolejki, zachowanymi portalami i smaczkami. Można później dołączyć
nową dzielnicę bez przebudowy całego osiedla. Braki dowodowe i znane ograniczenia
są nazwane; AR i dalsze dzielnice pozostają poza zakresem tego zadania.
