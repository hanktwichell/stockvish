//! Learns how one opponent replies to our six with theirs, from game to game, and plays the better answer as far as that has proved right.
//! The form `seen` of Garchomp's `candidate/tracks/port/src/reader.rs`, which was measured in the simulator, for the protocol: the same sums, options merged by name, and a file for each pair of sixes instead of a run in memory.
//! Nothing here knows of the harness or of the networks, so that the bench can run it beside `reader.rs` and compare every bit.
use std::collections::HashMap;
use vgc::{dex::*, sim::choice::{Choice, SlotChoice}, state::*};

pub const F: usize = 20;
pub const WAYS: usize = 8;
/// Games whose turns are kept; longer was never measured.
pub const KEPT: usize = 100;
pub const START: [f32; F] = [0.25, 0.25, 0.2, 0.05, 0.25, 2.0, 1.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0];
#[derive(Clone, Debug, PartialEq)]
pub struct Opt { pub f: [f32; F], pub own: Vec<u32> }
/// One turn: their options, which came (`part`: several that fit what was seen, by the search's own shares; empty: y alone), our safe shares and what each of our moves is worth against each option (rows ours).
#[derive(Clone, Debug, PartialEq)]
pub struct Turn { pub x: Vec<Opt>, pub y: usize, pub part: Vec<(usize, f32)>, pub safe: Vec<f32>, pub pay: Vec<f32> }
/// What the log shows of one place's choice: species or move number as in `act`, the aim only where it is sure, Mega if known.
#[derive(Clone, Copy, PartialEq, Debug)]
pub enum Shown { All(u16, Option<i8>, Option<bool>), /** not a switch; Mega */ Stayed(Option<bool>), Hidden }
pub type Name = ([(u16, u16, i8); 2], [bool; 2]);
struct Open { turn: i64, field: [u16; 4], name: Vec<Name>, t: Option<Turn>, worth: Vec<[f32; WAYS]> }
/// The weights: F for the features, h for the hashed ones; and the way it plays (0: the search's own move).
#[derive(Clone, Debug, PartialEq)]
pub struct Model { pub w: Vec<f32>, pub h: usize, pub way: usize }
pub struct Read { pub m: Model, turns: Vec<Turn>, /** turns of each kept game */ per: Vec<u32>, now: u32, pub gain: [f64; WAYS], seen: HashMap<([u16; 4], u64), f32>, met: HashMap<[u16; 4], f32>, last: [Option<(u16, u16, i8)>; 2], open: Option<Open>,
    /// turns predicted, log chance of what came under the search's mix and the model, first guess right for both, turns with another move
    pub tell: [f64; 6],
    /// turns with a reply, known fully, in part, nothing of either, no option fits
    pub log: [u64; 5], pub games: u64 }

/// A place's choice: the species there, the move's number (20000 + species: a switch; 9999: Struggle; 30000: nothing) and the aim.
pub fn act(b: &Battle, s: usize, q: usize, c: &SlotChoice) -> (u16, u16, i8) { let i = b.sides[s].active[q]; let sp = if i == NONE { 0 } else { b.sides[s].mons[i as usize].base_species }; match c {
    SlotChoice::Move { slot, target, .. } => (sp, if i != NONE && (*slot as usize) < 4 { b.sides[s].mons[i as usize].moves[*slot as usize] as u16 } else { 9999 }, *target), SlotChoice::Switch(j) => (sp, 20000 + b.sides[s].mons[*j as usize].base_species, 0), _ => (sp, 30000, 0) } }
fn hash(a: impl std::hash::Hash) -> u64 { use std::hash::Hasher; let mut h = std::collections::hash_map::DefaultHasher::new(); a.hash(&mut h); h.finish() }
fn named(b: &Battle, s: usize, c: &Choice) -> Name { ([0, 1].map(|q| act(b, s, q, &c.slots[q])), [0, 1].map(|q| matches!(c.slots[q], SlotChoice::Move { mega: true, .. }))) }
fn field(b: &Battle, s: usize) -> [u16; 4] { let g = |s: usize, q: usize| { let i = b.sides[s].active[q]; if i == NONE { 0 } else { b.sides[s].mons[i as usize].base_species } }; [g(s, 0), g(s, 1), g(1 - s, 0), g(1 - s, 1)] }
fn fits(n: &Name, s: &[Option<Shown>; 2]) -> bool { (0..2).all(|q| match s[q] { None | Some(Shown::Hidden) => true, Some(Shown::All(a, aim, mega)) => n.0[q].1 == a && aim.map_or(true, |x| x == n.0[q].2) && mega.map_or(true, |m| m == n.1[q]), Some(Shown::Stayed(mega)) => n.0[q].1 < 20000 && mega.map_or(true, |m| m == n.1[q]) }) }
fn soft(v: &mut [f32]) { let m = v.iter().cloned().fold(f32::MIN, f32::max); let mut t = 0.0; for x in v.iter_mut() { *x = (*x - m).exp(); t += *x } for x in v.iter_mut() { *x /= t } }
pub fn top(v: &[f32]) -> usize { (0..v.len()).max_by(|&a, &b| v[a].total_cmp(&v[b])).unwrap() }
impl Model {
    pub fn new(h: usize) -> Model { let mut w = START.to_vec(); w.resize(F + h, 0.0); Model { w, h, way: 0 } }
    pub fn chances(&self, x: &[Opt]) -> Vec<f32> { let mut v: Vec<f32> = x.iter().map(|o| o.f.iter().zip(&self.w).map(|(a, b)| a * b).sum::<f32>() + o.own.iter().map(|i| self.w[F + *i as usize % self.h]).sum::<f32>()).collect(); soft(&mut v); v }
    /// The move each way plays, and what it is worth against every reply less what the safe one is.
    pub fn ways(&self, t: &Turn) -> ([usize; WAYS], Vec<[f32; WAYS]>) {
        let (n, k) = (t.safe.len(), t.x.len()); let q = self.chances(&t.x); let was = top(&t.safe); let m = t.safe[was].max(1e-6);
        let hope: Vec<f32> = (0..n).map(|i| (0..k).map(|j| q[j] * t.pay[i * k + j]).sum()).collect(); let mut pick = [was; WAYS];
        for v in 1..WAYS { let l = v as f32 / (WAYS - 1) as f32; pick[v] = top(&(0..n).map(|i| (1.0 - l) * 0.03 * (t.safe[i].max(1e-4) / m).ln() + l * hope[i]).collect::<Vec<_>>()) }
        (pick, (0..k).map(|j| { let mut o = [0f32; WAYS]; for (a, i) in o.iter_mut().zip(&pick) { *a = t.pay[i * k + j] - t.pay[was * k + j] } o }).collect())
    }
    /// The likeliest weights, held to START (strongly for the hashed ones).
    pub fn fit(&mut self, turns: &[Turn], rounds: i32) {
        let (r0, r1) = (4.0f32, 2.0f32); let n = self.w.len(); let mut m = vec![0f32; n]; let mut v = vec![0f32; n]; let mut w = self.w.clone();
        for t in 1..=rounds {
            let mut g = vec![0f32; n]; for i in 0..F { g[i] = r0 * (w[i] - START[i]) } for i in F..n { g[i] = r1 * w[i] }
            self.w = w.clone();
            for z in turns { let q = self.chances(&z.x); for (j, o) in z.x.iter().enumerate() { let e = q[j] - if z.part.is_empty() { (j == z.y) as u8 as f32 } else { z.part.iter().find(|a| a.0 == j).map_or(0.0, |a| a.1) }; if e.abs() < 1e-4 { continue; } for i in 0..F { g[i] += e * o.f[i] } for i in &o.own { g[F + *i as usize % self.h] += e } } }
            let (a, b) = (1.0 - 0.9f32.powi(t), 1.0 - 0.99f32.powi(t)); let lr = 0.03 * (1.0 - t as f32 / (rounds + 10) as f32);
            for i in 0..n { m[i] = 0.9 * m[i] + 0.1 * g[i]; v[i] = 0.99 * v[i] + 0.01 * g[i] * g[i]; w[i] -= lr * (m[i] / a) / ((v[i] / b).sqrt() + 1e-6) }
        }
        self.w = w;
    }
}
/// The harness's word for one place (`harness/shown.js`): `-` nobody there, `stay:M`, `move:ID:AIM:M`, `switch:SPECIES:BASE`; `?` nothing known; AIM a number or `?`, M `y`, `n` or `?`. `names`: their options, for what the word leaves open. Outer None: not understood.
fn word(x: &str, q: usize, names: &[Name]) -> Option<Option<Shown>> {
    if !names.is_empty() && names.iter().all(|n| n.0[q].1 == 30000) { return Some(None); }
    let d = dex(); let p: Vec<&str> = x.split(':').collect(); let mega = |x: &str| match x { "y" => Some(true), "n" => Some(false), _ => None };
    Some(Some(match p[..] {
        ["-"] | ["?"] => Shown::Hidden, ["stay", m] => Shown::Stayed(mega(m)),
        ["switch", s, of] => { let base = |i: u16| { let s = d.sp(i as _); if s.base_species.is_empty() { s.id.clone() } else { s.base_species.clone() } }; let a = names.iter().map(|n| n.0[q].1).find(|&a| (20000..30000).contains(&a) && base(a - 20000) == of); Shown::All(match a { Some(a) => a, None => 20000 + d.species_id(s).or(d.species_id(of))? as u16 }, Some(0), Some(false)) }
        ["move", id, aim, m] => { let a = if id == "struggle" { 9999 } else { d.move_id(id)? as u16 }; let plain = names.iter().any(|n| n.0[q].1 == a && n.0[q].2 == 0); Shown::All(a, if plain { Some(0) } else { aim.parse().ok() }, mega(m)) }
        _ => return None }))
}
impl Read {
    pub fn new() -> Read { Read { m: Model::new(192), turns: vec![], per: vec![], now: 0, gain: [0.0; WAYS], seen: HashMap::new(), met: HashMap::new(), last: [None; 2], open: None, tell: [0.0; 6], log: [0; 5], games: 0 } }
    fn opt(&self, b: &Battle, foe: usize, c: &Choice, t: &[f32; 4], eq: f32, worth: f32) -> Opt {
        let d = dex(); let me = 1 - foe; let ln = |x: f32| x.max(1e-3).ln(); let mut f = [0f32; F]; for (a, x) in f.iter_mut().zip(t) { *a = ln(*x) } f[4] = ln(eq); f[5] = worth;
        let a = [0, 1].map(|q| act(b, foe, q, &c.slots[q])); let at = field(b, foe); let k = hash(a);
        let n = self.met.get(&at).copied().unwrap_or(0.0); let m = self.seen.get(&(at, k)).copied().unwrap_or(0.0); f[6] = ((m + 2.0 * eq.max(0.02)) / (n + 2.0) / eq.max(0.02)).ln();
        let hp = |q: usize| { let i = b.sides[me].active[q]; if i == NONE { 0.0 } else { let m = &b.sides[me].mons[i as usize]; m.hp as f32 / m.maxhp.max(1) as f32 } };
        let mut own = vec![]; let mut aims = [0i8; 2]; let h = |x: u64| (x & 0xffff_ffff) as u32;
        for q in 0..2 { match c.slots[q] {
            SlotChoice::Move { target, mega, .. } if a[q].1 < 9999 => { let m = d.mv(a[q].1 as _);
                if m.stalling { f[7] += 1.0 } else if m.category == Category::Status { f[8] += 1.0 } else if m.target.is_spread() { f[9] += 1.0 } else if target > 0 { aims[q] = target; f[10] += (target == 1) as u8 as f32; let (x, y) = (hp(target as usize - 1), hp(2 - target as usize)); if x > 0.0 && y > 0.0 { f[11] += y - x } }
                if m.base_power > 0 && m.priority > 0 { f[12] += 1.0 } if mega { f[13] += 1.0 }
                if let Some(l) = self.last[q] { if l.0 == a[q].0 { f[14] += (l.1 == a[q].1) as u8 as f32; f[15] += (target > 0 && l.2 == target) as u8 as f32 } }
                own.push(h(hash((a[q].0, a[q].1)))); if target > 0 { own.push(h(hash((a[q].0, a[q].1, at[1 + target as usize])))) } }
            SlotChoice::Switch(_) => { f[16] += 1.0; let i = b.sides[foe].active[q]; if i != NONE { let m = &b.sides[foe].mons[i as usize]; f[17] += (m.hp > 0 && 2 * m.hp < m.maxhp) as u8 as f32 } own.push(h(hash((1u8, a[q].1)))); own.push(h(hash((2u8, a[q].0)))) }
            _ => {} } }
        if aims[0] > 0 && aims[1] > 0 { f[18] = if aims[0] == aims[1] { 1.0 } else { -1.0 } } if b.turn == 1 { f[19] = f[7] }
        Opt { f, own }
    }
    /// After the search of a turn's move: `w` the guessed worlds, and by world their options as the four kinds of player would share them, the search's own shares and the table of our win chances (rows ours); `safe` our shares. Which of our moves to play.
    pub fn pick(&mut self, turn: i64, w: &[(f32, Battle)], foe: usize, types: &[Vec<(Choice, [f32; 4])>], theirs: &[Vec<(Choice, f32)>], games: &[Vec<f32>], safe: Vec<f32>) -> usize {
        let n = safe.len(); let mut c: Vec<Choice> = vec![]; let mut name: Vec<Name> = vec![]; let mut from: Vec<usize> = vec![]; let mut t: Vec<(f32, [f32; 4], f32, Vec<f32>)> = vec![]; let was = top(&safe);
        for (z, l) in types.iter().enumerate() { let kk = l.len(); for (j, (x, q)) in l.iter().enumerate() {
            let m = named(&w[z].1, foe, x); let i = (0..c.len()).find(|&i| name[i] == m).unwrap_or_else(|| { c.push(*x); name.push(m); from.push(z); t.push((0.0, [0.0; 4], 0.0, vec![0.0; n])); c.len() - 1 }); let e = &mut t[i]; let p = w[z].0; e.0 += p; for (a, v) in e.1.iter_mut().zip(q) { *a += p * v } e.2 += p * theirs[z][j].1; for (m, a) in e.3.iter_mut().enumerate() { *a += p * games[z][m * kk + j] } } }
        let tot: f32 = safe.iter().sum(); let mut x = vec![]; let k = t.len(); let mut pay = vec![0f32; n * k];
        for (i, e) in t.iter().enumerate() { let v: Vec<f32> = e.3.iter().map(|a| a / e.0).collect(); let ours: f32 = v.iter().zip(&safe).map(|(a, b)| a * b).sum::<f32>() / tot; x.push(self.opt(&w[from[i]].1, foe, &c[i], &e.1, e.2, 0.5 - ours)); for m in 0..n { pay[m * k + i] = v[m] } }
        let t = Turn { x, y: 0, part: vec![], safe, pay }; let (pick, worth) = self.m.ways(&t); self.open = Some(Open { turn, field: field(&w[0].1, foe), name, t: Some(t), worth });
        let i = pick[self.m.way]; self.tell[5] += (i != was) as u8 as f64; i
    }
    /// A turn in which we had nothing to choose, or whose search can't be used: only what they do is noted.
    pub fn idle(&mut self, turn: i64, w: &[(f32, Battle)], foe: usize) { let Some(b) = w.first() else { return }; self.open = Some(Open { turn, field: field(&b.1, foe), name: w.iter().flat_map(|x| x.1.legal_choices(foe, false).into_iter().map(|c| named(&x.1, foe, &c)).collect::<Vec<_>>()).collect(), t: None, worth: vec![] }) }
    /// What the log showed of their choice on `turn`, a word for each place. False: nothing known of that turn, or a word not understood.
    pub fn reply(&mut self, turn: i64, said: [&str; 2]) -> bool {
        let Some(o) = self.open.take().filter(|o| o.turn == turn) else { self.last = [None; 2]; return false }; let (Some(a), Some(b)) = (word(said[0], 0, &o.name), word(said[1], 1, &o.name)) else { self.last = [None; 2]; return false }; self.saw(o, [a, b]); true
    }
    fn saw(&mut self, o: Open, s: [Option<Shown>; 2]) {
        let sure = |x: &Option<Shown>| matches!(x, None | Some(Shown::All(_, Some(_), _))); let full = s.iter().all(sure) && o.t.is_some();
        if let Some(mut t) = o.t { if t.x.len() > 1 { self.log[0] += 1;
            if s.iter().all(|x| !matches!(x, Some(Shown::All(..)))) { self.log[3] += 1 } else {
                let can: Vec<usize> = (0..t.x.len()).filter(|&i| fits(&o.name[i], &s)).collect(); if can.is_empty() { self.log[4] += 1 } else { self.log[if can.len() == 1 { 1 } else { 2 }] += 1;
                    let eq: Vec<f32> = t.x.iter().map(|x| x.f[4].exp()).collect(); let all: f32 = can.iter().map(|&i| eq[i]).sum(); let part: Vec<(usize, f32)> = can.iter().map(|&i| (i, if can.len() == 1 { 1.0 } else { eq[i] / all })).collect(); let sum: f32 = eq.iter().sum(); let q = self.m.chances(&t.x);
                    let y = part.iter().max_by(|a, b| a.1.total_cmp(&b.1)).unwrap().0; self.tell[0] += 1.0; self.tell[1] += (all / sum).max(1e-3).ln() as f64; self.tell[2] += can.iter().map(|&i| q[i]).sum::<f32>().max(1e-3).ln() as f64; self.tell[3] += can.contains(&top(&eq)) as u8 as f64; self.tell[4] += can.contains(&top(&q)) as u8 as f64;
                    for (g, v) in self.gain.iter_mut().enumerate() { *v += part.iter().map(|p| p.1 * o.worth[p.0][g]).sum::<f32>() as f64 }
                    t.y = y; if part.len() > 1 { t.part = part } t.safe = vec![]; t.pay = vec![]; self.turns.push(t); self.now += 1 } } } }
        let a = [0, 1].map(|q| match s[q] { None => Some((o.field[q], 30000, 0)), Some(Shown::All(a, aim, _)) => Some((o.field[q], a, aim.unwrap_or(0))), _ => None }); self.last = a;
        if full { *self.met.entry(o.field).or_default() += 1.0; *self.seen.entry((o.field, hash([a[0].unwrap(), a[1].unwrap()]))).or_default() += 1.0; }
    }
    /// For the comparison with `reader.rs`: the turn just chosen for (names, options, what each way is worth); and what is remembered (last turn, fields met, replies seen, kept turns).
    pub fn now(&self) -> Option<(&Vec<Name>, &Option<Turn>, &Vec<[f32; WAYS]>)> { self.open.as_ref().map(|o| (&o.name, &o.t, &o.worth)) }
    pub fn known(&self) -> (&[Option<(u16, u16, i8)>; 2], &HashMap<[u16; 4], f32>, &HashMap<([u16; 4], u64), f32>, &Vec<Turn>) { (&self.last, &self.met, &self.seen, &self.turns) }
    /// The game is over: learn from all kept turns, and choose the way that would have gained most.
    pub fn over(&mut self) {
        self.games += 1; self.per.push(self.now); self.now = 0; self.open = None; self.last = [None; 2];
        while self.per.len() > KEPT { let n = self.per.remove(0) as usize; self.turns.drain(..n); }
        self.m.fit(&self.turns, 150); self.m.way = (0..WAYS).max_by(|&a, &b| self.gain[a].total_cmp(&self.gain[b]).then(b.cmp(&a))).unwrap();
    }
}

/// A file from another build could hash or number things in another way: it isn't read.
fn mark() -> u64 { let d = dex(); hash(("read 1", F, WAYS, START.map(f32::to_bits), d.moves.len(), d.species.len(), d.moves.iter().map(|m| m.id.clone()).collect::<Vec<_>>(), d.species.iter().map(|s| s.name.clone()).collect::<Vec<_>>())) }
fn sum(b: &[u8]) -> u64 { b.iter().fold(0xcbf2_9ce4_8422_2325u64, |h, x| (h ^ *x as u64).wrapping_mul(0x100_0000_01b3)) }
struct In<'a>(&'a [u8]);
impl In<'_> {
    fn b<const N: usize>(&mut self) -> Option<[u8; N]> { let (a, r) = (self.0.get(..N)?, self.0.get(N..)?); self.0 = r; a.try_into().ok() }
    fn h(&mut self) -> Option<u16> { self.b().map(u16::from_le_bytes) } fn u(&mut self) -> Option<u32> { self.b().map(u32::from_le_bytes) } fn l(&mut self) -> Option<u64> { self.b().map(u64::from_le_bytes) }
    fn f(&mut self) -> Option<f32> { self.u().map(f32::from_bits) } fn d(&mut self) -> Option<f64> { self.l().map(f64::from_bits) }
    fn n(&mut self, most: usize) -> Option<usize> { self.u().map(|x| x as usize).filter(|x| *x <= most) }
}
impl Read {
    pub fn bytes(&self) -> Vec<u8> {
        let mut o: Vec<u8> = b"garread1".to_vec(); macro_rules! put { ($($x:expr),*) => {{ $(o.extend_from_slice(&$x.to_le_bytes());)* }} }
        put!(mark(), self.games, self.m.h as u32, self.m.way as u32); for x in &self.m.w { put!(x.to_bits()) } for x in self.gain.iter().chain(&self.tell) { put!(x.to_bits()) } for x in self.log { put!(x) }
        put!(self.per.len() as u32); for x in &self.per { put!(*x) }
        for t in &self.turns { put!(t.x.len() as u32, t.y as u32, t.part.len() as u32); for (i, p) in &t.part { put!(*i as u32, p.to_bits()) } for x in &t.x { for f in x.f { put!(f.to_bits()) } put!(x.own.len() as u32); for i in &x.own { put!(*i) } } }
        let mut m: Vec<_> = self.met.iter().collect(); m.sort_by_key(|x| *x.0); put!(m.len() as u32); for (k, v) in m { for x in k { put!(*x) } put!(v.to_bits()) }
        let mut m: Vec<_> = self.seen.iter().collect(); m.sort_by_key(|x| *x.0); put!(m.len() as u32); for (k, v) in m { for x in k.0 { put!(x) } put!(k.1, v.to_bits()) }
        let s = sum(&o); put!(s); o
    }
    pub fn from(b: &[u8]) -> Option<Read> {
        let n = b.len().checked_sub(8)?; if sum(&b[..n]) != u64::from_le_bytes(b[n..].try_into().ok()?) { return None; } let mut i = In(&b[..n]); if &i.b::<8>()? != b"garread1" || i.l()? != mark() { return None; }
        let mut r = Read::new(); r.games = i.l()?; r.m.h = i.n(1 << 16)?; r.m.way = i.n(WAYS - 1)?; r.m.w = (0..F + r.m.h).map(|_| i.f()).collect::<Option<_>>()?; for x in r.gain.iter_mut() { *x = i.d()? } for x in r.tell.iter_mut() { *x = i.d()? } for x in r.log.iter_mut() { *x = i.l()? }
        let n = i.n(KEPT)?; r.per = (0..n).map(|_| i.u()).collect::<Option<_>>()?; let n: usize = r.per.iter().map(|x| *x as usize).sum(); if n > b.len() { return None; }
        for _ in 0..n { let k = i.n(1 << 16)?; let y = i.n(k)?; let p = i.n(k)?; let part = (0..p).map(|_| Some((i.n(k)?, i.f()?))).collect::<Option<Vec<_>>>()?;
            let x = (0..k).map(|_| { let mut f = [0f32; F]; for x in f.iter_mut() { *x = i.f()? } let n = i.n(8)?; Some(Opt { f, own: (0..n).map(|_| i.u()).collect::<Option<_>>()? }) }).collect::<Option<Vec<_>>>()?; r.turns.push(Turn { x, y, part, safe: vec![], pay: vec![] }) }
        let four = |i: &mut In| Some([i.h()?, i.h()?, i.h()?, i.h()?]);
        for _ in 0..i.n(1 << 24)? { let k = four(&mut i)?; r.met.insert(k, i.f()?); } for _ in 0..i.n(1 << 24)? { let k = four(&mut i)?; let h = i.l()?; r.seen.insert((k, h), i.f()?); }
        (i.0.is_empty() && r.m.w.iter().all(|x| x.is_finite())).then_some(r)
    }
    /// What is known of this pair of sixes; nothing if the file is missing, broken or another build's.
    pub fn load(file: &str) -> Read { std::fs::read(file).ok().and_then(|b| { let r = Read::from(&b); if r.is_none() { eprintln!("read: {file} can't be used, starts from nothing") } r }).unwrap_or_else(Read::new) }
    /// Whole or not at all: a stop in the middle leaves the old file.
    pub fn save(&self, file: &str) -> std::io::Result<()> { let new = format!("{file}.{}", std::process::id()); std::fs::write(&new, self.bytes())?; std::fs::rename(new, file) }
}

#[cfg(test)]
mod tests {
    use super::*;
    fn name(a: [(u16, i8, bool); 2]) -> Name { ([(1, a[0].0, a[0].1), (2, a[1].0, a[1].1)], [a[0].2, a[1].2]) }
    fn turn(names: &[Name]) -> Open { let k = names.len(); Open { turn: 1, field: [1, 2, 3, 4], name: names.to_vec(), worth: (0..k).map(|i| [0.0, 0.1 * i as f32, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0]).collect(),
        t: Some(Turn { x: (0..k).map(|i| { let mut f = [0f32; F]; f[4] = (1.0 / k as f32).ln(); f[7] = i as f32; Opt { f, own: vec![i as u32] } }).collect(), y: 0, part: vec![], safe: vec![0.9, 0.1], pay: vec![0.5; 2 * k] }) } }
    /// Words from the harness: what is sure narrows their options, what isn't leaves them open.
    #[test]
    fn the_words_of_the_log() {
        let d = dex(); let (p, t, s) = (d.move_id("protect").unwrap() as u16, d.move_id("thunderbolt").unwrap() as u16, 20000 + d.species_id("garchomp").unwrap() as u16);
        let n = [name([(p, 0, false), (t, 1, false)]), name([(p, 0, false), (t, 2, false)]), name([(p, 0, true), (t, 2, false)]), name([(s, 0, false), (t, 1, false)]), name([(s, 0, false), (30000, 0, false)])];
        for (a, b, known, gains) in [("move:protect:0:n", "move:thunderbolt:2:n", [1, 1, 0, 0, 0], 0.1), ("move:protect:0:n", "move:thunderbolt:?:n", [1, 0, 1, 0, 0], 0.05), ("move:protect:?:y", "stay:n", [1, 1, 0, 0, 0], 0.2), ("stay:?", "stay:?", [1, 0, 0, 1, 0], 0.0),
            ("?", "move:thunderbolt:1:?", [1, 0, 1, 0, 0], 0.15), ("switch:garchomp:garchomp", "?", [1, 0, 1, 0, 0], 0.35), ("move:surf:0:n", "stay:n", [1, 0, 0, 0, 1], 0.0)] {
            let mut r = Read::new(); r.open = Some(turn(&n)); assert!(r.reply(1, [a, b]), "{a} {b}"); assert_eq!(r.log, known, "{a} {b}"); assert!((r.gain[1] - gains).abs() < 1e-5, "{a} {b}: {}", r.gain[1]);
        }
        // another turn than the one we chose for, or a word we don't know: nothing is learned
        for (t, a) in [(2, "stay:n"), (1, "dance:n"), (1, "move:nosuchmove:1:n")] { let mut r = Read::new(); r.open = Some(turn(&n)); assert!(!r.reply(t, [a, "stay:n"])); assert!(r.log == [0; 5] && r.last == [None; 2] && r.open.is_none()); }
    }
    /// The file holds all that counts; a broken, cut or foreign one is none; only the last games' turns are kept.
    #[test]
    fn the_file() {
        let n = [name([(5, 0, false), (6, 1, false)]), name([(7, 0, false), (6, 1, false)])]; let mut r = Read::new(); let (a, b) = (dex().mv(5).id.clone(), dex().mv(6).id.clone());
        for g in 0..KEPT + 20 { for t in 0..3 { let mut o = turn(&n); o.turn = t; r.open = Some(o); assert!(r.reply(t, [&format!("move:{a}:0:n"), &format!("move:{b}:{}:n", if g % 2 == 0 { "1" } else { "?" })])); } r.over(); }
        assert!(r.per.len() == KEPT && r.turns.len() == 3 * KEPT && r.games == KEPT as u64 + 20 && r.m.chances(&r.turns[0].x)[0] > 0.9);
        let b = r.bytes(); let s = Read::from(&b).unwrap(); assert!(s.bytes() == b && s.m == r.m && s.turns == r.turns && s.met == r.met && s.seen == r.seen);
        for cut in [0, 7, 8, 100, b.len() / 2, b.len() - 1] { assert!(Read::from(&b[..cut]).is_none()); } let mut c = b.clone(); c[b.len() / 3] ^= 1; assert!(Read::from(&c).is_none());
        // a right sum over wrong contents (another build's mark, a count beyond the end) is refused too, not believed
        for at in [8, 24, b.len() - 20] { let mut c = b[..b.len() - 8].to_vec(); c[at] ^= 0x55; let s = sum(&c); c.extend(s.to_le_bytes()); if at == 8 { assert!(Read::from(&c).is_none()) } else { let _ = Read::from(&c); } }
        let f = std::env::temp_dir().join(format!("read-test-{}", std::process::id())); let f = f.to_str().unwrap(); r.save(f).unwrap(); assert!(Read::load(f).bytes() == b); std::fs::write(f, &b[..50]).unwrap(); assert!(Read::load(f).games == 0); std::fs::remove_file(f).unwrap(); assert!(Read::load(f).games == 0);
    }
}
