//! How ladder opponents pick at team preview: which two they lead and which two they keep in the back, from what the
//! network makes of each option and which species they are. Fitted by train/habit.py on the games in `ladder/`.
use serde_json::Value;
use std::collections::HashMap;
use vgc::sim::choice::TeamChoice;
use vgc::{dex::dex, state::*};

/// A species' numbers: how it likes to lead and to stay back (1 each), whom it leads with and sits beside (`d` each), and
/// for leading and for the back what it makes of a matchup, and what it is in one as an opponent and as a teammate (2`d` each).
pub struct Habit { d: usize, w: [f32; 3], of: HashMap<String, Vec<f32>>, any: Vec<f32> }
impl Habit {
    pub fn load(path: &str) -> Result<Habit, String> { Habit::read(&std::fs::read_to_string(path).map_err(|e| e.to_string())?) }
    pub fn read(s: &str) -> Result<Habit, String> {
        let v: Value = serde_json::from_str(s).map_err(|e| e.to_string())?;
        let l = |x: &Value| -> Vec<f32> { x.as_array().into_iter().flatten().filter_map(|y| y.as_f64()).map(|y| y as f32).collect() };
        let d = v["d"].as_u64().ok_or("no size")? as usize; let w: [f32; 3] = l(&v["w"]).try_into().map_err(|_| "three weights")?;
        let of: HashMap<String, Vec<f32>> = v["species"].as_object().ok_or("no species")?.iter().map(|(k, x)| (k.clone(), l(x))).collect();
        let any = l(&v["any"]);
        if of.values().chain([&any]).any(|x| x.len() != 2 + 8 * d) { return Err("a species has the wrong number of values".into()); }
        Ok(Habit { d, w, of, any })
    }
    fn sp(&self, b: &Battle, s: usize, i: usize) -> &[f32] { self.of.get(&dex().sp(b.sides[s].mons[i].species).id).unwrap_or(&self.any) }
    /// How likely each of side `s`'s options is. `game`: its weight in the solved game; `vs`: its win chance against our
    /// solved mix, and against a plan of ours at random.
    pub fn odds(&self, b: &Battle, s: usize, opts: &[TeamChoice], game: &[f32], vs: [&[f32]; 2]) -> Vec<f32> {
        let d = self.d; let n = [b.sides[s].n as usize, b.sides[1 - s].n as usize];
        let own: Vec<&[f32]> = (0..n[0]).map(|i| self.sp(b, s, i)).collect(); let foe: Vec<&[f32]> = (0..n[1]).map(|i| self.sp(b, 1 - s, i)).collect();
        let (e, q, t, o, m) = (2, 2 + d, 2 + 2 * d, 2 + 4 * d, 2 + 6 * d);
        let c: Vec<f32> = (0..2 * d).map(|x| foe.iter().map(|f| f[o + x]).sum::<f32>() / n[1] as f32 + own.iter().map(|f| f[m + x]).sum::<f32>() / n[0] as f32).collect();
        let part = |i: usize, h: usize| own[i][h] + 4.0 * (h * d..(h + 1) * d).map(|x| own[i][t + x] * c[x]).sum::<f32>();
        let (lead, back): (Vec<f32>, Vec<f32>) = ((0..n[0]).map(|i| part(i, 0)).collect(), (0..n[0]).map(|i| part(i, 1)).collect());
        let pair = |i: usize, j: usize, at: usize| 4.0 * (0..d).map(|x| own[i][at + x] * own[j][at + x]).sum::<f32>();
        let mean = |x: &[f32]| x.iter().sum::<f32>() / x.len() as f32; let (u0, u1) = (mean(vs[0]), mean(vs[1]));
        let mut p: Vec<f32> = opts.iter().enumerate().map(|(k, x)| { let [i, j, y, z] = x.0.map(|q| q as usize);
            self.w[0] * (game[k] + 1e-3).ln() + self.w[1] * 20.0 * (vs[0][k] - u0) + self.w[2] * 20.0 * (vs[1][k] - u1) + lead[i] + lead[j] + back[y] + back[z] + pair(i, j, e) + pair(y, z, q) }).collect();
        crate::net::softmax(&mut p); p
    }
}
