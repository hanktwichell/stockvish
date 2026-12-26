//! How well the general types of opponent say what someone chose: `types RAW N THREADS NET PEOPLE [key=value ...]` on N of
//! the positions `$WATCH` kept. Keys as `sal:`'s. Prints the mean log chance of what was chosen.
use salamence::{arena::read_raw, net::*, player::Sal, search::*};
use std::sync::{atomic::{AtomicUsize, Ordering}, Mutex};
fn main() {
    let a: Vec<String> = std::env::args().collect();
    let d = read_raw(&a[1]); let n: usize = a[2].parse().unwrap(); let step = (d.len() / n).max(1); let d: Vec<_> = d.into_iter().step_by(step).collect();
    let spec = format!("sal:{}:people={}{}", a[4], a[5], a[6..].iter().map(|x| format!(":{x}")).collect::<String>());
    let next = AtomicUsize::new(0); let out: Mutex<Vec<(u16, Vec<f32>)>> = Mutex::new(vec![]);
    std::thread::scope(|s| for t in 0..a[3].parse().unwrap() { let (d, next, out, spec) = (&d, &next, &out, &spec); s.spawn(move || {
        let mut z = Sal::new(spec, t as u64);
        loop {
            let i = next.fetch_add(1, Ordering::SeqCst); if i >= d.len() { break; }
            let x = &d[i]; let me = 1 - x.who as usize;
            let mut p = z.p.clone(); p.types = z.belief.types();
            let (net, st) = z.people.as_mut().unwrap();
            let mut q = Search::new(z.net, &mut z.st, p, i as u64); q.people = Some((*net, &mut *st));
            let f = q.run(&[(1.0, x.b)], me, None);
            let l = x.b.legal_choices(x.who as usize, false).len() as f32;
            let g = |v: f32| (0.95 * v + 0.05 / l).ln();
            let r = f.types[0].iter().find(|y| y.0 == x.c).map_or([0.0; 4], |y| y.1);
            let mut v: Vec<f32> = r.iter().map(|v| g(*v)).collect(); v.push(g(r.iter().sum::<f32>() / 4.0)); v.push((f.types[0].iter().any(|y| y.0 == x.c)) as u8 as f32); v.push(-l.ln());
            out.lock().unwrap().push((x.b.turn, v));
        }
    }); });
    let o = out.into_inner().unwrap();
    for (name, f) in [("all", 0..999u16), ("turn 1", 0..2), ("2-4", 2..5), ("5+", 5..999)] {
        let v: Vec<_> = o.iter().filter(|x| f.contains(&x.0)).map(|x| &x.1).collect(); let m = |k: usize| v.iter().map(|x| x[k]).sum::<f32>() / v.len() as f32;
        println!("{name:7} {:5} choices: person {:.3} engine {:.3} strong {:.3} best play {:.3} blend {:.3}; on the menu {:.2}; any {:.2}", v.len(), m(0), m(1), m(2), m(3), m(4), m(5), m(6));
    }
}
