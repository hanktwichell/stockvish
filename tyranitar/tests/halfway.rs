use tyranitar::{battle::*, team::parse_teams};
/// Brings in the last Pokémon on the bench and keeps what it saw the first time
struct Look(Option<(Battle, usize, u8)>);
impl Replacer for Look { fn replace(&mut self, b: &Battle, p: usize) -> u8 { let to = b.bench(p >> 1).last().unwrap_or(NONE); if self.0.is_none() { self.0 = Some((*b, p, to)); } to } }

/// A turn stopped at a switch in its middle and taken up again ends as the turn played in one go
#[test]
fn a_turn_goes_on_after_a_switch_in_its_middle() {
    let teams = parse_teams(include_str!("../teams/ours.txt"), "t").0; let mut n = 0; let mut moved = 0;
    for (k, t) in teams.iter().enumerate() { let m: Vec<Mon> = t.sets.iter().map(Mon::new).collect();
        for lead in 0..m.len() { let four: Vec<Mon> = (0..4).map(|i| m[(lead + i) % m.len()]).collect();
            for slot in 0..4u8 { for seed in 0..12u64 { let mut b = Battle::new(&four, &four, Dice::Keyed(seed + 100 * k as u64)); b.start(&mut First); let acts = [Act::Move { slot, target: 2, mega: false }, Act::Move { slot: (seed % 4) as u8, target: 3, mega: false }, Act::Move { slot: (seed / 4) as u8, target: 0, mega: false }, Act::Move { slot, target: 1, mega: false }];
                let mut look = Look(None); let turn = b.turn; b.play_turn(acts, &mut look); let Some((mut g, p, to)) = look.0 else { continue }; if g.up(p) == false || g.turn != turn { continue; }
                g.halfway(); let mut picks = [NONE; 4]; picks[p] = to; let before = g; g.send(picks, &mut Look(None)); n += 1;
                assert_eq!((g.turn, g.winner), (b.turn, b.winner)); for s in 0..2 { assert_eq!(g.sides[s].act, b.sides[s].act); for i in 0..4 { assert_eq!((g.sides[s].mons[i].hp, g.sides[s].mons[i].status, g.sides[s].mons[i].v.boosts), (b.sides[s].mons[i].hp, b.sides[s].mons[i].status, b.sides[s].mons[i].v.boosts)); moved += (g.sides[s].mons[i].hp != before.sides[s].mons[i].hp) as u32; } } } } } }
    assert!(n > 50 && moved > 50, "{n} turns with a switch in the middle, {moved} changes after it");
}
