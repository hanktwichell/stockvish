//! `leads PREVIEW SPEC1,SPEC2 TEAMS OUT PAIRINGS THREADS SEED PLANS GAMES NET`: is the plan we bring the one that wins the games? For random pairings of the teams, side 0 and side 1 each prepare
//! as PREVIEW (`sal:NET:pv=1000`) does, apart. Side 0's likeliest plan and the PLANS-1 others that NET's look at the starts likes best against side 1's mix are then each played GAMES times to the
//! end by each SPEC on both sides, both seeing everything, against the same plans drawn from that mix. A line: pairing, plan's place (0 its likeliest), its share in the mix, what NET says of it against
//! that mix, and for each SPEC its wins in the first and the second half of the games. Resumable by pairing.
use lab::*;
use salamence::net::Store;
use salamence::preview::{options, preview, start};
use std::io::Write;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::Mutex;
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
fn main() {
    let a: Vec<String> = std::env::args().collect();
    let specs: Vec<&str> = a[2].split(',').collect(); let teams = read_teams(&a[3]);
    let (n, threads, seed, plans, games): (usize, usize, u64, usize, usize) = (a[5].parse().unwrap(), a[6].parse().unwrap(), a[7].parse().unwrap(), a[8].parse().unwrap(), a[9].parse().unwrap());
    let net = salamence::player::net(&a[10]);
    let old = std::fs::read_to_string(&a[4]).unwrap_or_default(); let done: Vec<bool> = (0..n).map(|g| old.lines().filter(|l| l.split(' ').next() == Some(&g.to_string())).count() == plans).collect();
    let out = Mutex::new(std::fs::OpenOptions::new().create(true).append(true).open(&a[4]).unwrap()); let next = AtomicUsize::new(0);
    std::thread::scope(|sc| for _ in 0..threads { let (a, specs, teams, out, next, done) = (&a, &specs, &teams, &out, &next, &done); sc.spawn(move || { let mut st = Store::new(); loop {
        let g = next.fetch_add(1, Ordering::SeqCst); if g >= n { break; } if done[g] { continue; }
        let mut r = Xoshiro::new(seed.wrapping_mul(1_000_003).wrapping_add(g as u64));
        let (x, y) = loop { let (x, y) = (r.random(teams.len() as u32) as usize, r.random(teams.len() as u32) as usize); if x != y { break (x, y) } };
        let b = Battle::new([&teams[x].1, &teams[y].1]);
        let mut f = [0, 1].map(|s| { let z = salamence::player::Sal::new(&a[1], 0); let mut p = z.p.clone(); p.steps = 40; p.mine = 12; p.theirs = 12; p.time = std::time::Duration::from_millis(200); if st.full() { st = Store::new() } preview(net, &mut st, &[(1.0, b)], s, std::time::Duration::from_millis(z.pv), &p, 0, r.next_u64(), None) });
        let (ours, theirs) = (std::mem::take(&mut f[0].mix), std::mem::take(&mut f[1].mix));
        let o = options(6); let s0 = r.next_u64();
        let mut l: Vec<(f32, f32, TeamChoice)> = ours.iter().map(|(c, m)| {
            let on: Vec<&(TeamChoice, f32)> = theirs.iter().filter(|t| t.1 > 0.002).collect(); let row: Vec<Battle> = on.iter().map(|t| start(&b, [*c, t.0], s0)).collect();
            if st.full() { st = Store::new() } let v = net.values(&row.iter().collect::<Vec<_>>(), &mut st); let w: f32 = on.iter().map(|t| t.1).sum();
            (v.iter().zip(&on).map(|(v, t)| v * t.1).sum::<f32>() / w, *m, *c) }).collect();
        assert_eq!(l.len(), o.len());
        let top = (0..l.len()).max_by(|&i, &j| l[i].1.total_cmp(&l[j].1)).unwrap(); let first = l.swap_remove(top);
        l.sort_by(|x, y| y.0.total_cmp(&x.0)); l.truncate(plans - 1); l.insert(0, first);
        // the same plans of theirs for every plan of ours
        let draws: Vec<TeamChoice> = (0..games).map(|_| { let mut u = r.next_f64() as f32 * theirs.iter().map(|t| t.1).sum::<f32>(); let mut c = theirs[0].0; for t in &theirs { u -= t.1; if u <= 0.0 { c = t.0; break; } } c }).collect();
        let mut s = String::new();
        for (q, (v, m, c)) in l.iter().enumerate() {
            let mut w = vec![];
            for spec in specs.iter() { let mut h = [0f32; 2]; for (i, t) in draws.iter().enumerate() { let e = r.next_u64(); h[2 * i / games] += play(spec, start(&b, [*c, *t], e), &mut r) } w.push(format!("{:.1} {:.1}", h[0], h[1])) }
            s.push_str(&format!("{g} {q} {m:.4} {v:.5} {}\n", w.join(" ")));
        }
        out.lock().unwrap().write_all(s.as_bytes()).unwrap();
    } }); });
}
