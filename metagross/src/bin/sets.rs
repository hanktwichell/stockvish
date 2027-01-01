//! Sets of three inside the simulator, as on the best-of-three ladder with open sheets: `sets A B PAIRS THREADS SEED TEAMS`.
//! Each side knows the other's six and their sets, but not which four it brought: a Pokémon is seen when it comes in.
//! A pair is two sets with the same two teams, swapped; a set is three games between the same two players, who keep what they
//! learned of each other for the set. Prints A's score with a 95% interval over pairs, by game of the set, and how well A
//! foresaw B's plan.
//!
//! A and B: `mg:NET:...` (`player.rs`) with, on top:
//!   bk=0  the unseen back is guessed evenly (six guesses drawn at random, as the position reader does)
//!   bk=1  the back is guessed from what our own preview expected of them, cut down to the leads they showed
//!   sm=S  memory of the set: the preview leans on "they do as before" (S scales its share; 0: no memory), and with bk=1 the
//!         back is guessed with the earlier games in mind
//!   same= four= older= twice=   `SetMem`'s numbers       flat=  the even share in the guess of the back (0.15)
//!   cheat=S  a ceiling: the preview is told the other side's plan of this game and leans on it with share S
//! (`habit=CAP` of player.rs also lasts the set here.)
use metagross::habit::Habit;
use metagross::player::Mg;
use metagross::preview;
use metagross::search::*;
use metagross::setmem::*;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::Mutex;
use std::time::Duration;
use vgc::rng::{Rng, Xoshiro};
use vgc::sim::choice::{Choice, TeamChoice};
use vgc::sim::Ctx;
use vgc::state::*;

struct Sp { mg: Mg, bk: u8, sm: f32, cheat: f32, flat: f32, mem: SetMem, pred: Vec<(TeamChoice, f32)>, habit: Habit, r: Xoshiro }

/// What the game's start tells a side of the other: its fresh six (benched, with this game's genders) and the plan it truly chose.
struct Hid { fresh: [Mon; 6], pick: TeamChoice }

impl Sp {
    fn new(spec: &str, seed: u64) -> Sp {
        let mut own = vec![];
        let rest: Vec<&str> = spec.split(':').filter(|x| { let mine = ["bk=", "sm=", "cheat=", "same=", "four=", "older=", "twice=", "flat="].iter().any(|k| x.starts_with(k)); if mine { own.push(*x) } !mine }).collect();
        let mut s = Sp { mg: Mg::new(&rest.join(":"), seed), bk: 0, sm: 0.0, cheat: 0.0, flat: 0.15, mem: SetMem::default(), pred: vec![], habit: Habit::default(), r: Xoshiro::new(seed ^ 0x5e7) };
        for kv in own {
            let (k, v) = kv.split_once('=').unwrap();
            let f: f32 = v.parse().unwrap_or_else(|_| panic!("{kv}"));
            match k { "bk" => s.bk = f as u8, "sm" => s.sm = f, "cheat" => s.cheat = f, "same" => s.mem.same = f, "four" => s.mem.four = f, "older" => s.mem.older = f, "twice" => s.mem.twice = f, "flat" => s.flat = f, _ => unreachable!() }
        }
        s
    }
    fn preview(&mut self, b: &Battle, side: usize, known: Option<TeamChoice>) -> TeamChoice {
        let mut p = self.mg.p.clone(); p.steps = self.mg.psteps; p.mine = self.mg.pm; p.theirs = self.mg.pm;
        let seed = self.r.next_u64();
        let opts = preview::options(b.sides[1 - side].n as usize);
        let lean = if let (Some(k), true) = (known, self.cheat > 0.0) { Some((opts.iter().map(|o| (leads_of(o) == leads_of(&k) && back_of(o) == back_of(&k)) as u8 as f32).collect(), self.cheat)) } else if self.sm > 0.0 { self.mem.repeat(&opts).map(|(q, s)| (q, (s * self.sm).min(0.95))) } else { None };
        let f = preview::preview_with(self.mg.judge.as_mut(), &[(1.0, *b)], side, Duration::from_millis(self.mg.pv), &p, 0, seed, lean.as_ref().map(|l| (&l.0[..], l.1)));
        self.pred = f.theirs;
        preview::take(&f.mix, self.mg.pfloor, &mut self.r)
    }
    /// The chance we gave their plan before the game, and their back two once we saw their leads.
    fn foresaw(&self, pick: &TeamChoice) -> (f32, f32) {
        let plan: f32 = self.pred.iter().filter(|x| leads_of(&x.0) == leads_of(pick) && back_of(&x.0) == back_of(pick)).map(|x| x.1).sum();
        let ways = backs(&self.pred, leads_of(pick), &[], 6, self.flat);
        let bk = back_of(pick);
        (plan, ways.iter().find(|w| w.0 == bk).map_or(0.0, |w| w.1))
    }
    fn choose(&mut self, b: &Battle, side: usize, hid: &Hid, seen: u8) -> Choice {
        let l = b.legal_choices(side, true);
        if l.len() == 1 { return l[0]; }
        let foe = 1 - side;
        let open: Vec<usize> = (2..4).filter(|j| seen >> j & 1 == 0).collect();
        let shown: Vec<u8> = (2..4).filter(|j| seen >> j & 1 == 1).map(|j| hid.pick.0[j]).collect();
        let leads = [hid.pick.0[0], hid.pick.0[1]];
        let world = |own: &[u8]| { let mut t = *b; for (j, k) in open.iter().zip(own) { t.sides[foe].mons[*j] = hid.fresh[*k as usize]; t.sides[foe].mons[*j].team_index = *j as u8; } t };
        let mut w: Vec<(f32, Battle)> = vec![];
        if open.is_empty() { w.push((1.0, *b)) }
        else if self.bk == 0 {
            let ways = backs(&[], leads, &shown, 6, 1.0);
            for _ in 0..6 { let i = self.r.random(ways.len() as u32) as usize; w.push((1.0, world(&ways[i].0))) }
        } else {
            for (own, p) in backs(&self.pred, leads, &shown, 6, self.flat) { if p >= 0.02 { w.push((p, world(&own))) } }
        }
        let seed = self.r.next_u64();
        let mut se = Search::new(self.mg.judge.as_mut(), self.mg.p.clone(), seed);
        if self.mg.cap > 0.0 { se.habit = Some(self.habit.clone()); se.cap = self.mg.cap; }
        let f = se.run(&w, side, None);
        take(&f.mix, self.mg.floor, &mut self.r)
    }
    fn observe(&mut self, b: &Battle, side: usize, opp: Choice) {
        if self.mg.cap <= 0.0 || b.request != RequestKind::Move { return; }
        let foe = 1 - side;
        let s = self.mg.judge.see(b, true);
        let (legal, of) = metagross::habit::facts(b, foe);
        if legal != s.legal[foe] { return; }
        let hit: Vec<bool> = legal.iter().map(|c| *c == opp).collect();
        self.habit.learn(&s.prior[foe], &of, &hit);
    }
    /// The game is over: keep what they showed.
    fn over(&mut self, pick: &TeamChoice, seen: u8) {
        if self.sm > 0.0 { self.mem.games.push(Past { leads: leads_of(pick), back: (2..4).filter(|j| seen >> j & 1 == 1).map(|j| pick.0[j]).collect() }) }
    }
}

/// Every Pokémon of `side` as it waits on the bench at the start of a game with these dice.
fn fresh(b0: &Battle, side: usize, seed: u64) -> [Mon; 6] {
    let mut out = b0.sides[side].mons;
    for k in 0..6u8 {
        let o: Vec<u8> = (0..6).filter(|x| *x != k).collect();
        let mut picks = [TeamChoice([0, 1, 2, 3]); 2];
        picks[side] = TeamChoice([o[0], o[1], k, o[2]]);
        let t = preview::start(b0, picks, seed);
        out[k as usize] = t.sides[side].mons[2];
    }
    out
}

#[derive(Default, Clone)]
struct Tally { score: [f64; 3], n: [f64; 3], plan: [f64; 3], back: [f64; 3], same_leads: [f64; 3], same_four: [f64; 3], same_plan: [f64; 3], seen: [f64; 3], turns: f64 }

fn main() {
    let a: Vec<String> = std::env::args().collect();
    if a.len() < 7 { eprintln!("sets A B PAIRS THREADS SEED TEAMS"); std::process::exit(2); }
    let (pairs, threads, seed): (usize, usize, u64) = (a[3].parse().unwrap(), a[4].parse().unwrap(), a[5].parse().unwrap());
    let teams = vgc::team::parse_team_file(&std::fs::read_to_string(&a[6]).unwrap()).unwrap();
    let next = AtomicUsize::new(0);
    let res = Mutex::new((vec![], Tally::default()));
    let t0 = std::time::Instant::now();
    std::thread::scope(|sc| for _ in 0..threads { let (next, res, teams, a) = (&next, &res, &teams, &a); sc.spawn(move || {
        loop {
            let g = next.fetch_add(1, Ordering::SeqCst);
            if g >= pairs { break; }
            let mut r = Xoshiro::new(seed.wrapping_mul(7_919).wrapping_add(g as u64));
            let x = r.random(teams.len() as u32) as usize;
            let mut y = r.random(teams.len() as u32 - 1) as usize; if y >= x { y += 1 }
            let b0 = Battle::new([&teams[x].1, &teams[y].1]);
            let mut score = 0.0;
            let mut t = Tally::default();
            for set in 0..2 {
                // set 0: A is side 0 with team x; set 1: A is side 1 with team y
                let mut pl = [Sp::new(&a[1 + set], r.next_u64()), Sp::new(&a[2 - set], r.next_u64())];
                let za = set;   // A's side
                let mut last: Option<TeamChoice> = None;
                for n in 0..3 {
                    let pb = pl[1 - za].preview(&b0, 1 - za, None);
                    let pa = pl[za].preview(&b0, za, Some(pb));
                    let picks = if za == 0 { [pa, pb] } else { [pb, pa] };
                    let gs = r.next_u64();
                    let hid = [Hid { fresh: fresh(&b0, 0, gs), pick: picks[0] }, Hid { fresh: fresh(&b0, 1, gs), pick: picks[1] }];
                    let mut b = preview::start(&b0, picks, gs);
                    let mut gr = Xoshiro::new(r.next_u64());
                    let mut seen = [0b11u8; 2];
                    // how well A foresaw B, and how B's plan compares with its last
                    let (fp, fb) = pl[za].foresaw(&pb);
                    t.plan[n] += (fp.max(1e-4) as f64).ln(); t.back[n] += (fb.max(1e-4) as f64).ln();
                    if let Some(l) = last {
                        let four = |c: &TeamChoice| { let mut v = c.0; v.sort(); v };
                        t.same_leads[n] += (leads_of(&l) == leads_of(&pb)) as u8 as f64;
                        t.same_four[n] += (four(&l) == four(&pb)) as u8 as f64;
                        t.same_plan[n] += (leads_of(&l) == leads_of(&pb) && back_of(&l) == back_of(&pb)) as u8 as f64;
                    }
                    last = Some(pb);
                    let mut k = 0;
                    while !b.ended && k < 300 {
                        k += 1;
                        let ch = [pl[0].choose(&b, 0, &hid[1], seen[1]), pl[1].choose(&b, 1, &hid[0], seen[0])];
                        pl[0].observe(&b, 0, ch[1]); pl[1].observe(&b, 1, ch[0]);
                        b.choose(&mut Ctx::new(&mut gr), ch);
                        for s in 0..2 { for q in 0..2 { let i = b.sides[s].active[q]; if i != NONE && i < 4 { seen[s] |= 1 << i } } }
                    }
                    pl[0].over(&picks[1], seen[1]); pl[1].over(&picks[0], seen[0]);
                    let w0 = match b.winner { Some(0) => 1.0, Some(_) => 0.0, None => 0.5 };
                    let sc = if za == 0 { w0 } else { 1.0 - w0 };
                    score += sc; t.score[n] += sc; t.n[n] += 1.0; t.turns += b.turn as f64;
                    t.seen[n] += (seen[1 - za].count_ones() - 2) as f64;
                }
            }
            let mut v = res.lock().unwrap();
            v.0.push(score / 6.0);
            let u = &mut v.1;
            for n in 0..3 { u.score[n] += t.score[n]; u.n[n] += t.n[n]; u.plan[n] += t.plan[n]; u.back[n] += t.back[n]; u.same_leads[n] += t.same_leads[n]; u.same_four[n] += t.same_four[n]; u.same_plan[n] += t.same_plan[n]; u.seen[n] += t.seen[n]; }
            u.turns += t.turns;
            if v.0.len() % 25 == 0 { eprintln!("{} pairs, {:.1}%, {:.0} s", v.0.len(), 100.0 * v.0.iter().sum::<f64>() / v.0.len() as f64, t0.elapsed().as_secs_f64()) }
        }
    }); });
    let (v, t) = res.into_inner().unwrap();
    let n = v.len() as f64;
    let m = v.iter().sum::<f64>() / n;
    let se = (v.iter().map(|x| (x - m).powi(2)).sum::<f64>() / (n - 1.0).max(1.0) / n).sqrt();
    println!("{} against {}: {:.1}% ± {:.1} ({} games, {:.1} turns, {:.0} s)", a[1], a[2], 100.0 * m, 196.0 * se, v.len() * 6, t.turns / (6.0 * n), t0.elapsed().as_secs_f64());
    for g in 0..3 {
        let k = t.n[g].max(1.0);
        println!("  game {}: {:.1}% of {} | A's chance for B's plan (mean log) {:.3}, for its back two {:.3} (even: {:.3}) | B as in its last game: leads {:.2}, four {:.2}, plan {:.2} | B's back seen {:.2}",
            g + 1, 100.0 * t.score[g] / k, k, t.plan[g] / k, t.back[g] / k, (1f64 / 6.0).ln(), t.same_leads[g] / k, t.same_four[g] / k, t.same_plan[g] / k, t.seen[g] / k);
    }
}
