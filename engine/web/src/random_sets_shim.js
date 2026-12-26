'use strict';
// The browser's stand-in for harness/random_sets (what Showdown's random teams can hold): the page and the App only
// take VGC battles, and the real one reads files when it loads. No battle counts as random here, so the rest is never asked.
const no = () => { throw new Error('random battles are not in the browser build'); };
module.exports = {isRandom: () => false, setsFor: no, unseen: no, ownPoints: no, setSpecies: no};
