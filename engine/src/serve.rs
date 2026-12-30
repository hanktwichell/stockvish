//! The command loop of the programs built on this library (docs/ARCHITECTURE.md): `vgc`, `position <json>`, `go movetime N [threads N] [dets N]
//! [human X] [game ID [belief P]]`, `oppdid [game ID] A B`, `endgame ID`, `newgame`,
//! `teampreview <json> [movetime N]`, `isready`, `quit`.
//!
//! The adaptive prior (docs/ENGINE.md, "How exploitable the engine is"): the opponent model's human weight is the
//! base weight times the engine's belief that this opponent plays like the human games, not like the equilibrium.
//! After each turn the client says what the opponent's Pokémon did with `oppdid A B` (each `move:<id>`,
//! `switch:<species id>` or `-` for not seen, in the opponent's slot order), and the engine updates the belief from
//! its last search. `teampreview` and `newgame` reset it. Off unless `$VGC_ADAPT=1`: it costs a few points against
//! opponents who are exploitable the way ladder players are (docs/ENGINE.md, headroom audit).
use serde_json::Value;
use std::io::{BufRead, Write};
use crate::position::{determinizations, from_json, team_choice_string, Position};
use crate::rng::Xoshiro;
use crate::search::preview::{over_boards, preview_search_over};
use crate::search::player::obs_likelihoods;
use crate::search::{search_multi, SearchParams};
use crate::state::RequestKind;

fn arg<T: std::str::FromStr>(words: &[&str], key: &str, default: T) -> T {
    words.iter().position(|w| *w == key).and_then(|i| words.get(i + 1)).and_then(|s| s.parse().ok()).unwrap_or(default)
}

/// The human preview model's view of the opponent's team choice, kept from this game's team preview: each
/// option's four picks (preview list indexes) and probability, with the opponent's species at preview.
struct BringPrior {
    species: Vec<String>,
    opts: Vec<[u8; 4]>,
    q: Vec<f32>,
    /// the opponent's leads, from the game's first move request
    leads: Option<[u8; 2]>,
}

/// How many guesses at the opponent's sets the preview's race plays over.
const PREVIEW_BOARDS: usize = 16;

/// `$VGC_BRING=1`, closed sheets: each unrevealed opponent entry's chance of having been brought, from the preview
/// model's distribution over the opponent's picks given which entries have been seen (in place of a uniform
/// guess), written into the state's `brought` fields before the position is built.
fn apply_bring(v: &mut Value, bp: &mut BringPrior) -> Vec<(String, f64)> {
    let mut out = vec![];
    let side = v.get("side").and_then(|x| x.as_u64()).unwrap_or(0) as usize;
    let turn = v.get("turn").and_then(|x| x.as_u64()).unwrap_or(99);
    let Some(list) = v.pointer_mut(&format!("/sides/{}/pokemon", 1 - side)).and_then(|x| x.as_array_mut()) else { return out };
    let id = |p: &Value, k: &str| p.get(k).and_then(|x| x.as_str()).unwrap_or("").to_string();
    // each entry's index in the preview list
    let idx: Vec<Option<usize>> = list
        .iter()
        .map(|p| {
            let (a, b) = (id(p, "species"), id(p, "baseSpecies"));
            bp.species.iter().position(|s| !s.is_empty() && (*s == a || *s == b))
        })
        .collect();
    let seen = |p: &Value| {
        p.get("revealed").and_then(|x| x.as_bool()).unwrap_or(false)
            || p.get("active").map_or(false, |a| !a.is_null())
            || p.get("fainted").and_then(|x| x.as_bool()).unwrap_or(false)
    };
    if bp.leads.is_none() && turn <= 1 {
        let act: Vec<u8> = list
            .iter()
            .zip(&idx)
            .filter(|(p, _)| p.get("active").map_or(false, |a| !a.is_null()))
            .filter_map(|(_, i)| i.map(|i| i as u8))
            .collect();
        if act.len() == 2 {
            bp.leads = Some([act[0], act[1]]);
        }
    }
    let mut known = [false; 6];
    for (p, i) in list.iter().zip(&idx) {
        if let (true, Some(i)) = (seen(p), i) {
            if *i < 6 {
                known[*i] = true;
            }
        }
    }
    if known.iter().filter(|&&k| k).count() >= 4 {
        return out;
    }
    let mut marg = [0f64; 6];
    let mut z = 0f64;
    for (o, &q) in bp.opts.iter().zip(&bp.q) {
        if (0..6).any(|i| known[i] && !o.contains(&(i as u8))) {
            continue;
        }
        if let Some(l) = bp.leads {
            if !(o[..2].contains(&l[0]) && o[..2].contains(&l[1])) {
                continue;
            }
        }
        z += q as f64;
        for &i in o {
            marg[i as usize] += q as f64;
        }
    }
    if z <= 0.0 {
        return out;
    }
    for (p, i) in list.iter_mut().zip(&idx) {
        if let (false, Some(i), Some(m)) = (seen(p), i, p.as_object_mut()) {
            if *i < 6 {
                let b = (marg[*i] / z).clamp(0.0, 1.0);
                m.insert("brought".into(), serde_json::json!(b));
                out.push((bp.species[*i].clone(), b));
            }
        }
    }
    out
}

/// Runs the command loop on standard input and output, as the program called `name` (its name and version).
pub fn serve(name: &str) {
    let stdin = std::io::stdin();
    let mut out = std::io::stdout();
    let mut pos: Option<Position> = None;
    let mut state: Value = Value::Null;
    let mut rng = Xoshiro::new(std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).unwrap().as_nanos() as u64);
    let default_human: f32 =
        std::env::var("VGC_HUMAN_WEIGHT").ok().and_then(|x| x.parse().ok()).unwrap_or(DEFAULT_HUMAN_WEIGHT);
    let default_threads = std::thread::available_parallelism().map(|n| n.get()).unwrap_or(1);
    let adapt = std::env::var("VGC_ADAPT").map(|x| x == "1").unwrap_or(false);
    let prior_odds = (ADAPT_PRIOR / (1.0 - ADAPT_PRIOR)).ln();
    let mut log_odds = prior_odds;
    let mut last: Option<(crate::state::Battle, usize, crate::search::SearchResult)> = None;
    // the adaptive prior per game, for a client playing several games on one process (`go ... game ID [belief P]`,
    // `oppdid game ID A B`): each game's last search and belief; without `game`, the single one above
    let mut games: std::collections::HashMap<String, (Option<(crate::state::Battle, usize, crate::search::SearchResult)>, f32)> =
        std::collections::HashMap::new();
    // VGC_PLAYER=SPEC: answer with that player instead of the search (`mbp`, `sh`, `greedy`...: a reference
    // opponent in real Showdown, tools/sd_arena.js's `eng:player=SPEC`)
    let mut fixed = std::env::var("VGC_PLAYER").ok().map(|s| crate::search::player::from_spec(&s, rng.next_u64()));
    let use_bring = std::env::var("VGC_BRING").map(|x| x == "1").unwrap_or(false);
    let mut bring: Option<BringPrior> = None;
    for line in stdin.lock().lines() {
        let Ok(line) = line else { break };
        let line = line.trim();
        let (cmd, rest) = line.split_once(' ').unwrap_or((line, ""));
        match cmd {
            "vgc" => {
                writeln!(out, "id name {name}").ok();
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
                let mut parsed = serde_json::from_str::<Value>(json).map_err(|e| e.to_string());
                if cmd == "teampreview" {
                    bring = None;
                }
                if let (true, Some(bp), Ok(v)) = (use_bring && cmd == "position", bring.as_mut(), parsed.as_mut()) {
                    if v.get("cts").and_then(|x| x.as_bool()).unwrap_or(false) {
                        let b = apply_bring(v, bp);
                        if !b.is_empty() {
                            let js: Vec<String> = b.iter().map(|(sp, x)| format!("{sp:?}:{x:.3}")).collect();
                            writeln!(out, "info bring {{{}}}", js.join(",")).ok();
                        }
                    }
                }
                match parsed.clone().and_then(|v| from_json(&v)) {
                    Ok(p) => {
                        if use_bring && cmd == "teampreview" {
                            if let (Some(hm), Ok(v)) = (crate::search::human::model(), parsed.as_ref()) {
                                let o = 1 - p.side;
                                let n = p.battle.sides[o].n as usize;
                                let list = v.pointer(&format!("/sides/{o}/pokemon")).and_then(|x| x.as_array());
                                if let (6, Some(list)) = (n, list) {
                                    let opts = crate::search::preview::preview_options(n);
                                    let q = hm.preview_probs(&p.battle, o, &opts);
                                    let species = list
                                        .iter()
                                        .map(|x| x.get("species").and_then(|y| y.as_str()).unwrap_or("").to_string())
                                        .collect();
                                    bring = Some(BringPrior { species, opts: opts.iter().map(|t| t.0).collect(), q, leads: None });
                                }
                            }
                        }
                        pos = Some(p)
                    }
                    Err(e) => {
                        writeln!(out, "info error {e}").ok();
                        pos = None;
                    }
                }
                // the client's memory of this opponent's earlier turn 1s (`oppOpenings`, `human::Openings`)
                let op = parsed.as_ref().ok().and_then(|v| v.get("oppOpenings")).map(crate::search::human::Openings::from_json);
                let them = pos.as_ref().map(|p| 1 - p.side);
                crate::search::human::OPENINGS.with(|x| *x.borrow_mut() = them.zip(op.filter(|o| !o.games.is_empty())));
                // who the opponent is, for a human model that knows some players by name (`oppWho`, `human::set_who`)
                if let Some(t) = them {
                    crate::search::human::set_who(1 - t, None);
                    crate::search::human::set_who(t, parsed.as_ref().ok().and_then(|v| v["oppWho"].as_str()));
                }
                // our own turn 1s then and how those games ended (`ownOpenings`, `human::OwnOpenings`)
                let us = parsed.as_ref().ok().and_then(|v| v.get("ownOpenings")).map(crate::search::human::OwnOpenings::from_json);
                crate::search::human::OWN_OPENINGS.with(|x| *x.borrow_mut() = pos.as_ref().map(|p| p.side).zip(us.filter(|o| !o.games.is_empty())));
                // and of its later turns (`oppHabits`, `human::Habits`)
                let hb = parsed.as_ref().ok().and_then(|v| v.get("oppHabits")).zip(pos.as_ref()).map(|(v, p)| crate::search::human::Habits::from_json(v, p.battle.turn));
                crate::search::human::HABITS.with(|x| *x.borrow_mut() = them.zip(hb.filter(|h| !h.is_empty())));
                if let (true, Some(f), Some(p)) = (cmd == "teampreview", fixed.as_mut(), pos.as_ref()) {
                    let tc = f.team_preview(&p.battle, p.side);
                    writeln!(out, "bestmove {}", team_choice_string(p, &tc.0)).ok();
                } else if cmd == "teampreview" {
                    log_odds = prior_odds;
                    last = None;
                    // the client's memory of this opponent's earlier previews (`oppPreview`: n, leads [[i, j, count]...],
                    // brought [count per preview index])
                    let hist = state_hist(parsed.as_ref().ok());
                    crate::search::preview::OPP_PREVIEW_HISTORY.with(|x| *x.borrow_mut() = hist);
                    // and of how our own plans did against them (`ownResults`: hope, games [[leads], [brought], won])
                    crate::search::preview::OWN_RESULTS.with(|x| *x.borrow_mut() = own_results(parsed.as_ref().ok()));
                    // the preview book's page for these teams (`previewBook`: [[the four, leads first], score, games]...)
                    crate::search::preview::BOOK.with(|x| *x.borrow_mut() = book(parsed.as_ref().ok()));
                    let words: Vec<&str> = tail.split_whitespace().collect();
                    let human = arg(&words, "human", default_human);
                    go(&mut out, &pos, &Value::Null, 1, arg(&words, "movetime", 3000), arg(&words, "threads", default_threads), human, &mut rng);
                }
                state = parsed.unwrap_or(Value::Null);
            }
            "go" if fixed.is_some() && pos.is_some() => {
                let p = pos.as_ref().unwrap();
                let c = fixed.as_mut().unwrap().choose(&p.battle, p.side);
                writeln!(out, "bestmove {}", p.battle.choice_string(p.side, &c)).ok();
            }
            "go" => {
                let words: Vec<&str> = rest.split_whitespace().collect();
                // guesses at the opponent's hidden sets: more with closed sheets
                let cts = state.get("cts").and_then(|x| x.as_bool()).unwrap_or(false);
                let dets = arg(&words, "dets", if MOVER.get().is_some() { MOVER_GUESSES } else if cts { 4 } else { 2 });
                let mut human = arg(&words, "human", default_human);
                let game: Option<String> = words.iter().position(|w| *w == "game").and_then(|i| words.get(i + 1)).map(|x| x.to_string());
                if adapt {
                    let lo = match &game {
                        Some(g) => {
                            // a new game starts from `belief P` (the client's memory of this opponent), else the prior
                            let p0: f32 = arg(&words, "belief", ADAPT_PRIOR).clamp(0.001, 0.999);
                            games.entry(g.clone()).or_insert((None, (p0 / (1.0 - p0)).ln())).1
                        }
                        None => log_odds,
                    };
                    human *= 1.0 / (1.0 + (-lo).exp());
                }
                let r = go(&mut out, &pos, &state, dets, arg(&words, "movetime", 1000), arg(&words, "threads", default_threads), human, &mut rng);
                match &game {
                    Some(g) if adapt => games.get_mut(g).unwrap().0 = r,
                    _ => last = r,
                }
            }
            "newgame" => {
                bring = None;
                log_odds = prior_odds;
                last = None;
            }
            "oppdid" => {
                let mut ws: Vec<&str> = rest.split_whitespace().collect();
                let game = if ws.first() == Some(&"game") && ws.len() >= 2 {
                    let g = ws[1].to_string();
                    ws.drain(..2);
                    Some(g)
                } else {
                    None
                };
                let obs: Vec<Option<String>> = ws.iter().map(|w| if *w == "-" { None } else { Some(w.to_string()) }).collect();
                let (slot_last, slot_lo) = match &game {
                    Some(g) => {
                        let e = games.entry(g.clone()).or_insert((None, prior_odds));
                        (&mut e.0, &mut e.1)
                    }
                    None => (&mut last, &mut log_odds),
                };
                if let Some((b, side, r)) = slot_last.take() {
                    let o = 1 - side;
                    let obs = [obs.first().cloned().flatten(), obs.get(1).cloned().flatten()];
                    if r.opp_eq.len() == r.opp_choices.len() && r.opp_human.len() == r.opp_choices.len() {
                        if let Some((ph, pe)) = obs_likelihoods(&b, o, &r.opp_choices, &r.opp_human, &r.opp_eq, &obs) {
                            *slot_lo = (*slot_lo + (ph / pe).ln()).clamp(-8.0, 8.0);
                        }
                    }
                }
                writeln!(out, "info belief {:.3}", 1.0 / (1.0 + (-*slot_lo).exp())).ok();
            }
            "endgame" => {
                // `endgame ID`: forget a finished game's adaptive state
                games.remove(rest.trim());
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

/// The per-opponent preview history in a team preview's JSON (`oppPreview`), if any.
fn state_hist(v: Option<&Value>) -> Option<crate::search::preview::PreviewHistory> {
    crate::search::preview::PreviewHistory::from_json(v?.get("oppPreview")?)
}

/// The preview book's page in a team preview's JSON (`previewBook`); empty if there is none.
fn book(v: Option<&Value>) -> Vec<crate::search::preview::BookPlan> {
    let page = v.and_then(|v| v.get("previewBook")).and_then(|x| x.as_array());
    page.into_iter()
        .flatten()
        .filter_map(|p| {
            let four: Vec<u8> = p.get(0)?.as_array()?.iter().filter_map(|i| i.as_u64().filter(|&i| i < 6).map(|i| i as u8)).collect();
            Some(crate::search::preview::BookPlan { plan: crate::sim::choice::TeamChoice(four.try_into().ok()?), score: p.get(1)?.as_f64()?, games: p.get(2)?.as_f64()? })
        })
        .collect()
}

/// Our own earlier results against this opponent in a team preview's JSON (`ownResults`), if any.
fn own_results(v: Option<&Value>) -> Option<crate::search::preview::OwnResults> {
    let o = v?.get("ownResults")?;
    let ids = |x: &Value| -> Option<Vec<u8>> { x.as_array()?.iter().map(|i| i.as_u64().filter(|&i| i < 6).map(|i| i as u8)).collect() };
    let games = o.get("games")?.as_array()?.iter().filter_map(|g| {
        let l = ids(g.get(0)?)?;
        Some(([*l.first()?, *l.get(1)?], ids(g.get(1)?)?, g.get(2)?.as_f64()? as f32))
    });
    Some(crate::search::preview::OwnResults { games: games.collect(), hope: o.get("hope").and_then(|x| x.as_f64()).unwrap_or(0.0) as f32 })
}

/// Weight of the human policy in the opponent's play when `go` doesn't give one (`go ... human X`; docs/ENGINE.md,
/// "Human players' habits"): `$VGC_HUMAN_WEIGHT`, else this.
const DEFAULT_HUMAN_WEIGHT: f32 = 0.9;
/// The adaptive prior's starting belief that the opponent plays like the human games.
const ADAPT_PRIOR: f32 = 0.8;

/// How the turn's choice is taken from the search (`$VGC_PICK`): `mix` (default) draws from the mixed strategy,
/// `max` plays its likeliest choice, `br` the choice worth most against the opponent's predicted play (its
/// strategy mixed with the human policy: `row_values`), the likeliest when those are missing. Against players who
/// cannot see the mix within a game (the ladder's Bo1), a draw only adds the search's noise: a dominated choice
/// with a few points of weight is played that often.
fn pick_choice(r: &crate::search::SearchResult, rng: &mut Xoshiro) -> crate::sim::choice::Choice {
    match std::env::var("VGC_PICK").as_deref() {
        Ok("max") => r.best(),
        Ok("br") if r.row_values.len() == r.choices.len() && !r.choices.is_empty() => {
            let i = (0..r.choices.len()).max_by(|&a, &b| r.row_values[a].partial_cmp(&r.row_values[b]).unwrap()).unwrap();
            r.choices[i]
        }
        Ok("br") => r.best(),
        _ => r.pick(rng),
    }
}

/// Which of the search's choices the request allows, by the state's `options` (each slot's legal choice strings
/// from Showdown's request): the sim can miss a disabled move (Taunt, Disable, an unseen lock). None without
/// options.
fn allowed_choices(b: &crate::state::Battle, side: usize, choices: &[crate::sim::choice::Choice], json: &Value) -> Option<Vec<bool>> {
    let opts: Vec<Vec<String>> = json
        .get("options")?
        .as_array()?
        .iter()
        .map(|l| l.as_array().map(|x| x.iter().filter_map(|y| y.as_str().map(|z| z.to_string())).collect()).unwrap_or_default())
        .collect();
    if opts.is_empty() {
        return None;
    }
    Some(
        choices
            .iter()
            .map(|c| {
                let s = b.choice_string(side, c);
                let mut parts = s.split(", ").map(|x| x.trim().to_string());
                // a slot whose only option is "pass" may be left out of the engine's string
                opts.iter().all(|l| {
                    if l.len() == 1 && l[0] == "pass" {
                        return true;
                    }
                    parts.next().map_or(false, |p| l.contains(&p))
                })
            })
            .collect(),
    )
}

/// Another way of choosing a move or a replacement, set before `serve` (`dragonite/`): from the guesses at the battle, our side, the
/// choices the request allows, and the search's settings.
pub type Mover = fn(&[crate::state::Battle], usize, &[crate::sim::choice::Choice], &SearchParams) -> crate::search::SearchResult;
pub static MOVER: std::sync::OnceLock<Mover> = std::sync::OnceLock::new();
/// How many guesses at what is hidden the referee plays on.
const REFEREE_GUESSES: usize = 16;
/// How many guesses such a mover gets.
const MOVER_GUESSES: usize = 6;

/// Returns the board and side searched and the search's result, for `oppdid`.
fn go(
    out: &mut impl Write,
    pos: &Option<Position>,
    json: &Value,
    dets: usize,
    ms: u64,
    threads: usize,
    human: f32,
    rng: &mut Xoshiro,
) -> Option<(crate::state::Battle, usize, crate::search::SearchResult)> {
    let Some(p) = pos else {
        writeln!(out, "bestmove default").ok();
        return None;
    };
    // the minimax style searches the game with no human prior (the opponent finds its best replies)
    let human = if crate::search::style::Style::from_env() == Some(crate::search::style::Style::Minimax) { 0.0 } else { human };
    let b = &p.battle;
    if b.request == RequestKind::TeamPreview {
        // closed sheets: the race plays several guesses at their sets
        let boards: Vec<crate::state::Battle> = match over_boards().then(|| determinizations(json, PREVIEW_BOARDS, rng.next_u64())) {
            Some(Ok(ps)) => ps.into_iter().map(|q| q.battle).collect(),
            _ => vec![*b],
        };
        let r = preview_search_over(&boards, p.side, ms, threads, rng.next_u64(), 3, human);
        // `$VGC_PICK_PREVIEW=max`: the likeliest team choice instead of a draw from the mix
        let greedy = std::env::var("VGC_PICK_PREVIEW").as_deref() == Ok("max");
        let pick = if greedy {
            let i = (0..r.policy.len()).max_by(|&a, &c| r.policy[a].partial_cmp(&r.policy[c]).unwrap()).unwrap();
            r.options[i]
        } else {
            r.pick(rng)
        };
        writeln!(out, "info playouts {} value {:.3}", r.playouts, r.value).ok();
        // what our own earlier results against them added to this plan's value
        if let Some(o) = crate::search::preview::own_bonus(&r.options) {
            let i = r.options.iter().position(|x| x.0 == pick.0).unwrap_or(0);
            writeln!(out, "info own {:+.3}", o[i]).ok();
        }
        let mut pol: Vec<(f32, String)> =
            r.options.iter().zip(&r.policy).filter(|(_, &q)| q >= 0.01).map(|(o, &q)| (q, team_choice_string(p, &o.0))).collect();
        pol.sort_by(|a, b| b.0.partial_cmp(&a.0).unwrap());
        // what human players would bring and lead with the opponent's team against ours
        if let Some(hm) = crate::search::human::model() {
            let o = 1 - p.side;
            let opts = crate::search::preview::preview_options(b.sides[o].n as usize);
            let q = hm.preview_probs(b, o, &opts);
            let name = |i: u8| crate::dex::dex().sp(b.sides[o].mons[i as usize].species).name.clone();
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
        return None;
    }
    let legal = b.legal_choices(p.side, false);
    if legal.len() == 1 {
        writeln!(out, "bestmove {}", b.choice_string(p.side, &legal[0])).ok();
        return None;
    }
    let mut boards = vec![*b];
    let dets = crate::position::guesses_wanted(b, dets);
    if dets > 1 && !json.is_null() {
        match determinizations(json, dets, rng.next_u64()) {
            Ok(ps) => boards.extend(ps.into_iter().skip(1).filter(|q| q.battle.request == b.request).map(|q| q.battle)),
            Err(e) => {
                writeln!(out, "info error determinizations: {e}").ok();
            }
        }
    }
    let settings = SearchParams { time_ms: ms, deep: 0.5, threads, max_sims: 0, seed: rng.next_u64(), rollout: 0, tree_depth: 0, human };
    let mut r = match MOVER.get() {
        Some(mover) => {
            let open: Vec<crate::sim::choice::Choice> = match allowed_choices(b, p.side, &legal, json) {
                Some(ok) if ok.contains(&true) => legal.iter().zip(&ok).filter(|x| *x.1).map(|x| *x.0).collect(),
                _ => legal.clone(),
            };
            mover(&boards, p.side, &open, &settings)
        }
        None => search_multi(&boards, p.side, &settings),
    };
    // keep to what Showdown's request allows: drop the rest from the mix (the best allowed when nothing is left)
    if let Some(ok) = allowed_choices(b, p.side, &r.choices, json) {
        if ok.iter().any(|&x| x) && ok.iter().any(|&x| !x) {
            let dropped: f32 = r.policy.iter().zip(&ok).filter(|(_, &k)| !k).map(|(q, _)| *q).sum();
            for (q, &k) in r.policy.iter_mut().zip(&ok) {
                if !k {
                    *q = 0.0;
                }
            }
            let tot: f32 = r.policy.iter().sum();
            if tot > 0.0 {
                r.policy.iter_mut().for_each(|q| *q /= tot);
            } else {
                // every allowed choice had no weight: the allowed one worth most, else the first
                let i = (0..r.choices.len())
                    .filter(|&i| ok[i])
                    .max_by(|&a, &c| {
                        let v = |i: usize| r.row_values.get(i).copied().unwrap_or(0.0);
                        v(a).partial_cmp(&v(c)).unwrap()
                    })
                    .unwrap();
                r.policy[i] = 1.0;
            }
            if r.row_values.len() == ok.len() {
                for (v, &k) in r.row_values.iter_mut().zip(&ok) {
                    if !k {
                        *v = f32::MIN;
                    }
                }
            }
            if dropped > 0.0 {
                writeln!(out, "info masked {:.3}", dropped).ok();
            }
        }
    }
    let mut pick = match crate::search::style::Style::from_env() {
        Some(st) => crate::search::style::pick(st, b, p.side, &r, rng),
        None => pick_choice(&r, rng),
    };
    // another engine's move in the state (`second`): the referee plays both on, and ours has to be better by its margin
    if let (Some((margin, games)), Some(second)) = (crate::search::referee::from_env(), json.get("second").and_then(|x| x.as_str())) {
        let other = legal.iter().find(|c| b.choice_string(p.side, c) == second);
        if let Some(&other) = other.filter(|c| c.slots != pick.slots && b.request == RequestKind::Move) {
            let guesses: Vec<crate::state::Battle> = match determinizations(json, crate::position::guesses_wanted(b, REFEREE_GUESSES), rng.next_u64()) {
                Ok(ps) => ps.into_iter().map(|q| q.battle).filter(|q| q.request == b.request).collect(),
                Err(_) => vec![*b],
            };
            if let Some(rep) = crate::search::referee::Replies::new(&guesses, 1 - p.side) {
                let d = *crate::search::referee::compare(&rep, p.side, [pick, other], games, "play:human", rng.next_u64()).last().unwrap();
                writeln!(out, "info referee {:+.3} {} against {}", d, b.choice_string(p.side, &pick), second).ok();
                if d <= margin {
                    pick = other;
                }
            }
        }
    }
    writeln!(
        out,
        "info sims {} rows {} cols {} dets {} value {:.3} time {} human {:.3}",
        r.sims,
        r.choices.len(),
        r.opp_choices.len(),
        boards.len(),
        r.value,
        r.ms,
        human
    )
    .ok();
    writeln!(out, "bestmove {}", b.choice_string(p.side, &pick)).ok();
    // $VGC_POLICY_VALUES: every choice with what the search makes of it (`v`), for a client that asks for a second opinion
    let values = std::env::var("VGC_POLICY_VALUES").is_ok() && r.row_values.len() == r.choices.len();
    let mut pol: Vec<(f32, String, f32)> = (0..r.choices.len())
        .filter(|&i| if values { r.row_values[i] > f32::MIN } else { r.policy[i] >= 0.01 })
        .map(|i| (r.policy[i], b.choice_string(p.side, &r.choices[i]), if values { r.row_values[i] } else { 0.0 }))
        .collect();
    pol.sort_by(|a, b| b.0.partial_cmp(&a.0).unwrap());
    let js: Vec<String> = pol
        .iter()
        .map(|(q, c, v)| if values { format!("{{\"choice\":\"{c}\",\"p\":{q:.3},\"v\":{v:.4}}}") } else { format!("{{\"choice\":\"{c}\",\"p\":{q:.3}}}") })
        .collect();
    writeln!(out, "policy [{}]", js.join(",")).ok();
    // only a turn's own choice is what `oppdid` reports on (not a switch in the middle of the turn)
    (b.request == RequestKind::Move).then(|| (*b, p.side, r))
}
