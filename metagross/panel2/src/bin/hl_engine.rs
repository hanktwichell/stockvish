//! The human-like player behind the command protocol of `engine/docs/ARCHITECTURE.md`, so that the shared Showdown harness
//! can play it (`eng:...:path=.../hl_engine`). As `metagross/src/main.rs`, without the search: the shared position
//! reader fills in what is hidden with its likeliest guess, and the network's idea of what a person would do is drawn from.
//! $HL_NET: the network (default `nets/human.bin` beside this crate). $HL_SET: `t=TEMP` and/or `max`. $HL_SEED fixes the dice.
use panel2::Hl;
use serde_json::Value;
use std::io::{BufRead, Write};
use vgc::position::{determinizations, team_choice_string};
use vgc::rng::Xoshiro;
use vgc::search::player::Player;
use vgc::sim::choice::Choice;

fn allowed(state: &Value) -> Vec<Vec<String>> { state.get("options").and_then(|x| x.as_array()).map(|x| x.iter().map(|l| l.as_array().into_iter().flatten().filter_map(|y| y.as_str().map(str::to_string)).collect()).collect()).unwrap_or_default() }

fn go(h: &mut Hl, state: &Value, r: &mut Xoshiro, preview: bool) -> Result<String, String> {
    let v = determinizations(state, 1, r.next_u64())?;
    let (me, b) = (v[0].side, v[0].battle);
    if preview { let c = h.team_preview(&b, me); return Ok(format!("bestmove {}", team_choice_string(&v[0], &c.0))); }
    let text = |c: &Choice| b.choice_string(me, c);
    let opts = allowed(state);
    // a choice's text names every slot ("pass, switch 3") or leaves a passing slot out ("move 1"): both are read
    let fits = |c: &Choice| -> bool { let s = text(c); let parts: Vec<&str> = s.split(", ").map(str::trim).collect(); let whole = parts.len() == opts.len(); let mut p = parts.into_iter();
        opts.iter().all(|l| { let pass = l.len() == 1 && l[0] == "pass"; if pass && !whole { return true; } let x = p.next(); pass || x.map_or(false, |x| l.iter().any(|y| y == x)) }) };
    let legal = b.legal_choices(me, true);
    if legal.len() <= 1 { return Ok(format!("bestmove {}", legal.first().map_or("default".into(), text))); }
    // a few draws for one Showdown's request allows; else the likeliest that it does
    for _ in 0..8 { let c = h.choose(&b, me); if fits(&c) { return Ok(format!("bestmove {}", text(&c))); } }
    if let Some(c) = legal.iter().find(|c| fits(c)) { return Ok(format!("bestmove {}", text(c))); }
    eprintln!("hl: nothing of ours fits Showdown's options {opts:?}; ours: {:?}", legal.iter().map(text).collect::<Vec<_>>());
    Ok("bestmove default".into())
}

fn main() {
    let path = std::env::var("HL_NET").unwrap_or_else(|_| concat!(env!("CARGO_MANIFEST_DIR"), "/nets/human.bin").into());
    let set = std::env::var("HL_SET").unwrap_or_default();
    let seed = std::env::var("HL_SEED").ok().and_then(|x| x.parse().ok()).unwrap_or_else(|| std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).unwrap().as_nanos() as u64);
    let mut h = Hl::new(&format!("hl:{path}{}{set}", if set.is_empty() { "" } else { ":" }), seed ^ 77);
    let mut r = Xoshiro::new(seed);
    let mut state = Value::Null;
    let mut out = std::io::stdout();
    for line in std::io::stdin().lock().lines() {
        let Ok(line) = line else { break };
        let line = line.trim();
        let (cmd, rest) = line.split_once(' ').unwrap_or((line, ""));
        let say = match cmd {
            "vgc" => "id name Stockvish human-like player\nvgcok".to_string(),
            "isready" => "readyok".into(),
            "quit" => break,
            "" | "oppdid" | "endgame" | "newgame" => continue,
            "position" | "teampreview" => match serde_json::from_str::<Value>(&rest[..rest.rfind('}').map_or(rest.len(), |i| i + 1)]) {
                Ok(v) => { state = v; if cmd == "position" { continue; } go(&mut h, &state, &mut r, true).unwrap_or_else(|e| format!("info error {e}\nbestmove default")) }
                Err(e) => { state = Value::Null; format!("info error {e}") }
            },
            "go" => go(&mut h, &state, &mut r, false).unwrap_or_else(|e| format!("info error {e}\nbestmove default")),
            _ => format!("info error unknown command {cmd}"),
        };
        if say.contains("info error") { eprintln!("{say}"); }
        writeln!(out, "{say}").ok();
        out.flush().ok();
    }
}
