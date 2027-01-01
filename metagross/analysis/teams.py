#!/usr/bin/env python3
"""Does the result against Salamence depend on the kind of team in the pair?
Usage: teams.py TEAMS.txt --showdown DIR... --sim FILE.jsonl...
A pair plays the same two teams twice with seats swapped, so a team's strength cancels in the pair's score; what is
left is how the two engines handle that kind of team (holding it or facing it: the design cannot tell those apart)."""
import sys, json, glob, re, math, collections
def parse(path):
    teams = []; cur = None
    for l in open(path):
        l = l.rstrip()
        m = re.match(r"=== \[[^\]]*\] (\S+) ===", l)
        if m: cur = {"name": m.group(1), "mons": []}; teams.append(cur); continue
        if cur is None or not l: continue
        if l.startswith("- "): cur["mons"][-1]["moves"].append(l[2:].strip().lower())
        elif l.startswith("Ability:"): cur["mons"][-1]["ability"] = l.split(":", 1)[1].strip().lower()
        elif re.match(r"(EVs|Level|IVs|Tera|Shiny|Gender|Happiness)", l) or l.endswith("Nature"): pass
        else:
            sp, _, item = l.partition(" @ "); sp = re.sub(r"\s*\((M|F)\)", "", sp); sp = re.sub(r".*\((.+)\)", r"\1", sp).strip()
            cur["mons"].append({"species": sp, "item": item.strip().lower(), "moves": [], "ability": ""})
    return teams
WEATHER = {"drought": "sun", "drizzle": "rain", "sand stream": "sand", "snow warning": "snow"}
def feats(t):
    mv = [m for p in t["mons"] for m in p["moves"]]; ab = [p["ability"] for p in t["mons"]]
    megas = sum(1 for p in t["mons"] if p["item"].endswith("ite") or re.search(r"ite [xyz]$", p["item"]))
    f = {"trick room": "trick room" in mv, "tailwind": "tailwind" in mv, "weather setter": any(a in WEATHER for a in ab),
         "fake out": "fake out" in mv, "intimidate": "intimidate" in ab, "redirection": any(m in ("follow me", "rage powder") for m in mv),
         "two megas+": megas >= 2, "setup (swords dance, calm mind, ...)": any(m in ("swords dance", "calm mind", "nasty plot", "dragon dance", "quiver dance", "bulk up", "shell smash", "belly drum") for m in mv),
         "spread sleep/para (spore, thunder wave...)": any(m in ("spore", "sleep powder", "thunder wave", "yawn", "hypnosis", "will-o-wisp", "glare", "nuzzle") for m in mv),
         "screens": any(m in ("reflect", "light screen", "aurora veil") for m in mv), "3+ protects": sum(m in ("protect", "detect", "spiky shield", "king's shield", "baneful bunker") for m in mv) >= 3,
         "wide guard": "wide guard" in mv, "icy wind/electroweb": any(m in ("icy wind", "electroweb") for m in mv), "pivot moves (u-turn...)": any(m in ("u-turn", "volt switch", "parting shot", "flip turn") for m in mv)}
    return f
def ms(x):
    n = len(x); m = sum(x) / n; se = (sum((v - m) ** 2 for v in x) / max(n - 1, 1) / n) ** .5
    return 100 * m, 196 * se
if __name__ == "__main__":
    teams = parse(sys.argv[1]); byname = {t["name"]: i for i, t in enumerate(teams)}; F = [feats(t) for t in teams]
    mode = None; pairs = []  # (source, team i, team j, score of the pair)
    for a in sys.argv[2:]:
        if a.startswith("--"): mode = a; continue
        if mode == "--showdown":
            d = collections.defaultdict(list)
            for f in glob.glob(a + "/games.*.jsonl"):
                for l in open(f): g = json.loads(l); d[g["pair"]].append(g)
            for v in d.values():
                if len(v) == 2: pairs.append(("showdown", byname[v[0]["teams"][0]], byname[v[0]["teams"][1]], sum(g["winner"] == "mg" for g in v) / 2))
        else:
            seen = set()
            for l in open(a):
                try: r = json.loads(l)
                except ValueError: continue
                if r["g"] in seen: continue
                seen.add(r["g"]); pairs.append(("sim", r["tx"], r["ty"], r["score"]))
    for src in ("showdown", "sim", "all"):
        P = [p for p in pairs if src in (p[0], "all")]
        if not P: continue
        m, h = ms([p[3] for p in P]); print(f"\n{src}: {2*len(P)} games, Metagross {m:.1f}% ± {h:.1f}")
        print(f"  {'kind of team':44s} teams  pairs with one   score          pairs with none  score        difference")
        for k in F[0]:
            w = [p[3] for p in P if F[p[1]][k] or F[p[2]][k]]; wo = [p[3] for p in P if not (F[p[1]][k] or F[p[2]][k])]
            if len(w) < 20 or len(wo) < 20: continue
            (a, ah), (b, bh) = ms(w), ms(wo)
            print(f"  {k:44s} {sum(f[k] for f in F):3d}   {len(w):5d}        {a:5.1f} ± {ah:4.1f}      {len(wo):5d}        {b:5.1f} ± {bh:4.1f}   {a-b:+5.1f} ± {math.hypot(ah, bh):.1f}")
