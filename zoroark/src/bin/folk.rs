//! `folk GAMES.jsonl OUT NET THREADS [FIRST]`: every choice between turns in these replays (from line FIRST on) as `folk::Seen` records. A game's number is a hash of its id; the trainer holds
//! out games by it. Writes game by game, so records of one game stand together.
use pikapro::*;
use singles::{feat::*, folk::*, guess::*, net::*, world::*, *};
use std::io::{BufRead, Write};
use std::sync::{Mutex, atomic::{AtomicUsize, Ordering::Relaxed}};

fn main() {
    let a: Vec<String> = std::env::args().collect(); let threads: usize = a[4].parse().unwrap(); let first: usize = a.get(5).map_or(0, |x| x.parse().unwrap());
    let net = Net::read(&a[3]).unwrap(); pool();
    let lines = Mutex::new(std::io::BufReader::new(std::fs::File::open(&a[1]).unwrap()).lines().skip(first));
    let out = Mutex::new(std::io::BufWriter::new(std::fs::File::create(&a[2]).unwrap()));
    let n: [AtomicUsize; 6] = Default::default(); std::panic::set_hook(Box::new(|_| {}));
    std::thread::scope(|sc| for _ in 0..threads { sc.spawn(|| {
        let base = battle(1, 2, 3); let f = Format::gen9_random_battle();
        loop {
            let Some(Ok(l)) = lines.lock().unwrap().next() else { break };
            let Ok(j) = serde_json::from_str::<serde_json::Value>(&l) else { continue };
            let h = j["id"].as_str().unwrap_or("").bytes().fold(7u64, |h, b| mix(h ^ b as u64));
            match std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| one(j["log"].as_str().unwrap_or(""), &f, &base, &net, h, &n))) {
                Ok(Some(b)) => { out.lock().unwrap().write_all(&b).unwrap(); n[0].fetch_add(1, Relaxed); }
                _ => { n[1].fetch_add(1, Relaxed); }
            }
        }
    }); });
    let n = n.map(|x| x.into_inner());
    println!("{} games, {} left out; choices: {} shown, {} known to be a move, {} not shown, {} not on offer in the rebuilt battle; {} bytes each", n[0], n[1], n[2], n[3], n[4], n[5], std::mem::size_of::<Seen>());
}

fn one(log: &str, f: &Format, base: &Battle, net: &Net, h: u64, n: &[AtomicUsize; 6]) -> Option<Vec<u8>> {
    let g = watch(log, f)?; let mut r = BattleRng::new(Seed::fast(h)); let sets = SideId::BOTH.map(|s| Guess::of(&g.end, s).draw(&g.end, &mut r)); let mut buf = vec![];
    for at in 0..g.turns.len() { for s in SideId::BOTH {
        let t = &g.turns[at]; let i = s.index();
        let Some((mut o, b)) = seen(&g.turns[..=at], s, &sets[i], base, net, mix(h ^ (at as u64) << 8 ^ i as u64)) else { continue };
        match chosen(&t.did[i], &b.state().side(s).team) {
            Some(c) => match o.kind.iter().position(|x| *x == c) { Some(j) => { o.label = 1 << j; n[2].fetch_add(1, Relaxed); } None => { n[5].fetch_add(1, Relaxed); continue } },
            None if t.stayed[i] => { for j in 0..CHOICES { if o.kind[j] < 2000 { o.label |= 1 << j } } n[3].fetch_add(1, Relaxed); if o.label == 0 { continue } }
            None => { n[4].fetch_add(1, Relaxed); continue }
        }
        o.rating = [g.rating[i], g.rating[1 - i]]; o.won = (g.winner == s) as u8 as f32; o.game = h as u32; o.bot = g.bot[i] as u8 | (g.bot[1 - i] as u8) << 1;
        buf.extend_from_slice(unsafe { std::slice::from_raw_parts(&o as *const Seen as *const u8, std::mem::size_of::<Seen>()) });
    } }
    Some(buf)
}
