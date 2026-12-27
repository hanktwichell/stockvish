//! The network player behind the engines' command protocol (engine/docs/ARCHITECTURE.md), after Salamence's: the harness
//! follows the battle, `vgc::position` turns its state into full positions with the hidden sets drawn from what is known,
//! and `search` plays one mix of ours across all of them.
//!
//! The network, and the one that says how people play ("" for none), are `main.rs`'s to name; $DITTO_SET:
//! `key=value:...` as in `player.rs`, and `worlds=N`. $DITTO_PERSON=NET: plays like a person with that network's habits (`Hum`), as a test opponent.
use crate::player::{Dit, Hum};
use crate::search::*;
use serde_json::Value;
use std::collections::HashMap;
use std::io::{BufRead, Write};
use std::time::{Duration, Instant};
use vgc::position::{determinizations, Position};
use vgc::rng::Xoshiro;
use vgc::search::player::slot_keys;
use vgc::sim::choice::{Choice, SlotChoice};
use vgc::state::*;

/// What is kept of one battle: which type of player this looks like, and the last search's view of their choices.
struct Game { belief: Belief, last: Option<(usize, Vec<(f32, Battle)>, Vec<Vec<(Choice, [f32; 4])>>)> }
/// `person`: plays like the ladder's people instead (a test opponent, $DITTO_PERSON).
struct Table { person: Option<Hum>, s: Dit, state: Value, r: Xoshiro, worlds: usize, games: HashMap<String, Game> }

fn arg<T: std::str::FromStr>(w: &[&str], key: &str, or: T) -> T { w.iter().position(|x| *x == key).and_then(|i| w.get(i + 1)).and_then(|x| x.parse().ok()).unwrap_or(or) }

/// Champions' Last Resort may be chosen once every other move was used since the Pokemon came in, which the state does not carry. Ours: the
/// request says whether it may (with a target: a bare "move 1" is Struggle). Theirs: the moves whose PP show a use. Without this its user had no
/// move at all, and was given one it does not have.
fn used(state: &Value, p: &mut Position) {
    let k = vgc::ids::ids(); let me = p.side;
    for s in 0..2 { for slot in 0..2 {
        let w = p.battle.sides[s].active[slot] as usize; if w >= p.battle.sides[s].n as usize { continue }
        let m = &mut p.battle.sides[s].mons[w]; let Some(at) = m.move_slot(k.m_lastresort) else { continue };
        let bits = match offered(state, slot).filter(|_| s == me) {
            Some(l) => { let name = format!("move {} ", at + 1); if l.iter().any(|x| x.strip_prefix(&name).is_some_and(|t| t.starts_with(|c: char| c == '-' || c.is_ascii_digit()))) { u8::MAX } else { continue } }
            None => (0..m.nmoves as usize).filter(|&j| m.pp[j] < vgc::dex::max_pp(vgc::dex::dex().mv(m.moves[j]))).fold(0, |b, j| b | 1 << j),
        };
        m.vol.moves_used |= bits;
    } }
}
/// What Showdown's request offers our Pokemon in `slot`, when the state says.
fn offered(state: &Value, slot: usize) -> Option<Vec<&str>> { Some(state.get("options")?.get(slot)?.as_array()?.iter().filter_map(|x| x.as_str()).collect()) }
/// Our own Choice lock, which the state does not carry in random formats: it is guessed from the last move, and forgotten once that was Struggle.
/// The request knows better: a holder offered one move is locked into it; one offered only Struggle ("move 1"), into the move that is disabled.
/// Whatever else leaves only Struggle, no move of ours can be chosen then.
fn locked(state: &Value, p: &mut Position) {
    if p.battle.request != RequestKind::Move { return } let me = p.side;
    for slot in 0..2 {
        let w = p.battle.sides[me].active[slot] as usize; if w >= p.battle.sides[me].n as usize { continue }
        let Some(l) = offered(state, slot) else { continue }; let own = |b: &Battle| -> Vec<(usize, String)> { b.slot_options(me, slot, false).iter().filter_map(|o| match o {
            SlotChoice::Move { slot: at, .. } => { let mut c = Choice::PASS; c.slots[slot] = *o; b.choice_string(me, &c).split(", ").map(str::trim).find(|x| x.starts_with("move")).map(|x| (*at as usize, x.to_string())) } _ => None }).collect() };
        let ours = own(&p.battle); let mut at: Vec<usize> = ours.iter().filter(|x| l.contains(&x.1.as_str())).map(|x| x.0).collect(); at.dedup();
        let only = l.contains(&"move 1") && l.iter().all(|x| *x == "move 1" || !x.starts_with("move"));
        let m = &mut p.battle.sides[me].mons[w]; let holds = m.vol.choice_lock.is_none() && vgc::dex::dex().item(m.item).is_choice;
        // the move that cannot be used: disabled, or out of PP. After Struggle that is the lock, though "move 1" may read as a first move without a target too
        let gone = if m.vol.disable_turns > 0 { Some(m.vol.disable_move) } else { (0..m.nmoves as usize).find(|&j| m.pp[j] == 0).map(|j| m.moves[j]) };
        if only && (at.is_empty() || holds && gone.is_some() && m.last_move == Some(vgc::ids::ids().m_struggle)) {
            if holds && gone.is_some() { m.vol.choice_lock = gone }
            if !own(&p.battle).iter().any(|x| x.1 == "move 1") { p.battle.sides[me].mons[w].pp = Default::default() }
        } else if let (true, [i]) = (holds, &at[..]) { if *i < m.nmoves as usize { m.vol.choice_lock = Some(m.moves[*i]) } }
    }
}
/// `n` positions with what is hidden filled in, equal ones merged: (how often it came up, the position).
pub fn guesses(state: &Value, n: usize, r: &mut Xoshiro) -> Result<Vec<(f32, Position)>, String> {
    let mut v = determinizations(state, n, r.next_u64())?;
    for p in &mut v { used(state, p); locked(state, p) }
    let k = v[0].battle.request;
    // (the turns left asleep are hidden too, and no part of a set's key)
    let keys = |b: &Battle| -> Vec<u64> { (0..2).flat_map(|s| b.sides[s].mons[..b.sides[s].n as usize].iter().flat_map(|m| [crate::facts::key(m), m.status_turns as u64])).collect() };
    let mut out: Vec<(f32, Vec<u64>, Position)> = vec![];
    for p in v {
        if p.battle.request != k { continue; }
        let q = keys(&p.battle);
        match out.iter_mut().find(|o| o.1 == q) { Some(o) => o.0 += 1.0, None => out.push((1.0, q, p)) }
    }
    Ok(out.into_iter().map(|(w, _, p)| (w, p)).collect())
}

impl Table {
    fn fresh(&self) -> Game { Game { belief: self.s.belief.clone(), last: None } }
    /// What they did last turn (`move:id`, `switch:species` or `-` a slot): moves the belief about what they play like.
    fn saw(&mut self, game: &str, did: &[&str]) -> f32 {
        let new = self.fresh();
        let g = self.games.entry(game.into()).or_insert(new);
        if let Some((foe, w, m)) = g.last.take() {
            if did.iter().any(|x| *x != "-") && m.len() == w.len() {
                let fits = |b: &Battle, c: &Choice| { let k = slot_keys(b, foe, c); (0..2).all(|s| did.get(s).map_or(true, |x| *x == "-" || k[s].as_deref() == Some(*x))) };
                let own: Vec<Vec<(Choice, [f32; 4], bool)>> = w.iter().zip(&m).map(|((_, b), l)| l.iter().map(|(c, p)| (*c, *p, fits(b, c))).collect()).collect();
                g.belief.saw_marked(&w.iter().map(|x| x.0).zip(own.iter()).collect::<Vec<_>>());
            }
        }
        g.belief.odds[0]
    }
    /// The slots' choices Showdown's request allows, when the state says.
    fn allowed(&self) -> Vec<Vec<String>> { self.state.get("options").and_then(|x| x.as_array()).map(|x| x.iter().map(|l| l.as_array().into_iter().flatten().filter_map(|y| y.as_str().map(str::to_string)).collect()).collect()).unwrap_or_default() }
    fn go(&mut self, ms: u64, threads: Option<usize>, game: &str) -> Result<String, String> {
        let t0 = Instant::now();
        let v = guesses(&self.state, if self.person.is_some() { 1 } else { self.worlds }, &mut self.r)?;
        let (me, b) = (v[0].1.side, v[0].1.battle);
        let text = |c: &Choice| b.choice_string(me, c);
        let opts = self.allowed();
        let fits = |c: &Choice| -> bool { let s = text(c); let mut p = s.split(", ").map(str::trim); opts.iter().all(|l| (l.len() == 1 && l[0] == "pass") || p.next().map_or(false, |x| l.iter().any(|y| y == x))) };
        let legal = b.legal_choices(me, false);
        let open: Vec<Choice> = legal.iter().filter(|c| fits(c)).copied().collect();
        let odd = open.is_empty();
        let open = if odd { legal } else { open };
        if open.len() <= 1 { return Ok(format!("bestmove {}", open.first().map_or("default".into(), text))); }
        if let Some(h) = self.person.as_mut() { let c = h.among(&b, me, open); return Ok(format!("bestmove {}", text(&c))); }
        let w: Vec<(f32, Battle)> = v.iter().map(|(p, q)| (*p, q.battle)).collect();
        let mut p = self.s.p.clone();
        p.steps = 0;
        if let Some(t) = threads { p.threads = t.clamp(1, 64) }
        // a replacement is a smaller choice: half the time
        let ms = if b.request == RequestKind::Move { ms } else { ms / 2 };
        p.time = Duration::from_millis(ms.saturating_sub(25)).saturating_sub(t0.elapsed()).max(Duration::from_millis(5));
        let ok = |c: &Choice| open.contains(c);
        let new = self.fresh();
        if self.games.len() > 60 { self.games.clear() }
        let g = self.games.entry(game.into()).or_insert(new);
        p.types = g.belief.types();
        let mut z = Search::new(self.s.net, &mut self.s.st, p, self.r.next_u64());
        if let Some((n, st)) = self.s.people.as_mut() { z.people = Some((*n, st)) }
        z.crew = Some(&mut self.s.crew);
        let f = z.run(&w, me, Some(&ok));
        // only a turn's own choice is reported back
        g.last = (b.request == RequestKind::Move && !f.types.is_empty()).then(|| (1 - me, w.clone(), f.types.clone()));
        let c = take(&f.mix, self.s.floor, &mut self.r);
        let mut l: Vec<_> = f.mix.iter().zip(&f.each).filter(|x| x.0 .1 > 0.005).collect();
        l.sort_by(|a, b| b.0 .1.total_cmp(&a.0 .1));
        let pol: Vec<String> = l.iter().map(|((c, p), v)| format!("{{\"choice\":\"{}\",\"p\":{p:.3},\"v\":{v:.3}}}", text(c))).collect();
        Ok(format!("info sims {} steps {} worlds {} depth {:.1} value {:.3} human {:.3}{}\nbestmove {}\npolicy [{}]", f.sims, f.steps, w.len(), f.depth, f.value, g.belief.odds[0], if odd { " odd" } else { "" }, text(&c), pol.join(",")))
    }
}

/// Runs the command loop on standard input and output, as the program called `name`.
pub fn serve(name: &str, net: &str, people: &str, set: &str) {
    let seed = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).unwrap().as_nanos() as u64;
    let worlds = set.split(':').find_map(|x| x.strip_prefix("worlds=")).map_or(8, |x| x.parse().expect("worlds="));
    let mut spec = format!("dit:{net}");
    if !people.is_empty() { spec += &format!(":people={people}") }
    for x in set.split(':').filter(|x| !x.is_empty() && !x.starts_with("worlds=")) { spec += &format!(":{x}") }
    let person = std::env::var("DITTO_PERSON").ok().map(|p| Hum::new(&format!("hum:{p}:net={net}"), seed ^ 99));
    let mut t = Table { person, s: Dit::new(&spec, seed ^ 77), state: Value::Null, r: Xoshiro::new(seed), worlds, games: HashMap::new() };
    let mut out = std::io::stdout();
    for line in std::io::stdin().lock().lines() {
        let Ok(line) = line else { break };
        let line = line.trim();
        let (cmd, rest) = line.split_once(' ').unwrap_or((line, ""));
        let words: Vec<&str> = rest.rsplit('}').next().unwrap_or("").split_whitespace().collect();
        let say = match cmd {
            "vgc" => format!("id name {name}\nvgcok"),
            "isready" => "readyok".into(),
            "quit" => break,
            "" => continue,
            "position" => match serde_json::from_str::<Value>(rest) {
                // (a position that can't be read is said at once, as the other engines do)
                Ok(v) => { let bad = vgc::position::from_json(&v).err(); t.state = v; match bad { Some(e) => format!("info error {e}"), None => continue } }
                Err(e) => { t.state = Value::Null; format!("info error {e}") }
            },
            "go" => t.go(arg(&words, "movetime", 1000), words.iter().position(|x| *x == "threads").and_then(|i| words.get(i + 1)).and_then(|x| x.parse().ok()).filter(|x| *x > 1), &arg::<String>(&words, "game", "-".into())).unwrap_or_else(|e| format!("info error {e}\nbestmove default")),
            "oppdid" => {
                let w: Vec<&str> = rest.split_whitespace().collect();
                let (g, d) = if w.first() == Some(&"game") && w.len() > 1 { (w[1], &w[2..]) } else { ("-", &w[..]) };
                format!("info belief {:.3}", t.saw(g, d))
            }
            "endgame" | "newgame" => { t.games.remove(rest.split_whitespace().last().unwrap_or("-")); continue; }
            _ => format!("info error unknown command {cmd}"),
        };
        writeln!(out, "{say}").ok();
        out.flush().ok();
    }
}
