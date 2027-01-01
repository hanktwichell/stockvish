//! What each Pokemon does to each of the other side's: the likely damage of its best attack as a share of the HP left, who is faster, and
//! the damage of every choice offered. Worked out from the features alone (`feat::Feat`), so saved games can be given these facts afterwards.
//! An estimate: average roll, accuracy and the usual critical hits counted in; the field's weather, terrain and screens are not.
use crate::feat::*;
use pikapro_data::{gen9::DEX, *};
use std::sync::LazyLock;

/// `best[s][i][j]`: side `s`'s `i`-th against the other side's `j`-th, a share of its HP left (at most 2); `fast`: 1 faster, 0 as fast, -1 slower.
#[derive(Clone, Copy, PartialEq, Debug)]
pub struct Pairs { pub best: [[[f32; 6]; 6]; 2], pub fast: [[[i8; 6]; 6]; 2] }

/// One Pokemon as the features give it.
#[derive(Clone)]
pub struct M { sp: usize, item: &'static str, abil: &'static str, pub moves: [u16; 4], pub n: usize, status: u16, tera: Type, on: bool, hp: f32, max: f32, st: [f32; 6], level: f32, stage: [i8; 5], types: TypeSet }

struct Mv { ty: Type, phys: bool, bp: f32, acc: f32, prio: bool, d: &'static MoveData, id: String }
static MOVES: LazyLock<Vec<Mv>> = LazyLock::new(|| DEX.moves.iter().map(|d| { let id = to_id(d.name);
    let mut bp = d.base_power as f32;
    bp = match id.as_str() { "lowkick" | "grassknot" | "heavyslam" | "heatcrash" => 75.0, "gyroball" | "electroball" => 60.0, "reversal" | "flail" => 50.0, "return" | "frustration" => 102.0, "tripleaxel" => 40.0, "beatup" => 10.0, "ragefist" => 60.0, "trumpcard" => 40.0, "fling" => 30.0, "hardpress" | "crushgrip" | "wringout" => 60.0, _ => bp };
    if let Some((a, b)) = d.multihit { bp *= if a == b { a as f32 } else if b == 10 { 7.0 } else { 3.1 } }
    Mv { ty: d.ty, phys: d.category == MoveCategory::Physical, bp: if d.category == MoveCategory::Status { 0.0 } else { bp }, acc: d.accuracy.map_or(1.0, |a| a as f32 / 100.0), prio: d.priority > 0, d, id } }).collect());
static ITEMS: LazyLock<Vec<&'static str>> = LazyLock::new(|| DEX.items.iter().map(|x| &*to_id(x.name).leak()).collect());
static ABILS: LazyLock<Vec<&'static str>> = LazyLock::new(|| DEX.abilities.iter().map(|x| &*to_id(x.name).leak()).collect());

pub fn read(f: &Feat, s: usize, i: usize) -> Option<M> {
    let n = &f.num[s][i]; if n[1] <= 0.0 { return None }
    let mut m = M { sp: 0, item: "", abil: "", moves: [0; 4], n: 0, status: 0, tera: Type::Unknown, on: false, hp: 0.0, max: 0.0, st: [0.0; 6], level: 0.0, stage: [0; 5], types: DEX.species[0].types };
    for &x in f.mon[s][i].iter().take_while(|x| **x > 0) {
        if x < ITM { m.sp = (x - SPE) as usize } else if x < ABI { m.item = ITEMS.get((x - ITM) as usize).copied().unwrap_or("") } else if x < TER { m.abil = ABILS.get((x - ABI) as usize).copied().unwrap_or("") }
        else if x < TED { m.tera = ty(x - TER) } else if x < MOV { m.on = true } else if x < STA { if m.n < 4 { m.moves[m.n] = x - MOV; m.n += 1 } } else { m.status = x - STA }
    }
    let d = DEX.species.get(m.sp)?; m.types = d.types; m.max = n[2] * 384.0; m.hp = n[1] * m.max; for j in 1..6 { m.st[j] = n[j + 2] * 256.0 } m.st[0] = m.max;
    let h = d.base_stats[Stat::Hp] as f32; m.level = if h <= 1.0 { 85.0 } else { ((m.max - 10.0) * 100.0 / (2.0 * h + 152.0)).round().clamp(1.0, 100.0) };
    if i == 0 { for &x in f.act[s].iter().take_while(|x| **x > 0) { if (BOO..VOL).contains(&x) { let (j, v) = ((x - BOO) / 13, (x - BOO) % 13); if j < 5 { m.stage[j as usize] = v as i8 - 6 } } } }
    Some(m)
}
fn ty(x: u16) -> Type { Type::TERA.get(x as usize).copied().unwrap_or(Type::Unknown) }
#[inline] fn staged(x: f32, s: i8) -> f32 { if s >= 0 { x * (2 + s) as f32 / 2.0 } else { x * 2.0 / (2 - s) as f32 } }
pub fn speed(m: &M) -> f32 {
    let mut x = staged(m.st[5], m.stage[4]); if m.item == "choicescarf" { x *= 1.5 } if m.status == 4 && m.abil != "quickfeet" { x *= 0.5 } if m.abil == "quickfeet" && m.status > 1 { x *= 1.5 } x
}
fn is(m: &MoveData, f: MoveFlags) -> bool { m.flags.contains(f) }
/// The share of `d`'s HP left that `a` takes with move `id` on average, accuracy counted in; `tera`: with Terastallization.
pub fn hit(a: &M, d: &M, id: u16, tera: bool) -> f32 {
    let Some(m) = MOVES.get(id as usize) else { return 0.0 }; let on = a.on || tera; let k = m.id.as_str(); let mut acc = if matches!(a.abil, "noguard") || d.abil == "noguard" { 1.0 } else { m.acc }; let ig = matches!(a.abil, "moldbreaker" | "teravolt" | "turboblaze") || matches!(k, "sunsteelstrike" | "moongeistbeam" | "photongeyser");
    let da = if ig { "" } else { d.abil }; let left = |x: f32| (x * acc.min(1.0) / d.hp.max(1.0)).min(2.0);
    let on_types = |t: Type| -> f32 {
        if t == Type::Stellar { return if d.on { 2.0 } else { 1.0 } }
        let one = |x: Type| -> f32 { if k == "freezedry" && x == Type::Water { return 2.0 } match t.against(x) { Effectiveness::Immune => if x == Type::Ghost && matches!(a.abil, "scrappy" | "mindseye") || x == Type::Flying && k == "thousandarrows" { 1.0 } else { 0.0 }, Effectiveness::Exp(n) => 2f32.powi(n as i32) } };
        if d.on && d.tera != Type::Stellar { one(d.tera) } else { one(d.types.primary) * d.types.secondary.map_or(1.0, one) }
    };
    match k { // damage that no stat changes
        "seismictoss" | "nightshade" => return if on_types(m.ty) > 0.0 { left(a.level) } else { 0.0 }, "superfang" | "ruination" | "naturesmadness" => return if on_types(m.ty) > 0.0 { 0.5 * acc } else { 0.0 },
        "endeavor" => return if on_types(m.ty) > 0.0 { left((d.hp - a.hp).max(0.0)) } else { 0.0 }, "finalgambit" => return if on_types(m.ty) > 0.0 { left(a.hp) } else { 0.0 }, _ => {} }
    if m.bp <= 0.0 { return 0.0 }
    let mut p = m.bp; let mut t = m.ty; let mut phys = m.phys; let sum = |s: &[i8; 5]| s.iter().filter(|x| **x > 0).map(|x| *x as f32).sum::<f32>();
    match k {
        "terablast" => if on { t = a.tera; phys = staged(a.st[1], a.stage[0]) > staged(a.st[3], a.stage[2]); if t == Type::Stellar { p = 100.0 } }, "terastarstorm" => if on { t = Type::Stellar }, "photongeyser" => phys = staged(a.st[1], a.stage[0]) > staged(a.st[3], a.stage[2]),
        "acrobatics" => if a.item.is_empty() { p *= 2.0 }, "facade" => if a.status > 1 { p *= 2.0 }, "hex" | "infernalparade" => if d.status > 1 { p *= 2.0 }, "knockoff" => if !d.item.is_empty() { p *= 1.5 }, "storedpower" | "powertrip" => p += 20.0 * sum(&a.stage),
        "eruption" | "waterspout" | "dragonenergy" => p *= a.hp / a.max, "reversal" | "flail" => { let r = a.hp / a.max; p = if r < 0.042 { 200.0 } else if r < 0.105 { 150.0 } else if r < 0.209 { 100.0 } else if r < 0.355 { 80.0 } else if r < 0.688 { 40.0 } else { 20.0 } }
        "gyroball" => p = (25.0 * speed(d) / speed(a).max(1.0)).min(150.0), "electroball" => { let r = speed(a) / speed(d).max(1.0); p = if r >= 4.0 { 150.0 } else if r >= 3.0 { 120.0 } else if r >= 2.0 { 80.0 } else if r >= 1.0 { 60.0 } else { 40.0 } }
        "lowkick" | "grassknot" => { let w = DEX.species[d.sp].weight_hg as f32 / 10.0; p = if w >= 200.0 { 120.0 } else if w >= 100.0 { 100.0 } else if w >= 50.0 { 80.0 } else if w >= 25.0 { 60.0 } else if w >= 10.0 { 40.0 } else { 20.0 } }
        "heavyslam" | "heatcrash" => { let r = DEX.species[a.sp].weight_hg as f32 / DEX.species[d.sp].weight_hg.max(1) as f32; p = if r >= 5.0 { 120.0 } else if r >= 4.0 { 100.0 } else if r >= 3.0 { 80.0 } else if r >= 2.0 { 60.0 } else { 40.0 } }
        "hardpress" | "crushgrip" | "wringout" => p = 100.0 * d.hp / d.max, "tripleaxel" => p = 108.0, "ivycudgel" | "ragingbull" => if let Some(x) = DEX.species[a.sp].types.secondary && k == "ivycudgel" { if DEX.species[a.sp].types.primary == Type::Grass { t = x } } else if let Some(x) = DEX.species[a.sp].types.secondary { t = x },
        "aurawheel" => {} "judgment" | "multiattack" | "revelationdance" => t = DEX.species[a.sp].types.primary, _ => {}
    }
    if let Some((x, y)) = m.d.multihit && x != y && y < 10 { p *= if a.abil == "skilllink" { 5.0 / 3.1 } else if a.item == "loadeddice" { 4.5 / 3.1 } else { 1.0 } }
    if t == Type::Normal { let n = match a.abil { "pixilate" => Type::Fairy, "aerilate" => Type::Flying, "refrigerate" => Type::Ice, "galvanize" => Type::Electric, _ => t }; if n != t { t = n; p *= 1.2 } }
    if a.abil == "liquidvoice" && is(m.d, MoveFlags::SOUND) { t = Type::Water }
    let e = on_types(t); if e == 0.0 { return 0.0 }
    // what an ability stops altogether
    if t == Type::Ground && (da == "levitate" || d.item == "airballoon") && k != "thousandarrows" { return 0.0 }
    let stop = match da { "flashfire" | "wellbakedbody" => t == Type::Fire, "waterabsorb" | "stormdrain" | "dryskin" => t == Type::Water, "voltabsorb" | "lightningrod" | "motordrive" => t == Type::Electric, "sapsipper" => t == Type::Grass, "eartheater" => t == Type::Ground, "soundproof" => is(m.d, MoveFlags::SOUND), "bulletproof" => is(m.d, MoveFlags::BULLET), "windrider" => is(m.d, MoveFlags::WIND), "queenlymajesty" | "dazzling" | "armortail" => m.prio, "wonderguard" => e <= 1.0, "goodasgold" => false, _ => false };
    if stop { return 0.0 }
    let same = a.types.contains(t); let mut x = if on { if t == Type::Stellar { if same { 2.0 } else { 1.2 } } else if t == a.tera { if same { 2.0 } else { 1.5 } } else if same { 1.5 } else { 1.0 } } else if same { 1.5 } else { 1.0 };
    if a.abil == "adaptability" && x > 1.0 { x += 0.25 * if x >= 2.0 { 1.0 } else { 2.0 } } if matches!(a.abil, "protean" | "libero") && x == 1.0 && !on { x = 1.5 }
    if on && t == a.tera && t != Type::Stellar && p < 60.0 && m.bp > 0.0 && !m.prio && m.d.multihit.is_none() { p = 60.0 }
    x *= match a.abil { "technician" if m.d.base_power <= 60 => 1.5, "sheerforce" if !m.d.secondaries.is_empty() => 1.3, "toughclaws" if is(m.d, MoveFlags::CONTACT) => 1.3, "strongjaw" if is(m.d, MoveFlags::BITE) => 1.5, "sharpness" if is(m.d, MoveFlags::SLICING) => 1.5, "ironfist" if is(m.d, MoveFlags::PUNCH) => 1.2, "megalauncher" if is(m.d, MoveFlags::PULSE) => 1.5, "punkrock" if is(m.d, MoveFlags::SOUND) => 1.3, "reckless" if m.d.recoil.is_some() => 1.2,
        "transistor" if t == Type::Electric => 1.3, "dragonsmaw" if t == Type::Dragon => 1.5, "steelworker" | "steelyspirit" if t == Type::Steel => 1.5, "rockypayload" if t == Type::Rock => 1.5, "waterbubble" if t == Type::Water => 2.0, "fairyaura" if t == Type::Fairy => 1.33, "darkaura" if t == Type::Dark => 1.33, "tintedlens" if e < 1.0 => 2.0, "neuroforce" if e > 1.0 => 1.25,
        "blaze" if t == Type::Fire && a.hp * 3.0 <= a.max => 1.5, "torrent" if t == Type::Water && a.hp * 3.0 <= a.max => 1.5, "overgrow" if t == Type::Grass && a.hp * 3.0 <= a.max => 1.5, "swarm" if t == Type::Bug && a.hp * 3.0 <= a.max => 1.5, _ => 1.0 };
    x *= match a.item { "lifeorb" => 1.3, "expertbelt" if e > 1.0 => 1.2, "choiceband" if phys => 1.5, "choicespecs" if !phys => 1.5, "lightball" => 2.0, "thickclub" if phys => 2.0, "wellspringmask" | "hearthflamemask" | "cornerstonemask" => 1.2, "muscleband" if phys => 1.1, "wiseglasses" if !phys => 1.1, "punchingglove" if is(m.d, MoveFlags::PUNCH) => 1.1, "adamantorb" | "lustrousorb" | "griseousorb" | "adamantcrystal" | "lustrousglobe" | "griseouscore" | "souldew" if same => 1.2, _ => 1.0 };
    x *= match da { "thickfat" if matches!(t, Type::Fire | Type::Ice) => 0.5, "heatproof" | "waterbubble" if t == Type::Fire => 0.5, "purifyingsalt" if t == Type::Ghost => 0.5, "dryskin" if t == Type::Fire => 1.25, "fluffy" => (if is(m.d, MoveFlags::CONTACT) { 0.5 } else { 1.0 }) * if t == Type::Fire { 2.0 } else { 1.0 }, "icescales" if !phys => 0.5, "punkrock" if is(m.d, MoveFlags::SOUND) => 0.5, "filter" | "solidrock" if e > 1.0 => 0.75, "multiscale" if d.hp >= d.max => 0.5, _ => 1.0 };
    if d.abil == "prismarmor" && e > 1.0 { x *= 0.75 } if matches!(d.abil, "shadowshield" | "terashell") && d.hp >= d.max { x *= 0.5 }
    // attack and defence
    let vs_def = phys || matches!(k, "psyshock" | "psystrike" | "secretsword"); let j = if phys { 1 } else { 3 }; let sa = if d.abil == "unaware" && !ig { 0 } else { a.stage[j - 1] };
    let mut at = match k { "foulplay" => staged(d.st[1], d.stage[0]), "bodypress" => staged(a.st[2], a.stage[1]), _ => staged(a.st[j], sa) };
    at *= match a.abil { "hugepower" | "purepower" if phys => 2.0, "gorillatactics" | "hustle" if phys => 1.5, "guts" if phys && a.status > 1 => 1.5, "toxicboost" if phys && (5..13).contains(&a.status) => 1.5, "flareboost" if !phys && a.status == 2 => 1.5, "defeatist" if a.hp * 2.0 <= a.max => 0.5, "orichalcumpulse" if phys => 1.3, "hadronengine" if !phys => 1.3, _ => 1.0 }; if a.abil == "hustle" { acc *= 0.8 }
    let jd = if vs_def { 2 } else { 4 }; let flat = a.abil == "unaware" || matches!(k, "sacredsword" | "darkestlariat" | "chipaway"); let mut df = staged(d.st[jd], if flat { 0 } else { d.stage[jd - 1] });
    df *= match d.item { "assaultvest" if !vs_def => 1.5, "eviolite" if DEX.species[d.sp].nfe => 1.5, _ => 1.0 }; df *= match da { "furcoat" if vs_def => 2.0, "marvelscale" if vs_def && d.status > 1 => 1.5, _ => 1.0 };
    if a.abil == "swordofruin" && vs_def || a.abil == "beadsofruin" && !vs_def { df *= 0.75 } if d.abil == "tabletsofruin" && phys || d.abil == "vesselofruin" && !phys { at *= 0.75 }
    let burn = if phys && a.status == 2 && a.abil != "guts" && k != "facade" { 0.5 } else { 1.0 }; let crit = if matches!(da, "battlearmor" | "shellarmor") { 1.0 } else if matches!(k, "wickedblow" | "surgingstrikes" | "flowertrick" | "frostbreath" | "stormthrow") { 1.5 } else { match m.d.crit_ratio { 0 | 1 => 1.02, 2 => 1.06, _ => 1.25 } };
    let dmg = (((2.0 * a.level / 5.0 + 2.0).floor() * p * at / df.max(1.0) / 50.0) + 2.0) * 0.925 * x * e * burn * crit; (dmg * acc.min(1.0) / d.hp.max(1.0)).min(2.0)
}
/// The best attack of each on the other, and whether the first is faster (1), slower (-1) or as fast.
pub fn two(a: &M, b: &M) -> (f32, f32, i8) {
    let g = |a: &M, d: &M| a.moves[..a.n].iter().map(|m| hit(a, d, *m, false)).fold(0.0, f32::max); let (x, y) = (speed(a), speed(b)); (g(a, b), g(b, a), (x > y) as i8 - (x < y) as i8)
}
pub fn all(f: &Feat) -> ([[Option<M>; 6]; 2], Pairs) {
    let t = [0, 1].map(|s| std::array::from_fn(|i| read(f, s, i))); let mut o = Pairs { best: [[[0.0; 6]; 6]; 2], fast: [[[0; 6]; 6]; 2] };
    for s in 0..2 { for i in 0..6 { let Some(a) = &t[s][i] else { continue }; let va = speed(a); for j in 0..6 { let Some(d) = &t[1 - s][j] else { continue };
        o.best[s][i][j] = a.moves[..a.n].iter().map(|m| hit(a, d, *m, false)).fold(0.0, f32::max); let vd = speed(d); o.fast[s][i][j] = (va > vd) as i8 - (va < vd) as i8 } } }
    (t, o)
}
/// The damage of a choice, as numbered in the records (`net::number`), against the foe on the field; 0 for a switch.
pub fn choice(t: &[[Option<M>; 6]; 2], s: usize, kind: u16) -> f32 {
    if kind >= 2000 { return 0.0 } match (&t[s][0], &t[1 - s][0]) { (Some(a), Some(d)) => hit(a, d, kind % 1000, kind >= 1000), _ => 0.0 }
}
