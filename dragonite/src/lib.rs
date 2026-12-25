//! Stockvish Dragonite 2: `engine/`'s program (its command loop, reading of a battle, team preview, model of how people play, memory of
//! opponents, play styles) with another way of choosing moves: a tree that grows over the choices a policy network thinks likely
//! (`search.rs`), instead of Dragonite 1's full table of one turn with a look ahead.
use salamence::facts::key;
use salamence::net::{Net, Store};
use search::{Params, Search};
use std::cell::RefCell;
use std::sync::OnceLock;
use std::time::{Duration, Instant};
use vgc::search::{SearchParams, SearchResult};
use vgc::sim::choice::Choice;
use vgc::state::*;

pub mod search;

/// The version that plays, with "-candidate" until it has passed its tests (docs/WORKING_TOGETHER.md).
pub const VERSION: &str = "2.0-candidate";

/// The network of positions and policies: `$DRAGONITE_NET`, else Salamence's.
fn net() -> &'static Net {
    static N: OnceLock<Net> = OnceLock::new();
    N.get_or_init(|| {
        let f = std::env::var("DRAGONITE_NET").unwrap_or_else(|_| concat!(env!("CARGO_MANIFEST_DIR"), "/../salamence/nets/salamence.bin").into());
        Net::load(&f).unwrap_or_else(|e| panic!("{f}: {e}"))
    })
}
/// `$DRAGONITE_SET`: the tree's settings, for tests (`key=value:...`).
fn settings() -> Params {
    static P: OnceLock<Params> = OnceLock::new();
    P.get_or_init(|| {
        let mut p = Params::default();
        for (k, v) in std::env::var("DRAGONITE_SET").unwrap_or_default().split(':').filter_map(|x| x.split_once('=')) {
            let f: f32 = v.parse().unwrap_or_else(|_| panic!("{k}={v}"));
            match k {
                "mine" => p.mine = f as usize,
                "theirs" => p.theirs = f as usize,
                "inner" => p.inner = f as usize,
                "explore" => p.explore = f,
                "widen" => p.widen = f,
                "base" => p.base = f as usize,
                "depth" => p.depth = f as usize,
                "steps" => p.steps = f as usize,
                // of the share given to people, how much goes to an engine that expects us to play like one
                "engine" => p.types[1] = f,
                "lean" => p.types[0] = f,
                _ => panic!("unknown setting {k}"),
            }
        }
        p
    })
    .clone()
}

fn same(a: &Battle, b: &Battle) -> bool {
    (0..2).all(|s| {
        let (x, y) = (&a.sides[s], &b.sides[s]);
        x.n == y.n && x.mons[..x.n as usize].iter().zip(&y.mons[..y.n as usize]).all(|(p, q)| key(p) == key(q) && p.status_turns == q.status_turns)
    })
}

/// Chooses among `open` over the guesses at what is hidden (`vgc::serve::MOVER`).
pub fn choose(boards: &[Battle], me: usize, open: &[Choice], p: &SearchParams) -> SearchResult {
    let t0 = Instant::now();
    thread_local! { static S: RefCell<Store> = RefCell::new(Store::new()); }
    let mut worlds: Vec<(f32, Battle)> = vec![];
    for b in boards {
        match worlds.iter_mut().find(|w| same(&w.1, b)) {
            Some(w) => w.0 += 1.0,
            None => worlds.push((1.0, *b)),
        }
    }
    let mut q = settings();
    let share = p.human.clamp(0.0, 1.0);
    let (lean, engine) = (if q.types[0] > 0.0 { q.types[0] } else { 1.0 }, q.types[1]);
    q.types = [share * lean * (1.0 - engine), share * lean * engine, 0.0];
    // a replacement is a small choice: a quarter of the time
    let ms = if boards[0].request == RequestKind::Move { p.time_ms } else { p.time_ms / 4 };
    q.time = Duration::from_millis(ms.saturating_sub(20)).saturating_sub(t0.elapsed()).max(Duration::from_millis(5));
    let f = S.with(|s| Search::new(net(), &mut s.borrow_mut(), q, p.seed).run(&worlds, me, Some(&|c: &Choice| open.contains(c))));
    let theirs = &f.theirs[0];
    let k = theirs.len();
    // the worst of a choice over the replies that count: those of weight, and their three likeliest
    let mut by: Vec<usize> = (0..k).collect();
    by.sort_by(|&a, &b| theirs[b].1.total_cmp(&theirs[a].1));
    let count: Vec<usize> = by.iter().enumerate().filter(|(i, &j)| *i < 3 || theirs[j].1 >= 0.03).map(|x| *x.1).collect();
    let worst = (0..f.mix.len()).map(|i| count.iter().map(|&j| f.game[i * k + j]).fold(1.0, f32::min)).collect();
    let types = f.types.first();
    let of = |t: usize| types.map_or(vec![], |l| l.iter().map(|x| x.1[t]).collect());
    SearchResult {
        choices: f.mix.iter().map(|x| x.0).collect(),
        policy: f.mix.iter().map(|x| x.1).collect(),
        value: f.value,
        opp_choices: theirs.iter().map(|x| x.0).collect(),
        opp_policy: theirs.iter().map(|x| x.1).collect(),
        opp_eq: of(3),
        opp_human: of(0),
        row_values: f.each,
        row_worst: worst,
        eq_value: f.value,
        sims: f.sims,
        ms: t0.elapsed().as_millis() as u64,
    }
}
