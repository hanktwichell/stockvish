//! The search. Both sides choose at once; every line is played from the root with fresh luck, so chance needs no nodes of its
//! own. A node holds, for each side, how its choices did; a line's next node is told apart by both choices and by what came of
//! them that changes what there is to choose (who stands, who is asked). Each side picks by its own optimistic average.
use crate::mix;
use pikapro::*;
use std::collections::HashMap;
use std::time::{Duration, Instant};

#[derive(Clone, Debug)]
pub struct Params { pub iters: usize, pub time: Duration, pub explore: f32, pub depth: usize }
impl Default for Params { fn default() -> Self { Params { iters: 2000, time: Duration::from_secs(3600), explore: 0.2, depth: 60 } } }

#[derive(Clone, Copy)]
struct Arm { a: SlotAction, n: u32, w: f32 }
#[derive(Default)]
struct Node { n: u32, arms: [Vec<Arm>; 2], next: HashMap<u64, u32> }
pub struct Found { /// Our choices: (choice, share of the visits, win chance), most visited first.
    pub mix: Vec<(SlotAction, f32, f32)>, pub value: f32, pub iters: usize, pub nodes: usize, pub depth: f32 }

/// What a player can tell apart after a turn: who is out, who still stands, and what each side is asked.
fn sign(b: &Battle) -> u64 {
    let mut h = 0u64;
    for s in SideId::BOTH {
        let d = b.state().side(s); let up = d.team.iter().fold(0u64, |u, p| u << 1 | (p.hp > 0) as u64);
        h = mix(h ^ up ^ (d.active[0].map_or(9, |i| d.team[i as usize].id as u64)) << 8 ^ (b.request(s) == Request::Move) as u64 * 4096 ^ (b.legal_actions(s).is_waiting() as u64) << 13);
    }
    h
}
/// Searches a position over its worlds (weights and full battles, `me`'s own side alike in all), each line in one drawn by weight.
pub fn run(worlds: &[(f32, Battle)], me: SideId, p: &Params, eval: &mut dyn FnMut(&Battle) -> f32, seed: u64) -> Found {
    let t0 = Instant::now(); let mut r = BattleRng::new(Seed::fast(seed)); let tot: f32 = worlds.iter().map(|w| w.0).sum();
    let mut nodes: Vec<Node> = vec![Node::default()]; let (mut done, mut deep) = (0usize, 0usize);
    // the foe's own statistics are kept per world at the root: it knows its sets
    let mut roots: Vec<u32> = vec![0]; for _ in 1..worlds.len() { nodes.push(Node::default()); roots.push(nodes.len() as u32 - 1) }
    let mut path: Vec<(u32, [Option<usize>; 2])> = vec![];
    while done < p.iters && (done % 64 != 0 || t0.elapsed() < p.time) {
        done += 1;
        let mut q = 0; let mut u = r.random(1 << 24) as f32 / (1 << 24) as f32 * tot; while q + 1 < worlds.len() && u >= worlds[q].0 { u -= worlds[q].0; q += 1 }
        let mut b = worlds[q].1.fork(Seed::fast(mix(seed ^ (done as u64) << 20)));
        path.clear(); let mut at = roots[q]; let mut v;
        loop {
            if b.is_over() || path.len() >= p.depth { v = eval(&b); break; }
            let mut pick = [None; 2];
            for s in SideId::BOTH {
                let l = *b.legal_actions(s); if l.is_waiting() { continue; }
                // at the root our own choices are judged over all worlds together
                let home = if at == roots[q] && s == me { 0 } else { at } as usize; let k = s.index();
                let nd = &mut nodes[home]; let arms = &mut nd.arms[k]; let acts = l.slot(0);
                let ln = (arms.iter().map(|x| x.n).sum::<u32>() as f32 + 1.0).ln();
                let mut best = (f32::MIN, 0);
                for a in acts {
                    let i = arms.iter().position(|x| x.a == *a).unwrap_or_else(|| { arms.push(Arm { a: *a, n: 0, w: 0.0 }); arms.len() - 1 });
                    let x = arms[i];
                    let s = if x.n == 0 { 1e6 + r.random(1000) as f32 } else { x.w / x.n as f32 + p.explore * (ln / x.n as f32).sqrt() };
                    if s > best.0 { best = (s, i) }
                }
                pick[k] = Some(best.1);
            }
            let act = SideId::BOTH.map(|s| pick[s.index()].map(|i| nodes[if at == roots[q] && s == me { 0 } else { at } as usize].arms[s.index()][i].a));
            path.push((at, pick));
            for s in SideId::BOTH { if let Some(a) = act[s.index()] { b.submit(s, Choice::single(a)).unwrap(); } }
            let key = mix(sign(&b) ^ ((pick[0].map_or(99, |x| x) as u64) << 8 | pick[1].map_or(99, |x| x) as u64));
            match nodes[at as usize].next.get(&key) {
                Some(&n) => at = n,
                None => { let n = nodes.len() as u32; nodes.push(Node::default()); nodes[at as usize].next.insert(key, n); v = eval(&b); break; }
            }
        }
        deep += path.len(); if !v.is_finite() { v = 0.5 }
        for (n, pick) in &path {
            nodes[*n as usize].n += 1;
            for s in SideId::BOTH { if let Some(i) = pick[s.index()] { let h = if *n == roots[q] && s == me { 0 } else { *n } as usize; let x = &mut nodes[h].arms[s.index()][i]; x.n += 1; x.w += if s == SideId::P1 { v } else { 1.0 - v } } }
        }
    }
    let arms = &nodes[0].arms[me.index()]; let n: u32 = arms.iter().map(|x| x.n).sum();
    let mut m: Vec<(SlotAction, f32, f32)> = arms.iter().map(|x| (x.a, x.n as f32 / n.max(1) as f32, x.w / x.n.max(1) as f32)).collect();
    m.sort_by(|a, b| b.1.total_cmp(&a.1));
    Found { value: arms.iter().map(|x| x.w).sum::<f32>() / n.max(1) as f32, mix: m, iters: done, nodes: nodes.len(), depth: deep as f32 / done.max(1) as f32 }
}
