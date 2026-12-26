//! `read_check GAMES SEED SPEC [SPEC2]`: does reading the foe's choices find its sets? Games of SPEC (with `read=1`) against SPEC2 (or itself); at each of
//! SPEC's choices, for the foe's Pokemon out: the odds given to its true set, by how far the choices are trusted. Bits lost, the lower the better.
use pikapro::*;
use singles::{game::*, guess::*, player::*, *};
const T: [f32; 7] = [0.0, 0.15, 0.3, 0.5, 0.7, 1.0, 1.4];
fn main() {
    let a: Vec<String> = std::env::args().collect(); let (n, seed): (u64, u64) = (a[1].parse().unwrap(), a[2].parse().unwrap()); let pl = Player::new(&a[3]); let other = a.get(4).map(|s| Player::new(s)); let base = battle(1, 2, 3); let p = pool();
    let (mut bits, mut parts, mut k) = ([0f64; 7], [[0f64; 7]; 3], 0f64); let mut time = 0.0; let mut looks = 0; let mut size = 0.0;
    for g in 0..n {
        let z = mix(seed ^ g << 16); let mut x = Game::new(mix(z), mix(z + 1), z + 2); let mut step = 0;
        while !x.b.is_over() { step += 1; let c = SideId::BOTH.map(|s| x.asked(s).then(|| {
            let i = s.index(); let me = other.is_none() || i == 0; let q = if me { &pl } else { other.as_ref().unwrap() };
            let t = std::time::Instant::now(); q.read(&mut x.known[i], &base, mix(z ^ step)); if me { time += t.elapsed().as_secs_f64(); looks += 1 }
            if me && let Some(w) = x.known[i].foe().slots[0].row {
                let y = &x.known[i]; let g = Guess::new(y); let s = &x.truth(s)[w as usize]; let r = &g.rows[w as usize]; let odds: Vec<Option<f32>> = r.iter().map(|x| y.read.odds.get(&(w, p.class[x.0 as usize][x.1 as usize])).copied()).collect();
                let of = |x: &(u32, u8)| &p.teams[x.0 as usize][x.1 as usize]; let sorted = |s: &pikapro_teams::random_battle::RandomSet| { let mut m: Vec<_> = s.moves.iter().copied().collect(); m.sort(); m }; let tm = sorted(s);
                let hit: Vec<[bool; 3]> = r.iter().map(|x| { let o = of(x); [sorted(o) == tm, o.item == s.item, o.tera_type == s.tera_type] }).collect();
                if hit.iter().any(|h| h[0] && h[1] && h[2]) { k += 1.0; size += r.len() as f64; let lo = odds.iter().flatten().copied().fold(0.0, f32::min);
                    for (j, t) in T.iter().enumerate() { let v: Vec<f64> = odds.iter().map(|o| ((o.unwrap_or(lo) * t) as f64).exp()).collect(); let all: f64 = v.iter().sum(); let of = |f: &dyn Fn(&[bool; 3]) -> bool| -(v.iter().zip(&hit).filter(|x| f(x.1)).map(|x| x.0).sum::<f64>() / all).log2();
                        bits[j] += of(&|h| h[0] && h[1] && h[2]); for q in 0..3 { parts[q][j] += of(&|h| h[q]) } } }
            }
            q.choose(&x.known[i], &|| x.truth(s), &x.b, &base, mix(z ^ step << 8 ^ (i as u64) << 4))
        })); x.play(c) }
    }
    let f = |x: &[f64; 7]| x.iter().map(|b| format!("{:.3}", b / k)).collect::<Vec<_>>().join(" "); println!("{k} looks, {:.0} sets each, {:.2} ms to read; trust {T:?}\nset   {}\nmoves {}\nitem  {}\ntera  {}", size / k, time * 1e3 / looks as f64, f(&bits), f(&parts[0]), f(&parts[1]), f(&parts[2]));
}
