//! What the search expects of people against what they really did: `lab IN.jsonl OUT.bin [ms=250] [threads=4] [samples=24] [seed=1] [net=FILE] [people=FILE] [max=N]`.
//! IN: `tools/closed.js`. Each position is searched as `me` knew it (eight guesses, as in play), and each of our choices is then valued on the
//! true position against the reply the person really made: the network's win chance after the turn, a mean over `samples` of the turn's chance, the same ones for
//! every choice. Moves are simultaneous, so the reply doesn't depend on our choice. OUT holds one fixed-size record a position (`Row`), everything
//! `train/lab.py` needs to solve the root again under any other view of the opponent, without searching.
use ditto::{net::*, player, search::*, table::guesses};
use std::io::{BufRead, Write};
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::Mutex;
use std::time::{Duration, Instant};
use vgc::logmatch::match_act;
use vgc::rng::Xoshiro;
use vgc::search::player::slot_keys;
use vgc::sim::{choice::Choice, Ctx};
use vgc::state::*;

const W: usize = 8; // guesses
const A: usize = 24; // our choices
const B: usize = 16; // theirs

/// All win chances are `me`'s. Unused places are 0; a choice of ours that couldn't be judged has pay -1.
#[repr(C)]
#[derive(Clone, Copy)]
struct Row {
    game: u32, turn: u32, me: u32, win: f32, bot: u32, n: u32, w: u32, value: f32, steps: u32,
    /// what the true position is worth before the turn; what `me` really did was worth (-1: not known)
    before: f32, real: f32,
    /// how many of their joint choices fit what they were seen doing (1: known exactly)
    replies: u32,
    p: [f32; W], k: [u32; W],
    /// per guess, their choices under each type (person, engine, strong, best play), and which of them look like what they did
    types: [[[f32; B]; 4]; W], fit: [[f32; B]; W],
    ours: [f32; A], prior: [f32; A], mix: [f32; A], each: [f32; A], pay: [f32; A],
    m: [[[f32; B]; A]; W],
}

fn main() {
    let a: Vec<String> = std::env::args().collect();
    let get = |k: &str, d: &str| a.iter().skip(3).find_map(|x| x.strip_prefix(&format!("{k}="))).unwrap_or(d).to_string();
    let num = |k: &str, d: f64| get(k, &d.to_string()).parse::<f64>().unwrap();
    let dir = ditto::data_dir(); let own = |f: &str| dir.join(f).to_string_lossy().into_owned();
    let net = player::net(&get("net", &own("net.bin"))); let people = player::net(&get("people", &own("people.bin")));
    let (ms, threads, samples, seed) = (num("ms", 250.0) as u64, num("threads", 4.0) as usize, num("samples", 24.0) as usize, num("seed", 1.0) as u64);
    let lines: Vec<String> = std::io::BufReader::new(std::fs::File::open(&a[1]).unwrap()).lines().map(|l| l.unwrap()).take(num("max", 1e9) as usize).collect();
    let next = AtomicUsize::new(0); let t0 = Instant::now();
    let rows: Mutex<Vec<(usize, Row)>> = Mutex::new(vec![]); let left: Mutex<std::collections::BTreeMap<&str, usize>> = Mutex::new(Default::default());
    std::thread::scope(|s| for _ in 0..threads { s.spawn(|| {
        let (mut st, mut sp) = (Store::new(), Store::new());
        loop {
            let i = next.fetch_add(1, Ordering::Relaxed); if i >= lines.len() { break; }
            match row(&lines[i], net, people, &mut st, &mut sp, ms, samples, seed.wrapping_mul(1_000_003).wrapping_add(i as u64)) {
                Ok(r) => rows.lock().unwrap().push((i, r)),
                Err(e) => *left.lock().unwrap().entry(e).or_default() += 1,
            }
        }
    }); });
    let mut rows = rows.into_inner().unwrap(); rows.sort_by_key(|x| x.0);
    let mut f = std::io::BufWriter::new(std::fs::File::create(&a[2]).unwrap());
    for (_, r) in &rows { f.write_all(unsafe { std::slice::from_raw_parts(r as *const Row as *const u8, std::mem::size_of::<Row>()) }).unwrap() }
    f.flush().unwrap();
    println!("{} positions of {}, {} bytes each, {:.0} s; left out {:?}", rows.len(), lines.len(), std::mem::size_of::<Row>(), t0.elapsed().as_secs_f64(), left.into_inner().unwrap());
}

fn row(line: &str, net: &'static Net, people: &'static Net, st: &mut Store, sp: &mut Store, ms: u64, samples: usize, seed: u64) -> Result<Row, &'static str> {
    let v: serde_json::Value = serde_json::from_str(line).map_err(|_| "json")?;
    let me = v["me"].as_u64().unwrap() as usize; let foe = 1 - me;
    let mut r = Xoshiro::new(seed);
    let truth = vgc::position::from_json(&v["state"]).map_err(|_| "true position")?.battle;
    if st.full() { *st = Store::new() } if sp.full() { *sp = Store::new() }
    // what they did: their joint choices that fit it, as likely as people find them
    let did = |s: usize| -> Vec<Choice> {
        let mut known = [None; 2];
        for k in 0..2 { let a = &v["acts"][s][k]; if a.is_null() || !truth.is_active_alive(Pos::new(s, k)) { continue; } let o = truth.slot_options(s, k, false); if let Ok(i) = match_act(&truth, s, k, &o, a) { known[k] = Some(o[i]) } }
        if known.iter().all(|x| x.is_none()) { return vec![]; }
        truth.legal_choices(s, false).into_iter().filter(|c| (0..2).all(|k| known[k].map_or(true, |x| c.slots[k] == x))).collect()
    };
    let replies = did(foe); if replies.is_empty() { return Err("their reply isn't known"); }
    let z = people.see(&truth, sp); let mut q = people.policy(&truth, &z, sp, foe, &replies);
    let t: f32 = q.iter().sum(); for x in q.iter_mut() { *x /= t.max(1e-9) }
    // the search, as in play
    let g = guesses(&v["closed"], W, &mut r).map_err(|_| "guesses")?;
    let worlds: Vec<(f32, Battle)> = g.iter().map(|(p, q)| (*p, q.battle)).collect();
    if worlds[0].1.legal_choices(me, false).len() < 2 { return Err("nothing to choose"); }
    let mut p = Params { time: Duration::from_millis(ms), ..Default::default() }; p.types = Belief::new([0.25; 4], 0.7).types();
    let mut s = Search::new(net, st, p, r.next_u64()); s.people = Some((people, sp));
    let f = s.run(&worlds, me, None);
    let mut o: Row = unsafe { std::mem::zeroed() };
    o.game = v["g"].as_str().unwrap().bytes().fold(2166136261u32, |h, c| (h ^ c as u32).wrapping_mul(16777619));
    o.turn = v["turn"].as_u64().unwrap() as u32; o.me = me as u32; o.win = v["win"].as_f64().unwrap() as f32; o.bot = v["bot"].as_bool().unwrap() as u32;
    o.n = f.mix.len() as u32; o.w = worlds.len() as u32; o.value = f.value; o.steps = f.steps as u32; o.replies = replies.len() as u32;
    let n = f.mix.len(); if n > A || worlds.len() > W { return Err("too many choices"); }
    o.ours[..n].copy_from_slice(&f.ours); o.prior[..n].copy_from_slice(&f.prior); o.each[..n].copy_from_slice(&f.each); for (x, y) in o.mix.iter_mut().zip(&f.mix) { *x = y.1 }
    // (as the harness tells the engine what they did: the move or the Pokémon sent in, not the target)
    let seen: Vec<Option<String>> = (0..2).map(|k| { let a = &v["acts"][foe][k]; a["move"].as_str().map(|m| format!("move:{m}")).or_else(|| a["switchTo"].as_str().map(|m| format!("switch:{}", vgc::logmatch::norm(m)))) }).collect();
    for (q, (pw, b)) in worlds.iter().enumerate() {
        let l = &f.types[q]; if l.len() > B { return Err("too many replies"); }
        o.p[q] = *pw; o.k[q] = l.len() as u32;
        for (j, (c, t)) in l.iter().enumerate() {
            for y in 0..4 { o.types[q][y][j] = t[y] }
            let k = slot_keys(b, foe, c); o.fit[q][j] = (0..2).all(|x| seen[x].is_none() || k[x] == seen[x]) as u32 as f32;
        }
        for i in 0..n { o.m[q][i][..l.len()].copy_from_slice(&f.games[q][i * l.len()..(i + 1) * l.len()]) }
    }
    // each of our choices against what they really did, on the true position
    let judge = |c: &Choice, st: &mut Store| -> f32 {
        let mut out: Vec<Battle> = Vec::with_capacity(samples);
        for x in 0..samples {
            let mut u = (x as f32 + 0.5) / samples as f32; let mut j = replies.len() - 1; for (y, p) in q.iter().enumerate() { u -= p; if u < 0.0 { j = y; break; } }
            let mut t = truth; let mut g = Xoshiro::new(seed ^ (x as u64 + 1).wrapping_mul(0x9E37_79B9_7F4A_7C15));
            t.choose(&mut Ctx::new(&mut g), if me == 0 { [*c, replies[j]] } else { [replies[j], *c] }); out.push(t);
        }
        let v = net.values(&out.iter().collect::<Vec<_>>(), st);
        let w: f32 = out.iter().zip(&v).map(|(b, v)| if b.ended { match b.winner { Some(0) => 1.0, Some(_) => 0.0, None => 0.5 } } else { *v }).sum::<f32>() / samples as f32;
        if me == 0 { w } else { 1.0 - w }
    };
    let open = truth.legal_choices(me, false);
    for i in 0..n { o.pay[i] = if open.contains(&f.mix[i].0) { judge(&f.mix[i].0, st) } else { -1.0 } }
    for i in n..A { o.pay[i] = -1.0 }
    let b = net.value(&truth, st); o.before = if me == 0 { b } else { 1.0 - b };
    let mine = did(me); o.real = if mine.len() == 1 { judge(&mine[0], st) } else { -1.0 };
    Ok(o)
}
