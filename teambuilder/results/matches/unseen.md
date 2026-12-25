# The match model on events it had never seen

Newest check first. The first was made on Dec 25, after the 422-player Shaymin's Xmas Showdown.

`scripts/match-model.py --unseen 6b1aa02e13afd1a674547dff,6b1bb051d3a8bbad6366701c,6b2bdf38ef9304f9b97ac4e6,6b2c7a925f0cd3586df6298e`

1394 matches at 4 events, predicted from 18609 at 146 others

| Model | Log loss | Right | Gain on the row above, z |
|---|---|---|---|
| coin flip | 0.6931 | 50.0% | |
| skill | 0.6727 | 57.8% | 3.6 |
| skill + mon | 0.6628 | 59.7% | 3.0 |
| skill + mon + versus | 0.6573 | 60.4% | 2.5 |
| skill + mon + held + duo + versus | 0.6539 | 61.3% | 2.3 |

| Edge of the better team | Matches | Should win | Won |
|---|---|---|---|
| 50% to 54% | 469 | 52.0% | 58.6 ± 2.3% |
| 54% to 57% | 352 | 55.7% | 56.0 ± 2.6% |
| 57% to 62% | 326 | 59.4% | 64.1 ± 2.7% |
| 62% to 100% | 247 | 66.0% | 65.6 ± 3.0% |

## The check of Dec 24

`scripts/match-model.py --unseen 6afff40aada8eea1c94ce8cc,6b1d9ccc0b0fde77631dc7e8,6b1ef0900b0fde77631dd3c2,6b21b651d3a8bbad6366aa95,6b240ad7d3a8bbad6366be01,6b2a35eeef9304f9b97ab4e4`

872 matches at 6 events, predicted from 17737 at 140 others

| Model | Log loss | Right | Gain on the row above, z |
|---|---|---|---|
| coin flip | 0.6931 | 50.0% | |
| skill | 0.6707 | 59.6% | 3.4 |
| skill + mon | 0.6634 | 59.9% | 1.7 |
| skill + mon + versus | 0.6589 | 60.4% | 1.7 |
| skill + mon + held + duo + versus | 0.6577 | 60.0% | 0.6 |

| Edge of the better team | Matches | Should win | Won |
|---|---|---|---|
| 50% to 54% | 289 | 52.0% | 49.5 ± 2.9% |
| 54% to 57% | 225 | 55.7% | 57.8 ± 3.3% |
| 57% to 62% | 203 | 59.6% | 59.6 ± 3.4% |
| 62% to 100% | 155 | 66.5% | 69.0 ± 3.7% |
