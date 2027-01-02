//! Salamence in the bench: `sw:NET:key=value:...` plays its own search over guessed worlds, as its engine does (a quarter of the steps for a replacement, its belief about
//! the kind of opponent moved by what they do), with its own keys (`salamence::player`) and `sets=Q back=Q worlds=N` (`Level`), and `val=NET`: the win chance of another network, at preview too.
//! `reply=1`: leans on their likeliest move, exactly as switch 21 of `bin/many.rs` alone ("answers their likeliest replies"); only when a single world is searched.
//! And records of positions for teaching such a network (`bin/srolls.rs`, `train_judge.py --kind sal`).
use crate::*;
use salamence::enc::*;
use salamence::facts::key;
use salamence::net::{Net, Store};
use salamence::player::{net, Sal};
use salamence::search::{take, Search};
use vgc::sim::choice::{Choice, TeamChoice};

pub struct Sw { pub s: Sal, pub lv: Level, worth: Option<(&'static Net, Store)>, reply: bool, r: Xoshiro, seen: Vec<(f32, Vec<(Choice, [f32; 4])>)>, /** searches of whole turns, growth steps, worlds, seconds; previews, searches in them */ pub t: [f64; 6] }
impl Sw {
    pub fn new(spec: &str, seed: u64) -> Sw {
        let mut lv = Level { sets: 1.0, back: 1.0, n: 1 }; let mut worth = None; let mut reply = false;
        let rest: Vec<&str> = spec.strip_prefix("sw:").unwrap().split(':').filter(|x| match x.split_once('=') {
            Some(("sets", v)) => { lv.sets = v.parse().unwrap(); false }
            Some(("back", v)) => { lv.back = v.parse().unwrap(); false }
            Some(("worlds", v)) => { lv.n = v.parse().unwrap(); false }
            Some(("val", v)) => { worth = Some((net(v), Store::new())); false }
            Some(("reply", v)) => { reply = v == "1"; false }
            _ => true }).collect();
        Sw { s: Sal::new(&format!("sal:{}", rest.join(":")), seed), lv, worth, reply, r: Xoshiro::new(seed ^ 0x5a1), seen: vec![], t: [0.0; 6] }
    }
    pub fn choose(&mut self, b: &Battle, side: usize, g: &Guess, k: &Known) -> Choice {
        self.seen.clear();
        let l = b.legal_choices(side, false);
        if l.len() == 1 { return l[0]; }
        let foe = 1 - side;
        let same = |a: &Battle, b: &Battle| (0..b.sides[foe].n as usize).all(|i| { let (x, y) = (&a.sides[foe].mons[i], &b.sides[foe].mons[i]); key(x) == key(y) && x.status_turns == y.status_turns });
        let mut w: Vec<(f32, Battle)> = vec![];
        for (p, x) in g.worlds(b, foe, k, self.lv.n, &mut self.r) { match w.iter_mut().find(|y| same(&y.1, &x)) { Some(y) => y.0 += p, None => w.push((p, x)) } }
        let t0 = std::time::Instant::now();
        let mut p = self.s.p.clone(); p.types = self.s.belief.types();
        if b.request != RequestKind::Move { if p.steps > 0 { p.steps = p.steps.div_ceil(4) } else { p.time /= 4 } }
        if b.request == RequestKind::Move && w.len() > 1 { if let Some((f, one_in)) = keep() { if self.r.random(*one_in) == 0 { let mut o = vec![]; put(&w, side, p.types, &mut o); std::io::Write::write_all(&mut *f.lock().unwrap(), &o).unwrap() } } }
        let mut z = Search::new(self.s.net, &mut self.s.st, p, self.r.next_u64());
        if let Some((n, st)) = self.s.people.as_mut() { z.people = Some((*n, st)) }
        if let Some((n, st)) = self.worth.as_mut() { z.worth = Some((*n, st)) }
        let f = z.run(&w, side, None);
        if std::env::var("STEPS").is_ok() && b.request == RequestKind::Move { eprintln!("turn {} left {} worlds {} steps {} ms {:.0} second {}", b.turn, (0..2).map(|s| (0..b.sides[s].n as usize).filter(|&i| b.sides[s].mons[i].hp > 0).count()).sum::<usize>(), w.len(), f.steps, 1e3 * t0.elapsed().as_secs_f64(), self.worth.is_some()) }
        if b.request == RequestKind::Move { for (a, x) in self.t.iter_mut().zip([1.0, f.steps as f64, w.len() as f64, t0.elapsed().as_secs_f64()]) { *a += x } }
        let lean = if self.reply { assert!(w.len() == 1, "reply=1 with several worlds"); Some(replied(&f)) } else { None };
        if b.request == RequestKind::Move && !f.types.is_empty() { self.seen = w.iter().map(|x| x.0).zip(f.types).collect() }
        lean.unwrap_or_else(|| take(&f.mix, self.s.floor, &mut self.r))
    }
    /// As `Sal::team_preview`: all sheets open, `pv` milliseconds of searches after the table.
    pub fn preview(&mut self, b: &Battle, side: usize) -> TeamChoice {
        let mut p = self.s.p.clone(); p.steps = 40; p.mine = 12; p.theirs = 12; p.time = std::time::Duration::from_millis(200);
        let f = salamence::preview::preview_with(self.s.net, &mut self.s.st, self.worth.as_mut().map(|(n, s)| (*n, s)), &[(1.0, *b)], side, std::time::Duration::from_millis(self.s.pv), &p, 0, self.r.next_u64(), None);
        self.t[4] += 1.0; self.t[5] += f.refined as f64;
        salamence::preview::take(&f.mix, self.s.pfloor, &mut self.r)
    }
    /// For `student`: the types of a search it ran itself.
    pub fn watch(&mut self, w: &[(f32, Battle)], types: &[Vec<(Choice, [f32; 4])>]) { self.seen = w.iter().map(|x| x.0).zip(types.iter().cloned()).collect() }
    pub fn observe(&mut self, c: Choice) { let m = std::mem::take(&mut self.seen); if !m.is_empty() { self.s.belief.saw(&m.iter().map(|x| (x.0, &x.1)).collect::<Vec<_>>(), |x| *x == c) } }
}

/// Our likeliest move once each share is moved by what the move is worth against the square of their shares, less what it is worth against the shares themselves (0.03 of win chance is a factor of e, at most three of them).
fn replied(f: &salamence::search::Found) -> Choice {
    let y = &f.theirs[0]; let t: f32 = y.iter().map(|x| x.1 * x.1).sum(); let k = y.len();
    let w: Vec<f32> = f.mix.iter().enumerate().map(|(i, x)| { let s: f32 = y.iter().enumerate().map(|(j, z)| z.1 * z.1 / t * f.game[i * k + j]).sum(); x.1.max(1e-6) * ((s - f.each[i]) / 0.03).clamp(-3.0, 3.0).exp() }).collect();
    f.mix[(0..w.len()).max_by(|&a, &b| w[a].total_cmp(&w[b])).unwrap()].0
}

/// Bytes of a position's record.
pub const SREC: usize = 8 * (7 * 2 + NS + ND) + 2 * NF + 2 + 8;
/// What Salamence's network sees of a position, as its own training records hold it (`salamence::rec`), then 0 an opening, 1 a later turn or 2 a replacement to be chosen, the share of playouts side 0 won and what the network said of side 0.
pub fn position(b: &Battle, kind: u8, y: f32, v: f32, o: &mut Vec<u8>) {
    let q = |x: f32| (x * 64.0).round().clamp(-127.0, 127.0) as i8 as u8;
    let start = o.len();
    let mut cards: Cards<()> = Cards::new(); let s = snap(b, &mut cards, |_| ());
    let mon = |sd: usize, i: usize| if s.at[sd][i] == EMPTY { None } else { Some(&b.sides[sd].mons[s.at[sd][i] as usize]) };
    for sd in 0..2 { for i in 0..4 { let mut x = [0u16; 7]; if let Some(m) = mon(sd, i) { x[0] = m.species + 1; x[1] = m.item; x[2] = m.ability; for k in 0..m.nmoves as usize { x[3 + k] = m.moves[k] + 1 } } for v in x { o.extend(v.to_le_bytes()) } } }
    for sd in 0..2 { for i in 0..4 { let mut f = [0.0; NS]; if let Some(m) = mon(sd, i) { static_feats(m, &mut f) } o.extend(f.map(q)) } }
    for sd in 0..2 { for i in 0..4 { o.extend(s.dynf[sd][i].map(q)) } }
    for sd in 0..2 { let mut f = [0.0; NF]; field_feats(b, sd, &mut f); o.extend(f.map(q)) }
    o.extend((kind as u16).to_le_bytes()); o.extend(y.to_le_bytes()); o.extend(v.to_le_bytes());
    assert_eq!(o.len() - start, SREC);
}

/// `GAP=file:N`: one in N of the whole turns a `sw:` player searches is kept as it saw them, for `bin/gap.rs`.
fn keep() -> Option<&'static (std::sync::Mutex<std::fs::File>, u32)> {
    static F: std::sync::OnceLock<Option<(std::sync::Mutex<std::fs::File>, u32)>> = std::sync::OnceLock::new();
    F.get_or_init(|| std::env::var("GAP").ok().map(|x| { let (p, n) = x.rsplit_once(':').unwrap(); (std::sync::Mutex::new(std::fs::File::create(p).unwrap()), n.parse().unwrap()) })).as_ref()
}
pub struct Kept { pub worlds: Vec<(f32, Battle)>, pub side: usize, pub types: [f32; 3] }
fn put(w: &[(f32, Battle)], side: usize, types: [f32; 3], o: &mut Vec<u8>) {
    o.extend((w.len() as u32).to_le_bytes()); o.extend((side as u32).to_le_bytes()); for x in types { o.extend(x.to_le_bytes()) }
    for (p, b) in w { o.extend(p.to_le_bytes()); o.extend(unsafe { std::slice::from_raw_parts(b as *const Battle as *const u8, std::mem::size_of::<Battle>()) }) }
}
/// Reads what the same build wrote.
pub fn kept(path: &str) -> Vec<Kept> {
    let d = std::fs::read(path).unwrap(); let mut at = 0; let mut o = vec![];
    let u = |at: &mut usize| { let x = u32::from_le_bytes(d[*at..*at + 4].try_into().unwrap()); *at += 4; x };
    while at < d.len() {
        let (n, side) = (u(&mut at) as usize, u(&mut at) as usize); let types = [0; 3].map(|_| f32::from_bits(u(&mut at)));
        let worlds = (0..n).map(|_| { let p = f32::from_bits(u(&mut at)); let b = unsafe { std::ptr::read_unaligned(d[at..].as_ptr() as *const Battle) }; at += std::mem::size_of::<Battle>(); (p, b) }).collect();
        o.push(Kept { worlds, side, types });
    }
    o
}
