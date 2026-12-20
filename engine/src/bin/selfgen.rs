//! Self-play data for the learned evaluation: `selfgen OUT GAMES THREADS SPEC_A SPEC_B [EPS] [SEED] [TEAMS]`.
//! Writes one CSV line per move request: result for side 0 (1, 0, 0.5), turn, then side 0's features and side 1's.
use std::io::Write;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::Mutex;
use vgc::rng::{Rng, Xoshiro};
use vgc::search::features::side_pair;
use vgc::search::player::from_spec;
use vgc::sim::Ctx;
use vgc::state::*;
use vgc::team::parse_team_file;

fn main() {
    let a: Vec<String> = std::env::args().collect();
    let out = a[1].clone();
    let games: usize = a[2].parse().unwrap();
    let threads: usize = a[3].parse().unwrap();
    let (sa, sb) = (a[4].clone(), a[5].clone());
    let eps: f64 = a.get(6).and_then(|s| s.parse().ok()).unwrap_or(0.1);
    let seed: u64 = a.get(7).and_then(|s| s.parse().ok()).unwrap_or(1);
    let file = a.get(8).cloned().unwrap_or_else(|| "teams/sample/generated.txt".into());
    let teams = parse_team_file(&std::fs::read_to_string(&file).unwrap()).unwrap();
    let w = Mutex::new(std::io::BufWriter::new(std::fs::File::create(&out).unwrap()));
    let next = AtomicUsize::new(0);
    std::thread::scope(|s| {
        for _ in 0..threads {
            s.spawn(|| loop {
                let g = next.fetch_add(1, Ordering::SeqCst);
                if g >= games {
                    break;
                }
                let mut r = Xoshiro::new(seed.wrapping_mul(1_000_003).wrapping_add(g as u64));
                let ta = r.random(teams.len() as u32) as usize;
                let tb = r.random(teams.len() as u32) as usize;
                let mut p = [from_spec(&sa, r.next_u64()), from_spec(&sb, r.next_u64())];
                if g % 2 == 1 {
                    p.swap(0, 1);
                }
                let mut b = Battle::new([&teams[ta].1, &teams[tb].1]);
                let mut rng = Xoshiro::new(r.next_u64());
                let picks = [p[0].team_preview(&b, 0), p[1].team_preview(&b, 1)];
                let mut rows: Vec<(u16, [f32; vgc::search::features::N], [f32; vgc::search::features::N])> = vec![];
                {
                    let mut cx = Ctx::new(&mut rng);
                    b.team_preview(&mut cx, picks);
                }
                let mut steps = 0;
                while !b.ended && steps < 300 {
                    steps += 1;
                    if b.request == RequestKind::Move {
                        let (fa, fc) = side_pair(&b);
                        rows.push((b.turn, fa, fc));
                    }
                    let mut ch = [p[0].choose(&b, 0), p[1].choose(&b, 1)];
                    for s in 0..2 {
                        if (r.random(1_000_000) as f64) < eps * 1e6 {
                            let l = b.legal_choices(s, false);
                            ch[s] = l[r.random(l.len() as u32) as usize];
                        }
                    }
                    let mut cx = Ctx::new(&mut rng);
                    b.choose(&mut cx, ch);
                }
                if !b.ended {
                    continue;
                }
                let res = match b.winner {
                    Some(0) => "1",
                    Some(_) => "0",
                    None => "0.5",
                };
                let mut text = String::new();
                for (turn, fa, fc) in rows {
                    text.push_str(res);
                    text.push_str(&format!(",{turn}"));
                    for x in fa.iter().chain(fc.iter()) {
                        text.push_str(&format!(",{x:.4}"));
                    }
                    text.push('\n');
                }
                w.lock().unwrap().write_all(text.as_bytes()).unwrap();
            });
        }
    });
}
