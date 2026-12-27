//! `fixcheck SPEC TEAMS GAMES`: the players of `lab::fixed` against SPEC itself: how often a habit changes SPEC's choice, how often nothing legal keeps it, and what it costs.
use lab::{fixed::Fixed, *}; use vgc::{rng::{Rng, Xoshiro}, search::player::{from_spec, random_preview, Player}, sim::Ctx, state::*};
fn main() {
    let a: Vec<String> = std::env::args().collect(); let teams = read_teams(&a[2]); let n: usize = a[3].parse().unwrap();
    for k in 0..10 { let mut r = Xoshiro::new(5); let (mut w, mut z) = (0.0, [0u32; 3]); for g in 0..n { let (x, y) = (r.random(teams.len() as u32) as usize, r.random(teams.len() as u32) as usize); let b0 = Battle::new([&teams[x].1, &teams[y].1]);
        let mut f = Fixed::new(&format!("fix:{k}:{}", a[1]), r.next_u64()); let mut o = from_spec(&a[1], r.next_u64()); let s = g % 2; let mut b = metagross::preview::start(&b0, [random_preview(6, &mut r), random_preview(6, &mut r)], r.next_u64()); let mut gr = Xoshiro::new(r.next_u64()); let mut t = 0;
        while !b.ended && t < 200 { t += 1; let c = [0, 1].map(|q| { let l = b.legal_choices(q, false); if l.len() == 1 { l[0] } else if q == s { f.choose(&b, q) } else { o.choose(&b, q) } }); b.choose(&mut Ctx::new(&mut gr), c); }
        w += match b.winner { Some(v) if v as usize == s => 1.0, Some(_) => 0.0, None => 0.5 }; for i in 0..3 { z[i] += f.seen[i] } }
      println!("habit {k}: {:.1} turns a game, changes its choice on {:.0}% of them, can't keep it on {:.1}%; against itself without the habit {:.1}% ± {:.1}", z[0] as f32 / n as f32, 100.0 * z[1] as f32 / z[0] as f32, 100.0 * z[2] as f32 / z[0] as f32, 100.0 * w / n as f32, 98.0 / (n as f32).sqrt()); }
}
