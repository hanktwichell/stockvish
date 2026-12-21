//! Our simulator against real games: for each turn of the logged games (`tools/logs/ingest.js` records) whose next
//! turn is also recorded, plays both sides' real choices through the sim N times and checks each Pokémon's HP at the
//! next turn's start against the range the samples gave. A turn where the game's HP falls outside every sample (by
//! more than the margin) is flagged; the moves used in flagged turns, against how often they are used at all, point
//! at the sim's mistakes (or the inferred sets' when the opponent's sets were guessed).
//!
//!   logcheck RECORDS.jsonl [n=48] [margin=0.07] [show=20]
//!
//! Skipped: turns with a pivot (U-turn and kin: the sim stops at the mid-turn switch), turns a choice can't be read.
use std::collections::{BTreeMap, HashMap};
use std::io::BufRead;
use vgc::dex::dex;
use vgc::logmatch::match_act;
use vgc::position::from_json;
use vgc::rng::Xoshiro;
use vgc::sim::choice::{Choice, SlotChoice};
use vgc::search::advance;
use vgc::sim::Ctx;
use vgc::state::{Battle, Pos};

const PIVOTS: [&str; 8] = ["uturn", "voltswitch", "partingshot", "flipturn", "teleport", "chillyreception", "shedtail", "batonpass"];

fn choice_of(b: &Battle, side: usize, acts: &serde_json::Value) -> Option<Choice> {
    let mut slots = [SlotChoice::Pass; 2];
    for k in 0..2 {
        let opts = b.slot_options(side, k, false);
        if opts.is_empty() {
            continue;
        }
        slots[k] = opts[0];
        if opts.len() >= 2 && b.is_active_alive(Pos::new(side, k)) {
            slots[k] = opts[match_act(b, side, k, &opts, &acts[side][k]).ok()?];
        }
    }
    b.legal_choices(side, false).into_iter().find(|c| c.slots == slots)
}

fn main() {
    let a: Vec<String> = std::env::args().collect();
    let kv = |k: &str, d: f64| -> f64 {
        a.iter().find_map(|x| x.strip_prefix(&format!("{k}=")).and_then(|v| v.parse().ok())).unwrap_or(d)
    };
    let n = kv("n", 48.0) as usize;
    let margin = kv("margin", 0.07) as f32;
    let show = kv("show", 20.0) as usize;
    let only: Option<String> = a.iter().find_map(|x| x.strip_prefix("move=")).map(|x| x.to_string());
    let trace: Option<(String, i64)> = a.iter().find_map(|x| x.strip_prefix("trace=")).and_then(|x| {
        let (g, t) = x.rsplit_once(':')?;
        Some((g.to_string(), t.parse().ok()?))
    });
    // the records, by game and turn
    let mut games: HashMap<String, BTreeMap<i64, serde_json::Value>> = HashMap::new();
    for line in std::io::BufReader::new(std::fs::File::open(&a[1]).unwrap()).lines() {
        let Ok(v) = serde_json::from_str::<serde_json::Value>(&line.unwrap()) else { continue };
        let g = v["g"].as_str().unwrap_or("").to_string();
        let t = v["turn"].as_i64().unwrap_or(0);
        games.entry(g).or_default().insert(t, v);
    }
    let (mut checked, mut flagged, mut skipped) = (0u64, 0u64, 0u64);
    let mut used: HashMap<String, (u64, u64)> = HashMap::new(); // move -> (turns used, flagged turns used)
    let mut examples: Vec<String> = vec![];
    let mut keys: Vec<&String> = games.keys().collect();
    keys.sort();
    for g in keys {
        let turns = &games[g];
        for (t, v) in turns {
            let Some(next) = turns.get(&(t + 1)) else { continue };
            let (Ok(p0), Ok(p1)) = (from_json(&v["state"]), from_json(&next["state"])) else {
                skipped += 1;
                continue;
            };
            let b = p0.battle;
            if b.ended {
                continue;
            }
            let moves: Vec<String> = (0..2)
                .flat_map(|s| (0..2).map(move |k| (s, k)))
                .filter_map(|(s, k)| v["acts"][s][k]["move"].as_str().map(|m| m.to_lowercase().replace([' ', '-', '\''], "")))
                .collect();
            if moves.iter().any(|m| PIVOTS.contains(&m.as_str())) {
                skipped += 1;
                continue;
            }
            let (Some(c0), Some(c1)) = (choice_of(&b, 0, &v["acts"]), choice_of(&b, 1, &v["acts"])) else {
                skipped += 1;
                continue;
            };
            if trace.as_ref().is_some_and(|(tg, tt)| tg == g && tt == t) {
                let d = dex();
                for s in 0..2 {
                    for i in 0..b.sides[s].n as usize {
                        let m = &b.sides[s].mons[i];
                        let mv: Vec<&str> = m.moves[..m.nmoves as usize].iter().map(|&x| d.mv(x).name.as_str()).collect();
                        println!(
                            "p{} {} @ {} [{}] {:?} stats {:?} hp {}/{} active {}",
                            s + 1,
                            d.species[m.species as usize].name,
                            d.items[m.item as usize].name,
                            d.abilities[m.ability as usize].name,
                            mv,
                            m.stats,
                            m.hp,
                            m.maxhp,
                            m.active
                        );
                    }
                }
                println!("choices {:?} {:?}", c0, c1);
                for k in 0..4u64 {
                    let mut x = b;
                    let mut log = vec![];
                    let mut r = Xoshiro::new(k + 7);
                    let mut cx = Ctx::with_log(&mut r, &mut log);
                    advance(&mut x, &mut cx, [c0, c1]);
                    println!("--- sample {k}");
                    for l in log {
                        println!("  {l}");
                    }
                }
            }
            // each Pokémon's HP fraction after the turn, per sample
            let mut lo = [[f32::MAX; 6]; 2];
            let mut hi = [[f32::MIN; 6]; 2];
            let mut rng = Xoshiro::new(0x51A7 ^ (*t as u64) ^ (g.len() as u64) << 20);
            let ok = true;
            for _ in 0..n {
                let mut x = b;
                let mut cx = Ctx::new(&mut rng);
                advance(&mut x, &mut cx, [c0, c1]);
                for s in 0..2 {
                    for i in 0..x.sides[s].n as usize {
                        let f = x.sides[s].mons[i].hp_fraction();
                        lo[s][i] = lo[s][i].min(f);
                        hi[s][i] = hi[s][i].max(f);
                    }
                }
            }
            if !ok {
                skipped += 1;
                continue;
            }
            checked += 1;
            let nb = &p1.battle;
            let mut bad: Vec<String> = vec![];
            for s in 0..2 {
                for i in 0..b.sides[s].n as usize {
                    let m = &b.sides[s].mons[i];
                    // the same Pokémon in the next record
                    let Some(j) = (0..nb.sides[s].n as usize).find(|&j| nb.sides[s].mons[j].species == m.species) else { continue };
                    let real = nb.sides[s].mons[j].hp_fraction();
                    if real < lo[s][i] - margin || real > hi[s][i] + margin {
                        bad.push(format!(
                            "p{} {}: game {:.0}%, sim {:.0}-{:.0}%",
                            s + 1,
                            dex().species[m.species as usize].name,
                            100.0 * real,
                            100.0 * lo[s][i],
                            100.0 * hi[s][i]
                        ));
                    }
                }
            }
            let mut uniq = moves.clone();
            uniq.sort();
            uniq.dedup();
            for m in &uniq {
                used.entry(m.clone()).or_default().0 += 1;
            }
            if !bad.is_empty() {
                flagged += 1;
                for m in &uniq {
                    used.entry(m.clone()).or_default().1 += 1;
                }
                if examples.len() < show && only.as_ref().map_or(true, |o| uniq.contains(o)) {
                    examples.push(format!("{g} turn {t} [{}]: {}", moves.join(", "), bad.join("; ")));
                }
            }
        }
    }
    println!("{checked} turns checked, {flagged} flagged ({:.1}%), {skipped} skipped", 100.0 * flagged as f64 / checked.max(1) as f64);
    let base = flagged as f64 / checked.max(1) as f64;
    let mut rows: Vec<(&String, &(u64, u64))> = used.iter().filter(|(_, c)| c.0 >= 8).collect();
    rows.sort_by(|x, y| {
        let rx = x.1 .1 as f64 / x.1 .0 as f64;
        let ry = y.1 .1 as f64 / y.1 .0 as f64;
        ry.partial_cmp(&rx).unwrap()
    });
    println!("\nMoves by the share of their turns flagged (used in 8+ turns; all turns {:.1}%):", 100.0 * base);
    for (m, (u, f)) in rows.iter().take(30) {
        println!("  {:<18} {:>4}/{:<4} {:5.1}%", m, f, u, 100.0 * *f as f64 / *u as f64);
    }
    println!("\nExamples:");
    for e in examples {
        println!("  {e}");
    }
}
