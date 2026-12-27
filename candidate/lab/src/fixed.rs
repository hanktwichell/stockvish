//! `fix:K:SPEC` (check 2, reading habits): the player SPEC with one fixed habit. Its own choice is asked up to 30 times and the first that keeps the habit is played; if none does, any legal choice that keeps it; if there is none, its own.
//! 0 no habit (control). 1 opens with Protect: on turn 1 a Pokémon that can protect does. 2 never protects. 3 aims at the left: single attacks at the opposing left slot while a Pokémon stands there.
//! 4 never switches by itself. 5 runs: with a Pokémon under half its health it switches one such out. 6 repeats: a Pokémon that stayed in uses the same move again. 7 protects on odd turns with the left slot whenever that can.
//! 8 aims at the weak: single attacks at the opponent with the smaller share of its health left. 9 changes (control): habit 1 in the first HALF games of the run (environment, default 50), habit 2 after.
//! A habit holds on ordinary turns only, not for replacements.
use std::sync::atomic::{AtomicUsize, Ordering};
use vgc::{dex::dex, rng::{Rng, Xoshiro}, search::player::Player, sim::choice::{Choice, SlotChoice, TeamChoice}, state::*};
static GAMES: AtomicUsize = AtomicUsize::new(0);
pub struct Fixed { /// turns chosen on, turns where its own first choice broke the habit, turns where nothing legal kept it
    pub seen: [u32; 3], k: usize, p: Box<dyn Player>, r: Xoshiro, last: [Option<(u8, u8)>; 2] }
const GUARD: [&str; 8] = ["protect", "detect", "spikyshield", "kingsshield", "banefulbunker", "silktrap", "burningbulwark", "obstruct"];
impl Fixed {
    pub fn new(spec: &str, seed: u64) -> Fixed {
        let mut w = spec.splitn(3, ':'); w.next(); let mut k: usize = w.next().unwrap().parse().unwrap(); let g = GAMES.fetch_add(1, Ordering::SeqCst);
        if k == 9 { let h = std::env::var("HALF").ok().and_then(|x| x.parse().ok()).unwrap_or(50); k = if g < h { 1 } else { 2 } }
        Fixed { seen: [0; 3], k, p: vgc::search::player::from_spec(w.next().unwrap(), seed), r: Xoshiro::new(seed ^ 0xf1d), last: [None; 2] }
    }
    fn mv(b: &Battle, s: usize, q: usize, slot: u8) -> Option<u16> { let i = b.sides[s].active[q]; (i != NONE && slot < 4).then(|| b.sides[s].mons[i as usize].moves[slot as usize] as u16) }
    fn guards(b: &Battle, s: usize, q: usize, c: &SlotChoice) -> bool { match c { SlotChoice::Move { slot, .. } => Self::mv(b, s, q, *slot).map_or(false, |m| GUARD.contains(&&*dex().mv(m as _).id)), _ => false } }
    fn share(b: &Battle, s: usize, q: usize) -> Option<f32> { let i = b.sides[s].active[q]; if i == NONE { return None; } let m = &b.sides[s].mons[i as usize]; (m.hp > 0).then(|| m.hp as f32 / m.maxhp as f32) }
    /// Whether the choice keeps the habit, given what the legal ones allow.
    fn keeps(&self, b: &Battle, s: usize, c: &Choice, l: &[Choice]) -> bool {
        let f = 1 - s; let any = |t: &dyn Fn(&Choice) -> bool| l.iter().any(|x| t(x)); let aim = |c: &SlotChoice| match c { SlotChoice::Move { target, .. } if *target > 0 => Some(*target), _ => None };
        match self.k {
            1 => { let t = |x: &Choice| (0..2).any(|q| Self::guards(b, s, q, &x.slots[q])); b.turn != 1 || !any(&t) || t(c) }
            2 => !(0..2).any(|q| Self::guards(b, s, q, &c.slots[q])),
            3 => Self::share(b, f, 0).is_none() || c.slots.iter().all(|x| aim(x).map_or(true, |t| t == 1)),
            4 => !c.slots.iter().any(|x| matches!(x, SlotChoice::Switch(_))),
            5 => { let t = |x: &Choice| (0..2).any(|q| matches!(x.slots[q], SlotChoice::Switch(_)) && Self::share(b, s, q).map_or(false, |h| h < 0.5)); !any(&t) || t(c) }
            6 => (0..2).all(|q| match self.last[q] { Some((i, m)) if b.sides[s].active[q] == i => { let t = |x: &Choice| matches!(x.slots[q], SlotChoice::Move { slot, .. } if slot == m); !any(&t) || t(c) } _ => true }),
            7 => { let t = |x: &Choice| Self::guards(b, s, 0, &x.slots[0]); b.turn % 2 == 0 || !any(&t) || t(c) }
            8 => match (Self::share(b, f, 0), Self::share(b, f, 1)) { (Some(x), Some(y)) if x != y => { let w = if x < y { 1 } else { 2 }; c.slots.iter().all(|z| aim(z).map_or(true, |t| t == w)) } _ => true },
            _ => true,
        }
    }
}
impl Player for Fixed {
    fn name(&self) -> String { format!("fix{}", self.k) }
    fn choose(&mut self, b: &Battle, s: usize) -> Choice {
        if b.request != RequestKind::Move { return self.p.choose(b, s); }
        let l = b.legal_choices(s, false); let first = self.p.choose(b, s); let mut c = first; let mut ok = self.keeps(b, s, &c, &l); self.seen[0] += 1; self.seen[1] += !ok as u32;
        for _ in 0..29 { if ok { break; } c = self.p.choose(b, s); ok = self.keeps(b, s, &c, &l) }
        if !ok { let v: Vec<Choice> = l.iter().copied().filter(|x| self.keeps(b, s, x, &l)).collect(); self.seen[2] += v.is_empty() as u32; c = if v.is_empty() { first } else { v[self.r.random(v.len() as u32) as usize] } }
        for q in 0..2 { self.last[q] = match c.slots[q] { SlotChoice::Move { slot, .. } if b.sides[s].active[q] != NONE => Some((b.sides[s].active[q], slot)), _ => None } }
        c
    }
    fn team_preview(&mut self, b: &Battle, s: usize) -> TeamChoice { self.p.team_preview(b, s) }
    fn rng(&mut self) -> &mut Xoshiro { &mut self.r }
    fn observe(&mut self, b: &Battle, s: usize, o: Choice) { self.p.observe(b, s, o) }
}
