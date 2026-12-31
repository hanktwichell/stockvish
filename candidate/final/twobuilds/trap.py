"""trap.py POSITION.rs: the two functions that read Showdown's state stop the program when they are called."""
import re, sys
t = open(sys.argv[1]).read()
for name in ("apply_volatile", "from_json_sampled"):
    t, n = re.subn(r"(\nfn |\npub fn )" + name + r"\([^{]*\{", lambda m: m.group(0) + ' if std::env::args().count() < 1000 { panic!("REACHED ' + name + '") }', t); assert n == 1, name
open(sys.argv[1], "w").write(t)
