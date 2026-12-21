//! How well cheap estimates of a team preview pairing (both fours and leads) match the games that follow.
//!
//!   leadcheck TEAMS OPPONENTS [n=200] [games=24] [player=search:30:hp=0.9:max] [threads=4] [seed=1] [lead=A,B] [greedy=64]
//!
//! For `n` random pairings (one team of each file, random fours and leads; with `lead=`, the opponent's lead pair
//! by species id), one JSON line each: the names, `truth` (side 0's score over `games` games played to the end by
//! `player` on both sides), `g3` and `g30` (the preview search's greedy playouts, 3 turns then the evaluation, and
//! to the end), `ev` (the evaluation alone) and, in `est`, each with its time in ms: playouts by the quick and the
//! human player (`q3x8`: 8 of 3 turns), the turn-1 position searched with no human prior (`s100`: 100 ms) and its one-turn matrix
//! game over reduced candidates (`m4`: 4 simulations a pair, `player::quick_value`).
use vgc::dex::dex;
use vgc::rng::{Rng, Xoshiro};
use vgc::search::player::from_spec;
use vgc::search::preview::{playout, preview_options};
use vgc::search::{eval::evaluate, search, SearchParams};
use vgc::sim::Ctx;
use vgc::state::*;
use vgc::team::parse_team_file;

fn main() {
    let a: Vec<String> = std::env::args().skip(1).collect();
    let opt = |k: &str, d: &str| a.iter().find_map(|x| x.strip_prefix(&format!("{k}="))).unwrap_or(d).to_string();
    let num = |k: &str, d: &str| opt(k, d).parse::<usize>().unwrap();
    let (n, games, threads, seed, greedy) = (num("n", "200"), num("games", "24"), num("threads", "4"), num("seed", "1") as u64, num("greedy", "64"));
    let player = opt("player", "search:30:hp=0.9:max");
    let lead = opt("lead", "");
    let load = |p: &str| parse_team_file(&std::fs::read_to_string(p).unwrap()).unwrap().into_iter().filter(|t| t.1.len() == 6).collect::<Vec<_>>();
    let (ta, tb) = (load(&a[0]), load(&a[1]));
    let id = |s: &str| s.to_lowercase().chars().filter(|c| c.is_ascii_alphanumeric()).collect::<String>();
    std::thread::scope(|sc| {
        for ti in 0..threads {
            let (ta, tb, player, lead) = (&ta, &tb, &player, &lead);
            sc.spawn(move || {
                for i in (ti..n).step_by(threads) {
                    let mut r = Xoshiro::new(seed.wrapping_mul(1_000_003) ^ (i as u64 + 1).wrapping_mul(0x9E37_79B9_7F4A_7C15));
                    let (x, y) = (&ta[r.random(ta.len() as u32) as usize], &tb[r.random(tb.len() as u32) as usize]);
                    let b = Battle::new([&x.1, &y.1]);
                    let nm = |t: &[vgc::team::PokemonSet], k: u8| dex().sp(t[k as usize].species).name.to_string();
                    let o = preview_options(6);
                    let mine = o[r.random(o.len() as u32) as usize];
                    let theirs = loop {
                        let t = o[r.random(o.len() as u32) as usize];
                        let l = [id(&nm(&y.1, t.0[0])), id(&nm(&y.1, t.0[1]))];
                        if lead.is_empty() || lead.split(',').all(|w| l.iter().any(|z| z == w)) {
                            break t;
                        }
                    };
                    let picks = [mine, theirs];
                    let g = |r: &mut Xoshiro, h: u16| (0..greedy).map(|_| playout(&b, picks, r, h)).sum::<f32>() / greedy as f32;
                    let (g3, g30) = (g(&mut r, 3), g(&mut r, 30));
                    let mut s = b;
                    s.team_preview(&mut Ctx::new(&mut r), picks);
                    let timed = |f: &mut dyn FnMut() -> f32| {
                        let t = std::time::Instant::now();
                        let v = f();
                        serde_json::json!([v, t.elapsed().as_secs_f64() * 1e3])
                    };
                    let sv = |ms: u64, hp: f32| search(&s, 0, &SearchParams { time_ms: ms, threads: 1, seed: i as u64 + 7, human: hp, ..Default::default() }).value;
                    // playouts by another cheap player, `h` turns and then the evaluation
                    let mut r2 = Xoshiro::new(i as u64 ^ 0x77);
                    let mut pl = |spec: &str, k: usize, h: u16| {
                        let mut tot = 0f32;
                        for z in 0..k as u64 {
                            let mut t = s;
                            let mut cx = Ctx::new(&mut r2);
                            let (mut p, mut q) = (from_spec(spec, z * 31 + i as u64), from_spec(spec, z * 37 + i as u64 + 9));
                            let mut steps = 0;
                            while !t.ended && t.turn <= h && steps < 200 {
                                steps += 1;
                                let (c0, c1) = (p.choose(&t, 0), q.choose(&t, 1));
                                t.choose(&mut cx, [c0, c1]);
                            }
                            tot += evaluate(&t);
                        }
                        tot / k as f32
                    };
                    let mut est = serde_json::json!({});
                    est["q3x1"] = timed(&mut || pl("quick", 1, 3));
                    est["q3x8"] = timed(&mut || pl("quick", 8, 3));
                    est["h3x32"] = timed(&mut || pl("human", 32, 3));
                    est["h30x32"] = timed(&mut || pl("human", 32, 30));
                    est["s5"] = timed(&mut || sv(5, 0.0));
                    est["s100"] = timed(&mut || sv(100, 0.0));
                    est["m1"] = timed(&mut || vgc::search::player::quick_value(&s, 0, 1, &mut Xoshiro::new(i as u64 + 3)));
                    est["m4"] = timed(&mut || vgc::search::player::quick_value(&s, 0, 4, &mut Xoshiro::new(i as u64 + 4)));
                    let mut won = 0.0;
                    for k in 0..games as u64 {
                        let mut t = b;
                        let mut cx = Ctx::new(&mut r);
                        t.team_preview(&mut cx, picks);
                        let (mut p, mut q) = (from_spec(player, i as u64 * 997 + k), from_spec(player, i as u64 * 991 + k + 5000));
                        let mut steps = 0;
                        while !t.ended && steps < 300 {
                            steps += 1;
                            let (c0, c1) = (p.choose(&t, 0), q.choose(&t, 1));
                            p.observe(&t, 0, c1);
                            q.observe(&t, 1, c0);
                            t.choose(&mut cx, [c0, c1]);
                        }
                        won += match t.winner { Some(0) => 1.0, Some(_) => 0.0, None => 0.5 };
                    }
                    let names = |t: &[vgc::team::PokemonSet], c: vgc::sim::choice::TeamChoice| c.0.map(|k| nm(t, k));
                    println!("{}", serde_json::json!({"a": names(&x.1, mine), "b": names(&y.1, theirs), "truth": won / games as f32,
                        "g3": [g3, 0], "g30": [g30, 0], "ev": [evaluate(&s), 0], "est": est}));
                }
            });
        }
    });
}
