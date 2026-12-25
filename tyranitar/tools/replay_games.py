#!/usr/bin/env python3
"""Public replays with open team sheets (engine/tools/logs/fetch_replays.py, a Bo3 format) as input for `picks`: replay_games.py IN.jsonl TRAIN.jsonl
TEST.jsonl [--held 0.2] [--most 40]. One line per game and side, `reviewed` being the side across from the one to learn from. Sheets show
no stat points, so each set gets its species' commonest ones for its nature. No player counts for more than --most previews. TEST has the newest
matches. Names of players are left out."""
import sys, os, re, json, collections
a = sys.argv[1:]
def opt(k, d):
    if k in a: i = a.index(k); v = type(d)(a[i + 1]); del a[i:i + 2]; return v
    return d
held, most = opt("--held", 0.2), opt("--most", 40); root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../..")
tid = lambda s: re.sub(r"[^a-z0-9]", "", s.lower()); usage = {tid(k): v for k, v in json.load(open(root + "/engine/data/usage.json"))["species"].items()}
dex = json.load(open(root + "/tyranitar/data/dex.json")); stats = {tid(s["name"]): s["stats"] for s in dex["species"]}
def points(name, nature):
    l = (usage.get(tid(name)) or {}).get("spreads") or []; same = [s for s, _ in l if tid(s.split(":")[0]) == tid(nature)]
    if same: return same[0].split(":")[1].replace("/", ",")
    b = stats.get(tid(name), [0] * 6); return "32,32,,,,2" if b[1] >= b[3] else "32,,,32,,2"
def fill(sheet):
    out = []
    for s in sheet.split("]"): f = s.split("|"); f[5] = f[5] or "Serious"; f[6] = points(f[1] or f[0], f[5]); out.append("|".join(f))
    return "]".join(out)
games = [json.loads(l) for l in open(a[0])]; games.sort(key=lambda g: g["t"]); match = lambda g: re.search(r"game-bestof3-[a-z0-9]+-(\d+)", g["log"])[1]
order = list(dict.fromkeys(match(g) for g in games)); new = set(order[int(len(order) * (1 - held)):]); n = collections.Counter(); out = {False: [], True: []}
for g in games:
    who = re.findall(r"^\|player\|p[12]\|([^|]+)\|", g["log"], re.M)[:2]; lines = [l for l in g["log"].split("\n") if re.match(r"\|(poke|showteam|switch|drag|teampreview|start|turn|win)\b", l)]
    lines = [re.sub(r"^(\|showteam\|p[12]\|)(.*)$", lambda m: m[1] + fill(m[2]), l) for l in lines if not l.startswith("|win")]
    for s in range(min(2, len(who))):
        if n[who[s]] >= most: continue
        n[who[s]] += 1; out[match(g) in new].append(json.dumps({"id": "%s-%d" % (g["id"], s), "match": match(g), "log": "\n".join(lines), "reviewed": 1 - s, "rating": g.get("rating") or 0}))
for f, k in ((a[1], False), (a[2], True)): open(f, "w").write("".join(l + "\n" for l in out[k]))
print(len(games), "games,", len(n), "players;", len(out[False]), "previews to learn from,", len(out[True]), "held out")
