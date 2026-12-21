//! The engine as a native process for the desktop app: one JSON request a line on stdin, one JSON reply a line on
//! stdout. It calls the same two functions as the WebAssembly build (`vgc::advise::best` and `policy`), so the app gets
//! the same answers in the same shape, from native code on as many threads as it asks for.
//!
//!   {"id": 1, "op": "hello"}                                            -> {"id": 1, "engine": "...", "cores": 8}
//!   {"id": 2, "op": "best", "state": {...}, "ms": 4000, "threads": 8, "seed": 1, "top": 10}
//!   {"id": 3, "op": "policy", "state": {...}, "top": 30, "opp": false}
//!
//! `state` is the position JSON `engine/harness/state.js` builds. A search can't be interrupted: kill the process.
use serde_json::{json, Value};
use std::io::{BufRead, Write};
use std::panic::{catch_unwind, AssertUnwindSafe};

// The search allocates in every simulated turn, from all threads at once, where Windows' own allocator is slow.
#[cfg(windows)]
#[global_allocator]
static ALLOCATOR: mimalloc::MiMalloc = mimalloc::MiMalloc;

/// How far the search leans on the human-habits model: what `engine/src/wasm.rs` uses.
const HUMAN: f32 = 0.9;

fn answer(req: &Value) -> Value {
    let num = |k: &str, default: u64| req.get(k).and_then(Value::as_u64).unwrap_or(default);
    let cores = std::thread::available_parallelism().map(|n| n.get() as u64).unwrap_or(1);
    match req.get("op").and_then(Value::as_str) {
        Some("hello") => json!({"engine": concat!("stockvish-sidecar ", env!("CARGO_PKG_VERSION")), "cores": cores}),
        Some("best") => vgc::advise::best(
            &req["state"],
            num("ms", 1000),
            num("threads", cores).clamp(1, 256) as usize,
            num("seed", 1),
            num("top", 10) as usize,
            HUMAN,
        ),
        Some("policy") => {
            vgc::advise::policy(&req["state"], num("top", 20) as usize, req["opp"].as_bool().unwrap_or(false))
        }
        op => json!({"error": format!("unknown op {op:?}")}),
    }
}

fn main() {
    let mut out = std::io::stdout();
    for line in std::io::stdin().lock().lines() {
        let Ok(line) = line else { break };
        if line.trim().is_empty() {
            continue;
        }
        let req: Value = match serde_json::from_str(&line) {
            Ok(v) => v,
            Err(e) => json!({"op": "", "error": e.to_string()}),
        };
        let mut reply = catch_unwind(AssertUnwindSafe(|| answer(&req)))
            .unwrap_or_else(|_| json!({"error": "the engine failed on this position"}));
        reply["id"] = req["id"].clone();
        if writeln!(out, "{reply}").and_then(|_| out.flush()).is_err() {
            break;
        }
    }
}
