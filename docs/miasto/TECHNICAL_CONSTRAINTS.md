# Art Lab — warsztat i weryfikacja

## Uruchomienie

Najpierw sprawdź, czy podgląd na 4190 już działa i pochodzi z właściwego worktree. Jeśli nie, w tym katalogu uruchom `npm run dev -- --host 127.0.0.1 --port 4190 --strictPort`. Nie ubijaj innego serwera. Jedna karta, jeden aktywny renderer. Porównuj zapisane klatki kolejno.

- [Poranek A/B](http://127.0.0.1:4190/art-lab.html?study=sunny-quarter&seed=20260722&moment=morning&weather=clear&freeze=1) — około 07:50. Zmień moment na day, golden, dawn lub night. Dla całkowitości użyj dodatkowo eclipse=0.5.
- [Przystanek](http://127.0.0.1:4190/art-lab.html?study=sunny-quarter&view=stops&clock=07:59:52&weather=clear) — nie zamrażaj czasu. Tryb review=1 udostępnia kadry kontrolne; review=1&fastClock=1 nie służy do odbioru porannej podróży.
- Porównuj z tym samym seedem, rozmiarem, DPR, profilem, położeniem kamery i jej celem. Pierwotne kadry: 880 × 550. W konsoli laboratorium: `window.__ART_LAB__.getMetrics()` i `window.__ART_LAB__.environment.getState()`. Zapisz rzeczywiste parametry; koncept nie jest bazowym screenshotem.

## Mapa kodu

W [src/art-lab](../../src/art-lab/) zacznij od main.ts i SunnyQuarterStudy.ts. SunnyQuarterLayout, Block21, RibbonBuilding i BuildingFamily opisują zabudowę; ArtMaterials, Greenery i SunnyLandscape — materiały i zieleń. SunnyEnvironment spina wspólne kontrolery z SunnyEnvironmentLighting i SunnyEnvironmentSurfaces. SunnyWorldLandmarks dostarcza położenia. SunnyJourney odpowiada za poranną trasę. Weryfikuj, którą gałąź generatora wywołuje wybrany blok.

## P0 — wyniki z 12.12.2026

- Chrome/Playwright: w 30 klatkach przed poprawką 30 błędów blit 32→24. Po dopasowaniu DEPTH24_STENCIL8 przy MSAA 4× w kontrolowanych widokach zero takich błędów. SMAA pozostaje. Kontrola widoku mobilnego w Chrome nie jest testem fizycznego iPhone’a.
- Dawny skok przy 112 m: SSAO wygasa na 80–128 m, bloom na 96–156 m. Sprawdzać w ruchu w obie strony i na Low/High.
- Przy małym stawie w Słonecznym wyłączono dodatkowe lokalne tłumienie tła w RainbowAtmosphere, pozostawiając widmo i mgłę sceny. Domyślna opcja dla starszej sceny pozostała włączona. Powtórka: rano, deszcz → pogodnie, wznów czas na kilka sekund. Kontroluj source=meadow-pond, visible i effectActive. Poprzedni test użył tymczasowego ustawienia kamery (100,77,22), cel (94,0,-80); to nie jest standardowy widok „Jezioro”.
- Testy powtórzone przy handoverze: `node_modules/.bin/tsc --noEmit` oraz `node_modules/.bin/vitest run src/art-lab/SunnyEnvironment src/art-lab/QuarterCamera src/environment/Rainbow` — 42/42. To nie jest pełna akceptacja wydania.

## Zasady kolejnych zmian

Praca lokalna w laboratorium. Zachowaj obecne funkcje, przerwanie automatyki kamerą, kompaktowy HUD i wspólny zegar. Nie przywracaj dylatacji czasu. Bez wymuszania nowych zewnętrznych modeli. Współdziel materiały, wykorzystuj instancje i poziomy detalu; nie twórz światła ani kamery odbić dla każdego okna. Nie dodawaj PNG koncepcyjnych do paczki aplikacji.

Mierz porównywalną trasę po rozgrzaniu oraz osobno zimny start. Raportuj czas klatki p95, wywołania rysowania, trójkąty, geometrie i tekstury, jeśli dostępne. 60 FPS pod synchronizacją nie dowodzi zapasu GPU. Nie podnoś progów, nie wyłączaj efektów ani testów dla uzyskania zielonego wyniku. Dodaj testy dotkniętych generatorów i sprawdź wynik w ruchu. Bez zmian main, push i deployu na podstawie samego odbioru wizualnego.
