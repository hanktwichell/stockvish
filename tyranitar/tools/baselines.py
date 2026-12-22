#!/usr/bin/env python3
"""The spreads to beat, for a file of teams: baselines.py TEAMS FIELD OUT_POPULAR OUT_SPREADOPT

  popular    each Pokémon's commonest spread in the metagame (data/spreads.json)
  spreadopt  the first engine's best proposal for each member against FIELD (engine/target/release/spreadopt)"""
import json, os, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
here = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); repo = os.path.dirname(here)
teams, field, out_p, out_s = sys.argv[1:5]
ident = lambda s: re.sub(r"[^a-z0-9]", "", s.lower())
dex = json.load(open(f"{here}/data/dex.json")); spreads = json.load(open(os.environ.get("TYRANITAR_DATA", f"{here}/data") + "/spreads.json"))
species = {x["id"]: x for x in dex["species"]}; natures = {n["id"]: n["name"] for n in dex["natures"]}
items = {ident(x["name"]): x["id"] for x in dex["items"]}
names = ["HP", "Atk", "Def", "SpA", "SpD", "Spe"]
text = lambda sp: " / ".join(f"{v} {n}" for v, n in zip(sp, names) if v)
def with_spread(block, evs, nature):
    lines = [l for l in block.split("\n") if not l.startswith("EVs:") and not l.strip().endswith("Nature")]
    i = next(k for k, l in enumerate(lines) if l.startswith("- ")); lines[i:i] = [f"EVs: {evs}", f"{nature} Nature"]; return "\n".join(lines)
def popular(block):
    head = block.strip().split("\n")[0]; name, _, item = head.partition(" @ "); sid = ident(name); mega = species.get(sid, {}).get("megas", {})
    mega = mega.get(ident(item)) if isinstance(mega, dict) else None
    row = max(spreads.get(mega) or spreads[sid], key=lambda r: r[2]); return with_spread(block, text(row[1]), natures[row[0]])
def raced(t, m, block):
    r = subprocess.run([f"{repo}/engine/target/release/spreadopt", teams, f"team={t}", f"member={m}", field, "threats=600", "top=1"], capture_output=True, text=True)
    g = re.search(r"2HKO  (\w+) (.+)$", r.stdout.strip().split("\n")[-1]); return with_spread(block, g[2], g[1]) if g and "set's own" not in r.stdout.strip().split("\n")[-1] else block
files = [x for x in re.split(r"(?m)^(?==== )", open(teams).read()) if x.startswith("===")]
P, R = [], []
with ThreadPoolExecutor(4) as ex:
    for t, x in enumerate(files):
        head, *blocks = [b.strip() for b in x.strip().split("\n\n") if b.strip()]
        P.append("\n\n".join([head] + [popular(b) for b in blocks])); R.append("\n\n".join([head] + list(ex.map(lambda a: raced(t, *a), enumerate(blocks)))))
open(out_p, "w").write("\n\n".join(P) + "\n"); open(out_s, "w").write("\n\n".join(R) + "\n")
