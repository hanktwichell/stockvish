use tyranitar::{battle::*, bring::*, dex::dex, meta::*, opt::*, pilot::*, rng::Rng, team::*};

const PASTE: &str = "=== [gen9championsvgc2026regmd] test ===\n
Garchomp @ Life Orb\nAbility: Rough Skin\nEVs: 2 HP / 32 Atk / 32 Spe\nJolly Nature\n- Earthquake\n- Dragon Claw\n- Rock Slide\n- Protect\n
Incineroar @ Sitrus Berry\nAbility: Intimidate\nEVs: 32 HP / 2 Atk / 32 SpD\nCareful Nature\n- Fake Out\n- Flare Blitz\n- Parting Shot\n- Knock Off\n
Rillaboom @ Assault Vest\nAbility: Grassy Surge\nEVs: 32 HP / 32 Atk / 2 SpD\nAdamant Nature\n- Fake Out\n- Grassy Glide\n- Wood Hammer\n- U-turn\n
Whimsicott @ Focus Sash\nAbility: Prankster\nEVs: 2 HP / 32 SpA / 32 Spe\nTimid Nature\n- Tailwind\n- Moonblast\n- Encore\n- Protect\n
Tyranitar @ Tyranitarite\nAbility: Sand Stream\nEVs: 32 HP / 32 Atk / 2 SpD\nAdamant Nature\n- Rock Slide\n- Knock Off\n- Low Kick\n- Protect\n
Milotic @ Leftovers\nAbility: Competitive\nEVs: 32 HP / 32 SpA / 2 SpD\nModest Nature\n- Muddy Water\n- Ice Beam\n- Recover\n- Protect\n";
fn team() -> Team { let (mut t, e) = parse_teams(PASTE, "x"); assert!(e.is_empty(), "{e:?}"); t.remove(0) }

#[test] fn champions_stats() {
    let t = team(); let g = Mon::new(&t.sets[0]); // base 108/130/95/80/85/102
    assert_eq!(g.stats, [185, 182, 115, 90, 105, 169]);
    let m = Mon::new(&t.sets[4]); assert!(m.mega != u16::MAX && m.mega_stats[0] == m.stats[0] && m.mega_stats[1] > m.stats[1]);
}
#[test] fn pastes_survive_a_round_trip() { let t = team(); let (u, e) = parse_teams(&t.paste(), "x"); assert!(e.is_empty()); assert_eq!(t.sets, u[0].sets); }
#[test] fn same_dice_same_game() {
    let t = team(); let m: Vec<Mon> = t.sets.iter().map(Mon::new).collect(); let (a, b) = ([m[0], m[1], m[2], m[3]], [m[4], m[5], m[2], m[1]]);
    for s in 0..20 { assert_eq!(play(&a, &b, s, [&WEIGHTS; 2], [FULL; 2]), play(&a, &b, s, [&WEIGHTS; 2], [FULL; 2])); }
}
/// A point in a stat nothing uses must not change a game: that is what pairing rests on
#[test] fn an_idle_point_changes_nothing() {
    let t = team(); let mut alt = t.clone(); alt.sets[0].spread.sp[SPA] = 1; let f = |t: &Team| t.sets.iter().take(4).map(Mon::new).collect::<Vec<_>>(); let foe: Vec<Mon> = t.sets[2..6].iter().map(Mon::new).collect();
    // Garchomp's Attack stays its better stat, and none of its moves are special
    let same = (0..200).filter(|&s| play(&f(&t), &foe, s, [&WEIGHTS; 2], [FULL; 2]) == play(&f(&alt), &foe, s, [&WEIGHTS; 2], [FULL; 2])).count(); assert_eq!(same, 200);
}
#[test] fn protect_blocks_and_fails_twice() {
    let t = team(); let m: Vec<Mon> = t.sets.iter().map(Mon::new).collect(); let mut b = Battle::new(&[m[3], m[5]], &[m[0], m[1]], Dice::Fixed(0.5)); b.start(&mut First); let hp = b.m(0).hp;
    let act = |slot, target| Act::Move { slot, target, mega: false };
    b.play_turn([act(3, 0), act(3, 1), act(1, 0), act(1, 1)], &mut First); assert_eq!(b.m(0).hp, hp);
    b.play_turn([act(3, 0), act(3, 1), act(1, 0), act(1, 1)], &mut First); assert!(b.m(1).hp < b.m(1).stats[0]);
}
#[test] fn ninety_ways_to_bring_four() { assert_eq!(plans(6).len(), 90); }
#[test] fn days() { assert_eq!(day("1970-01-01"), 0); assert_eq!(day("2026-12-20") - day("2026-11-20"), 30); assert_eq!(day("2028-03-01") - day("2028-02-28"), 2); }
#[test] fn the_past_only() {
    let m = Meta::load().unwrap(); let asof = day("2026-10-20"); let mut cut = m.events.clone(); cut.retain(|e| day(&e.date) < asof);
    let (a, b) = (usage(&m.events, asof, "M-C", PARAMS), usage(&cut, asof, "M-C", PARAMS)); assert_eq!(a.len(), b.len()); for (k, v) in &a { assert!((v - b[k]).abs() < 1e-12); }
}
#[test] fn the_field_follows_usage() {
    let m = Meta::load().unwrap(); let u = usage(&m.events, day(&m.latest().date) + 1, "M-D", PARAMS); let f = m.field(&u, 400, 3, &|_| true); assert_eq!(f.len(), 400);
    for k in ["rillaboom", "sneasler", "heatran", "incineroar"] { let id = dex().species(k).unwrap(); let got = f.iter().filter(|t| t.sets.iter().any(|s| s.species == id)).count() as f64 / 400.0; assert!((got - u[k]).abs() < 0.07, "{k}: {got} for {}", u[k]); }
    for t in &f { for s in &t.sets { assert!(s.spread.legal()); } }
}
#[test] fn proposals_are_legal_and_the_locked_stay() {
    let m = Meta::load().unwrap(); let t = team(); let u = usage(&m.events, day(&m.latest().date) + 1, "M-D", PARAMS); let (f, h) = (m.field(&u, 24, 1, &|_| true), m.field(&u, 24, 2, &|_| true));
    let rock = dex().species("tyranitar").unwrap(); let b = Budget { rounds: 3, games: 600, confirm: 600, scout: 16, threads: 2, block: 6, width: FULL };
    let r = optimize(&t, &f, &h, &|s| m.seen(s).into_iter().map(|x| x.0).collect(), &|s| s.species == rock, &Prior::flat(0.15), b, 1, &mut |_| {});
    assert_eq!(r.members.len(), 6); for v in &r.members { assert!(v.new.legal(), "{:?}", v.new); if v.set.species == rock { assert_eq!(v.new, v.set.spread); } }
    let mut x = Rng::new(1); assert!(x.f() < 1.0);
}
