//! Self-play with search: `gen JUDGE TEAMS OUT.rec GAMES THREADS SEED [key=value ...]`. JUDGE: a network file or `rules`.
//! Keys: td (see below), steps, mine (both root menus), inner, extra, explore, eps (share of random moves), psub (preview plans a side),
//! full (share of decisions searched in full and used to teach the choices; the rest get fsteps steps on menus of fmine
//! and teach the value alone). Every decision is searched once with both sides' sets open; one search gives both
//! sides' strategies. A record is written from one side's view, drawn at random.
use metagross::{feat::Feat, player, preview, rec, search::*};
use std::io::Write;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::Mutex;
use std::time::{Duration, Instant};
use vgc::rng::{Rng, Xoshiro};
use vgc::sim::{choice::Choice, Ctx};
use vgc::state::*;

fn main() {
    let a: Vec<String> = std::env::args().collect();
    if a.len() < 7 { eprintln!("gen JUDGE TEAMS OUT.rec GAMES THREADS SEED [key=value ...]"); std::process::exit(2); }
    let get = |k: &str, d: f32| a.iter().skip(7).find_map(|x| x.strip_prefix(&format!("{k}="))).map_or(d, |x| x.parse().unwrap());
    let teams = vgc::team::parse_team_file(&std::fs::read_to_string(&a[2]).unwrap()).unwrap();
    let (games, threads, seed): (usize, usize, u64) = (a[4].parse().unwrap(), a[5].parse().unwrap(), a[6].parse().unwrap());
    let p = Params { mine: get("mine", 12.0) as usize, theirs: get("mine", 12.0) as usize, inner: get("inner", 4.0) as usize, steps: get("steps", 16.0) as usize, extra: get("extra", 2.0) as usize, explore: get("explore", 0.4), time: Duration::from_secs(60), ..Params::default() };
    let q = Params { mine: get("fmine", 6.0) as usize, theirs: get("fmine", 6.0) as usize, steps: get("fsteps", 2.0) as usize, extra: 0, ..p.clone() };
    let (full, eps, psub) = (get("full", 1.0), get("eps", 0.03), get("psub", 16.0) as usize);
    // td=L: the value to learn is not this position's own search and the result apart, but the later searches of the same game, each
    // step counting L of the one before, and then the result (written to both value fields). 0: off.
    let td = get("td", 0.0);
    // open=K: in a share `openp` of the games the first 1..K turns are not all played from the search: each side, with an even chance,
    // draws its move from another network's priors instead (hnet=FILE, e.g. the human-like one; without it, from all legal choices).
    // Those turns are not recorded: their outcome would include a move the search would not make. What follows is recorded as ever, so
    // the network learns to judge positions that its own play would not have reached, with values that are still its own play's.
    let (open, openp) = (get("open", 0.0) as usize, get("openp", 0.5));
    // hnet may be given more than once: each such game draws one of them.
    let hnet: Vec<String> = a[7..].iter().filter_map(|x| x.strip_prefix("hnet=")).map(str::to_string).collect();
    // more=FILE:SHARE: each side's team comes from that file instead, with that chance (may be given more than once). odd: percent of
    // previews played at random from all legal ones.
    let more: Vec<(Vec<_>, f64)> = a[7..].iter().filter_map(|x| x.strip_prefix("more=")).map(|x| { let (f, s) = x.rsplit_once(':').expect("more=FILE:SHARE"); (vgc::team::parse_team_file(&std::fs::read_to_string(f).unwrap()).unwrap(), s.parse().unwrap()) }).collect();
    let odd = get("odd", 15.0) as u32;
    // starts=FILE: a share `startp` of the games does not begin at the team preview but from one of these positions (src/starts.rs), drawn anew each game.
    let starts: Vec<Battle> = a[7..].iter().find_map(|x| x.strip_prefix("starts=")).map_or(vec![], metagross::starts::load);
    let startp = get("startp", 0.5);
    let out = Mutex::new(std::io::BufWriter::with_capacity(1 << 22, std::fs::File::create(&a[3]).unwrap()));
    let next = AtomicUsize::new(0);
    let t0 = Instant::now();
    let sum = Mutex::new([0f64; 8]);
    std::thread::scope(|sc| for _ in 0..threads { let (out, next, sum, teams, p, q, name, hnet, starts, more) = (&out, &next, &sum, &teams, &p, &q, &a[1], &hnet, &starts, &more); sc.spawn(move || {
        let mut judge = player::judge(name);
        let mut others: Vec<_> = hnet.iter().map(|h| player::judge(h)).collect();
        loop {
            let g = next.fetch_add(1, Ordering::SeqCst);
            if g >= games { break; }
            let mut r = Xoshiro::new(seed.wrapping_mul(1_000_003).wrapping_add(g as u64));
            let mut team = || {
                let mut z = if more.is_empty() { 1.0 } else { r.next_f64() };
                for (l, s) in more { if z < *s { return &l[r.random(l.len() as u32) as usize].1 } z -= s; }
                &teams[r.random(teams.len() as u32) as usize].1
            };
            let (x, y) = (team(), team());
            let b0 = Battle::new([x, y]);
            let given = !starts.is_empty() && r.next_f64() < startp as f64;
            let mut b = if given { starts[r.random(starts.len() as u32) as usize] } else {
            let f = preview::preview(judge.as_mut(), &[(1.0, b0)], 0, Duration::ZERO, p, psub, r.next_u64());
            let mut pick = |m: &[(vgc::sim::choice::TeamChoice, f32)]| if r.random(100) < odd { m[r.random(m.len() as u32) as usize].0 } else { preview::take(m, 0.0, &mut r) };
            let picks = [pick(&f.mix), pick(&f.theirs)];
            preview::start(&b0, picks, r.next_u64()) };
            let mut gr = Xoshiro::new(r.next_u64());
            let mut hist: Vec<(Battle, [Vec<(Choice, f32)>; 2], f32, bool)> = vec![];
            let mut n = 0;
            let dev = if !given && open > 0 && r.next_f64() < openp as f64 { 1 + r.random(open as u32) as usize } else { 0 };
            let who = if others.len() > 1 { r.random(others.len() as u32) as usize } else { 0 };
            while !b.ended && n < 200 {
                n += 1;
                let l = [0, 1].map(|s| b.legal_choices(s, true));
                let mut ch = [l[0][0], l[1][0]];
                if l[0].len() * l[1].len() > 1 {
                    let deep = r.next_f64() < full as f64;
                    let f = Search::new(judge.as_mut(), if deep { p } else { q }.clone(), r.next_u64()).run(&[(1.0, b)], 0, None);
                    let m = [f.mix, f.theirs.into_iter().next().unwrap()];
                    for s in 0..2 { ch[s] = if r.next_f64() < eps as f64 { l[s][r.random(l[s].len() as u32) as usize] } else { take(&m[s], 0.0, &mut r) } }
                    let mut off = false;
                    if n <= dev {
                        let pri = others.get_mut(who).map(|o| o.see(&b, true));
                        for s in 0..2 { if r.random(2) == 0 { off = true; ch[s] = match &pri { Some(x) if x.legal[s].len() == l[s].len() => x.legal[s][draw(&x.prior[s], &mut r)], _ => l[s][r.random(l[s].len() as u32) as usize] } } }
                    }
                    if !off { hist.push((b, m, f.value, deep)); }
                }
                b.choose(&mut Ctx::new(&mut gr), ch);
            }
            if !b.ended { continue; }
            let z0 = match b.winner { Some(0) => 1.0, Some(_) => 0.0, None => 0.5 };
            let left = [0, 1].map(|s| (b.pokemon_left(s) as f32 / 4.0, (0..b.sides[s].n as usize).map(|i| b.sides[s].mons[i].hp_fraction()).sum::<f32>() / 4.0));
            let mut buf = vec![];
            let mut e = [0f64; 8]; e[0] = 1.0; e[1] = b.turn as f64;
            // side 0's value to learn at each recorded position, from the end backwards
            let mut goal = vec![z0; hist.len()];
            if td > 0.0 { for i in (0..hist.len().saturating_sub(1)).rev() { goal[i] = (1.0 - td) * hist[i + 1].2 + td * goal[i + 1] } }
            for (hi, (pos, m, v, deep)) in hist.iter().enumerate() {
                let persp = r.random(2) as usize;
                let ft = Feat::new(pos, persp, true);
                let mg = [rec::marginals(&ft, persp, &m[persp]), rec::marginals(&ft, 1 - persp, &m[1 - persp])];
                let (zt, vt) = if td > 0.0 { (goal[hi], goal[hi]) } else { (z0, *v) };
                let (z, v) = if persp == 0 { (zt, vt) } else { (1.0 - zt, 1.0 - vt) };
                rec::write(&ft, &rec::Target { op: [&mg[0][0], &mg[0][1], &mg[1][0], &mg[1][1]], pol: [*deep, *deep], z, v, aux: [left[persp].0, left[1 - persp].0, left[persp].1 - left[1 - persp].1], turn: pos.turn.min(255) as u8 }, &mut buf);
                let v0 = hist[hi].2;
                e[2] += 1.0; e[3] += ((v0 - z0) as f64).powi(2);
                if pos.turn <= 1 { e[4] += 1.0; e[5] += ((v0 - z0) as f64).powi(2) }
            }
            out.lock().unwrap().write_all(&buf).unwrap();
            let mut t = sum.lock().unwrap();
            for i in 0..8 { t[i] += e[i] }
            if t[0] as usize % 1000 == 0 { eprintln!("{} games, {:.1} a second", t[0], t[0] / t0.elapsed().as_secs_f64()) }
        }
    }); });
    out.into_inner().unwrap().flush().unwrap();
    let t = sum.into_inner().unwrap();
    println!("{} games, {:.1} turns, {} records, {:.1} games a second; squared error of the searched value {:.4}, on turns 0-1 {:.4}", t[0], t[1] / t[0], t[2], t[0] / t0.elapsed().as_secs_f64(), t[3] / t[2], t[5] / t[4].max(1.0));
}
