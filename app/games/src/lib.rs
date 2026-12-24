//! Whole games between two teams for the Team Finder, played by Tyranitar's quick pilots (../../tyranitar).
//! Built by scripts/build-games.mjs; src/engine/fast-games.ts is the other side of these calls.
//! WebAssembly here has one thread, so the statics are never shared.
use tyranitar::{battle::Mon, bring::*, pilot::*, rng::Rng, team::parse_teams};

/// Who plays: 0 the quick pilot, 1 one that looks wider, three times slower. Against Tyranitar's best the quick one wins
/// 23%, this one 45%, and its games say more about real tournament results (docs/BENCHMARKS.md).
const PILOTS: [Width; 2] = [FAST, Width { one: 7, joint: 10, deep: false, rounds: 2 }];

static mut TEAMS: Vec<Vec<Mon>> = Vec::new();
static mut BUF: Vec<u8> = Vec::new();

/// Room for `n` bytes: a paste going in, or the results (f32) coming out
#[no_mangle]
pub extern "C" fn buffer(n: usize) -> *mut u8 {
    unsafe { let b = &mut *std::ptr::addr_of_mut!(BUF); if b.len() < n + 4 { b.resize(n + 4, 0); } let p = b.as_mut_ptr(); p.add(p.align_offset(4)) }
}
/// The paste in the buffer as a team: its number, or -1 if Tyranitar lacks something in it
#[no_mangle]
pub extern "C" fn team(len: usize) -> i32 {
    let text = unsafe { std::slice::from_raw_parts(buffer(len), len) };
    let Ok(text) = std::str::from_utf8(text) else { return -1 };
    let (t, bad) = parse_teams(text, "team");
    if t.len() != 1 || !bad.is_empty() || t[0].sets.iter().any(|s| s.moves.is_empty()) { return -1; }
    let teams = unsafe { &mut *std::ptr::addr_of_mut!(TEAMS) };
    teams.push(t[0].sets.iter().map(Mon::new).collect());
    teams.len() as i32 - 1
}
/// Games `lo..hi` of team `a` against team `b`: 1 a win, 0 a loss. The same `seed` and game number give the same dice and
/// the same places brought, whatever `a` is, so two versions of a team share their luck. `scout` quick games first
/// decide what each side likes to bring; with 0 any four are as likely.
#[no_mangle]
pub extern "C" fn play_games(a: usize, b: usize, seed: u32, lo: u32, hi: u32, scouting: usize, pilot: usize) -> *const u8 {
    let teams = unsafe { &*std::ptr::addr_of!(TEAMS) };
    let (x, y) = (&teams[a], &teams[b]);
    let m = (x.len() == 6 && y.len() == 6 && scouting > 0).then(|| scout(x, y, scouting, seed as u64));
    let (px, py) = (plans(x.len()), plans(y.len()));
    let out = buffer((hi - lo) as usize * 4) as *mut f32;
    let width = PILOTS[pilot.min(1)];
    for g in lo..hi {
        let mut r = Rng::new((seed as u64) << 32 | g as u64);
        let dice = r.next();
        let (p, q) = match &m { Some(m) => (m.draw(0, &mut r), m.draw(1, &mut r)), None => (px[r.below(px.len())], py[r.below(py.len())]) };
        let v = play(&pick(x, &p), &pick(y, &q), dice, [&WEIGHTS; 2], [width; 2]);
        unsafe { *out.add((g - lo) as usize) = v; }
    }
    out as *const u8
}
/// One game for each of `n` ways to bring team `a`, all against the same four of `b` with the same dice. In the buffer (f32): how often
/// `b` brings each of its 90 plans, then `a`'s `n` plan numbers; out: 1 a win, 0 a loss. Null unless both teams are six.
#[no_mangle]
pub extern "C" fn play_picks(a: usize, b: usize, seed: u32, game: u32, n: usize) -> *const u8 {
    let teams = unsafe { &*std::ptr::addr_of!(TEAMS) };
    let (x, y, ps) = (&teams[a], &teams[b], plans(6));
    if x.len() != 6 || y.len() != 6 { return std::ptr::null(); }
    let asked = unsafe { std::slice::from_raw_parts(buffer((ps.len() + n) * 4) as *const f32, ps.len() + n) }.to_vec();
    let (weights, mine) = asked.split_at(ps.len());
    let mut r = Rng::new((seed as u64) << 32 | game as u64);
    let theirs = pick(y, &ps[r.pick(&weights.iter().map(|&w| w as f64).collect::<Vec<_>>())]);
    let dice = r.next();
    let out = buffer(n * 4) as *mut f32;
    for (i, &p) in mine.iter().enumerate() {
        let v = play(&pick(x, &ps[p as usize]), &theirs, dice, [&WEIGHTS; 2], [FAST; 2]);
        unsafe { *out.add(i) = v; }
    }
    out as *const u8
}
