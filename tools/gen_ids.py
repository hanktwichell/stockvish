#!/usr/bin/env python3
"""Regenerate src/ids.rs from every `k.a_*`, `k.i_*`, `k.m_*`, `k.s_*` the simulator uses (plus the names already listed)."""
import re, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
src = root / "src"
ids_rs = src / "ids.rs"
names = {"a": set(), "i": set(), "m": set(), "s": set()}
old = ids_rs.read_text()
for kind, n in re.findall(r"\b([aims])_([a-z0-9]+)\b", old.split("ids! {", 1)[1] if "ids! {" in old else ""):
    names[kind].add(n)
for f in src.rglob("*.rs"):
    if f == ids_rs:
        continue
    for kind, n in re.findall(r"\bk\.([aims])_([a-z0-9]+)\b", f.read_text()):
        names[kind].add(n)
def block(kind, label):
    items = ", ".join(f"{kind}_{n}" for n in sorted(names[kind]))
    return f"    {label} {{ {items} }}\n"
head = old.split("ids! {", 1)[0]
tail = "}\n\nstatic IDS: OnceLock<Ids> = OnceLock::new();\n\n#[inline]\npub fn ids() -> &'static Ids {\n    IDS.get_or_init(build)\n}\n"
ids_rs.write_text(head + "ids! {\n" + block("a", "abilities") + block("i", "items") + block("m", "moves") + block("s", "species") + tail)
print({k: len(v) for k, v in names.items()})
