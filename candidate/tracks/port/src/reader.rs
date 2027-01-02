//! g3 in the bench: its search with r8, its preview with c128 and the ladder model, its own memory as the harness keeps it (by the opponent's SIX: sets, leads, brought, own results, turn 1), and on top of it, if asked,
//! the student's reading of replies (`candidate/lab/src/student.rs`, copied; what is new is marked).
use lab::{sal::Sw, *};
use salamence::{facts::key, habit::Habit, past::Past, preview::HABIT, search::{Found, Search}};
use std::collections::{HashMap, HashSet};
use vgc::{dex::*, rng::{Rng as _, Xoshiro}, search::human::{Opening, OpeningAct, OpeningTarget, Openings}, sim::choice::{Choice, SlotChoice, TeamChoice}, state::*, team::PokemonSet};

pub const F: usize = 20;
pub const WAYS: usize = 8;
pub const START: [f32; F] = [0.25, 0.25, 0.2, 0.05, 0.25, 2.0, 1.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0];
/// Twin: g3 as it is. Learn: reads replies from nothing, across all games of the run. Full: as Learn, with the student's own preview too. Told: reads with weights and a way fitted before on this very engine.
#[derive(Clone, Copy, PartialEq, Debug)]
pub enum Arm { Twin, Learn, Full, Told, /** Learn, but told only what the log shows, and by name (`candidate/tracks/port`) */ Seen }
#[derive(Clone, Debug)]
pub struct Opt { pub f: [f32; F], pub own: Vec<u32> }
/// One turn: their options, which came, our safe shares and what each of our moves is worth against each option (rows ours).
pub struct Turn { pub x: Vec<Opt>, /** which came; `part`: several that fit what was seen, by the search's own shares (empty: y alone) */ pub y: usize, pub part: Vec<(usize, f32)>, pub safe: Vec<f32>, pub pay: Vec<f32> }
/// What the log shows of one place's choice: their Pokémon's move or switch (`act`'s numbers) and Mega; the aim only where no redirection can have bent it.
#[derive(Clone, Copy, PartialEq, Debug)]
pub enum Shown { /** species, number, aim if sure, Mega */ All(u16, u16, Option<i8>, bool), /** it isn't known what it would have done, only that it didn't switch: species, Mega if known */ Stayed(u16, Option<bool>) }
type Name = ([(u16, u16, i8); 2], [bool; 2]);
struct Open { c: Vec<Choice>, /** the options by name */ name: Vec<Name>, t: Turn, worth: Vec<[f32; WAYS]>, field: [u16; 4] }
/// The weights of a model: F for the features, h for the hashed ones.
#[derive(Clone)]
pub struct Model { pub w: Vec<f32>, pub h: usize, pub way: usize }
#[derive(Clone, Default)]
struct Mem { games: Vec<Game>, /** by species: moves shown, item shown */ sets: HashMap<u16, (HashSet<u16>, bool)> }
/// A finished game against this six: our six, their leads and those they showed (their preview places), our plan, won, turn 1.
#[derive(Clone)]
struct Game { us: Vec<u16>, l: [u8; 2], b: Vec<u8>, plan: TeamChoice, won: f32, open: Option<Opening> }

pub struct Reader { pub sw: Sw, pub pv: Sw, pub arm: Arm, pub m: Model, turns: Vec<Turn>, open: Option<Open>, seen: HashMap<([u16; 4], u64), f32>, met: HashMap<[u16; 4], f32>, last: [Option<(u16, u16, i8)>; 2], pub gain: [f64; WAYS],
    mem: HashMap<Vec<u16>, Mem>, us: Vec<u16>, them: Vec<u16>, plan: TeamChoice, first: Option<Opening>, habit: &'static Habit, still: Past, begin: salamence::search::Belief, pub keep: Option<Vec<Turn>>,
    /// as the student's: turns predicted, log chance of what came under the search's mix and the model, first guess right for both, turns with another move
    pub tell: [f64; 6], r: Xoshiro,
    /// the log's doing: turns with a reply, known fully, in part, nothing of either, no option fits, shown but not what was chosen
    pub log: [usize; 6],
    /// by guessed world: its weight and their options as the four kinds of player would share them, by name; for the belief
    told: Vec<(f32, Vec<(Choice, [f32; 4], Name)>)>,
    /// for the check against `reader.rs` only: options merged and matched by place, as there
    pub place: bool }
pub fn act(b: &Battle, s: usize, q: usize, c: &SlotChoice) -> (u16, u16, i8) { let i = b.sides[s].active[q]; let sp = if i == NONE { 0 } else { b.sides[s].mons[i as usize].base_species }; match c {
    SlotChoice::Move { slot, target, .. } => (sp, if i != NONE && (*slot as usize) < 4 { b.sides[s].mons[i as usize].moves[*slot as usize] as u16 } else { 9999 }, *target), SlotChoice::Switch(j) => (sp, 20000 + b.sides[s].mons[*j as usize].base_species, 0), _ => (sp, 30000, 0) } }
fn hash(a: impl std::hash::Hash) -> u64 { use std::hash::Hasher; let mut h = std::collections::hash_map::DefaultHasher::new(); a.hash(&mut h); h.finish() }
/// An option by the names of the world it stands in.
fn named(b: &Battle, s: usize, c: &Choice) -> Name { ([0, 1].map(|q| act(b, s, q, &c.slots[q])), [0, 1].map(|q| matches!(c.slots[q], SlotChoice::Move { mega: true, .. }))) }
/// What a player at the table can be sure of from the log of this turn about the choice `c` of side `foe`; `b` as it was before. None for a place without a Pokémon that could choose. Also whether the log named another move than the one chosen and no rule foresaw it.
/// The rules are `read` of ../showdown.js, tried there on real Showdown; the simulator's log names no aims, so the true one is taken wherever those rules would trust the one shown.
pub fn shown(b: &Battle, foe: usize, c: &Choice, log: &[String], all: bool) -> ([Option<Shown>; 2], bool) {
    let me = 1 - foe; let d = dex(); let mut other = false; let f: Vec<Vec<&str>> = log.iter().map(|l| l.split('|').collect()).collect(); let side = |x: &Vec<&str>, s: usize| x.len() > 2 && x[2].starts_with(if s == 0 { "p1" } else { "p2" }); let moved = |x: &Vec<&str>| x.len() > 3 && x[1] == "move";
    let base = |x: &str| x.split('-').next().unwrap().to_string(); let used = |s: usize, l: &[&str]| f.iter().any(|x| moved(x) && side(x, s) && l.contains(&x[3]));
    let has = |s: usize, l: &[&str]| (0..b.sides[s].n as usize).any(|i| { let m = &b.sides[s].mons[i]; (b.sides[s].active.contains(&(i as u8)) || f.iter().any(|x| x.len() > 2 && x[1] == "switch" && side(x, s) && base(x[2].split(": ").nth(1).unwrap_or("")) == base(m.name()))) && l.contains(&d.ability(m.ability).name.as_str()) });
    let bend = used(me, &["Follow Me", "Rage Powder", "Ally Switch", "Spotlight"]) || has(me, &["Lightning Rod", "Storm Drain", "Commander"]); let drawn = has(foe, &["Lightning Rod", "Storm Drain"]); let empty = b.sides[me].active.iter().any(|&i| i == NONE || b.sides[me].mons[i as usize].hp == 0); let swapped = used(foe, &["Ally Switch"]); let mask = (0..b.sides[foe].n as usize).any(|i| base(b.sides[foe].mons[i].name()) == "Zoroark");
    let r = [0, 1].map(|q| { if b.sides[foe].active[q] == NONE || matches!(c.slots[q], SlotChoice::Pass) { return None; } let (sp, a, aim) = act(b, foe, q, &c.slots[q]); let mega = matches!(c.slots[q], SlotChoice::Move { mega: true, .. }); if all { return Some(Shown::All(sp, a, Some(aim), mega)); }
        if mask { return Some(Shown::Stayed(sp, None)); } let SlotChoice::Move { .. } = c.slots[q] else { return Some(Shown::All(sp, a, Some(0), false)) };
        let here = |x: &&Vec<&str>| side(x, foe) && x[2].as_bytes().get(2) == Some(&b"ab"[q]); let mega_at = if f.iter().any(|x| here(&x) && x.len() > 3 && x[3].contains("ability: Commander")) { None } else { Some(mega) };
        let Some(at) = f.iter().position(|x| moved(x) && here(&x)) else { return Some(Shown::Stayed(sp, mega_at)) }; if swapped || f[..at].iter().any(|x| moved(x) && ["Encore", "Instruct"].contains(&x[3])) { return Some(Shown::Stayed(sp, mega_at)); }
        if a < 9999 && d.mv(a as _).name != f[at][3] { other = true; return Some(Shown::Stayed(sp, mega_at)); }
        let sure = aim == 0 || if aim < 0 { !drawn && -aim as usize != q + 1 } else { !bend && !drawn && !empty && !["Dragon Darts", "Expanding Force", "Curse"].contains(&f[at][3]) && !f[..at].iter().any(|x| x.len() > 2 && x[1] == "faint" && side(x, me)) };
        Some(Shown::All(sp, a, sure.then_some(aim), mega)) }); (r, other)
}
fn fits(n: &Name, s: &[Option<Shown>; 2]) -> bool { (0..2).all(|q| match s[q] { None => true, Some(Shown::All(_, a, aim, mega)) => n.0[q].1 == a && aim.map_or(true, |x| x == n.0[q].2) && n.1[q] == mega, Some(Shown::Stayed(_, mega)) => n.0[q].1 < 20000 && mega.map_or(true, |m| m == n.1[q]) }) }
fn field(b: &Battle, s: usize) -> [u16; 4] { let g = |s: usize, q: usize| { let i = b.sides[s].active[q]; if i == NONE { 0 } else { b.sides[s].mons[i as usize].base_species } }; [g(s, 0), g(s, 1), g(1 - s, 0), g(1 - s, 1)] }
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
    /// The likeliest weights, held to START (strongly for the hashed ones), as the student fits them.
    pub fn fit(&mut self, turns: &[&Turn], rounds: i32) {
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
    pub fn save(&self, f: &str) { std::fs::write(f, format!("{} {}\n{}\n", self.h, self.way, self.w.iter().map(|x| x.to_string()).collect::<Vec<_>>().join(" "))).unwrap() }
    pub fn load(f: &str) -> Model { let s = std::fs::read_to_string(f).expect(f); let v: Vec<f64> = s.split_whitespace().map(|x| x.parse().unwrap()).collect(); let m = Model { h: v[0] as usize, way: v[1] as usize, w: v[2..].iter().map(|x| *x as f32).collect() }; assert_eq!(m.w.len(), F + m.h); m }
}
impl Reader {
    /// `net`, `pnet`: battle and preview networks; `steps`, `pv` ms; `see`: how sheets are read (`Level` keys of `sw:`).
    pub fn new(arm: Arm, model: Option<&Model>, net: &str, pnet: &str, steps: usize, pv: u64, see: &str, habit: &'static Habit, seed: u64) -> Reader {
        let set = "floor=1:pfloor=1:learn=1:people=ladder:ph=0.6:pe=0:ps=0:cap=0.5"; let sw = Sw::new(&format!("sw:{net}:steps={steps}:{set}{see}"), seed); let begin = sw.s.belief.clone();
        Reader { sw, begin, pv: Sw::new(&format!("sw:{pnet}:pv={pv}:{set}"), seed ^ 9), arm, m: model.cloned().unwrap_or_else(|| Model::new(192)), turns: vec![], open: None, seen: HashMap::new(), met: HashMap::new(), last: [None; 2], gain: [0.0; WAYS],
            mem: HashMap::new(), us: vec![], them: vec![], plan: TeamChoice([0, 1, 2, 3]), first: None, habit, still: { let mut p = Past::default(); p.own.still = true; p }, keep: None, tell: [0.0; 6], r: Xoshiro::new(seed ^ 0x57d), log: [0; 6], told: vec![], place: false }
    }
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
    /// What g3's harness would send of earlier games against this six (`weighted` with mw=0.9/8@0.8, open sheets 0.35 for a game they lost; `ownResults`, `openings`; the last 60 games).
    fn earlier(&self, open: bool) -> Past {
        let mut p = Past::default(); let Some(m) = self.mem.get(&self.them) else { return p }; let n = m.games.len(); let mut since = m.games.iter().filter(|g| g.us == self.us).count() as i32;
        for (i, g) in m.games.iter().enumerate() { let like = g.us == self.us; if like { since -= 1 } let w = if like { 0.9f32.powi(since) * 8.0 } else { 0.8f32.powi((n - 1 - i) as i32) } * if open && g.won > 0.5 { 0.35 } else { 1.0 };
            p.n += w; match p.leads.iter_mut().find(|x| x.0 == g.l) { Some(x) => x.1 += w, None => p.leads.push((g.l, w)) } for j in &g.b { p.brought[*j as usize] += w } }
        p.own.games = m.games.iter().filter(|g| g.us == self.us).map(|g| { let mut l = [g.plan.0[0], g.plan.0[1]]; l.sort(); (l, g.plan.0.to_vec(), g.won) }).collect(); let k = p.own.games.len(); p.own.games.drain(..k.saturating_sub(60)); p
    }
    pub fn preview(&mut self, b: &Battle, side: usize, open: bool) -> TeamChoice {
        let ids = |s: usize| (0..b.sides[s].n as usize).map(|i| b.sides[s].mons[i].base_species).collect::<Vec<u16>>(); self.us = ids(side); self.them = ids(1 - side);
        let past = if self.arm == Arm::Full { self.still.own.hope = (1.5 * (1.0 - self.still.n / 90.0)).max(0.0); self.still.clone() } else { self.earlier(open) };
        if std::env::var("SHOW").is_ok() { eprintln!("preview: earlier {:.1} (trust {:.2}), leads {:?}, brought {:?}, own results {}, turn 1s {}, sets {:?} | way {} weights {}", past.n, past.trust(), past.leads, past.brought, past.own.games.len(), self.mem.get(&self.them).map_or(0, |m| m.games.iter().filter(|g| g.open.is_some()).count()), self.mem.get(&self.them).map(|m| m.sets.values().map(|x| (x.0.len(), x.1)).collect::<Vec<_>>()), self.m.way, self.m.w[..F].iter().map(|x| format!("{x:.2}")).collect::<Vec<_>>().join(" ")) }
        let s = &mut self.pv.s; let mut p = s.p.clone(); p.steps = 40; p.mine = 12; p.theirs = 12; p.time = std::time::Duration::from_millis(200);
        HABIT.set((self.arm != Arm::Full).then_some((self.habit, 0.5)));
        let f = salamence::preview::preview(s.net, &mut s.st, &[(1.0, *b)], side, std::time::Duration::from_millis(s.pv), &p, 0, self.r.next_u64(), (past.n > 0.0).then_some(&past)); HABIT.set(None);
        let c = salamence::preview::take(&f.mix, 1.0, &mut self.r); self.plan = c; self.last = [None; 2]; self.open = None; self.first = None; self.sw.s.belief = self.begin.clone(); c
    }
    /// Sets shown in earlier games against this six count as shown now, once the Pokémon is out.
    fn recall(&self, b: &Battle, foe: usize, k: &Known) -> Known { let mut k = *k; if let Some(m) = self.mem.get(&self.them) { for j in 0..b.sides[foe].n as usize { if !k.seen[foe][j] { continue; } let x = &b.sides[foe].mons[j]; if let Some(s) = m.sets.get(&x.base_species) { for q in 0..x.nmoves as usize { if s.0.contains(&(x.moves[q] as u16)) { k.moves[foe][j] |= 1 << q } } k.item[foe][j] |= s.1 } } } k }
    pub fn choose(&mut self, b: &Battle, side: usize, g: &Guess, k: &Known) -> Choice {
        let l = b.legal_choices(side, false); self.open = None; let foe = 1 - side; if l.len() == 1 { return l[0]; } let k = &self.recall(b, foe, k);
        let same = |a: &Battle, b: &Battle| (0..b.sides[foe].n as usize).all(|i| { let (x, y) = (&a.sides[foe].mons[i], &b.sides[foe].mons[i]); key(x) == key(y) && x.status_turns == y.status_turns });
        let mut w: Vec<(f32, Battle)> = vec![]; for (p, x) in g.worlds(b, foe, k, self.sw.lv.n, &mut self.r) { match w.iter_mut().find(|y| same(&y.1, &x)) { Some(y) => y.0 += p, None => w.push((p, x)) } }
        let past = Openings { games: if b.turn == 1 { self.mem.get(&self.them).into_iter().flat_map(|m| m.games.iter().rev().take(60).rev().filter_map(|g| g.open.clone())).collect() } else { vec![] } };
        let s = &mut self.sw.s; let mut p = s.p.clone(); p.types = s.belief.types(); if b.request != RequestKind::Move { p.steps = p.steps.div_ceil(4) }
        let mut z = Search::new(s.net, &mut s.st, p, self.r.next_u64()); if let Some((n, st)) = s.people.as_mut() { z.people = Some((*n, st)) } if !past.games.is_empty() { z.past = Some(&past) }
        let f: Found = z.run(&w, side, None); let safe = f.mix.iter().map(|x| x.1).collect::<Vec<_>>(); let was = top(&safe);
        if b.request != RequestKind::Move || f.types.is_empty() { return f.mix[was].0; }
        self.sw.watch(&w, &f.types); self.told = w.iter().zip(&f.types).map(|((p, x), l)| (*p, l.iter().map(|(c, q)| (*c, *q, named(x, foe, c))).collect())).collect();
        let by = self.arm == Arm::Seen && !self.place; let n = f.mix.len(); let mut c: Vec<Choice> = vec![]; let mut name: Vec<Name> = vec![]; let mut from: Vec<usize> = vec![]; let mut t: Vec<(f32, [f32; 4], f32, Vec<f32>)> = vec![];
        for (z, l) in f.types.iter().enumerate() { let kk = l.len(); for (j, (x, q)) in l.iter().enumerate() {
            let m = named(&w[z].1, foe, x); let i = (0..c.len()).find(|&i| if by { name[i] == m } else { c[i] == *x }).unwrap_or_else(|| { c.push(*x); name.push(m); from.push(z); t.push((0.0, [0.0; 4], 0.0, vec![0.0; n])); c.len() - 1 }); let e = &mut t[i]; let p = w[z].0; e.0 += p; for (a, v) in e.1.iter_mut().zip(q) { *a += p * v } e.2 += p * f.theirs[z][j].1; for (m, a) in e.3.iter_mut().enumerate() { *a += p * f.games[z][m * kk + j] } } }
        let tot: f32 = safe.iter().sum(); let mut x = vec![]; let k = t.len(); let mut pay = vec![0f32; n * k];
        for (i, e) in t.iter().enumerate() { let v: Vec<f32> = e.3.iter().map(|a| a / e.0).collect(); let ours: f32 = v.iter().zip(&safe).map(|(a, b)| a * b).sum::<f32>() / tot; x.push(self.opt(&w[if by { from[i] } else { 0 }].1, foe, &c[i], &e.1, e.2, 0.5 - ours)); for m in 0..n { pay[m * k + i] = v[m] } }
        let t = Turn { x, y: 0, part: vec![], safe, pay }; let (pick, worth) = self.m.ways(&t); self.open = Some(Open { c, name, t, worth, field: field(b, foe) });
        let i = if self.arm == Arm::Twin { was } else { pick[self.m.way] }; self.tell[5] += (i != was) as u8 as f64; f.mix[i].0
    }
    pub fn observe(&mut self, b: &Battle, side: usize, c: Choice) {
        self.sw.observe(c); if b.request != RequestKind::Move { return; } let foe = 1 - side; let a = [0, 1].map(|q| act(b, foe, q, &c.slots[q]));
        if b.turn == 1 { let at = field(b, foe); let mega = |q: usize| matches!(c.slots[q], SlotChoice::Move { mega: true, .. });
            self.first = Some(Opening { leads: [at[0], at[1]], ours: [at[2], at[3]], acts: (0..2).filter_map(|q| Some((at[q], match a[q].1 { 9999 | 30000 => return None, m if m >= 20000 => OpeningAct::Switch(m - 20000), m => OpeningAct::Move { mv: m as _, at: match a[q].2 { 1 | 2 => Some(OpeningTarget::Foe(at[1 + a[q].2 as usize])), x if x < 0 => Some(OpeningTarget::Own), _ => None }, mega: mega(q) } }))).collect() }) }
        if let Some(mut o) = self.open.take() { if let Some(y) = o.c.iter().position(|x| *x == c) { if o.c.len() > 1 {
            let eq: Vec<f32> = o.t.x.iter().map(|x| x.f[4].exp()).collect(); let s: f32 = eq.iter().sum(); let q = self.m.chances(&o.t.x);
            self.tell[0] += 1.0; self.tell[1] += (eq[y] / s).max(1e-3).ln() as f64; self.tell[2] += q[y].max(1e-3).ln() as f64; self.tell[3] += (top(&eq) == y) as u8 as f64; self.tell[4] += (top(&q) == y) as u8 as f64;
            for (g, x) in self.gain.iter_mut().zip(&o.worth[y]) { *g += *x as f64 }
            o.t.y = y; if let Some(k) = self.keep.as_mut() { k.push(o.t) } else if matches!(self.arm, Arm::Learn | Arm::Full) { self.turns.push(o.t) } } }
            *self.met.entry(o.field).or_default() += 1.0; *self.seen.entry((o.field, hash(a))).or_default() += 1.0; }
        self.last = [Some(a[0]), Some(a[1])];
    }
    /// `observe` for the arm that reads the log: `b` before the turn, `c` what they chose (used only for what the log shows of it).
    pub fn saw(&mut self, b: &Battle, side: usize, c: Choice, log: &[String], all: bool) {
        if !matches!(self.arm, Arm::Seen | Arm::Twin) { return self.observe(b, side, c); }
        // g3's own two uses of their choice, for both arms: the belief about the kind of player and the memory of turn 1. Only what the log shows, as its harness does it: moves by name, no aim for the belief; a place that showed nothing fits everything
        let was = self.sw.s.belief.clone(); let told = std::mem::take(&mut self.told); let (s, other) = shown(b, 1 - side, &c, log, all);
        if self.arm == Arm::Twin { self.observe(b, side, c); self.g3_saw(b, side, &s, was, told); return; }
        let keep = (self.open.take(), self.last, self.met.clone(), self.seen.clone()); self.observe(b, side, c); (self.last, self.met, self.seen) = (keep.1, keep.2, keep.3); self.g3_saw(b, side, &s, was, told); if b.request != RequestKind::Move { self.open = keep.0; return; }
        let foe = 1 - side; let sure = |x: &Option<Shown>| matches!(x, None | Some(Shown::All(_, _, Some(_), _))); let full = s.iter().all(sure) && keep.0.is_some();
        if let Some(mut o) = keep.0 { if o.c.len() > 1 { self.log[0] += 1; self.log[5] += other as usize;
            if s.iter().all(|x| matches!(x, None | Some(Shown::Stayed(..)))) { self.log[3] += 1 } else {
                let can: Vec<usize> = (0..o.c.len()).filter(|&i| if self.place { o.c[i] == c } else { fits(&o.name[i], &s) }).collect(); if can.is_empty() { self.log[4] += 1 } else { self.log[if can.len() == 1 { 1 } else { 2 }] += 1;
                    let eq: Vec<f32> = o.t.x.iter().map(|x| x.f[4].exp()).collect(); let t: f32 = can.iter().map(|&i| eq[i]).sum(); let part: Vec<(usize, f32)> = can.iter().map(|&i| (i, if can.len() == 1 { 1.0 } else { eq[i] / t })).collect(); let sum: f32 = eq.iter().sum(); let q = self.m.chances(&o.t.x);
                    let y = part.iter().max_by(|a, b| a.1.total_cmp(&b.1)).unwrap().0; self.tell[0] += 1.0; self.tell[1] += (t / sum).max(1e-3).ln() as f64; self.tell[2] += can.iter().map(|&i| q[i]).sum::<f32>().max(1e-3).ln() as f64; self.tell[3] += can.contains(&top(&eq)) as u8 as f64; self.tell[4] += can.contains(&top(&q)) as u8 as f64;
                    for (g, v) in self.gain.iter_mut().enumerate() { *v += part.iter().map(|p| p.1 * o.worth[p.0][g]).sum::<f32>() as f64 }
                    o.t.y = y; if part.len() > 1 { o.t.part = part } self.turns.push(o.t) } } } }
        let a = [0, 1].map(|q| match s[q] { None => Some(act(b, foe, q, &c.slots[q])), Some(Shown::All(sp, a, aim, _)) => Some((sp, a, aim.unwrap_or(0))), Some(Shown::Stayed(..)) => None }); self.last = a;
        if full { let at = field(b, foe); *self.met.entry(at).or_default() += 1.0; *self.seen.entry((at, hash([a[0].unwrap(), a[1].unwrap()]))).or_default() += 1.0; }
    }
    /// Undoes what `observe` told the belief and the memory of turn 1 (the exact choice) and tells them what was shown.
    fn g3_saw(&mut self, b: &Battle, side: usize, s: &[Option<Shown>; 2], was: salamence::search::Belief, told: Vec<(f32, Vec<(Choice, [f32; 4], Name)>)>) {
        if self.place || b.request != RequestKind::Move { return; }
        self.sw.s.belief = was; let did = s.map(|x| match x { Some(Shown::All(_, a, ..)) if a != 30000 => Some(a), _ => None });
        if !told.is_empty() && did.iter().any(|x| x.is_some()) {
            let m: Vec<(f32, Vec<(Choice, [f32; 4], bool)>)> = told.into_iter().map(|(w, l)| (w, l.into_iter().map(|(c, q, n)| (c, q, (0..2).all(|i| did[i].map_or(true, |a| n.0[i].1 == a)))).collect())).collect();
            self.sw.s.belief.saw_marked(&m.iter().map(|(w, l)| (*w, l)).collect::<Vec<_>>()); }
        if b.turn == 1 { let at = field(b, 1 - side); self.first = Some(Opening { leads: [at[0], at[1]], ours: [at[2], at[3]], acts: (0..2).filter_map(|q| Some((at[q], match s[q] { Some(Shown::All(_, a, aim, mega)) => match a { 9999 | 30000 => return None, a if a >= 20000 => OpeningAct::Switch(a - 20000),
            a => OpeningAct::Move { mv: a as _, at: match aim { Some(x @ (1 | 2)) => Some(OpeningTarget::Foe(at[1 + x as usize])), Some(x) if x < 0 => Some(OpeningTarget::Own), _ => None }, mega } }, _ => return None }))).collect() }) }
    }
    pub fn over(&mut self, end: &Battle, side: usize, k: &Known, theirs: &TeamChoice, _six: &[PokemonSet], won: f32) {
        let foe = 1 - side; let mut l = [theirs.0[0], theirs.0[1]]; l.sort(); let b: Vec<u8> = (0..4).filter(|&j| k.seen[foe][j]).map(|j| theirs.0[j]).collect();
        let m = self.mem.entry(self.them.clone()).or_default(); m.games.push(Game { us: self.us.clone(), l, b: b.clone(), plan: self.plan, won, open: self.first.take() });
        for j in 0..end.sides[foe].n as usize { let x = &end.sides[foe].mons[j]; let e = m.sets.entry(x.base_species).or_default(); for q in 0..x.nmoves as usize { if k.moves[foe][j] >> q & 1 == 1 { e.0.insert(x.moves[q] as u16); } } e.1 |= k.item[foe][j] }
        if self.arm == Arm::Full { let p = &mut self.still; p.n += 1.0; match p.leads.iter_mut().find(|x| x.0 == l) { Some(x) => x.1 += 1.0, None => p.leads.push((l, 1.0)) } for j in b { p.brought[j as usize] += 1.0 } let mut q = [self.plan.0[0], self.plan.0[1]]; q.sort(); p.own.games.push((q, self.plan.0.to_vec(), won)) }
        if !matches!(self.arm, Arm::Learn | Arm::Full | Arm::Seen) { return; }
        let t: Vec<&Turn> = self.turns.iter().collect(); self.m.fit(&t, 150); self.m.way = (0..WAYS).max_by(|&a, &b| self.gain[a].total_cmp(&self.gain[b]).then(b.cmp(&a))).unwrap();
    }
}
