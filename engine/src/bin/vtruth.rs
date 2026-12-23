//! How far the evaluation is from the truth: `vtruth OUT POSITIONS K THREADS SPEC TEAMS [SEED]`.
//! Plays games with SPEC on both sides, takes one position (a move request) at random from each, and plays it out
//! K more times from there with SPEC on both sides (new seeds). Writes per position, tab-separated: the turn, the
//! value network's value for side 0, SPEC's own search value for side 0 (its last root value there, if it searched),
//! the mean of the K playouts for side 0, and the first game's result for side 0.
//!
//! The playout mean estimates the position's value under SPEC's play with variance p(1-p)/K, so
//! mean((v - m)^2) - mean(m(1-m)/(K-1)) estimates an evaluation's squared error against that value.
//! `OUT.bin` gets each position as a `vgen` row (the playouts' mean, the turn, the encoded position), so other
//! networks can be scored offline (`tools/train/vtruth_score.py`).
//! `$VTRUTH_EVALS=A,B,...` adds a column per other evaluation (a model file, or `heuristic`), after the first five.
use std::io::Write;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::Mutex;
use vgc::rng::{Rng, Xoshiro};
use vgc::search::player::{from_spec, Player};
use vgc::sim::Ctx;
use vgc::state::*;
use vgc::team::parse_team_file;

fn play_out(b0: &Battle, p: &mut [Box<dyn Player>; 2], rng: &mut Xoshiro) -> f32 {
    let mut b = *b0;
    let mut steps = 0;
    while !b.ended && steps < 300 {
        steps += 1;
        let ch = [p[0].choose(&b, 0), p[1].choose(&b, 1)];
        let mut cx = Ctx::new(rng);
        b.choose(&mut cx, ch);
    }
    match (b.ended, b.winner) {
        (true, Some(0)) => 1.0,
        (true, Some(_)) => 0.0,
        _ => 0.5,
    }
}

fn main() {
    let a: Vec<String> = std::env::args().collect();
    let out = a[1].clone();
    let n: usize = a[2].parse().unwrap();
    let k: usize = a[3].parse().unwrap();
    let threads: usize = a[4].parse().unwrap();
    let spec = a[5].clone();
    let mut teams = vec![];
    for f in a[6].split(',') {
        teams.extend(parse_team_file(&std::fs::read_to_string(f).unwrap()).unwrap());
    }
    teams.retain(|t| t.1.len() >= 4);
    let seed: u64 = a.get(7).and_then(|s| s.parse().ok()).unwrap_or(1);
    let evals: Vec<Option<&'static vgc::search::eval::Learned>> = std::env::var("VTRUTH_EVALS")
        .map(|x| {
            x.split(',')
                .map(|p| if p == "heuristic" { None } else { Some(vgc::search::eval::load_model(p).expect("model file")) })
                .collect()
        })
        .unwrap_or_default();
    let evals = &evals;
    let w = Mutex::new(std::io::BufWriter::new(std::fs::File::create(&out).unwrap()));
    let wb = Mutex::new(std::io::BufWriter::new(std::fs::File::create(format!("{out}.bin")).unwrap()));
    let next = AtomicUsize::new(0);
    std::thread::scope(|s| {
        for _ in 0..threads {
            s.spawn(|| loop {
                let g = next.fetch_add(1, Ordering::SeqCst);
                if g >= n {
                    break;
                }
                let mut r = Xoshiro::new(seed.wrapping_mul(1_000_003).wrapping_add(g as u64));
                let ta = r.random(teams.len() as u32) as usize;
                let tb = r.random(teams.len() as u32) as usize;
                let mut p: [Box<dyn Player>; 2] = [from_spec(&spec, r.next_u64()), from_spec(&spec, r.next_u64())];
                let mut b = Battle::new([&teams[ta].1, &teams[tb].1]);
                let mut rng = Xoshiro::new(r.next_u64());
                let picks = [p[0].team_preview(&b, 0), p[1].team_preview(&b, 1)];
                {
                    let mut cx = Ctx::new(&mut rng);
                    b.team_preview(&mut cx, picks);
                }
                // the first game, keeping each move request and the searches' values there
                let mut snaps: Vec<(Battle, f32)> = vec![];
                let mut steps = 0;
                while !b.ended && steps < 300 {
                    steps += 1;
                    let ch = [p[0].choose(&b, 0), p[1].choose(&b, 1)];
                    if b.request == RequestKind::Move {
                        let sv = match (p[0].last_value(), p[1].last_value()) {
                            (Some(x), Some(y)) => 0.5 * (x + 1.0 - y),
                            (Some(x), None) => x,
                            (None, Some(y)) => 1.0 - y,
                            _ => f32::NAN,
                        };
                        snaps.push((b, sv));
                    }
                    let mut cx = Ctx::new(&mut rng);
                    b.choose(&mut cx, ch);
                }
                if !b.ended || snaps.is_empty() {
                    continue;
                }
                let first = match b.winner {
                    Some(0) => 1.0,
                    Some(_) => 0.0,
                    None => 0.5,
                };
                let (pos, sv) = snaps[r.random(snaps.len() as u32) as usize];
                let v = vgc::search::eval::evaluate(&pos);
                let mut tot = 0.0;
                for _ in 0..k {
                    let mut q: [Box<dyn Player>; 2] = [from_spec(&spec, r.next_u64()), from_spec(&spec, r.next_u64())];
                    let mut rr = Xoshiro::new(r.next_u64());
                    tot += play_out(&pos, &mut q, &mut rr);
                }
                let mut extra = String::new();
                for e in evals {
                    use vgc::search::eval::{FORCE_HEURISTIC, MODEL};
                    match e {
                        Some(m) => MODEL.with(|c| c.set(Some(*m))),
                        None => FORCE_HEURISTIC.with(|f| f.set(true)),
                    }
                    extra += &format!("\t{:.4}", vgc::search::eval::evaluate(&pos));
                    MODEL.with(|c| c.set(None));
                    FORCE_HEURISTIC.with(|f| f.set(false));
                }
                {
                    let mut x = vec![0f32; vgc::search::vnet::XROW + 2];
                    x[0] = tot / k as f32;
                    x[1] = pos.turn as f32;
                    vgc::search::vnet::encode_full(&pos, vgc::search::vnet::Enc::V2, &mut x[2..]);
                    let bytes: Vec<u8> = x.iter().flat_map(|v| v.to_le_bytes()).collect();
                    wb.lock().unwrap().write_all(&bytes).unwrap();
                }
                writeln!(w.lock().unwrap(), "{}\t{v:.4}\t{sv:.4}\t{:.4}\t{first}{extra}", pos.turn, tot / k as f32).unwrap();
            });
        }
    });
}
