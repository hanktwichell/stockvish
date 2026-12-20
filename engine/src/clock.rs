//! Time for the search's budget: `std::time::Instant` natively; in WebAssembly (no clock in the standard library
//! there) the host's `now_ms` import (the page passes `performance.now`).
use std::time::Duration;

#[derive(Copy, Clone, Debug)]
pub struct Instant(f64);

#[cfg(not(target_arch = "wasm32"))]
fn now_ms() -> f64 {
    static START: std::sync::OnceLock<std::time::Instant> = std::sync::OnceLock::new();
    START.get_or_init(std::time::Instant::now).elapsed().as_secs_f64() * 1000.0
}

#[cfg(target_arch = "wasm32")]
fn now_ms() -> f64 {
    #[link(wasm_import_module = "env")]
    extern "C" {
        #[link_name = "now_ms"]
        fn host_now_ms() -> f64;
    }
    unsafe { host_now_ms() }
}

impl Instant {
    pub fn now() -> Instant {
        Instant(now_ms())
    }
    pub fn elapsed(&self) -> Duration {
        Duration::from_secs_f64(((now_ms() - self.0) / 1000.0).max(0.0))
    }
}
