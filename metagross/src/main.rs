//! Metagross behind the command protocol of `engine/docs/ARCHITECTURE.md`, so that the shared Showdown harness can play it
//! (`harness/engine_player.js` with `path=.../metagross-engine`). The harness follows the battle and hands over a state;
//! the shared position reader (`vgc::position`) turns it into full positions with what is hidden drawn from what is
//! known; Metagross decides.
//!
//! $MG_NET: the network (default `nets/metagross.bin` beside this crate). $MG_SET: `key=value:...` as in `player.rs`,
//! and `worlds=` / `pworlds=` (guesses at the hidden sets in a move and at the preview), `belief=1` (the guesses come weighted from
//! `belief.rs` instead of the position reader), `blind=T` (closed sheets: answer with weight T an opponent who cannot see our
//! sets, `search.rs`), `habit=CAP` (learn this opponent's habits from the harness's `oppdid` lines). $MG_SEED fixes the dice.
use metagross::{player::Mg, preview, search::*};
use serde_json::Value;
use std::io::{BufRead, Write};
use std::time::{Duration, Instant};
use vgc::position::{determinizations, team_choice_string, Position};
use vgc::rng::Xoshiro;
use vgc::sim::choice::Choice;
use vgc::state::*;

struct Table { s: Mg, state: Value, r: Xoshiro, worlds: usize, pworlds: usize, belief: bool, blind: f32, habit: metagross::habit::Habit, prev: Option<(Battle, usize)>,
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
    fn guesses(&mut self, n: usize) -> Result<Vec<(f32, Position)>, String> {
        let seed = self.r.next_u64();
        if self.belief { if let Ok(v) = metagross::belief::worlds(&self.state, n.max(1), seed) { if !v.is_empty() { let k = v[0].1.battle.request; return Ok(v.into_iter().filter(|p| p.1.battle.request == k).collect()); } } }
        let v = determinizations(&self.state, n.max(1), seed)?;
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
        let f = preview::preview(self.s.judge.as_mut(), &w, me, left, &p, 0, seed);
        let c = preview::take(&f.mix, self.s.pfloor, &mut self.r);
        let clock = self.clocked(limit, target, Duration::ZERO);
        let mut l: Vec<_> = f.mix.iter().filter(|x| x.1 > 0.005).collect();
        l.sort_by(|a, b| b.1.total_cmp(&a.1));
        let pol: Vec<String> = l.iter().map(|(c, p)| format!("{{\"choice\":\"{}\",\"p\":{p:.3}}}", team_choice_string(&v[0].1, &c.0))).collect();
        Ok(format!("info worlds {} searches {} value {:.3} {clock}\nbestmove {}\npolicy [{}]", w.len(), f.searched, f.value, team_choice_string(&v[0].1, &c.0), pol.join(",")))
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
        let asked = self.asked;
        let v = self.guesses(self.worlds)?;
        let (me, b) = (v[0].1.side, v[0].1.battle);
        let text = |c: &Choice| b.choice_string(me, c);
        let opts = self.allowed();
        let fits = |c: &Choice| -> bool { let s = text(c); let mut p = s.split(", ").map(str::trim).peekable(); opts.iter().all(|l| if l.len() == 1 && l[0] == "pass" { if p.peek() == Some(&"pass") { p.next(); } true } else { p.next().map_or(false, |x| l.iter().any(|y| y == x)) }) };
        let legal = b.legal_choices(me, true);
        let open: Vec<Choice> = legal.iter().filter(|c| fits(c)).copied().collect();
        // what we would choose from and what Showdown offers disagree: say so, and choose among ours
        let odd = open.is_empty();
        let open = if odd { legal } else { open };
        if open.len() <= 1 { return Ok(format!("bestmove {}", open.first().map_or("default".into(), text))); }
        let w: Vec<(f32, Battle)> = v.iter().map(|(p, q)| (*p, q.battle)).collect();
        let mut p = self.s.p.clone(); p.steps = 0;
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
        let mut se = Search::new(self.s.judge.as_mut(), p, seed);
        se.blind = alts; se.trust = self.blind;
        if self.s.cap > 0.0 { se.habit = Some(self.habit.clone()); se.cap = self.s.cap; }
        se.deadline = Some(target);
        let f = se.run(&w, me, Some(&ok));
        let clock = self.clocked(limit, target, f.gap);
        self.guess = f.theirs.first().cloned().unwrap_or_default();
        let c = take(&f.mix, self.s.floor, &mut self.r);
        let mut l: Vec<_> = f.mix.iter().zip(&f.each).filter(|x| x.0 .1 > 0.005).collect();
        l.sort_by(|a, b| b.0 .1.total_cmp(&a.0 .1));
        let pol: Vec<String> = l.iter().map(|((c, p), v)| format!("{{\"choice\":\"{}\",\"p\":{p:.3},\"v\":{v:.3}}}", text(c))).collect();
        Ok(format!("info sims {} steps {} worlds {} depth {:.1} value {:.3} {clock}{}\nbestmove {}\npolicy [{}]", f.evals, f.steps, f.worlds, f.depth, f.value, if odd { " odd" } else { "" }, text(&c), pol.join(",")))
    }
}

fn main() {
    let path = std::env::var("MG_NET").unwrap_or_else(|_| concat!(env!("CARGO_MANIFEST_DIR"), "/nets/metagross.bin").into());
    let set = std::env::var("MG_SET").unwrap_or_default();
    let seed = std::env::var("MG_SEED").ok().and_then(|x| x.parse().ok()).unwrap_or_else(|| std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).unwrap().as_nanos() as u64);
    let num = |k: &str, d: usize| set.split(':').find_map(|x| x.strip_prefix(k)).map_or(d, |x| x.parse().unwrap());
    let (worlds, pworlds) = (num("worlds=", 6), num("pworlds=", 3));
    let fnum = |k: &str| set.split(':').find_map(|x| x.strip_prefix(k)).map_or(0.0, |x| x.parse::<f32>().unwrap());
    let (belief, blind) = (fnum("belief=") > 0.0, fnum("blind="));
    let rest: String = set.split(':').filter(|x| !x.is_empty() && !["worlds=", "pworlds=", "belief=", "blind="].iter().any(|k| x.starts_with(k))).map(|x| format!(":{x}")).collect();
    let mut t = Table { s: Mg::new(&format!("mg:{path}{rest}"), seed ^ 77), state: Value::Null, r: Xoshiro::new(seed), worlds, pworlds, belief, blind, habit: Default::default(), prev: None, guess: vec![], tally: [0.0; 4], asked: None, gap: Duration::ZERO, slip: Duration::ZERO };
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
                Ok(v) => { t.state = v; if cmd == "position" { continue; } t.preview(arg(&words, "movetime", 3000)).unwrap_or_else(|e| format!("info error {e}\nbestmove default")) }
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
