//! The panel's arena with a record of every decision, for the study of what thinking time buys (`panel/gap/README.md`).
//! `gap A B PAIRS THREADS SEED TEAMS OUT [same]`: as `panel`, but every finished pair is appended to OUT as one line of
//! JSON, and pairs already in OUT are skipped, so a stopped run goes on where it was. `$GAP_SECS`: start no new pair after
//! this many seconds. A decision is `[turn, who (0 A, 1 B), kind (0 move, 1 replacement), choices, steps, depth, positions
//! judged, microseconds, searched chance that the chooser wins, the strategy's
//! largest weight, the weight of the choice played]` (the last two for Metagross; 0 otherwise).
//! `mg:` and `sal:` players are the panel's, searched through the same calls as `metagross::player::Mg` and
//! `salamence::player::Sal` make, so that the search's own counts can be read. Measuring only; nothing here is trained on.
use metagross::judge::{terminal, Judge, Seen};
use metagross::player::Mg;
use salamence::player::Sal;
use std::io::Write;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::Mutex;
use std::time::Instant;
use vgc::rng::{Rng, Xoshiro};
use vgc::search::player::{from_spec, random_preview, Player};
use vgc::sim::choice::{Choice, TeamChoice};
use vgc::sim::Ctx;
use vgc::state::*;

/// Steps, mean depth, positions judged of the last search.
type Count = (usize, f32, u64);
thread_local! { /// The last Metagross strategy's largest weight and the weight of the choice played (decision fields 10 and 11).
    static LAST: std::cell::Cell<(f32, f32)> = const { std::cell::Cell::new((0.0, 0.0)) }; }
/// Metagross's search judging with Salamence's network in part: `hyVP:MGNET:settings`, V and P each `s` (Salamence's) or `m`
/// (Metagross's) for the value and for the choices' first guesses. To tell what of a gap is the search and what the networks.
struct Hybrid { mg: Box<dyn Judge + Send>, sal: &'static salamence::net::Net, st: salamence::net::Store, vs: bool, ps: bool, n: u64 }
impl Judge for Hybrid {
    fn see(&mut self, b: &Battle, policy: bool) -> Seen {
        self.n += 1;
        if b.ended { return Seen { value: terminal(b), legal: Default::default(), prior: Default::default() }; }
        if self.st.full() { self.st = salamence::net::Store::new() }
        let mut s = if policy || !self.vs { self.mg.see(b, policy) } else { Seen { value: 0.5, legal: Default::default(), prior: Default::default() } };
        if self.vs { s.value = self.sal.value(b, &mut self.st) }
        if policy && self.ps {
            let z = self.sal.see(b, &mut self.st);
            for side in 0..2 { let mut p = self.sal.policy(b, &z, &self.st, side, &s.legal[side]); let t: f32 = p.iter().sum::<f32>().max(1e-9); for x in p.iter_mut() { *x /= t } s.prior[side] = p; }
        }
        s
    }
    fn count(&self) -> u64 { self.n }
    fn values(&mut self, ts: &[Battle]) -> Vec<f32> {
        self.n += ts.len() as u64;
        if !self.vs { return self.mg.values(ts); }
        if self.st.full() { self.st = salamence::net::Store::new() }
        let live: Vec<&Battle> = ts.iter().filter(|t| !t.ended).collect();
        let mut v = self.sal.values(&live, &mut self.st).into_iter();
        ts.iter().map(|t| if t.ended { terminal(t) } else { v.next().unwrap() }).collect()
    }
}

/// Several Metagross networks judging together: `ens:NETB+NETC:MGNET:settings` averages their values and their first guesses of
/// the choices (the search then runs once on the averaged judge). To see whether long thinking is better spent on more
/// networks per position than on more positions. Counts positions, not network calls: a step costs one call per network.
struct Ens { js: Vec<Box<dyn Judge + Send>> }
impl Judge for Ens {
    fn see(&mut self, b: &Battle, policy: bool) -> Seen {
        let mut s = self.js[0].see(b, policy);
        let k = self.js.len() as f32;
        for j in self.js[1..].iter_mut() {
            let t = j.see(b, policy);
            s.value += t.value;
            for side in 0..2 { if t.prior[side].len() == s.prior[side].len() { for (x, y) in s.prior[side].iter_mut().zip(&t.prior[side]) { *x += y } } }
        }
        s.value /= k;
        for side in 0..2 { for x in s.prior[side].iter_mut() { *x /= k } }
        s
    }
    fn count(&self) -> u64 { self.js[0].count() }
    fn values(&mut self, ts: &[Battle]) -> Vec<f32> {
        let mut v = self.js[0].values(ts);
        let k = self.js.len() as f32;
        for j in self.js[1..].iter_mut() { for (x, y) in v.iter_mut().zip(j.values(ts)) { *x += y } }
        for x in v.iter_mut() { *x /= k }
        v
    }
}

enum P { M(Mg, Xoshiro, u64), S(Sal, Xoshiro, Vec<Vec<(Choice, [f32; 4])>>), O(Box<dyn Player>) }
impl P {
    fn new(spec: &str, seed: u64) -> P {
        if spec.starts_with("hy") {
            let (vs, ps) = (&spec[2..3] == "s", &spec[3..4] == "s");
            let rest = &spec[5..];
            let mut m = Mg::new(&format!("mg:{rest}"), seed);
            let sal = salamence::player::net(&std::env::var("SALNET").unwrap_or("../../salamence/nets/salamence.bin".into()));
            m.judge = Box::new(Hybrid { mg: metagross::player::judge(rest.split(':').next().unwrap()), sal, st: salamence::net::Store::new(), vs, ps, n: 0 });
            P::M(m, Xoshiro::new(seed ^ 0x9e37), 0)
        } else if let Some(rest) = spec.strip_prefix("ens:") {
            let (others, rest) = rest.split_once(':').expect("ens:NETB+NETC:MGNET:settings");
            let mut m = Mg::new(&format!("mg:{rest}"), seed);
            let mut js = vec![metagross::player::judge(rest.split(':').next().unwrap())];
            for o in others.split('+') { js.push(metagross::player::judge(o)) }
            m.judge = Box::new(Ens { js });
            P::M(m, Xoshiro::new(seed ^ 0x9e37), 0)
        } else if spec.starts_with("mg:") { P::M(Mg::new(spec, seed), Xoshiro::new(seed ^ 0x9e37), 0) } else if spec.starts_with("sal:") { P::S(Sal::new(spec, seed), Xoshiro::new(seed ^ 0x9e37), vec![]) } else { P::O(from_spec(spec, seed)) }
    }
    fn preview(&mut self, b: &Battle, side: usize) -> TeamChoice { match self { P::M(m, ..) => m.team_preview(b, side), P::S(s, ..) => s.team_preview(b, side), P::O(o) => o.team_preview(b, side) } }
    /// The choice, the searched chance of winning and the search's counts (None where nothing was searched).
    fn choose(&mut self, b: &Battle, side: usize) -> (Choice, Option<(f32, Count)>) {
        match self {
            P::M(m, r, seen) => {
                let l = b.legal_choices(side, true);
                if l.len() == 1 { return (l[0], None); }
                if m.policy || m.cap > 0.0 { return (m.choose(b, side), None); }
                let seed = r.next_u64();
                let f = metagross::search::run_many(m.judge.as_mut(), &m.p, seed, &[(1.0, *b)], side, None);
                let n = f.evals - *seen; *seen = f.evals;
                let c = metagross::search::take_near(&f.mix, &f.each, m.floor, m.rel, m.sharp, m.near, r);
                LAST.set((f.mix.iter().map(|x| x.1).fold(0.0, f32::max), f.mix.iter().find(|x| x.0 == c).map_or(0.0, |x| x.1)));
                (c, Some((f.value, (f.steps, f.depth, n))))
            }
            P::S(s, r, seen) => {
                let l = b.legal_choices(side, false);
                if l.len() == 1 { return (l[0], None); }
                if s.policy || s.judge > 0 || s.people.is_some() { return (s.choose(b, side), None); }
                let mut p = s.p.clone(); p.types = s.belief.types();
                let f = salamence::search::Search::new(s.net, &mut s.st, p, r.next_u64()).run(&[(1.0, *b)], side, None);
                *seen = f.types;
                (salamence::search::take(&f.mix, s.floor, r), Some((f.value, (f.steps, f.depth, f.sims))))
            }
            P::O(o) => { let c = o.choose(b, side); (c, o.last_value().map(|v| (v, (0, 0.0, 0)))) }
        }
    }
    fn observe(&mut self, b: &Battle, side: usize, c: Choice) { match self { P::M(m, ..) => m.observe(b, side, c), P::S(s, _, seen) => { for m in std::mem::take(seen) { s.belief.saw(&[(1.0, &m)], |x| *x == c) } } P::O(o) => o.observe(b, side, c) } }
}

fn main() {
    let a: Vec<String> = std::env::args().collect();
    if a.len() < 8 { eprintln!("gap A B PAIRS THREADS SEED TEAMS OUT [same]"); std::process::exit(2); }
    let (pairs, threads, seed): (usize, usize, u64) = (a[3].parse().unwrap(), a[4].parse().unwrap(), a[5].parse().unwrap());
    let teams = vgc::team::parse_team_file(&std::fs::read_to_string(&a[6]).unwrap()).unwrap();
    let same = a.get(8).map_or(false, |x| x == "same");
    let limit: f64 = std::env::var("GAP_SECS").ok().and_then(|x| x.parse().ok()).unwrap_or(f64::MAX);
    let mut done = vec![false; pairs];
    let mut sum = (0.0, 0usize);
    for l in std::fs::read_to_string(&a[7]).unwrap_or_default().lines() {
        let num = |k: &str| l.split(k).nth(1).and_then(|x| x.split(|c| c == ',' || c == '}').next()).and_then(|x| x.parse::<f64>().ok());
        if let (Some(g), Some(s)) = (num("\"g\":"), num("\"score\":")) { if (g as usize) < pairs && !done[g as usize] { done[g as usize] = true; sum.0 += s; sum.1 += 1; } }
    }
    let head = format!("{{\"a\":\"{}\",\"b\":\"{}\",\"seed\":{},\"teams\":\"{}\",\"same\":{}", a[1], a[2], seed, a[6], same);
    let next = AtomicUsize::new(0);
    let sum = Mutex::new(sum);
    let t0 = Instant::now();
    std::thread::scope(|sc| for _ in 0..threads { let (next, teams, a, done, sum, head) = (&next, &teams, &a, &done, &sum, &head); sc.spawn(move || {
        loop {
            let g = next.fetch_add(1, Ordering::SeqCst);
            if g >= pairs || t0.elapsed().as_secs_f64() > limit { break; }
            if done[g] { continue; }
            let mut r = Xoshiro::new(seed.wrapping_mul(7_919).wrapping_add(g as u64));
            let (x, y) = (r.random(teams.len() as u32) as usize, r.random(teams.len() as u32) as usize);
            let fours = [random_preview(teams[x].1.len(), &mut r), random_preview(teams[y].1.len(), &mut r)];
            let mut score = 0.0;
            let mut games = vec![];
            for game in 0..2 {
                // game 0: A has team x and is side 0; game 1: A has team y and is side 1
                let mut pl = [P::new(&a[1 + game], r.next_u64()), P::new(&a[2 - game], r.next_u64())];
                let b0 = Battle::new([&teams[x].1, &teams[y].1]);
                let tp = Instant::now();
                let p0 = if same { fours[0] } else { pl[0].preview(&b0, 0) };
                let t01 = tp.elapsed().as_micros();
                let p1 = if same { fours[1] } else { pl[1].preview(&b0, 1) };
                let pus = [t01, tp.elapsed().as_micros() - t01];
                let mut b = b0;
                let mut gr = Xoshiro::new(r.next_u64());
                b.team_preview(&mut Ctx::new(&mut gr), [p0, p1]);
                let mut n = 0;
                let mut dec = String::new();
                while !b.ended && n < 300 {
                    n += 1;
                    let mut ch: Vec<Choice> = vec![];
                    for s in 0..2 {
                        let t = Instant::now();
                        LAST.set((0.0, 0.0));
                        let (c, f) = pl[s].choose(&b, s);
                        ch.push(c);
                        if let Some((v, (steps, depth, evals))) = f {
                            let who = if game == 0 { s } else { 1 - s };
                            if !dec.is_empty() { dec.push(',') }
                            dec.push_str(&format!("[{},{},{},{},{},{:.2},{},{},{:.4},{:.3},{:.3}]", b.turn, who, (b.request != RequestKind::Move) as u8, b.legal_choices(s, true).len(), steps, depth, evals, t.elapsed().as_micros(), v, LAST.get().0, LAST.get().1));
                        }
                    }
                    pl[0].observe(&b, 0, ch[1]); pl[1].observe(&b, 1, ch[0]);
                    b.choose(&mut Ctx::new(&mut gr), [ch[0], ch[1]]);
                }
                let w0 = match b.winner { Some(0) => 1.0, Some(_) => 0.0, None => 0.5 };
                let wa = if game == 0 { w0 } else { 1.0 - w0 };
                score += wa;
                let pk = |p: &TeamChoice| format!("[{},{},{},{}]", p.0[0], p.0[1], p.0[2], p.0[3]);
                // picks and preview times in the order A, B
                let (ia, ib) = if game == 0 { (0, 1) } else { (1, 0) };
                games.push(format!("{{\"a\":{wa},\"turns\":{},\"picks\":[{},{}],\"pus\":[{},{}],\"d\":[{dec}]}}", b.turn, pk(&[p0, p1][ia]), pk(&[p0, p1][ib]), pus[ia], pus[ib]));
            }
            let line = format!("{head},\"g\":{g},\"score\":{},\"tx\":{x},\"ty\":{y},\"games\":[{}]}}\n", score / 2.0, games.join(","));
            let mut v = sum.lock().unwrap();
            std::fs::OpenOptions::new().create(true).append(true).open(&a[7]).and_then(|mut f| f.write_all(line.as_bytes())).expect("writing OUT");
            v.0 += score / 2.0; v.1 += 1;
            if v.1 % 25 == 0 { eprintln!("{} pairs, {:.1}%, {:.0} s", v.1, 100.0 * v.0 / v.1 as f64, t0.elapsed().as_secs_f64()) }
        }
    }); });
    let v = sum.into_inner().unwrap();
    println!("{} against {}: {:.1}% after {} of {} pairs ({:.0} s)", a[1], a[2], 100.0 * v.0 / v.1.max(1) as f64, v.1, pairs, t0.elapsed().as_secs_f64());
}
