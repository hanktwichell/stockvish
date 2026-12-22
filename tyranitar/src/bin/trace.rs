//! Random-choice games under a fixed dice value, one JSON line each, for tools/difftest.js to replay in Showdown:
//! `trace TEAMS GAMES SEED F [GAME]`. Games stop after 12 turns: PP isn't simulated, and Protect has 8.
use serde_json::{json, Value};
use tyranitar::battle::*;
use tyranitar::dex::*;
use tyranitar::rng::Rng;
use tyranitar::team::*;

struct Rand { r: Rng, log: Vec<Value>, names: [Vec<String>; 2] }
impl Replacer for Rand {
    fn replace(&mut self, b: &Battle, p: usize) -> u8 {
        let c: Vec<u8> = b.bench(p / 2).collect();
        if c.is_empty() { return NONE; }
        let to = c[self.r.below(c.len())];
        self.log.push(json!([p, self.names[p / 2][to as usize]])); to
    }
}
fn state(b: &Battle, names: &[Vec<String>; 2]) -> Value {
    let st = ["", "brn", "par", "slp", "frz", "psn", "tox"];
    let sides: Vec<Value> = [0usize, 1].iter().map(|&s| {
        let act: Vec<String> = b.sides[s].act.iter().map(|&i| if i == NONE { String::new() } else { names[s][i as usize].clone() }).collect();
        let mons: Vec<Value> = (0..b.sides[s].n as usize).map(|i| {
            let m = &b.sides[s].mons[i];
            let boosts = if b.sides[s].act.contains(&(i as u8)) && m.hp > 0 { m.v.boosts } else { [0; 7] };
            json!({"n": names[s][i], "hp": m.hp, "st": if m.hp > 0 { st[m.status as usize] } else { "" }, "b": boosts, "item": m.item_ix != u16::MAX})
        }).collect();
        json!({"tw": b.sides[s].tailwind, "act": act, "mons": mons})
    }).collect();
    json!({"turn": b.turn, "weather": b.weather as u8, "terrain": b.terrain as u8, "tr": b.tr, "winner": b.winner, "ties": b.ties, "sides": sides})
}
fn main() {
    let a: Vec<String> = std::env::args().collect();
    let (teams, err) = parse_teams(&std::fs::read_to_string(&a[1]).unwrap(), "t");
    for e in err.iter().take(5) { eprintln!("skipped {e}"); }
    let (n, seed, f): (usize, u64, f64) = (a[2].parse().unwrap(), a[3].parse().unwrap(), a[4].parse().unwrap());
    let only: Option<usize> = a.get(5).and_then(|x| x.parse().ok());
    for g in only.map_or(0..n, |g| g..g + 1) {
        let mut r = Rng::new(seed * 1_000_003 + g as u64);
        let mut sides: Vec<Vec<Set>> = vec![];
        for _ in 0..2 {
            let mut t = teams[r.below(teams.len())].sets.clone(); r.shuffle(&mut t); t.truncate(4);
            for s in &mut t { for i in 0..6 { s.spread.sp[i] = r.below(12) as u8; } }
            sides.push(t);
        }
        let names: [Vec<String>; 2] = [0, 1].map(|i| sides[i].iter().map(|s| dex().species[s.species as usize].id.clone()).collect());
        let mons: Vec<Vec<Mon>> = sides.iter().map(|t| t.iter().map(Mon::new).collect()).collect();
        let mut b = Battle::new(&mons[0], &mons[1], Dice::Fixed(f));
        let mut rp = Rand { r: Rng::new(seed ^ (g as u64) << 20), log: vec![], names: names.clone() };
        b.start(&mut rp);
        let mut turns = vec![json!({"state": state(&b, &names), "rep": std::mem::take(&mut rp.log)})];
        while !b.over() && b.turn < 13 {
            let mut acts = [Act::Pass; 4]; let mut txt = vec![String::from("pass"); 4]; let mut mega = [false; 2]; let mut taken = [NONE; 2];
            for p in 0..4 {
                if !b.up(p) || b.m(p).v.commanding { continue; }
                let forced = b.m(p).v.charging.0 != NONE || b.m(p).v.rampage.1 > 0 || b.m(p).v.recharge;
                let bench: Vec<u8> = b.bench(p / 2).filter(|&i| i != taken[p / 2]).collect();
                if !forced && !bench.is_empty() && !b.trapped(p) && r.below(6) == 0 { let to = bench[r.below(bench.len())]; taken[p / 2] = to; acts[p] = Act::Switch(to); txt[p] = format!("switch {}", names[p / 2][to as usize]); continue; }
                let u = b.usable(p); let c: Vec<u8> = (0..4).filter(|i| u >> i & 1 == 1).collect();
                let slot = if c.is_empty() { STRUGGLE } else { c[r.below(c.len())] };
                let m = b.mv(p, slot);
                let f = foes(p);
                let target = match m.target { Target::Normal => if r.below(12) == 0 { ally(p) } else { f[r.below(2)] }, Target::AllyOrSelf => if r.below(2) == 0 { ally(p) } else { p }, Target::Ally => ally(p), _ => p };
                let locked = b.m(p).v.charging.0 != NONE || b.m(p).v.rampage.1 > 0;
                let target = if locked && b.m(p).v.charging.0 != NONE { b.m(p).v.charging.1 as usize } else if locked { f[0] } else { target };
                let mg = slot != STRUGGLE && b.can_mega(p) && !mega[p / 2] && !b.m(p).v.recharge && r.below(3) > 0; if mg { mega[p / 2] = true; }
                acts[p] = Act::Move { slot, target: target as u8, mega: mg };
                let loc = if locked || slot == STRUGGLE { String::new() } else { match m.target { Target::Normal | Target::Ally | Target::AllyOrSelf => format!(" {}", if target / 2 != p / 2 { target as i32 % 2 + 1 } else { -(target as i32 % 2 + 1) }), _ => String::new() } };
                txt[p] = if b.m(p).v.recharge { "move recharge".into() } else { format!("move {}{}{}", m.id, loc, if mg { " mega" } else { "" }) };
            }
            b.play_turn(acts, &mut rp);
            turns.push(json!({"acts": txt, "state": state(&b, &names), "rep": std::mem::take(&mut rp.log)}));
        }
        println!("{}", json!({"g": g, "f": f, "teams": sides.iter().map(|t| t.iter().map(|s| s.paste()).collect::<Vec<_>>().join("\n")).collect::<Vec<_>>(), "turns": turns}));
    }
}
