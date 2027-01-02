#!/usr/bin/env python3
"""same.py DIR: makes in DIR a copy of the measured program (../src) that runs read.rs beside reader.rs in every game of the arm `seen` and stops at the first difference.
Compared, by every bit: after each choice the options' names, features, pay tables, what each way plays and is worth, and the move; after each reply what was learned of it and remembered; after each game all kept turns, the weights and the way.
read.rs is told the reply as the harness would tell it, in words, and after every game it is written out and read in again, as if the program had been stopped there."""
import os, sys
H = os.path.dirname(os.path.abspath(__file__)); D = os.path.abspath(sys.argv[1]); C = f'{D}/c/t/x'; os.makedirs(C + '/src', exist_ok=True)
if not os.path.islink(f'{D}/c/lab'): os.symlink(os.path.realpath(f'{H}/../../../lab'), f'{D}/c/lab')
def sub(t, pairs):
    for a, b in pairs: assert t.count(a) == 1, (t.count(a), a); t = t.replace(a, b)
    return t
open(C + '/Cargo.toml', 'w').write(open(f'{H}/../Cargo.toml').read()); open(C + '/src/main.rs', 'w').write(sub(open(f'{H}/../src/main.rs').read(), [('mod reader;\n', f'mod reader;\n#[path = "{H}/read.rs"] pub mod read;\n')]))
t = sub(open(f'{H}/../src/reader.rs').read(), [
 ('    pub place: bool }\npub fn act', '    pub place: bool, port: crate::read::Read }\npub fn act'),
 ('told: vec![], place: false }', 'told: vec![], place: false, port: crate::read::Read::new() }'),
 ('self.open = None; let foe = 1 - side; if l.len() == 1 { return l[0]; }', 'self.open = None; let foe = 1 - side; if l.len() == 1 { if b.request == RequestKind::Move { self.port.idle(b.turn as i64, &[(1.0, *b)], foe); } return l[0]; }'),
 ('        let t = Turn { x, y: 0, part: vec![], safe, pay };', '        let j = if self.arm == Arm::Seen { self.port.pick(b.turn as i64, &w, foe, &f.types, &f.theirs, &f.games, safe.clone()) } else { 0 };\n        let t = Turn { x, y: 0, part: vec![], safe, pay };'),
 ('self.tell[5] += (i != was) as u8 as f64; f.mix[i].0', 'self.tell[5] += (i != was) as u8 as f64; if self.arm == Arm::Seen { assert_eq!(i, j); let o = self.open.as_ref().unwrap(); let p = self.port.now().unwrap(); assert_eq!(&o.name, p.0); let q = p.1.as_ref().unwrap(); assert!(o.t.x.len() == q.x.len() && o.t.x.iter().zip(&q.x).all(|(a, b)| a.f.map(f32::to_bits) == b.f.map(f32::to_bits) && a.own == b.own)); assert!(o.t.safe == q.safe && o.t.pay == q.pay && &o.worth == p.2); } f.mix[i].0'),
 ('if b.request != RequestKind::Move { self.open = keep.0; return; }', 'if b.request != RequestKind::Move { self.open = keep.0; return; } let words = [0, 1].map(|q| word(&s[q])); assert!(self.port.reply(b.turn as i64, [&words[0], &words[1]]), "{words:?}");'),
 ('*self.seen.entry((at, hash([a[0].unwrap(), a[1].unwrap()]))).or_default() += 1.0; }\n', '*self.seen.entry((at, hash([a[0].unwrap(), a[1].unwrap()]))).or_default() += 1.0; }\n        let p = self.port.known(); assert_eq!(p.0, &self.last, "{words:?}"); assert!(p.1 == &self.met && p.2 == &self.seen && self.gain == self.port.gain && self.tell == self.port.tell && self.log[..5].iter().zip(&self.port.log).all(|(a, b)| *a as u64 == *b), "{words:?} {:?} {:?}", self.log, self.port.log);\n'),
])
i = t.rindex('.unwrap();\n    }\n}'); t = t[:i] + '''.unwrap();
        if self.arm == Arm::Seen { self.port.over(); let p = self.port.known(); assert!(p.3.len() == self.turns.len() && p.3.iter().zip(&self.turns).all(|(a, b)| a.x.iter().zip(&b.x).all(|(a, b)| a.f == b.f && a.own == b.own) && a.y == b.y && a.part == b.part));
            assert!(self.m.way == self.port.m.way && self.m.w.iter().zip(&self.port.m.w).all(|(a, b)| a.to_bits() == b.to_bits())); let b = self.port.bytes(); self.port = crate::read::Read::from(&b).unwrap(); assert!(self.port.bytes() == b); SIZE.fetch_max(b.len(), std::sync::atomic::Ordering::Relaxed); SAME.fetch_add(1, std::sync::atomic::Ordering::Relaxed); if self.log[0] % 64 == 0 { eprintln!("games alike {}, largest file {}", SAME.load(std::sync::atomic::Ordering::Relaxed), SIZE.load(std::sync::atomic::Ordering::Relaxed)) } }
    }
}
pub static SAME: std::sync::atomic::AtomicUsize = std::sync::atomic::AtomicUsize::new(0);
pub static SIZE: std::sync::atomic::AtomicUsize = std::sync::atomic::AtomicUsize::new(0);
fn word(s: &Option<Shown>) -> String { let d = dex(); let m = |m: Option<bool>| match m { Some(true) => "y", Some(false) => "n", None => "?" }; match s { None => "-".into(), Some(Shown::Stayed(_, x)) => format!("stay:{}", m(*x)), Some(Shown::All(_, a, aim, mega)) => if (20000..30000).contains(a) { let s = d.sp(a - 20000); format!("switch:{}:{}", s.id, if s.base_species.is_empty() { &s.id } else { &s.base_species }) } else { format!("move:{}:{}:{}", if *a == 9999 { "struggle".into() } else { d.mv(*a as _).id.clone() }, aim.map_or("?".into(), |x| x.to_string()), m(Some(*mega))) } } }
'''
open(C + '/src/reader.rs', 'w').write(t)
