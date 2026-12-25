//! `xcheck TEAMS GAMES SEED`: the richer features against `src/feat.rs` and against the simulator, on positions of games between
//! the rules player's priors with random moves mixed in.
//! 1. Tokens, field and the first 16 facts of every option must equal `src/feat.rs`'s, number for number.
//! 2. The knock-out chance of every option (shortcut included) against all sixteen damage rolls asked of the simulator.
//! 3. The time of both feature codes with options.
use mgx::feat as xf;
use metagross::feat as mf;
use vgc::rng::{Rng, Xoshiro};
use vgc::sim::choice::SlotChoice;
use vgc::sim::Ctx;
use vgc::state::*;

fn main() {
    let a: Vec<String> = std::env::args().collect();
    let teams = vgc::team::parse_team_file(&std::fs::read_to_string(&a[1]).unwrap()).unwrap();
    let (games, seed): (usize, u64) = (a[2].parse().unwrap(), a[3].parse().unwrap());
    let mut r = Xoshiro::new(seed);
    let mut pos: Vec<Battle> = vec![];
    for _ in 0..games {
        let (x, y) = (r.random(teams.len() as u32) as usize, r.random(teams.len() as u32) as usize);
        let mut b = Battle::new([&teams[x].1, &teams[y].1]);
        let picks = [vgc::search::player::random_preview(teams[x].1.len(), &mut r), vgc::search::player::random_preview(teams[y].1.len(), &mut r)];
        let mut gr = Xoshiro::new(r.next_u64());
        b.team_preview(&mut Ctx::new(&mut gr), picks);
        let mut n = 0;
        while !b.ended && n < 100 {
            n += 1;
            pos.push(b);
            let f = mf::Feat::new(&b, 0, true);
            let l = metagross::judge::rule_logits(&f);
            let ch = [0, 1].map(|s| { let p = metagross::judge::joint(&f, &l, s); if r.random(4) == 0 { f.legal[s][r.random(f.legal[s].len() as u32) as usize] } else { f.legal[s][metagross::search::draw(&p, &mut r)] } });
            b.choose(&mut Ctx::new(&mut gr), ch);
        }
    }
    let (mut same, mut opts, mut worst) = (0usize, 0usize, 0f32);
    let (mut kos, mut kbad, mut kmid, mut kworst) = (0usize, 0usize, 0usize, 0f32);
    let mut tdiff = 0usize;
    let mut sums = [0f64; xf::OF];
    let mut nz = [0usize; xf::OF];
    for b in &pos {
        for persp in 0..2 {
            let (x, m) = (xf::Feat::new(b, persp, true), mf::Feat::new(b, persp, true));
            assert!(x.x == m.x && x.g == m.g && x.ids == m.ids && x.at == m.at && x.legal == m.legal && x.legal_ix == m.legal_ix, "tokens differ");
            for s in 0..4 {
                assert_eq!(x.opt[s].len(), m.opt[s].len());
                for (e, o) in x.opt[s].iter().zip(&m.opt[s]) {
                    assert!(e.c == o.c && e.mv == o.mv && e.tgt == o.tgt, "option differs");
                    for q in 0..16 { worst = worst.max((e.f[q] - o.f[q]).abs()) }
                    for q in 0..xf::OF { sums[q] += e.f[q] as f64; nz[q] += (e.f[q] != 0.0) as usize; assert!(q < 16 || e.f[q].is_finite() && e.f[q] >= 0.0 && e.f[q] <= 1.0001, "fact {q} out of range: {}", e.f[q]) }
                    opts += 1;
                    // the knock-out chance against the sixteen rolls
                    let real = if (s < 2) == (persp == 0) { 0 } else { 1 };
                    let q = s % 2;
                    if let SlotChoice::Move { slot, target, .. } = e.c {
                        if slot < 4 && x.at[real][q] != xf::EMPTY {
                            let o = 1 - real;
                            let two = x.at[o][0] != xf::EMPTY && x.at[o][1] != xf::EMPTY;
                            let spread = e.f[6] > 0.0;
                            for j in 0..2 {
                                if x.at[o][j] == xf::EMPTY || !(spread || target == j as i8 + 1) { continue; }
                                let hp = b.m(Pos::new(o, j)).hp.max(1) as f32;
                                let n = (0..16).filter(|&roll| { let mut sc = *b; xf::roll_damage(&mut sc, Pos::new(real, q), Pos::new(o, j), slot as usize, two, roll) >= hp }).count();
                                let got = e.f[if spread && j == 1 { 32 } else { 17 }];
                                kos += 1; kmid += (n > 0 && n < 16) as usize; { let mid = { let mut sc = *b; xf::roll_damage(&mut sc, Pos::new(real, q), Pos::new(o, j), slot as usize, two, 8) } / hp; let tab = e.f[if spread && j == 1 { 15 } else { 7 }] * 2.0; if (mid.min(2.0) - tab).abs() > 1e-4 { tdiff += 1 } }
                                let dlt = (got - n as f32 / 16.0).abs();
                                kworst = kworst.max(dlt); kbad += (dlt > 1e-6) as usize; if dlt > 1e-6 && kbad <= 8 { let mid = { let mut sc = *b; xf::roll_damage(&mut sc, Pos::new(real, q), Pos::new(o, j), slot as usize, two, 8) }; { let am = b.m(Pos::new(real, q)); let d = vgc::dex::dex(); let mut rng = vgc::rng::FixedRng { f: 0.5 }; let mut sc = *b; let mut cx = Ctx::new(&mut rng); let mut act = vgc::sim::damage::ActiveMove::new(am.moves[slot as usize]); act.spread_hit = false; let fr = sc.get_damage(&mut cx, Pos::new(real, q), Pos::new(o, j), &act).map(|r| r.damage); eprintln!("    attacker {} ability {} item {} slot {slot} moves {:?} fresh fixed 0.5: {fr:?} target {} mid_turn {} request {:?}", d.sp(am.species).name, d.ability(am.ability).name, d.item(am.item).name, (0..am.nmoves as usize).map(|i| d.mv(am.moves[i]).id.clone()).collect::<Vec<_>>(), d.sp(b.m(Pos::new(o, j)).species).name, b.mid_turn, b.request); }
eprintln!("  differs: {} hp {hp} rolls {n}/16 said {got} middle {mid} table {} spread {spread} two {two}", vgc::dex::dex().mv(b.m(Pos::new(real, q)).moves[slot as usize]).id, e.f[7]); }
                            }
                        }
                    }
                }
            }
            same += 1;
        }
    }
    println!("{} positions, both views: tokens, field, legal choices equal in {same}; {opts} options, largest difference in the first 16 facts {worst:e}", pos.len());
    println!("knock-out chance: {kos} move-target pairs, {kmid} with a chance strictly between 0 and 1, {kbad} differ from the sixteen rolls (largest difference {kworst})");
    println!("damage table against a fresh copy of the position, middle roll: {tdiff} of {kos} pairs differ (the table's shared scratch copy keeps what earlier questions changed, e.g. a used resist berry)");
    println!("mean of each new fact (share of options where it is not zero):");
    for q in 16..xf::OF { println!("  {q}: {:.3} ({:.1}%)", sums[q] / opts as f64, 100.0 * nz[q] as f64 / opts as f64) }
    for (name, which) in [("src/feat.rs", 0), ("exp/src/feat.rs", 1)] {
        let t = std::time::Instant::now();
        let mut k = 0usize;
        for b in &pos { if which == 0 { k += mf::Feat::new(b, 0, true).opt[0].len() } else { k += xf::Feat::new(b, 0, true).opt[0].len() } }
        println!("{name}: {:.1} us a position with options ({k})", t.elapsed().as_secs_f64() * 1e6 / pos.len() as f64);
    }
}
