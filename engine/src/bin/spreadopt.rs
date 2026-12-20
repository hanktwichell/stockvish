//! Stat points for one team member, by 1v1 races against the meta's sets:
//! `spreadopt TEAMS team=N member=I META [threats=400] [seed=1] [step=2] [natures=Timid,Modest,...] [partner=J]
//! [top=12]`.
//!
//! For each threat (a set drawn from META's teams, leading beside the next member of its team) the member leads
//! beside `partner` (default: the team's first other member), both sides' leads come in as in a game (Intimidate,
//! weather, Mega Evolution of the member and the threat when they hold a stone), and the damage calc (mid roll, no
//! crit) gives: the most damage the member does to the threat with one of its moves, the most the threat does to
//! the member, and both Speeds. The member wins the race when it needs fewer hits to KO than the threat does, or
//! as many and moves first (a Speed tie counts half). Every spread (stat points in steps of `step`, the unused
//! attacking stat at 0, at most 66 in all and 32 a stat) and nature in `natures` (default: the set's own and the
//! four that raise its attacking stat or Speed and lower the other attacking stat) is scored by its share of races
//! won, and the best `top` are printed beside the set's own spread. Damage is tabled by stat value per threat, so
//! the search over spreads is exact for this model. The model knows nothing of priority moves, spread moves'
//! 0.75, support roles or Trick Room: it proposes spreads, games decide.
use std::collections::HashMap;
use vgc::dex::{dex, Category};
use vgc::rng::{FixedRng, Rng, Xoshiro};
use vgc::sim::damage::ActiveMove;
use vgc::sim::Ctx;
use vgc::sim::choice::TeamChoice;
use vgc::state::*;
use vgc::team::{calc_stats, parse_team_file};

const HP: usize = 0;
const ATK: usize = 1;
const DEF: usize = 2;
const SPA: usize = 3;
const SPD: usize = 4;
const SPE: usize = 5;

struct Threat {
    w: f64,
    hp: u32,
    // the member's best damage to the threat, by the member's attacking stat value
    dout: Vec<u32>,
    // the threat's best damage to the member: physical by the member's Def, special by its SpD (index = stat value)
    dphys: Vec<u32>,
    dspec: Vec<u32>,
    // the threat's Speed; the member's effective Speed by its Speed stat value
    their_spe: u32,
    our_spe: Vec<u32>,
}

fn best_damage(b: &Battle, from: Pos, to: Pos, cat: Option<Category>) -> u32 {
    let d = dex();
    let m = b.m(from);
    let mut best = 0;
    for &mid in &m.moves[..m.nmoves as usize] {
        let md = d.mv(mid);
        if md.category == Category::Status {
            continue;
        }
        if let Some(c) = cat {
            if md.category != c {
                continue;
            }
        }
        let mut c = *b;
        let mut r = FixedRng { f: 0.5 };
        let mut cx = Ctx::new(&mut r);
        if let Some(x) = c.get_damage(&mut cx, from, to, &ActiveMove::new(mid)) {
            best = best.max(x.damage);
        }
    }
    best
}

fn main() {
    let args: Vec<String> = std::env::args().collect();
    let kv: HashMap<String, String> = args[1..]
        .iter()
        .filter_map(|a| a.split_once('=').map(|(k, v)| (k.to_string(), v.to_string())))
        .collect();
    let pos: Vec<&String> = args[1..].iter().filter(|a| !a.contains('=')).collect();
    if pos.len() < 2 {
        eprintln!("usage: spreadopt TEAMS team=N member=I META [threats=400] [seed=1] [step=2] [natures=A,B] [partner=J] [top=12]");
        std::process::exit(2);
    }
    let get = |k: &str, d: &str| kv.get(k).cloned().unwrap_or_else(|| d.to_string());
    let teams = parse_team_file(&std::fs::read_to_string(pos[0]).unwrap()).unwrap();
    let meta = parse_team_file(&std::fs::read_to_string(pos[1]).unwrap()).unwrap();
    let ti: usize = get("team", "0").parse().unwrap();
    let mi: usize = get("member", "0").parse().unwrap();
    let nthreats: usize = get("threats", "400").parse().unwrap();
    let step: usize = get("step", "2").parse().unwrap();
    let top: usize = get("top", "12").parse().unwrap();
    let mut rng = Xoshiro::new(get("seed", "1").parse().unwrap());
    let team = &teams[ti].1;
    let partner: usize = kv.get("partner").map(|s| s.parse().unwrap()).unwrap_or(if mi == 0 { 1 } else { 0 });
    let d = dex();
    let me = &team[mi];
    let sp_data = d.sp(me.species);
    // which attacking stat the member's moves use
    let (mut ph, mut spc) = (0, 0);
    for &mid in &me.moves {
        match d.mv(mid).category {
            Category::Physical => ph += 1,
            Category::Special => spc += 1,
            Category::Status => {}
        }
    }
    let att = if ph >= spc { ATK } else { SPA };
    let other = if att == ATK { SPA } else { ATK };
    let natures: Vec<usize> = match kv.get("natures") {
        Some(s) => s.split(',').map(|n| d.nature_index(n).expect("nature")).collect(),
        None => {
            let mut v = vec![me.nature];
            for (n, nat) in d.natures.iter().enumerate() {
                if (nat.plus == Some(att) || nat.plus == Some(SPE) || nat.plus == Some(DEF) || nat.plus == Some(SPD))
                    && nat.minus == Some(other)
                    && !v.contains(&n)
                {
                    v.push(n);
                }
            }
            v
        }
    };

    // the threats: random (team, member) pairs from META, the member leading beside the next one
    let mut threats: Vec<Threat> = vec![];
    let mut tries = 0;
    while threats.len() < nthreats && tries < nthreats * 10 {
        tries += 1;
        let t = &meta[rng.random(meta.len() as u32) as usize].1;
        if t.len() < 4 {
            continue;
        }
        let k = rng.random(t.len() as u32) as usize;
        let k2 = (k + 1) % t.len();
        let rest: Vec<usize> = (0..t.len()).filter(|&x| x != k && x != k2).collect();
        let ours_rest: Vec<usize> = (0..team.len()).filter(|&x| x != mi && x != partner).collect();
        let mut b = Battle::new([&team[..], &t[..]]);
        let mut r = FixedRng { f: 0.5 };
        let mut cx = Ctx::new(&mut r);
        b.team_preview(
            &mut cx,
            [
                TeamChoice([mi as u8, partner as u8, ours_rest[0] as u8, ours_rest[1] as u8]),
                TeamChoice([k as u8, k2 as u8, rest[0] as u8, rest[1] as u8]),
            ],
        );
        let us = Pos::new(0, 0);
        let them = Pos::new(1, 0);
        if !b.is_active_alive(us) || !b.is_active_alive(them) {
            continue;
        }
        if b.m(us).can_mega.is_some() {
            b.mega_evolve(&mut cx, us);
        }
        if b.m(them).can_mega.is_some() {
            b.mega_evolve(&mut cx, them);
        }
        // the member's stats are set below per stat value; tables over every value a spread can give
        let mut dout = vec![0u32; 400];
        let mut dphys = vec![0u32; 400];
        let mut dspec = vec![0u32; 400];
        let mut our_spe = vec![0u32; 400];
        let base = d.sp(b.m(us).species).base;
        let lo = |i: usize| ((base[i] as u32 + 20) * 90 / 100) as usize;
        let hi = |i: usize| ((base[i] as u32 + 32 + 20) * 110 / 100) as usize;
        for v in lo(att)..=hi(att) {
            let mut c = b;
            c.mm(us).stats[att] = v as u16;
            dout[v] = best_damage(&c, us, them, None);
        }
        for v in lo(DEF)..=hi(DEF) {
            let mut c = b;
            c.mm(us).stats[DEF] = v as u16;
            dphys[v] = best_damage(&c, them, us, Some(Category::Physical));
        }
        for v in lo(SPD)..=hi(SPD) {
            let mut c = b;
            c.mm(us).stats[SPD] = v as u16;
            dspec[v] = best_damage(&c, them, us, Some(Category::Special));
        }
        for v in lo(SPE)..=hi(SPE) {
            let mut c = b;
            c.mm(us).stats[SPE] = v as u16;
            our_spe[v] = c.speed(us);
        }
        threats.push(Threat { w: 1.0, hp: b.m(them).hp as u32, dout, dphys, dspec, their_spe: b.speed(them), our_spe });
    }
    let species_after = {
        // the forme the member battles in (its Mega forme if it holds its stone)
        let b = Battle::new([&team[..], &team[..]]);
        b.sides[0].mons[mi].can_mega.unwrap_or(me.species)
    };
    let fd = d.sp(species_after);
    eprintln!("{} threats; {} as {}, attacking with {}", threats.len(), sp_data.name, fd.name, if att == ATK { "Atk" } else { "SpA" });

    let score = |sp: &[u8; 6], nat: usize| -> (f64, f64, f64, f64) {
        let st = calc_stats(fd, sp, &d.natures[nat]);
        let hp = calc_stats(sp_data, sp, &d.natures[nat])[HP] as u32;
        let (mut win, mut fast, mut surv, mut ko, mut wt) = (0.0, 0.0, 0.0, 0.0, 0.0);
        for t in &threats {
            let dout = t.dout[st[att] as usize];
            let din = t.dphys[st[DEF] as usize].max(t.dspec[st[SPD] as usize]);
            let hits_out = if dout == 0 { u32::MAX } else { (t.hp + dout - 1) / dout };
            let hits_in = if din == 0 { u32::MAX } else { (hp + din - 1) / din };
            let s = t.our_spe[st[SPE] as usize];
            let first = if s > t.their_spe { 1.0 } else if s == t.their_spe { 0.5 } else { 0.0 };
            let w = if hits_out < hits_in {
                1.0
            } else if hits_out > hits_in {
                0.0
            } else if hits_out == u32::MAX {
                0.5
            } else {
                first
            };
            win += t.w * w;
            fast += t.w * first;
            surv += t.w * if hits_in >= 2 { 1.0 } else { 0.0 };
            ko += t.w * if hits_out <= 2 { 1.0 } else { 0.0 };
            wt += t.w;
        }
        (win / wt, fast / wt, surv / wt, ko / wt)
    };
    let fmt = |sp: &[u8; 6], nat: usize| {
        let names = ["HP", "Atk", "Def", "SpA", "SpD", "Spe"];
        let parts: Vec<String> = (0..6).filter(|&i| sp[i] > 0).map(|i| format!("{} {}", sp[i], names[i])).collect();
        format!("{} {}", d.natures[nat].name, parts.join(" / "))
    };
    let own = score(&me.sp, me.nature);
    println!(
        "set's own: {:.3} races won, {:.3} faster, {:.3} take two hits, {:.3} 2HKO  {}",
        own.0, own.1, own.2, own.3, fmt(&me.sp, me.nature)
    );
    // every spread: steps of `step` in HP, attack, Def, SpD and Speed (the other attacking stat 0), at most 66 in
    // all, 32 a stat; points left over (under one step) go to HP
    let lv: Vec<u8> = (0..=32).step_by(step).map(|x| x as u8).chain(std::iter::once(32)).collect::<Vec<_>>();
    let mut lv = lv;
    lv.dedup();
    let mut res: Vec<(f64, f64, f64, f64, [u8; 6], usize)> = vec![];
    for &nat in &natures {
        for &a in &lv {
            for &df in &lv {
                for &sd in &lv {
                    for &se in &lv {
                        let used = a as u32 + df as u32 + sd as u32 + se as u32;
                        if used > 66 {
                            continue;
                        }
                        let h = (66 - used).min(32) as u8;
                        let mut sp = [0u8; 6];
                        sp[HP] = h;
                        sp[att] = a;
                        sp[DEF] = df;
                        sp[SPD] = sd;
                        sp[SPE] = se;
                        let s = score(&sp, nat);
                        res.push((s.0, s.1, s.2, s.3, sp, nat));
                    }
                }
            }
        }
    }
    res.sort_by(|x, y| y.0.partial_cmp(&x.0).unwrap().then(y.1.partial_cmp(&x.1).unwrap()));
    let mut shown = 0;
    let mut seen = std::collections::HashSet::new();
    for r in &res {
        // one line per distinct result (many spreads tie exactly)
        let key = ((r.0 * 1e6) as i64, (r.1 * 1e6) as i64, (r.2 * 1e6) as i64, (r.3 * 1e6) as i64);
        if !seen.insert(key) {
            continue;
        }
        println!("{:.3} races won, {:.3} faster, {:.3} take two hits, {:.3} 2HKO  {}", r.0, r.1, r.2, r.3, fmt(&r.4, r.5));
        shown += 1;
        if shown >= top {
            break;
        }
    }
}
