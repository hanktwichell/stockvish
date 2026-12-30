//! Tyranitar's player behind the command protocol of `engine/` (docs/ARCHITECTURE.md), so that everything that can run Dragonite in
//! Showdown can run it: `harness/engine_player.js` with `path=.../tyranitar-engine`. The harness follows the battle and guesses the hidden
//! sets; the first engine's code turns that into positions; Tyranitar decides.
//!
//! Each decision is made for several guesses at once (`dets N`, else $TYR_WORLDS, else 8): one mix of ours for all, their best
//! answer in each. `ad` in the harness's spec sends `oppdid`, which the trust in the predictions needs.
//! $VGC_PICK=max plays the likeliest action instead of drawing one. $TYR_TRUST=LADDER/DRAGONITE/PEOPLE[/SALAMENCE]/CAP: the
//! chances that the opponent plays like each, before it has moved, and how far to count on a prediction at most; 0/0/0/0 for none.
//! Without SALAMENCE it is as likely as Dragonite.
//! $TYR_TURN: the most a turn's search counts on the predictions (0, none: right against other engines; **0.95 on the ladder**, whose
//! players they know, see docs/PLAYER.md, v1.11). `trust` in the info line is 0.00 all game when they are off. CAP is team preview's.
//! $TYR_LADDER=open: LADDER stands for the regulars of the best-of-three ladder (open team sheets), not the normal one's.
//! $TYR_SHARP: the action is drawn from the mix to this power (0: always the likeliest; 1: the mix itself).
//! $TYR_BACK: the share of the other side's possible back pairs nobody expects (0.1); 1 to take all pairs as equally likely, as before v1.9.
//! $TYR_EVEN=1: the guesses at hidden sets are shared out evenly instead of drawn one by one, the likeliest first.
#[allow(dead_code)]
mod convert;
use serde_json::Value;
use std::collections::HashMap;
use std::io::{BufRead, Write};
use std::time::{Duration, Instant};
use tyranitar::battle as tb;
use tyranitar::memory::Memory;
use tyranitar::pilot::{Chart, Joint};
use tyranitar::player::{Mind, Player};
use tyranitar::rng::Rng;
use tyranitar::search::{self, LIMITS};
use vgc::position::{determinizations, team_choice_string, Position};
use vgc::sim::choice::{Choice, SlotChoice};
use vgc::state::RequestKind;

struct Game { p: Player<'static>, last: Vec<tb::Battle>, /// whom the other side led with, by name
    leads: Option<Vec<String>> }
/// What we expected the other side to bring at a preview: its six by name, ours, and each plan's chance
struct Expected { six: Vec<String>, ours: Vec<String>, plans: Vec<(tyranitar::bring::Plan, f32)> }
struct Table { mind: &'static Mind, games: HashMap<String, Game>, state: Value, r: Rng, max: bool, worlds: usize, expected: Vec<Expected>, open: f32, even: bool, led: Option<Vec<String>> }

/// Makes an item or ability in the state one to be guessed
fn reopen(v: &mut Value, key: &str, open: &str, x: &str) { match v { Value::Object(o) => for (k, y) in o.iter_mut() { if k == key && y.as_str() == Some(x) { *y = open.into(); } else { reopen(y, key, open, x); } }, Value::Array(l) => l.iter_mut().for_each(|y| reopen(y, key, open, x)), _ => {} } }
/// `n` positions over which each hidden Pokémon's guessed sets are shared out as evenly as their weights allow (`determinizations` draws them one by
/// one and always starts with the likeliest). Teammates' sets are paired so that few hold the same item, which the rules forbid.
fn spread_out(state: &Value, n: usize, r: &mut Rng) -> Result<Vec<Position>, String> {
    let foe = 1 - (state["side"].as_u64().unwrap_or(0) as usize & 1); let list = state["sides"][foe]["pokemon"].as_array().cloned().unwrap_or_default();
    let mut held: Vec<Vec<String>> = vec![vec![]; n]; let mut all: Vec<Value> = vec![state.clone(); n];
    for (i, p) in list.iter().enumerate() {
        let known = p["item"].as_str().filter(|x| *x != "?"); let Some(sets) = p["sets"].as_array().filter(|s| !s.is_empty()) else { if let Some(k) = known { held.iter_mut().for_each(|h| h.push(k.to_string())); } continue };
        let mut l: Vec<(&Value, f64)> = sets.iter().map(|s| (s, s["w"].as_f64().unwrap_or(1.0).max(0.0))).collect(); let item = |s: &Value| known.or(s["item"].as_str()).unwrap_or("").to_string(); l.sort_by_cached_key(|x| (item(x.0), x.0["moves"].to_string(), x.0["sp"].to_string()));
        let total: f64 = l.iter().map(|x| x.1).sum(); let u = r.f() as f64; let (mut k, mut sum) = (0, l[0].1);
        let picks: Vec<&Value> = (0..n).map(|z| { let at = (z as f64 + u) / n as f64 * total; while sum < at && k + 1 < l.len() { k += 1; sum += l[k].1; } l[k].0 }).collect();
        let mut best: (usize, Vec<usize>) = (usize::MAX, vec![]); for _ in 0..24 { let mut o: Vec<usize> = (0..n).collect(); for a in (1..n).rev() { o.swap(a, (r.next() % (a as u64 + 1)) as usize); } let same = (0..n).filter(|&z| { let x = item(picks[o[z]]); !x.is_empty() && held[z].contains(&x) }).count(); if same < best.0 { best = (same, o); } if same == 0 { break; } }
        for z in 0..n { let s = picks[best.1[z]]; held[z].push(item(s)); all[z]["sides"][foe]["pokemon"][i]["sets"] = Value::Array(vec![s.clone()]); }
    }
    // the second of two is a draw: who is in the back, how long someone sleeps
    all.iter().map(|v| Ok(determinizations(v, 2, r.next())?.swap_remove(1))).collect()
}
fn arg<T: std::str::FromStr>(w: &[&str], key: &str, or: T) -> T { w.iter().position(|x| *x == key).and_then(|i| w.get(i + 1)).and_then(|x| x.parse().ok()).unwrap_or(or) }
/// The Pokémon of a side in the state, in its order
fn names(v: &Value, side: usize) -> Vec<String> { v["sides"][side]["pokemon"].as_array().into_iter().flatten().map(|p| p["baseSpecies"].as_str().or(p["species"].as_str()).unwrap_or("").to_string()).collect() }
fn flag(p: &Value, k: &str) -> bool { p[k].as_bool().unwrap_or(false) }
impl Table {
    /// Tells the state who may be in the other side's back: what we expected at preview, given whom it has shown since. Without that, the
    /// unseen ones would all be as likely
    fn back(&mut self, game: &str) {
        let me = self.state["side"].as_u64().unwrap_or(0) as usize & 1; let (six, ours) = (names(&self.state, 1 - me), names(&self.state, me)); let list = self.state["sides"][1 - me]["pokemon"].as_array().cloned().unwrap_or_default();
        let at = |i: usize| list[i]["active"].is_u64(); let shown: Vec<u8> = (0..list.len()).filter(|&i| flag(&list[i], "revealed") || at(i) || flag(&list[i], "fainted")).map(|i| i as u8).collect();
        let first = self.state["turn"] == 1 && self.state["request"] == "move"; let leads: Option<Vec<String>> = match self.games.get(game) { Some(g) => g.leads.clone(), None if first => Some((0..list.len()).filter(|&i| at(i)).map(|i| six[i].clone()).collect()), None => None }; self.led = leads.clone();
        if six.len() != 6 || shown.len() >= 4 || self.open >= 1.0 || !self.state["sides"][1 - me]["backs"].is_null() { return; }
        let mut s = six.clone(); s.sort(); let Some(e) = self.expected.iter().rev().find(|e| { let mut t = e.six.clone(); t.sort(); t == s && ours.iter().all(|x| e.ours.contains(x)) }) else { return };
        // places in the list as it was at preview
        let was = |x: &str| e.six.iter().position(|y| y == x).unwrap() as u8; let seen: Vec<u8> = shown.iter().map(|&i| was(&six[i as usize])).collect(); let l = leads.filter(|l| l.len() == 2).map(|l| [was(&l[0]), was(&l[1])]);
        let b: Vec<Value> = tyranitar::bring::backs(&e.plans, l, &seen, self.open).into_iter().map(|(b, w)| { let own: Vec<usize> = b.iter().map(|&i| six.iter().position(|y| *y == e.six[i as usize]).unwrap()).collect(); serde_json::json!([own, w]) }).collect();
        if !b.is_empty() { self.state["sides"][1 - me]["backs"] = Value::Array(b); }
    }
    /// Positions with their hidden sets filled in: the likeliest first. An item or ability the engine doesn't know (the harness's guesses come from
    /// lists that hold a few) is left open instead of failing the decision
    fn guesses(&mut self, n: usize) -> Result<Vec<Position>, String> { let mut tries = 0; let v = loop { let drawn = if self.even && n > 1 { spread_out(&self.state, n, &mut self.r) } else { determinizations(&self.state, n, self.r.next()) }; match drawn { Ok(v) => break v, Err(e) => { let odd = [("item", "?"), ("ability", "")].into_iter().find_map(|(k, open)| Some((k, open, e.split_once(&format!("unknown {k} "))?.1.trim().to_string()))); match odd { Some((k, open, x)) if tries < 8 => { tries += 1; reopen(&mut self.state, k, open, &x); } _ => return Err(e) } } } }; let k = v[0].battle.request; Ok(v.into_iter().filter(|p| p.battle.request == k).collect()) }
    fn take<T: Copy>(&mut self, mix: &[(T, f32)]) -> T { if self.max { return mix.iter().max_by(|x, y| x.1.total_cmp(&y.1)).unwrap().0; } let mut x = self.r.f() as f32; for (a, w) in mix { x -= w; if x < 0.0 { return *a; } } mix.last().unwrap().0 }
    fn preview(&mut self, ms: u64, dets: usize) -> Result<String, String> {
        let v = self.guesses(dets)?; let me = v[0].side; let team = |p: &Position, s: usize| p.battle.sides[s].mons[..p.battle.sides[s].n as usize].iter().map(convert::mon).collect::<Vec<_>>();
        let mut l = LIMITS; l.time = Duration::from_millis(ms); let past = tyranitar::picks::Past::read(&self.state); let (mix, value, all) = search::preview_all(&self.mind.judge, &team(&v[0], me), &v.iter().map(|p| team(p, 1 - me)).collect::<Vec<_>>(), me, &self.mind.lean(), &past, l, self.r.next());
        let e = Expected { six: names(&self.state, 1 - me), ours: names(&self.state, me), plans: all }; self.expected.retain(|x| x.six != e.six || x.ours != e.ours); if self.expected.len() > 63 { self.expected.remove(0); } self.expected.push(e);
        let c = self.take(&mix[me]); let pol: Vec<String> = mix[me].iter().map(|(c, p)| format!("{{\"choice\":\"{}\",\"p\":{p:.3}}}", team_choice_string(&v[0], c))).collect();
        Ok(format!("info playouts {} value {:.3} met {:.0} results {}\nbestmove {}\npolicy [{}]", v.len(), if me == 0 { value } else { 1.0 - value }, past.n, past.ours.len(), team_choice_string(&v[0], &c), pol.join(",")))
    }
    /// The slots' choices Showdown's request allows, when the state says
    fn allowed(&self) -> Vec<Vec<String>> { self.state.get("options").and_then(|x| x.as_array()).map(|x| x.iter().map(|l| l.as_array().into_iter().flatten().filter_map(|y| y.as_str().map(str::to_string)).collect()).collect()).unwrap_or_default() }
    fn go(&mut self, ms: u64, dets: usize, game: &str, kept: f32) -> Result<String, String> {
        let t0 = Instant::now(); let left = |part: u64| Duration::from_millis(part).saturating_sub(t0.elapsed()).max(Duration::from_millis(5));
        self.back(game); let v = self.guesses(dets)?; let (b, me) = (v[0].battle, v[0].side); let legal = b.legal_choices(me, false); let text = |c: &Choice| b.choice_string(me, c);
        let opts = self.allowed(); let fits = |c: &Choice| -> bool { let s = text(c); let mut p = s.split(", ").map(str::trim); opts.iter().all(|l| (l.len() == 1 && l[0] == "pass") || p.next().map_or(false, |x| l.iter().any(|y| y == x))) };
        let open: Vec<Choice> = legal.iter().filter(|c| fits(c)).copied().collect(); let open = if open.is_empty() { legal } else { open };
        if open.len() <= 1 { return Ok(format!("bestmove {}", open.first().map_or("default".into(), text))); }
        let mut worlds: Vec<(tb::Battle, Chart)> = vec![]; let mut from: Vec<&Position> = vec![]; for p in &v { let w = convert::read(p, self.r.next()); worlds.push(w); from.push(p); }
        let led = self.led.take(); let seed = self.r.next(); let mind = self.mind;
        let g = self.games.entry(game.to_string()).or_insert_with(|| { let mut p = Player::new(mind, me, [vec![], vec![]], Duration::from_millis(ms), seed); p.watch.recall(kept); Game { p, last: vec![], leads: led } }); g.p.time = left(ms); g.p.memory = Memory::read(&self.state);
        if b.request != RequestKind::Move {
            // Revival Blessing: whoever leaves us best off comes back, with half its HP
            let back = b.sides[me].revival; if back != [false; 2] {
                let worth = |c: &Choice| -> f32 { worlds.iter().map(|(x, ch)| { let mut x = *x; for k in 0..2 { if let (true, SlotChoice::Switch(i)) = (back[k], c.slots[k]) { let m = &mut x.sides[me].mons[i as usize]; m.hp = m.stats[0] / 2; m.status = 0; x.sides[me].fainted = x.sides[me].fainted.saturating_sub(1); } } let v = mind.judge.value(&x, ch); if me == 0 { v } else { 1.0 - v } }).sum() };
                let best = open.iter().max_by(|x, y| worth(x).total_cmp(&worth(y))).unwrap(); return Ok(format!("bestmove {}", text(best)));
            }
            let l: Vec<_> = worlds.iter().zip(&from).map(|((x, c), p)| (*x, *c, [0, 1, 2, 3].map(|q: usize| p.battle.switch_mask[q >> 1] >> (q & 1) & 1 == 1))).collect(); let mut lim = LIMITS; lim.time = left(ms / 4);
            let q = search::replace_worlds(&mind.judge, &l, me, lim, seed); let mut c = Choice::PASS; for k in 0..2 { if b.switch_mask[me] >> k & 1 == 1 && q[k] != tb::NONE { c.slots[k] = SlotChoice::Switch(q[k]); } }
            if !open.contains(&c) { return Ok(format!("info odd replacement {}\nbestmove {}", text(&c), text(&open[0]))); }
            let left = b.queue[..b.qlen as usize].iter().filter(|a| a.kind == vgc::state::ActionKind::Move).count(); return Ok(format!("{}bestmove {}", if b.mid_turn { format!("info halfway, {left} moves to come\n") } else { String::new() }, text(&c)));
        }
        let slots = [0, 1].map(|k| b.slot_options(me, k, false));
        let choice = |j: &Joint| -> Option<Choice> { let c = Choice { slots: [convert::action(me, 0, j[0], &slots[0])?, convert::action(me, 1, j[1], &slots[1])?] }; open.contains(&c).then_some(c) };
        let ok = |j: &Joint| choice(j).is_some(); let f = g.p.choose_worlds(&worlds, Some(&ok)); let trust = g.p.trust.last().copied().unwrap_or(0.0); let who = g.p.watch.odds[0]; g.last = worlds.iter().map(|w| w.0).collect();
        let mix: Vec<(Choice, f32)> = f.mix[me].iter().filter_map(|(j, p)| choice(j).map(|c| (c, *p))).collect();
        if mix.is_empty() { return Ok(format!("info odd nothing allowed among {:?}\nbestmove {}", f.mix[me].iter().map(|x| x.0).collect::<Vec<_>>(), text(&open[0]))); }
        let z: f32 = mix.iter().map(|x| x.1).sum(); let mix: Vec<(Choice, f32)> = mix.into_iter().map(|(c, p)| (c, p / z)).collect(); let c = self.take(&tyranitar::player::sharpen(&mix, self.mind.sharp)); let mut pol = mix.clone(); pol.sort_by(|x, y| y.1.total_cmp(&x.1));
        Ok(format!("info sims {} nodes {} worlds {} depth {:.1} value {:.3} trust {trust:.2} ladder {:.2}\nbestmove {}\npolicy [{}]", f.sims, f.nodes, worlds.len(), f.mean_depth, if me == 0 { f.value } else { 1.0 - f.value }, who, text(&c), pol.iter().map(|(c, p)| format!("{{\"choice\":\"{}\",\"p\":{p:.3}}}", text(c))).collect::<Vec<_>>().join(",")))
    }
    /// What the other side's two Pokémon were seen doing on the turn last decided
    fn did(&mut self, game: &str, seen: &[&str]) -> String {
        let Some(g) = self.games.get_mut(game) else { return "info belief 0.500".into() }; let last = std::mem::take(&mut g.last);
        if !last.is_empty() { let o = 1 - g.p.side(); if seen.iter().any(|x| *x != "-") { g.p.saw_if(|z, j| (0..2).all(|k| seen.get(k).map_or(true, |x| *x == "-" || convert::shown(&last[z], o * 2 + k, &j[k]) == *x))); } }
        format!("info belief {:.3}", g.p.watch.sign())
    }
}
fn main() {
    let mut mind = Mind::standard(); match std::env::var("TYR_LADDER").as_deref() { Ok("open") => mind = mind.open(), Ok("") | Err(_) => {} Ok(x) => panic!("TYR_LADDER={x}: only \"open\"") } if let Ok(f) = std::env::var("TYR_JUDGE") { mind = mind.judged_by(&f); } if let Ok(x) = std::env::var("TYR_TRUST") { let v: Vec<f32> = x.split('/').map(|x| x.parse().expect("TYR_TRUST=LADDER/DRAGONITE/PEOPLE/CAP")).collect(); assert!(v.len() == 4 || v.len() == 5, "TYR_TRUST=LADDER/DRAGONITE/PEOPLE[/SALAMENCE]/CAP"); let cap = v[v.len() - 1]; let s = if v.len() == 5 { v[3] } else { v[1] }; mind.start = [v[0], v[1], v[2], s, (1.0 - v[0] - v[1] - v[2] - s).max(if cap > 0.0 { 0.01 } else { 0.0 })]; mind.cap = cap; if mind.cap == 0.0 { mind.readers.clear(); } }
    let set = |k: &str, x: &mut f32| if let Ok(v) = std::env::var(k) { *x = v.parse().expect(k); }; set("TYR_TURN", &mut mind.turn); set("TYR_SHARP", &mut mind.sharp); set("TYR_PRESS", &mut mind.press);
    let seed = std::env::var("TYR_SEED").ok().and_then(|x| x.parse().ok()).unwrap_or_else(|| std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).unwrap().as_nanos() as u64);
    let mut t = Table { mind: Box::leak(Box::new(mind)), games: HashMap::new(), state: Value::Null, r: Rng::new(seed), max: std::env::var("VGC_PICK").as_deref() == Ok("max"), worlds: std::env::var("TYR_WORLDS").ok().and_then(|x| x.parse().ok()).unwrap_or(8), expected: vec![], even: std::env::var("TYR_EVEN").as_deref() == Ok("1"), open: std::env::var("TYR_BACK").ok().and_then(|x| x.parse().ok()).unwrap_or(0.1), led: None };
    let mut out = std::io::stdout();
    for line in std::io::stdin().lock().lines() {
        let Ok(line) = line else { break }; let line = line.trim(); let (cmd, rest) = line.split_once(' ').unwrap_or((line, "")); let words: Vec<&str> = rest.rsplit('}').next().unwrap_or("").split_whitespace().collect();
        let say = match cmd {
            "vgc" => "id name Stockvish Tyranitar\nvgcok".to_string(), "isready" => "readyok".into(), "quit" => break, "" => continue,
            "position" | "teampreview" => match serde_json::from_str::<Value>(&rest[..rest.rfind('}').map_or(rest.len(), |i| i + 1)]) {
                Ok(mut v) => { convert::someone_stands(&mut v); t.state = v; if cmd == "position" { continue; } let n = t.worlds.min(6); t.preview(arg(&words, "movetime", 3000), n).unwrap_or_else(|e| format!("info error {e}\nbestmove default")) }
                Err(e) => { t.state = Value::Null; format!("info error {e}") } },
            "go" => { let n = arg(&words, "dets", t.worlds); let game: String = arg(&words, "game", "one".to_string()); t.go(arg(&words, "movetime", 1000), n.max(1), &game, arg(&words, "belief", 0.0)).unwrap_or_else(|e| format!("info error {e}\nbestmove default")) }
            "oppdid" => { let mut w: Vec<&str> = rest.split_whitespace().collect(); let game = if w.first() == Some(&"game") && w.len() > 1 { let g = w[1].to_string(); w.drain(..2); g } else { "one".into() }; t.did(&game, &w) }
            "endgame" => { t.games.remove(rest.trim()); continue; } "newgame" => { t.games.remove("one"); continue; }
            _ => format!("info error unknown command {cmd}"),
        };
        if say.contains("info odd") || say.contains("info error") { eprintln!("{say}"); }
        writeln!(out, "{say}").ok(); out.flush().ok();
    }
}
