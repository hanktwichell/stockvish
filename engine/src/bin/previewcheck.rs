//! Scores the human preview model (`search::human`, `preview_net` or the per-species rates) on preview_data.py's
//! rows: `previewcheck DATA.jsonl [POLICY.json]` prints the mean log loss of the actual bring and leads.
use std::io::BufRead;
use vgc::dex::{dex, NO_ITEM};
use vgc::search::human::HumanModel;
use vgc::sim::choice::TeamChoice;
use vgc::state::*;
use vgc::team::PokemonSet;

fn main() {
    let a: Vec<String> = std::env::args().collect();
    let pos: Vec<&String> = a.iter().skip(1).filter(|x| !x.starts_with("--")).collect();
    let path = pos.get(1).map(|s| s.to_string()).unwrap_or_else(|| format!("{}/data/human_policy.json", env!("CARGO_MANIFEST_DIR")));
    let m = HumanModel::load(&path).expect("policy");
    let d = dex();
    let mut opts: Vec<TeamChoice> = vec![];
    for l0 in 0..6u8 {
        for l1 in l0 + 1..6 {
            let rest: Vec<u8> = (0..6).filter(|&i| i != l0 && i != l1).collect();
            for x in 0..4 {
                for y in x + 1..4 {
                    opts.push(TeamChoice([l0, l1, rest[x], rest[y]]));
                }
            }
        }
    }
    let (mut tot, mut n) = (0f64, 0usize);
    for line in std::io::BufReader::new(std::fs::File::open(pos[0]).unwrap()).lines() {
        let v: serde_json::Value = serde_json::from_str(&line.unwrap()).unwrap();
        let names = |k: &str| -> Vec<String> { v[k].as_array().unwrap().iter().map(|x| x.as_str().unwrap().to_string()).collect() };
        let (own, opp, items) = (names("own"), names("opp"), names("items"));
        let set = |sp: &str, it: &str| -> Option<PokemonSet> {
            Some(PokemonSet {
                species: d.species_id(sp)?,
                item: d.item_id(it).unwrap_or(NO_ITEM),
                ability: 0,
                moves: vec![d.move_id("protect")?],
                nature: 0,
                sp: [0; 6],
                level: 50,
                gender: ' ',
            })
        };
        let ta: Option<Vec<PokemonSet>> = own.iter().zip(&items).map(|(s, i)| set(s, i)).collect();
        let tb: Option<Vec<PokemonSet>> = opp.iter().map(|s| set(s, "")).collect();
        let (Some(ta), Some(tb)) = (ta, tb) else { continue };
        let b = Battle::new([&ta, &tb]);
        let p = m.preview_probs(&b, 0, &opts);
        let lead: Vec<u8> = v["lead"].as_array().unwrap().iter().map(|x| x.as_u64().unwrap() as u8).collect();
        let back: Vec<u8> = v["back"].as_array().unwrap().iter().map(|x| x.as_u64().unwrap() as u8).collect();
        let k = opts.iter().position(|o| o.0 == [lead[0], lead[1], back[0], back[1]]).unwrap();
        tot += -(p[k].max(1e-9) as f64).ln();
        n += 1;
    }
    println!("{n} previews, log loss {:.4}", tot / n as f64);
}
