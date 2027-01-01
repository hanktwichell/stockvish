//! A player: from what it knows to a choice.
use crate::{feat::{feat, move_no}, guess::{pool, Guess}, mix, net::{number, Net}, search::*, world::*};
use std::sync::Arc;
use pikapro::*;
use pikapro_teams::random_battle::RandomSet;

/// How often the model of people could not be asked, and could.
pub static FORESEEN: [std::sync::atomic::AtomicUsize; 2] = [const { std::sync::atomic::AtomicUsize::new(0) }; 2];

#[derive(Clone)]
pub struct Player { pub net: Option<Arc<Net>>, pub random: bool, /// Plays as people do: draws from the network's policy, its shares to the power of this; no search.
    pub people: Option<f32>, /// With `people`: a network whose short search weighs the draw: each choice's share times e^(sense x its win chance).
    pub val: Option<Arc<Net>>, pub sense: f32, /// People's policy, for what the foe may do.
    pub foe: Option<Arc<Net>>, pub open: bool, /// Sees the sets of the foe's Pokemon that have shown themselves: what the best guesser could know.
    /// Or only some of each set: 1 moves, 2 item, 4 ability, 8 Tera type.
    pub shown: u8, /// How far the foe's choices are trusted to tell of its sets (0: not at all, 1: as if it played by the network's policy).
    pub read: f32, /// How far the damage and the order of moves seen are trusted to tell of its sets (0: not at all).
    pub again: f32, /// Guesses at the foe's team keep to the generator's rules for a whole team.
    pub mates: bool, /// With `veil`: how many hands of ours the foe thinks of.
    pub hands: usize, pub worlds: usize, /// Weight of games played on to the end (`roll`; 0: none), at most how many a choice, and the share of the time the search before them gets.
    pub roll: f32, pub rolls: usize, pub short: f32, /// How often it knows what the foe chooses this turn (only in `arena`: how much there is to win by foreseeing).
    pub mind: f32, /// A model of people for the foe's answer at the root (`folk=FILE`, `habit` of the lines), and the two ratings it is told: the foe's, ours.
    pub folk: Option<Arc<crate::folk_net::FolkNet>>, pub rated: [f32; 2], pub p: Params }
impl Player {
    /// `rand`, or `mcts[:iters=N][:ms=N][:c=EXPLORE][:w=WORLDS][:net=FILE][:steer=S][:open=1]` (`open`: sees the foe's sets; 2: only those of Pokemon already seen; `shown=`: of those only moves 1, item 2, ability 4, Tera type 8, added up), or `people:net=FILE[:sharp=P][:w=WORLDS][:val=FILE:sense=S:iters=N]`.
    /// `foe=FILE[:habit=H][:hd=TURNS]`: the foe's choices drawn from people's policy that often. `own=N`: the foe in the search knows its set (`Params::own`); `even=1`: our policy averaged over the worlds.
    /// `roll=WEIGHT[:rolls=N][:short=SHARE]`: a short search, then its best choices played on to the end by the policy.
    pub fn new(spec: &str) -> Player {
        let mut a = Player { net: None, random: spec == "rand", people: spec.starts_with("people").then_some(1.0), val: None, sense: 0.0, foe: None, open: false, shown: 0, read: 0.0, again: 0.0, mates: false, hands: 16, worlds: 32, roll: 0.0, rolls: usize::MAX, short: 0.25, mind: 0.0, folk: None, rated: [0.0; 2], p: Params::default() };
        for kv in spec.split(':').skip(1) { let (k, v) = kv.split_once('=').expect("key=value"); match k { "iters" => a.p.iters = v.parse().unwrap(), "c" => a.p.explore = v.parse().unwrap(), "w" => a.worlds = v.parse().unwrap(), "open" => { a.open = v == "1"; a.shown = if v == "2" { 15 } else { 0 } } "shown" => a.shown = v.parse().unwrap(), "val" => a.val = Some(Arc::new(Net::read(v).expect("a network"))), "foe" => a.foe = Some(Arc::new(Net::read(v).expect("a network"))), "sense" => a.sense = v.parse().unwrap(), "habit" => a.p.habit = v.parse().unwrap(), "fine" => a.p.fine = v.parse().unwrap(), "read" => a.read = v.parse().unwrap(), "again" => a.again = v.parse().unwrap(), "mates" => a.mates = v == "1", "veil" => a.p.veil = v.parse().unwrap(), "leak" => a.p.leak = v.parse().unwrap(), "lend" => a.p.lend = v.parse().unwrap(), "roll" => a.roll = v.parse().unwrap(), "rolls" => a.rolls = v.parse().unwrap(), "folk" => a.folk = Some(Arc::new(crate::folk_net::FolkNet::read(v).expect("a model of people"))), "rated" => a.rated = [v.parse().unwrap(); 2], "mind" => a.mind = v.parse().unwrap(), "short" => a.short = v.parse().unwrap(), "hands" => a.hands = v.parse().unwrap(), "own" => a.p.own = Some(v.parse().unwrap()), "even" => a.p.even = v == "1", "hd" => a.p.habit_depth = v.parse().unwrap(), "sharp" => a.people = Some(v.parse().unwrap()), "steer" => a.p.steer = v.parse().unwrap(), "net" => a.net = Some(Arc::new(Net::read(v).expect("a network"))), "fpu" => a.p.fpu = Some(v.parse().unwrap()), "shared" => a.p.shared = v == "1",
            "ms" => { a.p.time = std::time::Duration::from_millis(v.parse().unwrap()); a.p.iters = usize::MAX } _ => panic!("{kv}") } }
        a
    }
    /// Reads the turns gone by since the last look: each set the foe's Pokemon may have had is as likely as the policy makes what it chose.
    pub fn read(&self, k: &mut Known, base: &Battle, seed: u64) {
        k.read.mates = self.mates; let todo = std::mem::take(&mut k.read.todo);
        if self.again > 0.0 && !self.open { for (i, (was, did, saw)) in todo.iter().enumerate() {
            // whatever goes wrong here costs only this reading
            let x = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| crate::replay::weigh(k, was, did, saw, mix(seed ^ (i as u64) << 40)))).unwrap_or(None);
            if let Some((w, l)) = x { for (c, l) in l { *k.read.odds.entry((w, c)).or_insert(0.0) += self.again * l } } } }
        let Some(net) = self.net.as_deref().filter(|_| self.read > 0.0 && !self.open) else { return }; let p = pool(); let foe = k.me.foe(); let mut r = BattleRng::new(Seed::fast(mix(seed ^ 0x4ead)));
        for (was, did, _) in todo {
            let did = did[foe.index()];
            let Some(w) = was.foe().slots[0].row else { continue }; if was.foe().slots[0].transformed.is_some() { continue }
            if !(did.to.is_some() || did.over && did.mv.is_some_and(|m| m.0 != Default::default())) { continue }
            // the rest of its team as we take it to be now
            let now = Guess::new(k); if now.left()[w as usize] < 2 { continue } let mut sets = now.draw(k, &mut r); let met = was.foe().mons.len() as u8; let mut done: Vec<(u32, f32)> = vec![];
            for x in &now.rows[w as usize] {
                let c = p.class[x.0 as usize][x.1 as usize]; if done.iter().any(|d| d.0 == c) { continue }
                sets[w as usize] = p.teams[x.0 as usize][x.1 as usize].clone(); let b = world(&was, &sets, None, base, seed); let l = *b.legal_actions(foe); if l.is_waiting() { done.push((c, 0.0)); continue }
                let t = &b.state().side(foe).team; let q = net.policy(&net.look(&feat(&b)), &b, foe, l.slot(0)); let n = l.slot(0).len() as f32; let mut s = 0.0; let mut can = false;
                for (a, q) in l.slot(0).iter().zip(q) { if match (did.to, *a) { (Some(y), SlotAction::Switch(i)) => { let id = t[i as usize].id; id == y || y >= met && id >= met } (None, SlotAction::Move { .. }) => { let m = did.mv.unwrap(); number(t, *a) == move_no(m.0) + 1000 * m.1 as u16 } _ => false } { s += q; can = true } }
                // a choice this world does not offer says something is amiss with the world, mostly
                done.push((c, if can { (0.95 * s + 0.05 / n).ln() } else { (0.02 / n).ln() }));
            }
            for (c, l) in done { *k.read.odds.entry((w, c)).or_insert(0.0) += self.read * l }
        }
    }
    pub fn worlds(&self, k: &Known, truth: &dyn Fn() -> Vec<RandomSet>, base: &Battle, seed: u64) -> Vec<(f32, Battle)> {
        let mut r = BattleRng::new(Seed::fast(mix(seed))); let g = (!self.open).then(|| Guess::new(k)); let force = !matches!(k.own.request, pikapro_view::OwnRequest::Move);
        (0..self.worlds).map(|i| {
            let sets = match &g { Some(g) => { let mut s = g.draw(k, &mut r); if self.shown > 0 { let t = truth(); for i in 0..k.foe().mons.len().min(s.len()) { let (a, b) = (&mut s[i], &t[i]); if self.shown == 15 { *a = b.clone() } if self.shown & 1 != 0 { a.moves = b.moves.clone() } if self.shown & 2 != 0 { a.item = b.item } if self.shown & 4 != 0 { a.ability = b.ability } if self.shown & 8 != 0 { a.tera_type = b.tera_type } } } s } None => truth() };
            // a move of the foe still to come this turn: any it could have chosen
            let act = k.foe().slots[0].row.unwrap_or(0) as usize; let reply = (force && !k.over && !k.foe().slots[0].moved_this_turn).then(|| SlotAction::Move { index: r.random(sets[act].moves.len().max(1) as u32) as u8, target: None, gimmick: None });
            (1.0, world(k, &sets, reply, base, mix(seed ^ (i as u64) << 32)))
        }).collect()
    }
    /// The search's findings; with one choice, just that.
    pub fn think(&self, k: &Known, truth: &dyn Fn() -> Vec<RandomSet>, b: &Battle, base: &Battle, seed: u64) -> Found {
        let l = *b.legal_actions(k.me); if l.slot(0).len() == 1 { return Found { mix: vec![(l.slot(0)[0], 1.0, 0.5)], value: 0.5, iters: 0, nodes: 0, depth: 0.0, rolls: 0 } }
        let w = self.worlds(k, truth, base, seed);
        self.search(k, &w, base, seed)
    }
    /// What the model of people says the foe will do, by world, in the order of its choices there. None where it has none.
    fn foresight(&self, f: &crate::folk_net::FolkNet, k: &Known, w: &[(f32, Battle)], base: &Battle, seed: u64) -> Option<Vec<Vec<f32>>> {
        let turns = &k.story.as_ref()?.turns; let foe = k.me.foe(); let net = self.net.as_deref()?; let sets = self.drawn(k, seed);
        if turns.last()?.known.log.turn != k.log.turn { return None } let g = Guess::of(&turns.last()?.known, k.me);
        w.iter().zip(&sets).enumerate().map(|(i, ((_, b), own))| {
            let acts = b.legal_actions(foe).slot(0); if acts.len() < 2 { return Some(vec![]) }
            let (mut o, _) = crate::folk::seen_by(&g, turns, foe, own, base, net, mix(seed ^ 77 ^ (i as u64) << 24))?; o.rating = self.rated; let q = f.shares(&o); let t = &b.state().side(foe).team;
            let mut g: Vec<f32> = acts.iter().map(|a| { let y = number(t, *a); o.kind.iter().position(|x| *x == y).map_or(0.0, |j| q[j]) }).collect(); let s: f32 = g.iter().sum(); if s <= 0.0 { return Some(vec![]) } for x in &mut g { *x /= s } Some(g)
        }).collect()
    }
    /// The same guesses at the foe's hand as `worlds` makes.
    fn drawn(&self, k: &Known, seed: u64) -> Vec<Vec<RandomSet>> { let mut r = BattleRng::new(Seed::fast(mix(seed))); let g = Guess::new(k); (0..self.worlds).map(|_| g.draw(k, &mut r)).collect() }
    /// Chooses knowing the foe's choice `c` in the true battle `b`: worlds whose sets do not allow it are left out if others do.
    pub fn foresee(&self, k: &Known, truth: &dyn Fn() -> Vec<RandomSet>, b: &Battle, base: &Battle, seed: u64, c: Choice, row: &dyn Fn(u8) -> Option<u8>) -> Choice {
        let foe = k.me.foe(); let l = *b.legal_actions(k.me); let Choice::Actions([c, _]) = c else { unreachable!() }; let met = k.foe().mons.len() as u8; let t = &b.state().side(foe).team;
        // who comes in, as the log's row; 99: one not seen yet
        let to = if let SlotAction::Switch(i) = c { Some(row(t[i as usize].id).unwrap_or(99)) } else { None };
        let mut w = self.worlds(k, truth, base, seed);
        let told: Vec<Option<u32>> = w.iter().map(|(_, x)| { let xt = &x.state().side(foe).team; x.legal_actions(foe).slot(0).iter().copied().find(|a| match (to, *a) { (Some(y), SlotAction::Switch(i)) => { let id = xt[i as usize].id; if y == 99 { id >= met } else { id == y } } (None, SlotAction::Move { .. }) => number(xt, *a) == number(t, c), _ => false }).map(|a| key(x, foe, a)) }).collect();
        let mut told = told; if told.iter().any(|t| t.is_some()) { let keep: Vec<bool> = told.iter().map(|t| t.is_some()).collect(); let mut i = 0; w.retain(|_| { i += 1; keep[i - 1] }); told.retain(|t| t.is_some()) }
        let mut p = self.p.clone(); p.told = Some(told); let f = run(&w, k.me, &p, self.net.as_deref(), None, seed);
        f.mix.iter().map(|x| x.0).find(|a| l.slot(0).contains(a)).map(Choice::single).unwrap_or_else(|| Choice::single(l.slot(0)[0]))
    }
    /// (`seed`: the one the worlds were made with.) The search over these worlds, with our own hand hidden from the foe if so asked (between turns only).
    pub fn search(&self, k: &Known, w: &[(f32, Battle)], base: &Battle, seed: u64) -> Found {
        let t0 = std::time::Instant::now();
        if let Some(f) = self.folk.as_deref().filter(|_| matches!(k.own.request, pikapro_view::OwnRequest::Move)) && let Some(g) = { /* whatever goes wrong here costs only the model's word */ let g = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| self.foresight(f, k, w, base, seed))).unwrap_or(None); FORESEEN[g.is_some() as usize].fetch_add(1, std::sync::atomic::Ordering::Relaxed); g } {
            let mut p = self.p.clone(); p.folk = Some(g); p.time = p.time.saturating_sub(t0.elapsed()).max(p.time / 2); return run(w, k.me, &p, self.net.as_deref(), None, seed) }
        if self.p.veil <= 0.0 || self.people.is_some() || !matches!(k.own.request, pikapro_view::OwnRequest::Move) { return self.look(w, k.me, seed) }
        // what the log shows of our side, and guesses for the rest, as for the foe's
        let mut r = BattleRng::new(Seed::fast(mix(seed ^ 0xba2d))); let mut o = k.clone(); o.watch = true; o.own.mons = Default::default(); o.read = Default::default(); let g = Guess::of(&o, k.me); let ours: Vec<Vec<RandomSet>> = (0..self.hands).map(|_| g.draw(&o, &mut r)).collect();
        let f = Guess::new(k); let n = 4.min(self.hands); let mut v = vec![]; let mut x = BattleRng::new(Seed::fast(mix(seed)));
        for i in 0..w.len() { let sets = f.draw(k, &mut x); v.push((0..n).map(|j| { let h = (i * n + j) % self.hands; (h as u16 + 1, both(&o, &ours[h], &sets, None, base, mix(seed ^ (i as u64) << 32))) }).collect()) }
        crate::veil::run(w, &v, k.me, &self.p, self.net.as_deref().expect("veil needs a network"), seed)
    }
    /// The search, or for `people` a draw: the choice drawn comes first, then the next one drawn, and so on.
    pub fn look(&self, w: &[(f32, Battle)], me: SideId, seed: u64) -> Found {
        let Some(sharp) = self.people else { 
            let (Some(net), true) = (self.net.as_deref(), self.roll > 0.0) else { return run(w, me, &self.p, self.net.as_deref(), self.foe.as_deref(), seed) };
            let t0 = std::time::Instant::now(); let mut p = self.p.clone(); p.time = p.time.mul_f32(self.short); let mut f = run(w, me, &p, Some(net), self.foe.as_deref(), seed);
            crate::roll::weigh(&mut f, w, me, net, self.roll, self.rolls, t0, self.p.time, seed); return f };
        let sees = self.val.as_deref().map(|v| run(w, me, &self.p, Some(v), None, seed));
        let net = self.net.as_deref().expect("people:net=FILE"); let mut m: Vec<(SlotAction, f32, f32)> = vec![]; let mut value = 0.0;
        for (_, b) in w {
            let l = *b.legal_actions(me); let o = net.look(&feat(b)); value += if me == SideId::P1 { o.value } else { 1.0 - o.value } / w.len() as f32;
            for (a, q) in l.slot(0).iter().zip(net.policy(&o, b, me, l.slot(0))) { match m.iter_mut().find(|x| x.0 == *a) { Some(x) => x.1 += q / w.len() as f32, None => m.push((*a, q / w.len() as f32, 0.5)) } }
        }
        let mut r = BattleRng::new(Seed::fast(mix(seed ^ 0x9e0))); let mut m: Vec<_> = m.into_iter().map(|x| { let u = (r.random(1 << 24) as f32 + 0.5) / (1 << 24) as f32; let worth = sees.as_ref().map_or(0.0, |f| f.mix.iter().find(|m| m.0 == x.0).map_or(0.0, |m| m.2)); (sharp * x.1.max(1e-9).ln() + self.sense * worth - (-u.ln()).ln(), x) }).collect();
        m.sort_by(|a, b| b.0.total_cmp(&a.0)); Found { mix: m.into_iter().map(|x| x.1).collect(), value, iters: 0, nodes: 0, depth: 0.0, rolls: 0 }
    }
    pub fn choose(&self, k: &Known, truth: &dyn Fn() -> Vec<RandomSet>, b: &Battle, base: &Battle, seed: u64) -> Choice {
        let l = *b.legal_actions(k.me); if self.random { return l.sample(&mut BattleRng::new(Seed::fast(seed))); }
        // the first choice the game itself allows
        self.think(k, truth, b, base, seed).mix.iter().map(|x| x.0).find(|a| l.slot(0).contains(a)).map(Choice::single).unwrap_or_else(|| l.sample(&mut BattleRng::new(Seed::fast(seed))))
    }
}
