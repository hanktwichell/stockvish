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
      module.exports = { species: [{ id: "venusaur", name: "Venusaur", baseSpecies: "Venusaur", battleOnly: null, abilities: ["Overgrow", "Chlorophyll"] }, { id: "venusaurmega", name: "Venusaur-Mega", baseSpecies: "Venusaur", battleOnly: "Venusaur", abilities: ["Thick Fat"] }, { id: "charizard", name: "Charizard", baseSpecies: "Charizard", battleOnly: null, abilities: ["Blaze", "Solar Power"] }, { id: "charizardmegax", name: "Charizard-Mega-X", baseSpecies: "Charizard", battleOnly: "Charizard", abilities: ["Tough Claws"] }, { id: "charizardmegay", name: "Charizard-Mega-Y", baseSpecies: "Charizard", battleOnly: "Charizard", abilities: ["Drought"] }, { id: "blastoise", name: "Blastoise", baseSpecies: "Blastoise", battleOnly: null, abilities: ["Torrent", "Rain Dish"] }, { id: "blastoisemega", name: "Blastoise-Mega", baseSpecies: "Blastoise", battleOnly: "Blastoise", abilities: ["Mega Launcher"] }, { id: "beedrill", name: "Beedrill", baseSpecies: "Beedrill", battleOnly: null, abilities: ["Swarm", "Sniper"] }, { id: "beedrillmega", name: "Beedrill-Mega", baseSpecies: "Beedrill", battleOnly: "Beedrill", abilities: ["Adaptability"] }, { id: "pidgeot", name: "Pidgeot", baseSpecies: "Pidgeot", battleOnly: null, abilities: ["Keen Eye", "Tangled Feet", "Big Pecks"] }, { id: "pidgeotmega", name: "Pidgeot-Mega", baseSpecies: "Pidgeot", battleOnly: "Pidgeot", abilities: ["No Guard"] }, { id: "arbok", name: "Arbok", baseSpecies: "Arbok", battleOnly: null, abilities: ["Intimidate", "Shed Skin", "Unnerve"] }, { id: "pikachu", name: "Pikachu", baseSpecies: "Pikachu", battleOnly: null, abilities: ["Static", "Lightning Rod"] }, { id: "raichu", name: "Raichu", baseSpecies: "Raichu", battleOnly: null, abilities: ["Static", "Lightning Rod"] }, { id: "raichualola", name: "Raichu-Alola", baseSpecies: "Raichu", battleOnly: null, abilities: ["Surge Surfer"] }, { id: "raichumegax", name: "Raichu-Mega-X", baseSpecies: "Raichu", battleOnly: "Raichu", abilities: ["Electric Surge"] }, { id: "raichumegay", name: "Raichu-Mega-Y", baseSpecies: "Raichu", battleOnly: "Raichu", abilities: ["No Guard"] }, { id: "clefable", name: "Clefable", baseSpecies: "Clefable", battleOnly: null, abilities: ["Cute Charm", "Magic Guard", "Unaware"] }, { id: "clefablemega", name: "Clefable-Mega", baseSpecies: "Clefable", battleOnly: "Clefable", abilities: ["Magic Bounce"] }, { id: "ninetales", name: "Ninetales", baseSpecies: "Ninetales", battleOnly: null, abilities: ["Flash Fire", "Drought"] }, { id: "ninetalesalola", name: "Ninetales-Alola", baseSpecies: "Ninetales", battleOnly: null, abilities: ["Snow Cloak", "Snow Warning"] }, { id: "wigglytuff", name: "Wigglytuff", baseSpecies: "Wigglytuff", battleOnly: null, abilities: ["Cute Charm", "Competitive", "Frisk"] }, { id: "vileplume", name: "Vileplume", baseSpecies: "Vileplume", battleOnly: null, abilities: ["Chlorophyll", "Effect Spore"] }, { id: "persian", name: "Persian", baseSpecies: "Persian", battleOnly: null, abilities: ["Limber", "Technician", "Unnerve"] }, { id: "persianalola", name: "Persian-Alola", baseSpecies: "Persian", battleOnly: null, abilities: ["Fur Coat", "Technician", "Rattled"] }, { id: "arcanine", name: "Arcanine", baseSpecies: "Arcanine", battleOnly: null, abilities: ["Intimidate", "Flash Fire", "Justified"] }, { id: "arcaninehisui", name: "Arcanine-Hisui", baseSpecies: "Arcanine", battleOnly: null, abilities: ["Intimidate", "Flash Fire", "Rock Head"] }, { id: "alakazam", name: "Alakazam", baseSpecies: "Alakazam", battleOnly: null, abilities: ["Synchronize", "Inner Focus", "Magic Guard"] }, { id: "alakazammega", name: "Alakazam-Mega", baseSpecies: "Alakazam", battleOnly: "Alakazam", abilities: ["Trace"] }, { id: "machamp", name: "Machamp", baseSpecies: "Machamp", battleOnly: null, abilities: ["Guts", "No Guard", "Steadfast"] }, { id: "victreebel", name: "Victreebel", baseSpecies: "Victreebel", battleOnly: null, abilities: ["Chlorophyll", "Gluttony"] }, { id: "victreebelmega", name: "Victreebel-Mega", baseSpecies: "Victreebel", battleOnly: "Victreebel", abilities: ["Innards Out"] }, { id: "slowbro", name: "Slowbro", baseSpecies: "Slowbro", battleOnly: null, abilities: ["Oblivious", "Own Tempo", "Regenerator"] }, { id: "slowbromega", name: "Slowbro-Mega", baseSpecies: "Slowbro", battleOnly: "Slowbro", abilities: ["Shell Armor"] }, { id: "slowbrogalar", name: "Slowbro-Galar", baseSpecies: "Slowbro", battleOnly: null, abilities: ["Quick Draw", "Own Tempo", "Regenerator"] }, { id: "farfetchd", name: "Farfetch\u2019d", baseSpecies: "Farfetch\u2019d", battleOnly: null, abilities: ["Keen Eye", "Inner Focus", "Defiant"] }, { id: "gengar", name: "Gengar", baseSpecies: "Gengar", battleOnly: null, abilities: ["Cursed Body"] }, { id: "gengarmega", name: "Gengar-Mega", baseSpecies: "Gengar", battleOnly: "Gengar", abilities: ["Shadow Tag"] }, { id: "kangaskhan", name: "Kangaskhan", baseSpecies: "Kangaskhan", battleOnly: null, abilities: ["Early Bird", "Scrappy", "Inner Focus"] }, { id: "kangaskhanmega", name: "Kangaskhan-Mega", baseSpecies: "Kangaskhan", battleOnly: "Kangaskhan", abilities: ["Parental Bond"] }, { id: "starmie", name: "Starmie", baseSpecies: "Starmie", battleOnly: null, abilities: ["Illuminate", "Natural Cure", "Analytic"] }, { id: "starmiemega", name: "Starmie-Mega", baseSpecies: "Starmie", battleOnly: "Starmie", abilities: ["Huge Power"] }, { id: "mrmime", name: "Mr. Mime", baseSpecies: "Mr. Mime", battleOnly: null, abilities: ["Soundproof", "Filter", "Technician"] }, { id: "pinsir", name: "Pinsir", baseSpecies: "Pinsir", battleOnly: null, abilities: ["Hyper Cutter", "Mold Breaker", "Moxie"] }, { id: "pinsirmega", name: "Pinsir-Mega", baseSpecies: "Pinsir", battleOnly: "Pinsir", abilities: ["Aerilate"] }, { id: "tauros", name: "Tauros", baseSpecies: "Tauros", battleOnly: null, abilities: ["Intimidate", "Anger Point", "Sheer Force"] }, { id: "taurospaldeacombat", name: "Tauros-Paldea-Combat", baseSpecies: "Tauros", battleOnly: null, abilities: ["Intimidate", "Anger Point", "Cud Chew"] }, { id: "taurospaldeablaze", name: "Tauros-Paldea-Blaze", baseSpecies: "Tauros", battleOnly: null, abilities: ["Intimidate", "Anger Point", "Cud Chew"] }, { id: "taurospaldeaaqua", name: "Tauros-Paldea-Aqua", baseSpecies: "Tauros", battleOnly: null, abilities: ["Intimidate", "Anger Point", "Cud Chew"] }, { id: "gyarados", name: "Gyarados", baseSpecies: "Gyarados", battleOnly: null, abilities: ["Intimidate", "Moxie"] }, { id: "gyaradosmega", name: "Gyarados-Mega", baseSpecies: "Gyarados", battleOnly: "Gyarados", abilities: ["Mold Breaker"] }, { id: "ditto", name: "Ditto", baseSpecies: "Ditto", battleOnly: null, abilities: ["Limber", "Imposter"] }, { id: "vaporeon", name: "Vaporeon", baseSpecies: "Vaporeon", battleOnly: null, abilities: ["Water Absorb", "Hydration"] }, { id: "jolteon", name: "Jolteon", baseSpecies: "Jolteon", battleOnly: null, abilities: ["Volt Absorb", "Quick Feet"] }, { id: "flareon", name: "Flareon", baseSpecies: "Flareon", battleOnly: null, abilities: ["Flash Fire", "Guts"] }, { id: "aerodactyl", name: "Aerodactyl", baseSpecies: "Aerodactyl", battleOnly: null, abilities: ["Rock Head", "Pressure", "Unnerve"] }, { id: "aerodactylmega", name: "Aerodactyl-Mega", baseSpecies: "Aerodactyl", battleOnly: "Aerodactyl", abilities: ["Tough Claws"] }, { id: "snorlax", name: "Snorlax", baseSpecies: "Snorlax", battleOnly: null, abilities: ["Immunity", "Thick Fat", "Gluttony"] }, { id: "dragonite", name: "Dragonite", baseSpecies: "Dragonite", battleOnly: null, abilities: ["Inner Focus", "Multiscale"] }, { id: "dragonitemega", name: "Dragonite-Mega", baseSpecies: "Dragonite", battleOnly: "Dragonite", abilities: ["Multiscale"] }, { id: "meganium", name: "Meganium", baseSpecies: "Meganium", battleOnly: null, abilities: ["Overgrow", "Leaf Guard"] }, { id: "meganiummega", name: "Meganium-Mega", baseSpecies: "Meganium", battleOnly: "Meganium", abilities: ["Mega Sol"] }, { id: "typhlosion", name: "Typhlosion", baseSpecies: "Typhlosion", battleOnly: null, abilities: ["Blaze", "Flash Fire"] }, { id: "typhlosionhisui", name: "Typhlosion-Hisui", baseSpecies: "Typhlosion", battleOnly: null, abilities: ["Blaze", "Frisk"] }, { id: "feraligatr", name: "Feraligatr", baseSpecies: "Feraligatr", battleOnly: null, abilities: ["Torrent", "Sheer Force"] }, { id: "feraligatrmega", name: "Feraligatr-Mega", baseSpecies: "Feraligatr", battleOnly: "Feraligatr", abilities: ["Dragonize"] }, { id: "ariados", name: "Ariados", baseSpecies: "Ariados", battleOnly: null, abilities: ["Swarm", "Insomnia", "Sniper"] }, { id: "ampharos", name: "Ampharos", baseSpecies: "Ampharos", battleOnly: null, abilities: ["Static", "Plus"] }, { id: "ampharosmega", name: "Ampharos-Mega", baseSpecies: "Ampharos", battleOnly: "Ampharos", abilities: ["Mold Breaker"] }, { id: "azumarill", name: "Azumarill", baseSpecies: "Azumarill", battleOnly: null, abilities: ["Thick Fat", "Huge Power", "Sap Sipper"] }, { id: "politoed", name: "Politoed", baseSpecies: "Politoed", battleOnly: null, abilities: ["Water Absorb", "Damp", "Drizzle"] }, { id: "espeon", name: "Espeon", baseSpecies: "Espeon", battleOnly: null, abilities: ["Synchronize", "Magic Bounce"] }, { id: "umbreon", name: "Umbreon", baseSpecies: "Umbreon", battleOnly: null, abilities: ["Synchronize", "Inner Focus"] }, { id: "slowking", name: "Slowking", baseSpecies: "Slowking", battleOnly: null, abilities: ["Oblivious", "Own Tempo", "Regenerator"] }, { id: "slowkinggalar", name: "Slowking-Galar", baseSpecies: "Slowking", battleOnly: null, abilities: ["Curious Medicine", "Own Tempo", "Regenerator"] }, { id: "forretress", name: "Forretress", baseSpecies: "Forretress", battleOnly: null, abilities: ["Sturdy", "Overcoat"] }, { id: "steelix", name: "Steelix", baseSpecies: "Steelix", battleOnly: null, abilities: ["Rock Head", "Sturdy", "Sheer Force"] }, { id: "steelixmega", name: "Steelix-Mega", baseSpecies: "Steelix", battleOnly: "Steelix", abilities: ["Sand Force"] }, { id: "qwilfish", name: "Qwilfish", baseSpecies: "Qwilfish", battleOnly: null, abilities: ["Poison Point", "Swift Swim", "Intimidate"] }, { id: "scizor", name: "Scizor", baseSpecies: "Scizor", battleOnly: null, abilities: ["Swarm", "Technician", "Light Metal"] }, { id: "scizormega", name: "Scizor-Mega", baseSpecies: "Scizor", battleOnly: "Scizor", abilities: ["Technician"] }, { id: "heracross", name: "Heracross", baseSpecies: "Heracross", battleOnly: null, abilities: ["Swarm", "Guts", "Moxie"] }, { id: "heracrossmega", name: "Heracross-Mega", baseSpecies: "Heracross", battleOnly: "Heracross", abilities: ["Skill Link"] }, { id: "skarmory", name: "Skarmory", baseSpecies: "Skarmory", battleOnly: null, abilities: ["Keen Eye", "Sturdy", "Weak Armor"] }, { id: "skarmorymega", name: "Skarmory-Mega", baseSpecies: "Skarmory", battleOnly: "Skarmory", abilities: ["Stalwart"] }, { id: "houndoom", name: "Houndoom", baseSpecies: "Houndoom", battleOnly: null, abilities: ["Early Bird", "Flash Fire", "Unnerve"] }, { id: "houndoommega", name: "Houndoom-Mega", baseSpecies: "Houndoom", battleOnly: "Houndoom", abilities: ["Solar Power"] }, { id: "tyranitar", name: "Tyranitar", baseSpecies: "Tyranitar", battleOnly: null, abilities: ["Sand Stream", "Unnerve"] }, { id: "tyranitarmega", name: "Tyranitar-Mega", baseSpecies: "Tyranitar", battleOnly: "Tyranitar", abilities: ["Sand Stream"] }, { id: "sceptile", name: "Sceptile", baseSpecies: "Sceptile", battleOnly: null, abilities: ["Overgrow", "Unburden"] }, { id: "sceptilemega", name: "Sceptile-Mega", baseSpecies: "Sceptile", battleOnly: "Sceptile", abilities: ["Lightning Rod"] }, { id: "blaziken", name: "Blaziken", baseSpecies: "Blaziken", battleOnly: null, abilities: ["Blaze", "Speed Boost"] }, { id: "blazikenmega", name: "Blaziken-Mega", baseSpecies: "Blaziken", battleOnly: "Blaziken", abilities: ["Speed Boost"] }, { id: "swampert", name: "Swampert", baseSpecies: "Swampert", battleOnly: null, abilities: ["Torrent", "Damp"] }, { id: "swampertmega", name: "Swampert-Mega", baseSpecies: "Swampert", battleOnly: "Swampert", abilities: ["Swift Swim"] }, { id: "pelipper", name: "Pelipper", baseSpecies: "Pelipper", battleOnly: null, abilities: ["Keen Eye", "Drizzle", "Rain Dish"] }, { id: "gardevoir", name: "Gardevoir", baseSpecies: "Gardevoir", battleOnly: null, abilities: ["Synchronize", "Trace", "Telepathy"] }, { id: "gardevoirmega", name: "Gardevoir-Mega", baseSpecies: "Gardevoir", battleOnly: "Gardevoir", abilities: ["Pixilate"] }, { id: "sableye", name: "Sableye", baseSpecies: "Sableye", battleOnly: null, abilities: ["Keen Eye", "Stall", "Prankster"] }, { id: "sableyemega", name: "Sableye-Mega", baseSpecies: "Sableye", battleOnly: "Sableye", abilities: ["Magic Bounce"] }, { id: "mawile", name: "Mawile", baseSpecies: "Mawile", battleOnly: null, abilities: ["Hyper Cutter", "Intimidate", "Sheer Force"] }, { id: "mawilemega", name: "Mawile-Mega", baseSpecies: "Mawile", battleOnly: "Mawile", abilities: ["Huge Power"] }, { id: "aggron", name: "Aggron", baseSpecies: "Aggron", battleOnly: null, abilities: ["Sturdy", "Rock Head", "Heavy Metal"] }, { id: "aggronmega", name: "Aggron-Mega", baseSpecies: "Aggron", battleOnly: "Aggron", abilities: ["Filter"] }, { id: "medicham", name: "Medicham", baseSpecies: "Medicham", battleOnly: null, abilities: ["Pure Power", "Telepathy"] }, { id: "medichammega", name: "Medicham-Mega", baseSpecies: "Medicham", battleOnly: "Medicham", abilities: ["Pure Power"] }, { id: "manectric", name: "Manectric", baseSpecies: "Manectric", battleOnly: null, abilities: ["Static", "Lightning Rod", "Minus"] }, { id: "manectricmega", name: "Manectric-Mega", baseSpecies: "Manectric", battleOnly: "Manectric", abilities: ["Intimidate"] }, { id: "swalot", name: "Swalot", baseSpecies: "Swalot", battleOnly: null, abilities: ["Liquid Ooze", "Sticky Hold", "Gluttony"] }, { id: "sharpedo", name: "Sharpedo", baseSpecies: "Sharpedo", battleOnly: null, abilities: ["Rough Skin", "Speed Boost"] }, { id: "sharpedomega", name: "Sharpedo-Mega", baseSpecies: "Sharpedo", battleOnly: "Sharpedo", abilities: ["Strong Jaw"] }, { id: "camerupt", name: "Camerupt", baseSpecies: "Camerupt", battleOnly: null, abilities: ["Magma Armor", "Solid Rock", "Anger Point"] }, { id: "cameruptmega", name: "Camerupt-Mega", baseSpecies: "Camerupt", battleOnly: "Camerupt", abilities: ["Sheer Force"] }, { id: "torkoal", name: "Torkoal", baseSpecies: "Torkoal", battleOnly: null, abilities: ["White Smoke", "Drought", "Shell Armor"] }, { id: "grumpig", name: "Grumpig", baseSpecies: "Grumpig", battleOnly: null, abilities: ["Thick Fat", "Own Tempo", "Gluttony"] }, { id: "flygon", name: "Flygon", baseSpecies: "Flygon", battleOnly: null, abilities: ["Levitate"] }, { id: "altaria", name: "Altaria", baseSpecies: "Altaria", battleOnly: null, abilities: ["Natural Cure", "Cloud Nine"] }, { id: "altariamega", name: "Altaria-Mega", baseSpecies: "Altaria", battleOnly: "Altaria", abilities: ["Pixilate"] }, { id: "zangoose", name: "Zangoose", baseSpecies: "Zangoose", battleOnly: null, abilities: ["Immunity", "Toxic Boost"] }, { id: "seviper", name: "Seviper", baseSpecies: "Seviper", battleOnly: null, abilities: ["Shed Skin", "Infiltrator"] }, { id: "milotic", name: "Milotic", baseSpecies: "Milotic", battleOnly: null, abilities: ["Marvel Scale", "Competitive", "Cute Charm"] }, { id: "castform", name: "Castform", baseSpecies: "Castform", battleOnly: null, abilities: ["Forecast"] }, { id: "castformsunny", name: "Castform-Sunny", baseSpecies: "Castform", battleOnly: "Castform", abilities: ["Forecast"] }, { id: "castformrainy", name: "Castform-Rainy", baseSpecies: "Castform", battleOnly: "Castform", abilities: ["Forecast"] }, { id: "castformsnowy", name: "Castform-Snowy", baseSpecies: "Castform", battleOnly: "Castform", abilities: ["Forecast"] }, { id: "kecleon", name: "Kecleon", baseSpecies: "Kecleon", battleOnly: null, abilities: ["Color Change", "Protean"] }, { id: "banette", name: "Banette", baseSpecies: "Banette", battleOnly: null, abilities: ["Insomnia", "Frisk", "Cursed Body"] }, { id: "banettemega", name: "Banette-Mega", baseSpecies: "Banette", battleOnly: "Banette", abilities: ["Prankster"] }, { id: "chimecho", name: "Chimecho", baseSpecies: "Chimecho", battleOnly: null, abilities: ["Levitate"] }, { id: "chimechomega", name: "Chimecho-Mega", baseSpecies: "Chimecho", battleOnly: "Chimecho", abilities: ["Levitate"] }, { id: "absol", name: "Absol", baseSpecies: "Absol", battleOnly: null, abilities: ["Pressure", "Super Luck", "Justified"] }, { id: "absolmega", name: "Absol-Mega", baseSpecies: "Absol", battleOnly: "Absol", abilities: ["Magic Bounce"] }, { id: "absolmegaz", name: "Absol-Mega-Z", baseSpecies: "Absol", battleOnly: "Absol", abilities: ["Sharpness"] }, { id: "glalie", name: "Glalie", baseSpecies: "Glalie", battleOnly: null, abilities: ["Inner Focus", "Ice Body", "Moody"] }, { id: "glaliemega", name: "Glalie-Mega", baseSpecies: "Glalie", battleOnly: "Glalie", abilities: ["Refrigerate"] }, { id: "salamence", name: "Salamence", baseSpecies: "Salamence", battleOnly: null, abilities: ["Intimidate", "Moxie"] }, { id: "salamencemega", name: "Salamence-Mega", baseSpecies: "Salamence", battleOnly: "Salamence", abilities: ["Aerilate"] }, { id: "metagross", name: "Metagross", baseSpecies: "Metagross", battleOnly: null, abilities: ["Clear Body", "Light Metal"] }, { id: "metagrossmega", name: "Metagross-Mega", baseSpecies: "Metagross", battleOnly: "Metagross", abilities: ["Tough Claws"] }, { id: "regirock", name: "Regirock", baseSpecies: "Regirock", battleOnly: null, abilities: ["Clear Body", "Sturdy"] }, { id: "regice", name: "Regice", baseSpecies: "Regice", battleOnly: null, abilities: ["Clear Body", "Ice Body"] }, { id: "registeel", name: "Registeel", baseSpecies: "Registeel", battleOnly: null, abilities: ["Clear Body", "Light Metal"] }, { id: "latias", name: "Latias", baseSpecies: "Latias", battleOnly: null, abilities: ["Levitate"] }, { id: "latiasmega", name: "Latias-Mega", baseSpecies: "Latias", battleOnly: "Latias", abilities: ["Levitate"] }, { id: "latios", name: "Latios", baseSpecies: "Latios", battleOnly: null, abilities: ["Levitate"] }, { id: "latiosmega", name: "Latios-Mega", baseSpecies: "Latios", battleOnly: "Latios", abilities: ["Levitate"] }, { id: "torterra", name: "Torterra", baseSpecies: "Torterra", battleOnly: null, abilities: ["Overgrow", "Shell Armor"] }, { id: "infernape", name: "Infernape", baseSpecies: "Infernape", battleOnly: null, abilities: ["Blaze", "Iron Fist"] }, { id: "empoleon", name: "Empoleon", baseSpecies: "Empoleon", battleOnly: null, abilities: ["Torrent", "Competitive"] }, { id: "staraptor", name: "Staraptor", baseSpecies: "Staraptor", battleOnly: null, abilities: ["Intimidate", "Reckless"] }, { id: "staraptormega", name: "Staraptor-Mega", baseSpecies: "Staraptor", battleOnly: "Staraptor", abilities: ["Contrary"] }, { id: "luxray", name: "Luxray", baseSpecies: "Luxray", battleOnly: null, abilities: ["Rivalry", "Intimidate", "Guts"] }, { id: "roserade", name: "Roserade", baseSpecies: "Roserade", battleOnly: null, abilities: ["Natural Cure", "Poison Point", "Technician"] }, { id: "rampardos", name: "Rampardos", baseSpecies: "Rampardos", battleOnly: null, abilities: ["Mold Breaker", "Sheer Force"] }, { id: "bastiodon", name: "Bastiodon", baseSpecies: "Bastiodon", battleOnly: null, abilities: ["Sturdy", "Soundproof"] }, { id: "lopunny", name: "Lopunny", baseSpecies: "Lopunny", battleOnly: null, abilities: ["Cute Charm", "Klutz", "Limber"] }, { id: "lopunnymega", name: "Lopunny-Mega", baseSpecies: "Lopunny", battleOnly: "Lopunny", abilities: ["Scrappy"] }, { id: "spiritomb", name: "Spiritomb", baseSpecies: "Spiritomb", battleOnly: null, abilities: ["Pressure", "Infiltrator"] }, { id: "garchomp", name: "Garchomp", baseSpecies: "Garchomp", battleOnly: null, abilities: ["Sand Veil", "Rough Skin"] }, { id: "garchompmega", name: "Garchomp-Mega", baseSpecies: "Garchomp", battleOnly: "Garchomp", abilities: ["Sand Force"] }, { id: "garchompmegaz", name: "Garchomp-Mega-Z", baseSpecies: "Garchomp", battleOnly: "Garchomp", abilities: ["Levitate"] }, { id: "lucario", name: "Lucario", baseSpecies: "Lucario", battleOnly: null, abilities: ["Steadfast", "Inner Focus", "Justified"] }, { id: "lucariomega", name: "Lucario-Mega", baseSpecies: "Lucario", battleOnly: "Lucario", abilities: ["Adaptability"] }, { id: "lucariomegaz", name: "Lucario-Mega-Z", baseSpecies: "Lucario", battleOnly: "Lucario", abilities: ["Aura Guard"] }, { id: "hippowdon", name: "Hippowdon", baseSpecies: "Hippowdon", battleOnly: null, abilities: ["Sand Stream", "Sand Force"] }, { id: "toxicroak", name: "Toxicroak", baseSpecies: "Toxicroak", battleOnly: null, abilities: ["Anticipation", "Dry Skin", "Poison Touch"] }, { id: "abomasnow", name: "Abomasnow", baseSpecies: "Abomasnow", battleOnly: null, abilities: ["Snow Warning", "Soundproof"] }, { id: "abomasnowmega", name: "Abomasnow-Mega", baseSpecies: "Abomasnow", battleOnly: "Abomasnow", abilities: ["Snow Warning"] }, { id: "weavile", name: "Weavile", baseSpecies: "Weavile", battleOnly: null, abilities: ["Pressure", "Pickpocket"] }, { id: "rhyperior", name: "Rhyperior", baseSpecies: "Rhyperior", battleOnly: null, abilities: ["Lightning Rod", "Solid Rock", "Reckless"] }, { id: "leafeon", name: "Leafeon", baseSpecies: "Leafeon", battleOnly: null, abilities: ["Leaf Guard", "Chlorophyll"] }, { id: "glaceon", name: "Glaceon", baseSpecies: "Glaceon", battleOnly: null, abilities: ["Snow Cloak", "Ice Body"] }, { id: "gliscor", name: "Gliscor", baseSpecies: "Gliscor", battleOnly: null, abilities: ["Hyper Cutter", "Sand Veil", "Poison Heal"] }, { id: "mamoswine", name: "Mamoswine", baseSpecies: "Mamoswine", battleOnly: null, abilities: ["Oblivious", "Snow Cloak", "Thick Fat"] }, { id: "porygonz", name: "Porygon-Z", baseSpecies: "Porygon-Z", battleOnly: null, abilities: ["Adaptability", "Download", "Analytic"] }, { id: "gallade", name: "Gallade", baseSpecies: "Gallade", battleOnly: null, abilities: ["Steadfast", "Sharpness", "Justified"] }, { id: "gallademega", name: "Gallade-Mega", baseSpecies: "Gallade", battleOnly: "Gallade", abilities: ["Inner Focus"] }, { id: "froslass", name: "Froslass", baseSpecies: "Froslass", battleOnly: null, abilities: ["Snow Cloak", "Cursed Body"] }, { id: "froslassmega", name: "Froslass-Mega", baseSpecies: "Froslass", battleOnly: "Froslass", abilities: ["Snow Warning"] }, { id: "rotom", name: "Rotom", baseSpecies: "Rotom", battleOnly: null, abilities: ["Levitate"] }, { id: "rotomheat", name: "Rotom-Heat", baseSpecies: "Rotom", battleOnly: null, abilities: ["Levitate"] }, { id: "rotomwash", name: "Rotom-Wash", baseSpecies: "Rotom", battleOnly: null, abilities: ["Levitate"] }, { id: "rotomfrost", name: "Rotom-Frost", baseSpecies: "Rotom", battleOnly: null, abilities: ["Levitate"] }, { id: "rotomfan", name: "Rotom-Fan", baseSpecies: "Rotom", battleOnly: null, abilities: ["Levitate"] }, { id: "rotommow", name: "Rotom-Mow", baseSpecies: "Rotom", battleOnly: null, abilities: ["Levitate"] }, { id: "heatran", name: "Heatran", baseSpecies: "Heatran", battleOnly: null, abilities: ["Flash Fire", "Flame Body"] }, { id: "heatranmega", name: "Heatran-Mega", baseSpecies: "Heatran", battleOnly: "Heatran", abilities: ["Water Compaction"] }, { id: "regigigas", name: "Regigigas", baseSpecies: "Regigigas", battleOnly: null, abilities: ["Slow Start"] }, { id: "serperior", name: "Serperior", baseSpecies: "Serperior", battleOnly: null, abilities: ["Overgrow", "Contrary"] }, { id: "emboar", name: "Emboar", baseSpecies: "Emboar", battleOnly: null, abilities: ["Blaze", "Reckless"] }, { id: "emboarmega", name: "Emboar-Mega", baseSpecies: "Emboar", battleOnly: "Emboar", abilities: ["Mold Breaker"] }, { id: "samurott", name: "Samurott", baseSpecies: "Samurott", battleOnly: null, abilities: ["Torrent", "Shell Armor"] }, { id: "samurotthisui", name: "Samurott-Hisui", baseSpecies: "Samurott", battleOnly: null, abilities: ["Torrent", "Sharpness"] }, { id: "watchog", name: "Watchog", baseSpecies: "Watchog", battleOnly: null, abilities: ["Illuminate", "Keen Eye", "Analytic"] }, { id: "liepard", name: "Liepard", baseSpecies: "Liepard", battleOnly: null, abilities: ["Limber", "Unburden", "Prankster"] }, { id: "simisage", name: "Simisage", baseSpecies: "Simisage", battleOnly: null, abilities: ["Gluttony", "Overgrow"] }, { id: "simisear", name: "Simisear", baseSpecies: "Simisear", battleOnly: null, abilities: ["Gluttony", "Blaze"] }, { id: "simipour", name: "Simipour", baseSpecies: "Simipour", battleOnly: null, abilities: ["Gluttony", "Torrent"] }, { id: "musharna", name: "Musharna", baseSpecies: "Musharna", battleOnly: null, abilities: ["Forewarn", "Synchronize", "Telepathy"] }, { id: "excadrill", name: "Excadrill", baseSpecies: "Excadrill", battleOnly: null, abilities: ["Sand Rush", "Sand Force", "Mold Breaker"] }, { id: "excadrillmega", name: "Excadrill-Mega", baseSpecies: "Excadrill", battleOnly: "Excadrill", abilities: ["Piercing Drill"] }, { id: "audino", name: "Audino", baseSpecies: "Audino", battleOnly: null, abilities: ["Healer", "Regenerator", "Klutz"] }, { id: "audinomega", name: "Audino-Mega", baseSpecies: "Audino", battleOnly: "Audino", abilities: ["Healer"] }, { id: "conkeldurr", name: "Conkeldurr", baseSpecies: "Conkeldurr", battleOnly: null, abilities: ["Guts", "Sheer Force", "Iron Fist"] }, { id: "scolipede", name: "Scolipede", baseSpecies: "Scolipede", battleOnly: null, abilities: ["Poison Point", "Swarm", "Speed Boost"] }, { id: "scolipedemega", name: "Scolipede-Mega", baseSpecies: "Scolipede", battleOnly: "Scolipede", abilities: ["Shell Armor"] }, { id: "whimsicott", name: "Whimsicott", baseSpecies: "Whimsicott", battleOnly: null, abilities: ["Prankster", "Infiltrator", "Chlorophyll"] }, { id: "krookodile", name: "Krookodile", baseSpecies: "Krookodile", battleOnly: null, abilities: ["Intimidate", "Moxie", "Anger Point"] }, { id: "scrafty", name: "Scrafty", baseSpecies: "Scrafty", battleOnly: null, abilities: ["Shed Skin", "Moxie", "Intimidate"] }, { id: "scraftymega", name: "Scrafty-Mega", baseSpecies: "Scrafty", battleOnly: "Scrafty", abilities: ["Intimidate"] }, { id: "cofagrigus", name: "Cofagrigus", baseSpecies: "Cofagrigus", battleOnly: null, abilities: ["Mummy"] }, { id: "garbodor", name: "Garbodor", baseSpecies: "Garbodor", battleOnly: null, abilities: ["Stench", "Weak Armor", "Aftermath"] }, { id: "zoroark", name: "Zoroark", baseSpecies: "Zoroark", battleOnly: null, abilities: ["Illusion"] }, { id: "zoroarkhisui", name: "Zoroark-Hisui", baseSpecies: "Zoroark", battleOnly: null, abilities: ["Illusion"] }, { id: "reuniclus", name: "Reuniclus", baseSpecies: "Reuniclus", battleOnly: null, abilities: ["Overcoat", "Magic Guard", "Regenerator"] }, { id: "vanilluxe", name: "Vanilluxe", baseSpecies: "Vanilluxe", battleOnly: null, abilities: ["Ice Body", "Snow Warning", "Weak Armor"] }, { id: "emolga", name: "Emolga", baseSpecies: "Emolga", battleOnly: null, abilities: ["Static", "Motor Drive"] }, { id: "eelektross", name: "Eelektross", baseSpecies: "Eelektross", battleOnly: null, abilities: ["Levitate"] }, { id: "eelektrossmega", name: "Eelektross-Mega", baseSpecies: "Eelektross", battleOnly: "Eelektross", abilities: ["Eelevate"] }, { id: "chandelure", name: "Chandelure", baseSpecies: "Chandelure", battleOnly: null, abilities: ["Flash Fire", "Flame Body", "Infiltrator"] }, { id: "chandeluremega", name: "Chandelure-Mega", baseSpecies: "Chandelure", battleOnly: "Chandelure", abilities: ["Infiltrator"] }, { id: "beartic", name: "Beartic", baseSpecies: "Beartic", battleOnly: null, abilities: ["Snow Cloak", "Slush Rush", "Swift Swim"] }, { id: "cryogonal", name: "Cryogonal", baseSpecies: "Cryogonal", battleOnly: null, abilities: ["Levitate"] }, { id: "stunfisk", name: "Stunfisk", baseSpecies: "Stunfisk", battleOnly: null, abilities: ["Static", "Limber", "Sand Veil"] }, { id: "stunfiskgalar", name: "Stunfisk-Galar", baseSpecies: "Stunfisk", battleOnly: null, abilities: ["Mimicry"] }, { id: "golurk", name: "Golurk", baseSpecies: "Golurk", battleOnly: null, abilities: ["Iron Fist", "Klutz", "No Guard"] }, { id: "golurkmega", name: "Golurk-Mega", baseSpecies: "Golurk", battleOnly: "Golurk", abilities: ["Unseen Fist"] }, { id: "hydreigon", name: "Hydreigon", baseSpecies: "Hydreigon", battleOnly: null, abilities: ["Levitate"] }, { id: "volcarona", name: "Volcarona", baseSpecies: "Volcarona", battleOnly: null, abilities: ["Flame Body", "Swarm"] }, { id: "cobalion", name: "Cobalion", baseSpecies: "Cobalion", battleOnly: null, abilities: ["Justified"] }, { id: "terrakion", name: "Terrakion", baseSpecies: "Terrakion", battleOnly: null, abilities: ["Justified"] }, { id: "virizion", name: "Virizion", baseSpecies: "Virizion", battleOnly: null, abilities: ["Justified"] }, { id: "chesnaught", name: "Chesnaught", baseSpecies: "Chesnaught", battleOnly: null, abilities: ["Overgrow", "Bulletproof"] }, { id: "chesnaughtmega", name: "Chesnaught-Mega", baseSpecies: "Chesnaught", battleOnly: "Chesnaught", abilities: ["Bulletproof"] }, { id: "delphox", name: "Delphox", baseSpecies: "Delphox", battleOnly: null, abilities: ["Blaze", "Magician"] }, { id: "delphoxmega", name: "Delphox-Mega", baseSpecies: "Delphox", battleOnly: "Delphox", abilities: ["Levitate"] }, { id: "greninja", name: "Greninja", baseSpecies: "Greninja", battleOnly: null, abilities: ["Torrent", "Protean", "Battle Bond"] }, { id: "greninjabond", name: "Greninja-Bond", baseSpecies: "Greninja", battleOnly: null, abilities: ["Battle Bond"] }, { id: "greninjamega", name: "Greninja-Mega", baseSpecies: "Greninja", battleOnly: "Greninja", abilities: ["Protean"] }, { id: "diggersby", name: "Diggersby", baseSpecies: "Diggersby", battleOnly: null, abilities: ["Pickup", "Cheek Pouch", "Huge Power"] }, { id: "talonflame", name: "Talonflame", baseSpecies: "Talonflame", battleOnly: null, abilities: ["Flame Body", "Gale Wings"] }, { id: "vivillon", name: "Vivillon", baseSpecies: "Vivillon", battleOnly: null, abilities: ["Shield Dust", "Compound Eyes", "Friend Guard"] }, { id: "vivillonicysnow", name: "Vivillon-Icy Snow", baseSpecies: "Vivillon", battleOnly: null, abilities: ["Shield Dust", "Compound Eyes", "Friend Guard"] }, { id: "vivillonpolar", name: "Vivillon-Polar", baseSpecies: "Vivillon", battleOnly: null, abilities: ["Shield Dust", "Compound Eyes", "Friend Guard"] }, { id: "vivillontundra", name: "Vivillon-Tundra", baseSpecies: "Vivillon", battleOnly: null, abilities: ["Shield Dust", "Compound Eyes", "Friend Guard"] }, { id: "vivilloncontinental", name: "Vivillon-Continental", baseSpecies: "Vivillon", battleOnly: null, abilities: ["Shield Dust", "Compound Eyes", "Friend Guard"] }, { id: "vivillongarden", name: "Vivillon-Garden", baseSpecies: "Vivillon", battleOnly: null, abilities: ["Shield Dust", "Compound Eyes", "Friend Guard"] }, { id: "vivillonelegant", name: "Vivillon-Elegant", baseSpecies: "Vivillon", battleOnly: null, abilities: ["Shield Dust", "Compound Eyes", "Friend Guard"] }, { id: "vivillonmodern", name: "Vivillon-Modern", baseSpecies: "Vivillon", battleOnly: null, abilities: ["Shield Dust", "Compound Eyes", "Friend Guard"] }, { id: "vivillonmarine", name: "Vivillon-Marine", baseSpecies: "Vivillon", battleOnly: null, abilities: ["Shield Dust", "Compound Eyes", "Friend Guard"] }, { id: "vivillonarchipelago", name: "Vivillon-Archipelago", baseSpecies: "Vivillon", battleOnly: null, abilities: ["Shield Dust", "Compound Eyes", "Friend Guard"] }, { id: "vivillonhighplains", name: "Vivillon-High Plains", baseSpecies: "Vivillon", battleOnly: null, abilities: ["Shield Dust", "Compound Eyes", "Friend Guard"] }, { id: "vivillonsandstorm", name: "Vivillon-Sandstorm", baseSpecies: "Vivillon", battleOnly: null, abilities: ["Shield Dust", "Compound Eyes", "Friend Guard"] }, { id: "vivillonriver", name: "Vivillon-River", baseSpecies: "Vivillon", battleOnly: null, abilities: ["Shield Dust", "Compound Eyes", "Friend Guard"] }, { id: "vivillonmonsoon", name: "Vivillon-Monsoon", baseSpecies: "Vivillon", battleOnly: null, abilities: ["Shield Dust", "Compound Eyes", "Friend Guard"] }, { id: "vivillonsavanna", name: "Vivillon-Savanna", baseSpecies: "Vivillon", battleOnly: null, abilities: ["Shield Dust", "Compound Eyes", "Friend Guard"] }, { id: "vivillonsun", name: "Vivillon-Sun", baseSpecies: "Vivillon", battleOnly: null, abilities: ["Shield Dust", "Compound Eyes", "Friend Guard"] }, { id: "vivillonocean", name: "Vivillon-Ocean", baseSpecies: "Vivillon", battleOnly: null, abilities: ["Shield Dust", "Compound Eyes", "Friend Guard"] }, { id: "vivillonjungle", name: "Vivillon-Jungle", baseSpecies: "Vivillon", battleOnly: null, abilities: ["Shield Dust", "Compound Eyes", "Friend Guard"] }, { id: "vivillonfancy", name: "Vivillon-Fancy", baseSpecies: "Vivillon", battleOnly: null, abilities: ["Shield Dust", "Compound Eyes", "Friend Guard"] }, { id: "vivillonpokeball", name: "Vivillon-Pokeball", baseSpecies: "Vivillon", battleOnly: null, abilities: ["Shield Dust", "Compound Eyes", "Friend Guard"] }, { id: "pyroar", name: "Pyroar", baseSpecies: "Pyroar", battleOnly: null, abilities: ["Rivalry", "Unnerve", "Moxie"] }, { id: "pyroarmega", name: "Pyroar-Mega", baseSpecies: "Pyroar", battleOnly: "Pyroar", abilities: ["Fire Mane"] }, { id: "floetteeternal", name: "Floette-Eternal", baseSpecies: "Floette", battleOnly: null, abilities: ["Flower Veil", "Symbiosis"] }, { id: "floettemega", name: "Floette-Mega", baseSpecies: "Floette", battleOnly: "Floette-Eternal", abilities: ["Fairy Aura"] }, { id: "florges", name: "Florges", baseSpecies: "Florges", battleOnly: null, abilities: ["Flower Veil", "Symbiosis"] }, { id: "gogoat", name: "Gogoat", baseSpecies: "Gogoat", battleOnly: null, abilities: ["Sap Sipper", "Grass Pelt"] }, { id: "pangoro", name: "Pangoro", baseSpecies: "Pangoro", battleOnly: null, abilities: ["Iron Fist", "Mold Breaker", "Scrappy"] }, { id: "furfrou", name: "Furfrou", baseSpecies: "Furfrou", battleOnly: null, abilities: ["Fur Coat"] }, { id: "meowstic", name: "Meowstic", baseSpecies: "Meowstic", battleOnly: null, abilities: ["Keen Eye", "Infiltrator", "Prankster"] }, { id: "meowsticf", name: "Meowstic-F", baseSpecies: "Meowstic", battleOnly: null, abilities: ["Keen Eye", "Infiltrator", "Competitive"] }, { id: "meowsticmmega", name: "Meowstic-M-Mega", baseSpecies: "Meowstic", battleOnly: "Meowstic", abilities: ["Trace"] }, { id: "meowsticfmega", name: "Meowstic-F-Mega", baseSpecies: "Meowstic", battleOnly: "Meowstic-F", abilities: ["Trace"] }, { id: "aegislash", name: "Aegislash", baseSpecies: "Aegislash", battleOnly: null, abilities: ["Stance Change"] }, { id: "aegislashblade", name: "Aegislash-Blade", baseSpecies: "Aegislash", battleOnly: "Aegislash", abilities: ["Stance Change"] }, { id: "aromatisse", name: "Aromatisse", baseSpecies: "Aromatisse", battleOnly: null, abilities: ["Healer", "Aroma Veil"] }, { id: "slurpuff", name: "Slurpuff", baseSpecies: "Slurpuff", battleOnly: null, abilities: ["Sweet Veil", "Unburden"] }, { id: "malamar", name: "Malamar", baseSpecies: "Malamar", battleOnly: null, abilities: ["Contrary", "Suction Cups", "Infiltrator"] }, { id: "malamarmega", name: "Malamar-Mega", baseSpecies: "Malamar", battleOnly: "Malamar", abilities: ["Contrary"] }, { id: "barbaracle", name: "Barbaracle", baseSpecies: "Barbaracle", battleOnly: null, abilities: ["Tough Claws", "Sniper", "Pickpocket"] }, { id: "barbaraclemega", name: "Barbaracle-Mega", baseSpecies: "Barbaracle", battleOnly: "Barbaracle", abilities: ["Tough Claws"] }, { id: "dragalge", name: "Dragalge", baseSpecies: "Dragalge", battleOnly: null, abilities: ["Poison Point", "Poison Touch", "Adaptability"] }, { id: "dragalgemega", name: "Dragalge-Mega", baseSpecies: "Dragalge", battleOnly: "Dragalge", abilities: ["Regenerator"] }, { id: "clawitzer", name: "Clawitzer", baseSpecies: "Clawitzer", battleOnly: null, abilities: ["Mega Launcher"] }, { id: "heliolisk", name: "Heliolisk", baseSpecies: "Heliolisk", battleOnly: null, abilities: ["Dry Skin", "Sand Veil", "Solar Power"] }, { id: "tyrantrum", name: "Tyrantrum", baseSpecies: "Tyrantrum", battleOnly: null, abilities: ["Strong Jaw", "Rock Head"] }, { id: "aurorus", name: "Aurorus", baseSpecies: "Aurorus", battleOnly: null, abilities: ["Refrigerate", "Snow Warning"] }, { id: "sylveon", name: "Sylveon", baseSpecies: "Sylveon", battleOnly: null, abilities: ["Cute Charm", "Pixilate"] }, { id: "hawlucha", name: "Hawlucha", baseSpecies: "Hawlucha", battleOnly: null, abilities: ["Limber", "Unburden", "Mold Breaker"] }, { id: "hawluchamega", name: "Hawlucha-Mega", baseSpecies: "Hawlucha", battleOnly: "Hawlucha", abilities: ["No Guard"] }, { id: "dedenne", name: "Dedenne", baseSpecies: "Dedenne", battleOnly: null, abilities: ["Cheek Pouch", "Pickup", "Plus"] }, { id: "goodra", name: "Goodra", baseSpecies: "Goodra", battleOnly: null, abilities: ["Sap Sipper", "Hydration", "Gooey"] }, { id: "goodrahisui", name: "Goodra-Hisui", baseSpecies: "Goodra", battleOnly: null, abilities: ["Sap Sipper", "Shell Armor", "Gooey"] }, { id: "klefki", name: "Klefki", baseSpecies: "Klefki", battleOnly: null, abilities: ["Prankster", "Magician"] }, { id: "trevenant", name: "Trevenant", baseSpecies: "Trevenant", battleOnly: null, abilities: ["Natural Cure", "Frisk", "Harvest"] }, { id: "gourgeist", name: "Gourgeist", baseSpecies: "Gourgeist", battleOnly: null, abilities: ["Pickup", "Frisk", "Insomnia"] }, { id: "gourgeistsmall", name: "Gourgeist-Small", baseSpecies: "Gourgeist", battleOnly: null, abilities: ["Pickup", "Frisk", "Insomnia"] }, { id: "gourgeistlarge", name: "Gourgeist-Large", baseSpecies: "Gourgeist", battleOnly: null, abilities: ["Pickup", "Frisk", "Insomnia"] }, { id: "gourgeistsuper", name: "Gourgeist-Super", baseSpecies: "Gourgeist", battleOnly: null, abilities: ["Pickup", "Frisk", "Insomnia"] }, { id: "avalugg", name: "Avalugg", baseSpecies: "Avalugg", battleOnly: null, abilities: ["Own Tempo", "Ice Body", "Sturdy"] }, { id: "avalugghisui", name: "Avalugg-Hisui", baseSpecies: "Avalugg", battleOnly: null, abilities: ["Strong Jaw", "Ice Body", "Sturdy"] }, { id: "noivern", name: "Noivern", baseSpecies: "Noivern", battleOnly: null, abilities: ["Frisk", "Infiltrator", "Telepathy"] }, { id: "decidueye", name: "Decidueye", baseSpecies: "Decidueye", battleOnly: null, abilities: ["Overgrow", "Long Reach"] }, { id: "decidueyehisui", name: "Decidueye-Hisui", baseSpecies: "Decidueye", battleOnly: null, abilities: ["Overgrow", "Scrappy"] }, { id: "incineroar", name: "Incineroar", baseSpecies: "Incineroar", battleOnly: null, abilities: ["Blaze", "Intimidate"] }, { id: "primarina", name: "Primarina", baseSpecies: "Primarina", battleOnly: null, abilities: ["Torrent", "Liquid Voice"] }, { id: "toucannon", name: "Toucannon", baseSpecies: "Toucannon", battleOnly: null, abilities: ["Keen Eye", "Skill Link", "Sheer Force"] }, { id: "crabominable", name: "Crabominable", baseSpecies: "Crabominable", battleOnly: null, abilities: ["Hyper Cutter", "Iron Fist", "Anger Point"] }, { id: "crabominablemega", name: "Crabominable-Mega", baseSpecies: "Crabominable", battleOnly: "Crabominable", abilities: ["Iron Fist"] }, { id: "lycanroc", name: "Lycanroc", baseSpecies: "Lycanroc", battleOnly: null, abilities: ["Keen Eye", "Sand Rush", "Steadfast"] }, { id: "lycanrocmidnight", name: "Lycanroc-Midnight", baseSpecies: "Lycanroc", battleOnly: null, abilities: ["Keen Eye", "Vital Spirit", "No Guard"] }, { id: "lycanrocdusk", name: "Lycanroc-Dusk", baseSpecies: "Lycanroc", battleOnly: null, abilities: ["Tough Claws"] }, { id: "toxapex", name: "Toxapex", baseSpecies: "Toxapex", battleOnly: null, abilities: ["Merciless", "Limber", "Regenerator"] }, { id: "mudsdale", name: "Mudsdale", baseSpecies: "Mudsdale", battleOnly: null, abilities: ["Own Tempo", "Stamina", "Inner Focus"] }, { id: "araquanid", name: "Araquanid", baseSpecies: "Araquanid", battleOnly: null, abilities: ["Water Bubble", "Water Absorb"] }, { id: "salazzle", name: "Salazzle", baseSpecies: "Salazzle", battleOnly: null, abilities: ["Corrosion", "Oblivious"] }, { id: "tsareena", name: "Tsareena", baseSpecies: "Tsareena", battleOnly: null, abilities: ["Leaf Guard", "Queenly Majesty", "Sweet Veil"] }, { id: "oranguru", name: "Oranguru", baseSpecies: "Oranguru", battleOnly: null, abilities: ["Inner Focus", "Telepathy", "Symbiosis"] }, { id: "passimian", name: "Passimian", baseSpecies: "Passimian", battleOnly: null, abilities: ["Receiver", "Defiant"] }, { id: "golisopod", name: "Golisopod", baseSpecies: "Golisopod", battleOnly: null, abilities: ["Emergency Exit"] }, { id: "golisopodmega", name: "Golisopod-Mega", baseSpecies: "Golisopod", battleOnly: "Golisopod", abilities: ["Tough Claws"] }, { id: "mimikyu", name: "Mimikyu", baseSpecies: "Mimikyu", battleOnly: null, abilities: ["Disguise"] }, { id: "mimikyubusted", name: "Mimikyu-Busted", baseSpecies: "Mimikyu", battleOnly: "Mimikyu", abilities: ["Disguise"] }, { id: "drampa", name: "Drampa", baseSpecies: "Drampa", battleOnly: null, abilities: ["Berserk", "Sap Sipper", "Cloud Nine"] }, { id: "drampamega", name: "Drampa-Mega", baseSpecies: "Drampa", battleOnly: "Drampa", abilities: ["Berserk"] }, { id: "kommoo", name: "Kommo-o", baseSpecies: "Kommo-o", battleOnly: null, abilities: ["Bulletproof", "Soundproof", "Overcoat"] }, { id: "rillaboom", name: "Rillaboom", baseSpecies: "Rillaboom", battleOnly: null, abilities: ["Overgrow", "Grassy Surge"] }, { id: "cinderace", name: "Cinderace", baseSpecies: "Cinderace", battleOnly: null, abilities: ["Blaze", "Libero"] }, { id: "inteleon", name: "Inteleon", baseSpecies: "Inteleon", battleOnly: null, abilities: ["Torrent", "Sniper"] }, { id: "corviknight", name: "Corviknight", baseSpecies: "Corviknight", battleOnly: null, abilities: ["Pressure", "Unnerve", "Mirror Armor"] }, { id: "thievul", name: "Thievul", baseSpecies: "Thievul", battleOnly: null, abilities: ["Run Away", "Unburden", "Stakeout"] }, { id: "flapple", name: "Flapple", baseSpecies: "Flapple", battleOnly: null, abilities: ["Ripen", "Gluttony", "Hustle"] }, { id: "appletun", name: "Appletun", baseSpecies: "Appletun", battleOnly: null, abilities: ["Ripen", "Gluttony", "Thick Fat"] }, { id: "sandaconda", name: "Sandaconda", baseSpecies: "Sandaconda", battleOnly: null, abilities: ["Sand Spit", "Shed Skin", "Sand Veil"] }, { id: "toxtricity", name: "Toxtricity", baseSpecies: "Toxtricity", battleOnly: null, abilities: ["Punk Rock", "Plus", "Technician"] }, { id: "toxtricitylowkey", name: "Toxtricity-Low-Key", baseSpecies: "Toxtricity", battleOnly: null, abilities: ["Punk Rock", "Minus", "Technician"] }, { id: "grapploct", name: "Grapploct", baseSpecies: "Grapploct", battleOnly: null, abilities: ["Limber", "Technician"] }, { id: "polteageist", name: "Polteageist", baseSpecies: "Polteageist", battleOnly: null, abilities: ["Weak Armor", "Cursed Body"] }, { id: "polteageistantique", name: "Polteageist-Antique", baseSpecies: "Polteageist", battleOnly: null, abilities: ["Weak Armor", "Cursed Body"] }, { id: "hatterene", name: "Hatterene", baseSpecies: "Hatterene", battleOnly: null, abilities: ["Healer", "Anticipation", "Magic Bounce"] }, { id: "grimmsnarl", name: "Grimmsnarl", baseSpecies: "Grimmsnarl", battleOnly: null, abilities: ["Prankster", "Frisk", "Pickpocket"] }, { id: "perrserker", name: "Perrserker", baseSpecies: "Perrserker", battleOnly: null, abilities: ["Battle Armor", "Tough Claws", "Steely Spirit"] }, { id: "sirfetchd", name: "Sirfetch\u2019d", baseSpecies: "Sirfetch\u2019d", battleOnly: null, abilities: ["Steadfast", "Scrappy"] }, { id: "mrrime", name: "Mr. Rime", baseSpecies: "Mr. Rime", battleOnly: null, abilities: ["Tangled Feet", "Screen Cleaner", "Ice Body"] }, { id: "runerigus", name: "Runerigus", baseSpecies: "Runerigus", battleOnly: null, abilities: ["Wandering Spirit"] }, { id: "alcremie", name: "Alcremie", baseSpecies: "Alcremie", battleOnly: null, abilities: ["Sweet Veil", "Aroma Veil"] }, { id: "alcremierubycream", name: "Alcremie-Ruby-Cream", baseSpecies: "Alcremie", battleOnly: null, abilities: ["Sweet Veil", "Aroma Veil"] }, { id: "alcremiematchacream", name: "Alcremie-Matcha-Cream", baseSpecies: "Alcremie", battleOnly: null, abilities: ["Sweet Veil", "Aroma Veil"] }, { id: "alcremiemintcream", name: "Alcremie-Mint-Cream", baseSpecies: "Alcremie", battleOnly: null, abilities: ["Sweet Veil", "Aroma Veil"] }, { id: "alcremielemoncream", name: "Alcremie-Lemon-Cream", baseSpecies: "Alcremie", battleOnly: null, abilities: ["Sweet Veil", "Aroma Veil"] }, { id: "alcremierubyswirl", name: "Alcremie-Ruby-Swirl", baseSpecies: "Alcremie", battleOnly: null, abilities: ["Sweet Veil", "Aroma Veil"] }, { id: "alcremiecaramelswirl", name: "Alcremie-Caramel-Swirl", baseSpecies: "Alcremie", battleOnly: null, abilities: ["Sweet Veil", "Aroma Veil"] }, { id: "alcremierainbowswirl", name: "Alcremie-Rainbow-Swirl", baseSpecies: "Alcremie", battleOnly: null, abilities: ["Sweet Veil", "Aroma Veil"] }, { id: "falinks", name: "Falinks", baseSpecies: "Falinks", battleOnly: null, abilities: ["Battle Armor", "Defiant"] }, { id: "falinksmega", name: "Falinks-Mega", baseSpecies: "Falinks", battleOnly: "Falinks", abilities: ["Defiant"] }, { id: "pincurchin", name: "Pincurchin", baseSpecies: "Pincurchin", battleOnly: null, abilities: ["Lightning Rod", "Electric Surge"] }, { id: "indeedee", name: "Indeedee", baseSpecies: "Indeedee", battleOnly: null, abilities: ["Inner Focus", "Synchronize", "Psychic Surge"] }, { id: "indeedeef", name: "Indeedee-F", baseSpecies: "Indeedee", battleOnly: null, abilities: ["Own Tempo", "Synchronize", "Psychic Surge"] }, { id: "morpeko", name: "Morpeko", baseSpecies: "Morpeko", battleOnly: null, abilities: ["Hunger Switch"] }, { id: "morpekohangry", name: "Morpeko-Hangry", baseSpecies: "Morpeko", battleOnly: "Morpeko", abilities: ["Hunger Switch"] }, { id: "dragapult", name: "Dragapult", baseSpecies: "Dragapult", battleOnly: null, abilities: ["Clear Body", "Infiltrator", "Cursed Body"] }, { id: "regieleki", name: "Regieleki", baseSpecies: "Regieleki", battleOnly: null, abilities: ["Transistor"] }, { id: "regidrago", name: "Regidrago", baseSpecies: "Regidrago", battleOnly: null, abilities: ["Dragon's Maw"] }, { id: "wyrdeer", name: "Wyrdeer", baseSpecies: "Wyrdeer", battleOnly: null, abilities: ["Intimidate", "Frisk", "Sap Sipper"] }, { id: "kleavor", name: "Kleavor", baseSpecies: "Kleavor", battleOnly: null, abilities: ["Swarm", "Sheer Force", "Sharpness"] }, { id: "basculegion", name: "Basculegion", baseSpecies: "Basculegion", battleOnly: null, abilities: ["Swift Swim", "Adaptability", "Mold Breaker"] }, { id: "basculegionf", name: "Basculegion-F", baseSpecies: "Basculegion", battleOnly: null, abilities: ["Swift Swim", "Adaptability", "Mold Breaker"] }, { id: "sneasler", name: "Sneasler", baseSpecies: "Sneasler", battleOnly: null, abilities: ["Pressure", "Unburden", "Poison Touch"] }, { id: "overqwil", name: "Overqwil", baseSpecies: "Overqwil", battleOnly: null, abilities: ["Poison Point", "Swift Swim", "Intimidate"] }, { id: "meowscarada", name: "Meowscarada", baseSpecies: "Meowscarada", battleOnly: null, abilities: ["Overgrow", "Protean"] }, { id: "skeledirge", name: "Skeledirge", baseSpecies: "Skeledirge", battleOnly: null, abilities: ["Blaze", "Unaware"] }, { id: "quaquaval", name: "Quaquaval", baseSpecies: "Quaquaval", battleOnly: null, abilities: ["Torrent", "Moxie"] }, { id: "pawmot", name: "Pawmot", baseSpecies: "Pawmot", battleOnly: null, abilities: ["Volt Absorb", "Natural Cure", "Iron Fist"] }, { id: "maushold", name: "Maushold", baseSpecies: "Maushold", battleOnly: null, abilities: ["Friend Guard", "Cheek Pouch", "Technician"] }, { id: "mausholdfour", name: "Maushold-Four", baseSpecies: "Maushold", battleOnly: null, abilities: ["Friend Guard", "Cheek Pouch", "Technician"] }, { id: "arboliva", name: "Arboliva", baseSpecies: "Arboliva", battleOnly: null, abilities: ["Seed Sower", "Harvest"] }, { id: "squawkabilly", name: "Squawkabilly", baseSpecies: "Squawkabilly", battleOnly: null, abilities: ["Intimidate", "Hustle", "Guts"] }, { id: "squawkabillyblue", name: "Squawkabilly-Blue", baseSpecies: "Squawkabilly", battleOnly: null, abilities: ["Intimidate", "Hustle", "Guts"] }, { id: "squawkabillyyellow", name: "Squawkabilly-Yellow", baseSpecies: "Squawkabilly", battleOnly: null, abilities: ["Intimidate", "Hustle", "Sheer Force"] }, { id: "squawkabillywhite", name: "Squawkabilly-White", baseSpecies: "Squawkabilly", battleOnly: null, abilities: ["Intimidate", "Hustle", "Sheer Force"] }, { id: "garganacl", name: "Garganacl", baseSpecies: "Garganacl", battleOnly: null, abilities: ["Purifying Salt", "Sturdy", "Clear Body"] }, { id: "armarouge", name: "Armarouge", baseSpecies: "Armarouge", battleOnly: null, abilities: ["Flash Fire", "Weak Armor"] }, { id: "ceruledge", name: "Ceruledge", baseSpecies: "Ceruledge", battleOnly: null, abilities: ["Flash Fire", "Weak Armor"] }, { id: "bellibolt", name: "Bellibolt", baseSpecies: "Bellibolt", battleOnly: null, abilities: ["Electromorphosis", "Static", "Damp"] }, { id: "mabosstiff", name: "Mabosstiff", baseSpecies: "Mabosstiff", battleOnly: null, abilities: ["Intimidate", "Guard Dog", "Stakeout"] }, { id: "grafaiai", name: "Grafaiai", baseSpecies: "Grafaiai", battleOnly: null, abilities: ["Unburden", "Poison Touch", "Prankster"] }, { id: "scovillain", name: "Scovillain", baseSpecies: "Scovillain", battleOnly: null, abilities: ["Chlorophyll", "Insomnia", "Moody"] }, { id: "scovillainmega", name: "Scovillain-Mega", baseSpecies: "Scovillain", battleOnly: "Scovillain", abilities: ["Spicy Spray"] }, { id: "espathra", name: "Espathra", baseSpecies: "Espathra", battleOnly: null, abilities: ["Opportunist", "Frisk", "Speed Boost"] }, { id: "tinkaton", name: "Tinkaton", baseSpecies: "Tinkaton", battleOnly: null, abilities: ["Mold Breaker", "Own Tempo", "Pickpocket"] }, { id: "palafin", name: "Palafin", baseSpecies: "Palafin", battleOnly: null, abilities: ["Zero to Hero"] }, { id: "palafinhero", name: "Palafin-Hero", baseSpecies: "Palafin", battleOnly: "Palafin", abilities: ["Zero to Hero"] }, { id: "orthworm", name: "Orthworm", baseSpecies: "Orthworm", battleOnly: null, abilities: ["Earth Eater", "Sand Veil"] }, { id: "glimmora", name: "Glimmora", baseSpecies: "Glimmora", battleOnly: null, abilities: ["Toxic Debris", "Corrosion"] }, { id: "glimmoramega", name: "Glimmora-Mega", baseSpecies: "Glimmora", battleOnly: "Glimmora", abilities: ["Adaptability"] }, { id: "houndstone", name: "Houndstone", baseSpecies: "Houndstone", battleOnly: null, abilities: ["Sand Rush", "Fluffy"] }, { id: "flamigo", name: "Flamigo", baseSpecies: "Flamigo", battleOnly: null, abilities: ["Scrappy", "Tangled Feet", "Costar"] }, { id: "dondozo", name: "Dondozo", baseSpecies: "Dondozo", battleOnly: null, abilities: ["Unaware", "Oblivious", "Water Veil"] }, { id: "tatsugiri", name: "Tatsugiri", baseSpecies: "Tatsugiri", battleOnly: null, abilities: ["Commander", "Storm Drain"] }, { id: "tatsugiridroopy", name: "Tatsugiri-Droopy", baseSpecies: "Tatsugiri", battleOnly: null, abilities: ["Commander", "Storm Drain"] }, { id: "tatsugiristretchy", name: "Tatsugiri-Stretchy", baseSpecies: "Tatsugiri", battleOnly: null, abilities: ["Commander", "Storm Drain"] }, { id: "tatsugiricurlymega", name: "Tatsugiri-Curly-Mega", baseSpecies: "Tatsugiri", battleOnly: "Tatsugiri", abilities: ["Special Order"] }, { id: "tatsugiridroopymega", name: "Tatsugiri-Droopy-Mega", baseSpecies: "Tatsugiri", battleOnly: "Tatsugiri-Droopy", abilities: ["Special Order"] }, { id: "tatsugiristretchymega", name: "Tatsugiri-Stretchy-Mega", baseSpecies: "Tatsugiri", battleOnly: "Tatsugiri-Stretchy", abilities: ["Special Order"] }, { id: "annihilape", name: "Annihilape", baseSpecies: "Annihilape", battleOnly: null, abilities: ["Vital Spirit", "Inner Focus", "Defiant"] }, { id: "farigiraf", name: "Farigiraf", baseSpecies: "Farigiraf", battleOnly: null, abilities: ["Cud Chew", "Armor Tail", "Sap Sipper"] }, { id: "kingambit", name: "Kingambit", baseSpecies: "Kingambit", battleOnly: null, abilities: ["Defiant", "Supreme Overlord", "Pressure"] }, { id: "baxcalibur", name: "Baxcalibur", baseSpecies: "Baxcalibur", battleOnly: null, abilities: ["Thermal Exchange", "Ice Body"] }, { id: "baxcaliburmega", name: "Baxcalibur-Mega", baseSpecies: "Baxcalibur", battleOnly: "Baxcalibur", abilities: ["Thermal Exchange"] }, { id: "gholdengo", name: "Gholdengo", baseSpecies: "Gholdengo", battleOnly: null, abilities: ["Good as Gold"] }, { id: "sinistcha", name: "Sinistcha", baseSpecies: "Sinistcha", battleOnly: null, abilities: ["Hospitality", "Heatproof"] }, { id: "sinistchamasterpiece", name: "Sinistcha-Masterpiece", baseSpecies: "Sinistcha", battleOnly: null, abilities: ["Hospitality", "Heatproof"] }, { id: "archaludon", name: "Archaludon", baseSpecies: "Archaludon", battleOnly: null, abilities: ["Stamina", "Sturdy", "Stalwart"] }, { id: "hydrapple", name: "Hydrapple", baseSpecies: "Hydrapple", battleOnly: null, abilities: ["Supersweet Syrup", "Regenerator", "Sticky Hold"] }], moves: [{ id: "accelerock", name: "Accelerock", flags: {} }, { id: "acidarmor", name: "Acid Armor", flags: {} }, { id: "acidspray", name: "Acid Spray", flags: {} }, { id: "acrobatics", name: "Acrobatics", flags: {} }, { id: "acupressure", name: "Acupressure", flags: {} }, { id: "aerialace", name: "Aerial Ace", flags: {} }, { id: "afteryou", name: "After You", flags: {} }, { id: "agility", name: "Agility", flags: {} }, { id: "aircutter", name: "Air Cutter", flags: {} }, { id: "airslash", name: "Air Slash", flags: {} }, { id: "alluringvoice", name: "Alluring Voice", flags: {} }, { id: "allyswitch", name: "Ally Switch", flags: {} }, { id: "amnesia", name: "Amnesia", flags: {} }, { id: "ancientpower", name: "Ancient Power", flags: {} }, { id: "appleacid", name: "Apple Acid", flags: {} }, { id: "aquacutter", name: "Aqua Cutter", flags: {} }, { id: "aquajet", name: "Aqua Jet", flags: {} }, { id: "aquaring", name: "Aqua Ring", flags: {} }, { id: "aquastep", name: "Aqua Step", flags: {} }, { id: "aquatail", name: "Aqua Tail", flags: {} }, { id: "armorcannon", name: "Armor Cannon", flags: {} }, { id: "aromaticmist", name: "Aromatic Mist", flags: {} }, { id: "assurance", name: "Assurance", flags: {} }, { id: "attract", name: "Attract", flags: {} }, { id: "aurasphere", name: "Aura Sphere", flags: {} }, { id: "aurawheel", name: "Aura Wheel", flags: {} }, { id: "auroraveil", name: "Aurora Veil", flags: {} }, { id: "avalanche", name: "Avalanche", flags: {} }, { id: "axekick", name: "Axe Kick", flags: {} }, { id: "babydolleyes", name: "Baby-Doll Eyes", flags: {} }, { id: "banefulbunker", name: "Baneful Bunker", flags: {} }, { id: "barbbarrage", name: "Barb Barrage", flags: {} }, { id: "batonpass", name: "Baton Pass", flags: {} }, { id: "beakblast", name: "Beak Blast", flags: {} }, { id: "beatup", name: "Beat Up", flags: {} }, { id: "belch", name: "Belch", flags: {} }, { id: "bellydrum", name: "Belly Drum", flags: {} }, { id: "bind", name: "Bind", flags: {} }, { id: "bite", name: "Bite", flags: {} }, { id: "bitterblade", name: "Bitter Blade", flags: {} }, { id: "bittermalice", name: "Bitter Malice", flags: {} }, { id: "blastburn", name: "Blast Burn", flags: {} }, { id: "blazekick", name: "Blaze Kick", flags: {} }, { id: "blizzard", name: "Blizzard", flags: {} }, { id: "block", name: "Block", flags: {} }, { id: "bodypress", name: "Body Press", flags: {} }, { id: "bodyslam", name: "Body Slam", flags: {} }, { id: "bonerush", name: "Bone Rush", flags: {} }, { id: "boomburst", name: "Boomburst", flags: {} }, { id: "bounce", name: "Bounce", flags: { charge: 1 } }, { id: "bravebird", name: "Brave Bird", flags: {} }, { id: "breakingswipe", name: "Breaking Swipe", flags: {} }, { id: "brickbreak", name: "Brick Break", flags: {} }, { id: "brutalswing", name: "Brutal Swing", flags: {} }, { id: "bugbite", name: "Bug Bite", flags: {} }, { id: "bugbuzz", name: "Bug Buzz", flags: {} }, { id: "bulkup", name: "Bulk Up", flags: {} }, { id: "bulldoze", name: "Bulldoze", flags: {} }, { id: "bulletpunch", name: "Bullet Punch", flags: {} }, { id: "bulletseed", name: "Bullet Seed", flags: {} }, { id: "burningjealousy", name: "Burning Jealousy", flags: {} }, { id: "burnup", name: "Burn Up", flags: {} }, { id: "calmmind", name: "Calm Mind", flags: {} }, { id: "ceaselessedge", name: "Ceaseless Edge", flags: {} }, { id: "charge", name: "Charge", flags: {} }, { id: "chargebeam", name: "Charge Beam", flags: {} }, { id: "charm", name: "Charm", flags: {} }, { id: "chillingwater", name: "Chilling Water", flags: {} }, { id: "chillyreception", name: "Chilly Reception", flags: {} }, { id: "circlethrow", name: "Circle Throw", flags: {} }, { id: "clangingscales", name: "Clanging Scales", flags: {} }, { id: "clangoroussoul", name: "Clangorous Soul", flags: {} }, { id: "clearsmog", name: "Clear Smog", flags: {} }, { id: "closecombat", name: "Close Combat", flags: {} }, { id: "coaching", name: "Coaching", flags: {} }, { id: "coil", name: "Coil", flags: {} }, { id: "comeuppance", name: "Comeuppance", flags: {} }, { id: "confuseray", name: "Confuse Ray", flags: {} }, { id: "conversion", name: "Conversion", flags: {} }, { id: "conversion2", name: "Conversion 2", flags: {} }, { id: "copycat", name: "Copycat", flags: {} }, { id: "corrosivegas", name: "Corrosive Gas", flags: {} }, { id: "cosmicpower", name: "Cosmic Power", flags: {} }, { id: "cottonguard", name: "Cotton Guard", flags: {} }, { id: "cottonspore", name: "Cotton Spore", flags: {} }, { id: "counter", name: "Counter", flags: {} }, { id: "courtchange", name: "Court Change", flags: {} }, { id: "covet", name: "Covet", flags: {} }, { id: "crabhammer", name: "Crabhammer", flags: {} }, { id: "crosschop", name: "Cross Chop", flags: {} }, { id: "crosspoison", name: "Cross Poison", flags: {} }, { id: "crunch", name: "Crunch", flags: {} }, { id: "crushclaw", name: "Crush Claw", flags: {} }, { id: "crushgrip", name: "Crush Grip", flags: {} }, { id: "curse", name: "Curse", flags: {} }, { id: "darkestlariat", name: "Darkest Lariat", flags: {} }, { id: "darkpulse", name: "Dark Pulse", flags: {} }, { id: "dazzlinggleam", name: "Dazzling Gleam", flags: {} }, { id: "decorate", name: "Decorate", flags: {} }, { id: "defog", name: "Defog", flags: {} }, { id: "destinybond", name: "Destiny Bond", flags: {} }, { id: "detect", name: "Detect", flags: {} }, { id: "dig", name: "Dig", flags: { charge: 1 } }, { id: "direclaw", name: "Dire Claw", flags: {} }, { id: "disable", name: "Disable", flags: {} }, { id: "discharge", name: "Discharge", flags: {} }, { id: "dive", name: "Dive", flags: { charge: 1 } }, { id: "doodle", name: "Doodle", flags: {} }, { id: "doubleedge", name: "Double-Edge", flags: {} }, { id: "doublehit", name: "Double Hit", flags: {} }, { id: "doubleshock", name: "Double Shock", flags: {} }, { id: "doubleteam", name: "Double Team", flags: {} }, { id: "dracometeor", name: "Draco Meteor", flags: {} }, { id: "dragoncheer", name: "Dragon Cheer", flags: {} }, { id: "dragonclaw", name: "Dragon Claw", flags: {} }, { id: "dragondance", name: "Dragon Dance", flags: {} }, { id: "dragondarts", name: "Dragon Darts", flags: {} }, { id: "dragonenergy", name: "Dragon Energy", flags: {} }, { id: "dragonpulse", name: "Dragon Pulse", flags: {} }, { id: "dragonrush", name: "Dragon Rush", flags: {} }, { id: "dragontail", name: "Dragon Tail", flags: {} }, { id: "drainingkiss", name: "Draining Kiss", flags: {} }, { id: "drainpunch", name: "Drain Punch", flags: {} }, { id: "drillpeck", name: "Drill Peck", flags: {} }, { id: "drillrun", name: "Drill Run", flags: {} }, { id: "drumbeating", name: "Drum Beating", flags: {} }, { id: "dualwingbeat", name: "Dual Wingbeat", flags: {} }, { id: "dynamicpunch", name: "Dynamic Punch", flags: {} }, { id: "earthpower", name: "Earth Power", flags: {} }, { id: "earthquake", name: "Earthquake", flags: {} }, { id: "eerieimpulse", name: "Eerie Impulse", flags: {} }, { id: "eeriespell", name: "Eerie Spell", flags: {} }, { id: "electricterrain", name: "Electric Terrain", flags: {} }, { id: "electrify", name: "Electrify", flags: {} }, { id: "electroball", name: "Electro Ball", flags: {} }, { id: "electroshot", name: "Electro Shot", flags: { charge: 1 } }, { id: "electroweb", name: "Electroweb", flags: {} }, { id: "encore", name: "Encore", flags: {} }, { id: "endeavor", name: "Endeavor", flags: {} }, { id: "endure", name: "Endure", flags: {} }, { id: "energyball", name: "Energy Ball", flags: {} }, { id: "entrainment", name: "Entrainment", flags: {} }, { id: "eruption", name: "Eruption", flags: {} }, { id: "expandingforce", name: "Expanding Force", flags: {} }, { id: "explosion", name: "Explosion", flags: {} }, { id: "extrasensory", name: "Extrasensory", flags: {} }, { id: "extremespeed", name: "Extreme Speed", flags: {} }, { id: "facade", name: "Facade", flags: {} }, { id: "fairylock", name: "Fairy Lock", flags: {} }, { id: "fakeout", name: "Fake Out", flags: {} }, { id: "faketears", name: "Fake Tears", flags: {} }, { id: "featherdance", name: "Feather Dance", flags: {} }, { id: "feint", name: "Feint", flags: {} }, { id: "fellstinger", name: "Fell Stinger", flags: {} }, { id: "ficklebeam", name: "Fickle Beam", flags: {} }, { id: "fierydance", name: "Fiery Dance", flags: {} }, { id: "finalgambit", name: "Final Gambit", flags: {} }, { id: "fireblast", name: "Fire Blast", flags: {} }, { id: "firefang", name: "Fire Fang", flags: {} }, { id: "firelash", name: "Fire Lash", flags: {} }, { id: "firepunch", name: "Fire Punch", flags: {} }, { id: "firespin", name: "Fire Spin", flags: {} }, { id: "firstimpression", name: "First Impression", flags: {} }, { id: "fissure", name: "Fissure", flags: {} }, { id: "flail", name: "Flail", flags: {} }, { id: "flamecharge", name: "Flame Charge", flags: {} }, { id: "flamethrower", name: "Flamethrower", flags: {} }, { id: "flareblitz", name: "Flare Blitz", flags: {} }, { id: "flashcannon", name: "Flash Cannon", flags: {} }, { id: "flatter", name: "Flatter", flags: {} }, { id: "fling", name: "Fling", flags: {} }, { id: "flipturn", name: "Flip Turn", flags: {} }, { id: "flowertrick", name: "Flower Trick", flags: {} }, { id: "fly", name: "Fly", flags: { charge: 1 } }, { id: "flyingpress", name: "Flying Press", flags: {} }, { id: "focusblast", name: "Focus Blast", flags: {} }, { id: "focusenergy", name: "Focus Energy", flags: {} }, { id: "focuspunch", name: "Focus Punch", flags: {} }, { id: "followme", name: "Follow Me", flags: {} }, { id: "forestscurse", name: "Forest's Curse", flags: {} }, { id: "foulplay", name: "Foul Play", flags: {} }, { id: "freezedry", name: "Freeze-Dry", flags: {} }, { id: "frenzyplant", name: "Frenzy Plant", flags: {} }, { id: "frostbreath", name: "Frost Breath", flags: {} }, { id: "futuresight", name: "Future Sight", flags: {} }, { id: "gastroacid", name: "Gastro Acid", flags: {} }, { id: "gigadrain", name: "Giga Drain", flags: {} }, { id: "gigaimpact", name: "Giga Impact", flags: {} }, { id: "gigatonhammer", name: "Gigaton Hammer", flags: {} }, { id: "glaiverush", name: "Glaive Rush", flags: {} }, { id: "glare", name: "Glare", flags: {} }, { id: "grassknot", name: "Grass Knot", flags: {} }, { id: "grassyglide", name: "Grassy Glide", flags: {} }, { id: "grassyterrain", name: "Grassy Terrain", flags: {} }, { id: "gravapple", name: "Grav Apple", flags: {} }, { id: "gravity", name: "Gravity", flags: {} }, { id: "growth", name: "Growth", flags: {} }, { id: "guardsplit", name: "Guard Split", flags: {} }, { id: "guardswap", name: "Guard Swap", flags: {} }, { id: "guillotine", name: "Guillotine", flags: {} }, { id: "gunkshot", name: "Gunk Shot", flags: {} }, { id: "gyroball", name: "Gyro Ball", flags: {} }, { id: "hammerarm", name: "Hammer Arm", flags: {} }, { id: "hardpress", name: "Hard Press", flags: {} }, { id: "haze", name: "Haze", flags: {} }, { id: "headlongrush", name: "Headlong Rush", flags: {} }, { id: "headsmash", name: "Head Smash", flags: {} }, { id: "healbell", name: "Heal Bell", flags: {} }, { id: "healingwish", name: "Healing Wish", flags: {} }, { id: "healpulse", name: "Heal Pulse", flags: {} }, { id: "heatcrash", name: "Heat Crash", flags: {} }, { id: "heatwave", name: "Heat Wave", flags: {} }, { id: "heavyslam", name: "Heavy Slam", flags: {} }, { id: "helpinghand", name: "Helping Hand", flags: {} }, { id: "hex", name: "Hex", flags: {} }, { id: "highhorsepower", name: "High Horsepower", flags: {} }, { id: "highjumpkick", name: "High Jump Kick", flags: {} }, { id: "horndrill", name: "Horn Drill", flags: {} }, { id: "hornleech", name: "Horn Leech", flags: {} }, { id: "howl", name: "Howl", flags: {} }, { id: "hurricane", name: "Hurricane", flags: {} }, { id: "hydrocannon", name: "Hydro Cannon", flags: {} }, { id: "hydropump", name: "Hydro Pump", flags: {} }, { id: "hyperbeam", name: "Hyper Beam", flags: {} }, { id: "hypervoice", name: "Hyper Voice", flags: {} }, { id: "hypnosis", name: "Hypnosis", flags: {} }, { id: "icebeam", name: "Ice Beam", flags: {} }, { id: "icefang", name: "Ice Fang", flags: {} }, { id: "icehammer", name: "Ice Hammer", flags: {} }, { id: "icepunch", name: "Ice Punch", flags: {} }, { id: "iceshard", name: "Ice Shard", flags: {} }, { id: "icespinner", name: "Ice Spinner", flags: {} }, { id: "iciclecrash", name: "Icicle Crash", flags: {} }, { id: "iciclespear", name: "Icicle Spear", flags: {} }, { id: "icywind", name: "Icy Wind", flags: {} }, { id: "imprison", name: "Imprison", flags: {} }, { id: "infernalparade", name: "Infernal Parade", flags: {} }, { id: "inferno", name: "Inferno", flags: {} }, { id: "infestation", name: "Infestation", flags: {} }, { id: "ingrain", name: "Ingrain", flags: {} }, { id: "instruct", name: "Instruct", flags: {} }, { id: "irondefense", name: "Iron Defense", flags: {} }, { id: "ironhead", name: "Iron Head", flags: {} }, { id: "irontail", name: "Iron Tail", flags: {} }, { id: "jawlock", name: "Jaw Lock", flags: {} }, { id: "jetpunch", name: "Jet Punch", flags: {} }, { id: "kingsshield", name: "King's Shield", flags: {} }, { id: "knockoff", name: "Knock Off", flags: {} }, { id: "kowtowcleave", name: "Kowtow Cleave", flags: {} }, { id: "lashout", name: "Lash Out", flags: {} }, { id: "lastresort", name: "Last Resort", flags: {} }, { id: "lastrespects", name: "Last Respects", flags: {} }, { id: "lavaplume", name: "Lava Plume", flags: {} }, { id: "leafblade", name: "Leaf Blade", flags: {} }, { id: "leafstorm", name: "Leaf Storm", flags: {} }, { id: "leechlife", name: "Leech Life", flags: {} }, { id: "leechseed", name: "Leech Seed", flags: {} }, { id: "lifedew", name: "Life Dew", flags: {} }, { id: "lightofruin", name: "Light of Ruin", flags: {} }, { id: "lightscreen", name: "Light Screen", flags: {} }, { id: "liquidation", name: "Liquidation", flags: {} }, { id: "lockon", name: "Lock-On", flags: {} }, { id: "lowkick", name: "Low Kick", flags: {} }, { id: "lowsweep", name: "Low Sweep", flags: {} }, { id: "luminacrash", name: "Lumina Crash", flags: {} }, { id: "lunge", name: "Lunge", flags: {} }, { id: "lusterpurge", name: "Luster Purge", flags: {} }, { id: "machpunch", name: "Mach Punch", flags: {} }, { id: "magicpowder", name: "Magic Powder", flags: {} }, { id: "magicroom", name: "Magic Room", flags: {} }, { id: "magmastorm", name: "Magma Storm", flags: {} }, { id: "magneticflux", name: "Magnetic Flux", flags: {} }, { id: "magnetrise", name: "Magnet Rise", flags: {} }, { id: "makeitrain", name: "Make It Rain", flags: {} }, { id: "matchagotcha", name: "Matcha Gotcha", flags: {} }, { id: "meanlook", name: "Mean Look", flags: {} }, { id: "megahorn", name: "Megahorn", flags: {} }, { id: "megakick", name: "Mega Kick", flags: {} }, { id: "memento", name: "Memento", flags: {} }, { id: "metalburst", name: "Metal Burst", flags: {} }, { id: "metalsound", name: "Metal Sound", flags: {} }, { id: "meteorassault", name: "Meteor Assault", flags: {} }, { id: "meteorbeam", name: "Meteor Beam", flags: { charge: 1 } }, { id: "meteormash", name: "Meteor Mash", flags: {} }, { id: "milkdrink", name: "Milk Drink", flags: {} }, { id: "minimize", name: "Minimize", flags: {} }, { id: "mirrorcoat", name: "Mirror Coat", flags: {} }, { id: "mistball", name: "Mist Ball", flags: {} }, { id: "mistyexplosion", name: "Misty Explosion", flags: {} }, { id: "mistyterrain", name: "Misty Terrain", flags: {} }, { id: "moonblast", name: "Moonblast", flags: {} }, { id: "moonlight", name: "Moonlight", flags: {} }, { id: "morningsun", name: "Morning Sun", flags: {} }, { id: "mortalspin", name: "Mortal Spin", flags: {} }, { id: "mountaingale", name: "Mountain Gale", flags: {} }, { id: "muddywater", name: "Muddy Water", flags: {} }, { id: "mudshot", name: "Mud Shot", flags: {} }, { id: "mudslap", name: "Mud-Slap", flags: {} }, { id: "mysticalfire", name: "Mystical Fire", flags: {} }, { id: "nastyplot", name: "Nasty Plot", flags: {} }, { id: "nightdaze", name: "Night Daze", flags: {} }, { id: "nightshade", name: "Night Shade", flags: {} }, { id: "nightslash", name: "Night Slash", flags: {} }, { id: "nobleroar", name: "Noble Roar", flags: {} }, { id: "noretreat", name: "No Retreat", flags: {} }, { id: "nuzzle", name: "Nuzzle", flags: {} }, { id: "octolock", name: "Octolock", flags: {} }, { id: "orderup", name: "Order Up", flags: {} }, { id: "outrage", name: "Outrage", flags: {} }, { id: "overdrive", name: "Overdrive", flags: {} }, { id: "overheat", name: "Overheat", flags: {} }, { id: "painsplit", name: "Pain Split", flags: {} }, { id: "paraboliccharge", name: "Parabolic Charge", flags: {} }, { id: "partingshot", name: "Parting Shot", flags: {} }, { id: "payback", name: "Payback", flags: {} }, { id: "perishsong", name: "Perish Song", flags: {} }, { id: "petalblizzard", name: "Petal Blizzard", flags: {} }, { id: "petaldance", name: "Petal Dance", flags: {} }, { id: "phantomforce", name: "Phantom Force", flags: { charge: 1 } }, { id: "pinmissile", name: "Pin Missile", flags: {} }, { id: "playrough", name: "Play Rough", flags: {} }, { id: "pluck", name: "Pluck", flags: {} }, { id: "poisonfang", name: "Poison Fang", flags: {} }, { id: "poisonjab", name: "Poison Jab", flags: {} }, { id: "poisonpowder", name: "Poison Powder", flags: {} }, { id: "pollenpuff", name: "Pollen Puff", flags: {} }, { id: "poltergeist", name: "Poltergeist", flags: {} }, { id: "populationbomb", name: "Population Bomb", flags: {} }, { id: "pounce", name: "Pounce", flags: {} }, { id: "pound", name: "Pound", flags: {} }, { id: "powergem", name: "Power Gem", flags: {} }, { id: "powersplit", name: "Power Split", flags: {} }, { id: "powerswap", name: "Power Swap", flags: {} }, { id: "powertrick", name: "Power Trick", flags: {} }, { id: "powertrip", name: "Power Trip", flags: {} }, { id: "powerwhip", name: "Power Whip", flags: {} }, { id: "protect", name: "Protect", flags: {} }, { id: "psychic", name: "Psychic", flags: {} }, { id: "psychicfangs", name: "Psychic Fangs", flags: {} }, { id: "psychicnoise", name: "Psychic Noise", flags: {} }, { id: "psychicterrain", name: "Psychic Terrain", flags: {} }, { id: "psychocut", name: "Psycho Cut", flags: {} }, { id: "psychup", name: "Psych Up", flags: {} }, { id: "psyshieldbash", name: "Psyshield Bash", flags: {} }, { id: "psyshock", name: "Psyshock", flags: {} }, { id: "pyroball", name: "Pyro Ball", flags: {} }, { id: "quash", name: "Quash", flags: {} }, { id: "quickattack", name: "Quick Attack", flags: {} }, { id: "quickguard", name: "Quick Guard", flags: {} }, { id: "quiverdance", name: "Quiver Dance", flags: {} }, { id: "ragefist", name: "Rage Fist", flags: {} }, { id: "ragepowder", name: "Rage Powder", flags: {} }, { id: "ragingbull", name: "Raging Bull", flags: {} }, { id: "ragingfury", name: "Raging Fury", flags: {} }, { id: "raindance", name: "Rain Dance", flags: {} }, { id: "rapidspin", name: "Rapid Spin", flags: {} }, { id: "razorshell", name: "Razor Shell", flags: {} }, { id: "recover", name: "Recover", flags: {} }, { id: "recycle", name: "Recycle", flags: {} }, { id: "reflect", name: "Reflect", flags: {} }, { id: "reflecttype", name: "Reflect Type", flags: {} }, { id: "rest", name: "Rest", flags: {} }, { id: "reversal", name: "Reversal", flags: {} }, { id: "revivalblessing", name: "Revival Blessing", flags: {} }, { id: "risingvoltage", name: "Rising Voltage", flags: {} }, { id: "roar", name: "Roar", flags: {} }, { id: "rockblast", name: "Rock Blast", flags: {} }, { id: "rockpolish", name: "Rock Polish", flags: {} }, { id: "rockslide", name: "Rock Slide", flags: {} }, { id: "rocktomb", name: "Rock Tomb", flags: {} }, { id: "rockwrecker", name: "Rock Wrecker", flags: {} }, { id: "roleplay", name: "Role Play", flags: {} }, { id: "roost", name: "Roost", flags: {} }, { id: "round", name: "Round", flags: {} }, { id: "sacredsword", name: "Sacred Sword", flags: {} }, { id: "safeguard", name: "Safeguard", flags: {} }, { id: "saltcure", name: "Salt Cure", flags: {} }, { id: "sandstorm", name: "Sandstorm", flags: {} }, { id: "sandtomb", name: "Sand Tomb", flags: {} }, { id: "scald", name: "Scald", flags: {} }, { id: "scaleshot", name: "Scale Shot", flags: {} }, { id: "scaryface", name: "Scary Face", flags: {} }, { id: "scorchingsands", name: "Scorching Sands", flags: {} }, { id: "screech", name: "Screech", flags: {} }, { id: "seedbomb", name: "Seed Bomb", flags: {} }, { id: "seismictoss", name: "Seismic Toss", flags: {} }, { id: "selfdestruct", name: "Self-Destruct", flags: {} }, { id: "shadowball", name: "Shadow Ball", flags: {} }, { id: "shadowclaw", name: "Shadow Claw", flags: {} }, { id: "shadowpunch", name: "Shadow Punch", flags: {} }, { id: "shadowsneak", name: "Shadow Sneak", flags: {} }, { id: "shedtail", name: "Shed Tail", flags: {} }, { id: "sheercold", name: "Sheer Cold", flags: {} }, { id: "shellsidearm", name: "Shell Side Arm", flags: {} }, { id: "shellsmash", name: "Shell Smash", flags: {} }, { id: "shelter", name: "Shelter", flags: {} }, { id: "shiftgear", name: "Shift Gear", flags: {} }, { id: "simplebeam", name: "Simple Beam", flags: {} }, { id: "sing", name: "Sing", flags: {} }, { id: "skillswap", name: "Skill Swap", flags: {} }, { id: "skittersmack", name: "Skitter Smack", flags: {} }, { id: "skyattack", name: "Sky Attack", flags: { charge: 1 } }, { id: "slackoff", name: "Slack Off", flags: {} }, { id: "slash", name: "Slash", flags: {} }, { id: "sleeppowder", name: "Sleep Powder", flags: {} }, { id: "sleeptalk", name: "Sleep Talk", flags: {} }, { id: "sludgebomb", name: "Sludge Bomb", flags: {} }, { id: "sludgewave", name: "Sludge Wave", flags: {} }, { id: "smackdown", name: "Smack Down", flags: {} }, { id: "smartstrike", name: "Smart Strike", flags: {} }, { id: "snaptrap", name: "Snap Trap", flags: {} }, { id: "snarl", name: "Snarl", flags: {} }, { id: "snipeshot", name: "Snipe Shot", flags: {} }, { id: "snore", name: "Snore", flags: {} }, { id: "snowscape", name: "Snowscape", flags: {} }, { id: "soak", name: "Soak", flags: {} }, { id: "softboiled", name: "Soft-Boiled", flags: {} }, { id: "solarbeam", name: "Solar Beam", flags: { charge: 1 } }, { id: "solarblade", name: "Solar Blade", flags: { charge: 1 } }, { id: "sparklingaria", name: "Sparkling Aria", flags: {} }, { id: "speedswap", name: "Speed Swap", flags: {} }, { id: "spicyextract", name: "Spicy Extract", flags: {} }, { id: "spikes", name: "Spikes", flags: {} }, { id: "spikyshield", name: "Spiky Shield", flags: {} }, { id: "spiritbreak", name: "Spirit Break", flags: {} }, { id: "spiritshackle", name: "Spirit Shackle", flags: {} }, { id: "spite", name: "Spite", flags: {} }, { id: "spitup", name: "Spit Up", flags: {} }, { id: "stealthrock", name: "Stealth Rock", flags: {} }, { id: "steelbeam", name: "Steel Beam", flags: {} }, { id: "steelroller", name: "Steel Roller", flags: {} }, { id: "steelwing", name: "Steel Wing", flags: {} }, { id: "stickyweb", name: "Sticky Web", flags: {} }, { id: "stockpile", name: "Stockpile", flags: {} }, { id: "stompingtantrum", name: "Stomping Tantrum", flags: {} }, { id: "stoneaxe", name: "Stone Axe", flags: {} }, { id: "stoneedge", name: "Stone Edge", flags: {} }, { id: "storedpower", name: "Stored Power", flags: {} }, { id: "stormthrow", name: "Storm Throw", flags: {} }, { id: "strengthsap", name: "Strength Sap", flags: {} }, { id: "stringshot", name: "String Shot", flags: {} }, { id: "struggle", name: "Struggle", flags: {} }, { id: "strugglebug", name: "Struggle Bug", flags: {} }, { id: "stuffcheeks", name: "Stuff Cheeks", flags: {} }, { id: "stunspore", name: "Stun Spore", flags: {} }, { id: "substitute", name: "Substitute", flags: {} }, { id: "suckerpunch", name: "Sucker Punch", flags: {} }, { id: "sunnyday", name: "Sunny Day", flags: {} }, { id: "supercellslam", name: "Supercell Slam", flags: {} }, { id: "superfang", name: "Super Fang", flags: {} }, { id: "superpower", name: "Superpower", flags: {} }, { id: "surf", name: "Surf", flags: {} }, { id: "swagger", name: "Swagger", flags: {} }, { id: "swallow", name: "Swallow", flags: {} }, { id: "sweetkiss", name: "Sweet Kiss", flags: {} }, { id: "sweetscent", name: "Sweet Scent", flags: {} }, { id: "switcheroo", name: "Switcheroo", flags: {} }, { id: "swordsdance", name: "Swords Dance", flags: {} }, { id: "synthesis", name: "Synthesis", flags: {} }, { id: "syrupbomb", name: "Syrup Bomb", flags: {} }, { id: "tailslap", name: "Tail Slap", flags: {} }, { id: "tailwind", name: "Tailwind", flags: {} }, { id: "taunt", name: "Taunt", flags: {} }, { id: "tearfullook", name: "Tearful Look", flags: {} }, { id: "teatime", name: "Teatime", flags: {} }, { id: "teeterdance", name: "Teeter Dance", flags: {} }, { id: "temperflare", name: "Temper Flare", flags: {} }, { id: "terrainpulse", name: "Terrain Pulse", flags: {} }, { id: "thief", name: "Thief", flags: {} }, { id: "thrash", name: "Thrash", flags: {} }, { id: "throatchop", name: "Throat Chop", flags: {} }, { id: "thunder", name: "Thunder", flags: {} }, { id: "thunderbolt", name: "Thunderbolt", flags: {} }, { id: "thundercage", name: "Thunder Cage", flags: {} }, { id: "thunderfang", name: "Thunder Fang", flags: {} }, { id: "thunderpunch", name: "Thunder Punch", flags: {} }, { id: "thunderwave", name: "Thunder Wave", flags: {} }, { id: "tickle", name: "Tickle", flags: {} }, { id: "tidyup", name: "Tidy Up", flags: {} }, { id: "topsyturvy", name: "Topsy-Turvy", flags: {} }, { id: "torchsong", name: "Torch Song", flags: {} }, { id: "torment", name: "Torment", flags: {} }, { id: "toxic", name: "Toxic", flags: {} }, { id: "toxicspikes", name: "Toxic Spikes", flags: {} }, { id: "toxicthread", name: "Toxic Thread", flags: {} }, { id: "trailblaze", name: "Trailblaze", flags: {} }, { id: "transform", name: "Transform", flags: {} }, { id: "triattack", name: "Tri Attack", flags: {} }, { id: "trick", name: "Trick", flags: {} }, { id: "trickortreat", name: "Trick-or-Treat", flags: {} }, { id: "trickroom", name: "Trick Room", flags: {} }, { id: "triplearrows", name: "Triple Arrows", flags: {} }, { id: "tripleaxel", name: "Triple Axel", flags: {} }, { id: "tropkick", name: "Trop Kick", flags: {} }, { id: "twinbeam", name: "Twin Beam", flags: {} }, { id: "upperhand", name: "Upper Hand", flags: {} }, { id: "uproar", name: "Uproar", flags: {} }, { id: "uturn", name: "U-turn", flags: {} }, { id: "vacuumwave", name: "Vacuum Wave", flags: {} }, { id: "venoshock", name: "Venoshock", flags: {} }, { id: "voltswitch", name: "Volt Switch", flags: {} }, { id: "volttackle", name: "Volt Tackle", flags: {} }, { id: "waterfall", name: "Waterfall", flags: {} }, { id: "waterpulse", name: "Water Pulse", flags: {} }, { id: "watershuriken", name: "Water Shuriken", flags: {} }, { id: "waterspout", name: "Water Spout", flags: {} }, { id: "wavecrash", name: "Wave Crash", flags: {} }, { id: "weatherball", name: "Weather Ball", flags: {} }, { id: "whirlpool", name: "Whirlpool", flags: {} }, { id: "whirlwind", name: "Whirlwind", flags: {} }, { id: "wideguard", name: "Wide Guard", flags: {} }, { id: "wildcharge", name: "Wild Charge", flags: {} }, { id: "willowisp", name: "Will-O-Wisp", flags: {} }, { id: "wish", name: "Wish", flags: {} }, { id: "wonderroom", name: "Wonder Room", flags: {} }, { id: "woodhammer", name: "Wood Hammer", flags: {} }, { id: "worryseed", name: "Worry Seed", flags: {} }, { id: "wrap", name: "Wrap", flags: {} }, { id: "xscissor", name: "X-Scissor", flags: {} }, { id: "yawn", name: "Yawn", flags: {} }, { id: "zapcannon", name: "Zap Cannon", flags: {} }, { id: "zenheadbutt", name: "Zen Headbutt", flags: {} }, { id: "zingzap", name: "Zing Zap", flags: {} }], items: [{ id: "abomasite", name: "Abomasite" }, { id: "absolite", name: "Absolite" }, { id: "absolitez", name: "Absolite Z" }, { id: "aerodactylite", name: "Aerodactylite" }, { id: "aggronite", name: "Aggronite" }, { id: "alakazite", name: "Alakazite" }, { id: "altarianite", name: "Altarianite" }, { id: "ampharosite", name: "Ampharosite" }, { id: "audinite", name: "Audinite" }, { id: "banettite", name: "Banettite" }, { id: "barbaracite", name: "Barbaracite" }, { id: "baxcalibrite", name: "Baxcalibrite" }, { id: "beedrillite", name: "Beedrillite" }, { id: "blastoisinite", name: "Blastoisinite" }, { id: "blazikenite", name: "Blazikenite" }, { id: "cameruptite", name: "Cameruptite" }, { id: "chandelurite", name: "Chandelurite" }, { id: "charizarditex", name: "Charizardite X" }, { id: "charizarditey", name: "Charizardite Y" }, { id: "chesnaughtite", name: "Chesnaughtite" }, { id: "chimechite", name: "Chimechite" }, { id: "clefablite", name: "Clefablite" }, { id: "crabominite", name: "Crabominite" }, { id: "delphoxite", name: "Delphoxite" }, { id: "dragalgite", name: "Dragalgite" }, { id: "dragoninite", name: "Dragoninite" }, { id: "drampanite", name: "Drampanite" }, { id: "eelektrossite", name: "Eelektrossite" }, { id: "ejectbutton", name: "Eject Button" }, { id: "emboarite", name: "Emboarite" }, { id: "excadrite", name: "Excadrite" }, { id: "falinksite", name: "Falinksite" }, { id: "feraligite", name: "Feraligite" }, { id: "floettite", name: "Floettite" }, { id: "froslassite", name: "Froslassite" }, { id: "galladite", name: "Galladite" }, { id: "garchompite", name: "Garchompite" }, { id: "garchompitez", name: "Garchompite Z" }, { id: "gardevoirite", name: "Gardevoirite" }, { id: "gengarite", name: "Gengarite" }, { id: "glalitite", name: "Glalitite" }, { id: "glimmoranite", name: "Glimmoranite" }, { id: "golisopite", name: "Golisopite" }, { id: "golurkite", name: "Golurkite" }, { id: "greninjite", name: "Greninjite" }, { id: "gyaradosite", name: "Gyaradosite" }, { id: "hawluchanite", name: "Hawluchanite" }, { id: "heatranite", name: "Heatranite" }, { id: "heracronite", name: "Heracronite" }, { id: "houndoominite", name: "Houndoominite" }, { id: "kangaskhanite", name: "Kangaskhanite" }, { id: "latiasite", name: "Latiasite" }, { id: "latiosite", name: "Latiosite" }, { id: "leek", name: "Leek" }, { id: "lopunnite", name: "Lopunnite" }, { id: "lucarionite", name: "Lucarionite" }, { id: "lucarionitez", name: "Lucarionite Z" }, { id: "malamarite", name: "Malamarite" }, { id: "manectite", name: "Manectite" }, { id: "mawilite", name: "Mawilite" }, { id: "medichamite", name: "Medichamite" }, { id: "meganiumite", name: "Meganiumite" }, { id: "meowsticite", name: "Meowsticite" }, { id: "metagrossite", name: "Metagrossite" }, { id: "pidgeotite", name: "Pidgeotite" }, { id: "pinsirite", name: "Pinsirite" }, { id: "pyroarite", name: "Pyroarite" }, { id: "raichunitex", name: "Raichunite X" }, { id: "raichunitey", name: "Raichunite Y" }, { id: "sablenite", name: "Sablenite" }, { id: "salamencite", name: "Salamencite" }, { id: "sceptilite", name: "Sceptilite" }, { id: "scizorite", name: "Scizorite" }, { id: "scolipite", name: "Scolipite" }, { id: "scovillainite", name: "Scovillainite" }, { id: "scraftinite", name: "Scraftinite" }, { id: "sharpedonite", name: "Sharpedonite" }, { id: "skarmorite", name: "Skarmorite" }, { id: "slowbronite", name: "Slowbronite" }, { id: "spelltag", name: "Spell Tag" }, { id: "staraptite", name: "Staraptite" }, { id: "starminite", name: "Starminite" }, { id: "steelixite", name: "Steelixite" }, { id: "swampertite", name: "Swampertite" }, { id: "tatsugirinite", name: "Tatsugirinite" }, { id: "tyranitarite", name: "Tyranitarite" }, { id: "venusaurite", name: "Venusaurite" }, { id: "victreebelite", name: "Victreebelite" }, { id: "adrenalineorb", name: "Adrenaline Orb" }, { id: "airballoon", name: "Air Balloon" }, { id: "aspearberry", name: "Aspear Berry" }, { id: "assaultvest", name: "Assault Vest" }, { id: "babiriberry", name: "Babiri Berry" }, { id: "bigroot", name: "Big Root" }, { id: "bindingband", name: "Binding Band" }, { id: "blackbelt", name: "Black Belt" }, { id: "blackglasses", name: "Black Glasses" }, { id: "brightpowder", name: "Bright Powder" }, { id: "charcoal", name: "Charcoal" }, { id: "chartiberry", name: "Charti Berry" }, { id: "cheriberry", name: "Cheri Berry" }, { id: "chestoberry", name: "Chesto Berry" }, { id: "chilanberry", name: "Chilan Berry" }, { id: "choiceband", name: "Choice Band" }, { id: "choicescarf", name: "Choice Scarf" }, { id: "choicespecs", name: "Choice Specs" }, { id: "chopleberry", name: "Chople Berry" }, { id: "cobaberry", name: "Coba Berry" }, { id: "colburberry", name: "Colbur Berry" }, { id: "damprock", name: "Damp Rock" }, { id: "dragonfang", name: "Dragon Fang" }, { id: "electricseed", name: "Electric Seed" }, { id: "expertbelt", name: "Expert Belt" }, { id: "fairyfeather", name: "Fairy Feather" }, { id: "flameorb", name: "Flame Orb" }, { id: "focusband", name: "Focus Band" }, { id: "focussash", name: "Focus Sash" }, { id: "grassyseed", name: "Grassy Seed" }, { id: "habanberry", name: "Haban Berry" }, { id: "hardstone", name: "Hard Stone" }, { id: "heatrock", name: "Heat Rock" }, { id: "icyrock", name: "Icy Rock" }, { id: "ironball", name: "Iron Ball" }, { id: "kasibberry", name: "Kasib Berry" }, { id: "kebiaberry", name: "Kebia Berry" }, { id: "kingsrock", name: "King's Rock" }, { id: "leftovers", name: "Leftovers" }, { id: "leppaberry", name: "Leppa Berry" }, { id: "lifeorb", name: "Life Orb" }, { id: "lightball", name: "Light Ball" }, { id: "lightclay", name: "Light Clay" }, { id: "lumberry", name: "Lum Berry" }, { id: "magnet", name: "Magnet" }, { id: "mentalherb", name: "Mental Herb" }, { id: "metalcoat", name: "Metal Coat" }, { id: "metronome", name: "Metronome" }, { id: "miracleseed", name: "Miracle Seed" }, { id: "mirrorherb", name: "Mirror Herb" }, { id: "mistyseed", name: "Misty Seed" }, { id: "muscleband", name: "Muscle Band" }, { id: "mysticwater", name: "Mystic Water" }, { id: "nevermeltice", name: "Never-Melt Ice" }, { id: "normalgem", name: "Normal Gem" }, { id: "occaberry", name: "Occa Berry" }, { id: "oranberry", name: "Oran Berry" }, { id: "passhoberry", name: "Passho Berry" }, { id: "payapaberry", name: "Payapa Berry" }, { id: "pechaberry", name: "Pecha Berry" }, { id: "persimberry", name: "Persim Berry" }, { id: "poisonbarb", name: "Poison Barb" }, { id: "psychicseed", name: "Psychic Seed" }, { id: "quickclaw", name: "Quick Claw" }, { id: "rawstberry", name: "Rawst Berry" }, { id: "redcard", name: "Red Card" }, { id: "rindoberry", name: "Rindo Berry" }, { id: "rockyhelmet", name: "Rocky Helmet" }, { id: "roseliberry", name: "Roseli Berry" }, { id: "scopelens", name: "Scope Lens" }, { id: "sharpbeak", name: "Sharp Beak" }, { id: "shedshell", name: "Shed Shell" }, { id: "shellbell", name: "Shell Bell" }, { id: "shucaberry", name: "Shuca Berry" }, { id: "silkscarf", name: "Silk Scarf" }, { id: "silverpowder", name: "Silver Powder" }, { id: "sitrusberry", name: "Sitrus Berry" }, { id: "smoothrock", name: "Smooth Rock" }, { id: "softsand", name: "Soft Sand" }, { id: "tangaberry", name: "Tanga Berry" }, { id: "terrainextender", name: "Terrain Extender" }, { id: "toxicorb", name: "Toxic Orb" }, { id: "twistedspoon", name: "Twisted Spoon" }, { id: "wacanberry", name: "Wacan Berry" }, { id: "weaknesspolicy", name: "Weakness Policy" }, { id: "whiteherb", name: "White Herb" }, { id: "widelens", name: "Wide Lens" }, { id: "wiseglasses", name: "Wise Glasses" }, { id: "yacheberry", name: "Yache Berry" }, { id: "zoomlens", name: "Zoom Lens" }], abilities: [{ id: "adaptability", name: "Adaptability" }, { id: "aerilate", name: "Aerilate" }, { id: "aftermath", name: "Aftermath" }, { id: "analytic", name: "Analytic" }, { id: "angerpoint", name: "Anger Point" }, { id: "anticipation", name: "Anticipation" }, { id: "armortail", name: "Armor Tail" }, { id: "aromaveil", name: "Aroma Veil" }, { id: "auraguard", name: "Aura Guard" }, { id: "battlearmor", name: "Battle Armor" }, { id: "battlebond", name: "Battle Bond" }, { id: "berserk", name: "Berserk" }, { id: "bigpecks", name: "Big Pecks" }, { id: "blaze", name: "Blaze" }, { id: "bulletproof", name: "Bulletproof" }, { id: "cheekpouch", name: "Cheek Pouch" }, { id: "chlorophyll", name: "Chlorophyll" }, { id: "clearbody", name: "Clear Body" }, { id: "cloudnine", name: "Cloud Nine" }, { id: "colorchange", name: "Color Change" }, { id: "commander", name: "Commander" }, { id: "competitive", name: "Competitive" }, { id: "compoundeyes", name: "Compound Eyes" }, { id: "contrary", name: "Contrary" }, { id: "corrosion", name: "Corrosion" }, { id: "costar", name: "Costar" }, { id: "cudchew", name: "Cud Chew" }, { id: "curiousmedicine", name: "Curious Medicine" }, { id: "cursedbody", name: "Cursed Body" }, { id: "cutecharm", name: "Cute Charm" }, { id: "damp", name: "Damp" }, { id: "defiant", name: "Defiant" }, { id: "disguise", name: "Disguise" }, { id: "download", name: "Download" }, { id: "dragonize", name: "Dragonize" }, { id: "dragonsmaw", name: "Dragon's Maw" }, { id: "drizzle", name: "Drizzle" }, { id: "drought", name: "Drought" }, { id: "dryskin", name: "Dry Skin" }, { id: "earlybird", name: "Early Bird" }, { id: "eartheater", name: "Earth Eater" }, { id: "eelevate", name: "Eelevate" }, { id: "effectspore", name: "Effect Spore" }, { id: "electricsurge", name: "Electric Surge" }, { id: "electromorphosis", name: "Electromorphosis" }, { id: "emergencyexit", name: "Emergency Exit" }, { id: "fairyaura", name: "Fairy Aura" }, { id: "filter", name: "Filter" }, { id: "firemane", name: "Fire Mane" }, { id: "flamebody", name: "Flame Body" }, { id: "flashfire", name: "Flash Fire" }, { id: "flowerveil", name: "Flower Veil" }, { id: "fluffy", name: "Fluffy" }, { id: "forecast", name: "Forecast" }, { id: "forewarn", name: "Forewarn" }, { id: "friendguard", name: "Friend Guard" }, { id: "frisk", name: "Frisk" }, { id: "furcoat", name: "Fur Coat" }, { id: "galewings", name: "Gale Wings" }, { id: "gluttony", name: "Gluttony" }, { id: "goodasgold", name: "Good as Gold" }, { id: "gooey", name: "Gooey" }, { id: "grasspelt", name: "Grass Pelt" }, { id: "grassysurge", name: "Grassy Surge" }, { id: "guarddog", name: "Guard Dog" }, { id: "guts", name: "Guts" }, { id: "harvest", name: "Harvest" }, { id: "healer", name: "Healer" }, { id: "heatproof", name: "Heatproof" }, { id: "heavymetal", name: "Heavy Metal" }, { id: "hospitality", name: "Hospitality" }, { id: "hugepower", name: "Huge Power" }, { id: "hungerswitch", name: "Hunger Switch" }, { id: "hustle", name: "Hustle" }, { id: "hydration", name: "Hydration" }, { id: "hypercutter", name: "Hyper Cutter" }, { id: "icebody", name: "Ice Body" }, { id: "illuminate", name: "Illuminate" }, { id: "illusion", name: "Illusion" }, { id: "immunity", name: "Immunity" }, { id: "imposter", name: "Imposter" }, { id: "infiltrator", name: "Infiltrator" }, { id: "innardsout", name: "Innards Out" }, { id: "innerfocus", name: "Inner Focus" }, { id: "insomnia", name: "Insomnia" }, { id: "intimidate", name: "Intimidate" }, { id: "ironfist", name: "Iron Fist" }, { id: "justified", name: "Justified" }, { id: "keeneye", name: "Keen Eye" }, { id: "klutz", name: "Klutz" }, { id: "leafguard", name: "Leaf Guard" }, { id: "levitate", name: "Levitate" }, { id: "libero", name: "Libero" }, { id: "lightmetal", name: "Light Metal" }, { id: "lightningrod", name: "Lightning Rod" }, { id: "limber", name: "Limber" }, { id: "liquidooze", name: "Liquid Ooze" }, { id: "liquidvoice", name: "Liquid Voice" }, { id: "longreach", name: "Long Reach" }, { id: "magicbounce", name: "Magic Bounce" }, { id: "magicguard", name: "Magic Guard" }, { id: "magician", name: "Magician" }, { id: "magmaarmor", name: "Magma Armor" }, { id: "marvelscale", name: "Marvel Scale" }, { id: "megalauncher", name: "Mega Launcher" }, { id: "megasol", name: "Mega Sol" }, { id: "merciless", name: "Merciless" }, { id: "mimicry", name: "Mimicry" }, { id: "minus", name: "Minus" }, { id: "mirrorarmor", name: "Mirror Armor" }, { id: "moldbreaker", name: "Mold Breaker" }, { id: "moody", name: "Moody" }, { id: "motordrive", name: "Motor Drive" }, { id: "moxie", name: "Moxie" }, { id: "multiscale", name: "Multiscale" }, { id: "mummy", name: "Mummy" }, { id: "naturalcure", name: "Natural Cure" }, { id: "noguard", name: "No Guard" }, { id: "oblivious", name: "Oblivious" }, { id: "opportunist", name: "Opportunist" }, { id: "overcoat", name: "Overcoat" }, { id: "overgrow", name: "Overgrow" }, { id: "owntempo", name: "Own Tempo" }, { id: "parentalbond", name: "Parental Bond" }, { id: "pickpocket", name: "Pickpocket" }, { id: "pickup", name: "Pickup" }, { id: "piercingdrill", name: "Piercing Drill" }, { id: "pixilate", name: "Pixilate" }, { id: "plus", name: "Plus" }, { id: "poisonheal", name: "Poison Heal" }, { id: "poisonpoint", name: "Poison Point" }, { id: "poisontouch", name: "Poison Touch" }, { id: "prankster", name: "Prankster" }, { id: "pressure", name: "Pressure" }, { id: "protean", name: "Protean" }, { id: "psychicsurge", name: "Psychic Surge" }, { id: "punkrock", name: "Punk Rock" }, { id: "purepower", name: "Pure Power" }, { id: "purifyingsalt", name: "Purifying Salt" }, { id: "queenlymajesty", name: "Queenly Majesty" }, { id: "quickdraw", name: "Quick Draw" }, { id: "quickfeet", name: "Quick Feet" }, { id: "raindish", name: "Rain Dish" }, { id: "rattled", name: "Rattled" }, { id: "receiver", name: "Receiver" }, { id: "reckless", name: "Reckless" }, { id: "refrigerate", name: "Refrigerate" }, { id: "regenerator", name: "Regenerator" }, { id: "ripen", name: "Ripen" }, { id: "rivalry", name: "Rivalry" }, { id: "rockhead", name: "Rock Head" }, { id: "roughskin", name: "Rough Skin" }, { id: "runaway", name: "Run Away" }, { id: "sandforce", name: "Sand Force" }, { id: "sandrush", name: "Sand Rush" }, { id: "sandspit", name: "Sand Spit" }, { id: "sandstream", name: "Sand Stream" }, { id: "sandveil", name: "Sand Veil" }, { id: "sapsipper", name: "Sap Sipper" }, { id: "scrappy", name: "Scrappy" }, { id: "screencleaner", name: "Screen Cleaner" }, { id: "seedsower", name: "Seed Sower" }, { id: "shadowtag", name: "Shadow Tag" }, { id: "sharpness", name: "Sharpness" }, { id: "shedskin", name: "Shed Skin" }, { id: "sheerforce", name: "Sheer Force" }, { id: "shellarmor", name: "Shell Armor" }, { id: "shielddust", name: "Shield Dust" }, { id: "skilllink", name: "Skill Link" }, { id: "slowstart", name: "Slow Start" }, { id: "slushrush", name: "Slush Rush" }, { id: "sniper", name: "Sniper" }, { id: "snowcloak", name: "Snow Cloak" }, { id: "snowwarning", name: "Snow Warning" }, { id: "solarpower", name: "Solar Power" }, { id: "solidrock", name: "Solid Rock" }, { id: "soundproof", name: "Soundproof" }, { id: "specialorder", name: "Special Order" }, { id: "speedboost", name: "Speed Boost" }, { id: "spicyspray", name: "Spicy Spray" }, { id: "stakeout", name: "Stakeout" }, { id: "stall", name: "Stall" }, { id: "stalwart", name: "Stalwart" }, { id: "stamina", name: "Stamina" }, { id: "stancechange", name: "Stance Change" }, { id: "static", name: "Static" }, { id: "steadfast", name: "Steadfast" }, { id: "steelyspirit", name: "Steely Spirit" }, { id: "stench", name: "Stench" }, { id: "stickyhold", name: "Sticky Hold" }, { id: "stormdrain", name: "Storm Drain" }, { id: "strongjaw", name: "Strong Jaw" }, { id: "sturdy", name: "Sturdy" }, { id: "suctioncups", name: "Suction Cups" }, { id: "superluck", name: "Super Luck" }, { id: "supersweetsyrup", name: "Supersweet Syrup" }, { id: "supremeoverlord", name: "Supreme Overlord" }, { id: "surgesurfer", name: "Surge Surfer" }, { id: "swarm", name: "Swarm" }, { id: "sweetveil", name: "Sweet Veil" }, { id: "swiftswim", name: "Swift Swim" }, { id: "symbiosis", name: "Symbiosis" }, { id: "synchronize", name: "Synchronize" }, { id: "tangledfeet", name: "Tangled Feet" }, { id: "technician", name: "Technician" }, { id: "telepathy", name: "Telepathy" }, { id: "thermalexchange", name: "Thermal Exchange" }, { id: "thickfat", name: "Thick Fat" }, { id: "torrent", name: "Torrent" }, { id: "toughclaws", name: "Tough Claws" }, { id: "toxicboost", name: "Toxic Boost" }, { id: "toxicdebris", name: "Toxic Debris" }, { id: "trace", name: "Trace" }, { id: "transistor", name: "Transistor" }, { id: "unaware", name: "Unaware" }, { id: "unburden", name: "Unburden" }, { id: "unnerve", name: "Unnerve" }, { id: "unseenfist", name: "Unseen Fist" }, { id: "vitalspirit", name: "Vital Spirit" }, { id: "voltabsorb", name: "Volt Absorb" }, { id: "wanderingspirit", name: "Wandering Spirit" }, { id: "waterabsorb", name: "Water Absorb" }, { id: "waterbubble", name: "Water Bubble" }, { id: "watercompaction", name: "Water Compaction" }, { id: "waterveil", name: "Water Veil" }, { id: "weakarmor", name: "Weak Armor" }, { id: "whitesmoke", name: "White Smoke" }, { id: "zerotohero", name: "Zero to Hero" }, { id: "simple", name: "Simple" }], natures: [{ name: "Adamant" }, { name: "Bashful" }, { name: "Bold" }, { name: "Brave" }, { name: "Calm" }, { name: "Careful" }, { name: "Docile" }, { name: "Gentle" }, { name: "Hardy" }, { name: "Hasty" }, { name: "Impish" }, { name: "Jolly" }, { name: "Lax" }, { name: "Lonely" }, { name: "Mild" }, { name: "Modest" }, { name: "Naive" }, { name: "Naughty" }, { name: "Quiet" }, { name: "Quirky" }, { name: "Rash" }, { name: "Relaxed" }, { name: "Sassy" }, { name: "Serious" }, { name: "Timid" }] };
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
      module.exports = {
        FORMAT: "gen9championsvgc2026regmd",
        toID,
        dex: { species, moves, items, abilities, natures },
        Teams: { unpack },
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
        "electrify",
        "powder",
        "instruct",
        "shelltrapcharge"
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
        "powershift"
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
          this.lostItem = null;
          this.itemLostActive = false;
          this.ability = null;
          this.baseAbility = null;
          this.moves = [];
          this.ppUsed = {};
          this.revealed = false;
          this.lastMove = "";
          this.moveActions = 0;
          this.protectCount = 0;
          this.protectedThisTurn = false;
          this.actedThisTurn = false;
          this.choiceLock = "";
          this.megaEvolved = false;
          this.timesSwitchedIn = 0;
        }
        get hpPercent() {
          if (this.fainted) return 0;
          return this.exact ? Math.max(1, Math.floor(100 * this.hp / this.maxhp)) : this.hp;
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
          if (id.slot !== null && side.active[id.slot] && side.active[id.slot].name === id.name && !details) {
            return side.active[id.slot];
          }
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
        on_player(args) {
          if (args[0] && args[1] !== void 0) this.sides[args[0]].name = args[1];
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
          if (!request || !request.active || !request.side || request.side.id !== this.perspective) return;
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
            for (const m of side.active) {
              if (!m || m.fainted) continue;
              for (const [k, v] of Object.entries(m.volatiles)) {
                if (k === "confusion") v.turns++;
                else if (typeof v.turns === "number" && v.turns > 0 && VOLATILE_DURATION[k]) v.turns--;
              }
              if (m.status === "tox") m.statusTurns++;
            }
          }
        }
        switchIn(args, kw, isDrag) {
          const id = parseIdent(args[0]);
          const side = this.sides[id.side];
          const m = this.mon(args[0], args[1]);
          const d = parseDetails(args[1]);
          const prev = side.active[id.slot];
          const from = kw.from ? String(kw.from) : "";
          let passed = null;
          if (prev && prev !== m && /Baton Pass/i.test(from)) {
            passed = { boosts: { ...prev.boosts }, volatiles: {} };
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
          m.choiceLock = "";
          m.timesSwitchedIn++;
          if (m.status === "tox") m.statusTurns = 0;
          m.illusionStart = { hp: m.hp, maxhp: m.maxhp, exact: m.exact, movesKnown: m.moves.length };
          if (passed) {
            m.boosts = passed.boosts;
            Object.assign(m.volatiles, passed.volatiles);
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
          m.slot = null;
          m.boosts = {};
          m.volatiles = {};
          m.choiceLock = "";
          m.moveActions = 0;
          m.protectCount = 0;
          m.itemLostActive = false;
          m.lastMove = "";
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
          if (rid === "slp") m.statusTurns++;
          delete m.volatiles.twoturnmove;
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
            m.moveActions++;
            m.lastMove = move;
            if (!locked && !from) m.ppUsed[move] = (m.ppUsed[move] || 0) + 1;
            const item = this.itemOf(m);
            if (item && CHOICE_ITEMS.has(item) && !m.choiceLock) m.choiceLock = move;
          }
          if (from && /^ability: /i.test(from)) this.revealFrom(from, m);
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
          m.volatiles[id] = v;
        }
        on__end(args, kw) {
          const m = this.mon(args[0]);
          if (!m) return;
          const id = effectId(args[1]);
          if (id === "perishsong" || /^perish/.test(id)) delete m.volatiles.perishsong;
          const mv = this.lastMoveEvent;
          if (id === "substitute" && mv && (mv.side !== m.side || mv.mon !== m.name)) mv.subHit = true;
          delete m.volatiles[id];
          if (kw.from) this.revealFrom(kw.from, kw.of ? this.mon(kw.of) : m);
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
            return;
          }
          let src = kw.of ? this.mon(kw.of) : null;
          if (kw.from) this.revealFrom(kw.from, src);
          if (!src && this.lastMoveEvent) src = this.sides[this.lastMoveEvent.side].mons.find((x) => x.name === this.lastMoveEvent.mon);
          const rock = WEATHER_ROCK[w];
          const item = src ? this.itemOf(src) : null;
          this.field.weather = w;
          this.field.weatherTurns = ["desolateland", "primordialsea", "deltastream"].includes(w) ? 0 : rock && item === rock ? 8 : 5;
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
            }
          } else delete this.field.pseudo[id];
        }
        on__sidestart(args, kw) {
          const sideId = args[0].slice(0, 2);
          const id = effectId(args[1]);
          const side = this.sides[sideId];
          let turns = SIDE_DURATION[id];
          if (turns === void 0) turns = 0;
          if (["reflect", "lightscreen", "auroraveil"].includes(id)) {
            const ev = this.lastMoveEvent;
            const src = ev ? this.sides[ev.side].mons.find((x) => x.name === ev.mon) : null;
            if (src && this.itemOf(src) === "lightclay") turns = 8;
          }
          if (id === "tailwind" && kw.persistent) turns = 6;
          const prev = side.conditions[id];
          side.conditions[id] = { turns, layers: prev ? (prev.layers || 1) + 1 : 1 };
        }
        on__sideend(args) {
          const sideId = args[0].slice(0, 2);
          delete this.sides[sideId].conditions[effectId(args[1])];
        }
        on__swapsideconditions() {
          const a = this.sides.p1.conditions;
          this.sides.p1.conditions = this.sides.p2.conditions;
          this.sides.p2.conditions = a;
        }
        on__transform(args) {
          const m = this.mon(args[0]);
          const t = this.mon(args[1]);
          if (m && t) m.volatiles.transform = { species: t.species };
        }
        // --- reveals ----------------------------------------------------------------------------------------------
        revealMove(m, move, used) {
          if (!move || move === "struggle" || move === "recharge") return;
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
          if (m.moveActions > 0) out.push("fakeoutused");
          if (m.choiceLock) out.push(`choicelock:${m.choiceLock}`);
          for (const [k, v] of Object.entries(m.volatiles)) {
            if (k === "encore") out.push(`encore:${v.turns ?? 3}:${v.move || ""}`);
            else if (k === "disable") out.push(`disable:${v.turns ?? 4}:${v.move || ""}`);
            else if (k === "substitute") out.push(v.hp ? `substitute:${v.hp}` : "substitute");
            else if (k === "perishsong") out.push(`perishsong:${v.turns}`);
            else if (k === "confusion") out.push(`confusion:${v.turns}`);
            else if (k === "typechange") out.push(`typechange:${toID(v.value || "")}`);
            else if (k === "twoturnmove") out.push(`twoturnmove:${v.move}`);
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
      var { Teams, toID } = require_sd_shim();
      var dexData = require_dex_slim();
      var known = {
        species: new Set(dexData.species.map((s) => toID(s.name))),
        moves: new Set(dexData.moves.map((s) => toID(s.name))),
        items: new Set(dexData.items.map((s) => toID(s.name))),
        abilities: new Set(dexData.abilities.map((s) => toID(s.name)))
      };
      var baseOf = new Map(dexData.species.map((s) => [toID(s.name), toID(s.baseSpecies || s.name)]));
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
          const team = Teams.unpack(l.slice(i + 1));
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
        const names = { p1: all.sides.p1.name, p2: all.sides.p2.name };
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
      module.exports = { ingest: ingest2 };
      if (__require.main === module) main();
    }
  });

  // web/src/worker.js
  var { ingest } = require_ingest();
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
  self.onmessage = async (e) => {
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
