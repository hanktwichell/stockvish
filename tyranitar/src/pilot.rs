//! The players. Each turn a pilot lists its joint actions, plays each promising pair of them one turn ahead in the
//! simulator, scores the results with a linear evaluation fitted on self-play, and mixes over the resulting matrix game.
//! Both pilots see the whole board. A spread is judged by what it does against good play, not by what it hides.
use crate::battle::*;
use crate::dex::*;

pub const NF: usize = 30;
pub type Weights = [f32; NF];
/// Fitted by `fit` (see docs/METHOD.md)
pub const WEIGHTS: Weights = include!("../data/weights.txt");

/// Best damage each Pokémon does to each other one, as a share of full HP, Mega Evolved where it can be: `[side][i][j]`, and
/// in `more` the best it does with a spread move, with priority, with a physical and with a special move
#[derive(Clone, Copy, Default)] pub struct Chart { pub best: [[[f32; 4]; 4]; 2], pub more: [[[[f32; 4]; 4]; 4]; 2] }
impl std::ops::Deref for Chart { type Target = [[[f32; 4]; 4]; 2]; fn deref(&self) -> &Self::Target { &self.best } }

pub fn mega_form(m: &Mon) -> Mon { let mut m = *m; if m.mega != u16::MAX && m.item == It::Stone { m.sp = m.mega; m.stats = m.mega_stats; m.base_ab = m.mega_ab; } m.fresh(); m }
fn sky(a: Ab) -> Weather { match a { Ab::Drizzle => Weather::Rain, Ab::Drought => Weather::Sun, Ab::SandStream => Weather::Sand, Ab::SnowWarning => Weather::Snow, _ => Weather::None } }
pub fn best_hit(b: &Battle, p: usize, t: usize) -> f32 { hits(b, p, t).0 }
fn hits(b: &Battle, p: usize, t: usize) -> (f32, [f32; 4]) {
    let m = b.m(p); let mut x = 0.0f32; let mut k = [0.0f32; 4];
    for s in 0..m.nm { let mv = b.mv(p, s); if mv.cat == Cat::Status || matches!(mv.fx, Fx::FakeOut | Fx::FirstImpression) { continue; }
        let mut d = b.expect(p, t, mv, matches!(mv.target, Target::Foes | Target::AllAdjacent)) as f32 * if mv.acc == 0 { 1.0 } else { (mv.acc as f32 / 100.0).min(1.0) };
        if mv.has(flag::CHARGE) || mv.has(flag::RECHARGE) || mv.boom { d *= 0.6; } if d > x { x = d; }
        if matches!(mv.target, Target::Foes | Target::AllAdjacent) { k[0] = k[0].max(d); } if mv.prio > 0 { k[1] = k[1].max(d); } let q = if mv.cat == Cat::Physical { 2 } else { 3 }; k[q] = k[q].max(d); }
    (x, k)
}
/// Two Pokémon face to face, in the weather one of them brings
pub fn duel(a: &Mon, b: &Mon) -> Battle {
    let mut g = Battle::new(&[*a], &[*b], Dice::Fixed(0.5));
    let (x, y) = (sky(a.base_ab), sky(b.base_ab)); g.weather = if x != Weather::None { x } else { y }; if g.weather != Weather::None { g.wt = 5; }
    g
}
pub fn pair(a: &Mon, b: &Mon) -> [(f32, [f32; 4]); 2] {
    let (a, b) = (mega_form(a), mega_form(b));
    let g = duel(&a, &b);
    let share = |p: usize, t: usize, hp: u16| { let (x, k) = hits(&g, p, t); (x / hp as f32, k.map(|z| z / hp as f32)) };
    [share(0, 2, b.stats[0]), share(2, 0, a.stats[0])]
}
pub fn chart(a: &[Mon], b: &[Mon]) -> Chart {
    let mut c = Chart::default();
    for i in 0..a.len().min(4) { for j in 0..b.len().min(4) { let [x, y] = pair(&a[i], &b[j]); (c.best[0][i][j], c.more[0][i][j]) = x; (c.best[1][j][i], c.more[1][j][i]) = y; } }
    c
}

/// What the evaluation looks at, side 0 minus side 1
pub fn feats(b: &Battle, c: &Chart) -> [f32; NF] {
    let mut f = [0.0f32; NF];
    let tr = b.tr > 0;
    let mut sp = [0i32; 4]; for p in 0..4 { if b.up(p) { sp[p] = b.speed(p) * if tr { -1 } else { 1 }; } }
    let mut alive = [0.0f32; 2];
    for s in 0..2 {
        let g = if s == 0 { 1.0 } else { -1.0 };
        let sd = &b.sides[s]; let od = &b.sides[1 - s];
        for i in 0..sd.n as usize {
            let m = &sd.mons[i]; if m.hp == 0 { continue; }
            alive[s] += 1.0;
            let hp = m.hp as f32 / m.stats[0] as f32; let on = sd.act.contains(&(i as u8));
            f[1] += g * hp; f[2] += g * hp.sqrt();
            if m.item == It::FocusSash && m.hp == m.stats[0] { f[3] += g; }
            if m.item_ix != u16::MAX { f[4] += g; }
            let phys = m.stats[1] > m.stats[3];
            match m.status { BRN => f[5] += g * if phys { 1.0 } else { 0.35 }, PAR => f[6] += g, SLP | FRZ => f[7] += g, PSN | TOX => f[8] += g, _ => {} }
            // matchups over everyone still standing
            for j in 0..od.n as usize { let o = &od.mons[j]; if o.hp == 0 { continue; }
                let x = c[s][i][j] * o.stats[0] as f32 / o.hp as f32; f[9] += g * x.min(1.0) / 4.0; if x >= 1.0 { f[10] += g / 4.0; } }
            if on {
                let v = &m.v; let a = if phys { v.boosts[0] } else { v.boosts[2] } as f32;
                f[11] += g * a; f[12] += g * (v.boosts[1] + v.boosts[3]) as f32; f[13] += g * v.boosts[4] as f32;
                if v.sub > 0 { f[14] += g; } if v.conf > 0 { f[15] += g; } if v.perish > 0 && v.perish < 3 { f[16] += g; }
                if v.taunt > 0 || v.encore.0 > 1 || v.disable.0 > 1 { f[17] += g; } if v.seed != NONE || v.curse || v.salt || v.trap.0 > 0 { f[18] += g; }
                if v.yawn > 0 { f[7] += g * 0.5; } if v.recharge || v.charging.0 != NONE { f[19] += g; } if v.stall > 1 && v.stall_turn + 1 >= b.turn { f[20] += g; }
            }
        }
        // what the active Pokémon threaten now, and who gets to act first
        let me = [s * 2, s * 2 + 1];
        for t in foes(s * 2) { if !b.up(t) { continue; }
            let hp = b.m(t).hp as f32; let (mut sum, mut fast) = (0.0f32, 0.0f32);
            for p in me { if !b.up(p) { continue; } let st = b.m(p).status; let x = if st == SLP || st == FRZ || b.m(p).v.recharge { 0.0 } else { best_hit(b, p, t) / hp };
                sum += x; if x >= 1.0 { f[21] += g; if sp[p] > sp[t] { f[22] += g; } } if sp[p] > sp[t] { fast += x; f[23] += g; } }
            f[24] += g * sum.min(1.5); f[25] += g * fast.min(1.0);
        }
        f[26] += g * sd.tailwind as f32 / 4.0; f[27] += g * (sd.reflect.max(sd.veil) + sd.lscreen.max(sd.veil)) as f32 / 10.0;
        if !sd.mega_used && sd.mons[..sd.n as usize].iter().any(|m| m.hp > 0 && m.mega != u16::MAX && m.item == It::Stone) { f[28] += g; }
        f[29] += g * (sd.spikes as f32 + sd.tspikes as f32 + 2.0 * sd.rocks as u8 as f32) * -0.25;
    }
    f[0] = alive[0] - alive[1];
    // a lead is worth more with fewer left
    let k = 2.0 / (alive[0] + alive[1]).max(2.0); f[1] *= 0.5 + k; f[2] *= 0.5 + k;
    f
}
/// Side 0's chance of winning
pub fn eval(b: &Battle, c: &Chart, w: &Weights) -> f32 {
    if b.over() { return if b.winner == 0 { 1.0 } else { 0.0 }; }
    let f = feats(b, c); let x: f32 = f.iter().zip(w).map(|(a, b)| a * b).sum();
    1.0 / (1.0 + (-x).exp())
}

/// Sends in whoever matches up best with what the foes have out
pub struct Bench<'a>(pub &'a Chart);
impl Replacer for Bench<'_> {
    fn replace(&mut self, b: &Battle, p: usize) -> u8 {
        let s = side(p); let (mut best, mut bx) = (NONE, f32::MIN);
        for i in b.bench(s) {
            let m = &b.sides[s].mons[i as usize]; let hp = m.hp as f32 / m.stats[0] as f32; let mut x = 0.2 * hp;
            for &j in &b.sides[1 - s].act { if j == NONE { continue; } let o = &b.sides[1 - s].mons[(j & 3) as usize]; if o.hp == 0 { continue; }
                let oh = o.hp as f32 / o.stats[0] as f32; x += (self.0[s][i as usize][j as usize] / oh).min(1.0) - (self.0[1 - s][j as usize][i as usize] / hp).min(1.0); }
            if x > bx { bx = x; best = i; }
        }
        best
    }
}

pub type Joint = [Act; 2];
/// How wide a pilot looks: single actions per Pokémon, joint actions in the matrix
#[derive(Clone, Copy)] pub struct Width { pub one: usize, pub joint: usize, pub deep: bool, pub rounds: usize }
pub const FAST: Width = Width { one: 4, joint: 3, deep: false, rounds: 1 };
pub const FULL: Width = Width { one: 6, joint: 6, deep: false, rounds: 1 };
pub const DEEP: Width = Width { one: 6, joint: 6, deep: true, rounds: 1 };
pub const WIDE: Width = Width { one: 9, joint: 10, deep: false, rounds: 1 };

pub const BEST: Width = Width { one: 7, joint: 49, deep: false, rounds: 0 };
/// One Pokémon's actions with a rough score each, best first
pub(crate) fn singles(b: &Battle, p: usize, w: usize, out: &mut Vec<(Act, f32)>) {
    out.clear();
    if !b.up(p) || b.m(p).v.commanding { out.push((Act::Pass, 0.0)); return; }
    let m = b.m(p); let s = side(p); let f = foes(p); let a = ally(p);
    let forced = m.v.charging.0 != NONE || m.v.rampage.1 > 0 || m.v.recharge;
    let mega = b.can_mega(p); let u = b.usable(p);
    let go = |slot: u8, t: usize| Act::Move { slot, target: t as u8, mega };
    for slot in 0..4u8 {
        if u >> slot & 1 == 0 { continue; }
        let mv = b.mv(p, slot);
        if mv.cat == Cat::Status {
            match mv.target {
                Target::Normal | Target::Random => {
                    if matches!(mv.fx, Fx::HealPulse | Fx::AfterYou) { if b.up(a) { out.push((go(slot, a), 0.3)); } continue; }
                    for t in f { if b.up(t) && b.m(t).v.protect == Fx::None { out.push((go(slot, t), if mv.status > 0 && b.m(t).status > 0 { -1.0 } else { 0.45 })); } }
                }
                Target::Ally => if b.up(a) { out.push((go(slot, a), 0.35)); },
                _ => {
                    let dud = match mv.fx { Fx::Tailwind => b.sides[s].tailwind > 0, Fx::Reflect => b.sides[s].reflect > 0, Fx::LightScreen => b.sides[s].lscreen > 0, Fx::AuroraVeil => b.sides[s].veil > 0 || b.weather() != Weather::Snow, Fx::FollowMe | Fx::RagePowder | Fx::WideGuard => !b.up(a), _ => mv.stall && m.v.stall > 1 && m.v.stall_turn + 1 >= b.turn };
                    out.push((go(slot, if mv.target == Target::SelfT || mv.target == Target::AllyOrSelf { p } else { f[0] }), if dud { -1.0 } else if mv.stall { 0.6 } else { 0.7 }));
                }
            }
            continue;
        }
        let area = matches!(mv.target, Target::Foes | Target::AllAdjacent) || (mv.fx == Fx::ExpandingForce && b.terrain == Terrain::Psychic);
        let acc = if mv.acc == 0 { 1.0 } else { mv.acc as f32 / 100.0 }; let bonus = if mv.fx == Fx::FakeOut { 0.5 } else if mv.prio > 0 { 0.1 } else { 0.0 };
        let worth = |t: usize, sp: bool| { let x = b.expect(p, t, mv, sp) as f32 / b.m(t).hp.max(1) as f32; if x >= 1.0 { 1.4 } else { x } };
        if area {
            let n = f.iter().filter(|&&t| b.up(t)).count() + (mv.target == Target::AllAdjacent && b.up(a)) as usize;
            let mut x = 0.0; for t in f { if b.up(t) { x += worth(t, n > 1); } } if mv.target == Target::AllAdjacent && b.up(a) { x -= worth(a, n > 1); }
            out.push((go(slot, f[0]), x * acc));
        } else { for t in f { if b.up(t) { let x = worth(t, false); if x > 0.0 || mv.target == Target::Random { out.push((go(slot, t), x * acc + if x > 0.0 { bonus } else { 0.0 })); } } } }
    }
    if out.is_empty() { let t = if b.up(f[0]) { f[0] } else { f[1] }; if u == 0 { out.push((Act::Move { slot: STRUGGLE, target: t as u8, mega: false }, 0.0)); } else { out.push((go(u.trailing_zeros() as u8, t), 0.0)); } }
    if !forced && !b.trapped(p) { for i in b.bench(s) { out.push((Act::Switch(i), 0.3)); } }
    out.sort_by(|x, y| y.1.total_cmp(&x.1)); out.truncate(w);
}
pub fn joints(b: &Battle, s: usize, w: usize, out: &mut Vec<(Joint, f32)>) {
    let (mut x, mut y) = (Vec::with_capacity(16), Vec::with_capacity(16));
    singles(b, s * 2, w, &mut x); singles(b, s * 2 + 1, w, &mut y);
    out.clear();
    for &(a, p) in &x { for &(c, q) in &y {
        if let (Act::Switch(i), Act::Switch(j)) = (a, c) { if i == j { continue; } }
        let (mut a, mut c) = (a, c);
        if let (Act::Move { slot, target, mega: true }, Act::Move { mega: true, slot: s2, target: t2 }) = (a, c) {
            // one Mega Evolution a game
            a = Act::Move { slot, target, mega: false }; out.push(([a, c], p + q)); a = Act::Move { slot, target, mega: true }; c = Act::Move { slot: s2, target: t2, mega: false };
        }
        out.push(([a, c], p + q));
    } }
}
/// Side 0's value after one turn of `x` against `y`, everything rolling its middle value
fn ahead(b: &Battle, x: &Joint, y: &Joint, c: &Chart, w: &Weights, deep: bool) -> f32 {
    let mut g = *b; g.dice = Dice::Fixed(0.5);
    g.play_turn([x[0], x[1], y[0], y[1]], &mut Bench(c));
    if !deep || g.over() { return eval(&g, c, w); }
    let v = eval(&g, c, w);
    // one more turn of what both would most likely do
    let (p, q) = (likely(&g, 0), likely(&g, 1)); g.play_turn([p[0], p[1], q[0], q[1]], &mut Bench(c));
    0.35 * v + 0.65 * eval(&g, c, w)
}
/// The joint action that scores best without looking ahead
fn likely(b: &Battle, s: usize) -> Joint {
    let (mut x, mut y) = (Vec::with_capacity(16), Vec::with_capacity(16)); singles(b, s * 2, 2, &mut x); singles(b, s * 2 + 1, 2, &mut y);
    let (a, mut c) = (x[0].0, y[0].0); if let (Act::Switch(i), Act::Switch(j)) = (a, c) { if i == j { c = y.get(1).map_or(Act::Pass, |z| z.0); } }
    if let (Act::Move { mega: true, .. }, Act::Move { slot, target, .. }) = (a, c) { c = Act::Move { slot, target, mega: false }; }
    [a, c]
}

/// Both sides' actions for this turn
pub fn choose(b: &Battle, c: &Chart, w: [&Weights; 2], width: [Width; 2]) -> [Act; 4] {
    let mut j: [Vec<(Joint, f32)>; 2] = [Vec::with_capacity(48), Vec::with_capacity(48)];
    for s in 0..2 { joints(b, s, width[s].one, &mut j[s]); }
    let top = |v: &Vec<(Joint, f32)>| v.iter().max_by(|x, y| x.1.total_cmp(&y.1)).unwrap().0;
    // narrow each side to the actions that do best against the other's likeliest ones: its best by the rough score, then
    // the best answers to that
    let mut foe: [Vec<Joint>; 2] = [vec![top(&j[0])], vec![top(&j[1])]]; let rough: [Vec<f32>; 2] = [0, 1].map(|s| j[s].iter().map(|e| 0.02 * e.1).collect());
    let mut sum = [vec![0.0f32; j[0].len()], vec![0.0f32; j[1].len()]]; let mut seen = [0, 0];
    for _ in 0..width[0].rounds.max(width[1].rounds) {
        let mut next: [Option<Joint>; 2] = [None, None];
        for s in 0..2 { if j[s].len() <= width[s].joint && j[1 - s].len() <= width[1 - s].joint { continue; }
            while seen[s] < foe[1 - s].len() { let f = foe[1 - s][seen[s]]; seen[s] += 1; for (k, e) in j[s].iter().enumerate() { sum[s][k] += if s == 0 { ahead(b, &e.0, &f, c, w[0], false) } else { 1.0 - ahead(b, &f, &e.0, c, w[1], false) }; } }
            let mut o: Vec<usize> = (0..j[s].len()).collect(); o.sort_by(|&x, &y| (sum[s][y] + rough[s][y]).total_cmp(&(sum[s][x] + rough[s][x]))); next[s] = o.iter().map(|&k| j[s][k].0).find(|x| !foe[s].contains(x)); }
        for s in 0..2 { if let Some(x) = next[s] { foe[s].push(x); } }
    }
    for s in 0..2 { if j[s].len() > width[s].joint { let mut o: Vec<usize> = (0..j[s].len()).collect(); let n = seen[s].max(1) as f32; o.sort_by(|&x, &y| (sum[s][y] / n + rough[s][y]).total_cmp(&(sum[s][x] / n + rough[s][x]))); o.truncate(width[s].joint); j[s] = o.iter().map(|&k| j[s][k]).collect(); } }
    let same = std::ptr::eq(w[0], w[1]) && width[0].deep == width[1].deep;
    let (n, m) = (j[0].len(), j[1].len());
    let mut mat = [vec![0.0f32; n * m], vec![]];
    for x in 0..n { for y in 0..m { mat[0][x * m + y] = ahead(b, &j[0][x].0, &j[1][y].0, c, w[0], width[0].deep); } }
    if !same { mat[1] = vec![0.0; n * m]; for x in 0..n { for y in 0..m { mat[1][x * m + y] = ahead(b, &j[0][x].0, &j[1][y].0, c, w[1], width[1].deep); } } }
    let p0 = solve(&mat[0], n, m).0; let p1 = solve(&mat[if same { 0 } else { 1 }], n, m).1;
    let (x, y) = (b.draw(0, &p0), b.draw(1, &p1));
    let (x, y) = (j[0][x].0, j[1][y].0);
    [x[0], x[1], y[0], y[1]]
}
/// Regret matching on a zero-sum matrix (row player's win chance)
fn solve(a: &[f32], n: usize, m: usize) -> (Vec<f32>, Vec<f32>) {
    let (mut rx, mut ry, mut sx, mut sy) = (vec![0.0f32; n], vec![0.0f32; m], vec![0.0f32; n], vec![0.0f32; m]);
    let norm = |r: &[f32], out: &mut [f32]| { let t: f32 = r.iter().map(|x| x.max(0.0)).sum(); for (o, x) in out.iter_mut().zip(r) { *o = if t > 0.0 { x.max(0.0) / t } else { 1.0 / r.len() as f32 }; } };
    let (mut px, mut py) = (vec![0.0f32; n], vec![0.0f32; m]);
    const T: usize = 80;
    for k in 0..T {
        norm(&rx, &mut px); norm(&ry, &mut py);
        let mut vx = vec![0.0f32; n]; let mut vy = vec![0.0f32; m];
        for i in 0..n { for j in 0..m { let v = a[i * m + j]; vx[i] += v * py[j]; vy[j] += v * px[i]; } }
        let e: f32 = vx.iter().zip(&px).map(|(a, b)| a * b).sum();
        for i in 0..n { rx[i] = (rx[i] + vx[i] - e).max(0.0); sx[i] += k as f32 * px[i]; }
        for j in 0..m { ry[j] = (ry[j] + e - vy[j]).max(0.0); sy[j] += k as f32 * py[j]; }
    }
    let t = (T * (T - 1) / 2) as f32; for x in &mut sx { *x /= t; } for y in &mut sy { *y /= t; }
    // drop the dregs: a player doesn't choose a losing move one time in fifty
    for v in [&mut sx, &mut sy] { let top = v.iter().cloned().fold(0.0, f32::max); let mut t = 0.0; for x in v.iter_mut() { if *x < 0.1 * top { *x = 0.0; } t += *x; } for x in v.iter_mut() { *x /= t; } }
    (sx, sy)
}

pub const MAX_TURNS: u8 = 40;
/// A whole game: 1.0 if side 0 wins, 0.5 if nobody has after `MAX_TURNS`
pub fn play(a: &[Mon], b: &[Mon], seed: u64, w: [&Weights; 2], width: [Width; 2]) -> f32 { play_with(a, b, seed, w, width, &mut |_, _| {}) }
/// How far ahead side 0 finished: the HP shares left, as a value from 0 to 1. Says more than the result alone about a
/// game that was close to turning.
pub fn margin(g: &Battle) -> f32 { let h = |s: usize| g.sides[s].mons[..g.sides[s].n as usize].iter().map(|m| if m.hp > 0 { 0.5 + 0.5 * m.hp as f32 / m.stats[0] as f32 } else { 0.0 }).sum::<f32>(); 0.5 + 0.125 * (h(0) - h(1)) }
pub fn play_margin(a: &[Mon], b: &[Mon], seed: u64, w: [&Weights; 2], width: [Width; 2]) -> (f32, f32) {
    let c = chart(a, b); let mut g = Battle::new(a, b, Dice::Keyed(seed)); let mut r = Bench(&c); g.start(&mut r);
    while !g.over() && g.turn < MAX_TURNS { let acts = choose(&g, &c, w, width); g.play_turn(acts, &mut r); }
    (if !g.over() { 0.5 } else if g.winner == 0 { 1.0 } else { 0.0 }, margin(&g))
}
pub fn play_with(a: &[Mon], b: &[Mon], seed: u64, w: [&Weights; 2], width: [Width; 2], see: &mut dyn FnMut(&Battle, &Chart)) -> f32 {
    let c = chart(a, b); let mut g = Battle::new(a, b, Dice::Keyed(seed)); let mut r = Bench(&c);
    g.start(&mut r);
    while !g.over() && g.turn < MAX_TURNS { see(&g, &c); let acts = choose(&g, &c, w, width); g.play_turn(acts, &mut r); }
    if !g.over() { return 0.5; }
    if g.winner == 0 { 1.0 } else { 0.0 }
}
