//! Ditto behind the engines' command protocol (engine/docs/ARCHITECTURE.md), for the Showdown harness:
//! `eng:MS:cts:ad:path=.../ditto/target/release/ditto`.
fn main() {
    ditto::settings();
    vgc::serve::serve(&format!("{} v{}", ditto::NAME, ditto::VERSION));
}
