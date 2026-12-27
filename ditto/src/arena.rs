//! Two players in the simulator with open sheets, in pairs with the teams swapped: `arena A B PAIRS THREADS SEED TEAMS` (whole teams, no preview).
//! $WATCH=FILE: also writes what B chose as training records (FILE.rec) and as raw positions (FILE.raw, for `types`).
//! $PAIRS_OUT=FILE: A's score in every pair, a line each, so that two runs on the same seed can be compared pair by pair (with $LUCK also the corrected one).
//! $LUCK=NET[:draws=64][:keep=1][:edge=0][:fade=0]: also A's score with chance taken out: from every turn's outcome the mean over `draws` others that could have come of A's
//! choice is subtracted, as that network sees them (for A, in log-odds: keep · the network's + edge + fade · Pokémon left beyond two). Chance has mean zero however good the
//! network is, so the score is right on average and only its noise shrinks. What a person (`hum`) drew from its habits counts as chance too.
//! $TURNS_OUT=FILE and $TURNS_NET=NET: a line for every turn of A's: that network's win chance for A, Pokémon left (A's, B's), turn, A's result.
use crate::search::{take, HINT};
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::Mutex;
use vgc::rng::{Rng, Xoshiro};
use vgc::search::player::Player;
use vgc::sim::{choice::Choice, Ctx};
use vgc::state::*;
type Team = Vec<vgc::team::PokemonSet>;
/// A turn as it was played: the position, both choices, and what each was drawn from (empty: not said).
type Turn = (Battle, [Choice; 2], [Vec<(Choice, f32)>; 2]);
fn play(p: [&mut dyn Player; 2], t: [&Team; 2], seed: u64, time: &mut [f64; 2], hint: [bool; 2], log: &mut Vec<Turn>) -> (f32, Battle) {
    let mut b = Battle::new([t[0], t[1]]);
    let mut g = Xoshiro::new(seed);
    let [a, c] = p;
    b.start_whole(&mut Ctx::new(&mut g));
    let mut n = 0;
    while !b.ended && n < 400 {
        n += 1;
        // (a side told the other's choice goes second)
        let mut c2: [Option<Choice>; 2] = [None; 2]; let mut from = [vec![], vec![]];
        for s in if hint[0] { [1, 0] } else { [0, 1] } {
            let t0 = std::time::Instant::now();
            crate::player::DRAWN.take();
            c2[s] = Some(if s == 0 { a.choose(&b, 0) } else { c.choose(&b, 1) });
            from[s] = crate::player::DRAWN.take();
            time[s] += t0.elapsed().as_secs_f64();
            HINT.set(if hint[1 - s] { c2[s] } else { None });
        }
        HINT.set(None);
        let [x, y] = c2.map(|c| c.unwrap());
        log.push((b, [x, y], from));
        a.observe(&b, 0, y); c.observe(&b, 1, x);
        b.choose(&mut Ctx::new(&mut g), [x, y]);
    }
    (match b.winner { Some(0) => 1.0, Some(_) => 0.0, None => 0.5 }, b)
}
/// What chance gave side `me` over a game, in win chance ($LUCK). `end`: how it ended.
struct Luck { net: &'static crate::net::Net, draws: usize, keep: f32, edge: f32, fade: f32 }
impl Luck {
    fn new(s: &str) -> Luck {
        let mut it = s.split(':'); let mut l = Luck { net: crate::player::net(it.next().unwrap()), draws: 64, keep: 1.0, edge: 0.0, fade: 0.0 };
        for kv in it { let (k, v) = kv.split_once('=').expect("key=value"); let v: f32 = v.parse().expect("a number"); match k { "draws" => l.draws = v as usize, "keep" => l.keep = v, "edge" => l.edge = v, "fade" => l.fade = v, _ => panic!("unknown setting {kv}") } }
        l
    }
    fn of(&self, log: &[Turn], end: &Battle, me: usize, told: bool, r: &mut Xoshiro) -> f64 {
        let mut st = crate::net::Store::new(); let mut sum = 0.0;
        for (i, (b, c, from)) in log.iter().enumerate() {
            let mut out = vec![*log.get(i + 1).map_or(end, |x| &x.0)];
            for _ in 0..self.draws {
                let mut t = *b; let mut c = *c;
                if !told && from[1 - me].len() > 1 { c[1 - me] = take(&from[1 - me], 0.0, r) }
                t.choose(&mut Ctx::new(&mut Xoshiro::new(r.next_u64())), c); out.push(t)
            }
            if st.full() { st = crate::net::Store::new() }
            let v: Vec<f64> = self.net.values(&out.iter().collect::<Vec<_>>(), &mut st).into_iter().zip(&out).map(|(v, b)| {
                let v = if me == 0 { v } else { 1.0 - v };
                if b.ended { return v as f64; }
                let l = self.keep * (v / (1.0 - v)).ln() + self.edge + self.fade * ((b.pokemon_left(0) + b.pokemon_left(1)) as f32 - 2.0);
                (1.0 / (1.0 + (-l).exp())) as f64
            }).collect();
            sum += v[0] - v[1..].iter().sum::<f64>() / self.draws as f64;
        }
        sum
    }
}
/// `arena A B PAIRS THREADS SEED TEAMS` with `make` turning a spec into a player.
pub fn run(make: &(dyn Fn(&str, u64) -> Box<dyn Player> + Sync)) {
    let a: Vec<String> = std::env::args().collect();
    let (pairs, threads, seed): (usize, usize, u64) = (a[3].parse().unwrap(), a[4].parse().unwrap(), a[5].parse().unwrap());
    let teams = vgc::team::parse_team_file(&std::fs::read_to_string(&a[6]).unwrap()).unwrap();
    let hint = [a[1].contains("oracle"), a[2].contains("oracle")];
    let watch = std::env::var("WATCH").ok().map(|f| Mutex::new([".rec", ".raw"].map(|e| std::io::BufWriter::new(std::fs::File::create(format!("{f}{e}")).unwrap()))));
    let turns = std::env::var("TURNS_OUT").ok().map(|f| (crate::player::net(&std::env::var("TURNS_NET").expect("TURNS_NET")), Mutex::new(std::io::BufWriter::new(std::fs::File::create(f).unwrap()))));
    let luck = std::env::var("LUCK").ok().map(|s| Luck::new(&s));
    let next = AtomicUsize::new(0); let out = Mutex::new((vec![], 0u64, [0f64; 2]));
    std::thread::scope(|s| for _ in 0..threads { s.spawn(|| loop {
        let g = next.fetch_add(1, Ordering::SeqCst); if g >= pairs { break; }
        let mut r = Xoshiro::new(seed.wrapping_mul(7919).wrapping_add(g as u64));
        let (x, y) = (r.random(teams.len() as u32) as usize, r.random(teams.len() as u32) as usize);
        let mut sc = [0.0; 2]; let mut t = 0; let mut tm = [0f64; 2];
        for k in 0..2 {
            let mut p = make(&a[1], r.next_u64()); let mut q = make(&a[2], r.next_u64()); let gs = r.next_u64();
            // the second game: A gets the other team, and the other seat
            let mut z = [0f64; 2]; let mut log = vec![];
            let (w, end) = if k == 0 { play([p.as_mut(), q.as_mut()], [&teams[x].1, &teams[y].1], gs, &mut z, hint, &mut log) } else { let (w, e) = play([q.as_mut(), p.as_mut()], [&teams[x].1, &teams[y].1], gs, &mut z, [hint[1], hint[0]], &mut log); z.swap(0, 1); (1.0 - w, e) };
            let l = luck.as_ref().map_or(0.0, |l| l.of(&log, &end, k, hint[0], &mut Xoshiro::new(gs ^ 5)));
            if let Some(f) = &watch { record(&log, 1 - k, if k == 0 { w } else { 1.0 - w }, (seed as u32).wrapping_mul(97_003).wrapping_add(2 * g as u32 + k as u32), &mut f.lock().unwrap()) }
            if let Some((net, f)) = &turns {
                let mut st = crate::net::Store::new(); let mut l = String::new();
                for (b, ..) in &log { let v = net.value(b, &mut st); l += &format!("{:.4} {} {} {} {}\n", if k == 0 { v } else { 1.0 - v }, b.pokemon_left(k), b.pokemon_left(1 - k), b.turn, w) }
                std::io::Write::write_all(&mut *f.lock().unwrap(), l.as_bytes()).unwrap()
            }
            sc[0] += w as f64; sc[1] += w as f64 - l; t += end.turn as u64; tm[0] += z[0]; tm[1] += z[1];
        }
        let mut o = out.lock().unwrap(); o.0.push((g, sc.map(|x| x / 2.0))); o.1 += t; for i in 0..2 { o.2[i] += tm[i] }
    }); });
    let (mut v, t, tm) = out.into_inner().unwrap(); let n = v.len() as f64; v.sort_by_key(|x| x.0); let v: Vec<[f64; 2]> = v.into_iter().map(|x| x.1).collect();
    if let Ok(f) = std::env::var("PAIRS_OUT") { std::fs::write(f, v.iter().map(|x| if luck.is_some() { format!("{} {:.4}\n", x[0], x[1]) } else { format!("{}\n", x[0]) }).collect::<String>()).unwrap() }
    let say = |k: usize| { let m = v.iter().map(|x| x[k]).sum::<f64>() / n; let sd = (v.iter().map(|x| (x[k] - m).powi(2)).sum::<f64>() / (n - 1.0).max(1.0)).sqrt() / n.sqrt() * 1.96; format!("{:.1}% ± {:.1}", 100.0 * m, 100.0 * sd) };
    println!("{} vs {}: {}{} over {} games, {:.1} turns, {:.0}/{:.0} ms a turn", a[1], a[2], say(0), if luck.is_some() { format!(" ({} without luck)", say(1)) } else { String::new() }, 2 * v.len(), t as f64 / n / 2.0, tm[0] * 1e3 / t as f64, tm[1] * 1e3 / t as f64);
    let z = crate::search::SEEN.lock().unwrap();
    if z.0 > 0.0 { println!("   {} of their choices: mean log chance under person {:.2}, engine {:.2}, strong {:.2}, best play {:.2}, the running mix {:.2}; mean odds {:.2} {:.2} {:.2} {:.2}", z.0, z.1[0] / z.0, z.1[1] / z.0, z.1[2] / z.0, z.1[3] / z.0, z.2 / z.0, z.3[0] / z.0, z.3[1] / z.0, z.3[2] / z.0, z.3[3] / z.0) }
}

/// Side `who`'s choices of a game (side 0 scored `won`).
fn record(log: &[Turn], who: usize, won: f32, group: u32, f: &mut [impl std::io::Write; 2]) {
    for (b, c, _) in log {
        if b.legal_choices(who, false).len() < 2 { continue; }
        let m = [(c[who], 1.0f32)]; let mut mix: [Option<&[(Choice, f32)]>; 2] = [None, None]; mix[who] = Some(&m);
        crate::rec::write(b, &crate::rec::Target { mix, single: [[None; 2]; 2], value: won, raw: won, step: 0, outcome: won, group, turn: b.turn.min(255) as u8, weight: 1.0, alive: [255; 2 * crate::enc::N] }, &mut f[0]).unwrap();
        f[1].write_all(raw(&Seen { b: *b, who: who as u32, c: c[who], group })).unwrap();
    }
}
/// A choice someone made, as it lies in memory (for this program's own use).
#[derive(Copy, Clone)]
pub struct Seen { pub b: Battle, pub who: u32, pub c: Choice, pub group: u32 }
fn raw(s: &Seen) -> &[u8] { unsafe { std::slice::from_raw_parts(s as *const Seen as *const u8, std::mem::size_of::<Seen>()) } }
/// Reads back what the same build wrote.
pub fn read_raw(path: &str) -> Vec<Seen> { let d = std::fs::read(path).unwrap(); let n = std::mem::size_of::<Seen>(); assert!(d.len() % n == 0, "written by another build"); d.chunks(n).map(|c| unsafe { std::ptr::read_unaligned(c.as_ptr() as *const Seen) }).collect() }
