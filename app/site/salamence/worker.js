// Stockvish: a message's "spreads" (the opponent's likely stat points) reach the engine here; the Engine's worker is below.
{
  const make = WebAssembly.instantiate, id = s => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const tell = text => {
    const state = JSON.parse(text), foe = state.sides && state.sides[1 - state.side], list = self.spreads.map(x => ({ id: id(x.species), sets: x.sets }));
    for (const p of (foe && foe.pokemon) || []) {
      const at = id(p.baseSpecies || p.species), of = list.find(x => x.id === at) || list.find(x => x.id.startsWith(at) || at.startsWith(x.id));
      if (of && of.sets.length && !p.sets) p.sets = of.sets.map(s => ({ w: s.w, sp: s.evs }));
    }
    return JSON.stringify(state);
  };
  WebAssembly.instantiate = async (bytes, imports) => {
    const { instance: { exports: e } } = await make(bytes, imports), out = { ...e };
    for (const f of ['vgc_best', 'vgc_policy', 'sal_best']) if (e[f]) out[f] = (p, n, ...rest) => {
      if (!self.spreads) return e[f](p, n, ...rest);
      const b = new TextEncoder().encode(tell(new TextDecoder().decode(new Uint8Array(e.memory.buffer, p, n)))), q = e.vgc_alloc(b.length);
      new Uint8Array(e.memory.buffer, q, b.length).set(b);
      try { return e[f](q, b.length, ...rest); } finally { e.vgc_free(q, b.length); }
    };
    return { instance: { exports: out } };
  };
}
// Stockvish Salamence answers "best" here: the Engine's worker below, with its module's function swapped.
{
  const make = WebAssembly.instantiate;
  WebAssembly.instantiate = async (bytes, imports) => {
    const { instance: { exports: e } } = await make(bytes, imports);
    let own = false;
    return { instance: { exports: { ...e,
      vgc_best: (...a) => { own = true; return e.sal_best(...a); },
      vgc_policy: (...a) => { own = false; return e.vgc_policy(...a); },
      vgc_out_len: () => own ? e.sal_out_len() : e.vgc_out_len(),
    } } };
  };
}
var module = {exports: {}};
"use strict";
(() => {
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __require = /* @__PURE__ */ ((x) => typeof require !== "undefined" ? require : typeof Proxy !== "undefined" ? new Proxy(x, {
    get: (a, b) => (typeof require !== "undefined" ? require : a)[b]
  }) : x)(function(x) {
    if (typeof require !== "undefined") return require.apply(this, arguments);
    throw Error('Dynamic require of "' + x + '" is not supported');
  });
  var __commonJS = (cb, mod) => function __require2() {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  };

  // web/dist/dex_slim.json
  var require_dex_slim = __commonJS({
    "web/dist/dex_slim.json"(exports, module) {
      module.exports = { species: [{ id: "venusaur", name: "Venusaur", baseSpecies: "Venusaur", battleOnly: null, abilities: ["Overgrow", "Chlorophyll"], baseStats: { hp: 80, atk: 82, def: 83, spa: 100, spd: 100, spe: 80 } }, { id: "venusaurmega", name: "Venusaur-Mega", baseSpecies: "Venusaur", battleOnly: "Venusaur", abilities: ["Thick Fat"], baseStats: { hp: 80, atk: 100, def: 123, spa: 122, spd: 120, spe: 80 } }, { id: "charizard", name: "Charizard", baseSpecies: "Charizard", battleOnly: null, abilities: ["Blaze", "Solar Power"], baseStats: { hp: 78, atk: 84, def: 78, spa: 109, spd: 85, spe: 100 } }, { id: "charizardmegax", name: "Charizard-Mega-X", baseSpecies: "Charizard", battleOnly: "Charizard", abilities: ["Tough Claws"], baseStats: { hp: 78, atk: 130, def: 111, spa: 130, spd: 85, spe: 100 } }, { id: "charizardmegay", name: "Charizard-Mega-Y", baseSpecies: "Charizard", battleOnly: "Charizard", abilities: ["Drought"], baseStats: { hp: 78, atk: 104, def: 78, spa: 159, spd: 115, spe: 100 } }, { id: "blastoise", name: "Blastoise", baseSpecies: "Blastoise", battleOnly: null, abilities: ["Torrent", "Rain Dish"], baseStats: { hp: 79, atk: 83, def: 100, spa: 85, spd: 105, spe: 78 } }, { id: "blastoisemega", name: "Blastoise-Mega", baseSpecies: "Blastoise", battleOnly: "Blastoise", abilities: ["Mega Launcher"], baseStats: { hp: 79, atk: 103, def: 120, spa: 135, spd: 115, spe: 78 } }, { id: "beedrill", name: "Beedrill", baseSpecies: "Beedrill", battleOnly: null, abilities: ["Swarm", "Sniper"], baseStats: { hp: 65, atk: 90, def: 40, spa: 45, spd: 80, spe: 75 } }, { id: "beedrillmega", name: "Beedrill-Mega", baseSpecies: "Beedrill", battleOnly: "Beedrill", abilities: ["Adaptability"], baseStats: { hp: 65, atk: 150, def: 40, spa: 15, spd: 80, spe: 145 } }, { id: "pidgeot", name: "Pidgeot", baseSpecies: "Pidgeot", battleOnly: null, abilities: ["Keen Eye", "Tangled Feet", "Big Pecks"], baseStats: { hp: 83, atk: 80, def: 75, spa: 70, spd: 70, spe: 101 } }, { id: "pidgeotmega", name: "Pidgeot-Mega", baseSpecies: "Pidgeot", battleOnly: "Pidgeot", abilities: ["No Guard"], baseStats: { hp: 83, atk: 80, def: 80, spa: 135, spd: 80, spe: 121 } }, { id: "arbok", name: "Arbok", baseSpecies: "Arbok", battleOnly: null, abilities: ["Intimidate", "Shed Skin", "Unnerve"], baseStats: { hp: 60, atk: 95, def: 69, spa: 65, spd: 79, spe: 80 } }, { id: "pikachu", name: "Pikachu", baseSpecies: "Pikachu", battleOnly: null, abilities: ["Static", "Lightning Rod"], baseStats: { hp: 35, atk: 55, def: 40, spa: 50, spd: 50, spe: 90 } }, { id: "raichu", name: "Raichu", baseSpecies: "Raichu", battleOnly: null, abilities: ["Static", "Lightning Rod"], baseStats: { hp: 60, atk: 90, def: 55, spa: 90, spd: 80, spe: 110 } }, { id: "raichualola", name: "Raichu-Alola", baseSpecies: "Raichu", battleOnly: null, abilities: ["Surge Surfer"], baseStats: { hp: 60, atk: 85, def: 50, spa: 95, spd: 85, spe: 110 } }, { id: "raichumegax", name: "Raichu-Mega-X", baseSpecies: "Raichu", battleOnly: "Raichu", abilities: ["Electric Surge"], baseStats: { hp: 60, atk: 135, def: 95, spa: 90, spd: 95, spe: 110 } }, { id: "raichumegay", name: "Raichu-Mega-Y", baseSpecies: "Raichu", battleOnly: "Raichu", abilities: ["No Guard"], baseStats: { hp: 60, atk: 100, def: 55, spa: 160, spd: 80, spe: 130 } }, { id: "clefable", name: "Clefable", baseSpecies: "Clefable", battleOnly: null, abilities: ["Cute Charm", "Magic Guard", "Unaware"], baseStats: { hp: 95, atk: 70, def: 73, spa: 95, spd: 90, spe: 60 } }, { id: "clefablemega", name: "Clefable-Mega", baseSpecies: "Clefable", battleOnly: "Clefable", abilities: ["Magic Bounce"], baseStats: { hp: 95, atk: 80, def: 93, spa: 135, spd: 110, spe: 70 } }, { id: "ninetales", name: "Ninetales", baseSpecies: "Ninetales", battleOnly: null, abilities: ["Flash Fire", "Drought"], baseStats: { hp: 73, atk: 76, def: 75, spa: 81, spd: 100, spe: 100 } }, { id: "ninetalesalola", name: "Ninetales-Alola", baseSpecies: "Ninetales", battleOnly: null, abilities: ["Snow Cloak", "Snow Warning"], baseStats: { hp: 73, atk: 67, def: 75, spa: 81, spd: 100, spe: 109 } }, { id: "wigglytuff", name: "Wigglytuff", baseSpecies: "Wigglytuff", battleOnly: null, abilities: ["Cute Charm", "Competitive", "Frisk"], baseStats: { hp: 140, atk: 70, def: 45, spa: 85, spd: 50, spe: 45 } }, { id: "vileplume", name: "Vileplume", baseSpecies: "Vileplume", battleOnly: null, abilities: ["Chlorophyll", "Effect Spore"], baseStats: { hp: 75, atk: 80, def: 85, spa: 110, spd: 90, spe: 50 } }, { id: "persian", name: "Persian", baseSpecies: "Persian", battleOnly: null, abilities: ["Limber", "Technician", "Unnerve"], baseStats: { hp: 65, atk: 70, def: 60, spa: 65, spd: 65, spe: 115 } }, { id: "persianalola", name: "Persian-Alola", baseSpecies: "Persian", battleOnly: null, abilities: ["Fur Coat", "Technician", "Rattled"], baseStats: { hp: 65, atk: 60, def: 60, spa: 75, spd: 65, spe: 115 } }, { id: "arcanine", name: "Arcanine", baseSpecies: "Arcanine", battleOnly: null, abilities: ["Intimidate", "Flash Fire", "Justified"], baseStats: { hp: 90, atk: 110, def: 80, spa: 100, spd: 80, spe: 95 } }, { id: "arcaninehisui", name: "Arcanine-Hisui", baseSpecies: "Arcanine", battleOnly: null, abilities: ["Intimidate", "Flash Fire", "Rock Head"], baseStats: { hp: 95, atk: 115, def: 80, spa: 95, spd: 80, spe: 90 } }, { id: "alakazam", name: "Alakazam", baseSpecies: "Alakazam", battleOnly: null, abilities: ["Synchronize", "Inner Focus", "Magic Guard"], baseStats: { hp: 55, atk: 50, def: 45, spa: 135, spd: 95, spe: 120 } }, { id: "alakazammega", name: "Alakazam-Mega", baseSpecies: "Alakazam", battleOnly: "Alakazam", abilities: ["Trace"], baseStats: { hp: 55, atk: 50, def: 65, spa: 175, spd: 105, spe: 150 } }, { id: "machamp", name: "Machamp", baseSpecies: "Machamp", battleOnly: null, abilities: ["Guts", "No Guard", "Steadfast"], baseStats: { hp: 90, atk: 130, def: 80, spa: 65, spd: 85, spe: 55 } }, { id: "victreebel", name: "Victreebel", baseSpecies: "Victreebel", battleOnly: null, abilities: ["Chlorophyll", "Gluttony"], baseStats: { hp: 80, atk: 105, def: 65, spa: 100, spd: 70, spe: 70 } }, { id: "victreebelmega", name: "Victreebel-Mega", baseSpecies: "Victreebel", battleOnly: "Victreebel", abilities: ["Innards Out"], baseStats: { hp: 80, atk: 125, def: 85, spa: 135, spd: 95, spe: 70 } }, { id: "slowbro", name: "Slowbro", baseSpecies: "Slowbro", battleOnly: null, abilities: ["Oblivious", "Own Tempo", "Regenerator"], baseStats: { hp: 95, atk: 75, def: 110, spa: 100, spd: 80, spe: 30 } }, { id: "slowbromega", name: "Slowbro-Mega", baseSpecies: "Slowbro", battleOnly: "Slowbro", abilities: ["Shell Armor"], baseStats: { hp: 95, atk: 75, def: 180, spa: 130, spd: 80, spe: 30 } }, { id: "slowbrogalar", name: "Slowbro-Galar", baseSpecies: "Slowbro", battleOnly: null, abilities: ["Quick Draw", "Own Tempo", "Regenerator"], baseStats: { hp: 95, atk: 100, def: 95, spa: 100, spd: 70, spe: 30 } }, { id: "farfetchd", name: "Farfetch\u2019d", baseSpecies: "Farfetch\u2019d", battleOnly: null, abilities: ["Keen Eye", "Inner Focus", "Defiant"], baseStats: { hp: 52, atk: 90, def: 55, spa: 58, spd: 62, spe: 60 } }, { id: "gengar", name: "Gengar", baseSpecies: "Gengar", battleOnly: null, abilities: ["Cursed Body"], baseStats: { hp: 60, atk: 65, def: 60, spa: 130, spd: 75, spe: 110 } }, { id: "gengarmega", name: "Gengar-Mega", baseSpecies: "Gengar", battleOnly: "Gengar", abilities: ["Shadow Tag"], baseStats: { hp: 60, atk: 65, def: 80, spa: 170, spd: 95, spe: 130 } }, { id: "kangaskhan", name: "Kangaskhan", baseSpecies: "Kangaskhan", battleOnly: null, abilities: ["Early Bird", "Scrappy", "Inner Focus"], baseStats: { hp: 105, atk: 95, def: 80, spa: 40, spd: 80, spe: 90 } }, { id: "kangaskhanmega", name: "Kangaskhan-Mega", baseSpecies: "Kangaskhan", battleOnly: "Kangaskhan", abilities: ["Parental Bond"], baseStats: { hp: 105, atk: 125, def: 100, spa: 60, spd: 100, spe: 100 } }, { id: "starmie", name: "Starmie", baseSpecies: "Starmie", battleOnly: null, abilities: ["Illuminate", "Natural Cure", "Analytic"], baseStats: { hp: 60, atk: 75, def: 85, spa: 100, spd: 85, spe: 115 } }, { id: "starmiemega", name: "Starmie-Mega", baseSpecies: "Starmie", battleOnly: "Starmie", abilities: ["Huge Power"], baseStats: { hp: 60, atk: 100, def: 105, spa: 130, spd: 105, spe: 120 } }, { id: "mrmime", name: "Mr. Mime", baseSpecies: "Mr. Mime", battleOnly: null, abilities: ["Soundproof", "Filter", "Technician"], baseStats: { hp: 40, atk: 45, def: 65, spa: 100, spd: 120, spe: 90 } }, { id: "pinsir", name: "Pinsir", baseSpecies: "Pinsir", battleOnly: null, abilities: ["Hyper Cutter", "Mold Breaker", "Moxie"], baseStats: { hp: 65, atk: 125, def: 100, spa: 55, spd: 70, spe: 85 } }, { id: "pinsirmega", name: "Pinsir-Mega", baseSpecies: "Pinsir", battleOnly: "Pinsir", abilities: ["Aerilate"], baseStats: { hp: 65, atk: 155, def: 120, spa: 65, spd: 90, spe: 105 } }, { id: "tauros", name: "Tauros", baseSpecies: "Tauros", battleOnly: null, abilities: ["Intimidate", "Anger Point", "Sheer Force"], baseStats: { hp: 75, atk: 100, def: 95, spa: 40, spd: 70, spe: 110 } }, { id: "taurospaldeacombat", name: "Tauros-Paldea-Combat", baseSpecies: "Tauros", battleOnly: null, abilities: ["Intimidate", "Anger Point", "Cud Chew"], baseStats: { hp: 75, atk: 110, def: 105, spa: 30, spd: 70, spe: 100 } }, { id: "taurospaldeablaze", name: "Tauros-Paldea-Blaze", baseSpecies: "Tauros", battleOnly: null, abilities: ["Intimidate", "Anger Point", "Cud Chew"], baseStats: { hp: 75, atk: 110, def: 105, spa: 30, spd: 70, spe: 100 } }, { id: "taurospaldeaaqua", name: "Tauros-Paldea-Aqua", baseSpecies: "Tauros", battleOnly: null, abilities: ["Intimidate", "Anger Point", "Cud Chew"], baseStats: { hp: 75, atk: 110, def: 105, spa: 30, spd: 70, spe: 100 } }, { id: "gyarados", name: "Gyarados", baseSpecies: "Gyarados", battleOnly: null, abilities: ["Intimidate", "Moxie"], baseStats: { hp: 95, atk: 125, def: 79, spa: 60, spd: 100, spe: 81 } }, { id: "gyaradosmega", name: "Gyarados-Mega", baseSpecies: "Gyarados", battleOnly: "Gyarados", abilities: ["Mold Breaker"], baseStats: { hp: 95, atk: 155, def: 109, spa: 70, spd: 130, spe: 81 } }, { id: "ditto", name: "Ditto", baseSpecies: "Ditto", battleOnly: null, abilities: ["Limber", "Imposter"], baseStats: { hp: 48, atk: 48, def: 48, spa: 48, spd: 48, spe: 48 } }, { id: "vaporeon", name: "Vaporeon", baseSpecies: "Vaporeon", battleOnly: null, abilities: ["Water Absorb", "Hydration"], baseStats: { hp: 130, atk: 65, def: 60, spa: 110, spd: 95, spe: 65 } }, { id: "jolteon", name: "Jolteon", baseSpecies: "Jolteon", battleOnly: null, abilities: ["Volt Absorb", "Quick Feet"], baseStats: { hp: 65, atk: 65, def: 60, spa: 110, spd: 95, spe: 130 } }, { id: "flareon", name: "Flareon", baseSpecies: "Flareon", battleOnly: null, abilities: ["Flash Fire", "Guts"], baseStats: { hp: 65, atk: 130, def: 60, spa: 95, spd: 110, spe: 65 } }, { id: "aerodactyl", name: "Aerodactyl", baseSpecies: "Aerodactyl", battleOnly: null, abilities: ["Rock Head", "Pressure", "Unnerve"], baseStats: { hp: 80, atk: 105, def: 65, spa: 60, spd: 75, spe: 130 } }, { id: "aerodactylmega", name: "Aerodactyl-Mega", baseSpecies: "Aerodactyl", battleOnly: "Aerodactyl", abilities: ["Tough Claws"], baseStats: { hp: 80, atk: 135, def: 85, spa: 70, spd: 95, spe: 150 } }, { id: "snorlax", name: "Snorlax", baseSpecies: "Snorlax", battleOnly: null, abilities: ["Immunity", "Thick Fat", "Gluttony"], baseStats: { hp: 160, atk: 110, def: 65, spa: 65, spd: 110, spe: 30 } }, { id: "dragonite", name: "Dragonite", baseSpecies: "Dragonite", battleOnly: null, abilities: ["Inner Focus", "Multiscale"], baseStats: { hp: 91, atk: 134, def: 95, spa: 100, spd: 100, spe: 80 } }, { id: "dragonitemega", name: "Dragonite-Mega", baseSpecies: "Dragonite", battleOnly: "Dragonite", abilities: ["Multiscale"], baseStats: { hp: 91, atk: 124, def: 115, spa: 145, spd: 125, spe: 100 } }, { id: "meganium", name: "Meganium", baseSpecies: "Meganium", battleOnly: null, abilities: ["Overgrow", "Leaf Guard"], baseStats: { hp: 80, atk: 82, def: 100, spa: 83, spd: 100, spe: 80 } }, { id: "meganiummega", name: "Meganium-Mega", baseSpecies: "Meganium", battleOnly: "Meganium", abilities: ["Mega Sol"], baseStats: { hp: 80, atk: 92, def: 115, spa: 143, spd: 115, spe: 80 } }, { id: "typhlosion", name: "Typhlosion", baseSpecies: "Typhlosion", battleOnly: null, abilities: ["Blaze", "Flash Fire"], baseStats: { hp: 78, atk: 84, def: 78, spa: 109, spd: 85, spe: 100 } }, { id: "typhlosionhisui", name: "Typhlosion-Hisui", baseSpecies: "Typhlosion", battleOnly: null, abilities: ["Blaze", "Frisk"], baseStats: { hp: 73, atk: 84, def: 78, spa: 119, spd: 85, spe: 95 } }, { id: "feraligatr", name: "Feraligatr", baseSpecies: "Feraligatr", battleOnly: null, abilities: ["Torrent", "Sheer Force"], baseStats: { hp: 85, atk: 105, def: 100, spa: 79, spd: 83, spe: 78 } }, { id: "feraligatrmega", name: "Feraligatr-Mega", baseSpecies: "Feraligatr", battleOnly: "Feraligatr", abilities: ["Dragonize"], baseStats: { hp: 85, atk: 160, def: 125, spa: 89, spd: 93, spe: 78 } }, { id: "ariados", name: "Ariados", baseSpecies: "Ariados", battleOnly: null, abilities: ["Swarm", "Insomnia", "Sniper"], baseStats: { hp: 70, atk: 90, def: 70, spa: 60, spd: 70, spe: 40 } }, { id: "ampharos", name: "Ampharos", baseSpecies: "Ampharos", battleOnly: null, abilities: ["Static", "Plus"], baseStats: { hp: 90, atk: 75, def: 85, spa: 115, spd: 90, spe: 55 } }, { id: "ampharosmega", name: "Ampharos-Mega", baseSpecies: "Ampharos", battleOnly: "Ampharos", abilities: ["Mold Breaker"], baseStats: { hp: 90, atk: 95, def: 105, spa: 165, spd: 110, spe: 45 } }, { id: "azumarill", name: "Azumarill", baseSpecies: "Azumarill", battleOnly: null, abilities: ["Thick Fat", "Huge Power", "Sap Sipper"], baseStats: { hp: 100, atk: 50, def: 80, spa: 60, spd: 80, spe: 50 } }, { id: "politoed", name: "Politoed", baseSpecies: "Politoed", battleOnly: null, abilities: ["Water Absorb", "Damp", "Drizzle"], baseStats: { hp: 90, atk: 75, def: 75, spa: 90, spd: 100, spe: 70 } }, { id: "espeon", name: "Espeon", baseSpecies: "Espeon", battleOnly: null, abilities: ["Synchronize", "Magic Bounce"], baseStats: { hp: 65, atk: 65, def: 60, spa: 130, spd: 95, spe: 110 } }, { id: "umbreon", name: "Umbreon", baseSpecies: "Umbreon", battleOnly: null, abilities: ["Synchronize", "Inner Focus"], baseStats: { hp: 95, atk: 65, def: 110, spa: 60, spd: 130, spe: 65 } }, { id: "slowking", name: "Slowking", baseSpecies: "Slowking", battleOnly: null, abilities: ["Oblivious", "Own Tempo", "Regenerator"], baseStats: { hp: 95, atk: 75, def: 80, spa: 100, spd: 110, spe: 30 } }, { id: "slowkinggalar", name: "Slowking-Galar", baseSpecies: "Slowking", battleOnly: null, abilities: ["Curious Medicine", "Own Tempo", "Regenerator"], baseStats: { hp: 95, atk: 65, def: 80, spa: 110, spd: 110, spe: 30 } }, { id: "forretress", name: "Forretress", baseSpecies: "Forretress", battleOnly: null, abilities: ["Sturdy", "Overcoat"], baseStats: { hp: 75, atk: 90, def: 140, spa: 60, spd: 60, spe: 40 } }, { id: "steelix", name: "Steelix", baseSpecies: "Steelix", battleOnly: null, abilities: ["Rock Head", "Sturdy", "Sheer Force"], baseStats: { hp: 75, atk: 85, def: 200, spa: 55, spd: 65, spe: 30 } }, { id: "steelixmega", name: "Steelix-Mega", baseSpecies: "Steelix", battleOnly: "Steelix", abilities: ["Sand Force"], baseStats: { hp: 75, atk: 125, def: 230, spa: 55, spd: 95, spe: 30 } }, { id: "qwilfish", name: "Qwilfish", baseSpecies: "Qwilfish", battleOnly: null, abilities: ["Poison Point", "Swift Swim", "Intimidate"], baseStats: { hp: 65, atk: 95, def: 85, spa: 55, spd: 55, spe: 85 } }, { id: "scizor", name: "Scizor", baseSpecies: "Scizor", battleOnly: null, abilities: ["Swarm", "Technician", "Light Metal"], baseStats: { hp: 70, atk: 130, def: 100, spa: 55, spd: 80, spe: 65 } }, { id: "scizormega", name: "Scizor-Mega", baseSpecies: "Scizor", battleOnly: "Scizor", abilities: ["Technician"], baseStats: { hp: 70, atk: 150, def: 140, spa: 65, spd: 100, spe: 75 } }, { id: "heracross", name: "Heracross", baseSpecies: "Heracross", battleOnly: null, abilities: ["Swarm", "Guts", "Moxie"], baseStats: { hp: 80, atk: 125, def: 75, spa: 40, spd: 95, spe: 85 } }, { id: "heracrossmega", name: "Heracross-Mega", baseSpecies: "Heracross", battleOnly: "Heracross", abilities: ["Skill Link"], baseStats: { hp: 80, atk: 185, def: 115, spa: 40, spd: 105, spe: 75 } }, { id: "skarmory", name: "Skarmory", baseSpecies: "Skarmory", battleOnly: null, abilities: ["Keen Eye", "Sturdy", "Weak Armor"], baseStats: { hp: 65, atk: 80, def: 140, spa: 40, spd: 70, spe: 70 } }, { id: "skarmorymega", name: "Skarmory-Mega", baseSpecies: "Skarmory", battleOnly: "Skarmory", abilities: ["Stalwart"], baseStats: { hp: 65, atk: 140, def: 110, spa: 40, spd: 100, spe: 110 } }, { id: "houndoom", name: "Houndoom", baseSpecies: "Houndoom", battleOnly: null, abilities: ["Early Bird", "Flash Fire", "Unnerve"], baseStats: { hp: 75, atk: 90, def: 50, spa: 110, spd: 80, spe: 95 } }, { id: "houndoommega", name: "Houndoom-Mega", baseSpecies: "Houndoom", battleOnly: "Houndoom", abilities: ["Solar Power"], baseStats: { hp: 75, atk: 90, def: 90, spa: 140, spd: 90, spe: 115 } }, { id: "tyranitar", name: "Tyranitar", baseSpecies: "Tyranitar", battleOnly: null, abilities: ["Sand Stream", "Unnerve"], baseStats: { hp: 100, atk: 134, def: 110, spa: 95, spd: 100, spe: 61 } }, { id: "tyranitarmega", name: "Tyranitar-Mega", baseSpecies: "Tyranitar", battleOnly: "Tyranitar", abilities: ["Sand Stream"], baseStats: { hp: 100, atk: 164, def: 150, spa: 95, spd: 120, spe: 71 } }, { id: "sceptile", name: "Sceptile", baseSpecies: "Sceptile", battleOnly: null, abilities: ["Overgrow", "Unburden"], baseStats: { hp: 70, atk: 85, def: 65, spa: 105, spd: 85, spe: 120 } }, { id: "sceptilemega", name: "Sceptile-Mega", baseSpecies: "Sceptile", battleOnly: "Sceptile", abilities: ["Lightning Rod"], baseStats: { hp: 70, atk: 110, def: 75, spa: 145, spd: 85, spe: 145 } }, { id: "blaziken", name: "Blaziken", baseSpecies: "Blaziken", battleOnly: null, abilities: ["Blaze", "Speed Boost"], baseStats: { hp: 80, atk: 120, def: 70, spa: 110, spd: 70, spe: 80 } }, { id: "blazikenmega", name: "Blaziken-Mega", baseSpecies: "Blaziken", battleOnly: "Blaziken", abilities: ["Speed Boost"], baseStats: { hp: 80, atk: 160, def: 80, spa: 130, spd: 80, spe: 100 } }, { id: "swampert", name: "Swampert", baseSpecies: "Swampert", battleOnly: null, abilities: ["Torrent", "Damp"], baseStats: { hp: 100, atk: 110, def: 90, spa: 85, spd: 90, spe: 60 } }, { id: "swampertmega", name: "Swampert-Mega", baseSpecies: "Swampert", battleOnly: "Swampert", abilities: ["Swift Swim"], baseStats: { hp: 100, atk: 150, def: 110, spa: 95, spd: 110, spe: 70 } }, { id: "pelipper", name: "Pelipper", baseSpecies: "Pelipper", battleOnly: null, abilities: ["Keen Eye", "Drizzle", "Rain Dish"], baseStats: { hp: 60, atk: 50, def: 100, spa: 95, spd: 70, spe: 65 } }, { id: "gardevoir", name: "Gardevoir", baseSpecies: "Gardevoir", battleOnly: null, abilities: ["Synchronize", "Trace", "Telepathy"], baseStats: { hp: 68, atk: 65, def: 65, spa: 125, spd: 115, spe: 80 } }, { id: "gardevoirmega", name: "Gardevoir-Mega", baseSpecies: "Gardevoir", battleOnly: "Gardevoir", abilities: ["Pixilate"], baseStats: { hp: 68, atk: 85, def: 65, spa: 165, spd: 135, spe: 100 } }, { id: "sableye", name: "Sableye", baseSpecies: "Sableye", battleOnly: null, abilities: ["Keen Eye", "Stall", "Prankster"], baseStats: { hp: 50, atk: 75, def: 75, spa: 65, spd: 65, spe: 50 } }, { id: "sableyemega", name: "Sableye-Mega", baseSpecies: "Sableye", battleOnly: "Sableye", abilities: ["Magic Bounce"], baseStats: { hp: 50, atk: 85, def: 125, spa: 85, spd: 115, spe: 20 } }, { id: "mawile", name: "Mawile", baseSpecies: "Mawile", battleOnly: null, abilities: ["Hyper Cutter", "Intimidate", "Sheer Force"], baseStats: { hp: 50, atk: 85, def: 85, spa: 55, spd: 55, spe: 50 } }, { id: "mawilemega", name: "Mawile-Mega", baseSpecies: "Mawile", battleOnly: "Mawile", abilities: ["Huge Power"], baseStats: { hp: 50, atk: 105, def: 125, spa: 55, spd: 95, spe: 50 } }, { id: "aggron", name: "Aggron", baseSpecies: "Aggron", battleOnly: null, abilities: ["Sturdy", "Rock Head", "Heavy Metal"], baseStats: { hp: 70, atk: 110, def: 180, spa: 60, spd: 60, spe: 50 } }, { id: "aggronmega", name: "Aggron-Mega", baseSpecies: "Aggron", battleOnly: "Aggron", abilities: ["Filter"], baseStats: { hp: 70, atk: 140, def: 230, spa: 60, spd: 80, spe: 50 } }, { id: "medicham", name: "Medicham", baseSpecies: "Medicham", battleOnly: null, abilities: ["Pure Power", "Telepathy"], baseStats: { hp: 60, atk: 60, def: 75, spa: 60, spd: 75, spe: 80 } }, { id: "medichammega", name: "Medicham-Mega", baseSpecies: "Medicham", battleOnly: "Medicham", abilities: ["Pure Power"], baseStats: { hp: 60, atk: 100, def: 85, spa: 80, spd: 85, spe: 100 } }, { id: "manectric", name: "Manectric", baseSpecies: "Manectric", battleOnly: null, abilities: ["Static", "Lightning Rod", "Minus"], baseStats: { hp: 70, atk: 75, def: 60, spa: 105, spd: 60, spe: 105 } }, { id: "manectricmega", name: "Manectric-Mega", baseSpecies: "Manectric", battleOnly: "Manectric", abilities: ["Intimidate"], baseStats: { hp: 70, atk: 75, def: 80, spa: 135, spd: 80, spe: 135 } }, { id: "swalot", name: "Swalot", baseSpecies: "Swalot", battleOnly: null, abilities: ["Liquid Ooze", "Sticky Hold", "Gluttony"], baseStats: { hp: 100, atk: 73, def: 83, spa: 73, spd: 83, spe: 55 } }, { id: "sharpedo", name: "Sharpedo", baseSpecies: "Sharpedo", battleOnly: null, abilities: ["Rough Skin", "Speed Boost"], baseStats: { hp: 70, atk: 120, def: 40, spa: 95, spd: 40, spe: 95 } }, { id: "sharpedomega", name: "Sharpedo-Mega", baseSpecies: "Sharpedo", battleOnly: "Sharpedo", abilities: ["Strong Jaw"], baseStats: { hp: 70, atk: 140, def: 70, spa: 110, spd: 65, spe: 105 } }, { id: "camerupt", name: "Camerupt", baseSpecies: "Camerupt", battleOnly: null, abilities: ["Magma Armor", "Solid Rock", "Anger Point"], baseStats: { hp: 70, atk: 100, def: 70, spa: 105, spd: 75, spe: 40 } }, { id: "cameruptmega", name: "Camerupt-Mega", baseSpecies: "Camerupt", battleOnly: "Camerupt", abilities: ["Sheer Force"], baseStats: { hp: 70, atk: 120, def: 100, spa: 145, spd: 105, spe: 20 } }, { id: "torkoal", name: "Torkoal", baseSpecies: "Torkoal", battleOnly: null, abilities: ["White Smoke", "Drought", "Shell Armor"], baseStats: { hp: 70, atk: 85, def: 140, spa: 85, spd: 70, spe: 20 } }, { id: "grumpig", name: "Grumpig", baseSpecies: "Grumpig", battleOnly: null, abilities: ["Thick Fat", "Own Tempo", "Gluttony"], baseStats: { hp: 80, atk: 45, def: 65, spa: 90, spd: 110, spe: 80 } }, { id: "flygon", name: "Flygon", baseSpecies: "Flygon", battleOnly: null, abilities: ["Levitate"], baseStats: { hp: 80, atk: 100, def: 80, spa: 80, spd: 80, spe: 100 } }, { id: "altaria", name: "Altaria", baseSpecies: "Altaria", battleOnly: null, abilities: ["Natural Cure", "Cloud Nine"], baseStats: { hp: 75, atk: 70, def: 90, spa: 70, spd: 105, spe: 80 } }, { id: "altariamega", name: "Altaria-Mega", baseSpecies: "Altaria", battleOnly: "Altaria", abilities: ["Pixilate"], baseStats: { hp: 75, atk: 110, def: 110, spa: 110, spd: 105, spe: 80 } }, { id: "zangoose", name: "Zangoose", baseSpecies: "Zangoose", battleOnly: null, abilities: ["Immunity", "Toxic Boost"], baseStats: { hp: 73, atk: 115, def: 60, spa: 60, spd: 60, spe: 90 } }, { id: "seviper", name: "Seviper", baseSpecies: "Seviper", battleOnly: null, abilities: ["Shed Skin", "Infiltrator"], baseStats: { hp: 73, atk: 100, def: 60, spa: 100, spd: 60, spe: 65 } }, { id: "milotic", name: "Milotic", baseSpecies: "Milotic", battleOnly: null, abilities: ["Marvel Scale", "Competitive", "Cute Charm"], baseStats: { hp: 95, atk: 60, def: 79, spa: 100, spd: 125, spe: 81 } }, { id: "castform", name: "Castform", baseSpecies: "Castform", battleOnly: null, abilities: ["Forecast"], baseStats: { hp: 70, atk: 70, def: 70, spa: 70, spd: 70, spe: 70 } }, { id: "castformsunny", name: "Castform-Sunny", baseSpecies: "Castform", battleOnly: "Castform", abilities: ["Forecast"], baseStats: { hp: 70, atk: 70, def: 70, spa: 70, spd: 70, spe: 70 } }, { id: "castformrainy", name: "Castform-Rainy", baseSpecies: "Castform", battleOnly: "Castform", abilities: ["Forecast"], baseStats: { hp: 70, atk: 70, def: 70, spa: 70, spd: 70, spe: 70 } }, { id: "castformsnowy", name: "Castform-Snowy", baseSpecies: "Castform", battleOnly: "Castform", abilities: ["Forecast"], baseStats: { hp: 70, atk: 70, def: 70, spa: 70, spd: 70, spe: 70 } }, { id: "kecleon", name: "Kecleon", baseSpecies: "Kecleon", battleOnly: null, abilities: ["Color Change", "Protean"], baseStats: { hp: 60, atk: 90, def: 70, spa: 60, spd: 120, spe: 40 } }, { id: "banette", name: "Banette", baseSpecies: "Banette", battleOnly: null, abilities: ["Insomnia", "Frisk", "Cursed Body"], baseStats: { hp: 64, atk: 115, def: 65, spa: 83, spd: 63, spe: 65 } }, { id: "banettemega", name: "Banette-Mega", baseSpecies: "Banette", battleOnly: "Banette", abilities: ["Prankster"], baseStats: { hp: 64, atk: 165, def: 75, spa: 93, spd: 83, spe: 75 } }, { id: "chimecho", name: "Chimecho", baseSpecies: "Chimecho", battleOnly: null, abilities: ["Levitate"], baseStats: { hp: 75, atk: 50, def: 80, spa: 95, spd: 90, spe: 65 } }, { id: "chimechomega", name: "Chimecho-Mega", baseSpecies: "Chimecho", battleOnly: "Chimecho", abilities: ["Levitate"], baseStats: { hp: 75, atk: 50, def: 110, spa: 135, spd: 120, spe: 65 } }, { id: "absol", name: "Absol", baseSpecies: "Absol", battleOnly: null, abilities: ["Pressure", "Super Luck", "Justified"], baseStats: { hp: 65, atk: 130, def: 60, spa: 75, spd: 60, spe: 75 } }, { id: "absolmega", name: "Absol-Mega", baseSpecies: "Absol", battleOnly: "Absol", abilities: ["Magic Bounce"], baseStats: { hp: 65, atk: 150, def: 60, spa: 115, spd: 60, spe: 115 } }, { id: "absolmegaz", name: "Absol-Mega-Z", baseSpecies: "Absol", battleOnly: "Absol", abilities: ["Sharpness"], baseStats: { hp: 65, atk: 154, def: 60, spa: 75, spd: 60, spe: 151 } }, { id: "glalie", name: "Glalie", baseSpecies: "Glalie", battleOnly: null, abilities: ["Inner Focus", "Ice Body", "Moody"], baseStats: { hp: 80, atk: 80, def: 80, spa: 80, spd: 80, spe: 80 } }, { id: "glaliemega", name: "Glalie-Mega", baseSpecies: "Glalie", battleOnly: "Glalie", abilities: ["Refrigerate"], baseStats: { hp: 80, atk: 120, def: 80, spa: 120, spd: 80, spe: 100 } }, { id: "salamence", name: "Salamence", baseSpecies: "Salamence", battleOnly: null, abilities: ["Intimidate", "Moxie"], baseStats: { hp: 95, atk: 135, def: 80, spa: 110, spd: 80, spe: 100 } }, { id: "salamencemega", name: "Salamence-Mega", baseSpecies: "Salamence", battleOnly: "Salamence", abilities: ["Aerilate"], baseStats: { hp: 95, atk: 145, def: 130, spa: 120, spd: 90, spe: 120 } }, { id: "metagross", name: "Metagross", baseSpecies: "Metagross", battleOnly: null, abilities: ["Clear Body", "Light Metal"], baseStats: { hp: 80, atk: 135, def: 130, spa: 95, spd: 90, spe: 70 } }, { id: "metagrossmega", name: "Metagross-Mega", baseSpecies: "Metagross", battleOnly: "Metagross", abilities: ["Tough Claws"], baseStats: { hp: 80, atk: 145, def: 150, spa: 105, spd: 110, spe: 110 } }, { id: "regirock", name: "Regirock", baseSpecies: "Regirock", battleOnly: null, abilities: ["Clear Body", "Sturdy"], baseStats: { hp: 80, atk: 100, def: 200, spa: 50, spd: 100, spe: 50 } }, { id: "regice", name: "Regice", baseSpecies: "Regice", battleOnly: null, abilities: ["Clear Body", "Ice Body"], baseStats: { hp: 80, atk: 50, def: 100, spa: 100, spd: 200, spe: 50 } }, { id: "registeel", name: "Registeel", baseSpecies: "Registeel", battleOnly: null, abilities: ["Clear Body", "Light Metal"], baseStats: { hp: 80, atk: 75, def: 150, spa: 75, spd: 150, spe: 50 } }, { id: "latias", name: "Latias", baseSpecies: "Latias", battleOnly: null, abilities: ["Levitate"], baseStats: { hp: 80, atk: 80, def: 90, spa: 110, spd: 130, spe: 110 } }, { id: "latiasmega", name: "Latias-Mega", baseSpecies: "Latias", battleOnly: "Latias", abilities: ["Levitate"], baseStats: { hp: 80, atk: 100, def: 120, spa: 140, spd: 150, spe: 110 } }, { id: "latios", name: "Latios", baseSpecies: "Latios", battleOnly: null, abilities: ["Levitate"], baseStats: { hp: 80, atk: 90, def: 80, spa: 130, spd: 110, spe: 110 } }, { id: "latiosmega", name: "Latios-Mega", baseSpecies: "Latios", battleOnly: "Latios", abilities: ["Levitate"], baseStats: { hp: 80, atk: 130, def: 100, spa: 160, spd: 120, spe: 110 } }, { id: "torterra", name: "Torterra", baseSpecies: "Torterra", battleOnly: null, abilities: ["Overgrow", "Shell Armor"], baseStats: { hp: 95, atk: 109, def: 105, spa: 75, spd: 85, spe: 56 } }, { id: "infernape", name: "Infernape", baseSpecies: "Infernape", battleOnly: null, abilities: ["Blaze", "Iron Fist"], baseStats: { hp: 76, atk: 104, def: 71, spa: 104, spd: 71, spe: 108 } }, { id: "empoleon", name: "Empoleon", baseSpecies: "Empoleon", battleOnly: null, abilities: ["Torrent", "Competitive"], baseStats: { hp: 84, atk: 86, def: 88, spa: 111, spd: 101, spe: 60 } }, { id: "staraptor", name: "Staraptor", baseSpecies: "Staraptor", battleOnly: null, abilities: ["Intimidate", "Reckless"], baseStats: { hp: 85, atk: 120, def: 70, spa: 50, spd: 60, spe: 100 } }, { id: "staraptormega", name: "Staraptor-Mega", baseSpecies: "Staraptor", battleOnly: "Staraptor", abilities: ["Contrary"], baseStats: { hp: 85, atk: 140, def: 100, spa: 60, spd: 90, spe: 110 } }, { id: "luxray", name: "Luxray", baseSpecies: "Luxray", battleOnly: null, abilities: ["Rivalry", "Intimidate", "Guts"], baseStats: { hp: 80, atk: 120, def: 79, spa: 95, spd: 79, spe: 70 } }, { id: "roserade", name: "Roserade", baseSpecies: "Roserade", battleOnly: null, abilities: ["Natural Cure", "Poison Point", "Technician"], baseStats: { hp: 60, atk: 70, def: 65, spa: 125, spd: 105, spe: 90 } }, { id: "rampardos", name: "Rampardos", baseSpecies: "Rampardos", battleOnly: null, abilities: ["Mold Breaker", "Sheer Force"], baseStats: { hp: 97, atk: 165, def: 60, spa: 65, spd: 50, spe: 58 } }, { id: "bastiodon", name: "Bastiodon", baseSpecies: "Bastiodon", battleOnly: null, abilities: ["Sturdy", "Soundproof"], baseStats: { hp: 60, atk: 52, def: 168, spa: 47, spd: 138, spe: 30 } }, { id: "lopunny", name: "Lopunny", baseSpecies: "Lopunny", battleOnly: null, abilities: ["Cute Charm", "Klutz", "Limber"], baseStats: { hp: 65, atk: 76, def: 84, spa: 54, spd: 96, spe: 105 } }, { id: "lopunnymega", name: "Lopunny-Mega", baseSpecies: "Lopunny", battleOnly: "Lopunny", abilities: ["Scrappy"], baseStats: { hp: 65, atk: 136, def: 94, spa: 54, spd: 96, spe: 135 } }, { id: "spiritomb", name: "Spiritomb", baseSpecies: "Spiritomb", battleOnly: null, abilities: ["Pressure", "Infiltrator"], baseStats: { hp: 50, atk: 92, def: 108, spa: 92, spd: 108, spe: 35 } }, { id: "garchomp", name: "Garchomp", baseSpecies: "Garchomp", battleOnly: null, abilities: ["Sand Veil", "Rough Skin"], baseStats: { hp: 108, atk: 130, def: 95, spa: 80, spd: 85, spe: 102 } }, { id: "garchompmega", name: "Garchomp-Mega", baseSpecies: "Garchomp", battleOnly: "Garchomp", abilities: ["Sand Force"], baseStats: { hp: 108, atk: 170, def: 115, spa: 120, spd: 95, spe: 92 } }, { id: "garchompmegaz", name: "Garchomp-Mega-Z", baseSpecies: "Garchomp", battleOnly: "Garchomp", abilities: ["Levitate"], baseStats: { hp: 108, atk: 130, def: 85, spa: 141, spd: 85, spe: 151 } }, { id: "lucario", name: "Lucario", baseSpecies: "Lucario", battleOnly: null, abilities: ["Steadfast", "Inner Focus", "Justified"], baseStats: { hp: 70, atk: 110, def: 70, spa: 115, spd: 70, spe: 90 } }, { id: "lucariomega", name: "Lucario-Mega", baseSpecies: "Lucario", battleOnly: "Lucario", abilities: ["Adaptability"], baseStats: { hp: 70, atk: 145, def: 88, spa: 140, spd: 70, spe: 112 } }, { id: "lucariomegaz", name: "Lucario-Mega-Z", baseSpecies: "Lucario", battleOnly: "Lucario", abilities: ["Aura Guard"], baseStats: { hp: 70, atk: 100, def: 70, spa: 164, spd: 70, spe: 151 } }, { id: "hippowdon", name: "Hippowdon", baseSpecies: "Hippowdon", battleOnly: null, abilities: ["Sand Stream", "Sand Force"], baseStats: { hp: 108, atk: 112, def: 118, spa: 68, spd: 72, spe: 47 } }, { id: "toxicroak", name: "Toxicroak", baseSpecies: "Toxicroak", battleOnly: null, abilities: ["Anticipation", "Dry Skin", "Poison Touch"], baseStats: { hp: 83, atk: 106, def: 65, spa: 86, spd: 65, spe: 85 } }, { id: "abomasnow", name: "Abomasnow", baseSpecies: "Abomasnow", battleOnly: null, abilities: ["Snow Warning", "Soundproof"], baseStats: { hp: 90, atk: 92, def: 75, spa: 92, spd: 85, spe: 60 } }, { id: "abomasnowmega", name: "Abomasnow-Mega", baseSpecies: "Abomasnow", battleOnly: "Abomasnow", abilities: ["Snow Warning"], baseStats: { hp: 90, atk: 132, def: 105, spa: 132, spd: 105, spe: 30 } }, { id: "weavile", name: "Weavile", baseSpecies: "Weavile", battleOnly: null, abilities: ["Pressure", "Pickpocket"], baseStats: { hp: 70, atk: 120, def: 65, spa: 45, spd: 85, spe: 125 } }, { id: "rhyperior", name: "Rhyperior", baseSpecies: "Rhyperior", battleOnly: null, abilities: ["Lightning Rod", "Solid Rock", "Reckless"], baseStats: { hp: 115, atk: 140, def: 130, spa: 55, spd: 55, spe: 40 } }, { id: "leafeon", name: "Leafeon", baseSpecies: "Leafeon", battleOnly: null, abilities: ["Leaf Guard", "Chlorophyll"], baseStats: { hp: 65, atk: 110, def: 130, spa: 60, spd: 65, spe: 95 } }, { id: "glaceon", name: "Glaceon", baseSpecies: "Glaceon", battleOnly: null, abilities: ["Snow Cloak", "Ice Body"], baseStats: { hp: 65, atk: 60, def: 110, spa: 130, spd: 95, spe: 65 } }, { id: "gliscor", name: "Gliscor", baseSpecies: "Gliscor", battleOnly: null, abilities: ["Hyper Cutter", "Sand Veil", "Poison Heal"], baseStats: { hp: 75, atk: 95, def: 125, spa: 45, spd: 75, spe: 95 } }, { id: "mamoswine", name: "Mamoswine", baseSpecies: "Mamoswine", battleOnly: null, abilities: ["Oblivious", "Snow Cloak", "Thick Fat"], baseStats: { hp: 110, atk: 130, def: 80, spa: 70, spd: 60, spe: 80 } }, { id: "porygonz", name: "Porygon-Z", baseSpecies: "Porygon-Z", battleOnly: null, abilities: ["Adaptability", "Download", "Analytic"], baseStats: { hp: 85, atk: 80, def: 70, spa: 135, spd: 75, spe: 90 } }, { id: "gallade", name: "Gallade", baseSpecies: "Gallade", battleOnly: null, abilities: ["Steadfast", "Sharpness", "Justified"], baseStats: { hp: 68, atk: 125, def: 65, spa: 65, spd: 115, spe: 80 } }, { id: "gallademega", name: "Gallade-Mega", baseSpecies: "Gallade", battleOnly: "Gallade", abilities: ["Inner Focus"], baseStats: { hp: 68, atk: 165, def: 95, spa: 65, spd: 115, spe: 110 } }, { id: "froslass", name: "Froslass", baseSpecies: "Froslass", battleOnly: null, abilities: ["Snow Cloak", "Cursed Body"], baseStats: { hp: 70, atk: 80, def: 70, spa: 80, spd: 70, spe: 110 } }, { id: "froslassmega", name: "Froslass-Mega", baseSpecies: "Froslass", battleOnly: "Froslass", abilities: ["Snow Warning"], baseStats: { hp: 70, atk: 80, def: 70, spa: 140, spd: 100, spe: 120 } }, { id: "rotom", name: "Rotom", baseSpecies: "Rotom", battleOnly: null, abilities: ["Levitate"], baseStats: { hp: 50, atk: 50, def: 77, spa: 95, spd: 77, spe: 91 } }, { id: "rotomheat", name: "Rotom-Heat", baseSpecies: "Rotom", battleOnly: null, abilities: ["Levitate"], baseStats: { hp: 50, atk: 65, def: 107, spa: 105, spd: 107, spe: 86 } }, { id: "rotomwash", name: "Rotom-Wash", baseSpecies: "Rotom", battleOnly: null, abilities: ["Levitate"], baseStats: { hp: 50, atk: 65, def: 107, spa: 105, spd: 107, spe: 86 } }, { id: "rotomfrost", name: "Rotom-Frost", baseSpecies: "Rotom", battleOnly: null, abilities: ["Levitate"], baseStats: { hp: 50, atk: 65, def: 107, spa: 105, spd: 107, spe: 86 } }, { id: "rotomfan", name: "Rotom-Fan", baseSpecies: "Rotom", battleOnly: null, abilities: ["Levitate"], baseStats: { hp: 50, atk: 65, def: 107, spa: 105, spd: 107, spe: 86 } }, { id: "rotommow", name: "Rotom-Mow", baseSpecies: "Rotom", battleOnly: null, abilities: ["Levitate"], baseStats: { hp: 50, atk: 65, def: 107, spa: 105, spd: 107, spe: 86 } }, { id: "heatran", name: "Heatran", baseSpecies: "Heatran", battleOnly: null, abilities: ["Flash Fire", "Flame Body"], baseStats: { hp: 91, atk: 90, def: 106, spa: 130, spd: 106, spe: 77 } }, { id: "heatranmega", name: "Heatran-Mega", baseSpecies: "Heatran", battleOnly: "Heatran", abilities: ["Water Compaction"], baseStats: { hp: 91, atk: 120, def: 106, spa: 175, spd: 141, spe: 67 } }, { id: "regigigas", name: "Regigigas", baseSpecies: "Regigigas", battleOnly: null, abilities: ["Slow Start"], baseStats: { hp: 110, atk: 160, def: 110, spa: 80, spd: 110, spe: 100 } }, { id: "serperior", name: "Serperior", baseSpecies: "Serperior", battleOnly: null, abilities: ["Overgrow", "Contrary"], baseStats: { hp: 75, atk: 75, def: 95, spa: 75, spd: 95, spe: 113 } }, { id: "emboar", name: "Emboar", baseSpecies: "Emboar", battleOnly: null, abilities: ["Blaze", "Reckless"], baseStats: { hp: 110, atk: 123, def: 65, spa: 100, spd: 65, spe: 65 } }, { id: "emboarmega", name: "Emboar-Mega", baseSpecies: "Emboar", battleOnly: "Emboar", abilities: ["Mold Breaker"], baseStats: { hp: 110, atk: 148, def: 75, spa: 110, spd: 110, spe: 75 } }, { id: "samurott", name: "Samurott", baseSpecies: "Samurott", battleOnly: null, abilities: ["Torrent", "Shell Armor"], baseStats: { hp: 95, atk: 100, def: 85, spa: 108, spd: 70, spe: 70 } }, { id: "samurotthisui", name: "Samurott-Hisui", baseSpecies: "Samurott", battleOnly: null, abilities: ["Torrent", "Sharpness"], baseStats: { hp: 90, atk: 108, def: 80, spa: 100, spd: 65, spe: 85 } }, { id: "watchog", name: "Watchog", baseSpecies: "Watchog", battleOnly: null, abilities: ["Illuminate", "Keen Eye", "Analytic"], baseStats: { hp: 60, atk: 85, def: 69, spa: 60, spd: 69, spe: 77 } }, { id: "liepard", name: "Liepard", baseSpecies: "Liepard", battleOnly: null, abilities: ["Limber", "Unburden", "Prankster"], baseStats: { hp: 64, atk: 88, def: 50, spa: 88, spd: 50, spe: 106 } }, { id: "simisage", name: "Simisage", baseSpecies: "Simisage", battleOnly: null, abilities: ["Gluttony", "Overgrow"], baseStats: { hp: 75, atk: 98, def: 63, spa: 98, spd: 63, spe: 101 } }, { id: "simisear", name: "Simisear", baseSpecies: "Simisear", battleOnly: null, abilities: ["Gluttony", "Blaze"], baseStats: { hp: 75, atk: 98, def: 63, spa: 98, spd: 63, spe: 101 } }, { id: "simipour", name: "Simipour", baseSpecies: "Simipour", battleOnly: null, abilities: ["Gluttony", "Torrent"], baseStats: { hp: 75, atk: 98, def: 63, spa: 98, spd: 63, spe: 101 } }, { id: "musharna", name: "Musharna", baseSpecies: "Musharna", battleOnly: null, abilities: ["Forewarn", "Synchronize", "Telepathy"], baseStats: { hp: 116, atk: 55, def: 85, spa: 107, spd: 95, spe: 29 } }, { id: "excadrill", name: "Excadrill", baseSpecies: "Excadrill", battleOnly: null, abilities: ["Sand Rush", "Sand Force", "Mold Breaker"], baseStats: { hp: 110, atk: 135, def: 60, spa: 50, spd: 65, spe: 88 } }, { id: "excadrillmega", name: "Excadrill-Mega", baseSpecies: "Excadrill", battleOnly: "Excadrill", abilities: ["Piercing Drill"], baseStats: { hp: 110, atk: 165, def: 100, spa: 65, spd: 65, spe: 103 } }, { id: "audino", name: "Audino", baseSpecies: "Audino", battleOnly: null, abilities: ["Healer", "Regenerator", "Klutz"], baseStats: { hp: 103, atk: 60, def: 86, spa: 60, spd: 86, spe: 50 } }, { id: "audinomega", name: "Audino-Mega", baseSpecies: "Audino", battleOnly: "Audino", abilities: ["Healer"], baseStats: { hp: 103, atk: 60, def: 126, spa: 80, spd: 126, spe: 50 } }, { id: "conkeldurr", name: "Conkeldurr", baseSpecies: "Conkeldurr", battleOnly: null, abilities: ["Guts", "Sheer Force", "Iron Fist"], baseStats: { hp: 105, atk: 140, def: 95, spa: 55, spd: 65, spe: 45 } }, { id: "scolipede", name: "Scolipede", baseSpecies: "Scolipede", battleOnly: null, abilities: ["Poison Point", "Swarm", "Speed Boost"], baseStats: { hp: 60, atk: 100, def: 89, spa: 55, spd: 69, spe: 112 } }, { id: "scolipedemega", name: "Scolipede-Mega", baseSpecies: "Scolipede", battleOnly: "Scolipede", abilities: ["Shell Armor"], baseStats: { hp: 60, atk: 140, def: 149, spa: 75, spd: 99, spe: 62 } }, { id: "whimsicott", name: "Whimsicott", baseSpecies: "Whimsicott", battleOnly: null, abilities: ["Prankster", "Infiltrator", "Chlorophyll"], baseStats: { hp: 60, atk: 67, def: 85, spa: 77, spd: 75, spe: 116 } }, { id: "krookodile", name: "Krookodile", baseSpecies: "Krookodile", battleOnly: null, abilities: ["Intimidate", "Moxie", "Anger Point"], baseStats: { hp: 95, atk: 117, def: 80, spa: 65, spd: 70, spe: 92 } }, { id: "scrafty", name: "Scrafty", baseSpecies: "Scrafty", battleOnly: null, abilities: ["Shed Skin", "Moxie", "Intimidate"], baseStats: { hp: 65, atk: 90, def: 115, spa: 45, spd: 115, spe: 58 } }, { id: "scraftymega", name: "Scrafty-Mega", baseSpecies: "Scrafty", battleOnly: "Scrafty", abilities: ["Intimidate"], baseStats: { hp: 65, atk: 130, def: 135, spa: 55, spd: 135, spe: 68 } }, { id: "cofagrigus", name: "Cofagrigus", baseSpecies: "Cofagrigus", battleOnly: null, abilities: ["Mummy"], baseStats: { hp: 58, atk: 50, def: 145, spa: 95, spd: 105, spe: 30 } }, { id: "garbodor", name: "Garbodor", baseSpecies: "Garbodor", battleOnly: null, abilities: ["Stench", "Weak Armor", "Aftermath"], baseStats: { hp: 80, atk: 95, def: 82, spa: 60, spd: 82, spe: 75 } }, { id: "zoroark", name: "Zoroark", baseSpecies: "Zoroark", battleOnly: null, abilities: ["Illusion"], baseStats: { hp: 60, atk: 105, def: 60, spa: 120, spd: 60, spe: 105 } }, { id: "zoroarkhisui", name: "Zoroark-Hisui", baseSpecies: "Zoroark", battleOnly: null, abilities: ["Illusion"], baseStats: { hp: 55, atk: 100, def: 60, spa: 125, spd: 60, spe: 110 } }, { id: "reuniclus", name: "Reuniclus", baseSpecies: "Reuniclus", battleOnly: null, abilities: ["Overcoat", "Magic Guard", "Regenerator"], baseStats: { hp: 110, atk: 65, def: 75, spa: 125, spd: 85, spe: 30 } }, { id: "vanilluxe", name: "Vanilluxe", baseSpecies: "Vanilluxe", battleOnly: null, abilities: ["Ice Body", "Snow Warning", "Weak Armor"], baseStats: { hp: 71, atk: 95, def: 85, spa: 110, spd: 95, spe: 79 } }, { id: "emolga", name: "Emolga", baseSpecies: "Emolga", battleOnly: null, abilities: ["Static", "Motor Drive"], baseStats: { hp: 55, atk: 75, def: 60, spa: 75, spd: 60, spe: 103 } }, { id: "eelektross", name: "Eelektross", baseSpecies: "Eelektross", battleOnly: null, abilities: ["Levitate"], baseStats: { hp: 85, atk: 115, def: 80, spa: 105, spd: 80, spe: 50 } }, { id: "eelektrossmega", name: "Eelektross-Mega", baseSpecies: "Eelektross", battleOnly: "Eelektross", abilities: ["Eelevate"], baseStats: { hp: 85, atk: 145, def: 80, spa: 135, spd: 90, spe: 80 } }, { id: "chandelure", name: "Chandelure", baseSpecies: "Chandelure", battleOnly: null, abilities: ["Flash Fire", "Flame Body", "Infiltrator"], baseStats: { hp: 60, atk: 55, def: 90, spa: 145, spd: 90, spe: 80 } }, { id: "chandeluremega", name: "Chandelure-Mega", baseSpecies: "Chandelure", battleOnly: "Chandelure", abilities: ["Infiltrator"], baseStats: { hp: 60, atk: 75, def: 110, spa: 175, spd: 110, spe: 90 } }, { id: "beartic", name: "Beartic", baseSpecies: "Beartic", battleOnly: null, abilities: ["Snow Cloak", "Slush Rush", "Swift Swim"], baseStats: { hp: 95, atk: 130, def: 80, spa: 70, spd: 80, spe: 50 } }, { id: "cryogonal", name: "Cryogonal", baseSpecies: "Cryogonal", battleOnly: null, abilities: ["Levitate"], baseStats: { hp: 80, atk: 50, def: 50, spa: 95, spd: 135, spe: 105 } }, { id: "stunfisk", name: "Stunfisk", baseSpecies: "Stunfisk", battleOnly: null, abilities: ["Static", "Limber", "Sand Veil"], baseStats: { hp: 109, atk: 66, def: 84, spa: 81, spd: 99, spe: 32 } }, { id: "stunfiskgalar", name: "Stunfisk-Galar", baseSpecies: "Stunfisk", battleOnly: null, abilities: ["Mimicry"], baseStats: { hp: 109, atk: 81, def: 99, spa: 66, spd: 84, spe: 32 } }, { id: "golurk", name: "Golurk", baseSpecies: "Golurk", battleOnly: null, abilities: ["Iron Fist", "Klutz", "No Guard"], baseStats: { hp: 89, atk: 124, def: 80, spa: 55, spd: 80, spe: 55 } }, { id: "golurkmega", name: "Golurk-Mega", baseSpecies: "Golurk", battleOnly: "Golurk", abilities: ["Unseen Fist"], baseStats: { hp: 89, atk: 159, def: 105, spa: 70, spd: 105, spe: 55 } }, { id: "hydreigon", name: "Hydreigon", baseSpecies: "Hydreigon", battleOnly: null, abilities: ["Levitate"], baseStats: { hp: 92, atk: 105, def: 90, spa: 125, spd: 90, spe: 98 } }, { id: "volcarona", name: "Volcarona", baseSpecies: "Volcarona", battleOnly: null, abilities: ["Flame Body", "Swarm"], baseStats: { hp: 85, atk: 60, def: 65, spa: 135, spd: 105, spe: 100 } }, { id: "cobalion", name: "Cobalion", baseSpecies: "Cobalion", battleOnly: null, abilities: ["Justified"], baseStats: { hp: 91, atk: 90, def: 129, spa: 90, spd: 72, spe: 108 } }, { id: "terrakion", name: "Terrakion", baseSpecies: "Terrakion", battleOnly: null, abilities: ["Justified"], baseStats: { hp: 91, atk: 129, def: 90, spa: 72, spd: 90, spe: 108 } }, { id: "virizion", name: "Virizion", baseSpecies: "Virizion", battleOnly: null, abilities: ["Justified"], baseStats: { hp: 91, atk: 90, def: 72, spa: 90, spd: 129, spe: 108 } }, { id: "chesnaught", name: "Chesnaught", baseSpecies: "Chesnaught", battleOnly: null, abilities: ["Overgrow", "Bulletproof"], baseStats: { hp: 88, atk: 107, def: 122, spa: 74, spd: 75, spe: 64 } }, { id: "chesnaughtmega", name: "Chesnaught-Mega", baseSpecies: "Chesnaught", battleOnly: "Chesnaught", abilities: ["Bulletproof"], baseStats: { hp: 88, atk: 137, def: 172, spa: 74, spd: 115, spe: 44 } }, { id: "delphox", name: "Delphox", baseSpecies: "Delphox", battleOnly: null, abilities: ["Blaze", "Magician"], baseStats: { hp: 75, atk: 69, def: 72, spa: 114, spd: 100, spe: 104 } }, { id: "delphoxmega", name: "Delphox-Mega", baseSpecies: "Delphox", battleOnly: "Delphox", abilities: ["Levitate"], baseStats: { hp: 75, atk: 69, def: 72, spa: 159, spd: 125, spe: 134 } }, { id: "greninja", name: "Greninja", baseSpecies: "Greninja", battleOnly: null, abilities: ["Torrent", "Protean", "Battle Bond"], baseStats: { hp: 72, atk: 95, def: 67, spa: 103, spd: 71, spe: 122 } }, { id: "greninjabond", name: "Greninja-Bond", baseSpecies: "Greninja", battleOnly: null, abilities: ["Battle Bond"], baseStats: { hp: 72, atk: 95, def: 67, spa: 103, spd: 71, spe: 122 } }, { id: "greninjamega", name: "Greninja-Mega", baseSpecies: "Greninja", battleOnly: "Greninja", abilities: ["Protean"], baseStats: { hp: 72, atk: 125, def: 77, spa: 133, spd: 81, spe: 142 } }, { id: "diggersby", name: "Diggersby", baseSpecies: "Diggersby", battleOnly: null, abilities: ["Pickup", "Cheek Pouch", "Huge Power"], baseStats: { hp: 85, atk: 56, def: 77, spa: 50, spd: 77, spe: 78 } }, { id: "talonflame", name: "Talonflame", baseSpecies: "Talonflame", battleOnly: null, abilities: ["Flame Body", "Gale Wings"], baseStats: { hp: 78, atk: 81, def: 71, spa: 74, spd: 69, spe: 126 } }, { id: "vivillon", name: "Vivillon", baseSpecies: "Vivillon", battleOnly: null, abilities: ["Shield Dust", "Compound Eyes", "Friend Guard"], baseStats: { hp: 80, atk: 52, def: 50, spa: 90, spd: 50, spe: 89 } }, { id: "vivillonicysnow", name: "Vivillon-Icy Snow", baseSpecies: "Vivillon", battleOnly: null, abilities: ["Shield Dust", "Compound Eyes", "Friend Guard"], baseStats: { hp: 80, atk: 52, def: 50, spa: 90, spd: 50, spe: 89 } }, { id: "vivillonpolar", name: "Vivillon-Polar", baseSpecies: "Vivillon", battleOnly: null, abilities: ["Shield Dust", "Compound Eyes", "Friend Guard"], baseStats: { hp: 80, atk: 52, def: 50, spa: 90, spd: 50, spe: 89 } }, { id: "vivillontundra", name: "Vivillon-Tundra", baseSpecies: "Vivillon", battleOnly: null, abilities: ["Shield Dust", "Compound Eyes", "Friend Guard"], baseStats: { hp: 80, atk: 52, def: 50, spa: 90, spd: 50, spe: 89 } }, { id: "vivilloncontinental", name: "Vivillon-Continental", baseSpecies: "Vivillon", battleOnly: null, abilities: ["Shield Dust", "Compound Eyes", "Friend Guard"], baseStats: { hp: 80, atk: 52, def: 50, spa: 90, spd: 50, spe: 89 } }, { id: "vivillongarden", name: "Vivillon-Garden", baseSpecies: "Vivillon", battleOnly: null, abilities: ["Shield Dust", "Compound Eyes", "Friend Guard"], baseStats: { hp: 80, atk: 52, def: 50, spa: 90, spd: 50, spe: 89 } }, { id: "vivillonelegant", name: "Vivillon-Elegant", baseSpecies: "Vivillon", battleOnly: null, abilities: ["Shield Dust", "Compound Eyes", "Friend Guard"], baseStats: { hp: 80, atk: 52, def: 50, spa: 90, spd: 50, spe: 89 } }, { id: "vivillonmodern", name: "Vivillon-Modern", baseSpecies: "Vivillon", battleOnly: null, abilities: ["Shield Dust", "Compound Eyes", "Friend Guard"], baseStats: { hp: 80, atk: 52, def: 50, spa: 90, spd: 50, spe: 89 } }, { id: "vivillonmarine", name: "Vivillon-Marine", baseSpecies: "Vivillon", battleOnly: null, abilities: ["Shield Dust", "Compound Eyes", "Friend Guard"], baseStats: { hp: 80, atk: 52, def: 50, spa: 90, spd: 50, spe: 89 } }, { id: "vivillonarchipelago", name: "Vivillon-Archipelago", baseSpecies: "Vivillon", battleOnly: null, abilities: ["Shield Dust", "Compound Eyes", "Friend Guard"], baseStats: { hp: 80, atk: 52, def: 50, spa: 90, spd: 50, spe: 89 } }, { id: "vivillonhighplains", name: "Vivillon-High Plains", baseSpecies: "Vivillon", battleOnly: null, abilities: ["Shield Dust", "Compound Eyes", "Friend Guard"], baseStats: { hp: 80, atk: 52, def: 50, spa: 90, spd: 50, spe: 89 } }, { id: "vivillonsandstorm", name: "Vivillon-Sandstorm", baseSpecies: "Vivillon", battleOnly: null, abilities: ["Shield Dust", "Compound Eyes", "Friend Guard"], baseStats: { hp: 80, atk: 52, def: 50, spa: 90, spd: 50, spe: 89 } }, { id: "vivillonriver", name: "Vivillon-River", baseSpecies: "Vivillon", battleOnly: null, abilities: ["Shield Dust", "Compound Eyes", "Friend Guard"], baseStats: { hp: 80, atk: 52, def: 50, spa: 90, spd: 50, spe: 89 } }, { id: "vivillonmonsoon", name: "Vivillon-Monsoon", baseSpecies: "Vivillon", battleOnly: null, abilities: ["Shield Dust", "Compound Eyes", "Friend Guard"], baseStats: { hp: 80, atk: 52, def: 50, spa: 90, spd: 50, spe: 89 } }, { id: "vivillonsavanna", name: "Vivillon-Savanna", baseSpecies: "Vivillon", battleOnly: null, abilities: ["Shield Dust", "Compound Eyes", "Friend Guard"], baseStats: { hp: 80, atk: 52, def: 50, spa: 90, spd: 50, spe: 89 } }, { id: "vivillonsun", name: "Vivillon-Sun", baseSpecies: "Vivillon", battleOnly: null, abilities: ["Shield Dust", "Compound Eyes", "Friend Guard"], baseStats: { hp: 80, atk: 52, def: 50, spa: 90, spd: 50, spe: 89 } }, { id: "vivillonocean", name: "Vivillon-Ocean", baseSpecies: "Vivillon", battleOnly: null, abilities: ["Shield Dust", "Compound Eyes", "Friend Guard"], baseStats: { hp: 80, atk: 52, def: 50, spa: 90, spd: 50, spe: 89 } }, { id: "vivillonjungle", name: "Vivillon-Jungle", baseSpecies: "Vivillon", battleOnly: null, abilities: ["Shield Dust", "Compound Eyes", "Friend Guard"], baseStats: { hp: 80, atk: 52, def: 50, spa: 90, spd: 50, spe: 89 } }, { id: "vivillonfancy", name: "Vivillon-Fancy", baseSpecies: "Vivillon", battleOnly: null, abilities: ["Shield Dust", "Compound Eyes", "Friend Guard"], baseStats: { hp: 80, atk: 52, def: 50, spa: 90, spd: 50, spe: 89 } }, { id: "vivillonpokeball", name: "Vivillon-Pokeball", baseSpecies: "Vivillon", battleOnly: null, abilities: ["Shield Dust", "Compound Eyes", "Friend Guard"], baseStats: { hp: 80, atk: 52, def: 50, spa: 90, spd: 50, spe: 89 } }, { id: "pyroar", name: "Pyroar", baseSpecies: "Pyroar", battleOnly: null, abilities: ["Rivalry", "Unnerve", "Moxie"], baseStats: { hp: 86, atk: 68, def: 72, spa: 109, spd: 66, spe: 106 } }, { id: "pyroarmega", name: "Pyroar-Mega", baseSpecies: "Pyroar", battleOnly: "Pyroar", abilities: ["Fire Mane"], baseStats: { hp: 86, atk: 88, def: 92, spa: 129, spd: 86, spe: 126 } }, { id: "floetteeternal", name: "Floette-Eternal", baseSpecies: "Floette", battleOnly: null, abilities: ["Flower Veil", "Symbiosis"], baseStats: { hp: 74, atk: 65, def: 67, spa: 125, spd: 128, spe: 92 } }, { id: "floettemega", name: "Floette-Mega", baseSpecies: "Floette", battleOnly: "Floette-Eternal", abilities: ["Fairy Aura"], baseStats: { hp: 74, atk: 85, def: 87, spa: 155, spd: 148, spe: 102 } }, { id: "florges", name: "Florges", baseSpecies: "Florges", battleOnly: null, abilities: ["Flower Veil", "Symbiosis"], baseStats: { hp: 78, atk: 65, def: 68, spa: 112, spd: 154, spe: 75 } }, { id: "gogoat", name: "Gogoat", baseSpecies: "Gogoat", battleOnly: null, abilities: ["Sap Sipper", "Grass Pelt"], baseStats: { hp: 123, atk: 100, def: 62, spa: 97, spd: 81, spe: 68 } }, { id: "pangoro", name: "Pangoro", baseSpecies: "Pangoro", battleOnly: null, abilities: ["Iron Fist", "Mold Breaker", "Scrappy"], baseStats: { hp: 95, atk: 124, def: 78, spa: 69, spd: 71, spe: 58 } }, { id: "furfrou", name: "Furfrou", baseSpecies: "Furfrou", battleOnly: null, abilities: ["Fur Coat"], baseStats: { hp: 75, atk: 80, def: 60, spa: 65, spd: 90, spe: 102 } }, { id: "meowstic", name: "Meowstic", baseSpecies: "Meowstic", battleOnly: null, abilities: ["Keen Eye", "Infiltrator", "Prankster"], baseStats: { hp: 74, atk: 48, def: 76, spa: 83, spd: 81, spe: 104 } }, { id: "meowsticf", name: "Meowstic-F", baseSpecies: "Meowstic", battleOnly: null, abilities: ["Keen Eye", "Infiltrator", "Competitive"], baseStats: { hp: 74, atk: 48, def: 76, spa: 83, spd: 81, spe: 104 } }, { id: "meowsticmmega", name: "Meowstic-M-Mega", baseSpecies: "Meowstic", battleOnly: "Meowstic", abilities: ["Trace"], baseStats: { hp: 74, atk: 48, def: 76, spa: 143, spd: 101, spe: 124 } }, { id: "meowsticfmega", name: "Meowstic-F-Mega", baseSpecies: "Meowstic", battleOnly: "Meowstic-F", abilities: ["Trace"], baseStats: { hp: 74, atk: 48, def: 76, spa: 143, spd: 101, spe: 124 } }, { id: "aegislash", name: "Aegislash", baseSpecies: "Aegislash", battleOnly: null, abilities: ["Stance Change"], baseStats: { hp: 60, atk: 50, def: 140, spa: 50, spd: 140, spe: 60 } }, { id: "aegislashblade", name: "Aegislash-Blade", baseSpecies: "Aegislash", battleOnly: "Aegislash", abilities: ["Stance Change"], baseStats: { hp: 60, atk: 140, def: 50, spa: 140, spd: 50, spe: 60 } }, { id: "aromatisse", name: "Aromatisse", baseSpecies: "Aromatisse", battleOnly: null, abilities: ["Healer", "Aroma Veil"], baseStats: { hp: 101, atk: 72, def: 72, spa: 99, spd: 89, spe: 29 } }, { id: "slurpuff", name: "Slurpuff", baseSpecies: "Slurpuff", battleOnly: null, abilities: ["Sweet Veil", "Unburden"], baseStats: { hp: 82, atk: 80, def: 86, spa: 85, spd: 75, spe: 72 } }, { id: "malamar", name: "Malamar", baseSpecies: "Malamar", battleOnly: null, abilities: ["Contrary", "Suction Cups", "Infiltrator"], baseStats: { hp: 86, atk: 92, def: 88, spa: 68, spd: 75, spe: 73 } }, { id: "malamarmega", name: "Malamar-Mega", baseSpecies: "Malamar", battleOnly: "Malamar", abilities: ["Contrary"], baseStats: { hp: 86, atk: 102, def: 88, spa: 98, spd: 120, spe: 88 } }, { id: "barbaracle", name: "Barbaracle", baseSpecies: "Barbaracle", battleOnly: null, abilities: ["Tough Claws", "Sniper", "Pickpocket"], baseStats: { hp: 72, atk: 105, def: 115, spa: 54, spd: 86, spe: 68 } }, { id: "barbaraclemega", name: "Barbaracle-Mega", baseSpecies: "Barbaracle", battleOnly: "Barbaracle", abilities: ["Tough Claws"], baseStats: { hp: 72, atk: 140, def: 130, spa: 64, spd: 106, spe: 88 } }, { id: "dragalge", name: "Dragalge", baseSpecies: "Dragalge", battleOnly: null, abilities: ["Poison Point", "Poison Touch", "Adaptability"], baseStats: { hp: 65, atk: 75, def: 90, spa: 97, spd: 123, spe: 44 } }, { id: "dragalgemega", name: "Dragalge-Mega", baseSpecies: "Dragalge", battleOnly: "Dragalge", abilities: ["Regenerator"], baseStats: { hp: 65, atk: 85, def: 105, spa: 132, spd: 163, spe: 44 } }, { id: "clawitzer", name: "Clawitzer", baseSpecies: "Clawitzer", battleOnly: null, abilities: ["Mega Launcher"], baseStats: { hp: 71, atk: 73, def: 88, spa: 120, spd: 89, spe: 59 } }, { id: "heliolisk", name: "Heliolisk", baseSpecies: "Heliolisk", battleOnly: null, abilities: ["Dry Skin", "Sand Veil", "Solar Power"], baseStats: { hp: 62, atk: 55, def: 52, spa: 109, spd: 94, spe: 109 } }, { id: "tyrantrum", name: "Tyrantrum", baseSpecies: "Tyrantrum", battleOnly: null, abilities: ["Strong Jaw", "Rock Head"], baseStats: { hp: 82, atk: 121, def: 119, spa: 69, spd: 59, spe: 71 } }, { id: "aurorus", name: "Aurorus", baseSpecies: "Aurorus", battleOnly: null, abilities: ["Refrigerate", "Snow Warning"], baseStats: { hp: 123, atk: 77, def: 72, spa: 99, spd: 92, spe: 58 } }, { id: "sylveon", name: "Sylveon", baseSpecies: "Sylveon", battleOnly: null, abilities: ["Cute Charm", "Pixilate"], baseStats: { hp: 95, atk: 65, def: 65, spa: 110, spd: 130, spe: 60 } }, { id: "hawlucha", name: "Hawlucha", baseSpecies: "Hawlucha", battleOnly: null, abilities: ["Limber", "Unburden", "Mold Breaker"], baseStats: { hp: 78, atk: 92, def: 75, spa: 74, spd: 63, spe: 118 } }, { id: "hawluchamega", name: "Hawlucha-Mega", baseSpecies: "Hawlucha", battleOnly: "Hawlucha", abilities: ["No Guard"], baseStats: { hp: 78, atk: 137, def: 100, spa: 74, spd: 93, spe: 118 } }, { id: "dedenne", name: "Dedenne", baseSpecies: "Dedenne", battleOnly: null, abilities: ["Cheek Pouch", "Pickup", "Plus"], baseStats: { hp: 67, atk: 58, def: 57, spa: 81, spd: 67, spe: 101 } }, { id: "goodra", name: "Goodra", baseSpecies: "Goodra", battleOnly: null, abilities: ["Sap Sipper", "Hydration", "Gooey"], baseStats: { hp: 90, atk: 100, def: 70, spa: 110, spd: 150, spe: 80 } }, { id: "goodrahisui", name: "Goodra-Hisui", baseSpecies: "Goodra", battleOnly: null, abilities: ["Sap Sipper", "Shell Armor", "Gooey"], baseStats: { hp: 80, atk: 100, def: 100, spa: 110, spd: 150, spe: 60 } }, { id: "klefki", name: "Klefki", baseSpecies: "Klefki", battleOnly: null, abilities: ["Prankster", "Magician"], baseStats: { hp: 57, atk: 80, def: 91, spa: 80, spd: 87, spe: 75 } }, { id: "trevenant", name: "Trevenant", baseSpecies: "Trevenant", battleOnly: null, abilities: ["Natural Cure", "Frisk", "Harvest"], baseStats: { hp: 85, atk: 110, def: 76, spa: 65, spd: 82, spe: 56 } }, { id: "gourgeist", name: "Gourgeist", baseSpecies: "Gourgeist", battleOnly: null, abilities: ["Pickup", "Frisk", "Insomnia"], baseStats: { hp: 65, atk: 90, def: 122, spa: 58, spd: 75, spe: 84 } }, { id: "gourgeistsmall", name: "Gourgeist-Small", baseSpecies: "Gourgeist", battleOnly: null, abilities: ["Pickup", "Frisk", "Insomnia"], baseStats: { hp: 55, atk: 85, def: 122, spa: 58, spd: 75, spe: 99 } }, { id: "gourgeistlarge", name: "Gourgeist-Large", baseSpecies: "Gourgeist", battleOnly: null, abilities: ["Pickup", "Frisk", "Insomnia"], baseStats: { hp: 75, atk: 95, def: 122, spa: 58, spd: 75, spe: 69 } }, { id: "gourgeistsuper", name: "Gourgeist-Super", baseSpecies: "Gourgeist", battleOnly: null, abilities: ["Pickup", "Frisk", "Insomnia"], baseStats: { hp: 85, atk: 100, def: 122, spa: 58, spd: 75, spe: 54 } }, { id: "avalugg", name: "Avalugg", baseSpecies: "Avalugg", battleOnly: null, abilities: ["Own Tempo", "Ice Body", "Sturdy"], baseStats: { hp: 95, atk: 117, def: 184, spa: 44, spd: 46, spe: 28 } }, { id: "avalugghisui", name: "Avalugg-Hisui", baseSpecies: "Avalugg", battleOnly: null, abilities: ["Strong Jaw", "Ice Body", "Sturdy"], baseStats: { hp: 95, atk: 127, def: 184, spa: 34, spd: 36, spe: 38 } }, { id: "noivern", name: "Noivern", baseSpecies: "Noivern", battleOnly: null, abilities: ["Frisk", "Infiltrator", "Telepathy"], baseStats: { hp: 85, atk: 70, def: 80, spa: 97, spd: 80, spe: 123 } }, { id: "decidueye", name: "Decidueye", baseSpecies: "Decidueye", battleOnly: null, abilities: ["Overgrow", "Long Reach"], baseStats: { hp: 78, atk: 107, def: 75, spa: 100, spd: 100, spe: 70 } }, { id: "decidueyehisui", name: "Decidueye-Hisui", baseSpecies: "Decidueye", battleOnly: null, abilities: ["Overgrow", "Scrappy"], baseStats: { hp: 88, atk: 112, def: 80, spa: 95, spd: 95, spe: 60 } }, { id: "incineroar", name: "Incineroar", baseSpecies: "Incineroar", battleOnly: null, abilities: ["Blaze", "Intimidate"], baseStats: { hp: 95, atk: 115, def: 90, spa: 80, spd: 90, spe: 60 } }, { id: "primarina", name: "Primarina", baseSpecies: "Primarina", battleOnly: null, abilities: ["Torrent", "Liquid Voice"], baseStats: { hp: 80, atk: 74, def: 74, spa: 126, spd: 116, spe: 60 } }, { id: "toucannon", name: "Toucannon", baseSpecies: "Toucannon", battleOnly: null, abilities: ["Keen Eye", "Skill Link", "Sheer Force"], baseStats: { hp: 80, atk: 120, def: 75, spa: 75, spd: 75, spe: 60 } }, { id: "crabominable", name: "Crabominable", baseSpecies: "Crabominable", battleOnly: null, abilities: ["Hyper Cutter", "Iron Fist", "Anger Point"], baseStats: { hp: 97, atk: 132, def: 77, spa: 62, spd: 67, spe: 43 } }, { id: "crabominablemega", name: "Crabominable-Mega", baseSpecies: "Crabominable", battleOnly: "Crabominable", abilities: ["Iron Fist"], baseStats: { hp: 97, atk: 157, def: 122, spa: 62, spd: 107, spe: 33 } }, { id: "lycanroc", name: "Lycanroc", baseSpecies: "Lycanroc", battleOnly: null, abilities: ["Keen Eye", "Sand Rush", "Steadfast"], baseStats: { hp: 75, atk: 115, def: 65, spa: 55, spd: 65, spe: 112 } }, { id: "lycanrocmidnight", name: "Lycanroc-Midnight", baseSpecies: "Lycanroc", battleOnly: null, abilities: ["Keen Eye", "Vital Spirit", "No Guard"], baseStats: { hp: 85, atk: 115, def: 75, spa: 55, spd: 75, spe: 82 } }, { id: "lycanrocdusk", name: "Lycanroc-Dusk", baseSpecies: "Lycanroc", battleOnly: null, abilities: ["Tough Claws"], baseStats: { hp: 75, atk: 117, def: 65, spa: 55, spd: 65, spe: 110 } }, { id: "toxapex", name: "Toxapex", baseSpecies: "Toxapex", battleOnly: null, abilities: ["Merciless", "Limber", "Regenerator"], baseStats: { hp: 50, atk: 63, def: 152, spa: 53, spd: 142, spe: 35 } }, { id: "mudsdale", name: "Mudsdale", baseSpecies: "Mudsdale", battleOnly: null, abilities: ["Own Tempo", "Stamina", "Inner Focus"], baseStats: { hp: 100, atk: 125, def: 100, spa: 55, spd: 85, spe: 35 } }, { id: "araquanid", name: "Araquanid", baseSpecies: "Araquanid", battleOnly: null, abilities: ["Water Bubble", "Water Absorb"], baseStats: { hp: 68, atk: 70, def: 92, spa: 50, spd: 132, spe: 42 } }, { id: "salazzle", name: "Salazzle", baseSpecies: "Salazzle", battleOnly: null, abilities: ["Corrosion", "Oblivious"], baseStats: { hp: 68, atk: 64, def: 60, spa: 111, spd: 60, spe: 117 } }, { id: "tsareena", name: "Tsareena", baseSpecies: "Tsareena", battleOnly: null, abilities: ["Leaf Guard", "Queenly Majesty", "Sweet Veil"], baseStats: { hp: 72, atk: 120, def: 98, spa: 50, spd: 98, spe: 72 } }, { id: "oranguru", name: "Oranguru", baseSpecies: "Oranguru", battleOnly: null, abilities: ["Inner Focus", "Telepathy", "Symbiosis"], baseStats: { hp: 90, atk: 60, def: 80, spa: 90, spd: 110, spe: 60 } }, { id: "passimian", name: "Passimian", baseSpecies: "Passimian", battleOnly: null, abilities: ["Receiver", "Defiant"], baseStats: { hp: 100, atk: 120, def: 90, spa: 40, spd: 60, spe: 80 } }, { id: "golisopod", name: "Golisopod", baseSpecies: "Golisopod", battleOnly: null, abilities: ["Emergency Exit"], baseStats: { hp: 75, atk: 125, def: 140, spa: 60, spd: 90, spe: 40 } }, { id: "golisopodmega", name: "Golisopod-Mega", baseSpecies: "Golisopod", battleOnly: "Golisopod", abilities: ["Tough Claws"], baseStats: { hp: 75, atk: 150, def: 175, spa: 70, spd: 120, spe: 40 } }, { id: "mimikyu", name: "Mimikyu", baseSpecies: "Mimikyu", battleOnly: null, abilities: ["Disguise"], baseStats: { hp: 55, atk: 90, def: 80, spa: 50, spd: 105, spe: 96 } }, { id: "mimikyubusted", name: "Mimikyu-Busted", baseSpecies: "Mimikyu", battleOnly: "Mimikyu", abilities: ["Disguise"], baseStats: { hp: 55, atk: 90, def: 80, spa: 50, spd: 105, spe: 96 } }, { id: "drampa", name: "Drampa", baseSpecies: "Drampa", battleOnly: null, abilities: ["Berserk", "Sap Sipper", "Cloud Nine"], baseStats: { hp: 78, atk: 60, def: 85, spa: 135, spd: 91, spe: 36 } }, { id: "drampamega", name: "Drampa-Mega", baseSpecies: "Drampa", battleOnly: "Drampa", abilities: ["Berserk"], baseStats: { hp: 78, atk: 85, def: 110, spa: 160, spd: 116, spe: 36 } }, { id: "kommoo", name: "Kommo-o", baseSpecies: "Kommo-o", battleOnly: null, abilities: ["Bulletproof", "Soundproof", "Overcoat"], baseStats: { hp: 75, atk: 110, def: 125, spa: 100, spd: 105, spe: 85 } }, { id: "rillaboom", name: "Rillaboom", baseSpecies: "Rillaboom", battleOnly: null, abilities: ["Overgrow", "Grassy Surge"], baseStats: { hp: 100, atk: 125, def: 90, spa: 60, spd: 70, spe: 85 } }, { id: "cinderace", name: "Cinderace", baseSpecies: "Cinderace", battleOnly: null, abilities: ["Blaze", "Libero"], baseStats: { hp: 80, atk: 116, def: 75, spa: 65, spd: 75, spe: 119 } }, { id: "inteleon", name: "Inteleon", baseSpecies: "Inteleon", battleOnly: null, abilities: ["Torrent", "Sniper"], baseStats: { hp: 70, atk: 85, def: 65, spa: 125, spd: 65, spe: 120 } }, { id: "corviknight", name: "Corviknight", baseSpecies: "Corviknight", battleOnly: null, abilities: ["Pressure", "Unnerve", "Mirror Armor"], baseStats: { hp: 98, atk: 87, def: 105, spa: 53, spd: 85, spe: 67 } }, { id: "thievul", name: "Thievul", baseSpecies: "Thievul", battleOnly: null, abilities: ["Run Away", "Unburden", "Stakeout"], baseStats: { hp: 70, atk: 58, def: 58, spa: 87, spd: 92, spe: 90 } }, { id: "flapple", name: "Flapple", baseSpecies: "Flapple", battleOnly: null, abilities: ["Ripen", "Gluttony", "Hustle"], baseStats: { hp: 70, atk: 110, def: 80, spa: 95, spd: 60, spe: 70 } }, { id: "appletun", name: "Appletun", baseSpecies: "Appletun", battleOnly: null, abilities: ["Ripen", "Gluttony", "Thick Fat"], baseStats: { hp: 110, atk: 85, def: 80, spa: 100, spd: 80, spe: 30 } }, { id: "sandaconda", name: "Sandaconda", baseSpecies: "Sandaconda", battleOnly: null, abilities: ["Sand Spit", "Shed Skin", "Sand Veil"], baseStats: { hp: 72, atk: 107, def: 125, spa: 65, spd: 70, spe: 71 } }, { id: "toxtricity", name: "Toxtricity", baseSpecies: "Toxtricity", battleOnly: null, abilities: ["Punk Rock", "Plus", "Technician"], baseStats: { hp: 75, atk: 98, def: 70, spa: 114, spd: 70, spe: 75 } }, { id: "toxtricitylowkey", name: "Toxtricity-Low-Key", baseSpecies: "Toxtricity", battleOnly: null, abilities: ["Punk Rock", "Minus", "Technician"], baseStats: { hp: 75, atk: 98, def: 70, spa: 114, spd: 70, spe: 75 } }, { id: "grapploct", name: "Grapploct", baseSpecies: "Grapploct", battleOnly: null, abilities: ["Limber", "Technician"], baseStats: { hp: 80, atk: 118, def: 90, spa: 70, spd: 80, spe: 42 } }, { id: "polteageist", name: "Polteageist", baseSpecies: "Polteageist", battleOnly: null, abilities: ["Weak Armor", "Cursed Body"], baseStats: { hp: 60, atk: 65, def: 65, spa: 134, spd: 114, spe: 70 } }, { id: "polteageistantique", name: "Polteageist-Antique", baseSpecies: "Polteageist", battleOnly: null, abilities: ["Weak Armor", "Cursed Body"], baseStats: { hp: 60, atk: 65, def: 65, spa: 134, spd: 114, spe: 70 } }, { id: "hatterene", name: "Hatterene", baseSpecies: "Hatterene", battleOnly: null, abilities: ["Healer", "Anticipation", "Magic Bounce"], baseStats: { hp: 57, atk: 90, def: 95, spa: 136, spd: 103, spe: 29 } }, { id: "grimmsnarl", name: "Grimmsnarl", baseSpecies: "Grimmsnarl", battleOnly: null, abilities: ["Prankster", "Frisk", "Pickpocket"], baseStats: { hp: 95, atk: 120, def: 65, spa: 95, spd: 75, spe: 60 } }, { id: "perrserker", name: "Perrserker", baseSpecies: "Perrserker", battleOnly: null, abilities: ["Battle Armor", "Tough Claws", "Steely Spirit"], baseStats: { hp: 70, atk: 110, def: 100, spa: 50, spd: 60, spe: 50 } }, { id: "sirfetchd", name: "Sirfetch\u2019d", baseSpecies: "Sirfetch\u2019d", battleOnly: null, abilities: ["Steadfast", "Scrappy"], baseStats: { hp: 62, atk: 135, def: 95, spa: 68, spd: 82, spe: 65 } }, { id: "mrrime", name: "Mr. Rime", baseSpecies: "Mr. Rime", battleOnly: null, abilities: ["Tangled Feet", "Screen Cleaner", "Ice Body"], baseStats: { hp: 80, atk: 85, def: 75, spa: 110, spd: 100, spe: 70 } }, { id: "runerigus", name: "Runerigus", baseSpecies: "Runerigus", battleOnly: null, abilities: ["Wandering Spirit"], baseStats: { hp: 58, atk: 95, def: 145, spa: 50, spd: 105, spe: 30 } }, { id: "alcremie", name: "Alcremie", baseSpecies: "Alcremie", battleOnly: null, abilities: ["Sweet Veil", "Aroma Veil"], baseStats: { hp: 65, atk: 60, def: 75, spa: 110, spd: 121, spe: 64 } }, { id: "alcremierubycream", name: "Alcremie-Ruby-Cream", baseSpecies: "Alcremie", battleOnly: null, abilities: ["Sweet Veil", "Aroma Veil"], baseStats: { hp: 65, atk: 60, def: 75, spa: 110, spd: 121, spe: 64 } }, { id: "alcremiematchacream", name: "Alcremie-Matcha-Cream", baseSpecies: "Alcremie", battleOnly: null, abilities: ["Sweet Veil", "Aroma Veil"], baseStats: { hp: 65, atk: 60, def: 75, spa: 110, spd: 121, spe: 64 } }, { id: "alcremiemintcream", name: "Alcremie-Mint-Cream", baseSpecies: "Alcremie", battleOnly: null, abilities: ["Sweet Veil", "Aroma Veil"], baseStats: { hp: 65, atk: 60, def: 75, spa: 110, spd: 121, spe: 64 } }, { id: "alcremielemoncream", name: "Alcremie-Lemon-Cream", baseSpecies: "Alcremie", battleOnly: null, abilities: ["Sweet Veil", "Aroma Veil"], baseStats: { hp: 65, atk: 60, def: 75, spa: 110, spd: 121, spe: 64 } }, { id: "alcremierubyswirl", name: "Alcremie-Ruby-Swirl", baseSpecies: "Alcremie", battleOnly: null, abilities: ["Sweet Veil", "Aroma Veil"], baseStats: { hp: 65, atk: 60, def: 75, spa: 110, spd: 121, spe: 64 } }, { id: "alcremiecaramelswirl", name: "Alcremie-Caramel-Swirl", baseSpecies: "Alcremie", battleOnly: null, abilities: ["Sweet Veil", "Aroma Veil"], baseStats: { hp: 65, atk: 60, def: 75, spa: 110, spd: 121, spe: 64 } }, { id: "alcremierainbowswirl", name: "Alcremie-Rainbow-Swirl", baseSpecies: "Alcremie", battleOnly: null, abilities: ["Sweet Veil", "Aroma Veil"], baseStats: { hp: 65, atk: 60, def: 75, spa: 110, spd: 121, spe: 64 } }, { id: "falinks", name: "Falinks", baseSpecies: "Falinks", battleOnly: null, abilities: ["Battle Armor", "Defiant"], baseStats: { hp: 65, atk: 100, def: 100, spa: 70, spd: 60, spe: 75 } }, { id: "falinksmega", name: "Falinks-Mega", baseSpecies: "Falinks", battleOnly: "Falinks", abilities: ["Defiant"], baseStats: { hp: 65, atk: 135, def: 135, spa: 70, spd: 65, spe: 100 } }, { id: "pincurchin", name: "Pincurchin", baseSpecies: "Pincurchin", battleOnly: null, abilities: ["Lightning Rod", "Electric Surge"], baseStats: { hp: 48, atk: 101, def: 95, spa: 91, spd: 85, spe: 15 } }, { id: "indeedee", name: "Indeedee", baseSpecies: "Indeedee", battleOnly: null, abilities: ["Inner Focus", "Synchronize", "Psychic Surge"], baseStats: { hp: 60, atk: 65, def: 55, spa: 105, spd: 95, spe: 95 } }, { id: "indeedeef", name: "Indeedee-F", baseSpecies: "Indeedee", battleOnly: null, abilities: ["Own Tempo", "Synchronize", "Psychic Surge"], baseStats: { hp: 70, atk: 55, def: 65, spa: 95, spd: 105, spe: 85 } }, { id: "morpeko", name: "Morpeko", baseSpecies: "Morpeko", battleOnly: null, abilities: ["Hunger Switch"], baseStats: { hp: 58, atk: 95, def: 58, spa: 70, spd: 58, spe: 97 } }, { id: "morpekohangry", name: "Morpeko-Hangry", baseSpecies: "Morpeko", battleOnly: "Morpeko", abilities: ["Hunger Switch"], baseStats: { hp: 58, atk: 95, def: 58, spa: 70, spd: 58, spe: 97 } }, { id: "dragapult", name: "Dragapult", baseSpecies: "Dragapult", battleOnly: null, abilities: ["Clear Body", "Infiltrator", "Cursed Body"], baseStats: { hp: 88, atk: 120, def: 75, spa: 100, spd: 75, spe: 142 } }, { id: "regieleki", name: "Regieleki", baseSpecies: "Regieleki", battleOnly: null, abilities: ["Transistor"], baseStats: { hp: 80, atk: 100, def: 50, spa: 100, spd: 50, spe: 200 } }, { id: "regidrago", name: "Regidrago", baseSpecies: "Regidrago", battleOnly: null, abilities: ["Dragon's Maw"], baseStats: { hp: 200, atk: 100, def: 50, spa: 100, spd: 50, spe: 80 } }, { id: "wyrdeer", name: "Wyrdeer", baseSpecies: "Wyrdeer", battleOnly: null, abilities: ["Intimidate", "Frisk", "Sap Sipper"], baseStats: { hp: 103, atk: 105, def: 72, spa: 105, spd: 75, spe: 65 } }, { id: "kleavor", name: "Kleavor", baseSpecies: "Kleavor", battleOnly: null, abilities: ["Swarm", "Sheer Force", "Sharpness"], baseStats: { hp: 70, atk: 135, def: 95, spa: 45, spd: 70, spe: 85 } }, { id: "basculegion", name: "Basculegion", baseSpecies: "Basculegion", battleOnly: null, abilities: ["Swift Swim", "Adaptability", "Mold Breaker"], baseStats: { hp: 120, atk: 112, def: 65, spa: 80, spd: 75, spe: 78 } }, { id: "basculegionf", name: "Basculegion-F", baseSpecies: "Basculegion", battleOnly: null, abilities: ["Swift Swim", "Adaptability", "Mold Breaker"], baseStats: { hp: 120, atk: 92, def: 65, spa: 100, spd: 75, spe: 78 } }, { id: "sneasler", name: "Sneasler", baseSpecies: "Sneasler", battleOnly: null, abilities: ["Pressure", "Unburden", "Poison Touch"], baseStats: { hp: 80, atk: 130, def: 60, spa: 40, spd: 80, spe: 120 } }, { id: "overqwil", name: "Overqwil", baseSpecies: "Overqwil", battleOnly: null, abilities: ["Poison Point", "Swift Swim", "Intimidate"], baseStats: { hp: 85, atk: 115, def: 95, spa: 65, spd: 65, spe: 85 } }, { id: "meowscarada", name: "Meowscarada", baseSpecies: "Meowscarada", battleOnly: null, abilities: ["Overgrow", "Protean"], baseStats: { hp: 76, atk: 110, def: 70, spa: 81, spd: 70, spe: 123 } }, { id: "skeledirge", name: "Skeledirge", baseSpecies: "Skeledirge", battleOnly: null, abilities: ["Blaze", "Unaware"], baseStats: { hp: 104, atk: 75, def: 100, spa: 110, spd: 75, spe: 66 } }, { id: "quaquaval", name: "Quaquaval", baseSpecies: "Quaquaval", battleOnly: null, abilities: ["Torrent", "Moxie"], baseStats: { hp: 85, atk: 120, def: 80, spa: 85, spd: 75, spe: 85 } }, { id: "pawmot", name: "Pawmot", baseSpecies: "Pawmot", battleOnly: null, abilities: ["Volt Absorb", "Natural Cure", "Iron Fist"], baseStats: { hp: 70, atk: 115, def: 70, spa: 70, spd: 60, spe: 105 } }, { id: "maushold", name: "Maushold", baseSpecies: "Maushold", battleOnly: null, abilities: ["Friend Guard", "Cheek Pouch", "Technician"], baseStats: { hp: 74, atk: 75, def: 70, spa: 65, spd: 75, spe: 111 } }, { id: "mausholdfour", name: "Maushold-Four", baseSpecies: "Maushold", battleOnly: null, abilities: ["Friend Guard", "Cheek Pouch", "Technician"], baseStats: { hp: 74, atk: 75, def: 70, spa: 65, spd: 75, spe: 111 } }, { id: "arboliva", name: "Arboliva", baseSpecies: "Arboliva", battleOnly: null, abilities: ["Seed Sower", "Harvest"], baseStats: { hp: 78, atk: 69, def: 90, spa: 125, spd: 109, spe: 39 } }, { id: "squawkabilly", name: "Squawkabilly", baseSpecies: "Squawkabilly", battleOnly: null, abilities: ["Intimidate", "Hustle", "Guts"], baseStats: { hp: 82, atk: 96, def: 51, spa: 45, spd: 51, spe: 92 } }, { id: "squawkabillyblue", name: "Squawkabilly-Blue", baseSpecies: "Squawkabilly", battleOnly: null, abilities: ["Intimidate", "Hustle", "Guts"], baseStats: { hp: 82, atk: 96, def: 51, spa: 45, spd: 51, spe: 92 } }, { id: "squawkabillyyellow", name: "Squawkabilly-Yellow", baseSpecies: "Squawkabilly", battleOnly: null, abilities: ["Intimidate", "Hustle", "Sheer Force"], baseStats: { hp: 82, atk: 96, def: 51, spa: 45, spd: 51, spe: 92 } }, { id: "squawkabillywhite", name: "Squawkabilly-White", baseSpecies: "Squawkabilly", battleOnly: null, abilities: ["Intimidate", "Hustle", "Sheer Force"], baseStats: { hp: 82, atk: 96, def: 51, spa: 45, spd: 51, spe: 92 } }, { id: "garganacl", name: "Garganacl", baseSpecies: "Garganacl", battleOnly: null, abilities: ["Purifying Salt", "Sturdy", "Clear Body"], baseStats: { hp: 100, atk: 100, def: 130, spa: 45, spd: 90, spe: 35 } }, { id: "armarouge", name: "Armarouge", baseSpecies: "Armarouge", battleOnly: null, abilities: ["Flash Fire", "Weak Armor"], baseStats: { hp: 85, atk: 60, def: 100, spa: 125, spd: 80, spe: 75 } }, { id: "ceruledge", name: "Ceruledge", baseSpecies: "Ceruledge", battleOnly: null, abilities: ["Flash Fire", "Weak Armor"], baseStats: { hp: 75, atk: 125, def: 80, spa: 60, spd: 100, spe: 85 } }, { id: "bellibolt", name: "Bellibolt", baseSpecies: "Bellibolt", battleOnly: null, abilities: ["Electromorphosis", "Static", "Damp"], baseStats: { hp: 109, atk: 64, def: 91, spa: 103, spd: 83, spe: 45 } }, { id: "mabosstiff", name: "Mabosstiff", baseSpecies: "Mabosstiff", battleOnly: null, abilities: ["Intimidate", "Guard Dog", "Stakeout"], baseStats: { hp: 80, atk: 120, def: 90, spa: 60, spd: 70, spe: 85 } }, { id: "grafaiai", name: "Grafaiai", baseSpecies: "Grafaiai", battleOnly: null, abilities: ["Unburden", "Poison Touch", "Prankster"], baseStats: { hp: 63, atk: 95, def: 65, spa: 80, spd: 72, spe: 110 } }, { id: "scovillain", name: "Scovillain", baseSpecies: "Scovillain", battleOnly: null, abilities: ["Chlorophyll", "Insomnia", "Moody"], baseStats: { hp: 65, atk: 108, def: 65, spa: 108, spd: 65, spe: 75 } }, { id: "scovillainmega", name: "Scovillain-Mega", baseSpecies: "Scovillain", battleOnly: "Scovillain", abilities: ["Spicy Spray"], baseStats: { hp: 65, atk: 138, def: 85, spa: 138, spd: 85, spe: 75 } }, { id: "espathra", name: "Espathra", baseSpecies: "Espathra", battleOnly: null, abilities: ["Opportunist", "Frisk", "Speed Boost"], baseStats: { hp: 95, atk: 60, def: 60, spa: 101, spd: 60, spe: 105 } }, { id: "tinkaton", name: "Tinkaton", baseSpecies: "Tinkaton", battleOnly: null, abilities: ["Mold Breaker", "Own Tempo", "Pickpocket"], baseStats: { hp: 85, atk: 75, def: 77, spa: 70, spd: 105, spe: 94 } }, { id: "palafin", name: "Palafin", baseSpecies: "Palafin", battleOnly: null, abilities: ["Zero to Hero"], baseStats: { hp: 100, atk: 70, def: 72, spa: 53, spd: 62, spe: 100 } }, { id: "palafinhero", name: "Palafin-Hero", baseSpecies: "Palafin", battleOnly: "Palafin", abilities: ["Zero to Hero"], baseStats: { hp: 100, atk: 160, def: 97, spa: 106, spd: 87, spe: 100 } }, { id: "orthworm", name: "Orthworm", baseSpecies: "Orthworm", battleOnly: null, abilities: ["Earth Eater", "Sand Veil"], baseStats: { hp: 70, atk: 85, def: 145, spa: 60, spd: 55, spe: 65 } }, { id: "glimmora", name: "Glimmora", baseSpecies: "Glimmora", battleOnly: null, abilities: ["Toxic Debris", "Corrosion"], baseStats: { hp: 83, atk: 55, def: 90, spa: 130, spd: 81, spe: 86 } }, { id: "glimmoramega", name: "Glimmora-Mega", baseSpecies: "Glimmora", battleOnly: "Glimmora", abilities: ["Adaptability"], baseStats: { hp: 83, atk: 90, def: 105, spa: 150, spd: 96, spe: 101 } }, { id: "houndstone", name: "Houndstone", baseSpecies: "Houndstone", battleOnly: null, abilities: ["Sand Rush", "Fluffy"], baseStats: { hp: 72, atk: 101, def: 100, spa: 50, spd: 97, spe: 68 } }, { id: "flamigo", name: "Flamigo", baseSpecies: "Flamigo", battleOnly: null, abilities: ["Scrappy", "Tangled Feet", "Costar"], baseStats: { hp: 82, atk: 115, def: 74, spa: 75, spd: 64, spe: 90 } }, { id: "dondozo", name: "Dondozo", baseSpecies: "Dondozo", battleOnly: null, abilities: ["Unaware", "Oblivious", "Water Veil"], baseStats: { hp: 150, atk: 100, def: 115, spa: 65, spd: 65, spe: 35 } }, { id: "tatsugiri", name: "Tatsugiri", baseSpecies: "Tatsugiri", battleOnly: null, abilities: ["Commander", "Storm Drain"], baseStats: { hp: 68, atk: 50, def: 60, spa: 120, spd: 95, spe: 82 } }, { id: "tatsugiridroopy", name: "Tatsugiri-Droopy", baseSpecies: "Tatsugiri", battleOnly: null, abilities: ["Commander", "Storm Drain"], baseStats: { hp: 68, atk: 50, def: 60, spa: 120, spd: 95, spe: 82 } }, { id: "tatsugiristretchy", name: "Tatsugiri-Stretchy", baseSpecies: "Tatsugiri", battleOnly: null, abilities: ["Commander", "Storm Drain"], baseStats: { hp: 68, atk: 50, def: 60, spa: 120, spd: 95, spe: 82 } }, { id: "tatsugiricurlymega", name: "Tatsugiri-Curly-Mega", baseSpecies: "Tatsugiri", battleOnly: "Tatsugiri", abilities: ["Special Order"], baseStats: { hp: 68, atk: 65, def: 90, spa: 135, spd: 125, spe: 92 } }, { id: "tatsugiridroopymega", name: "Tatsugiri-Droopy-Mega", baseSpecies: "Tatsugiri", battleOnly: "Tatsugiri-Droopy", abilities: ["Special Order"], baseStats: { hp: 68, atk: 65, def: 90, spa: 135, spd: 125, spe: 92 } }, { id: "tatsugiristretchymega", name: "Tatsugiri-Stretchy-Mega", baseSpecies: "Tatsugiri", battleOnly: "Tatsugiri-Stretchy", abilities: ["Special Order"], baseStats: { hp: 68, atk: 65, def: 90, spa: 135, spd: 125, spe: 92 } }, { id: "annihilape", name: "Annihilape", baseSpecies: "Annihilape", battleOnly: null, abilities: ["Vital Spirit", "Inner Focus", "Defiant"], baseStats: { hp: 110, atk: 115, def: 80, spa: 50, spd: 90, spe: 90 } }, { id: "farigiraf", name: "Farigiraf", baseSpecies: "Farigiraf", battleOnly: null, abilities: ["Cud Chew", "Armor Tail", "Sap Sipper"], baseStats: { hp: 120, atk: 90, def: 70, spa: 110, spd: 70, spe: 60 } }, { id: "kingambit", name: "Kingambit", baseSpecies: "Kingambit", battleOnly: null, abilities: ["Defiant", "Supreme Overlord", "Pressure"], baseStats: { hp: 100, atk: 135, def: 120, spa: 60, spd: 85, spe: 50 } }, { id: "baxcalibur", name: "Baxcalibur", baseSpecies: "Baxcalibur", battleOnly: null, abilities: ["Thermal Exchange", "Ice Body"], baseStats: { hp: 115, atk: 145, def: 92, spa: 75, spd: 86, spe: 87 } }, { id: "baxcaliburmega", name: "Baxcalibur-Mega", baseSpecies: "Baxcalibur", battleOnly: "Baxcalibur", abilities: ["Thermal Exchange"], baseStats: { hp: 115, atk: 175, def: 117, spa: 105, spd: 101, spe: 87 } }, { id: "gholdengo", name: "Gholdengo", baseSpecies: "Gholdengo", battleOnly: null, abilities: ["Good as Gold"], baseStats: { hp: 87, atk: 60, def: 95, spa: 133, spd: 91, spe: 84 } }, { id: "sinistcha", name: "Sinistcha", baseSpecies: "Sinistcha", battleOnly: null, abilities: ["Hospitality", "Heatproof"], baseStats: { hp: 71, atk: 60, def: 106, spa: 121, spd: 80, spe: 70 } }, { id: "sinistchamasterpiece", name: "Sinistcha-Masterpiece", baseSpecies: "Sinistcha", battleOnly: null, abilities: ["Hospitality", "Heatproof"], baseStats: { hp: 71, atk: 60, def: 106, spa: 121, spd: 80, spe: 70 } }, { id: "archaludon", name: "Archaludon", baseSpecies: "Archaludon", battleOnly: null, abilities: ["Stamina", "Sturdy", "Stalwart"], baseStats: { hp: 90, atk: 105, def: 130, spa: 125, spd: 65, spe: 85 } }, { id: "hydrapple", name: "Hydrapple", baseSpecies: "Hydrapple", battleOnly: null, abilities: ["Supersweet Syrup", "Regenerator", "Sticky Hold"], baseStats: { hp: 106, atk: 80, def: 110, spa: 120, spd: 80, spe: 44 } }], moves: [{ id: "accelerock", name: "Accelerock", pp: 20, flags: {} }, { id: "acidarmor", name: "Acid Armor", pp: 20, flags: {} }, { id: "acidspray", name: "Acid Spray", pp: 20, flags: {} }, { id: "acrobatics", name: "Acrobatics", pp: 15, flags: {} }, { id: "acupressure", name: "Acupressure", pp: 20, flags: {} }, { id: "aerialace", name: "Aerial Ace", pp: 20, flags: {} }, { id: "afteryou", name: "After You", pp: 15, flags: {} }, { id: "agility", name: "Agility", pp: 20, flags: {} }, { id: "aircutter", name: "Air Cutter", pp: 20, flags: {} }, { id: "airslash", name: "Air Slash", pp: 15, flags: {} }, { id: "alluringvoice", name: "Alluring Voice", pp: 10, flags: {} }, { id: "allyswitch", name: "Ally Switch", pp: 15, flags: {} }, { id: "amnesia", name: "Amnesia", pp: 20, flags: {} }, { id: "ancientpower", name: "Ancient Power", pp: 5, flags: {} }, { id: "appleacid", name: "Apple Acid", pp: 10, flags: {} }, { id: "aquacutter", name: "Aqua Cutter", pp: 20, flags: {} }, { id: "aquajet", name: "Aqua Jet", pp: 20, flags: {} }, { id: "aquaring", name: "Aqua Ring", pp: 20, flags: {} }, { id: "aquastep", name: "Aqua Step", pp: 10, flags: {} }, { id: "aquatail", name: "Aqua Tail", pp: 10, flags: {} }, { id: "armorcannon", name: "Armor Cannon", pp: 5, flags: {} }, { id: "aromaticmist", name: "Aromatic Mist", pp: 20, flags: {} }, { id: "assurance", name: "Assurance", pp: 10, flags: {} }, { id: "attract", name: "Attract", pp: 15, flags: {} }, { id: "aurasphere", name: "Aura Sphere", pp: 20, flags: {} }, { id: "aurawheel", name: "Aura Wheel", pp: 10, flags: {} }, { id: "auroraveil", name: "Aurora Veil", pp: 20, flags: {} }, { id: "avalanche", name: "Avalanche", pp: 10, flags: {} }, { id: "axekick", name: "Axe Kick", pp: 10, flags: {} }, { id: "babydolleyes", name: "Baby-Doll Eyes", pp: 20, flags: {} }, { id: "banefulbunker", name: "Baneful Bunker", pp: 5, flags: {} }, { id: "barbbarrage", name: "Barb Barrage", pp: 10, flags: {} }, { id: "batonpass", name: "Baton Pass", pp: 20, flags: {} }, { id: "beakblast", name: "Beak Blast", pp: 5, flags: {} }, { id: "beatup", name: "Beat Up", pp: 10, flags: {} }, { id: "belch", name: "Belch", pp: 10, flags: {} }, { id: "bellydrum", name: "Belly Drum", pp: 10, flags: {} }, { id: "bind", name: "Bind", pp: 20, flags: {} }, { id: "bite", name: "Bite", pp: 20, flags: {} }, { id: "bitterblade", name: "Bitter Blade", pp: 10, flags: {} }, { id: "bittermalice", name: "Bitter Malice", pp: 10, flags: {} }, { id: "blastburn", name: "Blast Burn", pp: 5, flags: {} }, { id: "blazekick", name: "Blaze Kick", pp: 10, flags: {} }, { id: "blizzard", name: "Blizzard", pp: 5, flags: {} }, { id: "block", name: "Block", pp: 5, flags: {} }, { id: "bodypress", name: "Body Press", pp: 10, flags: {} }, { id: "bodyslam", name: "Body Slam", pp: 15, flags: {} }, { id: "bonerush", name: "Bone Rush", pp: 10, flags: {} }, { id: "boomburst", name: "Boomburst", pp: 10, flags: {} }, { id: "bounce", name: "Bounce", pp: 5, flags: { charge: 1 } }, { id: "bravebird", name: "Brave Bird", pp: 15, flags: {} }, { id: "breakingswipe", name: "Breaking Swipe", pp: 15, flags: {} }, { id: "brickbreak", name: "Brick Break", pp: 15, flags: {} }, { id: "brutalswing", name: "Brutal Swing", pp: 20, flags: {} }, { id: "bugbite", name: "Bug Bite", pp: 20, flags: {} }, { id: "bugbuzz", name: "Bug Buzz", pp: 10, flags: {} }, { id: "bulkup", name: "Bulk Up", pp: 20, flags: {} }, { id: "bulldoze", name: "Bulldoze", pp: 20, flags: {} }, { id: "bulletpunch", name: "Bullet Punch", pp: 20, flags: {} }, { id: "bulletseed", name: "Bullet Seed", pp: 20, flags: {} }, { id: "burningjealousy", name: "Burning Jealousy", pp: 5, flags: {} }, { id: "burnup", name: "Burn Up", pp: 5, flags: {} }, { id: "calmmind", name: "Calm Mind", pp: 20, flags: {} }, { id: "ceaselessedge", name: "Ceaseless Edge", pp: 15, flags: {} }, { id: "charge", name: "Charge", pp: 20, flags: {} }, { id: "chargebeam", name: "Charge Beam", pp: 10, flags: {} }, { id: "charm", name: "Charm", pp: 20, flags: {} }, { id: "chillingwater", name: "Chilling Water", pp: 20, flags: {} }, { id: "chillyreception", name: "Chilly Reception", pp: 10, flags: {} }, { id: "circlethrow", name: "Circle Throw", pp: 10, flags: {} }, { id: "clangingscales", name: "Clanging Scales", pp: 5, flags: {} }, { id: "clangoroussoul", name: "Clangorous Soul", pp: 5, flags: {} }, { id: "clearsmog", name: "Clear Smog", pp: 15, flags: {} }, { id: "closecombat", name: "Close Combat", pp: 5, flags: {} }, { id: "coaching", name: "Coaching", pp: 10, flags: {} }, { id: "coil", name: "Coil", pp: 20, flags: {} }, { id: "comeuppance", name: "Comeuppance", pp: 10, flags: {} }, { id: "confuseray", name: "Confuse Ray", pp: 10, flags: {} }, { id: "conversion", name: "Conversion", pp: 20, flags: {} }, { id: "conversion2", name: "Conversion 2", pp: 20, flags: {} }, { id: "copycat", name: "Copycat", pp: 20, flags: {} }, { id: "corrosivegas", name: "Corrosive Gas", pp: 20, flags: {} }, { id: "cosmicpower", name: "Cosmic Power", pp: 20, flags: {} }, { id: "cottonguard", name: "Cotton Guard", pp: 10, flags: {} }, { id: "cottonspore", name: "Cotton Spore", pp: 20, flags: {} }, { id: "counter", name: "Counter", pp: 20, flags: {} }, { id: "courtchange", name: "Court Change", pp: 10, flags: {} }, { id: "covet", name: "Covet", pp: 20, flags: {} }, { id: "crabhammer", name: "Crabhammer", pp: 10, flags: {} }, { id: "crosschop", name: "Cross Chop", pp: 5, flags: {} }, { id: "crosspoison", name: "Cross Poison", pp: 20, flags: {} }, { id: "crunch", name: "Crunch", pp: 15, flags: {} }, { id: "crushclaw", name: "Crush Claw", pp: 10, flags: {} }, { id: "crushgrip", name: "Crush Grip", pp: 5, flags: {} }, { id: "curse", name: "Curse", pp: 10, flags: {} }, { id: "darkestlariat", name: "Darkest Lariat", pp: 10, flags: {} }, { id: "darkpulse", name: "Dark Pulse", pp: 15, flags: {} }, { id: "dazzlinggleam", name: "Dazzling Gleam", pp: 10, flags: {} }, { id: "decorate", name: "Decorate", pp: 15, flags: {} }, { id: "defog", name: "Defog", pp: 15, flags: {} }, { id: "destinybond", name: "Destiny Bond", pp: 5, flags: {} }, { id: "detect", name: "Detect", pp: 5, flags: {} }, { id: "dig", name: "Dig", pp: 10, flags: { charge: 1 } }, { id: "direclaw", name: "Dire Claw", pp: 15, flags: {} }, { id: "disable", name: "Disable", pp: 20, flags: {} }, { id: "discharge", name: "Discharge", pp: 15, flags: {} }, { id: "dive", name: "Dive", pp: 10, flags: { charge: 1 } }, { id: "doodle", name: "Doodle", pp: 10, flags: {} }, { id: "doubleedge", name: "Double-Edge", pp: 15, flags: {} }, { id: "doublehit", name: "Double Hit", pp: 10, flags: {} }, { id: "doubleshock", name: "Double Shock", pp: 5, flags: {} }, { id: "doubleteam", name: "Double Team", pp: 15, flags: {} }, { id: "dracometeor", name: "Draco Meteor", pp: 5, flags: {} }, { id: "dragoncheer", name: "Dragon Cheer", pp: 15, flags: {} }, { id: "dragonclaw", name: "Dragon Claw", pp: 15, flags: {} }, { id: "dragondance", name: "Dragon Dance", pp: 20, flags: {} }, { id: "dragondarts", name: "Dragon Darts", pp: 10, flags: {} }, { id: "dragonenergy", name: "Dragon Energy", pp: 5, flags: {} }, { id: "dragonpulse", name: "Dragon Pulse", pp: 10, flags: {} }, { id: "dragonrush", name: "Dragon Rush", pp: 10, flags: {} }, { id: "dragontail", name: "Dragon Tail", pp: 10, flags: {} }, { id: "drainingkiss", name: "Draining Kiss", pp: 10, flags: {} }, { id: "drainpunch", name: "Drain Punch", pp: 10, flags: {} }, { id: "drillpeck", name: "Drill Peck", pp: 20, flags: {} }, { id: "drillrun", name: "Drill Run", pp: 10, flags: {} }, { id: "drumbeating", name: "Drum Beating", pp: 10, flags: {} }, { id: "dualwingbeat", name: "Dual Wingbeat", pp: 10, flags: {} }, { id: "dynamicpunch", name: "Dynamic Punch", pp: 5, flags: {} }, { id: "earthpower", name: "Earth Power", pp: 10, flags: {} }, { id: "earthquake", name: "Earthquake", pp: 10, flags: {} }, { id: "eerieimpulse", name: "Eerie Impulse", pp: 15, flags: {} }, { id: "eeriespell", name: "Eerie Spell", pp: 5, flags: {} }, { id: "electricterrain", name: "Electric Terrain", pp: 10, flags: {} }, { id: "electrify", name: "Electrify", pp: 20, flags: {} }, { id: "electroball", name: "Electro Ball", pp: 10, flags: {} }, { id: "electroshot", name: "Electro Shot", pp: 10, flags: { charge: 1 } }, { id: "electroweb", name: "Electroweb", pp: 15, flags: {} }, { id: "encore", name: "Encore", pp: 5, flags: {} }, { id: "endeavor", name: "Endeavor", pp: 5, flags: {} }, { id: "endure", name: "Endure", pp: 10, flags: {} }, { id: "energyball", name: "Energy Ball", pp: 10, flags: {} }, { id: "entrainment", name: "Entrainment", pp: 15, flags: {} }, { id: "eruption", name: "Eruption", pp: 5, flags: {} }, { id: "expandingforce", name: "Expanding Force", pp: 10, flags: {} }, { id: "explosion", name: "Explosion", pp: 5, flags: {} }, { id: "extrasensory", name: "Extrasensory", pp: 20, flags: {} }, { id: "extremespeed", name: "Extreme Speed", pp: 5, flags: {} }, { id: "facade", name: "Facade", pp: 20, flags: {} }, { id: "fairylock", name: "Fairy Lock", pp: 10, flags: {} }, { id: "fakeout", name: "Fake Out", pp: 10, flags: {} }, { id: "faketears", name: "Fake Tears", pp: 20, flags: {} }, { id: "featherdance", name: "Feather Dance", pp: 15, flags: {} }, { id: "feint", name: "Feint", pp: 10, flags: {} }, { id: "fellstinger", name: "Fell Stinger", pp: 20, flags: {} }, { id: "ficklebeam", name: "Fickle Beam", pp: 5, flags: {} }, { id: "fierydance", name: "Fiery Dance", pp: 10, flags: {} }, { id: "finalgambit", name: "Final Gambit", pp: 5, flags: {} }, { id: "fireblast", name: "Fire Blast", pp: 5, flags: {} }, { id: "firefang", name: "Fire Fang", pp: 15, flags: {} }, { id: "firelash", name: "Fire Lash", pp: 15, flags: {} }, { id: "firepunch", name: "Fire Punch", pp: 15, flags: {} }, { id: "firespin", name: "Fire Spin", pp: 15, flags: {} }, { id: "firstimpression", name: "First Impression", pp: 10, flags: {} }, { id: "fissure", name: "Fissure", pp: 5, flags: {} }, { id: "flail", name: "Flail", pp: 15, flags: {} }, { id: "flamecharge", name: "Flame Charge", pp: 20, flags: {} }, { id: "flamethrower", name: "Flamethrower", pp: 15, flags: {} }, { id: "flareblitz", name: "Flare Blitz", pp: 15, flags: {} }, { id: "flashcannon", name: "Flash Cannon", pp: 10, flags: {} }, { id: "flatter", name: "Flatter", pp: 15, flags: {} }, { id: "fling", name: "Fling", pp: 10, flags: {} }, { id: "flipturn", name: "Flip Turn", pp: 20, flags: {} }, { id: "flowertrick", name: "Flower Trick", pp: 10, flags: {} }, { id: "fly", name: "Fly", pp: 15, flags: { charge: 1 } }, { id: "flyingpress", name: "Flying Press", pp: 10, flags: {} }, { id: "focusblast", name: "Focus Blast", pp: 5, flags: {} }, { id: "focusenergy", name: "Focus Energy", pp: 20, flags: {} }, { id: "focuspunch", name: "Focus Punch", pp: 20, flags: {} }, { id: "followme", name: "Follow Me", pp: 20, flags: {} }, { id: "forestscurse", name: "Forest's Curse", pp: 20, flags: {} }, { id: "foulplay", name: "Foul Play", pp: 15, flags: {} }, { id: "freezedry", name: "Freeze-Dry", pp: 20, flags: {} }, { id: "frenzyplant", name: "Frenzy Plant", pp: 5, flags: {} }, { id: "frostbreath", name: "Frost Breath", pp: 10, flags: {} }, { id: "futuresight", name: "Future Sight", pp: 10, flags: {} }, { id: "gastroacid", name: "Gastro Acid", pp: 10, flags: {} }, { id: "gigadrain", name: "Giga Drain", pp: 10, flags: {} }, { id: "gigaimpact", name: "Giga Impact", pp: 5, flags: {} }, { id: "gigatonhammer", name: "Gigaton Hammer", pp: 5, flags: {} }, { id: "glaiverush", name: "Glaive Rush", pp: 5, flags: {} }, { id: "glare", name: "Glare", pp: 20, flags: {} }, { id: "grassknot", name: "Grass Knot", pp: 20, flags: {} }, { id: "grassyglide", name: "Grassy Glide", pp: 20, flags: {} }, { id: "grassyterrain", name: "Grassy Terrain", pp: 10, flags: {} }, { id: "gravapple", name: "Grav Apple", pp: 10, flags: {} }, { id: "gravity", name: "Gravity", pp: 5, flags: {} }, { id: "growth", name: "Growth", pp: 20, flags: {} }, { id: "guardsplit", name: "Guard Split", pp: 10, flags: {} }, { id: "guardswap", name: "Guard Swap", pp: 10, flags: {} }, { id: "guillotine", name: "Guillotine", pp: 5, flags: {} }, { id: "gunkshot", name: "Gunk Shot", pp: 5, flags: {} }, { id: "gyroball", name: "Gyro Ball", pp: 5, flags: {} }, { id: "hammerarm", name: "Hammer Arm", pp: 10, flags: {} }, { id: "hardpress", name: "Hard Press", pp: 10, flags: {} }, { id: "haze", name: "Haze", pp: 20, flags: {} }, { id: "headlongrush", name: "Headlong Rush", pp: 5, flags: {} }, { id: "headsmash", name: "Head Smash", pp: 5, flags: {} }, { id: "healbell", name: "Heal Bell", pp: 5, flags: {} }, { id: "healingwish", name: "Healing Wish", pp: 10, flags: {} }, { id: "healpulse", name: "Heal Pulse", pp: 10, flags: {} }, { id: "heatcrash", name: "Heat Crash", pp: 10, flags: {} }, { id: "heatwave", name: "Heat Wave", pp: 10, flags: {} }, { id: "heavyslam", name: "Heavy Slam", pp: 10, flags: {} }, { id: "helpinghand", name: "Helping Hand", pp: 20, flags: {} }, { id: "hex", name: "Hex", pp: 10, flags: {} }, { id: "highhorsepower", name: "High Horsepower", pp: 10, flags: {} }, { id: "highjumpkick", name: "High Jump Kick", pp: 10, flags: {} }, { id: "horndrill", name: "Horn Drill", pp: 5, flags: {} }, { id: "hornleech", name: "Horn Leech", pp: 10, flags: {} }, { id: "howl", name: "Howl", pp: 20, flags: {} }, { id: "hurricane", name: "Hurricane", pp: 10, flags: {} }, { id: "hydrocannon", name: "Hydro Cannon", pp: 5, flags: {} }, { id: "hydropump", name: "Hydro Pump", pp: 5, flags: {} }, { id: "hyperbeam", name: "Hyper Beam", pp: 5, flags: {} }, { id: "hypervoice", name: "Hyper Voice", pp: 10, flags: {} }, { id: "hypnosis", name: "Hypnosis", pp: 20, flags: {} }, { id: "icebeam", name: "Ice Beam", pp: 10, flags: {} }, { id: "icefang", name: "Ice Fang", pp: 15, flags: {} }, { id: "icehammer", name: "Ice Hammer", pp: 10, flags: {} }, { id: "icepunch", name: "Ice Punch", pp: 15, flags: {} }, { id: "iceshard", name: "Ice Shard", pp: 20, flags: {} }, { id: "icespinner", name: "Ice Spinner", pp: 15, flags: {} }, { id: "iciclecrash", name: "Icicle Crash", pp: 10, flags: {} }, { id: "iciclespear", name: "Icicle Spear", pp: 20, flags: {} }, { id: "icywind", name: "Icy Wind", pp: 15, flags: {} }, { id: "imprison", name: "Imprison", pp: 10, flags: {} }, { id: "infernalparade", name: "Infernal Parade", pp: 15, flags: {} }, { id: "inferno", name: "Inferno", pp: 5, flags: {} }, { id: "infestation", name: "Infestation", pp: 20, flags: {} }, { id: "ingrain", name: "Ingrain", pp: 20, flags: {} }, { id: "instruct", name: "Instruct", pp: 15, flags: {} }, { id: "irondefense", name: "Iron Defense", pp: 15, flags: {} }, { id: "ironhead", name: "Iron Head", pp: 15, flags: {} }, { id: "irontail", name: "Iron Tail", pp: 15, flags: {} }, { id: "jawlock", name: "Jaw Lock", pp: 10, flags: {} }, { id: "jetpunch", name: "Jet Punch", pp: 15, flags: {} }, { id: "kingsshield", name: "King's Shield", pp: 5, flags: {} }, { id: "knockoff", name: "Knock Off", pp: 20, flags: {} }, { id: "kowtowcleave", name: "Kowtow Cleave", pp: 10, flags: {} }, { id: "lashout", name: "Lash Out", pp: 5, flags: {} }, { id: "lastresort", name: "Last Resort", pp: 5, flags: {} }, { id: "lastrespects", name: "Last Respects", pp: 10, flags: {} }, { id: "lavaplume", name: "Lava Plume", pp: 15, flags: {} }, { id: "leafblade", name: "Leaf Blade", pp: 15, flags: {} }, { id: "leafstorm", name: "Leaf Storm", pp: 5, flags: {} }, { id: "leechlife", name: "Leech Life", pp: 10, flags: {} }, { id: "leechseed", name: "Leech Seed", pp: 10, flags: {} }, { id: "lifedew", name: "Life Dew", pp: 10, flags: {} }, { id: "lightofruin", name: "Light of Ruin", pp: 5, flags: {} }, { id: "lightscreen", name: "Light Screen", pp: 20, flags: {} }, { id: "liquidation", name: "Liquidation", pp: 10, flags: {} }, { id: "lockon", name: "Lock-On", pp: 5, flags: {} }, { id: "lowkick", name: "Low Kick", pp: 20, flags: {} }, { id: "lowsweep", name: "Low Sweep", pp: 20, flags: {} }, { id: "luminacrash", name: "Lumina Crash", pp: 10, flags: {} }, { id: "lunge", name: "Lunge", pp: 15, flags: {} }, { id: "lusterpurge", name: "Luster Purge", pp: 5, flags: {} }, { id: "machpunch", name: "Mach Punch", pp: 20, flags: {} }, { id: "magicpowder", name: "Magic Powder", pp: 20, flags: {} }, { id: "magicroom", name: "Magic Room", pp: 10, flags: {} }, { id: "magmastorm", name: "Magma Storm", pp: 5, flags: {} }, { id: "magneticflux", name: "Magnetic Flux", pp: 20, flags: {} }, { id: "magnetrise", name: "Magnet Rise", pp: 10, flags: {} }, { id: "makeitrain", name: "Make It Rain", pp: 5, flags: {} }, { id: "matchagotcha", name: "Matcha Gotcha", pp: 15, flags: {} }, { id: "meanlook", name: "Mean Look", pp: 5, flags: {} }, { id: "megahorn", name: "Megahorn", pp: 10, flags: {} }, { id: "megakick", name: "Mega Kick", pp: 5, flags: {} }, { id: "memento", name: "Memento", pp: 10, flags: {} }, { id: "metalburst", name: "Metal Burst", pp: 10, flags: {} }, { id: "metalsound", name: "Metal Sound", pp: 20, flags: {} }, { id: "meteorassault", name: "Meteor Assault", pp: 5, flags: {} }, { id: "meteorbeam", name: "Meteor Beam", pp: 10, flags: { charge: 1 } }, { id: "meteormash", name: "Meteor Mash", pp: 10, flags: {} }, { id: "milkdrink", name: "Milk Drink", pp: 5, flags: {} }, { id: "minimize", name: "Minimize", pp: 10, flags: {} }, { id: "mirrorcoat", name: "Mirror Coat", pp: 20, flags: {} }, { id: "mistball", name: "Mist Ball", pp: 5, flags: {} }, { id: "mistyexplosion", name: "Misty Explosion", pp: 5, flags: {} }, { id: "mistyterrain", name: "Misty Terrain", pp: 10, flags: {} }, { id: "moonblast", name: "Moonblast", pp: 15, flags: {} }, { id: "moonlight", name: "Moonlight", pp: 5, flags: {} }, { id: "morningsun", name: "Morning Sun", pp: 5, flags: {} }, { id: "mortalspin", name: "Mortal Spin", pp: 15, flags: {} }, { id: "mountaingale", name: "Mountain Gale", pp: 10, flags: {} }, { id: "muddywater", name: "Muddy Water", pp: 10, flags: {} }, { id: "mudshot", name: "Mud Shot", pp: 15, flags: {} }, { id: "mudslap", name: "Mud-Slap", pp: 10, flags: {} }, { id: "mysticalfire", name: "Mystical Fire", pp: 10, flags: {} }, { id: "nastyplot", name: "Nasty Plot", pp: 20, flags: {} }, { id: "nightdaze", name: "Night Daze", pp: 10, flags: {} }, { id: "nightshade", name: "Night Shade", pp: 15, flags: {} }, { id: "nightslash", name: "Night Slash", pp: 20, flags: {} }, { id: "nobleroar", name: "Noble Roar", pp: 20, flags: {} }, { id: "noretreat", name: "No Retreat", pp: 5, flags: {} }, { id: "nuzzle", name: "Nuzzle", pp: 20, flags: {} }, { id: "octolock", name: "Octolock", pp: 15, flags: {} }, { id: "orderup", name: "Order Up", pp: 10, flags: {} }, { id: "outrage", name: "Outrage", pp: 10, flags: {} }, { id: "overdrive", name: "Overdrive", pp: 10, flags: {} }, { id: "overheat", name: "Overheat", pp: 5, flags: {} }, { id: "painsplit", name: "Pain Split", pp: 20, flags: {} }, { id: "paraboliccharge", name: "Parabolic Charge", pp: 20, flags: {} }, { id: "partingshot", name: "Parting Shot", pp: 20, flags: {} }, { id: "payback", name: "Payback", pp: 10, flags: {} }, { id: "perishsong", name: "Perish Song", pp: 5, flags: {} }, { id: "petalblizzard", name: "Petal Blizzard", pp: 15, flags: {} }, { id: "petaldance", name: "Petal Dance", pp: 10, flags: {} }, { id: "phantomforce", name: "Phantom Force", pp: 10, flags: { charge: 1 } }, { id: "pinmissile", name: "Pin Missile", pp: 20, flags: {} }, { id: "playrough", name: "Play Rough", pp: 10, flags: {} }, { id: "pluck", name: "Pluck", pp: 20, flags: {} }, { id: "poisonfang", name: "Poison Fang", pp: 15, flags: {} }, { id: "poisonjab", name: "Poison Jab", pp: 20, flags: {} }, { id: "poisonpowder", name: "Poison Powder", pp: 20, flags: {} }, { id: "pollenpuff", name: "Pollen Puff", pp: 15, flags: {} }, { id: "poltergeist", name: "Poltergeist", pp: 5, flags: {} }, { id: "populationbomb", name: "Population Bomb", pp: 10, flags: {} }, { id: "pounce", name: "Pounce", pp: 20, flags: {} }, { id: "pound", name: "Pound", pp: 20, flags: {} }, { id: "powergem", name: "Power Gem", pp: 20, flags: {} }, { id: "powersplit", name: "Power Split", pp: 10, flags: {} }, { id: "powerswap", name: "Power Swap", pp: 10, flags: {} }, { id: "powertrick", name: "Power Trick", pp: 10, flags: {} }, { id: "powertrip", name: "Power Trip", pp: 10, flags: {} }, { id: "powerwhip", name: "Power Whip", pp: 10, flags: {} }, { id: "protect", name: "Protect", pp: 5, flags: {} }, { id: "psychic", name: "Psychic", pp: 10, flags: {} }, { id: "psychicfangs", name: "Psychic Fangs", pp: 10, flags: {} }, { id: "psychicnoise", name: "Psychic Noise", pp: 10, flags: {} }, { id: "psychicterrain", name: "Psychic Terrain", pp: 10, flags: {} }, { id: "psychocut", name: "Psycho Cut", pp: 20, flags: {} }, { id: "psychup", name: "Psych Up", pp: 10, flags: {} }, { id: "psyshieldbash", name: "Psyshield Bash", pp: 10, flags: {} }, { id: "psyshock", name: "Psyshock", pp: 10, flags: {} }, { id: "pyroball", name: "Pyro Ball", pp: 5, flags: {} }, { id: "quash", name: "Quash", pp: 15, flags: {} }, { id: "quickattack", name: "Quick Attack", pp: 20, flags: {} }, { id: "quickguard", name: "Quick Guard", pp: 15, flags: {} }, { id: "quiverdance", name: "Quiver Dance", pp: 20, flags: {} }, { id: "ragefist", name: "Rage Fist", pp: 10, flags: {} }, { id: "ragepowder", name: "Rage Powder", pp: 20, flags: {} }, { id: "ragingbull", name: "Raging Bull", pp: 10, flags: {} }, { id: "ragingfury", name: "Raging Fury", pp: 10, flags: {} }, { id: "raindance", name: "Rain Dance", pp: 5, flags: {} }, { id: "rapidspin", name: "Rapid Spin", pp: 20, flags: {} }, { id: "razorshell", name: "Razor Shell", pp: 10, flags: {} }, { id: "recover", name: "Recover", pp: 5, flags: {} }, { id: "recycle", name: "Recycle", pp: 10, flags: {} }, { id: "reflect", name: "Reflect", pp: 20, flags: {} }, { id: "reflecttype", name: "Reflect Type", pp: 15, flags: {} }, { id: "rest", name: "Rest", pp: 5, flags: {} }, { id: "reversal", name: "Reversal", pp: 15, flags: {} }, { id: "revivalblessing", name: "Revival Blessing", pp: 1, noPPBoosts: true, flags: {} }, { id: "risingvoltage", name: "Rising Voltage", pp: 20, flags: {} }, { id: "roar", name: "Roar", pp: 20, flags: {} }, { id: "rockblast", name: "Rock Blast", pp: 10, flags: {} }, { id: "rockpolish", name: "Rock Polish", pp: 20, flags: {} }, { id: "rockslide", name: "Rock Slide", pp: 10, flags: {} }, { id: "rocktomb", name: "Rock Tomb", pp: 15, flags: {} }, { id: "rockwrecker", name: "Rock Wrecker", pp: 5, flags: {} }, { id: "roleplay", name: "Role Play", pp: 10, flags: {} }, { id: "roost", name: "Roost", pp: 5, flags: {} }, { id: "round", name: "Round", pp: 15, flags: {} }, { id: "sacredsword", name: "Sacred Sword", pp: 15, flags: {} }, { id: "safeguard", name: "Safeguard", pp: 20, flags: {} }, { id: "saltcure", name: "Salt Cure", pp: 15, flags: {} }, { id: "sandstorm", name: "Sandstorm", pp: 5, flags: {} }, { id: "sandtomb", name: "Sand Tomb", pp: 15, flags: {} }, { id: "scald", name: "Scald", pp: 15, flags: {} }, { id: "scaleshot", name: "Scale Shot", pp: 20, flags: {} }, { id: "scaryface", name: "Scary Face", pp: 10, flags: {} }, { id: "scorchingsands", name: "Scorching Sands", pp: 10, flags: {} }, { id: "screech", name: "Screech", pp: 20, flags: {} }, { id: "seedbomb", name: "Seed Bomb", pp: 15, flags: {} }, { id: "seismictoss", name: "Seismic Toss", pp: 20, flags: {} }, { id: "selfdestruct", name: "Self-Destruct", pp: 5, flags: {} }, { id: "shadowball", name: "Shadow Ball", pp: 15, flags: {} }, { id: "shadowclaw", name: "Shadow Claw", pp: 15, flags: {} }, { id: "shadowpunch", name: "Shadow Punch", pp: 20, flags: {} }, { id: "shadowsneak", name: "Shadow Sneak", pp: 20, flags: {} }, { id: "shedtail", name: "Shed Tail", pp: 10, flags: {} }, { id: "sheercold", name: "Sheer Cold", pp: 5, flags: {} }, { id: "shellsidearm", name: "Shell Side Arm", pp: 10, flags: {} }, { id: "shellsmash", name: "Shell Smash", pp: 15, flags: {} }, { id: "shelter", name: "Shelter", pp: 10, flags: {} }, { id: "shiftgear", name: "Shift Gear", pp: 10, flags: {} }, { id: "simplebeam", name: "Simple Beam", pp: 15, flags: {} }, { id: "sing", name: "Sing", pp: 15, flags: {} }, { id: "skillswap", name: "Skill Swap", pp: 10, flags: {} }, { id: "skittersmack", name: "Skitter Smack", pp: 10, flags: {} }, { id: "skyattack", name: "Sky Attack", pp: 5, flags: { charge: 1 } }, { id: "slackoff", name: "Slack Off", pp: 5, flags: {} }, { id: "slash", name: "Slash", pp: 20, flags: {} }, { id: "sleeppowder", name: "Sleep Powder", pp: 15, flags: {} }, { id: "sleeptalk", name: "Sleep Talk", pp: 10, flags: {} }, { id: "sludgebomb", name: "Sludge Bomb", pp: 10, flags: {} }, { id: "sludgewave", name: "Sludge Wave", pp: 10, flags: {} }, { id: "smackdown", name: "Smack Down", pp: 15, flags: {} }, { id: "smartstrike", name: "Smart Strike", pp: 10, flags: {} }, { id: "snaptrap", name: "Snap Trap", pp: 15, flags: {} }, { id: "snarl", name: "Snarl", pp: 15, flags: {} }, { id: "snipeshot", name: "Snipe Shot", pp: 15, flags: {} }, { id: "snore", name: "Snore", pp: 15, flags: {} }, { id: "snowscape", name: "Snowscape", pp: 5, flags: {} }, { id: "soak", name: "Soak", pp: 20, flags: {} }, { id: "softboiled", name: "Soft-Boiled", pp: 5, flags: {} }, { id: "solarbeam", name: "Solar Beam", pp: 10, flags: { charge: 1 } }, { id: "solarblade", name: "Solar Blade", pp: 10, flags: { charge: 1 } }, { id: "sparklingaria", name: "Sparkling Aria", pp: 10, flags: {} }, { id: "speedswap", name: "Speed Swap", pp: 10, flags: {} }, { id: "spicyextract", name: "Spicy Extract", pp: 15, flags: {} }, { id: "spikes", name: "Spikes", pp: 20, flags: {} }, { id: "spikyshield", name: "Spiky Shield", pp: 5, flags: {} }, { id: "spiritbreak", name: "Spirit Break", pp: 15, flags: {} }, { id: "spiritshackle", name: "Spirit Shackle", pp: 10, flags: {} }, { id: "spite", name: "Spite", pp: 10, flags: {} }, { id: "spitup", name: "Spit Up", pp: 10, flags: {} }, { id: "stealthrock", name: "Stealth Rock", pp: 20, flags: {} }, { id: "steelbeam", name: "Steel Beam", pp: 5, flags: {} }, { id: "steelroller", name: "Steel Roller", pp: 5, flags: {} }, { id: "steelwing", name: "Steel Wing", pp: 20, flags: {} }, { id: "stickyweb", name: "Sticky Web", pp: 20, flags: {} }, { id: "stockpile", name: "Stockpile", pp: 20, flags: {} }, { id: "stompingtantrum", name: "Stomping Tantrum", pp: 10, flags: {} }, { id: "stoneaxe", name: "Stone Axe", pp: 15, flags: {} }, { id: "stoneedge", name: "Stone Edge", pp: 5, flags: {} }, { id: "storedpower", name: "Stored Power", pp: 10, flags: {} }, { id: "stormthrow", name: "Storm Throw", pp: 10, flags: {} }, { id: "strengthsap", name: "Strength Sap", pp: 5, flags: {} }, { id: "stringshot", name: "String Shot", pp: 20, flags: {} }, { id: "struggle", name: "Struggle", pp: 1, noPPBoosts: true, flags: {} }, { id: "strugglebug", name: "Struggle Bug", pp: 20, flags: {} }, { id: "stuffcheeks", name: "Stuff Cheeks", pp: 10, flags: {} }, { id: "stunspore", name: "Stun Spore", pp: 20, flags: {} }, { id: "substitute", name: "Substitute", pp: 10, flags: {} }, { id: "suckerpunch", name: "Sucker Punch", pp: 5, flags: {} }, { id: "sunnyday", name: "Sunny Day", pp: 5, flags: {} }, { id: "supercellslam", name: "Supercell Slam", pp: 15, flags: {} }, { id: "superfang", name: "Super Fang", pp: 10, flags: {} }, { id: "superpower", name: "Superpower", pp: 5, flags: {} }, { id: "surf", name: "Surf", pp: 15, flags: {} }, { id: "swagger", name: "Swagger", pp: 15, flags: {} }, { id: "swallow", name: "Swallow", pp: 10, flags: {} }, { id: "sweetkiss", name: "Sweet Kiss", pp: 10, flags: {} }, { id: "sweetscent", name: "Sweet Scent", pp: 20, flags: {} }, { id: "switcheroo", name: "Switcheroo", pp: 10, flags: {} }, { id: "swordsdance", name: "Swords Dance", pp: 20, flags: {} }, { id: "synthesis", name: "Synthesis", pp: 5, flags: {} }, { id: "syrupbomb", name: "Syrup Bomb", pp: 10, flags: {} }, { id: "tailslap", name: "Tail Slap", pp: 10, flags: {} }, { id: "tailwind", name: "Tailwind", pp: 15, flags: {} }, { id: "taunt", name: "Taunt", pp: 20, flags: {} }, { id: "tearfullook", name: "Tearful Look", pp: 20, flags: {} }, { id: "teatime", name: "Teatime", pp: 10, flags: {} }, { id: "teeterdance", name: "Teeter Dance", pp: 20, flags: {} }, { id: "temperflare", name: "Temper Flare", pp: 10, flags: {} }, { id: "terrainpulse", name: "Terrain Pulse", pp: 10, flags: {} }, { id: "thief", name: "Thief", pp: 20, flags: {} }, { id: "thrash", name: "Thrash", pp: 10, flags: {} }, { id: "throatchop", name: "Throat Chop", pp: 15, flags: {} }, { id: "thunder", name: "Thunder", pp: 10, flags: {} }, { id: "thunderbolt", name: "Thunderbolt", pp: 15, flags: {} }, { id: "thundercage", name: "Thunder Cage", pp: 15, flags: {} }, { id: "thunderfang", name: "Thunder Fang", pp: 15, flags: {} }, { id: "thunderpunch", name: "Thunder Punch", pp: 15, flags: {} }, { id: "thunderwave", name: "Thunder Wave", pp: 20, flags: {} }, { id: "tickle", name: "Tickle", pp: 20, flags: {} }, { id: "tidyup", name: "Tidy Up", pp: 10, flags: {} }, { id: "topsyturvy", name: "Topsy-Turvy", pp: 20, flags: {} }, { id: "torchsong", name: "Torch Song", pp: 10, flags: {} }, { id: "torment", name: "Torment", pp: 15, flags: {} }, { id: "toxic", name: "Toxic", pp: 10, flags: {} }, { id: "toxicspikes", name: "Toxic Spikes", pp: 20, flags: {} }, { id: "toxicthread", name: "Toxic Thread", pp: 20, flags: {} }, { id: "trailblaze", name: "Trailblaze", pp: 20, flags: {} }, { id: "transform", name: "Transform", pp: 10, flags: {} }, { id: "triattack", name: "Tri Attack", pp: 10, flags: {} }, { id: "trick", name: "Trick", pp: 10, flags: {} }, { id: "trickortreat", name: "Trick-or-Treat", pp: 20, flags: {} }, { id: "trickroom", name: "Trick Room", pp: 5, flags: {} }, { id: "triplearrows", name: "Triple Arrows", pp: 10, flags: {} }, { id: "tripleaxel", name: "Triple Axel", pp: 10, flags: {} }, { id: "tropkick", name: "Trop Kick", pp: 15, flags: {} }, { id: "twinbeam", name: "Twin Beam", pp: 10, flags: {} }, { id: "upperhand", name: "Upper Hand", pp: 15, flags: {} }, { id: "uproar", name: "Uproar", pp: 10, flags: {} }, { id: "uturn", name: "U-turn", pp: 20, flags: {} }, { id: "vacuumwave", name: "Vacuum Wave", pp: 20, flags: {} }, { id: "venoshock", name: "Venoshock", pp: 10, flags: {} }, { id: "voltswitch", name: "Volt Switch", pp: 20, flags: {} }, { id: "volttackle", name: "Volt Tackle", pp: 15, flags: {} }, { id: "waterfall", name: "Waterfall", pp: 15, flags: {} }, { id: "waterpulse", name: "Water Pulse", pp: 20, flags: {} }, { id: "watershuriken", name: "Water Shuriken", pp: 20, flags: {} }, { id: "waterspout", name: "Water Spout", pp: 5, flags: {} }, { id: "wavecrash", name: "Wave Crash", pp: 10, flags: {} }, { id: "weatherball", name: "Weather Ball", pp: 10, flags: {} }, { id: "whirlpool", name: "Whirlpool", pp: 15, flags: {} }, { id: "whirlwind", name: "Whirlwind", pp: 20, flags: {} }, { id: "wideguard", name: "Wide Guard", pp: 10, flags: {} }, { id: "wildcharge", name: "Wild Charge", pp: 15, flags: {} }, { id: "willowisp", name: "Will-O-Wisp", pp: 15, flags: {} }, { id: "wish", name: "Wish", pp: 5, flags: {} }, { id: "wonderroom", name: "Wonder Room", pp: 10, flags: {} }, { id: "woodhammer", name: "Wood Hammer", pp: 15, flags: {} }, { id: "worryseed", name: "Worry Seed", pp: 10, flags: {} }, { id: "wrap", name: "Wrap", pp: 20, flags: {} }, { id: "xscissor", name: "X-Scissor", pp: 15, flags: {} }, { id: "yawn", name: "Yawn", pp: 10, flags: {} }, { id: "zapcannon", name: "Zap Cannon", pp: 5, flags: {} }, { id: "zenheadbutt", name: "Zen Headbutt", pp: 15, flags: {} }, { id: "zingzap", name: "Zing Zap", pp: 10, flags: {} }], items: [{ id: "abomasite", name: "Abomasite" }, { id: "absolite", name: "Absolite" }, { id: "absolitez", name: "Absolite Z" }, { id: "aerodactylite", name: "Aerodactylite" }, { id: "aggronite", name: "Aggronite" }, { id: "alakazite", name: "Alakazite" }, { id: "altarianite", name: "Altarianite" }, { id: "ampharosite", name: "Ampharosite" }, { id: "audinite", name: "Audinite" }, { id: "banettite", name: "Banettite" }, { id: "barbaracite", name: "Barbaracite" }, { id: "baxcalibrite", name: "Baxcalibrite" }, { id: "beedrillite", name: "Beedrillite" }, { id: "blastoisinite", name: "Blastoisinite" }, { id: "blazikenite", name: "Blazikenite" }, { id: "cameruptite", name: "Cameruptite" }, { id: "chandelurite", name: "Chandelurite" }, { id: "charizarditex", name: "Charizardite X" }, { id: "charizarditey", name: "Charizardite Y" }, { id: "chesnaughtite", name: "Chesnaughtite" }, { id: "chimechite", name: "Chimechite" }, { id: "clefablite", name: "Clefablite" }, { id: "crabominite", name: "Crabominite" }, { id: "delphoxite", name: "Delphoxite" }, { id: "dragalgite", name: "Dragalgite" }, { id: "dragoninite", name: "Dragoninite" }, { id: "drampanite", name: "Drampanite" }, { id: "eelektrossite", name: "Eelektrossite" }, { id: "ejectbutton", name: "Eject Button" }, { id: "emboarite", name: "Emboarite" }, { id: "excadrite", name: "Excadrite" }, { id: "falinksite", name: "Falinksite" }, { id: "feraligite", name: "Feraligite" }, { id: "floettite", name: "Floettite" }, { id: "froslassite", name: "Froslassite" }, { id: "galladite", name: "Galladite" }, { id: "garchompite", name: "Garchompite" }, { id: "garchompitez", name: "Garchompite Z" }, { id: "gardevoirite", name: "Gardevoirite" }, { id: "gengarite", name: "Gengarite" }, { id: "glalitite", name: "Glalitite" }, { id: "glimmoranite", name: "Glimmoranite" }, { id: "golisopite", name: "Golisopite" }, { id: "golurkite", name: "Golurkite" }, { id: "greninjite", name: "Greninjite" }, { id: "gyaradosite", name: "Gyaradosite" }, { id: "hawluchanite", name: "Hawluchanite" }, { id: "heatranite", name: "Heatranite" }, { id: "heracronite", name: "Heracronite" }, { id: "houndoominite", name: "Houndoominite" }, { id: "kangaskhanite", name: "Kangaskhanite" }, { id: "latiasite", name: "Latiasite" }, { id: "latiosite", name: "Latiosite" }, { id: "leek", name: "Leek" }, { id: "lopunnite", name: "Lopunnite" }, { id: "lucarionite", name: "Lucarionite" }, { id: "lucarionitez", name: "Lucarionite Z" }, { id: "malamarite", name: "Malamarite" }, { id: "manectite", name: "Manectite" }, { id: "mawilite", name: "Mawilite" }, { id: "medichamite", name: "Medichamite" }, { id: "meganiumite", name: "Meganiumite" }, { id: "meowsticite", name: "Meowsticite" }, { id: "metagrossite", name: "Metagrossite" }, { id: "pidgeotite", name: "Pidgeotite" }, { id: "pinsirite", name: "Pinsirite" }, { id: "pyroarite", name: "Pyroarite" }, { id: "raichunitex", name: "Raichunite X" }, { id: "raichunitey", name: "Raichunite Y" }, { id: "sablenite", name: "Sablenite" }, { id: "salamencite", name: "Salamencite" }, { id: "sceptilite", name: "Sceptilite" }, { id: "scizorite", name: "Scizorite" }, { id: "scolipite", name: "Scolipite" }, { id: "scovillainite", name: "Scovillainite" }, { id: "scraftinite", name: "Scraftinite" }, { id: "sharpedonite", name: "Sharpedonite" }, { id: "skarmorite", name: "Skarmorite" }, { id: "slowbronite", name: "Slowbronite" }, { id: "spelltag", name: "Spell Tag" }, { id: "staraptite", name: "Staraptite" }, { id: "starminite", name: "Starminite" }, { id: "steelixite", name: "Steelixite" }, { id: "swampertite", name: "Swampertite" }, { id: "tatsugirinite", name: "Tatsugirinite" }, { id: "tyranitarite", name: "Tyranitarite" }, { id: "venusaurite", name: "Venusaurite" }, { id: "victreebelite", name: "Victreebelite" }, { id: "adrenalineorb", name: "Adrenaline Orb" }, { id: "airballoon", name: "Air Balloon" }, { id: "aspearberry", name: "Aspear Berry" }, { id: "assaultvest", name: "Assault Vest" }, { id: "babiriberry", name: "Babiri Berry" }, { id: "bigroot", name: "Big Root" }, { id: "bindingband", name: "Binding Band" }, { id: "blackbelt", name: "Black Belt" }, { id: "blackglasses", name: "Black Glasses" }, { id: "brightpowder", name: "Bright Powder" }, { id: "charcoal", name: "Charcoal" }, { id: "chartiberry", name: "Charti Berry" }, { id: "cheriberry", name: "Cheri Berry" }, { id: "chestoberry", name: "Chesto Berry" }, { id: "chilanberry", name: "Chilan Berry" }, { id: "choiceband", name: "Choice Band" }, { id: "choicescarf", name: "Choice Scarf" }, { id: "choicespecs", name: "Choice Specs" }, { id: "chopleberry", name: "Chople Berry" }, { id: "cobaberry", name: "Coba Berry" }, { id: "colburberry", name: "Colbur Berry" }, { id: "damprock", name: "Damp Rock" }, { id: "dragonfang", name: "Dragon Fang" }, { id: "electricseed", name: "Electric Seed" }, { id: "expertbelt", name: "Expert Belt" }, { id: "fairyfeather", name: "Fairy Feather" }, { id: "flameorb", name: "Flame Orb" }, { id: "focusband", name: "Focus Band" }, { id: "focussash", name: "Focus Sash" }, { id: "grassyseed", name: "Grassy Seed" }, { id: "habanberry", name: "Haban Berry" }, { id: "hardstone", name: "Hard Stone" }, { id: "heatrock", name: "Heat Rock" }, { id: "icyrock", name: "Icy Rock" }, { id: "ironball", name: "Iron Ball" }, { id: "kasibberry", name: "Kasib Berry" }, { id: "kebiaberry", name: "Kebia Berry" }, { id: "kingsrock", name: "King's Rock" }, { id: "leftovers", name: "Leftovers" }, { id: "leppaberry", name: "Leppa Berry" }, { id: "lifeorb", name: "Life Orb" }, { id: "lightball", name: "Light Ball" }, { id: "lightclay", name: "Light Clay" }, { id: "lumberry", name: "Lum Berry" }, { id: "magnet", name: "Magnet" }, { id: "mentalherb", name: "Mental Herb" }, { id: "metalcoat", name: "Metal Coat" }, { id: "metronome", name: "Metronome" }, { id: "miracleseed", name: "Miracle Seed" }, { id: "mirrorherb", name: "Mirror Herb" }, { id: "mistyseed", name: "Misty Seed" }, { id: "muscleband", name: "Muscle Band" }, { id: "mysticwater", name: "Mystic Water" }, { id: "nevermeltice", name: "Never-Melt Ice" }, { id: "normalgem", name: "Normal Gem" }, { id: "occaberry", name: "Occa Berry" }, { id: "oranberry", name: "Oran Berry" }, { id: "passhoberry", name: "Passho Berry" }, { id: "payapaberry", name: "Payapa Berry" }, { id: "pechaberry", name: "Pecha Berry" }, { id: "persimberry", name: "Persim Berry" }, { id: "poisonbarb", name: "Poison Barb" }, { id: "psychicseed", name: "Psychic Seed" }, { id: "quickclaw", name: "Quick Claw" }, { id: "rawstberry", name: "Rawst Berry" }, { id: "redcard", name: "Red Card" }, { id: "rindoberry", name: "Rindo Berry" }, { id: "rockyhelmet", name: "Rocky Helmet" }, { id: "roseliberry", name: "Roseli Berry" }, { id: "scopelens", name: "Scope Lens" }, { id: "sharpbeak", name: "Sharp Beak" }, { id: "shedshell", name: "Shed Shell" }, { id: "shellbell", name: "Shell Bell" }, { id: "shucaberry", name: "Shuca Berry" }, { id: "silkscarf", name: "Silk Scarf" }, { id: "silverpowder", name: "Silver Powder" }, { id: "sitrusberry", name: "Sitrus Berry" }, { id: "smoothrock", name: "Smooth Rock" }, { id: "softsand", name: "Soft Sand" }, { id: "tangaberry", name: "Tanga Berry" }, { id: "terrainextender", name: "Terrain Extender" }, { id: "toxicorb", name: "Toxic Orb" }, { id: "twistedspoon", name: "Twisted Spoon" }, { id: "wacanberry", name: "Wacan Berry" }, { id: "weaknesspolicy", name: "Weakness Policy" }, { id: "whiteherb", name: "White Herb" }, { id: "widelens", name: "Wide Lens" }, { id: "wiseglasses", name: "Wise Glasses" }, { id: "yacheberry", name: "Yache Berry" }, { id: "zoomlens", name: "Zoom Lens" }], abilities: [{ id: "adaptability", name: "Adaptability" }, { id: "aerilate", name: "Aerilate" }, { id: "aftermath", name: "Aftermath" }, { id: "analytic", name: "Analytic" }, { id: "angerpoint", name: "Anger Point" }, { id: "anticipation", name: "Anticipation" }, { id: "armortail", name: "Armor Tail" }, { id: "aromaveil", name: "Aroma Veil" }, { id: "auraguard", name: "Aura Guard" }, { id: "battlearmor", name: "Battle Armor" }, { id: "battlebond", name: "Battle Bond" }, { id: "berserk", name: "Berserk" }, { id: "bigpecks", name: "Big Pecks" }, { id: "blaze", name: "Blaze" }, { id: "bulletproof", name: "Bulletproof" }, { id: "cheekpouch", name: "Cheek Pouch" }, { id: "chlorophyll", name: "Chlorophyll" }, { id: "clearbody", name: "Clear Body" }, { id: "cloudnine", name: "Cloud Nine" }, { id: "colorchange", name: "Color Change" }, { id: "commander", name: "Commander" }, { id: "competitive", name: "Competitive" }, { id: "compoundeyes", name: "Compound Eyes" }, { id: "contrary", name: "Contrary" }, { id: "corrosion", name: "Corrosion" }, { id: "costar", name: "Costar" }, { id: "cudchew", name: "Cud Chew" }, { id: "curiousmedicine", name: "Curious Medicine" }, { id: "cursedbody", name: "Cursed Body" }, { id: "cutecharm", name: "Cute Charm" }, { id: "damp", name: "Damp" }, { id: "defiant", name: "Defiant" }, { id: "disguise", name: "Disguise" }, { id: "download", name: "Download" }, { id: "dragonize", name: "Dragonize" }, { id: "dragonsmaw", name: "Dragon's Maw" }, { id: "drizzle", name: "Drizzle" }, { id: "drought", name: "Drought" }, { id: "dryskin", name: "Dry Skin" }, { id: "earlybird", name: "Early Bird" }, { id: "eartheater", name: "Earth Eater" }, { id: "eelevate", name: "Eelevate" }, { id: "effectspore", name: "Effect Spore" }, { id: "electricsurge", name: "Electric Surge" }, { id: "electromorphosis", name: "Electromorphosis" }, { id: "emergencyexit", name: "Emergency Exit" }, { id: "fairyaura", name: "Fairy Aura" }, { id: "filter", name: "Filter" }, { id: "firemane", name: "Fire Mane" }, { id: "flamebody", name: "Flame Body" }, { id: "flashfire", name: "Flash Fire" }, { id: "flowerveil", name: "Flower Veil" }, { id: "fluffy", name: "Fluffy" }, { id: "forecast", name: "Forecast" }, { id: "forewarn", name: "Forewarn" }, { id: "friendguard", name: "Friend Guard" }, { id: "frisk", name: "Frisk" }, { id: "furcoat", name: "Fur Coat" }, { id: "galewings", name: "Gale Wings" }, { id: "gluttony", name: "Gluttony" }, { id: "goodasgold", name: "Good as Gold" }, { id: "gooey", name: "Gooey" }, { id: "grasspelt", name: "Grass Pelt" }, { id: "grassysurge", name: "Grassy Surge" }, { id: "guarddog", name: "Guard Dog" }, { id: "guts", name: "Guts" }, { id: "harvest", name: "Harvest" }, { id: "healer", name: "Healer" }, { id: "heatproof", name: "Heatproof" }, { id: "heavymetal", name: "Heavy Metal" }, { id: "hospitality", name: "Hospitality" }, { id: "hugepower", name: "Huge Power" }, { id: "hungerswitch", name: "Hunger Switch" }, { id: "hustle", name: "Hustle" }, { id: "hydration", name: "Hydration" }, { id: "hypercutter", name: "Hyper Cutter" }, { id: "icebody", name: "Ice Body" }, { id: "illuminate", name: "Illuminate" }, { id: "illusion", name: "Illusion" }, { id: "immunity", name: "Immunity" }, { id: "imposter", name: "Imposter" }, { id: "infiltrator", name: "Infiltrator" }, { id: "innardsout", name: "Innards Out" }, { id: "innerfocus", name: "Inner Focus" }, { id: "insomnia", name: "Insomnia" }, { id: "intimidate", name: "Intimidate" }, { id: "ironfist", name: "Iron Fist" }, { id: "justified", name: "Justified" }, { id: "keeneye", name: "Keen Eye" }, { id: "klutz", name: "Klutz" }, { id: "leafguard", name: "Leaf Guard" }, { id: "levitate", name: "Levitate" }, { id: "libero", name: "Libero" }, { id: "lightmetal", name: "Light Metal" }, { id: "lightningrod", name: "Lightning Rod" }, { id: "limber", name: "Limber" }, { id: "liquidooze", name: "Liquid Ooze" }, { id: "liquidvoice", name: "Liquid Voice" }, { id: "longreach", name: "Long Reach" }, { id: "magicbounce", name: "Magic Bounce" }, { id: "magicguard", name: "Magic Guard" }, { id: "magician", name: "Magician" }, { id: "magmaarmor", name: "Magma Armor" }, { id: "marvelscale", name: "Marvel Scale" }, { id: "megalauncher", name: "Mega Launcher" }, { id: "megasol", name: "Mega Sol" }, { id: "merciless", name: "Merciless" }, { id: "mimicry", name: "Mimicry" }, { id: "minus", name: "Minus" }, { id: "mirrorarmor", name: "Mirror Armor" }, { id: "moldbreaker", name: "Mold Breaker" }, { id: "moody", name: "Moody" }, { id: "motordrive", name: "Motor Drive" }, { id: "moxie", name: "Moxie" }, { id: "multiscale", name: "Multiscale" }, { id: "mummy", name: "Mummy" }, { id: "naturalcure", name: "Natural Cure" }, { id: "noguard", name: "No Guard" }, { id: "oblivious", name: "Oblivious" }, { id: "opportunist", name: "Opportunist" }, { id: "overcoat", name: "Overcoat" }, { id: "overgrow", name: "Overgrow" }, { id: "owntempo", name: "Own Tempo" }, { id: "parentalbond", name: "Parental Bond" }, { id: "pickpocket", name: "Pickpocket" }, { id: "pickup", name: "Pickup" }, { id: "piercingdrill", name: "Piercing Drill" }, { id: "pixilate", name: "Pixilate" }, { id: "plus", name: "Plus" }, { id: "poisonheal", name: "Poison Heal" }, { id: "poisonpoint", name: "Poison Point" }, { id: "poisontouch", name: "Poison Touch" }, { id: "prankster", name: "Prankster" }, { id: "pressure", name: "Pressure" }, { id: "protean", name: "Protean" }, { id: "psychicsurge", name: "Psychic Surge" }, { id: "punkrock", name: "Punk Rock" }, { id: "purepower", name: "Pure Power" }, { id: "purifyingsalt", name: "Purifying Salt" }, { id: "queenlymajesty", name: "Queenly Majesty" }, { id: "quickdraw", name: "Quick Draw" }, { id: "quickfeet", name: "Quick Feet" }, { id: "raindish", name: "Rain Dish" }, { id: "rattled", name: "Rattled" }, { id: "receiver", name: "Receiver" }, { id: "reckless", name: "Reckless" }, { id: "refrigerate", name: "Refrigerate" }, { id: "regenerator", name: "Regenerator" }, { id: "ripen", name: "Ripen" }, { id: "rivalry", name: "Rivalry" }, { id: "rockhead", name: "Rock Head" }, { id: "roughskin", name: "Rough Skin" }, { id: "runaway", name: "Run Away" }, { id: "sandforce", name: "Sand Force" }, { id: "sandrush", name: "Sand Rush" }, { id: "sandspit", name: "Sand Spit" }, { id: "sandstream", name: "Sand Stream" }, { id: "sandveil", name: "Sand Veil" }, { id: "sapsipper", name: "Sap Sipper" }, { id: "scrappy", name: "Scrappy" }, { id: "screencleaner", name: "Screen Cleaner" }, { id: "seedsower", name: "Seed Sower" }, { id: "shadowtag", name: "Shadow Tag" }, { id: "sharpness", name: "Sharpness" }, { id: "shedskin", name: "Shed Skin" }, { id: "sheerforce", name: "Sheer Force" }, { id: "shellarmor", name: "Shell Armor" }, { id: "shielddust", name: "Shield Dust" }, { id: "skilllink", name: "Skill Link" }, { id: "slowstart", name: "Slow Start" }, { id: "slushrush", name: "Slush Rush" }, { id: "sniper", name: "Sniper" }, { id: "snowcloak", name: "Snow Cloak" }, { id: "snowwarning", name: "Snow Warning" }, { id: "solarpower", name: "Solar Power" }, { id: "solidrock", name: "Solid Rock" }, { id: "soundproof", name: "Soundproof" }, { id: "specialorder", name: "Special Order" }, { id: "speedboost", name: "Speed Boost" }, { id: "spicyspray", name: "Spicy Spray" }, { id: "stakeout", name: "Stakeout" }, { id: "stall", name: "Stall" }, { id: "stalwart", name: "Stalwart" }, { id: "stamina", name: "Stamina" }, { id: "stancechange", name: "Stance Change" }, { id: "static", name: "Static" }, { id: "steadfast", name: "Steadfast" }, { id: "steelyspirit", name: "Steely Spirit" }, { id: "stench", name: "Stench" }, { id: "stickyhold", name: "Sticky Hold" }, { id: "stormdrain", name: "Storm Drain" }, { id: "strongjaw", name: "Strong Jaw" }, { id: "sturdy", name: "Sturdy" }, { id: "suctioncups", name: "Suction Cups" }, { id: "superluck", name: "Super Luck" }, { id: "supersweetsyrup", name: "Supersweet Syrup" }, { id: "supremeoverlord", name: "Supreme Overlord" }, { id: "surgesurfer", name: "Surge Surfer" }, { id: "swarm", name: "Swarm" }, { id: "sweetveil", name: "Sweet Veil" }, { id: "swiftswim", name: "Swift Swim" }, { id: "symbiosis", name: "Symbiosis" }, { id: "synchronize", name: "Synchronize" }, { id: "tangledfeet", name: "Tangled Feet" }, { id: "technician", name: "Technician" }, { id: "telepathy", name: "Telepathy" }, { id: "thermalexchange", name: "Thermal Exchange" }, { id: "thickfat", name: "Thick Fat" }, { id: "torrent", name: "Torrent" }, { id: "toughclaws", name: "Tough Claws" }, { id: "toxicboost", name: "Toxic Boost" }, { id: "toxicdebris", name: "Toxic Debris" }, { id: "trace", name: "Trace" }, { id: "transistor", name: "Transistor" }, { id: "unaware", name: "Unaware" }, { id: "unburden", name: "Unburden" }, { id: "unnerve", name: "Unnerve" }, { id: "unseenfist", name: "Unseen Fist" }, { id: "vitalspirit", name: "Vital Spirit" }, { id: "voltabsorb", name: "Volt Absorb" }, { id: "wanderingspirit", name: "Wandering Spirit" }, { id: "waterabsorb", name: "Water Absorb" }, { id: "waterbubble", name: "Water Bubble" }, { id: "watercompaction", name: "Water Compaction" }, { id: "waterveil", name: "Water Veil" }, { id: "weakarmor", name: "Weak Armor" }, { id: "whitesmoke", name: "White Smoke" }, { id: "zerotohero", name: "Zero to Hero" }, { id: "simple", name: "Simple" }], natures: [{ name: "Adamant" }, { name: "Bashful" }, { name: "Bold" }, { name: "Brave" }, { name: "Calm" }, { name: "Careful" }, { name: "Docile" }, { name: "Gentle" }, { name: "Hardy" }, { name: "Hasty" }, { name: "Impish" }, { name: "Jolly" }, { name: "Lax" }, { name: "Lonely" }, { name: "Mild" }, { name: "Modest" }, { name: "Naive" }, { name: "Naughty" }, { name: "Quiet" }, { name: "Quirky" }, { name: "Rash" }, { name: "Relaxed" }, { name: "Sassy" }, { name: "Serious" }, { name: "Timid" }] };
    }
  });

  // web/src/sd_shim.js
  var require_sd_shim = __commonJS({
    "web/src/sd_shim.js"(exports, module) {
      "use strict";
      var D = require_dex_slim();
      var toID = (t) => (typeof t === "string" ? t : t && (t.id || t.name) ? t.id || t.name : "").toLowerCase().replace(/[^a-z0-9]+/g, "");
      function table(list) {
        const m = new Map(list.map((x) => [toID(x.id || x.name), x]));
        return { get(name) {
          const x = m.get(toID(name));
          return x ? { exists: true, ...x, flags: x.flags || {} } : { exists: false, name: String(name || ""), flags: {} };
        } };
      }
      var species = table(D.species);
      var moves = table(D.moves);
      var items = table(D.items);
      var abilities = table(D.abilities);
      var natures = table(D.natures);
      function unpackName(name, t) {
        if (!name) return "";
        if (t) {
          const o = t.get(name);
          if (o.exists) return o.name;
        }
        return name.replace(/([0-9]+)/g, " $1 ").replace(/([A-Z])/g, " $1").replace(/[ ][ ]/g, " ").trim();
      }
      function unpack(buf) {
        if (!buf || typeof buf !== "string") return null;
        const team = [];
        let i = 0, j = 0;
        const next = () => {
          j = buf.indexOf("|", i);
          if (j < 0) return null;
          const s = buf.substring(i, j);
          i = j + 1;
          return s;
        };
        for (let count = 0; count < 24; count++) {
          const set = {};
          team.push(set);
          let f;
          if ((f = next()) === null) return null;
          set.name = f;
          if ((f = next()) === null) return null;
          set.species = unpackName(f, species) || set.name;
          if ((f = next()) === null) return null;
          set.item = unpackName(f, items);
          if ((f = next()) === null) return null;
          if (["", "0", "1", "H", "S"].includes(f)) {
            const ab = species.get(set.species).abilities || [];
            const list = Array.isArray(ab) ? ab : Object.values(ab);
            set.ability = f === "" ? "" : (f === "0" ? list[0] : f === "1" ? list[1] || list[0] : list[list.length - 1]) || "";
          } else {
            set.ability = unpackName(f, abilities);
          }
          if ((f = next()) === null) return null;
          set.moves = f.split(",", 24).map((n) => unpackName(n, moves));
          if ((f = next()) === null) return null;
          set.nature = unpackName(f, natures);
          if ((f = next()) === null) return null;
          if (f) {
            const e = f.split(",", 6).map((x) => Number(x) || 0);
            set.evs = { hp: e[0], atk: e[1], def: e[2], spa: e[3], spd: e[4], spe: e[5] };
          }
          if ((f = next()) === null) return null;
          if (f) set.gender = f;
          if ((f = next()) === null) return null;
          if (f) {
            const v = f.split(",", 6).map((x) => x === "" ? 31 : Number(x) || 0);
            set.ivs = { hp: v[0], atk: v[1], def: v[2], spa: v[3], spd: v[4], spe: v[5] };
          }
          if ((f = next()) === null) return null;
          if (f) set.shiny = true;
          if ((f = next()) === null) return null;
          if (f) set.level = parseInt(f);
          j = buf.indexOf("]", i);
          if (j < 0) break;
          i = j + 1;
        }
        return team;
      }
      var STAT = { hp: "hp", atk: "atk", def: "def", spa: "spa", spd: "spd", spe: "spe" };
      function importTeam(text) {
        const team = [];
        let set = null;
        for (let line of String(text || "").split("\n")) {
          line = line.trim();
          if (!line) {
            set = null;
            continue;
          }
          if (line.startsWith("===")) {
            set = null;
            continue;
          }
          if (!set) {
            set = { name: "", species: "", item: "", ability: "", moves: [], nature: "", evs: {}, level: 50 };
            team.push(set);
            let [head, item] = line.split(" @ ");
            if (item) set.item = item.trim();
            head = head.replace(/ \((M|F)\)$/, (m2) => {
              set.gender = m2.slice(2, 3);
              return "";
            }).trim();
            const m = /^(.*) \(([^()]+)\)$/.exec(head);
            if (m && species.get(m[2]).exists) {
              set.name = m[1].trim();
              set.species = m[2].trim();
            } else set.species = head;
            if (!set.name) set.name = set.species;
            continue;
          }
          if (line.startsWith("Ability:")) set.ability = line.slice(8).trim();
          else if (line.startsWith("Level:")) set.level = +line.slice(6).trim() || 50;
          else if (line.startsWith("EVs:")) {
            for (const part of line.slice(4).split("/")) {
              const [n, k] = part.trim().split(/\s+/);
              const key = STAT[toID(k)];
              if (key) set.evs[key] = +n || 0;
            }
          } else if (/ Nature$/.test(line)) set.nature = line.replace(/ Nature$/, "").trim();
          else if (line.startsWith("- ")) set.moves.push(line.slice(2).split(" / ")[0].trim());
        }
        return team.filter((s) => s.species);
      }
      module.exports = {
        FORMAT: "gen9championsvgc2026regmd",
        toID,
        dex: { species, moves, items, abilities, natures },
        Teams: { unpack, import: importTeam },
        Dex: null
      };
    }
  });

  // harness/tracker.js
  var require_tracker = __commonJS({
    "harness/tracker.js"(exports, module) {
      "use strict";
      var { toID, dex } = require_sd_shim();
      var STALL_MOVES = /* @__PURE__ */ new Set([
        "protect",
        "detect",
        "spikyshield",
        "kingsshield",
        "banefulbunker",
        "silktrap",
        "burningbulwark",
        "obstruct",
        "maxguard",
        "endure"
      ]);
      var STALL_COUNTERS = /* @__PURE__ */ new Set([...STALL_MOVES, "quickguard", "wideguard"]);
      var CHOICE_ITEMS = /* @__PURE__ */ new Set(["choicescarf", "choiceband", "choicespecs"]);
      var WEATHER_IDS = {
        sunnyday: "sunnyday",
        raindance: "raindance",
        sandstorm: "sandstorm",
        snowscape: "snowscape",
        snow: "snowscape",
        hail: "hail",
        desolateland: "desolateland",
        primordialsea: "primordialsea",
        deltastream: "deltastream"
      };
      var WEATHER_ROCK = {
        sunnyday: "heatrock",
        raindance: "damprock",
        sandstorm: "smoothrock",
        snowscape: "icyrock",
        hail: "icyrock"
      };
      var LONG_SCREENS = /* @__PURE__ */ new Set(["reflect", "lightscreen", "auroraveil"]);
      var SIDE_DURATION = {
        tailwind: 4,
        reflect: 5,
        lightscreen: 5,
        auroraveil: 5,
        safeguard: 5,
        mist: 5,
        luckychant: 5,
        quickguard: 0,
        wideguard: 0,
        craftyshield: 0,
        matblock: 0
      };
      var FIELD_DURATION = { trickroom: 5, gravity: 5, magicroom: 5, wonderroom: 5, mudsport: 5, watersport: 5 };
      var VOLATILE_DURATION = {
        taunt: 3,
        encore: 3,
        yawn: 2,
        healblock: 5,
        throatchop: 2,
        magnetrise: 5,
        telekinesis: 3,
        embargo: 5,
        laserfocus: 2,
        charge: 2,
        partiallytrapped: 5,
        slowstart: 5,
        tarshot: 0,
        disable: 4,
        torment: 0
      };
      var RAMPAGE_MOVES = /* @__PURE__ */ new Set(["outrage", "petaldance", "ragingfury", "thrash"]);
      var SINGLE_TURN = /* @__PURE__ */ new Set([
        "protect",
        "detect",
        "spikyshield",
        "kingsshield",
        "banefulbunker",
        "silktrap",
        "burningbulwark",
        "obstruct",
        "maxguard",
        "endure",
        "helpinghand",
        "followme",
        "ragepowder",
        "spotlight",
        "roost",
        "focuspunch",
        "beakblast",
        "shelltrap",
        "magiccoat",
        "snatch",
        "quickguard",
        "wideguard",
        "craftyshield",
        "matblock",
        "flinch",
        "electrify",
        "powder",
        "instruct",
        "shelltrapcharge"
      ]);
      var BINDING_MOVES = /* @__PURE__ */ new Set([
        "bind",
        "clamp",
        "firespin",
        "infestation",
        "magmastorm",
        "sandtomb",
        "snaptrap",
        "thundercage",
        "whirlpool",
        "wrap"
      ]);
      var BATON_PASSED = [
        "substitute",
        "confusion",
        "leechseed",
        "perishsong",
        "focusenergy",
        "magnetrise",
        "aquaring",
        "ingrain",
        "curse",
        "embargo",
        "gastroacid",
        "healblock",
        "laserfocus",
        "lockon",
        "powertrick",
        "telekinesis",
        "powershift",
        "partiallytrapped"
      ];
      function parseIdent(s) {
        if (!s) return null;
        const m = /^(p[1-4])([a-d]?)(?:: ?(.*))?$/.exec(s.trim());
        if (!m) return null;
        return { side: m[1], slot: m[2] ? m[2].charCodeAt(0) - 97 : null, name: m[3] !== void 0 ? m[3] : null };
      }
      function parseDetails(d) {
        const parts = d.split(", ");
        const out = { species: parts[0], level: 100, gender: "", shiny: false };
        for (const p of parts.slice(1)) {
          if (/^L\d+$/.test(p)) out.level = +p.slice(1);
          else if (p === "M" || p === "F") out.gender = p;
          else if (p === "shiny") out.shiny = true;
        }
        return out;
      }
      function parseHP(s) {
        if (!s) return null;
        const [hpPart, status] = s.trim().split(" ");
        if (hpPart === "0" || status === "fnt") return { hp: 0, maxhp: null, status: "", fainted: true };
        const m = /^(\d+)(?:\/(\d+))?([a-z]?)$/.exec(hpPart);
        if (!m) return null;
        return { hp: +m[1], maxhp: m[2] ? +m[2] : 100, status: status || "", fainted: false, tag: m[3] || "" };
      }
      function splitLine(line) {
        const parts = line.split("|");
        const cmd = parts[1] || "";
        const args = [];
        const kw = {};
        for (const p of parts.slice(2)) {
          const m = /^\[([a-z]+)\]\s?(.*)$/.exec(p);
          if (m) kw[m[1]] = m[2] === "" ? true : m[2];
          else args.push(p);
        }
        return { cmd, args, kw };
      }
      function effectId(s) {
        if (!s) return "";
        return toID(String(s).replace(/^(move|ability|item|pokemon): /i, ""));
      }
      var Mon = class {
        constructor(side, name, details) {
          this.side = side;
          this.name = name;
          const d = parseDetails(details || name);
          this.species = d.species;
          this.baseSpecies = d.species;
          this.details = details || "";
          this.gender = d.gender;
          this.level = d.level;
          this.hp = 100;
          this.maxhp = 100;
          this.exact = false;
          this.status = "";
          this.statusTurns = 0;
          this.boosts = {};
          this.volatiles = {};
          this.fainted = false;
          this.slot = null;
          this.item = null;
          this.itemKnown = false;
          this.firstItem = "";
          this.lostItem = null;
          this.itemIsNew = false;
          this.itemLostActive = false;
          this.ability = null;
          this.baseAbility = null;
          this.moves = [];
          this.ppUsed = {};
          this.revealed = false;
          this.lastMove = "";
          this.movesUsed = /* @__PURE__ */ new Set();
          this.moveActions = 0;
          this.protectCount = 0;
          this.protectedThisTurn = false;
          this.allySwitchCount = 0;
          this.allySwitchedThisTurn = false;
          this.timesAttacked = 0;
          this.actedThisTurn = false;
          this.choiceLock = "";
          this.megaEvolved = false;
          this.timesSwitchedIn = 0;
          this.shownAs = null;
        }
        get hpPercent() {
          if (this.fainted) return 0;
          return this.exact || this.maxhp !== 100 ? Math.max(1, Math.floor(100 * this.hp / this.maxhp)) : this.hp;
        }
      };
      var Tracker = class {
        /**
         * opts.perspective: 'p1' | 'p2' | null (spectator)
         * opts.knownItems: (side, mon) -> item id or null, for durations that depend on items (Light Clay, rocks)
         */
        constructor(opts = {}) {
          this.perspective = opts.perspective || null;
          this.knownItems = opts.knownItems || null;
          this.turn = 0;
          this.gameType = "doubles";
          this.field = { weather: "", weatherTurns: 0, terrain: "", terrainTurns: 0, pseudo: {} };
          this.setters = {};
          this.sides = {};
          for (const s of ["p1", "p2"]) {
            this.sides[s] = {
              id: s,
              name: "",
              preview: [],
              teamSize: null,
              mons: [],
              active: [null, null],
              conditions: {},
              megaUsed: false
            };
          }
          this.events = [];
          this.moveIndex = 0;
          this.lastMoveEvent = null;
          this.winner = null;
          this.ended = false;
          this.inUpkeep = false;
          this.lines = 0;
        }
        // --- lookup -----------------------------------------------------------------------------------------------
        /** Finds (or creates) the Mon for an ident, using details when it first appears. */
        mon(identStr, details) {
          const id = parseIdent(identStr);
          if (!id || !id.side) return null;
          const side = this.sides[id.side];
          if (id.name === null || id.name === "") {
            return id.slot !== null ? side.active[id.slot] : null;
          }
          const here = id.slot !== null && !details ? side.active[id.slot] : null;
          if (here && (here.name === id.name || here.shownAs === id.name)) return here;
          let m = side.mons.find((x) => x.name === id.name);
          if (!m && details) {
            const d = parseDetails(details);
            m = new Mon(id.side, id.name, details);
            m.baseSpecies = this.baseOf(d.species);
            side.mons.push(m);
          } else if (!m) {
            m = new Mon(id.side, id.name, id.name);
            m.baseSpecies = this.baseOf(m.species);
            side.mons.push(m);
          }
          return m;
        }
        baseOf(species) {
          const sd = require_sd_shim().dex.species.get(species);
          if (!sd.exists) return species;
          if (sd.battleOnly) return Array.isArray(sd.battleOnly) ? sd.battleOnly[0] : sd.battleOnly;
          return sd.name;
        }
        side(id) {
          return this.sides[id];
        }
        foeOf(sideId) {
          return sideId === "p1" ? "p2" : "p1";
        }
        // --- feeding ----------------------------------------------------------------------------------------------
        feedAll(lines) {
          for (const l of lines) this.feed(l);
          return this;
        }
        feed(line) {
          if (!line || line[0] !== "|") return;
          this.lines++;
          const { cmd, args, kw } = splitLine(line);
          const h = this["on_" + cmd.replace(/^-/, "_")];
          if (h) h.call(this, args, kw, line);
        }
        // --- handlers ---------------------------------------------------------------------------------------------
        // (a player who leaves the room is told of again with an empty name: the name stays)
        on_player(args) {
          if (args[0] && args[1]) this.sides[args[0]].name = args[1];
        }
        on_gametype(args) {
          this.gameType = args[0];
        }
        on_clearpoke() {
          for (const s of Object.values(this.sides)) s.preview = [];
        }
        on_poke(args) {
          const side = this.sides[args[0]];
          const d = parseDetails(args[1]);
          side.preview.push({ species: d.species, details: args[1], gender: d.gender, item: args[2] === "item" });
        }
        on_teamsize(args) {
          this.sides[args[0]].teamSize = +args[1];
        }
        on_win(args) {
          this.winner = args[0];
          this.ended = true;
        }
        on_tie() {
          this.winner = "";
          this.ended = true;
        }
        on_turn(args) {
          this.turn = +args[0];
          this.moveIndex = 0;
          this.lastMoveEvent = null;
          this.inUpkeep = false;
          for (const side of Object.values(this.sides)) {
            for (const m of side.mons) {
              m.protectedThisTurn = false;
              m.allySwitchedThisTurn = false;
              m.actedThisTurn = false;
              m.switchedThisTurn = false;
            }
          }
          this.events.push({ type: "turn", turn: this.turn });
        }
        /**
         * Outrage & co. (Showdown 'lockedmove'): a use that hits something starts or extends the lock; a use that hits
         * nothing, confusion from fatigue, sleep at the residual and a third use end it (the 2-or-3 length is hidden).
         */
        updateRampageLocks() {
          for (const ev of this.events) {
            if (ev.type !== "move" || ev.turn !== this.turn || !ev.rampage) continue;
            const m = this.sides[ev.side].mons.find((x) => x.name === ev.mon);
            if (!m || m.fainted || m.slot === null) continue;
            const hit = ev.damages.length > 0 || !!ev.subHit;
            const lock = m.volatiles.lockedmove;
            if (!hit) delete m.volatiles.lockedmove;
            else if (!ev.from || !lock || lock.move !== ev.move) m.volatiles.lockedmove = { move: ev.move, uses: ev.from ? 2 : 1, used: this.turn };
            else {
              lock.uses++;
              lock.used = this.turn;
            }
          }
          for (const side of Object.values(this.sides)) {
            for (const m of side.mons) {
              const lock = m.volatiles.lockedmove;
              if (!lock) continue;
              if (lock.used !== this.turn || m.fatigued === this.turn || lock.uses >= 3 || m.status === "slp" || m.fainted) {
                delete m.volatiles.lockedmove;
              } else if (lock.uses === 2 && this.fatigueMayBeHidden(m)) {
                lock.maybe = true;
              }
            }
          }
        }
        /**
         * The confusion that ends a rampage is blocked without a message by Own Tempo, Misty Terrain, Safeguard or an
         * existing confusion. Then a 2-turn rampage ends silently, and 2 uses without [fatigue] do not prove a third.
         */
        fatigueMayBeHidden(m) {
          if (m.volatiles.confusion || this.field.terrain === "mistyterrain" || this.sides[m.side].conditions.safeguard) {
            return true;
          }
          if (m.ability) return m.ability === "owntempo";
          return Object.values(dex.species.get(m.species).abilities || {}).some((a) => toID(a) === "owntempo");
        }
        /**
         * Our own request shows our locks exactly: a locked slot offers one move with no PP (Showdown's getMoves with a
         * LockMove result). Correct the tracker's guesses (Own Tempo rampages end silently) for our active Pokémon.
         */
        applyRequest(request) {
          if (!request || !request.side || request.side.id !== this.perspective) return;
          const was = new Map((this.own || []).map((x) => [x.name, x.maxhp]));
          this.own = (request.side.pokemon || []).map((p) => {
            const name = parseIdent(p.ident).name;
            return { name, details: p.details, illusion: toID(p.baseAbility || p.ability) === "illusion", maxhp: +(/\/(\d+)/.exec(p.condition) || [])[1] || was.get(name) || 0 };
          });
          if (!request.active) return;
          const side = this.sides[this.perspective];
          request.active.forEach((act, i) => {
            const p = request.side.pokemon[i];
            const m = p && side.mons.find((x) => x.name === parseIdent(p.ident).name);
            if (!m || !act || !act.moves) return;
            const one = act.moves.length === 1 && act.moves[0].pp === void 0 && act.moves[0].disabled === void 0;
            const id = one ? toID(act.moves[0].id || act.moves[0].move) : "";
            if (id === "recharge") m.volatiles.mustrecharge = {};
            else delete m.volatiles.mustrecharge;
            if (RAMPAGE_MOVES.has(id)) {
              const lock = m.volatiles.lockedmove;
              if (!lock || lock.move !== id) m.volatiles.lockedmove = { move: id, uses: 1, used: this.turn };
              else delete lock.maybe;
            } else {
              delete m.volatiles.lockedmove;
            }
            if (id && dex.moves.get(id).flags.charge) m.volatiles.twoturnmove = { move: id };
            else delete m.volatiles.twoturnmove;
          });
        }
        on_upkeep() {
          this.inUpkeep = true;
          this.lastMoveEvent = null;
          this.updateRampageLocks();
          for (const side of Object.values(this.sides)) {
            for (const m of side.mons) {
              for (const v of Object.keys(m.volatiles)) if (SINGLE_TURN.has(v)) delete m.volatiles[v];
              if (m.slot !== null && !m.fainted) m.protectCount = m.protectedThisTurn ? m.protectCount + 1 : 0;
              m.protectedThisTurn = false;
              m.allySwitchCount = m.slot !== null && !m.fainted && m.allySwitchedThisTurn ? m.allySwitchCount + 1 : 0;
              m.allySwitchedThisTurn = false;
            }
          }
          const f = this.field;
          if (f.weather && f.weatherTurns > 0) f.weatherTurns--;
          if (f.terrain && f.terrainTurns > 0) f.terrainTurns--;
          for (const k of Object.keys(f.pseudo)) if (f.pseudo[k] > 0) f.pseudo[k]--;
          for (const side of Object.values(this.sides)) {
            for (const k of Object.keys(side.conditions)) {
              const c = side.conditions[k];
              if (c.turns > 0) c.turns--;
            }
            for (const k of Object.keys(side.conditions)) this.longer(`${side.id}:${k}`, side.conditions[k], "turns");
            for (const m of side.active) {
              if (!m || m.fainted) continue;
              for (const [k, v] of Object.entries(m.volatiles)) {
                if (k === "confusion") v.turns++;
                else if (k === "partiallytrapped") v.turns = Math.max(1, v.turns - 1);
                else if (typeof v.turns === "number" && v.turns > 0 && VOLATILE_DURATION[k]) v.turns--;
              }
              if (m.status === "tox") m.statusTurns++;
            }
          }
          if (f.weather) this.longer("weather", f, "weatherTurns");
          if (f.terrain) this.longer("terrain", f, "terrainTurns");
        }
        /** Notes who set a weather, terrain or screen (`key`) that `item` would make last 8 turns, not known to be held. */
        setBy(key, mon, item, turns) {
          delete this.setters[key];
          if (item && turns === 5 && !(mon && mon.itemKnown)) this.setters[key] = { mon: mon || null, item, age: 0 };
        }
        /** End of a turn with that effect still up: after the fifth it was an 8-turn one, and its setter held the item. */
        longer(key, at, turns) {
          const s = this.setters[key];
          if (!s || ++s.age < 5) return;
          at[turns] = 3;
          delete this.setters[key];
          if (s.mon && !s.mon.itemKnown) this.revealItem(s.mon, s.item);
        }
        /** That effect is over. If it ran its 5 turns (it ends in the residual of the fifth), its setter didn't hold the item. */
        setterDone(key) {
          const s = this.setters[key];
          delete this.setters[key];
          if (s && s.mon && s.age === 4 && !this.lastMoveEvent) {
            this.events.push({ type: "noitem", turn: this.turn, side: s.mon.side, mon: s.mon.name, item: s.item });
          }
        }
        /** The effect `key` may last 3 turns more: {more: 3} if its setter is known to have held the item, {mon} if it may have. */
        mayLast(key) {
          const s = this.setters[key];
          if (!s || !s.mon) return null;
          if (s.mon.itemKnown) return (s.mon.firstItem || s.mon.item || s.mon.lostItem) === s.item ? { more: 3 } : null;
          return { mon: s.mon };
        }
        /**
         * Our own Pokémon that comes in as `name` with this HP: the disguised Zoroark if the HP can only be its (`own`: our last
         * request), else null. The log names the one it is disguised as, which may be on the field too.
         */
        disguised(id, hp) {
          if (id.side !== this.perspective || !this.own) return null;
          const max = (parseHP(hp) || {}).maxhp, shown = this.own.find((x) => x.name === id.name);
          if (!max || !shown || shown.illusion || !shown.maxhp || shown.maxhp === max) return null;
          return this.own.find((x) => x.illusion && x.maxhp === max) || null;
        }
        /**
         * The opponent sends in a Pokémon that stands beside it already, so one of the two is a Zoroark: the one that was there,
         * as Illusion takes the look of the last Pokémon in the back.
         */
        unmask(m) {
          const shown = m.name, fake = this.sides[m.side].preview.find((x) => /^Zor(ua|oark)/.test(x.species));
          if (!fake) return;
          const at = `${m.side}${"ab"[m.slot]}`, hp = m.exact || m.maxhp !== 100 ? `${m.hp}/${m.maxhp}` : `${m.hp}/100`;
          this.on_replace([`${at}: ${dex.species.get(fake.species).baseSpecies}`, fake.details, `${hp}${m.status ? " " + m.status : ""}`]);
          this.sides[m.side].active["ab".indexOf(at[2])].shownAs = shown;
        }
        switchIn(args, kw, isDrag) {
          const id = parseIdent(args[0]);
          const side = this.sides[id.side];
          const own = this.disguised(id, args[2]);
          const shown = args[0];
          if (own) args = [args[0].replace(/: .*/, `: ${own.name}`), own.details, ...args.slice(2)];
          const m = this.mon(args[0], args[1]);
          const d = parseDetails(args[1]);
          if (!own && id.side !== this.perspective && m.slot !== null && m.slot !== id.slot && !m.fainted && side.active[m.slot] === m) this.unmask(m);
          const prev = side.active[id.slot];
          const from = kw.from ? String(kw.from) : "";
          let passed = null;
          if (prev && prev !== m && /Baton Pass/i.test(from)) {
            passed = { boosts: { ...prev.boosts }, volatiles: {}, protectCount: prev.protectCount };
            for (const k of BATON_PASSED) if (prev.volatiles[k]) passed.volatiles[k] = { ...prev.volatiles[k] };
          } else if (prev && prev !== m && /Shed Tail/i.test(from) && prev.volatiles.substitute) {
            passed = { boosts: {}, volatiles: { substitute: { ...prev.volatiles.substitute } } };
          }
          if (prev && prev !== m) this.switchOut(prev);
          m.details = args[1];
          m.species = d.species;
          if (!m.revealed) {
            m.revealed = true;
          }
          m.gender = d.gender || m.gender;
          m.slot = id.slot;
          side.active[id.slot] = m;
          m.moveActions = 0;
          m.boosts = {};
          m.volatiles = {};
          m.protectCount = 0;
          m.allySwitchCount = 0;
          m.timesAttacked = 0;
          m.choiceLock = "";
          m.timesSwitchedIn++;
          if (m.status === "tox") m.statusTurns = 0;
          m.illusionStart = { hp: m.hp, maxhp: m.maxhp, exact: m.exact, movesKnown: m.moves.length };
          m.shownAs = own ? parseIdent(shown).name : null;
          if (passed) {
            m.boosts = passed.boosts;
            Object.assign(m.volatiles, passed.volatiles);
            m.protectCount = passed.protectCount || 0;
          }
          this.setHP(m, args[2]);
          this.events.push({
            type: isDrag ? "drag" : "switch",
            turn: this.turn,
            side: id.side,
            slot: id.slot,
            mon: m.name,
            species: m.species,
            index: this.moveIndex++
          });
          m.actedThisTurn = true;
          m.switchedThisTurn = true;
        }
        switchOut(m) {
          if (m.volatiles.commanded) for (const x of this.sides[m.side].mons) delete x.volatiles.commanding;
          m.slot = null;
          m.shownAs = null;
          m.boosts = {};
          m.volatiles = {};
          m.choiceLock = "";
          m.moveActions = 0;
          m.protectCount = 0;
          m.allySwitchCount = 0;
          m.timesAttacked = 0;
          m.itemIsNew = false;
          m.itemLostActive = false;
          m.lastMove = "";
          m.movesUsed.clear();
          if (m.baseAbility) m.ability = m.baseAbility;
        }
        on_switch(args, kw) {
          this.switchIn(args, kw, false);
        }
        on_drag(args, kw) {
          this.switchIn(args, kw, true);
        }
        on_replace(args) {
          const id = parseIdent(args[0]);
          const side = this.sides[id.side];
          const fake = side.active[id.slot];
          const real = this.mon(args[0], args[1]);
          if (fake && fake !== real) {
            real.hp = fake.hp;
            real.maxhp = fake.maxhp;
            real.exact = fake.exact;
            real.status = fake.status;
            real.boosts = fake.boosts;
            real.volatiles = fake.volatiles;
            real.moveActions = fake.moveActions;
            real.lastMove = fake.lastMove;
            real.movesUsed = fake.movesUsed;
            fake.moveActions = 0;
            fake.lastMove = "";
            fake.movesUsed = /* @__PURE__ */ new Set();
            const s = fake.illusionStart;
            if (s) {
              const moved = fake.moves.splice(s.movesKnown);
              for (const mv of moved) if (!real.moves.includes(mv)) real.moves.push(mv);
              fake.hp = s.hp;
              fake.maxhp = s.maxhp;
              fake.exact = s.exact;
            }
            fake.slot = null;
            fake.boosts = {};
            fake.volatiles = {};
            fake.timesSwitchedIn--;
            if (fake.timesSwitchedIn <= 0) fake.revealed = false;
          }
          const d = parseDetails(args[1]);
          real.species = d.species;
          real.details = args[1];
          real.revealed = true;
          real.shownAs = null;
          real.slot = id.slot;
          real.ability = "illusion";
          real.baseAbility = "illusion";
          side.active[id.slot] = real;
          this.setHP(real, args[2]);
        }
        on_swap(args) {
          const m = this.mon(args[0]);
          if (!m || m.slot === null) return;
          const side = this.sides[m.side];
          const to = +args[1];
          const from = m.slot;
          if (!(to >= 0) || to === from) return;
          const other = side.active[to];
          side.active[to] = m;
          side.active[from] = other || null;
          m.slot = to;
          if (other) other.slot = from;
        }
        on_detailschange(args) {
          const m = this.mon(args[0]);
          if (!m) return;
          const d = parseDetails(args[1]);
          m.species = d.species;
          m.details = args[1];
          this.resetTypes(m);
        }
        on__formechange(args) {
          const m = this.mon(args[0]);
          if (!m) return;
          m.species = args[1];
          this.resetTypes(m);
        }
        /** A forme change (Mega Evolution included) sets the new forme's types: Protean / Soak type changes end. */
        resetTypes(m) {
          delete m.volatiles.typechange;
          delete m.volatiles.typeadd;
        }
        on__mega(args) {
          const m = this.mon(args[0]);
          if (!m) return;
          this.sides[m.side].megaUsed = true;
          m.megaEvolved = true;
          if (args[2]) this.revealItem(m, toID(args[2]));
          this.events.push({ type: "mega", turn: this.turn, side: m.side, mon: m.name, item: toID(args[2] || "") });
        }
        setHP(m, hpStr) {
          const h = parseHP(hpStr);
          if (!h) return;
          if (h.fainted) {
            m.hp = 0;
            m.fainted = true;
            return;
          }
          m.fainted = false;
          m.exact = m.side === this.perspective;
          m.hp = h.hp;
          m.maxhp = h.maxhp;
          m.hpTag = h.tag;
          if (h.status !== void 0) this.setStatus(m, h.status);
        }
        setStatus(m, st) {
          if (st === m.status) return;
          m.status = st || "";
          m.statusTurns = 0;
        }
        on__damage(args, kw) {
          this.hpChange(args, kw, "damage");
        }
        on__heal(args, kw) {
          this.hpChange(args, kw, "heal");
        }
        on__sethp(args, kw) {
          this.hpChange(args, kw, "sethp");
        }
        hpChange(args, kw, kind) {
          const m = this.mon(args[0]);
          if (!m) return;
          const before = { hp: m.hp, maxhp: m.maxhp, exact: m.exact, pct: m.hpPercent };
          this.setHP(m, args[1]);
          const after = { hp: m.hp, maxhp: m.maxhp, exact: m.exact, pct: m.hpPercent, fainted: m.fainted };
          const ev = {
            type: kind,
            turn: this.turn,
            side: m.side,
            mon: m.name,
            species: m.species,
            before,
            after,
            from: kw.from ? String(kw.from) : null,
            of: kw.of || null
          };
          if (kw.from) this.revealFrom(kw.from, kw.of ? this.mon(kw.of) : m);
          if (kind === "damage" && kw.from === "confusion") {
            m.moveActions++;
            m.actedThisTurn = true;
          }
          if (kind === "damage" && !kw.from && this.lastMoveEvent && !this.inUpkeep) {
            const mv = this.lastMoveEvent;
            ev.move = mv.move;
            ev.source = mv.mon;
            ev.sourceSide = mv.side;
            ev.crit = !!(mv.crits && mv.crits.has(`${m.side}:${m.name}`));
            ev.eff = mv.effs ? mv.effs.get(`${m.side}:${m.name}`) || 1 : 1;
            ev.spread = !!mv.spread;
            ev.hitIndex = mv.hits[`${m.side}:${m.name}`] = (mv.hits[`${m.side}:${m.name}`] || 0) + 1;
            mv.damages.push(ev);
            if (mv.mon !== m.name || mv.side !== m.side) m.timesAttacked++;
            if (mv.move === "fakeout" && !m.actedThisTurn && m.ability !== "innerfocus") m.volatiles.flinch = {};
          }
          this.events.push(ev);
        }
        on_faint(args) {
          const m = this.mon(args[0]);
          if (!m) return;
          m.fainted = true;
          m.hp = 0;
          if (m.volatiles.commanded) {
            for (const x of this.sides[m.side].mons) delete x.volatiles.commanding;
          }
          this.events.push({ type: "faint", turn: this.turn, side: m.side, mon: m.name });
        }
        on__status(args, kw) {
          const m = this.mon(args[0]);
          if (!m) return;
          this.setStatus(m, args[1]);
          if (kw.from) this.revealFrom(kw.from, kw.of ? this.mon(kw.of) : m);
        }
        on__curestatus(args, kw) {
          const m = this.mon(args[0]);
          if (!m) return;
          this.setStatus(m, "");
          if (kw.from) this.revealFrom(kw.from, kw.of ? this.mon(kw.of) : m);
        }
        on__cureteam(args) {
          const m = this.mon(args[0]);
          if (!m) return;
          for (const x of this.sides[m.side].mons) this.setStatus(x, "");
        }
        on_cant(args, kw) {
          const m = this.mon(args[0]);
          if (!m) return;
          const reason = String(args[1] || "");
          if (/^ability: /i.test(reason) && kw.of) {
            this.revealAbility(m, effectId(reason));
            return;
          }
          const rid = effectId(reason);
          if (rid === "slp" || rid === "frz") m.statusTurns++;
          delete m.volatiles.twoturnmove;
          delete m.volatiles.glaiverush;
          delete m.volatiles.destinybond;
          if (rid === "recharge") delete m.volatiles.mustrecharge;
          m.moveActions++;
          m.actedThisTurn = true;
          if (args[2]) this.revealMove(m, toID(args[2]), false);
          if (kw.from) this.revealFrom(kw.from, kw.of ? this.mon(kw.of) : m);
          this.events.push({ type: "cant", turn: this.turn, side: m.side, mon: m.name, reason: rid, index: this.moveIndex++ });
          this.lastMoveEvent = null;
        }
        on_move(args, kw) {
          const m = this.mon(args[0]);
          if (!m) return;
          const move = toID(args[1]);
          const from = kw.from ? String(kw.from) : "";
          const locked = /lockedmove/i.test(from);
          const own = !from || locked || /move: (Sleep Talk|Instruct)/i.test(from);
          const action = !from || locked || /Dancer|Instruct/i.test(from);
          if (own) this.revealMove(m, move, true);
          if (action) {
            delete m.volatiles.glaiverush;
            delete m.volatiles.destinybond;
            m.moveActions++;
            m.itemIsNew = false;
            m.lastMove = move;
            const pp = m.volatiles.transform ? m.volatiles.transform.ppUsed : m.ppUsed;
            if (!locked && !from && move !== "struggle") {
              pp[move] = (pp[move] || 0) + 1;
              m.movesUsed.add(move);
            }
            const item = this.itemOf(m);
            if (item && CHOICE_ITEMS.has(item) && !m.choiceLock) m.choiceLock = move;
          }
          if (from && /^ability: /i.test(from)) this.revealFrom(from, m);
          if (move === "allyswitch") m.allySwitchedThisTurn = true;
          m.actedThisTurn = true;
          const target = args[2] ? parseIdent(args[2]) : null;
          if (m.volatiles.twoturnmove && (locked || !from)) delete m.volatiles.twoturnmove;
          const ev = {
            type: "move",
            turn: this.turn,
            side: m.side,
            mon: m.name,
            species: m.species,
            move,
            target: target && target.name ? { side: target.side, slot: target.slot, name: target.name } : null,
            index: this.moveIndex++,
            from: from || null,
            miss: !!kw.miss,
            still: !!kw.still,
            notarget: !!kw.notarget,
            spread: kw.spread ? String(kw.spread).split(",") : null,
            damages: [],
            hits: {},
            crits: /* @__PURE__ */ new Set(),
            effs: /* @__PURE__ */ new Map(),
            own,
            rampage: RAMPAGE_MOVES.has(move) && (!from || locked)
          };
          this.events.push(ev);
          this.lastMoveEvent = ev;
        }
        /** A bare "|" line starts a new phase (turn actions, residuals): stop attributing damage to the last move. */
        on_() {
          this.lastMoveEvent = null;
        }
        on__crit(args) {
          const m = this.mon(args[0]);
          if (m && this.lastMoveEvent) this.lastMoveEvent.crits.add(`${m.side}:${m.name}`);
        }
        on__supereffective(args) {
          const m = this.mon(args[0]);
          if (m && this.lastMoveEvent) this.lastMoveEvent.effs.set(`${m.side}:${m.name}`, 2);
        }
        on__resisted(args) {
          const m = this.mon(args[0]);
          if (m && this.lastMoveEvent) this.lastMoveEvent.effs.set(`${m.side}:${m.name}`, 0.5);
        }
        on__immune(args, kw) {
          const m = this.mon(args[0]);
          if (!m) return;
          if (this.lastMoveEvent) this.lastMoveEvent.effs.set(`${m.side}:${m.name}`, 0);
          if (kw.from) this.revealFrom(kw.from, kw.of ? this.mon(kw.of) : m);
        }
        on__miss(args) {
          if (this.lastMoveEvent) this.lastMoveEvent.missed = (this.lastMoveEvent.missed || 0) + 1;
        }
        on__fail(args, kw) {
          const m = this.mon(args[0]);
          if (m && this.lastMoveEvent && this.lastMoveEvent.mon === m.name && this.lastMoveEvent.side === m.side) {
            this.lastMoveEvent.failed = true;
            if (STALL_COUNTERS.has(this.lastMoveEvent.move)) {
              m.protectCount = 0;
              m.protectedThisTurn = false;
            }
            if (this.lastMoveEvent.move === "allyswitch" && !args[1]) {
              m.allySwitchCount = 0;
              m.allySwitchedThisTurn = false;
            }
          }
          if (m && kw.from) this.revealFrom(kw.from, kw.of ? this.mon(kw.of) : m);
        }
        on__prepare(args) {
          const m = this.mon(args[0]);
          if (m) m.volatiles.twoturnmove = { move: toID(args[1]) };
        }
        on__anim(args) {
          const m = this.mon(args[0]);
          if (m && m.volatiles.twoturnmove && m.volatiles.twoturnmove.move === toID(args[1])) delete m.volatiles.twoturnmove;
        }
        on__mustrecharge(args) {
          const m = this.mon(args[0]);
          if (m) m.volatiles.mustrecharge = {};
        }
        on__boost(args, kw) {
          this.boost(args, kw, 1);
        }
        on__unboost(args, kw) {
          this.boost(args, kw, -1);
        }
        boost(args, kw, sign) {
          const m = this.mon(args[0]);
          if (!m) return;
          const stat = args[1];
          const n = +args[2] || 0;
          m.boosts[stat] = Math.max(-6, Math.min(6, (m.boosts[stat] || 0) + sign * n));
          if (!m.boosts[stat]) delete m.boosts[stat];
          if (kw.from) this.revealFrom(kw.from, kw.of ? this.mon(kw.of) : m);
        }
        on__setboost(args) {
          const m = this.mon(args[0]);
          if (!m) return;
          m.boosts[args[1]] = +args[2];
          if (!m.boosts[args[1]]) delete m.boosts[args[1]];
        }
        on__clearboost(args) {
          const m = this.mon(args[0]);
          if (m) m.boosts = {};
        }
        on__clearallboost() {
          for (const s of Object.values(this.sides)) for (const m of s.active) if (m) m.boosts = {};
        }
        on__clearnegativeboost(args) {
          const m = this.mon(args[0]);
          if (m) {
            for (const k of Object.keys(m.boosts)) if (m.boosts[k] < 0) delete m.boosts[k];
          }
        }
        on__clearpositiveboost(args) {
          const m = this.mon(args[0]);
          if (m) {
            for (const k of Object.keys(m.boosts)) if (m.boosts[k] > 0) delete m.boosts[k];
          }
        }
        on__invertboost(args) {
          const m = this.mon(args[0]);
          if (m) for (const k of Object.keys(m.boosts)) m.boosts[k] = -m.boosts[k];
        }
        on__copyboost(args) {
          const src = this.mon(args[0]);
          const tgt = this.mon(args[1]);
          if (src && tgt) src.boosts = { ...tgt.boosts };
        }
        on__swapboost(args) {
          const a = this.mon(args[0]);
          const b = this.mon(args[1]);
          if (!a || !b) return;
          const stats = args[2] ? args[2].split(", ") : ["atk", "def", "spa", "spd", "spe", "accuracy", "evasion"];
          for (const s of stats) {
            const t = a.boosts[s];
            a.boosts[s] = b.boosts[s];
            b.boosts[s] = t;
            if (!a.boosts[s]) delete a.boosts[s];
            if (!b.boosts[s]) delete b.boosts[s];
          }
        }
        on__start(args, kw) {
          const m = this.mon(args[0]);
          if (!m) return;
          let id = effectId(args[1]);
          if (/^perish\d$/.test(id)) {
            m.volatiles.perishsong = { turns: +id.slice(6) + (kw.silent ? 1 : 0) };
            return;
          }
          if (kw.from) this.revealFrom(kw.from, kw.of ? this.mon(kw.of) : m);
          if (id === "typechange" || id === "typeadd") {
            m.volatiles[id] = { value: args[2] };
            return;
          }
          if (id === "confusion") {
            m.volatiles.confusion = { turns: 0 };
            if (kw.fatigue) m.fatigued = this.turn;
            return;
          }
          const v = {};
          if (VOLATILE_DURATION[id] !== void 0 && VOLATILE_DURATION[id] > 0) {
            v.turns = VOLATILE_DURATION[id];
            if (id === "taunt" && m.actedThisTurn && !m.switchedThisTurn) v.turns++;
            if (id === "encore" && m.actedThisTurn) v.turns++;
          }
          if (id === "encore") v.move = m.lastMove;
          if (id === "disable" && args[2]) v.move = toID(args[2]);
          if (id === "substitute") v.hp = m.exact ? Math.floor(m.maxhp / 4) : null;
          if (id === "leechseed") {
            const by = this.lastMoveEvent, src = by && this.sides[by.side].mons.find((x) => x.name === by.mon);
            if (src && src.slot !== null) {
              v.slot = src.slot;
              v.ally = by.side === m.side;
            }
          }
          m.volatiles[id] = v;
        }
        on__end(args, kw) {
          const m = this.mon(args[0]);
          if (!m) return;
          const id = effectId(args[1]);
          if (id === "perishsong" || /^perish/.test(id)) delete m.volatiles.perishsong;
          const mv = this.lastMoveEvent;
          if (id === "substitute" && mv && (mv.side !== m.side || mv.mon !== m.name)) mv.subHit = true;
          delete m.volatiles[kw.partiallytrapped && id !== "octolock" ? "partiallytrapped" : id];
          if (kw.from) this.revealFrom(kw.from, kw.of ? this.mon(kw.of) : m);
        }
        on__singlemove(args) {
          const m = this.mon(args[0]), id = effectId(args[1]);
          if (m && (id === "glaiverush" || id === "destinybond")) m.volatiles[id] = {};
        }
        on__singleturn(args, kw) {
          const m = this.mon(args[0]);
          if (!m) return;
          const id = effectId(args[1]);
          m.volatiles[id] = {};
          if (STALL_COUNTERS.has(id)) m.protectedThisTurn = true;
        }
        on__activate(args, kw) {
          const m = this.mon(args[0]);
          const eff = String(args[1] || "");
          if (m && effectId(eff) === "substitute" && kw.damage && this.lastMoveEvent) this.lastMoveEvent.subHit = true;
          if (m && (kw.broken || effectId(eff) === "feint")) {
            m.protectCount = 0;
            m.protectedThisTurn = false;
            for (const v of STALL_MOVES) delete m.volatiles[v];
          }
          if (m && /^(trick|switcheroo)$/.test(effectId(eff)) && kw.of) {
            const o = this.mon(kw.of);
            this.swapped = o ? new Map([[m, o], [o, m]].map(([to, giver]) => [to, giver.itemKnown ? null : giver])) : null;
          }
          if (m && BINDING_MOVES.has(effectId(eff)) && kw.of) {
            const o = this.mon(kw.of);
            m.volatiles.partiallytrapped = { turns: o && this.itemOf(o) === "gripclaw" ? 8 : 5, slot: o ? o.slot : null };
          }
          if (m && effectId(eff) === "commander" && kw.of) {
            const ally = this.mon(kw.of);
            m.volatiles.commanding = {};
            if (ally) ally.volatiles.commanded = {};
          }
          if (m && effectId(eff) === "skillswap" && kw.of) {
            const t = this.mon(kw.of);
            if (t) {
              const ta = args[2] ? toID(args[2]) : t.ability;
              const sa = args[3] ? toID(args[3]) : m.ability;
              if (args[2]) this.revealAbility(t, ta);
              if (args[3]) this.revealAbility(m, sa);
              m.ability = ta || null;
              t.ability = sa || null;
            }
            return;
          }
          if (m) {
            if (/^ability: /i.test(eff)) this.revealAbility(m, effectId(eff));
            else if (/^item: /i.test(eff)) this.revealItem(m, effectId(eff));
            if (kw.from) this.revealFrom(kw.from, kw.of ? this.mon(kw.of) : m);
          }
        }
        on__item(args, kw) {
          const m = this.mon(args[0]);
          if (!m) return;
          const item = toID(args[1]);
          if (!m.itemKnown && (!kw.from || /ability: Frisk/i.test(String(kw.from)))) m.firstItem = item;
          if (/move: (Trick|Switcheroo)/i.test(String(kw.from)) && this.swapped && this.swapped.get(m)) this.swapped.get(m).firstItem = item;
          if (m.item !== item && kw.from && !/ability: Frisk/i.test(String(kw.from))) {
            m.choiceLock = "";
            m.itemIsNew = true;
          }
          m.item = item;
          m.itemKnown = true;
          if (kw.from) {
            const f = String(kw.from);
            if (/ability: Frisk/i.test(f) && kw.of) this.revealAbility(this.mon(kw.of), "frisk");
          }
          this.events.push({ type: "item", turn: this.turn, side: m.side, mon: m.name, item, from: kw.from || null });
        }
        on__enditem(args, kw) {
          const m = this.mon(args[0]);
          if (!m) return;
          const item = toID(args[1]);
          if (!m.itemKnown) m.firstItem = item;
          m.lostItem = item;
          m.item = "";
          m.itemKnown = true;
          m.choiceLock = "";
          if (m.slot !== null) m.itemLostActive = true;
          if (kw.from && /ability:/i.test(String(kw.from)) && kw.of) this.revealFrom(kw.from, this.mon(kw.of));
          this.events.push({
            type: "enditem",
            turn: this.turn,
            side: m.side,
            mon: m.name,
            item,
            from: kw.from || null,
            eat: !!kw.eat,
            consumed: !!kw.consumed
          });
        }
        on__ability(args, kw) {
          const m = this.mon(args[0]);
          if (!m) return;
          const ab = toID(args[1]);
          if (kw.from && /ability: Trace/i.test(String(kw.from))) {
            this.revealAbility(m, "trace", true);
            m.ability = ab;
            if (kw.of) this.revealAbility(this.mon(kw.of), ab);
            return;
          }
          if (kw.from && /move: (Skill Swap|Role Play|Entrainment|Worry Seed|Simple Beam|Doodle)/i.test(String(kw.from))) {
            m.ability = ab;
            return;
          }
          this.revealAbility(m, ab);
        }
        on__endability(args) {
          const m = this.mon(args[0]);
          if (m) m.volatiles.gastroacid = {};
        }
        on__weather(args, kw) {
          const w = WEATHER_IDS[toID(args[0])] || "";
          if (kw.upkeep) return;
          if (!w) {
            this.field.weather = "";
            this.field.weatherTurns = 0;
            this.setterDone("weather");
            return;
          }
          let src = kw.of ? this.mon(kw.of) : null;
          if (kw.from) this.revealFrom(kw.from, src);
          if (!src && this.lastMoveEvent) src = this.sides[this.lastMoveEvent.side].mons.find((x) => x.name === this.lastMoveEvent.mon);
          const rock = WEATHER_ROCK[w];
          const item = src ? this.itemOf(src) : null;
          this.field.weather = w;
          this.field.weatherTurns = ["desolateland", "primordialsea", "deltastream"].includes(w) ? 0 : rock && item === rock ? 8 : 5;
          this.setBy("weather", src, rock, this.field.weatherTurns);
          this.events.push({ type: "weather", turn: this.turn, weather: w, mon: src ? src.name : null });
        }
        on__fieldstart(args, kw) {
          const id = effectId(args[0]);
          let src = kw.of ? this.mon(kw.of) : null;
          if (kw.from) this.revealFrom(kw.from, src);
          if (!src && this.lastMoveEvent) src = this.sides[this.lastMoveEvent.side].mons.find((x) => x.name === this.lastMoveEvent.mon);
          if (/terrain$/.test(id)) {
            this.field.terrain = id;
            this.field.terrainTurns = src && this.itemOf(src) === "terrainextender" ? 8 : 5;
            this.setBy("terrain", src, "terrainextender", this.field.terrainTurns);
          } else {
            this.field.pseudo[id] = FIELD_DURATION[id] || 5;
          }
        }
        on__fieldend(args) {
          const id = effectId(args[0]);
          if (/terrain$/.test(id)) {
            if (this.field.terrain === id) {
              this.field.terrain = "";
              this.field.terrainTurns = 0;
              this.setterDone("terrain");
            }
          } else delete this.field.pseudo[id];
        }
        on__sidestart(args, kw) {
          const sideId = args[0].slice(0, 2);
          const id = effectId(args[1]);
          const side = this.sides[sideId];
          let turns = SIDE_DURATION[id];
          if (turns === void 0) turns = 0;
          if (LONG_SCREENS.has(id)) {
            const ev = this.lastMoveEvent;
            const src = ev ? this.sides[ev.side].mons.find((x) => x.name === ev.mon) : null;
            if (src && this.itemOf(src) === "lightclay") turns = 8;
            this.setBy(`${sideId}:${id}`, src, "lightclay", turns);
          }
          if (id === "tailwind" && kw.persistent) turns = 6;
          const prev = side.conditions[id];
          side.conditions[id] = { turns, layers: prev ? (prev.layers || 1) + 1 : 1 };
        }
        on__sideend(args) {
          const sideId = args[0].slice(0, 2);
          delete this.sides[sideId].conditions[effectId(args[1])];
          this.setterDone(`${sideId}:${effectId(args[1])}`);
        }
        on__swapsideconditions() {
          const a = this.sides.p1.conditions;
          this.sides.p1.conditions = this.sides.p2.conditions;
          this.sides.p2.conditions = a;
          const was = this.setters;
          this.setters = {};
          for (const [k, v] of Object.entries(was)) this.setters[k.replace(/^p[12]:/, (x) => x === "p1:" ? "p2:" : "p1:")] = v;
        }
        on__transform(args) {
          const m = this.mon(args[0]);
          const t = this.mon(args[1]);
          if (!m || !t) return;
          m.movesUsed.clear();
          m.volatiles.transform = { species: t.species, side: t.side, baseSpecies: t.baseSpecies, ppUsed: {} };
          m.boosts = { ...t.boosts };
        }
        // --- reveals ----------------------------------------------------------------------------------------------
        revealMove(m, move, used) {
          if (!move || move === "struggle" || move === "recharge" || m.volatiles.transform) return;
          if (!m.moves.includes(move)) {
            m.moves.push(move);
            this.events.push({ type: "reveal", what: "move", turn: this.turn, side: m.side, mon: m.name, value: move });
          }
        }
        revealAbility(m, ab, isBase) {
          if (!m || !ab) return;
          if (m.ability !== ab) {
            this.events.push({ type: "reveal", what: "ability", turn: this.turn, side: m.side, mon: m.name, value: ab });
          }
          m.ability = ab;
          if (!m.megaEvolved || isBase) m.baseAbility = m.baseAbility || ab;
        }
        revealItem(m, item) {
          if (!m || !item) return;
          if (m.item !== item) {
            this.events.push({ type: "reveal", what: "item", turn: this.turn, side: m.side, mon: m.name, value: item });
          }
          if (!m.itemKnown) m.firstItem = item;
          m.item = item;
          m.itemKnown = true;
        }
        /** "[from] ability: X" / "[from] item: Y" attribute the effect to `m` (the [of] mon, or the line's mon). */
        revealFrom(from, m) {
          if (!m) return;
          const f = String(from);
          if (/^ability: /i.test(f)) this.revealAbility(m, effectId(f));
          else if (/^item: /i.test(f)) {
            const it = effectId(f);
            if (m.item !== "" || m.lostItem !== it) this.revealItem(m, it);
          }
        }
        itemOf(m) {
          if (m.itemKnown) return m.item;
          if (this.knownItems) return this.knownItems(m.side, m) || null;
          return null;
        }
        // --- snapshot ---------------------------------------------------------------------------------------------
        /** Volatile list in the engine's string format (see docs/ARCHITECTURE.md). */
        volatileStrings(m) {
          const out = [];
          if (m.slot === null || m.fainted) return out;
          const pc = m.protectCount + (m.protectedThisTurn ? 1 : 0);
          if (pc > 0) out.push(`protect_count:${pc}`);
          const as = m.allySwitchCount + (m.allySwitchedThisTurn ? 1 : 0);
          if (as > 0) out.push(`allyswitch_count:${as}${m.allySwitchedThisTurn ? ":now" : ""}`);
          if (m.timesAttacked > 0) out.push(`timesattacked:${m.timesAttacked}`);
          if (m.moveActions > 0) out.push("fakeoutused");
          if (m.lastMove) out.push(`lastmove:${m.lastMove}`);
          if (m.movesUsed.size) out.push(`movesused:${[...m.movesUsed].join(",")}`);
          if (m.choiceLock) out.push(`choicelock:${m.choiceLock}`);
          else if (m.itemIsNew) out.push("newitem");
          if (m.itemLostActive) out.push("itemlost");
          for (const [k, v] of Object.entries(m.volatiles)) {
            if (k === "encore") out.push(`encore:${v.turns ?? 3}:${v.move || ""}`);
            else if (k === "disable") out.push(`disable:${v.turns ?? 4}:${v.move || ""}`);
            else if (k === "substitute") out.push(v.hp ? `substitute:${v.hp}` : "substitute");
            else if (k === "perishsong") out.push(`perishsong:${v.turns}`);
            else if (k === "confusion") out.push(`confusion:${v.turns}`);
            else if (k === "typechange") out.push(`typechange:${toID(v.value || "")}`);
            else if (k === "twoturnmove") out.push(`twoturnmove:${v.move}`);
            else if (k === "leechseed") out.push(v.slot === void 0 ? k : `leechseed:${v.slot}${v.ally ? ":ally" : ""}`);
            else if (k === "partiallytrapped") out.push(`${k}:${v.turns}${v.slot === null ? "" : `:${v.slot}`}`);
            else if (k === "lockedmove") out.push(`lockedmove:${v.move}:${v.uses}`);
            else if (typeof v.turns === "number") out.push(`${k}:${v.turns}`);
            else out.push(k);
          }
          return out;
        }
        /** True between |turn| and |upkeep|: a switch request now is a mid-turn one (U-turn, Eject Button, ...). */
        get midTurn() {
          return this.turn > 0 && !this.inUpkeep && !this.ended;
        }
        /** Mons of a side in a stable order: preview order, unrevealed ones too (as preview stubs). */
        sideRoster(sideId) {
          const side = this.sides[sideId];
          const used = /* @__PURE__ */ new Set();
          const roster = [];
          for (const p of side.preview) {
            const base = this.baseOf(p.species);
            const m = side.mons.find((x) => !used.has(x) && (x.baseSpecies === base || this.baseOf(x.species) === base || x.species === p.species));
            if (m) {
              used.add(m);
              roster.push({ preview: p, mon: m });
            } else roster.push({ preview: p, mon: null });
          }
          for (const m of side.mons) if (!used.has(m)) roster.push({ preview: null, mon: m });
          return roster;
        }
      };
      module.exports = {
        RAMPAGE_MOVES,
        Tracker,
        Mon,
        parseIdent,
        parseDetails,
        parseHP,
        splitLine,
        effectId,
        STALL_MOVES,
        STALL_COUNTERS,
        CHOICE_ITEMS
      };
    }
  });

  // empty:fs
  var require_fs = __commonJS({
    "empty:fs"(exports, module) {
      module.exports = {};
    }
  });

  // empty:readline
  var require_readline = __commonJS({
    "empty:readline"(exports, module) {
      module.exports = {};
    }
  });

  // tools/logs/ingest.js
  var require_ingest = __commonJS({
    "tools/logs/ingest.js"(exports, module) {
      "use strict";
      var { Tracker } = require_tracker();
      var { Teams: Teams2, toID } = require_sd_shim();
      var dexData = require_dex_slim();
      var known = {
        species: new Set(dexData.species.map((s) => toID(s.name))),
        moves: new Set(dexData.moves.map((s) => toID(s.name))),
        items: new Set(dexData.items.map((s) => toID(s.name))),
        abilities: new Set(dexData.abilities.map((s) => toID(s.name)))
      };
      var baseOf = new Map(dexData.species.map((s) => [
        toID(s.name),
        toID(s.battleOnly ? Array.isArray(s.battleOnly) ? s.battleOnly[0] : s.battleOnly : s.name)
      ]));
      function speciesId(name) {
        let id = toID(name);
        if (known.species.has(id)) return id;
        const base = toID(name.split("-")[0]);
        return known.species.has(base) ? base : null;
      }
      function parseSheets(lines) {
        const sheets = {};
        for (const l of lines) {
          if (!l.startsWith("|showteam|")) continue;
          const i = l.indexOf("|", 10);
          const side = l.slice(10, i);
          const team = Teams2.unpack(l.slice(i + 1));
          if (!team) return null;
          sheets[side] = team;
        }
        return sheets.p1 && sheets.p2 ? sheets : null;
      }
      function sheetOk(team) {
        for (const s of team) {
          if (!speciesId(s.species)) return `species ${s.species}`;
          if (s.item && !known.items.has(toID(s.item))) return `item ${s.item}`;
          if (s.ability && !known.abilities.has(toID(s.ability))) return `ability ${s.ability}`;
          for (const m of s.moves) if (!known.moves.has(toID(m))) return `move ${m}`;
        }
        return null;
      }
      function playerNames(lines) {
        const names = { p1: "", p2: "" };
        for (const l of lines) {
          const m = /^\|player\|(p[12])\|([^|]+)/.exec(l);
          if (m && !names[m[1]]) names[m[1]] = m[2];
        }
        return names;
      }
      function ratings(lines, names) {
        const r = { p1: null, p2: null };
        for (const l of lines) {
          const m = /^\|raw\|(.+?)'s rating: (\d+)/.exec(l);
          if (!m) continue;
          for (const s of ["p1", "p2"]) if (names[s] === m[1]) r[s] = +m[2];
        }
        return [r.p1, r.p2];
      }
      function sideState(tr, sid, sheet, brought) {
        const trSide = tr.sides[sid];
        const roster = tr.sideRoster(sid);
        const sheetFor = (sp) => sheet.find((s) => baseOf.get(speciesId(s.species)) === baseOf.get(speciesId(sp)));
        const nSeen = brought.size;
        const pokemon = [];
        for (const { preview, mon } of roster) {
          const species = mon ? mon.species : preview.species;
          const sid2 = speciesId(species);
          const base = baseOf.get(sid2);
          const isBrought = brought.has(base);
          if (!isBrought && nSeen >= 4) continue;
          const sh = sheetFor(species);
          if (!sh) continue;
          const moves = sh.moves.map(toID);
          const out = {
            species: sid2,
            baseSpecies: known.species.has(base) ? base : sid2,
            ability: mon && mon.ability && known.abilities.has(mon.ability) ? mon.ability : toID(sh.ability || ""),
            item: mon && mon.itemKnown ? mon.item || "" : toID(sh.item || ""),
            moves,
            nature: toID(sh.nature || ""),
            hpPercent: mon ? mon.hpPercent : 100,
            status: mon ? mon.status : "",
            statusTurns: mon ? mon.statusTurns : 0,
            boosts: mon ? { ...mon.boosts } : {},
            active: mon && mon.slot !== null && mon.slot !== void 0 ? mon.slot : null,
            fainted: mon ? mon.fainted : false,
            volatiles: mon ? tr.volatileStrings(mon) : [],
            revealed: isBrought,
            brought: isBrought ? 1 : (4 - nSeen) / Math.max(1, sheet.length - nSeen)
          };
          if (mon && mon.ppUsed && Object.keys(mon.ppUsed).length) out.ppUsed = { ...mon.ppUsed };
          pokemon.push(out);
        }
        const c = trSide.conditions;
        const conditions = { tailwind: 0, reflect: 0, lightscreen: 0, auroraveil: 0 };
        for (const [k, v] of Object.entries(c)) conditions[k] = v.turns || v.layers || 1;
        return { conditions, megaUsed: trSide.megaUsed, pokemon };
      }
      function snapshot(tr, sheets, brought) {
        const f = tr.field;
        const state = {
          request: "move",
          side: 0,
          turn: tr.turn,
          field: {
            weather: f.weather,
            weatherTurns: f.weatherTurns,
            terrain: f.terrain,
            terrainTurns: f.terrainTurns,
            trickRoom: f.pseudo.trickroom || 0,
            gravity: f.pseudo.gravity || 0
          },
          sides: [sideState(tr, "p1", sheets.p1, brought.p1), sideState(tr, "p2", sheets.p2, brought.p2)]
        };
        return state;
      }
      function actions(evs, activeAtStart) {
        const acts = { p1: [null, null], p2: [null, null] };
        const done = /* @__PURE__ */ new Set();
        const megas = /* @__PURE__ */ new Set();
        for (const e of evs) if (e.type === "mega") megas.add(`${e.side}:${e.mon}`);
        for (const e of evs) {
          const key = `${e.side}:${e.mon}`;
          if (e.type === "faint") done.add(key);
          if (!["move", "switch", "cant"].includes(e.type)) continue;
          if (e.type === "switch") {
            const slot2 = e.slot === "a" ? 0 : e.slot === "b" ? 1 : e.slot;
            const was = activeAtStart[e.side][slot2];
            if (was && !done.has(`${e.side}:${was}`) && e.mon !== was) {
              acts[e.side][slot2] = { switchTo: e.species };
              done.add(`${e.side}:${was}`);
            }
            continue;
          }
          const slot = activeAtStart[e.side].indexOf(e.mon);
          if (slot < 0 || done.has(key)) continue;
          done.add(key);
          if (e.type === "cant" || e.from) continue;
          const t = e.target ? [e.target.side === "p1" ? 0 : 1, e.target.slot === "a" ? 0 : e.target.slot === "b" ? 1 : e.target.slot] : null;
          acts[e.side][slot] = { move: e.move, target: t, mega: megas.has(key) };
        }
        return [acts.p1, acts.p2];
      }
      function ingest2(rec, out, opts = {}) {
        const lines = rec.log.split("\n");
        const sheets = parseSheets(lines);
        if (!sheets) return "no sheets";
        const bad = sheetOk(sheets.p1) || sheetOk(sheets.p2);
        if (bad) return bad;
        const all = new Tracker({ perspective: null });
        for (const l of lines) all.feed(l);
        if ((!all.ended || !all.winner) && !opts.unfinished) return "no winner";
        const names = playerNames(lines);
        const winner = all.winner === names.p1 ? 0 : all.winner === names.p2 ? 1 : null;
        if (winner === null && !opts.unfinished) return "winner name";
        const brought = {};
        for (const s of ["p1", "p2"]) brought[s] = new Set(all.sides[s].mons.map((m) => baseOf.get(speciesId(m.species))).filter(Boolean));
        const rating = ratings(lines, names);
        const tr = new Tracker({ perspective: null });
        let pending = null;
        let n = 0;
        const flush = () => {
          if (!pending) return;
          const evs = tr.events.slice(pending.evStart);
          pending.rec.acts = actions(evs, pending.activeAtStart);
          out.push(JSON.stringify(pending.rec));
          n++;
          pending = null;
        };
        for (const l of lines) {
          if (l.startsWith("|turn|") || l.startsWith("|win|")) flush();
          tr.feed(l);
          if (l.startsWith("|turn|")) {
            const activeAtStart = {};
            for (const s of ["p1", "p2"]) activeAtStart[s] = tr.sides[s].active.map((m) => m && !m.fainted ? m.name : null);
            pending = {
              evStart: tr.events.length,
              activeAtStart,
              rec: { g: rec.id, turn: tr.turn, winner, rating, state: snapshot(tr, sheets, brought) }
            };
          }
        }
        return n ? null : "no turns";
      }
      async function main() {
        const fs = require_fs();
        const readline = require_readline();
        const [inp, outp] = process.argv.slice(2);
        const max = process.argv.includes("--max") ? +process.argv[process.argv.indexOf("--max") + 1] : Infinity;
        const ws = fs.createWriteStream(outp);
        const rl = readline.createInterface({ input: fs.createReadStream(inp), crlfDelay: Infinity });
        const why = {};
        let games = 0;
        let ok = 0;
        let rows = 0;
        for await (const line of rl) {
          if (!line.trim()) continue;
          if (games >= max) break;
          games++;
          const out = [];
          let err;
          try {
            err = ingest2(JSON.parse(line), out);
          } catch (e) {
            err = "error: " + String(e.message || e).slice(0, 60);
          }
          if (err) {
            const k = err.split(" ")[0];
            why[k] = (why[k] || 0) + 1;
            continue;
          }
          ok++;
          rows += out.length;
          if (!ws.write(out.join("\n") + "\n")) await new Promise((r) => ws.once("drain", r));
        }
        ws.end();
        process.stderr.write(`${inp}: ${games} battles, ${ok} used, ${rows} turns; skipped ${JSON.stringify(why)}
`);
      }
      module.exports = { playerNames, ingest: ingest2, actions, ratings, speciesId };
      if (__require.main === module) main();
    }
  });

  // web/src/random_sets_shim.js
  var require_random_sets_shim = __commonJS({
    "web/src/random_sets_shim.js"(exports, module) {
      "use strict";
      var no = () => {
        throw new Error("random battles are not in the browser build");
      };
      module.exports = { isRandom: () => false, setsFor: no, unseen: no, ownPoints: no, setSpecies: no };
    }
  });

  // harness/lib/choices.js
  var require_choices = __commonJS({
    "harness/lib/choices.js"(exports, module) {
      "use strict";
      var NEEDS_TARGET = /* @__PURE__ */ new Set(["normal", "any", "adjacentAlly", "adjacentAllyOrSelf", "adjacentFoe"]);
      function isFainted(p) {
        return !p || / fnt$/.test(p.condition) || p.condition === "0 fnt";
      }
      function moveTargets(targetType, slot, opts = {}) {
        if (!targetType || !NEEDS_TARGET.has(targetType)) return [null];
        const self2 = -(slot + 1);
        const ally = -(1 - slot + 1);
        const foes = [1, 2].filter((t) => !opts.foeAlive || opts.foeAlive[t - 1] !== false);
        const foeTargets = foes.length ? foes : [1, 2];
        const allyOk = opts.allyAlive !== false;
        switch (targetType) {
          case "adjacentFoe":
            return foeTargets;
          case "adjacentAlly":
            return allyOk ? [ally] : [ally];
          case "adjacentAllyOrSelf":
            return allyOk ? [ally, self2] : [self2];
          default:
            return opts.noAllyTargets || !allyOk ? foeTargets : [...foeTargets, ally];
        }
      }
      function slotOptions(request, slot, opts = {}) {
        const side = request.side;
        const mon = side.pokemon[slot];
        const act = request.active && request.active[slot];
        if (!act || isFainted(mon) || mon.commanding) return [{ choice: "pass", kind: "pass" }];
        const allyAlive = !isFainted(side.pokemon[1 - slot]);
        const out = [];
        const megaFlags = [""];
        if (!opts.noMega) {
          if (act.canMegaEvo) megaFlags.push(" mega");
          if (act.canMegaEvoX) megaFlags.push(" megax");
          if (act.canMegaEvoY) megaFlags.push(" megay");
        }
        act.moves.forEach((m, i) => {
          if (m.disabled) return;
          const targets = m.target && request.active.length > 1 ? moveTargets(m.target, slot, { ...opts, allyAlive }) : [null];
          for (const t of targets) {
            for (const mg of megaFlags) {
              const choice = `move ${i + 1}${t === null ? "" : " " + t}${mg}`;
              out.push({ choice, kind: "move", moveIndex: i, move: m.id, target: t, mega: mg.trim() });
            }
          }
        });
        if (!act.trapped) {
          for (const k of benchIndices(request)) out.push({ choice: `switch ${k + 1}`, kind: "switch", switchTo: k });
        }
        if (!out.length) out.push({ choice: "move 1", kind: "move", moveIndex: 0, move: act.moves[0] && act.moves[0].id });
        return out;
      }
      function benchIndices(request) {
        const side = request.side;
        const nActive = (request.active || request.forceSwitch || [0, 0]).length;
        const res = [];
        side.pokemon.forEach((p, k) => {
          if (k < nActive) return;
          if (isFainted(p) || p.reviving) return;
          res.push(k);
        });
        return res;
      }
      function revivingSlot(request, slot) {
        const p = request.side.pokemon[slot];
        return !!(request.forceSwitch && request.forceSwitch[slot] && p && p.reviving);
      }
      function switchSlotOptions(request, slot) {
        if (!request.forceSwitch[slot]) return [{ choice: "pass", kind: "pass" }];
        if (revivingSlot(request, slot)) {
          return request.side.pokemon.map((p, k) => ({ choice: `switch ${k + 1}`, kind: "switch", switchTo: k })).filter((o) => isFainted(request.side.pokemon[o.switchTo]));
        }
        const bench = benchIndices(request);
        if (!bench.length) return [{ choice: "pass", kind: "pass" }];
        const out = bench.map((k) => ({ choice: `switch ${k + 1}`, kind: "switch", switchTo: k }));
        if (bench.length < forcedCount(request)) out.push({ choice: "pass", kind: "pass" });
        return out;
      }
      function forcedCount(request) {
        return request.forceSwitch ? request.forceSwitch.filter(Boolean).length : 0;
      }
      function combinable(a, b) {
        if (a.kind === "switch" && b.kind === "switch" && a.switchTo === b.switchTo) return false;
        if (a.mega && b.mega) return false;
        return true;
      }
      function jointOk(request, slots) {
        if (slots.length === 2 && !combinable(slots[0], slots[1])) return false;
        if (request.forceSwitch) {
          const reviving = request.forceSwitch.filter((_, slot) => revivingSlot(request, slot)).length;
          const need = Math.max(reviving, Math.min(benchIndices(request).length, forcedCount(request)));
          if (slots.filter((o) => o.kind === "switch").length !== need) return false;
        }
        return true;
      }
      function perSlot(request, opts = {}) {
        if (request.forceSwitch) return request.forceSwitch.map((_, i) => switchSlotOptions(request, i));
        if (request.active) return request.active.map((_, i) => slotOptions(request, i, opts));
        return [];
      }
      function jointChoices(request, opts = {}) {
        if (request.wait) return [];
        if (request.teamPreview) return teamPreviewChoices(request);
        const slots = perSlot(request, opts);
        if (slots.length === 1) return slots[0].map((o) => o.choice);
        const res = [];
        for (const a of slots[0]) {
          for (const b of slots[1]) if (jointOk(request, [a, b])) res.push(`${a.choice}, ${b.choice}`);
        }
        return res;
      }
      function teamPreviewChoices(request, ordered = false) {
        const n = request.side.pokemon.length;
        const size = request.maxChosenTeamSize || Math.min(4, n);
        const res = [];
        const rec = (cur, used) => {
          if (cur.length === size) {
            if (!ordered && size > 2) {
              const back = cur.slice(2);
              for (let i = 1; i < back.length; i++) if (back[i] < back[i - 1]) return;
              if (cur[0] > cur[1]) return;
            }
            res.push("team " + cur.map((x) => x + 1).join(""));
            return;
          }
          for (let i = 0; i < n; i++) if (!used.has(i)) {
            used.add(i);
            cur.push(i);
            rec(cur, used);
            cur.pop();
            used.delete(i);
          }
        };
        rec([], /* @__PURE__ */ new Set());
        return res;
      }
      function randomChoice(request, rand, opts = {}) {
        if (request.wait) return null;
        if (request.teamPreview) {
          const n = request.side.pokemon.length;
          const size = request.maxChosenTeamSize || Math.min(4, n);
          const idx = rand.shuffle([...Array(n).keys()]).slice(0, size);
          return "team " + idx.map((x) => x + 1).join("");
        }
        const slots = perSlot(request, opts);
        for (let tries = 0; tries < 50; tries++) {
          const picks = slots.map((s) => s[rand.int(s.length)]);
          if (!jointOk(request, picks)) continue;
          return picks.map((p) => p.choice).join(", ");
        }
        const all = jointChoices(request, opts);
        return all.length ? all[rand.int(all.length)] : "default";
      }
      function hiddenRejection(error) {
        return /trapped|'s [^|]+ is disabled/i.test(error || "");
      }
      module.exports = {
        NEEDS_TARGET,
        isFainted,
        moveTargets,
        slotOptions,
        switchSlotOptions,
        revivingSlot,
        benchIndices,
        perSlot,
        jointChoices,
        teamPreviewChoices,
        randomChoice,
        combinable,
        jointOk,
        hiddenRejection
      };
    }
  });

  // empty:./lib/replay
  var require_replay = __commonJS({
    "empty:./lib/replay"(exports, module) {
      module.exports = {};
    }
  });

  // empty:./infer
  var require_infer = __commonJS({
    "empty:./infer"(exports, module) {
      module.exports = {};
    }
  });

  // harness/state.js
  var require_state = __commonJS({
    "harness/state.js"(exports, module) {
      "use strict";
      var { dex, toID, FORMAT } = require_sd_shim();
      var { Tracker, parseDetails } = require_tracker();
      var { isRandom } = require_random_sets_shim();
      var { perSlot, revivingSlot } = require_choices();
      var STATS = ["hp", "atk", "def", "spa", "spd", "spe"];
      function maxPP(moveId) {
        const m = dex.moves.get(moveId);
        if (!m.exists) return 0;
        const base = Math.min(m.pp, 20);
        return m.noPPBoosts ? base : (base / 5 + 1) * 4;
      }
      function baseSpeciesOf(name) {
        const s = dex.species.get(name);
        if (!s.exists) return toID(name);
        if (s.battleOnly) return toID(Array.isArray(s.battleOnly) ? s.battleOnly[0] : s.battleOnly);
        return s.id;
      }
      function singleAbility(species) {
        const s = dex.species.get(species);
        if (!s.exists) return "";
        const abs = Object.values(s.abilities);
        return abs.length === 1 ? toID(abs[0]) : "";
      }
      function parseCondition(cond) {
        const [hpPart, status] = cond.split(" ");
        if (status === "fnt" || hpPart === "0") return { hp: 0, maxhp: null, status: "", fainted: true };
        const [hp, maxhp] = hpPart.split("/").map(Number);
        return { hp, maxhp, status: status || "", fainted: false };
      }
      function conditions(side) {
        const c = side.conditions;
        const out = { tailwind: 0, reflect: 0, lightscreen: 0, auroraveil: 0 };
        for (const [k, v] of Object.entries(c)) out[k] = v.turns || v.layers || 1;
        return out;
      }
      function longEffects(tracker, state, foe) {
        const at = tracker.sides[foe];
        const roster = tracker.sideRoster(foe);
        const setters = {};
        const look = (key, name, o, field) => {
          const s = o[field] > 0 && tracker.mayLast(key);
          if (!s) return;
          if (s.more) {
            o[field] += s.more;
            return;
          }
          const i = s.mon.side === foe ? roster.findIndex((r) => r.mon === s.mon) : -1;
          if (i >= 0) setters[name] = [foe === "p1" ? 0 : 1, i];
        };
        look("weather", "weather", state.field, "weatherTurns");
        look("terrain", "terrain", state.field, "terrainTurns");
        const c = state.sides[foe === "p1" ? 0 : 1].conditions;
        for (const k of ["reflect", "lightscreen", "auroraveil"]) if (at.conditions[k]) look(`${foe}:${k}`, k, c, k);
        if (Object.keys(setters).length) state.setters = setters;
      }
      function identName(ident) {
        return ident.slice(ident.indexOf(": ") + 2);
      }
      function transformOf(mon, act) {
        const t = mon && mon.slot !== null && mon.volatiles.transform;
        if (!t || mon.fainted) return null;
        const out = { species: toID(t.species), baseSpecies: toID(t.baseSpecies), side: t.side === "p1" ? 0 : 1 };
        if (act && act.moves.length > 1) {
          out.moves = act.moves.map((m) => m.id);
          out.pp = act.moves.map((m) => m.pp ?? 5);
        } else out.ppUsed = { ...t.ppUsed };
        return out;
      }
      function ownSide(request, tracker, sideId, team, points) {
        const trSide = tracker.sides[sideId];
        const nActive = request.teamPreview ? 0 : 2;
        const pokemon = request.side.pokemon.map((p, idx) => {
          const name = identName(p.ident);
          const tm = trSide.mons.find((m) => m.name === name);
          let species = p.details.split(", ")[0];
          if (tm && tm.slot !== null && toID(tm.species) !== toID(species) && !dex.species.get(tm.species).isMega && dex.species.get(tm.species).battleOnly && baseSpeciesOf(tm.species) === baseSpeciesOf(species)) species = tm.species;
          const set = team.find((s) => (s.name || s.species) === name) || team.find((s) => baseSpeciesOf(s.species) === baseSpeciesOf(species)) || {};
          const c = parseCondition(p.condition);
          const moves = p.moves.map((m) => toID(m));
          let pp = moves.map((m) => Math.max(0, maxPP(m) - (tm && tm.ppUsed[m] || 0)));
          const act = request.active && idx < nActive ? request.active[idx] : null;
          if (act && act.moves.length === moves.length) pp = act.moves.map((m) => m.pp ?? maxPP(m.id));
          const out = {
            species: toID(species),
            baseSpecies: baseSpeciesOf(species),
            ability: toID(p.ability || p.baseAbility || ""),
            item: toID(p.item || ""),
            moves,
            pp,
            nature: toID(set.nature || "serious"),
            sp: Object.fromEntries(STATS.map((s) => [s, set.evs && set.evs[s] || 0])),
            hp: c.hp,
            maxhp: c.maxhp ?? (tm && tm.exact ? tm.maxhp : null),
            status: c.status,
            statusTurns: tm ? tm.statusTurns : 0,
            boosts: tm ? { ...tm.boosts } : {},
            active: !request.teamPreview && idx < nActive ? idx : null,
            fainted: c.fainted,
            volatiles: tm ? tracker.volatileStrings(tm) : [],
            revealed: true
          };
          const tf = transformOf(tm, act);
          if (tf) out.transform = tf;
          if (tracker.midTurn && tm && tm.slot !== null) out.acted = !!tm.actedThisTurn;
          if (c.fainted && out.maxhp === null) {
            const sp = dex.species.get(species);
            out.maxhp = sp.baseStats.hp + (set.evs && set.evs.hp || 0) + 75;
          }
          if (request.teamPreview) out.active = null;
          if (points) {
            out.level = parseDetails(p.details).level;
            out.sp = points(name, p, c);
            hiddenForme(out, require_random_sets_shim().setSpecies);
            if (out.maxhp === null) out.maxhp = tm && tm.maxhp > 100 ? tm.maxhp : 1;
          }
          return out;
        });
        return { conditions: conditions(trSide), megaUsed: trSide.megaUsed, pokemon };
      }
      function pointsReader() {
        const { ownPoints, setSpecies } = require_random_sets_shim();
        const known = /* @__PURE__ */ new Map();
        return (name, p, c) => {
          if (!known.has(name)) {
            const d = parseDetails(p.details);
            known.set(name, ownPoints(setSpecies(d.species), d.level, p.stats, c.maxhp));
          }
          return known.get(name);
        };
      }
      function hiddenForme(p, setSpecies) {
        const id = setSpecies(p.baseSpecies);
        if (id === p.baseSpecies) return;
        if (p.species === p.baseSpecies) p.species = id;
        p.baseSpecies = id;
      }
      function randomFoe(foe, trSide, memo, size, guesses) {
        const { setsFor, unseen, setSpecies } = require_random_sets_shim();
        const mons = foe.pokemon.map((p) => trSide.mons.find((m) => toID(m.species) === p.species));
        foe.pokemon.forEach((p, i) => {
          const m = mons[i];
          hiddenForme(p, setSpecies);
          p.level = m.level;
          p.brought = 1;
          p.sets = setsFor(m.species, m.level, { item: m.firstItem, ability: m.megaEvolved ? "" : m.baseAbility || m.ability, moves: m.moves });
        });
        const seen = foe.pokemon.map((p, i) => ({ species: p.species, level: mons[i].level }));
        const key = seen.map((x) => x.species).join();
        if (memo.key !== key) {
          memo.key = key;
          memo.unseen = unseen(seen, size, guesses);
        }
        if (memo.unseen.length) foe.unseen = memo.unseen;
      }
      function oppSide(tracker, sideId, mode, sheet, inference, pickedSize) {
        const trSide = tracker.sides[sideId];
        const roster = tracker.sideRoster(sideId);
        const sheetFor = (species) => sheet && sheet.find((s) => baseSpeciesOf(s.species) === baseSpeciesOf(species));
        const nRevealed = roster.filter((r) => r.mon && r.mon.revealed).length;
        const unrevealedBrought = Math.max(0, pickedSize - nRevealed);
        const nUnrevealed = roster.length - nRevealed;
        const pokemon = roster.map(({ preview, mon }, idx) => {
          const species = mon ? mon.species : preview.species;
          const sh = mode === "ots" ? sheetFor(species) : null;
          let ability;
          let item;
          let moves;
          const single = singleAbility(species);
          if (mon && mon.ability) ability = mon.ability;
          else if (single) ability = single;
          else if (sh) ability = toID(sh.ability);
          else ability = "";
          if (mon && mon.itemKnown) item = mon.item || "";
          else if (sh) item = toID(sh.item);
          else item = "?";
          if (sh) {
            moves = sh.moves.map(toID);
            for (const m of mon ? mon.moves : []) if (!moves.includes(m)) moves.push(m);
          } else moves = mon ? [...mon.moves] : [];
          const out = {
            species: toID(species),
            baseSpecies: baseSpeciesOf(species),
            ability,
            item,
            moves,
            hpPercent: mon ? mon.hpPercent : 100,
            status: mon ? mon.status : "",
            statusTurns: mon ? mon.statusTurns : 0,
            boosts: mon ? { ...mon.boosts } : {},
            active: mon && mon.slot !== null ? mon.slot : null,
            fainted: mon ? mon.fainted : false,
            volatiles: mon ? tracker.volatileStrings(mon) : [],
            revealed: !!(mon && mon.revealed),
            brought: mon && mon.revealed ? 1 : nUnrevealed ? unrevealedBrought / nUnrevealed : 0
          };
          if (mon && !mon.exact && (mon.hpTag === "y" && mon.hp === 50 || mon.hpTag === "r" && mon.hp === 20)) out.hpExact = true;
          if (sh && sh.nature) out.nature = toID(sh.nature);
          if (tracker.midTurn && mon && mon.slot !== null) out.acted = !!mon.actedThisTurn;
          const tf = transformOf(mon);
          if (tf) out.transform = tf;
          if (mon && mon.ppUsed && Object.keys(mon.ppUsed).length) out.ppUsed = { ...mon.ppUsed };
          const inf = inference && inference[idx];
          if (inf) {
            if (inf.sets && inf.sets.length) out.sets = inf.sets;
            for (const k of ["moveProbs", "itemProbs", "abilityProbs"]) if (inf[k]) out[k] = inf[k];
            if (typeof inf.brought === "number" && !out.revealed) out.brought = inf.brought;
          }
          return out;
        });
        return { conditions: conditions(trSide), megaUsed: trSide.megaUsed, pokemon };
      }
      function buildState2(opts) {
        const { request, tracker, side, mode = "ots", team, oppSheet, inference } = opts;
        if (!request || request.wait) return null;
        const sideIndex = side === "p1" ? 0 : 1;
        const foe = side === "p1" ? "p2" : "p1";
        const kind = request.teamPreview ? "teampreview" : request.forceSwitch ? "switch" : "move";
        const f = tracker.field;
        const pickedSize = request.maxChosenTeamSize || tracker.sides[foe].teamSize || 4;
        const sides = [];
        tracker.applyRequest(request);
        const random = isRandom(opts.format);
        const memo = opts.memo || {};
        sides[sideIndex] = ownSide(request, tracker, side, random ? [] : team, random ? memo.points || (memo.points = pointsReader()) : null);
        sides[1 - sideIndex] = oppSide(tracker, foe, mode, mode === "ots" ? oppSheet : null, inference, pickedSize);
        if (random) randomFoe(sides[1 - sideIndex], tracker.sides[foe], memo, request.side.pokemon.length);
        const state = {
          format: opts.format || FORMAT,
          request: kind,
          side: sideIndex,
          turn: tracker.turn,
          field: {
            weather: f.weather,
            weatherTurns: f.weatherTurns,
            terrain: f.terrain,
            terrainTurns: f.terrainTurns,
            trickRoom: f.pseudo.trickroom || 0,
            gravity: f.pseudo.gravity || 0
          },
          sides,
          cts: mode === "cts"
        };
        longEffects(tracker, state, foe);
        if (random) state.teamSize = request.side.pokemon.length;
        for (const k of ["magicroom", "wonderroom"]) if (f.pseudo[k]) state.field[k] = f.pseudo[k];
        if (kind === "switch") {
          state.forceSwitch = request.forceSwitch.slice();
          const reviving = request.forceSwitch.map((_, slot) => revivingSlot(request, slot));
          if (reviving.some(Boolean)) state.reviving = reviving;
          if (tracker.midTurn) {
            state.midTurn = true;
            if (opts.lastChoice) state.lastChoice = opts.lastChoice;
          }
        }
        if (kind !== "teampreview") state.options = perSlot(request).map((list) => list.map((o) => o.choice));
        else state.pickedSize = pickedSize;
        return state;
      }
      function makeTracker2(side, opts = {}) {
        const foe = side === "p1" ? "p2" : "p1";
        const ownTeam = opts.team || [];
        const sheet = opts.mode === "ots" ? opts.oppSheet || [] : [];
        const knownItems = (s, mon) => {
          const list = s === side ? ownTeam : s === foe ? sheet : [];
          const set = list.find((x) => (x.name || x.species) === mon.name) || list.find((x) => baseSpeciesOf(x.species) === baseSpeciesOf(mon.species));
          return set ? toID(set.item) : null;
        };
        return new Tracker({ perspective: side, knownItems });
      }
      var StateBuilder = class {
        constructor(ctx, mode = "ots") {
          this.ctx = ctx;
          this.mode = isRandom(ctx.format) ? "cts" : mode;
          mode = this.mode;
          this.memo = {};
          this.tracker = makeTracker2(ctx.side, { team: ctx.team, oppSheet: ctx.oppSheet, mode });
          this.fed = 0;
        }
        update() {
          const lines = this.ctx.log();
          for (; this.fed < lines.length; this.fed++) this.tracker.feed(lines[this.fed]);
          return this.tracker;
        }
        build(request, inference) {
          this.update();
          return buildState2({
            request,
            tracker: this.tracker,
            side: this.ctx.side,
            mode: this.mode,
            team: this.ctx.team,
            oppSheet: this.ctx.oppSheet,
            inference,
            format: this.ctx.format,
            memo: this.memo,
            lastChoice: this.lastChoice
          });
        }
        /** Call with every choice made, so mid-turn states can carry this turn's choice. */
        chose(request, choice) {
          if (request && request.active) this.lastChoice = choice;
        }
      };
      function main() {
        const args = process.argv.slice(2);
        const opt = { side: "p1", mode: "ots" };
        let file = null;
        for (let i = 0; i < args.length; i++) {
          if (args[i] === "--side") opt.side = args[++i];
          else if (args[i] === "--mode") opt.mode = args[++i];
          else if (args[i] === "--turn") opt.turn = +args[++i];
          else if (args[i] === "--infer") opt.infer = true;
          else if (args[i] === "--pretty") opt.pretty = true;
          else file = args[i];
        }
        if (!file) {
          console.error("usage: node harness/state.js GAME.json [--side p1|p2] [--mode ots|cts] [--turn N] [--infer] [--pretty]");
          process.exit(2);
        }
        const game = JSON.parse(require_fs().readFileSync(file, "utf8"));
        const { replay, parseInputLog } = require_replay();
        const { Teams: Teams2 } = require_sd_shim();
        const { players } = parseInputLog(game.inputLog);
        const team = Teams2.unpack(players[opt.side].team);
        const foe = opt.side === "p1" ? "p2" : "p1";
        const oppSheet = Teams2.unpack(players[foe].team).map((s) => ({
          species: s.species,
          item: s.item,
          ability: s.ability,
          moves: s.moves,
          nature: s.nature
        }));
        const tracker = makeTracker2(opt.side, { team, oppSheet, mode: opt.mode });
        let fed = 0;
        const Infer = opt.infer ? require_infer() : null;
        const inferrer = Infer ? new Infer.Inference({ side: opt.side, team }) : null;
        replay(game.inputLog, (battle, side, request, logs) => {
          const lines = logs.get(opt.side);
          for (; fed < lines.length; fed++) {
            tracker.feed(lines[fed]);
            if (inferrer) inferrer.feed(lines[fed]);
          }
          if (side !== opt.side) return;
          if (opt.turn !== void 0 && tracker.turn !== opt.turn) return;
          const inference = inferrer ? inferrer.forState(tracker) : null;
          const st = buildState2({ request, tracker, side: opt.side, mode: opt.mode, team, oppSheet, inference });
          if (st) console.log(opt.pretty ? JSON.stringify(st, null, 1) : JSON.stringify(st));
        });
      }
      if (__require.main === module) main();
      module.exports = { oppSide, randomFoe, buildState: buildState2, makeTracker: makeTracker2, StateBuilder, maxPP, baseSpeciesOf, singleAbility };
    }
  });

  // web/src/worker.js
  var { ingest } = require_ingest();
  var { makeTracker, buildState } = require_state();
  var { Teams } = require_sd_shim();
  var E = null;
  var enc = new TextEncoder();
  var dec = new TextDecoder();
  async function engine() {
    if (E) return E;
    const env = { now_ms: () => performance.now() };
    const res = await fetch("vgc.wasm");
    const { instance } = await WebAssembly.instantiate(await res.arrayBuffer(), { env });
    E = instance.exports;
    return E;
  }
  function call(fn, s, ...rest) {
    const b = enc.encode(s);
    const p = E.vgc_alloc(b.length);
    new Uint8Array(E.memory.buffer, p, b.length).set(b);
    const o = fn(p, b.length, ...rest);
    const n = E.vgc_out_len();
    const out = dec.decode(new Uint8Array(E.memory.buffer, o, n));
    E.vgc_free(p, b.length);
    return out;
  }
  function positionOf(d) {
    const req = typeof d.request === "string" ? JSON.parse(d.request) : d.request;
    if (!req || !req.side) throw new Error("no request");
    const side = req.side.id;
    const foe = side === "p1" ? "p2" : "p1";
    const lines = String(d.log || "").split("\n");
    const teams = d.teams || [];
    const fromText = (t) => t ? Teams.import(t) : null;
    let team = fromText(teams[side === "p1" ? 0 : 1]);
    if (!team || !team.length) {
      team = req.side.pokemon.map((p) => ({
        name: p.ident.slice(p.ident.indexOf(": ") + 2),
        species: p.details.split(", ")[0],
        item: p.item || "",
        ability: p.ability || p.baseAbility || "",
        moves: p.moves,
        nature: "",
        evs: {}
      }));
    }
    let oppSheet = null;
    if (d.sheets !== "closed") {
      oppSheet = fromText(teams[side === "p1" ? 1 : 0]);
      if (!oppSheet || !oppSheet.length) {
        const l = lines.find((x) => x.startsWith(`|showteam|${foe}|`));
        oppSheet = l ? Teams.unpack(l.slice(`|showteam|${foe}|`.length)) : null;
      }
    }
    const mode = oppSheet && oppSheet.length ? "ots" : "cts";
    const tracker = makeTracker(side, { team, oppSheet, mode });
    for (const l of lines) tracker.feed(l);
    const state = buildState({ request: req, tracker, side, mode, team, oppSheet });
    if (!state) throw new Error("no decision to make for this request");
    return { state, mode };
  }
  async function best(d) {
    const { state, mode } = positionOf(d);
    if (Array.isArray(d.plays)) state.plays = d.plays;
    await engine();
    const out = JSON.parse(call(E.vgc_best, JSON.stringify(state), d.ms || 1e3, (d.seed || 1) >>> 0, d.top || 10));
    return { op: "best", id: d.id, sheets: mode === "ots" ? "open" : "closed", ...out };
  }
  async function policy(d) {
    const { state, mode } = positionOf(d);
    await engine();
    const out = JSON.parse(call(E.vgc_policy, JSON.stringify(state), d.top || 20, d.who === "opp" ? 1 : 0));
    return { op: "policy", id: d.id, sheets: mode === "ots" ? "open" : "closed", ...out };
  }
  self.onmessage = async (e) => {
    if (e.data && (e.data.op === "best" || e.data.op === "policy")) {
      try {
        self.postMessage(await (e.data.op === "best" ? best(e.data) : policy(e.data)));
      } catch (err) {
        self.postMessage({ op: e.data.op, id: e.data.id, error: String(err && err.message || err) });
      }
      return;
    }
    try {
      const { log, ms } = e.data;
      const out = [];
      const why = ingest({ id: "game", t: 0, log }, out, { unfinished: true });
      if (why) {
        self.postMessage({ type: "error", error: why });
        return;
      }
      await engine();
      const first = JSON.parse(out[0]);
      const names = { p1: "", p2: "" };
      for (const l of log.split("\n")) {
        const m = /^\|player\|(p[12])\|([^|]*)/.exec(l);
        if (m && m[2]) names[m[1]] = m[2];
      }
      self.postMessage({
        type: "start",
        turns: out.length,
        teams: JSON.parse(call(E.vgc_teams, out[0])),
        names,
        winner: first.winner
      });
      let seed = 1;
      for (const line of out) {
        const rec = JSON.parse(line);
        const rows = JSON.parse(call(E.vgc_review, line, ms, 2, seed++));
        self.postMessage({ type: "rows", turn: rec.turn, rows: Array.isArray(rows) ? rows : [] });
      }
      self.postMessage({ type: "done" });
    } catch (err) {
      self.postMessage({ type: "error", error: String(err && err.message || err) });
    }
  };
})();

// One message at a time, each with its own points.
{
  const answer = self.onmessage;
  let last = Promise.resolve();
  self.onmessage = e => last = last.then(() => { self.spreads = e.data && e.data.spreads; return answer(e); });
}
