//! Has a strong pilot compare versions of one Pokémon's set (scripts/check-sets.ts writes the questions).
//!
//!   sets REGULATION DATE SEED [pilot=strong|best|full|fast] < questions > answers
//!
//! A question is one line, tab separated: a name, how many blocks to play, the versions (split by "|"), then the teams the
//! Pokémon is on ("slot@paste", split by "|"; \x01 stands for a new line). In a block every version plays one game with the same
//! team, opponent, four brought (the Pokémon among them) and dice. The answer: name, blocks, the first version's win rate, then
//! for each other version what it won over the first and that number's error, as "won,error".
use std::io::{stdin, stdout, BufRead, Write};
use std::sync::atomic::{AtomicUsize, Ordering};
use tyranitar::{battle::*, bring::*, meta::*, pilot::*, rng::Rng, team::*};

const THREADS: usize = 4;
/// As good as Tyranitar's BEST (49.9% ±1.0 against it over 2,000 games) at five times the speed: three rounds of best answers
/// find the plays worth a place in the matrix, instead of playing out all 49 by 49. The quick pilot wins 23% against BEST.
const STRONG: Width = Width { one: 9, joint: 16, deep: false, rounds: 3 };

fn team(paste: &str) -> Option<Vec<Set>> {
    let (t, bad) = parse_teams(&paste.replace('\x01', "\n"), "x");
    (t.len() == 1 && bad.is_empty()).then(|| t[0].sets.clone())
}
struct Home { slot: usize, mons: Vec<Mon> }

fn main() {
    let a: Vec<String> = std::env::args().collect();
    let (reg, asof, seed) = (&a[1], day(&a[2]), a[3].parse::<u64>().unwrap());
    let width = match a.iter().find_map(|x| x.strip_prefix("pilot=")) { Some("fast") => FAST, Some("full") => FULL, Some("best") => BEST, _ => STRONG };
    let meta = Meta::load().unwrap();
    let field = meta.field(&usage(&meta.events, asof, reg, PARAMS), 300, 31 + seed, &|_| true);
    let foes: Vec<Vec<Mon>> = field.iter().map(|t| t.sets.iter().map(Mon::new).collect()).collect();
    let all = plans(6);
    for line in stdin().lock().lines() {
        let line = line.unwrap();
        let f: Vec<&str> = line.split('\t').collect();
        let blocks: usize = f[1].parse().unwrap();
        // the same for a Pokémon every time it's asked with this seed, whatever else is asked
        let own = f[0].bytes().fold(seed.wrapping_mul(0x9E37_79B9_7F4A_7C15), |h, b| (h ^ b as u64).wrapping_mul(0x100_0000_01B3));
        let mut r = Rng::new(own);
        let versions: Option<Vec<Mon>> = f[2].split('|').map(|p| team(p).map(|t| Mon::new(&t[0]))).collect();
        // teammates get spreads players use with their natures, as opponents do
        let homes: Vec<Home> = f[3].split('|').filter_map(|x| { let (k, p) = x.split_once('@')?; let t = team(p)?; (t.len() == 6).then(|| Home { slot: k.parse().unwrap(), mons: t.iter().map(|s| { let mut s = s.clone(); s.spread = meta.fill(&s, &mut r); Mon::new(&s) }).collect() }) }).collect();
        let Some(versions) = versions.filter(|_| !homes.is_empty()) else { println!("{}\t0", f[0]); continue };
        let next = AtomicUsize::new(0);
        let games: Vec<(usize, Vec<f32>)> = std::thread::scope(|sc| {
            let work: Vec<_> = (0..THREADS).map(|_| sc.spawn(|| {
                let mut out = vec![];
                loop {
                    let k = next.fetch_add(1, Ordering::Relaxed);
                    if k >= blocks { return out; }
                    let mut r = Rng::new(own ^ (k as u64 + 1).wrapping_mul(0xA24B_AED4_963E_E407));
                    let (home, foe) = (&homes[k % homes.len()], r.below(foes.len()));
                    let with: Vec<&Plan> = all.iter().filter(|p| p.contains(&(home.slot as u8))).collect();
                    let (p, q, dice) = (*with[r.below(with.len())], all[r.below(all.len())], r.next());
                    let (mut us, them) = (pick(&home.mons, &p), pick(&foes[foe], &q));
                    let at = p.iter().position(|&i| i as usize == home.slot).unwrap();
                    out.push((foe, versions.iter().map(|v| { us[at] = *v; play(&us, &them, dice, [&WEIGHTS; 2], [width; 2]) }).collect()));
                }
            })).collect();
            work.into_iter().flat_map(|h| h.join().unwrap()).collect()
        });
        let n = games.len() as f64;
        print!("{}\t{}\t{:.4}", f[0], games.len(), games.iter().map(|g| g.1[0] as f64).sum::<f64>() / n);
        for v in 1..versions.len() {
            // games against the same opponent go together
            let mut by = vec![(0.0, 0.0); foes.len()];
            for (foe, w) in &games { by[*foe].0 += (w[v] - w[0]) as f64; by[*foe].1 += 1.0; }
            let won = by.iter().map(|x| x.0).sum::<f64>() / n;
            print!("\t{:.5},{:.5}", won, by.iter().map(|x| (x.0 - won * x.1).powi(2)).sum::<f64>().sqrt() / n);
        }
        println!();
        let _ = stdout().flush();
    }
}
