//! A battle continued from a set-up copy of its state goes on exactly as the battle itself.
use pikapro::*;
use singles::*;
/// The state without the numbers that rank effects by age: only their order matters.
fn plain(b: &Battle) -> BattleState { let mut s = *b.state(); for d in &mut s.sides { for p in d.team.iter_mut() { p.volatile_counters.ability_order = 0; p.volatile_counters.item_order = 0 } } s }
#[test]
fn set_up_goes_on_the_same() {
    let (mut points, mut bad) = (0, vec![]);
    for g in 0..1500u64 {
        let mut b = battle(g * 2, g * 2 + 1, g); let mut p = BattleRng::new(Seed::fast(!g)); let mut blank = battle(1, 2, 3);
        let mut turn = 0;
        while !b.is_over() {
            let req = SideId::BOTH.map(|s| b.request(s));
            // between turns only: replacements in the middle of a turn have a queue behind them
            if req.iter().all(|r| *r == Request::Move) && turn != b.turn() && p.random(3) == 0 {
                turn = b.turn(); points += 1;
                let seed = Seed::fast(mix(g ^ (turn as u64) << 40)); let mut x = b.fork(seed); blank.set_up(*b.state(), req, b.last_move(), seed); let mut y = blank.clone();
                let mut q = BattleRng::new(Seed::fast(turn as u64)); let mut at = 0;
                while !x.is_over() && at < 40 {
                    at += 1;
                    let mut refused = false;
                    for s in SideId::BOTH { let l = *x.legal_actions(s); if l.is_waiting() { continue; } let c = l.sample(&mut q); x.submit(s, c).unwrap(); refused |= y.submit(s, c).is_err(); }
                    if refused || plain(&x) != plain(&y) { bad.push((g, turn, at, if refused { "refused" } else { "state" })); break; }
                }
            }
            for s in SideId::BOTH { let l = *b.legal_actions(s); if !l.is_waiting() { let c = l.sample(&mut p); b.submit(s, c).unwrap(); } }
        }
    }
    println!("{points} positions, {} went another way: {:?}", bad.len(), &bad[..bad.len().min(12)]);
    assert!(bad.is_empty());
}
