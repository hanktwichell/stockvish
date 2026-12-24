# The match model on events it had never seen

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
