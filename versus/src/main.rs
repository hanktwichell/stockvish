//! `versus TEAMS OUT.jsonl [games=10] [threads=4] [seed=1] [dragonite=SPEC] [width=ONE:JOINT:ROUNDS[:deep]] [scout=N] [only=I,J]`
//!
//! Dragonite (engine/'s arena player) against Tyranitar (tyranitar/'s pilot) for every ordered pairing of the teams in
//! TEAMS: Dragonite plays team I and Tyranitar team J, mirrors included. engine/'s simulator is the referee. Both see
//! both full teams. Each pairing's games alternate who is player 1. One JSON line a game is appended to OUT; games already
//! in it are skipped, so an interrupted run carries on. Each game's replay goes to OUT with `.replays.jsonl` for `.jsonl`.
mod convert;
use std::collections::HashSet;
use std::io::Write;
use std::sync::{atomic::{AtomicUsize, Ordering}, Mutex};
use std::time::Instant;
use tyranitar::battle as tb;
use tyranitar::pilot::{self, Bench, Weights, Width, WEIGHTS};
use vgc::rng::Xoshiro;
use vgc::search::player::{from_spec, Player};
use vgc::sim::choice::{Choice, SlotChoice, TeamChoice};
use vgc::sim::Ctx;
use vgc::state::*;

struct Tyranitar { full: [Vec<tb::Mon>; 2], base: Option<[[tb::Mon; 4]; 2]>, chart: pilot::Chart, width: Width, seed: u64, scout: usize, asked: u32, off: Vec<String>, disagree: Vec<String>, think: f64, moves: u32, slowest: f64 }
impl Tyranitar {
    fn new(teams: [&tyranitar::team::Team; 2], width: Width, seed: u64, scout: usize) -> Self {
        Tyranitar { full: teams.map(|t| t.sets.iter().map(tb::Mon::new).collect()), base: None, chart: [[[0.0; 4]; 4]; 2], width, seed, scout, asked: 0, off: vec![], disagree: vec![], think: 0.0, moves: 0, slowest: 0.0 }
    }
    fn preview(&mut self, side: usize) -> [u8; 4] {
        let m = tyranitar::bring::scout(&self.full[0], &self.full[1], self.scout, self.seed);
        m.draw(side, &mut tyranitar::rng::Rng::new(self.seed ^ 0x5EED))
    }
    /// Both sides' picks, once they are known
    fn start(&mut self, picks: [TeamChoice; 2]) {
        let b = [tyranitar::bring::pick(&self.full[0], &picks[0].0), tyranitar::bring::pick(&self.full[1], &picks[1].0)];
        self.chart = pilot::chart(&b[0], &b[1]); self.base = Some(b);
    }
    fn choose(&mut self, b: &Battle, side: usize) -> Choice {
        let base = self.base.as_ref().unwrap();
        let mut g = convert::position(b, base, self.seed);
        if b.request != RequestKind::Move {
            let legal = b.legal_choices(side, false);
            if legal.len() == 1 { return legal[0]; }
            let mut r = Bench(&self.chart); let mut c = Choice::PASS;
            for k in 0..2 { if b.switch_mask[side] >> k & 1 == 1 { let i = tb::Replacer::replace(&mut r, &g, side * 2 + k); if i != tb::NONE { c.slots[k] = SlotChoice::Switch(i); g.sides[side].act[k] = i; } } }
            if legal.contains(&c) { return c; }
            self.off.push(format!("t{} replacement {:?}", b.turn, c)); return legal[0];
        }
        // how often the two simulators disagree on what a Pokémon may do (a check on the conversion)
        for k in 0..2 { let p = Pos::new(side, k); if b.is_active_alive(p) && !b.m(p).vol.recharge && !b.m(p).vol.commanding {
            let (x, y) = (convert::usable(b, p), g.usable(side * 2 + k)); let (f, h) = (b.can_choose_switch(p), !g.trapped(side * 2 + k));
            if x != y || (b.switchable(side).next().is_some() && f != h) { let m = b.m(p); self.disagree.push(format!("t{} {} moves {x:04b}/{y:04b} switch {f}/{h} last {:?} lock {:?} item {}", b.turn, m.name(), m.last_move.map(|z| &vgc::dex::dex().mv(z).id), m.vol.choice_lock.is_some(), vgc::dex::dex().item(m.item).id)); } } }
        let t0 = Instant::now();
        let w: &Weights = &WEIGHTS;
        let acts = pilot::choose(&g, &self.chart, [w, w], [self.width; 2]);
        let el = t0.elapsed().as_secs_f64(); self.think += el; self.moves += 1; self.slowest = self.slowest.max(el);
        let mut c = Choice::PASS;
        for k in 0..2 {
            let opts = b.slot_options(side, k, false); let a = acts[side * 2 + k]; self.asked += 1;
            c.slots[k] = convert::action(side, k, a, &opts).unwrap_or_else(|| {
                let m = &b.m(Pos::new(side, k)); self.off.push(format!("t{} {} {:?} of {:?}", b.turn, m.name(), a, opts));
                // the same move at whatever target it takes, else the first option
                match a { tb::Act::Move { slot, .. } => opts.iter().find(|o| matches!(o, SlotChoice::Move { slot: s, mega: false, .. } if *s == slot)).copied().unwrap_or(opts[0]), _ => opts[0] }
            });
        }
        let clash = matches!(c.slots, [SlotChoice::Switch(x), SlotChoice::Switch(y)] if x == y) || matches!(c.slots, [SlotChoice::Move { mega: true, .. }, SlotChoice::Move { mega: true, .. }]);
        if clash { self.off.push(format!("t{} clash {:?}", b.turn, c)); return b.legal_choices(side, true)[0]; }
        c
    }
}

struct Opt { games: usize, threads: usize, seed: u64, spec: String, width: Width, scout: usize, only: Option<(usize, usize)>, log: bool }

/// Everything a replay shows that the log may leave out: each Pokémon [species, HP, max HP, status, item, boosts] in the
/// order brought, who is on the field, and what is up. Sides are the players' (0 = player 1).
fn snap(b: &Battle) -> serde_json::Value {
    let d = vgc::dex::dex(); let f = &b.field;
    let side = |s: usize| { let x = &b.sides[s]; let c = &x.cond;
        let up: Vec<String> = [("Tailwind", c.tailwind), ("Reflect", c.reflect), ("Light Screen", c.light_screen), ("Aurora Veil", c.aurora_veil), ("Safeguard", c.safeguard), ("Spikes", c.spikes), ("Toxic Spikes", c.toxic_spikes), ("Stealth Rock", c.stealth_rock as u8), ("Sticky Web", c.sticky_web as u8)]
            .iter().filter(|y| y.1 > 0).map(|y| y.0.to_string()).collect();
        let mons: Vec<_> = x.mons[..x.n as usize].iter().map(|m| { let bo: Vec<i8> = if m.active { (0..7).map(|i| m.boosts[i]).collect() } else { vec![] };
            serde_json::json!([d.sp(m.species).name, m.hp, m.maxhp, m.status.id(), if m.item == vgc::dex::NO_ITEM { "" } else { d.item(m.item).name.as_str() }, if bo.iter().any(|&z| z != 0) { bo } else { vec![] }]) }).collect();
        serde_json::json!({ "mons": mons, "active": x.active.map(|a| if a == NONE { -1 } else { a as i32 }), "up": up }) };
    let mut up = vec![]; if f.weather != Weather::None { up.push(f.weather.id()); } if f.terrain != Terrain::None { up.push(f.terrain.id()); } if f.trick_room > 0 { up.push("trickroom"); }
    serde_json::json!({ "turn": b.turn, "sides": [side(0), side(1)], "field": up })
}

fn game(names: &[String], v: &[(String, Vec<vgc::team::PokemonSet>)], t: &[tyranitar::team::Team], i: usize, j: usize, g: usize, o: &Opt) -> (serde_json::Value, serde_json::Value) {
    // Dragonite is player 1 in even games
    let ds = g % 2; let ts = 1 - ds;
    let seed = Xoshiro::new(o.seed.wrapping_mul(0x9E37_79B9) ^ ((i * 1000 + j) as u64) << 20 ^ (g as u64)).next_u64() >> 12;
    let at = |s: usize| if s == ds { i } else { j };
    let mut b = Battle::new([&v[at(0)].1, &v[at(1)].1]);
    let mut d: Box<dyn Player> = from_spec(&o.spec, seed ^ 0xD4A6);
    let mut y = Tyranitar::new([&t[at(0)], &t[at(1)]], o.width, seed ^ 0x7E44, o.scout);
    let mut rng = Xoshiro::new(seed);
    let t0 = Instant::now();
    let mut picks = [TeamChoice([0, 1, 2, 3]); 2];
    let x0 = Instant::now(); picks[ds] = d.team_preview(&b, ds); let dprev = x0.elapsed().as_secs_f64();
    let x0 = Instant::now(); picks[ts] = TeamChoice(y.preview(ts)); let yprev = x0.elapsed().as_secs_f64();
    // the replay: the simulator's log and the state after each step
    let mut lines: Vec<String> = vec![]; let mut replay = vec![]; let mut evals: Vec<(u16, f64)> = vec![];
    b.team_preview(&mut Ctx::with_log(&mut rng, &mut lines), picks);
    replay.push(serde_json::json!({ "log": std::mem::take(&mut lines), "state": snap(&b) }));
    y.start(picks);
    let (mut steps, mut dthink, mut dmoves, mut log) = (0, 0.0, 0u32, vec![]);
    while !b.ended && steps < 400 {
        steps += 1;
        let x0 = Instant::now(); let dc = d.choose(&b, ds); let el = x0.elapsed().as_secs_f64();
        if b.request == RequestKind::Move && el > 0.02 { dthink += el; dmoves += 1; }
        // Dragonite's own estimate of its result, as it chose this turn's moves
        if b.request == RequestKind::Move { if let Some(v) = d.last_value() { evals.push((b.turn, (v as f64 * 1000.0).round() / 1000.0)); } }
        let yc = y.choose(&b, ts);
        d.observe(&b, ds, yc);
        let c = if ds == 0 { [dc, yc] } else { [yc, dc] };
        if o.log { log.push(format!("t{} D: {} | T: {}", b.turn, b.choice_string(ds, &dc), b.choice_string(ts, &yc))); }
        b.choose(&mut Ctx::with_log(&mut rng, &mut lines), c);
        replay.push(serde_json::json!({ "log": std::mem::take(&mut lines), "state": snap(&b) }));
    }
    let who = |s: usize| if s == ds { "dragonite" } else { "tyranitar" };
    let brought = |s: usize| -> Vec<&str> { picks[s].0.iter().map(|&k| vgc::dex::dex().sp(v[at(s)].1[k as usize].species).name.as_str()).collect() };
    let mut r = serde_json::json!({
        "dragonite_team": names[i], "tyranitar_team": names[j], "i": i, "j": j, "game": g, "seed": seed, "p1": who(0),
        "winner": b.winner.map(|w| who(w as usize)), "turns": b.turn,
        "left": { "dragonite": b.pokemon_left(ds), "tyranitar": b.pokemon_left(ts) },
        "brought": { "dragonite": brought(ds), "tyranitar": brought(ts) },
        "seconds": (t0.elapsed().as_secs_f64() * 10.0).round() / 10.0,
        "think": { "dragonite_preview": dprev, "dragonite_move": dthink / dmoves.max(1) as f64, "tyranitar_preview": yprev, "tyranitar_move": y.think / y.moves.max(1) as f64, "tyranitar_slowest": y.slowest },
        "tyranitar_actions": y.asked, "tyranitar_replaced": y.off, "rule_disagreements": y.disagree, "eval": evals,
    });
    if o.log { r["choices"] = serde_json::json!(log); }
    (r, serde_json::json!({ "i": i, "j": j, "game": g, "steps": replay }))
}

fn main() {
    let a: Vec<String> = std::env::args().skip(1).collect();
    let (files, opts): (Vec<&String>, Vec<&String>) = a.iter().partition(|x| !x.contains('=') );
    let get = |k: &str| opts.iter().find_map(|x| x.strip_prefix(k).and_then(|y| y.strip_prefix('=')).map(str::to_string));
    let num = |k: &str, d: u64| get(k).map_or(d, |x| x.parse().unwrap_or_else(|_| panic!("{k}= wants a number")));
    let known = ["games", "threads", "seed", "dragonite", "width", "scout", "only", "log"];
    for x in &opts { assert!(known.contains(&x.split('=').next().unwrap()), "unknown option {x}"); }
    let w: Vec<String> = get("width").unwrap_or("9:10:1".into()).split(':').map(str::to_string).collect();
    let o = Opt {
        games: num("games", 10) as usize, threads: num("threads", 4) as usize, seed: num("seed", 1),
        spec: get("dragonite").expect("dragonite=SPEC"), scout: num("scout", 2000) as usize, log: num("log", 0) == 1,
        width: Width { one: w[0].parse().unwrap(), joint: w[1].parse().unwrap(), rounds: w[2].parse().unwrap(), deep: w.get(3).map_or(false, |x| x == "deep") },
        only: get("only").map(|x| { let (i, j) = x.split_once(',').unwrap(); (i.parse().unwrap(), j.parse().unwrap()) }),
    };
    let text = std::fs::read_to_string(files[0]).unwrap(); let out = files[1];
    let v = vgc::team::parse_team_file(&text).unwrap(); let (t, bad) = tyranitar::team::parse_teams(&text, "team");
    assert!(bad.is_empty(), "Tyranitar can't read: {bad:?}"); assert_eq!(v.len(), t.len());
    for (x, y) in v.iter().zip(&t) {
        assert_eq!(x.1.len(), 6, "{}", y.name); assert_eq!(y.sets.len(), 6, "{}", y.name);
        // same Pokémon with the same stats on both sides
        for (p, q) in x.1.iter().zip(&y.sets) { assert_eq!(vgc::state::Mon::from_set(p, 0).stats, tb::Mon::new(q).stats, "{} {}", y.name, q.name());
        }
    }
    let names: Vec<String> = t.iter().map(|x| x.name.rsplit('/').next().unwrap().to_string()).collect();
    let mut done: HashSet<(usize, usize, usize)> = HashSet::new();
    if let Ok(s) = std::fs::read_to_string(out) { for l in s.lines() { if let Ok(x) = serde_json::from_str::<serde_json::Value>(l) {
        let k = |f: &str| x[f].as_u64().unwrap() as usize; assert_eq!(x["dragonite_team"], names[k("i")].as_str(), "{out} is from another team list"); done.insert((k("i"), k("j"), k("game"))); } } }
    // one game of every pairing before the second of any, so a partial record is balanced
    let mut jobs = vec![];
    for g in 0..o.games { for i in 0..v.len() { for j in 0..v.len() { if o.only.map_or(true, |x| x == (i, j)) && !done.contains(&(i, j, g)) { jobs.push((i, j, g)); } } } }
    eprintln!("{} teams, {} games to play, {} already recorded; Dragonite {}", v.len(), jobs.len(), done.len(), o.spec);
    let open = |p: &str| std::fs::OpenOptions::new().create(true).append(true).open(p).unwrap();
    let f = Mutex::new((open(out), open(&out.replace(".jsonl", ".replays.jsonl"))));
    let next = AtomicUsize::new(0); let t0 = Instant::now();
    std::thread::scope(|s| for _ in 0..o.threads { s.spawn(|| loop {
        let n = next.fetch_add(1, Ordering::SeqCst); let Some(&(i, j, g)) = jobs.get(n) else { break };
        let r = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| game(&names, &v, &t, i, j, g, &o)));
        match r { Ok((r, p)) => { let mut f = f.lock().unwrap(); writeln!(f.1, "{p}").unwrap(); f.1.flush().unwrap(); writeln!(f.0, "{r}").unwrap(); f.0.flush().unwrap(); } Err(_) => eprintln!("CRASHED: {} vs {} game {g}", names[i], names[j]) }
        if (n + 1) % 50 == 0 { eprintln!("{} of {}, {:.0} s", n + 1, jobs.len(), t0.elapsed().as_secs_f64()); }
    }); });
}
