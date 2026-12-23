//! `speed TEAMS NET`: what a turn, an encoding and an evaluation cost
use tyranitar::{battle::*, net::*, pilot::*, rng::Rng, search::*, team::*};
fn main() {
    let a: Vec<String> = std::env::args().collect(); let (teams, _) = parse_teams(&std::fs::read_to_string(&a[1]).unwrap(), "t"); let net = Net::load(&std::fs::read(&a[2]).unwrap()); let mut r = Rng::new(5); let mut pos = vec![];
    for _ in 0..300 { let f = [0, 1].map(|_| { let mut t = teams[r.below(teams.len())].sets.clone(); r.shuffle(&mut t); t.iter().take(4).map(Mon::new).collect::<Vec<_>>() }); let c = chart(&f[0], &f[1]); let mut b = Battle::new(&f[0], &f[1], Dice::Keyed(r.next())); b.start(&mut Bench(&c));
        while !b.over() && b.turn < 20 { let x = choose(&b, &c, [&WEIGHTS; 2], [FAST; 2]); pos.push((b, c, x)); b.play_turn(x, &mut Bench(&c)); } }
    let time = |name: &str, f: &mut dyn FnMut(&(Battle, Chart, [Act; 4])) -> f32| { let t = std::time::Instant::now(); let mut s = 0.0; for _ in 0..40 { for p in &pos { s += f(p); } } println!("{name}: {:.2} µs ({s:.0})", t.elapsed().as_secs_f64() * 1e6 / 40.0 / pos.len() as f64); };
    time("turn", &mut |p| { let mut g = p.0; g.dice = Dice::Fixed(0.5); g.play_turn(p.2, &mut Bench(&p.1)); g.turn as f32 });
    time("turn, sends by net", &mut |p| { let mut g = p.0; g.dice = Dice::Fixed(0.5); g.play_turn(p.2, &mut Sends { judge: &net, c: &p.1 }); g.turn as f32 });
    time("linear", &mut |p| eval(&p.0, &p.1, &WEIGHTS)); let mut x = Input { mon: [[0.0; MF]; 8], there: [false; 8], side: [[0.0; SF]; 2], field: [0.0; GF] };
    time("encode", &mut |p| { encode(&p.0, &p.1, &mut x); x.field[0] }); time("encode and net", &mut |p| net.value(&p.0, &p.1)); println!("Battle {} bytes", std::mem::size_of::<Battle>());
}
