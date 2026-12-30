//! `play SPEC`: plays one side of Showdown games from the text a player's channel sends. Standard input: the channel's lines as they
//! come (`|request|` included), and the driver's own: `>new` a game starts, `>go` answer the last request: one line comes back, the choice
//! as Showdown takes it (`move 2 terastallize`). `>why` after a `>go` shows what the search found, on standard error.
use pikapro::*;
use pikapro_protocol::{channel::*, format_choice};
use pikapro_view::OwnOverlay;
use singles::{player::*, search::Found, world::*, *};
use std::io::{BufRead, Write};
struct Game { p: ChannelParser, k: Option<Known>, lines: Vec<String>, req: Option<String>, n: u64, last: Option<Found> }
fn main() {
    let a: Vec<String> = std::env::args().collect(); let pl = Player::new(&a[1]); let f = Format::gen9_random_battle(); let base = battle(1, 2, 3); guess::pool();
    let fresh = || Game { p: ChannelParser::new(&f, None), k: None, lines: vec![], req: None, n: 0, last: None }; let mut g = fresh(); let mut seed = std::env::var("SEED").ok().and_then(|x| x.parse().ok()).unwrap_or(1u64); let mut out = std::io::stdout();
    for l in std::io::stdin().lock().lines() {
        let Ok(l) = l else { break };
        if l == ">new" { g = fresh(); seed += 1 }
        else if let Some(j) = request_body(&l) { g.req = Some(j.to_string()) }
        else if l == ">go" {
            let r = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| answer(&mut g, &pl, &f, &base, seed))); g.lines.clear();
            // whatever went wrong, the game goes on
            let c = match r { Ok(Some(c)) => c, Ok(None) => { eprintln!("no answer"); "default".into() } Err(_) => "default".into() }; writeln!(out, "{c}").unwrap(); out.flush().unwrap();
        } else if l == ">why" { if let Some(w) = &g.last { eprintln!("value {:.3}, {} lines, {} games on, {} nodes, depth {:.1}: {}", w.value, w.iters, w.rolls, w.nodes, w.depth, w.mix.iter().take(6).map(|m| format!("{} {:.0}% ({:.3})", format_choice(&Choice::single(m.0), 1), 100.0 * m.1, m.2)).collect::<Vec<_>>().join(", ")) } }
        else if !l.starts_with('>') { g.lines.push(l) }
    }
}
fn answer(g: &mut Game, pl: &Player, f: &Format, base: &Battle, seed: u64) -> Option<String> {
    let j = g.req.take()?; g.n += 1; g.last = None; let first = g.k.is_none();
    let mut r = if first { Some(g.p.first_request(&g.lines, &j, f).ok()?) } else { None };
    if first { g.k = Some(Known::new(r.as_ref().unwrap().data.side, f)) } let k = g.k.as_mut().unwrap();
    for l in &g.lines { g.p.feed(l, &mut |e| k.event(&e)); }
    if r.is_none() { r = Some(g.p.request(&j, f).ok()?) } k.request(OwnOverlay::from_request(&r.unwrap().data));
    let s = mix(seed << 20 ^ g.n); pl.read(k, base, s); let w = pl.worlds(k, &|| unreachable!("open sets"), base, s); let l = *w[0].1.legal_actions(k.me); if l.is_waiting() { return None }
    // what the request itself forbids
    let ok = |a: &SlotAction| match (a, k.own.active[0]) { (SlotAction::Move { index, .. }, Some(o)) => match o.moves { pikapro_view::OwnMoves::Moves(m) => m.get(*index as usize).is_some_and(|m| !m.disabled), _ => true }, (SlotAction::Switch(_), Some(o)) => !o.trapped && !k.own.known_trapped[0], _ => true };
    let l: Vec<SlotAction> = l.slot(0).iter().copied().filter(|a| ok(a)).collect(); if l.is_empty() { return None } if l.len() == 1 || pl.random { return Some(format_choice(&Choice::single(l[s as usize % l.len()]), 1)) }
    let x = pl.search(k, &w, base, s); let c = x.mix.iter().map(|m| m.0).find(|a| l.contains(a)).unwrap_or(l[0]); g.last = Some(x);
    Some(format_choice(&Choice::single(c), 1))
}
