//! What an engine's program takes from `std` and WebAssembly (wasm32-unknown-unknown) hasn't got, under the same names:
//! scripts/build-versions.ts writes `webstd::` for `std::` in a version's own sources, so its program runs here as it was.
//! The host (engines-src/worker.js) gives the environment and the files before `web_start`, then lines of input to `web_line`.
#![allow(static_mut_refs)]
use std::collections::HashMap;

struct Host { env: HashMap<String, String>, files: Vec<(String, &'static [u8])>, out: Vec<u8>, step: Option<Box<dyn FnMut(std::io::Result<String>)>> }
static mut HOST: Option<Host> = None;
/// One thread only, and a line is never handled inside another.
fn host() -> &'static mut Host { unsafe { HOST.get_or_insert_with(|| Host { env: HashMap::new(), files: vec![], out: vec![], step: None }) } }

/// A program's loop over its input, as something that takes one line at a time and keeps what it knew in between.
pub fn serve(step: Box<dyn FnMut(std::io::Result<String>)>) { host().step = Some(step); }

unsafe fn text(p: *const u8, n: usize) -> String { String::from_utf8_lossy(std::slice::from_raw_parts(p, n)).into_owned() }
#[no_mangle]
pub extern "C" fn web_alloc(n: usize) -> *mut u8 { Box::leak(vec![0u8; n.max(1)].into_boxed_slice()).as_mut_ptr() }
/// Frees what `web_alloc(n)` gave.
#[no_mangle]
pub unsafe extern "C" fn web_free(p: *mut u8, n: usize) { drop(Box::from_raw(std::ptr::slice_from_raw_parts_mut(p, n.max(1)))); }
#[no_mangle]
pub unsafe extern "C" fn web_env(k: *const u8, kn: usize, v: *const u8, vn: usize) { host().env.insert(text(k, kn), text(v, vn)); }
/// A file; its bytes stay the program's.
#[no_mangle]
pub unsafe extern "C" fn web_file(k: *const u8, kn: usize, d: *const u8, n: usize) { host().files.push((text(k, kn), std::slice::from_raw_parts(d, n))); }
/// Handles one line of input; what the program wrote is at the address returned, `web_out_len` bytes.
#[no_mangle]
pub unsafe extern "C" fn web_line(p: *const u8, n: usize) -> *const u8 {
    host().out.clear();
    let line = text(p, n);
    if let Some(step) = host().step.as_mut() { step(Ok(line)); }
    host().out.as_ptr()
}
#[no_mangle]
pub extern "C" fn web_out_len() -> usize { host().out.len() }

#[link(wasm_import_module = "env")]
extern "C" {
    /// Milliseconds, going up.
    fn now_ms() -> f64;
    /// A panic's message, before the module stops.
    fn failed(p: *const u8, n: usize);
    /// What the dice start from.
    fn seed() -> f64;
}
/// Reports panics to the host.
pub fn start(main: fn()) {
    std::panic::set_hook(Box::new(|i| { let s = i.to_string(); unsafe { failed(s.as_ptr(), s.len()) } }));
    main();
}

pub mod env {
    pub use std::env::{Args, VarError};
    pub fn var(k: &str) -> Result<String, VarError> { super::host().env.get(k).cloned().ok_or(VarError::NotPresent) }
    pub fn var_os(k: &str) -> Option<std::ffi::OsString> { var(k).ok().map(Into::into) }
    pub fn args() -> std::vec::IntoIter<String> { vec![].into_iter() }
}

pub mod fs {
    use std::io::{Error, ErrorKind, Result};
    use std::path::Path;
    /// Files are known by the end of their path: `engine/data/usage.json`.
    fn find(p: &Path) -> Option<&'static [u8]> { let p = p.to_string_lossy().replace('\\', "/"); super::host().files.iter().find(|f| p.ends_with(&f.0)).map(|f| f.1) }
    fn get(p: &Path) -> Result<&'static [u8]> { find(p).ok_or_else(|| Error::new(ErrorKind::NotFound, format!("no file {}", p.display()))) }
    pub fn read(p: impl AsRef<Path>) -> Result<Vec<u8>> { get(p.as_ref()).map(|x| x.to_vec()) }
    pub fn read_to_string(p: impl AsRef<Path>) -> Result<String> { get(p.as_ref()).map(|x| String::from_utf8_lossy(x).into_owned()) }
    pub fn write(_: impl AsRef<Path>, _: impl AsRef<[u8]>) -> Result<()> { Err(ErrorKind::Unsupported.into()) }
    /// In place of `include_bytes!` and `include_str!`: versions share these files.
    pub fn bytes(p: &str) -> &'static [u8] { get(Path::new(p)).unwrap_or_else(|e| panic!("{e}")) }
    pub fn text(p: &str) -> &'static str { std::str::from_utf8(bytes(p)).expect("text") }
    pub struct File(std::io::Cursor<&'static [u8]>);
    impl File {
        pub fn open(p: impl AsRef<Path>) -> Result<File> { get(p.as_ref()).map(|x| File(std::io::Cursor::new(x))) }
        pub fn create(_: impl AsRef<Path>) -> Result<File> { Err(ErrorKind::Unsupported.into()) }
    }
    impl std::io::Read for File { fn read(&mut self, b: &mut [u8]) -> Result<usize> { self.0.read(b) } }
    impl std::io::Write for File { fn write(&mut self, _: &[u8]) -> Result<usize> { Err(ErrorKind::Unsupported.into()) } fn flush(&mut self) -> Result<()> { Ok(()) } }
}

pub mod io {
    pub use std::io::*;
    pub struct Stdout;
    pub fn stdout() -> Stdout { Stdout }
    impl Stdout { pub fn lock(&self) -> Stdout { Stdout } }
    impl Write for Stdout { fn write(&mut self, b: &[u8]) -> Result<usize> { super::host().out.extend_from_slice(b); Ok(b.len()) } fn flush(&mut self) -> Result<()> { Ok(()) } }
}

pub mod time {
    pub use std::time::Duration;
    use std::ops::{Add, AddAssign, Sub};
    /// Since the module's host started.
    #[derive(Clone, Copy, Debug, PartialEq, Eq, PartialOrd, Ord, Hash)]
    pub struct Instant(Duration);
    impl Instant {
        pub fn now() -> Instant { Instant(Duration::from_secs_f64(unsafe { super::now_ms() }.max(0.0) / 1000.0)) }
        pub fn elapsed(&self) -> Duration { Instant::now().0.saturating_sub(self.0) }
        pub fn duration_since(&self, o: Instant) -> Duration { self.0.saturating_sub(o.0) }
        pub fn saturating_duration_since(&self, o: Instant) -> Duration { self.0.saturating_sub(o.0) }
        pub fn checked_add(&self, d: Duration) -> Option<Instant> { self.0.checked_add(d).map(Instant) }
        pub fn checked_sub(&self, d: Duration) -> Option<Instant> { self.0.checked_sub(d).map(Instant) }
    }
    impl Add<Duration> for Instant { type Output = Instant; fn add(self, d: Duration) -> Instant { Instant(self.0 + d) } }
    impl AddAssign<Duration> for Instant { fn add_assign(&mut self, d: Duration) { self.0 += d; } }
    impl Sub<Duration> for Instant { type Output = Instant; fn sub(self, d: Duration) -> Instant { Instant(self.0.saturating_sub(d)) } }
    impl Sub<Instant> for Instant { type Output = Duration; fn sub(self, o: Instant) -> Duration { self.0.saturating_sub(o.0) } }
    /// Only ever the seed of a program's dice: the host picks it.
    pub struct SystemTime;
    pub const UNIX_EPOCH: SystemTime = SystemTime;
    impl SystemTime { pub fn now() -> SystemTime { SystemTime } pub fn duration_since(&self, _: SystemTime) -> Result<Duration, std::convert::Infallible> { Ok(Duration::from_nanos(unsafe { super::seed() } as u64)) } }
}

/// One thread: what is spawned runs at once.
pub mod thread {
    use std::marker::PhantomData;
    pub struct Scope<'scope, 'env: 'scope>(PhantomData<&'scope mut &'scope ()>, PhantomData<&'env mut &'env ()>);
    pub struct ScopedJoinHandle<'scope, T>(T, PhantomData<&'scope ()>);
    impl<'scope, T> ScopedJoinHandle<'scope, T> { pub fn join(self) -> std::thread::Result<T> { Ok(self.0) } }
    impl<'scope, 'env> Scope<'scope, 'env> { pub fn spawn<F, T>(&'scope self, f: F) -> ScopedJoinHandle<'scope, T> where F: FnOnce() -> T + 'scope, T: 'scope { ScopedJoinHandle(f(), PhantomData) } }
    pub fn scope<'env, F, T>(f: F) -> T where F: for<'scope> FnOnce(&'scope Scope<'scope, 'env>) -> T { f(&Scope(PhantomData, PhantomData)) }
    pub fn available_parallelism() -> std::io::Result<std::num::NonZeroUsize> { Ok(std::num::NonZeroUsize::MIN) }
}

/// A multiply and an add. A fused one, as the processors they were written for have, is a slow library call here.
pub trait Madd: Sized { fn madd(self, a: Self, b: Self) -> Self; }
impl Madd for f32 { #[inline(always)] fn madd(self, a: f32, b: f32) -> f32 { self * a + b } }
impl Madd for f64 { #[inline(always)] fn madd(self, a: f64, b: f64) -> f64 { self * a + b } }

/// Something one part of a program leaves for another: what a search made of each choice, for its answer.
pub fn keep<T: 'static>(x: T) { unsafe { KEPT = Some(Box::new(x)); } }
pub fn kept<T: 'static>() -> Option<T> { unsafe { KEPT.take() }.and_then(|x| x.downcast().ok()).map(|x| *x) }
static mut KEPT: Option<Box<dyn std::any::Any>> = None;

/// The standard allocator without its `realloc`, which in this toolchain (dlmalloc 0.2.13) loses count of a block's size: Tyranitar 1.6 to 1.10 fell over
/// it as they read their networks. A new block and a copy instead.
struct Steady;
unsafe impl std::alloc::GlobalAlloc for Steady {
    unsafe fn alloc(&self, l: std::alloc::Layout) -> *mut u8 { std::alloc::System.alloc(l) }
    unsafe fn alloc_zeroed(&self, l: std::alloc::Layout) -> *mut u8 { std::alloc::System.alloc_zeroed(l) }
    unsafe fn dealloc(&self, p: *mut u8, l: std::alloc::Layout) { std::alloc::System.dealloc(p, l) }
}
#[global_allocator]
static STEADY: Steady = Steady;
