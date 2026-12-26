//! `bench NET TEAMS`: microseconds for the features, the network and one simulated turn, over positions of random games.
//! `bench check NET TEAMS [POSITIONS] [SEED]`: the remembered damage table against the plain one, number for number, on
//! positions of random games, of random rematches of the same teams, and on the positions real searches look at, in the
//! order they look at them; and what each costs.
use metagross::feat::{damage_table, damage_table_plain, memo, places, Feat};
use metagross::judge::{Judge, NetJudge, Seen};
use metagross::net::Net;
use vgc::rng::{Rng, Xoshiro};
use vgc::search::player::random_preview;
use vgc::sim::Ctx;
use vgc::state::*;
/// A judge that keeps every position it is shown.
struct Keep<'a> { j: NetJudge<'a>, seen: Vec<Battle> }
impl<'a> Judge for Keep<'a> {
    fn see(&mut self, b: &Battle, policy: bool) -> Seen { if !b.ended { self.seen.push(*b) } self.j.see(b, policy) }
    fn count(&self) -> u64 { self.j.count() }
    fn values(&mut self, ts: &[Battle]) -> Vec<f32> { self.seen.extend(ts.iter().filter(|t| !t.ended)); self.j.values(ts) }
}

fn bits(d: &[[[[f32; 4]; 4]; 4]; 2]) -> [u32; 128] { let mut o = [0u32; 128]; let mut n = 0; for a in d { for b in a { for c in b { for x in c { o[n] = x.to_bits(); n += 1 } } } } o }

/// Old against new on `pos`, in order; returns (differing positions, µs plain, µs remembered).
fn compare(pos: &[Battle], what: &str) -> usize {
    memo::clear();
    let mut bad = 0;
    for b in pos {
        let at = places(b);
        if bits(&damage_table(b, &at)) != bits(&damage_table_plain(b, &at)) { bad += 1; if bad <= 3 { eprintln!("DIFFERENT at turn {}: {:?}\n{:?}", b.turn, damage_table(b, &at), damage_table_plain(b, &at)) } }
    }
    let (h, m) = memo::stats();
    memo::clear();
    let mut s = 0f32;
    let t = std::time::Instant::now();
    for b in pos { let at = places(b); s += damage_table_plain(b, &at)[0][0][0][0] }
    let tp = t.elapsed().as_secs_f64() * 1e6 / pos.len() as f64;
    let t = std::time::Instant::now();
    for b in pos { let at = places(b); s -= damage_table(b, &at)[0][0][0][0] }
    let tm = t.elapsed().as_secs_f64() * 1e6 / pos.len() as f64;
    let t = std::time::Instant::now();
    for b in pos { s += Feat::new(b, 0, false).x[0][0] }
    let tf = t.elapsed().as_secs_f64() * 1e6 / pos.len() as f64;
    println!("{what}: {} positions, {bad} differ; pairs remembered {:.1}% of {}; damage table plain {tp:.2} µs, remembered {tm:.2} µs; whole features {tf:.2} µs [{s}]", pos.len(), 100.0 * h as f64 / (h + m).max(1) as f64, h + m);
    bad
}

fn check(a: &[String]) {
    let net = Net::load(&a[2]).unwrap();
    let teams = vgc::team::parse_team_file(&std::fs::read_to_string(&a[3]).unwrap()).unwrap();
    let want: usize = a.get(4).map_or(100_000, |x| x.parse().unwrap());
    let mut r = Xoshiro::new(a.get(5).map_or(7, |x| x.parse().unwrap()));
    let (mut games, mut tree) = (vec![], vec![]);
    let mut keep = Keep { j: NetJudge::new(&net), seen: vec![] };
    let mut bad = 0;
    while games.len() < want {
        let (x, y) = (r.random(teams.len() as u32) as usize, r.random(teams.len() as u32) as usize);
        let mut b = Battle::new([&teams[x].1, &teams[y].1]);
        let picks = [random_preview(teams[x].1.len(), &mut r), random_preview(teams[y].1.len(), &mut r)];
        b.team_preview(&mut Ctx::new(&mut r), picks);
        let mut k = 0;
        while !b.ended && k < 40 { k += 1;
            games.push(b);
            // now and then a real search from here: its positions, in its order
            if tree.len() < want && r.random(40) == 0 {
                let p = metagross::search::Params { steps: 200, time: std::time::Duration::from_secs(60), ..Default::default() };
                metagross::search::Search::new(&mut keep, p, r.next_u64()).run(&[(1.0, b)], 0, None);
                tree.append(&mut keep.seen);
                if tree.len() >= want || tree.len() > 200_000 { bad += compare(&tree, "searches"); if tree.len() < want { tree.clear() } }
            }
            let ch = [0, 1].map(|s| { let l = b.legal_choices(s, true); l[r.random(l.len() as u32) as usize] });
            b.choose(&mut Ctx::new(&mut r), ch);
        }
    }
    bad += compare(&games, "random games");
    // the same two teams and fours again and again: the memory is asked across games with different pasts
    let mut again = vec![];
    while again.len() < want {
        let (x, y) = (r.random(teams.len() as u32) as usize, r.random(teams.len() as u32) as usize);
        let picks = [random_preview(teams[x].1.len(), &mut r), random_preview(teams[y].1.len(), &mut r)];
        for _ in 0..25 {
            let mut b = Battle::new([&teams[x].1, &teams[y].1]);
            b.team_preview(&mut Ctx::new(&mut r), picks);
            let mut k = 0;
            while !b.ended && k < 40 { k += 1;
                again.push(b);
                let ch = [0, 1].map(|s| { let l = b.legal_choices(s, true); l[r.random(l.len() as u32) as usize] });
                b.choose(&mut Ctx::new(&mut r), ch);
            }
        }
    }
    bad += compare(&again, "rematches");
    // whole features, with options, on a sample
    let mut fbad = 0;
    for b in games.iter().step_by(7) {
        let f = Feat::new(b, 0, true);
        let at = places(b);
        let (d, e) = (damage_table(b, &at), damage_table_plain(b, &at));
        if bits(&d) != bits(&e) || f.at != at { fbad += 1 }
    }
    println!("{}", if bad + fbad == 0 { "IDENTICAL" } else { "NOT IDENTICAL" });
    if bad + fbad > 0 { std::process::exit(1) }
}

fn main() {
    let a: Vec<String> = std::env::args().collect();
    if a[1] == "check" { return check(&a); }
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
    // the same searches with the damage memory and without, turn about (the machine's speed wanders; the two see the same weather)
    let (mut tm, mut tp, mut ev2) = (0f64, 0f64, 0u64);
    for (q, b) in pos.iter().step_by(15).enumerate() {
        for z in 0..2 {
            let plain = (q + z) % 2 == 1;
            memo::set_off(plain);
            let p = metagross::search::Params { steps: 300, time: std::time::Duration::from_secs(60), ..Default::default() };
            let e0 = judge.count();
            let t1 = std::time::Instant::now();
            metagross::search::Search::new(judge.as_mut(), p, 3).run(&[(1.0, *b)], 0, None);
            let dt = t1.elapsed().as_secs_f64() * 1e6;
            if plain { tp += dt } else { tm += dt; ev2 += judge.count() - e0 }
        }
    }
    memo::set_off(false);
    // the choices of a new node from the tokens the batch kept, against a pass of its own: how far the priors are apart, and the same searches both ways
    {
        let mut j = NetJudge::new(&net);
        let (mut worst, mut mean, mut cnt) = (0f32, 0f64, 0usize);
        for c in pos.chunks(25).step_by(4) {
            let mut kept = vec![];
            j.values_kept(c, &mut kept);
            if kept.len() != c.len() * j.keeps() || j.keeps() == 0 { break; }
            for (q, b) in c.iter().enumerate() {
                if b.ended { continue; }
                let (x, y) = (j.see_kept(b, &kept[q * j.keeps()..(q + 1) * j.keeps()]), j.see(b, true));
                assert!(x.legal == y.legal);
                for s in 0..2 { for (u, v) in x.prior[s].iter().zip(&y.prior[s]) { worst = worst.max((u - v).abs()); mean += (u - v).abs() as f64; cnt += 1 } }
            }
        }
        let (mut tk, mut tn, mut ek, mut en) = (0f64, 0f64, 0u64, 0u64);
        for (q, b) in pos.iter().step_by(15).enumerate() {
            for z in 0..2 {
                let keep = (q + z) % 2 == 0;
                let mut j = NetJudge::new(&net);
                j.keep = keep;
                let p = metagross::search::Params { steps: 300, time: std::time::Duration::from_secs(60), ..Default::default() };
                let t1 = std::time::Instant::now();
                metagross::search::Search::new(&mut j, p, 3).run(&[(1.0, *b)], 0, None);
                let dt = t1.elapsed().as_secs_f64() * 1e6;
                if keep { tk += dt; ek += j.count() } else { tn += dt; en += j.count() }
            }
        }
        println!("choices of new nodes from kept tokens: priors differ from a pass of their own by {worst:.4} at most, {:.5} on average; 300-step searches kept / not: {:.0} / {:.0} µs a step ({:.1} / {:.1} µs a judged position)", mean / cnt.max(1) as f64, tk / (300.0 * (pos.len() as f64 / 15.0).ceil()), tn / (300.0 * (pos.len() as f64 / 15.0).ceil()), tk / ek as f64, tn / en as f64);
    }
    let (h, m) = memo::stats();
    println!("300-step searches, damage memory on / off: {:.1} / {:.1} µs a judged position ({:.1}% of pairs remembered)", tm / ev2 as f64, tp / ev2 as f64, 100.0 * h as f64 / (h + m).max(1) as f64);

    println!("search: {st} steps, {ev} positions judged, {:.0} µs a step, {:.1} µs a judged position", tt / st as f64, tt / ev as f64);
    println!("{} positions: features {tf:.1} µs (without options {tf2:.1}), network {tn:.1} µs (value only {tv:.1}), legal+turn {ts:.1} µs  [{s:.1} {n}]", pos.len());
}
