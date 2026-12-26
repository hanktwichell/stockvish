//! `panel A B PAIRS THREADS SEED TEAMS [same]`: `salamence::arena` with Tyranitar as a player too (`tyr:MS[:pv=MS]`),
//! wrapped as `tyranitar/ladder` wraps it: its own position, its own memory of what the opponent did.
#[allow(dead_code)]
#[path = "../../../tyranitar/ladder/src/convert.rs"]
mod convert;
use std::time::Duration;
use tyranitar::battle as tb;
use tyranitar::pilot::Joint;
use tyranitar::player::{Mind, Player as Tyr};
use tyranitar::search::{self, LIMITS};
use vgc::position::Position;
use vgc::rng::Xoshiro;
use vgc::search::player::Player;
use vgc::sim::choice::{Choice, SlotChoice, TeamChoice};
use vgc::state::*;

struct T { mind: &'static Mind, p: Option<Tyr<'static>>, last: Option<tb::Battle>, ms: u64, pv: u64, r: Xoshiro }
impl Player for T {
    fn name(&self) -> String { "tyranitar".into() }
    fn choose(&mut self, b: &Battle, side: usize) -> Choice {
        let legal = b.legal_choices(side, false);
        if legal.len() <= 1 { return legal[0]; }
        let pos = Position { battle: *b, side, source_index: [vec![], vec![]] };
        let w = convert::read(&pos, self.r.next_u64()); let seed = self.r.next_u64(); let (mind, ms) = (self.mind, self.ms);
        let p = self.p.get_or_insert_with(|| Tyr::new(mind, side, [vec![], vec![]], Duration::from_millis(ms), seed));
        if b.request != RequestKind::Move {
            let l = vec![(w.0, w.1, [0, 1, 2, 3].map(|q: usize| b.switch_mask[q >> 1] >> (q & 1) & 1 == 1))]; let mut lim = LIMITS; lim.time = Duration::from_millis(ms / 4);
            let q = search::replace_worlds(&mind.judge, &l, side, lim, seed); let mut c = Choice::PASS;
            for k in 0..2 { if b.switch_mask[side] >> k & 1 == 1 && q[k] != tb::NONE { c.slots[k] = SlotChoice::Switch(q[k]); } }
            return if legal.contains(&c) { c } else { legal[0] };
        }
        let slots = [0, 1].map(|k| b.slot_options(side, k, false));
        let choice = |j: &Joint| -> Option<Choice> { let c = Choice { slots: [convert::action(side, 0, j[0], &slots[0])?, convert::action(side, 1, j[1], &slots[1])?] }; legal.contains(&c).then_some(c) };
        let ok = |j: &Joint| choice(j).is_some();
        let f = p.choose_worlds(&[w], Some(&ok));
        self.last = Some(w.0);
        let mix: Vec<(Choice, f32)> = f.mix[side].iter().filter_map(|(j, p)| choice(j).map(|c| (c, *p))).collect();
        if mix.is_empty() { return legal[0]; }
        salamence::search::take(&mix, 0.0, &mut self.r)
    }
    fn team_preview(&mut self, b: &Battle, side: usize) -> TeamChoice {
        let team = |s: usize| b.sides[s].mons[..b.sides[s].n as usize].iter().map(convert::mon).collect::<Vec<_>>();
        let mut l = LIMITS; l.time = Duration::from_millis(self.pv);
        let (mix, _) = search::preview(&self.mind.judge, &team(side), &[team(1 - side)], side, &self.mind.lean(), l, self.r.next_u64());
        let mut u = self.r.next_f64() as f32; for (c, w) in &mix[side] { u -= w; if u < 0.0 { return TeamChoice(*c); } }
        TeamChoice(mix[side].last().unwrap().0)
    }
    fn rng(&mut self) -> &mut Xoshiro { &mut self.r }
    fn observe(&mut self, b: &Battle, side: usize, c: Choice) {
        let (Some(p), Some(last)) = (self.p.as_mut(), self.last.take()) else { return };
        let keys = vgc::search::player::slot_keys(b, 1 - side, &c); let o = 1 - side;
        if keys.iter().any(|k| k.is_some()) { p.saw_if(|_, j| (0..2).all(|k| keys[k].as_ref().map_or(true, |x| convert::shown(&last, o * 2 + k, &j[k]) == *x))); }
    }
}
fn main() {
    let mind: &'static Mind = Box::leak(Box::new(Mind::standard()));
    salamence::arena::run(&|spec, seed| {
        if let Some(x) = spec.strip_prefix("tyr:") {
            let mut it = x.split(':'); let ms = it.next().unwrap().parse().unwrap(); let pv = it.find_map(|y| y.strip_prefix("pv=")).map_or(300, |y| y.parse().unwrap());
            return Box::new(T { mind, p: None, last: None, ms, pv, r: Xoshiro::new(seed) });
        }
        salamence::player::from_spec(spec, seed)
    });
}
