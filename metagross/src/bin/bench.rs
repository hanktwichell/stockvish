//! `bench NET TEAMS`: microseconds for the features, the network and one simulated turn, over positions of random games.
use metagross::feat::Feat;
use metagross::net::Net;
use vgc::rng::{Rng, Xoshiro};
use vgc::search::player::random_preview;
use vgc::sim::Ctx;
use vgc::state::*;
fn main() {
    let a: Vec<String> = std::env::args().collect();
    let net = Net::load(&a[1]).unwrap();
    let teams = vgc::team::parse_team_file(&std::fs::read_to_string(&a[2]).unwrap()).unwrap();
    let mut r = Xoshiro::new(5);
    let mut pos = vec![];
    while pos.len() < 3000 {
        let (x, y) = (r.random(teams.len() as u32) as usize, r.random(teams.len() as u32) as usize);
        let mut b = Battle::new([&teams[x].1, &teams[y].1]);
        let picks = [random_preview(teams[x].1.len(), &mut r), random_preview(teams[y].1.len(), &mut r)];
        b.team_preview(&mut Ctx::new(&mut r), picks);
        let mut k = 0;
        while !b.ended && k < 30 { k += 1;
            pos.push(b);
            let ch = [0, 1].map(|s| { let l = b.legal_choices(s, true); l[r.random(l.len() as u32) as usize] });
            b.choose(&mut Ctx::new(&mut r), ch);
        }
    }
    let t = std::time::Instant::now();
    let fs: Vec<Feat> = pos.iter().map(|b| Feat::new(b, 0, true)).collect();
    let tf = t.elapsed().as_secs_f64() * 1e6 / pos.len() as f64;
    let t = std::time::Instant::now();
    let _f2: Vec<Feat> = pos.iter().map(|b| Feat::new(b, 0, false)).collect();
    let tf2 = t.elapsed().as_secs_f64() * 1e6 / pos.len() as f64;
    let t = std::time::Instant::now();
    let mut s = 0.0;
    for f in &fs { s += net.eval(f, true).value }
    let tn = t.elapsed().as_secs_f64() * 1e6 / pos.len() as f64;
    let t = std::time::Instant::now();
    for f in &fs { s += net.eval(f, false).value }
    let tv = t.elapsed().as_secs_f64() * 1e6 / pos.len() as f64;
    let t = std::time::Instant::now();
    let mut n = 0;
    for b in &pos { let l = [b.legal_choices(0, true), b.legal_choices(1, true)]; n += l[0].len(); let mut c = *b; let ch = [l[0][0], l[1][0]]; c.choose(&mut Ctx::new(&mut r), ch); }
    let ts = t.elapsed().as_secs_f64() * 1e6 / pos.len() as f64;
    let t = std::time::Instant::now();
    let mut worst = 0f32;
    let mut sb = 0.0;
    for c in fs.chunks(25) { let v = net.values(c); for (x, f) in v.iter().zip(c) { sb += x; worst = worst.max((x - net.eval(f, false).value).abs()) } }
    let tb = t.elapsed().as_secs_f64() * 1e6 / pos.len() as f64 - tv;
    println!("batches of 25: {tb:.1} µs a position, worst difference from one at a time {worst:.4} (tiles: {}) [{sb:.1}]", metagross::tile::have());
    // the search itself: time a step and a judged position, to see what the tree adds to the three costs above
    let mut judge = metagross::player::judge(&a[1]);
    let (mut st, mut ev) = (0usize, 0usize);
    let t = std::time::Instant::now();
    for b in pos.iter().step_by(15) {
        let p = metagross::search::Params { steps: 300, time: std::time::Duration::from_secs(60), ..Default::default() };
        let e0 = judge.count();
        let f = metagross::search::Search::new(judge.as_mut(), p, 3).run(&[(1.0, *b)], 0, None);
        st += f.steps; ev += (judge.count() - e0) as usize;
    }
    let tt = t.elapsed().as_secs_f64() * 1e6;
    for exact in [false, true] {
        judge.exact(exact);
        let (mut st, mut n) = (0usize, 0usize); let e0 = judge.count(); let t1 = std::time::Instant::now();
        for b in pos.iter().step_by(60) {
            let p = metagross::search::Params { time: std::time::Duration::from_millis(100), ..Default::default() };
            st += metagross::search::Search::new(judge.as_mut(), p, 3).run(&[(1.0, *b)], 0, None).steps; n += 1;
        }
        println!("100 ms a move, exact {exact}: {} steps a move, {} positions judged a move, {:.1} µs each", st / n, (judge.count() - e0) as usize / n, t1.elapsed().as_secs_f64() * 1e6 / (judge.count() - e0) as f64);
    }
    judge.exact(false);

    println!("search: {st} steps, {ev} positions judged, {:.0} µs a step, {:.1} µs a judged position", tt / st as f64, tt / ev as f64);
    println!("{} positions: features {tf:.1} µs (without options {tf2:.1}), network {tn:.1} µs (value only {tv:.1}), legal+turn {ts:.1} µs  [{s:.1} {n}]", pos.len());
}
