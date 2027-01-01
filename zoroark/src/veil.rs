//! The search when neither side sees the other's sets. The plain search (`search::run`) deals the foe a hand it does not know of us, but lets the
//! foe see ours. Here some lines are played with a hand of ours as the foe may think it: the foe learns mostly from those, we from the
//! lines with our true hand. Every hand of either side keeps its own results at each point of the public story of the game; where they
//! are few, those of all the side's hands together help out.
use crate::{eval, feat::feat, mix, net::Net, search::{key, sign, Found, Params}};
use pikapro::*;
use std::collections::HashMap;
use std::hash::{BuildHasherDefault, Hasher};
use std::time::Instant;

#[derive(Default)] pub struct Quick(u64);
impl Hasher for Quick { fn finish(&self) -> u64 { self.0 } fn write(&mut self, b: &[u8]) { for x in b { self.0 = mix(self.0 ^ *x as u64) } } fn write_u64(&mut self, x: u64) { self.0 = mix(self.0 ^ x) } fn write_u32(&mut self, x: u32) { self.write_u64(x as u64) } }
type Map<K, V> = HashMap<K, V, BuildHasherDefault<Quick>>;
#[derive(Clone, Copy)] struct Arm { a: SlotAction, key: u32, n: f32, w: f32, p: f32 }
/// Over all of a side's hands at a point: how each choice did.
type All = Vec<(u32, f32, f32)>;
#[derive(Default)] struct Node { all: [All; 2], next: Map<u64, u32> }

/// `worlds`: the foe's hands (weight, battle with our true hand). `veiled`: for each of them, battles with other hands of ours (number of the hand, from 1; battle).
pub fn run(worlds: &[(f32, Battle)], veiled: &[Vec<(u16, Battle)>], me: SideId, p: &Params, net: &Net, seed: u64) -> Found {
    let t0 = Instant::now(); let mut r = BattleRng::new(Seed::fast(seed)); let tot: f32 = worlds.iter().map(|w| w.0).sum(); let mut nodes = vec![Node::default()]; let mut hands: Map<u64, Vec<Arm>> = Map::default();
    let id = |n: u32, s: SideId, h: u16| (n as u64) << 20 | (h as u64) << 1 | s.index() as u64; let (mut done, mut deep) = (0usize, 0usize); let mut path: Vec<(u32, [Option<usize>; 2])> = vec![];
    // our policy at the root is the average over the foe's hands
    { let mut arms: Vec<Arm> = vec![]; for (g, b) in worlds { let l = *b.legal_actions(me); if l.is_waiting() { continue } for (a, q) in l.slot(0).iter().zip(net.policy(&net.look(&feat(b)), b, me, l.slot(0))) { let y = key(b, me, *a); match arms.iter_mut().find(|x| x.key == y) { Some(x) => x.p += q * g / tot, None => arms.push(Arm { a: *a, key: y, n: 0.0, w: 0.0, p: q * g / tot }) } } } hands.insert(id(0, me, 0), arms); }
    fn meet(hands: &mut Map<u64, Vec<Arm>>, k: [u64; 2], b: &Battle, net: &Net) -> f32 {
        let l = net.look(&feat(b)); for s in SideId::BOTH { let g = *b.legal_actions(s); if g.is_waiting() { continue } hands.entry(k[s.index()]).or_insert_with(|| g.slot(0).iter().zip(net.policy(&l, b, s, g.slot(0))).map(|(a, q)| Arm { a: *a, key: key(b, s, *a), n: 0.0, w: 0.0, p: q }).collect()); } l.value
    }
    while done < p.iters && (done % 64 != 0 || t0.elapsed() < p.time) {
        done += 1; let mut q = 0; let mut u = r.random(1 << 24) as f32 / (1 << 24) as f32 * tot; while q + 1 < worlds.len() && u >= worlds[q].0 { u -= worlds[q].0; q += 1 }
        let (ours, from) = if !veiled[q].is_empty() && (r.random(1 << 20) as f32) < p.veil * (1 << 20) as f32 { let x = &veiled[q][r.random(veiled[q].len() as u32) as usize]; (x.0, &x.1) } else { (0, &worlds[q].1) };
        let mut b = from.fork(Seed::fast(mix(seed ^ (done as u64) << 20))); let hand = |s: SideId| if s == me { ours } else { q as u16 }; path.clear(); let mut at = 0u32; let mut v;
        loop {
            if b.is_over() || path.len() >= p.depth { v = eval::value(&b); break; }
            let mut pick = [None; 2]; let mut act: [Option<SlotAction>; 2] = [None; 2]; let mut told = [0u64; 2];
            for s in SideId::BOTH {
                let l = *b.legal_actions(s); if l.is_waiting() { continue; } let k = s.index(); let y = id(at, s, hand(s));
                if !hands.contains_key(&y) { meet(&mut hands, SideId::BOTH.map(|s| id(at, s, hand(s))), &b, net); }
                let arms = hands.get_mut(&y).unwrap(); let all = &nodes[at as usize].all[k]; let sum: f32 = all.iter().map(|x| x.1).sum(); let part = if s == me && ours == 0 { 0.0 } else if sum > p.lend { p.lend / sum } else { 1.0 };
                let mut c = [(0usize, 0f32, 0f32); 24]; let (mut n, mut w) = (0.0, 0.0);
                for (a, c) in l.slot(0).iter().zip(&mut c) {
                    let y = key(&b, s, *a); let i = arms.iter().position(|x| x.key == y).unwrap_or_else(|| { arms.push(Arm { a: *a, key: y, n: 0.0, w: 0.0, p: 0.02 }); arms.len() - 1 }); arms[i].a = *a;
                    let o = if part > 0.0 { all.iter().find(|x| x.0 == y).map_or((0.0, 0.0), |x| (x.1 * part, x.2 * part)) } else { (0.0, 0.0) }; *c = (i, arms[i].n + o.0, arms[i].w + o.1); n += c.1; w += c.2;
                }
                let fresh = if n > 0.0 { w / n } else { 0.5 }; let mut best = (f32::MIN, 0, l.slot(0)[0]);
                for (a, c) in l.slot(0).iter().zip(&c) { let v = (if c.1 > 0.0 { c.2 / c.1 } else { fresh }) + p.steer * arms[c.0].p * (n + 1.0).sqrt() / (1.0 + c.1) + r.random(1000) as f32 * 1e-7; if v > best.0 { best = (v, c.0, *a) } }
                pick[k] = Some(best.1); act[k] = Some(best.2); told[k] = match best.2 { SlotAction::Switch(_) => 1 << 20, _ => arms[best.1].key as u64 + 1 };
            }
            path.push((at, pick)); for s in SideId::BOTH { if let Some(a) = act[s.index()] { b.submit(s, Choice::single(a)).unwrap(); } }
            let y = mix(sign(&b, 0) ^ mix(told[0] << 32 | told[1]));
            match nodes[at as usize].next.get(&y) {
                Some(&n) => at = n,
                None => { let n = nodes.len() as u32; nodes.push(Node::default()); nodes[at as usize].next.insert(y, n); v = if b.is_over() { eval::value(&b) } else { meet(&mut hands, SideId::BOTH.map(|s| id(n, s, hand(s))), &b, net) }; break; }
            }
        }
        deep += path.len(); if !v.is_finite() { v = 0.5 }
        // the foe does not know our hand: a line with the true one tells it little
        let much = if ours == 0 && p.veil > 0.0 { p.leak } else { 1.0 };
        for (n, pick) in &path { for s in SideId::BOTH { if let Some(i) = pick[s.index()] {
            let g = if s == me { 1.0 } else { much }; let v = g * if s == SideId::P1 { v } else { 1.0 - v }; let x = &mut hands.get_mut(&id(*n, s, hand(s))).unwrap()[i]; x.n += g; x.w += v; let y = x.key;
            if s == me && ours == 0 { continue }
            let all = &mut nodes[*n as usize].all[s.index()]; match all.iter_mut().find(|x| x.0 == y) { Some(x) => { x.1 += g; x.2 += v } None => all.push((y, g, v)) }
        } } }
    }
    let arms = &hands[&id(0, me, 0)]; let n: f32 = arms.iter().map(|x| x.n).sum::<f32>().max(1.0); let mut m: Vec<(SlotAction, f32, f32)> = arms.iter().map(|x| (x.a, x.n / n, x.w / x.n.max(1.0))).collect(); m.sort_by(|a, b| b.1.total_cmp(&a.1));
    Found { value: arms.iter().map(|x| x.w).sum::<f32>() / n, mix: m, iters: done, nodes: nodes.len(), depth: deep as f32 / done.max(1) as f32, rolls: 0 }
}
