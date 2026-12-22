#!/usr/bin/env python3
"""The splits of the held-out tests: split.py lv|md TEAMS OUTDIR. Of the 49 Las Vegas teams with all six spreads, the first
12 of the shuffle were used while Tyranitar was being made; they only serve as opponents."""
import random, re, sys
kind, f, out = sys.argv[1:4]
t = [x for x in re.split(r"(?m)^(?==== )", open(f).read()) if x.startswith("===")]
if kind == "lv":
    t = [x for x in t if x.count("EVs:") == 6]; open(f"{out}/lv.txt", "w").write("".join(t))
    random.seed(5); random.shuffle(t); dev, rest = t[:12], t[12:]; targets, field = rest[:20], rest[20:] + dev; p = "a"
else:
    t = [x for x in t if x.count("Ability:") == 6]; random.seed(8); random.shuffle(t); targets, field = t[:18], t[18:]; p = "b"
open(f"{out}/{p}_targets.txt", "w").write("".join(targets)); open(f"{out}/{p}_field.txt", "w").write("".join(field))
print(f"{p}: {len(targets)} targets, {len(field)} opponents")
