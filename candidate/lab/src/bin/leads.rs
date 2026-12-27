//! `leads WAYS SPEC1,SPEC2 TEAMS OUT PAIRINGS THREADS SEED GAMES FULL PLANS JUDGE,...`: which way of choosing the team at preview wins the most games, and how much is there to win?
//! A pairing: two random teams. Side 1 prepares as the first of the WAYS does. Side 0 prepares in each WAY apart: `sal:NET:pv=6800:learn=1` as Salamence does, or `SPEC@JUDGE+JUDGE` with the mean (log odds) of the
//! judges' looks at every start in place of NET's, to which the searches' corrections are added; in the same time all told. `SPEC~W`: leaning by W on v1.4's model of what ladder opponents pick. Every plan a way likes best is played GAMES times to the end by each SPEC on both
//! sides, both seeing everything, against the same plans drawn from side 1's mix. In every FULLth pairing (0: in none) PLANS plans are played: the ways' own, then by turns what each JUDGE set likes best against
//! that mix. JUDGE: a Salamence network, `mg=NET` one of Metagross's, or a mean `A+B`.
//! A line: pairing, plan's place, our team, their team, which ways chose it (bits), what each JUDGE set says of it, then for each SPEC its wins. Resumable by pairing.
use lab::*;
use salamence::net::Store;
use salamence::preview::{options, preview, start, BOARD, HABIT};
use std::io::Write;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::Mutex;
use std::time::{Duration, Instant};
use vgc::rng::{Rng, Xoshiro};
use vgc::search::player::Player;
use vgc::sim::{choice::TeamChoice, Ctx};
use vgc::state::*;

fn make(s: &str, seed: u64) -> Box<dyn Player> { if s.starts_with("mg:") { Box::new(metagross::player::Mg::new(s, seed)) } else { salamence::player::from_spec(s, seed) } }
fn play(spec: &str, mut b: Battle, r: &mut Xoshiro) -> f32 {
    let mut p = [make(spec, r.next_u64()), make(spec, r.next_u64())]; let mut gr = Xoshiro::new(r.next_u64()); let mut k = 0;
    while !b.ended && k < 200 { k += 1; let c = [0, 1].map(|s| { let l = b.legal_choices(s, false); if l.len() == 1 { l[0] } else { p[s].choose(&b, s) } }); b.choose(&mut Ctx::new(&mut gr), c); }
    match b.winner { Some(0) => 1.0, Some(_) => 0.0, None => 0.5 }
}
enum Eye { S(&'static salamence::net::Net, Store), M(Box<dyn metagross::judge::Judge + Send>) }
impl Eye {
    fn new(x: &str) -> Eye { match x.strip_prefix("mg=") { Some(p) => Eye::M(metagross::player::judge(p)), None => Eye::S(salamence::player::net(x), Store::new()) } }
    fn values(&mut self, bs: &[Battle]) -> Vec<f32> { match self { Eye::S(n, st) => { if st.full() { *st = Store::new() } n.values(&bs.iter().collect::<Vec<_>>(), st) } Eye::M(j) => j.values(bs) } }
}
fn mean(eyes: &mut [Eye], bs: &[Battle]) -> Vec<f32> {
    let mut t = vec![0f32; bs.len()]; for e in eyes.iter_mut() { for (t, v) in t.iter_mut().zip(e.values(bs)) { let v = v.clamp(1e-4, 1.0 - 1e-4); *t += (v / (1.0 - v)).ln() } }
    t.into_iter().map(|x| 1.0 / (1.0 + (-x / eyes.len() as f32).exp())).collect()
}
fn main() {
    let a: Vec<String> = std::env::args().collect();
    let ways: Vec<&str> = a[1].split(',').collect(); let specs: Vec<&str> = a[2].split(',').collect(); let teams = read_teams(&a[3]);
    let u = |i: usize| a[i].parse::<usize>().unwrap(); let (n, threads, seed, games, full, plans) = (u(5), u(6), u(7) as u64, u(8), u(9), u(10)); let looks: Vec<&str> = a[11].split(',').collect();
    let old = std::fs::read_to_string(&a[4]).unwrap_or_default(); let done: std::collections::HashSet<usize> = old.lines().filter_map(|l| l.split(' ').next()?.parse().ok()).collect();
    let habit: &'static salamence::habit::Habit = Box::leak(Box::new(salamence::habit::Habit::load(concat!(env!("CARGO_MANIFEST_DIR"), "/w/mg/salamence/nets/habit.json")).unwrap()));
    let out = Mutex::new(std::fs::OpenOptions::new().create(true).append(true).open(&a[4]).unwrap()); let next = AtomicUsize::new(0); let spent = Mutex::new((0f64, 0f64));
    std::thread::scope(|sc| for _ in 0..threads { let (ways, specs, looks, teams, out, next, done, spent) = (&ways, &specs, &looks, &teams, &out, &next, &done, &spent); sc.spawn(move || {
      let mut eyes: Vec<Vec<Eye>> = looks.iter().map(|x| x.split('+').map(Eye::new).collect()).collect();
      let mut boards: Vec<Vec<Eye>> = ways.iter().map(|w| w.split_once('@').map_or(vec![], |x| x.1.split('+').map(Eye::new).collect())).collect();
      loop {
        let g = next.fetch_add(1, Ordering::SeqCst); if g >= n { break; } if done.contains(&g) { continue; }
        let mut r = Xoshiro::new(seed.wrapping_mul(1_000_003).wrapping_add(g as u64));
        let (x, y) = loop { let (x, y) = (r.random(teams.len() as u32) as usize, r.random(teams.len() as u32) as usize); if x != y { break (x, y) } };
        let b = Battle::new([&teams[x].1, &teams[y].1]); let o = options(6);
        let mut ready = |w: usize, s: usize, r: &mut Xoshiro| {
            let (q, lean) = ways[w].split('@').next().unwrap().split_once('~').unwrap_or((ways[w].split('@').next().unwrap(), "0")); let q = salamence::player::Sal::new(q, 0); let lean: f32 = lean.parse().unwrap(); HABIT.set((lean > 0.0).then_some((habit, lean))); let mut p = q.p.clone(); p.steps = 40; p.mine = 12; p.theirs = 12; p.time = Duration::from_millis(200);      // as `Sal::team_preview`
            let t0 = Instant::now();
            if !boards[w].is_empty() { let s0 = r.next_u64(); let mut m = vec![]; for i in &o { m.extend(mean(&mut boards[w], &o.iter().map(|j| start(&b, [*i, *j], s0)).collect::<Vec<_>>())) } BOARD.set(Some(m)); let mut z = spent.lock().unwrap(); z.0 += t0.elapsed().as_secs_f64(); z.1 += 1.0 }
            preview(q.net, &mut Store::new(), &[(1.0, b)], s, Duration::from_millis(q.pv).saturating_sub(t0.elapsed()), &p, 0, r.next_u64(), None).mix
        };
        let theirs = ready(0, 1, &mut r); let picks: Vec<TeamChoice> = (0..ways.len()).map(|w| ready(w, 0, &mut r).iter().max_by(|a, b| a.1.total_cmp(&b.1)).unwrap().0).collect();
        // what each judge says of every plan of ours against their mix
        let s0 = r.next_u64(); let on: Vec<&(TeamChoice, f32)> = theirs.iter().filter(|t| t.1 > 0.002).collect(); let w: f32 = on.iter().map(|t| t.1).sum();
        let mut l: Vec<(Vec<f32>, TeamChoice)> = o.iter().map(|c| { let row: Vec<Battle> = on.iter().map(|t| start(&b, [*c, t.0], s0)).collect(); (eyes.iter_mut().map(|e| mean(e, &row).iter().zip(&on).map(|(v, t)| v * t.1).sum::<f32>() / w).collect(), *c) }).collect();
        let mut set: Vec<(Vec<f32>, TeamChoice)> = vec![]; let mut k = 0;
        for c in &picks { if let Some(i) = l.iter().position(|x| x.1 == *c) { set.push(l.swap_remove(i)) } }
        if full > 0 && g % full == 0 { while set.len() < plans { let i = (0..l.len()).max_by(|&i, &j| l[i].0[k].total_cmp(&l[j].0[k])).unwrap(); set.push(l.swap_remove(i)); k = (k + 1) % looks.len() } }
        // the same plans of theirs for every plan of ours; nothing to play if all ways agree
        let play_on = set.len() > 1; let sum = theirs.iter().map(|t| t.1).sum::<f32>();
        let draws: Vec<TeamChoice> = (0..games).map(|_| { let mut u = r.next_f64() as f32 * sum; let mut c = theirs[0].0; for t in &theirs { u -= t.1; if u <= 0.0 { c = t.0; break; } } c }).collect();
        let mut s = String::new();
        for (q, (v, c)) in set.iter().enumerate() {
            let by: usize = picks.iter().enumerate().map(|(w, p)| ((p == c) as usize) << w).sum();
            let w: Vec<String> = specs.iter().map(|spec| if play_on { format!("{:.1}", draws.iter().map(|t| { let e = r.next_u64(); play(spec, start(&b, [*c, *t], e), &mut r) }).sum::<f32>()) } else { "-1".into() }).collect();
            s.push_str(&format!("{g} {q} {x} {y} {by} {} {}\n", v.iter().map(|x| format!("{x:.5}")).collect::<Vec<_>>().join(" "), w.join(" ")));
        }
        out.lock().unwrap().write_all(s.as_bytes()).unwrap();
    } }); });
    let z = spent.lock().unwrap(); println!("the judges' looks took {:.2} s a preview", z.0 / z.1.max(1.0));
}
