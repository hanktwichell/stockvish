//! Builds teams by evolution against a gauntlet: `teambuild POOL GAUNTLET OUT [key=value...]`
//! keys: gens (30), pop (32), games (240 per team per generation), threads (4), player (quick), seed (1),
//!       hof (1: add each generation's best to the opponents), start (a team file to seed the population).
//! A team is six sets from POOL (tools/set_pool.js) under Species and Item Clause, at most two Mega Stones.
//! Fitness: score in games against GAUNTLET's teams (and the hall of fame), both sides played by `player`,
//! with the same opponents and seeds for every team of a generation. Writes the best teams to OUT, best first.
use std::collections::HashMap;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::Mutex;
use vgc::dex::*;
use vgc::rng::{Rng, Xoshiro};
use vgc::search::player::{from_spec, Player};
use vgc::sim::Ctx;
use vgc::state::*;
use vgc::team::{parse_team_file, to_paste, PokemonSet};

fn play(a: &mut dyn Player, b: &mut dyn Player, t0: &[PokemonSet], t1: &[PokemonSet], seed: u64) -> f32 {
    let mut battle = Battle::new([t0, t1]);
    let mut rng = Xoshiro::new(seed);
    let mut cx = Ctx::new(&mut rng);
    let picks = [a.team_preview(&battle, 0), b.team_preview(&battle, 1)];
    battle.team_preview(&mut cx, picks);
    let mut steps = 0;
    while !battle.ended && steps < 300 {
        steps += 1;
        let c0 = a.choose(&battle, 0);
        let c1 = b.choose(&battle, 1);
        battle.choose(&mut cx, [c0, c1]);
    }
    match battle.winner {
        Some(0) => 1.0,
        Some(_) => 0.0,
        None => 0.5,
    }
}

#[derive(Clone)]
struct Entry {
    set: PokemonSet,
    usage: f64,
}

fn num(s: &PokemonSet) -> i32 {
    dex().sp(s.species).num
}
fn is_stone(s: &PokemonSet) -> bool {
    !dex().item(s.item).mega_stone.is_empty()
}

fn valid(team: &[PokemonSet]) -> bool {
    let mut nums = vec![];
    let mut items = vec![];
    let mut stones = 0;
    for s in team {
        if nums.contains(&num(s)) || (s.item != NO_ITEM && items.contains(&s.item)) {
            return false;
        }
        nums.push(num(s));
        items.push(s.item);
        stones += is_stone(s) as u32;
    }
    stones <= 2 && team.len() == 6
}

fn key(team: &[PokemonSet]) -> String {
    let mut v: Vec<String> = team.iter().map(|s| s.short()).collect();
    v.sort();
    v.join("|")
}

fn draw_entry<'a>(pool: &'a [Entry], rng: &mut Xoshiro) -> &'a Entry {
    let tot: f64 = pool.iter().map(|e| e.usage + 0.02).sum();
    let mut u = rng.next_f64() * tot;
    for e in pool {
        u -= e.usage + 0.02;
        if u < 0.0 {
            return e;
        }
    }
    &pool[pool.len() - 1]
}

fn random_team(pool: &[Entry], rng: &mut Xoshiro) -> Vec<PokemonSet> {
    loop {
        let mut t: Vec<PokemonSet> = vec![];
        for _ in 0..200 {
            if t.len() == 6 {
                break;
            }
            let e = draw_entry(pool, rng);
            let mut c = t.clone();
            c.push(e.set.clone());
            let ok = {
                let mut nums: Vec<i32> = c.iter().map(num).collect();
                nums.sort();
                nums.dedup();
                let mut items: Vec<ItemId> = c.iter().map(|s| s.item).collect();
                items.sort();
                items.dedup();
                nums.len() == c.len() && items.len() == c.len() && c.iter().filter(|s| is_stone(s)).count() <= 2
            };
            if ok {
                t = c;
            }
        }
        if valid(&t) {
            return t;
        }
    }
}

fn mutate(team: &[PokemonSet], pool: &[Entry], rng: &mut Xoshiro) -> Vec<PokemonSet> {
    for _ in 0..500 {
        let mut t = team.to_vec();
        let kind = rng.random(10);
        if kind < 6 {
            // replace a member
            let i = rng.random(6) as usize;
            t[i] = draw_entry(pool, rng).set.clone();
        } else if kind < 8 {
            // another pool variant (item) of a member's species
            let i = rng.random(6) as usize;
            let vars: Vec<&Entry> = pool.iter().filter(|e| e.set.species == t[i].species && e.set != t[i]).collect();
            if vars.is_empty() {
                continue;
            }
            t[i] = vars[rng.random(vars.len() as u32) as usize].set.clone();
        } else {
            // swap two members' items
            let i = rng.random(6) as usize;
            let j = rng.random(6) as usize;
            if i == j || is_stone(&t[i]) || is_stone(&t[j]) {
                continue;
            }
            let x = t[i].item;
            t[i].item = t[j].item;
            t[j].item = x;
        }
        if valid(&t) && key(&t) != key(team) {
            return t;
        }
    }
    team.to_vec()
}

fn crossover(a: &[PokemonSet], b: &[PokemonSet], rng: &mut Xoshiro) -> Option<Vec<PokemonSet>> {
    let mut all: Vec<PokemonSet> = a.to_vec();
    all.extend(b.iter().cloned());
    for _ in 0..50 {
        let mut t: Vec<PokemonSet> = vec![];
        // keep 3 of a, then fill from b
        let mut idx: Vec<usize> = (0..6).collect();
        for i in (1..6).rev() {
            let j = rng.random(i as u32 + 1) as usize;
            idx.swap(i, j);
        }
        for &i in idx.iter().take(3) {
            t.push(a[i].clone());
        }
        for s in b {
            if t.len() == 6 {
                break;
            }
            let mut c = t.clone();
            c.push(s.clone());
            if c.len() < 6 || valid(&c) {
                let nums: std::collections::HashSet<i32> = c.iter().map(num).collect();
                let items: std::collections::HashSet<ItemId> = c.iter().map(|s| s.item).collect();
                if nums.len() == c.len() && items.len() == c.len() && c.iter().filter(|s| is_stone(s)).count() <= 2 {
                    t = c;
                }
            }
        }
        if valid(&t) {
            return Some(t);
        }
    }
    None
}

fn main() {
    let args: Vec<String> = std::env::args().collect();
    if args.len() < 4 {
        eprintln!("usage: teambuild POOL GAUNTLET OUT [gens=30] [pop=32] [games=240] [threads=4] [player=quick] [seed=1] [hof=1] [start=FILE]");
        return;
    }
    let kv: HashMap<String, String> =
        args[4..].iter().filter_map(|a| a.split_once('=').map(|(k, v)| (k.to_string(), v.to_string()))).collect();
    let get = |k: &str, d: &str| kv.get(k).cloned().unwrap_or_else(|| d.to_string());
    let gens: usize = get("gens", "30").parse().unwrap();
    let popn: usize = get("pop", "32").parse().unwrap();
    let games: usize = get("games", "240").parse().unwrap();
    let threads: usize = get("threads", "4").parse().unwrap();
    let player = get("player", "quick");
    let seed: u64 = get("seed", "1").parse().unwrap();
    let hof_on = get("hof", "1") == "1";

    let pool: Vec<Entry> = parse_team_file(&std::fs::read_to_string(&args[1]).unwrap())
        .unwrap()
        .into_iter()
        .map(|(name, sets)| Entry { set: sets[0].clone(), usage: name.split_whitespace().last().and_then(|x| x.parse().ok()).unwrap_or(0.0) })
        .collect();
    let gauntlet: Vec<Vec<PokemonSet>> =
        parse_team_file(&std::fs::read_to_string(&args[2]).unwrap()).unwrap().into_iter().map(|x| x.1).collect();
    eprintln!("{} pool sets, {} gauntlet teams, player {player}", pool.len(), gauntlet.len());
    let mut rng = Xoshiro::new(seed);
    let mut pop: Vec<Vec<PokemonSet>> = vec![];
    if let Some(f) = kv.get("start") {
        for (_, t) in parse_team_file(&std::fs::read_to_string(f).unwrap()).unwrap() {
            if valid(&t) && pop.len() < popn {
                pop.push(t);
            }
        }
    }
    while pop.len() < popn {
        pop.push(random_team(&pool, &mut rng));
    }
    let mut hof: Vec<Vec<PokemonSet>> = vec![];
    // running fitness per team key: (score sum, games)
    let mut record: HashMap<String, (f64, usize)> = HashMap::new();
    for gen in 0..gens {
        // opponents for this generation: gauntlet teams and the hall of fame, the same for every team
        let mut opps: Vec<&Vec<PokemonSet>> = gauntlet.iter().collect();
        opps.extend(hof.iter());
        let gseed = rng.next_u64();
        let schedule: Vec<(usize, u64)> = (0..games)
            .map(|g| {
                let mut r = Xoshiro::new(gseed ^ (g as u64).wrapping_mul(0x9E3779B97F4A7C15));
                // half the games against the hall of fame once it has members
                let o = if !hof.is_empty() && g % 4 == 3 {
                    gauntlet.len() + r.random(hof.len() as u32) as usize
                } else {
                    r.random(gauntlet.len() as u32) as usize
                };
                (o, r.next_u64())
            })
            .collect();
        let jobs: Vec<(usize, usize)> = (0..pop.len()).flat_map(|t| (0..games).map(move |g| (t, g))).collect();
        let next = AtomicUsize::new(0);
        let scores = Mutex::new(vec![0f64; pop.len()]);
        std::thread::scope(|s| {
            for _ in 0..threads {
                s.spawn(|| loop {
                    let k = next.fetch_add(1, Ordering::SeqCst);
                    if k >= jobs.len() {
                        break;
                    }
                    let (t, g) = jobs[k];
                    let (o, sd) = schedule[g];
                    let mut pa = from_spec(&player, sd ^ 0x55);
                    let mut pb = from_spec(&player, sd ^ 0xAA);
                    let v = if g % 2 == 0 {
                        play(pa.as_mut(), pb.as_mut(), &pop[t], opps[o], sd)
                    } else {
                        1.0 - play(pb.as_mut(), pa.as_mut(), opps[o], &pop[t], sd)
                    };
                    scores.lock().unwrap()[t] += v as f64;
                });
            }
        });
        let scores = scores.into_inner().unwrap();
        for (t, team) in pop.iter().enumerate() {
            let e = record.entry(key(team)).or_insert((0.0, 0));
            e.0 += scores[t];
            e.1 += games;
        }
        // rank by this generation's score (same opponents and seeds), ties by the running record
        let mut order: Vec<usize> = (0..pop.len()).collect();
        let fit = |t: usize| {
            let r = record[&key(&pop[t])];
            0.5 * scores[t] / games as f64 + 0.5 * r.0 / r.1 as f64
        };
        order.sort_by(|&a, &b| fit(b).partial_cmp(&fit(a)).unwrap());
        let best = order[0];
        let r = record[&key(&pop[best])];
        eprintln!(
            "gen {gen}: best {:.3} (this gen {:.3}, {} games) median {:.3}  {}",
            r.0 / r.1 as f64,
            scores[best] / games as f64,
            r.1,
            scores[order[order.len() / 2]] / games as f64,
            pop[best].iter().map(|s| dex().sp(s.species).name.clone()).collect::<Vec<_>>().join(" / ")
        );
        if hof_on && !hof.iter().any(|h| key(h) == key(&pop[best])) {
            hof.push(pop[best].clone());
        }
        // next generation: the best quarter survives, the rest are their children
        let elite: Vec<Vec<PokemonSet>> = order.iter().take((popn / 4).max(2)).map(|&i| pop[i].clone()).collect();
        let mut next_pop = elite.clone();
        let mut seen: Vec<String> = next_pop.iter().map(|t| key(t)).collect();
        let mut tries = 0;
        while next_pop.len() < popn && tries < 10_000 {
            tries += 1;
            let a = &elite[rng.random(elite.len() as u32) as usize];
            let child = if rng.random(4) == 0 {
                let b = &elite[rng.random(elite.len() as u32) as usize];
                match crossover(a, b, &mut rng) {
                    Some(c) => c,
                    None => continue,
                }
            } else {
                let mut c = mutate(a, &pool, &mut rng);
                if rng.random(3) == 0 {
                    c = mutate(&c, &pool, &mut rng);
                }
                c
            };
            if !seen.contains(&key(&child)) {
                seen.push(key(&child));
                next_pop.push(child);
            }
        }
        // the best teams so far, written every generation so a run cut short still leaves its results
        {
            let mut out = String::new();
            for (rank, &i) in order.iter().enumerate().take(10) {
                let r = record[&key(&pop[i])];
                out.push_str(&format!(
                    "=== [gen9championsvgc2026regmd] built-{:02} score {:.3} over {} games ===\n\n{}\n",
                    rank + 1,
                    r.0 / r.1 as f64,
                    r.1,
                    to_paste(&pop[i])
                ));
            }
            std::fs::write(&args[3], out).unwrap();
        }
        if gen + 1 < gens {
            pop = next_pop;
        } else {
            eprintln!("wrote {}", &args[3]);
        }
    }
}
