# Outside work in this repository

Stockvish itself is under the [GNU AGPL, version 3](LICENSE), except Fair Play's Showdown plugin file, which is MIT. These parts come from others and keep their own licences.

| What | Where | Licence |
|---|---|---|
| [Pokémon Showdown](https://github.com/smogon/pokemon-showdown): data about species, moves, items and formats, and its battle simulator | Data: `engine/data/`, `teambuilder/data/`, `tyranitar/data/`, and inside `review/`. Simulator: the built browser app in `app/site/`. Unpacking of teams: `engine/web/src/sd_shim.js` | MIT, below |
| [poke-env](https://github.com/hsahovic/poke-env): two simple reference players, ported | `engine/src/search/baselines.rs` | MIT, the same terms. Copyright (c) 2019 hsahovic |
| [Smogon's damage calculator](https://github.com/smogon/damage-calc): a few patched lines | `engine/harness/lib/calc.js` | MIT, the same terms. Copyright (c) 2013-2025 Honko and other contributors |
| ts-chacha20, by Mykola Bubelich | The built browser app | MIT, the same terms. Copyright (c) 2017 Mykola Bubelich |
| Rust packages itoa, serde, serde_json and zmij, and Rust's standard library | The compiled programs `app/site/games.wasm`, `app/site/engine/vgc.wasm`, `review/vgc.wasm` | MIT, the same terms (zmij: MIT only; the others also Apache 2.0) |
| Rust package memchr | The same programs | MIT, the same terms. Copyright (c) 2015 Andrew Gallant |
| hashbrown, dlmalloc and Unicode's tables, inside Rust's standard library | The same programs | MIT (Copyright (c) 2016 Amanieu d'Antras; Copyright (c) 2014 Alex Crichton) and the Unicode licence. Full texts: `app/site/LICENSES.txt` |
| [pikapro](https://github.com/spedr/pikapro-engine) 0.3.0: a battle simulator for Gen 9 in Rust, with a few additions of ours | `ditto/singles/vendor/pikapro/` | MIT, the same terms. Copyright (c) 2026 The pikapro contributors. `LICENSE`, `THIRD_PARTY_NOTICES` and `SOURCE.md` (what we changed) are next to the files |
| Besley and Source Sans 3 (fonts) | `app/web/fonts/`, `app/site/fonts/` | SIL Open Font License, next to the fonts |
| Tesseract.js (reads text in pictures) | `app/web/ocr/`, `app/site/ocr/` | Apache 2.0, next to the files |

Packages that are only downloaded when you install or build something are not listed; each has its licence in its own folder.

## Pokémon Showdown's licence

The terms are the same for the other parts under MIT, with their own copyright line from the table.

```
The MIT License (MIT)

Copyright (c) 2011-2026 Guangcong Luo and other contributors http://pokemonshowdown.com/

Permission is hereby granted, free of charge, to any person obtaining a copy of
this software and associated documentation files (the "Software"), to deal in
the Software without restriction, including without limitation the rights to
use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of
the Software, and to permit persons to whom the Software is furnished to do so,
subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS
FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR
COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER
IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN
CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
```
