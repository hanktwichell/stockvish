//! Self-play positions for the value network (`search::vnet`):
//! `vgen OUT GAMES THREADS SPEC_A SPEC_B [EPS] [SEED] [TEAMS]`.
//! Writes, per move request, little-endian f32s: the result for side 0 (1, 0, 0.5), the turn, then `vnet::ROW`
//! encoded features. With EPS, each side plays a random legal choice that often. TEAMS: a team file, or several
//! separated by commas.
use std::io::Write;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::Mutex;
use vgc::rng::{Rng, Xoshiro};
use vgc::search::player::from_spec;
use vgc::search::vnet::{encode, ROW};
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
    let files = a.get(8).cloned().unwrap_or_else(|| "teams/sample/generated.txt".into());
    let mut teams = vec![];
    for f in files.split(',') {
        teams.extend(parse_team_file(&std::fs::read_to_string(f).unwrap()).unwrap());
    }
    // a set pool (teams/pool) parses as one-Pokémon teams: only real teams make real games
    let before = teams.len();
    teams.retain(|t| t.1.len() >= 4);
    if teams.len() < before {
        eprintln!("skipped {} teams of fewer than 4 Pokémon", before - teams.len());
    }
    let w = Mutex::new(std::io::BufWriter::new(std::fs::File::create(&out).unwrap()));
    let next = AtomicUsize::new(0);
    let positions = AtomicUsize::new(0);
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
                {
                    let mut cx = Ctx::new(&mut rng);
                    b.team_preview(&mut cx, picks);
                }
                let mut rows: Vec<f32> = vec![];
                let mut steps = 0;
                let mut x = [0f32; ROW];
                while !b.ended && steps < 300 {
                    steps += 1;
                    if b.request == RequestKind::Move {
                        encode(&b, &mut x);
                        rows.push(0.0);
                        rows.push(b.turn as f32);
                        rows.extend_from_slice(&x);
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
                if std::env::var("VGEN_DEBUG").is_ok() {
                    let alive = |s: usize| b.sides[s].mons[..b.sides[s].n as usize].iter().filter(|m| m.alive()).count();
                    eprintln!("game {g}: steps {steps} turn {} ended {} winner {:?} alive {} {} n {} {} req {:?}",
                        b.turn, b.ended, b.winner, alive(0), alive(1), b.sides[0].n, b.sides[1].n, b.request);
                }
                if !b.ended {
                    continue;
                }
                let res = match b.winner {
                    Some(0) => 1.0,
                    Some(_) => 0.0,
                    None => 0.5,
                };
                for row in rows.chunks_mut(ROW + 2) {
                    row[0] = res;
                }
                let bytes: Vec<u8> = rows.iter().flat_map(|v| v.to_le_bytes()).collect();
                positions.fetch_add(rows.len() / (ROW + 2), Ordering::Relaxed);
                w.lock().unwrap().write_all(&bytes).unwrap();
            });
        }
    });
    eprintln!("{games} games, {} positions of {} floats", positions.load(Ordering::Relaxed), ROW + 2);
}
