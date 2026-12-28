//! Salamence's best move for the app: the position JSON of the Engine's worker in, the same answer as `vgc_best` out
//! (engine/src/advise.rs), so the Engine's worker and the page can ask either engine. The memory functions
//! (`vgc_alloc`, `vgc_free`, `vgc_out_len`) and the model of human play (`vgc_policy`) are the Engine's own, in the same module.
#![allow(static_mut_refs)]
use salamence::{net::{Net, Store}, search::{Params, Search}};
use serde_json::{json, Value};
use std::time::Duration;
use vgc::{clock::Instant, dex::{dex, Status}, position::determinizations, rng::Xoshiro, sim::choice::Choice, state::*};

/// Guesses at what the sheet leaves open: stat points, and who is in the back.
const WORLDS: usize = 6;

fn net() -> &'static Net {
    static N: std::sync::OnceLock<Net> = std::sync::OnceLock::new();
    N.get_or_init(|| Net::from_bytes(include_bytes!("../../../salamence/nets/salamence.bin")))
}
/// What the network made of each Pokémon, kept from one question to the next.
static mut STORE: Option<Store> = None;

/// How long a sleeper still sleeps isn't known (2 or 3 turns, Rest always 3): a third of the worlds take the shorter one.
/// As `Table::naps` in salamence/src/main.rs.
fn naps(state: &Value, worlds: &mut [(Battle, [Vec<usize>; 2])], r: &mut Xoshiro) {
    for s in 0..2 {
        let list = state["sides"][s]["pokemon"].as_array().map_or(&[][..], |x| x);
        for (i, p) in list.iter().enumerate() {
            let slept = p["statusTurns"].as_i64().unwrap_or(0).max(0) as u8;
            if p["status"] != "slp" || slept > 1 { continue; }
            let at = r.next_u64() as usize % 3;
            for (w, (b, src)) in worlds.iter_mut().enumerate() {
                let Some(k) = src[s].iter().position(|x| *x == i) else { continue };
                let m = &mut b.sides[s].mons[k];
                if m.status == Status::Slp && !m.moves[..m.nmoves as usize].iter().any(|x| dex().mv(*x).id == "rest") { m.status_turns = 3 - slept - (w % 3 == at) as u8; }
            }
        }
    }
}

fn best(state: &Value, ms: u64, seed: u64, top: usize) -> Value {
    let t0 = Instant::now();
    let mut r = Xoshiro::new(seed);
    let v = match determinizations(state, WORLDS, r.next_u64()) { Ok(v) => v, Err(e) => return json!({"error": e}) };
    let (b, me) = (v[0].battle, v[0].side);
    if b.request == RequestKind::TeamPreview { return json!({"error": "Salamence doesn't answer team preview here."}); }
    let round = |x: f32| ((x as f64) * 1000.0).round() / 1000.0;
    let legal = b.legal_choices(me, false);
    if legal.len() == 1 {
        let c = b.choice_string(me, &legal[0]);
        return json!({"choice": c, "policy": [[c, 1.0]], "values": [], "forced": true});
    }
    let mut worlds: Vec<_> = v.into_iter().filter(|p| p.battle.request == b.request).map(|p| (p.battle, p.source_index.map(|x| x.iter().map(|i| *i as usize).collect::<Vec<_>>()))).collect();
    naps(state, &mut worlds, &mut r);
    // equal ones count together
    let key = |b: &Battle| -> Vec<_> { (0..2).flat_map(|s| b.sides[s].mons[..b.sides[s].n as usize].iter().map(|m| (salamence::facts::key(m), m.status_turns))).collect() };
    let mut ws: Vec<(f32, Battle)> = vec![];
    for (w, _) in worlds { match ws.iter_mut().find(|q| key(&q.1) == key(&w)) { Some(q) => q.0 += 1.0, None => ws.push((1.0, w)) } }

    let store = unsafe { STORE.get_or_insert_with(Store::new) };
    let left = Duration::from_millis(ms).saturating_sub(t0.elapsed()).max(Duration::from_millis(5));
    let mut z = Search::new(net(), store, Params { time: left, ..Params::default() }, r.next_u64());
    // plays the caller wants valued though the search would leave them out (`plays`)
    let wanted: Vec<&str> = state["plays"].as_array().map_or(vec![], |a| a.iter().filter_map(|x| x.as_str()).collect());
    z.want = legal.iter().filter(|c| !wanted.is_empty() && wanted.contains(&b.choice_string(me, c).as_str())).copied().collect();
    let want = z.want.clone();
    let f = z.run(&ws, me, None);
    let list = |mut l: Vec<(Choice, f32)>| -> Vec<(Choice, f32)> { l.sort_by(|a, b| b.1.total_cmp(&a.1)); l };
    let mix = list(f.mix.clone());
    let values = list(f.mix.iter().map(|x| x.0).zip(f.each.iter().copied()).collect());
    let show = |(c, x): &(Choice, f32)| json!([b.choice_string(me, c), round(*x)]);
    json!({"choice": b.choice_string(me, &mix[0].0), "policy": mix.iter().filter(|x| x.1 >= 0.01).map(show).collect::<Vec<_>>(),
        "values": values.iter().enumerate().filter(|(k, x)| *k < top || want.contains(&x.0)).map(|x| show(x.1)).collect::<Vec<_>>(),
        "value": round(f.value), "p1_win": round(if me == 0 { f.value } else { 1.0 - f.value }), "sims": f.sims, "steps": f.steps, "dets": ws.len(), "model": "salamence"})
}

static mut OUT: Vec<u8> = Vec::new();
/// `vgc_best`, answered by Salamence. The result's length is `sal_out_len`.
#[no_mangle]
pub unsafe extern "C" fn sal_best(p: *const u8, len: usize, ms: u32, seed: u32, top: u32) -> *const u8 {
    let out = match serde_json::from_slice::<Value>(std::slice::from_raw_parts(p, len)) {
        Ok(v) => best(&v, ms as u64, seed as u64, top as usize),
        Err(e) => json!({"error": e.to_string()}),
    };
    OUT = out.to_string().into_bytes();
    OUT.as_ptr()
}
#[no_mangle]
pub extern "C" fn sal_out_len() -> usize { unsafe { OUT.len() } }
