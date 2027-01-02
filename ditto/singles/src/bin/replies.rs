//! `replies GAMES.jsonl SECONDS THREADS SEED LOW HALF JUDGE SPEC...`: how good are players' choices against what people really answer? Ladder replays rated LOW and above (of one half by a hash of the id, as in `people`; 2: all), both sides in turn: each SPEC
//! chooses for a player at a turn, seeing what the log shows by then (its own hand: what the log shows by the end, the rest guessed; the same for all). Both choose at once, so the other person's reply of that turn stands whatever we choose.
//! Every serious choice (3% of any SPEC's visits, or the person's own) is then played against that reply, LUCKS times with the same luck, sets as known by the end, and JUDGE searches what follows (150 lines, sets open).
//! REPLIES_START=N in the environment: begins at the Nth game, to go on with a run cut off.
//! A line for each: game, rating, turn, side, choices judged; the person's choice (its number, -1 not known); each SPEC's choice; then for each choice: each SPEC's share and win chance, and the judge's sums over the first and the second half of the lucks. `train/scripts/replies.py` adds up.
use pikapro::*;
use pikapro_protocol::channel::*;
use pikapro_data::{Effectiveness, MoveCategory};
use singles::{feat::*, guess::*, net::number, player::*, search::*, world::*, *};
use std::sync::{atomic::{AtomicUsize, Ordering}, Mutex};
const LUCKS: u64 = 8;
/// With JUDGE `-`: no judging; for each choice open to the player the first SPEC's share and win chance and what kind of choice it is, to be joined to a run already judged (same seed).
static KINDS: std::sync::atomic::AtomicBool = std::sync::atomic::AtomicBool::new(false);
type Turn = (Known, [Did; 2]);
fn main() {
    let a: Vec<String> = std::env::args().collect(); let n = |i: usize| a[i].parse::<u64>().unwrap(); let (most, th, seed, low, half) = (n(2), n(3), n(4), n(5), n(6)); KINDS.store(a[7] == "-", Ordering::Relaxed); let judge = Player::new(&if a[7] == "-" { "rand".to_string() } else { format!("mcts:steer=0.25:iters=150:net={}", a[7]) }); let ps: Vec<Player> = a[8..].iter().map(|s| Player::new(s)).collect();
    let text = std::fs::read_to_string(&a[1]).unwrap(); let mut games: Vec<(u64, u64, String)> = text.lines().filter_map(|l| { let j: serde_json::Value = serde_json::from_str(l).ok()?; let r = j["rating"].as_str().and_then(|r| r.parse().ok()).or(j["rating"].as_u64())?; let h = j["id"].as_str()?.bytes().fold(7u64, |h, b| mix(h ^ b as u64)); (r >= low && (half > 1 || h & 1 == half)).then(|| (h, r, j["log"].as_str().unwrap_or("").to_string())) }).collect();
    games.sort_by_key(|g| mix(g.0 ^ seed)); eprintln!("{} games", games.len()); pool(); let t0 = std::time::Instant::now(); let next = AtomicUsize::new(std::env::var("REPLIES_START").ok().and_then(|x| x.parse().ok()).unwrap_or(0)); let out = Mutex::new(()); std::panic::set_hook(Box::new(|_| {})); let bad = AtomicUsize::new(0);
    std::thread::scope(|sc| for _ in 0..th { sc.spawn(|| { let base = battle(1, 2, 3); let f = Format::gen9_random_battle(); while t0.elapsed().as_secs() < most {
        // four choices of each game, so that many games count; then the games again
        let at = next.fetch_add(1, Ordering::Relaxed); let (g, round) = (at % games.len(), at / games.len()); let (h, rating, log) = &games[g];
        let r = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| {
            let Some((turns, end)) = read(log, &f) else { return }; let hands = SideId::BOTH.map(|s| Guess::of(&end, s)); let mut r = BattleRng::new(Seed::fast(mix(h ^ round as u64 ^ seed << 8))); let sets = [0, 1].map(|i| hands[i].draw(&end, &mut r));
            for _ in 0..4 { let i = r.random(turns.len() as u32) as usize; let s = SideId::BOTH[r.random(2) as usize]; if let Some(o) = one(&turns[i], s, &sets, &base, mix(h ^ (i as u64) << 9 ^ s.index() as u64 ^ seed << 40), &judge, &ps) { let _o = out.lock().unwrap(); println!("{g} {rating} {i} {} {o}", s.index()) } }
        })); if r.is_err() { bad.fetch_add(1, Ordering::Relaxed); }
    } }); });
    eprintln!("{} games broke off", bad.into_inner());
}
/// What the person chose, as a number of this battle's choices.
fn theirs(b: &Battle, s: SideId, d: &Did) -> Option<SlotAction> {
    let t = &b.state().side(s).team; let c = match d { Did { to: Some(w), .. } => t.iter().position(|p| p.id == *w).map(|p| 2000 + p as u16), Did { mv: Some((m, tera)), over: true, .. } if *m != Default::default() => Some(move_no(*m) + 1000 * *tera as u16), _ => None }?;
    b.legal_actions(s).slot(0).iter().copied().find(|a| number(t, *a) == c)
}
fn one(t: &Turn, s: SideId, sets: &[Vec<pikapro_teams::random_battle::RandomSet>; 2], base: &Battle, seed: u64, judge: &Player, ps: &[Player]) -> Option<String> {
    let (k, d) = t; let foe = s.foe(); let real = both(k, &sets[0], &sets[1], None, base, seed); let l = *real.legal_actions(s); if l.is_waiting() || l.slot(0).len() < 2 || real.legal_actions(foe).is_waiting() { return None }
    let reply = theirs(&real, foe, &d[foe.index()])?; let own = theirs(&real, s, &d[s.index()]);
    let g = Guess::of(k, foe); let mut r = BattleRng::new(Seed::fast(mix(seed ^ 1))); let worlds: Vec<(f32, Battle)> = (0..32).map(|i| { let x = g.draw(k, &mut r); let b = if s == SideId::P1 { both(k, &sets[0], &x, None, base, mix(seed ^ i << 32)) } else { both(k, &x, &sets[1], None, base, mix(seed ^ i << 32)) }; (1.0, b) }).collect();
    let found: Vec<Found> = ps.iter().enumerate().map(|(i, p)| p.look(&worlds, s, mix(seed ^ (i as u64 + 2) << 7))).collect();
    let acts: Vec<SlotAction> = l.slot(0).iter().copied().filter(|a| Some(*a) == own || found.iter().any(|f| f.mix[0].0 == *a || f.mix.iter().any(|m| m.0 == *a && m.1 >= 0.03))).collect();
    if KINDS.load(Ordering::Relaxed) { return Some(kinds(&real, s, reply, &found[0], l.slot(0))) }
    let no = |a: SlotAction| acts.iter().position(|x| *x == a).map_or(-1, |i| i as i32); let mut o = format!("{} {}", acts.len(), own.map_or(-1, no)); for f in &found { o += &format!(" {}", no(f.mix[0].0)) }
    for a in &acts {
        for f in &found { let m = f.mix.iter().find(|m| m.0 == *a); o += &format!(" {:.4} {:.4}", m.map_or(0.0, |m| m.1), m.map_or(0.0, |m| m.2)) }
        let mut sum = [0f32; 2]; for j in 0..LUCKS {
            let mut b = real.fork(Seed::fast(mix(seed ^ (j + 1) << 44))); b.submit(s, Choice::single(*a)).unwrap(); b.submit(foe, Choice::single(reply)).unwrap();
            let v = if b.is_over() { let v = eval::value(&b); if s == SideId::P1 { v } else { 1.0 - v } } else { let w = if b.legal_actions(s).is_waiting() { foe } else { s }; let v = judge.look(&[(1.0, b)], w, mix(seed ^ (j + 1) << 20)).value; if w == s { v } else { 1.0 - v } };
            sum[(j >= LUCKS / 2) as usize] += v }
        o += &format!(" {:.4} {:.4}", sum[0], sum[1]);
    }
    Some(o)
}
/// A letter for the kind (`S` switch, `A` attack, `O` other move; `T` before it: with Terastallization), base power, sum of the exponents of its effectiveness (9: immune), priority.
fn kind(b: &Battle, s: SideId, a: SlotAction) -> String {
    let st = b.state(); let SlotAction::Move { index, gimmick, .. } = a else { return "S,0,0,0".into() }; let me = &st.side(s).team[0]; let it = &st.side(s.foe()).team[0]; let m = &Format::gen9_random_battle().dex.move_(me.moves[index as usize].id);
    let t = it.types; let e = [Some(t.primary), t.secondary].into_iter().flatten().map(|x| match m.ty.against(x) { Effectiveness::Exp(n) => n as i32, Effectiveness::Immune => 9 }).sum::<i32>().min(9);
    format!("{}{},{},{e},{}", if gimmick.is_some() { "T" } else { "" }, if m.category == MoveCategory::Status { "O" } else { "A" }, m.base_power, m.priority)
}
fn kinds(b: &Battle, s: SideId, reply: SlotAction, f: &Found, l: &[SlotAction]) -> String {
    let t = |s: SideId| { let d = b.state().side(s); let p = &d.team[0]; format!("{:.2} {} {}", p.hp as f32 / p.stats[pikapro_data::Stat::Hp].max(1) as f32, d.team.iter().filter(|p| p.hp > 0).count(), p.speed) };
    let mut o = format!("{} {} {} {}", l.len(), t(s), t(s.foe()), kind(b, s.foe(), reply)); for a in l { let m = f.mix.iter().find(|m| m.0 == *a); o += &format!(" {:.4} {:.4} {}", m.map_or(0.0, |m| m.1), m.map_or(0.0, |m| m.2), kind(b, s, *a)) } o
}
/// How things stood at each turn's start and what each side then chose, and all the log shows by the end.
fn read(log: &str, f: &Format) -> Option<(Vec<Turn>, Known)> {
    let mut p = ChannelParser::new(f, None); p.set_exact_hp(true); let mut k = Known::watching(f); let mut at: Vec<Turn> = vec![]; let mut did = [Did::default(); 2]; let mut moved = false; let mut win = None;
    for l in log.lines() {
        let mut ev = vec![]; let kind = p.feed(l, &mut |e| ev.push(e)); if let LineKind::End(w) = kind { win = Some(w) }
        for e in ev {
            if let BattleEvent::Turn { .. } = e { if let Some(x) = at.last_mut() { x.1 = did } did = Default::default(); moved = false; k.event(&e); at.push((k.clone(), did)); continue; }
            // before anyone moves, a switch is a choice; later it is something else's doing
            match &e {
                BattleEvent::Terastallize { actor, .. } => did[actor.pos.side.index()].mv = Some((Default::default(), true)),
                BattleEvent::Move { user, move_id, from, .. } => { let d = &mut did[user.pos.side.index()]; if from.is_none() && !d.over { let t = d.mv.is_some_and(|m| m.1); d.mv = Some((*move_id, t)); d.over = true } moved = true }
                BattleEvent::Cant { actor, .. } | BattleEvent::CantNoPp { actor, .. } => { did[actor.pos.side.index()].over = true; moved = true }
                BattleEvent::Upkeep => for d in &mut did { d.over = true },
                _ => {}
            }
            let sw = if let BattleEvent::Switch { actor, .. } = &e { Some(*actor) } else { None }; k.event(&e);
            if let Some(a) = sw { let d = &mut did[a.pos.side.index()]; if !moved && !d.over { d.to = k.log.row_of_actor(&a); } d.over = true }
        }
    }
    if let Some(x) = at.last_mut() { x.1 = did } win??; (at.len() >= 3).then_some((at, k))
}
