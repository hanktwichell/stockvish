//! `selfplay OUT GAMES THREADS SEED SPEC [FAST EACH]`: games of a player against itself with hidden sets; every position both ways of training need:
//! the full battle, how the searches split their visits, their win chance, and the result.
//! With FAST, only one choice in EACH is SPEC's; the others are the player FAST's, whose shares are not written (more whole games for the same time; the policy learns from SPEC's searches only).
//! A record: the features (`feat::Feat`), then for each side 13 choices (kind and number: move id, +1000 with Terastallization, 2000 +
//! place in the team; 65535 none) and their shares, then for side 0 the searches' win chance and the result.
use pikapro::*;
use singles::{feat::*, game::*, guess, player::*, *};
use std::io::Write;
use std::sync::{atomic::{AtomicUsize, Ordering}, Mutex};
fn main() {
    let a: Vec<String> = std::env::args().collect(); let (games, th, seed): (usize, usize, u64) = (a[2].parse().unwrap(), a[3].parse().unwrap(), a[4].parse().unwrap()); let pl = Player::new(&a[5]); let fast = a.get(6).map(|x| Player::new(x)); let each: u64 = a.get(7).map_or(1, |x| x.parse().unwrap()); guess::pool();
    let next = AtomicUsize::new(0); let out = Mutex::new((std::io::BufWriter::new(std::fs::File::create(&a[1]).unwrap()), 0usize)); let t0 = std::time::Instant::now();
    std::thread::scope(|sc| for _ in 0..th { sc.spawn(|| { let base = battle(1, 2, 3); loop {
        let g = next.fetch_add(1, Ordering::Relaxed); if g >= games { break; } let z = mix(seed ^ (g as u64) << 16);
        let mut x = Game::new(mix(z), mix(z + 1), z + 2); let mut r = BattleRng::new(Seed::fast(z + 3)); let mut rows: Vec<(Feat, [[u16; 13]; 2], [[f32; 13]; 2], f32)> = vec![]; let mut step = 0u64;
        while !x.b.is_over() {
            step += 1; let mut kind = [[65535u16; 13]; 2]; let mut share = [[0f32; 13]; 2]; let mut v = vec![];
            let c = SideId::BOTH.map(|s| x.asked(s).then(|| {
                let i = s.index(); pl.read(&mut x.known[i], &base, mix(z ^ step << 9)); let long = fast.is_none() || mix(z ^ step << 10 ^ 0xfa57) % each == 0; let f = if long { &pl } else { fast.as_ref().unwrap() }.think(&x.known[i], &|| x.truth(s), &x.b, &base, mix(z ^ step << 8 ^ i as u64)); let l = *x.b.legal_actions(s); let t = &x.b.state().side(s).team;
                for (j, m) in f.mix.iter().take(13).enumerate() { kind[i][j] = match m.0 { SlotAction::Move { index, gimmick, .. } => t[0].moves.get(index as usize).map_or(0, |q| move_no(q.id)) + 1000 * gimmick.is_some() as u16, SlotAction::Switch(p) => 2000 + p as u16, _ => 65535 }; share[i][j] = m.1 } if !long { kind[i] = [65535; 13]; share[i] = [0.0; 13] }
                if f.iters > 0 { v.push(if i == 0 { f.value } else { 1.0 - f.value }) }
                // early in the game by the shares, now and then at random, else the best
                let u = r.random(1 << 20) as f32 / (1 << 20) as f32; let ok: Vec<_> = f.mix.iter().filter(|m| l.slot(0).contains(&m.0)).collect();
                if ok.is_empty() || u < 0.02 { return l.sample(&mut r); } if u < 0.3 { let mut w = r.random(1 << 20) as f32 / (1 << 20) as f32; for m in &ok { w -= m.1; if w <= 0.0 { return Choice::single(m.0) } } } Choice::single(ok[0].0)
            }));
            if !v.is_empty() { rows.push((feat(&x.b), kind, share, v.iter().sum::<f32>() / v.len() as f32)) }
            x.play(c);
        }
        let z = match x.b.result().unwrap().winner { Some(SideId::P1) => 1f32, Some(_) => 0.0, None => 0.5 };
        let mut buf = vec![]; for (f, k, s, v) in &rows {
            let raw = unsafe { std::slice::from_raw_parts(f as *const Feat as *const u8, std::mem::size_of::<Feat>()) }; buf.extend_from_slice(raw);
            for x in k.iter().flatten() { buf.extend(x.to_le_bytes()) } for x in s.iter().flatten() { buf.extend(x.to_le_bytes()) } buf.extend(v.to_le_bytes()); buf.extend(z.to_le_bytes());
        }
        let mut o = out.lock().unwrap(); o.0.write_all(&buf).unwrap(); o.1 += rows.len();
    } }); });
    let o = out.into_inner().unwrap(); println!("{games} games, {} positions, {} bytes each, {:.0} s", o.1, std::mem::size_of::<Feat>() + 26 * 6 + 8, t0.elapsed().as_secs_f64());
}
