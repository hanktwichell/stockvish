//! Usage statistics (data/usage.json, from Smogon's chaos files): per-species distributions of abilities,
//! items, moves, spreads and teammates. Priors for unknown opponent sets and for team building.

use crate::dex::{dex, to_id};
use serde::Deserialize;
use std::collections::HashMap;
use std::sync::OnceLock;

#[derive(Deserialize, Clone, Debug)]
pub struct SpeciesUsage {
    pub usage: f64,
    pub raw: u64,
    pub abilities: Vec<(String, f64)>,
    pub items: Vec<(String, f64)>,
    pub moves: Vec<(String, f64)>,
    pub spreads: Vec<(String, f64)>,
    pub teammates: Vec<(String, f64)>,
}

#[derive(Deserialize)]
struct UsageFile {
    species: HashMap<String, SpeciesUsage>,
}

pub struct Usage {
    /// By species ID (Showdown's toID of the name, formes included: charizardmegay).
    pub by_id: HashMap<String, SpeciesUsage>,
    /// Species names, most used first.
    pub ranked: Vec<String>,
}

impl Usage {
    pub fn get(&self, species: &str) -> Option<&SpeciesUsage> {
        self.by_id.get(&to_id(species))
    }
    /// The usage entry for a species, falling back to its base species (a Mega forme's stats live under the
    /// base when the forme has none of its own, and the reverse).
    pub fn get_or_base(&self, species: &str) -> Option<&SpeciesUsage> {
        if let Some(u) = self.get(species) {
            return Some(u);
        }
        let d = dex();
        let id = d.species_id(species)?;
        let base = &d.sp(id).base_species;
        self.get(base)
    }
}

/// Parses "Adamant:2/32/0/0/0/32" into (nature name, SP).
pub fn parse_spread(s: &str) -> Option<(String, [u8; 6])> {
    let (n, rest) = s.split_once(':')?;
    let mut sp = [0u8; 6];
    for (i, v) in rest.split('/').enumerate().take(6) {
        sp[i] = v.parse().ok()?;
    }
    Some((n.to_string(), sp))
}

pub fn usage() -> &'static Usage {
    static U: OnceLock<Usage> = OnceLock::new();
    U.get_or_init(|| {
        // VGC_USAGE=FILE: other priors than the built-in data/usage.json (to compare two in the arena)
        let f: UsageFile = match std::env::var("VGC_USAGE") {
            Ok(path) => serde_json::from_str(&std::fs::read_to_string(&path).expect("VGC_USAGE")).expect("VGC_USAGE json"),
            Err(_) => serde_json::from_str(include_str!("../data/usage.json")).expect("usage.json"),
        };
        let mut ranked: Vec<(String, f64)> = f.species.iter().map(|(k, v)| (k.clone(), v.usage)).collect();
        ranked.sort_by(|a, b| b.1.partial_cmp(&a.1).unwrap());
        let by_id = f.species.into_iter().map(|(k, v)| (to_id(&k), v)).collect();
        Usage { by_id, ranked: ranked.into_iter().map(|x| x.0).collect() }
    })
}
