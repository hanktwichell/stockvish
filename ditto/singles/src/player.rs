//! A player: from what it knows to a choice.
use crate::{feat::feat, guess::Guess, mix, net::Net, search::*, world::*};
use std::sync::Arc;
use pikapro::*;
use pikapro_teams::random_battle::RandomSet;

#[derive(Clone)]
pub struct Player { pub net: Option<Arc<Net>>, pub random: bool, /// Plays as people do: draws from the network's policy, its shares to the power of this; no search.
    pub people: Option<f32>, /// With `people`: a network whose short search weighs the draw: each choice's share times e^(sense x its win chance).
    pub val: Option<Arc<Net>>, pub sense: f32, /// People's policy, for what the foe may do.
    pub foe: Option<Arc<Net>>, pub open: bool, /// Sees the sets of the foe's Pokemon that have shown themselves: what the best guesser could know.
    /// Or only some of each set: 1 moves, 2 item, 4 ability, 8 Tera type.
    pub shown: u8, pub worlds: usize, pub p: Params }
impl Player {
    /// `rand`, or `mcts[:iters=N][:ms=N][:c=EXPLORE][:w=WORLDS][:net=FILE][:steer=S][:open=1]` (`open`: sees the foe's sets; 2: only those of Pokemon already seen; `shown=`: of those only moves 1, item 2, ability 4, Tera type 8, added up), or `people:net=FILE[:sharp=P][:w=WORLDS][:val=FILE:sense=S:iters=N]`.
    /// `foe=FILE[:habit=H][:hd=TURNS]`: the foe's choices drawn from people's policy that often. `own=N`: the foe in the search knows its set (`Params::own`); `even=1`: our policy averaged over the worlds.
    pub fn new(spec: &str) -> Player {
        let mut a = Player { net: None, random: spec == "rand", people: spec.starts_with("people").then_some(1.0), val: None, sense: 0.0, foe: None, open: false, shown: 0, worlds: 32, p: Params::default() };
        for kv in spec.split(':').skip(1) { let (k, v) = kv.split_once('=').expect("key=value"); match k { "iters" => a.p.iters = v.parse().unwrap(), "c" => a.p.explore = v.parse().unwrap(), "w" => a.worlds = v.parse().unwrap(), "open" => { a.open = v == "1"; a.shown = if v == "2" { 15 } else { 0 } } "shown" => a.shown = v.parse().unwrap(), "val" => a.val = Some(Arc::new(Net::read(v).expect("a network"))), "foe" => a.foe = Some(Arc::new(Net::read(v).expect("a network"))), "sense" => a.sense = v.parse().unwrap(), "habit" => a.p.habit = v.parse().unwrap(), "fine" => a.p.fine = v.parse().unwrap(), "own" => a.p.own = Some(v.parse().unwrap()), "even" => a.p.even = v == "1", "hd" => a.p.habit_depth = v.parse().unwrap(), "sharp" => a.people = Some(v.parse().unwrap()), "steer" => a.p.steer = v.parse().unwrap(), "net" => a.net = Some(Arc::new(Net::read(v).expect("a network"))), "fpu" => a.p.fpu = Some(v.parse().unwrap()), "shared" => a.p.shared = v == "1",
            "ms" => { a.p.time = std::time::Duration::from_millis(v.parse().unwrap()); a.p.iters = usize::MAX } _ => panic!("{kv}") } }
        a
    }
    pub fn worlds(&self, k: &Known, truth: &dyn Fn() -> Vec<RandomSet>, base: &Battle, seed: u64) -> Vec<(f32, Battle)> {
        let mut r = BattleRng::new(Seed::fast(mix(seed))); let g = (!self.open).then(|| Guess::new(k)); let force = !matches!(k.own.request, pikapro_view::OwnRequest::Move);
        (0..self.worlds).map(|i| {
            let sets = match &g { Some(g) => { let mut s = g.draw(k, &mut r); if self.shown > 0 { let t = truth(); for i in 0..k.foe().mons.len().min(s.len()) { let (a, b) = (&mut s[i], &t[i]); if self.shown == 15 { *a = b.clone() } if self.shown & 1 != 0 { a.moves = b.moves.clone() } if self.shown & 2 != 0 { a.item = b.item } if self.shown & 4 != 0 { a.ability = b.ability } if self.shown & 8 != 0 { a.tera_type = b.tera_type } } } s } None => truth() };
            // a move of the foe still to come this turn: any it could have chosen
            let act = k.foe().slots[0].row.unwrap_or(0) as usize; let reply = (force && !k.over && !k.foe().slots[0].moved_this_turn).then(|| SlotAction::Move { index: r.random(sets[act].moves.len().max(1) as u32) as u8, target: None, gimmick: None });
            (1.0, world(k, &sets, reply, base, mix(seed ^ (i as u64) << 32)))
        }).collect()
    }
    /// The search's findings; with one choice, just that.
    pub fn think(&self, k: &Known, truth: &dyn Fn() -> Vec<RandomSet>, b: &Battle, base: &Battle, seed: u64) -> Found {
        let l = *b.legal_actions(k.me); if l.slot(0).len() == 1 { return Found { mix: vec![(l.slot(0)[0], 1.0, 0.5)], value: 0.5, iters: 0, nodes: 0, depth: 0.0 } }
        let w = self.worlds(k, truth, base, seed); self.look(&w, k.me, seed)
    }
    /// The search, or for `people` a draw: the choice drawn comes first, then the next one drawn, and so on.
    pub fn look(&self, w: &[(f32, Battle)], me: SideId, seed: u64) -> Found {
        let Some(sharp) = self.people else { return run(w, me, &self.p, self.net.as_deref(), self.foe.as_deref(), seed) };
        let sees = self.val.as_deref().map(|v| run(w, me, &self.p, Some(v), None, seed));
        let net = self.net.as_deref().expect("people:net=FILE"); let mut m: Vec<(SlotAction, f32, f32)> = vec![]; let mut value = 0.0;
        for (_, b) in w {
            let l = *b.legal_actions(me); let o = net.look(&feat(b)); value += if me == SideId::P1 { o.value } else { 1.0 - o.value } / w.len() as f32;
            for (a, q) in l.slot(0).iter().zip(net.policy(&o, b, me, l.slot(0))) { match m.iter_mut().find(|x| x.0 == *a) { Some(x) => x.1 += q / w.len() as f32, None => m.push((*a, q / w.len() as f32, 0.5)) } }
        }
        let mut r = BattleRng::new(Seed::fast(mix(seed ^ 0x9e0))); let mut m: Vec<_> = m.into_iter().map(|x| { let u = (r.random(1 << 24) as f32 + 0.5) / (1 << 24) as f32; let worth = sees.as_ref().map_or(0.0, |f| f.mix.iter().find(|m| m.0 == x.0).map_or(0.0, |m| m.2)); (sharp * x.1.max(1e-9).ln() + self.sense * worth - (-u.ln()).ln(), x) }).collect();
        m.sort_by(|a, b| b.0.total_cmp(&a.0)); Found { mix: m.into_iter().map(|x| x.1).collect(), value, iters: 0, nodes: 0, depth: 0.0 }
    }
    pub fn choose(&self, k: &Known, truth: &dyn Fn() -> Vec<RandomSet>, b: &Battle, base: &Battle, seed: u64) -> Choice {
        let l = *b.legal_actions(k.me); if self.random { return l.sample(&mut BattleRng::new(Seed::fast(seed))); }
        // the first choice the game itself allows
        self.think(k, truth, b, base, seed).mix.iter().map(|x| x.0).find(|a| l.slot(0).contains(a)).map(Choice::single).unwrap_or_else(|| l.sample(&mut BattleRng::new(Seed::fast(seed))))
    }
}
