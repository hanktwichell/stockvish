'use strict';
// Choices the referee (battle.js) refused, for the results of pairs.js, final/meet.js and the series of the reader's match. A player is asked again after the first and the second refusal in a row; after the third the referee moves for it, and no player's own count shows that.
/** res: what runBattle gave back; who: {p1: name, p2: name} */
const refusals = (res, who) => (res.errors || []).map(e => ({who: who[e.side], turn: e.turn, choice: e.choice, why: String(e.error).slice(0, 200)}));
/** Refusals nobody told the player of: there the referee chose in its place. A stand-in move, so it stands under trouble. told: how often the player was asked again. */
const standIn = (refused, name, told) => { const n = refused.filter(x => x.who === name).length - told; return n > 0 ? [['referee', n]] : []; };
module.exports = {refusals, standIn};
