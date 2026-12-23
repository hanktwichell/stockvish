//! What earlier games against the same player and team say about the first turn: regulars open the same way again and again, and what we
//! chose then did well or badly. The state from the first engine's harness carries it (`oppOpenings` and `ownOpenings`, for `op` and `own` with
//! `mem=`); the idea and the numbers for our own openings are the first engine's (engine/docs/ENGINE.md, Dec 22 and 23).
use crate::{battle::*, dex::*, pilot::Joint};
use serde_json::Value;

#[derive(Clone, Copy, Debug, PartialEq)] enum At { Foe(u16), Own, Nobody }
#[derive(Clone, Copy, Debug, PartialEq)] enum Did { Move(u16, At), Switch(u16) }
type Acts = Vec<(u16, Did)>;
#[derive(Clone, Debug)] struct Opening { theirs: [u16; 2], ours: [u16; 2], acts: Acts }
#[derive(Clone, Debug)] struct Own { open: Opening, four: Vec<u16>, won: f64 }
/// Earlier games against the player across, empty for a stranger
#[derive(Clone, Debug, Default)] pub struct Memory { first: Vec<Opening>, own: Vec<Own> }

/// A Pokémon's species before any Mega Evolution
fn base(sp: u16) -> u16 { let d = dex(); if !d.species[sp as usize].mega { return sp; } d.species.iter().position(|s| s.megas.values().any(|&m| m == sp)).map_or(sp, |i| i as u16) }
fn leads(b: &Battle, s: usize) -> Option<[u16; 2]> { let a = b.sides[s].act; if a.contains(&NONE) { return None; } Some(a.map(|i| base(b.sides[s].mons[i as usize].sp))) }
fn pair(x: &[u16; 2], y: &[u16; 2]) -> bool { x == y || (x[0] == y[1] && x[1] == y[0]) }
/// Whether `a` is what `did` says the Pokémon in place `p` did
fn is(b: &Battle, p: usize, a: &Act, did: &Did) -> bool { match (*a, *did) {
    (Act::Switch(i), Did::Switch(s)) => base(b.sides[side(p)].mons[i as usize].sp) == s,
    (Act::Move { slot, target, .. }, Did::Move(m, at)) if slot < 4 => b.m(p).moves[slot as usize] == m && (b.mv(p, slot).target != Target::Normal || match at { At::Own => side(target as usize) == side(p), At::Foe(s) => side(target as usize) != side(p) && b.up(target as usize) && base(b.m(target as usize).sp) == s, At::Nobody => false }),
    _ => false } }
fn species(v: &Value) -> Option<u16> { dex().species(v.as_str()?) }
fn two(v: &Value) -> Option<[u16; 2]> { Some([species(v.get(0)?)?, species(v.get(1)?)?]) }
fn list(v: &Value) -> &[Value] { v.as_array().map_or(&[], |x| x) }
/// `[[species, move id | "switch:SPECIES", target species | "own" | "", ...], ...]`; what can't be read is left out
fn acts(v: &Value) -> Acts { list(v).iter().filter_map(|x| { let what = x.get(1)?.as_str()?; let did = match what.strip_prefix("switch:") { Some(s) => Did::Switch(dex().species(s)?), None => Did::Move(dex().mv(what)?, match x.get(2).and_then(|t| t.as_str()).unwrap_or("") { "" => At::Nobody, "own" => At::Own, s => At::Foe(dex().species(s)?) }) }; Some((species(x.get(0)?)?, did)) }).collect() }

/// How many games a prediction counts as, against those with these leads of theirs, then against those with these leads of ours too
pub const FIRST: [f32; 2] = [24.0, 1.5];
impl Memory {
    pub fn read(state: &Value) -> Memory { Memory {
        first: list(&state["oppOpenings"]).iter().filter_map(|g| Some(Opening { theirs: two(&g["l"])?, ours: two(&g["b"])?, acts: acts(&g["a"]) })).collect(),
        own: list(&state["ownOpenings"]["games"]).iter().filter_map(|g| Some(Own { open: Opening { theirs: two(&g["b"])?, ours: two(&g["l"])?, acts: acts(&g["a"]) }, four: list(&g["f"]).iter().filter_map(species).collect(), won: g["w"].as_f64()? })).collect() } }
    /// Without what they did, or without how our own openings went
    pub fn only(mut self, theirs: bool, ours: bool) -> Memory { if !theirs { self.first.clear(); } if !ours { self.own.clear(); } self }
    pub fn is_empty(&self) -> bool { self.first.is_empty() && self.own.is_empty() }
    /// Moves what `side` is expected to do towards what it did in these games
    pub fn recall(&self, b: &Battle, side: usize, mix: &mut [(Joint, f32)]) {
        if b.turn != 1 { return; } let (Some(them), Some(us)) = (leads(b, side), leads(b, 1 - side)) else { return };
        for (k, a) in FIRST.iter().enumerate() { let g: Vec<&Acts> = self.first.iter().filter(|g| pair(&g.theirs, &them) && (k == 0 || pair(&g.ours, &us))).map(|g| &g.acts).collect(); toward(b, side, mix, *a, &g); }
    }
    /// What the earlier games add to our own action `j` on turn 1, in win chance: a regression over their results with the spreads the first
    /// engine measured for the pairing, our leads, the four, both leads, each half of what we chose, and one game
    pub fn worth<'a>(&'a self, b: &'a Battle, me: usize) -> Option<impl Fn(&Joint) -> f32 + 'a> {
        const PAIRING: f64 = 0.093; const LEAD: f64 = 0.09; const FOUR: f64 = 0.119; const BOTH: f64 = 0.05; const CHOSE: f64 = 0.16; const GAME: f64 = 0.45; const KEEP: f64 = 0.97; const MEAN: f64 = 0.49;
        if b.turn != 1 { return None; } let (us, them) = (leads(b, me)?, leads(b, 1 - me)?); let now: Vec<bool> = self.own.iter().map(|g| pair(&g.open.ours, &us) && pair(&g.open.theirs, &them)).collect(); if !now.contains(&true) { return None; }
        let n = self.own.len(); let mut k = vec![vec![0.0f64; n]; n];
        for i in 0..n { for j in 0..=i { let (x, y) = (&self.own[i], &self.own[j]); let lead = pair(&x.open.ours, &y.open.ours); let mut a = FOUR * FOUR * x.four.iter().filter(|s| y.four.contains(s)).count() as f64 / 4.0; if lead { a += LEAD * LEAD; if pair(&x.open.theirs, &y.open.theirs) { a += BOTH * BOTH + CHOSE * CHOSE * x.open.acts.iter().filter(|a| y.open.acts.contains(a)).count() as f64 / 2.0; } }
            k[i][j] = PAIRING * PAIRING + a * KEEP.powi((i - j) as i32) + if i == j { GAME * GAME } else { 0.0 }; k[j][i] = k[i][j]; } }
        let mut z: Vec<f64> = self.own.iter().map(|g| g.won - MEAN).collect();
        for i in 0..n { for r in i + 1..n { let f = k[r][i] / k[i][i]; for c in i..n { k[r][c] -= f * k[i][c]; } z[r] -= f * z[i]; } } for i in (0..n).rev() { let s: f64 = (i + 1..n).map(|c| k[i][c] * z[c]).sum(); z[i] = (z[i] - s) / k[i][i]; }
        Some(move |j: &Joint| (0..n).filter(|&g| now[g]).map(|g| { let same = (0..2).filter(|&s| { let p = me * 2 + s; let who = base(b.m(p).sp); self.own[g].open.acts.iter().any(|(sp, d)| *sp == who && is(b, p, &j[s], d)) }).count() as f64 / 2.0; CHOSE * CHOSE * same * KEEP.powi((n - g) as i32) * z[g] }).sum::<f64>() as f32)
    }
}
/// Moves each Pokémon's chances towards how often it did each thing in `games`, the prediction counting as `a` of them
fn toward(b: &Battle, side: usize, mix: &mut [(Joint, f32)], a: f32, games: &[&Acts]) {
    if games.is_empty() { return; }
    for s in 0..2 { let p = side * 2 + s; if !b.up(p) { continue; } let who = base(b.m(p).sp); let all: f32 = mix.iter().map(|x| x.1).sum(); if all <= 0.0 { return; }
        let mut kinds: Vec<(Act, f32, f32)> = vec![]; for (j, w) in mix.iter() { match kinds.iter_mut().find(|k| k.0 == j[s]) { Some(k) => k.1 += w / all, None => kinds.push((j[s], w / all, 0.0)) } }
        for (_, d) in games.iter().flat_map(|g| g.iter()).filter(|x| x.0 == who) { if let Some(k) = kinds.iter_mut().find(|k| is(b, p, &k.0, d)) { k.2 += 1.0; } }
        let n: f32 = kinds.iter().map(|k| k.2).sum(); if n == 0.0 { continue; }
        for (j, w) in mix.iter_mut() { let k = kinds.iter().find(|k| k.0 == j[s]).unwrap(); *w *= (a * k.1 + k.2) / (a + n) / k.1.max(1e-9); }
    }
    let t: f32 = mix.iter().map(|x| x.1).sum(); if t > 0.0 { mix.iter_mut().for_each(|x| x.1 /= t); }
}
