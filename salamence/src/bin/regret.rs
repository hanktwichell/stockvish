//! How much settings give away against a long search: `regret ref RAW N THREADS OUT SPEC` searches N of the positions
//! `$WATCH` kept, long; `regret test REF THREADS SPEC...` scores each spec's choice (and mix) in those games.
//! Given away: win chance lost against the reference's opponent mix; against that opponent's best answer to our mix.
use salamence::{arena::*, player::Sal, search::*};
use std::sync::{atomic::{AtomicUsize, Ordering}, Mutex};
use vgc::sim::choice::Choice;
#[derive(Copy, Clone)]
struct Head { seen: Seen, n: u32, k: u32 }
fn bytes<T: Copy>(x: &[T]) -> &[u8] { unsafe { std::slice::from_raw_parts(x.as_ptr() as *const u8, std::mem::size_of_val(x)) } }
fn take<T: Copy>(d: &[u8], at: &mut usize, n: usize) -> Vec<T> { let z = std::mem::size_of::<T>(); let v = (0..n).map(|i| unsafe { std::ptr::read_unaligned(d[*at + i * z..].as_ptr() as *const T) }).collect(); *at += n * z; v }
struct Ref { seen: Seen, ours: Vec<Choice>, theirs: Vec<f32>, m: Vec<f32> }
fn all<T: Send, R: Send>(d: &[T], th: usize, spec: &str, f: impl Fn(&mut Sal, usize, &T) -> R + Sync) -> Vec<R> where T: Sync {
    let next = AtomicUsize::new(0); let out = Mutex::new(vec![]);
    std::thread::scope(|s| for t in 0..th { let (next, out, f) = (&next, &out, &f); s.spawn(move || { let mut z = Sal::new(spec, t as u64); loop { let i = next.fetch_add(1, Ordering::SeqCst); if i >= d.len() { break; } let r = f(&mut z, i, &d[i]); out.lock().unwrap().push((i, r)); } }); });
    let mut v = out.into_inner().unwrap(); v.sort_by_key(|x| x.0); v.into_iter().map(|x| x.1).collect()
}
fn main() {
    let a: Vec<String> = std::env::args().collect();
    if a[1] == "ref" {
        let d = read_raw(&a[2]); let n: usize = a[3].parse().unwrap(); let step = (d.len() / n).max(1);
        let d: Vec<Seen> = d.into_iter().step_by(step).filter(|x| x.b.legal_choices(1 - x.who as usize, false).len() > 3).collect();
        let v = all(&d, a[4].parse().unwrap(), &a[6], |z, i, x| Search::new(z.net, &mut z.st, z.p.clone(), i as u64).run(&[(1.0, x.b)], 1 - x.who as usize, None));
        let mut o: Vec<u8> = vec![];
        for (x, f) in d.iter().zip(&v) { let (ours, theirs): (Vec<Choice>, Vec<f32>) = (f.mix.iter().map(|x| x.0).collect(), f.theirs[0].iter().map(|x| x.1).collect()); o.extend(bytes(&[Head { seen: *x, n: ours.len() as u32, k: theirs.len() as u32 }])); o.extend(bytes(&ours)); o.extend(bytes(&theirs)); o.extend(bytes(&f.game)); }
        std::fs::write(&a[5], o).unwrap(); println!("{} positions", d.len()); return;
    }
    let d = std::fs::read(&a[2]).unwrap(); let mut at = 0; let mut r = vec![];
    while at < d.len() { let h: Head = take(&d, &mut at, 1)[0]; let (n, k) = (h.n as usize, h.k as usize); r.push(Ref { seen: h.seen, ours: take(&d, &mut at, n), theirs: take(&d, &mut at, k), m: take(&d, &mut at, n * k) }); }
    for spec in &a[4..] {
        let v = all(&r, a[3].parse().unwrap(), spec, |z, i, x| {
            let f = Search::new(z.net, &mut z.st, z.p.clone(), 1000 + i as u64).run(&[(1.0, x.seen.b)], 1 - x.seen.who as usize, None);
            let (n, k) = (x.ours.len(), x.theirs.len());
            let u: Vec<f32> = (0..n).map(|i| (0..k).map(|j| x.m[i * k + j] * x.theirs[j]).sum()).collect(); let best = u.iter().cloned().fold(0.0, f32::max);
            let at = |c: &Choice| x.ours.iter().position(|y| y == c);
            let top = f.mix.iter().max_by(|a, b| a.1.total_cmp(&b.1)).unwrap().0;
            let low = u.iter().cloned().fold(1.0, f32::min);
            let one = best - at(&top).map_or(low, |i| u[i]);
            // our mix against their best answer to it, as far as the reference looked at our choices
            let mut p = vec![0f32; n]; let mut lost = 0.0; for (c, w) in &f.mix { match at(c) { Some(i) => p[i] += w, None => lost += w } }
            let br = (0..k).map(|j| (0..n).map(|i| p[i] * x.m[i * k + j]).sum::<f32>() + lost * low).fold(1.0, f32::min);
            [one, best - br, lost, f.sims as f32, f.steps as f32, f.depth]
        });
        let n = v.len() as f32; let m = |q: usize| v.iter().map(|x| x[q]).sum::<f32>() / n; let e = |q: usize| (v.iter().map(|x| (x[q] - m(q)).powi(2)).sum::<f32>() / n / n).sqrt() * 196.0;
        println!("{spec}: likeliest choice gives away {:.2} ± {:.2}, the mix to a best answer {:.2} ± {:.2}; unseen {:.3}, {:.0} turns, {:.0} steps, depth {:.2}", 100.0 * m(0), e(0), 100.0 * m(1), e(1), m(2), m(3), m(4), m(5));
    }
}
