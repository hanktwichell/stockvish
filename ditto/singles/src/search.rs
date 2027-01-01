//! The search. Both sides choose at once; every line is played from the root with fresh luck, so chance needs no nodes of its
//! own. A node holds, for each side, how its choices did; a line's next node is told apart by both choices and by what came of
//! them that changes what there is to choose (who stands, who is asked). Each side picks by its own optimistic average.
use crate::{eval, feat::feat, mix, net::{number, Net}};
use pikapro::*;
use std::collections::HashMap;
use std::time::{Duration, Instant};

#[derive(Clone, Debug)]
pub struct Params { pub iters: usize, pub time: Duration, pub explore: f32, pub depth: usize, /// One tree for all worlds, instead of one each (which lets the player know, after its first move, what it cannot know).
    pub shared: bool, /// What a choice not tried yet is taken to be worth, over the average of those tried; none: all are tried first.
    pub fpu: Option<f32>, /// With a network: how much its policy steers.
    pub steer: f32, /// How often the foe's choice in the line's first `habit_depth` turns is drawn from people's policy (a second network) instead of its own best.
    pub habit: f32, /// Tell positions apart also by the HP (in so many parts), status and boosts of who is out; 0: not.
    pub fine: u32, pub habit_depth: usize, /// The foe knows its own set: its choices are judged by what they did in its own world, the results over all worlds counting for at most this many lines more. None: only over all worlds.
    pub own: Option<f32>, /// `veil::run` in place of this search: the share of lines with a hand of ours as the foe may think it (0: this search); how much the others tell the foe; how many lines the results over all hands count for.
    pub veil: f32, pub leak: f32, pub lend: f32, /// Our policy at the root averaged over all worlds, not the first one's.
    pub even: bool, /// The foe's choice at the root, known beforehand (`key` of each world; for the ceiling test).
    pub told: Option<Vec<Option<u32>>>, /// By world: how likely a model of people makes each of the foe's choices now, in the order offered (`habit` of the lines draw from it at the root).
    pub folk: Option<Vec<Vec<f32>>> }
impl Default for Params { fn default() -> Self { Params { iters: 2000, time: Duration::from_secs(3600), explore: 0.1, depth: 60, shared: true, fpu: Some(0.0), steer: 1.0, habit: 0.5, fine: 0, habit_depth: 1, own: None, veil: 0.0, leak: 0.1, lend: 50.0, even: false, told: None, folk: None } } }

#[derive(Clone, Copy)]
struct Arm { a: SlotAction, key: u32, n: u32, seen: u32, w: f32, p: f32 }
/// What a choice of the foe did in one world, and that world's policy.
#[derive(Clone, Copy, Default)]
struct Own { n: f32, w: f32, p: f32 }
#[derive(Default)]
struct Node { n: u32, arms: [Vec<Arm>; 2], next: HashMap<u64, u32> }
pub struct Found { /// Our choices: (choice, share of the visits, win chance), most visited first.
    pub mix: Vec<(SlotAction, f32, f32)>, pub value: f32, pub iters: usize, pub nodes: usize, pub depth: f32, /// Games played on by `roll`.
    pub rolls: usize }

/// The same choice in worlds whose teams differ: the move and what goes with it, or who comes in.
pub fn key(b: &Battle, s: SideId, a: SlotAction) -> u32 {
    let t = &b.state().side(s).team;
    match a { SlotAction::Move { index, gimmick, .. } => t[0].moves.get(index as usize).map_or(9999, |m| m.id.0 as u32) << 1 | gimmick.is_some() as u32, SlotAction::Switch(i) => 1 << 20 | t[i as usize].id as u32, SlotAction::Pass => 1 << 21 }
}
/// What a player can tell apart after a turn: who is out, who still stands, and what each side is asked.
pub fn sign(b: &Battle, fine: u32) -> u64 {
    let mut h = 0u64;
    for s in SideId::BOTH {
        let d = b.state().side(s); let up: u64 = d.team.iter().filter(|p| p.hp == 0).map(|p| mix(p.set_species.0 as u64) >> 20).sum();
        h = mix(h ^ up ^ (d.active[0].map_or(9, |i| d.team[i as usize].set_species.0 as u64)) << 8 ^ (b.request(s) == Request::Move) as u64 * 4096 ^ (b.legal_actions(s).is_waiting() as u64) << 13);
        if fine > 0 && let Some(i) = d.active[0] { let m = &d.team[i as usize]; h = mix(h ^ (m.hp as u32 * fine).div_ceil(m.stats[pikapro_data::Stat::Hp].max(1) as u32) as u64 ^ (!matches!(m.status, Status::None) as u64) << 8);
            for (j, x) in [m.boosts.atk, m.boosts.def, m.boosts.spa, m.boosts.spd, m.boosts.spe].into_iter().enumerate() { h ^= mix((x as i64 as u64) << 8 ^ j as u64) } }
    }
    h
}
/// Meets a node in this world: makes its choices known to it, with the policy's shares, and gives the value.
fn meet(nd: &mut Node, b: &Battle, net: &Net) -> f32 {
    let l = net.look(&feat(b));
    for s in SideId::BOTH {
        let g = *b.legal_actions(s); if g.is_waiting() { continue; }
        let arms = &mut nd.arms[s.index()];
        for (a, q) in g.slot(0).iter().zip(net.policy(&l, b, s, g.slot(0))) { let y = key(b, s, *a); if !arms.iter().any(|x| x.key == y) { arms.push(Arm { a: *a, key: y, n: 0, seen: 0, w: 0.0, p: q }) } }
    }
    l.value
}
/// Searches a position over its worlds (weights and full battles, `me`'s own side alike in all), each line in one drawn by weight.
pub fn run(worlds: &[(f32, Battle)], me: SideId, p: &Params, net: Option<&Net>, people: Option<&Net>, seed: u64) -> Found {
    let mut habits: Vec<Option<Vec<f32>>> = vec![None; worlds.len()]; // at the root, by world
    let t0 = Instant::now(); let mut r = BattleRng::new(Seed::fast(seed)); let tot: f32 = worlds.iter().map(|w| w.0).sum();
    let mut nodes: Vec<Node> = vec![Node::default()]; let (mut done, mut deep) = (0usize, 0usize);
    // the foe's own statistics are kept per world at the root: it knows its sets
    let mut roots: Vec<u32> = vec![0]; for _ in 1..worlds.len() { if p.shared { roots.push(0) } else { nodes.push(Node::default()); roots.push(nodes.len() as u32 - 1) } }
    let mut path: Vec<(u32, [Option<usize>; 2])> = vec![]; let mut owns: HashMap<(u32, u16), Vec<Own>> = HashMap::new();
    if p.even && let Some(net) = net {
        for (g, b) in worlds { let l = *b.legal_actions(me); if l.is_waiting() { continue } let q = net.policy(&net.look(&feat(b)), b, me, l.slot(0));
            for (a, q) in l.slot(0).iter().zip(q) { let y = key(b, me, *a); let arms = &mut nodes[0].arms[me.index()]; match arms.iter_mut().find(|x| x.key == y) { Some(x) => x.p += q * g / tot, None => arms.push(Arm { a: *a, key: y, n: 0, seen: 0, w: 0.0, p: q * g / tot }) } } }
    }
    while done < p.iters && (done % 64 != 0 || t0.elapsed() < p.time) {
        done += 1;
        let mut q = 0; let mut u = r.random(1 << 24) as f32 / (1 << 24) as f32 * tot; while q + 1 < worlds.len() && u >= worlds[q].0 { u -= worlds[q].0; q += 1 }
        let mut b = worlds[q].1.fork(Seed::fast(mix(seed ^ (done as u64) << 20)));
        path.clear(); let mut at = roots[q]; let mut v;
        loop {
            if b.is_over() || path.len() >= p.depth { v = eval::value(&b); break; }
            let mut pick = [None; 2]; let mut act: [Option<SlotAction>; 2] = [None; 2];
            for s in SideId::BOTH {
                let l = *b.legal_actions(s); if l.is_waiting() { continue; }
                // at the root our own choices are judged over all worlds together
                let home = if at == roots[q] && s == me { 0 } else { at } as usize; let k = s.index();
                if let Some(net) = net && acts_new(&nodes[home].arms[k], &b, s, l.slot(0)) {
                    // a choice this node has not met before: a world with another set
                    let g = net.policy(&net.look(&feat(&b)), &b, s, l.slot(0)); for (a, q) in l.slot(0).iter().zip(g) { let y = key(&b, s, *a); if !nodes[home].arms[k].iter().any(|x| x.key == y) { nodes[home].arms[k].push(Arm { a: *a, key: y, n: 0, seen: 0, w: 0.0, p: q }) } }
                }
                let nd = &mut nodes[home]; let arms = &mut nd.arms[k]; let acts = l.slot(0);
                if let Some(most) = p.own.filter(|_| s != me && net.is_some()) {
                    let net = net.unwrap(); let at_all: f32 = arms.iter().map(|x| x.n as f32).sum(); let part = if at_all > most { most / at_all } else { 1.0 };
                    let o = owns.entry((at, q as u16)).or_default();
                    if o.is_empty() { let g = net.policy(&net.look(&feat(&b)), &b, s, acts); for (a, g) in acts.iter().zip(g) { let y = key(&b, s, *a); let i = arms.iter().position(|x| x.key == y).unwrap(); if o.len() <= i { o.resize(i + 1, Own::default()) } o[i].p = g } }
                    if o.len() < arms.len() { o.resize(arms.len(), Own::default()) }
                    let mut c = [(0usize, 0f32, 0f32); 24]; let (mut n, mut w) = (0.0, 0.0);
                    for (a, c) in acts.iter().zip(&mut c) { let y = key(&b, s, *a); let i = arms.iter().position(|x| x.key == y).unwrap(); arms[i].seen += 1; arms[i].a = *a; *c = (i, o[i].n + part * arms[i].n as f32, o[i].w + part * arms[i].w); n += c.1; w += c.2 }
                    let fresh = if n > 0.0 { w / n + p.fpu.unwrap_or(0.0) } else { 0.5 }; let mut best = (f32::MIN, 0, acts[0]);
                    for (a, c) in acts.iter().zip(&c) { let v = (if c.1 > 0.0 { c.2 / c.1 } else { fresh }) + p.steer * o[c.0].p * (n + 1.0).sqrt() / (1.0 + c.1) + r.random(1000) as f32 * 1e-7; if v > best.0 { best = (v, c.0, *a) } }
                    pick[k] = Some(best.1); act[k] = Some(best.2); continue;
                }
                let mut best = (f32::MIN, 0, acts[0]); let (tn, tw) = arms.iter().fold((0, 0.0), |t, x| (t.0 + x.n, t.1 + x.w)); let fresh = p.fpu.filter(|_| tn > 0).map(|f| tw / tn as f32 + f);
                for a in acts {
                    let y = key(&b, s, *a); let i = arms.iter().position(|x| x.key == y).unwrap_or_else(|| { arms.push(Arm { a: *a, key: y, n: 0, seen: 0, w: 0.0, p: 0.0 }); arms.len() - 1 });
                    arms[i].seen += 1; arms[i].a = *a; let x = arms[i];
                    let s = if net.is_some() { (if x.n == 0 { fresh.unwrap_or(0.5) } else { x.w / x.n as f32 }) + p.steer * x.p * (x.seen as f32).sqrt() / (1.0 + x.n as f32) + r.random(1000) as f32 * 1e-7 } else if x.n == 0 { fresh.unwrap_or(1e6) + r.random(1000) as f32 * 1e-5 + p.explore * (x.seen as f32 + 1.0).ln().sqrt() } else { x.w / x.n as f32 + p.explore * ((x.seen as f32 + 1.0).ln() / x.n as f32).sqrt() };
                    if s > best.0 { best = (s, i, *a) }
                }
                if let Some(g) = p.folk.as_ref().filter(|_| s != me && path.is_empty()).map(|f| &f[q]).filter(|g| g.len() == acts.len()) && acts.len() > 1 && (r.random(1 << 20) as f32) < p.habit * (1 << 20) as f32 {
                    let mut u = r.random(1 << 24) as f32 / (1 << 24) as f32; let mut j = 0; while j + 1 < acts.len() && u >= g[j] { u -= g[j]; j += 1 }
                    let y = key(&b, s, acts[j]); best = (0.0, arms.iter().position(|x| x.key == y).unwrap(), acts[j]);
                }
                if let Some(h) = people && s != me && path.len() < p.habit_depth && acts.len() > 1 && (r.random(1 << 20) as f32) < p.habit * (1 << 20) as f32 {
                    let fresh; let g = if path.is_empty() { habits[q].get_or_insert_with(|| h.policy(&h.look(&feat(&b)), &b, s, acts)) } else { fresh = h.policy(&h.look(&feat(&b)), &b, s, acts); &fresh };
                    let mut u = r.random(1 << 24) as f32 / (1 << 24) as f32; let mut j = 0; while j + 1 < acts.len() && u >= g[j] { u -= g[j]; j += 1 }
                    let y = key(&b, s, acts[j]); best = (0.0, arms.iter().position(|x| x.key == y).unwrap(), acts[j]);
                }
                if let Some(Some(t)) = p.told.as_ref().filter(|_| s != me && path.is_empty()).map(|t| t[q]) && let Some(x) = acts.iter().find(|x| key(&b, s, **x) == t) { best = (0.0, arms.iter().position(|x| x.key == t).unwrap(), *x) }
                pick[k] = Some(best.1); act[k] = Some(best.2);
            }
            path.push((at, pick));
            for s in SideId::BOTH { if let Some(a) = act[s.index()] { b.submit(s, Choice::single(a)).unwrap(); } }
            let key = mix(sign(&b, p.fine) ^ ((pick[0].map_or(99, |x| x) as u64) << 8 | pick[1].map_or(99, |x| x) as u64));
            match nodes[at as usize].next.get(&key) {
                Some(&n) => at = n,
                None => { let n = nodes.len() as u32; let mut nd = Node::default(); v = if b.is_over() { eval::value(&b) } else { match net { Some(net) => meet(&mut nd, &b, net), None => eval::value(&b) } }; nodes.push(nd); nodes[at as usize].next.insert(key, n); break; }
            }
        }
        deep += path.len(); if !v.is_finite() { v = 0.5 }
        for (n, pick) in &path {
            nodes[*n as usize].n += 1;
            for s in SideId::BOTH { if let Some(i) = pick[s.index()] { let h = if *n == roots[q] && s == me { 0 } else { *n } as usize; let x = &mut nodes[h].arms[s.index()][i]; x.n += 1; let v = if s == SideId::P1 { v } else { 1.0 - v }; x.w += v; if s != me && p.own.is_some() && let Some(o) = owns.get_mut(&(*n, q as u16)) && let Some(o) = o.get_mut(i) { o.n += 1.0; o.w += v } } }
        }
    }
    let arms = &nodes[0].arms[me.index()]; let n: u32 = arms.iter().map(|x| x.n).sum();
    let mut m: Vec<(SlotAction, f32, f32)> = arms.iter().map(|x| (x.a, x.n as f32 / n.max(1) as f32, x.w / x.n.max(1) as f32)).collect();
    m.sort_by(|a, b| b.1.total_cmp(&a.1));
    Found { value: arms.iter().map(|x| x.w).sum::<f32>() / n.max(1) as f32, mix: m, iters: done, nodes: nodes.len(), depth: deep as f32 / done.max(1) as f32, rolls: 0 }
}
fn acts_new(arms: &[Arm], b: &Battle, s: SideId, acts: &[SlotAction]) -> bool { acts.iter().any(|a| { let y = key(b, s, *a); !arms.iter().any(|x| x.key == y) }) }
