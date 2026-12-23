//! Which version of the same teams wins more: any change of items, moves or stat points. (`tyranitar duel` compares stat
//! points only: it takes nothing else from the second file.)
//!
//!   versions OPPONENTS GAMES SEED [pilot=strong|best|fast] [out=FILE] FIRST OTHER...
//!
//! Each file has the same teams, in the same order, with the same Pokémon in the same places. In each of a team's GAMES every
//! version meets the same opponent with the same fours and dice. Printed: every version's win rate, then what each won over
//! each one before it, over all teams (± one standard error, between teams) and over the teams where the two differ.
//! `out`: every version's win rate for each team, tab separated.
use std::sync::atomic::{AtomicUsize, Ordering};
use tyranitar::{battle::*, bring::*, pilot::*, rng::Rng, team::*};

const THREADS: usize = 4;
/// As in sets.rs: as good as Tyranitar's BEST at five times the speed.
const STRONG: Width = Width { one: 9, joint: 16, deep: false, rounds: 3 };
/// Quick games to learn what to bring.
const SCOUT: usize = 64;

fn read(file: &str) -> Vec<Team> {
    let (t, bad) = parse_teams(&std::fs::read_to_string(file).unwrap(), file);
    assert!(bad.is_empty(), "{file}: {bad:?}");
    t
}
fn mean(v: &[f64]) -> (f64, f64) {
    let (n, m) = (v.len() as f64, v.iter().sum::<f64>() / v.len() as f64);
    (m, (v.iter().map(|x| (x - m).powi(2)).sum::<f64>() / (n - 1.0).max(1.0) / n).sqrt())
}

fn main() {
    let (opts, a): (Vec<String>, Vec<String>) = std::env::args().skip(1).partition(|x| x.starts_with("pilot=") || x.starts_with("out="));
    let width = match opts.iter().find_map(|x| x.strip_prefix("pilot=")) { Some("fast") => FAST, Some("best") => BEST, _ => STRONG };
    let (games, seed) = (a[1].parse::<usize>().unwrap(), a[2].parse::<u64>().unwrap());
    let mons = |t: &Team| t.sets.iter().map(Mon::new).collect::<Vec<Mon>>();
    let foes: Vec<Vec<Mon>> = read(&a[0]).iter().map(mons).filter(|t| t.len() == 6).collect();
    let teams: Vec<Vec<Team>> = a[3..].iter().map(|f| read(f)).collect();
    let n = teams[0].len();
    for t in &teams {
        assert_eq!(t.len(), n);
        for (x, y) in t.iter().zip(&teams[0]) { assert!(x.name == y.name && x.sets.iter().zip(&y.sets).all(|(p, q)| p.species == q.species), "{}: not the same Pokémon", x.name); }
    }
    let all: Vec<Vec<Vec<Mon>>> = teams.iter().map(|t| t.iter().map(mons).collect()).collect();
    let next = AtomicUsize::new(0);
    let mut won: Vec<(usize, Vec<f64>)> = std::thread::scope(|sc| {
        let work: Vec<_> = (0..THREADS).map(|_| sc.spawn(|| {
            let mut out = vec![];
            loop {
                let k = next.fetch_add(1, Ordering::Relaxed);
                if k >= n { return out; }
                let mut r = Rng::new((seed << 32 | k as u64).wrapping_mul(0xA24B_AED4_963E_E407));
                let mut sum = vec![0.0; all.len()];
                // Eight games an opponent. What to bring is learned with one of the versions, each in its turn.
                for g in 0..games.div_ceil(8) {
                    let foe = &foes[r.below(foes.len())];
                    let m = scout(&all[g % all.len()][k], foe, SCOUT, r.next());
                    for _ in 0..8 {
                        let (p, q, dice) = (m.draw(0, &mut r), m.draw(1, &mut r), r.next());
                        for (s, v) in sum.iter_mut().zip(&all) { *s += play(&pick(&v[k], &p), &pick(foe, &q), dice, [&WEIGHTS; 2], [width; 2]) as f64; }
                    }
                }
                out.push((k, sum.iter().map(|s| 100.0 * s / (games.div_ceil(8) * 8) as f64).collect()));
            }
        })).collect();
        work.into_iter().flat_map(|h| h.join().unwrap()).collect()
    });
    won.sort_by_key(|x| x.0);
    if let Some(f) = opts.iter().find_map(|x| x.strip_prefix("out=")) {
        std::fs::write(f, won.iter().map(|(k, v)| format!("{}\t{}\n", teams[0][*k].name, v.iter().map(|x| format!("{x:.2}")).collect::<Vec<_>>().join("\t"))).collect::<String>()).unwrap();
    }
    let differ = |i: usize, j: usize, k: usize| teams[i][k].sets.iter().zip(&teams[j][k].sets).any(|(p, q)| format!("{p:?}") != format!("{q:?}"));
    for (i, f) in a[3..].iter().enumerate() {
        println!("{f}: {:.1}% over {n} teams", mean(&won.iter().map(|x| x.1[i]).collect::<Vec<_>>()).0);
        for j in 0..i {
            let d: Vec<f64> = won.iter().map(|x| x.1[i] - x.1[j]).collect();
            let c: Vec<f64> = won.iter().filter(|x| differ(i, j, x.0)).map(|x| x.1[i] - x.1[j]).collect();
            let ((m, e), (cm, ce)) = (mean(&d), if c.is_empty() { (0.0, 0.0) } else { mean(&c) });
            println!("   over {}: {m:+.2} ±{e:.2}   ({} changed: {cm:+.2} ±{ce:.2}, {} up, {} down)", a[3 + j], c.len(), c.iter().filter(|&&x| x > 0.0).count(), c.iter().filter(|&&x| x < 0.0).count());
        }
    }
}
