//! How good are choices against what people really answered, with a model of people (`train/folk.py`) in the search? Two steps, the model being asked in between:
//! `against ask GAMES.jsonl OUT.folk NET SEED LOW PER THREADS`: for PER choices of each replay the model has not learned from (number % 20 is 0; every game with `ALL=1`, for a file it never saw), rated LOW and above: how things looked to the other person, for each of 32 guesses at its hand.
//! `against play GAMES.jsonl SHARES.f32 NET SEED LOW PER THREADS SECONDS SPEC..`: SHARES: 13 figures for each of those records (`folk.py --ask`). Prints lines as `replies` does (see there). In a SPEC `habit=H:folk=1` makes H of the lines draw the foe's answer from the model.
use pikapro::*;
use pikapro_teams::random_battle::RandomSet;
use singles::{feat::Feat, folk::*, guess::*, net::*, player::*, search::*, world::*, *};
use std::io::Write;
use std::sync::{Mutex, atomic::{AtomicUsize, Ordering::Relaxed}};
const WORLDS: usize = 32; const LUCKS: u64 = 8;

struct Spot { game: usize, at: usize, side: SideId, seed: u64, sets: [Vec<RandomSet>; 2], real: Battle, guesses: Vec<Vec<RandomSet>>, reply: SlotAction, own: Option<SlotAction> }
struct Game { h: u64, g: Watched }

fn games(path: &str, seed: u64, low: f32) -> Vec<Game> {
    let all = std::env::var("ALL").is_ok(); let f = Format::gen9_random_battle(); let text = std::fs::read_to_string(path).unwrap();
    let mut o: Vec<Game> = text.lines().filter_map(|l| {
        let j: serde_json::Value = serde_json::from_str(l).ok()?; let h = j["id"].as_str()?.bytes().fold(7u64, |h, b| mix(h ^ b as u64));
        if (h as u32) % 20 != 0 && !all { return None }
        let g = std::panic::catch_unwind(|| watch(j["log"].as_str().unwrap_or(""), &f)).ok()??;
        (g.rating[0].min(g.rating[1]) >= low).then_some(Game { h, g })
    }).collect();
    o.sort_by_key(|g| mix(g.h ^ seed)); o
}
/// The `round`th choice of a game: the same in both steps.
fn spot(games: &[Game], game: usize, round: usize, seed: u64, base: &Battle) -> Option<Spot> {
    let Game { h, g } = &games[game]; let mut r = BattleRng::new(Seed::fast(mix(h ^ seed << 8 ^ round as u64)));
    let sets = SideId::BOTH.map(|s| Guess::of(&g.end, s).draw(&g.end, &mut r)); let at = r.random(g.turns.len() as u32) as usize; let side = SideId::BOTH[r.random(2) as usize]; let foe = side.foe();
    if g.bot[foe.index()] { return None }
    let t = &g.turns[at]; let k = &t.known; let sd = mix(h ^ (at as u64) << 9 ^ side.index() as u64 ^ seed << 40); let real = both(k, &sets[0], &sets[1], None, base, sd);
    let on = |s: SideId| { let l = *real.legal_actions(s); !l.is_waiting() && l.slot(0).len() > 1 }; if !on(side) || !on(foe) { return None }
    let what = |s: SideId| { let team = &real.state().side(s).team; let c = chosen(&t.did[s.index()], team)?; real.legal_actions(s).slot(0).iter().copied().find(|a| number(team, *a) == c) };
    let (reply, own) = (what(foe)?, what(side)); let hand = Guess::of(k, foe); let guesses = (0..WORLDS).map(|_| hand.draw(k, &mut r)).collect();
    Some(Spot { game, at, side, seed: sd, sets, real, guesses, reply, own })
}
fn worlds(x: &Spot, k: &Known, base: &Battle) -> Vec<(f32, Battle)> {
    x.guesses.iter().enumerate().map(|(i, w)| { let sd = mix(x.seed ^ (i as u64) << 32); (1.0, if x.side == SideId::P1 { both(k, &x.sets[0], w, None, base, sd) } else { both(k, w, &x.sets[1], None, base, sd) }) }).collect()
}

fn main() {
    let a: Vec<String> = std::env::args().collect(); let n = |i: usize| a[i].parse::<usize>().unwrap(); let (seed, low, per, threads) = (n(5) as u64, n(6) as f32, n(7), n(8));
    std::panic::set_hook(Box::new(|_| {})); pool(); let gs = games(&a[2], seed, low); let total = gs.len() * per; eprintln!("{} games", gs.len());
    let next = AtomicUsize::new(0); let bad = AtomicUsize::new(0); let size = std::mem::size_of::<Seen>();
    if a[1] == "ask" {
        let net = Net::read(&a[4]).unwrap(); let parts: Mutex<Vec<(usize, Vec<u8>)>> = Mutex::new(vec![]);
        std::thread::scope(|sc| for _ in 0..threads { sc.spawn(|| { let base = battle(1, 2, 3); loop {
            let i = next.fetch_add(1, Relaxed); if i >= total { break }
            let r = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| {
                let x = spot(&gs, i % gs.len(), i / gs.len(), seed, &base)?; let g = &gs[x.game].g; let foe = x.side.foe(); let mut buf = (i as u64).to_le_bytes().to_vec();
                for (j, w) in x.guesses.iter().enumerate() {
                    let (mut o, _) = seen(&g.turns[..=x.at], foe, w, &base, &net, mix(x.seed ^ 77 ^ (j as u64) << 24))?; o.rating = [g.rating[foe.index()], g.rating[x.side.index()]]; o.game = gs[x.game].h as u32;
                    // what the person really chose, where this guess offers it: for judging the model here too
                    let c = number(&x.real.state().side(foe).team, x.reply); if let Some(p) = o.kind.iter().position(|y| *y == c) { o.label = 1 << p }
                    buf.extend_from_slice(unsafe { std::slice::from_raw_parts(&o as *const Seen as *const u8, size) });
                }
                Some(buf)
            }));
            match r { Ok(Some(b)) => parts.lock().unwrap().push((i, b)), Ok(None) => {} Err(_) => { bad.fetch_add(1, Relaxed); } }
        } }); });
        let mut p = parts.into_inner().unwrap(); p.sort_by_key(|x| x.0); let mut f = std::io::BufWriter::new(std::fs::File::create(&a[3]).unwrap()); let mut ix = std::fs::File::create(format!("{}.ix", a[3])).unwrap();
        for (i, b) in &p { f.write_all(&b[8..]).unwrap(); ix.write_all(&(*i as u64).to_le_bytes()).unwrap() }
        eprintln!("{} choices of {} looked at, {} broke off", p.len(), total, bad.into_inner()); return
    }
    let read = |p: &str| std::fs::read(p).unwrap(); let ix: Vec<usize> = read(&format!("{}.ix", a[3].trim_end_matches(".f32"))).chunks_exact(8).map(|b| u64::from_le_bytes(b.try_into().unwrap()) as usize).collect();
    let shares: Vec<f32> = read(&a[3]).chunks_exact(4).map(|b| f32::from_le_bytes(b.try_into().unwrap())).collect(); assert_eq!(shares.len(), ix.len() * WORLDS * CHOICES);
    let judge = Player::new(&format!("mcts:steer=0.25:iters=150:net={}", a[4])); let most = n(9) as u64; let ps: Vec<(Player, bool)> = a[10..].iter().map(|s| (Player::new(&s.replace(":folk=1", "")), s.contains(":folk=1"))).collect();
    let t0 = std::time::Instant::now(); let out = Mutex::new(());
    std::thread::scope(|sc| for _ in 0..threads { sc.spawn(|| { let base = battle(1, 2, 3); while t0.elapsed().as_secs() < most {
        let z = next.fetch_add(1, Relaxed); if z >= ix.len() { break } let i = ix[z];
        let r = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| {
            let x = spot(&gs, i % gs.len(), i / gs.len(), seed, &base)?; let g = &gs[x.game].g; let (s, foe) = (x.side, x.side.foe()); let w = worlds(&x, &g.turns[x.at].known, &base);
            let folk: Vec<Vec<f32>> = w.iter().enumerate().map(|(j, (_, b))| { let n = b.legal_actions(foe).slot(0).len(); let at = (z * WORLDS + j) * CHOICES; shares[at..at + n.min(CHOICES)].to_vec() }).collect();
            let found: Vec<Found> = ps.iter().enumerate().map(|(i, (p, f))| { let sd = mix(x.seed ^ (i as u64 + 2) << 7); if *f { let mut q = p.p.clone(); q.folk = Some(folk.clone()); run(&w, s, &q, p.net.as_deref(), None, sd) } else { p.look(&w, s, sd) } }).collect();
            let acts: Vec<SlotAction> = x.real.legal_actions(s).slot(0).iter().copied().filter(|a| Some(*a) == x.own || found.iter().any(|f| f.mix[0].0 == *a || f.mix.iter().any(|m| m.0 == *a && m.1 >= 0.03))).collect();
            let no = |a: SlotAction| acts.iter().position(|x| *x == a).map_or(-1, |i| i as i32);
            let mut o = format!("{} {} {} {} {} {}", x.game, g.rating[foe.index()], x.at, g.bot[s.index()] as u8, acts.len(), x.own.map_or(-1, no)); for f in &found { o += &format!(" {}", no(f.mix[0].0)) }
            for a in &acts {
                for f in &found { let m = f.mix.iter().find(|m| m.0 == *a); o += &format!(" {:.4} {:.4}", m.map_or(0.0, |m| m.1), m.map_or(0.0, |m| m.2)) }
                let mut sum = [0f32; 2];
                for j in 0..LUCKS {
                    let mut b = x.real.fork(Seed::fast(mix(x.seed ^ (j + 1) << 44))); b.submit(s, Choice::single(*a)).unwrap(); b.submit(foe, Choice::single(x.reply)).unwrap();
                    let v = if b.is_over() { let v = eval::value(&b); if s == SideId::P1 { v } else { 1.0 - v } } else { let w = if b.legal_actions(s).is_waiting() { foe } else { s }; let v = judge.look(&[(1.0, b)], w, mix(x.seed ^ (j + 1) << 20)).value; if w == s { v } else { 1.0 - v } };
                    sum[(j >= LUCKS / 2) as usize] += v
                }
                o += &format!(" {:.4} {:.4}", sum[0], sum[1]);
            }
            Some(o)
        }));
        match r { Ok(Some(o)) => { let _l = out.lock().unwrap(); println!("{o}") } _ => { bad.fetch_add(1, Relaxed); } }
    } }); });
    let _ = std::mem::size_of::<Feat>(); eprintln!("{} broke off, {:.0} s", bad.into_inner(), t0.elapsed().as_secs_f64());
}
