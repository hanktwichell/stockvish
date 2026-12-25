//! Ditto behind the engines' command protocol (engine/docs/ARCHITECTURE.md), for the Showdown harness:
//! `eng:MS:cts:ad:path=.../ditto/target/release/ditto`. It plays by its own networks (`data/net.bin`, and `data/people.bin` for what
//! people do; `src/table.rs`). $DITTO_NET=FILE and $DITTO_PEOPLE=FILE play by others; `DITTO_NET=` (set to nothing) plays as v1.0 did,
//! by the library's search with `SETTINGS`.
fn main() {
    let name = format!("{} v{}", ditto::NAME, ditto::VERSION);
    let file = |k: &str, own: &str| std::env::var(k).unwrap_or_else(|_| ditto::data_dir().join(own).to_string_lossy().into_owned());
    let net = file("DITTO_NET", "net.bin");
    if net.is_empty() {
        ditto::settings();
        return vgc::serve::serve(&name);
    }
    ditto::table::serve(&name, &net, &file("DITTO_PEOPLE", "people.bin"), &std::env::var("DITTO_SET").unwrap_or_default());
}
