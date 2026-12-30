//! A game played here, with what each side knows of it.
use crate::{deal, world::Known};
use pikapro::*;
use pikapro_teams::random_battle::{self as rb, RandomSet};
use pikapro_view::{OwnOverlay, PlayerView};

#[derive(Clone)]
pub struct Game { pub b: Battle, pub known: [Known; 2], pub sets: [Vec<RandomSet>; 2] }
impl Game {
    pub fn new(a: u64, b: u64, seed: u64) -> Game {
        let f = Format::gen9_random_battle(); let sets = [deal(a), deal(b)];
        let mut g = Game { known: SideId::BOTH.map(|s| Known::new(s, &f)), b: Battle::new(f, [rb::to_team(&sets[0]), rb::to_team(&sets[1])], BattleOptions::new(Seed::fast(seed))).unwrap(), sets };
        g.look(); g
    }
    /// Passes on what happened and what is asked.
    fn look(&mut self) {
        let e: Vec<BattleEvent> = self.b.drain_events().collect();
        for s in SideId::BOTH { let k = &mut self.known[s.index()]; for x in &e { k.event(x) } k.request(OwnOverlay::from_battle(&self.b, s)); }
    }
    pub fn asked(&self, s: SideId) -> bool { !self.b.is_over() && !self.b.legal_actions(s).is_waiting() }
    pub fn play(&mut self, c: [Option<Choice>; 2]) { for s in SideId::BOTH { if let Some(x) = c[s.index()] { self.b.submit(s, x).unwrap(); } } self.look() }
    /// The foe's true sets in the order `world` wants them: as they appeared, then the rest. For tests and for players who see all.
    pub fn truth(&self, me: SideId) -> Vec<RandomSet> {
        let foe = me.foe(); let k = &self.known[me.index()]; let v = PlayerView::new(foe, &k.log, &self.known[foe.index()].own); let n = self.sets[foe.index()].len();
        let mut o: Vec<(u8, usize)> = (0..n).map(|i| (v.own_row(i as u8).unwrap_or(10 + i as u8), i)).collect(); o.sort(); o.iter().map(|x| self.sets[foe.index()][x.1].clone()).collect()
    }
}
