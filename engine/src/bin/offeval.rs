//! Engine settings scored against what people really did: for each position of the given sides in logged games
//! (`tools/logs/ingest.js` records), each setting searches and picks its choice, and the choice is valued against the
//! opponent's real choice that turn (`search::value_pair`: simulated, then the evaluation). Moves are simultaneous,
//! so the opponent's real choice doesn't depend on ours: the mean value estimates how each setting's choices fare
//! against people, including where the human model is wrong in a way the search exploits (which games against the
//! model itself can't show).
//!
//!   offeval RECORDS.jsonl SIDES.txt SETTING... [--ms 100] [--k 16] [--threads 4] [--max N]
//!
//! SIDES.txt: lines "BATTLE_ID SIDE" (SIDE 0 for p1): the sides to play (the opponent is the other side).
//! SETTING: colon-separated `hp=X` (human prior weight, default 0.9), `sh=X` (Protect shrink,
//! `human::STALL_SHRINK`), `sb=X` (our Protect bonus, `search::STALL_BONUS`), `t=N` (the lookahead tree's depth
//! in turns, 99 to the battle's end), `ms=N` (its own time), `d=X` (the share of time spent looking ahead). The first setting is the baseline; each
//! other is reported as its mean difference from it, position by position, with a 95% interval.
use std::io::BufRead;
use vgc::dex::dex;
use vgc::logmatch::match_act;
use vgc::position::from_json;
use vgc::search::{search, value_pair, SearchParams, STALL_BONUS};
use vgc::search::human::STALL_SHRINK;
use vgc::sim::choice::{Choice, SlotChoice};
use vgc::state::{Battle, Pos};

#[derive(Clone)]
struct Setting {
    name: String,
    hp: f32,
    sh: Option<f32>,
    sb: Option<f32>,
    /// tree depth below the root's pairs (`t=N`, 0 = the two-turn lookahead), time (`ms=N`, else --ms), deep share
    t: u8,
    ms: Option<u64>,
    deep: Option<f32>,
}

fn parse(s: &str) -> Setting {
    let mut x = Setting { name: s.to_string(), hp: 0.9, sh: None, sb: None, t: 0, ms: None, deep: None };
    for p in s.split(':') {
        if let Some(v) = p.strip_prefix("hp=") {
            x.hp = v.parse().unwrap();
        } else if let Some(v) = p.strip_prefix("sh=") {
            x.sh = Some(v.parse().unwrap());
        } else if let Some(v) = p.strip_prefix("sb=") {
            x.sb = Some(v.parse().unwrap());
        } else if let Some(v) = p.strip_prefix("t=") {
            x.t = v.parse().unwrap();
        } else if let Some(v) = p.strip_prefix("ms=") {
            x.ms = Some(v.parse().unwrap());
        } else if let Some(v) = p.strip_prefix("d=") {
            x.deep = Some(v.parse().unwrap());
        }
    }
    x
}

fn stall(b: &Battle, side: usize, k: usize, s: &SlotChoice) -> bool {
    match *s {
        SlotChoice::Move { slot, .. } if slot < 4 => {
            let mi = b.sides[side].active[k] as usize;
            mi < 6 && dex().mv(b.sides[side].mons[mi].moves[slot as usize]).stalling
        }
        _ => false,
    }
}

/// (our choice into a foe that stalled: count of single-target attacks, how many hit a stall), our stall slots.
fn reads(b: &Battle, side: usize, ours: &Choice, theirs: &Choice) -> (u32, u32, u32) {
    let (mut att, mut into, mut st) = (0, 0, 0);
    for k in 0..2 {
        if stall(b, side, k, &ours.slots[k]) {
            st += 1;
        }
        if let SlotChoice::Move { slot, target, .. } = ours.slots[k] {
            let mi = b.sides[side].active[k] as usize;
            if target > 0 && slot < 4 && mi < 6 && !dex().mv(b.sides[side].mons[mi].moves[slot as usize]).is_status() {
                att += 1;
                let fk = (target - 1) as usize;
                if stall(b, 1 - side, fk, &theirs.slots[fk]) {
                    into += 1;
                }
            }
        }
    }
    (att, into, st)
}

fn main() {
    let mut a: Vec<String> = std::env::args().skip(1).collect();
    let mut opt = |name: &str, def: u64| -> u64 {
        if let Some(i) = a.iter().position(|x| x == name) {
            let v = a[i + 1].parse().unwrap();
            a.drain(i..i + 2);
            v
        } else {
            def
        }
    };
    let ms = opt("--ms", 100);
    let k = opt("--k", 16) as u32;
    let threads = opt("--threads", 4) as usize;
    let max = opt("--max", u64::MAX) as usize;
    let sides: std::collections::HashSet<(String, usize)> = std::fs::read_to_string(&a[1])
        .unwrap()
        .lines()
        .filter_map(|l| {
            let mut it = l.split_whitespace();
            Some((it.next()?.to_string(), it.next()?.parse().ok()?))
        })
        .collect();
    let settings: Vec<Setting> = a[2..].iter().map(|s| parse(s)).collect();
    // the positions: (battle, our side, the opponent's real choice)
    let mut pos: Vec<(Battle, usize, Choice)> = vec![];
    for line in std::io::BufReader::new(std::fs::File::open(&a[0]).unwrap()).lines() {
        let Ok(v) = serde_json::from_str::<serde_json::Value>(&line.unwrap()) else { continue };
        let g = v["g"].as_str().unwrap_or("").to_string();
        let Ok(p) = from_json(&v["state"]) else { continue };
        let b = p.battle;
        if b.ended {
            continue;
        }
        for s in 0..2usize {
            if !sides.contains(&(g.clone(), s)) || b.legal_choices(s, false).len() < 2 {
                continue;
            }
            let o = 1 - s;
            let mut slots = [SlotChoice::Pass; 2];
            let mut ok = true;
            for kk in 0..2 {
                let opts = b.slot_options(o, kk, false);
                if opts.is_empty() {
                    continue;
                }
                slots[kk] = opts[0];
                if opts.len() >= 2 && b.is_active_alive(Pos::new(o, kk)) {
                    match match_act(&b, o, kk, &opts, &v["acts"][o][kk]) {
                        Ok(c) => slots[kk] = opts[c],
                        Err(_) => ok = false,
                    }
                }
            }
            if !ok {
                continue;
            }
            let legal = b.legal_choices(o, false);
            let Some(theirs) = legal.iter().find(|c| c.slots == slots).copied() else { continue };
            pos.push((b, s, theirs));
        }
    }
    pos.truncate(max);
    eprintln!("{} positions, {} settings, {ms} ms, {k} samples", pos.len(), settings.len());
    // per position, per setting: (value, attacks, into a stall, our stalls)
    let chunk = pos.len().div_ceil(threads.max(1)).max(1);
    let res: Vec<Vec<(f32, u32, u32, u32)>> = std::thread::scope(|sc| {
        let hs: Vec<_> = pos
            .chunks(chunk)
            .enumerate()
            .map(|(ti, part)| {
                let settings = &settings;
                sc.spawn(move || {
                    part.iter()
                        .enumerate()
                        .map(|(i, (b, s, theirs))| {
                            let seed = ((ti * 1_000_003 + i) as u64).wrapping_mul(0x9E37_79B9_7F4A_7C15);
                            settings
                                .iter()
                                .map(|st| {
                                    STALL_SHRINK.with(|c| c.set(st.sh));
                                    STALL_BONUS.with(|c| c.set(st.sb));
                                    let mut p = SearchParams { time_ms: st.ms.unwrap_or(ms), threads: 1, seed, human: st.hp, tree_depth: st.t, ..Default::default() };
                                    if let Some(d) = st.deep {
                                        p.deep = d;
                                    }
                                    let r = search(b, *s, &p);
                                    STALL_SHRINK.with(|c| c.set(None));
                                    STALL_BONUS.with(|c| c.set(None));
                                    let ours = r.best();
                                    let v = value_pair(b, *s, ours, *theirs, k, seed ^ 0xABCD);
                                    let (att, into, sl) = reads(b, *s, &ours, theirs);
                                    (v, att, into, sl)
                                })
                                .collect::<Vec<_>>()
                        })
                        .collect::<Vec<_>>()
                })
            })
            .collect();
        hs.into_iter().flat_map(|h| h.join().unwrap()).collect()
    });
    let n = res.len() as f64;
    for (j, st) in settings.iter().enumerate() {
        let mean = res.iter().map(|r| r[j].0 as f64).sum::<f64>() / n;
        let att: u32 = res.iter().map(|r| r[j].1).sum();
        let into: u32 = res.iter().map(|r| r[j].2).sum();
        let sl: u32 = res.iter().map(|r| r[j].3).sum();
        let mut line = format!(
            "{:<28} value {:.4}  attacks into a Protect {}/{} = {:.1}%  our Protects {:.1}% of slots",
            st.name,
            mean,
            into,
            att,
            100.0 * into as f64 / att.max(1) as f64,
            100.0 * sl as f64 / (2.0 * n)
        );
        if j > 0 {
            let d: Vec<f64> = res.iter().map(|r| (r[j].0 - r[0].0) as f64).collect();
            let m = d.iter().sum::<f64>() / n;
            let sd = (d.iter().map(|x| (x - m) * (x - m)).sum::<f64>() / (n - 1.0).max(1.0)).sqrt();
            let h = 1.96 * sd / n.sqrt();
            line += &format!("  vs first {:+.4} [{:+.4}, {:+.4}]", m, m - h, m + h);
        }
        println!("{line}");
    }
}
