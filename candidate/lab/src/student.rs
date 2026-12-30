//! The student exploiter (`candidate/student/README.md`): Salamence's search, a model of its opponent refitted after every game of a run, and eight degrees of trust in it. No copy of anybody.
use crate::{*, sal::Sw};
use salamence::{facts::key, past::Past, search::{Found, Search}};
use std::collections::HashMap;
use vgc::sim::choice::{Choice, SlotChoice, TeamChoice};

/// Guesses at a reply (person, engine, strong, best reply, the search's own mix: logarithms), what it is worth against our mix, what they did before with the same four on the field, and what kind of reply it is.
pub const F: usize = 20;
/// Hash places for one Pokémon's own moves, their targets and switches.
const H: usize = 192;
pub const WAYS: usize = 8;
#[derive(Clone, Debug)]
pub struct Opt { f: [f32; F], own: Vec<u16> }
/// One turn: their options in all worlds (one entry a choice), which came, and what each way would have been worth against it, less what the safe answer was.
struct Turn { x: Vec<Opt>, y: usize }
struct Open { c: Vec<Choice>, x: Vec<Opt>, worth: Vec<[f32; WAYS]>, field: [u16; 4] }
/// Weights before the first game, fitted on games against other engines (`FIT=1`).
pub const START: [f32; F] = [0.25, 0.25, 0.2, 0.05, 0.25, 2.0, 1.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0];
pub struct Student {
    pub sw: Sw, pub listen: bool, pub way: usize, pub w: Vec<f32>, start: [f32; F], turns: Vec<Turn>, open: Option<Open>, seen: HashMap<([u16; 4], u64), f32>, met: HashMap<[u16; 4], f32>, last: [Option<(u16, u16, i8)>; 2],
    gain: [f64; WAYS], past: Past, plan: Option<TeamChoice>, theirs: Option<TeamChoice>, /** their sets seen in earlier games: moves and item of each of the six */ sets: HashMap<u16, (std::collections::HashSet<u16>, bool)>,
    /// Turns predicted, log chance of what came under the search's own mix and under the model, first guess right for both; turns on which the way played another move than the safe one.
    pub tell: [f64; 6], r: Xoshiro }
fn act(b: &Battle, s: usize, q: usize, c: &SlotChoice) -> (u16, u16, i8) { let i = b.sides[s].active[q]; let sp = if i == NONE { 0 } else { b.sides[s].mons[i as usize].base_species }; match c {
    SlotChoice::Move { slot, target, .. } => (sp, if i != NONE && (*slot as usize) < 4 { b.sides[s].mons[i as usize].moves[*slot as usize] as u16 } else { 9999 }, *target), SlotChoice::Switch(j) => (sp, 20000 + b.sides[s].mons[*j as usize].base_species, 0), _ => (sp, 30000, 0) } }
fn hash(a: impl std::hash::Hash) -> u64 { use std::hash::Hasher; let mut h = std::collections::hash_map::DefaultHasher::new(); a.hash(&mut h); h.finish() }
fn field(b: &Battle, s: usize) -> [u16; 4] { let g = |s: usize, q: usize| { let i = b.sides[s].active[q]; if i == NONE { 0 } else { b.sides[s].mons[i as usize].base_species } }; [g(s, 0), g(s, 1), g(1 - s, 0), g(1 - s, 1)] }
fn soft(v: &mut [f32]) { let m = v.iter().cloned().fold(f32::MIN, f32::max); let mut t = 0.0; for x in v.iter_mut() { *x = (*x - m).exp(); t += *x } for x in v.iter_mut() { *x /= t } }
fn top(v: &[f32]) -> usize { (0..v.len()).max_by(|&a, &b| v[a].total_cmp(&v[b])).unwrap() }
impl Student {
    /// `st:NET:keys of sw`, and `twin` (never listens).
    pub fn new(spec: &str, seed: u64) -> Student {
        let twin = spec.split(':').any(|x| x == "twin"); let rest: Vec<&str> = spec.strip_prefix("st:").unwrap().split(':').filter(|x| *x != "twin").collect();
        let mut w = START.to_vec(); w.resize(F + H, 0.0);
        Student { sw: Sw::new(&format!("sw:{}", rest.join(":")), seed), listen: !twin, way: 0, w, start: START, turns: vec![], open: None, seen: HashMap::new(), met: HashMap::new(), last: [None; 2], gain: [0.0; WAYS], past: { let mut p = Past::default(); p.own.still = true; p }, plan: None, theirs: None, sets: HashMap::new(), tell: [0.0; 6], r: Xoshiro::new(seed ^ 0x57d) }
    }
    fn opt(&self, b: &Battle, foe: usize, c: &Choice, t: &[f32; 4], eq: f32, worth: f32) -> Opt {
        let d = dex(); let me = 1 - foe; let ln = |x: f32| x.max(1e-3).ln(); let mut f = [0f32; F]; for (a, x) in f.iter_mut().zip(t) { *a = ln(*x) } f[4] = ln(eq); f[5] = worth;
        let a = [0, 1].map(|q| act(b, foe, q, &c.slots[q])); let at = field(b, foe); let k = hash(a);
        // what came before with the same four on the field, more than the mix says: nothing where there was no such turn
        let n = self.met.get(&at).copied().unwrap_or(0.0); let m = self.seen.get(&(at, k)).copied().unwrap_or(0.0); f[6] = ((m + 2.0 * eq.max(0.02)) / (n + 2.0) / eq.max(0.02)).ln();
        let hp = |q: usize| { let i = b.sides[me].active[q]; if i == NONE { 0.0 } else { let m = &b.sides[me].mons[i as usize]; m.hp as f32 / m.maxhp.max(1) as f32 } };
        let mut own = vec![]; let mut aims = [0i8; 2];
        for q in 0..2 { match c.slots[q] {
            SlotChoice::Move { slot, target, mega } if a[q].1 < 9999 => { let m = d.mv(a[q].1 as _); let _ = slot;
                if m.stalling { f[7] += 1.0 } else if m.category == Category::Status { f[8] += 1.0 } else if m.target.is_spread() { f[9] += 1.0 } else if target > 0 { aims[q] = target; f[10] += (target == 1) as u8 as f32; let (x, y) = (hp(target as usize - 1), hp(2 - target as usize)); if x > 0.0 && y > 0.0 { f[11] += y - x } }
                if m.base_power > 0 && m.priority > 0 { f[12] += 1.0 } if mega { f[13] += 1.0 }
                if let Some(l) = self.last[q] { if l.0 == a[q].0 { f[14] += (l.1 == a[q].1) as u8 as f32; f[15] += (target > 0 && l.2 == target) as u8 as f32 } }
                own.push((hash((a[q].0, a[q].1)) % H as u64) as u16); if target > 0 { own.push((hash((a[q].0, a[q].1, at[1 + target as usize])) % H as u64) as u16) } }
            SlotChoice::Switch(_) => { f[16] += 1.0; let i = b.sides[foe].active[q]; if i != NONE { let m = &b.sides[foe].mons[i as usize]; f[17] += (m.hp > 0 && 2 * m.hp < m.maxhp) as u8 as f32 } own.push((hash((1u8, a[q].1)) % H as u64) as u16); own.push((hash((2u8, a[q].0)) % H as u64) as u16) }
            _ => {} } }
        if aims[0] > 0 && aims[1] > 0 { f[18] = if aims[0] == aims[1] { 1.0 } else { -1.0 } } if b.turn == 1 { f[19] = f[7] }
        Opt { f, own }
    }
    fn chances(&self, x: &[Opt]) -> Vec<f32> { let mut v: Vec<f32> = x.iter().map(|o| o.f.iter().zip(&self.w).map(|(a, b)| a * b).sum::<f32>() + o.own.iter().map(|i| self.w[F + *i as usize]).sum::<f32>()).collect(); soft(&mut v); v }
    pub fn preview(&mut self, b: &Battle, side: usize) -> TeamChoice {
        let s = &mut self.sw.s; let mut p = s.p.clone(); p.steps = 40; p.mine = 12; p.theirs = 12; p.time = std::time::Duration::from_millis(200);
        // the first hundred games are for finding out: a plan not tried yet gets its turn, less and less
        self.past.own.hope = (1.5 * (1.0 - self.past.n / 90.0)).max(0.0);
        let past = (self.listen && self.past.n > 0.0).then_some(&self.past);
        let f = salamence::preview::preview_with(s.net, &mut s.st, None, &[(1.0, *b)], side, std::time::Duration::from_millis(s.pv), &p, 0, self.r.next_u64(), past);
        let c = salamence::preview::take(&f.mix, s.pfloor, &mut self.r); self.plan = Some(c); self.last = [None; 2]; self.open = None; c
    }
    /// What it knows of their sets from earlier games goes into the guess of this one (closed sheets).
    pub fn know(&self, six: &[PokemonSet], pick: &TeamChoice, g: &mut Guess) { if self.listen && self.sw.lv.sets < 1.0 { for j in 0..4 { let m = &six[pick.0[j] as usize]; if self.sets.get(&(m.species as u16)).map_or(false, |x| x.1 && x.0.len() >= m.moves.len()) { g.known[j] = true } } } }
    pub fn choose(&mut self, b: &Battle, side: usize, g: &Guess, k: &Known) -> Choice {
        let l = b.legal_choices(side, false); self.open = None; let foe = 1 - side;
        if l.len() == 1 { return l[0]; }
        let same = |a: &Battle, b: &Battle| (0..b.sides[foe].n as usize).all(|i| { let (x, y) = (&a.sides[foe].mons[i], &b.sides[foe].mons[i]); key(x) == key(y) && x.status_turns == y.status_turns });
        let mut w: Vec<(f32, Battle)> = vec![]; for (p, x) in g.worlds(b, foe, k, self.sw.lv.n, &mut self.r) { match w.iter_mut().find(|y| same(&y.1, &x)) { Some(y) => y.0 += p, None => w.push((p, x)) } }
        let s = &mut self.sw.s; let mut p = s.p.clone(); p.types = s.belief.types(); if b.request != RequestKind::Move { if p.steps > 0 { p.steps = p.steps.div_ceil(4) } else { p.time /= 4 } }
        let mut z = Search::new(s.net, &mut s.st, p, self.r.next_u64()); if let Some((n, st)) = s.people.as_mut() { z.people = Some((*n, st)) }
        let f: Found = z.run(&w, side, None); let safe = f.mix.iter().map(|x| x.1).collect::<Vec<_>>(); let was = top(&safe);
        if b.request != RequestKind::Move || f.types.is_empty() { return f.mix[was].0; }
        self.sw.watch(&w, &f.types);
        // every reply once: over the worlds that hold it, its guesses and its worth against each of our moves, by the worlds' weights
        let n = f.mix.len(); let mut c: Vec<Choice> = vec![]; let mut t: Vec<(f32, [f32; 4], f32, Vec<f32>)> = vec![];
        for (z, l) in f.types.iter().enumerate() { let kk = l.len(); for (j, (x, q)) in l.iter().enumerate() {
            let i = c.iter().position(|y| y == x).unwrap_or_else(|| { c.push(*x); t.push((0.0, [0.0; 4], 0.0, vec![0.0; n])); c.len() - 1 }); let e = &mut t[i]; let p = w[z].0; e.0 += p; for (a, v) in e.1.iter_mut().zip(q) { *a += p * v } e.2 += p * f.theirs[z][j].1; for (m, a) in e.3.iter_mut().enumerate() { *a += p * f.games[z][m * kk + j] } } }
        let tot: f32 = safe.iter().sum(); let mut x = vec![]; let mut pay = vec![];
        for (i, e) in t.iter().enumerate() { let v: Vec<f32> = e.3.iter().map(|a| a / e.0).collect(); let ours: f32 = v.iter().zip(&safe).map(|(a, b)| a * b).sum::<f32>() / tot; let o = self.opt(&w[0].1, foe, &c[i], &e.1, e.2, 0.5 - ours); x.push(o); pay.push(v) }
        let q = self.chances(&x); let m = safe[was].max(1e-6);
        let hope: Vec<f32> = (0..n).map(|i| q.iter().zip(&pay).map(|(a, v)| a * v[i]).sum()).collect();
        let pick: Vec<usize> = (0..WAYS).map(|v| { let l = v as f32 / (WAYS - 1) as f32; if v == 0 { was } else { top(&(0..n).map(|i| (1.0 - l) * 0.03 * (safe[i].max(1e-4) / m).ln() + l * hope[i]).collect::<Vec<_>>()) } }).collect();
        let worth = pay.iter().map(|v| { let mut o = [0f32; WAYS]; for (a, i) in o.iter_mut().zip(&pick) { *a = v[*i] - v[was] } o }).collect();
        self.open = Some(Open { c, x, worth, field: field(b, foe) });
        let i = pick[if self.listen { self.way } else { 0 }]; self.tell[5] += (i != was) as u8 as f64; f.mix[i].0
    }
    pub fn observe(&mut self, b: &Battle, side: usize, c: Choice) {
        self.sw.observe(c); if b.request != RequestKind::Move { return; } let foe = 1 - side;
        let a = [0, 1].map(|q| act(b, foe, q, &c.slots[q])); 
        if let Some(o) = self.open.take() { if let Some(y) = o.c.iter().position(|x| *x == c) { if o.c.len() > 1 {
            let eq: Vec<f32> = o.x.iter().map(|x| x.f[4].exp()).collect(); let s: f32 = eq.iter().sum(); let q = self.chances(&o.x);
            self.tell[0] += 1.0; self.tell[1] += (eq[y] / s).max(1e-3).ln() as f64; self.tell[2] += q[y].max(1e-3).ln() as f64; self.tell[3] += (top(&eq) == y) as u8 as f64; self.tell[4] += (top(&q) == y) as u8 as f64;
            for (g, x) in self.gain.iter_mut().zip(&o.worth[y]) { *g += *x as f64 }
            self.turns.push(Turn { x: o.x, y }) } }
            *self.met.entry(o.field).or_default() += 1.0; *self.seen.entry((o.field, hash(a))).or_default() += 1.0; }
        self.last = [Some(a[0]), Some(a[1])];
    }
    /// After a game: what they brought and led as far as we saw it, how our plan did, their sets as far as shown; then the refit and the way for the next game.
    pub fn over(&mut self, end: &Battle, side: usize, k: &Known, theirs: &TeamChoice, won: f32) {
        let foe = 1 - side; let p = &mut self.past; p.n += 1.0; let mut l = [theirs.0[0], theirs.0[1]]; l.sort(); match p.leads.iter_mut().find(|x| x.0 == l) { Some(x) => x.1 += 1.0, None => p.leads.push((l, 1.0)) }
        for j in 0..4 { if k.seen[foe][j] { p.brought[theirs.0[j] as usize] += 1.0 } }
        if let Some(c) = self.plan { let mut m = [c.0[0], c.0[1]]; m.sort(); p.own.games.push((m, c.0.to_vec(), won)) }
        for j in 0..end.sides[foe].n as usize { let m = &end.sides[foe].mons[j]; let e = self.sets.entry(m.base_species as u16).or_default(); for q in 0..m.nmoves as usize { if k.moves[foe][j] >> q & 1 == 1 { e.0.insert(m.moves[q] as u16); } } e.1 |= k.item[foe][j] }
        if !self.listen { return; }
        self.fit(); self.way = (0..WAYS).max_by(|&a, &b| self.gain[a].total_cmp(&self.gain[b]).then(b.cmp(&a))).unwrap();
    }
    /// The likeliest weights, held to the starting ones (strongly for what one Pokémon does by itself), by steps along the slope.
    fn fit(&mut self) {
        let (r0, r1) = (4.0f32, 2.0f32); let n = self.w.len(); let mut m = vec![0f32; n]; let mut v = vec![0f32; n]; let start = self.start;
        let mut w = self.w.clone();
        for t in 1..=150 {
            let mut g = vec![0f32; n]; for i in 0..F { g[i] = r0 * (w[i] - start[i]) } for i in F..n { g[i] = r1 * w[i] }
            self.w = w.clone();
            for z in &self.turns { let q = self.chances(&z.x); for (j, o) in z.x.iter().enumerate() { let e = q[j] - (j == z.y) as u8 as f32; if e.abs() < 1e-4 { continue; } for i in 0..F { g[i] += e * o.f[i] } for i in &o.own { g[F + *i as usize] += e } } }
            let (a, b) = (1.0 - 0.9f32.powi(t), 1.0 - 0.99f32.powi(t)); let lr = 0.03 * (1.0 - t as f32 / 160.0);
            for i in 0..n { m[i] = 0.9 * m[i] + 0.1 * g[i]; v[i] = 0.99 * v[i] + 0.01 * g[i] * g[i]; w[i] -= lr * (m[i] / a) / ((v[i] / b).sqrt() + 1e-6) }
        }
        self.w = w;
    }
    pub fn weights(&self) -> String { self.w[..F].iter().map(|x| format!("{x:.2}")).collect::<Vec<_>>().join(" ") }
    pub fn gains(&self) -> String { self.gain.iter().map(|x| format!("{x:.2}")).collect::<Vec<_>>().join(" ") }
}
