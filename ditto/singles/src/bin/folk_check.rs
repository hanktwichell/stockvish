//! `folk_check NET.folk RECORDS SHARES.f32 N`: the engine's figures for the model of people against the trainer's (`EXACT=1 folk.py ... --ask`), on N records spread over the file.
use singles::{folk::*, folk_net::*};
fn main() {
    let a: Vec<String> = std::env::args().collect(); let net = FolkNet::read(&a[1]).unwrap(); let z = std::mem::size_of::<Seen>(); let (r, s) = (std::fs::read(&a[2]).unwrap(), std::fs::read(&a[3]).unwrap()); let n = r.len() / z; let want: usize = a[4].parse().unwrap();
    let (mut worst, mut off, mut done) = (0f32, 0, 0); let t = std::time::Instant::now();
    for i in (0..n).step_by((n / want).max(1)) {
        let x: Seen = unsafe { std::ptr::read_unaligned(r[i * z..].as_ptr() as *const Seen) }; let o = net.shares(&x); done += 1;
        let e = (0..CHOICES).map(|j| (o[j] - f32::from_le_bytes(s[(i * CHOICES + j) * 4..][..4].try_into().unwrap())).abs()).fold(0.0, f32::max); worst = worst.max(e); off += (e > 1e-3) as u32;
    }
    println!("{done} records, {off} off by more than 0.001, worst {worst:.6}, {:.2} ms each", t.elapsed().as_secs_f64() * 1e3 / done as f64);
}
