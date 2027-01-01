//! `pairs RECORDS OUT`: the facts of `pair` for saved records, 134 bytes each: the damage shares (100 is all the HP left, at most 200), by
//! side, own place, foe's place (72); faster 2, as fast 1, slower 0, side 0's by its place and the foe's (36); each choice's damage (26).
//! `pairs check GAMES`: against what the first attack of a turn really does in games of random choices.
use singles::{feat::*, pair, *};
use pikapro::*;
fn main() {
    let a: Vec<String> = std::env::args().collect(); let z = std::mem::size_of::<Feat>(); let rec = z + 26 * 6 + 8;
    if a[1] == "check" { return check(a[2].parse().unwrap()) }
    let b = std::fs::read(&a[1]).unwrap(); let mut o = Vec::with_capacity(b.len() / rec * 134); let q = |x: f32| (x * 100.0).round().min(200.0) as u8; let t0 = std::time::Instant::now();
    for r in b.chunks_exact(rec) {
        let f: Feat = unsafe { std::ptr::read_unaligned(r.as_ptr() as *const Feat) }; let (t, p) = pair::all(&f); o.extend(p.best.iter().flatten().flatten().map(|x| q(*x))); o.extend(p.fast[0].iter().flatten().map(|x| (x + 1) as u8));
        for i in 0..26 { let c = u16::from_le_bytes([r[z + 2 * i], r[z + 2 * i + 1]]); o.push(if c == 65535 { 0 } else { q(pair::choice(&t, i / 13, c)) }) }
    }
    std::fs::write(&a[2], &o).unwrap(); eprintln!("{} records, {:.1} us each", o.len() / 134, t0.elapsed().as_secs_f64() * 1e6 / (o.len() / 134) as f64);
}
fn check(games: u64) {
    let (mut n, mut se, mut sr, mut srr, mut spp, mut srp) = (0f64, 0f64, 0f64, 0f64, 0f64, 0f64); let mut off: std::collections::HashMap<String, (u32, f32, f32)> = Default::default(); let mut sp = 0f64;
    for g in 0..games {
        let mut b = Battle::new(Format::gen9_random_battle(), [2 * g + 9, 2 * g + 10].map(|s| pikapro_teams::random_battle::to_team(&deal(s))), BattleOptions::new(Seed::fast(g))).unwrap(); let mut r = BattleRng::new(Seed::fast(g + 77)); let _ = b.drain_events().count();
        while !b.is_over() {
            let f = feat(&b); let (t, _) = pair::all(&f); let mut sw = false;
            for s in SideId::BOTH { let l = *b.legal_actions(s); if l.is_waiting() { continue } let v: Vec<SlotAction> = l.slot(0).iter().copied().filter(|x| matches!(x, SlotAction::Move { gimmick: None, .. })).collect();
                let c = if v.is_empty() { sw = true; l.sample(&mut r) } else { Choice::single(v[r.random(v.len() as u32) as usize]) }; b.submit(s, c).unwrap(); }
            let e: Vec<BattleEvent> = b.drain_events().collect(); if sw { continue }
            let Some(at) = e.iter().position(|x| matches!(x, BattleEvent::Move { .. })) else { continue }; let BattleEvent::Move { user: actor, move_id, .. } = &e[at] else { continue }; let s = actor.pos.side.index(); let (Some(x), Some(d)) = (&t[s][0], &t[1 - s][0]) else { continue };
            let end = e[at + 1..].iter().position(|x| matches!(x, BattleEvent::Move { .. } | BattleEvent::Upkeep)).map_or(e.len(), |p| at + 1 + p); let mut last = None;
            for y in &e[at + 1..end] { if let BattleEvent::Damage { target, hp, source: event::DamageSource::Move, .. } = y && target.pos.side.index() != s { last = Some(*hp as f32) } }
            let was = f.num[1 - s][0][1] * f.num[1 - s][0][2] * 384.0; let hit = last.is_some(); let lost = last.map_or(0.0, |h| 1.0 - h / was);
            let p = pair::hit(x, d, move_id.0, false).min(1.0); if p == 0.0 && !hit { continue } let l = lost.min(1.0);
            n += 1.0; se += ((p - l) as f64).powi(2); sr += l as f64; sp += p as f64; srr += (l as f64).powi(2); spp += (p as f64).powi(2); srp += (p * l) as f64;
            let o = off.entry(pikapro_data::gen9::DEX.move_(*move_id).name.to_string()).or_default(); o.0 += 1; o.1 += p; o.2 += l;
        }
    }
    println!("{n} first attacks: said {:.3}, done {:.3} of the HP left; root of the mean square {:.3}, correlation {:.3}", sp / n, sr / n, (se / n).sqrt(), (n * srp - sr * sp) / ((n * srr - sr * sr) * (n * spp - sp * sp)).sqrt());
    let mut v: Vec<_> = off.into_iter().filter(|x| x.1.0 >= 25).collect(); v.sort_by(|a, b| ((b.1.1 - b.1.2).abs() * 1.0 / (b.1.0 as f32).sqrt()).total_cmp(&((a.1.1 - a.1.2).abs() / (a.1.0 as f32).sqrt())));
    for (k, (n, p, l)) in v.iter().take(28) { print!("{k} {n}: {:.2}/{:.2}; ", p / *n as f32, l / *n as f32) } println!();
}
