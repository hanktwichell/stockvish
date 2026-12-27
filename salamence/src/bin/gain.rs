//! What expecting an opponent to play like the models would have been worth against what ladder opponents really did:
//! `gain POSITIONS NET PEOPLE THREADS STEPS EVERY P,E,S ... > OUT`. In each position the choice of the search leaning on the types with
//! weights P, E and S is set beside the plain search's, both against the opponent's real choice: 16 outcomes of the turn, each judged by a small search.
use salamence::{net::*, player::{net, Sal}, search::*};
use std::sync::{atomic::{AtomicUsize, Ordering}, Mutex};
use vgc::{logmatch::match_act, rng::Xoshiro, sim::{choice::{Choice, SlotChoice}, Ctx}, state::*};
fn main() {
    let a: Vec<String> = std::env::args().collect(); let every: usize = a[6].parse().unwrap();
    let types: Vec<[f32; 3]> = a[7..].iter().map(|x| { let v: Vec<f32> = x.split(',').map(|y| y.parse().unwrap()).collect(); [v[0], v[1], v[2]] }).collect();
    let l: Vec<serde_json::Value> = std::fs::read_to_string(&a[1]).unwrap().lines().step_by(every).map(|x| serde_json::from_str(x).unwrap()).collect();
    let next = AtomicUsize::new(0); let out = Mutex::new(vec![]);
    std::thread::scope(|s| for t in 0..a[4].parse().unwrap() { let (l, next, out, a, types) = (&l, &next, &out, &a, &types); s.spawn(move || {
        let mut z = Sal::new(&format!("sal:{}:steps={}", a[2], a[5]), t as u64); let ppl = net(&a[3]); let mut ps = Store::new();
        loop {
            let i = next.fetch_add(1, Ordering::SeqCst); if i >= l.len() { break; } let v = &l[i];
            let Ok(p) = vgc::position::from_json(&v["state"]) else { continue }; let b = p.battle; if b.request != RequestKind::Move { continue; }
            let us = v["us"].as_u64().unwrap() as usize; let foe = 1 - us;
            // what they did, only if both are known
            let mut did = [SlotChoice::Pass; 2]; let mut ok = true;
            for k in 0..2 { if !b.is_active_alive(Pos::new(foe, k)) { continue; } let o = b.slot_options(foe, k, false); match match_act(&b, foe, k, &o, &v["acts"][foe][k]) { Ok(j) => did[k] = o[j], Err(_) => ok = false } }
            let did = Choice { slots: did }; if !ok || !b.legal_choices(foe, false).contains(&did) || b.legal_choices(us, false).len() < 2 { continue; }
            let mut choose = |ty: Option<[f32; 3]>, seed: u64, ps: &mut Store| -> Choice {
                let mut q = z.p.clone(); q.types = ty.unwrap_or([0.0; 3]);
                let mut f = Search::new(z.net, &mut z.st, q, seed); if ty.is_some() { f.people = Some((ppl, ps)) }
                let f = f.run(&[(1.0, b)], us, None); f.mix.iter().max_by(|a, b| a.1.total_cmp(&b.1)).unwrap().0
            };
            let mut cs = vec![choose(None, i as u64, &mut ps), choose(None, 900_000 + i as u64, &mut ps)]; for t in types { cs.push(choose(Some(*t), i as u64, &mut ps)) }
            let mut worth: Vec<(Choice, f32)> = vec![];
            let mut val = |c: Choice| -> f32 {
                if let Some(x) = worth.iter().find(|x| x.0 == c) { return x.1; }
                let mut t = 0.0;
                for k in 0..16u64 {
                    let mut x = b; let mut g = Xoshiro::new(77 * i as u64 + k); x.choose(&mut Ctx::new(&mut g), if us == 0 { [c, did] } else { [did, c] });
                    let y = if x.ended { match x.winner { Some(w) => (w as usize == us) as u8 as f32, None => 0.5 } } else { let mut q = z.p.clone(); q.steps = 12; q.mine = 12; q.theirs = 12; Search::new(z.net, &mut z.st, q, k).run(&[(1.0, x)], us, None).value };
                    t += y / 16.0;
                }
                worth.push((c, t)); t
            };
            // nothing to judge where all agree
            let base = if cs.iter().all(|c| *c == cs[0]) { 0.5 } else { val(cs[0]) };
            let r: Vec<String> = cs[1..].iter().map(|c| if *c == cs[0] { "0".into() } else { format!("{:.5}", val(*c) - base) }).collect();
            out.lock().unwrap().push(format!("{} {} {} {} {} {}", v["game"].as_str().unwrap(), v["turn"], v["opp"], v["v"].as_str().unwrap(), v["bot"].as_str().unwrap(), r.join(" ")));
        }
    }); });
    for x in out.into_inner().unwrap() { println!("{x}") }
}
