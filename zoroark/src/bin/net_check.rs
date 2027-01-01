//! `net_check NET RECORDS N`: the network's value and policy figures for the first records, to hold against the trainer's.
use singles::{feat::*, net::*};
fn main() {
    let a: Vec<String> = std::env::args().collect(); let n = Net::read(&a[1]).unwrap(); let b = std::fs::read(&a[2]).unwrap(); let z = std::mem::size_of::<Feat>(); let rec = z + 26 * 6 + 8; let t = std::time::Instant::now(); let mut k = 0; let mut sum = 0.0;
    for r in b.chunks_exact(rec).take(a[3].parse().unwrap()) {
        let f: Feat = unsafe { std::ptr::read_unaligned(r.as_ptr() as *const Feat) }; let l = n.look(&f); k += 1; if std::env::var("QUIET").is_ok() { sum += l.value; continue } print!("{:.5}", l.value);
        for i in 0..26 { let c = u16::from_le_bytes([r[z + 2 * i], r[z + 2 * i + 1]]); if c != 65535 { print!(" {:.4}", n.score(&l, i / 13, c)) } } println!();
    }
    eprintln!("{sum} {:.2} us a look", t.elapsed().as_secs_f64() * 1e6 / k as f64);
}
