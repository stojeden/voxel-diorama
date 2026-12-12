# Słoneczne U3 — autobusy przy Słonecznej, nie między blokami

## Najnowsza korekta autora — wspólny plac i zewnętrzna ciepłownia

2026-11-02: autor akceptuje kierunek układu („no i elegancko”, „a tak to wszystko
leży”) z następującymi zmianami do dalszego rozmieszczenia:

- **Supermarket i pętla za nim tworzą jeden wspólny teren handlowo-transportowy**
  przy Słonecznej. Usunąć wrażenie dwóch odizolowanych działek: wspólna kompozycja
  placu, ciągłe chodniki, spójna zieleń i czytelne przejście sklep–przystanek.
- Wspólny plac nie oznacza wspólnego toru ruchu: wydzielić pętlę autobusową,
  parking klientów, dostawy sklepu i bezpieczne dojścia. Autobusy nie zawracają
  między zaparkowanymi autami; pasażerowie nie czekają na jezdni pętli.
- **Ciepłownię wysunąć dalej na zewnętrzny skraj, na wysokość pętli** zamiast
  pozostawiać w dotychczasowym południowo-wschodnim położeniu U2/U3. Zachować
  pełny obiekt, działkę 84 × 70 m, ogrodzenie, bramy i parking; osobny dojazd
  techniczny spoza placu pasażerskiego, bez przejazdu ciężarówek przez kolejkę
  do autobusu. Zachować bufor zieleni od sklepu, przystanku i mieszkań.
- Nie przesuwać automatycznie RTV razem z ciepłownią; autor wskazał ciepłownię.
  Po przeniesieniu sprawdzić sens jej połączeń infrastrukturalnych i rur.
- **Reszta zatwierdzonego układu zostaje**: 26 adresów, trzy łamańce, 21/A–H,
  jezioro w łące, sklepy osiedlowe i autobusy wyłącznie przy głównej drodze.

Korektę rozrysowano w [U4 — wspólny plac](2026-11-02-sloneczne-plac-u4.md).
Pełna działka zakładu i bufor wymagają granic 690 × 460 m. Rysunek/JSON U3
i poniższe pomiary pozostają migawką **sprzed tej korekty**, nie dowodem nowej
lokalizacji. Kod i podgląd 3D pozostają nietknięte.

## Baza U3 przed powyższą korektą

2026-11-02. Decyzja autora: rezygnujemy z autobusu wewnątrz osiedla,
pętla ma być na uboczu głównej drogi. **Ta reguła zastępuje dawny kontrakt
autobusu przez P1/P2/P3 i południowej pętli.** Geografia U2 poza transportem
pozostaje zatwierdzona: 26 budynków, jezioro w łące, lokalizacje sklepów.

[Schemat U3](assets/2026-11-02-sloneczne-urban-plan-u3.html) i
[dane planistyczne](assets/2026-11-02-sloneczne-urban-plan-u3.json).
Dokładne osadzenie pętli poniżej to propozycja techniczna do obejrzenia;
nie jest jeszcze projektem ruchu ani nowym działającym światem.

## Kontrakt transportowy

- Autobusy poruszają się po Słonecznej i po własnym przyłączu/pętli.
  **Żadna trasa autobusowa nie wjeżdża w wewnętrzne ulice osiedla.**
- Usuwamy przystanki wewnętrzne P1/P2/P3. Zostaje P0 przy głównej drodze
  i nowy PT przy pętli. Dawnych identyfikatorów nie używać potajemnie do
  odtworzenia starych checkpointów nad nową geografią.
- Linia przelotowa pozostaje na Słonecznej. Wcześniejsza linia osiedlowa
  kończy bieg na bocznej pętli zamiast objeżdżać bloki; nie dodajemy kolejnej
  linii ani pojazdu. Rozkłady i dokładne strony zatrzymania czekają na etap ruchu.
- Samochody mieszkańców, dostawy, służby i pojazdy obsługi nadal korzystają
  z dojazdów, ulic i parkingów wewnątrz. **Nie zmieniamy ich w same chodniki.**
- Każdy blok zachowuje obsługę samochodową i niezależne dojścia piesze.
  Dojście do autobusów jest piesze, bez prowadzenia pasażera przez tor.

## Proponowane miejsce pętli

Wschodni skraj Słonecznej, na południe od samej jezdni, ale poza zabudową
wewnętrzną: środek X=282, Z=139 m, promień osi 18 m, jezdnia 7 m.
Wjazd od Słonecznej: (282,165) → (282,157). Pętla ma własny teren,
nie wykorzystuje parkingu supermarketu i nie przecina torów kolejki.

Żeby zmieścić rzeczywistą rezerwę bez ruszania zaakceptowanych budynków/usług,
wschodnia granica planu przesuwa się z X=260 do X=310 m: **570 × 460 m**
zamiast 520 × 460 m. To pas 50 m pod przyłącze transportowe i dojście,
nie nowe bloki/dzielnica. Słoneczna i linia kolejki nadal wychodzą poza scenę.

Stara południowa pętla znika. Usuwamy tylko jej ślepy odcinek dojazdowy
od (10,−87) do (105,−87); zachowujemy dojazd do bloków 19/20 od ulicy Z=−45 m
i resztę wewnętrznych kolektorów. Zwolnione miejsce nie jest automatyczną
rezerwą na kolejny budynek — może pozostać zielenią przy przejściu w łąkę.

Rezerwa chodnika do PT: (136,100) → (151,100) → (252,100) → (306,110)
→ (306,139), szerokość 2 m. Trasa od osiedla przechodzi przez kolektor X=145 m,
na południe od supermarketu i wokół południowej/wschodniej strony pętli.
Przejście przez kolektor wymaga zaprojektowania. Nie prowadzić tej trasy północną
stroną Słonecznej: wymuszałoby to dwa zbędne przekroczenia głównej drogi.
To rezerwa ciągu, nie dowód gotowej dostępności.

## Kontrole i granice

Zewnętrzny obrys pętli: X=260,5…303,5 m, Z=117,5…160,5 m. Mieści się
w rozszerzonym terenie; odstęp od działki supermarketu co najmniej 28,5 m,
od osi toru 34,5 m. Przyłącze łączy pętlę z jezdnią bez pasa trawy.
Chodnik po wschodniej stronie pętli ma 1,5 m odstępu od jej zewnętrznej krawędzi.
Budynki i usługi zachowują pozycje U2. Nie zasymulowano jeszcze obwiedni
autobusu, skrzyżowania, przejścia dla pieszych, wiaty ani kolejek pasażerów.

Dotychczasowe U1/U2 i ich rysunki pozostają historycznymi migawkami;
południowej pętli oraz wewnętrznych przystanków z tych rysunków nie realizować.
Zmiany dotyczą dokumentacji i schematu, nie `src/`, produkcji czy rendererów.
Bez merge'a, pushu i deployu. AR nadal zamrożone.

Kontrola końcowa: 14/14 odcinków ulic w jednej połączonej sieci; dojście do PT
omija supermarket z min. 4 m zapasu i pętlę z min. 1,5 m, nie przecina Słonecznej.
Pozostaje jedno lokalne przejście przez kolektor. Sprawdzono mapę 736/390 px,
wybór budynku 21, 26 obrysów, brak P1/P2/P3, brak przepełnienia i błędów konsoli.
SHA-256 danych: `cdc9da5bd4b4ab0c70dfc57fbedd7e7330840c74c5c2b36136949c4885f0ed5d`.
