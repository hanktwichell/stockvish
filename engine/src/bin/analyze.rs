//! Shows a search on a game's first turn: `analyze TEAM_FILE A B MS [THREADS] [SEED]` (team indices).
use vgc::rng::Xoshiro;
use vgc::search::{search, SearchParams};
use vgc::search::player::random_preview;
use vgc::sim::Ctx;
use vgc::state::*;
use vgc::team::parse_team_file;

fn main() {
    let a: Vec<String> = std::env::args().collect();
    let teams = parse_team_file(&std::fs::read_to_string(&a[1]).unwrap()).unwrap();
    let (ta, tb): (usize, usize) = (a[2].parse().unwrap(), a[3].parse().unwrap());
    let ms: u64 = a[4].parse().unwrap();
    let threads: usize = a.get(5).and_then(|s| s.parse().ok()).unwrap_or(1);
    let seed: u64 = a.get(6).and_then(|s| s.parse().ok()).unwrap_or(1);
    let mut rng = Xoshiro::new(seed);
    let mut b = Battle::new([&teams[ta].1, &teams[tb].1]);
    let picks = [random_preview(b.sides[0].n as usize, &mut rng), random_preview(b.sides[1].n as usize, &mut rng)];
    let mut log = vec![];
    let mut r2 = Xoshiro::new(seed + 1);
    let mut cx = Ctx::with_log(&mut r2, &mut log);
    b.team_preview(&mut cx, picks);
    for l in &log { println!("{l}"); }
    for s in 0..2 {
        for i in 0..b.sides[s].n as usize {
            let m = &b.sides[s].mons[i];
            let d = vgc::dex::dex();
            println!("p{} {} {} {:?} moves {:?}", s + 1, i, d.sp(m.species).name, m.stats,
                m.moves[..m.nmoves as usize].iter().map(|&x| d.mv(x).name.clone()).collect::<Vec<_>>());
        }
    }
    let r = search(&b, 0, &SearchParams { time_ms: ms, deep: 0.5, threads, max_sims: 0, seed, rollout: 0, tree_depth: 0, human: 0.0 });
    println!("{} x {} choices, {} sims in {} ms, value {:.3}", r.choices.len(), r.opp_choices.len(), r.sims, r.ms, r.value);
    let mut idx: Vec<usize> = (0..r.choices.len()).collect();
    idx.sort_by(|&x, &y| r.policy[y].partial_cmp(&r.policy[x]).unwrap());
    for &i in idx.iter().take(8) { println!("  ours {:.3} {}", r.policy[i], b.choice_string(0, &r.choices[i])); }
    let mut idx: Vec<usize> = (0..r.opp_choices.len()).collect();
    idx.sort_by(|&x, &y| r.opp_policy[y].partial_cmp(&r.opp_policy[x]).unwrap());
    for &i in idx.iter().take(8) { println!("  theirs {:.3} {}", r.opp_policy[i], b.choice_string(1, &r.opp_choices[i])); }
}
