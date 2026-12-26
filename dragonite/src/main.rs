//! Stockvish Dragonite 2 behind `engine/`'s command protocol (its docs/ARCHITECTURE.md): the same harness, settings and memory as
//! Dragonite 1, for closed and open sheets.
fn main() {
    let _ = vgc::serve::MOVER.set(dragonite::choose);
    vgc::serve::serve(&format!("Stockvish Dragonite v{}", dragonite::VERSION));
}
