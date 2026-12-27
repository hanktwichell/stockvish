//! What earlier games against this opponent say, as the harness's memory sends it (`mem=FILE` in the player's spec): what
//! they brought and led, how our own plans did against them, and how they opened. And the guesses at their hidden sets,
//! made to agree with everything the harness believes about them.
use serde_json::Value;
use vgc::search::preview::OwnResults;
use vgc::sim::choice::TeamChoice;

/// Their earlier previews (`oppPreview` in the state) and how our plans did (`ownResults`), as preview indexes.
#[derive(Clone, Debug, Default)]
pub struct Past { pub n: f32, pub leads: Vec<([u8; 2], f32)>, pub brought: [f32; 6], pub own: OwnResults }

impl Past {
    pub fn read(v: &Value) -> Past {
        let mut p = Past::default();
        let num = |x: &Value| x.as_f64().unwrap_or(0.0) as f32;
        let ix = |x: &Value| x.as_u64().filter(|&i| i < 6).map(|i| i as u8);
        let h = &v["oppPreview"]; p.n = num(&h["n"]).max(0.0);
        for l in h["leads"].as_array().into_iter().flatten() { if let (Some(a), Some(b)) = (ix(&l[0]), ix(&l[1])) { p.leads.push(([a, b], num(&l[2]))) } }
        for (i, c) in h["brought"].as_array().into_iter().flatten().enumerate().take(6) { p.brought[i] = num(c) }
        let o = &v["ownResults"]; p.own.hope = num(&o["hope"]);
        for g in o["games"].as_array().into_iter().flatten() {
            let four: Option<Vec<u8>> = g[1].as_array().map(|x| x.iter().filter_map(ix).collect());
            if let (Some(a), Some(b), Some(f)) = (ix(&g[0][0]), ix(&g[0][1]), four) { p.own.games.push(([a, b], f, num(&g[2]))) }
        }
        p
    }
    /// How far to expect what they did before rather than their best answer, `most` at most. `k`: how many games count as much as our own idea of it.
    pub fn trust(&self, k: f32, most: f32) -> f32 { (self.n / (self.n + k)).min(most) }
    /// How likely each of their options is, `base` being our idea without the earlier games.
    pub fn theirs(&self, opts: &[TeamChoice], base: &[f32], k: f32) -> Vec<f32> {
        let same = |c: &TeamChoice, l: &[u8; 2]| c.0[..2].contains(&l[0]) && c.0[..2].contains(&l[1]);
        let led: Vec<f32> = opts.iter().map(|c| self.leads.iter().filter(|(l, _)| same(c, l)).map(|x| x.1).sum()).collect();
        let was = |i: u8| (self.brought[i as usize % 6] + 4.0 / 3.0) / (self.n + 2.0);
        // the back given the leads: our idea of it, by how often each was brought
        let back: Vec<f32> = opts.iter().zip(base).map(|(c, b)| (b + 1e-4) * was(c.0[2]) * was(c.0[3])).collect();
        let sum = |x: &[f32], c: &TeamChoice| opts.iter().zip(x).filter(|(o, _)| same(o, &[c.0[0], c.0[1]])).map(|x| x.1).sum::<f32>();
        let mut p: Vec<f32> = opts.iter().enumerate().map(|(j, c)| (led[j] + k * sum(base, c)) / (self.n + k) * back[j] / sum(&back, c)).collect();
        let t: f32 = p.iter().sum(); for x in &mut p { *x /= t.max(1e-9) }
        p
    }
    /// What our results so far add to each of our options.
    pub fn ours(&self, opts: &[TeamChoice]) -> Vec<f32> {
        if self.own.games.is_empty() { return vec![0.0; opts.len()]; }
        let mut b = self.own.bonus(opts); let m = b.iter().sum::<f32>() / b.len().max(1) as f32; for x in &mut b { *x -= m }
        b
    }
}

/// The harness sends its eight likeliest whole sets for each of their Pokémon, and apart from them how likely each item,
/// ability and move is. What is rare is often in none of the eight. This weighs and extends them until they agree.
pub fn mend(p: &mut Value) {
    let odds = |p: &Value, k: &str| -> Vec<(String, f64)> { p[k].as_object().into_iter().flatten().filter_map(|(k, v)| Some((k.clone(), v.as_f64()?))).filter(|x| x.1 > 0.0).collect() };
    let mut sets: Vec<(f64, Value)> = p["sets"].as_array().into_iter().flatten().map(|s| (s["w"].as_f64().unwrap_or(1.0).max(0.0), s.clone())).collect();
    let tot: f64 = sets.iter().map(|s| s.0).sum(); if tot <= 0.0 { return; }
    for s in &mut sets { s.0 /= tot }
    let moves = odds(p, "moveProbs"); let seen: Vec<String> = p["moves"].as_array().into_iter().flatten().filter_map(|m| m.as_str().map(id)).collect();
    let has = |s: &Value, m: &str| s["moves"].as_array().into_iter().flatten().any(|x| x.as_str().is_some_and(|x| id(x) == m));
    for (key, all, open) in [("ability", odds(p, "abilityProbs"), p["ability"].as_str().unwrap_or("").is_empty()), ("item", odds(p, "itemProbs"), p["item"] == "?")] {
        let t: f64 = all.iter().map(|x| x.1).sum(); if !open || t <= 0.0 { continue; }
        for s in &mut sets { if !all.iter().any(|x| s.1[key] == x.0.as_str()) { s.0 = 0.0 } }
        for (what, q) in &all {
            let have: f64 = sets.iter().filter(|s| s.1[key] == what.as_str()).map(|s| s.0).sum();
            if have > 0.0 { for s in sets.iter_mut().filter(|s| s.1[key] == what.as_str()) { s.0 *= q / t / have } continue; }
            let Some(best) = p["sets"].as_array().and_then(|l| l.iter().max_by(|a, b| a["w"].as_f64().unwrap_or(0.0).total_cmp(&b["w"].as_f64().unwrap_or(0.0)))) else { continue };
            let mut c = best.clone(); c[key] = Value::String(what.clone());
            if key == "item" && what.starts_with("choice") && !seen.iter().any(|m| m == "protect") {
                // nobody locks itself into Protect
                let other = moves.iter().filter(|m| m.0 != "protect" && !has(&c, &m.0)).max_by(|a, b| a.1.total_cmp(&b.1)).map(|m| m.0.clone());
                if let (Some(o), Some(l)) = (other, c["moves"].as_array_mut()) { for m in l { if m == "protect" { *m = Value::String(o.clone()) } } }
            }
            sets.push((q / t, c));
        }
    }
    // a move seen too rarely takes the place of the one held too often
    let cover = |sets: &[(f64, Value)], m: &str| sets.iter().filter(|s| has(&s.1, m)).map(|s| s.0).sum::<f64>();
    let odd = |m: &str| moves.iter().find(|x| x.0 == m).map_or(0.0, |x| x.1);
    let mut lacking: Vec<&(String, f64)> = moves.iter().filter(|m| m.1 >= 0.02).collect(); lacking.sort_by(|a, b| b.1.total_cmp(&a.1));
    for (m, q) in lacking {
        for _ in 0..6 {
            let short = q - cover(&sets, m); if short < 0.015 || sets.len() > 60 { break; }
            let spare: Vec<(String, f64)> = { let mut l: Vec<String> = sets.iter().flat_map(|s| s.1["moves"].as_array().into_iter().flatten().filter_map(|x| x.as_str().map(id)).collect::<Vec<_>>()).collect(); l.sort(); l.dedup(); l.into_iter().filter(|x| !seen.contains(x)).map(|x| { let c = cover(&sets, &x) - odd(&x); (x, c) }).filter(|x| x.1 > 0.0).collect() };
            // the set and the move to give up, by how much can change hands
            let mut top: Option<(f64, usize, String)> = None;
            for (i, s) in sets.iter().enumerate() { if s.0 <= 0.0 || has(&s.1, m) { continue; } for (x, c) in &spare { if has(&s.1, x) { let g = c.min(s.0).min(short); if top.as_ref().map_or(true, |t| g > t.0) { top = Some((g, i, x.clone())) } } } }
            let Some((g, i, x)) = top else { break }; if g < 0.003 { break; }
            let mut c = sets[i].1.clone();
            if let Some(l) = c["moves"].as_array_mut() { for y in l { if y.as_str().is_some_and(|y| id(y) == x) { *y = Value::String(m.clone()) } } }
            sets[i].0 -= g; sets.push((g, c));
        }
    }
    p["sets"] = Value::Array(sets.into_iter().filter(|s| s.0 > 1e-6).map(|(w, mut s)| { s["w"] = serde_json::json!(w); s }).collect());
}
fn id(x: &str) -> String { x.chars().filter(|c| c.is_ascii_alphanumeric()).map(|c| c.to_ascii_lowercase()).collect() }

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn mended_sets_hold_what_is_believed() {
        let set = |w: f64, item: &str, m: [&str; 4]| serde_json::json!({"w": w, "ability": "intimidate", "item": item, "moves": m, "nature": "careful", "sp": {"hp": 32}});
        let mut p = serde_json::json!({"item": "?", "ability": "", "moves": ["fakeout"], "sets": [set(0.7, "sitrusberry", ["fakeout", "partingshot", "flareblitz", "protect"]), set(0.3, "leftovers", ["fakeout", "partingshot", "flareblitz", "knockoff"])],
            "itemProbs": {"sitrusberry": 0.5, "leftovers": 0.2, "choiceband": 0.3}, "abilityProbs": {"intimidate": 0.9, "blaze": 0.1}, "moveProbs": {"fakeout": 1.0, "partingshot": 0.6, "flareblitz": 0.9, "protect": 0.4, "knockoff": 0.7, "uturn": 0.4}});
        mend(&mut p);
        let s = p["sets"].as_array().unwrap(); let t = |f: &dyn Fn(&Value) -> bool| s.iter().filter(|x| f(x)).map(|x| x["w"].as_f64().unwrap()).sum::<f64>();
        assert!((t(&|_| true) - 1.0).abs() < 1e-6);
        for (i, q) in [("sitrusberry", 0.5), ("leftovers", 0.2), ("choiceband", 0.3)] { assert!((t(&|x| x["item"] == i) - q).abs() < 1e-6, "{i}") }
        for (m, q) in [("fakeout", 1.0), ("partingshot", 0.6), ("flareblitz", 0.9), ("knockoff", 0.7), ("uturn", 0.4)] { let g = t(&|x| x["moves"].as_array().unwrap().iter().any(|y| y == m)); assert!((g - q).abs() < 0.05, "{m}: {g}, not {q}") }
        for x in s { let mut l: Vec<_> = x["moves"].as_array().unwrap().iter().map(|m| m.as_str().unwrap()).collect(); l.sort(); l.dedup(); assert_eq!(l.len(), 4) }
    }
    #[test]
    fn earlier_leads_become_likelier() {
        let o = crate::preview::options(6); let base = vec![1.0 / o.len() as f32; o.len()];
        let p = Past { n: 12.0, leads: vec![([4, 1], 12.0)], brought: [12.0, 12.0, 0.0, 0.0, 12.0, 12.0], own: Default::default() };
        let q = p.theirs(&o, &base, 12.0); let led: f32 = o.iter().zip(&q).filter(|(c, _)| c.0[0] == 1 && c.0[1] == 4).map(|x| x.1).sum();
        assert!((q.iter().sum::<f32>() - 1.0).abs() < 1e-4); assert!((led - (0.5 + 0.5 / 15.0)).abs() < 1e-3);
        assert_eq!(o[(0..o.len()).max_by(|&a, &b| q[a].total_cmp(&q[b])).unwrap()].0, [1, 4, 0, 5]);
    }
}
