//! What ladder opponents lead and bring: `nets/picks.json`, made by `exp/ladder/picks.py` from the ladder's public records. A score for each of
//! their plans: who leads, who waits behind, who stands beside whom, and what each makes of our six.
use serde_json::Value;
use std::collections::HashMap;
use vgc::sim::choice::TeamChoice;
use vgc::state::Battle;

pub struct Picks { species: HashMap<String, usize>, l: Vec<Vec<f32>>, b: Vec<Vec<f32>>, lp: Vec<Vec<f32>>, lb: Vec<Vec<f32>>, lm: Vec<Vec<f32>>, bm: Vec<Vec<f32>>, o: Vec<Vec<f32>> }

/// A species' name as the file has it: lower case letters and digits, no Mega at the end.
pub fn plain(s: &str) -> String {
    let t: String = s.to_lowercase().chars().filter(|c| c.is_ascii_alphanumeric()).collect();
    for e in ["megax", "megay", "megaz", "mega"] { if let Some(x) = t.strip_suffix(e) { if !x.is_empty() { return x.into(); } } }
    t
}
fn dot(a: &[f32], b: &[f32]) -> f32 { a.iter().zip(b).map(|(x, y)| x * y).sum() }

impl Picks {
    pub fn load(path: &str) -> Result<Picks, String> {
        let v: Value = serde_json::from_str(&std::fs::read_to_string(path).map_err(|e| format!("{path}: {e}"))?).map_err(|e| e.to_string())?;
        let t = |k: &str| -> Vec<Vec<f32>> { v[k].as_array().into_iter().flatten().map(|r| r.as_array().into_iter().flatten().map(|x| x.as_f64().unwrap_or(0.0) as f32).collect()).collect() };
        let species: HashMap<String, usize> = v["species"].as_object().ok_or("no species")?.iter().map(|(k, x)| (k.clone(), x.as_u64().unwrap_or(0) as usize)).collect();
        let p = Picks { l: t("l"), b: t("b"), lp: t("lp"), lb: t("lb"), lm: t("lm"), bm: t("bm"), o: t("o"), species };
        let n = p.species.len() + 1;
        if [&p.l, &p.b, &p.lp, &p.lb, &p.lm, &p.bm, &p.o].iter().any(|x| x.len() != n) { return Err(format!("{path}: tables of another size")); }
        Ok(p)
    }
    /// The chance of each of `opts` (their plans, places in `theirs`) against our six.
    pub fn chances(&self, ours: &[String], theirs: &[String], opts: &[TeamChoice]) -> Vec<f32> {
        let ix = |s: &String| self.species.get(&plain(s)).copied().unwrap_or(0);
        let k = self.o[0].len();
        let mut us = vec![0f32; k];
        for s in ours { for (x, y) in us.iter_mut().zip(&self.o[ix(s)]) { *x += y / ours.len() as f32 } }
        let t: Vec<usize> = theirs.iter().map(ix).collect();
        let s: Vec<f32> = opts.iter().map(|c| {
            let [a, b, x, y] = c.0.map(|i| t[i as usize]);
            let lead = |i: usize| self.l[i][0] + dot(&self.lm[i], &us);
            let back = |i: usize| self.b[i][0] + dot(&self.bm[i], &us);
            lead(a) + lead(b) + back(x) + back(y) + dot(&self.lp[a], &self.lp[b]) + [(a, x), (a, y), (b, x), (b, y)].iter().map(|&(i, j)| dot(&self.lp[i], &self.lb[j])).sum::<f32>()
        }).collect();
        let m = s.iter().cloned().fold(f32::MIN, f32::max);
        let e: Vec<f32> = s.iter().map(|x| (x - m).exp()).collect();
        let z: f32 = e.iter().sum();
        e.iter().map(|x| x / z).collect()
    }
    pub fn of(&self, b: &Battle, them: usize, opts: &[TeamChoice]) -> Vec<f32> {
        let names = |s: usize| (0..b.sides[s].n as usize).map(|i| b.sides[s].mons[i].species_data().name.to_string()).collect::<Vec<String>>();
        self.chances(&names(1 - them), &names(them), opts)
    }
}

/// The model's chances and what is known of this opponent's own earlier previews (`past`, with its share), as one: the model weighs
/// `share` with a stranger, and own games take over from it as they come, up to 0.9 together.
pub fn blend(model: &[f32], share: f32, past: Option<(Vec<f32>, f32)>) -> (Vec<f32>, f32) {
    match past {
        Some((q, u)) => (model.iter().zip(&q).map(|(a, b)| (1.0 - u) * a + u * b).collect(), share + (0.9 - share).max(0.0) * u),
        None => (model.to_vec(), share),
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn chances_and_blend() {
        let p = Picks::load(concat!(env!("CARGO_MANIFEST_DIR"), "/nets/picks.json")).unwrap();
        let s = |l: [&str; 6]| l.map(String::from).to_vec();
        let (us, th) = (s(["Charizard", "Floette-Eternal", "Sneasler", "Kingambit", "Garchomp", "Whimsicott"]), s(["Raichu", "Sneasler", "Salamence", "Primarina", "Rillaboom", "Heatran"]));
        let o = crate::preview::options(6);
        let q = p.chances(&us, &th, &o);
        assert!((q.iter().sum::<f32>() - 1.0).abs() < 1e-4 && q.iter().all(|x| *x > 0.0));
        // Numbers worked out apart, by the formula of picks.py for the same two sixes
        for (i, x) in [(0, 0.017368), (51, 0.041190), (50, 0.002154), (89, 0.012883)] { assert!((q[i] - x).abs() < 2e-4, "{i}: {} {x}", q[i]) }
        let mut d = vec![0f32; 90]; d[3] = 1.0;
        let (b, s) = blend(&q, 0.5, Some((d, 0.75)));
        assert!((s - 0.8).abs() < 1e-6 && b[3] > 0.75 && (b.iter().sum::<f32>() - 1.0).abs() < 1e-4);
        assert_eq!(blend(&q, 0.5, None).1, 0.5);
        assert_eq!((plain("Charizard-Mega-Y"), plain("Floette-Eternal")), ("charizard".into(), "floetteeternal".into()));
    }
}
