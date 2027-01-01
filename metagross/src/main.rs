//! Metagross behind the command protocol of `engine/docs/ARCHITECTURE.md`, so that the shared Showdown harness can play it
//! (`harness/engine_player.js` with `path=.../metagross-engine`). The harness follows the battle and hands over a state;
//! the shared position reader (`vgc::position`) turns it into full positions with what is hidden drawn from what is
//! known; Metagross decides.
//!
//! $MG_NET: the network (default `nets/metagross.bin` beside this crate). $MG_SET: `key=value:...` as in `player.rs`,
//! and `worlds=` / `pworlds=` (guesses at the hidden sets in a move and at the preview), `belief=1` (the guesses come weighted from
//! `belief.rs` instead of the position reader), `blind=T` (closed sheets: answer with weight T an opponent who cannot see our
//! sets, `search.rs`), `habit=CAP` (learn this opponent's habits from the harness's `oppdid` lines), and for open sheets `back=1` (which two
//! they kept in the back is guessed from what our preview expected of them and the leads they showed, `setmem.rs`) and `set=S`
//! (a best of three: the earlier games against this player with this team, counted by the harness's `mem=` memory, tell the
//! preview and the guess of the back what they did before; S scales how much that is trusted, 0: not at all).
//! A returning opponent (the harness run with `mem=FILE:bk:own`, any sheets): `past=S` (the preview leans on how they led and what
//! they brought before, `oppPreview`; the share is S·n/(n+2) for n earlier games), `own=W` (how our own plans did between these two
//! teams, `ownResults`, moves each plan's value by W times `setmem::own_bonus`; with `hope=1` measured against what the preview expects to win, not against our average), `open=S` (harness option `op`: on turn 1 a
//! returning opponent repeats what it did from these leads with share S·n/(n+2), `setmem::opening`), `recall=1` (closed sheets: an item, ability or move
//! the harness is sure of, as after seeing it in an earlier game, counts as seen). `picks=FILE:pk=S`
//! (the preview expects with share S what ladder opponents bring, `picks.rs`, default file `nets/picks.json`; `past` takes over as it grows). $MG_SEED fixes the dice.
use metagross::{player::Mg, preview, search::*, setmem::*};
use std::collections::HashMap;
use vgc::sim::choice::TeamChoice;
use serde_json::Value;
use std::io::{BufRead, Write};
use std::time::{Duration, Instant};
use vgc::position::{determinizations, team_choice_string, Position};
use vgc::rng::Xoshiro;
use vgc::sim::choice::Choice;
use vgc::state::*;

/// What we hold of one opponent's team between the preview and the end of a set: the earlier games, what the latest preview
/// expected of them, and the running game's leads and the back we have seen (places in their six).
#[derive(Default)]
struct Met { mem: SetMem, pred: Vec<(TeamChoice, f32)>, leads: Option<[u8; 2]>, seen: Vec<u8>, live: bool }

struct Table { picks: Option<metagross::picks::Picks>, pk: f32, past: f32, own: f32, hope: bool, open: f32, recall: bool, set: f32, back: bool, flat: f32, met: HashMap<u64, Met>, s: Mg, state: Value, r: Xoshiro, worlds: usize, pworlds: usize, belief: bool, blind: f32, habit: metagross::habit::Habit, prev: Option<(Battle, usize)>,
    /// The search's guess at the other side's strategy on the turn we last chose for, and how well guesses have predicted so far
    /// (moves seen; summed log chance under the network's priors, under the search's strategy, and the share its likeliest was right).
    guess: Vec<(Choice, f32)>, tally: [f64; 4],
    /// When the first line of the request being served was read: the harness's clock starts as it writes that line.
    asked: Option<Instant>,
    /// What the clock has shown of this machine lately, each fading by a tenth a decision: the longest the search was kept from
    /// the clock, and by how much an answer missed its own target.
    gap: Duration, slip: Duration }
fn arg<T: std::str::FromStr>(w: &[&str], key: &str, or: T) -> T { w.iter().position(|x| *x == key).and_then(|i| w.get(i + 1)).and_then(|x| x.parse().ok()).unwrap_or(or) }

impl Table {
    /// When the answer to a request of `ms` must be written: `ms` after the request was read, less a margin for what happens after
    /// the last look at the clock (writing, the pipe, the harness waking up): 25 ms or a fiftieth of the budget, plus twice the
    /// longest recent wait for the processor, plus the last miss. `$MG_MARGIN`: the fixed part in ms.
    fn target(&mut self, ms: u64) -> (Instant, Instant) {
        let t0 = self.asked.take().unwrap_or_else(Instant::now);
        let fixed = std::env::var("MG_MARGIN").ok().and_then(|x| x.parse().ok()).unwrap_or((ms / 50).max(25));
        let margin = (Duration::from_millis(fixed) + self.gap * 2 + self.slip).min(Duration::from_millis(ms / 2));
        (t0 + Duration::from_millis(ms), t0 + Duration::from_millis(ms) - margin)
    }
    /// Notes how the decision went against its target, and says how much of the budget was left (negative: over).
    fn clocked(&mut self, limit: Instant, target: Instant, gap: Duration) -> String {
        let now = Instant::now();
        self.gap = (self.gap * 9 / 10).max(gap.min(Duration::from_millis(500)));
        self.slip = (self.slip * 9 / 10).max(now.saturating_duration_since(target).min(Duration::from_millis(500)));
        let left = if now <= limit { (limit - now).as_secs_f64() } else { -((now - limit).as_secs_f64()) };
        format!("left {:.0}", left * 1e3)
    }
    /// Full positions for what the state leaves open, with weights; those asking for another kind of choice than the first are dropped.
    fn guesses(&mut self, n: usize) -> Result<Vec<(f32, Position)>, String> { let st = self.state.clone(); self.guesses_of(&st, n) }
    /// Their six as the state lists them, and a key that tells this team from others.
    fn theirs(&self) -> Option<(usize, u64)> {
        let me = self.state.get("side")?.as_u64()? as usize;
        let l = self.state.get("sides")?.get(1 - me)?.get("pokemon")?.as_array()?;
        if l.len() != 6 { return None; }
        let mut h: u64 = 0xcbf29ce484222325;
        for p in l { for k in ["species", "item", "ability", "moves"] { let t = if k == "species" { p.get("baseSpecies").or(p.get(k)) } else { p.get(k) }; for b in t.map_or(String::new(), |x| x.to_string()).bytes() { h = (h ^ b as u64).wrapping_mul(0x100000001b3) } } }
        Some((1 - me, h))
    }
    /// Open sheets, during a game: a world for each way to fill their unseen places, weighed by what the preview expected of
    /// them (and, in a set, by what they did before). None when there is nothing to guess or nothing known to guess from.
    fn back_worlds(&mut self) -> Option<Vec<(f32, Position)>> {
        if (!self.back && self.set <= 0.0) || self.state.get("cts").and_then(|x| x.as_bool()).unwrap_or(true) { return None; }
        let (foe, key) = self.theirs()?;
        let l = self.state["sides"][foe]["pokemon"].as_array()?;
        let shown: Vec<u8> = (0..6u8).filter(|&i| { let p = &l[i as usize]; p["revealed"].as_bool().unwrap_or(false) || !p["active"].is_null() || p["fainted"].as_bool().unwrap_or(false) }).collect();
        let m = self.met.entry(key).or_default();
        if !m.live { m.live = true; m.leads = None; m.seen.clear(); }
        if m.leads.is_none() { if shown.len() == 2 { m.leads = Some([shown[0], shown[1]]) } else { return None; } }
        let leads = m.leads?;
        m.seen = shown.iter().copied().filter(|i| !leads.contains(i)).collect();
        if m.seen.len() >= 2 || !self.back { return None; }
        let ways = backs(&m.pred, leads, &m.seen, 6, self.flat);
        let mut out = vec![];
        for (own, p) in ways {
            if p < 0.02 { continue; }
            let mut st = self.state.clone();
            st["sides"][foe]["backs"] = serde_json::json!([[own, 1.0]]);
            let v = self.guesses_of(&st, 1).ok()?;
            out.push((p * v[0].0, v.into_iter().next()?.1));
        }
        let k = out.first()?.1.battle.request;
        Some(out.into_iter().filter(|p| p.1.battle.request == k).collect())
    }
    fn guesses_of(&mut self, state: &Value, n: usize) -> Result<Vec<(f32, Position)>, String> {
        let seed = self.r.next_u64();
        if self.belief { if let Ok(v) = metagross::belief::worlds(state, n.max(1), seed) { if !v.is_empty() { let k = v[0].1.battle.request; return Ok(v.into_iter().filter(|p| p.1.battle.request == k).collect()); } } }
        let v = determinizations(state, n.max(1), seed)?;
        let k = v[0].battle.request;
        Ok(v.into_iter().filter(|p| p.battle.request == k).map(|p| (1.0, p)).collect())
    }
    fn preview(&mut self, ms: u64) -> Result<String, String> {
        let (limit, target) = self.target(ms);
        let v = self.guesses(self.pworlds)?;
        let me = v[0].1.side;
        let w: Vec<(f32, Battle)> = v.iter().map(|(p, q)| (*p, q.battle)).collect();
        let mut p = self.s.p.clone(); p.steps = self.s.psteps; p.mine = self.s.pm; p.theirs = self.s.pm; p.time = Duration::from_secs(60);
        // (never zero: that would mean no limit)
        let left = target.saturating_duration_since(Instant::now()).max(Duration::from_millis(1));
        let seed = self.r.next_u64();
        // a set: what this player did in the earlier games with this team (the harness's memory counts them; none: a stranger)
        let mut lean = None;
        let key = if self.back || self.set > 0.0 { self.theirs() } else { None };
        if let Some((_, key)) = key {
            if self.met.len() > 256 { self.met.clear() }
            let n = self.state.get("oppPreview").and_then(|x| x.get("n")).and_then(|x| x.as_f64()).unwrap_or(0.0).round() as usize;
            let m = self.met.entry(key).or_default();
            if let Some(l) = m.leads.take() { if m.live { m.mem.games.push(Past { leads: [l[0].min(l[1]), l[0].max(l[1])], back: std::mem::take(&mut m.seen) }) } }
            m.live = false;
            if n == 0 || self.set <= 0.0 { m.mem.games.clear() }
            else if m.mem.games.len() != n {
                // we did not follow those games ourselves: what the harness kept of them (leads; the back only where it is certain)
                m.mem.games.clear();
                let o = &self.state["oppPreview"];
                let br: Vec<f64> = o["brought"].as_array().map(|x| x.iter().map(|y| y.as_f64().unwrap_or(0.0)).collect()).unwrap_or_default();
                for g in o["leads"].as_array().into_iter().flatten() {
                    let (a, b, c) = (g[0].as_u64().unwrap_or(9) as u8, g[1].as_u64().unwrap_or(9) as u8, g[2].as_f64().unwrap_or(0.0).round() as usize);
                    if a > 5 || b > 5 || a == b { continue; }
                    let back: Vec<u8> = (0..6u8).filter(|i| *i != a && *i != b && br.get(*i as usize).map_or(false, |x| *x >= n as f64)).take(2).collect();
                    for _ in 0..c.min(4) { m.mem.games.push(Past { leads: [a.min(b), a.max(b)], back: back.clone() }) }
                }
            }
            if std::env::var("MG_LOG").is_ok() { eprintln!("met {key:x} n {n} games {:?}", m.mem.games.iter().map(|g| (g.leads, g.back.clone())).collect::<Vec<_>>()) }
            if self.set > 0.0 { lean = m.mem.repeat(&preview::options(6)).map(|(q, s)| (q, (s * self.set).min(0.95))) }
        }
        let mut known = String::new();
        if let Some(l) = &lean { known = format!(" set {} lean {:.2}", key.and_then(|k| self.met.get(&k.1)).map_or(0, |m| m.mem.games.len()), l.1) }
        // a returning opponent: how they led and what they brought, and how our own plans did against this team
        let num = |x: &Value| x.as_f64().unwrap_or(-1.0);
        let opp = &self.state["oppPreview"];
        if self.past > 0.0 && num(&opp["n"]) > 0.0 && v[0].1.battle.sides[1 - me].n == 6 {
            let leads: Vec<([u8; 2], f32)> = opp["leads"].as_array().into_iter().flatten().filter(|g| (0.0..6.0).contains(&num(&g[0])) && (0.0..6.0).contains(&num(&g[1])) && num(&g[0]) != num(&g[1]) && num(&g[2]) > 0.0).map(|g| ([num(&g[0]) as u8, num(&g[1]) as u8], num(&g[2]) as f32)).collect();
            let br: Vec<f32> = opp["brought"].as_array().into_iter().flatten().map(|x| num(x).max(0.0) as f32).collect();
            if let Some((q, s)) = past_plans(&preview::options(6), num(&opp["n"]) as f32, &leads, &br) { let s = (s * self.past).min(0.9); known = format!(" past {:.1} lean {s:.2}", num(&opp["n"])); lean = Some((q, s)); }
        }
        // what ladder opponents bring, under whatever is known of this one
        if let (Some(m), true) = (&self.picks, v[0].1.battle.sides[1 - me].n == 6) {
            let (q, s) = metagross::picks::blend(&m.of(&v[0].1.battle, 1 - me, &preview::options(6)), self.pk, lean.take());
            known += &format!(" picks {s:.2}"); lean = Some((q, s));
        }
        let mut bonus = None;
        if self.own > 0.0 && v[0].1.battle.sides[me].n == 6 {
            let games: Vec<([u8; 2], Vec<u8>, bool)> = self.state["ownResults"]["games"].as_array().into_iter().flatten().filter_map(|g| {
                let l: Vec<u8> = g[0].as_array()?.iter().map(|x| num(x) as u8).collect();
                let f: Vec<u8> = g[1].as_array()?.iter().map(|x| num(x) as u8).collect();
                if l.len() != 2 || l.iter().chain(&f).any(|x| *x > 5) { return None; }
                Some(([l[0], l[1]], f, num(&g[2]) > 0.5))
            }).collect();
            if !games.is_empty() { known += &format!(" own {}", games.len()); let (o, w) = (preview::options(6), self.own);
                bonus = Some(if self.hope { own_hope(&o, &games, 2.0).into_iter().map(|(a, b)| (a * w, b * w)).collect::<Vec<_>>() } else { own_bonus(&o, &games, 2.0).into_iter().map(|x| (x * w, 0.0)).collect() }) }
        }
        let f = preview::preview_known(self.s.judge.as_mut(), &w, me, left, &p, 0, seed, lean.as_ref().map(|l| (&l.0[..], l.1)), bonus.as_deref());
        if let Some((_, key)) = key { if let Some(m) = self.met.get_mut(&key) { m.pred = f.theirs.clone() } }
        let c = preview::take(&f.mix, self.s.pfloor, &mut self.r);
        let clock = self.clocked(limit, target, Duration::ZERO);
        let mut l: Vec<_> = f.mix.iter().filter(|x| x.1 > 0.005).collect();
        l.sort_by(|a, b| b.1.total_cmp(&a.1));
        let pol: Vec<String> = l.iter().map(|(c, p)| format!("{{\"choice\":\"{}\",\"p\":{p:.3}}}", team_choice_string(&v[0].1, &c.0))).collect();
        Ok(format!("info worlds {} searches {} value {:.3}{known} {clock}\nbestmove {}\npolicy [{}]", w.len(), f.searched, f.value, team_choice_string(&v[0].1, &c.0), pol.join(",")))
    }
    /// The slots' choices Showdown's request allows, when the state says.
    fn allowed(&self) -> Vec<Vec<String>> { self.state.get("options").and_then(|x| x.as_array()).map(|x| x.iter().map(|l| l.as_array().into_iter().flatten().filter_map(|y| y.as_str().map(str::to_string)).collect()).collect()).unwrap_or_default() }
    /// What the other side did on the turn we last chose for: one step for the habits.
    fn oppdid(&mut self, words: &[&str]) {
        let Some((b, me)) = self.prev.take() else { return };
        if words.len() < 2 { return; }
        let obs = [words[words.len() - 2], words[words.len() - 1]];
        let foe = 1 - me;
        let s = self.s.judge.see(&b, true);
        let (legal, of) = metagross::habit::facts(&b, foe);
        if legal != s.legal[foe] { return; }
        let hit: Vec<bool> = legal.iter().map(|c| { let k = vgc::search::player::slot_keys(&b, foe, c); (0..2).all(|q| obs[q] == "-" || k[q].as_deref() == Some(obs[q])) }).collect();
        if hit.iter().any(|h| *h) && !hit.iter().all(|h| *h) {
            let pp: f32 = s.prior[foe].iter().zip(&hit).filter(|x| *x.1).map(|x| x.0).sum();
            let on = |c: &Choice| legal.iter().position(|x| x == c).map_or(false, |i| hit[i]);
            let ps: f32 = self.guess.iter().filter(|x| on(&x.0)).map(|x| x.1).sum();
            let top = self.guess.iter().max_by(|a, b| a.1.total_cmp(&b.1)).map_or(false, |x| on(&x.0));
            self.tally[0] += 1.0; self.tally[1] += (pp.max(0.02) as f64).ln(); self.tally[2] += (ps.max(0.02) as f64).ln(); self.tally[3] += top as u8 as f64;
        }
        if self.s.cap > 0.0 { self.habit.learn(&s.prior[foe], &of, &hit); }
    }
    fn go(&mut self, ms: u64) -> Result<String, String> {
        let t0 = Instant::now();
        let asked = self.asked;
        let mut v = match self.back_worlds() { Some(v) if !v.is_empty() => v, _ => self.guesses(self.worlds)? };
        let opts = self.allowed();
        for w in &mut v { unseal(&mut w.1, &self.state, &opts) }
        let (me, b) = (v[0].1.side, v[0].1.battle);
        let text = |c: &Choice| b.choice_string(me, c);
        let fits = |c: &Choice| -> bool { let s = text(c); let mut p = s.split(", ").map(str::trim).peekable(); opts.iter().all(|l| if l.len() == 1 && l[0] == "pass" { if p.peek() == Some(&"pass") { p.next(); } true } else { p.next().map_or(false, |x| l.iter().any(|y| y == x)) }) };
        let legal = b.legal_choices(me, true);
        let open: Vec<Choice> = legal.iter().filter(|c| fits(c)).copied().collect();
        // what we would choose from and what Showdown offers disagree: say so, and choose among ours
        let odd = open.is_empty();
        let open = if odd { legal } else { open };
        if open.len() <= 1 { return Ok(format!("bestmove {}", open.first().map_or("default".into(), |c| if odd { offered(&text(c), &opts) } else { text(c) }))); }
        let w: Vec<(f32, Battle)> = v.iter().map(|(p, q)| (*p, q.battle)).collect();
        let mut p = self.s.p.clone(); // `steps=N` in MG_SET (tests under load): stop after N growth steps, the clock still the limit
        // a replacement is a smaller choice: a quarter of the time
        let ms = if b.request == RequestKind::Move { ms } else { ms / 4 };
        self.asked = asked;
        let (limit, target) = self.target(ms);
        p.time = Duration::from_secs(3600);
        let ok = |c: &Choice| open.contains(c);
        let seed = self.r.next_u64();
        // closed sheets: each world as the other side may imagine it, our sets drawn again from what it can know
        let mut alts: Vec<Vec<Battle>> = vec![];
        if self.blind > 0.0 && b.request == RequestKind::Move {
            if let Ok(m) = metagross::belief::mirror(&self.state, 2, seed ^ 5) { alts = w.iter().map(|x| m.iter().map(|y| { let mut t = x.1; t.sides[me] = y.1.battle.sides[me]; t }).collect()).collect() }
        }
        if b.request == RequestKind::Move { self.prev = Some((b, me)) }
        let people = if b.request == RequestKind::Move && self.s.plean > 0.0 { self.s.people(&w, 1 - me) } else { vec![] };
        // turn 1 against a returning opponent: what it did from these leads before
        let (mut people, mut plean) = (people, self.s.plean);
        let mut known = String::new();
        if self.open > 0.0 && b.request == RequestKind::Move && !self.state["oppOpenings"].is_null() {
            let l: Vec<_> = w.iter().map(|x| { let s = self.s.judge.see(&x.1, true); setmem_opening(&x.1, 1 - me, &self.state["oppOpenings"], s).unwrap_or_default() }).collect();
            // a guess at their sets in which none of it was possible says nothing, and is answered without
            let n = l.iter().map(|x| x.2).fold(0.0, f32::max);
            if n > 0.0 {
                plean = (self.open * n / (n + 2.0)).min(0.9);
                known = format!(" open {n:.1} lean {plean:.2}");
                people = l.into_iter().map(|x| (x.0, x.1)).collect();
            }
        }
        let mut se = Search::new(self.s.judge.as_mut(), p, seed);
        if !people.is_empty() { se.people = people; se.plean = plean; }
        se.blind = alts; se.trust = self.blind;
        if self.s.cap > 0.0 { se.habit = Some(self.habit.clone()); se.cap = self.s.cap; }
        se.deadline = Some(target);
        let f = se.run(&w, me, Some(&ok));
        let clock = self.clocked(limit, target, f.gap);
        self.guess = f.theirs.first().cloned().unwrap_or_default();
        let c = take_near(&f.mix, &f.each, self.s.floor, self.s.rel, self.s.sharp, self.s.near, &mut self.r);
        let mut l: Vec<_> = f.mix.iter().zip(&f.each).filter(|x| x.0 .1 > 0.005).collect();
        l.sort_by(|a, b| b.0 .1.total_cmp(&a.0 .1));
        let pol: Vec<String> = l.iter().map(|((c, p), v)| format!("{{\"choice\":\"{}\",\"p\":{p:.3},\"v\":{v:.3}}}", text(c))).collect();
        Ok(format!("info sims {} steps {} worlds {} depth {:.1} value {:.3}{known} {clock}{}\nbestmove {}\npolicy [{}]", f.evals, f.steps, f.worlds, f.depth, f.value, if odd { " odd" } else { "" }, if odd { offered(&text(&c), &opts) } else { text(&c) }, pol.join(",")))
    }
}

/// Closed sheets: what the harness is sure of about a Pokémon of theirs (it showed it in an earlier game against us, or every
/// known set has it) is written into the state as seen, so that every guess at their sets holds it.
fn recall(state: &mut Value) {
    if !state.get("cts").and_then(|x| x.as_bool()).unwrap_or(false) { return; }
    let me = state.get("side").and_then(|x| x.as_u64()).unwrap_or(0).min(1) as usize;
    let Some(l) = state.get_mut("sides").and_then(|x| x.get_mut(1 - me)).and_then(|x| x.get_mut("pokemon")).and_then(|x| x.as_array_mut()) else { return };
    for p in l {
        let sure = |k: &str, at: f64| -> Vec<String> { p.get(k).and_then(|x| x.as_object()).map(|o| o.iter().filter(|x| x.1.as_f64().unwrap_or(0.0) >= at).map(|x| x.0.clone()).collect()).unwrap_or_default() };
        let (items, abilities, moves) = (sure("itemProbs", 0.97), sure("abilityProbs", 0.97), sure("moveProbs", 0.995));
        if p.get("item").and_then(|x| x.as_str()) == Some("?") { if let Some(i) = items.first() { p["item"] = Value::String(i.clone()) } }
        if p.get("ability").and_then(|x| x.as_str()) == Some("") { if let Some(a) = abilities.first() { p["ability"] = Value::String(a.clone()) } }
        if let Some(have) = p.get_mut("moves").and_then(|x| x.as_array_mut()) {
            for m in moves { if have.len() >= 4 { break; } if !have.iter().any(|x| x.as_str() == Some(&m)) { have.push(Value::String(m)) } }
        }
    }
}

/// A Tatsugiri commands only beside a living partner that is marked `commanded`. The harness keeps the mark on it when its Dondozo
/// left the field on the turn it came in; Showdown does not, and refuses the "pass" we would answer. Both sides are put right.
fn commander(state: &mut Value) {
    let has = |p: &Value, v: &str| p["volatiles"].as_array().map_or(false, |l| l.iter().any(|x| x.as_str() == Some(v)));
    for side in state.get_mut("sides").and_then(|x| x.as_array_mut()).into_iter().flatten() {
        let Some(l) = side.get_mut("pokemon").and_then(|x| x.as_array_mut()) else { continue };
        if l.iter().any(|p| has(p, "commanded") && !p["active"].is_null() && !p["fainted"].as_bool().unwrap_or(false)) { continue; }
        for p in l { if let Some(v) = p.get_mut("volatiles").and_then(|x| x.as_array_mut()) { v.retain(|x| x.as_str() != Some("commanding")) } }
    }
}

/// `setmem::opening` with the choices it speaks of: (legal, chances, games' worth).
fn setmem_opening(b: &Battle, foe: usize, past: &Value, s: metagross::judge::Seen) -> Option<(Vec<Choice>, Vec<f32>, f32)> {
    let (q, n) = opening(b, foe, past, &s.legal[foe], &s.prior[foe])?;
    Some((s.legal[foe].clone(), q, n))
}
/// An answer with each slot's part that Showdown does not offer replaced by the first it does. So with nothing but Struggle left and the
/// seal hidden from us: any sealed move is refused, and the next request says so.
fn offered(answer: &str, opts: &[Vec<String>]) -> String {
    let mut part = answer.split(", ").map(str::trim).peekable();
    let v: Vec<String> = opts.iter().map(|l| if l.len() == 1 && l[0] == "pass" { if part.peek() == Some(&"pass") { part.next(); } "pass".into() } else {
        let a = part.next().unwrap_or(""); if l.is_empty() || l.iter().any(|x| x == a) { a.to_string() } else { l[0].clone() } }).collect();
    if v.is_empty() { answer.to_string() } else { v.join(", ") }
}

/// A foe's Imprison seals the moves we share with it, so what Showdown offers us tells its moves. A guess at its set that says
/// otherwise is put right: a move we are offered goes from it (unless it showed it: Showdown hides the seal on our last active
/// Pokemon until we try, so there only when the guess would leave us nothing we are offered), and a move we are refused for no other reason is written into it.
fn unseal(w: &mut Position, state: &Value, opts: &[Vec<String>]) {
    let (me, b) = (w.side, &mut w.battle);
    if b.request != RequestKind::Move { return; }
    let Some(foe) = (0..2).map(|q| Pos::new(1 - me, q)).find(|&q| b.is_active_alive(q) && b.m(q).vol.imprison) else { return };
    let at = w.source_index[1 - me].get(b.sides[1 - me].active[foe.slot as usize] as usize).copied().unwrap_or(usize::MAX);
    let shown: Vec<_> = state["sides"][1 - me]["pokemon"][at]["moves"].as_array().into_iter().flatten().filter_map(|x| x.as_str()).filter_map(|x| vgc::dex::dex().move_id(x)).collect();
    let (mut open, mut shut) = (vec![], vec![]);
    for (i, l) in opts.iter().enumerate().take(2) {
        let p = Pos::new(me, i);
        if !b.is_active_alive(p) { continue; }
        let v = &b.m(p).vol;
        if v.locked_move.is_some() || v.charging.is_some() || v.recharge || v.uproar > 0 { continue; }
        let (m, can) = (b.m(p), b.usable_moves(p));
        // (on the last active one the offer proves nothing until the guess leaves none of it)
        let is = |j: usize| l.iter().any(|x| { let mut w = x.split(' '); w.next() == Some("move") && w.next() == Some(&(j + 1).to_string()) });
        let sure = (i == 0 && b.is_active_alive(Pos::new(me, 1))) || !(0..m.nmoves as usize).any(|j| is(j) && can.contains(&(j as u8)));
        for j in 0..m.nmoves as usize {
            // (a lone "move 1" may be Struggle)
            if is(j) { if sure && (l.len() > 1 || j > 0) { open.push(m.moves[j]) } }
            else if can.contains(&(j as u8)) { shut.push(m.moves[j]) }
        }
    }
    let imp = vgc::ids::ids().m_imprison;
    let m = b.mm(foe);
    let mut have: Vec<_> = (0..m.nmoves as usize).map(|k| (m.moves[k], m.pp[k])).filter(|x| shown.contains(&x.0) || x.0 == imp || !open.contains(&x.0)).collect();
    let kept = shut.clone();
    for id in shut {
        if have.iter().any(|x| x.0 == id) { continue; }
        if have.len() >= 4 { match have.iter().position(|x| x.0 != imp && !shown.contains(&x.0) && !kept.contains(&x.0)) { Some(k) => { have.remove(k); } None => continue } }
        have.push((id, 8));
    }
    for (k, x) in have.iter().enumerate() { m.moves[k] = x.0; m.pp[k] = x.1 }
    m.nmoves = have.len() as u8;
}

/// The engine plays its likeliest move unless `MG_SET` gives another `floor=` (Hank, 2026-12-26: stronger against engines, 58% to an opponent holding a copy of us; the draw of the library and its tools stays at 0.15).
fn main() {
    let path = std::env::var("MG_NET").unwrap_or_else(|_| concat!(env!("CARGO_MANIFEST_DIR"), "/nets/metagross.bin").into());
    let set = std::env::var("MG_SET").unwrap_or_default();
    let seed = std::env::var("MG_SEED").ok().and_then(|x| x.parse().ok()).unwrap_or_else(|| std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).unwrap().as_nanos() as u64);
    let num = |k: &str, d: usize| set.split(':').find_map(|x| x.strip_prefix(k)).map_or(d, |x| x.parse().unwrap());
    let (worlds, pworlds) = (num("worlds=", 6), num("pworlds=", 3));
    let fnum = |k: &str| set.split(':').find_map(|x| x.strip_prefix(k)).map_or(0.0, |x| x.parse::<f32>().unwrap());
    let (belief, blind) = (fnum("belief=") > 0.0, fnum("blind="));
    let (sm, back) = (fnum("set="), fnum("back=") > 0.0);
    let (past, own, hope, rc) = (fnum("past="), fnum("own="), fnum("hope=") > 0.0, fnum("recall=") > 0.0);
    let flat = set.split(':').find_map(|x| x.strip_prefix("flat=")).map_or(0.15, |x| x.parse::<f32>().unwrap());
    let rest: String = set.split(':').filter(|x| !x.is_empty() && !["worlds=", "pworlds=", "belief=", "blind=", "set=", "back=", "flat=", "past=", "own=", "hope=", "open=", "recall=", "picks=", "pk="].iter().any(|k| x.starts_with(k))).map(|x| format!(":{x}")).collect();
    let pk = fnum("pk=");
    let picks = if pk > 0.0 { let f = set.split(':').find_map(|x| x.strip_prefix("picks=")).map_or_else(|| concat!(env!("CARGO_MANIFEST_DIR"), "/nets/picks.json").to_string(), |x| x.to_string()); Some(metagross::picks::Picks::load(&f).unwrap_or_else(|e| panic!("picks: {e}"))) } else { None };
    let mut t = Table { picks, pk, past, own, hope, open: fnum("open="), recall: rc, set: sm, back, flat, met: HashMap::new(), s: Mg::new(&format!("mg:{path}:floor=1{rest}"), seed ^ 77), state: Value::Null, r: Xoshiro::new(seed), worlds, pworlds, belief, blind, habit: Default::default(), prev: None, guess: vec![], tally: [0.0; 4], asked: None, gap: Duration::ZERO, slip: Duration::ZERO };
    let log = std::env::var("MG_LOG").is_ok();
    let mut out = std::io::stdout();
    for line in std::io::stdin().lock().lines() {
        let Ok(line) = line else { break };
        let line = line.trim();
        let (cmd, rest) = line.split_once(' ').unwrap_or((line, ""));
        // the harness writes what it knows of the last turn, the position and the question in one go and starts its clock
        if matches!(cmd, "oppdid" | "position" | "teampreview") && t.asked.is_none() { t.asked = Some(Instant::now()) }
        let words: Vec<&str> = rest.rsplit('}').next().unwrap_or("").split_whitespace().collect();
        let say = match cmd {
            "vgc" => "id name Stockvish Metagross\nvgcok".to_string(),
            "isready" => "readyok".into(),
            "quit" => break,
            "oppdid" => { t.oppdid(&words); if log { let n = t.tally[0].max(1.0); eprintln!("predict n {} prior {:.3} search {:.3} top {:.3} | habit n {} gain {:.3} beta {:.2} trust {:.2}", t.tally[0], t.tally[1] / n, t.tally[2] / n, t.tally[3] / n, t.habit.n, t.habit.gain, t.habit.beta, t.habit.trust(t.s.cap)); } continue }
            "" | "endgame" | "newgame" => continue,
            "position" | "teampreview" => match serde_json::from_str::<Value>(&rest[..rest.rfind('}').map_or(rest.len(), |i| i + 1)]) {
                Ok(v) => { t.state = v; commander(&mut t.state); if t.recall { recall(&mut t.state) } if cmd == "position" { continue; } t.preview(arg(&words, "movetime", 3000)).unwrap_or_else(|e| format!("info error {e}\nbestmove default")) }
                Err(e) => { t.state = Value::Null; format!("info error {e}") }
            },
            "go" => { let s = t.go(arg(&words, "movetime", 1000)).unwrap_or_else(|e| format!("info error {e}\nbestmove default")); t.asked = None; s }
            _ => format!("info error unknown command {cmd}"),
        };
        if say.contains(" odd") || say.contains("info error") || log { eprintln!("{say}"); }
        writeln!(out, "{say}").ok();
        out.flush().ok();
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn a_tatsugiri_without_its_dondozo_does_not_command() {
        let side = |partner: Value| json!({"pokemon": [{"species": "tatsugiri", "active": 0, "fainted": false, "volatiles": ["commanding", "lastmove:protect"]}, partner]});
        let left = |partner: Value| { let mut s = json!({"sides": [side(partner.clone()), side(partner)]}); commander(&mut s); [0, 1].map(|i| s["sides"][i]["pokemon"][0]["volatiles"].as_array().unwrap().len()) };
        // inside its Dondozo: stays
        assert_eq!(left(json!({"species": "dondozo", "active": 1, "fainted": false, "volatiles": ["commanded"]})), [2, 2]);
        // the Dondozo left as it came in, fainted, or came back without being commanded
        assert_eq!(left(json!({"species": "indeedee", "active": 1, "fainted": false, "volatiles": []})), [1, 1]);
        assert_eq!(left(json!({"species": "dondozo", "active": 1, "fainted": true, "volatiles": ["commanded"]})), [1, 1]);
        assert_eq!(left(json!({"species": "dondozo", "active": 1, "fainted": false, "volatiles": []})), [1, 1]);
        assert_eq!(left(json!({"species": "dondozo", "active": null, "fainted": false, "volatiles": ["commanded"]})), [1, 1]);
    }
    #[test]
    fn an_answer_not_offered_gives_way_to_one_that_is() {
        let o = |l: &[&str]| l.iter().map(|x| x.to_string()).collect::<Vec<_>>();
        assert_eq!(offered("move 1", &[o(&["pass"]), o(&["move 1 1", "move 2"])]), "pass, move 1 1");
        assert_eq!(offered("move 3, move 1", &[o(&["move 2", "move 3"]), o(&["move 4 -1"])]), "move 3, move 4 -1");
        assert_eq!(offered("move 1", &[]), "move 1");
    }

    #[test]
    fn what_imprison_leaves_us_tells_their_moves() {
        let mon = |moves: Value, vol: Value| json!({"species": "farigiraf", "baseSpecies": "farigiraf", "ability": "armortail", "item": "sitrusberry", "moves": moves, "nature": "calm", "sp": {"hp": 32, "atk": 0, "def": 2, "spa": 0, "spd": 32, "spe": 0}, "hp": 224, "maxhp": 224, "hpPercent": 100, "status": "", "statusTurns": 0, "boosts": {}, "active": 0, "fainted": false, "volatiles": vol, "revealed": true, "brought": 1});
        let side = |m: Value| json!({"conditions": {}, "megaUsed": false, "pokemon": [m]});
        let play = |theirs: Value, seen: Value, offered: &[&str]| {
            let st = json!({"format": "gen9championsvgc2026regmd", "request": "move", "side": 0, "turn": 2, "field": {}, "sides": [side(mon(json!(["psychic", "trickroom", "protect", "helpinghand"]), json!([]))), side(mon(theirs, json!(["imprison"])))]});
            let mut w = determinizations(&st, 1, 1).unwrap().remove(0);
            let mut told = st.clone(); told["sides"][1]["pokemon"][0]["moves"] = seen;
            unseal(&mut w, &told, &[offered.iter().map(|x| x.to_string()).collect()]);
            w.battle.usable_moves(Pos::new(0, 0))
        };
        // it was thought to hold Helping Hand and not Protect; we are offered Helping Hand alone
        assert_eq!(play(json!(["imprison", "psychic", "trickroom", "helpinghand"]), json!(["imprison"]), &["move 4 -2"]), [3]);
        // a seal it showed stays although our last Pokemon's request hides it
        assert_eq!(play(json!(["imprison", "psychic", "trickroom", "protect"]), json!(["imprison", "psychic"]), &["move 1 1", "move 4 -2"]), [3]);
        // nothing to put right
        assert_eq!(play(json!(["imprison", "psychic", "trickroom", "roar"]), json!(["imprison"]), &["move 3", "move 4 -2"]), [2, 3]);
    }
}
