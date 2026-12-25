//! Team preview: which four to bring, and which two lead. Quick games with random picks fit what each Pokémon adds as a
//! lead and from the back in this matchup; plans are then drawn in proportion to how good they look.
use crate::battle::Mon;
use crate::pilot::*;
use crate::rng::Rng;

pub type Plan = [u8; 4];
/// Every way to bring four of `n`: two leads, two behind
pub fn plans(n: usize) -> Vec<Plan> {
    let mut v = vec![]; let n = n as u8;
    for a in 0..n { for b in a + 1..n { for c in 0..n { for d in c + 1..n { if c != a && c != b && d != a && d != b { v.push([a, b, c, d]); } } } } }
    v
}
/// Both sides' plans for one matchup, with cumulative chances
#[derive(Clone)] pub struct Matchup { pub cum: [Vec<f32>; 2], pub plans: Vec<Plan> }
impl Matchup {
    pub fn draw(&self, side: usize, r: &mut Rng) -> Plan { let x = r.f() as f32; let c = &self.cum[side]; self.plans[c.iter().position(|&v| x < v).unwrap_or(c.len() - 1)] }
    pub fn best(&self, side: usize) -> Plan { let c = &self.cum[side]; let mut b = 0; let mut bp = 0.0; for i in 0..c.len() { let p = c[i] - if i > 0 { c[i - 1] } else { 0.0 }; if p > bp { bp = p; b = i; } } self.plans[b] }
}
pub fn pick(t: &[Mon], p: &Plan) -> [Mon; 4] { p.map(|i| t[i as usize]) }

pub fn scout(a: &[Mon], b: &[Mon], games: usize, seed: u64) -> Matchup {
    let ps = plans(6); let mut r = Rng::new(seed);
    // y = side 0's (lead + back values) - side 1's; ridge by coordinate descent
    let mut rows: Vec<([usize; 8], f32)> = Vec::with_capacity(games);
    for g in 0..games {
        let (x, y) = (ps[r.below(ps.len())], ps[r.below(ps.len())]);
        let v = play(&pick(a, &x), &pick(b, &y), seed ^ (g as u64) << 24, [&WEIGHTS, &WEIGHTS], [FAST, FAST]);
        let k = |s: usize, p: &Plan, i: usize| s * 12 + p[i] as usize + if i < 2 { 0 } else { 6 };
        rows.push(([k(0, &x, 0), k(0, &x, 1), k(0, &x, 2), k(0, &x, 3), k(1, &y, 0), k(1, &y, 1), k(1, &y, 2), k(1, &y, 3)], v));
    }
    let mean = rows.iter().map(|r| r.1).sum::<f32>() / games as f32;
    let mut w = [0.0f32; 24]; let mut res: Vec<f32> = rows.iter().map(|r| r.1 - mean).collect();
    for _ in 0..15 { for k in 0..24 { let sg = if k < 12 { 1.0 } else { -1.0 }; let (mut n, mut s) = (0.0f32, 0.0f32);
        for (row, e) in rows.iter().zip(&res) { if row.0.contains(&k) { n += 1.0; s += sg * e + w[k]; } }
        // about what one Pokémon's choice is worth, against the noise of a game
        let new = s / (n + 12.0); let d = new - w[k]; w[k] = new; for (row, e) in rows.iter().zip(res.iter_mut()) { if row.0.contains(&k) { *e -= sg * d; } } } }
    let cum = [0, 1].map(|s| {
        let v: Vec<f32> = ps.iter().map(|p| (0..4).map(|i| w[s * 12 + p[i] as usize + if i < 2 { 0 } else { 6 }]).sum()).collect();
        let top = v.iter().cloned().fold(f32::MIN, f32::max); let e: Vec<f32> = v.iter().map(|x| ((x - top) / 0.05).exp()).collect(); let z: f32 = e.iter().sum();
        let mut c = 0.0; e.iter().map(|x| { c += x / z; c }).collect()
    });
    Matchup { cum, plans: ps }
}
/// Who may be in the back: the pairs that go with the plans `all` once the leads and everyone shown (places in the team) are known.
/// `open` is the share left to pairs nobody expects
pub fn backs(all: &[(Plan, f32)], leads: Option<[u8; 2]>, shown: &[u8], open: f32) -> Vec<(Vec<u8>, f32)> {
    let mut out: Vec<(Vec<u8>, f32)> = vec![];
    for (p, w) in all { if !shown.iter().all(|i| p.contains(i)) { continue; } if let Some(l) = leads { if !(l.contains(&p[0]) && l.contains(&p[1])) { continue; } }
        let mut b: Vec<u8> = p.iter().copied().filter(|i| !shown.contains(i)).collect(); b.sort(); match out.iter_mut().find(|x| x.0 == b) { Some(x) => x.1 += w, None => out.push((b, *w)) } }
    let (n, t) = (out.len() as f32, out.iter().map(|x| x.1).sum::<f32>()); for x in &mut out { x.1 = if t > 1e-9 { (1.0 - open) * x.1 / t + open / n } else { 1.0 / n }; } out
}
