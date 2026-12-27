//! `sets EVENTS TEAMS SALNET MGNET OUT SEARCHES LOOKS`: in sets of three, is it worth points at team preview to expect them to lead the same again after they won? EVENTS from `sets_prep.py`; one thread; resumable by team pairing.
//! For each recorded preview of game 2 or 3 "we" are Salamence v1.4 in the seat of the player who sat there, knowing the set so far. The win chances of all 90 x 90 starts: SALNET's, corrected by SEARCHES searches as v1.4 does.
//! On them we choose in five ways, which differ only in what we expect of them:
//! 0 today: v1.4's own forecast (its model of ladder players' picks, moved by the set's earlier games, a lost one counting 0.35) and trust; 1 the rule: after they won, the leads of that game with the chance seen in the OTHER matches, and the same back
//! likewise, the rest as today, trusted 0.9; 2 the dumb rule: after they won exactly the same plan, after they lost never the same leads, 0.9 and today's trust; 3 told their real plan (a ceiling); 4 way 1 also after they lost (a control that should lose).
//! What each choice is worth against the plan they really brought: the mean of LOOKS searches of 100 steps by SALNET, and by Metagross's MGNET.
//! A line: match, set, game, our team, their team, whether they won the last game, the chance ways 0 to 2 gave their real leads and real plan, then for each way its plan's place and what both judges say.
use lab::*;
use salamence::{habit::Habit, net::Store, past::Past, preview::{learn, options, start, KERN}, search::{solve, Game, Search}};
use std::{collections::{BTreeMap, HashMap, HashSet}, io::Write, time::Duration};
use vgc::{rng::{Rng, Xoshiro}, sim::choice::TeamChoice, state::*};

struct Old { l: [u8; 2], f: Vec<u8>, ul: [u8; 2], uf: Vec<u8>, won: f32 }
struct Ev { m: usize, set: String, k: usize, l: [u8; 2], f: Vec<u8>, old: Vec<Old> }
fn pl(x: &str) -> Vec<u8> { x.split('+').map(|y| y.parse().unwrap()).collect() }
fn two(x: &str) -> [u8; 2] { let mut v = pl(x); v.sort(); [v[0], v[1]] }
/// `Past::theirs` of v1.4 (the lab's copy has a fixed `k`).
fn theirs(p: &Past, opts: &[TeamChoice], base: &[f32], k: f32) -> Vec<f32> {
    let same = |c: &TeamChoice, l: &[u8; 2]| c.0[..2].contains(&l[0]) && c.0[..2].contains(&l[1]);
    let led: Vec<f32> = opts.iter().map(|c| p.leads.iter().filter(|(l, _)| same(c, l)).map(|x| x.1).sum()).collect(); let was = |i: u8| (p.brought[i as usize % 6] + 4.0 / 3.0) / (p.n + 2.0);
    let back: Vec<f32> = opts.iter().zip(base).map(|(c, b)| (b + 1e-4) * was(c.0[2]) * was(c.0[3])).collect(); let sum = |x: &[f32], c: &TeamChoice| opts.iter().zip(x).filter(|(o, _)| same(o, &[c.0[0], c.0[1]])).map(|x| x.1).sum::<f32>();
    let mut q: Vec<f32> = opts.iter().enumerate().map(|(j, c)| (led[j] + k * sum(base, c)) / (p.n + k) * back[j] / sum(&back, c)).collect(); let t: f32 = q.iter().sum(); for x in &mut q { *x /= t.max(1e-9) } q
}
fn main() {
    let a: Vec<String> = std::env::args().collect(); let teams = read_teams(&a[2]); let (searches, looks): (usize, usize) = (a[6].parse().unwrap(), a[7].parse().unwrap()); let o = options(6); let k = o.len();
    let mut by: BTreeMap<(usize, usize), Vec<Ev>> = BTreeMap::new();
    for l in std::fs::read_to_string(&a[1]).unwrap().lines() { let w: Vec<&str> = l.split(' ').collect(); let old = w[9..].chunks(5).map(|x| Old { l: two(x[0]), f: pl(x[1]), ul: two(x[2]), uf: pl(x[3]), won: x[4].parse().unwrap() }).collect(); by.entry((w[3].parse().unwrap(), w[4].parse().unwrap())).or_default().push(Ev { m: w[0].parse().unwrap(), set: format!("{}_{}", w[0], w[1]), k: w[2].parse().unwrap(), l: two(w[5]), f: pl(w[6]), old }) }
    let at = |l: &[u8; 2], f: &[u8]| (0..k).find(|&i| { let c = &o[i].0; l.iter().all(|x| c[..2].contains(x)) && f.iter().all(|x| c.contains(x)) }).unwrap(); let same = |i: usize, l: &[u8; 2]| l.iter().all(|x| o[i].0[..2].contains(x));
    // how often they led the same again after a win, and then with the same back, in each match
    let mut c: HashMap<usize, [f32; 3]> = HashMap::new(); for e in by.values().flatten() { let p = e.old.last().unwrap(); if p.won == 1.0 { let z = c.entry(e.m).or_default(); z[0] += 1.0; if p.l == e.l { z[1] += 1.0; if at(&p.l, &p.f) == at(&e.l, &e.f) { z[2] += 1.0 } } } }
    let rate = |m: usize| { let z = c.iter().filter(|x| *x.0 != m).fold([0f32; 3], |s, x| [s[0] + x.1[0], s[1] + x.1[1], s[2] + x.1[2]]); (z[1] / z[0], z[2] / z[1]) }; let mut ms: Vec<usize> = c.keys().copied().collect(); ms.sort(); for m in ms { eprintln!("match {m}: from the others, same leads after a win {:.3}, then the same back {:.3}", rate(m).0, rate(m).1) }
    let old = std::fs::read_to_string(&a[5]).unwrap_or_default(); let done: HashSet<(usize, usize)> = old.lines().filter_map(|l| { let w: Vec<&str> = l.split(' ').collect(); Some((w.get(3)?.parse().ok()?, w.get(4)?.parse().ok()?)) }).collect(); let mut out = std::fs::OpenOptions::new().create(true).append(true).open(&a[5]).unwrap();
    let habit = Habit::load(concat!(env!("CARGO_MANIFEST_DIR"), "/w/mg/salamence/nets/habit.json")).unwrap(); let sal = salamence::player::Sal::new(&format!("sal:{}:learn=1", a[3]), 0); let mut st = Store::new(); let mut mg = metagross::player::Mg::new(&format!("mg:{}:steps=100", a[4]), 0);
    for ((us, foe), evs) in &by {
        if done.contains(&(*us, *foe)) { continue; } let mut r = Xoshiro::new(0x5e75_0000 + (*us * 100 + *foe) as u64); let b = Battle::new([&teams[*us].1, &teams[*foe].1]); st = Store::new();
        let s0 = r.next_u64(); let mut raw = vec![]; for i in &o { let row: Vec<Battle> = o.iter().map(|j| start(&b, [*i, *j], s0)).collect(); raw.extend(sal.net.values(&row.iter().collect::<Vec<_>>(), &mut st)) } st = Store::new();
        let mut g = Game::new([k, k]); g.m = raw.clone(); solve(&mut g, 600);
        let wont = { let x: Vec<f32> = (0..k).map(|q| 1.0 - (0..k).map(|i| g.mix[0][i] * raw[i * k + q]).sum::<f32>()).collect(); let y: Vec<f32> = (0..k).map(|q| 1.0 - (0..k).map(|i| raw[i * k + q]).sum::<f32>() / k as f32).collect(); habit.odds(&b, 1, &o, &g.mix[1], [&x, &y]) };
        // the searches: their plan half of the time from what they played here, else from the forecast or the game; ours a good answer to it
        let real: Vec<usize> = evs.iter().map(|e| at(&e.l, &e.f)).collect(); let mut m = raw.clone(); let (mut n, mut sum) = (vec![0u32; k * k], vec![0f32; k * k]); let mut p = sal.p.clone(); p.steps = 40; p.mine = 12; p.theirs = 12; p.time = Duration::from_secs(9);
        let draw = |w: &[f32], r: &mut Xoshiro| { let mut u = r.next_f64() as f32 * w.iter().sum::<f32>(); for (i, x) in w.iter().enumerate() { u -= x; if u < 0.0 { return i } } w.len() - 1 };
        for t in 0..searches {
            let j = match r.random(4) { 0 | 1 => real[r.random(real.len() as u32) as usize], 2 => draw(&wont, &mut r), _ => draw(&g.mix[1], &mut r) };
            let i = if r.random(3) == 0 { draw(&g.mix[0], &mut r) } else { (0..k).max_by(|&x, &y| { let f = |i: usize| m[i * k + j] - 0.03 * n[i * k + j] as f32; f(x).total_cmp(&f(y)) }).unwrap() };
            let q = start(&b, [o[i], o[j]], r.next_u64()); if q.ended { continue; } sum[i * k + j] += Search::new(sal.net, &mut st, p.clone(), r.next_u64()).run(&[(1.0, q)], 0, None).value; n[i * k + j] += 1;
            if t % 8 == 7 || t + 1 == searches { let c: Vec<_> = (0..k * k).filter(|&q| n[q] > 0).map(|q| (q / k, q % k, n[q] as f64, (sum[q] / n[q] as f32 - raw[q]) as f64)).collect(); m = learn(&[o.clone(), o.clone()], &c, &KERN).iter().zip(&raw).map(|(d, r)| (r + d).clamp(0.0, 1.0)).collect(); if t % 40 == 39 { g = Game::new([k, k]); g.m = m.clone(); solve(&mut g, 300); } }
        }
        let mut seen: HashMap<(usize, usize), [f32; 2]> = HashMap::new(); let mut s = String::new();
        for (e, &rj) in evs.iter().zip(&real) {
            let last = e.old.last().unwrap(); let won = last.won; let (r1, r2) = rate(e.m);
            // the set's memory as the harness makes it: 0.9 a game since, 4 times as our team is the same, 0.35 for a game they lost
            let mut past = Past::default(); for (q, x) in e.old.iter().enumerate() { let w = 0.9f32.powi((e.old.len() - 1 - q) as i32) * 4.0 * if x.won == 0.0 { 0.35 } else { 1.0 }; past.n += w; if let Some(l) = past.leads.iter_mut().find(|l| l.0 == x.l) { l.1 += w } else { past.leads.push((x.l, w)) } for f in &x.f { past.brought[*f as usize] += w } past.own.games.push((x.ul, x.uf.clone(), 1.0 - x.won)) } past.own.hope = 0.3;
            let bonus = past.ours(&o); let ha = theirs(&past, &o, &wont, 6.0); let ta = (past.n / (past.n + 6.0)).min(0.9).max(0.5); let prev = at(&last.l, &last.f);
            let rule = |r1: f32, r2: f32| -> Vec<f32> { let on: f32 = (0..k).filter(|&i| same(i, &last.l)).map(|i| ha[i]).sum(); let rest = on - ha[prev]; (0..k).map(|i| if i == prev { r1 * r2 } else if same(i, &last.l) { r1 * (1.0 - r2) * ha[i] / rest.max(1e-9) } else { (1.0 - r1) * ha[i] / (1.0 - on).max(1e-9) }).collect() };
            let ways: Vec<(Vec<f32>, f32)> = vec![(ha.clone(), ta), if won == 1.0 { (rule(r1, r2), 0.9) } else { (ha.clone(), ta) }, if won == 1.0 { (rule(1.0, 1.0), 0.9) } else if won == 0.0 { (rule(0.0, 0.0), ta) } else { (ha.clone(), ta) }, ((0..k).map(|i| (i == rj) as u8 as f32).collect(), 1.0), (rule(r1, r2), 0.9)];
            s.push_str(&format!("{} {} {} {us} {foe} {won}", e.m, e.set, e.k)); for w in &ways[..3] { s.push_str(&format!(" {:.4} {:.4}", (0..k).filter(|&i| same(i, &e.l)).map(|i| w.0[i]).sum::<f32>(), w.0[rj])) }
            for (h, t) in &ways {
                let mut z = Game::new([k, k]); for i in 0..k { let u: f32 = (0..k).map(|j| h[j] * m[i * k + j]).sum(); for j in 0..k { z.m[i * k + j] = (1.0 - t) * m[i * k + j] + t * u + if *t < 1.0 { bonus[i] } else { 0.0 } } } solve(&mut z, 800);
                let i = (0..k).max_by(|&x, &y| z.mix[0][x].total_cmp(&z.mix[0][y])).unwrap();
                let v = *seen.entry((i, rj)).or_insert_with(|| { let mut v = [0f32; 2]; for _ in 0..looks { let q = start(&b, [o[i], o[rj]], r.next_u64()); let mut p = sal.p.clone(); p.steps = 100; p.time = Duration::from_secs(9); v[0] += Search::new(sal.net, &mut st, p, r.next_u64()).run(&[(1.0, q)], 0, None).value; let mut p = mg.p.clone(); p.time = Duration::from_secs(9); v[1] += metagross::search::Search::new(mg.judge.as_mut(), p, r.next_u64()).run(&[(1.0, q)], 0, None).value } v.map(|x| x / looks as f32) });
                s.push_str(&format!(" {i} {:.4} {:.4}", v[0], v[1]));
            }
            s.push('\n');
        }
        out.write_all(s.as_bytes()).unwrap();
    }
}
