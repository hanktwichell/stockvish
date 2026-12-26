//! Writes random-play positions as records with this program's own win chances and policies, for `train/check.py` to
//! compare with PyTorch's; also times the pieces. `netcheck NET TEAMS OUT.rec OUT.json`.
use salamence::{net::*, rec};
use std::time::Instant;
use vgc::rng::{Rng, Xoshiro};
use vgc::sim::Ctx;
use vgc::state::*;
fn main() {
    let a: Vec<String> = std::env::args().collect();
    let net = Net::load(&a[1]).unwrap(); let teams = vgc::team::parse_team_file(&std::fs::read_to_string(&a[2]).unwrap()).unwrap();
    let mut w = std::io::BufWriter::new(std::fs::File::create(&a[3]).unwrap()); let mut out = vec![]; let mut bs = vec![];
    let mut r = Xoshiro::new(3); let mut st = Store::new();
    for _ in 0..40 {
        let (x, y) = (r.random(teams.len() as u32) as usize, r.random(teams.len() as u32) as usize);
        let b = Battle::new([&teams[x].1, &teams[y].1]); let o = salamence::preview::options(6);
        let mut b = salamence::preview::start(&b, [o[r.random(90) as usize], o[r.random(90) as usize]], r.next_u64());
        let mut g = Xoshiro::new(r.next_u64());
        while !b.ended && b.turn < 30 {
            let z = net.see(&b, &mut st); let ch = [0, 1].map(|s| b.legal_choices(s, false));
            let p = [0, 1].map(|s| net.policy(&b, &z, &st, s, &ch[s]));
            let mix = [0, 1].map(|s| vec![(ch[s][p[s].iter().enumerate().max_by(|a, b| a.1.total_cmp(b.1)).unwrap().0], 1.0f32)]);
            if std::env::var("FRESH").is_ok() { let mut f = Store::new(); let (x, y) = (net.logit(&b, &z, 0), net.logit(&b, &net.see(&b, &mut f), 0)); if (x - y).abs() > 0.001 { println!("cached {x} fresh {y} turn {}", b.turn); } }
            let top = [0, 1].map(|s| p[s].iter().cloned().fold(0.0, f32::max));
            let t = rec::Target { mix: [Some(&mix[0]), Some(&mix[1])], single: [[None; 2]; 2], value: 0.5, outcome: 0.5, group: 0, turn: b.turn as u8, weight: 1.0, alive: [255; 8] };
            if rec::write(&b, &t, &mut w).unwrap() { out.push(serde_json::json!([net.logit(&b, &z, 0), net.logit(&b, &z, 1), top[0], top[1]])); bs.push(b); }
            let c = [0, 1].map(|s| ch[s][r.random(ch[s].len() as u32) as usize]);
            b.choose(&mut Ctx::new(&mut g), c);
        }
    }
    std::fs::write(&a[4], serde_json::Value::Array(out).to_string()).unwrap();
    let time = |name: &str, f: &mut dyn FnMut(&Battle)| { let t = Instant::now(); let mut n = 0; while t.elapsed().as_millis() < 400 { for b in &bs { f(b); n += 1 } } println!("{name}: {:.2} us", t.elapsed().as_secs_f64() * 1e6 / n as f64) };
    time("facts", &mut |b| { std::hint::black_box(salamence::enc::snap(b, &mut st, |m| net.ones[0].card(m).into())); });
    time("see", &mut |b| { std::hint::black_box(net.see(b, &mut st)); });
    time("value, eight together", &mut |b| { std::hint::black_box(net.values(&[b; 8], &mut st)); });
    time("value", &mut |b| { std::hint::black_box(net.value(b, &mut st)); });
    time("policy, both sides", &mut |b| { let z = net.see(b, &mut st); for s in 0..2 { let ch = b.legal_choices(s, false); std::hint::black_box(net.policy(b, &z, &st, s, &ch)); } });
    let mut q = Xoshiro::new(1);
    time("a turn", &mut |b| { let c = [0, 1].map(|s| { let l = b.legal_choices(s, true); l[q.random(l.len() as u32) as usize] }); let mut t = *b; t.choose(&mut Ctx::new(&mut q), c); std::hint::black_box(&t); });
}
