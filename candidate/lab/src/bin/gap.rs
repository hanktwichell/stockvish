//! `gap FILE OUT THREADS SEED SPEC...`: what the searches of SPECs (`sw:`/`sal:NET:...`) choose on the turns kept in FILE (`GAP=` of `cl`), several guesses at the hidden Pokémon and all.
//! A line: position, spec number, steps, what it would play, then for each of its choices its number, its share and its win chance. Choices are numbered as the game lists them.
//! `gap.py` compares them. Several SPECs run in turn on one position, on the same core.
use lab::sal::kept;
use std::io::Write;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::Mutex;
use salamence::{player::Sal, search::Search};
fn main() {
    let a: Vec<String> = std::env::args().collect();
    let d = kept(&a[1]); let (threads, seed): (usize, u64) = (a[3].parse().unwrap(), a[4].parse().unwrap());
    let old = std::fs::read_to_string(&a[2]).unwrap_or_default(); let done: std::collections::HashSet<(usize, usize)> = old.lines().filter(|l| l.ends_with(';')).filter_map(|l| { let mut w = l.split(' '); Some((w.next()?.parse().ok()?, w.next()?.parse().ok()?)) }).collect();
    let out = Mutex::new(std::fs::OpenOptions::new().create(true).append(true).open(&a[2]).unwrap()); let next = AtomicUsize::new(0);
    std::thread::scope(|sc| for _ in 0..threads { let (a, d, out, next, done) = (&a, &d, &out, &next, &done); sc.spawn(move || loop {
        let i = next.fetch_add(1, Ordering::SeqCst); if i >= d.len() { break; }
        let k = &d[i]; let l = k.worlds[0].1.legal_choices(k.side, false);
        for (q, spec) in a[5..].iter().enumerate() {
            if done.contains(&(i, q)) { continue; }
            let mut s = Sal::new(spec, seed); let mut p = s.p.clone(); p.types = k.types;
            let mut z = Search::new(s.net, &mut s.st, p, seed.wrapping_mul(1_000_003).wrapping_add((i * 64 + q) as u64));
            if let Some((n, st)) = s.people.as_mut() { z.people = Some((*n, st)) }
            let f = z.run(&k.worlds, k.side, None);
            let at = |c| l.iter().position(|x| *x == c).unwrap();
            let top = f.mix.iter().max_by(|a, b| a.1.total_cmp(&b.1)).unwrap().0;
            let v = &f.each;
            let m: Vec<String> = f.mix.iter().zip(v).map(|(m, e)| format!("{}:{:.4}:{:.5}", at(m.0), m.1, e)).collect();
            writeln!(out.lock().unwrap(), "{i} {q} {} {} {} ;", f.steps, at(top), m.join(" ")).unwrap();
        }
    }); });
}
