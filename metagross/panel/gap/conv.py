#!/usr/bin/env python3
"""Table of `conv` records: conv.py FILE. Per setting: share of searches whose likeliest choice is the reference's, mean
shortfall (how much worse the reference rates the choice than its own likeliest, in win chance, choices off its menu left
out), share of clear misses (shortfall over 0.02), mean weight of the likeliest, mean depth. ± is 1.96 standard errors
over positions (a position's searches are averaged first)."""
import json, sys, math
rows = [json.loads(l) for l in open(sys.argv[1])]
def stat(v):
    n = len(v); m = sum(v) / n; s = math.sqrt(sum((x - m) ** 2 for x in v) / max(n - 1, 1) / n)
    return m, 1.96 * s
print(f"{len(rows)} positions; reference's own twin: agrees {100*sum(r['twin'][0] for r in rows)/len(rows):.1f}%, shortfall {stat([max(r['twin'][1],-1) for r in rows if r['twin'][1] > -0.5])[0]:.4f}\n")
print("| setting | same move as the reference | shortfall | clear misses | weight of the likeliest | depth |\n|---|---|---|---|---|---|")
for k in rows[0]["runs"]:
    ag, sh, ms, w, d = [], [], [], [], []
    for r in rows:
        x = r["runs"][k]; ok = [y for y in x if y[1] > -0.5]
        ag.append(sum(y[0] for y in x) / len(x)); w.append(sum(y[2] for y in x) / len(x)); d.append(sum(y[3] for y in x) / len(x))
        if ok: sh.append(sum(y[1] for y in ok) / len(ok)); ms.append(sum(y[1] > 0.02 for y in ok) / len(ok))
    a, b, c = stat(ag), stat(sh), stat(ms)
    print(f"| {k} | {100*a[0]:.1f}% ± {100*a[1]:.1f} | {b[0]:.4f} ± {b[1]:.4f} | {100*c[0]:.1f}% ± {100*c[1]:.1f} | {sum(w)/len(w):.2f} | {sum(d)/len(d):.2f} |")
if len(sys.argv) > 2:
    base = sys.argv[2]; print(f"\npaired against {base} (same positions): shortfall difference")
    for k in rows[0]["runs"]:
        if k == base: continue
        dv = []
        for r in rows:
            x = [y[1] for y in r["runs"][k] if y[1] > -0.5]; z = [y[1] for y in r["runs"][base] if y[1] > -0.5]
            if x and z: dv.append(sum(x) / len(x) - sum(z) / len(z))
        m, e = stat(dv); print(f"  {k}: {m:+.4f} ± {e:.4f}")
