//! What the network makes of ladder opponents' choices at team preview: `pick NET THREADS OUT TEAMS...`, TEAMS as pastes with what they led and
//! brought. For each game OUT gets, as f32: game, the opponent's six species, our six, their two leads and two in the back (-1 unknown), then for
//! each of their 90 options its weight in the solved game, and its win chance against our solved mix and against a plan of ours at random.
//! `pick NET THREADS OUT habit=FILE TEAMS...` tells instead what expecting such habits is worth: a line per game with the network's win chance for
//! our pick against what they did, at each lean (0, 0.3, 0.5, 0.7, 0.9), then the same against their best answer to that pick's game.
//! `pick NET THREADS OUT odds=FILE,FILE... TEAMS...`: the same for ways to expect them made elsewhere, each FILE with 92 f32 a game (game, how far to
//! lean on it, how likely each of their 90 options is); first the plain game, then a column a file.
use salamence::{habit::Habit, net::*, preview::*, search::*};
use std::{io::Write, sync::{atomic::{AtomicUsize, Ordering}, Mutex}};
use vgc::{state::*, team::parse_paste};
fn main() {
    let a: Vec<String> = std::env::args().collect(); if a[1] == "names" { for x in &vgc::dex::dex().species { println!("{}", x.id) } return; } let net = salamence::player::net(&a[1]);
    let habit = a[4].strip_prefix("habit=").map(|f| Habit::load(f).unwrap()); let odds: Vec<std::collections::HashMap<i64, Vec<f32>>> = a[4].strip_prefix("odds=").map_or(vec![], |l| l.split(',').map(|f| { let d: Vec<f32> = std::fs::read(f).unwrap().chunks(4).map(|c| f32::from_le_bytes(c.try_into().unwrap())).collect(); d.chunks(92).map(|c| (c[0] as i64, c[1..].to_vec())).collect() }).collect());
    let from = 4 + (habit.is_some() || !odds.is_empty()) as usize;
    let l: Vec<serde_json::Value> = a[from..].iter().flat_map(|f| std::fs::read_to_string(f).unwrap().lines().map(|x| serde_json::from_str(x).unwrap()).collect::<Vec<_>>()).collect();
    let next = AtomicUsize::new(0); let out = Mutex::new((std::io::BufWriter::new(std::fs::File::create(&a[3]).unwrap()), 0));
    std::thread::scope(|s| for _ in 0..a[2].parse().unwrap() { s.spawn(|| { let mut st = Store::new(); loop {
        let i = next.fetch_add(1, Ordering::SeqCst); if i >= l.len() { break; } let v = &l[i];
        let (Ok(x), Ok(y)) = (parse_paste(v["a"].as_str().unwrap()), parse_paste(v["b"].as_str().unwrap())) else { continue }; if x.len() != 6 || y.len() != 6 { continue; }
        let b = Battle::new([&x, &y]); if st.full() { st = Store::new() }
        let o = options(6); let k = o.len(); let mut g = Game::new([k, k]);
        for i in 0..k { let row: Vec<Battle> = (0..k).map(|j| start(&b, [o[i], o[j]], 7)).collect(); for (j, v) in net.values(&row.iter().collect::<Vec<_>>(), &mut st).into_iter().enumerate() { g.m[i * k + j] = v } }
        solve(&mut g, 400);
        let ix = |v: &serde_json::Value| -> Vec<f32> { v.as_array().unwrap().iter().map(|x| x.as_i64().unwrap() as f32).collect() };
        if habit.is_some() || !odds.is_empty() {
            let four = ix(&v["four"]); let sum = |w: &dyn Fn(usize) -> f32, j: usize| (0..k).map(|i| w(i) * g.m[i * k + j]).sum::<f32>();
            // how far to lean on what
            let ways: Vec<(f32, Vec<f32>)> = match &habit {
                Some(h) => {
                    let vs = [(0..k).map(|j| 1.0 - sum(&|i| g.mix[0][i], j)).collect::<Vec<_>>(), (0..k).map(|j| 1.0 - sum(&|_| 1.0 / k as f32, j)).collect()];
                    let q = h.odds(&b, 1, &o, &g.mix[1], [&vs[0], &vs[1]]); [0.0f32, 0.3, 0.5, 0.7, 0.9].iter().map(|l| (*l, q.clone())).collect()
                }
                None => { let Some(l) = odds.iter().map(|f| f.get(&v["g"].as_i64().unwrap()).map(|r| (r[0], r[1..].to_vec()))).collect::<Option<Vec<_>>>() else { continue }; let mut w = vec![(0.0, l[0].1.clone())]; w.extend(l); w }
            };
            // the options that fit what was seen, by how likely they are by all ways together
            let fit: Vec<f32> = o.iter().enumerate().map(|(j, c)| { let c = c.0.map(|x| x as f32); (c[..2].contains(&four[0]) && c[..2].contains(&four[1]) && four[2..].iter().all(|x| *x < 0.0 || c[2..].contains(x))) as u8 as f32 * (ways.iter().map(|w| w.1[j]).sum::<f32>() + 1e-6) }).collect();
            let t: f32 = fit.iter().sum(); let (mut met, mut worst) = (vec![], vec![]);
            for (lean, q) in &ways {
                let mut z = Game::new([k, k]);
                for i in 0..k { let u: f32 = (0..k).map(|j| q[j] * g.m[i * k + j]).sum(); for j in 0..k { z.m[i * k + j] = (1.0 - lean) * g.m[i * k + j] + lean * u } }
                solve(&mut z, 600); let i = (0..k).max_by(|&x, &y| z.mix[0][x].total_cmp(&z.mix[0][y])).unwrap();
                met.push((0..k).map(|j| fit[j] * g.m[i * k + j]).sum::<f32>() / t); worst.push((0..k).map(|j| sum(&|i| z.mix[0][i], j)).fold(1.0, f32::min));
            }
            let mut w = out.lock().unwrap(); writeln!(w.0, "{} {}", v["g"], met.iter().chain(&worst).map(|x| format!("{x:.4}")).collect::<Vec<_>>().join(" ")).unwrap(); w.1 += 1; continue;
        }
        let mut r: Vec<f32> = vec![v["g"].as_i64().unwrap() as f32]; for t in [1, 0] { for m in 0..6 { r.push(b.sides[t].mons[m].species as f32) } }
        let mut f = ix(&v["four"]); f.resize(4, -1.0); r.extend(f);
        for j in 0..k { r.push(g.mix[1][j]) } for j in 0..k { r.push(1.0 - (0..k).map(|i| g.mix[0][i] * g.m[i * k + j]).sum::<f32>()) } for j in 0..k { r.push(1.0 - (0..k).map(|i| g.m[i * k + j]).sum::<f32>() / k as f32) }
        let mut w = out.lock().unwrap(); for x in r { w.0.write_all(&x.to_le_bytes()).unwrap() } w.1 += 1;
    } }); });
    let mut w = out.into_inner().unwrap(); w.0.flush().unwrap(); println!("{} games", w.1);
}
