#!/usr/bin/env python3
"""The teams our bots meet on the ladder, as opponents for `optimize ... opponents=FILE`.

  python3 -I tools/ladder_field.py OUT [--n 400] [--min-rating 1400] [--from TIME] [--before TIME] [--seed 1]

Reads ladder/games: every opposing six counts as often as it was met. Its sets come from an open team sheet with the
same six (engine/teams/ladder) that agrees best with the moves and items it showed; where there is none, each Pokémon gets the
ladder set that agrees best. Spreads are never shown, so tyranitar draws likely ones."""
import collections, glob, gzip, json, os, random, re, sys
here = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); repo = os.path.dirname(here)
opt = lambda k, d: sys.argv[sys.argv.index(k) + 1] if k in sys.argv else d
n, low, lo, hi = int(opt("--n", 400)), int(opt("--min-rating", 1400)), opt("--from", ""), opt("--before", "9"); random.seed(int(opt("--seed", 1)))
ident = lambda s: re.sub(r"[^a-z0-9]", "", s.lower())
class Set:
    def __init__(self, text):
        h = text.split("\n")[0]; self.text = text; self.item = ident(h.split(" @ ")[1]) if " @ " in h else ""
        self.species = ident(re.sub(r" \([MF]\)\s*$", "", h.split(" @ ")[0].strip())); self.moves = {ident(l[2:]) for l in text.split("\n") if l.startswith("- ")}
    def fits(self, shown): return sum(v if ident(m) in self.moves else -v for m, v in shown["moves"].items()) + sum(2 * v if ident(i) == self.item else -2 * v for i, v in shown["items"].items())
sheets, sets = collections.defaultdict(list), collections.defaultdict(collections.Counter); objs = {}
for t in re.split(r"(?m)^(?==== )", gzip.open(f"{repo}/engine/teams/ladder/regmd-bo3.txt.gz", "rt").read()):
    ss = [Set("\n".join(l.rstrip() for l in b.strip().split("\n"))) for b in t.split("\n\n")[1:] if b.strip()]
    if len(ss) != 6: continue
    sheets[tuple(sorted(s.species for s in ss))].append(ss)
    for s in ss: sets[s.species][s.text] += 1; objs[s.text] = s
met = collections.Counter(); shown = collections.defaultdict(lambda: collections.defaultdict(lambda: {"moves": collections.Counter(), "items": collections.Counter()}))
for f in glob.glob(f"{repo}/ladder/games/*.json"):
    g = json.load(open(f)); t = g.get("them") or {}
    if not g["format"].endswith("Reg M-D") or (t.get("rating") or 0) < low or not lo <= g["date"] < hi or len(t.get("preview", [])) != 6: continue
    k = tuple(sorted(map(ident, t["preview"]))); met[k] += 1
    for r in t["revealed"]:
        x = shown[k][ident(r["species"])]; x["moves"].update(r["moves"]); x["items"].update([r["item"]] if r["item"] else [])
total = sum(met.values()); out, sheet, lost = [], 0, 0; order = sorted(met); random.shuffle(order); at = random.random() * total / n; cum = 0
def best(cands, score):       # ties at random, so every draw may differ where nothing was shown
    top = max(map(score, cands)); return random.choice([c for c in cands if score(c) >= top - 1e-9])
for k in order:
    cum += met[k]
    while cum > at and len(out) < n:
        at += total / n
        if k in sheets: team = best(sheets[k], lambda t: sum(s.fits(shown[k][s.species]) for s in t)); sheet += 1
        elif all(sets[p] for p in k):
            team = []
            for p in k: c = random.choices(list(sets[p]), sets[p].values(), k=60); team.append(objs[best(c, lambda x: objs[x].fits(shown[k][p]))])
        else: lost += 1; continue
        out.append(f"=== [gen9championsvgc2026regmd] met {met[k]}x #{len(out)} ===\n\n" + "\n\n".join(s.text for s in team))
open(sys.argv[1], "w").write("\n\n".join(out) + "\n")
print(f"{total} games against {len(met)} different sixes; {len(out)} drawn, {sheet} from a full sheet, {lost} left out (a Pokémon with no known set)")
