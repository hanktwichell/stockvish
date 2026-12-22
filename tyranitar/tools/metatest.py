#!/usr/bin/env python3
"""Steps of tools/metatest.sh: metatest.py pick|split|report WORKDIR"""
import json, re, sys
step, W = sys.argv[1:3]
ident = lambda s: re.sub(r"[^a-z0-9]", "", s.lower())
teams = lambda f: [x.strip() for x in re.split(r"(?m)^(?==== )", open(f"{W}/{f}").read()) if x.startswith("===")]
mons = lambda t: [ident(re.sub(r" \([MF]\)$", "", m)) for m in re.findall(r"(?m)^(\S[^\n@]*?) +@ ", t)]
def newcomers():
    e = json.load(open(f"{W}/cur/events.json")); seen = lambda k: {p for x in e if k(x) for t in x["teams"] for p in t[0]}
    return seen(lambda x: x["regulation"] == "M-D") - seen(lambda x: x["regulation"] == "M-C" and x["date"] < "2026-12-03")
if step == "pick":      # the first 120 different sixes of the draw, without their spreads
    out, six = [], set()
    for t in teams("draw.txt"):
        k = tuple(sorted(mons(t)))
        if len(k) == 6 and k not in six: six.add(k); out.append(re.sub(r"(?m)^EVs:.*\n", "", t))
    assert len(out) >= 120; out = out[:120]; new = newcomers()
    open(f"{W}/targets_raw.txt", "w").write("\n\n".join(out) + "\n"); print(len(out), "teams,", sum(bool(new & set(mons(t))) for t in out), "with newcomers")
elif step == "split":
    for i, t in enumerate(teams("start.txt"), 1): open(f"{W}/t/{i:03d}.txt", "w").write(t + "\n")
else:
    def read(f): return {m[2]: float(m[1]) for m in (re.match(r"\s*([\d.]+) ±[\d.]+\s+(.+?)  ", l) for l in open(f"{W}/{f}")) if m}
    r = {(a, f): read(f"{a}.{f}") for a in ("cur", "old", "start") for f in ("md", "lv")}
    names = [re.match(r"=== (?:\[[^]]*\] )?(.+?) ===", t)[1] for t in teams("arm_cur.txt")]; new = newcomers()
    has = {n: bool(new & set(mons(t))) for n, t in zip(names, teams("arm_cur.txt"))}
    ok = [n for n in names if all(n in x for x in r.values())]; print(f"{len(ok)} of {len(names)} teams judged in every version")
    def show(what, g, k=ok):
        d = [100 * g(n) for n in k]; m = sum(d) / len(d); se = (sum((x - m) ** 2 for x in d) / (len(d) - 1) / len(d)) ** 0.5
        print(f"{what:<52} {m:+.2f}% ± {se:.2f}  z {m/se:+.1f}  95% {m-1.96*se:+.2f} to {m+1.96*se:+.2f}  {sum(x > 0 for x in d)} up {sum(x < 0 for x in d)} down of {len(d)}")
    diff = lambda f: lambda n: r["cur", f][n] - r["old", f][n]
    show("PRIMARY current - old, M-D field", diff("md")); show("current - old, Las Vegas (M-C) field", diff("lv"))
    show("M-D difference less the Las Vegas one", lambda n: diff("md")(n) - diff("lv")(n))
    show("primary, teams with newcomers", diff("md"), [n for n in ok if has[n]]); show("primary, teams without", diff("md"), [n for n in ok if not has[n]])
    for a in ("cur", "old"):
        for f in ("md", "lv"): show(f"{a} - starting spreads, {f} field", lambda n: r[a, f][n] - r["start", f][n])
