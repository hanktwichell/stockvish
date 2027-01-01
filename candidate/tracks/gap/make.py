#!/usr/bin/env python3
"""make.py DIR: writes the program of this check into DIR/c/t/x: ../port/src with three arms more or less deaf (README.md). Each change must fit exactly once.
- `twin`: as there, told what Showdown's log shows after every turn; `gap`: forgets what a turn said about the kind of player if one of ours had to be replaced in it, as the engine on Showdown does; `deaf`: the belief never moves from where a game starts.
- Whatever the arm, all three beliefs are kept, and how far they are from each other at every choice of a turn is counted. In the last field of a row: choices from turn 2 on, lean of the three, distance gap to twin, distance deaf to twin, turns told, turns forgotten (sums over the run)."""
import os, sys
H = os.path.dirname(os.path.abspath(__file__)); P = f'{H}/../port'; D = os.path.abspath(sys.argv[1]); C = f'{D}/c/t/x'; os.makedirs(C + '/src', exist_ok=True)
if not os.path.islink(f'{D}/c/lab'): os.symlink(os.path.realpath(f'{H}/../../lab'), f'{D}/c/lab')
get = lambda f: open(f).read()
def sub(t, pairs):
    for a, b in pairs: assert t.count(a) == 1, (t.count(a), a); t = t.replace(a, b)
    return t
def put(f, t):
    if not os.path.exists(f'{C}/{f}') or get(f'{C}/{f}') != t: open(f'{C}/{f}', 'w').write(t)
put('Cargo.toml', sub(get(f'{P}/Cargo.toml'), [('"track1"', '"gap"')])); put('Cargo.lock', sub(get(f'{P}/Cargo.lock'), [('"track1"', '"gap"')]))
put('src/reader.rs', sub(get(f'{P}/src/reader.rs'), [
 ('    pub place: bool }\npub fn act', '    pub place: bool, /** told every turn, as on Showdown, never */ pub ear: [salamence::search::Belief; 3], /** `ear[1]` before the last turn */ before: Option<salamence::search::Belief>, pub which: usize, pub lean: [f64; 8] }\npub fn act'),
 ('let begin = sw.s.belief.clone();\n', 'let begin = sw.s.belief.clone(); let ear = [begin.clone(), begin.clone(), begin.clone()];\n'),
 ('told: vec![], place: false }', 'told: vec![], place: false, ear, before: None, which: 0, lean: [0.0; 8] }'),
 ('self.sw.s.belief = self.begin.clone(); c', 'self.sw.s.belief = self.begin.clone(); self.ear = [self.begin.clone(), self.begin.clone(), self.begin.clone()]; self.before = None; c'),
 ('let l = b.legal_choices(side, false); self.open = None; let foe = 1 - side; if l.len() == 1', '''let l = b.legal_choices(side, false); self.open = None; let foe = 1 - side;
        // on Showdown we are only asked for a replacement if one of ours has to be replaced
        if b.request == RequestKind::Switch && l.iter().any(|c| c.slots.iter().any(|s| matches!(s, SlotChoice::Switch(_)))) { if let Some(x) = self.before.take() { self.ear[1] = x; self.lean[7] += 1.0; self.sw.s.belief = self.ear[self.which].clone() } }
        if b.request == RequestKind::Move && b.turn > 1 { let t = [0, 1, 2].map(|i| self.ear[i].types()); let d = |i: usize| (0..3).map(|k| (t[i][k] - t[0][k]).abs() as f64).sum::<f64>(); let s = |i: usize| t[i].iter().sum::<f32>() as f64; for (x, y) in self.lean.iter_mut().zip([1.0, s(0), s(1), s(2), d(1), d(2)]) { *x += y } }
        if l.len() == 1'''),
 ('            self.sw.s.belief.saw_marked(&m.iter().map(|(w, l)| (*w, l)).collect::<Vec<_>>()); }', '            self.before = Some(self.ear[1].clone()); self.lean[6] += 1.0; for i in 0..2 { self.ear[i].saw_marked(&m.iter().map(|(w, l)| (*w, l)).collect::<Vec<_>>()) } self.sw.s.belief = self.ear[self.which].clone() } else { self.before = None }')]))
put('src/main.rs', sub(get(f'{P}/src/main.rs'), [
 ('"twin" => (Arm::Twin, None),', '"twin" | "gap" | "deaf" => (Arm::Twin, None),'), ('s.place = place;', 's.place = place; s.which = match a[0].as_str() { "gap" => 1, "deaf" => 2, _ => 0 };'),
 ('s.log.map(|x| x.to_string()).join(" ")', 's.lean.map(|x| format!("{x:.3}")).join(" ")')]))
