//! Does the scouted plan beat a random one? `bringtest TEAMS MATCHUPS SCOUT_GAMES`
use tyranitar::{battle::*, bring::*, pilot::*, rng::Rng, team::*};
fn main() {
    let a: Vec<String> = std::env::args().collect(); let (teams, _) = parse_teams(&std::fs::read_to_string(&a[1]).unwrap(), "t"); let teams: Vec<_> = teams.into_iter().filter(|t| t.sets.len() == 6).collect();
    let (n, sc): (usize, usize) = (a[2].parse().unwrap(), a[3].parse().unwrap());
    let v: Vec<f64> = std::thread::scope(|s| (0..4).map(|k| { let teams = &teams; s.spawn(move || { let mut r = Rng::new(k as u64 + 9); let mut v = vec![]; let ps = plans(6);
        for m in 0..n / 4 { let t = |r: &mut Rng| teams[r.below(teams.len())].sets.iter().map(Mon::new).collect::<Vec<_>>(); let (x, y) = (t(&mut r), t(&mut r)); let mu = scout(&x, &y, sc, (m * 4 + k) as u64);
            let mut q = 0.0; for g in 0..20 { let sd = r.next(); let (px, py) = (mu.draw(0, &mut r), mu.draw(1, &mut r)); let (rx, ry) = (ps[r.below(90)], ps[r.below(90)]);
                q += if g % 2 == 0 { play(&pick(&x, &px), &pick(&y, &ry), sd, [&WEIGHTS; 2], [FULL; 2]) } else { 1.0 - play(&pick(&x, &rx), &pick(&y, &py), sd, [&WEIGHTS; 2], [FULL; 2]) } as f64 / 20.0; } v.push(q); } v }) }).collect::<Vec<_>>().into_iter().flat_map(|h| h.join().unwrap()).collect());
    let m = v.iter().sum::<f64>() / v.len() as f64; let sd = (v.iter().map(|x| (x - m).powi(2)).sum::<f64>()).sqrt() / v.len() as f64; println!("scouted plans against random ones: {:.1}% ± {:.1}", 100.0 * m, 100.0 * sd);
}
