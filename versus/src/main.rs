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

struct Tyranitar { full: [Vec<tb::Mon>; 2], base: Option<[[tb::Mon; 4]; 2]>, chart: pilot::Chart, width: Width, seed: u64, scout: usize, asked: u32, off: Vec<String>, disagree: Vec<String>, think: f64, moves: u32, slowest: f64, ms: u64, depth: f64, net: Option<std::sync::Arc<Box<dyn tyranitar::search::Judge + Send + Sync>>>, reader: Option<(std::sync::Arc<Vec<tyranitar::foresee::Reader>>, tyranitar::foresee::Watch)>, trusts: Vec<f32>, whole: Option<tyranitar::player::Player<'static>> }
impl Tyranitar {
    fn new(teams: [&tyranitar::team::Team; 2], width: Width, seed: u64, scout: usize, ms: u64, net: Option<std::sync::Arc<Box<dyn tyranitar::search::Judge + Send + Sync>>>) -> Self {
        Tyranitar { full: teams.map(|t| t.sets.iter().map(tb::Mon::new).collect()), base: None, chart: Default::default(), width, seed, scout, asked: 0, off: vec![], disagree: vec![], think: 0.0, moves: 0, slowest: 0.0, ms, depth: 0.0, net, reader: None, trusts: vec![], whole: None }
    }
    fn preview(&mut self, side: usize) -> [u8; 4] {
        if let Some(w) = &mut self.whole { return w.preview(); }
        if let (Some(n), true) = (&self.net, self.ms > 0) {
            let mut l = tyranitar::search::LIMITS; l.time = std::time::Duration::from_millis(self.ms * 6 / 5);
            let (mix, _) = tyranitar::search::preview(&**n, &self.full[side], &self.full[1 - side..2 - side], side, &[], l, self.seed); let mut x = tyranitar::rng::Rng::new(self.seed ^ 0x5EED).f() as f32;
            for (p, w) in &mix[side] { x -= w; if x < 0.0 { return *p; } } return mix[side][0].0;
        }
        let m = tyranitar::bring::scout(&self.full[0], &self.full[1], self.scout, self.seed);
        m.draw(side, &mut tyranitar::rng::Rng::new(self.seed ^ 0x5EED))
    }
    /// Both sides' picks, once they are known
    fn start(&mut self, picks: [TeamChoice; 2]) {
        let b = [tyranitar::bring::pick(&self.full[0], &picks[0].0), tyranitar::bring::pick(&self.full[1], &picks[1].0)];
        self.chart = pilot::chart(&b[0], &b[1]); if let Some(w) = &mut self.whole { w.start(&b); } self.base = Some(b);
    }
    fn choose(&mut self, b: &Battle, side: usize) -> Choice {
        let base = self.base.as_ref().unwrap();
        let mut g = convert::position(b, base, self.seed);
        if b.request != RequestKind::Move {
            let legal = b.legal_choices(side, false);
            if legal.len() == 1 { return legal[0]; }
            if let Some(w) = &mut self.whole {
                let open = [0, 1, 2, 3].map(|p: usize| b.switch_mask[p >> 1] >> (p & 1) & 1 == 1); let q = w.replace(&g, open); let mut c = Choice::PASS; for k in 0..2 { if open[side * 2 + k] && q[k] != tb::NONE { c.slots[k] = SlotChoice::Switch(q[k]); } }
                if legal.contains(&c) { return c; } self.off.push(format!("t{} searched replacement {:?}", b.turn, c));
            }
            if let (Some(n), true) = (&self.net, self.ms > 0) {
                let open = [0, 1, 2, 3].map(|p: usize| b.switch_mask[p >> 1] >> (p & 1) & 1 == 1); let mut l = tyranitar::search::LIMITS; l.time = std::time::Duration::from_millis(self.ms / 4);
                let q = tyranitar::search::replace(&**n, &self.chart, &g, open, side, l, self.seed ^ b.turn as u64); let mut c = Choice::PASS; for k in 0..2 { if open[side * 2 + k] && q[k] != tb::NONE { c.slots[k] = SlotChoice::Switch(q[k]); } }
                if legal.contains(&c) { return c; } self.off.push(format!("t{} searched replacement {:?}", b.turn, c));
            }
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
        let acts = if let Some(w) = &mut self.whole { let j = w.choose(&g); self.trusts = w.trust.clone(); let mut a = [tb::Act::Pass; 4]; a[side * 2] = j[0]; a[side * 2 + 1] = j[1]; a } else if self.ms > 0 {
            let mut l = tyranitar::search::LIMITS; l.time = std::time::Duration::from_millis(self.ms); let sd = self.seed ^ (b.turn as u64) << 40 ^ 0xACE;
            let lean = match (&mut self.reader, &self.net) { (Some((r, w)), Some(n)) => { let e = tyranitar::foresee::expect(r, &***n, &self.chart, &g, 1 - side); let mix = w.mix(&e); w.guess(e); self.trusts.push(w.trust()); Some(tyranitar::search::Lean { side: 1 - side, mix, trust: w.trust() }) } _ => None };
            l.time = l.time.saturating_sub(t0.elapsed());
            let f = match &self.net { Some(n) => tyranitar::search::Search::new(&**n, &self.chart, l, sd).leaning(lean).run(&g), None => tyranitar::search::Search::new(&tyranitar::search::Linear, &self.chart, l, sd).run(&g) }; self.depth += f.mean_depth as f64;
            let j = tyranitar::search::draw(&f.mix[side], &mut tyranitar::rng::Rng::new(sd ^ 0x77)); let mut a = [tb::Act::Pass; 4]; a[side * 2] = j[0]; a[side * 2 + 1] = j[1]; a
        } else { pilot::choose(&g, &self.chart, [w, w], [self.width; 2]) };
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

struct Opt { games: usize, threads: usize, seed: u64, spec: String, width: Width, scout: usize, ms: u64, net: Option<std::sync::Arc<Box<dyn tyranitar::search::Judge + Send + Sync>>>, only: Option<(usize, usize)>, log: bool, rec: Option<Mutex<std::fs::File>>, again: Vec<String>, reader: Option<(std::sync::Arc<Vec<tyranitar::foresee::Reader>>, tyranitar::foresee::Watch)>, hold: bool, mind: Option<&'static tyranitar::player::Mind> }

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
    let mut y = Tyranitar::new([&t[at(0)], &t[at(1)]], o.width, seed ^ 0x7E44, o.scout, o.ms, o.net.clone()); y.reader = o.reader.clone(); if let Some(m) = o.mind { y.whole = Some(tyranitar::player::Player::new(m, ts, y.full.clone(), std::time::Duration::from_millis(o.ms), seed ^ 0x7E44)); }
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
    let mut twins: Vec<Box<dyn Player>> = o.again.iter().enumerate().map(|(k, x)| from_spec(x, seed ^ 0x9111 ^ k as u64)).collect(); let mut same = vec![[0u32; 3]; twins.len()]; let mut rec: Vec<u8> = vec![];
    let (mut steps, mut dthink, mut dmoves, mut log) = (0, 0.0, 0u32, vec![]);
    while !b.ended && steps < 400 {
        steps += 1;
        let x0 = Instant::now(); let dc = d.choose(&b, ds); let el = x0.elapsed().as_secs_f64();
        if b.request == RequestKind::Move && el > 0.02 { dthink += el; dmoves += 1; }
        // Dragonite's own estimate of its result, as it chose this turn's moves
        if b.request == RequestKind::Move { if let Some(v) = d.last_value() { evals.push((b.turn, (v as f64 * 1000.0).round() / 1000.0)); } }
        let yc = y.choose(&b, ts);
        // the same position put to other settings of Dragonite: whole choices and single actions in common
        if b.request == RequestKind::Move && b.legal_choices(ds, false).len() > 1 { for (k, z) in twins.iter_mut().enumerate() { let c = z.choose(&b, ds); z.observe(&b, ds, yc); same[k][0] += 1; same[k][1] += (c == dc) as u32; same[k][2] += (c.slots[0] == dc.slots[0]) as u32 + (c.slots[1] == dc.slots[1]) as u32; } }
        if o.rec.is_some() && b.request == RequestKind::Move && b.legal_choices(ds, false).len() > 1 {
            let base = y.base.as_ref().unwrap(); let g = convert::position(&b, base, seed); let zero = tb::Battle::new(&base[0], &base[1], tb::Dice::Fixed(0.5));
            if let (Some(x), Some(w)) = (convert::back(&b, &g, ds, &dc), convert::back(&b, &g, ts, &yc)) { let raw = |b: tb::Battle| -> [u8; std::mem::size_of::<tb::Battle>()] { unsafe { std::mem::transmute(b) } };
                rec.extend((seed as u32).to_le_bytes()); rec.extend(raw(zero)); rec.extend(raw(g)); rec.push(ds as u8); for a in x.iter().chain(&w) { rec.extend(match *a { tb::Act::Pass => [0, 0, 0], tb::Act::Move { slot, target, mega } => [1 + mega as u8, slot, target], tb::Act::Switch(i) => [3, i, 0] }); } rec.push(0); }
            else { y.disagree.push(format!("t{} no action for {} / {}", b.turn, b.choice_string(ds, &dc), b.choice_string(ts, &yc))); } }
        d.observe(&b, ds, yc);
        if b.request == RequestKind::Move { if let Some(w) = &mut y.whole { let g = convert::position(&b, y.base.as_ref().unwrap(), seed); if let Some(x) = convert::back(&b, &g, ds, &dc) { w.saw(&g, &x); } } }
        if b.request == RequestKind::Move && !o.hold { if let Some((_, w)) = &mut y.reader { let g = convert::position(&b, y.base.as_ref().unwrap(), seed); if let Some(x) = convert::back(&b, &g, ds, &dc) { w.saw(&g, ds, &x); } } }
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
        "think": { "dragonite_preview": dprev, "dragonite_move": dthink / dmoves.max(1) as f64, "tyranitar_preview": yprev, "tyranitar_move": y.think / y.moves.max(1) as f64, "tyranitar_slowest": y.slowest, "tyranitar_depth": y.depth / y.moves.max(1) as f64 },
        "trust": y.trusts.iter().map(|x| (*x as f64 * 1000.0).round() / 1000.0).collect::<Vec<_>>(), "tyranitar_actions": y.asked, "tyranitar_replaced": y.off, "rule_disagreements": y.disagree, "eval": evals,
    });
    if let Some(f) = &o.rec { let n = 4 + 2 * std::mem::size_of::<tb::Battle>() + 14; let res = match b.winner { Some(w) if w as usize == ds => 2u8, Some(_) => 0, None => 1 }; for x in rec.chunks_exact_mut(n) { x[n - 1] = res; } f.lock().unwrap().write_all(&rec).unwrap(); }
    if !twins.is_empty() { r["same"] = serde_json::json!(same); }
    if o.log { r["choices"] = serde_json::json!(log); }
    (r, serde_json::json!({ "i": i, "j": j, "game": g, "steps": replay }))
}

fn main() {
    let a: Vec<String> = std::env::args().skip(1).collect();
    let (files, opts): (Vec<&String>, Vec<&String>) = a.iter().partition(|x| !x.contains('=') );
    let get = |k: &str| opts.iter().find_map(|x| x.strip_prefix(k).and_then(|y| y.strip_prefix('=')).map(str::to_string));
    let num = |k: &str, d: u64| get(k).map_or(d, |x| x.parse().unwrap_or_else(|_| panic!("{k}= wants a number")));
    let known = ["games", "threads", "seed", "dragonite", "width", "scout", "only", "log", "ms", "pairs", "net", "rec", "again", "foresee", "trust", "start", "player"];
    for x in &opts { assert!(known.contains(&x.split('=').next().unwrap()), "unknown option {x}"); }
    let w: Vec<String> = get("width").unwrap_or("9:10:1".into()).split(':').map(str::to_string).collect();
    let o = Opt {
        games: num("games", 10) as usize, threads: num("threads", 4) as usize, seed: num("seed", 1),
        spec: get("dragonite").expect("dragonite=SPEC"), scout: num("scout", 2000) as usize, ms: num("ms", 0), net: get("net").map(|f| std::sync::Arc::new(tyranitar::value::judge(&f))), log: num("log", 0) == 1, rec: get("rec").map(|f| Mutex::new(std::fs::File::create(f).unwrap())), reader: get("foresee").map(|f| (std::sync::Arc::new(vec![tyranitar::foresee::Reader::load(&std::fs::read(f).unwrap())]), { let p: f32 = get("start").map_or(0.999, |x| x.parse().unwrap()); tyranitar::foresee::Watch::new([p, 0.0, 1.0 - p], get("trust").map_or(0.95, |x| x.parse().unwrap())) })), hold: get("start").is_none(), mind: if num("player", 0) == 1 { assert!(num("ms", 0) > 0, "player=1 needs ms="); Some(Box::leak(Box::new(tyranitar::player::Mind::standard()))) } else { None }, again: get("again").map_or(vec![], |x| x.split('+').map(str::to_string).collect()),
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
    if let Some(k) = get("pairs") { let k: usize = k.parse().unwrap(); let mut r = tyranitar::rng::Rng::new(o.seed ^ 0xFA1); r.shuffle(&mut jobs); jobs.truncate(k); for x in &mut jobs { x.2 = r.below(2); } }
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
