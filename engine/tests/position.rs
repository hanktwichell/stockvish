//! The engine's state parsing: guesses at hidden information leave our own side alone.
use vgc::position::{determinizations, from_json};

#[test]
fn determinizations_keep_our_side() {
    let text = std::fs::read_to_string(concat!(env!("CARGO_MANIFEST_DIR"), "/tests/data/cts_state.json")).unwrap();
    let v: serde_json::Value = serde_json::from_str(&text).unwrap();
    let base = from_json(&v).unwrap();
    let dets = determinizations(&v, 8, 3).unwrap();
    assert_eq!(dets.len(), 8);
    let mut differ = 0;
    for d in &dets {
        for i in 0..4 {
            let (a, b) = (&base.battle.sides[0].mons[i], &d.battle.sides[0].mons[i]);
            assert_eq!((a.species, a.item, a.ability, a.moves, a.stats, a.hp), (b.species, b.item, b.ability, b.moves, b.stats, b.hp));
        }
        let o = &d.battle.sides[1];
        let ob = &base.battle.sides[1];
        // revealed actives stay, and keep their revealed moves
        assert_eq!(o.mons[o.active[0] as usize].species, ob.mons[ob.active[0] as usize].species);
        if (0..4).any(|i| o.mons[i].item != ob.mons[i].item || o.mons[i].moves != ob.mons[i].moves || o.mons[i].species != ob.mons[i].species) {
            differ += 1;
        }
    }
    assert!(differ >= 5, "guesses should differ from the likeliest set, {differ} of 8 did");
}

/// The last move reaches the battle: Encore has a target move, and a Choice item the sender couldn't know of locks.
#[test]
fn last_move_and_choice_lock() {
    let mon = |sp: &str, item: &str, moves: [&str; 4], active: Option<u8>, vol: &[&str]| {
        serde_json::json!({"species": sp, "baseSpecies": sp, "ability": "", "item": item, "moves": moves, "hpPercent": 100,
            "active": active, "fainted": false, "volatiles": vol, "revealed": true, "brought": 1})
    };
    let state = |item: &str, vol: &[&str]| {
        let side = |v: &[&str]| serde_json::json!({"conditions": {}, "megaUsed": false, "pokemon": [
            mon("basculegion", item, ["wavecrash", "lastrespects", "aquajet", "protect"], Some(0), v),
            mon("whimsicott", "mentalherb", ["encore", "moonblast", "tailwind", "protect"], Some(1), &[]),
        ]});
        serde_json::json!({"request": "move", "side": 0, "turn": 2, "field": {}, "sides": [side(&[]), side(vol)]})
    };
    let read = |item: &str, vol: &[&str]| from_json(&state(item, vol)).unwrap().battle.sides[1].mons[0];
    let id = vgc::dex::dex().move_id("wavecrash");
    let m = read("lifeorb", &["lastmove:wavecrash", "fakeoutused"]);
    assert_eq!((m.last_move, m.vol.choice_lock), (id, None));
    assert_eq!(read("choicescarf", &["lastmove:wavecrash", "fakeoutused"]).vol.choice_lock, id);
    assert_eq!(read("choicescarf", &[]).vol.choice_lock, None);
    // Encore at a foe that has moved is worth a look; at one that hasn't, it isn't
    let p = vgc::state::Pos::new(0, 1);
    for (vol, useless) in [(&["lastmove:wavecrash"][..], false), (&[][..], true)] {
        let b = from_json(&state("lifeorb", vol)).unwrap().battle;
        let o = vgc::sim::choice::SlotChoice::Move { slot: 0, target: 1, mega: false };
        assert_eq!(vgc::search::slot_useless(&b, p, &o), useless);
    }
}

/// What the harness says about the field and an active Pokémon beyond its set reaches the battle: Unburden's doubled
/// Speed after the item went on an earlier turn, Supreme Overlord's count, entry hazards.
#[test]
fn earlier_turns_carry_over() {
    use vgc::state::Pos;
    let text = std::fs::read_to_string(concat!(env!("CARGO_MANIFEST_DIR"), "/tests/data/cts_state.json")).unwrap();
    let mut v: serde_json::Value = serde_json::from_str(&text).unwrap();
    // Sneasler (our third) takes Incineroar's place, its item gone
    v["sides"][0]["pokemon"][0]["active"] = serde_json::Value::Null;
    v["sides"][0]["pokemon"][2]["active"] = 0.into();
    v["sides"][0]["pokemon"][2]["item"] = "".into();
    let speed = |v: &serde_json::Value| from_json(v).unwrap().battle.speed(Pos::new(0, 0));
    let before = speed(&v);
    v["sides"][0]["pokemon"][2]["volatiles"] = serde_json::json!(["itemlost", "fallen2"]);
    assert_eq!(speed(&v), 2 * before);
    v["sides"][0]["conditions"] = serde_json::json!({"stealthrock": 1, "spikes": 2, "toxicspikes": 1, "stickyweb": 1});
    let b = from_json(&v).unwrap().battle;
    assert_eq!(b.m(Pos::new(0, 0)).vol.fallen, 2);
    let c = &b.sides[0].cond;
    assert_eq!((c.stealth_rock, c.spikes, c.toxic_spikes, c.sticky_web), (true, 2, 1, true));
}

/// What a regular did on turn 1 before moves the model toward it: only on turn 1, only with those leads, by whom the
/// move was aimed at.
#[test]
fn openings_move_the_model() {
    use vgc::search::human::{model, Openings, OPENINGS};
    use vgc::state::Pos;
    let mon = |sp: &str, moves: [&str; 4], active: Option<u8>| {
        serde_json::json!({"species": sp, "baseSpecies": sp, "ability": "", "item": "", "moves": moves, "hpPercent": 100,
            "active": active, "fainted": false, "volatiles": [], "revealed": true, "brought": 1})
    };
    let state = |turn: u32| {
        let side = || serde_json::json!({"conditions": {}, "megaUsed": false, "pokemon": [
            mon("incineroar", ["fakeout", "flareblitz", "partingshot", "protect"], Some(0)),
            mon("whimsicott", ["encore", "moonblast", "tailwind", "protect"], Some(1)),
            mon("garchomp", ["earthquake", "dragonclaw", "rockslide", "protect"], None),
        ]});
        serde_json::json!({"request": "move", "side": 0, "turn": turn, "field": {}, "sides": [side(), side()]})
    };
    let hm = model().unwrap();
    let game = serde_json::json!({"l": ["whimsicott", "incineroar"], "b": ["incineroar", "whimsicott"],
        "a": [["incineroar", "fakeout", "whimsicott", 0], ["whimsicott", "switch:garchomp", "", 0]]});
    let probs = |turn: u32, slot: usize, games: Option<serde_json::Value>| {
        let b = from_json(&state(turn)).unwrap().battle;
        let p = Pos::new(1, slot);
        let opts = b.slot_options(1, slot, false);
        OPENINGS.with(|o| *o.borrow_mut() = games.map(|g| (1, Openings::from_json(&g))));
        let q = hm.probs(&b, p, &opts);
        OPENINGS.with(|o| *o.borrow_mut() = None);
        (opts.iter().map(|x| format!("{x:?}")).collect::<Vec<_>>(), q)
    };
    let five = serde_json::json!([game, game, game, game, game]);
    let at = |r: &(Vec<String>, Vec<f32>), o: &str| r.1[r.0.iter().position(|x| x == o).unwrap()];
    let fo = |t: i8| format!("Move {{ slot: 0, target: {t}, mega: false }}");
    let (base, with) = (probs(1, 0, None), probs(1, 0, Some(five.clone())));
    assert!(at(&with, &fo(2)) > 0.75, "{:?}", with);
    assert!(at(&with, &fo(1)) < at(&base, &fo(1)));
    assert!((with.1.iter().sum::<f32>() - 1.0).abs() < 1e-4);
    assert!(at(&probs(1, 1, Some(five.clone())), "Switch(2)") > 0.75);
    // another turn, or other leads: the model's own
    assert_eq!(probs(2, 0, None).1, probs(2, 0, Some(five)).1);
    let mut other = game.clone();
    other["l"] = serde_json::json!(["garchomp", "incineroar"]);
    assert_eq!(base.1, probs(1, 0, Some(serde_json::json!([other]))).1);
    // unreadable entries are left out
    assert!(Openings::from_json(&serde_json::json!([{"l": ["nobody", "incineroar"], "b": [], "a": []}, 3])).games.is_empty());
}

/// Habits from turn 2 on: a move chosen more than usual rises, one never chosen falls, and turn 2 follows its record.
#[test]
fn habits_move_the_model() {
    use vgc::search::human::{model, Habits, HABITS};
    use vgc::state::Pos;
    let mon = |sp: &str, moves: [&str; 4], active: Option<u8>| {
        serde_json::json!({"species": sp, "baseSpecies": sp, "ability": "", "item": "", "moves": moves, "hpPercent": 100,
            "active": active, "fainted": false, "volatiles": [], "revealed": true, "brought": 1})
    };
    let side = || serde_json::json!({"conditions": {}, "megaUsed": false, "pokemon": [
        mon("incineroar", ["fakeout", "flareblitz", "partingshot", "protect"], Some(0)),
        mon("whimsicott", ["encore", "moonblast", "tailwind", "protect"], Some(1)),
        mon("garchomp", ["earthquake", "dragonclaw", "rockslide", "protect"], None),
    ]});
    let probs = |turn: u16, of: u16, h: serde_json::Value| {
        let b = from_json(&serde_json::json!({"request": "move", "side": 0, "turn": turn, "field": {}, "sides": [side(), side()]})).unwrap().battle;
        let p = Pos::new(1, 0);
        let opts = b.slot_options(1, 0, false);
        HABITS.with(|o| *o.borrow_mut() = Some((1, Habits::from_json(&h, of))));
        let q = model().unwrap().probs(&b, p, &opts);
        HABITS.with(|o| *o.borrow_mut() = None);
        assert!((q.iter().sum::<f32>() - 1.0).abs() < 1e-4);
        let of = |s: u8| opts.iter().zip(&q).filter(|(o, _)| matches!(o, vgc::sim::choice::SlotChoice::Move { slot, .. } if *slot == s)).map(|x| x.1).sum::<f32>();
        [of(0), of(1), of(2), of(3)]
    };
    let h = serde_json::json!({"moves": {"incineroar": {"protect": 40, "flareblitz": 10}},
        "t2": [{"s": 1, "a": [["incineroar", "partingshot", "whimsicott", 0]]}]});
    let base = probs(3, 3, serde_json::json!({}));
    let with = probs(3, 3, h.clone());
    assert!(with[3] > 1.3 * base[3] && with[2] < base[2], "{base:?} {with:?}");
    // turn 2's record counts on turn 2 only, and habits for another turn not at all
    assert!(probs(2, 2, h.clone())[2] > probs(2, 2, serde_json::json!({"moves": h["moves"]}))[2]);
    assert_eq!(probs(3, 2, h), base);
}

/// Whole combinations of the unseen are drawn by their chances where the client sends them, for the opponent only.
#[test]
fn backs_are_drawn_whole() {
    let text = std::fs::read_to_string(concat!(env!("CARGO_MANIFEST_DIR"), "/tests/data/cts_state.json")).unwrap();
    let mut v: serde_json::Value = serde_json::from_str(&text).unwrap();
    let me = v["side"].as_u64().unwrap() as usize;
    let list = v["sides"][1 - me]["pokemon"].as_array().unwrap().clone();
    let shown = list.iter().filter(|p| p["revealed"] == true).count();
    let rest: Vec<usize> = (0..list.len()).filter(|&i| list[i]["revealed"] != true).collect();
    let left = 4 - shown;
    assert!(left >= 1 && rest.len() >= left + 1, "the state needs Pokémon still to be seen");
    let a: Vec<usize> = rest[..left].to_vec();
    let b: Vec<usize> = rest[rest.len() - left..].to_vec();
    // a combination that can't be (too many, or one already shown) is left out
    v["sides"][1 - me]["backs"] = serde_json::json!([[a, 0.2], [b, 0.8], [rest, 5.0]]);
    let dex = vgc::dex::dex();
    let names = |q: &vgc::position::Position| -> Vec<u16> { (0..4).map(|i| q.battle.sides[1 - me].mons[i].species as u16).collect() };
    let has = |q: &vgc::position::Position, c: &[usize]| {
        let n = names(q);
        c.iter().all(|&i| n.contains(&(dex.species_id(list[i]["species"].as_str().unwrap()).unwrap() as u16)))
    };
    let dets = determinizations(&v, 400, 7).unwrap();
    assert!(has(&dets[0], &b), "the first guess is the likeliest");
    let (na, nb) = (dets.iter().filter(|q| has(q, &a)).count(), dets.iter().filter(|q| has(q, &b)).count());
    assert_eq!(na + nb, 400);
    assert!((50..=112).contains(&na), "{na} of 400 with a chance of 0.2");
}

/// The move race (`search::MOVE_RACE`): the pick is the choice its values put first, a choice it left halfway included.
#[test]
fn move_race_ranks_the_best_moves() {
    use vgc::search::{MOVE_RACE, SearchParams, parse_move_race, search_multi};
    assert!(parse_move_race("x").is_none());
    let text = std::fs::read_to_string(concat!(env!("CARGO_MANIFEST_DIR"), "/tests/data/cts_state.json")).unwrap();
    let dets: Vec<_> = determinizations(&serde_json::from_str(&text).unwrap(), 4, 3).unwrap().into_iter().map(|p| p.battle).collect();
    let p = SearchParams { time_ms: 60_000, max_sims: 4000, threads: 1, seed: 7, human: 0.9, ..Default::default() };
    let run = |r: &str| {
        MOVE_RACE.with(|c| c.set(parse_move_race(r)));
        let x = search_multi(&dets, 0, &p);
        MOVE_RACE.with(|c| c.set(None));
        x
    };
    let raced_ok = |v: &[f32]| v.iter().all(|x| (-0.001..=1.001).contains(x));
    let (off, zero, on) = (run("0"), run("4/0.5/0"), run("4/0.5/1"));
    for r in [&zero, &on] {
        assert!((r.policy.iter().sum::<f32>() - 1.0).abs() < 1e-3);
        let top = (0..r.choices.len()).max_by(|&a, &b| r.row_values[a].partial_cmp(&r.row_values[b]).unwrap()).unwrap();
        assert_eq!(r.best(), r.choices[top]);
        assert!((0.0..=1.0).contains(&r.value));
        assert!(raced_ok(&r.row_values) && raced_ok(&r.row_worst));
        assert_eq!(r.choices.len(), off.choices.len());
    }
}

/// What we chose on turn 1 of earlier games with these leads on both sides is worth more after wins and less after
/// losses, in the search with the move race too.
#[test]
fn own_openings_move_our_choices() {
    use vgc::search::human::{own_opening_bonus, OwnOpenings, OWN_OPENINGS};
    let mon = |sp: &str, moves: [&str; 4], active: Option<u8>| {
        serde_json::json!({"species": sp, "baseSpecies": sp, "ability": "", "item": "", "moves": moves, "hpPercent": 100,
            "active": active, "fainted": false, "volatiles": [], "revealed": true, "brought": 1})
    };
    let state = |turn: u32| {
        let side = || serde_json::json!({"conditions": {}, "megaUsed": false, "pokemon": [
            mon("incineroar", ["fakeout", "flareblitz", "partingshot", "protect"], Some(0)),
            mon("whimsicott", ["encore", "moonblast", "tailwind", "protect"], Some(1)),
            mon("garchomp", ["earthquake", "dragonclaw", "rockslide", "protect"], None),
        ]});
        serde_json::json!({"request": "move", "side": 0, "turn": turn, "field": {}, "sides": [side(), side()]})
    };
    let four = ["incineroar", "whimsicott", "garchomp"];
    let game = |a: serde_json::Value, won: u8| serde_json::json!({"l": ["whimsicott", "incineroar"], "b": ["incineroar", "whimsicott"], "f": four, "a": a, "w": won});
    let lost = game(serde_json::json!([["incineroar", "fakeout", "whimsicott", 0], ["whimsicott", "tailwind", "", 0]]), 0);
    let won = game(serde_json::json!([["incineroar", "protect", "", 0], ["whimsicott", "moonblast", "incineroar", 0]]), 1);
    let past = |g: Vec<serde_json::Value>| Some((0, OwnOpenings::from_json(&serde_json::json!({"four": four, "games": g}))));
    let b = from_json(&state(1)).unwrap().battle;
    let mine = b.legal_choices(0, false);
    let at = |s: &str| mine.iter().position(|c| b.choice_string(0, c) == s).unwrap_or_else(|| panic!("{s}: {:?}", mine.iter().map(|c| b.choice_string(0, c)).collect::<Vec<_>>()));
    let set = |v| OWN_OPENINGS.with(|o| *o.borrow_mut() = v);
    let mixed: Vec<_> = (0..12).map(|i| if i % 2 == 0 { lost.clone() } else { won.clone() }).collect();
    set(past(mixed.clone()));
    let v = own_opening_bonus(&b, 0, &mine).unwrap();
    let (bad, half, good, new) = (v[at("move 1 2, move 3")], v[at("move 1 2, move 4")], v[at("move 4, move 2 1")], v[at("move 2 1, move 2 2")]);
    assert!(bad < half && half < new && new < good, "{bad} {half} {new} {good}");
    assert!(new == 0.0 && bad > -0.25 && good < 0.25);
    // the other target of the same move isn't what was played
    assert_eq!(v[at("move 1 1, move 4")], 0.0);
    // another turn, or never these leads: nothing
    assert!(own_opening_bonus(&from_json(&state(2)).unwrap().battle, 0, &mine).is_none());
    let mut other = lost.clone();
    other["b"] = serde_json::json!(["garchomp", "incineroar"]);
    set(past(vec![other]));
    assert!(own_opening_bonus(&b, 0, &mine).is_none());
    // the search values the losing choice lower than without the memory, by about the bonus, race or not
    use vgc::search::{parse_move_race, search_multi_with, SearchParams, MOVE_RACE};
    let bad = mine[at("move 1 2, move 3")];
    let value = |g: Option<(usize, OwnOpenings)>, race: Option<&str>| {
        set(g);
        MOVE_RACE.with(|c| c.set(race.and_then(parse_move_race)));
        let r = search_multi_with(&[b], 0, &SearchParams { time_ms: 60_000, max_sims: 30_000, seed: 3, threads: 1, human: 0.9, ..Default::default() }, &[bad]);
        MOVE_RACE.with(|c| c.set(None));
        set(None);
        r.row_values[r.choices.iter().position(|c| *c == bad).unwrap()]
    };
    let all_lost = || past(vec![lost.clone(); 10]);
    for race in [None, Some("2/0.5/0.6/40")] {
        let (with, without) = (value(all_lost(), race), value(None, race));
        assert!(with < without - 0.05, "{race:?}: {with} against {without}");
    }
}

/// Moves that only work because of what the same turn brings are worth a look: Aurora Veil as Froslass Mega Evolves into
/// Snow Warning (its teams' usual turn 1), Mega Salamence's Aerilate Double-Edge into a Ghost, Weather Ball in the sun.
#[test]
fn moves_that_the_turn_makes_work() {
    let mon = |sp: &str, ability: &str, item: &str, moves: [&str; 4], active: Option<u8>| {
        serde_json::json!({"species": sp, "baseSpecies": sp, "ability": ability, "item": item, "moves": moves, "hpPercent": 100,
            "active": active, "fainted": false, "volatiles": [], "revealed": true, "brought": 1})
    };
    let read = |ours: serde_json::Value, weather: &str| {
        let foes = serde_json::json!([
            mon("gholdengo", "goodasgold", "lifeorb", ["makeitrain", "shadowball", "nastyplot", "protect"], Some(0)),
            mon("kingambit", "defiant", "blackglasses", ["kowtowcleave", "suckerpunch", "ironhead", "protect"], Some(1)),
        ]);
        let side = |p: serde_json::Value| serde_json::json!({"conditions": {}, "megaUsed": false, "pokemon": p});
        let field = if weather.is_empty() { serde_json::json!({}) } else { serde_json::json!({"weather": weather, "weatherTurns": 4}) };
        from_json(&serde_json::json!({"request": "move", "side": 0, "turn": 1, "field": field, "sides": [side(ours), side(foes)]})).unwrap().battle
    };
    let useless = |b: &vgc::state::Battle, slot: u8, target: i8, mega: bool| {
        vgc::search::slot_useless(b, vgc::state::Pos::new(0, 0), &vgc::sim::choice::SlotChoice::Move { slot, target, mega })
    };
    let veil = ["auroraveil", "blizzard", "shadowball", "protect"];
    let partner = || mon("kingambit", "defiant", "chopleberry", ["kowtowcleave", "suckerpunch", "ironhead", "protect"], Some(1));
    let b = read(serde_json::json!([mon("froslass", "cursedbody", "froslassite", veil, Some(0)), partner()]), "");
    assert!(!useless(&b, 0, 0, true));
    let c = vgc::search::candidates(&b, 0);
    assert!(c.iter().any(|c| matches!(c.slots[0], vgc::sim::choice::SlotChoice::Move { slot: 0, mega: true, .. })), "{c:?}");
    // it really goes up
    let mut won = b;
    let mut rng = vgc::rng::Xoshiro::new(5);
    let mut cx = vgc::sim::Ctx::new(&mut rng);
    let foe = vgc::search::candidates(&b, 1)[0];
    vgc::search::advance(&mut won, &mut cx, [*c.iter().find(|c| matches!(c.slots[0], vgc::sim::choice::SlotChoice::Move { slot: 0, mega: true, .. })).unwrap(), foe]);
    assert!(won.sides[0].cond.aurora_veil > 0);
    // without the stone and with nobody to bring snow it still fails
    let b = read(serde_json::json!([mon("froslass", "cursedbody", "focussash", veil, Some(0)), partner()]), "");
    assert!(useless(&b, 0, 0, false));
    let b = read(serde_json::json!([mon("salamence", "intimidate", "salamencite", ["doubleedge", "dragonclaw", "tailwind", "protect"], Some(0)), partner()]), "");
    assert!(useless(&b, 0, 1, false) && !useless(&b, 0, 1, true));
    let b = read(serde_json::json!([mon("charizard", "solarpower", "choicescarf", ["weatherball", "heatwave", "solarbeam", "protect"], Some(0)), partner()]), "sunnyday");
    assert!(!useless(&b, 0, 1, false));
}

/// A guess at their set may name an item or ability this regulation doesn't have (the team book has a few): it counts as
/// not known, and the search goes on. In our own sets it is an error.
#[test]
fn unknown_guesses_are_not_known() {
    let text = std::fs::read_to_string(concat!(env!("CARGO_MANIFEST_DIR"), "/tests/data/cts_state.json")).unwrap();
    let v: serde_json::Value = serde_json::from_str(&text).unwrap();
    let us = v["side"].as_u64().unwrap_or(0) as usize;
    for (side, ok) in [(1 - us, true), (us, false)] {
        for (key, x) in [("item", "aguavberry"), ("ability", "noability")] {
            let mut v = v.clone();
            for p in v["sides"][side]["pokemon"].as_array_mut().unwrap() {
                p[key] = x.into();
                p.as_object_mut().unwrap().remove("inferred");
            }
            assert_eq!(from_json(&v).is_ok(), ok, "{key} of side {side}");
            assert_eq!(determinizations(&v, 4, 1).is_ok(), ok, "{key} of side {side}");
        }
    }
}

/// A caller can have plays valued that the search leaves out (the App's reviews: what was really played).
#[test]
fn asked_plays_get_a_value() {
    let mon = |sp: &str, item: &str, moves: [&str; 4], active: Option<u8>| {
        serde_json::json!({"species": sp, "baseSpecies": sp, "ability": "", "item": item, "itemKnown": true, "moves": moves, "hpPercent": 100,
            "active": active, "fainted": false, "volatiles": [], "revealed": true, "brought": 1})
    };
    let side = || serde_json::json!({"conditions": {}, "megaUsed": false, "pokemon": [
        mon("salamence", "salamencite", ["hypervoice", "tailwind", "dracometeor", "protect"], Some(0)),
        mon("whimsicott", "focussash", ["encore", "moonblast", "tailwind", "protect"], Some(1)),
        mon("garchomp", "lifeorb", ["earthquake", "dragonclaw", "rockslide", "protect"], None),
    ]});
    let mut state = serde_json::json!({"request": "move", "side": 0, "turn": 2, "field": {}, "sides": [side(), side()]});
    let ask = |s: &serde_json::Value, top: usize| -> Vec<String> {
        let r = vgc::advise::best(s, 150, 1, 1, top, 0.9);
        r["values"].as_array().unwrap_or_else(|| panic!("{r}")).iter().map(|v| v[0].as_str().unwrap().to_string()).collect()
    };
    // not Mega Evolving is left out of the search, unless asked for
    let odd = "move 1, move 2 1".to_string();
    let all = ask(&state, 1000);
    assert!(all.contains(&"move 1 mega, move 2 1".to_string()) && !all.contains(&odd), "{all:?}");
    state["plays"] = serde_json::json!([odd, "move 9, nonsense", 3]);
    let few = ask(&state, 2);
    assert!(few.contains(&odd) && few.len() <= 3, "{few:?}");
    assert_eq!(ask(&state, 1000).len(), all.len() + 1);
}

/// Revival Blessing: the "switch" its user is asked for picks a fainted Pokémon, one still in its slot included.
#[test]
fn a_revival_picks_a_fainted_one() {
    let mon = |sp: &str, moves: [&str; 4], active: Option<u8>, hp: u32| {
        serde_json::json!({"species": sp, "baseSpecies": sp, "ability": "", "item": "", "itemKnown": true, "moves": moves, "hpPercent": hp,
            "active": active, "fainted": hp == 0, "volatiles": [], "revealed": true, "brought": 1})
    };
    let side = |ally: u32, back: u32| serde_json::json!({"conditions": {}, "megaUsed": false, "pokemon": [
        mon("pawmot", ["doubleshock", "revivalblessing", "fakeout", "closecombat"], Some(0), 60),
        mon("garchomp", ["earthquake", "dragonclaw", "rockslide", "protect"], Some(1), ally),
        mon("whimsicott", ["encore", "moonblast", "tailwind", "protect"], None, back),
        mon("salamence", ["hypervoice", "tailwind", "dracometeor", "protect"], None, 0)]});
    let read = |ally, back, reviving: bool| {
        let mut v = serde_json::json!({"format": "gen9championsvgc2026regmd", "request": "switch", "side": 0, "turn": 5, "midTurn": true,
            "forceSwitch": [true, false], "field": {}, "sides": [side(ally, back), side(100, 100)]});
        if reviving {
            v["reviving"] = serde_json::json!([true, false]);
        }
        let b = from_json(&v).unwrap().battle;
        let mut c: Vec<String> = b.legal_choices(0, false).iter().map(|c| b.choice_string(0, c)).collect();
        c.sort();
        c
    };
    assert_eq!(read(0, 100, true), ["switch 2, pass", "switch 4, pass"]);
    assert_eq!(read(100, 0, true), ["switch 3, pass", "switch 4, pass"]); // nobody on the bench, still a choice
    assert_eq!(read(100, 100, false), ["switch 3, pass"]); // U-turn: only the ones who can fight
}

/// Random formats: levels, whole teams of six, guesses at the Pokémon not seen yet, Sleep Clause, and a transformed Ditto
/// (the copied Pokémon's stats and moves, its own HP).
#[test]
fn random_format_states() {
    let mon = |sp: &str, level: u8, ability: &str, item: &str, moves: &[&str], active: Option<u8>| {
        let p = 11;
        serde_json::json!({"species": sp, "baseSpecies": sp, "level": level, "ability": ability, "item": item, "moves": moves, "nature": "serious",
            "sp": {"hp": p, "atk": p, "def": p, "spa": p, "spd": p, "spe": p}, "hpPercent": 100, "active": active, "fainted": false,
            "volatiles": [], "revealed": active.is_some(), "brought": 1})
    };
    let garchomp = ["earthquake", "dragonclaw", "rockslide", "protect"];
    let mut ditto = mon("ditto", 56, "roughskin", "choicescarf", &["transform"], Some(0));
    ditto["transform"] = serde_json::json!({"species": "garchomp", "baseSpecies": "garchomp", "side": 1, "moves": garchomp, "pp": [5, 4, 5, 5]});
    let bench = ["milotic", "torkoal", "whimsicott", "kingambit"].map(|s| mon(s, 50, "", "leftovers", &["protect"], None));
    let mut ours = vec![ditto, mon("incineroar", 49, "intimidate", "sitrusberry", &["fakeout", "flareblitz"], Some(1))];
    ours.extend(bench.clone());
    let theirs = vec![mon("garchomp", 46, "roughskin", "lifeorb", &garchomp, Some(0)), mon("farigiraf", 50, "armortail", "sitrusberry", &["trickroom"], Some(1))];
    let guess = |last: &str| { let mut g = bench[..3].to_vec(); g.push(mon(last, 50, "", "leftovers", &["protect"], None)); g };
    let v = serde_json::json!({"request": "move", "side": 0, "turn": 2, "teamSize": 6, "cts": true, "field": {}, "sides": [
        {"conditions": {}, "megaUsed": false, "pokemon": ours},
        {"conditions": {}, "megaUsed": false, "pokemon": theirs, "unseen": [guess("kingambit"), guess("sinistcha")]}]});
    let d = vgc::dex::dex();
    let b = from_json(&v).unwrap().battle;
    assert!(b.sleep_clause);
    assert_eq!((b.sides[0].n, b.sides[1].n), (6, 6));
    let (copy, real) = (&b.sides[0].mons[0], &b.sides[1].mons[0]);
    assert_eq!((copy.species, copy.stats[1..].to_vec(), copy.moves, copy.ability), (real.species, real.stats[1..].to_vec(), real.moves, real.ability));
    assert_eq!((copy.pp, copy.level, real.level), ([5, 4, 5, 5], 56, 46));
    // Ditto's own HP at level 56: floor((2*48 + 31 + 21) * 56 / 100) + 66
    assert_eq!(copy.maxhp, 148 * 56 / 100 + 66);
    // it goes back to a Ditto when it leaves
    assert_eq!(copy.transformed.unwrap().species, d.species_id("ditto").unwrap());
    let seen: std::collections::HashSet<u16> = determinizations(&v, 24, 5).unwrap().iter().map(|x| x.battle.sides[1].mons[5].species as u16).collect();
    assert_eq!(seen.len(), 2, "both guesses at their last Pokémon come up");
    // and a turn can be searched
    let r = vgc::search::search_multi(&[b], 0, &vgc::search::SearchParams { time_ms: 200, ..Default::default() });
    assert!(!r.choices.is_empty());
}
