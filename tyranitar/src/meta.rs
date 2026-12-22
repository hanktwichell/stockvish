//! The metagame as of a day: what teams a player should expect to meet, from dated tournaments.
//!
//! Usage is the share of teams with each Pokémon and each Mega Evolution, over past events weighted by age and by
//! regulation. The settings are the ones that best predicted each next event (`tyranitar backtest`). The field is then
//! drawn from teams whose full sets are known, reweighted until their usage matches.
use crate::dex::{dex, to_id};
use crate::rng::Rng;
use crate::team::*;
use serde::Deserialize;
use std::collections::HashMap;

#[derive(Deserialize, Clone)]
pub struct Event { pub date: String, pub name: String, pub regulation: String, pub kind: String, pub players: u32, pub teams: Vec<(Vec<String>, Vec<String>, u32)>, #[serde(skip)] pub usage: Usage }
pub type Usage = HashMap<String, f64>;
#[derive(Clone, Copy, Debug)]
pub struct Params {
    /// days for an event to lose half its weight
    pub half_life: f64,
    /// weight of events of another regulation
    pub other: f64,
    /// how far to carry on the last weeks' change (0: not at all)
    pub trend: f64,
}
/// Chosen by `tyranitar backtest`
pub const PARAMS: Params = Params { half_life: 7.0, other: 0.1, trend: 0.0 };

/// Days since 1970 of a yyyy-mm-dd date
pub fn day(d: &str) -> i64 {
    let v: Vec<i64> = d.split('-').filter_map(|x| x.parse().ok()).collect(); if v.len() < 3 { return 0; }
    let (y, m) = if v[1] <= 2 { (v[0] - 1, v[1] + 9) } else { (v[0], v[1] - 3) };
    365 * y + y / 4 - y / 100 + y / 400 + (m * 306 + 5) / 10 + v[2] - 1 - 719468
}
/// Usage at one event
pub fn usage_of(e: &Event) -> Usage {
    let mut u = Usage::new(); let n = e.teams.len().max(1) as f64;
    for (s, m, _) in &e.teams { for x in s.iter().chain(m) { *u.entry(x.clone()).or_default() += 1.0 / n; } }
    u
}
/// Expected usage on day `asof` from the events before it. `reg`: the regulation to be played.
pub fn usage(events: &[Event], asof: i64, reg: &str, p: Params) -> Usage {
    let at = |ref_day: i64, hl: f64| {
        let mut u = Usage::new(); let mut tot = 0.0;
        for e in events { let d = day(&e.date); if d >= asof { continue; }
            // an event says more the more teams it lists, with little added beyond a couple of hundred
            let n = e.teams.len() as f64; let w = 0.5f64.powf((ref_day - d) as f64 / hl) * if e.regulation == reg { 1.0 } else { p.other } * n / (n + 100.0);
            tot += w; for (k, v) in &e.usage { *u.entry(k.clone()).or_default() += w * v; } }
        for v in u.values_mut() { *v /= tot; }
        u
    };
    let mut u = at(asof, p.half_life);
    if p.trend > 0.0 { let slow = at(asof, p.half_life * 3.0); for (k, v) in u.iter_mut() { let s = slow.get(k).copied().unwrap_or(0.0); *v = (*v + p.trend * (*v - s)).clamp(0.0005, 0.98); } }
    u
}
/// How badly `u` predicts an event: log loss per team over every Pokémon and Mega seen in either
pub fn loss(u: &Usage, e: &Event) -> f64 {
    let real = &e.usage; let mut l = 0.0;
    let mut keys: Vec<&String> = real.keys().chain(u.keys()).collect(); keys.sort(); keys.dedup();
    for k in keys { let p = u.get(k).copied().unwrap_or(0.0).clamp(0.002, 0.99); let q = real.get(k).copied().unwrap_or(0.0); l -= q * p.ln() + (1.0 - q) * (1.0 - p).ln(); }
    l
}
/// The least any prediction could have scored on it: the event's own usage
pub fn floor(e: &Event) -> f64 { loss(&e.usage, e) }

pub struct Meta { pub events: Vec<Event>, pub pool: Vec<Team>, pub spreads: HashMap<String, Vec<(Spread, f64)>> }
fn data_dir() -> std::path::PathBuf {
    let p = std::path::PathBuf::from(std::env::var("TYRANITAR_DATA").unwrap_or_else(|_| concat!(env!("CARGO_MANIFEST_DIR"), "/data").into()));
    p
}
impl Meta {
    pub fn load() -> Result<Meta, String> {
        let d = data_dir(); let read = |f: &str| std::fs::read_to_string(d.join(f)).map_err(|e| format!("{}: {e} (run tools/meta.py)", d.join(f).display()));
        let mut events: Vec<Event> = serde_json::from_str(&read("events.json")?).map_err(|e| format!("events.json: {e}"))?;
        for e in &mut events { e.usage = usage_of(e); }
        let (pool, _) = parse_teams(&read("teams.txt")?, "team");
        let raw: HashMap<String, Vec<(String, [u8; 6], f64)>> = serde_json::from_str(&read("spreads.json")?).map_err(|e| format!("spreads.json: {e}"))?;
        let spreads = raw.into_iter().map(|(k, v)| (k, v.into_iter().filter_map(|(n, sp, w)| Some((Spread { sp, nature: dex().nature(&n)? }, w))).collect())).collect();
        Ok(Meta { events, pool: pool.into_iter().filter(|t| t.sets.len() == 6).collect(), spreads })
    }
    pub fn latest(&self) -> &Event { self.events.iter().max_by_key(|e| day(&e.date)).unwrap() }
    /// Spreads seen on a set's species (its Mega form when it holds the stone), the commonest first
    pub fn seen(&self, s: &Set) -> Vec<(Spread, f64)> {
        let d = dex(); let mut out: Vec<(Spread, f64)> = vec![];
        let ids = [s.mega().map(|m| d.species[m as usize].id.clone()), Some(d.species[s.species as usize].id.clone())];
        for (i, id) in ids.iter().flatten().enumerate() { if let Some(v) = self.spreads.get(id) { if i > 0 && out.len() > 3 { break; } out.extend(v.iter().copied()); } }
        out
    }
    /// A likely spread for a set that shows only its nature
    pub fn fill(&self, s: &Set, r: &mut Rng) -> Spread {
        let v = self.seen(s); let same: Vec<_> = v.iter().filter(|x| x.0.nature == s.spread.nature).collect();
        if !same.is_empty() { return same[r.pick(&same.iter().map(|x| x.1).collect::<Vec<_>>())].0; }
        classic(s, s.spread.nature)
    }
    /// Teams with full sets, weighted so that together they show the usage `u`; `keep` leaves teams out. Returns
    /// (pool index, weight), weights summing to 1.
    pub fn weigh(&self, u: &Usage, keep: &dyn Fn(&Team) -> bool) -> Vec<(usize, f64)> {
        let d = dex();
        let mut names: HashMap<&str, usize> = HashMap::new(); let mut target = vec![];
        for (k, &v) in u { if v > 0.003 { names.insert(k.as_str(), target.len()); target.push(v); } }
        let ix: Vec<usize> = (0..self.pool.len()).filter(|&i| keep(&self.pool[i])).collect();
        let toks: Vec<Vec<usize>> = ix.iter().map(|&i| self.pool[i].sets.iter().flat_map(|s| [Some(&d.species[s.species as usize].id), s.mega().map(|m| &d.species[m as usize].id)]).flatten().filter_map(|n| names.get(n.as_str()).copied()).collect()).collect();
        // maximum entropy: weights exp(sum of its Pokémon's multipliers), multipliers moved until usage fits; a ridge keeps
        // a handful of teams from standing for everyone
        let mut lam = vec![0.0f64; target.len()]; let mut w = vec![0.0; ix.len()];
        for _ in 0..300 {
            let mut z = 0.0; for (i, t) in toks.iter().enumerate() { w[i] = t.iter().map(|&k| lam[k]).sum::<f64>().min(9.0).exp(); z += w[i]; } for x in &mut w { *x /= z; }
            let mut got = vec![0.0; lam.len()]; for (i, t) in toks.iter().enumerate() { for &k in t { got[k] += w[i]; } }
            for k in 0..lam.len() { lam[k] += 0.25 * (((target[k] + 0.002) / (got[k] + 0.002)).ln() - 0.05 * lam[k]); }
        }
        ix.into_iter().zip(w).collect()
    }
    /// `n` opponents drawn from the weighted pool, evenly spread, unknown spreads filled in
    pub fn field(&self, u: &Usage, n: usize, seed: u64, keep: &dyn Fn(&Team) -> bool) -> Vec<Team> {
        let w = self.weigh(u, keep); let mut r = Rng::new(seed); let mut order: Vec<usize> = (0..w.len()).collect(); r.shuffle(&mut order);
        let step = 1.0 / n as f64; let mut at = r.f() * step; let mut cum = 0.0; let mut out = vec![];
        for i in order { cum += w[i].1; while cum > at && out.len() < n { let mut t = self.pool[w[i].0].clone(); for s in &mut t.sets { if !s.has_sp { s.spread = self.fill(s, &mut r); s.has_sp = true; } } out.push(t); at += step; } }
        out
    }
}
/// Full attack and speed, or bulk for the slow natures: a stand-in where nothing was seen
pub fn classic(s: &Set, nature: u8) -> Spread {
    let d = dex(); let n = &d.natures[nature as usize]; let b = &d.species[s.mega().unwrap_or(s.species) as usize].stats;
    let atk = if n.plus == ATK || n.minus == SPA { ATK } else if n.plus == SPA || n.minus == ATK { SPA } else if b[ATK] > b[SPA] { ATK } else { SPA };
    let mut sp = [0u8; 6]; sp[atk] = 32; if n.minus == SPE || n.plus == DEF || n.plus == SPD || b[SPE] < 60 { sp[HP] = 32; sp[SPD] = 2; } else { sp[SPE] = 32; sp[HP] = 2; }
    Spread { sp, nature }
}
/// A name as typed, to the id used in usage tables
pub fn token(s: &str) -> String { to_id(s) }
