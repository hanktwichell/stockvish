//! The player as a whole: bring four, choose each turn's actions, send in replacements, and learn during the game how well
//! the other side can be predicted. Both full teams are taken as known.
//!
//! Per game: `Player::new`, `preview`, `start` with both sides' picks, then `choose` on each turn followed by `saw` with what the
//! other side did, and `replace` when someone has to be sent in.
use crate::battle::*;
use crate::bring::Plan;
use crate::foresee::{expect, Reader, Watch};
use crate::pilot::{chart, Chart, Joint};
use crate::rng::Rng;
use crate::search::{self, draw, Judge, Lean, Limits, Search, LIMITS};
use std::time::{Duration, Instant};

/// The networks, shared by any number of games
pub struct Mind { pub judge: Box<dyn Judge + Send + Sync>, pub reader: Option<Reader>, /// trust in the predictions before the first move, and the most it can reach
    pub start: f32, pub cap: f32 }
impl Mind {
    /// The networks in `data/`: values from self-play, predictions from Dragonite's recorded decisions
    pub fn standard() -> Mind { Mind { judge: crate::value::judge_of(include_bytes!("../data/value.net")), reader: Some(Reader::load(include_bytes!("../data/foresee.net"))), start: 0.8, cap: 0.95 } }
}
pub struct Player<'a> { mind: &'a Mind, side: usize, teams: [Vec<Mon>; 2], chart: Chart, watch: Watch, /// time for a turn; team preview takes a fifth more, a replacement a quarter
    pub time: Duration, seed: u64, asked: u64, pub trust: Vec<f32> }
impl<'a> Player<'a> {
    /// Plays `side`; `teams` are the full sixes, side 0's first
    pub fn new(mind: &'a Mind, side: usize, teams: [Vec<Mon>; 2], time: Duration, seed: u64) -> Self { Player { mind, side, teams, chart: Chart::default(), watch: Watch::new(mind.start, mind.cap), time, seed, asked: 0, trust: vec![] } }
    fn dice(&mut self) -> u64 { self.asked += 1; Rng::new(self.seed ^ self.asked << 40).next() }
    fn limits(&self, time: Duration) -> Limits { Limits { time, ..LIMITS } }
    pub fn preview(&mut self) -> Plan {
        let sd = self.dice(); let (mix, _) = search::preview(&self.mind.judge, &self.teams[0], &self.teams[1], self.limits(self.time * 6 / 5), sd);
        let mut x = Rng::new(sd ^ 0x5EED).f() as f32; let m = &mix[self.side]; for (p, w) in m { x -= w; if x < 0.0 { return *p; } } m[0].0
    }
    /// Both sides' fours in the order brought
    pub fn start(&mut self, fours: &[[Mon; 4]; 2]) { self.chart = chart(&fours[0], &fours[1]); }
    pub fn choose(&mut self, b: &Battle) -> Joint {
        let t0 = Instant::now(); let (o, sd) = (1 - self.side, self.dice()); let mind = self.mind;
        let lean = mind.reader.as_ref().map(|r| { let e = expect(r, &mind.judge, &self.chart, b, o); let mix = e.iter().map(|x| (x.0, x.1)).collect(); self.watch.guess(e); let trust = self.watch.trust(); self.trust.push(trust); Lean { side: o, mix, trust } });
        let f = Search::new(&mind.judge, &self.chart, self.limits(self.time.saturating_sub(t0.elapsed())), sd).leaning(lean).run(b); draw(&f.mix[self.side], &mut Rng::new(sd ^ 0x77))
    }
    /// What the other side did in the position last given to `choose`
    pub fn saw(&mut self, b: &Battle, did: &Joint) { self.watch.saw(b, 1 - self.side, did); }
    /// Whom to send into this side's open slots; `open` marks both sides' slots to fill
    pub fn replace(&mut self, b: &Battle, open: [bool; 4]) -> [u8; 2] { let sd = self.dice(); search::replace(&self.mind.judge, &self.chart, b, open, self.side, self.limits(self.time / 4), sd) }
}
