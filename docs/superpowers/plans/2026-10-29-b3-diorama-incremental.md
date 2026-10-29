# B3 — stopniowa budowa nowej dioramy

Status: kolejność zaakceptowana przez Piotra 2026-10-29; **etap 1 w podglądzie,
czeka na odbiór autora**.
Gałąź: `codex/miasto-art-lab`. Bez merge'a, pushu i publikacji.
Podstawa: zatwierdzony [szkic B3](../specs/assets/2026-10-28-osiedle-sloneczne-b3.png)
i zaakceptowana estetyka próbki 3D (`42bcb0e`, cztery elewacje `220d139`).
Nie tworzymy alternatywnego stylu ani kolejnych obrazków koncepcyjnych.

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
- [ ] Odbiór autora trzech wariantów.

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

Przed rozpoczęciem: korekta proporcji wzorca zgłoszona przez autora. Sklepik
5,25 m² był zbyt małą budką; zastąpiono go pawilonem 5,5 × 4,5 m bez skalowania
drzwi/bloku. Wspólna jednostka metr, sylwetki dorosłych 175 cm, realna przestrzeń
na półki, ladę, obsługę i dojście. Estetyka B3 i rodzina bloków pozostają bez zmian.
Przy każdej kolejnej usłudze weryfikować funkcjonalny obrys i człowieka wewnątrz,
nie tylko ładny kadr z góry. Korekta nie oznacza realizacji całego etapu 2.

- [ ] Dwa–trzy zatwierdzone bloki, wejścia, dojazd i parking, sklepik i zieleń.
- [ ] Ciągłe dojścia do drzwi; rośliny nie blokują jezdni, chodników i mebli.
- [ ] Kompozycja dobrze wygląda z poziomu mieszkańca i w panoramie.
- [ ] Odbiór autora przed powielaniem zasad.

## 3. Próba większej skali — bramka przed budową całości

- [ ] Kilka budynków/podwórek; pomiar kosztu w ustalonych porównywalnych kadrach.
- [ ] Uproszczenia zachowują rytm balkonów i charakter fasad z daleka.
- [ ] Obrót, zbliżenie i powrót nie powodują migotania ani gwałtownego ubożenia.
- [ ] Kontrola telefonu; ograniczenia i brak dowodów zapisane jawnie.

Nie budujemy całej mapy przed rozstrzygnięciem tej bramki.

## 4. Zabudowa całego B3

- [ ] Łamańce, pojedyncze bloki i 21F według zatwierdzonej geografii.
- [ ] Wspólne elementy, ale zróżnicowane wnętrza kwartałów, nie kopie trawników.
- [ ] Odbiór kompozycji i dostępności całego osiedla.

## 5. Miejsca charakterystyczne — osobne porcje

- [ ] Szkoła i boisko.
- [ ] Pas usługowy i osiedlowe sklepy.
- [ ] Jezioro i park.
- [ ] Pętla i kolejka.
- [ ] RTV i ciepłownia.

Każde miejsce najpierw osobno, potem w relacji z otoczeniem; bez zmiany stylu B3.

## 6. Życie miasta i końcowy odbiór

- [ ] Stopniowe podłączanie istniejących mieszkańców i transportu.
- [ ] Pogoda, noc, motywy, scenki i stabilne checkpointy.
- [ ] Sprawdzenie dotychczasowych atrakcji na nowej geometrii i mapie.
- [ ] Pełny uzgodniony odbiór funkcjonalny, wizualny, urządzeń i wydajności.
- [ ] Dopiero osobna zgoda autora na main, push i wdrożenie sprawdzonej wersji.

## Bieżący następny krok

Odbiór etapu 1 przez autora: zebrać zamkniętą listę uwag do trzech brył.
Nie rozpoczynać etapu 2 bez odbioru rodziny bloków.
