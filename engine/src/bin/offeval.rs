//! Engine settings scored against what people really did: for each position of the given sides in logged games
//! (`tools/logs/ingest.js` records), each setting searches and picks its choice, and the choice is valued against the
//! opponent's real choice that turn (`search::value_pair`: simulated, then the evaluation). Moves are simultaneous,
//! so the opponent's real choice doesn't depend on ours: the mean value estimates how each setting's choices fare
//! against people, including where the human model is wrong in a way the search exploits (which games against the
//! model itself can't show).
//!
//!   offeval RECORDS.jsonl SIDES.txt SETTING... [--ms 100] [--k 16] [--threads 4] [--max N] [--judge J] [--seed N]
//!
//! The judge (`--judge`) values our choice against theirs: `eval` (default: one turn, then the evaluation), `deep`
//! (one turn, then a matrix game over the next turn's choices) or `play:SPEC` (one turn, then the game played to its
//! end by two `player::from_spec(SPEC)` players, won 1 or lost 0). The one-turn judges favour settings that search
//! one turn, as that is what they measure; `play:` is the fair judge for deeper search. Settings that pick the same
//! choice get the same judged value (one judgement per position and choice).
//!
//! With --looks FILE, also a JSON line per position: battle, the settings' judged values, and preview's turn-1 look at
//! it (`player::quick_value`, mean of 4) without and with the opponent's earlier openings (`human::OPENINGS`), and how
//! many of those games had these leads: whether the look knows what the leads were worth.
//!
//! Two settings don't search: `real` (what the side really played) and `any` (one of its choices at random for each
//! sample). With --save FILE, a JSON line per position: battle, side, turn and the settings' judged values. Held against
//! who won, they say what a point of the judge's is worth in real games. The line also has the settings' choices (`c`, places among the legal
//! ones), so that they can be judged again, by another judge or with more games, without searching: first `--judge none --save A`, then
//! the same records and sides with `c=0 c=1 ... --choices A --judge play:human --k 512 --save B`. Where all chose alike nothing is judged.
//!
//! `--unseen 1` also takes the turns on which the opponent was knocked out (or flinched) before it moved, which left no
//! record of its choice: about one in four. A draw of what it may have been stands for it (`HumanModel::probs_unseen`).
//! Without them, settings are only judged where the foe lived to move, which flatters hedging against Protect.
//! `--fill FILE` writes the records with each opponent's choice, the draws included, as `theirs` and stops: every later
//! run on that file, whatever its seed, judges the same choices.
//!
//! SIDES.txt: lines "BATTLE_ID SIDE" (SIDE 0 for p1): the sides to play (the opponent is the other side).
//! SETTING: colon-separated `hp=X` (human prior weight, default 0.9), `sh=X` (Protect shrink,
//! `human::STALL_SHRINK`), `sb=X` (our Protect bonus, `search::STALL_BONUS`), `t=N` (the lookahead tree's depth
//! in turns, 99 to the battle's end), `ms=N` (its own time), `d=X` (the share of time spent looking ahead), `tp=X` (the human policy's weight as the tree's prior), `hm=PATH` (its own human model), `pm=REPLY,PLAY@NET` (Salamence's network in what it expects of people, `salnet::Mix`), `w=PATH` (its own value network; the judge keeps `$VGC_EVAL_WEIGHTS`), `st=STYLE` (a play style's pick, `search::style`), `cl=NAME` (search what the player knew, not the truth: the record's `closed.NAME`, a closed-sheet state as the harness sends it, `closed.side` the player's side), `op=1` (with the opponent's earlier openings and later habits, the record's `oppOpenings` and `oppHabits` of side `oppOpeningsSide`), `who=1` (the human model told who the opponent was, `$VGC_WHO`: lines "BATTLE NAME"), `us=NAME` (and who we are). The first setting is the baseline; each
//! other is reported as its mean difference from it, position by position, with a 95% interval.
use std::io::BufRead;
use vgc::dex::dex;
use vgc::logmatch::match_act;
use vgc::position::{determinizations, from_json};
use vgc::rng::{Rng, Xoshiro};
use vgc::search::player::from_spec;
use vgc::search::{advance, search, search_multi, value_pair, value_pair_deep, SearchParams, STALL_BONUS, TREE_PRIOR};
use vgc::sim::Ctx;

use vgc::search::human::STALL_SHRINK;
use vgc::sim::choice::{Choice, SlotChoice};
use vgc::dex::Status;
use vgc::state::{Battle, Pos};

#[derive(Clone)]
struct Setting {
    name: String,
    hp: f32,
    sh: Option<f32>,
    sb: Option<f32>,
    /// no search: what was really played (`real`), or a choice at random for each sample (`any`)
    fixed: Option<bool>,
    /// tree depth below the root's pairs (`t=N`, 0 = the two-turn lookahead), time (`ms=N`, else --ms), deep share
    t: u8,
    ms: Option<u64>,
    deep: Option<f32>,
    /// the tree's prior weight (`tp=X`)
    tp: Option<f32>,
    /// the second look at their reply (`rp=PATH`, `search::reply`)
    rp: Option<&'static vgc::search::reply::Reply>,
    /// the first pass shared between the guesses (`fp=N`, `search::FIRST_PASS`)
    fp: Option<u8>,
    /// a second Protect in a row (`ag=N`, `search::AGAIN`)
    ag: Option<u8>,
    /// its own human model (`hm=PATH`)
    hm: Option<&'static vgc::search::human::HumanModel>,
    /// its own value network or evaluation (`w=PATH`; the judge keeps $VGC_EVAL_WEIGHTS)
    w: Option<&'static vgc::search::eval::Learned>,
    /// the move race (`mr=TURNS[/SHARE[/WEIGHT[/KEEP]]]`)
    mr: Option<vgc::search::MoveRace>,
    /// Salamence's network in what the search expects of people (`pm=REPLY,PLAY@FILE`, `salnet::Mix`)
    pm: Option<vgc::search::salnet::Mix>,
    /// a play style's pick from the search (`st=STYLE`; default the best, as greedy)
    st: Option<vgc::search::style::Style>,
    /// the opponent's earlier openings, where the record carries them (`op=1`)
    op: bool,
    /// the human model told who the opponent was (`$VGC_WHO`; `who=1`), and who we are (`us=NAME`)
    who: bool,
    /// the choice setting N made in an earlier run (`c=N`), from the file `--choices` names; nothing is searched
    chose: Option<usize>,
    us: Option<&'static str>,
    /// a referee between two earlier choices (`rf=A/B/GAMES`, columns of the `--choices` file): both played on the same games,
    /// from guesses at what is hidden (`cl=`, `nd=`) and replies drawn from the human model; the better one is chosen
    rf: Option<(usize, usize, u32)>,
    /// the same over every reasonable choice and the two earlier ones (`rr=ROUND`): GAMES games in all, the worse half dropped
    /// after each round of ROUND games a choice; the last ones share what is left
    rr: u32,
    /// search what the player knew instead of the truth: the record's `closed` state of this name (`cl=NAME`)
    cl: Option<String>,
    /// how many guesses at what is hidden, with `cl=` (`nd=N`, 4 as the ladder's player)
    nd: usize,
    /// another engine that speaks the protocol chooses, from the record's `closed` state (`mv=PATH[@K=V,...]` with its $SAL_SET)
    mv: Option<String>,
}

thread_local! { static MOVERS: std::cell::RefCell<std::collections::HashMap<String, (std::process::Child, std::io::BufReader<std::process::ChildStdout>)>> = Default::default(); }

/// The engine `mv`'s choice in the state, among `all`; None when it answers with none of them.
fn ask(mv: &str, state: &serde_json::Value, ms: u64, b: &Battle, s: usize, all: &[Choice]) -> Option<usize> {
    use std::io::Write;
    MOVERS.with(|m| {
        let mut m = m.borrow_mut();
        let (child, out) = m.entry(mv.to_string()).or_insert_with(|| {
            let (path, set) = mv.split_once('@').unwrap_or((mv, ""));
            let mut c = std::process::Command::new(path);
            c.env("SAL_SET", set.replace(',', ":")).stdin(std::process::Stdio::piped()).stdout(std::process::Stdio::piped());
            let mut c = c.spawn().expect("mv=PATH");
            let o = std::io::BufReader::new(c.stdout.take().unwrap());
            (c, o)
        });
        writeln!(child.stdin.as_mut().unwrap(), "position {state}\ngo movetime {ms} threads 1\nisready").unwrap();
        let (mut line, mut best) = (String::new(), None);
        while line.clear() == () && out.read_line(&mut line).unwrap() > 0 && line.trim() != "readyok" {
            if let Some(x) = line.strip_prefix("bestmove ") {
                best = all.iter().position(|c| b.choice_string(s, c) == x.trim());
                if best.is_none() {
                    eprintln!("mv=: no such choice here: {}", x.trim());
                }
            }
        }
        best
    })
}

fn parse(s: &str) -> Setting {
    let mut x = Setting { name: s.to_string(), hp: 0.9, pm: None, sh: None, sb: None, fixed: match s { "real" => Some(true), "any" => Some(false), _ => None }, t: 0, ms: None, deep: None, tp: None, rp: None, fp: None, ag: None, hm: None, w: None, mr: None, st: None, op: false, who: false, chose: None, us: None, rf: None, rr: 0, cl: None, nd: 4, mv: None };
    for p in s.split(':') {
        if let Some(v) = p.strip_prefix("mv=") {
            x.mv = Some(v.to_string());
        } else if let Some(v) = p.strip_prefix("hp=") {
            x.hp = v.parse().unwrap();
        } else if let Some(v) = p.strip_prefix("sh=") {
            x.sh = Some(v.parse().unwrap());
        } else if let Some(v) = p.strip_prefix("sb=") {
            x.sb = Some(v.parse().unwrap());
        } else if let Some(v) = p.strip_prefix("t=") {
            x.t = v.parse().unwrap();
        } else if let Some(v) = p.strip_prefix("ms=") {
            x.ms = Some(v.parse().unwrap());
        } else if let Some(v) = p.strip_prefix("hm=") {
            x.hm = Some(vgc::search::human::load_model(v).expect("human model file"));
        } else if let Some(v) = p.strip_prefix("mr=") {
            x.mr = Some(vgc::search::parse_move_race(v).expect("mr=TURNS[/SHARE[/WEIGHT[/KEEP]]]"));
        } else if let Some(v) = p.strip_prefix("pm=") {
            x.pm = Some(vgc::search::salnet::parse_mix(v).expect("pm=REPLY,PLAY[,PREVIEW]@FILE"));
        } else if p == "op=1" {
            x.op = true;
        } else if let Some(v) = p.strip_prefix("cl=") {
            x.cl = Some(v.to_string());
        } else if let Some(v) = p.strip_prefix("c=") {
            x.chose = Some(v.parse().unwrap());
            x.fixed = Some(true);
        } else if let Some(v) = p.strip_prefix("rf=") {
            let n: Vec<usize> = v.split('/').map(|x| x.parse().expect("rf=A/B/GAMES")).collect();
            x.rf = Some((n[0], n[1], n[2] as u32));
            x.fixed = Some(true);
        } else if let Some(v) = p.strip_prefix("rr=") {
            x.rr = v.parse().unwrap();
        } else if let Some(v) = p.strip_prefix("who=") {
            x.who = v == "1";
        } else if let Some(v) = p.strip_prefix("us=") {
            x.us = Some(Box::leak(v.to_string().into_boxed_str()));
        } else if let Some(v) = p.strip_prefix("nd=") {
            x.nd = v.parse().unwrap();
        } else if let Some(v) = p.strip_prefix("st=") {
            x.st = Some(vgc::search::style::Style::parse(v).expect("style"));
        } else if let Some(v) = p.strip_prefix("w=") {
            x.w = Some(vgc::search::eval::load_model(v).expect("evaluation file"));
        } else if let Some(v) = p.strip_prefix("rp=") {
            x.rp = Some(vgc::search::reply::load(v).expect("reply network"));
        } else if let Some(v) = p.strip_prefix("fp=") {
            x.fp = Some(v.parse().unwrap());
        } else if let Some(v) = p.strip_prefix("ag=") {
            x.ag = Some(v.parse().unwrap());
        } else if let Some(v) = p.strip_prefix("tp=") {
            x.tp = Some(v.parse().unwrap());
        } else if let Some(v) = p.strip_prefix("d=") {
            x.deep = Some(v.parse().unwrap());
        }
    }
    x
}

fn stall(b: &Battle, side: usize, k: usize, s: &SlotChoice) -> bool {
    match *s {
        SlotChoice::Move { slot, .. } if slot < 4 => {
            let mi = b.sides[side].active[k] as usize;
            mi < 6 && dex().mv(b.sides[side].mons[mi].moves[slot as usize]).stalling
        }
        _ => false,
    }
}

/// (our choice into a foe that stalled: count of single-target attacks, how many hit a stall), our stall slots.
fn reads(b: &Battle, side: usize, ours: &Choice, theirs: &Choice) -> (u32, u32, u32) {
    let (mut att, mut into, mut st) = (0, 0, 0);
    for k in 0..2 {
        if stall(b, side, k, &ours.slots[k]) {
            st += 1;
        }
        if let SlotChoice::Move { slot, target, .. } = ours.slots[k] {
            let mi = b.sides[side].active[k] as usize;
            if target > 0 && slot < 4 && mi < 6 && !dex().mv(b.sides[side].mons[mi].moves[slot as usize]).is_status() {
                att += 1;
                let fk = (target - 1) as usize;
                if stall(b, 1 - side, fk, &theirs.slots[fk]) {
                    into += 1;
                }
            }
        }
    }
    (att, into, st)
}

/// Our choice's value against theirs by the judge (see the header).
fn judge_pair(judge: &str, b: &Battle, side: usize, ours: Choice, theirs: Choice, k: u32, seed: u64) -> f32 {
    if judge == "eval" {
        return value_pair(b, side, ours, theirs, k, seed);
    }
    if judge == "deep" {
        return value_pair_deep(b, side, ours, theirs, k, seed);
    }
    if judge == "none" {
        return 0.5;
    }
    let spec = judge.strip_prefix("play:").expect("--judge eval, deep or play:SPEC");
    let mut rng = Xoshiro::new(seed);
    let ch = if side == 0 { [ours, theirs] } else { [theirs, ours] };
    let mut won = 0.0;
    for g in 0..k {
        let mut t = *b;
        let mut cx = Ctx::new(&mut rng);
        advance(&mut t, &mut cx, ch);
        let mut pa = from_spec(spec, seed ^ (g as u64 + 1) << 8);
        let mut pb = from_spec(spec, seed ^ (g as u64 + 1) << 8 ^ 0xABCDEF);
        let mut steps = 0;
        while !t.ended && steps < 200 {
            steps += 1;
            let c0 = pa.choose(&t, 0);
            let c1 = pb.choose(&t, 1);
            pa.observe(&t, 0, c1);
            pb.observe(&t, 1, c0);
            t.choose(&mut cx, [c0, c1]);
        }
        won += if t.ended {
            match t.winner {
                Some(w) if w as usize == side => 1.0,
                Some(_) => 0.0,
                None => 0.5,
            }
        } else {
            let v = vgc::search::eval::evaluate(&t);
            if side == 0 { v } else { 1.0 - v }
        };
    }
    won / k as f32
}

/// What each guess's opponent may choose, by the human model.
struct Replies(Vec<(Battle, Vec<Choice>, Vec<f32>)>);
impl Replies {
    fn new(boards: &[Battle], opp: usize) -> Replies {
        let hm = vgc::search::human::model().expect("a human model");
        Replies(boards.iter().map(|b| {
            let c = vgc::search::reduced_candidates(b, opp);
            let q = hm.joint_probs(b, opp, &c);
            (*b, c, q)
        }).collect())
    }
    /// Game `g`: the same board, reply and dice for every choice of ours.
    fn game(&self, g: u32, side: usize, ours: Choice, judge: &str, seed: u64) -> f32 {
        let s = seed ^ (g as u64 + 1) << 20;
        let (b, c, q) = &self.0[g as usize % self.0.len()];
        let mut x = Xoshiro::new(s ^ 0x4EF).random(1 << 20) as f32 / (1 << 20) as f32 * q.iter().sum::<f32>();
        let k = q.iter().position(|q| { x -= q; x < 0.0 }).unwrap_or(0);
        judge_pair(judge, b, side, ours, c[k], 1, s)
    }
}

/// The referee's view of two choices: how much better the first does than the second, after 32, 64, 128... games.
fn referee(rep: &Replies, side: usize, pair: [Choice; 2], games: u32, judge: &str, seed: u64) -> Vec<f32> {
    let (mut sum, mut out) = (0.0, vec![]);
    for g in 0..games {
        let v = pair.map(|c| rep.game(g, side, c, judge, seed));
        sum += v[0] - v[1];
        if (g + 1).is_power_of_two() && g >= 31 {
            out.push(sum / (g + 1) as f32);
        }
    }
    out
}

/// A race over `all`: rounds of `round` games a choice, the worse half dropped each time, `games` games in all.
fn race(rep: &Replies, side: usize, all: Vec<Choice>, games: u32, round: u32, judge: &str, seed: u64) -> Choice {
    let mut left: Vec<(Choice, f32)> = all.into_iter().map(|c| (c, 0.0)).collect();
    let (mut played, mut used) = (0, 0);
    while left.len() > 1 && used < games {
        let n = if left.len() == 2 { ((games - used) / 2).max(1) } else { round };
        for (c, sum) in &mut left {
            *sum += (played..played + n).map(|g| rep.game(g, side, *c, judge, seed)).sum::<f32>();
        }
        used += n * left.len() as u32;
        played += n;
        left.sort_by(|a, b| b.1.total_cmp(&a.1));
        left.truncate(left.len().div_ceil(2));
    }
    left[0].0
}

/// `$VGC_WHO` (lines "BATTLE NAME"): who the opponent was in each battle, for a human model that knows players by name.
fn who_file() -> std::collections::HashMap<String, String> {
    let Ok(f) = std::env::var("VGC_WHO") else { return Default::default() };
    std::fs::read_to_string(f).expect("$VGC_WHO").lines().filter_map(|l| l.split_once(' ').map(|(a, b)| (a.to_string(), b.trim().to_string()))).collect()
}

/// `--replies 1 --save FILE`: what the search saw of each of their actions after its first pass (`search::reply`), and
/// which one they took: training data for `tools/train/fit_reply.py`. Per decision, FILE gets the row count, the
/// taken row (u32 each) and the rows (f32); FILE.g a line "BATTLE SIDE TURN" for each.
#[allow(clippy::type_complexity)]
fn write_replies(pos: &[(Battle, usize, Choice, Option<(usize, vgc::search::human::Openings)>, Option<(usize, vgc::search::human::Habits)>, serde_json::Value)], names: &[String], threads: usize, st: &Setting, file: &str) {
    use std::io::Write;
    use vgc::search::reply::TAP;
    let next = std::sync::atomic::AtomicUsize::new(0);
    let out = std::sync::Mutex::new((std::io::BufWriter::new(std::fs::File::create(file).unwrap()), std::io::BufWriter::new(std::fs::File::create(format!("{file}.g")).unwrap()), 0u32, 0u32));
    std::thread::scope(|sc| {
        for _ in 0..threads {
            sc.spawn(|| loop {
                let i = next.fetch_add(1, std::sync::atomic::Ordering::Relaxed);
                let Some((b, s, theirs, op, hb, closed)) = pos.get(i) else { return };
                vgc::search::AGAIN.with(|c| c.set(st.ag));
                vgc::search::FIRST_PASS.with(|c| c.set(st.fp));
                vgc::search::human::MODEL_OVERRIDE.with(|c| c.set(st.hm));
                vgc::search::eval::MODEL.with(|c| c.set(st.w));
                vgc::search::human::OPENINGS.with(|c| *c.borrow_mut() = op.clone().filter(|_| st.op));
                vgc::search::human::HABITS.with(|c| *c.borrow_mut() = hb.clone().filter(|_| st.op));
                vgc::search::human::set_who(1 - *s, closed["who"].as_str().filter(|_| st.who));
                vgc::search::human::set_who(*s, st.us);
                TAP.with(|t| *t.borrow_mut() = Some(vec![]));
                let p = SearchParams { time_ms: 1, threads: 1, seed: i as u64, human: 0.9, deep: 0.0, ..Default::default() };
                let r = match &st.cl {
                    Some(name) => search_multi(&determinizations(&closed[name], 1, i as u64).unwrap().into_iter().map(|q| q.battle).collect::<Vec<_>>(), *s, &p),
                    None => search(b, *s, &p),
                };
                let f = TAP.with(|t| t.borrow_mut().take()).unwrap();
                let mega = |c: &Choice| c.slots.map(|x| match x { SlotChoice::Move { slot, target, .. } => SlotChoice::Move { slot, target, mega: false }, x => x });
                let at = r.opp_choices.iter().position(|c| c == theirs).or_else(|| r.opp_choices.iter().position(|c| mega(c) == mega(theirs)));
                let mut o = out.lock().unwrap();
                let Some(at) = at.filter(|_| f.len() == r.opp_choices.len()) else {
                    o.3 += 1;
                    continue;
                };
                o.2 += 1;
                o.0.write_all(&(f.len() as u32).to_le_bytes()).unwrap();
                o.0.write_all(&(at as u32).to_le_bytes()).unwrap();
                for x in f.iter().flatten() {
                    o.0.write_all(&x.to_le_bytes()).unwrap();
                }
                writeln!(o.1, "{} {} {}", names[i], s, b.turn).unwrap();
            });
        }
    });
    let o = out.lock().unwrap();
    eprintln!("{} decisions, {} without the action they took among those searched", o.2, o.3);
}

fn main() {
    let mut a: Vec<String> = std::env::args().skip(1).collect();
    let looks = a.iter().position(|x| x == "--looks").map(|i| {
        let f = a[i + 1].clone();
        a.drain(i..i + 2);
        f
    });
    let save = a.iter().position(|x| x == "--save").map(|i| {
        let f = a[i + 1].clone();
        a.drain(i..i + 2);
        f
    });
    let fill = a.iter().position(|x| x == "--fill").map(|i| a.drain(i..i + 2).nth(1).unwrap());
    let choices = a.iter().position(|x| x == "--choices").map(|i| {
        let f = a[i + 1].clone();
        a.drain(i..i + 2);
        f
    });
    let mut opt = |name: &str, def: u64| -> u64 {
        if let Some(i) = a.iter().position(|x| x == name) {
            let v = a[i + 1].parse().unwrap();
            a.drain(i..i + 2);
            v
        } else {
            def
        }
    };
    let ms = opt("--ms", 100);
    let replies = opt("--replies", 0) == 1;
    let unseen = opt("--unseen", 0) == 1;
    let k = opt("--k", 16) as u32;
    let threads = opt("--threads", 4) as usize;
    let seed0 = opt("--seed", 0);
    let max = opt("--max", u64::MAX) as usize;
    let judge = if let Some(i) = a.iter().position(|x| x == "--judge") {
        let j = a[i + 1].clone();
        a.drain(i..i + 2);
        j
    } else {
        "eval".to_string()
    };
    let sides: std::collections::HashSet<(String, usize)> = std::fs::read_to_string(&a[1])
        .unwrap()
        .lines()
        .filter_map(|l| {
            let mut it = l.split_whitespace();
            Some((it.next()?.to_string(), it.next()?.parse().ok()?))
        })
        .collect();
    let settings: Vec<Setting> = a[2..].iter().map(|s| parse(s)).collect();
    // the positions: (battle, our side, the opponent's real choice)
    let mut pos: Vec<(Battle, usize, Choice, Option<(usize, vgc::search::human::Openings)>, Option<(usize, vgc::search::human::Habits)>, serde_json::Value, Option<Choice>)> = vec![];
    let mut names: Vec<String> = vec![];
    let need_real = settings.iter().any(|x| x.fixed == Some(true) && x.chose.is_none() && x.rf.is_none());
    let who = who_file();
    let mut filled = fill.map(|f| std::io::BufWriter::new(std::fs::File::create(f).unwrap()));
    let lost = unseen.then(|| vgc::search::human::load_model(&format!("{}+unseen", std::env::var("VGC_HUMAN").expect("--unseen 1 needs $VGC_HUMAN").trim_end_matches("+unseen"))).expect("$VGC_HUMAN"));
    for line in std::io::BufReader::new(std::fs::File::open(&a[0]).unwrap()).lines() {
        let Ok(v) = serde_json::from_str::<serde_json::Value>(&line.unwrap()) else { continue };
        let g = v["g"].as_str().unwrap_or("").to_string();
        let Ok(p) = from_json(&v["state"]) else { continue };
        let b = p.battle;
        if b.ended {
            continue;
        }
        let hb = v["oppOpeningsSide"].as_u64().map(|s| s as usize).zip(v.get("oppHabits").map(|h| vgc::search::human::Habits::from_json(h, b.turn)));
        let op = v["oppOpeningsSide"].as_u64().map(|s| s as usize).zip(v.get("oppOpenings").map(vgc::search::human::Openings::from_json));
        for s in 0..2usize {
            if !sides.contains(&(g.clone(), s)) || b.legal_choices(s, false).len() < 2 {
                continue;
            }
            let o = 1 - s;
            // what a side really chose, where the record tells
            let played = |o: usize| -> Option<Choice> {
                let mut slots = [SlotChoice::Pass; 2];
                for kk in 0..2 {
                    let opts = b.slot_options(o, kk, false);
                    if opts.is_empty() {
                        continue;
                    }
                    slots[kk] = opts[0];
                    if opts.len() >= 2 && b.is_active_alive(Pos::new(o, kk)) {
                        let act = &v["acts"][o][kk];
                        slots[kk] = opts[match lost {
                            // knocked out or flinched before it moved: a draw of what it may have been
                            Some(hm) if act.is_null() && !matches!(b.m(Pos::new(o, kk)).status, Status::Slp | Status::Frz) => {
                                let q = hm.probs_unseen(&b, Pos::new(o, kk), &opts);
                                let mut x = vgc::rng::Xoshiro::new(seed0 ^ (pos.len() as u64 * 8 + (o * 2 + kk) as u64).wrapping_mul(0x9E37_79B9_7F4A_7C15)).random(1 << 20) as f32 / (1 << 20) as f32;
                                q.iter().position(|q| { x -= q; x < 0.0 }).unwrap_or(0)
                            }
                            _ => match_act(&b, o, kk, &opts, act).ok()?,
                        }];
                    }
                }
                b.legal_choices(o, false).iter().find(|c| c.slots == slots).copied()
            };
            // drawn and written down by an earlier `--fill`, or what it really chose
            let theirs = match v["theirs"].as_str() {
                Some(t) => b.legal_choices(o, false).iter().find(|c| b.choice_string(o, c) == t).copied(),
                None => played(o),
            };
            let Some(theirs) = theirs else { continue };
            let real = played(s);
            if need_real && real.is_none() {
                continue;
            }
            let mut closed = v.get("closed").cloned().unwrap_or(serde_json::Value::Null);
            if !closed.is_null() && closed["side"].as_u64() != Some(s as u64) {
                continue;
            }
            if let Some(n) = who.get(&g) {
                closed["who"] = n.clone().into();
            }
            if let Some(w) = &mut filled {
                use std::io::Write;
                let mut v = v.clone();
                v["theirs"] = b.choice_string(o, &theirs).into();
                writeln!(w, "{v}").unwrap();
            }
            pos.push((b, s, theirs, op.clone(), hb.clone(), closed, real));
            names.push(g.clone());
        }
    }
    if filled.is_some() {
        return println!("{} positions written", pos.len());
    }
    pos.truncate(max);
    // `--choices FILE`: what an earlier run's settings chose, line for line
    let chosen: Option<Vec<Vec<usize>>> = choices.map(|f| {
        let rows: Vec<serde_json::Value> = std::fs::read_to_string(f).unwrap().lines().map(|l| serde_json::from_str(l).unwrap()).collect();
        assert!(rows.len() == pos.len() && rows.iter().zip(&names).zip(&pos).all(|((r, g), p)| r["g"] == g.as_str() && r["turn"].as_u64() == Some(p.0.turn as u64)), "--choices: another set of positions");
        rows.iter().map(|r| r["c"].as_array().unwrap().iter().map(|x| x.as_u64().unwrap() as usize).collect()).collect()
    });
    eprintln!("{} positions, {} settings, {ms} ms, {k} samples, judge {judge}", pos.len(), settings.len());
    // $MISSING: only which real replies aren't among the actions searched, and why
    if std::env::var_os("MISSING").is_some() {
        let mega = |c: &Choice| c.slots.map(|x| match x { SlotChoice::Move { slot, target, .. } => SlotChoice::Move { slot, target, mega: false }, x => x });
        let mut n = 0;
        for (i, p) in pos.iter().enumerate() {
            let c = vgc::search::candidates(&p.0, 1 - p.1);
            if c.iter().any(|c| mega(c) == mega(&p.2)) { continue }
            n += 1;
            let o = 1 - p.1;
            let mut why = String::new();
            for k in 0..2 {
                if c.iter().any(|c| mega(c)[k] == mega(&p.2)[k]) { continue }
                let SlotChoice::Move { slot, target, .. } = p.2.slots[k] else { why += "switch "; continue };
                let m = p.0.m(Pos::new(o, k));
                why += &format!("{}>{}{} ", dex().mv(m.moves[slot as usize]).name, target, if vgc::search::slot_useless(&p.0, Pos::new(o, k), &p.2.slots[k]) { " useless" } else { "" });
            }
            println!("{} t{} {} | {}", names[i], p.0.turn, p.0.choice_string(o, &p.2), why);
        }
        println!("missing {n} of {}", pos.len());
        return;
    }
    if replies {
        return write_replies(&pos.iter().map(|p| (p.0, p.1, p.2, p.3.clone(), p.4.clone(), p.5.clone())).collect::<Vec<_>>(), &names, threads, &settings[0], save.as_ref().expect("--save FILE"));
    }
    // how the referee (`rf=`) plays its games on
    let ref_judge = std::env::var("REF_JUDGE").unwrap_or("play:human".into());
    // per position, per setting: (value, attacks, into a stall, our stalls)
    let chunk = pos.len().div_ceil(threads.max(1)).max(1);
    let res: Vec<Vec<(f32, u32, u32, u32, usize, Vec<f32>)>> = std::thread::scope(|sc| {
        let hs: Vec<_> = pos
            .chunks(chunk)
            .enumerate()
            .map(|(ti, part)| {
                let settings = &settings;
                let (judge, chosen, ref_judge) = (&judge, &chosen, &ref_judge);
                sc.spawn(move || {
                    part.iter()
                        .enumerate()
                        .map(|(i, (b, s, theirs, op, hb, closed, real))| {
                            let seed = ((ti * 1_000_003 + i) as u64).wrapping_mul(0x9E37_79B9_7F4A_7C15) ^ seed0 << 40;
                            let mut judged: Vec<(Choice, f32)> = vec![];
                            // an earlier run's choices: where they all agree there is nothing to judge
                            let before = chosen.as_ref().map(|c| &c[ti * chunk + i]);
                            if before.is_some_and(|c| settings.iter().all(|st| st.chose.or(st.rf.map(|r| r.0)).is_some_and(|j| c[j] == c[settings[0].chose.or(settings[0].rf.map(|r| r.0)).unwrap()]) && st.rr == 0 && st.rf.is_none_or(|r| c[r.0] == c[r.1]))) {
                                return settings.iter().map(|st| (0.5, 0, 0, 0, before.unwrap()[st.chose.or(st.rf.map(|r| r.0)).unwrap()], vec![])).collect();
                            }
                            settings
                                .iter()
                                .map(|st| {
                                    if st.fixed == Some(false) {
                                        let all = b.legal_choices(*s, false);
                                        let mut r = vgc::rng::Xoshiro::new(seed ^ 0xA11);
                                        let v = (0..k as u64).map(|g| judge_pair(&judge, b, *s, all[r.random(all.len() as u32) as usize], *theirs, 1, seed ^ 0xABCD ^ (g + 1) << 24)).sum::<f32>() / k as f32;
                                        return (v, 0, 0, 0, 0, vec![]);
                                    }
                                    STALL_SHRINK.with(|c| c.set(st.sh));
                                    STALL_BONUS.with(|c| c.set(st.sb));
                                    TREE_PRIOR.with(|c| c.set(st.tp));
                                    vgc::search::reply::MODEL.with(|c| c.set(st.rp));
                                    vgc::search::AGAIN.with(|c| c.set(st.ag));
                                    vgc::search::FIRST_PASS.with(|c| c.set(st.fp));
                                    vgc::search::human::MODEL_OVERRIDE.with(|c| c.set(st.hm));
                                    vgc::search::eval::MODEL.with(|c| c.set(st.w));
                                    vgc::search::MOVE_RACE.with(|c| c.set(st.mr));
                                    vgc::search::salnet::MIX.with(|c| c.set(st.pm));
                                    let mut p = SearchParams { time_ms: st.ms.unwrap_or(ms), threads: 1, seed, human: st.hp, tree_depth: st.t, ..Default::default() };
                                    if let Some(d) = st.deep {
                                        p.deep = d;
                                    }
                                    vgc::search::human::OPENINGS.with(|c| *c.borrow_mut() = op.clone().filter(|_| st.op));
                                    vgc::search::human::HABITS.with(|c| *c.borrow_mut() = hb.clone().filter(|_| st.op));
                                    vgc::search::human::set_who(1 - *s, closed["who"].as_str().filter(|_| st.who));
                                    vgc::search::human::set_who(*s, st.us);
                                    let other = st.mv.as_ref().map(|mv| {
                                        let all = b.legal_choices(*s, false);
                                        all[ask(mv, &closed[st.cl.as_deref().unwrap_or("now")], st.ms.unwrap_or(ms), b, *s, &all).unwrap_or(0)]
                                    });
                                    let r = if st.fixed == Some(true) || other.is_some() { None } else { Some(match &st.cl {
                                        // guesses at what was hidden, as the ladder's player searches
                                        Some(name) => {
                                            let boards: Vec<Battle> = determinizations(&closed[name], st.nd, seed).unwrap().into_iter().map(|q| q.battle).collect();
                                            search_multi(&boards, *s, &p)
                                        }
                                        None => search(b, *s, &p),
                                    }) };
                                    let seen = st.rf.map(|(x, y, games)| {
                                        let all = b.legal_choices(*s, false);
                                        let pair = [x, y].map(|j| all[before.expect("rf= needs --choices")[j]]);
                                        if pair[0] == pair[1] && st.rr == 0 {
                                            return (pair[0], vec![]);
                                        }
                                        let boards: Vec<Battle> = determinizations(&closed[st.cl.as_deref().unwrap_or("now")], st.nd, seed).unwrap().into_iter().map(|q| q.battle).collect();
                                        let rep = Replies::new(&boards, 1 - *s);
                                        if st.rr > 0 {
                                            let mut all = vgc::search::reduced_candidates(b, *s);
                                            for c in pair {
                                                if !all.iter().any(|x| x.slots == c.slots) {
                                                    all.push(c);
                                                }
                                            }
                                            return (race(&rep, *s, all, games, st.rr, &ref_judge, seed), vec![]);
                                        }
                                        let d = referee(&rep, *s, pair, games, &ref_judge, seed);
                                        (pair[(*d.last().unwrap() < 0.0) as usize], d)
                                    });
                                    vgc::search::human::HABITS.with(|c| *c.borrow_mut() = None);
                                    vgc::search::human::put_who([None, None]);
                                    vgc::search::human::OPENINGS.with(|c| *c.borrow_mut() = None);
                                    STALL_SHRINK.with(|c| c.set(None));
                                    STALL_BONUS.with(|c| c.set(None));
                                    TREE_PRIOR.with(|c| c.set(None));
                                    vgc::search::reply::MODEL.with(|c| c.set(None));
                                    vgc::search::AGAIN.with(|c| c.set(None));
                                    vgc::search::FIRST_PASS.with(|c| c.set(None));
                                    vgc::search::MOVE_RACE.with(|c| c.set(None));
                                    vgc::search::salnet::MIX.with(|c| c.set(None));
                                    vgc::search::human::MODEL_OVERRIDE.with(|c| c.set(None));
                                    vgc::search::eval::MODEL.with(|c| c.set(None));
                                    let ours = match (&r, st.st) {
                                        (None, _) if other.is_some() => other.unwrap(),
                                        (None, _) if seen.is_some() => seen.as_ref().unwrap().0,
                                        (None, _) if st.chose.is_some() => b.legal_choices(*s, false)[before.unwrap()[st.chose.unwrap()]],
                                        (None, _) => real.unwrap(),
                                        (Some(r), Some(style)) => vgc::search::style::pick(style, b, *s, r, &mut vgc::rng::Xoshiro::new(seed ^ 0x5717)),
                                        (Some(r), None) => r.best(),
                                    };
                                    let v = if let Some(&(_, v)) = judged.iter().find(|x| x.0 == ours) {
                                        v
                                    } else {
                                        let v = judge_pair(&judge, b, *s, ours, *theirs, k, seed ^ 0xABCD);
                                        judged.push((ours, v));
                                        v
                                    };
                                    let (att, into, sl) = reads(b, *s, &ours, theirs);
                                    (v, att, into, sl, b.legal_choices(*s, false).iter().position(|c| c.slots == ours.slots).unwrap_or(0), seen.map_or(vec![], |x| x.1))
                                })
                                .collect::<Vec<_>>()
                        })
                        .collect::<Vec<_>>()
                })
            })
            .collect();
        hs.into_iter().flat_map(|h| h.join().unwrap()).collect()
    });
    if let Some(f) = &save {
        use std::io::Write;
        let mut out = std::io::BufWriter::new(std::fs::File::create(f).unwrap());
        for (i, (p, r)) in pos.iter().zip(&res).enumerate() {
            let v: Vec<f32> = r.iter().map(|x| x.0).collect();
            let c: Vec<usize> = r.iter().map(|x| x.4).collect();
            writeln!(out, "{}", serde_json::json!({"g": names[i], "side": p.1, "turn": p.0.turn, "v": v, "c": c, "d": r.iter().map(|x| &x.5).collect::<Vec<_>>()})).unwrap();
        }
    }
    if let Some(f) = &looks {
        use std::io::Write;
        use vgc::search::player::quick_value_with;
        let mut out = std::io::BufWriter::new(std::fs::File::create(f).unwrap());
        for (i, ((b, s, _, op, _, _, _), r)) in pos.iter().zip(&res).enumerate() {
            let o = 1 - *s;
            let seen = op.as_ref().map_or(0, |x| x.1.seen(b, o));
            vgc::search::human::OPENINGS.with(|c| *c.borrow_mut() = op.clone());
            let q = vgc::search::human::model().unwrap().joint_probs(b, o, &vgc::search::reduced_candidates(b, o));
            vgc::search::human::OPENINGS.with(|c| *c.borrow_mut() = None);
            let w = 0.9 * seen as f32 / (seen as f32 + 1.0);
            let look = |h: Option<(f32, &[f32])>| (0..4u64).map(|k| quick_value_with(b, *s, 1, &mut Xoshiro::new((i as u64) << 8 | k), h)).sum::<f32>() / 4.0;
            let v: Vec<f32> = r.iter().map(|x| x.0).collect();
            let row = serde_json::json!({"g": names[i], "v": v, "seen": seen, "eq": look(None), "habit": look(Some((w, &q)))});
            writeln!(out, "{row}").unwrap();
        }
    }
    let n = res.len() as f64;
    for (j, st) in settings.iter().enumerate() {
        let mean = res.iter().map(|r| r[j].0 as f64).sum::<f64>() / n;
        let att: u32 = res.iter().map(|r| r[j].1).sum();
        let into: u32 = res.iter().map(|r| r[j].2).sum();
        let sl: u32 = res.iter().map(|r| r[j].3).sum();
        let mut line = format!(
            "{:<28} value {:.4}  attacks into a Protect {}/{} = {:.1}%  our Protects {:.1}% of slots",
            st.name,
            mean,
            into,
            att,
            100.0 * into as f64 / att.max(1) as f64,
            100.0 * sl as f64 / (2.0 * n)
        );
        if j > 0 {
            let d: Vec<f64> = res.iter().map(|r| (r[j].0 - r[0].0) as f64).collect();
            let m = d.iter().sum::<f64>() / n;
            let sd = (d.iter().map(|x| (x - m) * (x - m)).sum::<f64>() / (n - 1.0).max(1.0)).sqrt();
            let h = 1.96 * sd / n.sqrt();
            line += &format!("  vs first {:+.4} [{:+.4}, {:+.4}]", m, m - h, m + h);
        }
        println!("{line}");
    }
}
