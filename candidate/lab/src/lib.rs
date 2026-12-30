//! Closed sheets inside the simulator, and predictors that are right only as often as we say.
//!
//! What a side knows of the other (`Known`): the six at preview, who has come in, the moves used, the items that showed. The rest it guesses
//! (`Pool`): whole sets (item, ability, moves) of that Pokémon from a pool of real teams, those that fit what was seen. Stat points, natures and
//! abilities are taken as known: Metagross's tests found the points worth nothing visible and the ability guess right 93% of the time.
pub mod fixed;
pub mod pg;
pub mod sal;
pub mod student;
pub mod view;
use std::collections::HashMap;
use vgc::dex::*;
use vgc::rng::{Rng, Xoshiro};
use vgc::sim::choice::TeamChoice;
use vgc::state::*;
use vgc::team::PokemonSet;

pub type Team = (String, Vec<PokemonSet>);
pub fn read_teams(path: &str) -> Vec<Team> {
    use std::io::Read;
    let mut s = String::new();
    if path.ends_with(".gz") { let o = std::process::Command::new("zcat").arg(path).output().expect("zcat"); s = String::from_utf8(o.stdout).unwrap() } else { std::fs::File::open(path).expect(path).read_to_string(&mut s).unwrap(); }
    vgc::team::parse_team_file(&s).unwrap()
}

/// Whole sets of each Pokémon in a pool of teams, with how many teams run them.
pub struct Pool { pub sets: HashMap<SpeciesId, Vec<PokemonSet>>, pub runs: HashMap<SpeciesId, Vec<(u32, u32)>>, pub sixes: Vec<Vec<SpeciesId>> }
impl Pool {
    pub fn new(teams: &[Team]) -> Pool {
        let mut p = Pool { sets: HashMap::new(), runs: HashMap::new(), sixes: vec![] };
        for (ti, t) in teams.iter().enumerate() {
            p.sixes.push(t.1.iter().map(|x| x.species).collect());
            for m in &t.1 {
                let mut q = m.clone(); q.moves.sort();
                let l = p.sets.entry(m.species).or_default();
                let i = match l.iter().position(|x| x.item == q.item && x.ability == q.ability && x.moves == q.moves) { Some(i) => i, None => { l.push(q); l.len() - 1 } };
                p.runs.entry(m.species).or_default().push((i as u32, ti as u32));
            }
        }
        p
    }
    /// The sets of `sp` on teams like `six`: a team counts `like` times more for each further Pokémon it shares.
    pub fn sets_for(&self, sp: SpeciesId, six: &[PokemonSet], like: f32) -> Vec<(PokemonSet, f32)> {
        let (Some(l), Some(runs)) = (self.sets.get(&sp), self.runs.get(&sp)) else { return vec![] };
        let mut w = vec![0f32; l.len()];
        for (i, t) in runs { let n = self.sixes[*t as usize].iter().filter(|x| six.iter().any(|y| y.species == **x)).count(); w[*i as usize] += like.powi(n as i32 - 1) }
        let mut o: Vec<_> = l.iter().cloned().zip(w).collect();
        o.sort_by(|a, b| b.1.total_cmp(&a.1));
        o
    }
}

/// What has been seen of each side's four in this battle.
#[derive(Copy, Clone, Default, Debug)]
pub struct Known { pub moves: [[u8; 4]; 2], pub item: [[bool; 4]; 2], pub seen: [[bool; 4]; 2] }
impl Known {
    pub fn start(b: &Battle) -> Known { let mut k = Known::default(); k.field(b); k }
    fn field(&mut self, b: &Battle) { for s in 0..2 { for q in 0..2 { let i = b.sides[s].active[q]; if i != NONE && i < 4 { self.seen[s][i as usize] = true } } } }
    pub fn after(&mut self, was: &Battle, is: &Battle) {
        self.field(is);
        let lo = dex().items.iter().position(|x| x.id == "lifeorb").unwrap_or(9999);
        let le = dex().items.iter().position(|x| x.id == "leftovers").unwrap_or(9999);
        for s in 0..2 { for i in 0..is.sides[s].n as usize {
            let (m, n) = (&was.sides[s].mons[i], &is.sides[s].mons[i]);
            let mut used = false;
            for k in 0..4 { if n.pp[k] < m.pp[k] { self.moves[s][i] |= 1 << k; used = true } }
            if n.item != m.item || n.item_lost || n.species != n.base_species && n.can_mega.is_none() || dex().sp(n.species).is_mega { self.item[s][i] = true }
            if used && n.item as usize == lo || self.seen[s][i] && n.item as usize == le && n.hp < n.maxhp && n.active { self.item[s][i] = true }
        } }
    }
}

/// How a side guesses. `sets`: chance that a Pokémon's whole set is simply known (what memory or better reading would give: drawn once a game);
/// `back`: the same for which two wait in the back. 0: guesses from the pool alone; 1: told.
#[derive(Clone, Copy, Debug)]
pub struct Level { pub sets: f32, pub back: f32, pub n: usize }

/// A guess at one Pokémon, as `m` stands on the board: its hidden parts from set `g`.
pub fn wear(m: &Mon, g: &PokemonSet, seen: u8, item: bool) -> Mon {
    let mut o = *m;
    let d = dex();
    // moves that were seen stay in their places; the guess's others fill the rest
    let mut rest = g.moves.iter().filter(|x| !(0..m.nmoves as usize).any(|k| seen >> k & 1 == 1 && m.moves[k] == **x));
    for k in 0..m.nmoves as usize { if seen >> k & 1 == 1 { continue; } if let Some(x) = rest.next() { o.moves[k] = *x; o.pp[k] = max_pp(d.mv(*x)) } }
    if !item && !m.item_lost && !d.sp(m.species).is_mega {
        o.item = g.item;
        o.can_mega = d.sp(m.base_species).megas.iter().find(|(it, _)| *it == g.item).map(|(_, x)| *x);
        let ch = d.item(g.item).is_choice;
        if !ch { o.vol.choice_lock = None } else if m.active && m.move_actions > 0 { o.vol.choice_lock = m.last_move }
    }
    o
}

pub struct Guess<'a> { pub sets: Vec<Vec<(PokemonSet, f32)>>, pub six: &'a [PokemonSet], pub pick: TeamChoice, pub known: [bool; 4], pub back: bool, /** open sheets: a Pokémon wrongly guessed to wait in the back has the set on its sheet too */ pub all: bool }
impl<'a> Guess<'a> {
    pub fn new(pool: &Pool, six: &'a [PokemonSet], pick: TeamChoice, l: Level, r: &mut Xoshiro) -> Self {
        let mut k = [false; 4]; for x in k.iter_mut() { *x = (r.next_f64() as f32) < l.sets }
        let like = std::env::var("LIKE").ok().and_then(|x| x.parse().ok()).unwrap_or(20.0);
        Guess { sets: six.iter().map(|m| pool.sets_for(m.species, six, like)).collect(), six, pick, known: k, back: (r.next_f64() as f32) < l.back, all: l.sets >= 1.0 }
    }
    fn set(&self, sp: SpeciesId, ab: AbilityId, m: Option<(&Mon, u8, bool)>, r: &mut Xoshiro) -> Option<PokemonSet> {
        let l = &self.sets[self.six.iter().position(|x| x.species == sp)?];
        if l.is_empty() { return None; }
        let fit = |g: &PokemonSet, hard: bool| -> bool {
            if hard && g.ability != ab { return false; }
            let Some((m, seen, item)) = m else { return true };
            if item && !m.item_lost && g.item != m.item && !dex().sp(m.species).is_mega && m.item != NO_ITEM { return false; }
            (0..m.nmoves as usize).all(|k| seen >> k & 1 == 0 || g.moves.contains(&m.moves[k]))
        };
        for hard in [true, false] {
            let t: f32 = l.iter().filter(|x| fit(&x.0, hard)).map(|x| x.1).sum();
            if t <= 0.0 { continue; }
            let mut u = r.next_f64() as f32 * t;
            for x in l { if fit(&x.0, hard) { u -= x.1; if u <= 0.0 { return Some(x.0.clone()) } } }
        }
        // nobody in the pool runs what we saw: their commonest set, bent to it
        Some(l[(r.next_f64() * r.next_f64() * l.len() as f64) as usize].0.clone())
    }
    /// The position as the other side of `foe` may believe it to be: `n` guesses.
    pub fn worlds(&self, b: &Battle, foe: usize, k: &Known, n: usize, r: &mut Xoshiro) -> Vec<(f32, Battle)> {
        let shown: Vec<u8> = (0..4).filter(|&j| k.seen[foe][j]).map(|j| self.pick.0[j]).collect();
        let mut out = vec![];
        for _ in 0..n {
            let mut t = *b;
            let mut left: Vec<u8> = (0..self.six.len() as u8).filter(|x| !shown.contains(x)).collect();
            for j in 0..b.sides[foe].n as usize {
                let mut m = b.sides[foe].mons[j];
                let mut set = &self.six[self.pick.0[j] as usize];
                let mut told = self.known[j];
                if !k.seen[foe][j] && !self.back {
                    let q = r.random(left.len() as u32) as usize;
                    let own = left.swap_remove(q);
                    if own != self.pick.0[j] { set = &self.six[own as usize]; let g = Mon::from_set(set, m.team_index); let (ge, ty) = (m.gender, m.added_type); m = g; m.gender = ge; m.added_type = ty; told = self.all || told && r.random(100) > 99; /* the draw keeps the dice of older runs */ }
                }
                if !told { if let Some(g) = self.set(set.species, set.ability, Some((&m, k.moves[foe][j], k.item[foe][j])), r) { m = wear(&m, &g, k.moves[foe][j], k.item[foe][j]) } }
                t.sides[foe].mons[j] = m;
            }
            out.push((1.0 / n as f32, t));
        }
        out
    }
}

/// How right a list of worlds is about what is hidden: (hidden items, chance on the true one), (unseen moves, ...), (whole sets, ...), (back two, ...).
pub fn rightness(b: &Battle, foe: usize, k: &Known, w: &[(f32, Battle)], t: &mut [f64; 8]) {
    for j in 0..b.sides[foe].n as usize {
        let m = &b.sides[foe].mons[j];
        if m.fainted { continue; }
        let same = |x: &Mon| x.base_species == m.base_species;
        if !k.seen[foe][j] { t[6] += 1.0; t[7] += w.iter().filter(|z| z.1.sides[foe].mons.iter().take(4).enumerate().any(|(q, x)| !k.seen[foe][q] && same(x))).map(|z| z.0 as f64).sum::<f64>(); continue; }
        let mut whole = vec![true; w.len()];
        let mut hid = false;
        if !k.item[foe][j] && !dex().sp(m.species).is_mega { hid = true; t[0] += 1.0; for (q, z) in w.iter().enumerate() { if z.1.sides[foe].mons[j].item == m.item { t[1] += z.0 as f64 } else { whole[q] = false } } }
        for q in 0..m.nmoves as usize { if k.moves[foe][j] >> q & 1 == 0 { hid = true; t[2] += 1.0; for (e, z) in w.iter().enumerate() { if z.1.sides[foe].mons[j].moves.contains(&m.moves[q]) { t[3] += z.0 as f64 } else { whole[e] = false } } } }
        if hid { t[4] += 1.0; t[5] += w.iter().zip(&whole).filter(|x| *x.1).map(|x| x.0 .0 as f64).sum::<f64>() }
    }
}
