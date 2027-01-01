//! Playing on: the best choices of a short search are each played to the end of the game by the policy, many times, and the results weighed together with the search's own figure (`deeds` measured that this chooses better).
use crate::{feat::feat, mix, net::Net, search::{key, Found}};
use pikapro::*;
use std::time::{Duration, Instant};

pub fn draw(q: &[f32], r: &mut BattleRng) -> usize { let mut u = r.random(1 << 24) as f32 / (1 << 24) as f32; let mut j = 0; while j + 1 < q.len() && u >= q[j] { u -= q[j]; j += 1 } j }
/// Every side asked draws from the policy.
pub fn step(b: &mut Battle, net: &Net, r: &mut BattleRng) {
    let need = SideId::BOTH.iter().any(|s| { let g = *b.legal_actions(*s); !g.is_waiting() && g.slot(0).len() > 1 }); let l = need.then(|| net.look(&feat(b)));
    let c = SideId::BOTH.map(|s| { let g = *b.legal_actions(s); if g.is_waiting() { return None } let o = g.slot(0); Some(if o.len() == 1 { o[0] } else { o[draw(&net.policy(l.as_ref().unwrap(), b, s, o), r)] }) });
    for s in SideId::BOTH { if let Some(a) = c[s.index()] { b.submit(s, Choice::single(a)).unwrap(); } }
}
/// Orders the search's choices anew: its win chance plus `weight` x n / (n + 48) x the share won of n games played on. World, foe's move and luck's seed are the same for every choice of a round. A choice that has fallen
/// too far behind is played on no more. Ends at `rolls` games or when `time` since `t0` is up; with one choice left at once. Adds the games played to nothing: `iters` stays the search's.
pub fn weigh(f: &mut Found, worlds: &[(f32, Battle)], me: SideId, net: &Net, weight: f32, rolls: usize, t0: Instant, time: Duration, seed: u64) {
    let Some(w0) = worlds.first() else { return }; let keys: Vec<u32> = f.mix.iter().map(|m| key(&w0.1, me, m.0)).collect();
    // what the search hardly looked at has no figure to speak of
    let mut on: Vec<usize> = (0..f.mix.len()).filter(|i| f.mix[*i].1 >= 0.01).collect(); let mut r = BattleRng::new(Seed::fast(mix(seed ^ 0x2011))); let (mut won, mut n, mut all) = (vec![0f32; f.mix.len()], vec![0f32; f.mix.len()], 0usize);
    let score = |i: usize, won: &[f32], n: &[f32], m: &[(SlotAction, f32, f32)]| if n[i] == 0.0 { m[i].2 } else { m[i].2 + weight * won[i] / (n[i] + 48.0) };
    let mut round = 0usize;
    'out: while on.len() > 1 && all < rolls {
        let w = &worlds[round % worlds.len()].1; round += 1; let luck = mix(seed ^ (round as u64) << 24 ^ 0x7011);
        let l = *w.legal_actions(me.foe()); let reply = (!l.is_waiting()).then(|| l.slot(0)[draw(&net.policy(&net.look(&feat(w)), w, me.foe(), l.slot(0)), &mut r)]);
        let m = *w.legal_actions(me); let mut res = [0f32; 24];
        for &i in on.iter().take(24) {
            let Some(a) = m.slot(0).iter().find(|a| key(w, me, **a) == keys[i]) else { continue 'out };
            let mut b = w.fork(Seed::fast(luck)); let mut v = BattleRng::new(Seed::fast(mix(luck + 1))); b.submit(me, Choice::single(*a)).unwrap(); if let Some(c) = reply { b.submit(me.foe(), Choice::single(c)).unwrap(); }
            while !b.is_over() { step(&mut b, net, &mut v) }
            res[i.min(23)] = match b.result().unwrap().winner { Some(s) => if s == me { 1.0 } else { 0.0 }, None => 0.5 };
            // a round cut short counts for none
            if t0.elapsed() >= time { break 'out }
        }
        for &i in on.iter().take(24) { won[i] += res[i.min(23)]; n[i] += 1.0; all += 1 }
        if round % 8 == 0 { let c = round as f32; let best = on.iter().map(|i| score(*i, &won, &n, &f.mix)).fold(f32::MIN, f32::max); let far = weight * c / (c + 48.0) * 1.3 / c.sqrt() + 0.01; on.retain(|i| best - score(*i, &won, &n, &f.mix) <= far) }
        if round > 20000 { break }
    }
    if all == 0 { return }
    // those dropped early lost to one that stayed; by the scores among those that stayed, then the search's order
    let mut o: Vec<usize> = (0..f.mix.len()).collect(); o.sort_by(|a, b| on.contains(b).cmp(&on.contains(a)).then(if on.contains(a) && on.contains(b) { score(*b, &won, &n, &f.mix).total_cmp(&score(*a, &won, &n, &f.mix)) } else { a.cmp(b) }));
    f.mix = o.iter().map(|i| f.mix[*i]).collect(); f.rolls = all;
}
