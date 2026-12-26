//! Training data for the human policy (`search::human`): for each choice a Pokémon made in the logged human games
//! (`tools/logs/ingest.js` records), the features of every legal option of that slot and which one was chosen.
//!
//!   logacts IN.jsonl OUT_PREFIX [KEEP_ONE_IN] [MIN_RATING] [--pairs]
//!
//! Writes OUT_PREFIX.x (f32 rows of `human::N` features, little-endian) and OUT_PREFIX.g (per row, two i32: the
//! decision's number and 1 if chosen) OUT_PREFIX.ex (per row, `human::option_ids`' five i32) and OUT_PREFIX.id (per row, two i32: the Pokémon's base species and the
//! option's move, -1 a switch, -2 pass, -3 Struggle), and OUT_PREFIX.d (per decision, a line "BATTLE_ID SIDE TURN"). A choice whose option can't be told (an unknown move, an ambiguous target)
//! is left out.
//!
//! With LOGACTS_SIDE_RATING=LO[:HI] set, only the choices of a side whose own rating is in [LO, HI) (0 for an
//! unrated player).
//! With --score, only the current model's log loss on the choices, and its top-1 accuracy: per Pokémon (the
//! option it gave the most probability) and per side's turn (the likeliest legal joint choice, when both slots'
//! acts matched).
//! In --score mode also the model's calibration on stalling moves (Protect and kin): the probability it gave them
//! against how often they were chosen, in bins of that probability.
//! With LOGACTS_CALIB=MOVE,MOVE,... (move ids, e.g. followme,ragepowder,trickroom), in --score mode also each of
//! those moves' calibration where it was legal: the probability the model gave it against how often it was chosen,
//! in all and by the Pokémon's species.
//! With VGC_WHO=FILE (lines "BATTLE_ID NAME"), the choices are those of a player of that name, for a model that knows
//! some players by name (`human::set_who`).
//! With LOGACTS_SIDES=FILE (lines "BATTLE_ID SIDE", SIDE 0 for p1), only those sides' choices: e.g. the ladder
//! opponents' in our own games.
//! With LOGACTS_DUMP=FILE, in --score mode also each choice as a JSON line: battle, turn, side, slot, species, the
//! model's probability of each option, the options (move id or `switch:SPECIES`, target, Mega) and which was chosen.
//! With --pairs, the data for the pair weights instead: for each side whose two Pokémon both chose, every legal
//! pair of their options, as OUT_PREFIX.px (f32 rows: the log of the current model's (data/human_policy.json)
//! probability of each, summed, then `human::PN` pair features) and OUT_PREFIX.pg (decision number, chosen).
use std::io::{BufRead, Write};
use vgc::dex::dex;
use vgc::logmatch::match_act;
use vgc::position::from_json;
use vgc::search::human::{Dmg, model, threatened, option_features, option_ids, pair_features, N, PN};
use vgc::sim::choice::SlotChoice;
use vgc::state::Pos;

fn fnv(s: &str) -> u64 {
    let mut h = 0xcbf29ce484222325u64;
    for b in s.bytes() {
        h = (h ^ b as u64).wrapping_mul(0x100000001b3);
    }
    h
}

/// `$VGC_WHO` (lines "BATTLE NAME"): who the opponent was in each battle, for a human model that knows players by name.
fn who_file() -> std::collections::HashMap<String, String> {
    let Ok(f) = std::env::var("VGC_WHO") else { return Default::default() };
    std::fs::read_to_string(f).expect("$VGC_WHO").lines().filter_map(|l| l.split_once(' ').map(|(a, b)| (a.to_string(), b.trim().to_string()))).collect()
}

fn main() {
    let mut a: Vec<String> = std::env::args().collect();
    let pairs = a.iter().any(|x| x == "--pairs");
    let score = a.iter().any(|x| x == "--score");
    a.retain(|x| x != "--pairs" && x != "--score");
    // LOGACTS_DMG=1: the first way of measuring damage (`human::Dmg`)
    let how = if std::env::var("LOGACTS_DMG").map_or(false, |x| x == "1") { Dmg::V1 } else { Dmg::V2 };
    let hm = if pairs || score { model() } else { None };
    let (mut ll_sum, mut ll_n) = (0f64, 0u64);
    let (mut top1, mut joint_n, mut joint_top1, mut joint_opts) = (0u64, 0u64, 0u64, 0u64);
    let keep: u64 = a.get(3).and_then(|s| s.parse().ok()).unwrap_or(1).max(1);
    let min_rating: Option<i64> = a.get(4).and_then(|s| s.parse().ok());
    let side_rating: Option<(i64, i64)> = std::env::var("LOGACTS_SIDE_RATING").ok().map(|x| {
        let mut it = x.split(':').map(|y| y.parse::<i64>().unwrap());
        (it.next().unwrap(), it.next().unwrap_or(i64::MAX))
    });
    let who = who_file();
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
    // per-move calibration (LOGACTS_CALIB): (move, species) -> (sum predicted, sum chosen, count); species "" = all
    let calib_moves: Vec<vgc::dex::MoveId> = std::env::var("LOGACTS_CALIB")
        .ok()
        .map(|v| v.split(',').filter_map(|x| dex().move_id(x.trim())).collect())
        .unwrap_or_default();
    let mut mcal: std::collections::BTreeMap<(String, String), (f64, f64, u64)> = Default::default();
    // targeting: for single-target damaging moves at a foe, (sum P(stall) of the target, of the other foe, target
    // stalled, other stalled, count)
    let mut tgt = (0f64, 0f64, 0f64, 0f64, 0u64);
    // stall calibration by the threat gap (this Pokémon's threat minus its partner's), bins of 0.25 from -1 to 1
    let mut gapc = [(0f64, 0f64, 0u64); 8];
    // the attacked foe's stalling by how much it is threatened (bins of 0.25) and by its HP (bins of 0.25)
    let mut tthr = [(0f64, 0f64, 0u64); 4];
    let mut thp = [(0f64, 0f64, 0u64); 4];
    let mut athr = [(0f64, 0f64, 0u64); 4];
    let inp = std::io::BufReader::new(std::fs::File::open(&a[1]).unwrap());
    let mut ox = std::io::BufWriter::new(std::fs::File::create(format!("{}.x", a[2])).unwrap());
    let mut og = std::io::BufWriter::new(std::fs::File::create(format!("{}.g", a[2])).unwrap());
    let mut oe = std::io::BufWriter::new(std::fs::File::create(format!("{}.ex", a[2])).unwrap());
    let mut oi = std::io::BufWriter::new(std::fs::File::create(format!("{}.id", a[2])).unwrap());
    let mut od = std::io::BufWriter::new(std::fs::File::create(format!("{}.d", a[2])).unwrap());
    let (mut opx, mut opg) = if pairs {
        (
            Some(std::io::BufWriter::new(std::fs::File::create(format!("{}.px", a[2])).unwrap())),
            Some(std::io::BufWriter::new(std::fs::File::create(format!("{}.pg", a[2])).unwrap())),
        )
    } else {
        (None, None)
    };
    let mut dump = std::env::var("LOGACTS_DUMP").ok().map(|f| std::io::BufWriter::new(std::fs::File::create(f).unwrap()));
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
        // the player's earlier openings, where the record carries them (`oppOpenings`, with `oppOpeningsSide`)
        let op = v.get("oppOpenings").map(vgc::search::human::Openings::from_json);
        vgc::search::human::OPENINGS.with(|x| *x.borrow_mut() = v["oppOpeningsSide"].as_u64().map(|s| s as usize).zip(op));
        let hb = v.get("oppHabits").map(|h| vgc::search::human::Habits::from_json(h, b.turn));
        vgc::search::human::HABITS.with(|x| *x.borrow_mut() = v["oppOpeningsSide"].as_u64().map(|s| s as usize).zip(hb));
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
            vgc::search::human::put_who([None, None]);
            vgc::search::human::set_who(s, who.get(g).map(|x| x.as_str()));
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
                    if let Some(o) = dump.as_mut() {
                        let names: Vec<serde_json::Value> = opts
                            .iter()
                            .map(|x| match *x {
                                SlotChoice::Move { slot, target, mega, .. } => {
                                    let id = if slot < 4 { dex().mv(m.moves[slot as usize]).id.clone() } else { "struggle".into() };
                                    serde_json::json!([id, target, mega])
                                }
                                SlotChoice::Switch(i) => {
                                    let sp = dex().sp(b.sides[s].mons[i as usize].base_species).id.clone();
                                    serde_json::json!([format!("switch:{sp}"), 0, false])
                                }
                                SlotChoice::Pass => serde_json::json!(["pass", 0, false]),
                            })
                            .collect();
                        let sp = &dex().sp(m.base_species).id;
                        let row = serde_json::json!({"g": g, "turn": turn, "s": s, "k": k, "sp": sp, "q": q, "o": names, "c": c});
                        writeln!(o, "{row}").unwrap();
                    }
                    ll_sum -= (q[c].max(1e-12) as f64).ln();
                    ll_n += 1;
                    let am = (0..q.len()).max_by(|&x, &y| q[x].partial_cmp(&q[y]).unwrap()).unwrap();
                    top1 += (am == c) as u64;
                    let stall = |o: &SlotChoice| match *o {
                        SlotChoice::Move { slot, .. } if slot < 4 => dex().mv(m.moves[slot as usize]).stalling,
                        _ => false,
                    };
                    if let SlotChoice::Move { slot, target, .. } = opts[c] {
                        let mvd = if slot < 4 { Some(dex().mv(m.moves[slot as usize])) } else { None };
                        if target > 0 && mvd.is_some_and(|d| d.category != vgc::dex::Category::Status) {
                            let o = 1 - s;
                            let foe = [Pos::new(o, (target - 1) as usize), Pos::new(o, (2 - target) as usize)];
                            let info: Vec<Option<(f64, f64)>> = foe
                                .iter()
                                .map(|&fp| {
                                    if !b.is_active_alive(fp) {
                                        return None;
                                    }
                                    let fo = b.slot_options(o, fp.slot as usize, false);
                                    if fo.len() < 2 {
                                        return None;
                                    }
                                    let fm = b.m(fp);
                                    let st = |x: &SlotChoice| match *x {
                                        SlotChoice::Move { slot, .. } if slot < 4 => dex().mv(fm.moves[slot as usize]).stalling,
                                        _ => false,
                                    };
                                    let fq = hm.unwrap().probs(b, fp, &fo);
                                    let ps: f64 = fo.iter().zip(&fq).filter(|(x, _)| st(x)).map(|(_, &x)| x as f64).sum();
                                    let act = &v["acts"][o][fp.slot as usize];
                                    let did = match_act(b, o, fp.slot as usize, &fo, act).ok().map(|i| st(&fo[i]))?;
                                    Some((ps, did as u64 as f64))
                                })
                                .collect();
                            if let Some(a) = info[0] {
                                let tb = ((threatened(b, foe[0]) * 4.0) as usize).min(3);
                                tthr[tb] = (tthr[tb].0 + a.0, tthr[tb].1 + a.1, tthr[tb].2 + 1);
                                let hb = ((b.m(foe[0]).hp_fraction() * 4.0) as usize).min(3);
                                thp[hb] = (thp[hb].0 + a.0, thp[hb].1 + a.1, thp[hb].2 + 1);
                            }
                            if let (Some(a), Some(bb)) = (info[0], info[1]) {
                                tgt.0 += a.0;
                                tgt.1 += bb.0;
                                tgt.2 += a.1;
                                tgt.3 += bb.1;
                                tgt.4 += 1;
                            }
                        }
                    }
                    for &cm in &calib_moves {
                        let is = |o: &SlotChoice| matches!(*o, SlotChoice::Move { slot, .. } if slot < 4 && m.moves[slot as usize] == cm);
                        if opts.iter().any(|o| is(o)) {
                            let ps: f64 = opts.iter().zip(&q).filter(|(o, _)| is(o)).map(|(_, &x)| x as f64).sum();
                            let ch = is(&opts[c]) as u64 as f64;
                            let mname = dex().mv(cm).id.clone();
                            for sp in [String::new(), dex().sp(m.species).name.clone()] {
                                let e = mcal.entry((mname.clone(), sp)).or_default();
                                e.0 += ps;
                                e.1 += ch;
                                e.2 += 1;
                            }
                        }
                    }
                    if opts.iter().any(|o| stall(o)) {
                        let ps: f64 = opts.iter().zip(&q).filter(|(o, _)| stall(o)).map(|(_, &x)| x as f64).sum();
                        let bin = ((ps * 10.0) as usize).min(9);
                        cal[bin].0 += ps;
                        cal[bin].1 += stall(&opts[c]) as u64 as f64;
                        cal[bin].2 += 1;
                        let ab = ((threatened(b, p) * 4.0) as usize).min(3);
                        athr[ab] = (athr[ab].0 + ps, athr[ab].1 + stall(&opts[c]) as u64 as f64, athr[ab].2 + 1);
                        let partner = Pos::new(s, 1 - k);
                        if b.is_active_alive(partner) {
                            let gap = threatened(b, p) - threatened(b, partner);
                            let gb = (((gap + 1.0) * 4.0) as usize).min(7);
                            gapc[gb].0 += ps;
                            gapc[gb].1 += stall(&opts[c]) as u64 as f64;
                            gapc[gb].2 += 1;
                        }
                    }
                    matched.push((k, opts, c));
                    continue;
                }
                if pairs {
                    matched.push((k, opts, c));
                    continue;
                }
                let f = option_features(b, p, &opts, how);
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
                    for x in option_ids(b, p, &opts[i]) {
                        oe.write_all(&(x as i32).to_le_bytes()).unwrap();
                    }
                    rows += 1;
                }
                writeln!(od, "{g} {s} {turn}").unwrap();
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
    if score && !mcal.is_empty() {
        eprintln!("per-move calibration, where the move was legal (LOGACTS_CALIB):");
        for ((mv, sp), (p, c, n)) in &mcal {
            if sp.is_empty() || *n >= 20 {
                eprintln!("  {mv:>14} {:>16}: {n:>5}, predicted {:5.1}%, chosen {:5.1}%", if sp.is_empty() { "all" } else { sp }, 100.0 * p / *n as f64, 100.0 * c / *n as f64);
            }
        }
    }
    if score {
        let (tp, ta, tn) = cal.iter().fold((0f64, 0f64, 0u64), |a, c| (a.0 + c.0, a.1 + c.1, a.2 + c.2));
        eprintln!(
            "stalling moves, where one was legal: predicted {:.1}%, chosen {:.1}% over {tn} choices",
            100.0 * tp / tn.max(1) as f64,
            100.0 * ta / tn.max(1) as f64
        );
        let tn = tgt.4.max(1) as f64;
        eprintln!(
            "single-target attacks at a foe ({} with both foes choosing): the target's P(stall) {:.1}%, the other foe's {:.1}%; the target stalled {:.1}%, the other {:.1}%",
            tgt.4,
            100.0 * tgt.0 / tn,
            100.0 * tgt.1 / tn,
            100.0 * tgt.2 / tn,
            100.0 * tgt.3 / tn
        );
        for (i, (p, a, n)) in athr.iter().enumerate() {
            if *n > 0 {
                eprintln!("  every choice, threat {:.2}..{:.2}: {n:>5}, predicted {:5.1}%, stalled {:5.1}%",
                    i as f64 * 0.25, i as f64 * 0.25 + 0.25, 100.0 * p / *n as f64, 100.0 * a / *n as f64);
            }
        }
        for (name, t) in [("threat", &tthr), ("hp", &thp)] {
            for (i, (p, a, n)) in t.iter().enumerate() {
                if *n > 0 {
                    eprintln!("  attacked foe, {name} {:.2}..{:.2}: {n:>5}, predicted {:5.1}%, stalled {:5.1}%",
                        i as f64 * 0.25, i as f64 * 0.25 + 0.25, 100.0 * p / *n as f64, 100.0 * a / *n as f64);
                }
            }
        }
        eprintln!("stalling by threat gap (own threat minus partner's):");
        for (i, (p, a, n)) in gapc.iter().enumerate() {
            if *n > 0 {
                eprintln!(
                    "  gap {:+.2}..{:+.2}: {n:>6} choices, predicted {:5.1}%, chosen {:5.1}%",
                    i as f64 * 0.25 - 1.0,
                    i as f64 * 0.25 - 0.75,
                    100.0 * p / *n as f64,
                    100.0 * a / *n as f64
                );
            }
        }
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
