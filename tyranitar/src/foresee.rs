//! What the other side will probably do. For each of its joint actions, a few things a player looks at (how the action does
//! against likely answers, against balanced play and at worst, and what kind of action it is) go through a small network
//! fitted on that player's recorded decisions (`tools/foresee.py`).
use crate::battle::*;
use crate::dex::*;
use crate::pilot::*;
use crate::search::{nash, Judge};

/// what is known of an action: `F` numbers, then its two moves (0 for none, else the move's place in the dex + 1)
pub const F: usize = 48;
pub type Row = [f32; F + 2];
/// The game one turn ahead: both sides' joint actions with their rough scores, and side 0's chances
pub struct View { pub js: [Vec<(Joint, f32)>; 2], pub a: Vec<f32> }
pub fn view<J: Judge + ?Sized>(judge: &J, c: &Chart, b: &Battle, s: usize) -> View {
    let mut js: [Vec<(Joint, f32)>; 2] = [vec![], vec![]]; for k in 0..2 { joints(b, k, 14, &mut js[k]); js[k].sort_by(|x, y| y.1.total_cmp(&x.1)); } js[s].truncate(100);
    let ahead = |x: &Joint, y: &Joint| { let mut g = *b; g.dice = Dice::Fixed(0.5); g.play_turn([x[0], x[1], y[0], y[1]], &mut Bench(c)); if g.over() { if g.winner == 0 { 1.0 } else if g.winner == 1 { 0.0 } else { 0.5 } } else { judge.quick(&g, c) } };
    let o = 1 - s;
    if js[o].len() > 30 {      // the answers worth a look: the best against the likeliest actions, by the value and the rough score
        let few: Vec<Joint> = js[s].iter().take(6).map(|x| x.0).collect(); let mut v: Vec<(f32, (Joint, f32))> = js[o].iter().map(|e| (few.iter().map(|f| if o == 0 { ahead(&e.0, f) } else { 1.0 - ahead(f, &e.0) }).sum::<f32>() / few.len() as f32 + 0.05 * e.1, *e)).collect();
        v.sort_by(|x, y| y.0.total_cmp(&x.0)); v.truncate(30); js[o] = v.into_iter().map(|x| x.1).collect();
    }
    let mut a = Vec::with_capacity(js[0].len() * js[1].len()); for x in &js[0] { for y in &js[1] { a.push(ahead(&x.0, &y.0)); } }
    View { js, a }
}
/// Every action of side `s` as the network sees it
pub fn features(b: &Battle, c: &Chart, v: &View, s: usize) -> Vec<Row> {
    let (n, m) = (v.js[0].len(), v.js[1].len()); let (k, h) = if s == 0 { (n, m) } else { (m, n) }; let at = |y: usize, x: usize| if s == 0 { v.a[y * m + x] } else { 1.0 - v.a[x * m + y] };
    let (p, _) = nash(&v.a, n, m, 300); let o = &v.js[1 - s]; let top = o.iter().map(|x| x.1).fold(f32::MIN, f32::max);
    let soft = |t: f32| { let w: Vec<f32> = o.iter().map(|x| ((x.1 - top) * t).exp()).collect(); let z: f32 = w.iter().sum(); w.into_iter().map(|x| x / z).collect::<Vec<_>>() }; let (even, keen, sharp) = (soft(0.0), soft(1.5), soft(5.0));
    let q = |w: &[f32]| -> Vec<f32> { (0..k).map(|y| (0..h).map(|x| at(y, x) * w[x]).sum()).collect() }; let qs = [q(&p[1 - s]), q(&even), q(&keen), q(&sharp)]; let best = qs.each_ref().map(|q| q.iter().cloned().fold(f32::MIN, f32::max));
    let mut low: Vec<f32> = (0..k).map(|y| { let mut l: Vec<f32> = (0..h).map(|x| at(y, x)).collect(); l.sort_by(f32::total_cmp); l[..3.min(h)].iter().sum::<f32>() / 3.min(h) as f32 }).collect(); let bl = low.iter().cloned().fold(f32::MIN, f32::max); low.iter_mut().for_each(|x| *x -= bl);
    let rough = v.js[s].iter().map(|x| x.1).fold(f32::MIN, f32::max); let v0 = (0..k).map(|y| p[s][y] * qs[0][y]).sum::<f32>();
    (0..k).map(|y| { let mut f = [0.0f32; F + 2]; let (j, r) = v.js[s][y]; for i in 0..4 { f[i] = 10.0 * (qs[i][y] - best[i]); f[4 + i] = (qs[i][y] >= best[i] - 1e-6) as u8 as f32; }
        f[8] = 10.0 * low[y]; f[9] = p[s][y]; f[10] = (p[s][y] + 1e-3).ln() / 3.0; f[11] = r - rough; f[12] = v0; f[13] = (k as f32).ln() / 4.0; f[14] = (b.turn == 1) as u8 as f32;
        let mut aim = [NONE; 2]; let few = b.bench(s).next().is_none() || b.bench(1 - s).next().is_none();
        // the largest share of its HP that anyone across could take from the Pokémon in place `i` of the team
        let under = |i: usize| (0..2).map(|k| (1 - s) * 2 + k).filter(|&p| b.up(p)).map(|p| c.best[1 - s][b.sides[1 - s].act[p & 1] as usize][i]).fold(0.0f32, f32::max).min(1.5);
        for i in 0..2 { let u = s * 2 + i; match j[i] { Act::Switch(z) => { if b.up(u) { f[34] += under(b.sides[s].act[i] as usize); } f[35] += under(z as usize); f[15] += 1.0; let w = &b.sides[s].mons[z as usize]; f[16] += w.hp as f32 / w.stats[0] as f32; f[17] += (b.m(u).v.acts == 0) as u8 as f32; }
            Act::Move { slot, target, .. } => { let v = &b.m(u).v; if slot < 4 { f[F + i] = b.m(u).moves[slot as usize] as f32 + 1.0; } let danger = under(b.sides[s].act[i] as usize); if slot == v.last && v.acts > 0 { f[32] += 1.0; f[33] += v.failed as u8 as f32; } let mv = b.mv(u, slot); let hp = b.m(u).hp as f32 / b.m(u).stats[0] as f32;
                if mv.stall { f[36] += danger; f[37] += (v.acts == 0) as u8 as f32; f[38] += (b.turn == 1) as u8 as f32; f[39] += few as u8 as f32; f[18] += 1.0; f[19] += (b.m(u).v.stall > 1) as u8 as f32; f[20] += hp; } else if mv.cat == Cat::Status { f[40] += danger; f[41] += mv.boosts.is_some() as u8 as f32 * (mv.target == Target::SelfT) as u8 as f32; f[42] += (mv.target == Target::Normal) as u8 as f32; f[21] += 1.0; if mv.status > 0 { f[22] += 1.0; } if matches!(mv.fx, Fx::Tailwind | Fx::TrickRoom) { f[23] += 1.0; } if matches!(mv.fx, Fx::FollowMe | Fx::RagePowder) { f[24] += 1.0; } }
                else { f[43] += danger; f[25] += 1.0; if matches!(mv.target, Target::Foes | Target::AllAdjacent) { f[26] += 1.0; } else { aim[i] = target; } if mv.prio > 0 { f[27] += 1.0; } if mv.fx == Fx::FakeOut { f[28] += 1.0; } if (target as usize) < 4 && b.up(target as usize) { let t = b.m(target as usize); f[44] += t.hp as f32 / t.stats[0] as f32; f[45] += b.can_mega(target as usize) as u8 as f32; f[46] += (mv.prio > 0 || (b.speed(u) > b.speed(target as usize)) != (b.tr > 0)) as u8 as f32; f[47] += (b.expect(u, target as usize, mv, false) >= t.hp as u32) as u8 as f32; f[29] += (b.expect(u, target as usize, mv, false) as f32 / t.hp as f32).min(1.0); } } }
            Act::Pass => {} } }
        f[30] = (aim[0] != NONE && aim[0] == aim[1]) as u8 as f32; f[31] = (b.sides[s].n as usize - b.sides[s].mons[..b.sides[s].n as usize].iter().filter(|m| m.hp == 0).count()) as f32 / 4.0; f }).collect()
}
/// hidden units, and numbers learned for each move
pub const H: usize = 48; pub const E: usize = 8;
/// Two hidden layers over one action's features, the average action's and what is learned of its moves
pub struct Reader { mean: [f32; F], scale: [f32; F], w0: Vec<[f32; H]>, b0: [f32; H], w1: Vec<[f32; H]>, b1: [f32; H], w2: [f32; H], moves: Vec<[f32; E + 1]> }
impl Reader {
    pub fn load(raw: &[u8]) -> Reader { let mut it = raw.chunks_exact(4).map(|c| f32::from_le_bytes([c[0], c[1], c[2], c[3]])); fn row<const N: usize>(it: &mut dyn Iterator<Item = f32>) -> [f32; N] { std::array::from_fn(|_| it.next().expect("file too short")) }
        let mut r = Reader { mean: row(&mut it), scale: row(&mut it), w0: (0..2 * F + E).map(|_| row(&mut it)).collect(), b0: row(&mut it), w1: (0..H).map(|_| row(&mut it)).collect(), b1: row(&mut it), w2: row(&mut it), moves: (0..dex().moves.len() + 1).map(|_| row(&mut it)).collect() }; // what never changed in the games it learned from says nothing
        for i in 0..F { if r.scale[i] >= 99.0 { r.scale[i] = 0.0; } } assert!(it.next().is_none(), "file too long: fitted with another list of moves?"); r }
    pub fn read(&self, f: &[Row]) -> Vec<f32> {
        let z: Vec<[f32; F]> = f.iter().map(|x| std::array::from_fn(|i| (x[i] - self.mean[i]) * self.scale[i])).collect(); let mid: [f32; F] = std::array::from_fn(|i| z.iter().map(|x| x[i]).sum::<f32>() / z.len() as f32);
        let mut base = self.b0; for i in 0..F { for k in 0..H { base[k] += mid[i] * self.w0[F + i][k]; } }
        let l: Vec<f32> = z.iter().zip(f).map(|(x, r)| { let mut h = base; for i in 0..F { for k in 0..H { h[k] += x[i] * self.w0[i][k]; } } let mut own = 0.0;
            for m in &r[F..] { if *m > 0.0 { let m = &self.moves[*m as usize]; own += m[E]; for i in 0..E { for k in 0..H { h[k] += m[i] * self.w0[2 * F + i][k]; } } } }
            let mut g = self.b1; for i in 0..H { let v = h[i].max(0.0); if v > 0.0 { for k in 0..H { g[k] += v * self.w1[i][k]; } } } own + (0..H).map(|k| g[k].max(0.0) * self.w2[k]).sum::<f32>() }).collect();
        let top = l.iter().cloned().fold(f32::MIN, f32::max); let e: Vec<f32> = l.iter().map(|x| (x - top).exp()).collect(); let t: f32 = e.iter().sum(); e.into_iter().map(|x| x / t).collect()
    }
}
/// The same action, whether or not it Mega Evolves on the way
pub fn alike(a: &Joint, b: &Joint) -> bool { (0..2).all(|i| match (a[i], b[i]) { (Act::Move { slot, target, .. }, Act::Move { slot: s, target: t, .. }) => slot == s && target == t, (x, y) => x == y }) }
/// An action of the other side: how likely each of the fitted players is to take it, then some other sensible player
pub const KINDS: usize = 5;
pub type Guess = (Joint, [f32; KINDS]);
/// What `side` might do here, by each kind of player
pub fn expect<J: Judge + ?Sized>(r: &[Reader], judge: &J, c: &Chart, b: &Battle, side: usize) -> Vec<Guess> {
    let v = view(judge, c, b, side); let f = features(b, c, &v, side); let mut out: Vec<Guess> = v.js[side].iter().zip(sensible(&f)).map(|(j, e)| { let mut q = [0.0; KINDS]; q[KINDS - 1] = e; (j.0, q) }).collect();
    for (k, r) in r.iter().enumerate() { for (o, p) in out.iter_mut().zip(r.read(&f)) { o.1[k] = p; } } out
}
/// A player nobody has studied: part balanced play, part whatever does well against it, part anything
pub fn sensible(f: &[Row]) -> Vec<f32> { let w: Vec<f32> = f.iter().map(|x| (2.0 * x[0]).exp()).collect(); let t: f32 = w.iter().sum(); f.iter().zip(w).map(|(x, w)| 0.5 * x[9] + 0.35 * w / t + 0.15 / f.len() as f32).collect() }
/// Who the other side is, as far as this game shows. Each action seen moves the odds between the fitted players and a stranger;
/// all stay within reach, so a player who changes is noticed.
#[derive(Clone)] pub struct Watch { /// each kind's chance, the stranger's last
    pub odds: [f32; KINDS], pub cap: f32, /// what was guessed last, in each world their sets could make
    last: Vec<Vec<Guess>> }
pub const LEAST: f32 = 0.018;
impl Watch {
    /// `start`: the kinds' chances before the first move; `cap`: how far to count on a prediction when it is surely one of them
    pub fn new(start: [f32; KINDS], cap: f32) -> Watch { let mut w = Watch { odds: start, cap, last: vec![] }; w.level(); w }
    /// Only the first kind or a stranger
    pub fn one(p: f32, cap: f32) -> Watch { let mut s = [0.0; KINDS]; s[0] = p; s[KINDS - 1] = 1.0 - p; Watch::new(s, cap) }
    /// Chances again, none of those we began with below the least (a kind that began with none stays out)
    fn level(&mut self) { for _ in 0..2 { let t: f32 = self.odds.iter().sum(); for x in &mut self.odds { if *x > 0.0 { *x = (*x / t).max(LEAST); } } } let t: f32 = self.odds.iter().sum(); self.odds.iter_mut().for_each(|x| *x /= t); }
    /// Whom this player seems to be, as the one number the harness keeps between games: 0.1 for each kind before it, then its chance; 0.5 if it is nobody we know.
    /// Earlier versions kept `trust` there, which is hardly ever below 0.4
    pub fn sign(&self) -> f32 { let k = (0..KINDS).max_by(|&a, &b| self.odds[a].total_cmp(&self.odds[b])).unwrap(); if k == KINDS - 1 { 0.5 } else { 0.1 * (k as f32 + self.odds[k].min(0.98)) } }
    /// Begins a game with what the last one said, for the most part. The harness hands `sign` back as 0.8 x + 0.16
    pub fn recall(&mut self, kept: f32) { let x = (kept - 0.16) / 0.08; if !(0.0..(KINDS - 1) as f32).contains(&x) || self.odds[x as usize] <= 0.0 { return; } let w = 0.8 * x.fract(); for (k, o) in self.odds.iter_mut().enumerate() { *o = (1.0 - w) * *o + if k == x as usize { w } else { 0.0 }; } }
    pub fn trust(&self) -> f32 { self.cap * (1.0 - self.odds[KINDS - 1]) }
    /// What to expect given `g`: the fitted players' predictions, each by its chance
    pub fn mix(&self, g: &[Guess]) -> Vec<(Joint, f32)> { let t = (1.0 - self.odds[KINDS - 1]).max(1e-6); g.iter().map(|(j, q)| (*j, (0..KINDS - 1).map(|k| self.odds[k] * q[k]).sum::<f32>() / t)).collect() }
    pub fn guess(&mut self, g: Vec<Guess>) { self.last = vec![g]; }
    pub fn guess_worlds(&mut self, g: Vec<Vec<Guess>>) { self.last = g; }
    /// What the other side did where `guess` was made
    pub fn saw(&mut self, b: &Battle, side: usize, did: &Joint) { self.saw_if(|_, x| same(b, side, x, did)); }
    /// The same with only part of it seen: whether action `x` in world `z` fits
    pub fn saw_if(&mut self, fits: impl Fn(usize, &Joint) -> bool) {
        let mut p = [0.0f32; KINDS]; for (z, l) in self.last.drain(..).enumerate() { for x in l { if fits(z, &x.0) { for k in 0..KINDS { p[k] += x.1[k]; } } } }
        let e = p[KINDS - 1]; if e > 0.0 { for k in 0..KINDS { self.odds[k] *= (p[k].max(1e-3) / e).clamp(0.135, 7.39); } self.level(); }
    }
}
/// The same action, whatever target is named where it makes no difference
pub fn same(b: &Battle, side: usize, x: &Joint, did: &Joint) -> bool { (0..2).all(|i| match (x[i], did[i]) { (Act::Move { slot, target, .. }, Act::Move { slot: q, target: t, .. }) => slot == q && (target == t || b.mv(side * 2 + i, slot).target != Target::Normal), (x, y) => x == y }) }
