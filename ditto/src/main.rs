//! Ditto behind the engines' command protocol (engine/docs/ARCHITECTURE.md), for the Showdown harness:
//! `eng:MS:cts:ad:path=.../ditto/target/release/ditto`. $DITTO_NET=FILE plays by that network (`src/table.rs`) in place of
//! the library's search with Ditto's settings.
fn main() {
    let name = format!("{} v{}", ditto::NAME, ditto::VERSION);
    let var = |k: &str| std::env::var(k).unwrap_or_default();
    if !var("DITTO_NET").is_empty() {
        return ditto::table::serve(&name, &var("DITTO_NET"), &var("DITTO_PEOPLE"), &var("DITTO_SET"));
    }
    ditto::settings();
    vgc::serve::serve(&name);
}
