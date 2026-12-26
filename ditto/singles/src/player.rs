//! A player: from what it knows to a choice.
use crate::{eval, guess::Guess, mix, search::*, world::*};
use pikapro::*;
use pikapro_teams::random_battle::RandomSet;

#[derive(Clone, Debug)]
pub struct Player { pub random: bool, pub open: bool, pub worlds: usize, pub p: Params }
impl Player {
    /// `rand`, or `mcts[:iters=N][:ms=N][:c=EXPLORE][:w=WORLDS][:open=1]` (`open`: sees the foe's sets).
    pub fn new(spec: &str) -> Player {
        let mut a = Player { random: spec == "rand", open: false, worlds: 32, p: Params::default() };
        for kv in spec.split(':').skip(1) { let (k, v) = kv.split_once('=').expect("key=value"); match k { "iters" => a.p.iters = v.parse().unwrap(), "c" => a.p.explore = v.parse().unwrap(), "w" => a.worlds = v.parse().unwrap(), "open" => a.open = v == "1", "fpu" => a.p.fpu = Some(v.parse().unwrap()), "shared" => a.p.shared = v == "1",
            "ms" => { a.p.time = std::time::Duration::from_millis(v.parse().unwrap()); a.p.iters = usize::MAX } _ => panic!("{kv}") } }
        a
    }
    pub fn worlds(&self, k: &Known, truth: &dyn Fn() -> Vec<RandomSet>, base: &Battle, seed: u64) -> Vec<(f32, Battle)> {
        let mut r = BattleRng::new(Seed::fast(mix(seed))); let g = (!self.open).then(|| Guess::new(k)); let force = !matches!(k.own.request, pikapro_view::OwnRequest::Move);
        (0..self.worlds).map(|i| {
            let sets = match &g { Some(g) => g.draw(k, &mut r), None => truth() };
            // a move of the foe still to come this turn: any it could have chosen
            let act = k.foe().slots[0].row.unwrap_or(0) as usize; let reply = (force && !k.over && !k.foe().slots[0].moved_this_turn).then(|| SlotAction::Move { index: r.random(sets[act].moves.len().max(1) as u32) as u8, target: None, gimmick: None });
            (1.0, world(k, &sets, reply, base, mix(seed ^ (i as u64) << 32)))
        }).collect()
    }
    pub fn choose(&self, k: &Known, truth: &dyn Fn() -> Vec<RandomSet>, b: &Battle, base: &Battle, seed: u64) -> Choice {
        let l = *b.legal_actions(k.me); if self.random || l.slot(0).len() == 1 { return l.sample(&mut BattleRng::new(Seed::fast(seed))); }
        let w = self.worlds(k, truth, base, seed); let f = run(&w, k.me, &self.p, &mut |b| eval::value(b), seed);
        // the first choice the game itself allows
        f.mix.iter().map(|x| x.0).find(|a| l.slot(0).contains(a)).map(Choice::single).unwrap_or_else(|| l.sample(&mut BattleRng::new(Seed::fast(seed))))
    }
}
