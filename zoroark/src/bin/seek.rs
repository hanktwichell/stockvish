//! `seek SECONDS THREADS SEED EACH TIMES PLAY`: why do games played on from a rebuilt position end otherwise than from the true one? At one choice in EACH, TIMES games each from: the true game, twice, and the game
//! rebuilt with the true sets, twice. What both pairs differ by beyond luck is rebuilding's fault (`train/seek.py`). A line: game, turn, side, wins of each, then the true and the rebuilt position in short.
use pikapro::*;
use pikapro_data::Stat;
use singles::{game::*, played::*, player::*, *};
use std::sync::{atomic::{AtomicU64, Ordering::Relaxed}, Mutex};
fn short(b: &Battle) -> String { let mut o = String::new(); let f = b.format(); for s in SideId::BOTH { for p in b.state().side(s).team.iter() { o += &format!("{}:{}/{} ", f.dex.species(p.species).name, p.hp, p.stats[Stat::Hp]) } o += "| " } o }
fn main() {
    let a: Vec<String> = std::env::args().collect(); let n = |i: usize| a[i].parse::<u64>().unwrap(); let (most, th, seed, each, times) = (n(1), n(2), n(3), n(4), n(5)); let play = Player::new(&a[6]);
    guess::pool(); let t0 = std::time::Instant::now(); let next = AtomicU64::new(0); let out = Mutex::new(());
    std::thread::scope(|sc| for _ in 0..th { sc.spawn(|| { let base = battle(1, 2, 3); while t0.elapsed().as_secs() < most {
        let g = next.fetch_add(1, Relaxed); let z = mix(seed ^ g << 16); let mut x = Game::new(mix(z), mix(z + 1), z + 2); if x.sets.iter().any(|s| hides(s)) { continue } let mut turn = 0u64;
        while !x.b.is_over() { turn += 1;
            for me in SideId::BOTH { let y = mix(z ^ turn << 8 ^ me.index() as u64); if !x.asked(me) || !x.asked(me.foe()) || !matches!(x.known[me.index()].own.request, pikapro_view::OwnRequest::Move) || mix(y ^ 0x5a) % each != 0 || t0.elapsed().as_secs() >= most { continue }
                let mut won = [0f32; 4]; let mut last = String::new();
                for t in 0..times { for v in 0..4 { let luck = mix(y ^ (t + 1) << 32 ^ (v as u64 + 1) << 24 ^ 0x99); let mut w = match v { 0 | 1 => x.clone(), _ => rebuilt(&x, me, &x.truth(me), &base, luck) }; last = short(&w.b); w.b = w.b.fork(Seed::fast(mix(luck ^ 9))); won[v] += end(&play, w, me, &base, mix(luck ^ 11)) } }
                let _o = out.lock().unwrap(); println!("{g} {turn} {} {} {} {} {} # {} # {last}", me.index(), won[0], won[1], won[2], won[3], short(&x.b));
            }
            let c = SideId::BOTH.map(|s| x.asked(s).then(|| play.choose(&x.known[s.index()], &|| x.truth(s), &x.b, &base, mix(z ^ turn << 8 ^ (s.index() as u64) << 4)))); x.play(c);
        }
    } }); });
}
