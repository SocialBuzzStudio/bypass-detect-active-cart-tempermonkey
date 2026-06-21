# bypass-detect-active-cart-tempermonkey

Uniwersalny userscript do Tampermonkey, ktory omija wykrywanie nieaktywnej / niewidocznej karty przegladarki. Dziala na kazdej stronie (`*://*/*`) oraz w ramkach iframe.

## Co robi

Skrypt sprawia, ze strona zawsze "widzi" karte jako aktywna i widoczna, nawet gdy przelaczysz sie na inna karte lub okno. Neutralizuje najczestsze wektory detekcji:

| # | Wektor detekcji | Sposob obejscia |
|---|---|---|
| 1 | `document.hasFocus()` | zawsze zwraca `true` |
| 2 | Page Visibility API (`hidden`, `visibilityState`) | wymuszone `false` / `'visible'` |
| 3 | Wersje prefiksowane (`webkitHidden`, `webkitVisibilityState`, `mozHidden`, `msHidden`) | wymuszone wartosci "widoczne" |
| 4 | Page Lifecycle (`document.wasDiscarded`) | wymuszone `false` |
| 5 | Bezposrednie handlery `on*` (`window.onblur`, `document.onvisibilitychange`, `onpagehide`, `onfreeze`) | przypisanie ignorowane |
| 6 | `addEventListener` na `window`/`document`/`body` dla `blur`, `visibilitychange` (+ prefiksy), `pagehide`, `freeze` | nasluch blokowany |
| 7 | Performance API (`getEntriesByType('visibility-state')`) | zwraca pusta liste |

Skrypt dziala z `@run-at document-start` i `@grant none`, dzieki czemu nadpisuje API **zanim** skrypty strony zdaza podpiac swoje listenery.

## Instalacja

1. Zainstaluj rozszerzenie [Tampermonkey](https://www.tampermonkey.net/).
2. Otworz `bypass-detect-active-cart.user.js` (przeciagnij plik do okna przegladarki albo Dashboard -> Utilities -> Import) i zatwierdz instalacje.
3. Skrypt domyslnie dziala na wszystkich stronach.

Aby zobaczyc logi diagnostyczne, ustaw w pliku `DEBUG = true`.

## Test dzialania

W repo jest strona `test-detekcja.html`, ktora odpala 5 metod detekcji naraz i pokazuje na zywo werdykt oraz licznik wykryc.

Userscript ma `@match *://*/*`, co **nie obejmuje** `file://`. Uruchom strone przez lokalny serwer http:

```powershell
python -m http.server 8080
# nastepnie otworz http://localhost:8080/test-detekcja.html
```

- **Bez skryptu**: po przelaczeniu karty i powrocie werdykt robi sie czerwony, licznik wykryc rosnie.
- **Ze skryptem**: licznik zostaje na `0`, wartosci pozostaja "widoczne".

## Ograniczenie

Userscript spoofuje wylacznie API JavaScript. **Nie wylacza throttlingu na poziomie przegladarki** (spowalnianie `setTimeout`/`setInterval`, wstrzymywanie `requestAnimationFrame`, usypianie kart w tle). Detekcja oparta na pomiarze czestotliwosci timerow/`rAF` wymaga uruchomienia przegladarki z flagami startowymi (`--disable-background-timer-throttling`, `--disable-backgrounding-occluded-windows`, `--disable-renderer-backgrounding`), czego nie da sie zrobic z poziomu Tampermonkey.

## Pliki

- `bypass-detect-active-cart.user.js` - wlasciwy userscript.
- `test-detekcja.html` - strona do testowania detekcji.
