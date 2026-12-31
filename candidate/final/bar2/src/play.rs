//! The victim, and the exploiter that holds an exact copy of it: shared by `bar2` (main.rs) and by the training of the exploiter's own network (bin/learn.rs). What both do is described in main.rs.
use crate::reader::{self, act, Reader};
use lab::{sal::Sw, *};
use metagross::player::Mg;
use salamence::{past::Past, search::Search};
use std::time::Duration;
use vgc::{rng::{Rng as _, Xoshiro}, search::player::Player, sim::choice::{Choice, TeamChoice}, state::*, team::PokemonSet};

/// The engine under attack, and the exact copy an attacker may hold.
pub enum Victim { M(Mg, Xoshiro), G(Reader) }
/// What the victim guesses of its opponent, and with closed sheets how that one may see the victim.
pub struct Eyes<'a> { pub of_foe: Guess<'a>, pub mirror: Guess<'a>, pub open: bool }
impl Victim {
    pub fn preview(&mut self, b: &Battle, s: usize, open: bool) -> TeamChoice { match self { Victim::M(m, _) => m.team_preview(b, s), Victim::G(g) => g.preview(b, s, open) } }
    pub fn choose(&mut self, b: &Battle, s: usize, e: &Eyes, k: &Known) -> Choice { match self { Victim::G(g) => g.choose(b, s, &e.of_foe, k), Victim::M(m, r) => {
        let l = b.legal_choices(s, true); if l.len() == 1 { return l[0] } let mut p = m.p.clone(); if b.request != RequestKind::Move { p.time /= 4 }
        // as Metagross v0.2 plays: with closed sheets, three tenths of its opponent has to guess its sets
        let w = e.of_foe.worlds(b, 1 - s, k, 6, r); let mut alts = vec![]; if !e.open && b.request == RequestKind::Move { for z in &w { alts.push(e.mirror.worlds(&z.1, s, k, 2, r).into_iter().map(|x| x.1).collect()) } }
        let mut se = metagross::search::Search::new(m.judge.as_mut(), p, r.next_u64()); if !alts.is_empty() { se.blind = alts; se.trust = 0.3 } let q = se.run(&w, s, None); metagross::search::take(&q.mix, 1.0, r) } } }
    pub fn observe(&mut self, b: &Battle, s: usize, c: Choice) { if let Victim::G(g) = self { g.observe(b, s, c) } }
    pub fn over(&mut self, end: &Battle, s: usize, k: &Known, theirs: &TeamChoice, six: &[PokemonSet], won: f32) { if let Victim::G(g) = self { g.over(end, s, k, theirs, six, won) } }
    pub fn time(&mut self, ms: u64, pv: u64) { let t = Duration::from_millis(ms); match self { Victim::M(m, _) => { m.p.time = t; m.pv = pv } Victim::G(g) => { g.sw.s.p.time = t; g.pv.s.pv = pv } } }
}
pub struct Copy { pub v: Victim, sw: Sw, pv: Sw, asks: usize, ask: u64, trust: f32, pvasks: usize, pvask: u64, room: f32, apv: u64, ams: u64, /** the fours its copy named at preview, as species */ fours: Vec<Vec<u16>>, r: Xoshiro, pub tell: [f64; 6], pub guess: Option<Choice>, /** in the training of a network only (`learn.rs`): the victim's real plan or move, given instead of asking; and the last search's own mix and value */ pub hint: Option<Choice>, pub hint4: Option<TeamChoice>, pub last: Option<(Vec<(Choice, f32)>, f32)> }
impl Copy {
    pub fn new(spec: &str, v: Victim, net: &str, pnet: &str, ams: u64, apv: u64, seed: u64) -> Copy {
        let get = |k: &str, d: f32| spec.split(':').find_map(|x| x.strip_prefix(k)?.strip_prefix('=')).map_or(d, |x| x.parse().unwrap()); let asks = get("asks", 3.0) as usize; let ask = get("askms", 2000.0) as u64; let pvasks = get("pvasks", 3.0) as usize; let pvask = get("pvaskms", 1000.0) as u64;
        assert!(asks as u64 * ask < ams && pvasks as u64 * pvask < apv, "no time of its own left"); let own = ams - asks as u64 * ask; let steps = get("steps", 0.0) as usize; let own = if steps > 0 { format!("steps={steps}") } else { format!("ms={own}") };
        Copy { v, sw: Sw::new(&format!("sw:{net}:{own}:theirs=24"), seed), pv: Sw::new(&format!("sw:{pnet}:pv={}", apv - pvasks as u64 * pvask), seed ^ 9), asks, ask, trust: get("trust", 0.75), pvasks, pvask, room: get("room", 20.0), apv, ams, fours: vec![], r: Xoshiro::new(seed ^ 0xc0), tell: [0.0; 6], guess: None, hint: None, hint4: None, last: None }
    }
    pub fn preview(&mut self, b: &Battle, me: usize, open: bool) -> TeamChoice {
        // it answers what its copy brings, as if it had met those plans before
        self.v.time(self.ask, self.pvask); let mut p = Past::default(); p.own.still = true; self.fours.clear(); let foe = 1 - me; let one = 50.0 / self.pvasks.max(1) as f32; let _ = (self.apv, self.ams);
        let told = self.hint4.take(); for i in 0..self.pvasks + told.is_some() as usize { let c = if i < self.pvasks { self.v.preview(b, foe, open) } else { told.unwrap() }; let mut l = [c.0[0], c.0[1]]; l.sort(); p.n += one; match p.leads.iter_mut().find(|x| x.0 == l) { Some(x) => x.1 += one, None => p.leads.push((l, one)) } for j in c.0 { p.brought[j as usize] += one } let mut f: Vec<u16> = c.0.iter().map(|j| b.sides[foe].mons[*j as usize].base_species).collect(); f.sort(); self.fours.push(f) }
        let s = &mut self.pv.s; let mut q = s.p.clone(); q.steps = 40; q.mine = 12; q.theirs = 12; q.time = Duration::from_millis(200);
        let f = salamence::preview::preview(s.net, &mut s.st, &[(1.0, *b)], me, Duration::from_millis(s.pv), &q, 0, self.r.next_u64(), (p.n > 0.0).then_some(&p)); salamence::preview::take(&f.mix, 1.0, &mut self.r)
    }
    /// `of_foe`: the victim's four as this side may guess them; `eyes`: what the victim guesses of us.
    pub fn choose(&mut self, b: &Battle, me: usize, of_foe: &Guess, eyes: &Eyes, k: &Known) -> Choice {
        self.guess = None; let l = b.legal_choices(me, false); if l.len() == 1 { return l[0] } let foe = 1 - me; let small = if b.request == RequestKind::Move { 1 } else { 4 };
        let four = |z: &Battle| { let mut f: Vec<u16> = (0..z.sides[foe].n as usize).map(|i| z.sides[foe].mons[i].base_species).collect(); f.sort(); f }; let mut w: Vec<(f32, Vec<u16>, Battle)> = vec![];
        for (p, z) in of_foe.worlds(b, foe, k, 24, &mut self.r) { let f = four(&z); match w.iter_mut().find(|y| y.1 == f) { Some(y) => y.0 += p, None => w.push((p, f, z)) } }
        let n = self.fours.len().max(1) as f32; for x in w.iter_mut() { x.0 *= 1.0 + self.room * self.fours.iter().filter(|f| **f == x.1).count() as f32 / n }
        w.sort_by(|a, b| b.0.total_cmp(&a.0)); w.truncate(6); let t: f32 = w.iter().map(|x| x.0).sum(); let w: Vec<(f32, Battle)> = w.into_iter().map(|x| (x.0 / t, x.2)).collect();
        // what the copy would play, asked in positions drawn by their weight; named by Pokémon, move and target, so that an answer means the same in another position
        self.v.time(self.ask / small, self.pvask); let mut said: Vec<([(u16, u16, i8); 2], Choice, f32)> = vec![]; let many = w[0].1.legal_choices(foe, false).len() > 1;
        if many { for _ in 0..self.asks { let mut u = self.r.next_f64() as f32; let z = w.iter().find(|x| { u -= x.0; u <= 0.0 }).unwrap_or(&w[0]); let c = self.v.choose(&z.1, foe, eyes, k); let a = [0, 1].map(|q| act(&z.1, foe, q, &c.slots[q])); match said.iter_mut().find(|x| x.0 == a) { Some(x) => x.2 += 1.0, None => said.push((a, c, 1.0)) } } }
        if let Some(c) = self.hint.take() { if many { said.push(([0, 1].map(|q| act(b, foe, q, &c.slots[q])), c, 1.0)) } }
        let s = &mut self.sw.s; let mut p = s.p.clone(); p.time /= small as u32; let f = Search::new(s.net, &mut s.st, p, self.r.next_u64()).run(&w, me, None);
        self.last = Some((f.mix.clone(), f.value));
        let mut v: Vec<f32> = f.mix.iter().map(|x| 1e-3 * x.1).collect(); let all: f32 = said.iter().map(|x| x.2).sum();
        for (z, y) in f.theirs.iter().enumerate() { let m = y.len(); let eq: f32 = y.iter().map(|x| x.1).sum::<f32>().max(1e-9); let mut q: Vec<f32> = y.iter().map(|x| { let a = [0, 1].map(|q| act(&w[z].1, foe, q, &x.0.slots[q])); said.iter().find(|s| s.0 == a).map_or(0.0, |s| s.2) }).collect();
            // answers its own list doesn't hold leave it with the search's replies
            let t: f32 = q.iter().sum(); let g = if all > 0.0 { self.trust * t / all } else { 0.0 }; for (j, x) in q.iter_mut().enumerate() { *x = g * *x / t.max(1e-9) + (1.0 - g) * y[j].1 / eq } for (i, o) in v.iter_mut().enumerate() { *o += w[z].0 * (0..m).map(|j| q[j] * f.games[z][i * m + j]).sum::<f32>() } }
        let i = reader::top(&v); if many && b.request == RequestKind::Move && all > 0.0 { let top = said.iter().max_by(|a, b| a.2.total_cmp(&b.2)).unwrap(); self.guess = Some(top.1); self.tell[0] += 1.0; self.tell[1] += (top.2 / all) as f64; let was = reader::top(&f.mix.iter().map(|x| x.1).collect::<Vec<_>>()); self.tell[3] += (i != was) as u8 as f64; self.tell[4] += f.steps as f64 }
        f.mix[i].0
    }
}
