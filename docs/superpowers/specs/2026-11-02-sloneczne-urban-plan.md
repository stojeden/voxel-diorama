# Osiedle Słoneczne — propozycja urbanistyczna U1

Aktualizacja: autor zatwierdził [wariant U2](2026-11-02-sloneczne-urban-plan-u2.md)
z 26 adresami, jeziorem w łące i zmianą lokalizacji sklepów 2026-11-02.
U1 pozostaje historycznym porównaniem; nie jest obowiązującą geografią.

Data: 2026-11-02. **Do zatwierdzenia przez Piotra. To nie jest implementacja
nowego świata 3D ani zatwierdzona zmiana geografii.** Rozwinięcie relacji B3
i późniejszej decyzji autora o 23–24 adresowanych budynkach.

Podgląd: [mapa 2D](assets/2026-11-02-sloneczne-urban-plan.html).
Dane: [U1 JSON](assets/2026-11-02-sloneczne-urban-plan.json).
Metry, północ +Z / na górze schematu, wschód +X. Nie importować U1 do produktu
przed odbiorem tego planu.

## Kompozycja

**24 budynki mieszkalne; duże łamańce 7, 14 i 21.** Pozostałe 21 to proste
bloki różnych długości, nie domki i nie kopie gotowego podwórka. Jeden numer
obejmuje cały budynek, nie pojedyncze skrzydło. Propozycja terenu: **520 × 460 m,
239 200 m²**, około 2,34 razy powierzchnia dawnego 320 × 320 m. Nie jest to
deklaracja zmierzonej wydajności. Wysokość kondygnacji mieszkaniowej: 3 m.

- Północ: kolejka z jedną stacją, P0 i Słoneczna wychodząca poza scenę.
  Peron/rampa od strony osiedla, bez dojścia przez tor.
- Północny zachód: szkoła i spokojniejsza zabudowa 1–6.
- Zachodni środek: wysoki łamaniec 7 i niższe bloki 8–12, z zielonymi wnętrzami.
- Północny wschód: pawilony POZ/handel, Ćma, spożywczy i supermarket.
- Wschodni środek: łamaniec 14, bloki 13/15/16/23/24 i park z jeziorem.
- Południe: niższe bloki 17–22; wschodnia pętla i boczny południowo-wschodni
  narożnik RTV/ciepłowni, nie przed oknami 21.
- Łąka od Z = −127 m na południe: bez nowych bloków i tylnej ulicy. Krowa/UFO,
  bajorko i ścieżki to kotwice późniejszego osadzenia zaakceptowanego krajobrazu.

## Adresy i parametry

Wymiary prostych bloków opisują obrys; łamańców — rozpiętość osi X i grubość.
To **parametry przyszłych wariantów**, nie skala transformacji obecnych modeli.
Długości 32/40 m, głębokość 9 m i niski ośmioklatkowy łamaniec wymagają później
rozszerzenia rodziny. Nie są gotowymi assetami i nie wolno ich uzyskać przez
rozciąganie zatwierdzonych okien, drzwi i balkonów.

| Numer | Typ | Obrys / rozpiętość | Kondygnacje | Klatki |
| --- | --- | --- | --- | --- |
| 1 | Prosty | 40 × 9 m | 5 | A–D |
| 2 | Prosty | 32 × 9 m | 5 | A–C |
| 3 | Prosty | 24 × 5 m | 4 | A–C |
| 4 | Prosty | 24 × 5 m | 4 | A–C |
| 5 | Prosty | 32 × 9 m | 5 | A–C |
| 6 | Prosty | 24 × 5 m | 4 | A–C |
| 7 | Duży łamaniec | 96 m / 9 m | 11 | A–H |
| 8 | Prosty | 24 × 5 m | 4 | A–C |
| 9 | Prosty | 32 × 9 m | 5 | A–C |
| 10 | Prosty | 24 × 5 m | 4 | A–C |
| 11 | Prosty | 32 × 9 m | 5 | A–C |
| 12 | Prosty | 32 × 9 m | 5 | A–C |
| 13 | Prosty | 32 × 9 m | 5 | A–C |
| 14 | Duży łamaniec | 96 m / 9 m | 8 | A–H |
| 15 | Prosty | 24 × 5 m | 4 | A–C |
| 16 | Prosty | 32 × 9 m | 5 | A–C |
| 17 | Prosty | 24 × 5 m | 4 | A–C |
| 18 | Prosty | 32 × 9 m | 5 | A–C |
| 19 | Prosty | 24 × 5 m | 4 | A–C |
| 20 | Prosty | 32 × 9 m | 5 | A–C |
| 21 | Duży łamaniec | 96 m / 9 m | 5 | A–H |
| 22 | Prosty | 32 × 9 m | 5 | A–C |
| 23 | Prosty | 32 × 9 m | 5 | A–C |
| 24 | Prosty | 40 × 9 m | 5 | A–D |

Adres kanoniczny: **Osiedle Słoneczne 21, klatka F**. U1 proponuje osiem klatek
A–H, F jest szóstą. 21 nie jest centralną dominantą; większe wysokości mają 7/14.
Łącznie 89 planowanych klatek. Litery biegną w kolejności segmentów zapisanych
w danych; później muszą otrzymać rzeczywiste wejścia i piony schodów.

## Komunikacja i rezerwy usług

Słoneczna 8 m; główna oś osiedlowa 7 m; kolektory 5,5–6 m. Połączona sieć
obsługuje front każdego bloku. Krótkie szare odnogi są **rezerwą dojazdu**,
nie gotowym projektem parkingu czy placu do zawracania. Dojścia do klatek trzeba
wyprowadzić z rzeczywistych drzwi, jak w zaakceptowanym kwartale.

Punkty `entry` usług to wejścia do działek/rezerw, nie zweryfikowane drzwi
każdego lokalu. Rezerwy nie zastępują projektu ich wewnętrznej komunikacji.

| Miejsce | Rezerwa | Położenie |
| --- | --- | --- |
| Szkoła z salą i boiskiem | 84 × 64 m | Zachód |
| Pawilony / POZ | 64 × 40 m | Północny pas usług |
| Supermarket z parkingiem | 54 × 54 m | Wschodni wlot |
| Ciepłownia | 84 × 70 m | Południowy wschód |
| RTV | 48 × 40 m | Przy ciepłowni i parku |
| Ćma | 16 × 14 m | Północ; rezerwa, nie obrys samego sklepu |
| Spożywczy 06–23 | 12 × 12 m | Północ; zachować UFO |
| Sklepik w klombie | 12 × 12 m | Wewnątrz zachodniego osiedla |

Nie zmniejszać zaakceptowanych modeli, żeby zmieścić je w starych działkach.
Pawilony odsunięto od bloku 13. Adapter stacji kieruje rampę ku osiedlu.

Linia przelotowa: Słoneczna/P0. Linia osiedlowa: główna oś przez P1/P2 do P3
i pętli na wschodzie. Pętla ma promień osi 18 m i rezerwę jezdni 7 m; to jeszcze
nie symulacja obwiedni skrętu autobusu. Odległość od środka 21: ok. 283 m.
Nie dodajemy drugiej stacji ani trzeciej linii. Strony słupków wymagają planu ruchu.
Portale kolejowe/drogowe zostają przy zachodnich/wschodnich przyłączach; dalsze
dzielnice niewidoczne. Bez dylatacji czasu.

## Kontrola i granice

Niezależny przegląd danych: 24 unikalne numery, trzy łamańce, osiem klatek 21.
Miterowe obrysy i pełne szerokości ulic: brak przecięć blok–blok, blok–ulica,
blok–rezerwa usługi, rezerwa–rezerwa i rezerwa–ulica. Osiem przyłączy usług
zaczyna się na jezdni. Peron po południowej stronie toru. Podejścia klatek nie
przecinają innych brył.

Nie jest to odbiór przepisów, nasłonecznienia, ewakuacji, pełnej dostępności,
liczby parkingów ani obwiedni pojazdów. Kondygnacje, nowe obrysy i kompozycja
czekają na akceptację autora. Nie zmieniono `src/`, modeli, renderera ani
podglądu 3D. Bez benchmarku, merge'a, pushu i wdrożenia.

Mapa sprawdzona w przeglądarce przy 736 i 390 px szerokości: 24 oznaczenia,
wybór adresu 21 pokazuje A–H i informację, że F jest szósta; brak poziomego
przepełnienia na małym ekranie i brak ostrzeżeń/błędów konsoli. Na małym ekranie
pomijane są pomocnicze nazwy usług i litery inne niż F, aby uniknąć zlewania
etykiet. Wszystkie adresy pozostają dostępne z listy. Nie uruchamiano testów
produktu, ponieważ zmieniono wyłącznie dokumentację i rysunek planistyczny.

## Kolejność po zatwierdzeniu

1. Rozszerzyć parametry rodziny i zrobić niski łamaniec 21 z ośmioma prawdziwymi
   klatkami — osobny podgląd, nie rozciąganie detali.
2. Składać południowo-zachodni fragment: 21, 17, 18 i dojście do sklepiku,
   tyłami do łąki. Nie ładować od razu wszystkich 24 budynków.
3. Sprawdzić grupowanie/LOD na większej liczbie brył i fizyczne telefony;
   limitów nie podnosić. Dopiero po wyniku reszta zabudowy.
4. Osadzić usługi/transport, później przywracać życie i efekty. AR zamrożone.
