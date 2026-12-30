//! The move-choosing network: how likely a strong player is to take each joint action, from the position alone. The search looks
//! only at the likeliest few of each side. The Pokémon are read as the value network reads them (`value.rs`); then every action of
//! a Pokémon gets a reading of its own (who acts, with what, at whom, what it does) and pairs of actions are scored together.
//! Trained by `tools/policy.py`.
use crate::battle::*;
use crate::dex::*;
use crate::net::{add, Live, Row, GF, MF, SF};
use crate::pilot::*;
use crate::value::{read, vocabulary, Deep, Wide, D, EYE, M, PF};

/// What is said of an action besides its move and its target
pub const OF: usize = 20;
pub const MOST: usize = 20;
pub const P: usize = 128;
pub const E: usize = 16;
const HALF: usize = 2 * M + SF;
/// An action of one Pokémon: what it is, its move (0: none), the input place of its target or of who comes in (8: none)
#[derive(Clone, Copy)] pub struct Opt { pub act: Act, pub f: [f32; OF], pub mv: u16, pub at: u8 }

/// The input places as `net::encode_more` gives them: those on the field first, then the others standing
pub fn places(b: &Battle) -> [[u8; 4]; 2] {
    let mut out = [[8u8; 4]; 2];
    for s in 0..2 { let sd = &b.sides[s]; let mut back = 2; for i in 0..sd.n as usize { if sd.mons[i].hp == 0 { continue; } let k = match sd.act.iter().position(|&a| a == i as u8) { Some(k) => k, None => { let k = back; back += 1; if k > 3 { continue; } k } }; out[s][i] = (s * 4 + k) as u8; } } out
}
/// Everything the Pokémon at `p` might do, with and without its Mega Evolution
pub fn options(b: &Battle, p: usize, place: &[[u8; 4]; 2], sp: &[i32; 4], out: &mut Vec<Opt>) {
    let mut l = Vec::with_capacity(24); singles(b, p, 99, &mut l); out.clear(); let s = side(p); let fs = foes(p); let a = ally(p);
    for (act, rough) in l { let mut f = [0.0f32; OF]; let (mut mv, mut at) = (0u16, 8u8); f[12] = rough;
        match act {
            Act::Pass => f[2] = 1.0,
            Act::Switch(i) => { f[1] = 1.0; at = place[s][i as usize]; let m = &b.sides[s].mons[i as usize]; f[16] = m.hp as f32 / m.stats[0] as f32; }
            Act::Move { slot, target, mega } => { let m = b.mv(p, slot); let me = b.m(p); f[0] = 1.0; f[3] = mega as u8 as f32; if slot < 4 { mv = me.moves[slot as usize] + 1; } let t = target as usize;
                f[10] = m.prio as f32 / 2.0; f[11] = if m.acc == 0 { 1.0 } else { m.acc as f32 / 100.0 }; f[17] = me.v.fresh as u8 as f32; f[14] = (m.stall && me.v.stall > 1 && me.v.stall_turn + 1 >= b.turn) as u8 as f32;
                if m.cat == Cat::Status { f[6] = 1.0; f[15] = (rough < 0.0) as u8 as f32; if t != p && t < 4 && b.up(t) && matches!(m.target, Target::Normal | Target::Random | Target::Ally) { at = place[side(t)][b.id(t) as usize]; f[13] = (sp[p] > sp[t]) as u8 as f32; } }
                else { f[19] = m.bp as f32 / 100.0; let area = matches!(m.target, Target::Foes | Target::AllAdjacent) || (m.fx == Fx::ExpandingForce && b.terrain == Terrain::Psychic);
                    let share = |t: usize, many: bool| if b.up(t) { (b.expect(p, t, m, many) as f32 / b.m(t).hp.max(1) as f32).min(2.0) } else { 0.0 };
                    if area { f[7] = 1.0; let n = fs.iter().filter(|&&t| b.up(t)).count() + (m.target == Target::AllAdjacent && b.up(a)) as usize; f[4] = share(fs[0], n > 1); f[8] = share(fs[1], n > 1); f[5] = (f[4] >= 1.0) as u8 as f32 + (f[8] >= 1.0) as u8 as f32; if m.target == Target::AllAdjacent { f[9] = share(a, n > 1); } }
                    else if t < 4 && b.up(t) { f[4] = share(t, false); f[5] = (f[4] >= 1.0) as u8 as f32; at = place[side(t)][b.id(t) as usize]; f[13] = (sp[p] > sp[t]) as u8 as f32; } }
            }
        }
        out.push(Opt { act, f, mv, at });
        if let Act::Move { slot, target, mega: true } = act { let mut g = f; g[3] = 0.0; g[18] = 1.0; out.push(Opt { act: Act::Move { slot, target, mega: false }, f: g, mv, at }); }
    }
    out.truncate(MOST);
}
/// Whether two Pokémon of a side can do these in one turn
#[inline] pub fn both(x: &Act, y: &Act) -> bool { match (x, y) { (Act::Switch(i), Act::Switch(j)) => i != j, (Act::Move { mega: true, .. }, Act::Move { mega: true, .. }) => false, _ => true } }
pub fn speeds(b: &Battle) -> [i32; 4] { std::array::from_fn(|p| if b.up(p) { b.speed(p) } else { 0 }) }

pub struct Policy { trunk: Deep, ctx: Vec<Row<P>>, bc: Row<P>, who: Vec<Row<P>>, moves: Vec<Row<P>>, foe: Vec<Row<P>>, own: Vec<Row<P>>, what: Vec<Row<P>>, one: Row<P>, pair: Vec<Row<E>>, be: Row<E>, sign: Row<E> }
impl Policy {
    /// The value network's file up to its second layer, then ctx bc who moves foe own what one pair be sign, input-major
    pub fn load(raw: &[u8]) -> Policy {
        let cut = 4 * ((MF + vocabulary()) * D + D + D * 2 * EYE + 2 * PF * EYE + EYE + (D + 2 * EYE) * M + M); let trunk = Deep::front(&raw[..cut]);
        let mut it = raw[cut..].chunks_exact(4).map(|c| f32::from_le_bytes([c[0], c[1], c[2], c[3]])); fn row<const N: usize>(it: &mut dyn Iterator<Item = f32>) -> Row<N> { Row(std::array::from_fn(|_| it.next().expect("network file too short"))) }
        fn rows<const N: usize>(n: usize, it: &mut dyn Iterator<Item = f32>) -> Vec<Row<N>> { (0..n).map(|_| row(it)).collect() }
        let n = Policy { trunk, ctx: rows(2 * HALF + GF, &mut it), bc: row(&mut it), who: rows(M, &mut it), moves: rows(1 + dex().moves.len(), &mut it), foe: rows(M, &mut it), own: rows(M, &mut it), what: rows(OF, &mut it), one: row(&mut it), pair: rows(P, &mut it), be: row(&mut it), sign: row(&mut it) };
        assert!(it.next().is_none(), "network file too long"); n
    }
    /// Both sides' joint actions with their chances
    pub fn joints(&self, b: &Battle, c: &Chart) -> [Vec<(Joint, f32)>; 2] {
        let mut x = Wide::default(); read(b, c, &mut x); let (m, z) = self.trunk.front_of(&x); let place = places(b); let sp = speeds(b);
        let mut live = Live::new(); let mut o = Vec::with_capacity(MOST);
        [0, 1].map(|s| {
            let mut base = self.bc; live.n = 0; live.take(&z[s], 0); live.take(&z[1 - s], HALF); live.take(&x.base.field, 2 * HALF); add(&mut base, &self.ctx, &live);
            let mut to: [Option<Row<P>>; 8] = [None; 8]; let mut l: [Vec<(Act, f32, [f32; E])>; 2] = [vec![], vec![]];
            for k in 0..2 { options(b, s * 2 + k, &place, &sp, &mut o); let mut h0 = base; if b.up(s * 2 + k) { live.n = 0; live.take(&m[s * 4 + k], 0); add(&mut h0, &self.who, &live); }
                for q in &o { let mut h = h0; live.n = 0; live.take(&q.f, 0); add(&mut h, &self.what, &live); let r = &self.moves[q.mv as usize].0; for i in 0..P { h.0[i] += r[i]; }
                    if q.at < 8 { let t = to[q.at as usize].get_or_insert_with(|| { let mut v = Row([0.0; P]); live.n = 0; live.take(&m[q.at as usize], 0); add(&mut v, if q.at as usize / 4 == s { &self.own } else { &self.foe }, &live); v }); for i in 0..P { h.0[i] += t.0[i]; } }
                    let mut u = 0.0; for i in 0..P { h.0[i] = h.0[i].max(0.0); u += h.0[i] * self.one.0[i]; } live.n = 0; live.take(&h.0, 0); let mut e = self.be; add(&mut e, &self.pair, &live); l[k].push((q.act, u, e.0)); } }
            let mut out = Vec::with_capacity(l[0].len() * l[1].len()); let mut top = f32::MIN;
            for x in &l[0] { let w: [f32; E] = std::array::from_fn(|i| x.2[i] * self.sign.0[i]); for y in &l[1] { if !both(&x.0, &y.0) { continue; } let mut v = x.1 + y.1; for i in 0..E { v += w[i] * y.2[i]; } top = top.max(v); out.push(([x.0, y.0], v)); } }
            let mut t = 0.0; for x in &mut out { x.1 = (x.1 - top).exp(); t += x.1; } for x in &mut out { x.1 /= t; } out
        })
    }
}
/// The `k` likeliest, best first
pub fn likeliest(l: &mut Vec<(Joint, f32)>, k: usize) { if l.len() > k { l.select_nth_unstable_by(k - 1, |x, y| y.1.total_cmp(&x.1)); l.truncate(k); } l.sort_by(|x, y| y.1.total_cmp(&x.1)); }
