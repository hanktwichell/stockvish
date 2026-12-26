//! What a player can know, as a position: the other side's unseen items and moves replaced by the likeliest set that fits what was seen, and marks for
//! which parts are seen and which are guesses, on both sides (so that a network can also tell what the other side knows of us).
//! It is a function of the information state alone: two positions that differ only in what is hidden give the same view. What was seen is read off the
//! position itself (PP used, items gone). The four that were brought are taken as known to both.
use crate::*;
use metagross::feat::{Feat, EMPTY};

pub fn shown(b: &Battle) -> Known {
    let mut k = Known::default();
    let d = dex();
    for s in 0..2 { for i in 0..b.sides[s].n as usize {
        let m = &b.sides[s].mons[i];
        for q in 0..m.nmoves as usize { if m.pp[q] < max_pp(d.mv(m.moves[q])) { k.moves[s][i] |= 1 << q } }
        k.item[s][i] = m.item_lost || m.item == NO_ITEM || d.sp(m.species).is_mega;
        k.seen[s][i] = m.active || m.fainted || k.moves[s][i] != 0 || m.hp < m.maxhp;
    } }
    k
}
/// Both sides' candidate sets for the four they brought, likeliest first.
pub struct Table { pub sets: [Vec<Vec<(PokemonSet, f32)>>; 2] }
impl Table {
    pub fn new(pool: &Pool, b: &Battle, sixes: [&[PokemonSet]; 2]) -> Table {
        Table { sets: [0, 1].map(|s| (0..b.sides[s].n as usize).map(|i| { let m = &b.sides[s].mons[i]; let mut l = pool.sets_for(m.base_species, sixes[s], 20.0); if l.iter().any(|x| x.0.ability == m.base_ability) { l.retain(|x| x.0.ability == m.base_ability) } l }).collect()) }
    }
    fn likeliest(&self, s: usize, i: usize, m: &Mon, seen: u8, item: bool) -> Option<&PokemonSet> {
        let fits = |g: &PokemonSet| (0..m.nmoves as usize).all(|k| seen >> k & 1 == 0 || g.moves.contains(&m.moves[k])) && (!item || m.item_lost || m.item == NO_ITEM || g.item == m.item);
        self.sets[s][i].iter().find(|x| fits(&x.0)).or(self.sets[s][i].first()).map(|x| &x.0)
    }
}
/// `me`'s view of `b`.
pub fn view(b: &Battle, me: usize, t: &Table, k: &Known) -> Battle {
    let foe = 1 - me;
    let mut o = *b;
    for i in 0..b.sides[foe].n as usize {
        let m = &b.sides[foe].mons[i];
        if m.fainted { continue; }
        if let Some(g) = t.likeliest(foe, i, m, k.moves[foe][i], k.item[foe][i]) { let mut g = g.clone(); g.moves.retain(|_| true); o.sides[foe].mons[i] = wear(m, &g, k.moves[foe][i], k.item[foe][i]) }
    }
    o
}
/// The network's features of that view, with the marks: 1 for what the other side of the holder has seen, a half for what it has not.
pub fn feat(b: &Battle, me: usize, t: &Table, opts: bool) -> Feat {
    let k = shown(b);
    let v = view(b, me, t, &k);
    let mut f = Feat::new(&v, me, opts);
    for s in 0..2 { for p in 0..4 {
        let i = f.at[s][p]; if i == EMPTY { continue; }
        let i = i as usize; let tk = f.token(s, p) as usize;
        let x = &mut f.x[tk];
        if !k.seen[s][i] { x[25] = 0.5 }
        if !k.item[s][i] && x[55] > 0.0 { x[55] = 0.5 }
        for q in 0..4 { if k.moves[s][i] >> q & 1 == 0 && x[92 + q] > 0.0 { x[92 + q] = 0.5 } }
    } }
    f
}
