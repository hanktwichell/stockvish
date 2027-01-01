//! `surprise NET ROWS.fea ...`: how well a predictor foresees decisions written by `decisions`, as the engine itself reads it
use tyranitar::foresee::*;
fn main() {
    let a: Vec<String> = std::env::args().collect(); let r = Reader::load(&std::fs::read(&a[1]).unwrap()); let (mut n, mut t, mut hit, mut us) = (0usize, 0.0f64, 0usize, 0u128);
    for f in &a[2..] { let v: Vec<u32> = std::fs::read(f).unwrap().chunks_exact(4).map(|c| u32::from_le_bytes([c[0], c[1], c[2], c[3]])).collect(); let mut at = 0; while at < v.len() { let (m, k) = (v[at + 1] as usize, v[at + 2] as usize); at += 3; let did = &v[at..at + k]; at += k;
        let mut x: Vec<Row> = vec![]; let mut g: Vec<[f32; G]> = vec![]; for i in 0..m { let q = &v[at + i * (F + 2 + G)..]; x.push(std::array::from_fn(|j| f32::from_bits(q[j]))); g.push(std::array::from_fn(|j| f32::from_bits(q[F + 2 + j]))); } at += m * (F + 2 + G); if k == 0 { continue; }
        let s = std::time::Instant::now(); let p = r.read(&x, &g); us += s.elapsed().as_micros(); n += 1; t -= did.iter().map(|&i| p[i as usize]).sum::<f32>().max(1e-6).ln() as f64; let best = (0..m).max_by(|&a, &b| p[a].total_cmp(&p[b])).unwrap(); hit += did.contains(&(best as u32)) as usize; } }
    println!("{n} decisions: surprise {:.4}, first guess right {:.1}%, {:.0} us each", t / n as f64, 100.0 * hit as f64 / n as f64, us as f64 / n as f64);
}
