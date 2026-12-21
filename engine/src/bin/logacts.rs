//! Training data for the human policy (`search::human`): for each choice a Pokémon made in the logged human games
//! (`tools/logs/ingest.js` records), the features of every legal option of that slot and which one was chosen.
//!
//!   logacts IN.jsonl OUT_PREFIX [KEEP_ONE_IN] [MIN_RATING] [--pairs]
//!
//! Writes OUT_PREFIX.x (f32 rows of `human::N` features, little-endian) and OUT_PREFIX.g (per row, two i32: the
//! decision's number and 1 if chosen) and OUT_PREFIX.id (per row, two i32: the Pokémon's base species and the
//! option's move, -1 a switch, -2 pass, -3 Struggle). A choice whose option can't be told (an unknown move, an ambiguous target)
//! is left out.
//!
//! With LOGACTS_SIDE_RATING=LO[:HI] set, only the choices of a side whose own rating is in [LO, HI) (0 for an
//! unrated player).
//! With --score, only the current model's log loss on the choices, and its top-1 accuracy: per Pokémon (the
//! option it gave the most probability) and per side's turn (the likeliest legal joint choice, when both slots'
//! acts matched).
//! In --score mode also the model's calibration on stalling moves (Protect and kin): the probability it gave them
//! against how often they were chosen, in bins of that probability.
//! With LOGACTS_SIDES=FILE (lines "BATTLE_ID SIDE", SIDE 0 for p1), only those sides' choices: e.g. the ladder
//! opponents' in our own games.
//! With --pairs, the data for the pair weights instead: for each side whose two Pokémon both chose, every legal
//! pair of their options, as OUT_PREFIX.px (f32 rows: the log of the current model's (data/human_policy.json)
//! probability of each, summed, then `human::PN` pair features) and OUT_PREFIX.pg (decision number, chosen).
use std::io::{BufRead, Write};
use vgc::dex::dex;
use vgc::logmatch::match_act;
use vgc::position::from_json;
use vgc::search::human::{model, option_features, pair_features, N, PN};
use vgc::sim::choice::SlotChoice;
use vgc::state::Pos;

fn fnv(s: &str) -> u64 {
    let mut h = 0xcbf29ce484222325u64;
    for b in s.bytes() {
        h = (h ^ b as u64).wrapping_mul(0x100000001b3);
    }
    h
}

fn main() {
    let mut a: Vec<String> = std::env::args().collect();
    let pairs = a.iter().any(|x| x == "--pairs");
    let score = a.iter().any(|x| x == "--score");
    a.retain(|x| x != "--pairs" && x != "--score");
    let hm = if pairs || score { model() } else { None };
    let (mut ll_sum, mut ll_n) = (0f64, 0u64);
    let (mut top1, mut joint_n, mut joint_top1, mut joint_opts) = (0u64, 0u64, 0u64, 0u64);
    let keep: u64 = a.get(3).and_then(|s| s.parse().ok()).unwrap_or(1).max(1);
    let min_rating: Option<i64> = a.get(4).and_then(|s| s.parse().ok());
    let side_rating: Option<(i64, i64)> = std::env::var("LOGACTS_SIDE_RATING").ok().map(|x| {
        let mut it = x.split(':').map(|y| y.parse::<i64>().unwrap());
        (it.next().unwrap(), it.next().unwrap_or(i64::MAX))
    });
    let sides_only: Option<std::collections::HashSet<(String, usize)>> = std::env::var("LOGACTS_SIDES").ok().map(|f| {
        std::fs::read_to_string(f)
            .unwrap()
            .lines()
            .filter_map(|l| {
                let mut it = l.split_whitespace();
                Some((it.next()?.to_string(), it.next()?.parse().ok()?))
            })
            .collect()
    });
    // stall calibration: per bin of the predicted probability, (sum predicted, sum chosen, count)
    let mut cal = [(0f64, 0f64, 0u64); 10];
    let inp = std::io::BufReader::new(std::fs::File::open(&a[1]).unwrap());
    let mut ox = std::io::BufWriter::new(std::fs::File::create(format!("{}.x", a[2])).unwrap());
    let mut og = std::io::BufWriter::new(std::fs::File::create(format!("{}.g", a[2])).unwrap());
    let mut oi = std::io::BufWriter::new(std::fs::File::create(format!("{}.id", a[2])).unwrap());
    let (mut opx, mut opg) = if pairs {
        (
            Some(std::io::BufWriter::new(std::fs::File::create(format!("{}.px", a[2])).unwrap())),
            Some(std::io::BufWriter::new(std::fs::File::create(format!("{}.pg", a[2])).unwrap())),
        )
    } else {
        (None, None)
    };
    let mut pair_decisions = 0i32;
    let (mut decisions, mut rows, mut unmatched, mut bad) = (0i32, 0u64, 0u64, 0u64);
    let mut miss: std::collections::BTreeMap<&'static str, u64> = Default::default();
    for line in inp.lines() {
        let line = line.unwrap();
        let v: serde_json::Value = match serde_json::from_str(&line) {
            Ok(v) => v,
            Err(_) => {
                bad += 1;
                continue;
            }
        };
        let g = v["g"].as_str().unwrap_or("");
        let turn = v["turn"].as_i64().unwrap_or(0);
        if fnv(&format!("{g}:{turn}")) % keep != 0 {
            continue;
        }
        if let Some(min) = min_rating {
            let r = v["rating"].as_array().map(|r| r.iter().map(|x| x.as_i64().unwrap_or(0)).min().unwrap_or(0)).unwrap_or(0);
            if r < min {
                continue;
            }
        }
        let pos = match from_json(&v["state"]) {
            Ok(p) => p,
            Err(_) => {
                bad += 1;
                continue;
            }
        };
        let b = &pos.battle;
        if b.ended {
            continue;
        }
        for s in 0..2usize {
            if let Some(so) = &sides_only {
                if !so.contains(&(g.to_string(), s)) {
                    continue;
                }
            }
            if let Some((lo, hi)) = side_rating {
                let r = v["rating"].get(s).and_then(|x| x.as_i64()).unwrap_or(0);
                if r < lo || r >= hi {
                    continue;
                }
            }
            let mut matched: Vec<(usize, Vec<SlotChoice>, usize)> = vec![];
            for k in 0..2usize {
                let act = &v["acts"][s][k];
                if act.is_null() {
                    continue;
                }
                let p = Pos::new(s, k);
                if !b.is_active_alive(p) {
                    *miss.entry("not active").or_default() += 1;
                    continue;
                }
                let opts = b.slot_options(s, k, false);
                if opts.len() < 2 {
                    continue;
                }
                let m = b.m(p);
                let chosen: Option<usize> = match_act(b, s, k, &opts, act).ok();
                let Some(c) = chosen else {
                    unmatched += 1;
                    *miss.entry(if act["switchTo"].is_string() { "switch" } else { "move" }).or_default() += 1;
                    continue;
                };
                if score {
                    let q = hm.expect("data/human_policy.json").probs(b, p, &opts);
                    ll_sum -= (q[c].max(1e-12) as f64).ln();
                    ll_n += 1;
                    let am = (0..q.len()).max_by(|&x, &y| q[x].partial_cmp(&q[y]).unwrap()).unwrap();
                    top1 += (am == c) as u64;
                    let stall = |o: &SlotChoice| match *o {
                        SlotChoice::Move { slot, .. } if slot < 4 => dex().mv(m.moves[slot as usize]).stalling,
                        _ => false,
                    };
                    if opts.iter().any(|o| stall(o)) {
                        let ps: f64 = opts.iter().zip(&q).filter(|(o, _)| stall(o)).map(|(_, &x)| x as f64).sum();
                        let bin = ((ps * 10.0) as usize).min(9);
                        cal[bin].0 += ps;
                        cal[bin].1 += stall(&opts[c]) as u64 as f64;
                        cal[bin].2 += 1;
                    }
                    matched.push((k, opts, c));
                    continue;
                }
                if pairs {
                    matched.push((k, opts, c));
                    continue;
                }
                let f = option_features(b, p, &opts);
                for (i, row) in f.iter().enumerate() {
                    for x in row {
                        ox.write_all(&x.to_le_bytes()).unwrap();
                    }
                    og.write_all(&decisions.to_le_bytes()).unwrap();
                    og.write_all(&((i == c) as i32).to_le_bytes()).unwrap();
                    let mv: i32 = match opts[i] {
                        SlotChoice::Move { slot, .. } if slot < 4 => m.moves[slot as usize] as i32,
                        SlotChoice::Move { .. } => -3,
                        SlotChoice::Switch(_) => -1,
                        SlotChoice::Pass => -2,
                    };
                    oi.write_all(&(m.base_species as i32).to_le_bytes()).unwrap();
                    oi.write_all(&mv.to_le_bytes()).unwrap();
                    rows += 1;
                }
                decisions += 1;
            }
            if score && hm.is_some() {
                // the side's joint choice, when every slot that had a choice matched
                let need = (0..2).filter(|&k| b.is_active_alive(Pos::new(s, k)) && b.slot_options(s, k, false).len() >= 2).count();
                if need == matched.len() && need > 0 {
                    let legal = b.legal_choices(s, false);
                    let q = hm.unwrap().joint_probs(b, s, &legal);
                    let act: Vec<SlotChoice> = (0..2)
                        .map(|k| match matched.iter().find(|m| m.0 == k) {
                            Some(m) => m.1[m.2],
                            None => b.slot_options(s, k, false)[0],
                        })
                        .collect();
                    if let Some(ai) = legal.iter().position(|c| c.slots[0] == act[0] && c.slots[1] == act[1]) {
                        let am = (0..q.len()).max_by(|&x, &y| q[x].partial_cmp(&q[y]).unwrap()).unwrap();
                        joint_top1 += (am == ai) as u64;
                        joint_n += 1;
                        joint_opts += legal.len() as u64;
                    }
                }
                continue;
            }
            if let (true, Some(hm), Some(px), Some(pg)) = (matched.len() == 2, hm, opx.as_mut(), opg.as_mut()) {
                let (q0, f0) = hm.probs_and_features(b, Pos::new(s, 0), &matched[0].1);
                let (q1, f1) = hm.probs_and_features(b, Pos::new(s, 1), &matched[1].1);
                for i in 0..matched[0].1.len() {
                    for j in 0..matched[1].1.len() {
                        let (o, q) = (matched[0].1[i], matched[1].1[j]);
                        match (o, q) {
                            (SlotChoice::Switch(x), SlotChoice::Switch(y)) if x == y => continue,
                            (SlotChoice::Move { mega: true, .. }, SlotChoice::Move { mega: true, .. }) => continue,
                            _ => {}
                        }
                        let base = q0[i].max(1e-6).ln() + q1[j].max(1e-6).ln();
                        px.write_all(&base.to_le_bytes()).unwrap();
                        for x in pair_features(&o, &q, &f0[i], &f1[j]) {
                            px.write_all(&x.to_le_bytes()).unwrap();
                        }
                        pg.write_all(&pair_decisions.to_le_bytes()).unwrap();
                        let chosen = i == matched[0].2 && j == matched[1].2;
                        pg.write_all(&(chosen as i32).to_le_bytes()).unwrap();
                    }
                }
                pair_decisions += 1;
            }
        }
    }
    if score {
        eprintln!(
            "{}: log loss {:.4} over {ll_n} choices, top-1 {:.1}%; joint top-1 {:.1}% over {joint_n} side-turns ({:.1} legal choices each)",
            a[1],
            ll_sum / ll_n.max(1) as f64,
            100.0 * top1 as f64 / ll_n.max(1) as f64,
            100.0 * joint_top1 as f64 / joint_n.max(1) as f64,
            joint_opts as f64 / joint_n.max(1) as f64
        );
    }
    if score {
        let (tp, ta, tn) = cal.iter().fold((0f64, 0f64, 0u64), |a, c| (a.0 + c.0, a.1 + c.1, a.2 + c.2));
        eprintln!(
            "stalling moves, where one was legal: predicted {:.1}%, chosen {:.1}% over {tn} choices",
            100.0 * tp / tn.max(1) as f64,
            100.0 * ta / tn.max(1) as f64
        );
        for (i, (p, a, n)) in cal.iter().enumerate() {
            if *n > 0 {
                eprintln!(
                    "  predicted {:>3}-{:<3}%: {n:>6} choices, mean predicted {:5.1}%, chosen {:5.1}%",
                    i * 10,
                    i * 10 + 10,
                    100.0 * p / *n as f64,
                    100.0 * a / *n as f64
                );
            }
        }
    }
    if pairs {
        eprintln!("{}: {pair_decisions} pair decisions ({PN} pair features)", a[1]);
    }
    eprintln!("{}: {decisions} decisions, {rows} rows ({N} features), {unmatched} unmatched {miss:?}, {bad} bad", a[1]);
}
