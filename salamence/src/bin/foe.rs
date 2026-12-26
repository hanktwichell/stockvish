//! How likely the models of a player make what ladder opponents did: `foe POSITIONS NET PEOPLE THREADS STEPS > OUT`, a line for
//! each of their Pokémon that acted: game, turn, opponent, our version, options; the chances by a policy like people's, by our
//! own policy, by the search's best play and by the engine that expects people.
use salamence::{net::*, player::{net, Sal}, search::*};
use std::sync::{atomic::{AtomicUsize, Ordering}, Mutex};
use vgc::{logmatch::match_act, sim::choice::Choice, state::*};
fn main() {
    let a: Vec<String> = std::env::args().collect();
    let l: Vec<serde_json::Value> = std::fs::read_to_string(&a[1]).unwrap().lines().map(|x| serde_json::from_str(x).unwrap()).collect();
    let next = AtomicUsize::new(0); let out = Mutex::new(vec![]);
    std::thread::scope(|s| for t in 0..a[4].parse().unwrap() { let (l, next, out, a) = (&l, &next, &out, &a); s.spawn(move || {
        let mut z = Sal::new(&format!("sal:{}:steps={}:people={}", a[2], a[5], a[3]), t as u64); let ppl = net(&a[3]); let mut ps = Store::new();
        loop {
            let i = next.fetch_add(1, Ordering::SeqCst); if i >= l.len() { break; } let v = &l[i];
            let Ok(p) = vgc::position::from_json(&v["state"]) else { continue }; let b = p.battle;
            let us = v["us"].as_u64().unwrap() as usize; let foe = 1 - us; let all = b.legal_choices(foe, false); if all.len() < 2 { continue; }
            let acts: Vec<(usize, _)> = (0..2).filter_map(|k| { let x = &v["acts"][foe][k]; if x.is_null() || !b.is_active_alive(Pos::new(foe, k)) { return None; } let o = b.slot_options(foe, k, false); if o.len() < 2 { return None; } match_act(&b, foe, k, &o, x).ok().map(|j| (k, o[j], o.len())) }).map(|x| (x.0, (x.1, x.2))).collect();
            if acts.is_empty() { continue; }
            if ps.full() { ps = Store::new() } let e = ppl.see(&b, &mut ps); let person = ppl.policy(&b, &e, &ps, foe, &all);
            if z.st.full() { z.st = Store::new() } let e = z.net.see(&b, &mut z.st); let strong = z.net.policy(&b, &e, &z.st, foe, &all);
            let mut q = z.p.clone(); q.types = [1e-6; 3];
            let (n, st) = z.people.as_mut().unwrap(); let mut f = Search::new(z.net, &mut z.st, q, i as u64); f.people = Some((*n, st)); let f = f.run(&[(1.0, b)], us, None);
            for (k, (o, len)) in acts {
                let sum = |w: &[f32]| all.iter().zip(w).filter(|x| x.0.slots[k] == o).map(|x| x.1).sum::<f32>();
                let ty = |t: usize| f.types[0].iter().filter(|x: &&(Choice, [f32; 4])| x.0.slots[k] == o).map(|x| x.1[t]).sum::<f32>();
                out.lock().unwrap().push(format!("{} {} {} {} {} {} {:.5} {:.5} {:.5} {:.5}", v["game"].as_str().unwrap(), v["turn"], v["opp"], v["v"].as_str().unwrap(), v["bot"].as_str().unwrap(), len, sum(&person), sum(&strong), ty(3), ty(1)));
            }
        }
    }); });
    for x in out.into_inner().unwrap() { println!("{x}") }
}
