//! (After Salamence's.) Compares `facts::damage` with the simulator's own damage on positions from random play: `dmgcheck TEAMS GAMES`.
use ditto::facts::*;
use std::collections::HashMap;
use vgc::dex::*;
use vgc::rng::{FixedRng, Rng, Xoshiro};
use vgc::sim::{choice::TeamChoice, Ctx};
use vgc::state::*;
fn main() {
    let a: Vec<String> = std::env::args().collect();
    let teams = vgc::team::parse_team_file(&std::fs::read_to_string(&a[1]).unwrap()).unwrap();
    let dump = a.get(3).is_some();
    let games: usize = a[2].parse().unwrap();
    let mut r = Xoshiro::new(5);
    let mut imm = 0; let (mut n, mut err, mut big) = (0usize, 0f64, 0usize);
    let mut by: HashMap<String, (usize, f64, f64, usize)> = HashMap::new();
    let (mut tq, mut te) = (0u128, 0u128);
    for _ in 0..games {
        let (x, y) = (r.random(teams.len() as u32) as usize, r.random(teams.len() as u32) as usize);
        let mut b = Battle::new([&teams[x].1, &teams[y].1]);
        let pick = |r: &mut Xoshiro| { let mut v = [0u8, 1, 2, 3, 4, 5]; for i in 0..4 { let j = i + r.random(6 - i as u32) as usize; v.swap(i, j); } TeamChoice([v[0], v[1], v[2], v[3]]) };
        let p = [pick(&mut r), pick(&mut r)];
        let mut g = Xoshiro::new(r.next_u64());
        b.team_preview(&mut Ctx::new(&mut g), p);
        let mut k = 0;
        while !b.ended && k < 100 {
            k += 1;
            if b.request == RequestKind::Move {
                let l = Live::new(&b);
                for s in 0..2 { for sl in 0..2 { let p = Pos::new(s, sl); if !b.is_active_alive(p) { continue; }
                    let am = *b.m(p); let ac = Card::new(&am);
                    for ts in 0..2 { let t = Pos::new(1 - s, ts); if !b.is_active_alive(t) { continue; }
                        let tm = *b.m(t); let tc = Card::new(&tm); let two = b.foes_alive(p).count() > 1;
                        for i in 0..am.nmoves as usize { let at = &ac.atk[i]; if !at.damaging { continue; }
                            let two2 = two || (at.hits_ally && b.ally_alive(p).is_some());
                            let mut b2 = b; let mut f = FixedRng { f: 0.5 };
                            let t0 = std::time::Instant::now();
                            let real = b2.damage_of(&mut Ctx::new(&mut f), p, t, am.moves[i]).unwrap_or(0) as f32 / tm.maxhp as f32;
                            te += t0.elapsed().as_nanos();
                            let hits = dex().mv(am.moves[i]).multihit.map_or(1.0, |_| 0.0);
                            if hits == 0.0 { continue; }
                            let t0 = std::time::Instant::now();
                            let q = damage(&b, &l, at, &ac, &am, &tc, &tm, 1 - s, two2, (speed(&b, s, b.sides[s].active[sl] as usize), speed(&b, 1 - s, b.sides[1 - s].active[ts] as usize)));
                            tq += t0.elapsed().as_nanos();
                            // (abilities that take a type whole are the simulator's next step, not `damage_of`'s)
                            if q == 0.0 && real > 0.0 { imm += 1; continue; }
                            let e = (q.min(1.5) - real.min(1.5)).abs() as f64; n += 1; err += e; if e > 0.08 { big += 1 }
                            let d = dex(); if e > 0.08 && dump { println!("X {} A={} D={} i={} j={} w={:?} t={:?} st={:?} type={:?} acts={} ratio={:.2} hp={:.2}/{:.2}", d.mv(am.moves[i]).id, d.abilities[am.ability as usize].id, d.abilities[tm.ability as usize].id, d.items[am.item as usize].id, d.items[tm.item as usize].id, b.weather(), b.field.terrain, am.status, all_types()[at.typ as usize], d.sp(am.species).id, real / q.max(0.001), am.hp_fraction(), tm.hp_fraction()); } let w = am.status != Status::None;
                            for key in [format!("m {}", d.mv(am.moves[i]).id), format!("A {}", d.abilities[am.ability as usize].id), format!("D {}", d.abilities[tm.ability as usize].id), format!("i {}", d.items[am.item as usize].id), format!("j {}", d.items[tm.item as usize].id), format!("status {w}")] { let z = by.entry(key).or_default(); z.3 += 1; if e > 0.08 { z.0 += 1; z.1 += q as f64; z.2 += real as f64; } }
                        } } } }
            }
            let c = [0, 1].map(|s| { let l = b.legal_choices(s, true); l[r.random(l.len() as u32) as usize] });
            b.choose(&mut Ctx::new(&mut g), c);
        }
    }
    println!("{n} hits, mean error {:.4} of HP, {:.2}% off by >0.08; est {} ns, sim {} ns", err / n as f64, 100.0 * big as f64 / n as f64, tq / n as u128, te / n as u128);
    println!("{imm} more where the estimate is none");
    let mut v: Vec<_> = by.into_iter().filter(|x| x.1 .0 >= 20).collect(); v.sort_by(|x, y| (y.1 .0 as f64 / y.1 .3 as f64).total_cmp(&(x.1 .0 as f64 / x.1 .3 as f64)));
    for (k, (c, q, re, all)) in v.iter().take(60) { println!("{k}: {c} of {all} ({:.0}%) est {:.2} sim {:.2}", 100.0 * *c as f64 / *all as f64, q / *c as f64, re / *c as f64); }
}
