# Simulator against real matches between people

3069 real matches over 605 matchups, `search:50:hp=0.9:mr=4/0.5/1:rp=data/candidates/reply_v17.json:ag=1:te=5:st=greedy:pv=h`.

| Regression | Simulator | People model (other events) | Skill |
|---|---|---|---|
| Simulator alone | 0.16 ± 0.05 (z 2.9) | | 1.04 ± 0.10 (z 11.0) |
| People model alone | | 0.98 ± 0.11 (z 8.7) | 1.02 ± 0.10 (z 10.6) |
| Both | 0.08 ± 0.06 (z 1.5) | 0.96 ± 0.11 (z 8.4) | 1.02 ± 0.10 (z 10.6) |

| Simulator split in two, beside the people model | |
|---|---|
| How strong the team is in general | 0.09 ± 0.11 (z 0.8) |
| This matchup in particular | 0.08 ± 0.06 (z 1.3) |
| People model | 0.95 ± 0.12 (z 8.0) |

Of the simulated differences between matchups, about 30% are real for the simulator and the rest is luck in 10 games, so the matchup figure is too low by about that factor.
