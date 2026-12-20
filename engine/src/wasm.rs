//! The WebAssembly build's interface (`cargo rustc --lib --release --target wasm32-unknown-unknown --crate-type
//! cdylib`; `web/`): JSON in, JSON out through the module's memory. The host provides `env.now_ms` (the search's
//! clock). The search runs on one thread.
use crate::search::SearchParams;

static mut OUT: Vec<u8> = Vec::new();

/// Memory for the host to write its input into.
#[no_mangle]
pub extern "C" fn vgc_alloc(len: usize) -> *mut u8 {
    let mut v = Vec::<u8>::with_capacity(len.max(1));
    let p = v.as_mut_ptr();
    std::mem::forget(v);
    p
}

#[no_mangle]
pub unsafe extern "C" fn vgc_free(p: *mut u8, len: usize) {
    drop(Vec::from_raw_parts(p, 0, len.max(1)));
}

/// The last result's length (its bytes start at the pointer the call returned).
#[no_mangle]
pub extern "C" fn vgc_out_len() -> usize {
    unsafe { (*std::ptr::addr_of!(OUT)).len() }
}

fn put(s: String) -> *const u8 {
    unsafe {
        OUT = s.into_bytes();
        (*std::ptr::addr_of!(OUT)).as_ptr()
    }
}

unsafe fn input(p: *const u8, len: usize) -> String {
    String::from_utf8_lossy(std::slice::from_raw_parts(p, len)).into_owned()
}

/// Reviews one record of `tools/logs/ingest.js` (a turn): returns a JSON array of `review::review_record`'s
/// objects, after `ms` milliseconds of search per side. `side` 0 or 1 reviews one player, anything else both.
#[no_mangle]
pub unsafe extern "C" fn vgc_review(p: *const u8, len: usize, ms: u32, side: u32, seed: u32) -> *const u8 {
    let text = input(p, len);
    let v: serde_json::Value = match serde_json::from_str(&text) {
        Ok(v) => v,
        Err(e) => return put(format!("{{\"error\":{:?}}}", e.to_string())),
    };
    let params = SearchParams { time_ms: ms as u64, deep: 0.5, threads: 1, max_sims: 0, seed: seed as u64, rollout: 0, tree_depth: 0, human: 0.9 };
    let only = if side < 2 { Some(side as usize) } else { None };
    let rows = crate::review::review_record(&v, &params, only);
    put(serde_json::Value::Array(rows).to_string())
}

/// The teams in a record (species names, `[[p1...], [p2...]]`).
#[no_mangle]
pub unsafe extern "C" fn vgc_teams(p: *const u8, len: usize) -> *const u8 {
    let v: serde_json::Value = serde_json::from_str(&input(p, len)).unwrap_or_default();
    put(serde_json::to_string(&crate::review::teams(&v)).unwrap_or_else(|_| "null".into()))
}

/// One decision (`advise::best`): `p` is the position JSON `harness/state.js` builds (as the engine's `position`
/// command takes it, team preview included). Returns the choice, the search's mix and the `top` choices' values.
#[no_mangle]
pub unsafe extern "C" fn vgc_best(p: *const u8, len: usize, ms: u32, seed: u32, top: u32) -> *const u8 {
    let v: serde_json::Value = match serde_json::from_str(&input(p, len)) {
        Ok(v) => v,
        Err(e) => return put(format!("{{\"error\":{:?}}}", e.to_string())),
    };
    put(crate::advise::best(&v, ms as u64, 1, seed as u64, top as usize, 0.9).to_string())
}

/// The human model's distribution over one side's choices, no search (`advise::policy`): `opp` 0 for the player
/// whose position this is, 1 for the opponent.
#[no_mangle]
pub unsafe extern "C" fn vgc_policy(p: *const u8, len: usize, top: u32, opp: u32) -> *const u8 {
    let v: serde_json::Value = match serde_json::from_str(&input(p, len)) {
        Ok(v) => v,
        Err(e) => return put(format!("{{\"error\":{:?}}}", e.to_string())),
    };
    put(crate::advise::policy(&v, top as usize, opp != 0).to_string())
}
