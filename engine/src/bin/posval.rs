//! What games played out as people play say about a position, beside the evaluation:
//! `posval IN OUT K THREADS [EVERY|GAMES] [SEED]`.
//! IN: `tools/logs` records (a state and the game's winner; `-` for stdin), of which every EVERY-th is taken, or
//! `teams:FILE[,FILE]`, for the positions of GAMES new games between those teams, played by the human model.
//! Writes per position, tab-separated: the game, the turn, side 0's result, the evaluation, and for each length in
//! $POSVAL_TURNS (default `4,99` turns) the mean over K games of the evaluation (or the result) after that many turns
//! of the human model on both sides. With OUT ending in `.f16` or `.bin`: `vgen` rows (the game's result, the turn, the
//! position), in `OUT.v` the last length's mean of each, which `train_vnet.py --vblend` learns from, in `OUT.g` its game, and in
//! `OUT.m` its matchup estimates (`matchup::estimate`: hits, priority hits, Speeds; 72 f16s).
use std::io::{BufRead, Write};
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::Mutex;
use vgc::rng::{Rng, Xoshiro};
use vgc::search::{eval, player::HumanPlayer, player::Player, vnet};
use vgc::sim::Ctx;
use vgc::state::*;

fn play(b: &Battle, turns: &[u32], seed: u64, sums: &mut [f64]) {
    let mut rng = Xoshiro::new(seed);
    let mut t = *b;
    let mut p = [1u64, 2].map(|k| HumanPlayer { rng: Xoshiro::new(seed ^ k << 40), greedy_pick: false, old: false, net: None, power: 1.0, send: false });
    let (mut n, mut at) = (0, 0);
    while at < turns.len() {
        let over = t.ended;
        if over || n >= turns[at] {
            sums[at] += eval::evaluate(&t) as f64;
            at += 1;
            continue;
        }
        let c = [p[0].choose(&t, 0), p[1].choose(&t, 1)];
        t.choose(&mut Ctx::new(&mut rng), c);
        if t.request == RequestKind::Move || t.ended {
            n += 1;
        }
    }
}

/// One game by the human model: its positions, and side 0's result.
fn game(teams: &[(String, Vec<vgc::team::PokemonSet>)], seed: u64) -> Option<(Vec<Battle>, f32)> {
    let mut r = Xoshiro::new(seed);
    let t = [0, 1].map(|_| r.random(teams.len() as u32) as usize);
    let mut p = [0, 1].map(|_| HumanPlayer { rng: Xoshiro::new(r.next_u64()), greedy_pick: false, old: false, net: None, power: 1.0, send: false });
    let mut b = Battle::new([&teams[t[0]].1, &teams[t[1]].1]);
    let picks = [p[0].team_preview(&b, 0), p[1].team_preview(&b, 1)];
    b.team_preview(&mut Ctx::new(&mut r), picks);
    let mut at = vec![];
    for _ in 0..200 {
        if b.ended {
            break;
        }
        if b.request == RequestKind::Move {
            at.push(b);
        }
        let c = [p[0].choose(&b, 0), p[1].choose(&b, 1)];
        b.choose(&mut Ctx::new(&mut r), c);
    }
    b.ended.then(|| (at, match b.winner { Some(0) => 1.0, Some(_) => 0.0, None => 0.5 }))
}

fn main() {
    let a: Vec<String> = std::env::args().collect();
    let (k, threads): (u64, usize) = (a[3].parse().unwrap(), a[4].parse().unwrap());
    let every: usize = a.get(5).and_then(|s| s.parse().ok()).unwrap_or(1);
    let seed: u64 = a.get(6).and_then(|s| s.parse().ok()).unwrap_or(1);
    let turns: Vec<u32> = std::env::var("POSVAL_TURNS").unwrap_or("4,99".into()).split(',').map(|x| x.parse().unwrap()).collect();
    let teams: Option<Vec<_>> = a[1].strip_prefix("teams:").map(|fs| {
        let mut t: Vec<_> = fs.split(',').flat_map(|f| vgc::team::parse_team_file(&std::fs::read_to_string(f).unwrap()).unwrap()).collect();
        t.retain(|t| t.1.len() >= 4);
        t
    });
    let lines: Mutex<Box<dyn Iterator<Item = String> + Send>> = Mutex::new(match (&teams, a[1].as_str()) {
        (Some(_), _) => Box::new(std::iter::empty()),
        (_, "-") => Box::new(std::io::BufReader::new(std::io::stdin()).lines().map(|l| l.unwrap()).step_by(every)),
        (_, f) => Box::new(std::io::BufReader::new(std::fs::File::open(f).unwrap()).lines().map(|l| l.unwrap()).step_by(every)),
    });
    let half = a[2].ends_with(".f16");
    let rows = half || a[2].ends_with(".bin");
    let file = |p: &str| std::io::BufWriter::new(std::fs::File::create(p).unwrap());
    let out = Mutex::new((file(&a[2]), rows.then(|| [".v", ".g", ".m"].map(|e| file(&format!("{}{e}", a[2]))))));
    let (next, done) = (AtomicUsize::new(0), AtomicUsize::new(0));
    let one = |b: &Battle, g: &str, turn: i64, y: f32, s: u64| {
        if b.ended || b.request != RequestKind::Move || (0..2).any(|s| !(0..2).any(|k| b.is_active_alive(Pos::new(s, k)))) {
            return;
        }
        let mut m = vec![0f64; turns.len()];
        for j in 0..k {
            play(b, &turns, s << 20 | j | 7 << 50, &mut m);
        }
        m.iter_mut().for_each(|x| *x /= k as f64);
        done.fetch_add(1, Ordering::Relaxed);
        if rows {
            let mut x = [0f32; vnet::XROW];
            vnet::encode_full(b, vnet::Enc::V2, &mut x);
            let mut r = vnet::row_bytes(&[y, turn as f32], half);
            r.extend(vnet::row_bytes(&x, half));
            let e = vgc::search::matchup::estimate(b);
            let mut mu: Vec<f32> = vec![];
            [&e.hit, &e.prio].iter().for_each(|h| mu.extend(h.iter().flatten().flatten()));
            mu.extend(e.speed.iter().flatten().map(|v| v / 200.0));
            let mu = vnet::row_bytes(&mu, true);
            let mut o = out.lock().unwrap();
            o.0.write_all(&r).unwrap();
            let e = o.1.as_mut().unwrap();
            e[0].write_all(&(*m.last().unwrap() as f32).to_le_bytes()).unwrap();
            writeln!(e[1], "{g}").unwrap();
            e[2].write_all(&mu).unwrap();
        } else {
            let m: Vec<String> = m.iter().map(|x| format!("{x:.4}")).collect();
            writeln!(out.lock().unwrap().0, "{g}\t{turn}\t{y}\t{:.4}\t{}", eval::evaluate(b), m.join("\t")).unwrap();
        }
    };
    std::thread::scope(|s| {
        for _ in 0..threads {
            s.spawn(|| loop {
                if let Some(t) = &teams {
                    let i = next.fetch_add(1, Ordering::Relaxed);
                    if i >= every {
                        break;
                    }
                    let id = seed << 32 | i as u64;
                    if let Some((at, y)) = game(t, id) {
                        at.iter().for_each(|b| one(b, &i.to_string(), b.turn as i64, y, id << 6 | b.turn as u64 & 63));
                    }
                    continue;
                }
                let l = lines.lock().unwrap().next();
                let Some(l) = l else { break };
                let i = next.fetch_add(1, Ordering::Relaxed);
                let Ok(v) = serde_json::from_str::<serde_json::Value>(&l) else { continue };
                let Ok(p) = vgc::position::from_json(&v["state"]) else { continue };
                let y = (v["winner"].as_i64() == Some(0)) as u8 as f32;
                one(&p.battle, v["g"].as_str().unwrap_or(""), v["turn"].as_i64().unwrap_or(0), y, i as u64);
            });
        }
    });
    eprintln!("{} positions", done.load(Ordering::Relaxed));
}
