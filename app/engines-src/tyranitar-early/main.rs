//! Tyranitar 1.0 and 1.1 behind the harness's command protocol. They came before Tyranitar had a program for Showdown and played their matches inside
//! `versus/`, so this does what `versus/src/main.rs` and `tyranitar/tools/versus.patch` did: hand them the position and take their answer. The positions
//! come from the first engine's code and are read by Tyranitar 1.2's `convert.rs`. In the matches both saw everything; here the one likeliest guess stands in
//! for the opponent's stat points and unseen Pokémon. `brain.rs` is what differs between the two.
#[allow(dead_code)]
mod convert;
mod brain;
use brain::Brain;
use serde_json::Value;
use std::collections::HashMap;
use std::io::{BufRead, Write};
use tyranitar::battle as tb;
use vgc::position::{determinizations, team_choice_string, Position};
use vgc::sim::choice::{Choice, SlotChoice};
use vgc::state::RequestKind;

fn arg<T: std::str::FromStr>(w: &[&str], key: &str, or: T) -> T { w.iter().position(|x| *x == key).and_then(|i| w.get(i + 1)).and_then(|x| x.parse().ok()).unwrap_or(or) }
struct Table { games: HashMap<String, (Brain, Option<tb::Battle>)>, state: Value, seed: u64 }
impl Table {
    fn guess(&mut self) -> Result<Position, String> { self.seed = self.seed.wrapping_mul(0x5851_F42D_4C95_7F2D).wrapping_add(1); Ok(determinizations(&self.state, 1, self.seed)?.remove(0)) }
    fn preview(&mut self, ms: u64) -> Result<String, String> {
        let p = self.guess()?; let team = |s: usize| p.battle.sides[s].mons[..p.battle.sides[s].n as usize].iter().map(convert::mon).collect::<Vec<_>>();
        let four = Brain::new(p.side, self.seed).preview([team(0), team(1)], ms);
        Ok(format!("bestmove {}", team_choice_string(&p, &four)))
    }
    fn go(&mut self, ms: u64, game: &str) -> Result<String, String> {
        let p = self.guess()?; let (b, me) = (p.battle, p.side); let legal = b.legal_choices(me, false); let text = |c: &Choice| b.choice_string(me, c);
        // the slots' choices Showdown's request allows
        let opts: Vec<Vec<String>> = self.state.get("options").and_then(|x| x.as_array()).map(|x| x.iter().map(|l| l.as_array().into_iter().flatten().filter_map(|y| y.as_str().map(str::to_string)).collect()).collect()).unwrap_or_default();
        let fits = |c: &Choice| -> bool { let s = text(c); let mut p = s.split(", ").map(str::trim); opts.iter().all(|l| (l.len() == 1 && l[0] == "pass") || p.next().map_or(false, |x| l.iter().any(|y| y == x))) };
        let open: Vec<Choice> = legal.iter().filter(|c| fits(c)).copied().collect(); let open = if open.is_empty() { legal } else { open };
        if open.len() <= 1 { return Ok(format!("bestmove {}", open.first().map_or("default".into(), text))); }
        let (g, chart) = convert::read(&p, self.seed); let seed = self.seed; let (brain, last) = self.games.entry(game.to_string()).or_insert_with(|| (Brain::new(me, seed), None));
        if b.request != RequestKind::Move {
            let wants = [0, 1, 2, 3].map(|q: usize| b.switch_mask[q >> 1] >> (q & 1) & 1 == 1); let q = brain.replace(&g, &chart, wants, ms); let mut c = Choice::PASS;
            for k in 0..2 { if wants[me * 2 + k] && q[k] != tb::NONE { c.slots[k] = SlotChoice::Switch(q[k]); } }
            return Ok(if open.contains(&c) { format!("bestmove {}", text(&c)) } else { format!("info odd replacement {}\nbestmove {}", text(&c), text(&open[0])) });
        }
        let slots = [0, 1].map(|k| b.slot_options(me, k, false));
        let (acts, value, each) = brain.choose(&g, &chart, ms); *last = Some(g);
        let read = |j: &[tb::Act; 2]| -> Option<Choice> { let c = Choice { slots: [convert::action(me, 0, j[0], &slots[0])?, convert::action(me, 1, j[1], &slots[1])?] }; open.contains(&c).then_some(c) };
        let values: Vec<String> = each.iter().filter_map(|(j, v)| read(j).map(|c| format!("[\"{}\",{v:.4}]", text(&c)))).collect();
        let c = read(&acts).unwrap_or_else(|| {
            // the same moves at whatever targets they take, else the first choice
            let slot = |c: &Choice, k: usize| match (acts[k], c.slots[k]) { (tb::Act::Move { slot, .. }, SlotChoice::Move { slot: s, mega, .. }) => (slot == s) as u8 * 2 + !mega as u8, (tb::Act::Switch(i), SlotChoice::Switch(j)) => (i == j) as u8 * 2, _ => 0 };
            let mut best = open[0]; for c in &open { if slot(c, 0) + slot(c, 1) > slot(&best, 0) + slot(&best, 1) { best = *c; } } best
        });
        Ok(format!("info values [{}]\ninfo worlds 1{}\nbestmove {}\npolicy [{{\"choice\":\"{}\",\"p\":1.000}}]", values.join(","), value.map_or(String::new(), |v| format!(" value {v:.3}")), text(&c), text(&c)))
    }
}
fn main() {
    let mut out = std::io::stdout();
    let mut t = Table { games: HashMap::new(), state: Value::Null, seed: std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).unwrap().as_nanos() as u64 };
    for line in std::io::stdin().lock().lines() {
        let Ok(line) = line else { break }; let line = line.trim(); let (cmd, rest) = line.split_once(' ').unwrap_or((line, "")); let words: Vec<&str> = rest.rsplit('}').next().unwrap_or("").split_whitespace().collect();
        let say = match cmd {
            "vgc" => "id name Stockvish Tyranitar\nvgcok".to_string(), "isready" => "readyok".into(),
            "position" | "teampreview" => match serde_json::from_str::<Value>(&rest[..rest.rfind('}').map_or(rest.len(), |i| i + 1)]) {
                Ok(v) => { t.state = v; if cmd == "position" { continue; } t.preview(arg(&words, "movetime", 2400)).unwrap_or_else(|e| format!("info error {e}\nbestmove default")) }
                Err(e) => { t.state = Value::Null; format!("info error {e}") } },
            "go" => { let game: String = arg(&words, "game", "one".to_string()); t.go(arg(&words, "movetime", 2000), &game).unwrap_or_else(|e| format!("info error {e}\nbestmove default")) }
            "oppdid" => { let mut w: Vec<&str> = rest.split_whitespace().collect(); let game = if w.first() == Some(&"game") && w.len() > 1 { let g = w[1].to_string(); w.drain(..2); g } else { "one".into() };
                if let Some((brain, last)) = t.games.get_mut(&game) { if let Some(g) = last.take() { brain.saw(&g, &w); } } continue; }
            _ => continue,
        };
        writeln!(out, "{say}").ok(); out.flush().ok();
    }
}
