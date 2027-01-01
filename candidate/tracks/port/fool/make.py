#!/usr/bin/env python3
"""make.py DIR: writes the program of the tests against fooling (README.md) into DIR/c/t/x: bar 2's program (../../../final/bar2/src) with the learner that would be shipped (../real/read.rs) in its victim, and with fixed steps instead of a clock if asked.
Nothing is copied by hand: every change stands here, and each must fit exactly once. What it changes:
- the victim is ../src/reader.rs (g3 with its own memory, and what Showdown's log shows of a reply), its learner replaced by read.rs: one for each pair of our six and theirs, told in the harness's own words. VICTIM: `g3` as in bar 2 (its own memory is told the exact reply); `g3read` the same and read.rs; `twin` and `read`: the same two, their own memory told only what the log shows, as on Showdown.
  As shipped it keeps the turns of the last 100 games; its trust and its counts of replies rest on all games, which only shows after game 100 (the student's test).
- the copy holds read.rs with all it has learned: it isn't told anything itself, the victim's own state is put in its place after every reply and every game. CHECK=1: before every question both are compared, byte for byte.
- STEPS=N: the victim searches N steps a move, the student ASTEPS; the copy's `askms` and `AMS` count steps too, `steps=` is its own search."""
import os, sys
H = os.path.dirname(os.path.abspath(__file__)); D = os.path.abspath(sys.argv[1]); C = f'{D}/c/t/x'; B = f'{H}/../../../final/bar2'; os.makedirs(C + '/src', exist_ok=True)
if not os.path.islink(f'{D}/c/lab'): os.symlink(os.path.realpath(f'{H}/../../../lab'), f'{D}/c/lab')
def get(f): return open(f).read()
def sub(t, pairs):
    for a, b in pairs: assert t.count(a) == 1, (t.count(a), a); t = t.replace(a, b)
    return t
def put(f, t):
    p = f'{C}/{f}'
    if not os.path.exists(p) or get(p) != t: open(p, 'w').write(t)
put('Cargo.toml', sub(get(f'{H}/../Cargo.toml'), [('"track1"', '"fool"'), ('Track 1 with only what the log of Showdown shows of a reply (README.md)', "The tests against fooling: bar 2's exploiters against the reader and its twin")])); put('Cargo.lock', sub(get(f'{H}/../Cargo.lock'), [('"track1"', '"fool"')]))
put('src/read.rs', sub(get(f'{H}/../real/read.rs'), [('pub struct Read {', '#[derive(Clone)]\npub struct Read {'), ('struct Open {', '#[derive(Clone)]\nstruct Open {')]))

r = sub(get(f'{H}/../src/reader.rs'), [
 ('them: Vec<u16>, plan: TeamChoice', 'them: Vec<u16>, pub plan: TeamChoice'),
 ('    pub place: bool }\npub fn act', '    pub place: bool, /** its own memory is told the exact reply, as in bar 2 */ pub exact: bool, /** it stands in an exploiter: its learner is only ever the one of its victim */ pub copy: bool, /** by our six and theirs */ pub files: HashMap<(Vec<u16>, Vec<u16>), Read>, /** steps of its searches of whole turns, and those turns */ pub steps: [f64; 2] }\npub fn act'),
 ('told: vec![], place: false }', 'told: vec![], place: false, exact: false, copy: false, files: HashMap::new(), steps: [0.0; 2] }'),
 ('pnet: &str, steps: usize, pv: u64', 'pnet: &str, time: &str, pv: u64'), ('sw:{net}:steps={steps}:{set}{see}', 'sw:{net}:{time}:{set}{see}'),
 ('{ p.steps = p.steps.div_ceil(4) }', '{ if p.steps > 0 { p.steps = p.steps.div_ceil(4) } else { p.time /= 4 } }'),
 ('let foe = 1 - side; if l.len() == 1 { return l[0]; }', 'let foe = 1 - side; if l.len() == 1 { if self.arm == Arm::Seen && b.request == RequestKind::Move { self.file().idle(b.turn as i64, &[(1.0, *b)], foe) } return l[0]; }'),
 ('        if b.request != RequestKind::Move || f.types.is_empty() { return f.mix[was].0; }', '        if b.request == RequestKind::Move { self.steps[0] += f.steps as f64; self.steps[1] += 1.0 } if b.request != RequestKind::Move || f.types.is_empty() { return f.mix[was].0; }'),
 ('        let by = self.arm == Arm::Seen && !self.place;', '        if self.arm == Arm::Seen { let i = self.file().pick(b.turn as i64, &w, foe, &f.types, &f.theirs, &f.games, safe); self.tell[5] += (i != was) as u8 as f64; return f.mix[i].0; }\n        let by = false;'),
 ('if self.place || b.request != RequestKind::Move { return; }', 'if self.place || self.exact || b.request != RequestKind::Move { return; }'),
 ('        if self.arm == Arm::Twin { self.observe(b, side, c); self.g3_saw(b, side, &s, was, told); return; }\n', '''        self.observe(b, side, c); self.g3_saw(b, side, &s, was, told); let _ = other;
        if self.arm == Arm::Seen && !self.copy && b.request == RequestKind::Move { let words = [0, 1].map(|q| word(&s[q])); assert!(self.file().reply(b.turn as i64, [&words[0], &words[1]]), "{words:?}"); }
    }
    fn file(&mut self) -> &mut Read { self.files.entry((self.us.clone(), self.them.clone())).or_insert_with(Read::new) }
    /// The copy's learner becomes its victim's.
    pub fn same_as(&mut self, o: &Reader) { let k = (o.us.clone(), o.them.clone()); if let Some(r) = o.files.get(&k) { self.files.insert(k, r.clone()); } }
    /// Has the copy learned what its victim has? Byte for byte, and under the same two sixes.
    pub fn alike(&self, o: &Reader) -> bool { self.arm != Arm::Seen || (&self.us, &self.them) == (&o.us, &o.them) && match (self.files.get(&(self.us.clone(), self.them.clone())), o.files.get(&(o.us.clone(), o.them.clone()))) { (Some(a), Some(b)) => a.bytes() == b.bytes(), (a, b) => a.map_or(0, |x| x.games) == b.map_or(0, |x| x.games) } }
#CUT#'''),
 ('        let t: Vec<&Turn> = self.turns.iter().collect(); self.m.fit', '        if self.arm == Arm::Seen { if !self.copy { self.file().over() } return; }\n        let t: Vec<&Turn> = self.turns.iter().collect(); self.m.fit'),
 ('use lab::{sal::Sw, *};', 'use crate::read::Read;\nuse lab::{sal::Sw, *};'),
])
# the old learner's half of `saw` is gone
a, b = r.split('#CUT#'); i = b.index("    /// Undoes what `observe` told the belief"); r = a + b[i:]
# a reply in the harness's words, as in ../real/same.py
s = get(f'{H}/../real/same.py'); w = s[s.index('fn word(s:'):]; w = w[:w.index("\n'''")] + '\n'
put('src/reader.rs', r + w)

put('src/play.rs', sub(get(f'{B}/src/play.rs'), [
 ('pub fn observe(&mut self, b: &Battle, s: usize, c: Choice) { if let Victim::G(g) = self { g.observe(b, s, c) } }', 'pub fn saw(&mut self, b: &Battle, s: usize, c: Choice, log: &[String]) { if let Victim::G(g) = self { g.saw(b, s, c, log, false) } }\n    /// what it has learned of replies becomes the other\'s\n    pub fn same_as(&mut self, o: &Victim) { if let (Victim::G(g), Victim::G(o)) = (self, o) { g.same_as(o) } }\n    pub fn alike(&self, o: &Victim) -> bool { match (self, o) { (Victim::G(g), Victim::G(o)) => g.alike(o), _ => true } }'),
 ('assert!(asks as u64 * ask < ams && pvasks as u64 * pvask < apv,', 'assert!(asks as u64 * ask < ams && pvasks as u64 * pvask <= apv,'),
 ('Victim::G(g) => { g.sw.s.p.time = t; g.pv.s.pv = pv }', 'Victim::G(g) => { if g.sw.s.p.steps > 0 { g.sw.s.p.steps = ms as usize } else { g.sw.s.p.time = t } g.pv.s.pv = pv }'),
 ('p.time /= small as u32;', 'if p.steps > 0 { p.steps = p.steps.div_ceil(small as usize) } else { p.time /= small as u32 }')]))

m = get(f'{B}/src/main.rs'); m = '//! Made by candidate/tracks/port/fool/make.py from candidate/final/bar2/src/main.rs; what differs stands there.\n' + m
put('src/main.rs', sub(m, [
 ('mod reader;\n', 'mod read;\nmod reader;\n'),
 ('let mg = match a[1].as_str() { "mg" => true, "g3" => false, x => panic!("{x}") };', 'let mg = match a[1].as_str() { "mg" => true, "g3" | "g3read" | "twin" | "read" => false, x => panic!("{x}") }; let (arm, exact) = (if a[1].ends_with("read") { Arm::Seen } else { Arm::Twin }, a[1].starts_with("g3")); let (vst, ast) = (n("STEPS", 0), n("ASTEPS", 0)); assert!((vst > 0) == (ast > 0) || a[2].starts_with("copy"));'),
 ('Victim::G(Reader::new(Arm::Twin, None, &format!("{nets}/r8.bin"), &format!("{nets}/c128.bin"), &format!("ms={vms}"), vpv, see, habit, r.next_u64()))', 'let mut g = Reader::new(arm, None, &format!("{nets}/r8.bin"), &format!("{nets}/c128.bin"), &if vst > 0 { format!("steps={vst}") } else { format!("ms={vms}") }, vpv, see, habit, r.next_u64()); g.exact = exact; Victim::G(g)'),
 ('salamence.bin:ms={ams}:pv={apv}', 'salamence.bin:{}:pv={apv}'), (':learn=1:pfloor=1{}{see}", if x', ':learn=1:pfloor=1{}{see}", if ast > 0 { format!("steps={ast}") } else { format!("ms={ams}") }, if x'),
 ('                v.observe(&b, foe, mine); match &mut s { Attack::S(z) => z.observe(&b, me, his), Attack::C(z) => { z.v.observe(&b, foe, mine); if', '                match &mut s { Attack::S(z) => z.observe(&b, me, his), Attack::C(z) => { if'),
 ('let was = b; b.choose(&mut Ctx::new(&mut gr), if me == 0 { [mine, his] } else { [his, mine] }); k.after', 'let was = b; let mut log = vec![]; b.choose(&mut Ctx::with_log(&mut gr, &mut log), if me == 0 { [mine, his] } else { [his, mine] }); v.saw(&was, foe, mine, &log); if let Attack::C(z) = &mut s { z.v.saw(&was, foe, mine, &log); z.v.same_as(&v) } k.after'),
 ('z.v.over(&b, foe, &k, &picks[me], six[me], 1.0 - won); z.tell }', 'z.v.over(&b, foe, &k, &picks[me], six[me], 1.0 - won); z.v.same_as(&v); z.tell }'),
 ('x => { let c = victim(see, &mut r);', 'x => { let mut c = victim(see, &mut r); if let Victim::G(g) = &mut c { g.copy = true }'),
 ('let t = Instant::now(); let mine = match &mut s {', 'if let (Attack::C(z), true) = (&s, check) { assert!(z.v.alike(&v), "run {run} game {g}: the copy differs from its victim") }\n                let t = Instant::now(); let mine = match &mut s {'),
 ('let old = std::fs::read_to_string(&a[8])', 'let check = e("CHECK", "0") == "1"; let old = std::fs::read_to_string(&a[8])'),
 ('{after:.0} {} {:.0} .\\n"', '{after:.0} {} {:.0} {} .\\n"'),
 ('{ z.steps[0] / z.steps[1].max(1.0) } else { 0.0 });', '{ z.steps[0] / z.steps[1].max(1.0) } else { 0.0 }, if let Victim::G(z) = &v { let f = z.files.get(&z.sixes()); format!("{} {} {:.0}", f.map_or(0, |f| f.games), f.map_or(0, |f| f.m.way), z.tell[5]) } else { "0 0 0".into() });'),
]))
t = get(f'{C}/src/reader.rs'); put('src/reader.rs', sub(t, [('    fn file(&mut self)', '    pub fn sixes(&self) -> (Vec<u16>, Vec<u16>) { (self.us.clone(), self.them.clone()) }\n    fn file(&mut self)')]))
