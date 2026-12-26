//! What the other side's hidden sets probably are, with closed team sheets: a belief per Pokémon over whole sets, and a
//! sampler of whole worlds (which four they brought and every set) with weights.
//!
//! Written for Metagross from nothing. It needs only the shared simulator's data (`vgc::dex`, `vgc::usage`) and the state
//! JSON of `engine/docs/ARCHITECTURE.md`; it does not read the harness's own guesses (`sets` and the `...Probs` in the state).
//!
//! The prior for one Pokémon is a mixture of three parts:
//!  - **whole real sets** of that Pokémon from a book of real teams (`Book`, the format of `engine/data/teams_md.json`),
//!    a team counting more for each other Pokémon it shares with the six we face, so item, ability, nature and the four moves
//!    stay together as people build them;
//!  - **one change away** from those sets: another item, one other move or another nature, drawn from the usage lists, so that
//!    a set nobody in the book runs exactly keeps some chance (measured: sets said to be near certain were wrong about one time
//!    in ten);
//!  - **the usage lists alone** (`vgc::usage`), item, ability, nature and moves drawn apart, which is all there is for a
//!    Pokémon the book has too little of.
//! Stat points come from the usage lists' spreads for the set's nature (and for its Mega when it holds the stone).
//!
//! What has been revealed then rules sets out: every move seen must be in the set, an item or ability seen must be the
//! set's, a Mega seen needs its stone, a status move seen rules out Assault Vest, two different moves seen make a Choice item
//! unlikely, and no two Pokémon of a team hold the same item. If what was revealed fits no set at all, the likeliest sets
//! are bent to fit it, so the belief never goes empty.
//!
//! **What play shows.** A state holds no events, so damage rolls, who moved first and items that failed to trigger cannot be
//! read from it here. The harness's inference reads them from the battle log, and they reach this module in two ways:
//!  - `evidence` on an entry (`tools/belief/evidence.js`, when the harness is run with it): likelihood ratios per item, per
//!    ability and per nature with stat points, the harness's prior taken out. They multiply this module's own prior:
//!    the points of a set are reweighed, and a set's weight follows how well its nature's points fit (`ev_points`,
//!    `ev_abilities`, `ev_items`).
//!  - without it, the harness's guesses that every closed-sheet state carries: its item chances (`harness_items`), its
//!    ability chances (`harness_abilities`) and the natures and points of its listed sets (`harness_points`).
//! `Belief::weigh` stays for any other likelihood a caller computes.
//!
//! **What their choices show** (`Record`, `choices=T`, off by default). The engine is told what each of their Pokémon did
//! on the turn it last chose for. A set that held a move the network thinks was clearly the one to click there, and did
//! not click it, becomes less likely; a Pokémon that repeats a move makes a Choice item likelier. `Record::observe` asks
//! the caller's network how likely each candidate move was against the one chosen, in the position as it stood, and
//! `Belief::read` weighs every set by the chance that it would have chosen as it did, to the power T.
//!
//! Use: `belief::worlds(&state, n, seed)` in place of `vgc::position::determinizations`: positions with weights, the book
//! named by `$MG_BOOK`. `belief::mirror` gives the same worlds as the other side sees them, our own sets drawn again from
//! what we have shown. Or hold a `Beliefs` yourself. Underneath, `Belief::new(&state, &book, &params)` is the belief and
//! `Belief::worlds` its draws as states with the other side's unknowns filled in and its four marked, which
//! `vgc::position::from_json` reads with nothing left to guess. Everything is decided by the seed.

use serde_json::{json, Value};
use std::collections::HashMap;
use std::sync::{Arc, Mutex, OnceLock};
use vgc::position::{determinizations, from_json, Position};
use vgc::dex::{dex, to_id};
use vgc::rng::Xoshiro;
use vgc::search::player::slot_keys;
use vgc::sim::choice::Choice;
use vgc::state::{Battle, RequestKind, NONE};
use vgc::usage::{parse_spread, usage, SpeciesUsage};

/// The knobs, set on the development teams (`results/belief/README.md` has the measurements).
#[derive(Clone, Debug)]
pub struct Params {
    /// A book team counts e^shared times more for each Pokémon it shares with the six we face.
    pub shared: f64,
    /// The share of the book part that ignores the teammates (every team of the Pokémon by its count).
    pub flat: f64,
    /// Book sets count like this many fewer: with n teams holding the Pokémon the book part gets n / (n + thin).
    pub thin: f64,
    /// Of the book part, how much goes to sets with another item, one other move, another nature.
    pub other_item: f64,
    pub other_move: f64,
    pub other_nature: f64,
    /// How many of the likeliest book sets get their one-change neighbours, and how many usage entries a change picks from.
    pub top_sets: usize,
    pub top_changes: usize,
    /// Sets drawn from the usage lists alone.
    pub usage_draws: usize,
    /// What is left of a Choice item's chance once two different moves were seen (it had to switch out in between).
    pub choice_two_moves: f64,
    /// Spreads kept per nature, and the share that goes to the usual spreads of any nature with this one's points.
    pub top_spreads: usize,
    pub loose_spreads: f64,
    /// Of a stone holder's stat points, the share taken from its Mega's own usage entry (the rest from the base forme's).
    pub mega_spreads: f64,
    /// Sets kept per Pokémon after the evidence (the likeliest).
    pub keep: usize,
    /// Every weight (of a set, and of its stat points) is raised to this power at the end. 1 keeps the chances honest (calibrated); above 1 leans on the likeliest
    /// sets, so a drawn world is the true one more often while the stated chances become overconfident.
    pub sharpen: f64,
    /// The share of the belief given to the harness's own guesses when the state carries them (`sets` on an entry, from
    /// `engine/harness/infer.js`): they have read the damage rolls, the move order and the items that did not trigger, which
    /// this module has not. 0 ignores them.
    pub harness: f64,
    /// How far this module's own sets are pulled towards the harness's item chances (`itemProbs` on an entry), which carry
    /// its evidence about items: each set's weight is multiplied by (harness's chance of its item / ours) to this power.
    /// 0 leaves them alone, 1 takes the harness's item chances over whole.
    pub harness_items: f64,
    /// The same pull towards the harness's ability chances (`abilityProbs`): an ability that would have announced itself.
    pub harness_abilities: f64,
    /// Without `evidence`: how far the stat points and nature of a set are pulled towards those of the harness's listed
    /// sets (its eight likeliest after damage and move order): a set's points count times (the listed sets' share with
    /// that nature and those points + `points_eps`) to this power. 0 leaves them alone.
    pub harness_points: f64,
    pub points_eps: f64,
    /// With `evidence` on an entry: the powers its likelihood ratios are raised to, for the nature and stat points, the
    /// ability and the item (1 takes them as they are, 0 ignores them), and the least a ratio can be (play that the
    /// harness could not explain should not rule a set out for good).
    pub ev_points: f64,
    pub ev_abilities: f64,
    pub ev_items: f64,
    pub ev_floor: f64,
    /// What their choices show (`Record`): the power on the chance that a set would have chosen as its Pokémon did.
    /// 0 leaves the choices unread.
    pub choices: f64,
    /// The least that chance can be for one choice: players do not choose as the network expects.
    pub choice_floor: f64,
}

impl Default for Params {
    fn default() -> Params {
        Params { shared: 2.0, flat: 0.03, thin: 3.0, other_item: 0.10, other_move: 0.12, other_nature: 0.10, top_sets: 40, top_changes: 8, usage_draws: 300, choice_two_moves: 0.3, top_spreads: 8, loose_spreads: 0.2, mega_spreads: 0.0, keep: 400, sharpen: 2.0, harness: 0.0, harness_items: 1.0, harness_abilities: 0.0, harness_points: 1.0, points_eps: 0.08, ev_points: 0.0, ev_abilities: 1.0, ev_items: 0.0, ev_floor: 1e-4, choices: 0.0, choice_floor: 0.05 }
    }
}

impl Params {
    /// `Params::default()` with `name=value` pairs laid over it (`shared=2.5,flat=0.01`), for tuning runs.
    pub fn parse(text: &str) -> Params {
        let mut p = Params::default();
        for kv in text.split(',') {
            let Some((k, v)) = kv.split_once('=') else { continue };
            let Ok(x) = v.trim().parse::<f64>() else { continue };
            match k.trim() {
                "shared" => p.shared = x,
                "flat" => p.flat = x,
                "thin" => p.thin = x,
                "other_item" => p.other_item = x,
                "other_move" => p.other_move = x,
                "other_nature" => p.other_nature = x,
                "top_sets" => p.top_sets = x as usize,
                "top_changes" => p.top_changes = x as usize,
                "usage_draws" => p.usage_draws = x as usize,
                "choice_two_moves" => p.choice_two_moves = x,
                "top_spreads" => p.top_spreads = x as usize,
                "loose_spreads" => p.loose_spreads = x,
                "keep" => p.keep = x as usize,
                "mega_spreads" => p.mega_spreads = x,
                "sharpen" => p.sharpen = x,
                "harness" => p.harness = x,
                "harness_items" => p.harness_items = x,
                "harness_abilities" => p.harness_abilities = x,
                "harness_points" => p.harness_points = x,
                "points_eps" => p.points_eps = x,
                "ev_points" => p.ev_points = x,
                "ev_abilities" => p.ev_abilities = x,
                "ev_items" => p.ev_items = x,
                "ev_floor" => p.ev_floor = x,
                "choices" => p.choices = x,
                "choice_floor" => p.choice_floor = x,
                _ => {}
            }
        }
        p
    }
}

/// One key for a Pokémon whatever forme the state names it by: the forme that sits in the team (a Mega's base).
pub fn key(species: &str) -> String {
    let id = to_id(species);
    let d = dex();
    let id = match d.species_id(&id) {
        Some(s) if d.sp(s).is_mega => d.species.iter().find(|b| b.megas.iter().any(|m| m.1 == s)).map_or(id.clone(), |b| b.id.clone()),
        _ => id,
    };
    if id == "floette" { "floetteeternal".into() } else { id }
}

/// A set without its stat points. Moves are sorted, everything is a Showdown id.
#[derive(Clone, Debug, PartialEq)]
pub struct Guess {
    pub w: f64,
    pub item: String,
    pub ability: String,
    pub nature: String,
    pub moves: Vec<String>,
}

impl Guess {
    fn id(&self) -> String {
        format!("{}|{}|{}|{}", self.item, self.ability, self.nature, self.moves.join(","))
    }
}

/// A whole set: a `Guess` with stat points (hp atk def spa spd spe).
#[derive(Clone, Debug, PartialEq)]
pub struct FullSet {
    pub w: f64,
    pub item: String,
    pub ability: String,
    pub nature: String,
    pub moves: Vec<String>,
    pub sp: [u8; 6],
}

/// Real teams: which whole sets people run, and with which teammates.
#[derive(Default)]
pub struct Book {
    sets: Vec<(String, Guess)>,
    /// Each team: its sets and how many players had it.
    teams: Vec<(Vec<u32>, f64)>,
    /// Pokémon -> (team, set) wherever it appears.
    on: HashMap<String, Vec<(u32, u32)>>,
    /// Priors already worked out, by Pokémon, six and knobs: the six stay the same for a whole game.
    made: Mutex<HashMap<String, Arc<Vec<Guess>>>>,
}

impl Book {
    /// No real teams: the usage lists alone.
    pub fn empty() -> Book {
        Book::default()
    }

    /// From the JSON of `engine/data/teams_md.json` (or `engine/tools/held_book.js`'s copy of it without the teams of a test):
    /// name lists `pokemon`, `items`, `abilities`, `natures`, `moves`; `sets` as indexes into them
    /// `[pokemon, item, ability, nature, moves...]`; `teams` as six indexes into `sets` and a count.
    pub fn from_value(v: &Value) -> Result<Book, String> {
        let names = |k: &str| -> Result<Vec<String>, String> { Ok(v.get(k).and_then(|x| x.as_array()).ok_or(format!("book: no {k}"))?.iter().map(|x| to_id(x.as_str().unwrap_or(""))).collect()) };
        let (pokemon, items, abilities, natures, moves) = (names("pokemon")?, names("items")?, names("abilities")?, names("natures")?, names("moves")?);
        let mut b = Book::default();
        for s in v.get("sets").and_then(|x| x.as_array()).ok_or("book: no sets")? {
            let ix: Vec<usize> = s.as_array().ok_or("book: a set is not a list")?.iter().map(|x| x.as_u64().unwrap_or(0) as usize).collect();
            if ix.len() < 4 {
                return Err("book: a set is too short".into());
            }
            let name = |l: &Vec<String>, i: usize| l.get(i).cloned().ok_or_else(|| "book: an index is out of range".to_string());
            let mut m: Vec<String> = ix[4..].iter().map(|&i| name(&moves, i)).collect::<Result<_, _>>()?;
            m.sort();
            m.dedup();
            b.sets.push((key(&name(&pokemon, ix[0])?), Guess { w: 1.0, item: name(&items, ix[1])?, ability: name(&abilities, ix[2])?, nature: name(&natures, ix[3])?, moves: m }));
        }
        for t in v.get("teams").and_then(|x| x.as_array()).ok_or("book: no teams")? {
            let ix: Vec<u64> = t.as_array().ok_or("book: a team is not a list")?.iter().map(|x| x.as_u64().unwrap_or(0)).collect();
            let n = ix.len().min(6);
            let sets: Vec<u32> = ix[..n].iter().map(|&i| i as u32).collect();
            if sets.iter().any(|&i| i as usize >= b.sets.len()) {
                return Err("book: a team names a set that is not there".into());
            }
            let team = b.teams.len() as u32;
            for &s in &sets {
                b.on.entry(b.sets[s as usize].0.clone()).or_default().push((team, s));
            }
            b.teams.push((sets, ix.get(6).map_or(1.0, |&c| c.max(1) as f64)));
        }
        Ok(b)
    }

    pub fn load(path: &str) -> Result<Book, String> {
        let text = std::fs::read_to_string(path).map_err(|e| format!("{path}: {e}"))?;
        Book::from_value(&serde_json::from_str(&text).map_err(|e| format!("{path}: {e}"))?)
    }

    pub fn teams(&self) -> usize {
        self.teams.len()
    }

    /// The book's sets of a Pokémon in a team of these six (keys), weights summing to 1, and how many teams hold it.
    pub fn sets(&self, species: &str, six: &[String], p: &Params) -> (Vec<Guess>, f64) {
        let Some(mine) = self.on.get(species) else { return (vec![], 0.0) };
        let total: f64 = mine.iter().map(|x| self.teams[x.0 as usize].1).sum();
        let mut near: HashMap<u32, f64> = HashMap::new();
        let mut close = 0.0;
        for &(team, set) in mine {
            let t = &self.teams[team as usize];
            let mut others: Vec<&str> = t.0.iter().map(|&s| self.sets[s as usize].0.as_str()).filter(|k| *k != species && six.iter().any(|x| x == k)).collect();
            others.sort();
            others.dedup();
            let w = t.1 * (p.shared * others.len() as f64).exp();
            close += w;
            *near.entry(set).or_default() += w;
        }
        let mut flat: HashMap<u32, f64> = HashMap::new();
        for &(team, set) in mine {
            *flat.entry(set).or_default() += self.teams[team as usize].1;
        }
        let mut out: Vec<Guess> = flat.iter().map(|(&set, &n)| Guess { w: (1.0 - p.flat) * near[&set] / close + p.flat * n / total, ..self.sets[set as usize].1.clone() }).collect();
        merge(&mut out);
        (out, total)
    }
}

/// Adds up equal sets, drops the empty ones, sorts by weight (ties by name, so the order never depends on a hash) and makes the weights sum to 1.
fn merge(list: &mut Vec<Guess>) {
    let mut at: HashMap<String, usize> = HashMap::new();
    let mut out: Vec<Guess> = vec![];
    for g in list.drain(..) {
        if !(g.w > 0.0) {
            continue;
        }
        match at.get(&g.id()) {
            Some(&i) => out[i].w += g.w,
            None => {
                at.insert(g.id(), out.len());
                out.push(g);
            }
        }
    }
    out.sort_by(|a, b| b.w.total_cmp(&a.w).then_with(|| a.id().cmp(&b.id())));
    let tot: f64 = out.iter().map(|g| g.w).sum();
    for g in out.iter_mut() {
        g.w /= tot;
    }
    *list = out;
}

/// Makes the weights sum to 1.
fn unit(list: &mut [Guess]) {
    let tot: f64 = list.iter().map(|g| g.w).sum();
    for g in list.iter_mut() {
        g.w /= tot;
    }
}

fn pick<'a, T>(list: &'a [(T, f64)], r: &mut Xoshiro) -> Option<&'a T> {
    let tot: f64 = list.iter().map(|x| x.1.max(0.0)).sum();
    if !(tot > 0.0) {
        return None;
    }
    let mut u = r.next_f64() * tot;
    for x in list {
        if u < x.1.max(0.0) {
            return Some(&x.0);
        }
        u -= x.1.max(0.0);
    }
    list.iter().rev().find(|x| x.1 > 0.0).map(|x| &x.0)
}

fn hash(text: &str) -> u64 {
    text.bytes().fold(0xcbf29ce484222325u64, |h, b| (h ^ b as u64).wrapping_mul(0x100000001b3))
}

/// A usage list with ids for names, only what this regulation has.
fn ids(list: &[(String, f64)], ok: impl Fn(&str) -> bool) -> Vec<(String, f64)> {
    list.iter().map(|(k, w)| (to_id(k), *w)).filter(|(k, w)| *w > 0.0 && ok(k)).collect()
}

struct Lists {
    items: Vec<(String, f64)>,
    abilities: Vec<(String, f64)>,
    moves: Vec<(String, f64)>,
    natures: Vec<(String, f64)>,
}

fn lists(u: &SpeciesUsage, species: &str) -> Lists {
    let d = dex();
    let legal: Vec<String> = d.species_id(species).map(|s| d.sp(s).abilities.iter().map(|&a| d.ability(a).id.clone()).collect()).unwrap_or_default();
    let mut abilities = ids(&u.abilities, |a| legal.is_empty() || legal.iter().any(|x| x == a));
    if abilities.is_empty() {
        abilities = legal.iter().map(|a| (a.clone(), 1.0)).collect();
    }
    let mut natures: Vec<(String, f64)> = vec![];
    for (s, w) in &u.spreads {
        if let Some((n, _)) = parse_spread(s) {
            let n = to_id(&n);
            match natures.iter_mut().find(|x| x.0 == n) {
                Some(x) => x.1 += w,
                None => natures.push((n, *w)),
            }
        }
    }
    Lists { items: ids(&u.items, |i| d.item_id(i).is_some()), abilities, moves: ids(&u.moves, |m| d.move_id(m).is_some()), natures }
}

/// Sets drawn from the usage lists alone, each part apart (moves without repeats, by how often each is run).
fn from_usage(l: &Lists, species: &str, draws: usize) -> Vec<Guess> {
    let mut r = Xoshiro::new(hash(species));
    let mut out = vec![];
    for _ in 0..draws {
        let mut pool = l.moves.clone();
        let mut moves = vec![];
        while moves.len() < 4 {
            let Some(m) = pick(&pool, &mut r).cloned() else { break };
            pool.retain(|x| x.0 != m);
            moves.push(m);
        }
        moves.sort();
        let Some(ability) = pick(&l.abilities, &mut r).cloned() else { break };
        out.push(Guess { w: 1.0, item: pick(&l.items, &mut r).cloned().unwrap_or_default(), ability, nature: pick(&l.natures, &mut r).cloned().unwrap_or_else(|| "serious".into()), moves });
    }
    merge(&mut out);
    out
}

/// The sets one change away from the likeliest book sets: (another item, one other move, another nature), each list summing to 1.
fn changed(book: &[Guess], l: &Lists, p: &Params) -> [Vec<Guess>; 3] {
    let mut out = [vec![], vec![], vec![]];
    for g in book.iter().take(p.top_sets) {
        let items: Vec<&(String, f64)> = l.items.iter().filter(|x| x.0 != g.item).take(p.top_changes).collect();
        let tot: f64 = items.iter().map(|x| x.1).sum();
        for (i, w) in items.iter().map(|x| (&x.0, x.1)) {
            out[0].push(Guess { w: g.w * w / tot, item: i.clone(), ..g.clone() });
        }
        let moves: Vec<&(String, f64)> = l.moves.iter().filter(|x| !g.moves.contains(&x.0)).take(p.top_changes).collect();
        let tot: f64 = moves.iter().map(|x| x.1).sum();
        // the move that goes: more likely one the Pokémon runs less often
        let keep = |m: &String| l.moves.iter().find(|x| &x.0 == m).map_or(0.05, |x| x.1.clamp(0.05, 0.98));
        let gone: f64 = g.moves.iter().map(|m| 1.0 - keep(m)).sum();
        for (m, w) in moves.iter().map(|x| (&x.0, x.1)) {
            for out_move in &g.moves {
                let mut ms: Vec<String> = g.moves.iter().filter(|x| *x != out_move).cloned().collect();
                ms.push(m.clone());
                ms.sort();
                out[1].push(Guess { w: g.w * w / tot * (1.0 - keep(out_move)) / gone, moves: ms, ..g.clone() });
            }
        }
        let natures: Vec<&(String, f64)> = l.natures.iter().filter(|x| x.0 != g.nature).take(p.top_changes).collect();
        let tot: f64 = natures.iter().map(|x| x.1).sum();
        for (n, w) in natures.iter().map(|x| (&x.0, x.1)) {
            out[2].push(Guess { w: g.w * w / tot, nature: n.clone(), ..g.clone() });
        }
    }
    for list in out.iter_mut() {
        merge(list);
    }
    out
}

/// The prior over one Pokémon's sets before anything is revealed. Empty when neither the book nor the usage lists know it.
/// Kept by the book once worked out (a few milliseconds the first time).
pub fn prior(species: &str, six: &[String], book: &Book, p: &Params) -> Arc<Vec<Guess>> {
    let mut mates: Vec<&str> = six.iter().map(|x| x.as_str()).collect();
    mates.sort();
    let id = format!("{species}|{}|{:?}", mates.join(","), p);
    if let Some(x) = book.made.lock().unwrap().get(&id) {
        return x.clone();
    }
    let out = Arc::new(build_prior(species, six, book, p));
    let mut made = book.made.lock().unwrap();
    if made.len() > 4096 {
        made.clear();
    }
    made.insert(id, out.clone());
    out
}

fn build_prior(species: &str, six: &[String], book: &Book, p: &Params) -> Vec<Guess> {
    let (real, n) = book.sets(species, six, p);
    let l = usage().get_or_base(species).map(|u| lists(u, species));
    let mut out = vec![];
    let book_share = match (&l, real.is_empty()) {
        (_, true) => 0.0,
        (None, false) => 1.0,
        (Some(_), false) => n / (n + p.thin),
    };
    if let Some(l) = &l {
        let loose = from_usage(l, species, p.usage_draws);
        if !real.is_empty() {
            let [items, moves, natures] = changed(&real, l, p);
            let parts = [(items, p.other_item), (moves, p.other_move), (natures, p.other_nature)];
            let kept = 1.0 - parts.iter().filter(|x| !x.0.is_empty()).map(|x| x.1).sum::<f64>();
            out.extend(real.iter().map(|g| Guess { w: g.w * book_share * kept, ..g.clone() }));
            for (list, share) in parts {
                out.extend(list.into_iter().map(|g| Guess { w: g.w * book_share * share, ..g }));
            }
        }
        out.extend(loose.into_iter().map(|g| Guess { w: g.w * (1.0 - book_share), ..g }));
    } else {
        out = real;
    }
    merge(&mut out);
    out
}

/// The stat points people give this Pokémon with this nature (and item: a Mega's own spreads when it holds the stone).
pub fn spreads(species: &str, item: &str, nature: &str, p: &Params) -> Vec<([u8; 6], f64)> {
    let d = dex();
    let mut all: Vec<(String, [u8; 6], f64)> = vec![];
    let mut add = |u: &SpeciesUsage, share: f64| {
        if !(share > 0.0) {
            return;
        }
        let tot: f64 = u.spreads.iter().map(|x| x.1).sum();
        for (s, w) in &u.spreads {
            if let Some((n, sp)) = parse_spread(s) {
                all.push((to_id(&n), sp, share * w / tot.max(1e-9)));
            }
        }
    };
    let mega = d.species_id(species).and_then(|s| d.item_id(item).and_then(|i| d.sp(s).megas.iter().find(|m| m.0 == i))).and_then(|m| usage().get(&d.sp(m.1).id));
    match (usage().get_or_base(species), mega) {
        (Some(b), Some(m)) => {
            add(b, 1.0 - p.mega_spreads);
            add(m, p.mega_spreads);
        }
        (Some(b), None) => add(b, 1.0),
        (None, Some(m)) => add(m, 1.0),
        (None, None) => {}
    }
    let gather = |f: &dyn Fn(&str) -> bool| -> Vec<([u8; 6], f64)> {
        let mut out: Vec<([u8; 6], f64)> = vec![];
        for (n, sp, w) in &all {
            if f(n) {
                match out.iter_mut().find(|x| x.0 == *sp) {
                    Some(x) => x.1 += w,
                    None => out.push((*sp, *w)),
                }
            }
        }
        out.sort_by(|a, b| b.1.total_cmp(&a.1).then_with(|| a.0.cmp(&b.0)));
        out.truncate(p.top_spreads);
        let tot: f64 = out.iter().map(|x| x.1).sum();
        out.iter().filter(|_| tot > 0.0).map(|x| (x.0, x.1 / tot)).collect()
    };
    let exact = gather(&|n| n == nature);
    let any = gather(&|_| true);
    let mut out: Vec<([u8; 6], f64)> = vec![];
    let share = if exact.is_empty() { 1.0 } else { p.loose_spreads };
    for (list, s) in [(exact, 1.0 - share), (any, share)] {
        for (sp, w) in list {
            match out.iter_mut().find(|x| x.0 == sp) {
                Some(x) => x.1 += w * s,
                None => out.push((sp, w * s)),
            }
        }
    }
    if out.is_empty() {
        // nothing known: a plain fast attacker's points on its better attacking stat
        let physical = d.species_id(species).map_or(true, |s| d.sp(s).base[1] >= d.sp(s).base[3]);
        out.push((if physical { [2, 32, 0, 0, 0, 32] } else { [2, 0, 0, 32, 0, 32] }, 1.0));
    }
    // leaning on the likeliest, as for the sets
    let top = out.iter().map(|x| x.1).fold(0.0, f64::max);
    for x in out.iter_mut() {
        x.1 = (x.1 / top).powf(p.sharpen);
    }
    let tot: f64 = out.iter().map(|x| x.1).sum();
    for x in out.iter_mut() {
        x.1 /= tot;
    }
    out.sort_by(|a, b| b.1.total_cmp(&a.1).then_with(|| a.0.cmp(&b.0)));
    out
}

/// What is believed about one entry of the other side's list.
#[derive(Clone, Debug)]
pub struct Mon {
    /// The Pokémon's key (`key`), and whether it has been seen on the field.
    pub species: String,
    pub revealed: bool,
    /// The chance that an unseen one was brought, as the state gives it.
    pub brought: f64,
    /// What the state knows: the item (None while hidden; "" when it has none now), the ability, the moves seen.
    pub item: Option<String>,
    pub ability: Option<String>,
    pub seen: Vec<String>,
    /// The sets still possible, likeliest first, weights summing to 1. Empty when nothing is known of the Pokémon: the
    /// state's entry is then left as it is.
    pub guesses: Vec<Guess>,
    /// The harness's own guesses at this entry, when the state has them: whole sets, weights summing to 1.
    pub harness: Vec<FullSet>,
    /// What play has shown of the nature and stat points: likelihoods by (nature, points), already raised to their
    /// power, and what a nature and points outside the table get when no listed points of that nature are near
    /// (`None`: the nearest listed points of the nature answer, then the table's middle value).
    pub points: Vec<(String, [u8; 6], f64)>,
    pub points_else: Option<f64>,
}

/// The middle value of a table of likelihoods: what an entry the table does not list is given.
fn middle(values: impl Iterator<Item = f64>) -> f64 {
    let mut v: Vec<f64> = values.collect();
    v.sort_by(|a, b| a.total_cmp(b));
    if v.is_empty() { 1.0 } else { v[v.len() / 2] }
}

impl Mon {
    /// The likelihood of what play showed for this nature and these points (1 when play has shown nothing).
    pub fn fit(&self, nature: &str, sp: &[u8; 6]) -> f64 {
        if self.points.is_empty() {
            return 1.0;
        }
        if let Some(x) = self.points.iter().find(|x| x.0 == nature && x.1 == *sp) {
            return x.2;
        }
        if let Some(e) = self.points_else {
            return e;
        }
        let far = |x: &&(String, [u8; 6], f64)| x.1.iter().zip(sp).map(|(a, b)| (*a as i32 - *b as i32).abs()).sum::<i32>();
        match self.points.iter().filter(|x| x.0 == nature).min_by_key(far) {
            Some(x) => x.2,
            None => middle(self.points.iter().map(|x| x.2)),
        }
    }

    /// The stat points of a set with this item and nature, after what play showed: chances summing to 1, and how well
    /// the nature's usual points fit what was seen (the factor its sets' weights take).
    pub fn spreads(&self, item: &str, nature: &str, p: &Params) -> (Vec<([u8; 6], f64)>, f64) {
        let mut out = spreads(&self.species, item, nature, p);
        if self.points.is_empty() {
            return (out, 1.0);
        }
        let fits: Vec<f64> = out.iter().map(|x| self.fit(nature, &x.0)).collect();
        let tot: f64 = out.iter().zip(&fits).map(|(x, f)| x.1 * f).sum();
        if !(tot > 0.0) {
            return (out, 0.0);
        }
        for (x, f) in out.iter_mut().zip(&fits) {
            x.1 *= f / tot;
        }
        out.sort_by(|a, b| b.1.total_cmp(&a.1).then_with(|| a.0.cmp(&b.0)));
        (out, tot)
    }
}

/// One whole guess at the other side: which entries they brought, and a set for every entry.
#[derive(Clone, Debug, PartialEq)]
pub struct World {
    pub brought: Vec<usize>,
    pub sets: Vec<Option<FullSet>>,
}

pub struct Belief {
    /// The other side's index in the state's `sides`.
    pub side: usize,
    pub mons: Vec<Mon>,
    /// Every way to fill the unseen places with its chance, when the state's `backs` gives them.
    backs: Vec<(Vec<usize>, f64)>,
    size: usize,
    preview: bool,
    p: Params,
}

fn text<'a>(v: &'a Value, k: &str) -> &'a str {
    v.get(k).and_then(|x| x.as_str()).unwrap_or("")
}

impl Belief {
    /// The belief for the side the engine does not play, from one state.
    pub fn new(state: &Value, book: &Book, p: &Params) -> Result<Belief, String> {
        let d = dex();
        let me = state.get("side").and_then(|x| x.as_u64()).unwrap_or(0).min(1) as usize;
        let side = 1 - me;
        let theirs = state.get("sides").and_then(|x| x.get(side)).ok_or("no sides")?;
        let list = theirs.get("pokemon").and_then(|x| x.as_array()).ok_or("no pokemon")?;
        let base = |e: &Value| key(if text(e, "baseSpecies").is_empty() { text(e, "species") } else { text(e, "baseSpecies") });
        let six: Vec<String> = list.iter().map(base).collect();
        let mut mons: Vec<Mon> = vec![];
        for e in list {
            let species = base(e);
            let revealed = e.get("revealed").and_then(|x| x.as_bool()).unwrap_or(true) || e.get("active").map_or(false, |a| !a.is_null()) || e.get("fainted").and_then(|x| x.as_bool()).unwrap_or(false);
            let item = Some(text(e, "item")).filter(|i| *i != "?" && e.get("item").is_some()).map(to_id);
            // a Mega shows the Mega's ability: nothing about the set's own
            let mega_now = d.species_id(text(e, "species")).map_or(false, |s| d.sp(s).is_mega);
            let ability = Some(to_id(text(e, "ability"))).filter(|a| !a.is_empty() && !mega_now);
            let seen: Vec<String> = e.get("moves").and_then(|x| x.as_array()).into_iter().flatten().filter_map(|m| m.as_str()).map(to_id).filter(|m| d.move_id(m).is_some()).collect();
            // the stone a Mega on the field must hold, when the state does not name the item
            let stone = if mega_now && item.is_none() {
                d.species_id(&species).and_then(|b| d.sp(b).megas.iter().find(|m| Some(m.1) == d.species_id(text(e, "species")))).map(|m| d.item(m.0).id.clone())
            } else {
                None
            };
            let all = prior(&species, &six, book, p);
            let fits = |g: &Guess| -> f64 {
                if seen.iter().any(|m| !g.moves.contains(m)) || ability.as_ref().is_some_and(|a| *a != g.ability) {
                    return 0.0;
                }
                match (&item, &stone) {
                    (Some(i), _) if !i.is_empty() && *i != g.item => return 0.0,
                    (None, Some(s)) if *s != g.item => return 0.0,
                    _ => {}
                }
                if item.is_some() {
                    return 1.0;
                }
                let status = seen.iter().any(|m| d.move_id(m).is_some_and(|m| d.mv(m).is_status()));
                if g.item == "assaultvest" && status {
                    return 0.0;
                }
                if seen.len() >= 2 && d.item_id(&g.item).is_some_and(|i| d.item(i).is_choice) {
                    return p.choice_two_moves;
                }
                1.0
            };
            let mut guesses: Vec<Guess> = all.iter().filter_map(|g| Some(fits(g)).filter(|f| *f > 0.0).map(|f| Guess { w: g.w * f, ..g.clone() })).collect();
            if guesses.iter().map(|g| g.w).sum::<f64>() > 1e-9 {
                // the prior is sorted and has no set twice; only a Choice item's discount can change the order
                guesses.sort_by(|a, b| b.w.total_cmp(&a.w));
            } else {
                // nothing fits: bend the likeliest sets to what was seen
                let freq = usage().get_or_base(&species).map(|u| ids(&u.moves, |_| true)).unwrap_or_default();
                let often = |m: &String| freq.iter().find(|x| &x.0 == m).map_or(0.0, |x| x.1);
                guesses = all.iter().take(60).cloned().collect();
                for g in guesses.iter_mut() {
                    if let Some(a) = &ability {
                        g.ability = a.clone();
                    }
                    if let Some(i) = item.as_ref().filter(|i| !i.is_empty()).or(stone.as_ref()) {
                        g.item = i.clone();
                    }
                    let mut rest: Vec<String> = g.moves.iter().filter(|m| !seen.contains(m)).cloned().collect();
                    rest.sort_by(|a, b| often(b).total_cmp(&often(a)).then_with(|| a.cmp(b)));
                    let mut moves: Vec<String> = seen.iter().take(4).cloned().collect();
                    moves.extend(rest.into_iter().take(4usize.saturating_sub(moves.len())));
                    moves.sort();
                    moves.dedup();
                    g.moves = moves;
                    g.w *= fits(g).max(1e-6);
                }
                merge(&mut guesses);
            }
            guesses.truncate(p.keep.max(1));
            // what play has shown (see the head of this file): first the harness's whole sets, then the tables
            let mut harness: Vec<FullSet> = vec![];
            for h in e.get("sets").and_then(|x| x.as_array()).into_iter().flatten() {
                let moves: Vec<String> = h.get("moves").and_then(|x| x.as_array()).into_iter().flatten().filter_map(|m| m.as_str()).map(to_id).collect();
                let w = h.get("w").and_then(|x| x.as_f64()).unwrap_or(0.0);
                if !(w > 0.0) || moves.is_empty() || d.item_id(text(h, "item")).is_none() && !text(h, "item").is_empty() || d.ability_id(text(h, "ability")).is_none() {
                    continue;
                }
                let mut sp = [0u8; 6];
                for (k, name) in ["hp", "atk", "def", "spa", "spd", "spe"].iter().enumerate() {
                    sp[k] = h.get("sp").and_then(|x| x.get(*name)).and_then(|x| x.as_u64()).unwrap_or(0).min(32) as u8;
                }
                harness.push(FullSet { w, item: to_id(text(h, "item")), ability: to_id(text(h, "ability")), nature: to_id(text(h, "nature")), moves, sp });
            }
            let tot: f64 = harness.iter().map(|h| h.w).sum();
            for h in harness.iter_mut() {
                h.w /= tot;
            }
            let ev = e.get("evidence");
            let table = |k: &str, power: f64| -> Option<(HashMap<String, f64>, f64)> {
                let t = ev?.get(k)?.as_object().filter(|_| power > 0.0)?;
                let m: HashMap<String, f64> = t.iter().filter_map(|(k, v)| Some((to_id(k), v.as_f64()?.max(p.ev_floor).powf(power)))).collect();
                let mid = middle(m.values().copied());
                Some((m, mid)).filter(|x| !x.0.is_empty())
            };
            let mut me = Mon { species: species.clone(), revealed, brought: 0.0, item: item.clone(), ability: ability.clone(), seen: seen.clone(), guesses: vec![], harness: vec![], points: vec![], points_else: None };
            if let Some(list) = ev.and_then(|x| x.get("spread")).and_then(|x| x.as_array()).filter(|_| p.ev_points > 0.0) {
                for x in list {
                    let sp: Vec<u8> = x.get(1).and_then(|s| s.as_array()).into_iter().flatten().map(|v| v.as_u64().unwrap_or(0).min(32) as u8).collect();
                    if let (Some(n), Ok(sp), Some(l)) = (x.get(0).and_then(|n| n.as_str()), <[u8; 6]>::try_from(sp), x.get(2).and_then(|l| l.as_f64())) {
                        me.points.push((to_id(n), sp, l.max(p.ev_floor).powf(p.ev_points)));
                    }
                }
            } else if p.harness_points > 0.0 && !harness.is_empty() && revealed && text(state, "request") != "teampreview" {
                for h in &harness {
                    match me.points.iter_mut().find(|x| x.0 == h.nature && x.1 == h.sp) {
                        Some(x) => x.2 += h.w,
                        None => me.points.push((h.nature.clone(), h.sp, h.w)),
                    }
                }
                for x in me.points.iter_mut() {
                    x.2 = (x.2 + p.points_eps).powf(p.harness_points);
                }
                me.points_else = Some(p.points_eps.powf(p.harness_points));
            }
            if !me.points.is_empty() {
                let mut memo: HashMap<(bool, &str), f64> = HashMap::new();
                let stone = |i: &str| d.item_id(i).is_some_and(|i| d.species_id(&species).is_some_and(|s| d.sp(s).megas.iter().any(|m| m.0 == i)));
                let fit: Vec<f64> = guesses.iter().map(|g| *memo.entry((stone(&g.item), g.nature.as_str())).or_insert_with(|| me.spreads(&g.item, &g.nature, p).1)).collect();
                if guesses.iter().zip(&fit).map(|(g, f)| g.w * f).sum::<f64>() > 0.0 {
                    for (g, f) in guesses.iter_mut().zip(&fit) {
                        g.w *= f;
                    }
                }
            }
            for (k, power, of) in [("ability", p.ev_abilities, 0), ("item", p.ev_items, 1)] {
                if (of == 0 && ability.is_some()) || (of == 1 && item.is_some()) {
                    continue;
                }
                if let Some((m, mid)) = table(k, power) {
                    let l = |g: &Guess| *m.get(if of == 0 { &g.ability } else { &g.item }).unwrap_or(&mid);
                    if guesses.iter().map(|g| g.w * l(g)).sum::<f64>() > 0.0 {
                        for g in guesses.iter_mut() {
                            g.w *= l(g);
                        }
                    }
                }
            }
            guesses.retain(|g| g.w > 0.0);
            guesses.sort_by(|a, b| b.w.total_cmp(&a.w));
            let ev_items = p.ev_items > 0.0 && ev.and_then(|x| x.get("item")).is_some();
            if let Some(theirs) = e.get("abilityProbs").and_then(|x| x.as_object()).filter(|_| p.harness_abilities > 0.0 && ability.is_none()) {
                unit(&mut guesses);
                let mut ours: HashMap<&str, f64> = HashMap::new();
                for g in &guesses {
                    *ours.entry(g.ability.as_str()).or_default() += g.w;
                }
                let pull: HashMap<String, f64> = ours.iter().map(|(i, w)| (i.to_string(), ((theirs.get(*i).and_then(|x| x.as_f64()).unwrap_or(0.0) + 0.02) / (w + 0.02)).powf(p.harness_abilities))).collect();
                for g in guesses.iter_mut() {
                    g.w *= pull[&g.ability];
                }
                guesses.sort_by(|a, b| b.w.total_cmp(&a.w));
            }
            if let Some(theirs) = e.get("itemProbs").filter(|_| !ev_items).and_then(|x| x.as_object()).filter(|_| p.harness_items > 0.0 && item.is_none()) {
                unit(&mut guesses);
                let mut ours: HashMap<&str, f64> = HashMap::new();
                for g in &guesses {
                    *ours.entry(g.item.as_str()).or_default() += g.w;
                }
                let pull: HashMap<String, f64> = ours.iter().map(|(i, w)| (i.to_string(), ((theirs.get(*i).and_then(|x| x.as_f64()).unwrap_or(0.0) + 0.02) / (w + 0.02)).powf(p.harness_items))).collect();
                for g in guesses.iter_mut() {
                    g.w *= pull[&g.item];
                }
                guesses.sort_by(|a, b| b.w.total_cmp(&a.w));
            }
            let top = guesses.first().map_or(1.0, |g| g.w);
            for g in guesses.iter_mut() {
                g.w = (g.w / top).powf(p.sharpen);
            }
            unit(&mut guesses);
            let brought = e.get("brought").and_then(|x| x.as_f64()).unwrap_or(if revealed { 1.0 } else { 0.5 });
            mons.push(Mon { brought, guesses, harness, ..me });
        }
        // Item Clause, the part that is certain: an item seen on one of them is on no other
        let held: Vec<(usize, String)> = mons.iter().enumerate().filter_map(|(i, m)| m.item.clone().filter(|x| !x.is_empty()).map(|x| (i, x))).collect();
        for (i, m) in mons.iter_mut().enumerate() {
            if m.item.is_some() {
                continue;
            }
            let free = |g: &Guess| !held.iter().any(|(j, x)| *j != i && *x == g.item);
            if m.guesses.iter().any(|g| free(g)) {
                m.guesses.retain(|g| free(g));
                unit(&mut m.guesses);
            }
        }
        let backs = theirs.get("backs").and_then(|b| b.as_array()).into_iter().flatten().filter_map(|c| {
            let own: Vec<usize> = c.get(0)?.as_array()?.iter().filter_map(|x| x.as_u64()).map(|x| x as usize).collect();
            Some((own, c.get(1)?.as_f64()?)).filter(|c| c.1 > 0.0 && c.0.iter().all(|&i| i < mons.len() && !mons[i].revealed))
        });
        let size = state.get("teamSize").and_then(|x| x.as_u64()).unwrap_or(4).clamp(1, 6) as usize;
        let seen = mons.iter().filter(|m| m.revealed).count();
        let backs = backs.filter(|c| seen + c.0.len() == size).collect();
        Ok(Belief { side, mons, backs, size, preview: text(state, "request") == "teampreview", p: p.clone() })
    }

    /// Multiplies the weight of every set of entry `i` by `likelihood(set)`: evidence this module does not read itself
    /// (damage dealt and taken, who moved first, an item that did not trigger). A likelihood of 0 for all of them is ignored.
    pub fn weigh(&mut self, i: usize, likelihood: impl Fn(&Guess) -> f64) {
        let m = &mut self.mons[i];
        if m.guesses.iter().map(|g| g.w * likelihood(g).max(0.0)).sum::<f64>() > 0.0 {
            for g in m.guesses.iter_mut() {
                g.w *= likelihood(g).max(0.0);
            }
            merge(&mut m.guesses);
        }
    }

    /// Weighs every set by the chance that it would have chosen as its Pokémon did (`Record`), to the power `choices`.
    pub fn read(&mut self, rec: &Record) {
        if !(self.p.choices > 0.0) || rec.seen.is_empty() {
            return;
        }
        let p = self.p.clone();
        for i in 0..self.mons.len() {
            let species = self.mons[i].species.clone();
            if rec.seen.iter().any(|c| c.species == species) {
                self.weigh(i, |g| rec.likelihood(&species, g, &p));
            }
        }
    }

    /// How much of entry `i`'s belief the harness's guesses get: `Params::harness` where the state has them (all of it when
    /// this module knows nothing of the Pokémon).
    fn lean(&self, i: usize) -> f64 {
        let m = &self.mons[i];
        if m.harness.is_empty() { 0.0 } else if m.guesses.is_empty() { 1.0 } else { self.p.harness.clamp(0.0, 1.0) }
    }

    fn chance(&self, i: usize, own: impl Fn(&Guess) -> bool, theirs: impl Fn(&FullSet) -> bool) -> f64 {
        let (m, lean) = (&self.mons[i], self.lean(i));
        (1.0 - lean) * m.guesses.iter().filter(|g| own(g)).map(|g| g.w).sum::<f64>() + lean * m.harness.iter().filter(|h| theirs(h)).map(|h| h.w).sum::<f64>()
    }

    /// The chance that entry `i` holds this item / has this ability / knows this move.
    pub fn item(&self, i: usize, item: &str) -> f64 {
        self.chance(i, |g| g.item == item, |h| h.item == item)
    }
    pub fn ability(&self, i: usize, ability: &str) -> f64 {
        self.chance(i, |g| g.ability == ability, |h| h.ability == ability)
    }
    pub fn knows(&self, i: usize, mv: &str) -> f64 {
        self.chance(i, |g| g.moves.iter().any(|m| m == mv), |h| h.moves.iter().any(|m| m == mv))
    }

    /// The whole sets of entry `i` with their stat points, likeliest first, at most `k`; weights are true chances (they sum to
    /// less than 1 when `k` cuts the list).
    pub fn sets(&self, i: usize, k: usize) -> Vec<FullSet> {
        let m = &self.mons[i];
        let lean = self.lean(i);
        let mut out: Vec<FullSet> = m.harness.iter().filter(|_| lean > 0.0).map(|h| FullSet { w: h.w * lean, ..h.clone() }).collect();
        for g in &m.guesses {
            for (sp, w) in m.spreads(&g.item, &g.nature, &self.p).0 {
                out.push(FullSet { w: (1.0 - lean) * g.w * w, item: g.item.clone(), ability: g.ability.clone(), nature: g.nature.clone(), moves: g.moves.clone(), sp });
            }
        }
        out.sort_by(|a, b| b.w.total_cmp(&a.w));
        out.truncate(k);
        out
    }

    /// One world drawn from the belief: who was brought (the seen, then the unseen by `backs` or by their chances), and a set
    /// for every entry, no two of them with the same item.
    pub fn sample(&self, r: &mut Xoshiro) -> World {
        let n = self.mons.len();
        let mut brought: Vec<usize> = (0..n).filter(|&i| self.mons[i].revealed).collect();
        if self.preview || n <= self.size {
            brought = (0..n).collect();
        } else if let Some(own) = pick(&self.backs, r) {
            brought.extend(own);
        } else {
            let mut pool: Vec<(usize, f64)> = (0..n).filter(|&i| !self.mons[i].revealed).map(|i| (i, self.mons[i].brought.max(0.01))).collect();
            while brought.len() < self.size && !pool.is_empty() {
                let i = *pick(&pool, r).unwrap();
                pool.retain(|x| x.0 != i);
                brought.push(i);
            }
        }
        brought.sort();
        // sets: those in play first, then the rest, each among the items still free
        let mut order: Vec<usize> = brought.clone();
        order.extend((0..n).filter(|i| !brought.contains(i)));
        let mut taken: Vec<String> = self.mons.iter().filter_map(|m| m.item.clone()).filter(|i| !i.is_empty()).collect();
        let mut sets: Vec<Option<FullSet>> = vec![None; n];
        for i in order {
            let m = &self.mons[i];
            let set = if r.next_f64() < self.lean(i) {
                let free: Vec<(&FullSet, f64)> = m.harness.iter().filter(|h| m.item.is_some() || !taken.contains(&h.item)).map(|h| (h, h.w)).collect();
                let all: Vec<(&FullSet, f64)> = m.harness.iter().map(|h| (h, h.w)).collect();
                pick(&free, r).or_else(|| pick(&all, r)).map(|h| FullSet { w: 1.0, ..(*h).clone() })
            } else {
                let free: Vec<(&Guess, f64)> = m.guesses.iter().filter(|g| m.item.is_some() || !taken.contains(&g.item)).map(|g| (g, g.w)).collect();
                let all: Vec<(&Guess, f64)> = m.guesses.iter().map(|g| (g, g.w)).collect();
                pick(&free, r).or_else(|| pick(&all, r)).map(|g| {
                    let sp = pick(&m.spreads(&g.item, &g.nature, &self.p).0, r).copied().unwrap_or([0; 6]);
                    FullSet { w: 1.0, item: g.item.clone(), ability: g.ability.clone(), nature: g.nature.clone(), moves: g.moves.clone(), sp }
                })
            };
            let Some(set) = set else { continue };
            if m.item.is_none() && !set.item.is_empty() {
                taken.push(set.item.clone());
            }
            sets[i] = Some(set);
        }
        World { brought, sets }
    }

    /// The state with a world written into the other side: every unknown filled, the harness's own guesses taken out, the
    /// brought marked. `vgc::position::from_json` then builds exactly this world.
    pub fn fill(&self, state: &Value, world: &World) -> Value {
        let mut out = state.clone();
        let Some(theirs) = out.get_mut("sides").and_then(|s| s.get_mut(self.side)).and_then(|s| s.as_object_mut()) else { return out };
        theirs.remove("backs");
        let Some(list) = theirs.get_mut("pokemon").and_then(|x| x.as_array_mut()) else { return out };
        for (i, e) in list.iter_mut().enumerate() {
            let Some(o) = e.as_object_mut() else { continue };
            for k in ["sets", "moveProbs", "itemProbs", "abilityProbs"] {
                o.remove(k);
            }
            let m = &self.mons[i];
            if !m.revealed {
                o.insert("brought".into(), json!(if world.brought.contains(&i) { 1.0 } else { 0.0 }));
            }
            let Some(s) = world.sets.get(i).and_then(|s| s.as_ref()) else { continue };
            if m.item.is_none() {
                o.insert("item".into(), json!(s.item));
            }
            if o.get("ability").and_then(|a| a.as_str()).unwrap_or("").is_empty() {
                o.insert("ability".into(), json!(s.ability));
            }
            let mut moves = m.seen.clone();
            for mv in &s.moves {
                if moves.len() < 4 && !moves.contains(mv) {
                    moves.push(mv.clone());
                }
            }
            o.insert("moves".into(), json!(moves));
            o.insert("nature".into(), json!(s.nature));
            o.insert("sp".into(), json!({"hp": s.sp[0], "atk": s.sp[1], "def": s.sp[2], "spa": s.sp[3], "spd": s.sp[4], "spe": s.sp[5]}));
        }
        out
    }

    /// `n` draws from the belief as filled states, equal draws joined: weights sum to 1, likeliest first.
    pub fn worlds(&self, state: &Value, n: usize, seed: u64) -> Vec<(f32, Value)> {
        let mut r = Xoshiro::new(seed);
        let mut out: Vec<(f32, World)> = vec![];
        let n = n.max(1);
        for _ in 0..n {
            let w = self.sample(&mut r);
            match out.iter_mut().find(|x| x.1 == w) {
                Some(x) => x.0 += 1.0 / n as f32,
                None => out.push((1.0 / n as f32, w)),
            }
        }
        out.sort_by(|a, b| b.0.total_cmp(&a.0));
        out.into_iter().map(|(w, x)| (w, self.fill(state, &x))).collect()
    }
}

/// One choice of one of their Pokémon: the move it used, and what the network made of its alternatives in the position
/// as it stood.
#[derive(Clone, Debug)]
pub struct Chose {
    pub species: String,
    pub mv: String,
    /// Other moves it may know, each with the network's chance of it there over the chance of the move chosen.
    pub odds: Vec<(String, f64)>,
    /// The same for everything that is not a move (switching out).
    pub other: f64,
    /// It used the same move the last time it moved, and has not left the field since.
    pub repeat: bool,
}

/// What their Pokémon have chosen this game, for `Belief::read`. One per game.
#[derive(Clone, Debug, Default)]
pub struct Record {
    pub seen: Vec<Chose>,
    /// The last move of each of theirs that has stayed on the field.
    last: HashMap<String, String>,
}

impl Record {
    /// Takes in what their two field slots did (`move:<id>`, `switch:<id>` or `-`, as the harness's `oppdid` gives them)
    /// on the turn chosen in this position: `battle` is one world of the state the belief was made from, `foe` their side
    /// in it and `source` its team members' entries in the state (`Position::source_index` of their side). `see` gives
    /// their legal joint choices in a battle with the network's chance of each.
    pub fn observe(&mut self, belief: &Belief, battle: &Battle, foe: usize, source: &[usize], obs: [&str; 2], see: &mut dyn FnMut(&Battle) -> (Vec<Choice>, Vec<f32>)) {
        let d = dex();
        let mut last: HashMap<String, String> = HashMap::new();
        if battle.request != RequestKind::Move || foe > 1 {
            self.last = last;
            return;
        }
        for q in 0..2 {
            let at = battle.sides[foe].active[q];
            let Some(&entry) = (at != NONE).then(|| source.get(at as usize)).flatten() else { continue };
            let Some(m) = belief.mons.get(entry) else { continue };
            let species = m.species.clone();
            let Some(mv) = obs[q].strip_prefix("move:").map(to_id) else {
                // no move seen: it keeps its last one unless it left
                if obs[q] == "-" {
                    if let Some(x) = self.last.get(&species) {
                        last.insert(species, x.clone());
                    }
                }
                continue;
            };
            let repeat = self.last.get(&species) == Some(&mv);
            last.insert(species.clone(), mv.clone());
            let mon = &battle.sides[foe].mons[at as usize];
            let Some(chosen) = d.move_id(&mv) else { continue };
            // no freedom, nothing shown: a move it was held to
            if mon.vol.encore_turns > 0 || mon.vol.locked_move.is_some() || mv == "struggle" {
                continue;
            }
            let mut others: Vec<(String, f64)> = vec![];
            for g in &m.guesses {
                for x in &g.moves {
                    if *x != mv {
                        match others.iter_mut().find(|o| o.0 == *x) {
                            Some(o) => o.1 += g.w,
                            None => others.push((x.clone(), g.w)),
                        }
                    }
                }
            }
            others.sort_by(|a, b| b.1.total_cmp(&a.1).then_with(|| a.0.cmp(&b.0)));
            others.truncate(15);
            let (mut odds, mut other, mut n): (Vec<(String, f64)>, f64, f64) = (vec![], 0.0, 0.0);
            for chunk in others.chunks(3) {
                let mut b = *battle;
                let me = &mut b.sides[foe].mons[at as usize];
                let ids: Vec<_> = std::iter::once(chosen).chain(chunk.iter().filter_map(|x| d.move_id(&x.0))).collect();
                me.nmoves = ids.len() as u8;
                for (k, id) in ids.iter().enumerate() {
                    me.moves[k] = *id;
                    me.pp[k] = vgc::dex::max_pp(d.mv(*id));
                }
                // what only some sets would be held to must not hide the alternatives: a Choice item's lock, an Assault Vest
                me.vol.choice_lock = None;
                if d.item(me.item).is_choice || d.item(me.item).id == "assaultvest" {
                    me.item = Default::default();
                }
                let (legal, prior) = see(&b);
                let mut by: HashMap<String, f64> = HashMap::new();
                let mut tot = 0.0;
                for (c, p) in legal.iter().zip(&prior) {
                    tot += *p as f64;
                    if let Some(k) = slot_keys(&b, foe, c)[q].as_ref().and_then(|k| k.strip_prefix("move:")) {
                        *by.entry(k.to_string()).or_default() += *p as f64;
                    }
                }
                let Some(&mine) = by.get(&mv).filter(|x| **x > 0.0 && tot > 0.0) else { continue };
                let mine = mine.max(1e-4 * tot);
                for x in chunk {
                    odds.push((x.0.clone(), by.get(&x.0).copied().unwrap_or(0.0) / mine));
                }
                other += (tot - by.values().sum::<f64>()).max(0.0) / mine;
                n += 1.0;
            }
            if n > 0.0 {
                self.seen.push(Chose { species, mv, odds, other: other / n, repeat });
            }
        }
        self.last = last;
    }

    /// The chance that a Pokémon with this set would have chosen as it did, each choice at least `choice_floor`, to the
    /// power `choices`.
    pub fn likelihood(&self, species: &str, g: &Guess, p: &Params) -> f64 {
        let d = dex();
        let choice = d.item_id(&g.item).is_some_and(|i| d.item(i).is_choice);
        let mut l = 1.0;
        for c in self.seen.iter().filter(|c| c.species == species) {
            if !g.moves.contains(&c.mv) {
                continue;
            }
            // a move the network was not asked about: as likely as its middle one
            let mid = middle(c.odds.iter().map(|x| x.1));
            let rest: f64 = if choice && c.repeat { 0.0 } else { g.moves.iter().filter(|m| **m != c.mv).map(|m| c.odds.iter().find(|x| x.0 == *m).map_or(mid, |x| x.1)).sum() };
            l *= (1.0 / (1.0 + c.other + rest)).max(p.choice_floor).powf(p.choices);
        }
        l
    }
}

/// The state as the other side sees it: the chairs swapped, and of our own sets only what a state shows of a hidden one.
/// The state does not say what they have seen of us, so it is read off our own entries: a move with PP gone was used, an
/// item that is gone or a Mega on the field was shown, and one that is on the field, hurt, statused or fainted was seen.
/// Our list holds only the four we brought, so the six they saw at team preview are not known here.
fn through_their_eyes(state: &Value) -> Value {
    let d = dex();
    let mut out = state.clone();
    let me = state.get("side").and_then(|x| x.as_u64()).unwrap_or(0).min(1) as usize;
    out["side"] = json!(1 - me);
    let Some(list) = out.get_mut("sides").and_then(|s| s.get_mut(me)).and_then(|s| s.get_mut("pokemon")).and_then(|x| x.as_array_mut()) else { return out };
    for e in list.iter_mut() {
        let moves: Vec<String> = e.get("moves").and_then(|x| x.as_array()).into_iter().flatten().filter_map(|m| m.as_str()).map(to_id).collect();
        let pp: Vec<u64> = e.get("pp").and_then(|x| x.as_array()).into_iter().flatten().map(|x| x.as_u64().unwrap_or(u64::MAX)).collect();
        let used: Vec<String> = moves.iter().enumerate().filter(|(k, m)| d.move_id(m).is_some_and(|id| pp.get(*k).is_some_and(|&left| left < vgc::dex::max_pp(d.mv(id)) as u64))).map(|x| x.1.clone()).collect();
        let (hp, max) = (e.get("hp").and_then(|x| x.as_f64()).unwrap_or(1.0), e.get("maxhp").and_then(|x| x.as_f64()).unwrap_or(1.0).max(1.0));
        let mega = d.species_id(text(e, "species")).map_or(false, |s| d.sp(s).is_mega);
        let seen = e.get("active").map_or(false, |a| !a.is_null()) || e.get("fainted").and_then(|x| x.as_bool()).unwrap_or(false) || hp < max || !used.is_empty() || !text(e, "status").is_empty() || mega;
        let item = if text(e, "item").is_empty() || mega { text(e, "item").to_string() } else { "?".to_string() };
        let Some(o) = e.as_object_mut() else { continue };
        for k in ["nature", "sp", "pp", "hp", "maxhp"] {
            o.remove(k);
        }
        o.insert("hpPercent".into(), json!(100.0 * hp / max));
        o.insert("moves".into(), json!(used));
        o.insert("item".into(), json!(item));
        if !mega {
            o.insert("ability".into(), json!(""));
        }
        o.insert("revealed".into(), json!(seen));
        o.insert("brought".into(), json!(1.0));
    }
    out
}

/// The belief with its book and knobs: what the engine holds for a whole run.
pub struct Beliefs {
    pub book: Book,
    pub p: Params,
}

impl Beliefs {
    pub fn new(book: Book, p: Params) -> Beliefs {
        Beliefs { book, p }
    }

    /// From the environment: `$MG_BOOK` names the book of real teams (without it: the usage lists alone), `$MG_BELIEF` holds
    /// knobs as `name=value,...`.
    pub fn from_env() -> Beliefs {
        let book = std::env::var("MG_BOOK").ok().filter(|x| !x.is_empty()).map(|path| Book::load(&path).unwrap_or_else(|e| {
            eprintln!("belief: {e}; going on with the usage lists alone");
            Book::empty()
        }));
        Beliefs { book: book.unwrap_or_default(), p: Params::parse(&std::env::var("MG_BELIEF").unwrap_or_default()) }
    }

    /// `n` draws of the other side's hidden sets and back two as positions, equal draws joined, weights summing to 1. In
    /// place of `vgc::position::determinizations`; should no world make a position, its draws are returned instead.
    pub fn worlds(&self, state: &Value, n: usize, seed: u64) -> Result<Vec<(f32, Position)>, String> {
        self.worlds_after(state, n, seed, &Record::default())
    }

    /// `worlds` with their choices so far read as well (`Record`; nothing changes while `choices` is 0).
    pub fn worlds_after(&self, state: &Value, n: usize, seed: u64, rec: &Record) -> Result<Vec<(f32, Position)>, String> {
        let mut b = Belief::new(state, &self.book, &self.p)?;
        b.read(rec);
        let mut out: Vec<(f32, Position)> = b.worlds(state, n, seed).into_iter().filter_map(|(w, s)| from_json(&s).ok().map(|p| (w, p))).collect();
        if out.is_empty() {
            let v = determinizations(state, n.max(1), seed)?;
            let w = 1.0 / v.len() as f32;
            return Ok(v.into_iter().map(|p| (w, p)).collect());
        }
        let tot: f32 = out.iter().map(|x| x.0).sum();
        for x in out.iter_mut() {
            x.0 /= tot;
        }
        Ok(out)
    }

    /// The same worlds from the other chair: their sets and back two as in `worlds`, and our own sets drawn again from the
    /// same prior given only what we have shown (`through_their_eyes`), for a simulated opponent that cannot see our sheet.
    /// The battle is otherwise the one of `worlds` (same request, same field, our HP as a share of the new maximum);
    /// `Position::side` is the other side's.
    pub fn mirror(&self, state: &Value, n: usize, seed: u64) -> Result<Vec<(f32, Position)>, String> {
        let theirs = Belief::new(state, &self.book, &self.p)?;
        let view = through_their_eyes(state);
        let ours = Belief::new(&view, &self.book, &self.p)?;
        let me = 1 - theirs.side;
        let mut r = Xoshiro::new(seed ^ 0x6d697272);
        let n = n.max(1);
        let mut out: Vec<(f32, Position)> = vec![];
        for _ in 0..n {
            let mut s = theirs.fill(state, &theirs.sample(&mut r));
            let masked = ours.fill(&view, &ours.sample(&mut r));
            s["sides"][me]["pokemon"] = masked["sides"][me]["pokemon"].clone();
            if let Ok(mut p) = from_json(&s) {
                p.side = theirs.side;
                out.push((1.0, p));
            }
        }
        if out.is_empty() {
            return Err("mirror: no world made a position".into());
        }
        let w = 1.0 / out.len() as f32;
        for x in out.iter_mut() {
            x.0 = w;
        }
        Ok(out)
    }
}

fn shared() -> &'static Beliefs {
    static B: OnceLock<Beliefs> = OnceLock::new();
    B.get_or_init(Beliefs::from_env)
}

/// `Beliefs::worlds` with the book and knobs of the environment (`Beliefs::from_env`, read once).
pub fn worlds(state: &Value, n: usize, seed: u64) -> Result<Vec<(f32, Position)>, String> {
    shared().worlds(state, n, seed)
}

/// `Beliefs::worlds_after` with the book and knobs of the environment.
pub fn worlds_after(state: &Value, n: usize, seed: u64, rec: &Record) -> Result<Vec<(f32, Position)>, String> {
    shared().worlds_after(state, n, seed, rec)
}

/// Whether the environment's knobs have their choices read (`choices` above 0).
pub fn reads_choices() -> bool {
    shared().p.choices > 0.0
}

/// `Record::observe` with the book and knobs of the environment: the belief is made from `state`, the position it was
/// asked in.
pub fn observe(rec: &mut Record, state: &Value, pos: &Position, obs: [&str; 2], see: &mut dyn FnMut(&Battle) -> (Vec<Choice>, Vec<f32>)) {
    let foe = 1 - pos.side.min(1);
    if let Ok(mut b) = Belief::new(state, &shared().book, &shared().p) {
        b.read(rec);
        rec.observe(&b, &pos.battle, foe, &pos.source_index[foe], obs, see);
    }
}

/// `Beliefs::mirror` with the book and knobs of the environment.
pub fn mirror(state: &Value, n: usize, seed: u64) -> Result<Vec<(f32, Position)>, String> {
    shared().mirror(state, n, seed)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn book() -> Book {
        // three teams around Incineroar: Sitrus with Rillaboom twice, Assault Vest with Garchomp once
        Book::from_value(&json!({
            "pokemon": ["Incineroar", "Rillaboom", "Garchomp", "Sneasler"],
            "items": ["Sitrus Berry", "Assault Vest", "Miracle Seed", "Choice Scarf", "White Herb"],
            "abilities": ["Intimidate", "Grassy Surge", "Rough Skin", "Unburden"],
            "natures": ["careful", "adamant", "jolly"],
            "moves": ["Fake Out", "Parting Shot", "Flare Blitz", "Protect", "Darkest Lariat", "Grassy Glide", "Wood Hammer", "U-turn", "Earthquake", "Rock Slide", "Dragon Claw", "Close Combat", "Dire Claw", "High Horsepower", "Stomping Tantrum"],
            "sets": [[0, 0, 0, 0, 0, 1, 2, 3], [0, 1, 0, 1, 0, 2, 4, 7], [1, 2, 1, 1, 0, 5, 6, 3], [2, 3, 2, 2, 8, 9, 10, 14], [3, 4, 3, 1, 0, 11, 12, 3]],
            "teams": [[0, 2, 4, 2], [1, 3, 1]]
        }))
        .unwrap()
    }

    fn mon(species: &str) -> Value {
        json!({"species": species, "baseSpecies": species, "ability": "", "item": "?", "moves": [], "hpPercent": 100, "status": "", "boosts": {}, "active": null, "fainted": false, "volatiles": [], "revealed": false, "brought": 0.5})
    }

    fn own() -> Value {
        json!({"species": "garchomp", "baseSpecies": "garchomp", "ability": "roughskin", "item": "choicescarf", "moves": ["earthquake", "rockslide", "dragonclaw", "stompingtantrum"], "nature": "jolly",
               "sp": {"hp": 2, "atk": 32, "def": 0, "spa": 0, "spd": 0, "spe": 32}, "hp": 185, "maxhp": 185, "status": "", "boosts": {}, "active": null, "fainted": false, "volatiles": [], "revealed": true})
    }

    fn state(theirs: Vec<Value>) -> Value {
        let mut mine: Vec<Value> = ["garchomp", "rillaboom", "incineroar", "sneasler"].iter().map(|_| own()).collect();
        let sets = [("rillaboom", "grassysurge", "miracleseed", ["fakeout", "grassyglide", "woodhammer", "protect"]), ("incineroar", "intimidate", "sitrusberry", ["fakeout", "partingshot", "flareblitz", "protect"]),
                    ("sneasler", "unburden", "whiteherb", ["fakeout", "closecombat", "direclaw", "protect"])];
        for (i, (s, a, it, m)) in sets.iter().enumerate() {
            mine[i + 1]["species"] = json!(s);
            mine[i + 1]["baseSpecies"] = json!(s);
            mine[i + 1]["ability"] = json!(a);
            mine[i + 1]["item"] = json!(it);
            mine[i + 1]["moves"] = json!(m);
        }
        mine[0]["active"] = json!(0);
        mine[1]["active"] = json!(1);
        json!({"format": "gen9championsvgc2026regmd", "request": "move", "side": 0, "turn": 1, "cts": true,
               "field": {"weather": "", "weatherTurns": 0, "terrain": "", "terrainTurns": 0, "trickRoom": 0, "gravity": 0},
               "sides": [{"conditions": {}, "megaUsed": false, "pokemon": mine}, {"conditions": {}, "megaUsed": false, "pokemon": theirs}]})
    }

    fn six() -> Vec<Value> {
        let mut v: Vec<Value> = ["incineroar", "rillaboom", "sneasler", "garchomp", "milotic", "kingambit"].iter().map(|s| mon(s)).collect();
        for i in 0..2 {
            v[i]["revealed"] = json!(true);
            v[i]["active"] = json!(i);
            v[i]["brought"] = json!(1.0);
        }
        v
    }

    fn sum(b: &Belief, i: usize) -> f64 {
        b.mons[i].guesses.iter().map(|g| g.w).sum()
    }

    #[test]
    fn weights_sum_to_one_and_sets_are_whole() {
        let st = state(six());
        let b = Belief::new(&st, &book(), &Params::default()).unwrap();
        for i in 0..6 {
            assert!(!b.mons[i].guesses.is_empty(), "{}", b.mons[i].species);
            assert!((sum(&b, i) - 1.0).abs() < 1e-9);
            for g in &b.mons[i].guesses {
                assert!(g.w > 0.0 && g.moves.len() <= 4 && !g.moves.is_empty());
                let mut m = g.moves.clone();
                m.dedup();
                assert_eq!(m.len(), g.moves.len());
            }
            let full = b.sets(i, usize::MAX);
            assert!((full.iter().map(|s| s.w).sum::<f64>() - 1.0).abs() < 1e-6);
            assert!(full.iter().all(|s| s.sp.iter().map(|&x| x as u32).sum::<u32>() <= 66));
        }
    }

    #[test]
    fn teammates_move_the_prior() {
        let p = Params::default();
        let with = |mates: &[&str]| -> f64 {
            let six: Vec<String> = mates.iter().map(|s| s.to_string()).collect();
            prior("incineroar", &six, &book(), &p).iter().filter(|g| g.item == "assaultvest").map(|g| g.w).sum()
        };
        let (rilla, chomp) = (with(&["incineroar", "rillaboom", "sneasler"]), with(&["incineroar", "garchomp"]));
        assert!(chomp > rilla + 0.2, "Assault Vest: {chomp} beside Garchomp, {rilla} beside Rillaboom");
    }

    #[test]
    fn the_book_keeps_a_set_together() {
        // in the book Incineroar's U-turn comes only with Assault Vest and Adamant
        let st = state(six());
        let b = Belief::new(&st, &book(), &Params::default()).unwrap();
        let (both, uturn) = b.mons[0].guesses.iter().fold((0.0, 0.0), |a, g| if g.moves.iter().any(|m| m == "uturn") { (a.0 + if g.item == "assaultvest" { g.w } else { 0.0 }, a.1 + g.w) } else { a });
        assert!(uturn > 0.0 && both / uturn > 2.0 * b.item(0, "assaultvest"), "{both} of {uturn}, Assault Vest {} overall", b.item(0, "assaultvest"));
    }

    #[test]
    fn what_is_seen_rules_sets_out() {
        let mut v = six();
        v[0]["moves"] = json!(["fakeout", "partingshot"]);
        v[0]["ability"] = json!("intimidate");
        v[1]["item"] = json!("assaultvest");
        let st = state(v);
        let b = Belief::new(&st, &book(), &Params::default()).unwrap();
        assert!(b.mons[0].guesses.iter().all(|g| g.moves.contains(&"fakeout".to_string()) && g.moves.contains(&"partingshot".to_string()) && g.ability == "intimidate"));
        // a status move seen: no Assault Vest; Rillaboom holds one: nobody else does
        assert_eq!(b.item(0, "assaultvest"), 0.0);
        assert!(b.mons[1].guesses.iter().all(|g| g.item == "assaultvest"));
        for i in 2..6 {
            assert_eq!(b.item(i, "assaultvest"), 0.0);
        }
        assert!((b.knows(0, "fakeout") - 1.0).abs() < 1e-9 && (sum(&b, 0) - 1.0).abs() < 1e-9);
    }

    #[test]
    fn two_moves_make_a_choice_item_unlikely() {
        let p = Params::default();
        let one = Belief::new(&state({ let mut v = six(); v[3]["moves"] = json!(["earthquake"]); v }), &book(), &p).unwrap();
        let two = Belief::new(&state({ let mut v = six(); v[3]["moves"] = json!(["earthquake", "rockslide"]); v }), &book(), &p).unwrap();
        let (a, b) = (one.item(3, "choicescarf"), two.item(3, "choicescarf"));
        assert!(a > 0.0 && b < a, "{a} -> {b}");
    }

    #[test]
    fn nothing_fits_and_the_belief_bends() {
        let mut v = six();
        v[0]["moves"] = json!(["splash", "celebrate"]);
        v[0]["item"] = json!("oranberry");
        let st = state(v);
        let b = Belief::new(&st, &book(), &Params::default()).unwrap();
        assert!(!b.mons[0].guesses.is_empty() && (sum(&b, 0) - 1.0).abs() < 1e-9);
        // moves the regulation does not have are dropped by the state reader; the item still binds
        assert!(b.mons[0].guesses.iter().all(|g| g.item == "oranberry"));
        let mut v = six();
        v[0]["moves"] = json!(["flamethrower", "willowisp", "helpinghand"]);
        let b = Belief::new(&state(v), &book(), &Params::default()).unwrap();
        assert!(b.mons[0].guesses.iter().all(|g| ["flamethrower", "willowisp", "helpinghand"].iter().all(|m| g.moves.iter().any(|x| x == m)) && g.moves.len() == 4));
    }

    #[test]
    fn a_mega_on_the_field_holds_its_stone() {
        let mut v = six();
        v[3]["species"] = json!("garchompmegaz");
        v[3]["ability"] = json!("sandforce");
        v[3]["revealed"] = json!(true);
        let d = dex();
        let Some(mega) = d.species_id("garchompmegaz") else { return };
        let base = d.species_id("garchomp").unwrap();
        let stone = d.item(d.sp(base).megas.iter().find(|m| m.1 == mega).unwrap().0).id.clone();
        let b = Belief::new(&state(v), &book(), &Params::default()).unwrap();
        assert!(b.mons[3].guesses.iter().all(|g| g.item == stone), "{stone}");
        assert_eq!(key("garchompmegaz"), "garchomp");
    }

    #[test]
    fn worlds_follow_the_belief_and_the_reader_takes_them() {
        let st = state(six());
        let b = Belief::new(&st, &book(), &Params::default()).unwrap();
        let mut r = Xoshiro::new(7);
        let n = 4000;
        let (mut sitrus, mut back, mut clash) = (0.0, [0.0; 6], 0);
        for _ in 0..n {
            let w = b.sample(&mut r);
            assert_eq!(w.brought.len(), 4);
            assert!(w.brought.contains(&0) && w.brought.contains(&1));
            for &i in &w.brought {
                back[i] += 1.0 / n as f64;
            }
            sitrus += if w.sets[0].as_ref().unwrap().item == "sitrusberry" { 1.0 / n as f64 } else { 0.0 };
            let mut items: Vec<&str> = w.sets.iter().flatten().map(|s| s.item.as_str()).filter(|i| !i.is_empty()).collect();
            items.sort();
            let all = items.len();
            items.dedup();
            clash += all - items.len();
        }
        assert_eq!(clash, 0, "two of a team with the same item");
        assert!((sitrus - b.item(0, "sitrusberry")).abs() < 0.05, "drawn {sitrus}, believed {}", b.item(0, "sitrusberry"));
        for i in 2..6 {
            assert!((back[i] - 0.5).abs() < 0.04, "entry {i} brought {}", back[i]);
        }
        let worlds = b.worlds(&st, 16, 3);
        assert!((worlds.iter().map(|w| w.0).sum::<f32>() - 1.0).abs() < 1e-4);
        for (_, s) in &worlds {
            let theirs = s["sides"][1]["pokemon"].as_array().unwrap();
            assert!(theirs.iter().all(|e| e.get("sets").is_none() && e["item"] != "?" && e["moves"].as_array().unwrap().len() == 4 && e.get("sp").is_some()));
            assert_eq!(theirs.iter().filter(|e| e["brought"].as_f64() == Some(1.0)).count(), 4);
            let pos = from_json(s).expect("the position reader takes a filled state");
            let want: Vec<usize> = (0..6).filter(|&i| theirs[i]["brought"].as_f64() == Some(1.0)).collect();
            assert_eq!(pos.source_index[1], want);
            // and reads it the same every time: nothing is left to draw
            let again = from_json(s).unwrap();
            for (a, c) in pos.battle.sides[1].mons.iter().zip(again.battle.sides[1].mons.iter()) {
                assert_eq!(format!("{:?}", a), format!("{:?}", c));
            }
        }
        // the same seed, the same worlds
        assert_eq!(b.worlds(&st, 16, 3).iter().map(|w| w.1.to_string()).collect::<Vec<_>>(), worlds.iter().map(|w| w.1.to_string()).collect::<Vec<_>>());
    }

    #[test]
    fn backs_and_preview_decide_who_is_brought() {
        let mut st = state(six());
        st["sides"][1]["backs"] = json!([[[2, 3], 0.9], [[4, 5], 0.1]]);
        let b = Belief::new(&st, &book(), &Params::default()).unwrap();
        let mut r = Xoshiro::new(1);
        let hits = (0..2000).filter(|_| b.sample(&mut r).brought == vec![0, 1, 2, 3]).count();
        assert!((hits as f64 / 2000.0 - 0.9).abs() < 0.03, "{hits}");
        assert!(b.worlds(&st, 4, 1).iter().all(|w| w.1["sides"][1].get("backs").is_none()));
        let mut st = state(six());
        st["request"] = json!("teampreview");
        let b = Belief::new(&st, &book(), &Params::default()).unwrap();
        assert_eq!(b.sample(&mut r).brought.len(), 6);
    }

    #[test]
    fn without_a_book_the_usage_lists_answer() {
        let st = state(six());
        let b = Belief::new(&st, &Book::empty(), &Params::default()).unwrap();
        assert!(b.mons.iter().all(|m| !m.guesses.is_empty()));
        assert!(b.knows(0, "fakeout") > 0.8 && b.ability(0, "intimidate") > 0.9);
    }

    #[test]
    fn positions_for_the_engine_and_the_view_from_the_other_chair() {
        let mut st = state(six());
        st["sides"][0]["pokemon"][0]["pp"] = json!([1, 99, 99, 99]);
        let b = Beliefs::new(book(), Params::default());
        let w = b.worlds(&st, 12, 5).unwrap();
        assert!((w.iter().map(|x| x.0).sum::<f32>() - 1.0).abs() < 1e-4 && w.iter().all(|x| x.1.side == 0 && x.1.battle.sides[1].n == 4));
        let view = through_their_eyes(&st);
        let mine = view["sides"][0]["pokemon"].as_array().unwrap();
        // Garchomp used Earthquake (one PP gone); the Choice Scarf and the three other moves are hidden again
        assert_eq!(mine[0]["moves"], json!(["earthquake"]));
        assert!(mine.iter().all(|e| e["item"] == "?" && e.get("sp").is_none() && e.get("nature").is_none()));
        assert_eq!(mine.iter().filter(|e| e["revealed"] == true).count(), 2);
        let m = b.mirror(&st, 40, 5).unwrap();
        assert_eq!(m.len(), 40);
        let d = dex();
        let (eq, scarf) = (d.move_id("earthquake").unwrap(), d.item_id("choicescarf").unwrap());
        let mut other_item = 0;
        for (_, p) in &m {
            assert_eq!(p.side, 1);
            assert!(p.battle.sides[0].n == 4 && p.battle.sides[1].n == 4);
            let chomp = &p.battle.sides[0].mons[0];
            assert!(chomp.moves[..chomp.nmoves as usize].contains(&eq), "the move we showed stays");
            other_item += (chomp.item != scarf) as usize;
        }
        // drawn again from the prior: our Garchomp does not hold its true item in every world
        assert!(other_item > 0, "our own item was never drawn anew");
        assert_eq!(b.mirror(&st, 6, 9).unwrap().iter().map(|x| format!("{:?}", x.1.battle.sides[0].mons[0])).collect::<Vec<_>>(), b.mirror(&st, 6, 9).unwrap().iter().map(|x| format!("{:?}", x.1.battle.sides[0].mons[0])).collect::<Vec<_>>());
    }

    #[test]
    fn the_harness_gets_its_share() {
        let mut v = six();
        v[0]["sets"] = json!([{"w": 1.0, "item": "focussash", "ability": "intimidate", "nature": "Impish", "moves": ["fakeout", "partingshot", "flareblitz", "helpinghand"], "sp": {"hp": 32, "atk": 0, "def": 20, "spa": 0, "spd": 14, "spe": 0}}]);
        let st = state(v);
        let own = Belief::new(&st, &book(), &Params::default()).unwrap();
        let half = Belief::new(&st, &book(), &Params::parse("harness=0.5")).unwrap();
        assert!((half.item(0, "focussash") - (0.5 + 0.5 * own.item(0, "focussash"))).abs() < 1e-9);
        assert!((half.sets(0, usize::MAX).iter().map(|s| s.w).sum::<f64>() - 1.0).abs() < 1e-6);
        let mut r = Xoshiro::new(2);
        let hits = (0..2000).filter(|_| half.sample(&mut r).sets[0].as_ref().unwrap().sp == [32, 0, 20, 0, 14, 0]).count();
        assert!((hits as f64 / 2000.0 - 0.5).abs() < 0.05, "{hits}");
    }

    #[test]
    fn the_harness_sets_pull_nature_and_points() {
        // the harness, having seen damage and move order, lists only a Jolly Garchomp with these points
        let mut v = six();
        v[3]["revealed"] = json!(true);
        v[3]["sets"] = json!([{"w": 1.0, "item": "choicescarf", "ability": "roughskin", "nature": "Jolly", "moves": ["earthquake", "rockslide", "dragonclaw", "stompingtantrum"], "sp": {"hp": 2, "atk": 32, "def": 0, "spa": 0, "spd": 0, "spe": 32}}]);
        let st = state(v);
        let jolly = |b: &Belief| b.sets(3, usize::MAX).iter().filter(|s| s.nature == "jolly" && s.sp == [2, 32, 0, 0, 0, 32]).map(|s| s.w).sum::<f64>();
        let (off, on) = (Belief::new(&st, &book(), &Params::parse("harness_points=0")).unwrap(), Belief::new(&st, &book(), &Params::default()).unwrap());
        assert!(jolly(&on) > jolly(&off) && jolly(&on) > 0.5, "{} -> {}", jolly(&off), jolly(&on));
        assert!((sum(&on, 3) - 1.0).abs() < 1e-9 && (on.sets(3, usize::MAX).iter().map(|s| s.w).sum::<f64>() - 1.0).abs() < 1e-6);
        // the item's chance is not what the pull is about: no other set is ruled out
        assert_eq!(on.mons[3].guesses.len(), off.mons[3].guesses.len());
        // at team preview the listed sets are only the harness's prior: left alone
        let mut pre = st.clone();
        pre["request"] = json!("teampreview");
        assert!(Belief::new(&pre, &book(), &Params::default()).unwrap().mons[3].points.is_empty());
        let mut r = Xoshiro::new(4);
        let hits = (0..1000).filter(|_| on.sample(&mut r).sets[3].as_ref().unwrap().sp == [2, 32, 0, 0, 0, 32]).count();
        assert!((hits as f64 / 1000.0 - on.sets(3, usize::MAX).iter().filter(|s| s.sp == [2, 32, 0, 0, 0, 32]).map(|s| s.w).sum::<f64>()).abs() < 0.06, "{hits}");
    }

    #[test]
    fn evidence_tables_reweigh() {
        // play says: not Intimidate (it never announced itself), and Careful with these points fits ten times better
        let mut v = six();
        v[0]["evidence"] = json!({"ability": {"intimidate": 0.001, "blaze": 1.0}, "spread": [["careful", [32, 0, 2, 0, 32, 0], 1.0], ["adamant", [32, 32, 2, 0, 0, 0], 0.1]]});
        let st = state(v.clone());
        v[0].as_object_mut().unwrap().remove("evidence");
        let plain = Belief::new(&state(v), &book(), &Params::parse("ev_points=1")).unwrap();
        let b = Belief::new(&st, &book(), &Params::parse("ev_points=1")).unwrap();
        assert!(b.ability(0, "intimidate") < plain.ability(0, "intimidate") && (sum(&b, 0) - 1.0).abs() < 1e-9);
        let careful = |b: &Belief| b.mons[0].guesses.iter().filter(|g| g.nature == "careful").map(|g| g.w).sum::<f64>();
        assert!(careful(&b) > careful(&plain), "{} -> {}", careful(&plain), careful(&b));
        assert_eq!(b.mons[0].fit("careful", &[32, 0, 2, 0, 32, 0]), 1.0);
        // points the table does not list take the nearest listed of their nature; a nature it does not know the middle value
        assert_eq!(b.mons[0].fit("adamant", &[30, 32, 4, 0, 0, 0]), 0.1);
        assert_eq!(b.mons[0].fit("jolly", &[2, 32, 0, 0, 0, 32]), 1.0);
        // switched off, the tables change nothing
        let off = Belief::new(&st, &book(), &Params::parse("ev_points=0,ev_abilities=0,harness_points=0")).unwrap();
        assert!((careful(&off) - careful(&Belief::new(&state(six()), &book(), &Params::parse("harness_points=0")).unwrap())).abs() < 1e-12);
    }

    #[test]
    fn outside_evidence_reweighs() {
        let st = state(six());
        let mut b = Belief::new(&st, &book(), &Params::default()).unwrap();
        let before = b.item(0, "sitrusberry");
        b.weigh(0, |g| if g.item == "sitrusberry" { 0.1 } else { 1.0 });
        assert!(b.item(0, "sitrusberry") < before && (sum(&b, 0) - 1.0).abs() < 1e-9);
        b.weigh(0, |_| 0.0);
        assert!((sum(&b, 0) - 1.0).abs() < 1e-9);
    }
}
