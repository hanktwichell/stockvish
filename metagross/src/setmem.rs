//! What the earlier games of a set say about the next one (a best of three with open sheets: the same two teams meet
//! up to three times, and the sheets hide only which four each side brings, which two lead, and how it plays).
//!
//! A `SetMem` holds what the other side showed in each earlier game: its leads and those of its back two that came in.
//! From that comes a guess at its next plan: with some chance it does as before (the same leads and back, or the same
//! four led differently), otherwise it plays as our own preview expects of a player who starts afresh. The preview then
//! answers a mixture: the "as before" part as given, the rest an opponent who answers us as well as it can
//! (`preview::preview_with`), so what leaning on the guess can cost is bounded by the guess's share.
//! During a game the same prediction, cut down to the leads we see, says which two wait in the back (`backs`).
//!
//! Indexes are places in the other side's six as the sheet lists them.
use vgc::sim::choice::TeamChoice;

#[derive(Clone, Debug, Default)]
pub struct Past {
    /// Their leads, sorted.
    pub leads: [u8; 2],
    /// Those of their back two that we saw.
    pub back: Vec<u8>,
}

#[derive(Clone, Debug)]
pub struct SetMem {
    pub games: Vec<Past>,
    /// Chance that a side repeats an earlier game's plan exactly, and that it brings the same four with other leads.
    pub same: f32,
    pub four: f32,
    /// What an earlier game counts beside the latest.
    pub older: f32,
    /// How much more a plan counts that both earlier games showed.
    pub twice: f32,
}
impl Default for SetMem { fn default() -> Self { SetMem { games: vec![], same: 0.35, four: 0.15, older: 0.5, twice: 1.5 } } }

fn pair(a: u8, b: u8) -> [u8; 2] { if a < b { [a, b] } else { [b, a] } }
pub fn leads_of(c: &TeamChoice) -> [u8; 2] { pair(c.0[0], c.0[1]) }
pub fn back_of(c: &TeamChoice) -> [u8; 2] { pair(c.0[2], c.0[3]) }

impl SetMem {
    /// The "as before" part of the prediction over `opts` (their plans), and its share. None with no earlier game.
    pub fn repeat(&self, opts: &[TeamChoice]) -> Option<(Vec<f32>, f32)> {
        if self.games.is_empty() || opts.len() < 2 { return None; }
        let mut q = vec![0f32; opts.len()];
        let n = self.games.len();
        for (gi, g) in self.games.iter().enumerate() {
            let w = if gi + 1 == n { 1.0 } else { self.older };
            let exact: Vec<usize> = (0..opts.len()).filter(|&i| leads_of(&opts[i]) == g.leads && g.back.iter().all(|x| opts[i].0[2..].contains(x))).collect();
            let other: Vec<usize> = (0..opts.len()).filter(|&i| leads_of(&opts[i]) != g.leads && g.leads.iter().chain(&g.back).all(|x| opts[i].0.contains(x))).collect();
            for &i in &exact { q[i] += w * self.same / exact.len() as f32 }
            for &i in &other { q[i] += w * self.four / other.len() as f32 }
        }
        let t: f32 = q.iter().sum();
        if t <= 0.0 { return None; }
        for x in q.iter_mut() { *x /= t }
        let mut share = self.same + self.four;
        // two earlier games with the same leads: a side that repeats
        if n >= 2 && self.games[n - 1].leads == self.games[n - 2].leads { share *= self.twice }
        Some((q, share.min(0.9)))
    }
    /// The whole prediction: `base` (what a side starting afresh is expected to do) mixed with the "as before" part.
    pub fn plans(&self, base: &[(TeamChoice, f32)]) -> Vec<(TeamChoice, f32)> {
        let opts: Vec<TeamChoice> = base.iter().map(|x| x.0).collect();
        match self.repeat(&opts) {
            Some((q, s)) => base.iter().zip(q).map(|(b, q)| (b.0, (1.0 - s) * b.1 + s * q)).collect(),
            None => base.to_vec(),
        }
    }
}

/// Which of their Pokémon wait unseen, from a prediction of their plan: every way to fill the unseen places with its
/// chance, likeliest first. `leads`: the two they led; `seen`: those of the back that came in since; `six`: how many they
/// have; `flat`: the share of an even guess mixed in, so that no way is ruled out by the prediction alone.
pub fn backs(pred: &[(TeamChoice, f32)], leads: [u8; 2], seen: &[u8], six: usize, flat: f32) -> Vec<(Vec<u8>, f32)> {
    let leads = pair(leads[0], leads[1]);
    let left = 2usize.saturating_sub(seen.len());
    if left == 0 { return vec![(vec![], 1.0)]; }
    let rest: Vec<u8> = (0..six as u8).filter(|i| !leads.contains(i) && !seen.contains(i)).collect();
    let mut ways: Vec<(Vec<u8>, f32)> = vec![];
    if left == 1 { for &a in &rest { ways.push((vec![a], 0.0)) } } else { for (x, &a) in rest.iter().enumerate() { for &b in &rest[x + 1..] { ways.push((vec![a, b], 0.0)) } } }
    if ways.is_empty() { return vec![(vec![], 1.0)]; }
    for (c, p) in pred {
        if leads_of(c) != leads || !seen.iter().all(|x| c.0[2..].contains(x)) { continue; }
        let own: Vec<u8> = { let mut v: Vec<u8> = c.0[2..].iter().copied().filter(|x| !seen.contains(x)).collect(); v.sort(); v };
        if let Some(w) = ways.iter_mut().find(|w| w.0 == own) { w.1 += p }
    }
    let t: f32 = ways.iter().map(|w| w.1).sum();
    let n = ways.len() as f32;
    for w in ways.iter_mut() { w.1 = if t > 0.0 { (1.0 - flat) * w.1 / t + flat / n } else { 1.0 / n } }
    ways.sort_by(|a, b| b.1.total_cmp(&a.1));
    ways
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::preview::options;
    #[test]
    fn repeat_and_backs() {
        let opts = options(6);
        assert_eq!(opts.len(), 90);
        let mut m = SetMem::default();
        assert!(m.repeat(&opts).is_none());
        m.games.push(Past { leads: [1, 4], back: vec![2] });
        let (q, s) = m.repeat(&opts).unwrap();
        assert!((q.iter().sum::<f32>() - 1.0).abs() < 1e-5 && (s - 0.5).abs() < 1e-6);
        // the three plans with leads 1+4 and 2 in the back share `same`
        let e: Vec<f32> = (0..90).filter(|&i| leads_of(&opts[i]) == [1, 4] && opts[i].0[2..].contains(&2)).map(|i| q[i]).collect();
        assert_eq!(e.len(), 3);
        assert!((e.iter().sum::<f32>() - 0.7).abs() < 1e-5);
        let base: Vec<(TeamChoice, f32)> = opts.iter().map(|c| (*c, 1.0 / 90.0)).collect();
        let pred = m.plans(&base);
        assert!((pred.iter().map(|x| x.1).sum::<f32>() - 1.0).abs() < 1e-5);
        let b = backs(&pred, [4, 1], &[], 6, 0.1);
        assert_eq!(b.len(), 6);
        assert!((b.iter().map(|x| x.1).sum::<f32>() - 1.0).abs() < 1e-5);
        // the likeliest backs hold 2
        assert!(b[0].0.contains(&2) && b[1].0.contains(&2) && b[2].0.contains(&2) && !b[3].0.contains(&2));
        let b = backs(&pred, [4, 1], &[2], 6, 0.1);
        assert_eq!(b.len(), 3);
        assert!(b.iter().all(|w| w.0.len() == 1 && w.0[0] != 2));
        assert_eq!(backs(&pred, [4, 1], &[2, 0], 6, 0.1), vec![(vec![], 1.0)]);
    }
}
