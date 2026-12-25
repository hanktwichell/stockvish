//! The panel's players in the simulator.
//!
//! `hl:NET[:t=TEMP][:max]` is the human-like player: a network of Metagross's shape (`metagross/src/net.rs`) that was
//! only ever shown what people chose in public replays (`bin/humanrec`, `human.sh`). It doesn't search: each turn it
//! draws a choice from what the network thinks a person would do (TEMP sharpens or flattens the draw; `max`: always the
//! likeliest), and at team preview it draws from the plans the network's value likes (`metagross::preview`, no search).
//! `sal:...` is Salamence (`salamence::player`); everything else is `exploit::make` (`mg:`, `br:`, the shared simulator's players).
use metagross::judge::Judge;
use metagross::player::judge;
use metagross::preview;
use metagross::search::{draw, Params};
use std::time::Duration;
use vgc::rng::Xoshiro;
use vgc::search::player::Player;
use vgc::sim::choice::{Choice, TeamChoice};
use vgc::state::*;

pub struct Hl { judge: Box<dyn Judge + Send>, temp: f32, max: bool, r: Xoshiro }
impl Hl {
    pub fn new(spec: &str, seed: u64) -> Hl {
        let mut it = spec.split(':'); it.next();
        let mut s = Hl { judge: judge(it.next().expect("a network")), temp: 1.0, max: false, r: Xoshiro::new(seed) };
        for kv in it { match kv.split_once('=') { Some(("t", v)) => s.temp = v.parse().expect("t="), None if kv == "max" => s.max = true, _ => panic!("unknown setting {kv}") } }
        s
    }
}
impl Player for Hl {
    fn name(&self) -> String { "human-like".into() }
    fn choose(&mut self, b: &Battle, side: usize) -> Choice {
        let l = b.legal_choices(side, true);
        if l.len() == 1 { return l[0]; }
        let s = self.judge.see(b, true);
        let p: Vec<f32> = s.prior[side].iter().map(|x| x.max(1e-9).powf(1.0 / self.temp)).collect();
        let i = if self.max { (0..p.len()).max_by(|&a, &b| p[a].total_cmp(&p[b])).unwrap() } else { draw(&p, &mut self.r) };
        s.legal[side][i]
    }
    fn team_preview(&mut self, b: &Battle, side: usize) -> TeamChoice {
        let seed = self.r.next_u64();
        let f = preview::preview(self.judge.as_mut(), &[(1.0, *b)], side, Duration::ZERO, &Params::default(), 0, seed);
        // people don't play the solved mix: a draw from the plans that carry weight
        preview::take(&f.mix, if self.max { 1.0 } else { 0.02 }, &mut self.r)
    }
    fn rng(&mut self) -> &mut Xoshiro { &mut self.r }
}

pub fn make(spec: &str, seed: u64) -> Box<dyn Player> {
    if spec.starts_with("hl:") { Box::new(Hl::new(spec, seed)) } else if spec.starts_with("sal:") { Box::new(salamence::player::Sal::new(spec, seed)) } else { exploit::make(spec, seed) }
}
