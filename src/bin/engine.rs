//! The engine's command loop (docs/ARCHITECTURE.md): `vgc`, `position <json>`, `go movetime N [threads N] [dets N]
//! [human X]`,
//! `teampreview <json> [movetime N]`, `isready`, `quit`.
use serde_json::Value;
use std::io::{BufRead, Write};
use vgc::position::{determinizations, from_json, team_choice_string, Position};
use vgc::rng::Xoshiro;
use vgc::search::preview::preview_search;
use vgc::search::{search_multi, SearchParams};
use vgc::state::RequestKind;

fn arg<T: std::str::FromStr>(words: &[&str], key: &str, default: T) -> T {
    words.iter().position(|w| *w == key).and_then(|i| words.get(i + 1)).and_then(|s| s.parse().ok()).unwrap_or(default)
}

fn main() {
    let stdin = std::io::stdin();
    let mut out = std::io::stdout();
    let mut pos: Option<Position> = None;
    let mut state: Value = Value::Null;
    let mut rng = Xoshiro::new(std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).unwrap().as_nanos() as u64);
    let default_human: f32 =
        std::env::var("VGC_HUMAN_WEIGHT").ok().and_then(|x| x.parse().ok()).unwrap_or(DEFAULT_HUMAN_WEIGHT);
    let default_threads = std::thread::available_parallelism().map(|n| n.get()).unwrap_or(1);
    for line in stdin.lock().lines() {
        let Ok(line) = line else { break };
        let line = line.trim();
        let (cmd, rest) = line.split_once(' ').unwrap_or((line, ""));
        match cmd {
            "vgc" => {
                writeln!(out, "id name vgc-engine {}", env!("CARGO_PKG_VERSION")).ok();
                writeln!(out, "vgcok").ok();
            }
            "isready" => {
                writeln!(out, "readyok").ok();
            }
            "position" | "teampreview" => {
                // `teampreview <json> [movetime N]`: the JSON is everything up to its closing brace
                let (json, tail) = match rest.rfind('}') {
                    Some(i) => (&rest[..=i], &rest[i + 1..]),
                    None => (rest, ""),
                };
                let parsed = serde_json::from_str::<Value>(json).map_err(|e| e.to_string());
                match parsed.clone().and_then(|v| from_json(&v)) {
                    Ok(p) => pos = Some(p),
                    Err(e) => {
                        writeln!(out, "info error {e}").ok();
                        pos = None;
                    }
                }
                if cmd == "teampreview" {
                    let words: Vec<&str> = tail.split_whitespace().collect();
                    let human = arg(&words, "human", default_human);
                    go(&mut out, &pos, &Value::Null, 1, arg(&words, "movetime", 3000), arg(&words, "threads", default_threads), human, &mut rng);
                }
                state = parsed.unwrap_or(Value::Null);
            }
            "go" => {
                let words: Vec<&str> = rest.split_whitespace().collect();
                // guesses at the opponent's hidden sets: more with closed sheets
                let cts = state.get("cts").and_then(|x| x.as_bool()).unwrap_or(false);
                let dets = arg(&words, "dets", if cts { 4 } else { 2 });
                let human = arg(&words, "human", default_human);
                go(&mut out, &pos, &state, dets, arg(&words, "movetime", 1000), arg(&words, "threads", default_threads), human, &mut rng);
            }
            "quit" => break,
            "" => {}
            _ => {
                writeln!(out, "info error unknown command {cmd}").ok();
            }
        }
        out.flush().ok();
    }
}

/// Weight of the human policy in the opponent's play when `go` doesn't give one (`go ... human X`; docs/ENGINE.md,
/// "Human players' habits"): `$VGC_HUMAN_WEIGHT`, else this.
const DEFAULT_HUMAN_WEIGHT: f32 = 0.9;

fn go(out: &mut impl Write, pos: &Option<Position>, json: &Value, dets: usize, ms: u64, threads: usize, human: f32, rng: &mut Xoshiro) {
    let Some(p) = pos else {
        writeln!(out, "bestmove default").ok();
        return;
    };
    let b = &p.battle;
    if b.request == RequestKind::TeamPreview {
        let r = preview_search(b, p.side, ms, threads, rng.next_u64(), 3, human);
        let pick = r.pick(rng);
        writeln!(out, "info playouts {} value {:.3}", r.playouts, r.value).ok();
        let mut pol: Vec<(f32, String)> =
            r.options.iter().zip(&r.policy).filter(|(_, &q)| q >= 0.01).map(|(o, &q)| (q, team_choice_string(p, &o.0))).collect();
        pol.sort_by(|a, b| b.0.partial_cmp(&a.0).unwrap());
        // what human players would bring and lead with the opponent's team against ours
        if let Some(hm) = vgc::search::human::model() {
            let o = 1 - p.side;
            let opts = vgc::search::preview::preview_options(b.sides[o].n as usize);
            let q = hm.preview_probs(b, o, &opts);
            let name = |i: u8| vgc::dex::dex().sp(b.sides[o].mons[i as usize].species).name.clone();
            let n = b.sides[o].n as usize;
            let (mut lead, mut bring) = (vec![0f32; n], vec![0f32; n]);
            let mut pairs: std::collections::HashMap<(u8, u8), f32> = Default::default();
            for (c, &x) in opts.iter().zip(&q) {
                for (k, &i) in c.0.iter().enumerate() {
                    bring[i as usize] += x;
                    if k < 2 {
                        lead[i as usize] += x;
                    }
                }
                *pairs.entry((c.0[0].min(c.0[1]), c.0[0].max(c.0[1]))).or_default() += x;
            }
            let mut pv: Vec<((u8, u8), f32)> = pairs.into_iter().collect();
            pv.sort_by(|a, b| b.1.partial_cmp(&a.1).unwrap());
            let mons: Vec<String> = (0..n)
                .map(|i| format!("{{\"name\":{:?},\"lead\":{:.3},\"bring\":{:.3}}}", name(i as u8), lead[i], bring[i]))
                .collect();
            let lp: Vec<String> =
                pv.iter().take(5).map(|((a, c), x)| format!("{{\"lead\":[{:?},{:?}],\"p\":{:.3}}}", name(*a), name(*c), x)).collect();
            writeln!(out, "info oppbring {{\"mons\":[{}],\"leads\":[{}]}}", mons.join(","), lp.join(",")).ok();
        }
        writeln!(out, "bestmove {}", team_choice_string(p, &pick.0)).ok();
        let js: Vec<String> = pol.iter().map(|(q, c)| format!("{{\"choice\":\"{c}\",\"p\":{q:.3}}}")).collect();
        writeln!(out, "policy [{}]", js.join(",")).ok();
        return;
    }
    let legal = b.legal_choices(p.side, false);
    if legal.len() == 1 {
        writeln!(out, "bestmove {}", b.choice_string(p.side, &legal[0])).ok();
        return;
    }
    let mut boards = vec![*b];
    if dets > 1 && !json.is_null() {
        match determinizations(json, dets, rng.next_u64()) {
            Ok(ps) => boards.extend(ps.into_iter().skip(1).filter(|q| q.battle.request == b.request).map(|q| q.battle)),
            Err(e) => {
                writeln!(out, "info error determinizations: {e}").ok();
            }
        }
    }
    let r = search_multi(&boards, p.side, &SearchParams { time_ms: ms, deep: 0.5, threads, max_sims: 0, seed: rng.next_u64(), rollout: 0, tree_depth: 0, human });
    let pick = r.pick(rng);
    writeln!(out, "info sims {} rows {} cols {} dets {} value {:.3} time {}", r.sims, r.choices.len(), r.opp_choices.len(), boards.len(), r.value, r.ms).ok();
    writeln!(out, "bestmove {}", b.choice_string(p.side, &pick)).ok();
    let mut pol: Vec<(f32, String)> =
        r.choices.iter().zip(&r.policy).filter(|(_, &q)| q >= 0.01).map(|(c, &q)| (q, b.choice_string(p.side, c))).collect();
    pol.sort_by(|a, b| b.0.partial_cmp(&a.0).unwrap());
    let js: Vec<String> = pol.iter().map(|(q, c)| format!("{{\"choice\":\"{c}\",\"p\":{q:.3}}}")).collect();
    writeln!(out, "policy [{}]", js.join(",")).ok();
}
