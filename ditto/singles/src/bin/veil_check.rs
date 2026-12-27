//! `veil_check GAMES SEED`: with our true sets in place of the foe's guess at them, a battle built from the foe's side of the story should offer both sides
//! the same choices as the true one. Counts the positions where it does not.
use pikapro::*;
use singles::{game::*, player::*, world::*, *};
fn main() {
    let a: Vec<String> = std::env::args().collect(); let base = battle(1, 2, 3); let pl = Player::new("rand"); let (mut n, mut bad, mut hp, mut own) = (0, 0, 0, 0);
    for g in 0..a[1].parse::<u64>().unwrap() {
        let z = mix(a[2].parse::<u64>().unwrap() ^ g << 16); let mut x = Game::new(mix(z), mix(z + 1), z + 2); let mut step = 0;
        while !x.b.is_over() { step += 1; for s in SideId::BOTH { if !x.asked(s) || !matches!(x.known[s.index()].own.request, pikapro_view::OwnRequest::Move) { continue }
            let k = &x.known[s.index()]; let mut o = k.clone(); o.watch = true; o.own.mons = Default::default(); let ours = { let v = pikapro_view::PlayerView::new(s, &k.log, &k.own); let t = &x.sets[s.index()]; let mut q: Vec<(u8, usize)> = (0..t.len()).map(|i| (v.own_row(i as u8).unwrap_or(10 + i as u8), i)).collect(); q.sort(); q.iter().map(|y| t[y.1].clone()).collect::<Vec<_>>() };
            let b = both(&o, &ours, &x.truth(s), None, &base, z); n += 1;
            let set = |b: &Battle, s: SideId| { let t = &b.state().side(s).team; let mut v: Vec<(u32, bool)> = b.legal_actions(s).slot(0).iter().map(|a| match a { SlotAction::Move { index, gimmick, .. } => (t[0].moves[*index as usize].id.0 as u32, gimmick.is_some()), SlotAction::Switch(i) => (10000 + t[*i as usize].base_species.0 as u32, false), _ => (0, false) }).collect(); v.sort(); v };
            if SideId::BOTH.iter().any(|s| set(&b, *s) != set(&x.b, *s)) { bad += 1; if bad < 6 { println!("game {g} step {step} side {s:?}\n  {:?}\n  {:?}\n  {:?}\n  {:?}", set(&b, s), set(&x.b, s), set(&b, s.foe()), set(&x.b, s.foe())) } }
            let w = pl.worlds(k, &|| unreachable!(), &base, z ^ step); if set(&w[0].1, s) != set(&x.b, s) { own += 1; if own < 6 { println!("our own choices, game {g} step {step} side {s:?}\n  {:?}\n  {:?}", set(&w[0].1, s), set(&x.b, s)) } }
            if b.state().side(s).team[0].hp != x.b.state().side(s).team[0].hp { hp += 1 }
        } let c = SideId::BOTH.map(|s| x.asked(s).then(|| pl.choose(&x.known[s.index()], &|| x.truth(s), &x.b, &base, mix(z ^ step << 8 ^ s.index() as u64)))); x.play(c) }
    }
    println!("{n} positions, {bad} with other choices, {hp} with other HP of ours; {own} where a guessed battle offers us other choices");
}
