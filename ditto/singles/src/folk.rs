//! What a person saw when it chose: the data a model of people learns from, and what the engine gives that model in play.
//! Everything is written from the chooser's side (side 0). Of the foe only what the log had shown by then is named; what an
//! experienced player would expect of the rest comes in as averages over a few guessed sets (damage, speed, a trained policy).
use crate::{feat::*, guess::*, mix, net::*, pair, world::*};
use pikapro::*;
use pikapro_protocol::channel::*;
use pikapro_teams::random_battle::RandomSet;
use pikapro_view::{AbilityState, ItemState, OwnItem};

/// Turns gone by that are told one by one, the latest first.
pub const PAST: usize = 8;
/// Guessed hands of the foe that the averages are taken over.
pub const GUESSES: usize = 4;
pub const CHOICES: usize = 13;

/// One choice of one person. Read by `train/folk.py`: keep the two alike.
#[derive(Clone, Copy)]
#[repr(C)]
pub struct Seen {
    pub feat: Feat,
    /// The trained policy's shares for the choices on offer, and its win chance, over the guesses.
    pub prior: [f32; CHOICES],
    pub value: f32,
    /// Ratings of the chooser and the other (0: not known), the turn, and a number for the game.
    pub rating: [f32; 2],
    pub turn: f32,
    pub won: f32,
    pub game: u32,
    /// By turn gone by, chooser's side then the other's: what was chosen (as `net::number`, 2000 any switch, 0 not shown), by whom, who came in, HP of the one out (percent).
    pub past: [[[u16; 4]; 2]; PAST],
    pub kind: [u16; CHOICES],
    /// The choices the log allows: one bit if it shows the choice, all moves if the Pokemon fell before it could move.
    pub label: u16,
    /// Over the whole game so far, by side: turns with a known choice, and how many of them were switches.
    pub habit: [[u16; 2]; 2],
    /// What the other side has shown to this player, and this player to it: bits by own place (1 seen, 2 item, 4 ability, 8 Tera type, 16.. moves by place in `feat`).
    pub shown: [[u8; 6]; 2],
    /// As `pairs`: best damage by side, own place, foe's place; who is faster; damage of each choice. Averages over the guesses.
    pub best: [[[u8; 6]; 6]; 2],
    pub fast: [[u8; 6]; 6],
    pub hit: [u8; CHOICES],
    pub bot: u8,
}

/// A turn of a watched game: how things stood, and what each side then did.
#[derive(Clone)]
pub struct Turn { pub known: Known, pub did: [Did; 2], /// The one out fell before it had moved, so it had not switched.
    pub stayed: [bool; 2] }
pub struct Watched { pub turns: Vec<Turn>, pub end: Known, pub winner: SideId, pub rating: [f32; 2], pub bot: [bool; 2] }

/// The game so far as the model of people wants it, kept up to date in play from the same events as `Known`.
#[derive(Clone)]
pub struct Story { known: Known, pub turns: Vec<Turn>, did: [Did; 2], stayed: [bool; 2], moved: bool }
impl Story {
    pub fn new(known: Known) -> Story { Story { known, turns: vec![], did: Default::default(), stayed: [false; 2], moved: false } }
    /// Closes the turn under way.
    fn close(&mut self) { if let Some(x) = self.turns.last_mut() { x.did = self.did; x.stayed = self.stayed } }
    pub fn event(&mut self, e: &BattleEvent) {
        let (did, stayed, moved) = (&mut self.did, &mut self.stayed, &mut self.moved);
        if let BattleEvent::Turn { .. } = e { self.close(); self.did = Default::default(); self.stayed = [false; 2]; self.moved = false; self.known.event(e); self.turns.push(Turn { known: self.known.clone(), did: self.did, stayed: self.stayed }); return }
        match e {
            BattleEvent::Terastallize { actor, .. } => did[actor.pos.side.index()].mv = Some((Default::default(), true)),
            BattleEvent::Move { user, move_id, from, .. } => {
                let d = &mut did[user.pos.side.index()];
                if from.is_none() && !d.over { d.mv = Some((*move_id, d.mv.is_some_and(|m| m.1))) }
                d.over = true; *moved = true
            }
            BattleEvent::Cant { actor, .. } | BattleEvent::CantNoPp { actor, .. } => { let i = actor.pos.side.index(); if !did[i].over { stayed[i] = true } did[i].over = true; *moved = true }
            BattleEvent::Faint { actor } => { let i = actor.pos.side.index(); if !did[i].over { stayed[i] = true; did[i].over = true } }
            BattleEvent::Upkeep => for d in did { d.over = true },
            _ => {}
        }
        // before anyone moves, a switch is a choice; later it is something else's doing
        self.known.event(e);
        if let BattleEvent::Switch { actor, .. } = e { let d = &mut self.did[actor.pos.side.index()]; if !self.moved && !d.over { d.to = self.known.log.row_of_actor(actor) } d.over = true }
    }
}

/// Reads a replay's log. None: unfinished, a draw or too short.
pub fn watch(log: &str, f: &Format) -> Option<Watched> {
    let mut p = ChannelParser::new(f, None); p.set_exact_hp(true);
    let mut t = Story::new(Known::watching(f)); let mut win = None;
    let (mut rating, mut bot, mut named) = ([0.0; 2], [false; 2], [false; 2]);
    for l in log.lines() {
        if let Some(r) = l.strip_prefix("|player|p") {
            let c: Vec<&str> = r.split('|').collect();
            let s = match c[0] { "1" => 0, "2" => 1, _ => continue };
            if c.len() > 3 && !named[s] { named[s] = true; rating[s] = c[3].trim().parse().unwrap_or(0.0); bot[s] = c[1].trim_start_matches(|x: char| !x.is_alphanumeric()).to_lowercase().starts_with("stockvish") }
        }
        let mut ev = vec![];
        if let LineKind::End(w) = p.feed(l, &mut |e| ev.push(e)) { win = Some(w) }
        for e in ev { t.event(&e) }
    }
    t.close();
    let winner = win??;
    (t.turns.len() >= 3).then_some(Watched { turns: t.turns, end: t.known, winner, rating, bot })
}

/// What was chosen, as `net::number` would name it on team `t` of a battle made by `world::both`.
pub fn chosen(d: &Did, t: &[state::PokemonState]) -> Option<u16> {
    match d {
        Did { to: Some(w), .. } => t.iter().position(|p| p.id == *w).map(|p| 2000 + p as u16),
        Did { mv: Some((m, tera)), over: true, .. } if *m != Default::default() => Some(move_no(*m) + 1000 * *tera as u16),
        _ => None,
    }
}

fn turned(mut f: Feat, s: usize) -> Feat { if s == 1 { f.mon.swap(0, 1); f.num.swap(0, 1); f.act.swap(0, 1); f.fld.swap(0, 1) } f }

/// What the log shows of side `s`'s Pokemon at each place of `team`.
fn shown(k: &Known, s: SideId, team: &[state::PokemonState]) -> [u8; 6] {
    std::array::from_fn(|i| {
        let Some(p) = team.get(i) else { return 0 }; let Some(m) = k.log.side(s).mon(p.id) else { return 0 };
        let mut b = 1u8;
        if matches!(m.own_item, OwnItem::Held) && !matches!(m.item, ItemState::Unknown) || matches!(m.item, ItemState::NoItem) { b |= 2 }
        if matches!(m.ability, AbilityState::Known(_)) { b |= 4 }
        if m.tera_type.is_some() { b |= 8 }
        for (j, v) in p.moves.iter().filter(|v| v.pp > 0).take(4).enumerate() { if m.moves.iter().any(|u| u.id == v.id) { b |= 16 << j } }
        b
    })
}
/// Takes out of side 1 what has not been shown.
fn hide(f: &mut Feat, bits: &[u8; 6]) {
    for i in 0..6 {
        if bits[i] & 1 == 0 { f.mon[1][i] = [0; MON]; f.num[1][i] = [0.0; NUM]; continue }
        let old = f.mon[1][i]; let mut n = 0; let mut mv = 0; f.mon[1][i] = [0; MON];
        for x in old.into_iter().take_while(|x| *x > 0) {
            let keep = if x < ITM { true } else if x < ABI { bits[i] & 2 != 0 } else if x < TER { bits[i] & 4 != 0 } else if x < TED { bits[i] & 8 != 0 }
                else if x >= MOV && x < STA { mv += 1; bits[i] & (16 << (mv - 1)) != 0 } else { true };
            if keep { f.mon[1][i][n] = x; n += 1 }
        }
    }
}

/// How things look to side `s` before turn `at` (the last of `turns`). `own`: its own sets; the foe's are guessed from the log. `net` gives the prior.
/// None where it has no choice. The label is left empty.
pub fn seen(turns: &[Turn], s: SideId, own: &[RandomSet], base: &Battle, net: &Net, seed: u64) -> Option<(Seen, Battle)> { seen_by(&Guess::of(&turns.last()?.known, s.foe()), turns, s, own, base, net, seed) }
/// The same with the guess of the foe's hand (`Guess::of` the last turn) made beforehand.
pub fn seen_by(g: &Guess, turns: &[Turn], s: SideId, own: &[RandomSet], base: &Battle, net: &Net, seed: u64) -> Option<(Seen, Battle)> {
    let k = &turns.last()?.known; let (i, foe) = (s.index(), s.foe());
    let mut r = BattleRng::new(Seed::fast(mix(seed)));
    let mut o: Seen = unsafe { std::mem::zeroed() }; o.kind = [65535; CHOICES]; let mut first = None;
    let (mut best, mut fast, mut hit) = ([[[0f32; 6]; 6]; 2], [[0f32; 6]; 6], [0f32; CHOICES]); let w = 1.0 / GUESSES as f32;
    for n in 0..GUESSES {
        let x = g.draw(k, &mut r); let sd = mix(seed ^ (n as u64 + 1) << 32);
        let b = if s == SideId::P1 { both(k, own, &x, None, base, sd) } else { both(k, &x, own, None, base, sd) };
        let l = *b.legal_actions(s); if l.is_waiting() || l.slot(0).len() < 2 { return None }
        let full = feat(&b); let look = net.look(&full); let team = &b.state().side(s).team;
        if n == 0 { for (j, a) in l.slot(0).iter().take(CHOICES).enumerate() { o.kind[j] = number(team, *a) } }
        for (a, q) in l.slot(0).iter().zip(net.policy(&look, &b, s, l.slot(0))) { let y = number(team, *a); if let Some(j) = o.kind.iter().position(|x| *x == y) { o.prior[j] += q * w } }
        o.value += w * if s == SideId::P1 { look.value } else { 1.0 - look.value };
        let mut f = turned(full, i); let (t, p) = pair::all(&f); let bits = shown(k, foe, &b.state().side(foe).team);
        for a in 0..6 { for c in 0..6 { best[0][a][c] += w * p.best[0][a][c]; best[1][a][c] += w * p.best[1][a][c]; fast[a][c] += w * (p.fast[0][a][c] + 1) as f32 } }
        for j in 0..CHOICES { if o.kind[j] != 65535 { hit[j] += w * pair::choice(&t, 0, o.kind[j]) } }
        if n == 0 { o.shown = [bits, shown(k, s, team)]; hide(&mut f, &bits); o.feat = f; first = Some(b) }
    }
    let q = |x: f32| (x * 100.0).round().clamp(0.0, 200.0) as u8;
    for a in 0..6 { for c in 0..6 { for d in 0..2 { o.best[d][a][c] = if d == 0 && o.shown[0][c] & 1 == 0 || d == 1 && o.shown[0][a] & 1 == 0 { 0 } else { q(best[d][a][c]) } } o.fast[a][c] = if o.shown[0][c] & 1 == 0 { 100 } else { q(fast[a][c]) } } }
    o.hit = hit.map(q); o.turn = k.log.turn as f32;
    for (n, t) in turns[..turns.len() - 1].iter().rev().enumerate() {
        for (c, x) in [s, foe].into_iter().enumerate() {
            let d = &t.did[x.index()]; let side = t.known.log.side(x); let out = side.slots[0].row.and_then(|w| side.mon(w));
            let what = match d { Did { to: Some(_), .. } => 2000, Did { mv: Some((m, tera)), .. } if *m != Default::default() => move_no(*m) + 1000 * *tera as u16, _ if t.stayed[x.index()] => 1, _ => 0 };
            if what > 1 { o.habit[c][0] += 1; o.habit[c][1] += (what == 2000) as u16 }
            if n < PAST { o.past[n][c] = [what, out.map_or(0, |m| m.species.0), d.to.and_then(|w| k.log.side(x).mon(w)).map_or(0, |m| m.species.0), out.map_or(0, |m| (100 * m.hp.hp as u32 / m.hp.max.max(1) as u32) as u16)] }
        }
    }
    Some((o, first?))
}
