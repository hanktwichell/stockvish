# Code from other projects
Stockvish is under the GNU AGPL, version 3 (`LICENSE` at the repository's root). These parts of `engine/` come from projects under the MIT licence, whose text follows:

- `src/search/baselines.rs`: two reference players ported from [poke-env](https://github.com/hsahovic/poke-env)'s `player/baselines.py`. Copyright (c) 2019 hsahovic
- `data/dex.json` (made by `tools/extract_dex.js`), and the unpacking of teams in `web/src/sd_shim.js`: from [Pokémon Showdown](https://github.com/smogon/pokemon-showdown). Copyright (c) 2011-2026 Guangcong Luo and
  other contributors, http://pokemonshowdown.com/. The simulator (`src/sim/`) is our own code, written and tested against Showdown's behaviour.
- `harness/lib/calc.js`: a few lines after Smogon's [damage calculator](https://github.com/smogon/damage-calc), which it patches when it loads it. Copyright (c) 2013-2025 Honko and other contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
