# Słoneczne U2 — jezioro w łące i rozdzielenie sklepów

Aktualizacja transportu: [U3 — autobusy tylko przy Słonecznej](2026-11-02-sloneczne-transport-u3.md).
Zatwierdzone budynki/jezioro/sklepy pozostają; dawna południowa pętla
i autobusowe przystanki wewnętrzne z rysunku U2 zostały odwołane przez autora.

2026-11-02. **Plan U2 zatwierdzony przez Piotra: „jest super zatwierdzam”.**
Akceptacja obejmuje przedstawiony wariant **26 adresów**, jezioro w łące,
spożywczy w dawnej lokalizacji Ćmy i Ćmę obok 24. To podstawa kolejnych porcji
implementacji, nie odbiór gotowego świata ani zgoda na main/push/deploy.
Podstawa: [U1](2026-11-02-sloneczne-urban-plan.md); pozostaje zachowane bez
przepisywania dawnej propozycji. [Mapa U2](assets/2026-11-02-sloneczne-urban-plan-u2.html)
i [dane U2](assets/2026-11-02-sloneczne-urban-plan-u2.json).

## Zatwierdzone zmiany

1. Jezioro łączy się krajobrazowo z południową łąką. Nie ma już osobnego
   prostokątnego parku wodnego między osiedlem a infrastrukturą. Środek wody
   X=177, Z=−183 m, promienie 38/31 m; całe jezioro wewnątrz otwartej łąki.
   Naturalny brzeg, rośliny i ewentualne zadrzewienia mają nie tworzyć nowej
   ściany zamykającej widok z budynku 21. Małe bajorko łąki pozostaje osobne.
2. Piesza trasa z osiedla do stanowiska wędkarza i odgałęzienie od wschodniego
   końca budynku 21. To ścieżki, nie tylna ulica. Wędkarz ma w przyszłości
   przechodzić spacerem i łowić nad tym jeziorem, nie teleportować się na łowisko.
   Ruch postaci i harmonogram nie są teraz implementowane. Stanowisko przy
   X=137, Z=−181 m ma ok. 2 m odstępu od wody, bez ścieżki wpadającej do jeziora.
3. Miejsce dawnego jeziora zajmują **dwa dodatkowe proste bloki 25 i 26**,
   jako interpretacja wielkiej płyty w zatwierdzonej estetyce, nie nowe wille.
   Każdy: proponowane 48 × 9 m, 5 kondygnacji, 5 klatek A–E. Nowy wariant
   wymaga parametryzacji, nie skalowania starego modelu. Ulica na Z=55 m
   zostaje przedłużona do obsługi obu bloków; między nimi pozostaje zieleń.
4. Spożywczy 06–23 zajmuje dawną lokalizację Ćmy: X=120, Z=138 m. Supermarket
   zostaje na północnym wschodzie, ale sklepy nie stoją już bezpośrednio obok
   siebie. Zachować osobny charakter i scenkę UFO; nie łączyć obydwu sklepów.
5. Ćma trafia obok budynku 24, na wschodni bok: X=133, Z=29 m. Wejście/dostawy
   od kolektora, małe podejście/placyk, a nie wejście wprost w drzwi klatki.
   Trzeba później uwzględnić okna mieszkań, światło szyldu i kolejkę klientów;
   brak zgody na całonocne widowisko pod balkonami.

## Zatwierdzona liczba adresów

Obowiązuje **26 numerów**, bo bloki 25 i 26 dodano do wcześniejszych 24.
Zatwierdzenie U2 zastępuje wcześniejszą roboczą liczbę 23–24; nie przenosimy
dwóch starych bloków zamiast nowych. Budynek 21 i jego klatka F pozostają bez
zmian; nadal trzy duże łamańce 7/14/21. Zachowane pliki mapy i JSON są migawką
przedstawioną do akceptacji; ten zapis potwierdza jej odbiór, nawet jeśli sama
migawka zawiera wcześniejszą etykietę „do zatwierdzenia”.

## Sprawdzenie i ograniczenia

Niezależny audyt: 26 unikalnych adresów, brak przecięć blok–blok, blok–ulica,
blok–rezerwa usługi, rezerwa–rezerwa i rezerwa–ulica. Dodatkowe bloki i obie
przeniesione usługi mieszczą się bez zmniejszania reszty. Ścieżki o szerokości
1,5 m omijają budynki/usługi i pętlę autobusową; nie wprowadzają ruchu samochodów
za budynkiem 21. Po kontroli odsunięto koniec ścieżki od brzegu o dodatkowe 2 m.

Ścieżki przecinają ulice: przejścia dla pieszych, krawężniki, dostępność,
roślinność nad wodą i trasy aktorów trzeba dopiero zaprojektować. To nie jest
odbiór ruchu, bezkolizyjności całej symulacji, przepisów lub wydajności.
Zmiany wyłącznie w dokumentacji i schemacie. Bez zmian `src/`, produkcji,
merge'a, pushu i deployu. U1 zachowane do porównania.

Powtórka brzegu po korekcie: oś ścieżki ok. 2,07 m od wody; przy szerokości
1,5 m zostaje ponad 1,30 m suchego brzegu. Mapa sprawdzona przy 736/390 px,
26 oznaczeń, działający wybór 26, bez poziomego przepełnienia i błędów konsoli.
Suma SHA-256 danych po korekcie:
`fd445d5852b6360ecafb94c6ae133f87249b7c2f43236aa5edc062a50b85c006`.
