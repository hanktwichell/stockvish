//! Choices played out to the end of the game by searching players who see only what a player sees (`room` measures with it, `deep` plays with it).
use crate::{game::*, guess::Guess, mix, player::Player, search::key, world::{world, Known}};
use pikapro::*;
use pikapro_teams::random_battle::RandomSet;
use pikapro_view::OwnOverlay;
pub fn hides(s: &[RandomSet]) -> bool { s.iter().any(|x| x.ability == pikapro_data::gen9::abilities::ILLUSION) }
/// The game as `me` may take it to be, the foe having these sets: both sides know what they have seen.
/// (`base` keeps no log: without turning it on here nobody would see anything of what follows.)
pub fn rebuilt(x: &Game, me: SideId, sets: &[RandomSet], base: &Battle, seed: u64) -> Game {
    let foe = me.foe(); let mut b = world(&x.known[me.index()], sets, None, base, seed); b.drain_events().count(); b.set_logging(true); let met = x.known[me.index()].foe().mons.len();
    let mut known = x.known.clone(); let plain = |k: &mut Known| { k.story = None; k.read = Default::default(); for (i, r) in k.log.sides[foe.index()].row_of_id.iter_mut().enumerate() { *r = if i < met { i as u8 } else { u8::MAX } } }; for k in &mut known { plain(k) }
    let k = &mut known[foe.index()]; k.team = Default::default(); k.request(OwnOverlay::from_battle(&b, foe)); let mut all = x.sets.clone(); all[foe.index()] = sets.to_vec(); Game { b, known, sets: all }
}
pub fn end(pl: &Player, mut x: Game, me: SideId, base: &Battle, z: u64) -> f32 { let mut step = 0u64; loop {
    if x.b.is_over() { return match x.b.result().unwrap().winner { Some(s) => (s == me) as u8 as f32, None => 0.5 } } step += 1;
    let c = SideId::BOTH.map(|s| x.asked(s).then(|| pl.choose(&x.known[s.index()], &|| x.truth(s), &x.b, base, mix(z ^ step << 8 ^ (s.index() as u64) << 4)))); x.play(c)
} }
/// FIT=W,A,B,C, as `train/room.py` writes it: what the games weigh, and how SPEC's own figures tell a choice's shortfall to the first: A + B x win chance + C x share.
fn fit() -> [f32; 4] { static F: std::sync::OnceLock<[f32; 4]> = std::sync::OnceLock::new(); *F.get_or_init(|| { let v: Vec<f32> = std::env::var("FIT").expect("FIT=W,A,B,C").split(',').map(|x| x.parse().unwrap()).collect(); v.try_into().unwrap() }) }
/// SPEC's choice, corrected by games: its first choice and up to `top` - 1 others it gave 2% of its lines are played out `times` times by `play`, sharing guess, reply and luck; what the games say of the
/// difference to the first and what SPEC's own figures say of it are weighed by `fit`. Between turns only. Besides it SPEC's own first choice; None where a game broke off.
pub fn choose(spec: &Player, play: &Player, times: usize, top: usize, x: &Game, me: SideId, base: &Battle, y: u64) -> Option<(Choice, Choice)> {
    let k = &x.known[me.index()]; let f = spec.think(k, &|| x.truth(me), &x.b, base, y); let first = Choice::single(f.mix[0].0);
    if !x.asked(me.foe()) || x.b.legal_actions(me).slot(0).len() < 2 || !matches!(k.own.request, pikapro_view::OwnRequest::Move) { return Some((first, first)) }
    let mut acts: Vec<_> = f.mix.iter().enumerate().filter(|(i, m)| *i == 0 || m.1 >= 0.02).map(|(_, m)| (m.0, key(&x.b, me, m.0), m.1, m.2)).collect(); acts.truncate(top); if acts.len() < 2 { return Some((first, first)) }
    let mut won = vec![0f32; acts.len()]; let g0 = Guess::new(k); let mut r = BattleRng::new(Seed::fast(mix(y ^ 0x33)));
    for t in 0..times {
        let mut s = g0.draw(k, &mut r); while hides(&s) { s = g0.draw(k, &mut r) } let luck = mix(y ^ (t as u64 + 1) << 32); let foe = me.foe();
        let v: Vec<f32> = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| { let w = rebuilt(x, me, &s, base, luck); let reply = play.choose(&w.known[foe.index()], &|| w.truth(foe), &w.b, base, mix(luck ^ 5)); let m = *w.b.legal_actions(me);
            acts.iter().map(|(_, ky, ..)| { let c = *m.slot(0).iter().find(|a| key(&w.b, me, **a) == *ky)?; let mut q = w.clone(); q.b = w.b.fork(Seed::fast(mix(luck ^ 9))); let mut c2 = [None; 2]; c2[me.index()] = Some(Choice::single(c)); c2[foe.index()] = Some(reply); q.play(c2); Some(end(play, q, me, base, mix(luck ^ 11))) }).collect::<Option<_>>() })).ok().flatten()?;
        for (w, v) in won.iter_mut().zip(v) { *w += v }
    }
    // how far each falls short of the first
    let [w, a, b, c] = fit(); let short = |j: usize| if j == 0 { 0.0 } else { w * (won[0] - won[j]) / times as f32 + (1.0 - w) * (a + b * (acts[0].3 - acts[j].3) + c * (acts[0].2 - acts[j].2)) };
    let j = (0..acts.len()).min_by(|a, b| short(*a).total_cmp(&short(*b))).unwrap(); Some((Choice::single(acts[j].0), first))
}
