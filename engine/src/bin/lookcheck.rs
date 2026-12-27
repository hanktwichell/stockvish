//! What team preview thinks of plans that were really played: `tools/look/games.py`'s games, each valued by the race's games and by networks (`lk=` files).
//! Held against who won (`tools/look/weigh.py`), it says which of them knows a good plan from a bad one, and what share each should have.
//!
//!   lookcheck GAMES.tsv OURS.txt FOES.txt OUT.tsv [net=FILE]... [race=64] [turns=6] [rh=FILE] [from=DATE] [threads=4]
//!
//! GAMES: battle, our team, their team, our four (`0123:share,...`, leads first; several where one was never sent in), their leads, their back pairs
//! (`23:share,...`: what they bring, not what this game showed), won, date. OUT: battle, the race's value (our wins, RACE games shared out over the guesses), then each network's.
use std::collections::HashMap;
use std::io::Write;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::Mutex;
use vgc::rng::{Rng, Xoshiro};
use vgc::search::preview::{parse_race, race_game, RACE_HUMAN2};
use vgc::search::salnet::{self, enc};
use vgc::sim::choice::TeamChoice;
use vgc::sim::Ctx;
use vgc::state::*;
use vgc::team::{parse_team_file, PokemonSet};

fn shares(s: &str) -> Vec<(Vec<u8>, f32)> {
    s.split(',').map(|x| x.split_once(':').unwrap()).map(|(p, w)| (p.bytes().map(|c| c - b'0').collect(), w.parse().unwrap())).collect()
}

fn draw<T>(l: &[(T, f32)], rng: &mut dyn Rng) -> usize {
    let mut x = rng.random(1 << 24) as f32 / (1 << 24) as f32 * l.iter().map(|p| p.1).sum::<f32>();
    l.iter().position(|p| { x -= p.1; x < 0.0 }).unwrap_or(0)
}

/// A first position as the networks see it: per Pokémon its species, item, ability and moves (0: none) and its features, then each side's field, all times 64.
fn record(game: u32, share: f32, b: &Battle, o: &mut Vec<u8>) {
    let q = |x: &f32| (x * 64.0).round().clamp(-127.0, 127.0) as i8 as u8;
    let s = enc::snap(b, &mut enc::Cards::<()>::new(), |_| ());
    let mon = |sd: usize, i: usize| (s.at[sd][i] != enc::EMPTY).then(|| &b.sides[sd].mons[s.at[sd][i] as usize]);
    o.extend(game.to_le_bytes());
    o.extend(share.to_le_bytes());
    let each = || (0..2).flat_map(|sd| (0..4).map(move |i| (sd, i)));
    for (sd, i) in each() {
        let mut x = [0u16; 7];
        if let Some(m) = mon(sd, i) {
            x = [m.species + 1, m.item, m.ability, 0, 0, 0, 0];
            (0..m.nmoves as usize).for_each(|k| x[3 + k] = m.moves[k] + 1);
        }
        x.iter().for_each(|v| o.extend(v.to_le_bytes()));
    }
    for (sd, i) in each() {
        let mut f = [0.0; enc::NS];
        if let Some(m) = mon(sd, i) { enc::static_feats(m, &mut f) }
        o.extend(f.iter().map(q));
    }
    for (sd, i) in each() { o.extend(s.dynf[sd][i].iter().map(q)) }
    for sd in 0..2 {
        let mut f = [0.0; enc::NF];
        enc::field_feats(b, sd, &mut f);
        o.extend(f.iter().map(q));
    }
}

fn tables() -> serde_json::Value {
    let d = vgc::dex::dex();
    serde_json::json!({"species": d.species.len() + 1, "items": d.items.len(), "abilities": d.abilities.len(), "moves": d.moves.len(), "NS": enc::NS, "ND": enc::ND, "NF": enc::NF, "NO": enc::NO, "NM": enc::NM,
        "NI": enc::NI, "move_feats": enc::move_feats().iter().map(|x| x.to_vec()).collect::<Vec<_>>(), "item_feats": enc::item_feats().iter().map(|x| x.to_vec()).collect::<Vec<_>>()})
}

fn main() {
    let a: Vec<String> = std::env::args().collect();
    let kv: HashMap<&str, &str> = a[5..].iter().filter_map(|x| x.split_once('=')).collect();
    let get = |k: &str, d: &str| kv.get(k).unwrap_or(&d).to_string();
    let read = |f: &str| std::fs::read_to_string(f).unwrap_or_else(|e| panic!("{f}: {e}"));
    let teams = |f: &str| -> HashMap<String, Vec<PokemonSet>> { parse_team_file(&read(f)).unwrap().into_iter().map(|t| (t.0.clone(), t.1)).collect() };
    let (ours, foes) = (teams(&a[2]), teams(&a[3]));
    let nets: Vec<_> = a[5..].iter().filter_map(|x| x.strip_prefix("net=")).map(|f| salnet::load(f).expect("net=FILE")).collect();
    let (n, race, from) = (get("race", "64").parse::<u64>().unwrap(), parse_race(&get("turns", "6")).expect("turns="), get("from", ""));
    let human2 = kv.get("rh").map(|f| vgc::search::human::load_model(f).expect("rh= file"));
    let text = read(&a[1]);
    let games: Vec<Vec<&str>> = text.lines().map(|l| l.split('\t').collect()).filter(|g: &Vec<&str>| g[7] >= from.as_str()).collect();
    let (next, out) = (AtomicUsize::new(0), Mutex::new(vec![(String::new(), vec![]); games.len()]));
    let rec = kv.get("rec");
    std::thread::scope(|s| {
        for _ in 0..get("threads", "4").parse().unwrap() {
            s.spawn(|| {
                RACE_HUMAN2.with(|c| c.set(human2));
                loop {
                    let i = next.fetch_add(1, Ordering::SeqCst);
                    let Some(g) = games.get(i) else { return };
                    let b = Battle::new([&ours[g[1]][..], &foes[g[2]][..]]);
                    let lead: Vec<u8> = g[4].bytes().map(|c| c - b'0').collect();
                    let (mine, theirs) = (shares(g[3]), shares(g[5]));
                    let me = |k: usize| TeamChoice([mine[k].0[0], mine[k].0[1], mine[k].0[2], mine[k].0[3]]);
                    let them = |k: usize| TeamChoice([lead[0], lead[1], theirs[k].0[0], theirs[k].0[1]]);
                    let mut rng = Xoshiro::new(i as u64 ^ 0x10_0C4E);
                    let won: f32 = (0..n).map(|_| { let (x, y) = (draw(&mine, &mut rng), draw(&theirs, &mut rng)); race_game(&b, 0, me(x), them(y), rng.next_u64(), race) }).sum();
                    let mut v = vec![0.0; nets.len()];
                    let (mut all, mut seen) = (0.0, vec![]);
                    for (x, m) in mine.iter().enumerate() {
                        for (y, t) in theirs.iter().enumerate().filter(|t| t.1 .1 * m.1 >= 0.02) {
                            let mut t0 = b;
                            t0.team_preview(&mut Ctx::new(&mut rng), [me(x), them(y)]);
                            if t0.ended || t0.request != RequestKind::Move { continue }
                            all += m.1 * t.1;
                            if rec.is_some() { record(i as u32, m.1 * t.1, &t0, &mut seen) }
                            nets.iter().zip(&mut v).for_each(|(net, v)| *v += m.1 * t.1 * salnet::value(net, &t0));
                        }
                    }
                    let mut l = format!("{}\t{:.4}", g[0], if n > 0 { won / n as f32 } else { 0.5 });
                    v.iter().for_each(|v| l += &format!("\t{:.4}", v / f32::max(all, 1e-6)));
                    out.lock().unwrap()[i] = (l, seen);
                }
            });
        }
    });
    let mut f = std::io::BufWriter::new(std::fs::File::create(&a[4]).unwrap());
    let out = out.into_inner().unwrap();
    out.iter().for_each(|l| writeln!(f, "{}", l.0).unwrap());
    if let Some(r) = rec {
        std::fs::write(r, out.iter().flat_map(|l| l.1.iter().copied()).collect::<Vec<u8>>()).unwrap();
        std::fs::write(format!("{r}.json"), tables().to_string()).unwrap();
    }
}
