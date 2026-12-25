//! Writes the constant tables training needs (moves, items, sizes): `tables OUT.json`.
use ditto::enc::*;
fn main() {
    let d = vgc::dex::dex();
    let v = serde_json::json!({ "species": d.species.len() + 1, "items": d.items.len(), "abilities": d.abilities.len(), "moves": d.moves.len(),
        "NS": NS, "ND": ND, "NF": NF, "NO": NO, "NM": NM, "NI": NI, "MAXO": ditto::rec::MAXO, "MAXT": ditto::rec::MAXT, "SIZE": ditto::rec::SIZE, "HEAD": ditto::rec::HEAD, "N": N,
        "move_feats": move_feats().iter().map(|x| x.to_vec()).collect::<Vec<_>>(), "item_feats": item_feats().iter().map(|x| x.to_vec()).collect::<Vec<_>>() });
    std::fs::write(std::env::args().nth(1).unwrap(), v.to_string()).unwrap();
}
