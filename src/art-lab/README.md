# Fragment B3 — lokalne studium 3D

Gałąź `codex/miasto-art-lab`. Jedyny wzorzec: zatwierdzony
`docs/superpowers/specs/assets/2026-10-28-osiedle-sloneczne-b3.png`.
Nie jest to nowa propozycja urbanistyczna ani zamiennik całej dioramy.

Uruchom `npm run dev -- --host 127.0.0.1 --port 4190 --strictPort`, a następnie
http://127.0.0.1:4190/art-lab.html. Jedna karta, jeden renderer.
Widoki: dziedziniec, ulica, tył, góra; ręczna kamera natychmiast przerywa zmianę kadru.
Przycisk szkicu otwiera oryginalne B3, nie kolejną wygenerowaną koncepcję.

Zakres: teren 16 × 16 m, fragment kremowo-żółtego bloku, mały osobny zielony
sklepik, zaokrąglone warstwowe drzewa, krzewy, ścieżki i ławka. Wymiary elewacji
są interpretacją 3D poglądowego rzutu B3, nie dokumentacją budowlaną z książki.
Bez zewnętrznych modeli; geometria proceduralna, powtarzalne elementy instancjonowane.
To studium wyglądu, bez ruchu miasta, scenek, pogody i pełnego cyklu oświetlenia.

Blok ma cztery opracowane elewacje: front z balkonami, spokojniejsze szczyty po
jednym pionie mniejszych okien oraz tył z oknami mieszkań i pionem doświetlenia
klatki w osi wejścia. To spójny szkic architektoniczny, nie zweryfikowany rzut
mieszkań. `FacadeLayout.ts` emituje te same części okien, które sprawdzają testy.

`Layout.ts` jest wspólnym źródłem kotwic drzwi, ścieżek i wolnej przestrzeni ławki.
Rośliny uwzględniają obwiednię, nie tylko punkt posadzenia. Korony mogą znajdować
się nad ścieżką; pień i niska roślinność nie mogą blokować przejścia.

Kontrole: `npm run typecheck`, `npx vitest run src/art-lab`.
Osobny build: `npx vite build --config vite.art-lab.config.ts`.
Zwykły build produktu nie importuje tego entry. Pliki istniejącego miasta i jego
renderer pozostają nietknięte; żadnej migracji, merge'a ani publikacji.
Płynność tego małego fragmentu nie stanowi dowodu wydajności całego osiedla.
