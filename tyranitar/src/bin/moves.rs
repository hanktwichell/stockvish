//! `moves OUT TEAMS GAMES [threads=4] [seed=1] [nodes=800] [first=48] [soft=0.02] [ours=TEAMS] [check=1]`: games of the engine against itself, each position searched, written with what the
//! search makes of every action as rows for tools/policy.py. Teams are those of TEAMS, varied; three sides in ten play one of `ours` as it is.
//! Half the games start with random turns and one action in twenty is random, so that uneven positions come up too.
//! With check=1: nothing is written, but how much of what the search wants the network's likeliest actions hold; with again=N the likeliest of a second search of N positions instead.
use std::io::Write; use tyranitar::{battle::*, bring::*, pilot::*, player::Mind, policy::*, rng::Rng, search::*, team::*, value::*};
const TOP: usize = 12;
fn vary(t: &[Set], pool: &[Team], r: &mut Rng) -> Vec<Set> { let mut t = t.to_vec();
    if r.below(3) == 0 { let i = r.below(t.len()); for _ in 0..20 { let q = &pool[r.below(pool.len())].sets; let m = &q[r.below(q.len())]; if t.iter().enumerate().any(|(k, x)| k != i && (x.species == m.species || x.item == m.item)) { continue; } t[i] = m.clone(); break; } }
    for m in &mut t { if r.below(3) > 0 { continue; } for _ in 0..1 + r.below(4) { let (a, b) = (r.below(6), r.below(6)); if a == b { continue; } let sp = &mut m.spread.sp; let k = (4 + r.below(20) as u8).min(sp[a]).min(32 - sp[b].min(32)); sp[a] -= k; sp[b] += k; } } t }
fn i16s(row: &mut Vec<u8>, v: &[f32]) { for v in v { row.extend(((v * 100.0).round().clamp(-32000.0, 32000.0) as i16).to_le_bytes()); } }
/// The position and every option as tools/policy.py reads them
fn write(b: &Battle, c: &Chart, lessons: &[Vec<(Joint, f32)>; 2]) -> Option<Vec<u8>> {
    let mut w = Wide::default(); read(b, c, &mut w); let mut row = Vec::with_capacity(4600); for m in &w.base.mon { i16s(&mut row, m); } for m in &w.base.side { i16s(&mut row, m); } i16s(&mut row, &w.base.field);
    for s in &w.pair { for a in s { for t in a { i16s(&mut row, t); } } } for m in &w.ids { for v in m { row.extend(v.to_le_bytes()); } } for t in w.base.there { row.extend((t as u16).to_le_bytes()); }
    let (place, sp) = (places(b), speeds(b)); let mut opts: Vec<Vec<Opt>> = vec![]; for p in 0..4 { let mut o = vec![]; options(b, p, &place, &sp, &mut o); row.extend((o.len() as u16).to_le_bytes()); opts.push(o); }
    for l in &opts { for k in 0..MOST { match l.get(k) { Some(q) => { for v in q.f { row.push((v * 50.0).round().clamp(-127.0, 127.0) as i8 as u8); } row.extend(q.mv.to_le_bytes()); row.push(q.at); row.push(match q.act { Act::Switch(i) => i + 1, _ => 0 }); } None => row.extend([0u8; 24]) } } }
    let mut any = false; for s in 0..2 { let mut v: Vec<(u8, u8, f32)> = lessons[s].iter().filter_map(|(j, p)| Some((opts[2 * s].iter().position(|o| o.act == j[0])? as u8, opts[2 * s + 1].iter().position(|o| o.act == j[1])? as u8, *p))).collect();
        v.sort_by(|a, b| b.2.total_cmp(&a.2)); v.truncate(TOP); let t: f32 = v.iter().map(|x| x.2).sum(); let good = v.len() > 1 && t > 0.5; any |= good;
        for k in 0..TOP { match v.get(k) { Some(x) if good => row.extend([x.0, x.1, (x.2 / t * 255.0).round() as u8]), _ => row.extend([0u8; 3]) } } }
    any.then_some(row)
}
/// How much of the search's mix six actions hold that a look one turn ahead chose among the network's likeliest `wide`, against its likeliest `foes` of the other side
const LOOKS: [(usize, usize); 6] = [(10, 1), (10, 2), (10, 4), (16, 2), (16, 4), (24, 4)]; const WEIGH: [f32; 5] = [0.0, 0.01, 0.02, 0.04, 0.08];
fn looks<J: Judge>(j: &J, g: &Battle, c: &Chart, many: &[Vec<(Joint, f32)>; 2], s: usize, mix: &[(Joint, f32)], sum: &std::sync::Mutex<[[[f64; 5]; 6]; 2]>) {
    let mut l = many.clone(); for x in &mut l { likeliest(x, 24); }
    for big in 0..2 { let v: Vec<Vec<f32>> = l[s].iter().map(|x| l[1 - s].iter().take(4).map(|y| { let mut h = *g; let (a, b) = if s == 0 { (x.0, y.0) } else { (y.0, x.0) }; h.play_turn([a[0], a[1], b[0], b[1]], &mut Sends { judge: j, c }); let v = if h.over() { [1.0, 0.0, 0.5][h.winner.min(2) as usize] } else if big == 1 { j.value(&h, c) } else { j.brief(&h, c) }; if s == 0 { v } else { 1.0 - v } }).collect()).collect();
        for (a, (wide, foes)) in LOOKS.into_iter().enumerate() { let t: f32 = l[1 - s].iter().take(foes).map(|y| y.1).sum(); for (b, w) in WEIGH.into_iter().enumerate() {
            let mut o: Vec<(usize, f32)> = (0..wide.min(l[s].len())).map(|i| (i, l[1 - s].iter().take(foes).enumerate().map(|(k, y)| y.1 / t * v[i][k]).sum::<f32>() + w * l[s][i].1.max(1e-6).ln())).collect(); o.sort_by(|x, y| y.1.total_cmp(&x.1));
            sum.lock().unwrap()[big][a][b] += mix.iter().filter(|m| o.iter().take(6).any(|x| l[s][x.0].0 == m.0)).map(|m| m.1 as f64).sum::<f64>(); } } }
}
fn main() {
    let a: Vec<String> = std::env::args().collect(); let get = |k: &str, d: f64| a.iter().find_map(|x| x.strip_prefix(k).map(|x| x.parse().unwrap())).unwrap_or(d); let (threads, seed, nodes, first, soft, check) = (get("threads=", 4.0) as usize, get("seed=", 1.0) as u64, get("nodes=", 800.0) as usize, get("first=", 48.0) as usize, get("soft=", 0.02) as f32, get("check=", 0.0) > 0.0);
    let pool: Vec<Team> = parse_teams(&std::fs::read_to_string(&a[2]).unwrap(), "t").0.into_iter().filter(|t| t.sets.len() == 6).collect(); let ours: Vec<Team> = a.iter().find_map(|x| x.strip_prefix("ours=")).map_or(vec![], |f| parse_teams(&std::fs::read_to_string(f).unwrap(), "o").0); let n: usize = a[3].parse().unwrap();
    let looked = std::sync::Mutex::new([[[0f64; 5]; 6]; 2]); let again = get("again=", 0.0) as usize; let mind = Mind::standard(); let out = std::sync::Mutex::new(std::io::BufWriter::with_capacity(1 << 22, std::fs::File::create(&a[1]).unwrap())); let next = std::sync::atomic::AtomicUsize::new(0); let sum = std::sync::Mutex::new([0f64; 8]); let t0 = std::time::Instant::now(); println!("{} teams", pool.len());
    std::thread::scope(|s| for _ in 0..threads { s.spawn(|| { let all = plans(6); loop {
        let g = next.fetch_add(1, std::sync::atomic::Ordering::Relaxed); if g >= n { return; } let mut r = Rng::new(seed << 34 ^ g as u64); let mut z = [0f64; 8]; let mut buf = vec![];
        let t = [0, 1].map(|_| if !ours.is_empty() && r.f() < 0.3 { ours[r.below(ours.len())].sets.clone() } else { vary(&pool[r.below(pool.len())].sets, &pool, &mut r) }.iter().map(Mon::new).collect::<Vec<_>>()); let mu = scout(&t[0], &t[1], 48, r.next());
        let f = [0, 1].map(|s| pick(&t[s], &if r.f() < 0.6 { mu.draw(s, &mut r) } else { all[r.below(all.len())] })); let c = chart(&f[0], &f[1]); let mut b = Battle::new(&f[0], &f[1], Dice::Keyed(r.next())); b.start(&mut Sends { judge: &mind.judge, c: &c });
        let from = if r.f() < 0.5 { 0 } else { 1 + r.below(4) }; let mut turn = 0;
        while !b.over() && b.turn < 40 { turn += 1; let mut acts = [Act::Pass; 4]; let wild = |s: usize, r: &mut Rng| { let mut l = vec![]; joints(&b, s, 6, &mut l); l[r.below(l.len())].0 };
            if turn <= from { let l = mind.judge.moves(&b, &c).unwrap(); for s in 0..2 { let j = if r.f() < 0.4 { wild(s, &mut r) } else { draw(&l[s], &mut r) }; { acts[2 * s] = j[0]; acts[2 * s + 1] = j[1]; } } }
            else { let l = Limits { nodes, first, time: std::time::Duration::from_secs(100), ..LIMITS }; let mut g = b; g.dice = Dice::Fixed(0.5); let (q, lesson) = Search::new(&mind.judge, &c, l, r.next()).lesson(&b, soft); z[0] += 1.0;
                if check { let l = if again > 0 { Search::new(&mind.judge, &c, Limits { nodes: again, ..l }, r.next()).lesson(&b, soft).1 } else { mind.judge.moves(&g, &c).unwrap() }; let many = mind.judge.moves(&g, &c).unwrap(); for s in 0..2 { if many[s].len() < 20 { continue; } let hold = |k: usize| { let mut l = l[s].clone(); likeliest(&mut l, k); q.mix[s].iter().filter(|x| l.iter().any(|y| y.0 == x.0)).map(|x| x.1 as f64).sum::<f64>() }; z[1] += 1.0; if again == 0 { looks(&mind.judge, &g, &c, &many, s, &q.mix[s], &looked); } for (i, k) in [1, 3, 6, 8, 24].into_iter().enumerate() { z[2 + i] += hold(k); } z[7] += q.mix[s].iter().map(|x| x.1).fold(0.0, f32::max) as f64; } }
                else if let Some(w) = write(&g, &c, &lesson) { buf.extend(w); }
                for s in 0..2 { let j = if r.f() < 0.05 { wild(s, &mut r) } else { draw(&q.mix[s], &mut r) }; { acts[2 * s] = j[0]; acts[2 * s + 1] = j[1]; } } }
            b.play_turn(acts, &mut Sends { judge: &mind.judge, c: &c }); }
        out.lock().unwrap().write_all(&buf).unwrap(); let mut t = sum.lock().unwrap(); for i in 0..8 { t[i] += z[i]; }
    } }); });
    let t = sum.into_inner().unwrap(); println!("{n} games, {} positions, {:.0} s", t[0], t0.elapsed().as_secs_f64());
    if check && again == 0 { for (i, n) in ["brief", "value"].iter().enumerate() { for (a, l) in LOOKS.iter().enumerate() { println!("look with {n}, {l:?}, weights {WEIGH:?}: {:.3?}", looked.lock().unwrap()[i][a].map(|x| x / t[1])); } } }
    if check { println!("{} choices of 20 or more: of the search's mix the network's likeliest 1, 3, 6, 8, 24 hold {:.3} {:.3} {:.3} {:.3} {:.3}; its favourite has {:.3}", t[1], t[2] / t[1], t[3] / t[1], t[4] / t[1], t[5] / t[1], t[6] / t[1], t[7] / t[1]); }
}
