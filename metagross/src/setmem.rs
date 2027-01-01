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
use vgc::sim::choice::{Choice, SlotChoice, TeamChoice};
use vgc::state::{Battle, Pos};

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

/// A returning opponent's earlier previews with this team, as the harness counts them (`oppPreview` of the state: `n` games,
/// how often each pair led, how often each Pokémon was brought): the "as before" guess over `opts` and its share, which grows
/// with the games seen (n / (n + 2)). A pair that never led gets nothing here; the answering part of the opponent covers it.
pub fn past_plans(opts: &[TeamChoice], n: f32, leads: &[([u8; 2], f32)], brought: &[f32]) -> Option<(Vec<f32>, f32)> {
    let tot: f32 = leads.iter().map(|l| l.1).sum();
    if n <= 0.0 || tot <= 0.0 || opts.len() < 2 { return None; }
    let w = |i: u8| brought.get(i as usize).copied().unwrap_or(0.0) + 0.25;
    let mut q = vec![0f32; opts.len()];
    for (l, c) in leads {
        let l = pair(l[0], l[1]);
        let ix: Vec<usize> = (0..opts.len()).filter(|&i| leads_of(&opts[i]) == l).collect();
        let bw: Vec<f32> = ix.iter().map(|&i| w(opts[i].0[2]) * w(opts[i].0[3])).collect();
        let bt: f32 = bw.iter().sum();
        if bt <= 0.0 { continue; }
        for (i, b) in ix.iter().zip(&bw) { q[*i] += c / tot * b / bt }
    }
    let t: f32 = q.iter().sum();
    if t <= 0.0 { return None; }
    for x in q.iter_mut() { *x /= t }
    Some((q, n / (n + 2.0)))
}

fn alike(o: &TeamChoice, g: &([u8; 2], Vec<u8>, bool)) -> f32 {
    let l = pair(g.0[0], g.0[1]);
    let four = g.1.len() == 4 && o.0.iter().all(|x| g.1.contains(x));
    let shared = leads_of(o).iter().filter(|x| l.contains(x)).count();
    if shared == 2 { if four { 1.0 } else { 0.7 } } else if four { 0.35 } else if shared == 1 { 0.15 } else { 0.0 }
}
/// How our own plans did in earlier games between these two teams (`ownResults` of the state: our leads, our four, won or
/// lost), as a bonus for each of our plans in `opts`: how much better than our average in this pairing the games like it
/// went, shrunk as if `prior` average games had been played with it. A game counts fully for the same leads and four, 0.7
/// for the same leads, 0.35 for the same four led otherwise, 0.15 for one shared lead.
pub fn own_bonus(opts: &[TeamChoice], games: &[([u8; 2], Vec<u8>, bool)], prior: f32) -> Vec<f32> {
    let n = games.len() as f32;
    if games.is_empty() { return vec![0.0; opts.len()]; }
    let base = (games.iter().filter(|g| g.2).count() as f32 + 1.0) / (n + 2.0);
    opts.iter().map(|o| {
        let (mut k, mut d) = (0f32, 0f32);
        for g in games {
            let w = alike(o, g);
            k += w; d += w * (g.2 as u8 as f32 - base);
        }
        d / (prior + k)
    }).collect()
}
/// The same against what was to be expected instead of our average: for each plan (a, b), its bonus a - v·b when the preview expects to win v of the games.
/// Our average hides a losing plan that we always play: it is then the average (v0.5 played one plan 77 times in 84 games and lost 50 of them).
pub fn own_hope(opts: &[TeamChoice], games: &[([u8; 2], Vec<u8>, bool)], prior: f32) -> Vec<(f32, f32)> {
    opts.iter().map(|o| {
        let (mut k, mut d) = (0f32, 0f32);
        for g in games { let w = alike(o, g); k += w; if g.2 { d += w } }
        (d / (prior + k), k / (prior + k))
    }).collect()
}

/// What `foe` will do on turn 1, from its turn 1s in earlier games (`oppOpenings` of the state, the harness's `op`: [{l: its leads, b: ours, a: [[species, move | switch:species, aimed at, Mega], ...]}],
/// oldest first): a chance for each of its `legal` choices (`prior`: our network's) and how many games that is worth. Only games in which it led the same pair count, a quarter if we led
/// another, and each game since takes 7% off. What a log leaves open (a Pokémon that did not get to act) is shared out as the network would. None when nothing fits.
pub fn opening(b: &Battle, foe: usize, past: &serde_json::Value, legal: &[Choice], prior: &[f32]) -> Option<(Vec<f32>, f32)> {
    let d = vgc::dex::dex();
    let on = |side: usize| -> [String; 2] { std::array::from_fn(|q| b.mon(Pos::new(side, q)).map_or(String::new(), |m| d.sp(m.species).id.to_string())) };
    let (theirs, ours) = (on(foe), on(1 - foe));
    let same = |v: &serde_json::Value, x: &[String; 2]| v.as_array().map_or(false, |l| l.len() == 2 && x.iter().all(|s| l.iter().any(|y| y.as_str() == Some(s))));
    let keys: Vec<[Option<String>; 2]> = legal.iter().map(|c| vgc::search::player::slot_keys(b, foe, c)).collect();
    let (mut out, mut n) = (vec![0f32; legal.len()], 0f32);
    for (k, g) in past.as_array()?.iter().rev().enumerate() {
        if !same(&g["l"], &theirs) { continue; }
        let w = 0.93f32.powi(k as i32) * if same(&g["b"], &ours) { 1.0 } else { 0.25 };
        let acts: [Option<&serde_json::Value>; 2] = std::array::from_fn(|q| g["a"].as_array().and_then(|a| a.iter().find(|x| x[0].as_str() == Some(&theirs[q]))));
        if acts.iter().all(|a| a.is_none()) { continue; }
        // as closely as it can be met: with aim and Mega, then without Mega, then the moves alone
        for near in 0..3 {
            let fit = |i: usize| (0..2).all(|q| {
                let Some(a) = acts[q] else { return true };
                let what = a[1].as_str().unwrap_or("");
                let key = if what.starts_with("switch:") { what.to_string() } else { format!("move:{what}") };
                if keys[i][q].as_deref() != Some(&key) { return false; }
                let SlotChoice::Move { target, mega, .. } = legal[i].slots[q] else { return true };
                if near < 1 && mega != (a[3].as_f64().unwrap_or(0.0) > 0.5) { return false; }
                let aim = a[2].as_str().unwrap_or("");
                near > 1 || target == 0 || aim.is_empty() || if aim == "own" { target < 0 } else { target > 0 && ours[target as usize - 1] == aim || !ours.iter().any(|x| x == aim) }
            });
            let ix: Vec<usize> = (0..legal.len()).filter(|&i| fit(i)).collect();
            if ix.is_empty() { continue; }
            let t: f32 = ix.iter().map(|&i| prior[i] + 1e-3).sum();
            for &i in &ix { out[i] += w * (prior[i] + 1e-3) / t }
            n += w;
            break;
        }
    }
    if n <= 0.0 { return None; }
    for x in out.iter_mut() { *x /= n }
    Some((out, n))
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
    #[test]
    fn turn_one_as_before() {
        let t = vgc::team::parse_team_file(include_str!("../exp/open/teams.txt")).unwrap();
        let b = Battle::new([&t[0].1, &t[1].1]);
        let at = |side: usize, id: &str| (0..6).find(|&i| vgc::dex::dex().sp(b.sides[side].mons[i].species).id.to_string() == id).unwrap() as u8;
        let four = |side: usize, l: [&str; 4]| TeamChoice(l.map(|x| at(side, x)));
        let b = crate::preview::start(&b, [four(0, ["ninetalesalola", "raichu", "ceruledge", "kingambit"]), four(1, ["raichu", "basculegion", "sneasler", "sylveon"])], 1);
        let s = crate::player::judge(concat!(env!("CARGO_MANIFEST_DIR"), "/nets/metagross.bin")).see(&b, true);
        let g = |mv: &str, aim: &str, lead: &str| serde_json::json!({"l": ["basculegion", "raichu"], "b": ["ninetalesalola", lead], "a": [["basculegion", mv, aim, 0], ["raichu", "protect", "own", 0]]});
        let past = serde_json::json!([g("aquajet", "staraptor", "staraptor"), g("wavecrash", "ninetalesalola", "raichu"), g("wavecrash", "ninetalesalola", "raichu"), g("wavecrash", "ninetalesalola", "raichu")]);
        let (q, n) = opening(&b, 1, &past, &s.legal[1], &s.prior[1]).unwrap();
        assert!((q.iter().sum::<f32>() - 1.0).abs() < 1e-4 && (n - (1.0 + 0.93 + 0.8649 + 0.25 * 0.804357)).abs() < 1e-3, "{n}");
        let (c, top) = s.legal[1].iter().zip(&q).max_by(|a, b| a.1.total_cmp(b.1)).unwrap();
        assert!(*top > 0.9, "{top}");
        let text = b.choice_string(1, c);
        // Wave Crash at our first place (Ninetales), Raichu protecting
        let k = vgc::search::player::slot_keys(&b, 1, c);
        assert!(k.iter().flatten().any(|x| x == "move:wavecrash") && k.iter().flatten().any(|x| x == "move:protect") && c.slots.iter().any(|x| matches!(x, SlotChoice::Move { target: 1, .. })), "{text}");
        assert!(opening(&b, 1, &serde_json::json!([{"l": ["sneasler", "raichu"], "b": [], "a": []}]), &s.legal[1], &s.prior[1]).is_none());
    }
    #[test]
    fn past_and_own() {
        let opts = options(6);
        let (q, s) = past_plans(&opts, 4.0, &[([3, 0], 3.0), ([1, 2], 1.0)], &[3.0, 1.0, 1.0, 3.0, 4.0, 4.0]).unwrap();
        assert!((q.iter().sum::<f32>() - 1.0).abs() < 1e-5 && (s - 4.0 / 6.0).abs() < 1e-6);
        let lead = |a: u8, b: u8| -> f32 { (0..90).filter(|&i| leads_of(&opts[i]) == [a, b]).map(|i| q[i]).sum() };
        assert!((lead(0, 3) - 0.75).abs() < 1e-5 && (lead(1, 2) - 0.25).abs() < 1e-5 && lead(0, 1) == 0.0);
        // behind 0+3 the back they always brought is the likeliest
        let best = (0..90).filter(|&i| leads_of(&opts[i]) == [0, 3]).max_by(|&a, &b| q[a].total_cmp(&q[b])).unwrap();
        assert_eq!(back_of(&opts[best]), [4, 5]);
        assert!(past_plans(&opts, 0.0, &[], &[]).is_none());
        let games = vec![([0u8, 1u8], vec![0u8, 1, 2, 3], true), ([0, 1], vec![0, 1, 2, 3], true), ([4, 5], vec![4, 5, 2, 3], false), ([4, 5], vec![4, 5, 0, 1], false)];
        let b = own_bonus(&opts, &games, 2.0);
        let at = |l: [u8; 2], k: [u8; 2]| (0..90).find(|&i| leads_of(&opts[i]) == l && back_of(&opts[i]) == k).unwrap();
        assert!(b[at([0, 1], [2, 3])] > 0.2 && b[at([4, 5], [2, 3])] < -0.15);
        assert!(b[at([0, 1], [2, 3])] > b[at([0, 1], [2, 4])] && b[at([0, 1], [2, 4])] > 0.0);
        assert!(own_bonus(&opts, &[], 2.0).iter().all(|x| *x == 0.0));
        // one plan only, mostly lost: our average says nothing against it, what was expected does
        let games: Vec<_> = (0..20).map(|i| ([0u8, 1u8], vec![0u8, 1, 2, 3], i < 5)).collect();
        let i = at([0, 1], [2, 3]);
        assert!(own_bonus(&opts, &games, 2.0)[i].abs() < 0.03);
        let h: Vec<f32> = own_hope(&opts, &games, 2.0).iter().map(|(a, b)| a - 0.5 * b).collect();
        assert!(h[i] < -0.2 && h[at([0, 1], [2, 4])] < -0.2 && h[at([0, 4], [2, 3])] > h[i] && h[at([4, 5], [2, 3])] > -0.01);
    }
}
