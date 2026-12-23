//! What the other side will probably do. For each of its joint actions, a few things a player looks at (how the action does
//! against likely answers, against balanced play and at worst, and what kind of action it is) go through a small network
//! fitted on that player's recorded decisions (`tools/foresee.py`).
use crate::battle::*;
use crate::dex::*;
use crate::pilot::*;
use crate::search::{nash, Judge};

pub const F: usize = 32;
/// The game one turn ahead: both sides' joint actions with their rough scores, and side 0's chances
pub struct View { pub js: [Vec<(Joint, f32)>; 2], pub a: Vec<f32> }
pub fn view<J: Judge + ?Sized>(judge: &J, c: &Chart, b: &Battle, s: usize) -> View {
    let mut js: [Vec<(Joint, f32)>; 2] = [vec![], vec![]]; for k in 0..2 { joints(b, k, 14, &mut js[k]); js[k].sort_by(|x, y| y.1.total_cmp(&x.1)); } js[s].truncate(100);
    let ahead = |x: &Joint, y: &Joint| { let mut g = *b; g.dice = Dice::Fixed(0.5); g.play_turn([x[0], x[1], y[0], y[1]], &mut Bench(c)); if g.over() { if g.winner == 0 { 1.0 } else if g.winner == 1 { 0.0 } else { 0.5 } } else { judge.value(&g, c) } };
    let o = 1 - s;
    if js[o].len() > 30 {      // the answers worth a look: the best against the likeliest actions, by the value and the rough score
        let few: Vec<Joint> = js[s].iter().take(6).map(|x| x.0).collect(); let mut v: Vec<(f32, (Joint, f32))> = js[o].iter().map(|e| (few.iter().map(|f| if o == 0 { ahead(&e.0, f) } else { 1.0 - ahead(f, &e.0) }).sum::<f32>() / few.len() as f32 + 0.05 * e.1, *e)).collect();
        v.sort_by(|x, y| y.0.total_cmp(&x.0)); v.truncate(30); js[o] = v.into_iter().map(|x| x.1).collect();
    }
    let mut a = Vec::with_capacity(js[0].len() * js[1].len()); for x in &js[0] { for y in &js[1] { a.push(ahead(&x.0, &y.0)); } }
    View { js, a }
}
/// Every action of side `s` as the network sees it
pub fn features(b: &Battle, v: &View, s: usize) -> Vec<[f32; F]> {
    let (n, m) = (v.js[0].len(), v.js[1].len()); let (k, h) = if s == 0 { (n, m) } else { (m, n) }; let at = |y: usize, x: usize| if s == 0 { v.a[y * m + x] } else { 1.0 - v.a[x * m + y] };
    let (p, _) = nash(&v.a, n, m, 300); let o = &v.js[1 - s]; let top = o.iter().map(|x| x.1).fold(f32::MIN, f32::max);
    let soft = |t: f32| { let w: Vec<f32> = o.iter().map(|x| ((x.1 - top) * t).exp()).collect(); let z: f32 = w.iter().sum(); w.into_iter().map(|x| x / z).collect::<Vec<_>>() }; let (even, keen, sharp) = (soft(0.0), soft(1.5), soft(5.0));
    let q = |w: &[f32]| -> Vec<f32> { (0..k).map(|y| (0..h).map(|x| at(y, x) * w[x]).sum()).collect() }; let qs = [q(&p[1 - s]), q(&even), q(&keen), q(&sharp)]; let best = qs.each_ref().map(|q| q.iter().cloned().fold(f32::MIN, f32::max));
    let mut low: Vec<f32> = (0..k).map(|y| { let mut l: Vec<f32> = (0..h).map(|x| at(y, x)).collect(); l.sort_by(f32::total_cmp); l[..3.min(h)].iter().sum::<f32>() / 3.min(h) as f32 }).collect(); let bl = low.iter().cloned().fold(f32::MIN, f32::max); low.iter_mut().for_each(|x| *x -= bl);
    let rough = v.js[s].iter().map(|x| x.1).fold(f32::MIN, f32::max); let v0 = (0..k).map(|y| p[s][y] * qs[0][y]).sum::<f32>();
    (0..k).map(|y| { let mut f = [0.0f32; F]; let (j, r) = v.js[s][y]; for i in 0..4 { f[i] = 10.0 * (qs[i][y] - best[i]); f[4 + i] = (qs[i][y] >= best[i] - 1e-6) as u8 as f32; }
        f[8] = 10.0 * low[y]; f[9] = p[s][y]; f[10] = (p[s][y] + 1e-3).ln() / 3.0; f[11] = r - rough; f[12] = v0; f[13] = (k as f32).ln() / 4.0; f[14] = (b.turn == 1) as u8 as f32;
        let mut aim = [NONE; 2];
        for i in 0..2 { let u = s * 2 + i; match j[i] { Act::Switch(z) => { f[15] += 1.0; let w = &b.sides[s].mons[z as usize]; f[16] += w.hp as f32 / w.stats[0] as f32; f[17] += (b.m(u).v.acts == 0) as u8 as f32; }
            Act::Move { slot, target, .. } => { let mv = b.mv(u, slot); let hp = b.m(u).hp as f32 / b.m(u).stats[0] as f32;
                if mv.stall { f[18] += 1.0; f[19] += (b.m(u).v.stall > 1) as u8 as f32; f[20] += hp; } else if mv.cat == Cat::Status { f[21] += 1.0; if mv.status > 0 { f[22] += 1.0; } if matches!(mv.fx, Fx::Tailwind | Fx::TrickRoom) { f[23] += 1.0; } if matches!(mv.fx, Fx::FollowMe | Fx::RagePowder) { f[24] += 1.0; } }
                else { f[25] += 1.0; if matches!(mv.target, Target::Foes | Target::AllAdjacent) { f[26] += 1.0; } else { aim[i] = target; } if mv.prio > 0 { f[27] += 1.0; } if mv.fx == Fx::FakeOut { f[28] += 1.0; } if (target as usize) < 4 && b.up(target as usize) { let t = b.m(target as usize); f[29] += (b.expect(u, target as usize, mv, false) as f32 / t.hp as f32).min(1.0); } } }
            Act::Pass => {} } }
        f[30] = (aim[0] != NONE && aim[0] == aim[1]) as u8 as f32; f[31] = (b.sides[s].n as usize - b.sides[s].mons[..b.sides[s].n as usize].iter().filter(|m| m.hp == 0).count()) as f32 / 4.0; f }).collect()
}
pub const H: usize = 32;
/// Two hidden layers over one action's features and the average action's
pub struct Reader { mean: [f32; F], scale: [f32; F], w0: Vec<[f32; H]>, b0: [f32; H], w1: Vec<[f32; H]>, b1: [f32; H], w2: [f32; H] }
impl Reader {
    pub fn load(raw: &[u8]) -> Reader { let mut it = raw.chunks_exact(4).map(|c| f32::from_le_bytes([c[0], c[1], c[2], c[3]])); fn row<const N: usize>(it: &mut dyn Iterator<Item = f32>) -> [f32; N] { std::array::from_fn(|_| it.next().expect("file too short")) }
        let r = Reader { mean: row(&mut it), scale: row(&mut it), w0: (0..2 * F).map(|_| row(&mut it)).collect(), b0: row(&mut it), w1: (0..H).map(|_| row(&mut it)).collect(), b1: row(&mut it), w2: row(&mut it) }; assert!(it.next().is_none(), "file too long"); r }
    pub fn read(&self, f: &[[f32; F]]) -> Vec<f32> {
        let z: Vec<[f32; F]> = f.iter().map(|x| std::array::from_fn(|i| (x[i] - self.mean[i]) * self.scale[i])).collect(); let mid: [f32; F] = std::array::from_fn(|i| z.iter().map(|x| x[i]).sum::<f32>() / z.len() as f32);
        let l: Vec<f32> = z.iter().map(|x| { let mut h = self.b0; for i in 0..F { for k in 0..H { h[k] += x[i] * self.w0[i][k] + mid[i] * self.w0[F + i][k]; } } let mut g = self.b1; for i in 0..H { let v = h[i].max(0.0); if v > 0.0 { for k in 0..H { g[k] += v * self.w1[i][k]; } } } (0..H).map(|k| g[k].max(0.0) * self.w2[k]).sum() }).collect();
        let top = l.iter().cloned().fold(f32::MIN, f32::max); let e: Vec<f32> = l.iter().map(|x| (x - top).exp()).collect(); let t: f32 = e.iter().sum(); e.into_iter().map(|x| x / t).collect()
    }
}
/// The same action, whether or not it Mega Evolves on the way
pub fn alike(a: &Joint, b: &Joint) -> bool { (0..2).all(|i| match (a[i], b[i]) { (Act::Move { slot, target, .. }, Act::Move { slot: s, target: t, .. }) => slot == s && target == t, (x, y) => x == y }) }
/// An action of the other side, how likely the fitted player is to take it, and how likely some other sensible player is
pub type Guess = (Joint, f32, f32);
/// What `side` is expected to do here
pub fn expect<J: Judge + ?Sized>(r: &Reader, judge: &J, c: &Chart, b: &Battle, side: usize) -> Vec<Guess> {
    let v = view(judge, c, b, side); let f = features(b, &v, side); let p = r.read(&f); let e = sensible(&f); v.js[side].iter().zip(p.iter().zip(e)).map(|(j, (&p, e))| (j.0, p, e)).collect()
}
/// A player nobody has studied: part balanced play, part whatever does well against it, part anything
pub fn sensible(f: &[[f32; F]]) -> Vec<f32> { let w: Vec<f32> = f.iter().map(|x| (2.0 * x[0]).exp()).collect(); let t: f32 = w.iter().sum(); f.iter().zip(w).map(|(x, w)| 0.5 * x[9] + 0.35 * w / t + 0.15 / f.len() as f32).collect() }
/// How far to count on the predictions in this game. Each action seen moves the odds between the fitted player and any other;
/// they start at `start` and stay within reach, so a player who changes is noticed.
#[derive(Clone)] pub struct Watch { pub odds: f32, pub cap: f32, /// what was guessed last, in each world their sets could make
    last: Vec<Vec<Guess>> }
pub const REACH: f32 = 4.0;
impl Watch {
    /// `start`: the chance, before the first move, that this is the fitted player; `cap`: the trust in a player who surely is
    pub fn new(start: f32, cap: f32) -> Watch { let p = start.clamp(0.001, 0.999); Watch { odds: (p / (1.0 - p)).ln().clamp(-REACH, REACH), cap, last: vec![] } }
    pub fn trust(&self) -> f32 { self.cap / (1.0 + (-self.odds).exp()) }
    pub fn guess(&mut self, g: Vec<Guess>) { self.last = vec![g]; }
    pub fn guess_worlds(&mut self, g: Vec<Vec<Guess>>) { self.last = g; }
    /// What the other side did where `guess` was made
pub fn saw(&mut self, b: &Battle, side: usize, did: &Joint) { self.saw_if(|_, x| same(b, side, x, did)); }
    /// The same with only part of it seen: whether action `x` in world `z` fits
    pub fn saw_if(&mut self, fits: impl Fn(usize, &Joint) -> bool) { let (mut p, mut e) = (0.0, 0.0); for (z, l) in self.last.drain(..).enumerate() { for x in l { if fits(z, &x.0) { p += x.1; e += x.2; } } } if e > 0.0 { self.odds = (self.odds + (p.max(1e-3) / e).ln().clamp(-2.0, 2.0)).clamp(-REACH, REACH); } }
}
/// The same action, whatever target is named where it makes no difference
pub fn same(b: &Battle, side: usize, x: &Joint, did: &Joint) -> bool { (0..2).all(|i| match (x[i], did[i]) { (Act::Move { slot, target, .. }, Act::Move { slot: q, target: t, .. }) => slot == q && (target == t || b.mv(side * 2 + i, slot).target != Target::Normal), (x, y) => x == y }) }
