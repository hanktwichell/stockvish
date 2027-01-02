//! `mates TEAMS SEED`: what the rules for a whole team, and who leads, say of the foe's sets: freshly dealt teams, the lead and some others shown, of each
//! some moves. Bits lost on a shown Pokemon's set, and on the species of one not shown yet. The lower the better.
use singles::{guess::*, *}; use std::collections::HashMap;
fn main() {
    let a: Vec<String> = std::env::args().collect(); let (n, seed): (u64, u64) = (a[1].parse().unwrap(), a[2].parse().unwrap()); let p = pool(); let mut by: HashMap<_, Vec<(u32, u8)>> = HashMap::new(); let mut kins: HashMap<u32, Kin> = HashMap::new();
    for (i, t) in p.teams.iter().enumerate() { for (j, s) in t.iter().enumerate() { by.entry((base(s.species), s.level)).or_default().push((i as u32, j as u8)); kins.entry(p.class[i][j]).or_insert_with(|| kin(s)); } }
    // how often the rules are broken in dealt teams, as a check of them
    let (mut odd, mut clash) = (0, 0); for (i, t) in p.teams.iter().enumerate().take(5000) { for j in 0..t.len() { let mut r = Room::default(); for q in 0..t.len() { if q != j { r.add(&kins[&p.class[i][q]]) } } let k = &kins[&p.class[i][j]]; odd += !r.takes(k) as u32; clash += r.clash(k) as u32 } } println!("of 30,000: {odd} against the rules of kind, {clash} against those of moves");
    let leads = [1.0, 0.5, 0.25, 0.1, 0.03]; let mates = [1.0f64, 0.3, 0.1, 0.03]; let mut lead = [[0f64; 5]; 2]; let mut mate = [0f64; 4]; let mut c = [0f64; 2]; let (mut next, mut cn) = ([0f64; 2], 0f64); let (mut joint, mut miss) = (0f64, 0);
    for g in 0..n {
        let t = deal(mix(seed << 32 ^ g)); let z = mix(seed ^ g << 20); let shown = 1 + (z % 5) as usize; let seen: Vec<Vec<_>> = t.iter().enumerate().map(|(j, s)| { let m = (mix(z + j as u64) % 4) as usize; s.moves.iter().copied().take(m).collect() }).collect();
        let mut kinds = Room::default(); for s in &t[..shown] { kinds.add_kind(&kin(s)) }
        for j in 0..shown {
            let s = &t[j]; let mut r = Room::default(); for q in 0..shown { if q != j { r.add_gives(gives(&seen[q], None).0) } }
            let Some(rows) = by.get(&(base(s.species), s.level)) else { continue }; let key = |s: &pikapro_teams::random_battle::RandomSet| { let mut m = s.moves.clone(); m.sort(); (s.species, m, s.item, s.ability, s.tera_type) }; let k = key(s);
            let rows: Vec<_> = rows.iter().map(|x| (x, &p.teams[x.0 as usize][x.1 as usize])).filter(|x| seen[j].iter().all(|m| x.1.moves.contains(m))).map(|(x, s)| (x.1 == 0, r.clash(&kins[&p.class[x.0 as usize][x.1 as usize]]), key(s) == k)).collect();
            if !rows.iter().any(|x| x.2) { miss += 1; continue } let l = (j == 0) as usize; c[l] += 1.0; let bits = |w: &dyn Fn(&(bool, bool, bool)) -> f64| -(rows.iter().filter(|x| x.2).map(w).sum::<f64>() / rows.iter().map(w).sum::<f64>()).log2();
            for (i, e) in leads.iter().enumerate() { lead[l][i] += bits(&|x| if x.0 == (j == 0) { 1.0 } else { *e }) } for (i, e) in mates.iter().enumerate() { mate[i] += bits(&|x| if x.1 { *e } else { 1.0 }) } joint += bits(&|x| (if x.0 == (j == 0) { 1.0 } else { 0.25 }) * if x.1 { 0.1 } else { 1.0 });
        }
        // the next one: its species
        let had: Vec<_> = t[..shown].iter().map(|s| base(s.species)).collect(); let y = base(t[shown].species); let (mut u, mut f) = ([0f64; 2], [0f64; 2]);
        for x in p.teams.iter().enumerate().take(4000).flat_map(|(i, t)| t.iter().enumerate().map(move |(j, s)| (i, j, s))) { let b = base(x.2.species); if had.contains(&b) { continue } let ok = if kinds.takes(&kins[&p.class[x.0][x.1]]) { 1.0 } else { 0.01 }; u[0] += 1.0; u[1] += ok; if b == y { f[0] += 1.0; f[1] += ok } }
        if f[0] > 0.0 { cn += 1.0; for i in 0..2 { next[i] -= (f[i] / u[i]).log2() } }
    }
    let all = c[0] + c[1]; println!("lead's weight to the other kind {leads:?}\n  others {:?}\n  lead   {:?}", lead[0].map(|x| (x / c[0] * 1e4).round() / 1e4), lead[1].map(|x| (x / c[1] * 1e4).round() / 1e4));
    println!("weight of a clash {mates:?}\n  {:?}\nboth (0.25, 0.1) {:.4}; true set not in the pool {miss} of {}\nnext species {:.3} -> {:.3} bits", mate.map(|x| (x / all * 1e4).round() / 1e4), joint / all, all + miss as f64, next[0] / cn, next[1] / cn);
}
