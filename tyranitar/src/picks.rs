//! What the other side will probably bring. Each way to bring four gets a score from how the plan does in our own table of the matchup,
//! what each Pokémon can do in it, and what players do with that species and item, alone and in pairs. Fitted by `tools/picks.py`
//! on what the regulars of our ladder (nearly all of them bots), and Dragonite, brought in our ladder games.
use crate::battle::*;
use crate::bring::Plan;
use crate::dex::*;
use crate::pilot::pair;
use crate::search::nash;

/// numbers for a plan, and for a Pokémon
pub const P: usize = 14; pub const Q: usize = 32;
/// One side's choice at team preview as the network sees it
pub struct Sheet { pub plans: Vec<[f32; P]>, pub mons: Vec<[f32; Q]>, /// species and item of its team, then of the other
    pub ids: [Vec<(u16, u16)>; 2] }
/// `a[x * m + y]`: chances of the side across, whose plans are the rows, against `theirs[y]` of the team in question
pub fn sheet(a: &[f32], theirs: &[Plan], team: &[Mon], across: &[Mon]) -> Sheet {
    let m = theirs.len(); let n = a.len() / m; let (p, _) = nash(a, n, m, 200);
    let even: Vec<f32> = (0..n).map(|x| a[x * m..x * m + m].iter().sum::<f32>() / m as f32).collect(); let top = even.iter().cloned().fold(f32::MIN, f32::max); let w: Vec<f32> = even.iter().map(|x| ((x - top) / 0.03).exp()).collect(); let z: f32 = w.iter().sum();
    let against = |w: &dyn Fn(usize) -> f32| -> Vec<f32> { let mut v = vec![0.0; m]; for x in 0..n { let k = w(x); if k > 0.0 { for y in 0..m { v[y] += k * (1.0 - a[x * m + y]); } } } v };
    let vs = [against(&|x| p[0][x]), against(&|_| 1.0 / n as f32), against(&|x| w[x] / z)]; let mut low: Vec<f32> = (0..m).map(|y| { let mut l: Vec<f32> = (0..n).map(|x| 1.0 - a[x * m + y]).collect(); l.sort_by(f32::total_cmp); l[..5.min(n)].iter().sum::<f32>() / 5.min(n) as f32 }).collect();
    let best = |v: &[f32]| v.iter().cloned().fold(f32::MIN, f32::max); let tops = vs.each_ref().map(|v| best(v)); let bl = best(&low); low.iter_mut().for_each(|x| *x -= bl);
    // how the lead pair does on average over what follows, and the two behind over who leads
    let part = |k: usize, v: &[f32]| -> Vec<f32> { let l: Vec<f32> = theirs.iter().map(|t| { let (mut s, mut c) = (0.0, 0.0); for (u, x) in theirs.iter().zip(v) { if u[k] == t[k] && u[k + 1] == t[k + 1] { s += x; c += 1.0; } } s / c }).collect(); let b = best(&l); l.into_iter().map(|x| x - b).collect() };
    let (lead, lead2, back) = (part(0, &vs[1]), part(0, &vs[2]), part(2, &vs[1])); let share = |y: usize| theirs.iter().zip(&p[1]).filter(|(u, _)| u[..2] == theirs[y][..2]).map(|x| x.1).sum::<f32>(); let d = dex();
    let mega = |t: &Plan, i: usize| team[t[i] as usize].mega != u16::MAX && team[t[i] as usize].item == It::Stone;
    let plans = (0..m).map(|y| { let t = &theirs[y]; let mut f = [0.0; P]; for i in 0..3 { f[i] = 10.0 * (vs[i][y] - tops[i]); } f[3] = 10.0 * low[y]; f[4] = p[1][y]; f[5] = (p[1][y] + 1e-3).ln() / 3.0; f[6] = 10.0 * lead[y]; f[7] = 10.0 * lead2[y]; f[8] = 10.0 * back[y]; f[9] = share(y); f[10] = (share(y) + 1e-2).ln() / 3.0;
        let k = (0..4).filter(|&i| mega(t, i)).count(); f[11] = (k == 0) as u8 as f32; f[12] = (k > 1) as u8 as f32; f[13] = (0..2).any(|i| mega(t, i)) as u8 as f32; f }).collect();
    let mons = team.iter().enumerate().map(|(i, u)| { let mut f = [0.0; Q]; let k = across.len() as f32; let (mut o, mut b) = (vec![], vec![]); for v in across { let [x, y] = pair(u, v); o.push(x.0.min(1.5)); b.push(y.0.min(1.5)); f[4] += (u.stats[5] > v.stats[5]) as u8 as f32 / k; }
        f[0] = o.iter().sum::<f32>() / k; f[1] = best(&o); f[2] = b.iter().sum::<f32>() / k; f[3] = best(&b); f[5] = u.stats[5] as f32 / 100.0; f[6] = u.stats[0] as f32 / 100.0; f[7] = (u.item == It::Stone) as u8 as f32; f[8] = o.iter().zip(&b).filter(|(x, y)| x > y).count() as f32 / k;
        for &q in &u.moves[..u.nm as usize] { let q = &d.moves[q as usize]; let mut on = |k: usize, x: bool| if x { f[k] = 1.0 }; on(9, q.fx == Fx::FakeOut); on(10, matches!(q.fx, Fx::FollowMe | Fx::RagePowder)); on(11, q.fx == Fx::Tailwind); on(12, q.fx == Fx::TrickRoom); on(13, q.stall); on(14, q.cat != Cat::Status && q.prio > 0 && q.fx != Fx::FakeOut); on(15, matches!(q.target, Target::Foes | Target::AllAdjacent) && q.cat != Cat::Status); on(16, q.cat == Cat::Status && q.boosts.is_some() && q.target == Target::SelfT); if q.cat == Cat::Status { f[17] += 0.25; } }
        let ab = |m: &Mon| match m.base_ab { Ab::Intimidate => 18, Ab::Drizzle | Ab::Drought | Ab::SandStream | Ab::SnowWarning => 19, _ => 0 }; if ab(u) > 0 { f[ab(u)] = 1.0; }
        let mine = team.iter().map(|x| x.stats[5]).filter(|&s| s > u.stats[5]).count() as f32; f[20] = mine / 5.0; f[21] = across.iter().any(|v| v.moves[..v.nm as usize].iter().any(|&q| d.moves[q as usize].fx == Fx::TrickRoom)) as u8 as f32; f[22] = f[21] * f[4];
        if i < 6 { f[24 + i] = 1.0; } f }).collect();
    Sheet { plans, mons, ids: [team, across].map(|t| t.iter().map(|m| (m.sp, m.item_ix)).collect()) }
}

/// Earlier games against the same player with the same team
#[derive(Clone, Debug, Default)]
pub struct Past { /// how much they weigh together, how often each pair led and each Pokémon came, by its place in their team
    pub n: f32, pub leads: Vec<([u8; 2], f32)>, pub brought: Vec<f32>, /// our leads with the team we have now, and whether we won
    pub ours: Vec<([u8; 2], bool)> }
impl Past {
    /// From what the first engine's harness sends at team preview with `mem=` and `own`: `oppPreview` and `ownResults`
    pub fn read(state: &serde_json::Value) -> Past {
        let two = |x: &serde_json::Value| -> Option<[u8; 2]> { let f = |i: usize| x.get(i)?.as_u64().filter(|&k| k < 6).map(|k| k as u8); Some([f(0)?, f(1)?]) };
        let h = &state["oppPreview"]; let list = |x: &serde_json::Value| x.as_array().cloned().unwrap_or_default();
        Past { n: h["n"].as_f64().unwrap_or(0.0) as f32, leads: list(&h["leads"]).iter().filter_map(|x| Some((two(x)?, x.get(2)?.as_f64()? as f32))).collect(), brought: list(&h["brought"]).iter().map(|x| x.as_f64().unwrap_or(0.0) as f32).collect(),
            ours: list(&state["ownResults"]["games"]).iter().filter_map(|x| Some((two(x.get(0)?)?, x.get(2)?.as_f64()? > 0.5))).collect() }
    }
    /// Moves a prediction towards what they brought before: the pair by how often it led, the two behind by the prediction and how often
    /// each came. The prediction weighs as much as 12 games. Fitted on 1,161 ladder games against teams met before, where the surprise
    /// fell from 3.26 to about 2.86
    pub fn recall(&self, held: &mut [f32], plans: &[Plan]) {
        let t: f32 = held.iter().sum(); let c: f32 = self.leads.iter().map(|x| x.1).sum(); if t <= 0.0 || c <= 0.0 || self.n <= 0.0 || self.brought.len() != 6 { return; } const K: f32 = 12.0; let n = self.n.max(c);
        let odds: Vec<f32> = self.brought.iter().map(|b| { let r = (b + 0.47) / (n + 1.0); (r / (1.0 - r).max(0.05)).sqrt() }).collect(); let same = |p: &Plan, l: &[u8; 2]| p[..2].contains(&l[0]) && p[..2].contains(&l[1]);
        let mut seen = vec![0.0; held.len()]; for (l, w) in &self.leads { let q: Vec<f32> = plans.iter().zip(held.iter()).map(|(p, h)| if same(p, l) { (h + 1e-6) * odds[p[2] as usize] * odds[p[3] as usize] } else { 0.0 }).collect(); let z: f32 = q.iter().sum(); if z > 0.0 { for (s, q) in seen.iter_mut().zip(&q) { *s += w / c * q / z; } } }
        for (h, s) in held.iter_mut().zip(&seen) { *h = (K * *h + n * t * s) / (K + n); }
    }
    /// What our plans are worth beyond the table, from how the same leads did against them: the mean of our results less what we win on
    /// the whole, shrunk by 20 games. Over 7,915 ladder games against teams met before, this foretold results with a slope of 1.2 (95% 0.9 to 1.5)
    pub fn worth(&self, plans: &[Plan]) -> Vec<f32> {
        let (n, w) = (self.ours.len() as f32, self.ours.iter().filter(|x| x.1).count() as f32); let m = (w + 5.0) / (n + 10.0);
        plans.iter().map(|p| { let l: Vec<f32> = self.ours.iter().filter(|x| p[..2].contains(&x.0[0]) && p[..2].contains(&x.0[1])).map(|x| x.1 as u8 as f32 - m).collect(); l.iter().sum::<f32>() / (l.len() as f32 + 20.0) }).collect()
    }
}

/// numbers learned of a species and an item, units for a Pokémon, numbers for a pair, units for a plan
const SP: usize = 16; const IT: usize = 8; const T: usize = 32; const K: usize = 8; const U: usize = 16; const IN: usize = 3 * SP + IT + Q;
/// A Pokémon's units see what is learned of it, its team and the other team, and what it can do in the matchup; a plan adds up its leads,
/// the two behind, how the pairs go together, and its own numbers
pub struct Reader { pm: [f32; P], ps: [f32; P], qm: [f32; Q], qs: [f32; Q], sp: Vec<[f32; SP + 2]>, it: Vec<[f32; IT + 2]>, a: Vec<[f32; T]>, a0: [f32; T], b: Vec<[f32; 2]>, lead: Vec<[f32; K]>, all: Vec<[f32; K]>, sl: [f32; K], sa: [f32; K], p1: Vec<[f32; U]>, p10: [f32; U], p2: [f32; U], p3: [f32; P] }
impl Reader {
    pub fn load(raw: &[u8]) -> Reader { let mut it = raw.chunks_exact(4).map(|c| f32::from_le_bytes([c[0], c[1], c[2], c[3]])); fn row<const N: usize>(it: &mut dyn Iterator<Item = f32>) -> [f32; N] { std::array::from_fn(|_| it.next().expect("file too short")) } fn rows<const N: usize>(it: &mut dyn Iterator<Item = f32>, n: usize) -> Vec<[f32; N]> { (0..n).map(|_| row(it)).collect() } let i = &mut it; let d = dex();
        let r = Reader { pm: row(i), ps: row(i), qm: row(i), qs: row(i), sp: rows(i, d.species.len() + 1), it: rows(i, d.items.len() + 1), a: rows(i, IN), a0: row(i), b: rows(i, T), lead: rows(i, T), all: rows(i, T), sl: row(i), sa: row(i), p1: rows(i, P), p10: row(i), p2: row(i), p3: row(i) }; assert!(it.next().is_none(), "file too long: fitted with another dex?"); r }
    /// The chance of each plan
    pub fn read(&self, s: &Sheet, plans: &[Plan]) -> Vec<f32> {
        let of = |x: &(u16, u16)| &self.sp[x.0 as usize + 1]; let mean = |t: &[(u16, u16)]| -> [f32; SP] { std::array::from_fn(|k| t.iter().map(|x| of(x)[k]).sum::<f32>() / t.len() as f32) }; let (own, foe) = (mean(&s.ids[0]), mean(&s.ids[1]));
        let each: Vec<([f32; 2], [f32; K], [f32; K])> = s.ids[0].iter().zip(&s.mons).map(|(x, m)| { let (e, f) = (of(x), &self.it[x.1.wrapping_add(1) as usize]); let mut h = self.a0; let mut add = |i: usize, v: f32| for t in 0..T { h[t] += v * self.a[i][t]; };
            for k in 0..SP { add(k, e[k]); add(SP + k, own[k]); add(2 * SP + k, foe[k]); } for k in 0..IT { add(3 * SP + k, f[k]); } for k in 0..Q { add(3 * SP + IT + k, (m[k] - self.qm[k]) * self.qs[k]); }
            let mut o = ([e[SP] + f[IT], e[SP + 1] + f[IT + 1]], [0.0; K], [0.0; K]); for t in 0..T { let v = h[t].max(0.0); if v > 0.0 { for k in 0..2 { o.0[k] += v * self.b[t][k]; } for k in 0..K { o.1[k] += v * self.lead[t][k]; o.2[k] += v * self.all[t][k]; } } } o }).collect();
        let l: Vec<f32> = plans.iter().zip(&s.plans).map(|(p, f)| { let q = p.map(|i| &each[i as usize]); let mut x = q[0].0[0] + q[1].0[0] + q[2].0[1] + q[3].0[1];
            for k in 0..K { x += q[0].1[k] * q[1].1[k] * self.sl[k]; let t: f32 = q.iter().map(|q| q.2[k]).sum(); let u: f32 = q.iter().map(|q| q.2[k] * q.2[k]).sum(); x += (t * t - u) * self.sa[k] / 2.0; }
            let mut h = self.p10; for i in 0..P { let z = (f[i] - self.pm[i]) * self.ps[i]; x += z * self.p3[i]; for k in 0..U { h[k] += z * self.p1[i][k]; } } x + (0..U).map(|k| h[k].max(0.0) * self.p2[k]).sum::<f32>() }).collect();
        let top = l.iter().cloned().fold(f32::MIN, f32::max); let e: Vec<f32> = l.iter().map(|x| (x - top).exp()).collect(); let t: f32 = e.iter().sum(); e.into_iter().map(|x| x / t).collect()
    }
}
