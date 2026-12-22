#!/usr/bin/env python3
"""Collects what is known about the metagame into data/: run it again whenever events or teams are added.

  python3 -I tools/meta.py [--ladder N] [--usage FILE] [--out DIR]

  data/events.json   every dated tournament: the species and Mega Evolutions of each team listed
  data/teams.txt     teams with full sets: the tournament ones, and the N best rated of the ladder's
  data/spreads.json  the stat point spreads players use, by species (and by Mega form)

Reads teambuilder/meta/events, engine/teams/real, engine/teams/ladder and engine/data/usage.json (or --usage, such as one
blended without the teams of a test); writes to data/ (or --out)."""
import collections, glob, gzip, json, os, re, sys

here = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
repo = os.path.dirname(here)
opt = lambda k, d: sys.argv[sys.argv.index(k) + 1] if k in sys.argv else d
n_ladder = int(opt("--ladder", 3000)); usage_file = opt("--usage", f"{repo}/engine/data/usage.json"); dest = opt("--out", f"{here}/data")
ident = lambda s: re.sub(r"[^a-z0-9]", "", s.lower())
dex = json.load(open(f"{here}/data/dex.json"))
known = {x["id"]: x for x in dex["species"]} if isinstance(dex["species"], list) else dex["species"]
missing = collections.Counter()

def species(name):
    i = ident(name)
    while i and i not in known: i = i[:-1]          # cosmetic formes: vivillonfancy, alcremierainbowswirl
    if len(i) < 3: missing[name] += 1; return None
    return i

events = []
for f in sorted(glob.glob(f"{repo}/teambuilder/meta/events/*.json")):
    e = json.load(open(f)); teams = []
    for t in e["teams"]:
        s = [x for x in map(species, t["pokemon"]) if x]
        m = [x for x in (ident(y) for y in t.get("megaForms", [])) if x in known]
        if len(s) >= 4: teams.append([s, m, t.get("place") or 0])
    events.append({"date": e["date"], "name": e["name"], "regulation": e["regulation"], "kind": e["kind"], "players": e["players"], "teams": teams})
with open(f"{dest}/events.json", "w") as o:
    o.write("[\n" + ",\n".join(json.dumps(e, separators=(",", ":"), ensure_ascii=False) for e in events) + "\n]\n")

split = lambda t: [x for x in re.split(r"(?m)^(?==== )", t) if x.startswith("===")]
real = [x for f in sorted(glob.glob(f"{repo}/engine/teams/real/*.txt")) for x in split(open(f).read())]
ladder = split(gzip.open(f"{repo}/engine/teams/ladder/regmd-bo3.txt.gz", "rt").read())
rating = lambda x: int((re.search(r"\((\d+)\) ===", x) or [0, 0])[1])
ladder.sort(key=lambda x: -rating(x))
with open(f"{dest}/teams.txt", "w") as o:
    for x in real + ladder[:n_ladder]:
        o.write("\n".join(l.rstrip() for l in x.strip().split("\n") if l.strip() != "Level: 50") + "\n\n")

usage = json.load(open(usage_file))["species"]; out = {}
for name, v in usage.items():
    i = species(name)
    if not i: continue
    rows = []
    for text, w in v["spreads"]:
        nature, sp = text.split(":"); sp = [int(x) for x in sp.split("/")]
        if sum(sp) <= 66 and max(sp) <= 32 and w >= 0.002: rows.append([ident(nature), sp, round(w, 4)])
    if rows and i not in out: out[i] = rows
with open(f"{dest}/spreads.json", "w") as o:
    o.write("{\n" + ",\n".join(f'"{k}":{json.dumps(v, separators=(",", ":"))}' for k, v in sorted(out.items())) + "\n}\n")
print(f"{len(events)} events, {sum(len(e['teams']) for e in events)} teams; {len(real)} tournament and {min(n_ladder, len(ladder))} ladder teams with sets (rated {rating(ladder[min(n_ladder, len(ladder)) - 1])}+); spreads for {len(out)} species")
if missing: print("not in the format:", missing.most_common(8))
