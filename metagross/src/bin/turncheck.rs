//! `turncheck TEAMS OUT N`: N starts, each written twice: as picked, and with either side's leads named in the other order (k = i % 4: bit 0 the viewer's, bit 1 the other's). For `exp/scale/turncheck.py`.
use metagross::{feat::Feat, preview, rec};
use std::io::Write;
use vgc::rng::{Rng, Xoshiro};
use vgc::search::player::random_preview;
use vgc::state::*;
fn main() {
    let a: Vec<String> = std::env::args().collect();
    let teams = vgc::team::parse_team_file(&std::fs::read_to_string(&a[1]).unwrap()).unwrap();
    let mut f = std::fs::File::create(&a[2]).unwrap();
    let mut r = Xoshiro::new(5);
    for i in 0..a[3].parse::<usize>().unwrap() {
        let (x, y) = (r.random(teams.len() as u32) as usize, r.random(teams.len() as u32) as usize);
        let p = [random_preview(teams[x].1.len(), &mut r), random_preview(teams[y].1.len(), &mut r)];
        let mut q = p;
        for s in 0..2 { if i % 4 >> s & 1 == 1 { q[s].0.swap(0, 1) } }
        let s = r.next_u64();
        let mut buf = vec![];
        for w in [p, q] {
            let b = preview::start(&Battle::new([&teams[x].1, &teams[y].1]), w, s);
            let ft = Feat::new(&b, 0, true);
            let z: Vec<Vec<f32>> = (0..4).map(|k| vec![0.0; ft.opt[k].len()]).collect();
            rec::write(&ft, &rec::Target { op: [&z[0], &z[1], &z[2], &z[3]], pol: [true, true], z: 0.5, v: 0.5, aux: [0.0; 3], turn: 1 }, &mut buf);
        }
        f.write_all(&buf).unwrap();
    }
}
