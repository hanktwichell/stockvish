#!/usr/bin/env python3
"""plan.py HOURS FACTOR SPEEDS...: who plays what of `switcher2` so that the slow machines aren't alone. SPEEDS: minutes each of the ten parts took for 16 runs of `copy2` (100 games), part 0 first; FACTOR: how much longer a game of `switcher2` takes; HOURS: what we aim at.
Each part keeps its first runs. Its last ones go to the free machines, and must be in its file before it begins the chunk they stand in (run.sh: 92 runs a chunk, the last one 104). Prints only; the orders are mine."""
import sys
H, F, S = float(sys.argv[1]), float(sys.argv[2]), [float(x) for x in sys.argv[3:]]; assert len(S) == 10; N, C = 472, 92
for k, s in enumerate(S):
    run = s / 16 / 5 * F / 60; own = min(N, int(H / run) // 4 * 4); own = N if N - own < 24 else own; chunk = min(own // C, 4) * C
    print(f'part {k}: {run * 60:.2f} min a run, alone {N * run:.1f} h; keeps {own} ({own * run:.1f} h)' + (f'; gives runs {N * k + own} to {N * k + N - 1} ({N - own}), wanted after {chunk * run:.1f} h' if own < N else ''))
