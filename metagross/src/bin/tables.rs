//! `tables OUT`: vocabulary sizes and the moves' fixed facts, for `train/model.py`.
use std::io::Write;
fn main() {
    let d = vgc::dex::dex();
    let mf = metagross::feat::move_feats();
    let mut f = std::fs::File::create(std::env::args().nth(1).expect("an output file")).unwrap();
    for n in [d.species.len(), d.abilities.len(), d.items.len(), d.moves.len(), metagross::feat::MF] { f.write_all(&(n as u32).to_le_bytes()).unwrap() }
    for m in &mf { for v in m { f.write_all(&v.to_le_bytes()).unwrap() } }
}
