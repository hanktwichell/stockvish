//! Every bring and lead of one team against a set of lists: `leadtest TEAM LISTS OUT.tsv [rounds=1] [threads=4]
//! [player=..] [opp=player] [seed=1] [only=i-j-k-l,...,auto]` (auto: `player`'s own preview). Our side plays each of the 90 picks (leads, back) once per list and round,
//! the lists choose their own preview; `player` plays our side and `opp` theirs. One line per game; games in OUT are not repeated.
use std::collections::{HashMap, HashSet};
use std::io::Write;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::Mutex;
use vgc::dex::dex;
use vgc::rng::Xoshiro;
use vgc::search::player::from_spec;
use vgc::search::preview::preview_options;
use vgc::sim::Ctx;
use vgc::state::*;
use vgc::team::parse_team_file;

fn main() {
    let args: Vec<String> = std::env::args().collect();
    let kv: HashMap<String, String> =
        args[4..].iter().filter_map(|a| a.split_once('=').map(|(k, v)| (k.to_string(), v.to_string()))).collect();
    let get = |k: &str, d: &str| kv.get(k).cloned().unwrap_or_else(|| d.to_string());
    let rounds: usize = get("rounds", "1").parse().unwrap();
    let threads: usize = get("threads", "4").parse().unwrap();
    let seed: u64 = get("seed", "1").parse().unwrap();
    let player = get("player", "quick");
    let opp = get("opp", &player);
    let only: HashSet<String> = get("only", "").split(',').filter(|x| !x.is_empty()).map(String::from).collect();
    let ours = &parse_team_file(&std::fs::read_to_string(&args[1]).unwrap()).unwrap()[0].1;
    let lists = parse_team_file(&std::fs::read_to_string(&args[2]).unwrap()).unwrap();
    let opts = preview_options(6);
    let key = |i: usize| opts[i].0.iter().map(|x| x.to_string()).collect::<Vec<_>>().join("-");
    let done: HashSet<String> = std::fs::read_to_string(&args[3]).unwrap_or_default().lines()
        .map(|l| l.split('\t').take(3).collect::<Vec<_>>().join("\t")).collect();
    let mut jobs = vec![];
    for r in 0..rounds {
        // spread over picks and lists, so that a stopped run is still balanced
        for d in 0..opts.len() {
            for l in 0..lists.len() {
                let o = (d + l * 37) % opts.len();
                let id = format!("{r}\t{}\t{}", lists[l].0, key(o));
                if (only.is_empty() || only.contains(&key(o))) && !done.contains(&id) { jobs.push((r, l, Some(o), id)); }
            }
        }
        for l in 0..lists.len() {
            let id = format!("{r}\t{}\tauto", lists[l].0);
            if only.contains("auto") && !done.contains(&id) { jobs.push((r, l, None, id)); }
        }
    }
    eprintln!("{} options, {} lists, {} games to play", opts.len(), lists.len(), jobs.len());
    let out = Mutex::new(std::fs::OpenOptions::new().create(true).append(true).open(&args[3]).unwrap());
    let next = AtomicUsize::new(0);
    let nm = |t: &[vgc::team::PokemonSet], i: u8| dex().sp(t[i as usize].species).name.clone();
    std::thread::scope(|s| {
        for _ in 0..threads {
            s.spawn(|| loop {
                let j = next.fetch_add(1, Ordering::SeqCst);
                if j >= jobs.len() { break; }
                let (r, l, o, id) = &jobs[j];
                let theirs = &lists[*l].1;
                // the same opponent preview and dice for every pick of a list and round
                let sd = seed.wrapping_mul(0x9E3779B97F4A7C15) ^ ((*r as u64) << 32) ^ (*l as u64);
                let mut b = Battle::new([ours.as_slice(), theirs.as_slice()]);
                let mut rng = Xoshiro::new(sd);
                let (mut pa, mut pb) = (from_spec(&player, sd ^ 0x55), from_spec(&opp, sd ^ 0xAA));
                let theirs_pick = pb.team_preview(&b, 1);
                let _ = rng.next_u64();
                let ours_pick = match o { Some(o) => opts[*o], None => pa.team_preview(&b, 0) };
                let mut cx = Ctx::new(&mut rng);
                b.team_preview(&mut cx, [ours_pick, theirs_pick]);
                let mut steps = 0;
                while !b.ended && steps < 300 {
                    steps += 1;
                    let c = [pa.choose(&b, 0), pb.choose(&b, 1)];
                    b.choose(&mut cx, c);
                }
                let v = match b.winner { Some(0) => 1.0, Some(_) => 0.0, None => 0.5 };
                let n = |t: &[vgc::team::PokemonSet], c: &[u8]| c.iter().map(|&i| nm(t, i)).collect::<Vec<_>>().join("/");
                let line = format!("{id}\t{v}\t{}\t{}\n", n(ours, &ours_pick.0[..4]), n(theirs, &theirs_pick.0[..4]));
                out.lock().unwrap().write_all(line.as_bytes()).unwrap();
            });
        }
    });
}
