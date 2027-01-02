//! Salamence behind the command protocol of `engine/` (its docs/ARCHITECTURE.md), so that the Showdown harness can run
//! it: `harness/engine_player.js` with `path=.../salamence`. The harness follows the battle; `vgc::position` turns its
//! state into full positions with the hidden sets drawn from what is known; Salamence decides.
//!
//! $SAL_NET: the network (default: `nets/v17-battle.bin` by the binary's crate). $SAL_SET: `key=value:...` as in `player.rs`.
use salamence::{past::{self, Past}, player::Sal, preview, search::*};
use serde_json::Value;
use std::collections::HashMap;
use std::io::{BufRead, Write};
use std::time::{Duration, Instant};
use vgc::dex::{dex, Status};
use vgc::position::{determinizations, team_choice_string, Position};
use vgc::rng::Xoshiro;
use vgc::search::{human::Openings, player::slot_keys};
use vgc::sim::choice::Choice;
use vgc::state::*;

/// What is kept of one battle: which type of player this looks like, and the last search's view of their choices.
struct Game { belief: Belief, last: Option<(usize, Vec<(f32, Battle)>, Vec<Vec<(Choice, [f32; 4])>>)>, leads: Option<Vec<usize>> }
/// A preview kept until its battle: their six, and how likely each (leads, back) is.
struct Theirs { six: Vec<String>, guess: Vec<([u8; 4], f32)> }
struct Table { s: Sal, state: Value, r: Xoshiro, worlds: usize, pworlds: usize, past: bool, mend: bool, games: HashMap<String, Game>, theirs: Vec<Theirs> }
fn arg<T: std::str::FromStr>(w: &[&str], key: &str, or: T) -> T { w.iter().position(|x| *x == key).and_then(|i| w.get(i + 1)).and_then(|x| x.parse().ok()).unwrap_or(or) }

fn list(v: &Value, side: usize) -> &[Value] { v["sides"][side]["pokemon"].as_array().map_or(&[], |x| x) }
fn name(p: &Value) -> String { p["baseSpecies"].as_str().or(p["species"].as_str()).unwrap_or("").to_string() }
fn shown(p: &Value) -> bool { p["revealed"].as_bool().unwrap_or(true) || !p["active"].is_null() || p["fainted"].as_bool().unwrap_or(false) }

/// Every third world, starting at `at`.
fn short(w: usize, at: usize) -> bool { w % 3 == at }

impl Table {
    /// Which two they have in the back, from what the preview made of their options, given the leads and who has shown up.
    fn backs(&mut self, game: &str) {
        let me = self.state["side"].as_i64().unwrap_or(0).clamp(0, 1) as usize; let foe = 1 - me;
        let l = list(&self.state, foe); if l.len() <= 4 || self.state["request"] == "teampreview" || !self.state["sides"][foe]["backs"].is_null() { return; }
        let seen: Vec<usize> = (0..l.len()).filter(|&i| shown(&l[i])).collect();
        let lead: Vec<usize> = (0..l.len()).filter(|&i| !l[i]["active"].is_null()).collect();
        let new = self.fresh(); let turn = self.state["turn"].as_i64().unwrap_or(0);
        let g = self.games.entry(game.into()).or_insert(new);
        if g.leads.is_none() { g.leads = Some(if turn <= 1 && lead.len() == 2 { lead } else { vec![] }) }
        let leads = g.leads.clone().unwrap();
        if seen.len() >= 4 { return; }
        let l = list(&self.state, foe); let six: Vec<String> = l.iter().map(name).collect();
        let Some(t) = self.theirs.iter().rev().find(|t| t.six.len() == six.len() && six.iter().all(|x| t.six.contains(x))) else { return };
        let to: Vec<usize> = t.six.iter().map(|x| six.iter().position(|y| y == x).unwrap()).collect();
        let mut w: Vec<(Vec<usize>, f32)> = vec![];
        for (c, p) in &t.guess {
            let four: Vec<usize> = c.iter().map(|&i| to[i as usize]).collect();
            if !seen.iter().all(|i| four.contains(i)) || (leads.len() == 2 && !leads.iter().all(|i| four[..2].contains(i))) { continue; }
            let mut b: Vec<usize> = four.into_iter().filter(|i| !seen.contains(i)).collect(); b.sort();
            match w.iter_mut().find(|x| x.0 == b) { Some(x) => x.1 += p, None => w.push((b, *p)) }
        }
        if !w.is_empty() { self.state["sides"][foe]["backs"] = Value::Array(w.into_iter().map(|(b, p)| serde_json::json!([b, p])).collect()) }
    }
    fn fresh(&self) -> Game { Game { belief: self.s.belief.clone(), last: None, leads: None } }
    /// What they did last turn (`move:id`, `switch:species` or `-` a slot): moves the belief about what they play like.
    fn saw(&mut self, game: &str, did: &[&str]) -> f32 {
        let new = self.fresh(); let g = self.games.entry(game.into()).or_insert(new);
        if let Some((foe, w, m)) = g.last.take() {
            if did.iter().any(|x| *x != "-") && m.len() == w.len() {
                // each world names its own moves
                let own: Vec<Vec<(Choice, [f32; 4], bool)>> = w.iter().zip(&m).map(|((_, b), l)| l.iter().map(|(c, p)| { let k = slot_keys(b, foe, c); (*c, *p, (0..2).all(|s| did.get(s).map_or(true, |x| *x == "-" || k[s].as_deref() == Some(*x)))) }).collect()).collect();
                g.belief.saw_marked(&w.iter().map(|x| x.0).zip(own.iter()).collect::<Vec<_>>());
            }
        }
        g.belief.odds[0]
    }
    /// How long a sleeper still sleeps isn't known: Champions draws 2, 3 or 3 turns. Whatever `vgc::position` took, a third
    /// of the worlds take 2 here, spread evenly, so that both cases are searched. After two turns it wakes for certain. Rest is
    /// always 3 turns, so one that knows it is left alone.
    fn naps(&mut self, v: &mut [Position]) {
        for s in 0..2 {
            let l = list(&self.state, s).iter().map(|p| (p["status"] == "slp").then(|| p["statusTurns"].as_i64().unwrap_or(0).max(0) as u8).filter(|t| *t <= 1)).collect::<Vec<_>>();
            for (i, _) in l.iter().enumerate().filter(|x| x.1.is_some()) {
                let at = self.r.next_u64() as usize % 3;
                for (w, p) in v.iter_mut().enumerate() {
                    let Some(k) = p.source_index[s].iter().position(|x| *x as usize == i) else { continue };
                    let m = &mut p.battle.sides[s].mons[k];
                    if m.status == Status::Slp && !m.moves[..m.nmoves as usize].iter().any(|x| dex().mv(*x).id == "rest") { m.status_turns = 3 - l[i].unwrap_or(0) - short(w, at) as u8; }
                }
            }
        }
    }
    /// Positions with the hidden sets filled in, equal ones merged.
    fn guesses(&mut self, n: usize) -> Result<Vec<(f32, Position)>, String> {
        if self.mend { let foe = 1 - self.state["side"].as_i64().unwrap_or(0).clamp(0, 1) as usize; for p in self.state["sides"][foe]["pokemon"].as_array_mut().into_iter().flatten() { past::mend(p) } }
        let mut v = determinizations(&self.state, n, self.r.next_u64())?;
        self.naps(&mut v);
        let k = v[0].battle.request;
        let mut out: Vec<(f32, Position)> = vec![];
        let same = |a: &Battle, b: &Battle| (0..2).all(|s| a.sides[s].n == b.sides[s].n && (0..a.sides[s].n as usize).all(|i| salamence::facts::key(&a.sides[s].mons[i]) == salamence::facts::key(&b.sides[s].mons[i]) && a.sides[s].mons[i].status_turns == b.sides[s].mons[i].status_turns));
        for p in v { if p.battle.request != k { continue; } match out.iter_mut().find(|q| same(&q.1.battle, &p.battle)) { Some(q) => q.0 += 1.0, None => out.push((1.0, p)) } }
        Ok(out)
    }
    /// The memory of this opponent, for a preview. The state's own order is the battle's there.
    fn earlier(&self) -> Past { Past::read(&self.state) }
    fn preview(&mut self, ms: u64) -> Result<String, String> {
        let t0 = Instant::now();
        let past = if self.past { Some(self.earlier()) } else { None };
        let v = self.guesses(self.pworlds)?; let me = v[0].1.side;
        let w: Vec<(f32, Battle)> = v.iter().map(|(p, q)| (*p, q.battle)).collect();
        let mut p = self.s.p.clone(); p.steps = 40; p.mine = 12; p.theirs = 12;
        let left = Duration::from_millis(ms.saturating_sub(60)).saturating_sub(t0.elapsed());
        let wide = self.s.wide.as_mut().map_or(false, |(n, st)| preview::quick(n, st, if self.s.grid { &w[..1] } else { &w }, left));
        let (n, st, x) = match self.s.wide.as_mut() { Some((n, st)) if wide && !self.s.grid => (*n, st, None), x => (self.s.net, &mut self.s.st, x.filter(|_| wide).map(|(n, st)| (*n, st))) };
        let left = Duration::from_millis(ms.saturating_sub(60)).saturating_sub(t0.elapsed());
        let f = preview::preview(n, st, &w, me, left, &p, 0, self.r.next_u64(), past.as_ref(), self.s.habit.as_ref(), x, self.s.look.as_mut().map(|(n, st)| (self.s.lshare, &**n, st)));
        let c = preview::take(&f.mix, self.s.pfloor, &mut self.r);
        let ix = &v[0].1.source_index[1 - me]; let six = list(&self.state, 1 - me).iter().map(name).collect();
        if self.theirs.len() > 40 { self.theirs.remove(0); }
        self.theirs.push(Theirs { six, guess: f.guess.iter().map(|(c, p)| (c.0.map(|i| ix[i as usize] as u8), *p)).collect() });
        let mut l: Vec<_> = f.mix.iter().filter(|x| x.1 > 0.005).collect(); l.sort_by(|a, b| b.1.total_cmp(&a.1));
        let pol: Vec<String> = l.iter().map(|(c, p)| format!("{{\"choice\":\"{}\",\"p\":{p:.3}}}", team_choice_string(&v[0].1, &c.0))).collect();
        Ok(format!("info worlds {} searches {} value {:.3} judge {}\nbestmove {}\npolicy [{}]", w.len(), f.refined, f.value, if !wide { "battle" } else if self.s.grid { "both" } else { "wide" }, team_choice_string(&v[0].1, &c.0), pol.join(",")))
    }
    /// The slots' choices Showdown's request allows, when the state says.
    fn allowed(&self) -> Vec<Vec<String>> { self.state.get("options").and_then(|x| x.as_array()).map(|x| x.iter().map(|l| l.as_array().into_iter().flatten().filter_map(|y| y.as_str().map(str::to_string)).collect()).collect()).unwrap_or_default() }
    fn go(&mut self, ms: u64, game: &str) -> Result<String, String> {
        let t0 = Instant::now();
        self.backs(game);
        let mut v = self.guesses(self.worlds)?;
        let me = v[0].1.side;
        let opts = self.allowed();
        let mended = fitting(&v[0].1.battle, me, &opts).is_empty();
        // (first a seal: a guessed set of theirs with Imprison may close moves that the request leaves open)
        if mended {
            let was: Vec<Battle> = v.iter().map(|q| q.1.battle).collect();
            let mut s = v[0].1.battle; unseal(&mut s, me);
            if fitting(&s, me, &opts).is_empty() { for q in &mut v { relock(&mut q.1.battle, me, &opts) } }
            if fitting(&v[0].1.battle, me, &opts).is_empty() { for q in &mut v { unseal(&mut q.1.battle, me) } }
            // (last, only where all that left nothing: a Struggle we didn't expect, a move we thought barred for being the last one used, or one of each)
            if fitting(&v[0].1.battle, me, &opts).is_empty() {
                let fix = |mut b: Battle, bar: bool, none: bool| { if bar { unbar(&mut b, me, &opts) } if none { starve(&mut b, me, &opts) } b };
                let fits = |b: Battle| !fitting(&b, me, &opts).is_empty();
                if fits(fix(was[0], false, true)) { for (q, b) in v.iter_mut().zip(was) { q.1.battle = fix(b, false, true) } }
                else if let Some(none) = [false, true].into_iter().find(|&n| fits(fix(v[0].1.battle, true, n))) { for q in &mut v { q.1.battle = fix(q.1.battle, true, none) } }
            }
        }
        let b = v[0].1.battle;
        let text = |c: &Choice| b.choice_string(me, c);
        let open = fitting(&b, me, &opts);
        let odd = open.is_empty();
        let open = if odd { b.legal_choices(me, false) } else { open };
        // a new turn: what was expected of an earlier one has been reported back by now, or never will be
        if b.request == RequestKind::Move { if let Some(g) = self.games.get_mut(game) { g.last = None } }
        if open.len() <= 1 { return Ok(format!("bestmove {}", open.first().map_or("default".into(), text))); }
        let w: Vec<(f32, Battle)> = v.iter().map(|(p, q)| (*p, q.battle)).collect();
        let mut p = self.s.p.clone(); p.steps = 0;
        // a replacement is a small choice: a quarter of the time
        let ms = if b.request == RequestKind::Move { ms } else { ms / 4 };
        p.time = Duration::from_millis(ms.saturating_sub(25)).saturating_sub(t0.elapsed()).max(Duration::from_millis(5));
        let ok = |c: &Choice| open.contains(c);
        let new = self.fresh(); if self.games.len() > 60 { self.games.clear() }
        let g = self.games.entry(game.into()).or_insert(new); p.types = g.belief.types();
        let mut z = Search::new(self.s.net, &mut self.s.st, p, self.r.next_u64());
        if let Some((n, st)) = self.s.people.as_mut() { z.people = Some((*n, st)) }
        if let Some((n, st)) = self.s.top.as_mut() { z.top = Some((*n, st)) }
        let past = self.state.get("oppOpenings").filter(|_| self.past).map(Openings::from_json); z.past = past.as_ref();
        let f = z.run(&w, me, Some(&ok));
        // only a turn's own choice is reported back, when the next turn begins: a replacement in between must not wipe it
        if b.request == RequestKind::Move && !f.types.is_empty() { g.last = Some((1 - me, w.clone(), f.types.clone())) }
        let c = take(&f.mix, self.s.floor, &mut self.r);
        let mut l: Vec<_> = f.mix.iter().zip(&f.each).filter(|x| x.0 .1 > 0.005).collect(); l.sort_by(|a, b| b.0 .1.total_cmp(&a.0 .1));
        let pol: Vec<String> = l.iter().map(|((c, p), v)| format!("{{\"choice\":\"{}\",\"p\":{p:.3},\"v\":{v:.3}}}", text(c))).collect();
        Ok(format!("info sims {} steps {} worlds {} depth {:.1} value {:.3}{}\nbestmove {}\npolicy [{}]", f.sims, f.steps, w.len(), f.depth, f.value, if odd { " odd" } else if mended { " mended" } else { "" }, text(&c), pol.join(",")))
    }
}
/// Our choices that Showdown's request allows too.
fn fitting(b: &Battle, me: usize, opts: &[Vec<String>]) -> Vec<Choice> {
    b.legal_choices(me, false).into_iter().filter(|c| {
        // `choice_string` leaves out the pass of an empty slot on a move, but writes it when replacing
        let s = b.choice_string(me, c); let all: Vec<&str> = s.split(", ").map(str::trim).collect(); let full = all.len() == opts.len(); let mut p = all.into_iter();
        opts.iter().all(|l| (!full && l.len() == 1 && l[0] == "pass") || p.next().map_or(false, |x| l.iter().any(|y| y == x)))
    }).collect()
}
/// When none of our choices is one the request allows, what we remember of our own locks is wrong: the request says what is open.
fn relock(b: &mut Battle, me: usize, opts: &[Vec<String>]) {
    for (slot, l) in opts.iter().enumerate().take(2) {
        let p = Pos::new(me, slot);
        let choice = b.mon(p).map_or(false, |m| vgc::dex::dex().item(m.item).is_choice);
        let Some(m) = b.mon_mut(p) else { continue };
        let mut open: Vec<usize> = l.iter().filter_map(|x| x.strip_prefix("move ")?.split(' ').next()?.parse::<usize>().ok()).map(|x| x - 1).collect(); open.dedup();
        let u = &mut m.vol; u.encore_turns = 0; u.choice_lock = None; u.disable_turns = 0; u.taunt_turns = 0; u.throat_chop = 0; u.heal_block = 0; u.torment = false;
        if let [i] = open[..] { if i < m.nmoves as usize { if choice { m.vol.choice_lock = Some(m.moves[i]) } else { m.vol.encore_turns = 1; m.vol.encore_move = i as u8 } } }
    }
}
/// A move that can't be used twice in a row and that the request leaves open wasn't the last one used: `vgc::position` takes an encored move for it, even after a turn of Struggle.
fn unbar(b: &mut Battle, me: usize, opts: &[Vec<String>]) {
    for (slot, l) in opts.iter().enumerate().take(2) {
        let Some(m) = b.mon_mut(Pos::new(me, slot)) else { continue };
        let Some(id) = m.last_move else { continue };
        let Some(i) = m.moves[..m.nmoves as usize].iter().position(|&x| x == id) else { continue };
        if vgc::dex::dex().mv(id).has(vgc::dex::flags::CANTUSETWICE) && l.iter().any(|x| x.split(' ').nth(1) == Some(&(i + 1).to_string()) && x.starts_with("move ")) { m.last_move = None }
    }
}
/// A slot whose only choice is a move without a target, when nothing else explains it, has to Struggle: none of its moves is left (our count of uses leaves out what a foe's Pressure took).
fn starve(b: &mut Battle, me: usize, opts: &[Vec<String>]) {
    for (slot, l) in opts.iter().enumerate().take(2) { if l.len() == 1 && l[0] == "move 1" { if let Some(m) = b.mon_mut(Pos::new(me, slot)) { m.pp = [0; 4] } } }
}
/// Takes Imprison's seal off our moves. Showdown hides a true seal from our last active Pokémon: it then refuses the move and asks again.
fn unseal(b: &mut Battle, me: usize) { for slot in 0..2 { if let Some(m) = b.mon_mut(Pos::new(1 - me, slot)) { m.vol.imprison = false } } }
fn main() {
    let path = std::env::var("SAL_NET").unwrap_or_else(|_| concat!(env!("CARGO_MANIFEST_DIR"), "/nets/v17-battle.bin").into());
    let set = std::env::var("SAL_SET").unwrap_or_default();
    let seed = std::env::var("SAL_SEED").ok().and_then(|x| x.parse().ok()).unwrap_or_else(|| std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).unwrap().as_nanos() as u64);
    let num = |k: &str, d: usize| set.split(':').find_map(|x| x.strip_prefix(k)).map_or(d, |x| x.parse().unwrap());
    let (worlds, pworlds) = (num("worlds=", 6), num("pworlds=", 4));
    let rest: String = set.split(':').filter(|x| !x.is_empty() && !["worlds=", "pworlds=", "past=", "mend="].iter().any(|k| x.starts_with(k))).map(|x| format!(":{x}")).collect();
    let mut t = Table { s: Sal::new(&format!("sal:{path}{rest}"), seed ^ 77), state: Value::Null, r: Xoshiro::new(seed), worlds, pworlds, past: num("past=", 1) > 0, mend: num("mend=", 1) > 0, games: HashMap::new(), theirs: vec![] };
    let mut out = std::io::stdout();
    for line in std::io::stdin().lock().lines() {
        let Ok(line) = line else { break };
        let line = line.trim(); let (cmd, rest) = line.split_once(' ').unwrap_or((line, ""));
        let words: Vec<&str> = rest.rsplit('}').next().unwrap_or("").split_whitespace().collect();
        let say = match cmd {
            "vgc" => "id name Stockvish Salamence\nvgcok".to_string(), "isready" => "readyok".into(), "quit" => break, "" => continue,
            "position" | "teampreview" => match serde_json::from_str::<Value>(&rest[..rest.rfind('}').map_or(rest.len(), |i| i + 1)]) {
                Ok(v) => { t.state = v; if cmd == "position" { continue; } t.preview(arg(&words, "movetime", 3000)).unwrap_or_else(|e| format!("info error {e}\nbestmove default")) }
                Err(e) => { t.state = Value::Null; format!("info error {e}") }
            },
            "go" => t.go(arg(&words, "movetime", 1000), arg::<String>(&words, "game", "-".into()).as_str()).unwrap_or_else(|e| format!("info error {e}\nbestmove default")),
            "oppdid" => { let w: Vec<&str> = rest.split_whitespace().collect(); let (g, d) = if w.first() == Some(&"game") && w.len() > 1 { (w[1], &w[2..]) } else { ("-", &w[..]) }; format!("info belief {:.3}", t.saw(g, d)) }
            "endgame" | "newgame" => { let w = rest.split_whitespace().last().unwrap_or("-"); t.games.remove(w); continue; }
            _ => format!("info error unknown command {cmd}"),
        };
        if say.contains(" odd") || say.contains(" mended") || say.contains("info error") { eprintln!("{say}"); }
        writeln!(out, "{say}").ok(); out.flush().ok();
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    /// The worlds' share with one turn of sleep less is a third, whether or not `vgc::position` draws the length too.
    #[test]
    fn a_third_of_the_worlds_wake_a_turn_early() {
        let mut t = Table { s: Sal::new(&format!("sal:{}", concat!(env!("CARGO_MANIFEST_DIR"), "/nets/v15-battle.bin")), 1), state: Value::Null, r: Xoshiro::new(7), worlds: 6, pworlds: 4, past: true, mend: true, games: HashMap::new(), theirs: vec![] };
        for (slept, moves, left, share) in [(0, ["Protect", "Fake Out"], 3, 1.0 / 3.0), (1, ["Protect", "Fake Out"], 2, 1.0 / 3.0), (2, ["Protect", "Fake Out"], 1, 0.0), (1, ["Rest", "Fake Out"], 2, 0.0)] {
            let mon = |sp: &str, st: &str| serde_json::json!({"species": sp, "active": true, "hpPercent": 100, "status": st, "statusTurns": slept, "moves": moves});
            t.state = serde_json::json!({"side": 0, "request": "move", "turn": 3, "sides": [
                {"pokemon": [mon("Incineroar", "slp"), mon("Garchomp", "")]}, {"pokemon": [mon("Sneasler", "slp"), mon("Kingambit", "")]}]});
            let (mut all, mut early) = (0.0, [0.0; 2]);
            for _ in 0..500 { for (w, p) in t.guesses(6).unwrap() {
                all += w;
                for s in 0..2 { let m = p.battle.sides[s].mons.iter().find(|m| m.status == Status::Slp).unwrap(); if m.status_turns + 1 == left { early[s] += w } else { assert_eq!(m.status_turns, left) } }
            } }
            for e in early { assert!((e / all - share).abs() < 0.03, "{slept} turns asleep, {moves:?}: {} of the worlds, not {share}", e / all) }
        }
    }
    /// Moves we think sealed by Imprison but which the request leaves open are played, not Struggle.
    #[test]
    fn the_request_overrules_a_seal() {
        let mut t = Table { s: Sal::new(&format!("sal:{}", concat!(env!("CARGO_MANIFEST_DIR"), "/nets/v15-battle.bin")), 1), state: Value::Null, r: Xoshiro::new(7), worlds: 2, pworlds: 2, past: false, mend: true, games: HashMap::new(), theirs: vec![] };
        for (theirs, pp, right) in [(["Psychic", "Protect", "Trick Room", "Imprison"], [5, 5, 5, 0], vec!["move 1", "move 2", "move 3"]), (["Expanding Force", "Protect", "Trick Room", "Imprison"], [0, 5, 5, 0], vec!["move 2", "move 3"])] {
            let right: Vec<&str> = right.into_iter().map(|x| if x == "move 1" { "move 1 1" } else { x }).collect();
            t.state = serde_json::json!({"side": 0, "request": "move", "turn": 26, "options": [right, ["pass"]], "sides": [
                {"pokemon": [{"species": "Farigiraf", "active": 0, "hpPercent": 60, "status": "", "item": "sitrusberry", "moves": ["Psychic", "Protect", "Trick Room", "Sunny Day"], "pp": pp, "volatiles": []}]},
                {"pokemon": [{"species": "Farigiraf", "active": 0, "hpPercent": 60, "status": "", "item": "colburberry", "moves": theirs, "volatiles": ["imprison"]}]}]});
            let say = t.go(200, "x").unwrap(); let best = say.lines().find_map(|l| l.strip_prefix("bestmove ")).unwrap();
            assert!(t.state["options"][0].as_array().unwrap().iter().any(|x| x == best), "{say}"); assert!(say.contains(" mended"), "{say}");
        }
    }
    /// The same with an ally beside: the sealed slot has one move left, which our guess at theirs seals too, and the ally's choice must be allowed as well. (Garchomp's test.)
    #[test]
    fn the_request_overrules_a_seal_beside_an_ally() {
        let mut t = Table { s: Sal::new(&format!("sal:{}", concat!(env!("CARGO_MANIFEST_DIR"), "/nets/v15-battle.bin")), 1), state: Value::Null, r: Xoshiro::new(7), worlds: 2, pworlds: 2, past: false, mend: true, games: HashMap::new(), theirs: vec![] };
        let mon = |sp: &str, slot: u8, item: &str, moves: [&str; 4], vol: &[&str]| serde_json::json!({"species": sp, "active": slot, "hpPercent": 70, "status": "", "item": item, "moves": moves, "volatiles": vol});
        let options = [vec!["move 4 -2"], vec!["move 1", "move 2"]];
        t.state = serde_json::json!({"side": 0, "request": "move", "turn": 7, "options": options, "sides": [
            {"pokemon": [mon("Farigiraf", 0, "sitrusberry", ["Psychic", "Trick Room", "Protect", "Helping Hand"], &[]), mon("Sinistcha", 1, "colburberry", ["Rage Powder", "Matcha Gotcha", "Protect", "Trick Room"], &[])]},
            {"pokemon": [mon("Farigiraf", 0, "sitrusberry", ["Psychic", "Helping Hand", "Protect", "Imprison"], &["imprison"]), mon("Rillaboom", 1, "assaultvest", ["Fake Out", "Grassy Glide", "Wood Hammer", "High Horsepower"], &[])]}]});
        for _ in 0..10 {
            let say = t.go(100, "x").unwrap(); let best = say.lines().find_map(|l| l.strip_prefix("bestmove ")).unwrap();
            let (a, b) = best.split_once(", ").unwrap(); assert!(options[0].contains(&a) && options[1].contains(&b), "{say}"); assert!(say.contains(" mended"), "{say}");
        }
    }
    /// A replacement between two turns (one of ours fell or left) must not wipe what was expected of the turn: the belief still learns from it.
    #[test]
    fn a_replacement_does_not_forget_the_turn() {
        let mut t = Table { s: Sal::new(&format!("sal:{}", concat!(env!("CARGO_MANIFEST_DIR"), "/nets/v15-battle.bin:learn=1:people=ladder:ph=0.6:cap=0.5")), 1), state: Value::Null, r: Xoshiro::new(7), worlds: 2, pworlds: 2, past: false, mend: true, games: HashMap::new(), theirs: vec![] };
        let mon = |sp: &str, slot: Option<u8>, hp: u8, item: &str, moves: [&str; 4]| serde_json::json!({"species": sp, "active": slot, "hpPercent": hp, "fainted": hp == 0, "status": "", "item": item, "moves": moves, "volatiles": []});
        let state = |request: &str, hp: u8, options: Value| serde_json::json!({"side": 0, "request": request, "turn": 3, "options": options, "sides": [
            {"pokemon": [mon("Incineroar", Some(0), hp, "sitrusberry", ["Flare Blitz", "Knock Off", "Parting Shot", "Protect"]), mon("Garchomp", Some(1), 100, "lifeorb", ["Dragon Claw", "Earthquake", "Poison Jab", "Protect"]),
                mon("Rillaboom", None, 100, "assaultvest", ["Fake Out", "Grassy Glide", "Wood Hammer", "High Horsepower"]), mon("Farigiraf", None, 100, "colburberry", ["Psychic", "Helping Hand", "Protect", "Trick Room"])]},
            {"pokemon": [mon("Sneasler", Some(0), 100, "whiteherb", ["Fake Out", "Close Combat", "Dire Claw", "Protect"]), mon("Kingambit", Some(1), 100, "blackglasses", ["Kowtow Cleave", "Iron Head", "Sucker Punch", "Protect"])]}]});
        t.state = state("move", 100, serde_json::json!([["move 1 1", "move 1 2", "move 4"], ["move 1 1", "move 1 2", "move 4"]]));
        t.go(200, "x").unwrap();
        let n = t.games["x"].last.as_ref().expect("a turn is remembered").1.len();
        t.state = state("switch", 0, serde_json::json!([["switch 3", "switch 4"], ["pass"]]));
        t.state["forceSwitch"] = serde_json::json!([true, false]);
        let say = t.go(200, "x").unwrap(); assert!(say.contains("bestmove switch "), "{say}"); assert!(say.contains("info sims"), "{say}");
        assert_eq!(t.games["x"].last.as_ref().expect("still remembered after the replacement").1.len(), n);
        let was = t.games["x"].belief.odds; t.saw("x", &["move:closecombat", "move:kowtowcleave"]);
        assert!(t.games["x"].belief.odds != was, "the turn taught nothing"); assert!(t.games["x"].last.is_none());
    }
    /// A lock remembered wrongly must not lead to a choice Showdown refuses: its request decides.
    #[test]
    fn the_request_overrules_a_wrong_lock() {
        let mut t = Table { s: Sal::new(&format!("sal:{}", concat!(env!("CARGO_MANIFEST_DIR"), "/nets/v15-battle.bin")), 1), state: Value::Null, r: Xoshiro::new(7), worlds: 2, pworlds: 2, past: false, mend: true, games: HashMap::new(), theirs: vec![] };
        let mon = |sp: &str, slot: u8, item: &str, moves: [&str; 4], vol: &[&str]| serde_json::json!({"species": sp, "active": slot, "hpPercent": 100, "status": "", "item": item, "moves": moves, "volatiles": vol});
        for (vol, right, want) in [("encore:2:protect", vec!["move 1 1", "move 1 2"], "move 1 "), ("encore:2:protect", vec!["move 1 1", "move 1 2", "move 3 1", "move 3 2"], "move "), ("encore:2:dragonclaw", vec!["move 1 1", "move 1 2"], "move 1 ")] {
            t.state = serde_json::json!({"side": 0, "request": "move", "turn": 3, "options": [["move 4"], right], "sides": [
                {"pokemon": [mon("Incineroar", 0, "sitrusberry", ["Flare Blitz", "Knock Off", "Parting Shot", "Protect"], &["lastmove:protect", "encore:2:protect"]), mon("Garchomp", 1, "lifeorb", ["Dragon Claw", "Earthquake", "Poison Jab", "Protect"], &["lastmove:protect", vol])]},
                {"pokemon": [mon("Sneasler", 0, "whiteherb", ["Fake Out", "Close Combat", "Dire Claw", "Protect"], &[]), mon("Kingambit", 1, "blackglasses", ["Kowtow Cleave", "Iron Head", "Sucker Punch", "Protect"], &[])]}]});
            let say = t.go(200, "x").unwrap(); let best = say.lines().find_map(|l| l.strip_prefix("bestmove ")).unwrap();
            let (a, b) = best.split_once(", ").unwrap();
            assert_eq!(a, "move 4", "{say}"); assert!(right_has(&t.state, b) && b.starts_with(want), "{say}");
            assert_eq!(say.contains(" mended"), !vol.ends_with("dragonclaw"), "{say}"); assert!(!say.contains(" odd"), "{say}");
        }
        fn right_has(v: &Value, b: &str) -> bool { v["options"][1].as_array().unwrap().iter().any(|x| x == b) }
    }
    /// The request lists nothing but Struggle while we count one use left (a foe's Pressure took it): Struggle it is, and the partner chooses beside it.
    #[test]
    fn a_struggle_we_did_not_expect() {
        let mut t = Table { s: Sal::new(&format!("sal:{}", concat!(env!("CARGO_MANIFEST_DIR"), "/nets/v15-battle.bin")), 1), state: Value::Null, r: Xoshiro::new(7), worlds: 2, pworlds: 2, past: false, mend: true, games: HashMap::new(), theirs: vec![] };
        let mon = |sp: &str, slot: u8, item: &str, moves: [&str; 4], pp: [u8; 4], vol: &[&str]| serde_json::json!({"species": sp, "active": slot, "hpPercent": 100, "status": "", "item": item, "moves": moves, "pp": pp, "volatiles": vol});
        let pult = |pp: [u8; 4]| mon("Dragapult", 1, "choicescarf", ["Shadow Ball", "Draco Meteor", "Flamethrower", "U-turn"], pp, &["lastmove:dracometeor", "choicelock:dracometeor"]);
        let cat = mon("Incineroar", 0, "sitrusberry", ["Flare Blitz", "Knock Off", "Parting Shot", "Protect"], [16, 20, 20, 8], &[]);
        for (pp, alone) in [([16, 1, 16, 20], true), ([16, 1, 16, 20], false), ([16, 0, 16, 20], false)] {
            let beside: Vec<&str> = if alone { vec!["pass"] } else { vec!["move 1 1", "move 1 2", "move 2 1", "move 2 2", "move 3 1", "move 3 2", "move 4"] };
            let mut gone = cat.clone(); if alone { gone["fainted"] = true.into(); gone["hpPercent"] = 0.into(); }
            t.state = serde_json::json!({"side": 0, "request": "move", "turn": 10, "options": [beside, ["move 1"]], "sides": [
                {"pokemon": [gone, pult(pp)]},
                {"pokemon": [{"species": "Farigiraf", "active": 0, "hpPercent": 60, "status": "", "item": "sitrusberry", "moves": ["Twin Beam", "Trick Room", "Protect", "Helping Hand"], "volatiles": []}, {"species": "Garchomp", "active": 1, "hpPercent": 60, "status": "", "item": "lifeorb", "moves": ["Earth Power", "Draco Meteor", "Power Gem", "Protect"], "volatiles": []}]}]});
            let say = t.go(200, "x").unwrap(); let best = say.lines().find_map(|l| l.strip_prefix("bestmove ")).unwrap();
            let last = best.split(", ").last().unwrap(); assert_eq!(last, "move 1", "{say}"); assert!(!say.contains(" odd"), "{say}");
            if !alone { let first = best.split(", ").next().unwrap(); assert!(t.state["options"][0].as_array().unwrap().iter().any(|x| x == first), "{say}"); }
        }
    }
    /// Encore on Gigaton Hammer: a turn of Struggle, then the Hammer is open again and the only choice.
    #[test]
    fn an_encored_hammer_after_a_struggle() {
        let mut t = Table { s: Sal::new(&format!("sal:{}", concat!(env!("CARGO_MANIFEST_DIR"), "/nets/v15-battle.bin")), 1), state: Value::Null, r: Xoshiro::new(7), worlds: 2, pworlds: 2, past: false, mend: true, games: HashMap::new(), theirs: vec![] };
        let mon = |sp: &str, slot: u8, item: &str, moves: [&str; 4], pp: [u8; 4], vol: &[&str]| serde_json::json!({"species": sp, "active": slot, "hpPercent": 60, "status": "", "item": item, "moves": moves, "pp": pp, "volatiles": vol});
        t.state = serde_json::json!({"side": 0, "request": "move", "turn": 10, "options": [["move 2 1", "move 2 2", "move 2 -2"], ["move 1", "move 2 1", "move 2 2", "move 2 -1", "move 3 1", "move 3 2", "move 3 -1", "move 4"]], "sides": [
            {"pokemon": [mon("Tinkaton", 0, "assaultvest", ["Fake Out", "Gigaton Hammer", "Play Rough", "Knock Off"], [12, 5, 12, 20], &["fakeoutused", "lastmove:struggle", "movesused:fakeout,gigatonhammer,playrough", "encore:1:gigatonhammer"]), mon("Charizard", 1, "charizarditey", ["Heat Wave", "Weather Ball", "Scorching Sands", "Protect"], [10, 11, 12, 7], &["lastmove:protect", "protect_count:1"])]},
            {"pokemon": [{"species": "Salamence", "active": 0, "hpPercent": 24, "status": "", "item": "salamencite", "moves": ["Hyper Voice", "Draco Meteor", "Tailwind", "Protect"], "volatiles": []}]}]});
        let say = t.go(200, "x").unwrap(); let best = say.lines().find_map(|l| l.strip_prefix("bestmove ")).unwrap(); let (a, b) = best.split_once(", ").unwrap();
        for (i, x) in [a, b].iter().enumerate() { assert!(t.state["options"][i].as_array().unwrap().iter().any(|y| y == x), "{say}"); }
        assert!(say.contains(" mended") && !say.contains(" odd"), "{say}");
        // with a Struggle beside it that we didn't expect either
        t.state["options"][1] = serde_json::json!(["move 1"]);
        let say = t.go(200, "x").unwrap(); let best = say.lines().find_map(|l| l.strip_prefix("bestmove ")).unwrap(); let (a, b) = best.split_once(", ").unwrap();
        assert!(a.starts_with("move 2 ") && b == "move 1" && !say.contains(" odd"), "{say}");
    }
}
