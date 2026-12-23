//! Salamence behind the command protocol of `engine/` (its docs/ARCHITECTURE.md), so that the Showdown harness can run
//! it: `harness/engine_player.js` with `path=.../salamence`. The harness follows the battle; `vgc::position` turns its
//! state into full positions with the hidden sets drawn from what is known; Salamence decides.
//!
//! $SAL_NET: the network (default: `nets/salamence.bin` by the binary's crate). $SAL_SET: `key=value:...` as in `player.rs`.
use salamence::{player::Sal, preview, search::*};
use serde_json::Value;
use std::io::{BufRead, Write};
use std::time::{Duration, Instant};
use vgc::position::{determinizations, team_choice_string, Position};
use vgc::rng::Xoshiro;
use vgc::sim::choice::Choice;
use vgc::state::*;

struct Table { s: Sal, state: Value, r: Xoshiro, worlds: usize, pworlds: usize }
fn arg<T: std::str::FromStr>(w: &[&str], key: &str, or: T) -> T { w.iter().position(|x| *x == key).and_then(|i| w.get(i + 1)).and_then(|x| x.parse().ok()).unwrap_or(or) }

impl Table {
    /// Positions with the hidden sets filled in, equal ones merged.
    fn guesses(&mut self, n: usize) -> Result<Vec<(f32, Position)>, String> {
        let v = determinizations(&self.state, n, self.r.next_u64())?;
        let k = v[0].battle.request;
        let mut out: Vec<(f32, Position)> = vec![];
        let same = |a: &Battle, b: &Battle| (0..2).all(|s| a.sides[s].n == b.sides[s].n && (0..a.sides[s].n as usize).all(|i| salamence::facts::key(&a.sides[s].mons[i]) == salamence::facts::key(&b.sides[s].mons[i])));
        for p in v { if p.battle.request != k { continue; } match out.iter_mut().find(|q| same(&q.1.battle, &p.battle)) { Some(q) => q.0 += 1.0, None => out.push((1.0, p)) } }
        Ok(out)
    }
    fn preview(&mut self, ms: u64) -> Result<String, String> {
        let t0 = Instant::now();
        let v = self.guesses(self.pworlds)?; let me = v[0].1.side;
        let w: Vec<(f32, Battle)> = v.iter().map(|(p, q)| (*p, q.battle)).collect();
        let mut p = self.s.p.clone(); p.steps = 40; p.mine = 12; p.theirs = 12;
        let left = Duration::from_millis(ms.saturating_sub(60)).saturating_sub(t0.elapsed());
        let f = preview::preview(self.s.net, &mut self.s.st, &w, me, left, &p, 0, self.r.next_u64());
        let c = preview::take(&f.mix, self.s.pfloor, &mut self.r);
        let mut l: Vec<_> = f.mix.iter().filter(|x| x.1 > 0.005).collect(); l.sort_by(|a, b| b.1.total_cmp(&a.1));
        let pol: Vec<String> = l.iter().map(|(c, p)| format!("{{\"choice\":\"{}\",\"p\":{p:.3}}}", team_choice_string(&v[0].1, &c.0))).collect();
        Ok(format!("info worlds {} searches {} value {:.3}\nbestmove {}\npolicy [{}]", w.len(), f.refined, f.value, team_choice_string(&v[0].1, &c.0), pol.join(",")))
    }
    /// The slots' choices Showdown's request allows, when the state says.
    fn allowed(&self) -> Vec<Vec<String>> { self.state.get("options").and_then(|x| x.as_array()).map(|x| x.iter().map(|l| l.as_array().into_iter().flatten().filter_map(|y| y.as_str().map(str::to_string)).collect()).collect()).unwrap_or_default() }
    fn go(&mut self, ms: u64) -> Result<String, String> {
        let t0 = Instant::now();
        let v = self.guesses(self.worlds)?;
        let me = v[0].1.side; let b = v[0].1.battle;
        let text = |c: &Choice| b.choice_string(me, c);
        let opts = self.allowed();
        let fits = |c: &Choice| -> bool { let s = text(c); let mut p = s.split(", ").map(str::trim); opts.iter().all(|l| (l.len() == 1 && l[0] == "pass") || p.next().map_or(false, |x| l.iter().any(|y| y == x))) };
        let legal = b.legal_choices(me, false);
        let open: Vec<Choice> = legal.iter().filter(|c| fits(c)).copied().collect();
        let odd = open.is_empty();
        let open = if odd { legal } else { open };
        if open.len() <= 1 { return Ok(format!("bestmove {}", open.first().map_or("default".into(), text))); }
        let w: Vec<(f32, Battle)> = v.iter().map(|(p, q)| (*p, q.battle)).collect();
        let mut p = self.s.p.clone(); p.steps = 0;
        // a replacement is a small choice: a quarter of the time
        let ms = if b.request == RequestKind::Move { ms } else { ms / 4 };
        p.time = Duration::from_millis(ms.saturating_sub(25)).saturating_sub(t0.elapsed()).max(Duration::from_millis(5));
        let ok = |c: &Choice| open.contains(c);
        let f = Search::new(self.s.net, &mut self.s.st, p, self.r.next_u64()).run(&w, me, Some(&ok));
        let c = take(&f.mix, self.s.floor, &mut self.r);
        let mut l: Vec<_> = f.mix.iter().zip(&f.each).filter(|x| x.0 .1 > 0.005).collect(); l.sort_by(|a, b| b.0 .1.total_cmp(&a.0 .1));
        let pol: Vec<String> = l.iter().map(|((c, p), v)| format!("{{\"choice\":\"{}\",\"p\":{p:.3},\"v\":{v:.3}}}", text(c))).collect();
        Ok(format!("info sims {} steps {} worlds {} depth {:.1} value {:.3}{}\nbestmove {}\npolicy [{}]", f.sims, f.steps, w.len(), f.depth, f.value, if odd { " odd" } else { "" }, text(&c), pol.join(",")))
    }
}
fn main() {
    let path = std::env::var("SAL_NET").unwrap_or_else(|_| concat!(env!("CARGO_MANIFEST_DIR"), "/nets/salamence.bin").into());
    let set = std::env::var("SAL_SET").unwrap_or_default();
    let seed = std::env::var("SAL_SEED").ok().and_then(|x| x.parse().ok()).unwrap_or_else(|| std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).unwrap().as_nanos() as u64);
    let num = |k: &str, d: usize| set.split(':').find_map(|x| x.strip_prefix(k)).map_or(d, |x| x.parse().unwrap());
    let (worlds, pworlds) = (num("worlds=", 6), num("pworlds=", 4));
    let rest: String = set.split(':').filter(|x| !x.is_empty() && !x.starts_with("worlds=") && !x.starts_with("pworlds=")).map(|x| format!(":{x}")).collect();
    let mut t = Table { s: Sal::new(&format!("sal:{path}{rest}"), seed ^ 77), state: Value::Null, r: Xoshiro::new(seed), worlds, pworlds };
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
            "go" => t.go(arg(&words, "movetime", 1000)).unwrap_or_else(|e| format!("info error {e}\nbestmove default")),
            "oppdid" => "info belief 0.500".into(),
            "endgame" | "newgame" => continue,
            _ => format!("info error unknown command {cmd}"),
        };
        if say.contains(" odd") || say.contains("info error") { eprintln!("{say}"); }
        writeln!(out, "{say}").ok(); out.flush().ok();
    }
}
