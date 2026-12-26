#!/usr/bin/env python3
"""Tables from records of `rec` (A = Metagross, B = Salamence).  Usage: refs.py MOVES.json FILE.jsonl [FILE...]
MOVES.json: engine/data/dex.json (move categories).  See README.md for what each table means."""
import sys, json, math, collections
dexm = json.load(open(sys.argv[1]))["moves"]
MV = {(m["name"] if isinstance(m, dict) else m): m for m in (dexm if isinstance(dexm, list) else dexm.values())}
PROT = {"Protect", "Detect", "Spiky Shield", "King's Shield", "Baneful Bunker", "Burning Bulwark", "Silk Trap", "Obstruct"}
def kind(s):
    """a slot's choice -> protect / switch / fake out / spread / single / status / none"""
    if not s: return "none"
    p = s.split("|")
    if p[1] == "switch": return "switch"
    if p[1] == "pass": return "none"
    if p[1] in PROT: return "protect"
    if p[1] == "Fake Out": return "fake out"
    m = MV.get(p[1])
    if m is None: return "attack"
    if str(m.get("category", "")).lower() == "status": return "status"
    return "spread" if str(m.get("target", "")) in ("allAdjacentFoes", "allAdjacent") else "single"
def load(fs):
    rows = []; seen = set()
    for f in fs:
        for l in open(f):
            try: r = json.loads(l)
            except ValueError: continue
            if (f, r["g"]) in seen: continue
            seen.add((f, r["g"])); rows.append(r)
    return rows
def ms(x):
    n = len(x)
    if n < 2: return (float("nan"), float("nan"))
    m = sum(x) / n; se = (sum((v - m) ** 2 for v in x) / (n - 1) / n) ** .5
    return m, 1.96 * se
def pm(x, scale=100, d=2): m, h = ms(x); return f"{scale*m:+.{d}f} ± {scale*h:.{d}f} ({len(x)})"
B = [(1, 1), (2, 3), (4, 6), (7, 99)]
bn = lambda b: f"{b[0]}" if b[0] == b[1] else f"{b[0]}-{b[1]}" if b[1] < 99 else f"{b[0]}+"
bk = lambda t: next(b for b in B if b[0] <= t <= b[1])
rows = load(sys.argv[2:]); games = [(r, g) for r in rows for g in r["games"]]
m, h = ms([r["score"] for r in rows]); print(f"{len(games)} games, Metagross {100*m:.1f}% ± {100*h:.1f}; referees at {rows[0]['ref']} steps")
D = [(g, e["p"], e["d"]) for _, g in games for e in g["d"]]
X = [(g, p, d) for g, p, d in D if "x" in d]
print(f"{len(D)} move decisions, {len(X)} of them in open games (searched chance 3% to 97%) with the other engine and the referees asked")

print("\n1. How often the other engine, put in the same seat with the same steps, picks the same choice")
for who, nm in ((0, "Metagross's decisions (Salamence asked)"), (1, "Salamence's decisions (Metagross asked)")):
    print("  " + nm + ": " + "; ".join(f"turn {bn(b)} {100*sum(d['same'] for _, _, d in X if d['who']==who and bk(d['t'])==b)/max(1,sum(1 for _, _, d in X if d['who']==who and bk(d['t'])==b)):.0f}%" for b in B))

def reg(d, k, i): v = d[k]; return None if v[i] is None or v[3] is None else v[3] - v[i]
print("\n2. What a choice gives up, by each referee: referee's best choice minus the choice played, points of win chance")
print("   (a choice the referee did not even list among its root choices is counted apart)")
for k, nm in (("rm", "Metagross referee"), ("rs", "Salamence referee")):
    for who, pl in ((0, "Metagross"), (1, "Salamence")):
        xs = [d for _, _, d in X if d["who"] == who and k in d]
        out = sum(1 for d in xs if d[k][1] is None)
        line = f"   {nm}, {pl}'s choices: not listed {100*out/len(xs):.1f}%; gives up "
        line += "; ".join(f"turn {bn(b)} {pm([reg(d,k,1) for d in xs if bk(d['t'])==b and reg(d,k,1) is not None])}" for b in B)
        print(line + f"; all {pm([reg(d,k,1) for d in xs if reg(d,k,1) is not None])}")

print("\n3. Same seat, same position: the other engine's choice minus the choice played, by each referee (+: the other engine's choice was better)")
print("   only decisions where the two differ and the referee lists both")
for who, pl in ((0, "Metagross played, Salamence's choice as the alternative"), (1, "Salamence played, Metagross's choice as the alternative")):
    for k, nm in (("rm", "Metagross referee"), ("rs", "Salamence referee")):
        xs = [d for _, _, d in X if d["who"] == who and not d["same"] and k in d and d[k][1] is not None and d[k][2] is not None]
        print(f"   {pl}; {nm}: " + "; ".join(f"turn {bn(b)} {pm([d[k][2]-d[k][1] for d in xs if bk(d['t'])==b])}" for b in B) + f"; all {pm([d[k][2]-d[k][1] for d in xs])}")

print("\n4. Kinds of choice (per active Pokémon): how often each engine plays them when it is to move, and what the same engine in the other's seat would do")
for who, pl in ((0, "Metagross"), (1, "Salamence")):
    c = collections.Counter(); cx = collections.Counter(); n = 0
    for _, _, d in X:
        if d["who"] != who: continue
        for s, sx in zip(d["c"], d["x"]):
            if not s: continue
            n += 1; c[kind(s)] += 1; cx[kind(sx)] += 1
            if "|mega" in s: c["mega now"] += 1
            if "|mega" in sx: cx["mega now"] += 1
    other = "Salamence" if who == 0 else "Metagross"
    print(f"   in {pl}'s seat ({n} slots): " + "; ".join(f"{k} {100*c[k]/n:.1f}% ({other} there: {100*cx[k]/n:.1f}%)" for k in ("single", "spread", "protect", "switch", "fake out", "status", "mega now")))

print("\n5. Where the two differ in Metagross's seat, by what Metagross did -> what Salamence would do, per slot; both referees' verdict (+: Salamence's better)")
tab = collections.defaultdict(lambda: {"rm": [], "rs": [], "n": 0})
for _, _, d in X:
    if d["who"] != 0 or d["same"]: continue
    ks = set()
    for s, sx in zip(d["c"], d["x"]):
        if s and s != sx: ks.add((kind(s), kind(sx)))
    for kk in ks:
        tab[kk]["n"] += 1
        for k in ("rm", "rs"):
            if k in d and d[k][1] is not None and d[k][2] is not None: tab[kk][k].append(d[k][2] - d[k][1])
tot = sum(1 for _, _, d in X if d["who"] == 0)
for kk, v in sorted(tab.items(), key=lambda z: -z[1]["n"])[:16]:
    print(f"   {kk[0]:9s} -> {kk[1]:9s} {v['n']:5d} ({100*v['n']/tot:4.1f}% of its decisions)  Metagross referee {pm(v['rm'])}   Salamence referee {pm(v['rs'])}")

print("\n6. The two networks' views of the same position (referee searches, seat of the side to move, turned to Metagross's chance)")
P = {}  # one entry a position: (game id, turn) -> views
for gi, (_, g) in enumerate(games):
    for e in g["d"]:
        d = e["d"]
        if "rm" not in d: continue
        f = (lambda v: v) if d["who"] == 0 else (lambda v: 1 - v)
        z = P.setdefault((gi, d["t"]), {"m": [], "s": [], "a": g["a"], "t": d["t"], "p": e["p"], "aside": g["aside"], "gi": gi})
        z["m"].append(f(d["rm"][0])); z["s"].append(f(d["rs"][0]))
pos = [dict(z, m=sum(z["m"]) / len(z["m"]), s=sum(z["s"]) / len(z["s"])) for z in P.values() if z["a"] != 0.5]
ll = lambda p, a: -math.log(min(max(p if a else 1 - p, .01), .99))
print(f"   {len(pos)} positions; mean absolute difference of the two views {100*sum(abs(z['m']-z['s']) for z in pos)/len(pos):.1f} points; Metagross's view of its own chance is higher by {pm([z['m']-z['s'] for z in pos])}")
for b in B:
    q = [z for z in pos if bk(z["t"]) == b]
    if not q: continue
    lm, ls, la = (sum(ll(f(z), z["a"]) for z in q) / len(q) for f in (lambda z: z["m"], lambda z: z["s"], lambda z: (z["m"] + z["s"]) / 2))
    print(f"   turn {bn(b):4s} {len(q):5d} positions: log loss Metagross's {lm:.4f}, Salamence's {ls:.4f}, their mean {la:.4f}; difference Metagross's minus Salamence's {pm([ll(z['m'],z['a'])-ll(z['s'],z['a']) for z in q], 1, 4)}")
print("   where they differ by 15 points or more: who was nearer the result")
for b in B + [(1, 99)]:
    hi = [z for z in pos if bk(z["t"]) == b or b == (1, 99)]
    up = [z for z in hi if z["m"] - z["s"] >= .15]; dn = [z for z in hi if z["s"] - z["m"] >= .15]
    f = lambda q: f"{len(q)} positions, Metagross's view {100*sum(z['m'] for z in q)/max(len(q),1):.0f}%, Salamence's {100*sum(z['s'] for z in q)/max(len(q),1):.0f}%, won {100*sum(z['a'] for z in q)/max(len(q),1):.0f}%"
    print(f"   turn {bn(b) if b != (1,99) else 'all':4s} Metagross more hopeful: {f(up)} | Salamence more hopeful for Metagross: {f(dn)}")
json.dump(pos, open("/tmp/positions.json", "w"))

print("\n7. Same engine, same seat, another seed of the search: how often it repeats its own choice (the noise floor of table 1)")
for who, nm in ((0, "Metagross"), (1, "Salamence")):
    xs = [d for _, _, d in X if d["who"] == who and "self" in d]
    if xs: print(f"   {nm}: " + "; ".join(f"turn {bn(b)} {100*sum(d['self'] for d in xs if bk(d['t'])==b)/max(1,sum(1 for d in xs if bk(d['t'])==b)):.0f}%" for b in B) + f"; all {100*sum(d['self'] for d in xs)/len(xs):.0f}% ({len(xs)}); when it repeats, the other engine agrees {100*sum(d['same'] for d in xs if d['self'])/max(1,sum(d['self'] for d in xs)):.0f}%, when it does not {100*sum(d['same'] for d in xs if not d['self'])/max(1,sum(1-d['self'] for d in xs)):.0f}%")

print("\n8. How each search saw the choice its opponent then made (the opponent's strategy inside the search)")
for who, nm in ((0, "Metagross's search, Salamence's choices"), (1, "Salamence's search, Metagross's choices")):
    o = [x for _, g in games for x in g.get("opp", []) if x[1] == who]
    if not o: continue
    for b in B + [(1, 99)]:
        q = [x for x in o if b == (1, 99) or bk(x[0]) == b]
        if not q: continue
        miss = sum(1 for x in q if x[2] is None); lp = [math.log(max(x[2] or 0, .01)) for x in q]
        print(f"   {nm}, turn {bn(b) if b != (1,99) else 'all':4s}: not on its list {100*miss/len(q):4.1f}%; first guess right {100*sum(x[5] for x in q)/len(q):4.1f}%; mean share given {100*sum(x[2] or 0 for x in q)/len(q):4.1f}%; mean log share {sum(lp)/len(lp):.2f}; list length {sum(x[3] for x in q)/len(q):.1f} ({len(q)})")
