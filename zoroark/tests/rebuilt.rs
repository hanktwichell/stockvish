//! In a game rebuilt from what a player knows, both sides go on seeing what happens (it once kept no log, and everyone played on blind).
use pikapro::*;
use singles::{game::*, played::*, *};
#[test]
fn players_of_a_rebuilt_game_see_what_happens() {
    let base = battle(1, 2, 3); let mut games = 0;
    for g in 0..60u64 {
        let mut x = Game::new(mix(g), mix(g + 1000), g); if x.sets.iter().any(|s| hides(s)) { continue } let mut p = BattleRng::new(Seed::fast(!g));
        for _ in 0..3 { let c = SideId::BOTH.map(|s| x.asked(s).then(|| x.b.legal_actions(s).sample(&mut p))); x.play(c) }
        if !SideId::BOTH.iter().all(|s| x.asked(*s) && matches!(x.known[s.index()].own.request, pikapro_view::OwnRequest::Move)) { continue }
        for me in SideId::BOTH { let mut w = rebuilt(&x, me, &x.truth(me), &base, g); games += 1; let mut steps = 0;
            while !w.b.is_over() && steps < 60 { steps += 1; let c = SideId::BOTH.map(|s| w.asked(s).then(|| w.b.legal_actions(s).sample(&mut p))); w.play(c); if w.b.is_over() { break }
                for k in &w.known { assert_eq!(k.log.turn, w.b.turn());
                    for s in SideId::BOTH { let side = w.b.state().side(s); let d = k.log.side(s); let gone = side.team.iter().filter(|p| p.hp == 0).count(); assert_eq!(d.fainted as usize, gone);
                        if let (Some(i), Some((_, m))) = (side.active[0], d.active(0)) { let p = &side.team[i as usize]; if p.hp > 0 && p.illusion.is_none() { let (a, b) = (p.hp as f32 / p.stats[pikapro_data::Stat::Hp] as f32, m.hp.hp as f32 / m.hp.max.max(1) as f32); assert!((a - b).abs() < 0.02, "HP {a} seen as {b}") } } } } }
        }
    }
    assert!(games > 40, "{games}");
}
