# Miasto — start kolejnego wątku

12 grudnia 2026 · Osiedle Słoneczne · lokalny punkt kontrolny `f6a370b`.
**Wizualne P2 zaakceptowane 12.12.2026. Następne jest P3, zieleń i podłoże.**
To nie jest wydanie produkcyjne. Piotr zatwierdza każdy etap osobno po obejrzeniu działającej sceny.

## Prompt do wklejenia

> Pracuj w istniejącym /Users/piotr/.codex/worktrees/city-scalability/voxel-diorama na codex/miasto-art-lab. Przeczytaj docs/miasto/HANDOVER.md i trzy podlinkowane dokumenty, obejrzyj wszystkie trzy PNG. Realizuj tylko wizualne P3 z ROADMAP.md w sunny-quarter. Pokaż mi działający fragment w jednej karcie oraz porównanie przed/po. Po P3 zatrzymaj się do mojej oceny. Bez merge, push i deployu.

Zaakceptowany pilot `pilot=1` obejmuje tylną elewację bloku 27 i fragment podwórka. Bez parametru pozostaje P0.

P2 zaakceptowane. [Otwórz blok 6](http://127.0.0.1:4190/art-lab.html?study=sunny-quarter&seed=20260722&moment=morning&weather=clear&freeze=1&pilot=2&facade=5). W tej samej karcie po kliknięciu sceny klawisze 1 i 2 pokazują blok 21, 3 i 4 blok 11, 5 i 6 blok 6. Pierwsze ujęcie każdej pary jest od strony wejść. Skróty działają tylko z parametrem `facade`. Do A/B zmień `pilot=2` na `pilot=1`. Zmiany dotyczą tych trzech adresów i zachowują próbkę P1 na 27.


## Jak wejść w projekt

1. Sprawdź `pwd`, `git status -sb`, `git log -2 --oneline`. Zwykły katalog projektu to inny checkout. Nie przełączaj go, nie resetuj zmian ani nie zakładaj, że lokalne commity są na serwerze.
2. Przeczytaj [kierunek artystyczny](ART_DIRECTION.md) i otwórz obrazy, następnie [etapy i kryteria odbioru](ROADMAP.md) i [techniczne zasady pracy](TECHNICAL_CONSTRAINTS.md).
3. Otwórz [Słoneczne U4](http://127.0.0.1:4190/art-lab.html?study=sunny-quarter). To pełna makieta 27 bloków w Art Lab, nie strona główna, historyczne próbki quarter/courtyard ani dawne ?layout=sloneczne. Najpierw utrwal bazę. Nie generuj kolejnej ilustracji zamiast działającego 3D.
4. Po odbiorze aktualizuj w tym miejscu stan, decyzję Piotra i następny krok. Nie dopisuj akceptacji za niego.

## Co zachować

Miasto wyrasta z „Kropli Rosy i Ostatniego Państwa”. Widz może przystanąć przy kiosku, obserwować okna albo iść wzrokiem za kimś do autobusu. Bez panelu startowego, przymusowego kadru i odtwarzacza. Bohater mieszka na dziewiątym piętrze w bloku 21, klatka F (szósta). Bohaterem przestrzeni jest całe osiedle.

Zachowaj układ U4: wysokie łamańce inspirowane Ratajami (parter + 11 pięter), niższe wyjątki i narożniki, dziedzińce, szkołę, pawilon, sklepik, Ćmę przy 24, RTV, ciepłownię, supermarket i pętlę za nim. Auta mogą wjechać między bloki; autobus pozostaje przy głównej ulicy. Jedna stacja kolejki. Łąka za blokami, bajorko i większe jezioro to dwa miejsca.

Poranny kurs 21/F do miasta około 08:00 działa w czasie świata. Nie oznacza to kompletnej wymiany pasażerów. **Listopadowe P0 parytetu i P1 symulacji to osobny plan.** Nie uznawaj za ukończone na podstawie istnienia modeli: kolejki z portalami, pełnych podróży, listonosza z psem, UFO i krowy z rolnikiem, kradzieży w sklepie, sezonowego wędkarza, Cyberpunku ani pozostałych funkcji pierwowzoru. Osobno wrócą rytmy mieszkańców, parkowanie i ruch uliczny, później ewentualnie Zielone i centrum. AR zamrożone, dźwięk na końcu.

Źródła: [plan U4](../superpowers/specs/2026-11-02-sloneczne-plac-u4.md), [transport U3](../superpowers/specs/2026-11-02-sloneczne-transport-u3.md), [wizja i parytet](../superpowers/plans/2026-11-05-miasto-wizja-i-parytet.md), [historia Art Lab](../../src/art-lab/README.md). Historyczne pomiary dotyczą opisanych tam próbek.
