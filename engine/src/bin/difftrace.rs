//! Differential-test traces: plays random legal choices with a fixed-value RNG (every random(n) is
//! floor(f * n)) and writes one JSON line per game: the teams, the team preview, and each step's choices and the
//! state after it. `tools/difftest.js` replays the choices in Showdown with the same RNG and compares.
//! `difftrace TEAM_FILE GAMES SEED F [MAX_STEPS]`
use serde_json::{json, Value};
use vgc::dex::dex;
use vgc::rng::{FixedRng, Rng, Xoshiro};
use vgc::sim::choice::TeamChoice;
use vgc::sim::Ctx;
use vgc::state::*;
use vgc::team::{parse_team_file, to_paste};

fn snapshot(b: &Battle) -> Value {
    let d = dex();
    let sides: Vec<Value> = (0..2)
        .map(|s| {
            let side = &b.sides[s];
            let mons: Vec<Value> = (0..side.n as usize)
                .map(|i| {
                    let m = &side.mons[i];
                    let slot = side.active.iter().position(|&a| a == i as u8 && !m.fainted);
                    json!({
                        "species": d.sp(m.species).name,
                        "hp": m.hp, "maxhp": m.maxhp,
                        "status": m.status.id(),
                        "fainted": m.fainted || m.hp == 0,
                        "active": slot,
                        "boosts": m.boosts,
                        "pp": &m.pp[..m.nmoves as usize],
                        "item": if m.item == 0 { "" } else { d.item(m.item).name.as_str() },
                        "set": d.sp(m.base_species).name,
                    })
                })
                .collect();
            let c = &side.cond;
            json!({"mons": mons, "tailwind": c.tailwind > 0, "reflect": c.reflect > 0, "lightscreen": c.light_screen > 0,
                   "auroraveil": c.aurora_veil > 0})
        })
        .collect();
    json!({
        "turn": b.turn,
        "ended": b.ended,
        "winner": b.winner,
        "request": format!("{:?}", b.request),
        "weather": b.field.weather.id(),
        "terrain": b.field.terrain.id(),
        "trickroom": b.field.trick_room > 0,
        "sides": sides,
    })
}

fn main() {
    let a: Vec<String> = std::env::args().collect();
    let file = a.get(1).cloned().unwrap_or_else(|| "teams/sample/generated.txt".into());
    let games: usize = a.get(2).and_then(|s| s.parse().ok()).unwrap_or(10);
    let seed: u64 = a.get(3).and_then(|s| s.parse().ok()).unwrap_or(1);
    let f: f64 = a.get(4).and_then(|s| s.parse().ok()).unwrap_or(0.5);
    let max_steps: usize = a.get(5).and_then(|s| s.parse().ok()).unwrap_or(200);
    let teams = parse_team_file(&std::fs::read_to_string(&file).unwrap()).unwrap();
    let whole = std::env::var("WHOLE_TEAMS").is_ok();
    let mut pr = Xoshiro::new(seed);
    for g in 0..games {
        let ta = pr.random(teams.len() as u32) as usize;
        let tb = pr.random(teams.len() as u32) as usize;
        let team = [&teams[ta].1, &teams[tb].1];
        let mut picks = [TeamChoice([0, 1, 2, 3]); 2];
        for s in 0..2 {
            let mut idx: Vec<u8> = (0..team[s].len() as u8).collect();
            for i in (1..idx.len()).rev() {
                let j = pr.random(i as u32 + 1) as usize;
                idx.swap(i, j);
            }
            picks[s] = TeamChoice([idx[0], idx[1], idx[2], idx[3]]);
        }
        let mut rng = FixedRng { f };
        let mut log = vec![];
        let mut b = Battle::new([team[0], team[1]]);
        let mut steps = vec![];
        {
            let mut cx = Ctx::with_log(&mut rng, &mut log);
            // the random formats: no team preview, all six play
            if whole {
                b.start_whole(&mut cx);
            } else {
                b.team_preview(&mut cx, picks);
            }
        }
        steps.push(json!({"choices": [null, null], "state": snapshot(&b), "log": std::mem::take(&mut log)}));
        let mut n = 0;
        while !b.ended && n < max_steps {
            n += 1;
            let c0 = b.legal_choices(0, false);
            let c1 = b.legal_choices(1, false);
            let ch = [c0[pr.random(c0.len() as u32) as usize], c1[pr.random(c1.len() as u32) as usize]];
            let strs: Vec<Value> = (0..2)
                .map(|s| {
                    if b.request == RequestKind::Switch && b.switch_mask[s] == 0 {
                        Value::Null
                    } else {
                        Value::String(b.choice_string(s, &ch[s]))
                    }
                })
                .collect();
            let mut cx = Ctx::with_log(&mut rng, &mut log);
            b.choose(&mut cx, ch);
            steps.push(json!({"choices": strs, "state": snapshot(&b), "log": std::mem::take(&mut log)}));
        }
        let preview: Vec<String> =
            picks.iter().map(|p| format!("team {}", p.0.iter().map(|x| (x + 1).to_string()).collect::<String>())).collect();
        let line = json!({
            "game": g, "f": f,
            "teams": [to_paste(team[0]), to_paste(team[1])],
            "names": [&teams[ta].0, &teams[tb].0],
            "preview": preview,
            "steps": steps,
        });
        println!("{}", line);
    }
}
