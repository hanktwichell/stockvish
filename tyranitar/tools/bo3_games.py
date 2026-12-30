#!/usr/bin/env python3
"""Our bots' best-of-three games as input for engine/tools/logs/ingest.js and `picks`, to learn from what their opponents chose:
  bo3_games.py RAW.jsonl OUT.jsonl [--delay 0.35]
Reads the public replays that ladder/bo3.json links to, newest first and one at a time; those already in RAW are skipped, so a later run adds
the new ones. OUT has a line {id, t, log, reviewed: our side} a game, oldest first. Sheets show no stat points, so each set gets its species'
commonest ones for its nature. RAW and OUT hold players' names: don't commit them."""
import sys, os, re, json, time, collections, urllib.request
a = sys.argv[1:]; delay = 0.35
if "--delay" in a: i = a.index("--delay"); delay = float(a[i + 1]); del a[i:i + 2]
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../.."); tid = lambda s: re.sub(r"[^a-z0-9]", "", s.lower())
usage = {tid(k): v for k, v in json.load(open(root + "/engine/data/usage.json"))["species"].items()}; stats = {tid(s["name"]): s["stats"] for s in json.load(open(root + "/tyranitar/data/dex.json"))["species"]}
have = {json.loads(l)["id"] for l in open(a[0])} if os.path.exists(a[0]) else set(); bad = 0
with open(a[0], "a") as out:
    for m in sorted(json.load(open(root + "/ladder/bo3.json"))["matches"], key=lambda m: m["date"], reverse=True):
        for g in m["games"]:
            r = g.get("replay") or ""; i = r.rsplit("/", 1)[-1]
            if i in have or bad > 5 or not re.match(r"https://replay\.pokemonshowdown\.com/gen9championsvgc2026regmdbo3-\d+$", r): continue
            try:
                with urllib.request.urlopen(urllib.request.Request(r + ".json", headers={"User-Agent": "replay-reader"}), timeout=30) as f: log = json.load(f)["log"]
                out.write(json.dumps({"id": i, "bot": m["bot"], "date": m["date"], "log": log}) + "\n"); bad = 0; time.sleep(delay)
            except Exception as e: bad += 1; print(i, e, file=sys.stderr); time.sleep(5 * bad)
def points(name, nature):
    l = (usage.get(tid(name)) or {}).get("spreads") or []; same = [s for s, _ in l if tid(s.split(":")[0]) == tid(nature)]
    if same: return same[0].split(":")[1].replace("/", ",")
    b = stats.get(tid(name), [0] * 6); return "32,32,,,,2" if b[1] >= b[3] else "32,,,32,,2"
def fill(sheet):
    out = []
    for s in sheet.split("]"): f = s.split("|"); f[5] = f[5] or "Serious"; f[6] = points(f[1] or f[0], f[5]); out.append("|".join(f))
    return "]".join(out)
why = collections.Counter()
with open(a[1], "w") as out:
    for g in sorted((json.loads(l) for l in open(a[0])), key=lambda g: g["date"] + g["id"]):
        me = [p for p, n in re.findall(r"^\|player\|(p[12])\|([^|]+)\|", g["log"], re.M) if n == g["bot"]]
        if not me: why["our bot not found"] += 1; continue
        if g["log"].count("|showteam|") < 2 or "\n|turn|1" not in g["log"]: why["no sheets or no turns"] += 1; continue
        log = re.sub(r"^(\|showteam\|p[12]\|)(.*)$", lambda m: m[1] + fill(m[2]), g["log"], flags=re.M); out.write(json.dumps({"id": g["id"], "t": 0, "log": log, "reviewed": int(me[0] == "p2"), "rating": 0}) + "\n"); why["written"] += 1
print(dict(why))
