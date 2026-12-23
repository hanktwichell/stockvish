//! `search::matchup`'s quick estimates against the sim's own damage and Speed, on positions from random games.
use vgc::rng::{FixedRng, Rng, Xoshiro};
use vgc::search::matchup::estimate;
use vgc::search::vnet::rough_hit;
use vgc::sim::Ctx;
use vgc::state::*;
use vgc::team::parse_team_file;

#[test]
fn close_to_the_sim() {
    let mut teams = vec![];
    for f in std::fs::read_dir(concat!(env!("CARGO_MANIFEST_DIR"), "/teams/real")).unwrap() {
        let p = f.unwrap().path();
        if p.extension().map_or(false, |e| e == "txt") {
            if let Ok(t) = parse_team_file(&std::fs::read_to_string(&p).unwrap()) {
                teams.extend(t.into_iter().filter(|t| t.1.len() >= 4));
            }
        }
    }
    assert!(!teams.is_empty());
    let show = std::env::var("SHOW").is_ok();
    let mut r = Xoshiro::new(5);
    let (mut n, mut new_err, mut old_err, mut new_far, mut old_far, mut speeds, mut speed_bad) = (0u32, 0f64, 0f64, 0u32, 0u32, 0u32, 0u32);
    let mut worst: std::collections::BTreeMap<String, (u32, f64)> = Default::default();
    for g in 0..400u64 {
        let ta = &teams[r.random(teams.len() as u32) as usize].1;
        let tb = &teams[r.random(teams.len() as u32) as usize].1;
        let mut b = Battle::new([ta, tb]);
        let mut rng = Xoshiro::new(g + 100);
        let mut cx = Ctx::new(&mut rng);
        b.team_preview(&mut cx, [vgc::sim::choice::TeamChoice([0, 1, 2, 3]); 2]);
        for _ in 0..40 {
            if b.ended {
                break;
            }
            if b.request == RequestKind::Move {
                let mu = estimate(&b);
                for p in Battle::all_positions() {
                    // one that can still Mega Evolve is read as its Mega: nothing to compare with yet
                    let to_mega = |q: Pos| b.m(q).can_mega.is_some() && !b.sides[q.side as usize].mega_used;
                    if !b.is_active_alive(p) || to_mega(p) {
                        continue;
                    }
                    let i = b.sides[p.side as usize].active[p.slot as usize] as usize;
                    speeds += 1;
                    if (mu.speed[p.side as usize][i] - b.action_speed(p) as f32).abs() > 2.0 {
                        speed_bad += 1;
                        if show {
                            let m = b.m(p);
                            println!("speed {} {} {} {} {:?}", mu.speed[p.side as usize][i], b.action_speed(p), vgc::dex::dex().sp(m.species).id, vgc::dex::dex().ability(m.ability).id, m.boosts);
                        }
                    }
                    for ts in 0..2 {
                        let t = Pos::new(1 - p.side as usize, ts);
                        if !b.is_active_alive(t) || to_mega(t) {
                            continue;
                        }
                        let j = b.sides[t.side as usize].active[t.slot as usize] as usize;
                        let (m, f) = (*b.m(p), *b.m(t));
                        // abilities that absorb a move act before the calculation
                        let absorbs = ["waterabsorb", "stormdrain", "dryskin", "voltabsorb", "lightningrod", "motordrive", "flashfire",
                            "wellbakedbody", "sapsipper", "eartheater", "soundproof", "bulletproof", "windrider", "armortail",
                            "queenlymajesty", "dazzling"];
                        let ally = Pos::new(t.side as usize, 1 - t.slot as usize);
                        let has = |q: Pos| absorbs.contains(&vgc::dex::dex().ability(b.ability(q)).id.as_str());
                        if has(t) || (b.is_active_alive(ally) && has(ally)) || b.field.terrain == Terrain::Psychic {
                            continue;
                        }
                        // the sim's best attack: one hit, mid roll, no crit
                        let mut best = (0f32, String::new());
                        for k in 0..m.nmoves as usize {
                            let id = m.moves[k];
                            let mv = vgc::dex::dex().mv(id);
                            if mv.is_status() || m.pp[k] == 0 || mv.multihit.is_some() || mv.ohko || mv.will_crit {
                                continue;
                            }
                            if m.vol.choice_lock.map_or(false, |l| l != id)
                                || (m.vol.encore_turns > 0 && m.vol.encore_move as usize != k)
                                || (m.vol.disable_turns > 0 && m.vol.disable_move == id)
                                || (mv.id == "fakeout" && m.move_actions > 0) {
                                continue;
                            }
                            let mut one = FixedRng { f: 0.5 };
                            let mut cx = Ctx::new(&mut one);
                            let mut c = b;
                            if let Some(d) = c.damage_of(&mut cx, p, t, id) {
                                let x = (d as f32 / f.hp.max(1) as f32).min(1.0);
                                if x > best.0 {
                                    best = (x, mv.id.clone());
                                }
                            }
                        }
                        if m.moves[..m.nmoves as usize].iter().any(|&x| {
                            let mv = vgc::dex::dex().mv(x);
                            mv.multihit.is_some() || mv.ohko || mv.will_crit
                        }) {
                            continue;
                        }
                        n += 1;
                        let e = (mu.hit[p.side as usize][i][j] - best.0).abs();
                        let eo = (rough_hit(&m, &f) - best.0).abs();
                        new_err += e as f64;
                        old_err += eo as f64;
                        new_far += (e > 0.15) as u32;
                        old_far += (eo > 0.15) as u32;
                        if show && e > 0.5 {
                            println!("{:.2} {:.2} {} {} item {} hp {}/{} vol {:?}", mu.hit[p.side as usize][i][j], best.0, best.1, vgc::dex::dex().sp(f.species).id, vgc::dex::dex().item(f.item).id, f.hp, f.maxhp, f.vol.charging);
                        }
                        if e > 0.1 {
                            let d = vgc::dex::dex();
                            let key = format!("{} {} [{}] -> {} ({})", d.sp(m.species).id, best.1, d.ability(m.ability).id, d.sp(f.species).id, d.ability(f.ability).id);
                            let w = worst.entry(key).or_default();
                            w.0 += 1;
                            w.1 += (mu.hit[p.side as usize][i][j] - best.0) as f64;
                        }
                    }
                }
            }
            let ch = [0, 1].map(|s| {
                let l = b.legal_choices(s, false);
                l[r.random(l.len() as u32) as usize]
            });
            vgc::search::advance(&mut b, &mut cx, ch);
        }
    }
    let nf = n as f64;
    println!("{n} pairs: error {:.4} (first encoding {:.4}), over 0.15: {:.3} ({:.3}); Speed off {speed_bad} of {speeds}",
        new_err / nf, old_err / nf, new_far as f64 / nf, old_far as f64 / nf);
    if show {
        let mut w: Vec<_> = worst.into_iter().collect();
        w.sort_by_key(|x| std::cmp::Reverse(x.1 .0));
        for (k, (c, e)) in w.iter().take(30) {
            println!("{c:5} {:+.2}  {k}", e / *c as f64);
        }
    }
    assert!(new_err / nf < 0.03 && new_err < old_err / 3.0);
    assert!((speed_bad as f64) < 0.01 * speeds as f64);
}
