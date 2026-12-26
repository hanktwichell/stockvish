//! Battle state. Plain data, cheap to clone (no heap allocation), so the search can copy it freely.

use crate::dex::*;
use crate::team::PokemonSet;

pub const NONE: u8 = 255;

#[derive(Copy, Clone, Debug, PartialEq, Eq)]
pub enum Weather {
    None,
    Sun,
    Rain,
    Sand,
    Snow,
}

impl Weather {
    pub fn parse(s: &str) -> Weather {
        match s {
            "sunnyday" | "sun" | "SunnyDay" => Weather::Sun,
            "raindance" | "rain" | "RainDance" => Weather::Rain,
            "sandstorm" | "sand" | "Sandstorm" => Weather::Sand,
            "snowscape" | "snow" | "hail" | "Snowscape" | "Snow" => Weather::Snow,
            _ => Weather::None,
        }
    }
    pub fn id(self) -> &'static str {
        match self {
            Weather::None => "",
            Weather::Sun => "sunnyday",
            Weather::Rain => "raindance",
            Weather::Sand => "sandstorm",
            Weather::Snow => "snowscape",
        }
    }
}

#[derive(Copy, Clone, Debug, PartialEq, Eq)]
pub enum Terrain {
    None,
    Electric,
    Grassy,
    Misty,
    Psychic,
}

impl Terrain {
    pub fn parse(s: &str) -> Terrain {
        match s {
            "electricterrain" | "electric" => Terrain::Electric,
            "grassyterrain" | "grassy" => Terrain::Grassy,
            "mistyterrain" | "misty" => Terrain::Misty,
            "psychicterrain" | "psychic" => Terrain::Psychic,
            _ => Terrain::None,
        }
    }
    pub fn id(self) -> &'static str {
        match self {
            Terrain::None => "",
            Terrain::Electric => "electricterrain",
            Terrain::Grassy => "grassyterrain",
            Terrain::Misty => "mistyterrain",
            Terrain::Psychic => "psychicterrain",
        }
    }
}

#[derive(Copy, Clone, Debug, PartialEq, Eq)]
pub enum ProtectKind {
    None,
    Protect,
    SpikyShield,
    KingsShield,
    BanefulBunker,
    SilkTrap,
    BurningBulwark,
    Obstruct,
}

/// Per-Pokémon volatile conditions (cleared on switch-out).
#[derive(Copy, Clone, Debug)]
pub struct Volatiles {
    pub protect: ProtectKind,
    /// The 'gem' volatile (duration 1: a Gem used up this turn): every move of the user until the end of the turn
    /// gets x1.3, a Future Sight landing at the end of it too; Thief and Magician take nothing meanwhile.
    pub gem: bool,
    /// Sparkling Aria's volatile, until the move ends
    pub sparkling: bool,
    /// Disguise took a hit; Mimikyu changes forme on the next Update.
    pub disguise_busted: bool,
    /// Ghost-type Curse: a quarter of max HP each turn.
    pub curse: bool,
    /// Berserk / Anger Shell holder hit by a single-hit move this action (Showdown's checkedBerserk false): healing
    /// berries wait until its AfterMoveSecondary check.
    pub berserk_hold: bool,
    /// Set by Baton Pass: the replacement copies boosts and volatiles (Showdown's copyvolatile).
    pub baton_pass: bool,
    /// Shed Tail's self-switch: the replacement gets the substitute only.
    pub shed_tail: bool,
    /// Showdown's lastMoveUsed's type (after ModifyType), for Conversion 2.
    pub last_used_type: Option<crate::dex::Type>,
    /// Lock-On: (the target's side, its team index, turns left); its moves at that Pokémon can't miss.
    pub lock_on: Option<(u8, u8, u8)>,
    /// Electrify: its moves this turn are Electric.
    pub electrify: bool,
    /// Illusion's disguise is up (set as it switches in when a Pokémon after it in the party is standing).
    pub illusion: bool,
    /// Showdown's `stall` volatile: counter for consecutive Protect-likes (1 = none active).
    pub stall_counter: u16,
    pub stall_active: bool,
    /// Ally Switch's own volatile: turns left (0 = none) and its success counter.
    pub ally_switch: u8,
    pub ally_switch_counter: u16,
    pub flinch: bool,
    pub helping_hand: u8,
    pub follow_me: bool,
    pub rage_powder: bool,
    pub encore_turns: u8,
    pub encore_move: u8,
    pub taunt_turns: u8,
    pub disable_turns: u8,
    pub disable_move: MoveId,
    pub substitute: u16,
    pub confusion: u8,
    pub choice_lock: Option<MoveId>,
    pub throat_chop: u8,
    pub yawn: u8,
    /// The Yawn came from its own side (Sleep Clause Mod lets that sleep through).
    pub yawn_own: bool,
    pub perish: u8,
    /// Two-turn move being charged (move, target loc).
    pub charging: Option<(MoveId, i8)>,
    pub recharge: bool,
    /// Outrage-like lock: (move, turns left, target loc).
    pub locked_move: Option<(MoveId, u8, i8)>,
    /// The locked move ran this turn (otherwise the lock ends at the end of the turn).
    pub lock_used: bool,
    /// Counter / Mirror Coat chosen this turn (their beforeTurnCallback volatiles).
    pub counter_chosen: bool,
    /// Supreme Overlord's fallen allies at switch-in (0-5).
    pub fallen: u8,
    pub mirror_coat_chosen: bool,
    /// This turn's last physical / special hit from a foe: (its slot, the HP lost).
    pub counter_hit: Option<(Pos, u16)>,
    pub mirror_coat_hit: Option<(Pos, u16)>,
    /// The last foe's move that damaged it since it came in (getLastDamagedBy(true)): slot, HP lost, this turn.
    pub last_foe_hit: Option<(Pos, u16, bool, u8)>,
    /// Earlier foes' last damaging hits (most recent first, one per foe, not the current one's): Showdown's
    /// attackedBy forgets an attacker that left the field, and getLastDamagedBy then falls back to these.
    pub older_foe_hits: [Option<(Pos, u16, u8)>; 2],
    pub focus_energy: bool,
    pub leech_seed: Option<(u8, u8)>,
    pub partial_trap: u8,
    pub trap_source: Option<(u8, u8)>,
    /// The partial trap's source (Fire Spin, Whirlpool...), apart from a Block / Mean Look source.
    pub ptrap_source: Option<(u8, u8)>,
    /// The partial trap's damage is a sixth (its source held Binding Band when it started: boundDivisor)
    pub ptrap_big: bool,
    pub destiny_bond: bool,
    /// Destiny Bond's killer: the Pokémon whose move knocked this one out; it faints as this one's faint is
    /// processed (Showdown's onFaint), not during its move.
    pub dbond_src: Option<Pos>,
    pub endure: bool,
    pub roost: bool,
    pub glaive_rush: u8,
    pub trapped: bool,
    pub flash_fire: bool,
    pub charge: bool,
    pub salt_cure: bool,
    pub syrup_bomb: u8,
    /// Syrup Bomb's source (side, team index): the volatile ends at an Update once it isn't active.
    pub syrup_source: Option<(u8, u8)>,
    /// Octolock: its source (side, team index); -1 Def and Sp. Def each residual while the source stays.
    pub octolock: Option<(u8, u8)>,
    pub laser_focus: u8,
    pub magic_coat: bool,
    pub ability_suppressed: bool,
    pub imprison: bool,
    pub torment: bool,
    pub heal_block: u8,
    pub aqua_ring: bool,
    pub ingrain: bool,
    pub minimize: bool,
    pub type_changed: bool,
    pub smack_down: bool,
    pub drowsy: bool,
    pub electrified: bool,
    pub quash: bool,
    pub beak_blast: bool,
    /// Slow Start's turns left (the ability's counter; 0 = over).
    pub slow_start: u8,
    /// Attract: the (side, team index) of the Pokémon it is infatuated with.
    pub attract: Option<(u8, u8)>,
    /// Round moved this Pokémon's Round up (its sourceEffect): double power.
    pub round_boost: bool,
    /// The Round that moved this one up ignored abilities (Mold Breaker): Showdown copies the sourceEffect's
    /// ignoreAbility onto this Round.
    pub round_ignore: bool,
    /// Round's prioritizeAction marks this Pokémon's queued action (1, 2 with ignoreAbility); the action takes it
    /// as it starts, so a Round already running for it (an instructed one) isn't doubled.
    pub round_pending: u8,
    /// Ripen's abilityState.berryWeaken: it ate a resist berry (outside the damage step, e.g. through Teatime), so
    /// the next damage it takes is halved.
    pub berry_weaken: bool,
    /// Move slots used since switching in (Showdown's moveSlot.used; Last Resort).
    pub moves_used: u8,
    pub focus_punch: bool,
    /// Focus Punch's lostFocus: hit by a damaging move while tightening its focus.
    pub focus_lost: bool,
    /// Cud Chew's berry to eat again and its counter.
    pub cud_chew: Option<(ItemId, u8)>,
    /// Mirror Herb's stored copies of foes' raises.
    pub mirror_herb: [i8; 7],
    /// Opportunist's stored copies of foes' raises.
    pub opportunist: [i8; 7],
    /// Stored stats changed in battle (Power Split and co.): recalculated on switching out.
    pub stats_changed: bool,
    pub power_trick: bool,
    /// Uproar's turns left (its volatile's duration; locks the move, stops sleep).
    pub uproar: u8,
    /// Magnet Rise's turns left.
    pub magnet_rise: u8,
    pub dragon_cheer: bool,
    /// The Metronome item's volatile: the last move and how many times in a row.
    pub metro_last: MoveId,
    pub metro_n: u8,
    /// The Metronome item's volatile was removed by a move used without the item working: 1 while it still held
    /// one (Magic Room), 2 without one (a Metronome gained later starts a new volatile).
    pub metro_off: u8,
    pub no_retreat: bool,
    /// Trace still looking for an ability to copy (its onUpdate).
    pub trace_seek: bool,
    pub tar_shot: bool,
    pub stockpile: u8,
    /// Stockpile's def / spd raises that took effect (as negatives, Showdown's effectState).
    pub stockpile_def: i8,
    pub stockpile_spd: i8,
    /// mustrecharge's duration (2): it ends after two ends of turn even if the Pokémon never got to move
    /// (a Tatsugiri commanding after Giga Impact).
    pub recharge_left: u8,
    /// Commander: this Tatsugiri is inside its ally Dondozo (can't act, be hit, switch or be dragged out).
    pub commanding: bool,
    /// Commander: this Dondozo holds a Tatsugiri (its team index): trapped, can't be dragged out or pivot.
    pub commanded: Option<u8>,
    /// Fling's volatile: the thrown item leaves at the next Update.
    pub fling: bool,
    /// Protean / Libero changed the type once this switch-in (gen 9: once per entry).
    pub protean_used: bool,
}

impl Default for Volatiles {
    fn default() -> Self {
        Volatiles {
            protect: ProtectKind::None,
            gem: false,
            sparkling: false,
            disguise_busted: false,
            berserk_hold: false,
            curse: false,
            baton_pass: false,
            shed_tail: false,
            last_used_type: None,
            lock_on: None,
            electrify: false,
            illusion: false,
            stall_counter: 1,
            stall_active: false,
            ally_switch: 0,
            ally_switch_counter: 0,
            flinch: false,
            helping_hand: 0,
            follow_me: false,
            rage_powder: false,
            encore_turns: 0,
            encore_move: 0,
            taunt_turns: 0,
            disable_turns: 0,
            disable_move: 0,
            substitute: 0,
            confusion: 0,
            choice_lock: None,
            throat_chop: 0,
            yawn: 0,
            yawn_own: false,
            perish: 0,
            charging: None,
            recharge: false,
            locked_move: None,
            lock_used: false,
            counter_chosen: false,
            fallen: 0,
            mirror_coat_chosen: false,
            counter_hit: None,
            mirror_coat_hit: None,
            last_foe_hit: None,
            older_foe_hits: [None; 2],
            focus_energy: false,
            leech_seed: None,
            partial_trap: 0,
            ptrap_big: false,
            trap_source: None,
            ptrap_source: None,
            destiny_bond: false,
            dbond_src: None,
            endure: false,
            roost: false,
            glaive_rush: 0,
            trapped: false,
            flash_fire: false,
            charge: false,
            salt_cure: false,
            syrup_bomb: 0,
            syrup_source: None,
            octolock: None,
            laser_focus: 0,
            magic_coat: false,
            ability_suppressed: false,
            imprison: false,
            torment: false,
            heal_block: 0,
            aqua_ring: false,
            ingrain: false,
            minimize: false,
            type_changed: false,
            smack_down: false,
            drowsy: false,
            electrified: false,
            quash: false,
            beak_blast: false,
            slow_start: 0,
            attract: None,
            round_boost: false,
            round_ignore: false,
            round_pending: 0,
            berry_weaken: false,
            moves_used: 0,
            focus_punch: false,
            focus_lost: false,
            cud_chew: None,
            mirror_herb: [0; 7],
            opportunist: [0; 7],
            stats_changed: false,
            power_trick: false,
            uproar: 0,
            magnet_rise: 0,
            dragon_cheer: false,
            metro_last: 0,
            metro_n: 0,
            metro_off: 0,
            no_retreat: false,
            trace_seek: false,
            tar_shot: false,
            stockpile: 0,
            stockpile_def: 0,
            stockpile_spd: 0,
            recharge_left: 0,
            commanding: false,
            commanded: None,
            fling: false,
            protean_used: false,
        }
    }
}

/// What Transform replaced, restored on switching out (Showdown's baseMoveSlots and baseSpecies).
#[derive(Copy, Clone, Debug, PartialEq)]
pub struct PreTransform {
    pub species: SpeciesId,
    pub moves: [MoveId; 4],
    pub pp: [u8; 4],
    pub nmoves: u8,
    pub weight_hg: u32,
}

#[derive(Copy, Clone, Debug)]
pub struct Mon {
    /// Index in the side's team as brought (stable identity, Showdown's slot in `side.pokemon` at battle start).
    pub team_index: u8,
    pub species: SpeciesId,
    /// The species before Mega Evolution.
    pub base_species: SpeciesId,
    pub types: [Type; 2],
    /// Type added by moves like Forest's Curse (unused) / changed by Protean etc.
    pub stats: [u16; 6],
    pub sp: [u8; 6],
    pub nature: u8,
    pub level: u8,
    pub hp: u16,
    pub maxhp: u16,
    pub status: Status,
    /// Sleep: turns left (Showdown's statusState.time); Toxic: stage; Freeze: turns left.
    pub status_turns: u8,
    /// Asleep by its own side's doing (Rest): Sleep Clause Mod doesn't count it.
    pub own_sleep: bool,
    pub boosts: Boosts,
    pub item: ItemId,
    /// Item the Pokémon started with / last held (for Unburden, Recycle, Knock Off logic).
    pub last_item: ItemId,
    pub ability: AbilityId,
    pub base_ability: AbilityId,
    /// Showdown's abilityState.effectOrder: when the current ability's state was made (switch-in, Mega Evolution,
    /// an ability change). Breaks speed ties between redirectors.
    pub ability_order: u32,
    pub moves: [MoveId; 4],
    pub pp: [u8; 4],
    pub nmoves: u8,
    pub active: bool,
    pub fainted: bool,
    pub vol: Volatiles,
    pub can_mega: Option<SpeciesId>,
    pub last_move: Option<MoveId>,
    /// Showdown's lastMoveTargetLoc (Instruct repeats the move at it).
    pub last_move_loc: i8,
    /// Showdown's activeMoveActions: moves used since switching in (Fake Out works at 0).
    pub move_actions: u8,
    pub active_turns: u8,
    pub newly_switched: bool,
    pub item_lost: bool,
    pub times_attacked: u8,
    pub hurt_this_turn: bool,
    /// HP after the last ordinary damage this turn (Showdown's hurtThisTurn; read only while hurt_this_turn)
    pub hurt_hp: u16,
    /// Speed and status when it fainted: a fainted Pokémon left in its slot still has its ability, item and
    /// (on a side with no replacement) status handlers in Showdown's end-of-turn sort, at its last Speed
    pub faint_speed: i32,
    pub faint_status: Status,
    /// Pokémon whose moves hurt this one this turn (bit side * 6 + team index): Avalanche, Revenge.
    pub hurt_by: u16,
    /// Damage taken this turn from a foe's move, for Revenge-likes / Counter (unused now).
    pub last_damage_taken: u16,
    pub move_this_turn: Option<MoveId>,
    /// Result of the last move used: true success, false fail (Stomping Tantrum).
    pub move_last_turn_failed: bool,
    pub move_this_turn_failed: bool,
    /// Showdown's moveThisTurnResult / moveLastTurnResult was true (the move worked).
    pub move_this_turn_ok: bool,
    pub move_last_turn_ok: bool,
    pub stats_raised_this_turn: bool,
    pub stats_lowered_this_turn: bool,
    pub switch_flag: bool,
    /// The switch flag came from the user's own move (U-turn...): Showdown's string switchFlag, which Eject
    /// Button's `switchFlag === true` check ignores. Read only while `switch_flag` is up.
    pub switch_by_move: bool,
    /// Showdown's forceSwitchFlag: dragged out (Roar, Dragon Tail, Red Card) at the end of the action.
    pub force_switch: bool,
    pub weight_hg: u32,
    /// Ability already announced / started (Intimidate etc.) since entering.
    pub started: bool,
    pub gender: char,
    pub used_item_this_turn: bool,
    pub ate_berry: bool,
    /// Battle Bond has fired (once per battle).
    pub bond_triggered: bool,
    /// Transformed (Imposter / Transform): what to restore.
    pub transformed: Option<PreTransform>,
    /// Supersweet Syrup works once a battle.
    pub syrup_triggered: bool,
    /// A type added by Trick-or-Treat / Forest's Curse (Showdown's addedType; any setType clears it).
    pub added_type: Type,
    /// Place in the faint queue (0: not queued).
    pub faint_seq: u16,
}

impl Mon {
    pub fn from_set(set: &PokemonSet, team_index: u8) -> Mon {
        let d = dex();
        let sp = d.sp(set.species);
        let stats = set.stats();
        let mut moves = [0 as MoveId; 4];
        let mut pp = [0u8; 4];
        for (i, &m) in set.moves.iter().take(4).enumerate() {
            moves[i] = m;
            pp[i] = max_pp(d.mv(m));
        }
        let can_mega = sp.megas.iter().find(|(it, _)| *it == set.item).map(|(_, m)| *m);
        Mon {
            team_index,
            species: set.species,
            base_species: set.species,
            types: sp.types,
            stats,
            sp: set.sp,
            nature: set.nature as u8,
            level: set.level,
            hp: stats[HP],
            maxhp: stats[HP],
            status: Status::None,
            status_turns: 0,
            own_sleep: false,
            boosts: [0; 7],
            item: set.item,
            last_item: NO_ITEM,
            ability: set.ability,
            base_ability: set.ability,
            ability_order: 0,
            moves,
            pp,
            nmoves: set.moves.len().min(4) as u8,
            active: false,
            fainted: false,
            vol: Volatiles::default(),
            can_mega,
            last_move: None,
            last_move_loc: 0,
            move_actions: 0,
            active_turns: 0,
            newly_switched: false,
            item_lost: false,
            times_attacked: 0,
            hurt_this_turn: false,
            hurt_hp: 0,
            faint_speed: 0,
            faint_status: Status::None,
            hurt_by: 0,
            last_damage_taken: 0,
            move_this_turn: None,
            move_last_turn_failed: false,
            move_this_turn_failed: false,
            move_this_turn_ok: false,
            move_last_turn_ok: false,
            stats_raised_this_turn: false,
            stats_lowered_this_turn: false,
            switch_flag: false,
            switch_by_move: false,
            force_switch: false,
            weight_hg: sp.weight_hg,
            started: false,
            gender: set.gender,
            used_item_this_turn: false,
            ate_berry: false,
            bond_triggered: false,
            transformed: None,
            syrup_triggered: false,
            added_type: Type::Typeless,
            faint_seq: 0,
        }
    }

    pub fn alive(&self) -> bool {
        self.hp > 0 && !self.fainted
    }
    pub fn has_type(&self, t: Type) -> bool {
        if t == Type::Flying && self.vol.roost {
            return false;
        }
        self.types[0] == t || self.types[1] == t || (t != Type::Typeless && self.added_type == t)
    }
    /// Current types (Roost removes Flying).
    pub fn cur_types(&self) -> [Type; 3] {
        let mut t = [self.types[0], self.types[1], self.added_type];
        if self.vol.roost {
            if t[0] == Type::Flying {
                t[0] = if t[1] == Type::Typeless { Type::Normal } else { t[1] };
                t[1] = Type::Typeless;
            } else if t[1] == Type::Flying {
                t[1] = Type::Typeless;
            }
        }
        t
    }
    pub fn move_slot(&self, m: MoveId) -> Option<usize> {
        (0..self.nmoves as usize).find(|&i| self.moves[i] == m)
    }
    pub fn hp_fraction(&self) -> f32 {
        if self.maxhp == 0 {
            0.0
        } else {
            self.hp as f32 / self.maxhp as f32
        }
    }
    pub fn species_data(&self) -> &'static SpeciesData {
        dex().sp(self.species)
    }
    pub fn name(&self) -> &'static str {
        &dex().sp(self.species).name
    }
}

#[derive(Copy, Clone, Debug, Default)]
pub struct SideConditions {
    pub tailwind: u8,
    pub reflect: u8,
    pub light_screen: u8,
    pub aurora_veil: u8,
    pub safeguard: u8,
    pub mist: u8,
    pub wide_guard: bool,
    pub quick_guard: bool,
    pub mat_block: bool,
    pub crafty_shield: bool,
    pub spikes: u8,
    pub toxic_spikes: u8,
    pub stealth_rock: bool,
    pub sticky_web: bool,
    pub lucky_chant: u8,
    /// When each hazard (Stealth Rock, Spikes, Toxic Spikes, Sticky Web) was set, for the order they act on a
    /// switch-in (Showdown sorts the tied SwitchIn handlers by effectOrder, the order they were created).
    pub hz_order: [u16; 4],
}

impl SideConditions {
    pub fn has_hazard(&self, i: usize) -> bool {
        match i {
            0 => self.stealth_rock,
            1 => self.spikes > 0,
            2 => self.toxic_spikes > 0,
            _ => self.sticky_web,
        }
    }

    /// Notes a hazard being set: a new one goes after the ones already there (a layer added keeps its place).
    pub fn hazard_added(&mut self, i: usize) {
        if !self.has_hazard(i) {
            self.hz_order[i] = self.hz_order.iter().copied().max().unwrap_or(0).saturating_add(1);
        }
    }
}

#[derive(Copy, Clone, Debug)]
pub struct Side {
    pub mons: [Mon; 6],
    pub n: u8,
    /// Showdown's `side.pokemon` order (team indices); switches swap entries as Showdown does.
    pub order: [u8; 6],
    /// Team index of the Pokémon in each field slot, NONE when empty.
    pub active: [u8; 2],
    pub cond: SideConditions,
    pub mega_used: bool,
    /// Wish: (turns until it lands, hp) per slot.
    pub wish: [(u8, u16); 2],
    /// Healing Wish (1) / Lunar Dance (2) waiting in a slot for a Pokémon it can help.
    pub healing_wish: [u8; 2],
    /// Revival Blessing's slot condition: the next switch request for the slot revives a fainted Pokémon.
    pub revival: [bool; 2],
    /// Future Sight-likes: (turns, source side, source team index, move) per slot.
    pub future: [(u8, u8, MoveId); 2],
    pub fainted_total: u8,
    pub fainted_last_turn: bool,
    pub fainted_this_turn: bool,
}

#[derive(Copy, Clone, Debug)]
pub struct Field {
    pub weather: Weather,
    pub weather_turns: u8,
    pub terrain: Terrain,
    pub terrain_turns: u8,
    pub trick_room: u8,
    pub gravity: u8,
    pub magic_room: u8,
    /// Fairy Lock (duration 2): nobody may switch out next turn.
    pub fairy_lock: u8,
    pub wonder_room: u8,
}

impl Default for Field {
    fn default() -> Self {
        Field {
            weather: Weather::None,
            weather_turns: 0,
            terrain: Terrain::None,
            terrain_turns: 0,
            trick_room: 0,
            gravity: 0,
            magic_room: 0,
            fairy_lock: 0,
            wonder_room: 0,
        }
    }
}

/// A Pokémon on the field: (side, slot).
#[derive(Copy, Clone, Debug, PartialEq, Eq, Hash)]
pub struct Pos {
    pub side: u8,
    pub slot: u8,
}

impl Pos {
    pub fn new(side: usize, slot: usize) -> Pos {
        Pos { side: side as u8, slot: slot as u8 }
    }
    pub fn ally(self) -> Pos {
        Pos { side: self.side, slot: 1 - self.slot }
    }
    pub fn foe_side(self) -> usize {
        1 - self.side as usize
    }
    /// Showdown target location of `target` as seen from `self`: foes 1 (left) and 2, allies -1 and -2.
    pub fn loc_of(self, target: Pos) -> i8 {
        if target.side == self.side {
            -(target.slot as i8 + 1)
        } else {
            target.slot as i8 + 1
        }
    }
    pub fn from_loc(self, loc: i8) -> Option<Pos> {
        match loc {
            1 | 2 => Some(Pos { side: 1 - self.side, slot: (loc - 1) as u8 }),
            -1 | -2 => Some(Pos { side: self.side, slot: (-loc - 1) as u8 }),
            _ => None,
        }
    }
}

#[derive(Copy, Clone, Debug, PartialEq, Eq)]
pub enum ActionKind {
    Switch,
    Mega,
    /// Showdown's priorityChargeMove (Beak Blast heats up before anyone moves).
    Charge,
    /// Showdown's beforeTurnMove (Counter, Mirror Coat): it does nothing here, but its place in the queue moves
    /// the other actions about in Showdown's selection sort.
    BeforeTurnMove,
    Move,
    Residual,
}

#[derive(Copy, Clone, Debug)]
pub struct Action {
    pub kind: ActionKind,
    pub order: u16,
    pub priority: i8,
    pub frac_priority: i8,
    pub speed: i32,
    pub side: u8,
    pub slot: u8,
    /// Team index of the acting Pokémon (to check it is still the one in the slot).
    pub mon: u8,
    /// Move: move slot index (or 4 = Struggle); Switch: team index to bring in.
    pub arg: u8,
    pub target_loc: i8,
    /// Random tiebreak key (Showdown shuffles speed ties).
    pub tiebreak: u32,
    pub mega: bool,
    /// Move: the Pokémon at the target location when the action was made (side << 4 | team index), or 0xFF
    /// (Showdown's originalTarget, which Snipe Shot, Stalwart and Propeller Tail follow).
    pub orig: u8,
}

pub const MAX_QUEUE: usize = 12;

#[derive(Copy, Clone, Debug, PartialEq, Eq)]
pub enum RequestKind {
    None,
    TeamPreview,
    Move,
    /// Mid-turn or end-of-turn switch for the slots in `switch_mask`.
    Switch,
}

#[derive(Copy, Clone, Debug)]
pub struct Battle {
    pub sides: [Side; 2],
    pub field: Field,
    pub turn: u16,
    pub queue: [Action; MAX_QUEUE],
    pub qlen: u8,
    pub request: RequestKind,
    /// Per side, which slots must choose a replacement (bit per slot).
    pub switch_mask: [u8; 2],
    /// Whether the current switch request is mid-turn (U-turn) rather than end of turn.
    pub mid_turn: bool,
    pub winner: Option<u8>,
    pub ended: bool,
    /// Sleep Clause Mod (the random formats): no second Pokémon of a side is put to sleep by the other side.
    pub sleep_clause: bool,
    /// The battle's last move used (Showdown's battle.lastMove, read by Copycat).
    pub last_move: Option<MoveId>,
    /// Transient: the move most recently started by useMove during the current action.
    pub active_move: Option<MoveId>,
    pub pick: u8,
    /// Counter for the faint queue's order.
    pub faint_counter: u16,
    /// Transient: the move being used was stopped without failing (Showdown's NOT_FAIL / moveThisTurnResult null).
    pub move_not_fail: bool,
    pub move_try_ok: bool,
    /// The running move action's original target (Action::orig), taken by the first getTarget of its move.
    pub move_orig: u8,
    /// The user of the move running now if that move ignores abilities (Mold Breaker when it started).
    pub move_breaker: Option<Pos>,
    /// the last useMove's Mold Breaker user (activeMove.ignoreAbility still holds in runMove's AfterMove)
    pub last_breaker: Option<Pos>,
    /// a runSwitch is next in Showdown's queue (the Update between a switch and its switch-in effects)
    pub run_switch_next: bool,
    /// Those switch-ins (a bit per position, side * 2 + slot): their Unnerve doesn't work yet.
    pub not_started: u8,
    /// A move another move called (Copycat) is running: its two-turn charge keeps this turn's target.
    pub called_move: bool,
    /// The result of a move Copycat or Sleep Talk called: Showdown's useMove keeps the called move's
    /// moveThisTurnResult as the caller's (a called move that misses makes the next Stomping Tantrum double).
    pub called_ok: Option<bool>,
    /// The last spreadMoveHit's targets were all stopped by substitutes (a status move): no runMoveEffects.
    pub sub_blocked_all: bool,
    /// A Future Sight from an inactive user borrows a slot of its side: the slot and the team index of the
    /// Pokémon moved out of it meanwhile (the target's real ally, for Friend Guard).
    pub future_displaced: Option<(Pos, u8)>,
    /// Transient: the next use_move is a move bounced by Magic Bounce / Magic Coat.
    pub bouncing: bool,
    /// Transient: the next use_move is called by this move (Sleep Talk, Copycat...): Pressure takes the caller's PP.
    pub pp_caller: Option<MoveId>,
    /// Transient: the move running was called by Sleep Talk (a multi-hit move keeps hitting while asleep).
    pub sleep_talk_call: bool,
    /// A move another move calls (Copycat, Sleep Talk) takes the caller's pranksterBoosted.
    pub inherit_prankster: Option<bool>,
    /// Transient: the terrain as the residual began (Showdown collects the residual handlers first: a terrain set
    /// during the residual, Seed Sower hit by Future Sight, neither heals nor counts down that turn).
    pub residual_terrain: Terrain,
    /// each slot's (team index, status) as the residual starts: a status gained during it waits a turn
    pub residual_status: [[(u8, Status); 2]; 2],
    /// Transient: inside a hit's DamagingHit and AfterHit, where a status's berry waits for the hit's Update.
    pub defer_item_update: bool,
    /// A lockedmove self-volatile applied during this move (the move that locks).
    pub pending_lock: Option<MoveId>,
    /// A Future Sight from a benched or fainted user is landing (Red Card's source.isActive / source.hp fail).
    pub future_src_inactive: bool,
    /// Struggle hit a substitute this move (its recoil came from the substitute's applyRecoilDamage)
    pub struggle_sub_hit: bool,
    /// damage() is running for directDamage (no Damage event handlers: Magic Guard doesn't stop it)
    pub direct_damage_on: bool,
    /// Targets of this move dropped from the hit list (a substitute hit, Pollen Puff's failed heal): no
    /// AfterMoveSecondary for them. Bit side*2+slot.
    pub no_after_mask: u8,
    /// The last active move's id and type after ModifyType (what AfterMove sees: a called move's).
    pub last_am: Option<(MoveId, Type)>,
    /// Transient: the Destiny Bond being used had one still up (its onPrepareHit then fails).
    pub destiny_bond_repeat: bool,
    /// Transient: the status being set comes from Toxic Spikes (Synchronize ignores it).
    pub status_from_hazard: bool,
    /// Counter behind `Mon::ability_order`.
    pub ability_order: u32,
    /// Switch-ins whose switch-in effects wait for a further switch request's (Showdown's queued runSwitch).
    pub pending_switch_ins: [Pos; 8],
    pub n_pending_switch_ins: u8,
}

impl Battle {
    pub fn mon(&self, p: Pos) -> Option<&Mon> {
        let i = self.sides[p.side as usize].active[p.slot as usize];
        if i == NONE {
            None
        } else {
            Some(&self.sides[p.side as usize].mons[i as usize])
        }
    }
    pub fn mon_mut(&mut self, p: Pos) -> Option<&mut Mon> {
        let i = self.sides[p.side as usize].active[p.slot as usize];
        if i == NONE {
            None
        } else {
            Some(&mut self.sides[p.side as usize].mons[i as usize])
        }
    }
    /// The active Pokémon at `p`, which the caller knows is there.
    pub fn m(&self, p: Pos) -> &Mon {
        self.mon(p).expect("no active pokemon at pos")
    }
    pub fn mm(&mut self, p: Pos) -> &mut Mon {
        self.mon_mut(p).expect("no active pokemon at pos")
    }
    pub fn is_active_alive(&self, p: Pos) -> bool {
        self.mon(p).map_or(false, |m| m.alive())
    }
    pub fn all_positions() -> [Pos; 4] {
        [Pos::new(0, 0), Pos::new(0, 1), Pos::new(1, 0), Pos::new(1, 1)]
    }
    pub fn active_alive(&self) -> impl Iterator<Item = Pos> + '_ {
        Self::all_positions().into_iter().filter(move |&p| self.is_active_alive(p))
    }
    pub fn foes_alive(&self, p: Pos) -> impl Iterator<Item = Pos> + '_ {
        let s = p.foe_side();
        [Pos::new(s, 0), Pos::new(s, 1)].into_iter().filter(move |&q| self.is_active_alive(q))
    }
    pub fn ally_alive(&self, p: Pos) -> Option<Pos> {
        let a = p.ally();
        if self.is_active_alive(a) {
            Some(a)
        } else {
            None
        }
    }
    pub fn pokemon_left(&self, side: usize) -> usize {
        let s = &self.sides[side];
        s.mons[..s.n as usize].iter().filter(|m| m.alive()).count()
    }
    /// Bench Pokémon that could switch in.
    pub fn can_switch(&self, side: usize) -> bool {
        let s = &self.sides[side];
        s.mons[..s.n as usize].iter().any(|m| m.alive() && !m.active)
    }
    pub fn switchable(&self, side: usize) -> impl Iterator<Item = usize> + '_ {
        let s = &self.sides[side];
        (0..s.n as usize).filter(move |&i| s.mons[i].alive() && !s.mons[i].active)
    }
}
