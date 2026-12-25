//! How searches of starts differ from the network's value of them: `pvdata NET TEAMS PAIRINGS CELLS THREADS SEED > OUT`.
//! One line a search: pairing, our plan, theirs, the network's value, the search's. Rows and columns are drawn half from
//! the network's own solution (likelier ones oftener) and half from all; every eighth start is searched twice.
use salamence::{net::*, player, preview::*, search::*};
use std::sync::atomic::{AtomicUsize, Ordering};
use vgc::rng::{Rng, Xoshiro};
use vgc::state::*;
fn main() {
    let a: Vec<String> = std::env::args().collect(); let num = |i: usize| a[i].parse::<usize>().unwrap();
    let net = player::net(&a[1]); let teams = vgc::team::parse_team_file(&std::fs::read_to_string(&a[2]).unwrap()).unwrap();
    let next = AtomicUsize::new(0);
    std::thread::scope(|s| for _ in 0..num(5) { s.spawn(|| { let mut st = Store::new(); loop {
        let q = next.fetch_add(1, Ordering::SeqCst); if q >= num(3) { break; }
        let mut r = Xoshiro::new((num(6) * 100000 + q) as u64);
        let x = r.random(teams.len() as u32) as usize; let mut y = r.random(teams.len() as u32 - 1) as usize; if y >= x { y += 1 }
        let b = Battle::new([&teams[x].1, &teams[y].1]); let o = options(6); let n = o.len(); let s0 = r.next_u64();
        let mut g = Game::new([n, n]);
        for i in 0..n { let row: Vec<Battle> = (0..n).map(|j| start(&b, [o[i], o[j]], s0)).collect(); g.m[i * n..(i + 1) * n].copy_from_slice(&net.values(&row.iter().collect::<Vec<_>>(), &mut st)); if st.full() { st = Store::new() } }
        solve(&mut g, 600);
        let mut p = Params::default(); p.steps = 40; p.mine = 12; p.theirs = 12;
        let mut out = String::new(); let name = |i: usize| o[i].0.iter().map(|x| x.to_string()).collect::<String>();
        for c in 0..num(4) {
            let mut take = |s: usize| if r.random(2) == 0 { let mut u = r.next_f64() as f32; let mut k = 0; for (i, m) in g.mix[s].iter().enumerate() { u -= m; if u < 0.0 { k = i; break; } } k } else { r.random(n as u32) as usize };
            let (i, j) = (take(0), take(1));
            for _ in 0..1 + (c % 8 == 0) as usize {
                let t = start(&b, [o[i], o[j]], r.next_u64()); if st.full() { st = Store::new() }
                let f = Search::new(net, &mut st, p.clone(), r.next_u64()).run(&[(1.0, t)], 0, None);
                out += &format!("{q} {} {} {:.4} {:.4}\n", name(i), name(j), g.m[i * n + j], f.value);
            }
        }
        print!("{out}");
    } }); });
}
