//! Pokémon sets and teams: Showdown's paste format, and Champions stat calculation.

use crate::dex::*;

#[derive(Clone, Debug, PartialEq)]
pub struct PokemonSet {
    pub species: SpeciesId,
    pub item: ItemId,
    pub ability: AbilityId,
    pub moves: Vec<MoveId>,
    pub nature: usize,
    /// Champions stat points (0..=32 each, 66 in all), in hp atk def spa spd spe order.
    pub sp: [u8; 6],
    pub level: u8,
    pub gender: char,
}

/// Champions stats at level 50: HP = base + SP + 75, others = base + SP + 20, then nature (x1.1 / x0.9, truncated).
pub fn calc_stats(species: &SpeciesData, sp: &[u8; 6], nature: &Nature) -> [u16; 6] {
    calc_stats_at(species, sp, nature, 50)
}

/// The same at any level, as the random formats' Level Clause Mod counts them: the first stat point is worth 4 EVs and
/// each further one 8, in the main series' formula.
pub fn calc_stats_at(species: &SpeciesData, sp: &[u8; 6], nature: &Nature, level: u8) -> [u16; 6] {
    let mut st = [0u16; 6];
    for i in 0..6 {
        let b = species.base[i] as u32 + sp[i] as u32;
        let at = |level: u32| (2 * species.base[i] as u32 + 31 + (2 * sp[i] as u32).saturating_sub(1)) * level / 100;
        if i == HP {
            st[i] = if level == 50 { b + 75 } else { at(level as u32) + level as u32 + 10 } as u16;
            continue;
        }
        let mut s = if level == 50 { b + 20 } else { at(level as u32) + 5 };
        if nature.plus == Some(i) {
            s = s * 110 / 100;
        } else if nature.minus == Some(i) {
            s = s * 90 / 100;
        }
        st[i] = s as u16;
    }
    st
}

impl PokemonSet {
    pub fn stats(&self) -> [u16; 6] {
        let d = dex();
        calc_stats_at(d.sp(self.species), &self.sp, &d.natures[self.nature], self.level)
    }

    pub fn name(&self) -> &str {
        &dex().sp(self.species).name
    }

    /// The set in Showdown's paste format (Champions: the EVs line holds stat points).
    pub fn to_paste(&self) -> String {
        let d = dex();
        let mut s = d.sp(self.species).name.clone();
        if self.gender == 'M' || self.gender == 'F' {
            s += &format!(" ({})", self.gender);
        }
        if self.item != NO_ITEM {
            s += &format!(" @ {}", d.item(self.item).name);
        }
        s += "\n";
        s += &format!("Ability: {}\nLevel: {}\n", d.ability(self.ability).name, self.level);
        let labels = ["HP", "Atk", "Def", "SpA", "SpD", "Spe"];
        let evs: Vec<String> = (0..6).filter(|&i| self.sp[i] > 0).map(|i| format!("{} {}", self.sp[i], labels[i])).collect();
        if !evs.is_empty() {
            s += &format!("EVs: {}\n", evs.join(" / "));
        }
        s += &format!("{} Nature\n", d.natures[self.nature].name);
        for &m in &self.moves {
            s += &format!("- {}\n", d.mv(m).name);
        }
        s
    }

    /// Showdown's packed-ish one-line form used in logs.
    pub fn short(&self) -> String {
        let d = dex();
        format!(
            "{} @ {} [{}] {}",
            d.sp(self.species).name,
            d.item(self.item).name,
            d.ability(self.ability).name,
            self.moves.iter().map(|&m| d.mv(m).name.as_str()).collect::<Vec<_>>().join("/")
        )
    }
}

/// Parses a team in Showdown's paste format. Unknown names are errors.
pub fn parse_paste(text: &str) -> Result<Vec<PokemonSet>, String> {
    let d = dex();
    let mut sets = vec![];
    for block in text.split("\n\n").map(str::trim).filter(|b| !b.is_empty()) {
        let mut lines = block.lines().map(str::trim).filter(|l| !l.is_empty());
        let first = lines.next().unwrap();
        let (name_part, item_part) = match first.split_once(" @ ") {
            Some((a, b)) => (a.trim(), Some(b.trim())),
            None => (first, None),
        };
        // "Nickname (Species) (M)" or "Species (F)"
        let mut name = name_part.to_string();
        let mut gender = ' ';
        for g in ["(M)", "(F)"] {
            if name.ends_with(g) {
                gender = g.chars().nth(1).unwrap();
                name = name[..name.len() - 3].trim().to_string();
            }
        }
        if let (Some(a), Some(b)) = (name.rfind('('), name.rfind(')')) {
            if b > a {
                name = name[a + 1..b].to_string();
            }
        }
        let species = d.species_id(&name).ok_or(format!("unknown species {name}"))?;
        let item = match item_part {
            Some(i) => d.item_id(i).ok_or(format!("unknown item {i}"))?,
            None => NO_ITEM,
        };
        let mut set = PokemonSet {
            species,
            item,
            ability: d.sp(species).abilities.first().copied().unwrap_or(NO_ABILITY),
            moves: vec![],
            nature: d.nature_index("Serious").unwrap_or(0),
            sp: [0; 6],
            level: 50,
            gender,
        };
        for line in lines {
            if let Some(a) = line.strip_prefix("Ability:") {
                set.ability = d.ability_id(a.trim()).ok_or(format!("unknown ability {a}"))?;
            } else if let Some(l) = line.strip_prefix("Level:") {
                set.level = l.trim().parse().unwrap_or(50);
            } else if let Some(e) = line.strip_prefix("EVs:") {
                for part in e.split('/') {
                    let mut it = part.split_whitespace();
                    let (Some(n), Some(stat)) = (it.next(), it.next()) else { continue };
                    let i = ["hp", "atk", "def", "spa", "spd", "spe"].iter().position(|s| s.eq_ignore_ascii_case(stat));
                    if let (Some(i), Ok(n)) = (i, n.parse::<u16>()) {
                        // Showdown pastes for Champions hold stat points; classic EVs (up to 252) are converted.
                        set.sp[i] = if n > 32 { ((n + 4) / 8).min(32) as u8 } else { n as u8 };
                    }
                }
            } else if let Some(n) = line.strip_suffix(" Nature") {
                set.nature = d.nature_index(n.trim()).ok_or(format!("unknown nature {n}"))?;
            } else if let Some(m) = line.strip_prefix('-') {
                let m = m.trim();
                set.moves.push(d.move_id(m).ok_or(format!("unknown move {m}"))?);
            }
        }
        sets.push(set);
    }
    Ok(sets)
}

pub fn to_paste(team: &[PokemonSet]) -> String {
    team.iter().map(|s| s.to_paste()).collect::<Vec<_>>().join("\n")
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn paste_roundtrip_and_stats() {
        let t = parse_paste(
            "Incineroar @ Sitrus Berry\nAbility: Intimidate\nLevel: 50\nEVs: 32 HP / 14 Def / 20 SpD\nCareful Nature\n- Fake Out\n- Parting Shot\n- Flare Blitz\n- Protect\n",
        )
        .unwrap();
        let st = t[0].stats();
        // Incineroar 95/115/90/80/90/60
        assert_eq!(st[HP], 95 + 32 + 75);
        assert_eq!(st[DEF], 90 + 14 + 20);
        assert_eq!(st[SPA], (80 + 20) * 90 / 100);
        assert_eq!(st[SPD], (90 + 20 + 20) * 110 / 100);
        let back = parse_paste(&to_paste(&t)).unwrap();
        assert_eq!(back, t);
    }
}

/// Reads a Showdown teambuilder backup (`=== [format] name ===` headers) into named teams. A file without headers
/// is one team.
pub fn parse_team_file(text: &str) -> Result<Vec<(String, Vec<PokemonSet>)>, String> {
    let mut out = vec![];
    let mut name = String::from("team");
    let mut cur = String::new();
    let flush = |name: &str, cur: &mut String, out: &mut Vec<(String, Vec<PokemonSet>)>| -> Result<(), String> {
        if cur.trim().is_empty() {
            return Ok(());
        }
        let team = parse_paste(cur).map_err(|e| format!("{name}: {e}"))?;
        out.push((name.to_string(), team));
        cur.clear();
        Ok(())
    };
    for line in text.lines() {
        let t = line.trim();
        if t.starts_with("===") && t.ends_with("===") {
            flush(&name, &mut cur, &mut out)?;
            let inner = t.trim_matches('=').trim();
            name = match inner.find(']') {
                Some(i) => inner[i + 1..].trim().to_string(),
                None => inner.to_string(),
            };
        } else {
            cur.push_str(line);
            cur.push('\n');
        }
    }
    flush(&name, &mut cur, &mut out)?;
    Ok(out)
}
