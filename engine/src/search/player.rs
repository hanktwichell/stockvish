//! Players for self-play and testing: random, greedy (most damage now), and the search engine.

use super::{candidates, search, SearchParams, SearchResult, OPP_PRIOR};
use crate::dex::*;
use crate::rng::{FixedRng, Rng, Xoshiro};
use crate::sim::choice::{Choice, SlotChoice, TeamChoice};
use crate::sim::damage::ActiveMove;
use crate::sim::Ctx;
use crate::state::*;

pub trait Player: Send {
    fn name(&self) -> String;
    fn choose(&mut self, b: &Battle, side: usize) -> Choice;
    /// Team preview: 4 team indices, the first two lead. Default: random.
    fn team_preview(&mut self, b: &Battle, side: usize) -> TeamChoice {
        random_preview(b.sides[side].n as usize, self.rng())
    }
    fn rng(&mut self) -> &mut Xoshiro;
    /// The searching side's expected result from its last `choose`, when it searched (self-play value targets).
    fn last_value(&self) -> Option<f32> {
        None
    }
    /// What the opponent chose in the position `b` that `choose` was just asked about (players that learn about
    /// their opponent during a game).
    fn observe(&mut self, _b: &Battle, _side: usize, _opp: Choice) {}
}

/// What can be seen of a side's choice on each slot: `move:<id>` or `switch:<species id>` (None for a pass or
/// Struggle). The adaptive prior's evidence (`SearchPlayer::observe`, the engine's `oppdid`).
pub fn slot_keys(b: &Battle, side: usize, c: &Choice) -> [Option<String>; 2] {
    let d = dex();
    let mut out = [None, None];
    for slot in 0..2 {
        out[slot] = match c.slots[slot] {
            SlotChoice::Move { slot: ms, .. } if ms < 4 => {
                b.mon(Pos::new(side, slot)).map(|m| format!("move:{}", d.mv(m.moves[ms as usize]).id))
            }
            SlotChoice::Switch(i) => Some(format!("switch:{}", d.sp(b.sides[side].mons[i as usize].species).id)),
            _ => None,
        };
    }
    out
}

/// The probabilities of what was seen (`obs`, per slot; None = not seen) under two policies over `choices`, each
/// mixed 4:1 with uniform so that no observation rules a model out. None when nothing was seen or nothing matches.
pub fn obs_likelihoods(
    b: &Battle,
    side: usize,
    choices: &[Choice],
    p1: &[f32],
    p2: &[f32],
    obs: &[Option<String>; 2],
) -> Option<(f32, f32)> {
    if obs.iter().all(|o| o.is_none()) {
        return None;
    }
    let (mut a, mut c, mut m) = (0f32, 0f32, 0usize);
    for (j, ch) in choices.iter().enumerate() {
        let k = slot_keys(b, side, ch);
        if (0..2).all(|s| obs[s].is_none() || obs[s] == k[s]) {
            a += p1[j];
            c += p2[j];
            m += 1;
        }
    }
    if m == 0 {
        return None;
    }
    let u = m as f32 / choices.len() as f32;
    Some((0.8 * a + 0.2 * u, 0.8 * c + 0.2 * u))
}

pub fn random_preview(n: usize, rng: &mut Xoshiro) -> TeamChoice {
    let mut idx: Vec<u8> = (0..n as u8).collect();
    for i in (1..idx.len()).rev() {
        let j = rng.random(i as u32 + 1) as usize;
        idx.swap(i, j);
    }
    while idx.len() < 4 {
        idx.push(idx.len() as u8);
    }
    TeamChoice([idx[0], idx[1], idx[2], idx[3]])
}

pub struct RandomPlayer {
    pub rng: Xoshiro,
}

impl Player for RandomPlayer {
    fn name(&self) -> String {
        "random".into()
    }
    fn choose(&mut self, b: &Battle, side: usize) -> Choice {
        let c = b.legal_choices(side, false);
        c[self.rng.random(c.len() as u32) as usize]
    }
    fn rng(&mut self) -> &mut Xoshiro {
        &mut self.rng
    }
}

/// Picks, for each slot, the attack and target that do the most damage (as a fraction of the target's HP, a KO
/// counting extra); Mega Evolves when it can, never switches unless it must.
pub struct GreedyPlayer {
    pub rng: Xoshiro,
}

pub fn damage_frac(b: &Battle, p: Pos, mid: MoveId, t: Pos) -> f32 {
    if !b.is_active_alive(t) {
        return 0.0;
    }
    let mut c = *b;
    let mut r = FixedRng { f: 0.5 };
    let mut cx = Ctx::new(&mut r);
    let am = ActiveMove::new(mid);
    match c.get_damage(&mut cx, p, t, &am) {
        Some(d) => {
            let hp = b.m(t).hp.max(1) as f32;
            let f = (d.damage as f32 / hp).min(1.0);
            if d.damage as f32 >= hp {
                f + 0.6
            } else {
                f
            }
        }
        None => 0.0,
    }
}

pub fn greedy_slot_score(b: &Battle, p: Pos, o: &SlotChoice) -> f32 {
    let SlotChoice::Move { slot, target, .. } = *o else { return -1.0 };
    if slot == 4 {
        return 0.01;
    }
    let m = b.m(p);
    let mid = m.moves[slot as usize];
    let mv = dex().mv(mid);
    if mv.is_status() {
        return 0.05;
    }
    match mv.target {
        Target::AllAdjacentFoes => b.foes_alive(p).map(|t| damage_frac(b, p, mid, t) * 0.75).sum(),
        Target::AllAdjacent => {
            let foes: f32 = b.foes_alive(p).map(|t| damage_frac(b, p, mid, t) * 0.75).sum();
            let ally = b.ally_alive(p).map_or(0.0, |a| damage_frac(b, p, mid, a) * 0.75);
            foes - 1.2 * ally
        }
        _ => match p.from_loc(target) {
            Some(t) if t.side != p.side => damage_frac(b, p, mid, t),
            _ => -0.5,
        },
    }
}

impl Player for GreedyPlayer {
    fn name(&self) -> String {
        "greedy".into()
    }
    fn team_preview(&mut self, b: &Battle, side: usize) -> TeamChoice {
        super::preview::heuristic_preview(b, side, &mut self.rng)
    }
    fn choose(&mut self, b: &Battle, side: usize) -> Choice {
        if b.request != RequestKind::Move {
            let c = b.legal_choices(side, false);
            return c[self.rng.random(c.len() as u32) as usize];
        }
        let cands = candidates(b, side);
        let mut best = (f32::MIN, 0usize);
        for (i, c) in cands.iter().enumerate() {
            let mut s = 0f32;
            for slot in 0..2 {
                let p = Pos::new(side, slot);
                if b.is_active_alive(p) {
                    s += greedy_slot_score(b, p, &c.slots[slot]);
                }
            }
            s += self.rng.random(1000) as f32 * 1e-6;
            if s > best.0 {
                best = (s, i);
            }
        }
        cands[best.1]
    }
    fn rng(&mut self) -> &mut Xoshiro {
        &mut self.rng
    }
}

/// A team preview as the human preview model predicts (`human::HumanModel::preview_probs`): a draw, or with
/// `greedy` the likeliest. None without the model.
pub fn human_preview_pick(b: &Battle, side: usize, rng: &mut Xoshiro, greedy: bool) -> Option<TeamChoice> {
    let hm = super::human::model()?;
    let opts = super::preview::preview_options(b.sides[side].n as usize);
    let p = hm.preview_probs(b, side, &opts);
    if greedy {
        let i = (0..p.len()).max_by(|&a, &c| p[a].partial_cmp(&p[c]).unwrap())?;
        return Some(opts[i]);
    }
    let mut u = rng.random(1_000_000) as f32 / 1e6;
    for (o, q) in opts.iter().zip(&p) {
        if u < *q {
            return Some(*o);
        }
        u -= q;
    }
    opts.last().copied()
}

/// Plays as the human policy (`human::model()`) predicts a ladder player would: each turn a draw from its
/// probabilities over the legal choices (with `max`, the likeliest). Team preview from the human preview model
/// the same way.
pub struct HumanPlayer {
    pub rng: Xoshiro,
    pub greedy_pick: bool,
    /// The human model without its embedding scores (spec `human:old`).
    pub old: bool,
    /// Salamence's network with this share in every choice (spec `human:net=W@FILE`, `salnet::Mix`).
    pub net: Option<(f32, &'static super::salnet::net::Net)>,
    /// Its probabilities to this power: above 1 plays its likely choices more often.
    pub power: f32,
    /// Sends in the replacement the evaluation likes best (`both` only), not one at random.
    pub send: bool,
}

impl HumanPlayer {
    /// Both sides' play on from a position, by dice of their own (`seed`).
    pub fn pair(seed: u64, net: Option<(f32, &'static super::salnet::net::Net)>) -> [HumanPlayer; 2] {
        [1u64, 2].map(|k| HumanPlayer { rng: Xoshiro::new(seed ^ k << 40), greedy_pick: false, old: false, net: net.filter(|n| n.0 > 0.0), power: 1.0, send: false })
    }

    /// What both choose: as each `choose`s, with one look of the network for the two.
    pub fn both(p: &mut [HumanPlayer; 2], b: &Battle) -> [Choice; 2] {
        if p[0].send && b.request == RequestKind::Switch {
            let c = [0, 1].map(|s| b.legal_choices(s, false));
            let any = [0, 1].map(|s| c[s][p[s].rng.random(c[s].len() as u32) as usize]);
            let seed = Xoshiro::new(p[0].rng.next_u64());
            return [0, 1].map(|s| {
                let worth = |&x: &Choice| {
                    let (mut t, mut dice) = (*b, seed.clone());
                    t.choose(&mut Ctx::new(&mut dice), if s == 0 { [x, any[1]] } else { [any[0], x] });
                    let v = if t.ended { t.winner.map_or(0.5, |w| (w == 0) as u8 as f32) } else { super::eval::evaluate(&t) };
                    if s == 0 { v } else { 1.0 - v }
                };
                if c[s].len() < 2 { return c[s][0] }
                *c[s].iter().map(|x| (x, worth(x))).max_by(|a, b| a.1.total_cmp(&b.1)).unwrap().0
            });
        }
        let Some((w, net)) = p[0].net.filter(|_| b.request == RequestKind::Move) else {
            return [p[0].choose(b, 0), p[1].choose(b, 1)];
        };
        let c = [0, 1].map(|s| b.legal_choices(s, false));
        let q = super::salnet::policies(net, b, [0, 1].map(|s| if c[s].len() < 2 { &[][..] } else { &c[s][..] }));
        [0, 1].map(|s| p[s].draw(b, s, &c[s], Some((w, &q[s]))))
    }

    fn draw(&mut self, b: &Battle, side: usize, c: &[Choice], net: Option<(f32, &[f32])>) -> Choice {
        if b.request != RequestKind::Move || c.len() < 2 {
            return c[self.rng.random(c.len() as u32) as usize];
        }
        let hm = super::human::model().expect("data/human_policy.json");
        super::human::EMB_OFF.with(|f| f.set(self.old));
        let mut q = if net.is_some_and(|n| n.0 >= 1.0) { vec![0.0; c.len()] } else { hm.joint_probs(b, side, c) };
        if let Some((w, p)) = net {
            q.iter_mut().zip(p).for_each(|(q, p)| *q = (1.0 - w) * *q + w * p);
        }
        if self.power != 1.0 {
            q.iter_mut().for_each(|x| *x = x.powf(self.power));
            let z: f32 = q.iter().sum();
            q.iter_mut().for_each(|x| *x /= z);
        }
        if self.greedy_pick {
            let i = (0..q.len()).max_by(|&a, &b| q[a].partial_cmp(&q[b]).unwrap()).unwrap();
            return c[i];
        }
        let mut r = self.rng.random(1 << 24) as f32 / (1 << 24) as f32;
        for (i, &x) in q.iter().enumerate() {
            if r < x {
                return c[i];
            }
            r -= x;
        }
        c[c.len() - 1]
    }
}

impl Player for HumanPlayer {
    fn name(&self) -> String {
        "human".into()
    }
    fn team_preview(&mut self, b: &Battle, side: usize) -> TeamChoice {
        let g = self.greedy_pick;
        human_preview_pick(b, side, &mut self.rng, g).unwrap_or_else(|| super::preview::heuristic_preview(b, side, &mut self.rng))
    }
    fn choose(&mut self, b: &Battle, side: usize) -> Choice {
        let c = b.legal_choices(side, false);
        let p = self.net.filter(|_| b.request == RequestKind::Move && c.len() > 1).map(|(w, net)| {
            let [x, y] = super::salnet::policies(net, b, if side == 0 { [&c, &[]] } else { [&[], &c] });
            (w, if side == 0 { x } else { y })
        });
        self.draw(b, side, &c, p.as_ref().map(|(w, q)| (*w, &q[..])))
    }
    fn rng(&mut self) -> &mut Xoshiro {
        &mut self.rng
    }
}

/// Greedy play with a random team preview (to measure the preview heuristic).
pub struct GreedyRandomPreview(pub GreedyPlayer);

impl Player for GreedyRandomPreview {
    fn name(&self) -> String {
        "greedyrp".into()
    }
    fn choose(&mut self, b: &Battle, side: usize) -> Choice {
        self.0.choose(b, side)
    }
    fn rng(&mut self) -> &mut Xoshiro {
        &mut self.0.rng
    }
}

/// A one-turn matrix game over reduced candidates (top attacks, status moves, one switch), one sample per pair:
/// fast enough for team building, and it uses Protect, Tailwind, Fake Out and friends when the evaluation says so.
pub struct QuickPlayer {
    pub rng: Xoshiro,
    pub samples: u32,
}

/// `side`'s value of the turn by the quick player's matrix game (reduced candidates, `samples` simulations a pair):
/// a turn-1 look that knows Tailwind, Trick Room, Fake Out and Protect, for a hundredth of a search's time. Only the
/// pairs the solution needs are simulated (`nash::solve_lazy`).
///
/// With `habit` = (weight, their probability of each choice, in `reduced_candidates`' order), the opponent plays that
/// with that probability and its best otherwise (as in the turn search), and the value is what we make of it.
pub fn quick_value_with(b: &Battle, side: usize, samples: u32, rng: &mut Xoshiro, habit: Option<(f32, &[f32])>) -> f32 {
    let mine = super::reduced_candidates(b, side);
    let theirs = super::reduced_candidates(b, 1 - side);
    let seed = rng.next_u64();
    let cols = theirs.len();
    let mut seen = vec![f32::NAN; mine.len() * cols];
    let mut pay = |i: usize, j: usize| {
        let x = &mut seen[i * cols + j];
        if x.is_nan() {
            *x = super::value_pair(b, side, mine[i], theirs[j], samples, seed ^ ((i * cols + j) as u64 + 1).wrapping_mul(0x9E37_79B9_7F4A_7C15));
        }
        *x
    };
    // their likely choices; the ones under 3% aren't worth a simulation for each of our choices
    let likely: Vec<(usize, f32)> = habit.iter().flat_map(|h| h.1.iter().copied().enumerate()).filter(|x| x.1 >= 0.03).collect();
    let z: f32 = likely.iter().map(|x| x.1).sum();
    let w = if z > 0.0 { habit.map_or(0.0, |h| h.0) } else { 0.0 };
    let mut base = vec![f32::NAN; mine.len()];
    super::nash::solve_lazy(mine.len(), cols, 300, 0.005, |i, j| {
        if w <= 0.0 {
            return pay(i, j);
        }
        if base[i].is_nan() {
            base[i] = likely.iter().map(|&(k, q)| q / z * pay(i, k)).sum();
        }
        w * base[i] + (1.0 - w) * pay(i, j)
    })
    .0
}

pub fn quick_value(b: &Battle, side: usize, samples: u32, rng: &mut Xoshiro) -> f32 {
    quick_value_with(b, side, samples, rng, None)
}

impl Player for QuickPlayer {
    fn name(&self) -> String {
        format!("quick{}", self.samples)
    }
    fn choose(&mut self, b: &Battle, side: usize) -> Choice {
        if b.request != RequestKind::Move {
            return super::replacement_for(b, side, &mut self.rng);
        }
        let mine = super::reduced_candidates(b, side);
        let theirs = super::reduced_candidates(b, 1 - side);
        if mine.len() == 1 {
            return mine[0];
        }
        let (r, c) = (mine.len(), theirs.len());
        let mut m = vec![0f32; r * c];
        for i in 0..r {
            for j in 0..c {
                let mut v = 0f32;
                for _ in 0..self.samples {
                    let (a, bb) = if side == 0 { (mine[i], theirs[j]) } else { (theirs[j], mine[i]) };
                    let mut t = *b;
                    let mut cx = Ctx::new(&mut self.rng);
                    super::advance(&mut t, &mut cx, [a, bb]);
                    v += super::eval::evaluate(&t);
                }
                v /= self.samples as f32;
                m[i * c + j] = if side == 0 { v } else { 1.0 - v };
            }
        }
        let sol = super::nash::solve(&m, r, c, 300);
        let res = SearchResult {
            choices: mine,
            policy: sol.row,
            value: sol.value,
            eq_value: sol.value,
            opp_choices: theirs,
            opp_policy: sol.col,
            opp_eq: vec![],
            opp_human: vec![],
            row_values: vec![],
            row_worst: vec![],
            sims: (r * c) as u64,
            ms: 0,
        };
        res.pick(&mut self.rng)
    }
    fn team_preview(&mut self, b: &Battle, side: usize) -> TeamChoice {
        super::preview::heuristic_preview(b, side, &mut self.rng)
    }
    fn rng(&mut self) -> &mut Xoshiro {
        &mut self.rng
    }
}

/// Dragonite's greedy style in miniature (spec `lite[:W[:SAMPLES]]`), for the many games of a spread search: one turn ahead, our
/// choices (`reduced_candidates`) against what the human model expects of them (weight W, default 0.9, their choices of 3%
/// or more, six at most) and against the worst of those (the rest); only the best eight against their likeliest
/// choice meet the others. Each pair is simulated SAMPLES times (default 1) and valued by the evaluation.
pub struct LitePlayer {
    pub rng: Xoshiro,
    pub human: f32,
    pub samples: u32,
}

impl Player for LitePlayer {
    fn name(&self) -> String {
        format!("lite{}", self.samples)
    }
    fn team_preview(&mut self, b: &Battle, side: usize) -> TeamChoice {
        human_preview_pick(b, side, &mut self.rng, false).unwrap_or_else(|| super::preview::heuristic_preview(b, side, &mut self.rng))
    }
    fn choose(&mut self, b: &Battle, side: usize) -> Choice {
        if b.request != RequestKind::Move {
            return super::replacement_for(b, side, &mut self.rng);
        }
        let mine = super::reduced_candidates(b, side);
        if mine.len() == 1 {
            return mine[0];
        }
        let theirs = b.legal_choices(1 - side, false);
        let q = super::human::model().expect("data/human_policy.json").joint_probs(b, 1 - side, &theirs);
        let mut likely: Vec<(usize, f32)> = q.iter().copied().enumerate().filter(|x| x.1 >= 0.03).collect();
        likely.sort_by(|a, b| b.1.total_cmp(&a.1));
        likely.truncate(6);
        if likely.is_empty() {
            likely.push(((0..q.len()).max_by(|&a, &b| q[a].total_cmp(&q[b])).unwrap_or(0), 1.0));
        }
        let seed = self.rng.next_u64();
        // the same dice for each of our choices against one of theirs
        let pay = |i: usize, j: usize| super::value_pair(b, side, mine[i], theirs[j], self.samples, seed ^ (j as u64 + 1).wrapping_mul(0x9E37_79B9_7F4A_7C15));
        // everything against their likeliest choice, then the best against the others too
        let mut first: Vec<(f32, usize)> = (0..mine.len()).map(|i| (pay(i, likely[0].0), i)).collect();
        first.sort_by(|a, b| b.0.total_cmp(&a.0));
        let z: f32 = likely.iter().map(|x| x.1).sum();
        let mut best = (f32::MIN, first[0].1);
        for &(v0, i) in first.iter().take(8) {
            let (mut mean, mut worst) = (likely[0].1 / z * v0, v0);
            for &(j, p) in &likely[1..] {
                let v = pay(i, j);
                mean += p / z * v;
                worst = worst.min(v);
            }
            let v = self.human * mean + (1.0 - self.human) * worst;
            if v > best.0 {
                best = (v, i);
            }
        }
        mine[best.1]
    }
    fn rng(&mut self) -> &mut Xoshiro {
        &mut self.rng
    }
}

pub struct SearchPlayer {
    /// Use the hand-made evaluation even when learned weights are loaded.
    pub heuristic: bool,
    /// Its own evaluation model (spec `m=PATH`).
    pub model: Option<&'static super::eval::Learned>,
    pub params: SearchParams,
    pub rng: Xoshiro,
    pub last: Option<SearchResult>,
    /// Play the most likely choice instead of sampling the mixed strategy.
    pub greedy_pick: bool,
    /// Team preview by the playout matrix game for this many ms (spec `p=MS`); 0: the matchup heuristic.
    pub preview_ms: u64,
    /// Turns a preview playout runs before the evaluation (spec `ph=N`, default 3).
    pub preview_horizon: u16,
    /// Choices below this share are left out of the draw (spec `cut=X`, default 0.03).
    pub cut: f32,
    /// Bring and lead as the human players do: a draw from the human preview model (spec `pv=h`).
    pub human_preview: bool,
    /// The preview search reads the human preview network, not only its per-species rates (spec `pn=1`).
    pub preview_net: bool,
    /// Adapt the human prior to the opponent (spec `ad[=P]`): the prior's weight is `hp` times the belief that this
    /// opponent plays like the human games rather than the equilibrium, which starts at P (default 0.8) and is
    /// updated each turn by how likely its choice was under each (`observe`).
    pub adapt: Option<f32>,
    /// The human model without its embedding scores (spec `he=0`).
    pub human_old: bool,
    /// That belief, as log odds.
    pub human_log_odds: f32,
    pub base_human: f32,
    /// Play style (spec `st=NAME`, `search::style`): how the choice is taken from the search.
    pub style: Option<super::style::Style>,
    /// Bonus for our rows with a stalling move (spec `sb=X`, `search::STALL_BONUS`).
    pub stall: Option<f32>,
    /// Weight of the human policy as a prior in the lookahead tree's nodes (spec `tp=X`, `search::TREE_PRIOR`).
    pub tree_prior: Option<f32>,
    /// The tree to the battle's end in endgames of this many Pokémon or fewer (spec `te=N`, `search::TREE_END`).
    pub tree_end: Option<u8>,
    /// The lookahead's next-turn games solved with only the pairs they need (spec `lz=0|1`, `search::LAZY`).
    pub lazy: Option<bool>,
    /// Team preview's turn-1 look (spec `t1=W[/SHARE]`, `preview::PREVIEW_T1`).
    pub preview_t1: Option<(f32, f32)>,
    /// Team preview by racing our plans (spec `rc=TURNS[/PLAYER[/LOOK]]`, `preview::PREVIEW_RACE`).
    pub preview_race: Option<super::preview::Race>,
    /// The race's second human model (spec `rh=PATH`, `preview::RACE_HUMAN2`).
    pub race_human2: Option<&'static super::human::HumanModel>,
    /// The network's look in that race (spec `lk=W/FILE`, `preview::PREVIEW_LOOK`).
    pub preview_look: Option<super::preview::Look>,
    /// Salamence's network in what the search expects of people (spec `pm=REPLY,PLAY[,PREVIEW]@FILE`, `salnet::Mix`).
    pub policy_mix: Option<super::salnet::Mix>,
    /// The move race (spec `mr=TURNS[/SHARE[/WEIGHT[/KEEP]]]`, `search::MOVE_RACE`).
    pub move_race: Option<super::MoveRace>,
    /// The second look at the other side's reply (spec `rp=PATH`, `search::reply`).
    pub reply: Option<&'static super::reply::Reply>,
    /// Second Protects in a row in the search (spec `ag=N`, `search::AGAIN`).
    pub again: Option<u8>,
    /// Its own human model (spec `hm=PATH`, `human::MODEL_OVERRIDE`).
    pub human_model: Option<&'static super::human::HumanModel>,
}

impl Player for SearchPlayer {
    fn name(&self) -> String {
        format!("search{}ms/d{}", self.params.time_ms, self.params.deep)
    }
    fn team_preview(&mut self, b: &Battle, side: usize) -> TeamChoice {
        if self.human_preview {
            if let Some(t) = human_preview_pick(b, side, &mut self.rng, false) {
                return t;
            }
        }
        if self.preview_ms > 0 {
            super::human::PREVIEW_NET_IN_SEARCH.with(|f| f.set(self.preview_net));
            super::preview::PREVIEW_T1.with(|c| c.set(self.preview_t1));
            super::preview::PREVIEW_RACE.with(|c| c.set(self.preview_race));
            super::preview::RACE_HUMAN2.with(|c| c.set(self.race_human2));
            super::preview::PREVIEW_LOOK.with(|c| c.set(self.preview_look));
            super::salnet::MIX.with(|c| c.set(self.policy_mix));
            super::human::MODEL_OVERRIDE.with(|c| c.set(self.human_model));
            super::eval::MODEL.with(|m| m.set(self.model));
            let r = super::preview::preview_search(b, side, self.preview_ms, 1, self.rng.next_u64(), self.preview_horizon, self.params.human);
            super::eval::MODEL.with(|m| m.set(None));
            super::human::PREVIEW_NET_IN_SEARCH.with(|f| f.set(false));
            super::preview::PREVIEW_T1.with(|c| c.set(None));
            super::preview::PREVIEW_RACE.with(|c| c.set(None));
            super::preview::RACE_HUMAN2.with(|c| c.set(None));
            super::preview::PREVIEW_LOOK.with(|c| c.set(None));
            super::salnet::MIX.with(|c| c.set(None));
            super::human::MODEL_OVERRIDE.with(|c| c.set(None));
            return r.pick(&mut self.rng);
        }
        super::preview::heuristic_preview(b, side, &mut self.rng)
    }
    fn choose(&mut self, b: &Battle, side: usize) -> Choice {
        let c = b.legal_choices(side, false);
        if c.len() == 1 {
            self.last = None;
            return c[0];
        }
        self.params.seed = self.rng.next_u64();
        if self.adapt.is_some() {
            self.params.human = self.base_human / (1.0 + (-self.human_log_odds).exp());
        }
        super::eval::FORCE_HEURISTIC.with(|f| f.set(self.heuristic));
        super::human::EMB_OFF.with(|f| f.set(self.human_old));
        super::eval::MODEL.with(|m| m.set(self.model));
        super::STALL_BONUS.with(|c| c.set(self.stall));
        super::LAZY.with(|c| c.set(self.lazy));
        super::TREE_PRIOR.with(|c| c.set(self.tree_prior));
        super::TREE_END.with(|c| c.set(self.tree_end));
        super::human::MODEL_OVERRIDE.with(|c| c.set(self.human_model));
        super::MOVE_RACE.with(|c| c.set(self.move_race));
        super::salnet::MIX.with(|c| c.set(self.policy_mix));
        super::reply::MODEL.with(|c| c.set(self.reply));
        super::AGAIN.with(|c| c.set(self.again));
        let r = search(b, side, &self.params);
        super::MOVE_RACE.with(|c| c.set(None));
        super::salnet::MIX.with(|c| c.set(None));
        super::reply::MODEL.with(|c| c.set(None));
        super::AGAIN.with(|c| c.set(None));
        super::human::MODEL_OVERRIDE.with(|c| c.set(None));
        super::STALL_BONUS.with(|c| c.set(None));
        super::LAZY.with(|c| c.set(None));
        super::TREE_PRIOR.with(|c| c.set(None));
        super::TREE_END.with(|c| c.set(None));
        super::eval::FORCE_HEURISTIC.with(|f| f.set(false));
        super::eval::MODEL.with(|m| m.set(None));
        let ch = match self.style {
            Some(st) => super::style::pick(st, b, side, &r, &mut self.rng),
            None if self.greedy_pick => r.best(),
            None => r.pick_cut(&mut self.rng, self.cut),
        };
        self.last = Some(r);
        ch
    }
    fn rng(&mut self) -> &mut Xoshiro {
        &mut self.rng
    }
    fn last_value(&self) -> Option<f32> {
        self.last.as_ref().map(|r| r.value)
    }
    fn observe(&mut self, b: &Battle, side: usize, opp: Choice) {
        if self.adapt.is_none() {
            return;
        }
        let Some(r) = self.last.take() else { return };
        let human = if r.opp_human.len() == r.opp_choices.len() {
            r.opp_human.clone()
        } else {
            match super::human::model() {
                Some(hm) => hm.joint_probs(b, 1 - side, &r.opp_choices),
                None => return,
            }
        };
        if r.opp_eq.len() != r.opp_choices.len() {
            return;
        }
        let (ph, pe) = if std::env::var_os("VGC_ADAPT_JOINT").is_some() {
            let Some(j) = r.opp_choices.iter().position(|c| *c == opp) else { return };
            let n = r.opp_choices.len() as f32;
            (0.8 * human[j] + 0.2 / n, 0.8 * r.opp_eq[j] + 0.2 / n)
        } else {
            // what a client sees: each Pokémon's move or switch, not its target
            let obs = slot_keys(b, 1 - side, &opp);
            match obs_likelihoods(b, 1 - side, &r.opp_choices, &human, &r.opp_eq, &obs) {
                Some(x) => x,
                None => return,
            }
        };
        self.human_log_odds = (self.human_log_odds + (ph / pe).ln()).clamp(-8.0, 8.0);
        if std::env::var_os("VGC_ADAPT_DEBUG").is_some() {
            eprintln!("adapt turn {} ph {:.3} pe {:.3} belief {:.3}", b.turn, ph, pe, 1.0 / (1.0 + (-self.human_log_odds).exp()));
        }
    }
}

/// The engine's exploiter (spec `x:MS:OPP_MS[:hp=X][:max]`): it knows how the engine (`search:OPP_MS:hp=X`, with `max` one
/// that plays its likeliest choice) plays, runs
/// the engine's own search from the opponent's side to get the mix it will draw from (dust under 3% removed, as the
/// engine does), and best-responds to that mix with a search of MS (the matrix game with the opponent's columns
/// fixed to the mix). A measure of how exploitable the engine's turn-by-turn play is.
pub struct ExploitPlayer {
    pub ms: u64,
    pub opp: SearchParams,
    pub rng: Xoshiro,
    /// the engine plays its likeliest choice (`pick=max`, spec `max`): best-respond to that one choice
    pub argmax: bool,
}

impl Player for ExploitPlayer {
    fn name(&self) -> String {
        format!("exploit{}ms/{}ms", self.ms, self.opp.time_ms)
    }
    fn team_preview(&mut self, b: &Battle, side: usize) -> TeamChoice {
        super::preview::heuristic_preview(b, side, &mut self.rng)
    }
    fn choose(&mut self, b: &Battle, side: usize) -> Choice {
        let c = b.legal_choices(side, false);
        if c.len() == 1 {
            return c[0];
        }
        let o = 1 - side;
        let oc = b.legal_choices(o, false);
        let mut prior: Vec<(Choice, f32)> = if oc.len() == 1 {
            vec![(oc[0], 1.0)]
        } else {
            let mut op = self.opp.clone();
            op.seed = self.rng.next_u64();
            let r = search(b, o, &op);
            let tot: f32 = r.policy.iter().filter(|&&q| q >= 0.03).sum();
            if self.argmax {
                vec![(r.best(), 1.0)]
            } else if tot > 0.0 {
                r.choices.iter().zip(&r.policy).filter(|(_, &q)| q >= 0.03).map(|(c, &q)| (*c, q / tot)).collect()
            } else {
                vec![(r.best(), 1.0)]
            }
        };
        prior.retain(|x| x.1 > 0.0);
        let mut p = self.opp.clone();
        p.time_ms = self.ms;
        p.human = 1.0;
        p.seed = self.rng.next_u64();
        OPP_PRIOR.with(|x| *x.borrow_mut() = Some(prior));
        let r = search(b, side, &p);
        OPP_PRIOR.with(|x| *x.borrow_mut() = None);
        r.best()
    }
    fn rng(&mut self) -> &mut Xoshiro {
        &mut self.rng
    }
}

/// SM-MCTS (`mcts::search_mcts`): spec `mcts:MS[:dN][:gX][:f][:max][:cut=X][:sN]`.
pub struct MctsPlayer {
    pub time_ms: u64,
    pub max_iters: u64,
    pub params: super::mcts::MctsParams,
    pub rng: Xoshiro,
    pub greedy_pick: bool,
    pub cut: f32,
    pub last: Option<SearchResult>,
}

impl Player for MctsPlayer {
    fn name(&self) -> String {
        format!("mcts{}ms/d{}", self.time_ms, self.params.depth)
    }
    fn choose(&mut self, b: &Battle, side: usize) -> Choice {
        if b.request != RequestKind::Move {
            return super::replacement_for(b, side, &mut self.rng);
        }
        let c = b.legal_choices(side, false);
        if c.len() == 1 {
            return c[0];
        }
        let r = super::mcts::search_mcts(std::slice::from_ref(b), side, self.time_ms, self.max_iters, self.rng.next_u64(), &self.params);
        let ch = if self.greedy_pick { r.best() } else { r.pick_cut(&mut self.rng, self.cut) };
        self.last = Some(r);
        ch
    }
    fn team_preview(&mut self, b: &Battle, side: usize) -> TeamChoice {
        super::preview::heuristic_preview(b, side, &mut self.rng)
    }
    fn rng(&mut self) -> &mut Xoshiro {
        &mut self.rng
    }
}

/// A player from a spec: `random`, `greedy`, `search:MS[:dF][:max]` (dF: fraction of time on two-turn lookahead,
/// default 0.5; max: play the most likely choice instead of sampling the mix).
pub fn from_spec(spec: &str, seed: u64) -> Box<dyn Player> {
    let rng = Xoshiro::new(seed);
    let parts: Vec<&str> = spec.split(':').collect();
    match parts[0] {
        "random" => Box::new(RandomPlayer { rng }),
        "greedy" => Box::new(GreedyPlayer { rng }),
        "mbp" => Box::new(super::baselines::MaxBasePowerPlayer { rng }),
        "sh" => Box::new(super::baselines::SimpleHeuristicsPlayer { rng }),
        "quick" => Box::new(QuickPlayer { rng, samples: parts.get(1).and_then(|s| s.parse().ok()).unwrap_or(1) }),
        "lite" => Box::new(LitePlayer {
            rng,
            human: parts.get(1).and_then(|s| s.parse().ok()).unwrap_or(0.9),
            samples: parts.get(2).and_then(|s| s.parse().ok()).unwrap_or(1),
        }),
        "human" => Box::new(HumanPlayer { rng, greedy_pick: parts.contains(&"max"), old: parts.contains(&"old"), net: parts.iter().find_map(|p| p.strip_prefix("net=")).map(|p| { let (w, f) = p.split_once('@').expect("net=W@FILE"); (w.parse().unwrap(), super::salnet::load(f).expect("net= file")) }), power: 1.0, send: false }),
        "greedyrp" => Box::new(GreedyRandomPreview(GreedyPlayer { rng })),
        "mcts" => {
            let num = |pre: &str| parts.iter().skip(2).find_map(|p| p.strip_prefix(pre).and_then(|x| x.parse::<f32>().ok()));
            let mut params = super::mcts::MctsParams::default();
            if let Some(d) = num("d") {
                params.depth = d as u8;
            }
            if let Some(g) = num("g") {
                params.gamma = g;
            }
            params.full_below = parts.contains(&"f");
            Box::new(MctsPlayer {
                time_ms: parts.get(1).and_then(|s| s.parse().ok()).unwrap_or(200),
                max_iters: num("s").map(|x| x as u64).unwrap_or(0),
                params,
                rng,
                greedy_pick: parts.contains(&"max"),
                cut: num("cut=").unwrap_or(0.03),
                last: None,
            })
        }
        "search" => {
            let ms = parts.get(1).and_then(|s| s.parse().ok()).unwrap_or(200);
            let deep = parts.iter().find_map(|p| p.strip_prefix('d').and_then(|x| x.parse().ok())).unwrap_or(0.5);
            Box::new(SearchPlayer {
                heuristic: parts.contains(&"h"),
                model: parts.iter().find_map(|p| p.strip_prefix("m=")).map(|p| super::eval::load_model(p).expect("model file")),
                params: SearchParams {
                    time_ms: ms,
                    deep,
                    threads: 1,
                    max_sims: parts.iter().find_map(|p| p.strip_prefix('s').and_then(|x| x.parse().ok())).unwrap_or(0),
                    seed,
                    rollout: parts.iter().find_map(|p| p.strip_prefix("r=").and_then(|x| x.parse().ok())).unwrap_or(0),
                    tree_depth: parts.iter().find_map(|p| p.strip_prefix("t=").and_then(|x| x.parse().ok())).unwrap_or(0),
                    human: parts.iter().find_map(|p| p.strip_prefix("hp=").and_then(|x| x.parse().ok())).unwrap_or(0.0),
                },
                rng,
                last: None,
                greedy_pick: parts.contains(&"max"),
                preview_ms: parts.iter().find_map(|p| p.strip_prefix("p=").and_then(|x| x.parse().ok())).unwrap_or(0),
                cut: parts.iter().find_map(|p| p.strip_prefix("cut=").and_then(|x| x.parse().ok())).unwrap_or(0.03),
                preview_horizon: parts.iter().find_map(|p| p.strip_prefix("ph=").and_then(|x| x.parse().ok())).unwrap_or(3),
                human_preview: parts.contains(&"pv=h"),
                preview_net: parts.contains(&"pn=1"),
                human_old: parts.contains(&"he=0"),
                adapt: parts.iter().find_map(|p| {
                    if *p == "ad" {
                        Some(0.8)
                    } else {
                        p.strip_prefix("ad=").and_then(|x| x.parse().ok())
                    }
                }),
                human_log_odds: {
                    let p0: f32 = parts.iter().find_map(|p| p.strip_prefix("ad=").and_then(|x| x.parse().ok())).unwrap_or(0.8);
                    (p0 / (1.0 - p0)).ln()
                },
                base_human: parts.iter().find_map(|p| p.strip_prefix("hp=").and_then(|x| x.parse().ok())).unwrap_or(0.0),
                style: parts.iter().find_map(|p| p.strip_prefix("st=")).and_then(super::style::Style::parse),
                stall: parts.iter().find_map(|p| p.strip_prefix("sb=").and_then(|x| x.parse().ok())),
                tree_prior: parts.iter().find_map(|p| p.strip_prefix("tp=").and_then(|x| x.parse().ok())),
                tree_end: parts.iter().find_map(|p| p.strip_prefix("te=").and_then(|x| x.parse().ok())),
                lazy: parts.iter().find_map(|p| p.strip_prefix("lz=")).map(|x| x == "1"),
                preview_t1: parts.iter().find_map(|p| p.strip_prefix("t1=")).and_then(super::preview::parse_t1),
                preview_race: parts.iter().find_map(|p| p.strip_prefix("rc=")).and_then(super::preview::parse_race),
                race_human2: parts.iter().find_map(|p| p.strip_prefix("rh=")).map(|p| super::human::load_model(p).expect("rh= file")),
                policy_mix: parts.iter().find_map(|p| p.strip_prefix("pm=")).map(|p| super::salnet::parse_mix(p).expect("pm=REPLY,PLAY[,PREVIEW]@FILE")),
                preview_look: parts.iter().find_map(|p| p.strip_prefix("lk=")).map(|p| super::preview::parse_look(p).expect("lk=W/FILE")),
                reply: parts.iter().find_map(|p| p.strip_prefix("rp=")).map(|p| super::reply::load(p).expect("reply network")),
                again: parts.iter().find_map(|p| p.strip_prefix("ag=").and_then(|x| x.parse().ok())),
                move_race: parts.iter().find_map(|p| p.strip_prefix("mr=")).and_then(super::parse_move_race),
                human_model: parts.iter().find_map(|p| p.strip_prefix("hm=")).map(|p| super::human::load_model(p).expect("human model file")),
            })
        }
        "x" => {
            let ms = parts.get(1).and_then(|s| s.parse().ok()).unwrap_or(40);
            let oms = parts.get(2).and_then(|s| s.parse().ok()).unwrap_or(40);
            let hp = parts.iter().find_map(|p| p.strip_prefix("hp=").and_then(|x| x.parse().ok())).unwrap_or(0.9);
            Box::new(ExploitPlayer {
                ms,
                opp: SearchParams { time_ms: oms, deep: 0.5, threads: 1, max_sims: 0, seed, rollout: 0, tree_depth: 0, human: hp },
                rng,
                argmax: parts.contains(&"max"),
            })
        }
        _ => panic!("unknown player {spec}"),
    }
}
