//! The player as a whole: bring four, choose each turn's actions, send in replacements, and learn during the game how well
//! the other side can be predicted.
//!
//! Per game: `Player::new`, `preview`, `start` with both sides' picks, then `choose` on each turn followed by `saw` with what the
//! other side did, and `replace` when someone has to be sent in. Where their sets are hidden, `choose_worlds` takes several
//! guesses at the position instead (`ladder/` does that).
use crate::battle::*;
use crate::bring::Plan;
use crate::foresee::{expect, Reader, Watch, KINDS};
use crate::memory::Memory;
use crate::pilot::{chart, Chart, Joint};
use crate::picks;
use crate::rng::Rng;
use crate::search::{self, draw, search_worlds_with, Found, Judge, Lean, Limits, World, LIMITS};
use std::time::{Duration, Instant};

fn small() -> Box<dyn Judge + Send + Sync> { crate::value::judge_of(include_bytes!("../data/value.net")) }
fn brief() -> Box<dyn Judge + Send + Sync> { crate::value::judge_of(include_bytes!("../data/brief.net")) }
fn moves() -> Option<crate::policy::Policy> { Some(crate::policy::Policy::load(include_bytes!("../data/moves.net"))) }
/// The networks, shared by any number of games
pub struct Mind { /// how it searches, but for what is set below
    pub base: Limits, pub judge: Box<dyn Judge + Send + Sync>, /// players it has studied: the ladder's regulars (nearly all of them bots), Dragonite, people (public replays) and Salamence
    pub readers: Vec<Reader>, /// each one's chance of being the opponent before the first move, a stranger's last; and the most it counts on a prediction
    pub start: [f32; KINDS], pub cap: f32, /// see `Limits::hold`
    pub hold: usize, pub shy: f32, pub race: search::Race, /// what each kind brings to a game
    pub picks: Vec<picks::Reader>, /// the most a turn's search counts on a prediction (`cap` is team preview's; 0 against other engines, 0.95 on the ladder), and how sharply the action is picked from the mix: its shares to this power, 0 for always the likeliest
    pub turn: f32, pub sharp: f32, /// see `Limits::press`
    pub press: f32 }
impl Mind {
    /// The networks in `data/`: the search's values (`judge.net`), a small network's for narrowing the moves inside the tree
    /// (`brief.net`), the one that chooses the moves worth searching (`moves.net`), an older one's that the predictions were trained with (`value.net`), predictions from the opponents of our ladder games and from Dragonite's recorded
    /// decisions
    pub fn standard() -> Mind { Mind { base: LIMITS, judge: Box::new(crate::value::Three { search: crate::value::judge_of(include_bytes!("../data/judge.net")), quick: small(), brief: brief(), policy: moves() }), readers: vec![Reader::load(include_bytes!("../data/ladder.net")), Reader::load(include_bytes!("../data/dragonite.net")), Reader::load(include_bytes!("../data/people.net")), Reader::load(include_bytes!("../data/salamence.net"))], start: [0.3, 0.25, 0.25, 0.05, 0.15], cap: 0.95, hold: LIMITS.hold, shy: LIMITS.shy, race: LIMITS.race, picks: vec![picks::Reader::load(include_bytes!("../data/ladder.picks")), picks::Reader::load(include_bytes!("../data/dragonite.picks")), picks::Reader::load(include_bytes!("../data/people.picks"))], turn: 0.0, sharp: 0.0, press: LIMITS.press } }
    /// Knows the regulars of the best-of-three ladder, where team sheets are open, instead of the normal ladder's
    pub fn open(mut self) -> Mind { self.readers[0] = Reader::load(include_bytes!("../data/open.net")); self.picks[0] = picks::Reader::load(include_bytes!("../data/open.picks")); self }
    /// Searches with the value network in `file`; the predictions keep seeing the small one's values
    pub fn judged_by(mut self, file: &str) -> Mind { self.judge = Box::new(crate::value::Three { search: crate::value::judge(file), quick: small(), brief: brief(), policy: moves() }); self }
    /// How far to count on each prediction at team preview, before anything is known
    pub fn lean(&self) -> Vec<(&picks::Reader, f32)> { self.picks.iter().zip(self.start).map(|(r, w)| (r, w * self.cap)).filter(|x| x.1 > 0.0).collect() }
}
/// The mix an action is drawn from, see `Mind::sharp`
pub fn sharpen<T: Copy>(mix: &[(T, f32)], by: f32) -> Vec<(T, f32)> {
    if by <= 0.0 { return mix.iter().max_by(|x, y| x.1.total_cmp(&y.1)).map(|x| vec![(x.0, 1.0)]).unwrap_or_default(); }
    let t: f32 = mix.iter().map(|x| x.1.powf(by)).sum(); mix.iter().map(|x| (x.0, x.1.powf(by) / t)).collect()
}
pub struct Player<'a> { mind: &'a Mind, side: usize, teams: [Vec<Mon>; 2], chart: Chart, pub watch: Watch, /// time for a turn; team preview takes a fifth more, a replacement a quarter
    pub time: Duration, seed: u64, asked: u64, pub trust: Vec<f32>, /// earlier games against the same player
    pub memory: Memory }
impl<'a> Player<'a> {
    /// Plays `side`; `teams` are the full sixes, side 0's first
    pub fn new(mind: &'a Mind, side: usize, teams: [Vec<Mon>; 2], time: Duration, seed: u64) -> Self { Player { mind, side, teams, chart: Chart::default(), watch: Watch::new(mind.start, mind.turn), time, seed, asked: 0, trust: vec![], memory: Memory::default() } }
    pub fn side(&self) -> usize { self.side }
    fn dice(&mut self) -> u64 { self.asked += 1; Rng::new(self.seed ^ self.asked << 40).next() }
    fn limits(&self, time: Duration) -> Limits { Limits { time, hold: self.mind.hold, shy: self.mind.shy, race: self.mind.race, press: self.mind.press, ..self.mind.base } }
    pub fn preview(&mut self) -> Plan {
        let sd = self.dice(); let (mix, _) = search::preview(&self.mind.judge, &self.teams[self.side], &self.teams[1 - self.side..2 - self.side], self.side, &self.mind.lean(), self.limits(self.time * 6 / 5), sd);
        let mut x = Rng::new(sd ^ 0x5EED).f() as f32; let m = &mix[self.side]; for (p, w) in m { x -= w; if x < 0.0 { return *p; } } m[0].0
    }
    /// Both sides' fours in the order brought
    pub fn start(&mut self, fours: &[[Mon; 4]; 2]) { self.chart = chart(&fours[0], &fours[1]); }
    pub fn choose(&mut self, b: &Battle) -> Joint { let (c, sd) = (self.chart, self.dice()); let f = self.choose_worlds(&[(*b, c)], None); draw(&sharpen(&f.mix[self.side], self.mind.sharp), &mut Rng::new(sd ^ 0x77)) }
    /// The mix to draw from when the position could be any of these, all alike to us. `ok`: the actions the rules allow
    pub fn choose_worlds(&mut self, w: &[(Battle, Chart)], ok: Option<&dyn Fn(&Joint) -> bool>) -> Found {
        let t0 = Instant::now(); let (o, sd) = (1 - self.side, self.dice()); let mind = self.mind;
        let e: Vec<_> = if mind.readers.is_empty() || mind.turn <= 0.0 { vec![] } else { w.iter().map(|(b, c)| expect(&mind.readers, &mind.judge, c, b, o)).collect() }; let trust = self.watch.trust(); if !e.is_empty() { self.trust.push(trust); }
        let worlds: Vec<World> = w.iter().enumerate().map(|(z, (b, c))| World { b: *b, chart: *c, lean: e.get(z).map(|e| { let mut mix = self.watch.mix(e); self.memory.recall(b, o, &mut mix); Lean { side: o, mix, trust } }) }).collect(); self.watch.guess_worlds(e);
        let more = self.memory.worth(&w[0].0, self.side); search_worlds_with(&mind.judge, &worlds, self.side, ok, more.as_ref().map(|f| f as &dyn Fn(&Joint) -> f32), self.limits(self.time.saturating_sub(t0.elapsed())), sd)
    }
    /// What the other side did in the position last given to `choose`
    pub fn saw(&mut self, b: &Battle, did: &Joint) { self.watch.saw(b, 1 - self.side, did); }
    /// The same when only part of it was seen: whether an action in world `z` of `choose_worlds` fits
    pub fn saw_if(&mut self, fits: impl Fn(usize, &Joint) -> bool) { self.watch.saw_if(fits); }
    /// Whom to send into this side's open slots; `open` marks both sides' slots to fill
    pub fn replace(&mut self, b: &Battle, open: [bool; 4]) -> [u8; 2] { let sd = self.dice(); search::replace(&self.mind.judge, &self.chart, b, open, self.side, self.limits(self.time / 4), sd) }
}
