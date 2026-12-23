// Browser test of "From a picture": node test/picture.cjs, or with --site <dir> on the web build.
// Draws a team screen in the game's layout (both tabs in one picture), so the panel finder, the text
// reader, the matching and the page are all tested without anyone's screenshot or a network.
const fs = require('node:fs');
const assert = require('node:assert/strict');
let chromium;
try { ({ chromium } = require('playwright')); } catch { console.log('Picture test skipped: Playwright is not installed.'); process.exit(0); }
const { base, SITE, start, ready } = require('./serve.cjs');

const C = { Normal: '#a3a3a4', Fire: '#d42727', Water: '#2980f0', Grass: '#489b36', Ground: '#8b5228', Flying: '#85b8ea', Psychic: '#e84579', Rock: '#aea887', Ghost: '#6c436c', Dragon: '#5563d8', Dark: '#504342', Steel: '#669db8', Fairy: '#e876e9', Fighting: '#fb8106', Poison: '#8b45c7', '♂': '#1040e0', '♀': '#d01020' };
// Spanish, as the game shows it. Stats: value, points and the nature's mark (+ or -).
const TEAM = [
  ['Rillaboom', '♂', ['Grass'], 'Herbogénesis', 'Semilla Milagro', [['Mazazo', 'Grass'], ['Fitoimpulso', 'Grass'], ['Fuerza Equina', 'Ground'], ['Sorpresa', 'Normal']], [[207, 32], [194, 32, '+'], [110, 0], [72, 0, '-'], [92, 2], [105, 0]]],
  ['Salamence', '♀', ['Dragon', 'Flying'], 'Intimidación', 'Salamencita', [['Vozarrón', 'Normal'], ['Cometa Draco', 'Dragon'], ['Viento Afín', 'Flying'], ['Protección', 'Normal']], [[172, 2], [139, 0, '-'], [100, 0], [162, 32], [100, 0], [167, 32, '+']]],
  ['Gholdengo', '', ['Steel', 'Ghost'], 'Cuerpo Áureo', 'Vidasfera', [['Fiebre Dorada', 'Steel'], ['Bola Sombra', 'Ghost'], ['Maquinación', 'Dark'], ['Protección', 'Normal']], [[194, 32], [72, 0, '-'], [115, 0], [203, 32, '+'], [113, 2], [104, 0]]],
  ['Incineroar', '♂', ['Fire', 'Dark'], 'Intimidación', 'Baya Zidra', [['Envite Ígneo', 'Fire'], ['Desarme', 'Dark'], ['Última Palabra', 'Dark'], ['Sorpresa', 'Normal']], [[202, 32], [135, 0], [130, 20], [90, 0, '-'], [135, 13, '+'], [81, 1]]],
  ['Arcanine', '♂', ['Fire', 'Rock'], 'Cabeza Roca', 'Banda Aguante', [['Envite Ígneo', 'Fire'], ['Testarazo', 'Rock'], ['Velocidad Extrema', 'Normal'], ['Protección', 'Normal']], [[172, 2], [167, 32], [100, 0], [103, 0, '-'], [100, 0], [156, 32, '+']]],
  ['Sneasler', '♀', ['Fighting', 'Poison'], 'Liviano', '', [['A Bocajarro', 'Fighting'], ['Garra Nociva', 'Poison'], ['Sorpresa', 'Normal'], ['Protección', 'Normal']], [[157, 2], [182, 32], [80, 0], [54, 0, '-'], [100, 0], [189, 32, '+']]],
];

/** Runs in the page. */
function draw([team, C]) {
  const c = document.createElement('canvas'), g = c.getContext('2d');
  c.width = 1920; c.height = 1700;
  g.fillStyle = '#fdebc8'; g.fillRect(0, 0, c.width, c.height);
  g.textBaseline = 'middle';
  const text = (t, x, y, size, right) => { g.fillStyle = '#fff'; g.font = `${size}px "Trebuchet MS", Arial, sans-serif`; g.textAlign = right ? 'right' : 'left'; g.fillText(t, x, y); };
  const icon = (kind, x, y) => { if (!kind) return; g.fillStyle = C[kind]; g.fillRect(x - 15, y - 15, 30, 30); g.fillStyle = '#fff'; g.fillRect(x - 5, y - 5, 10, 10); };
  for (const [tab, top] of [['moves', 100], ['stats', 900]]) team.forEach(([name, gender, types, ability, item, moves, stats], i) => {
    const x = 185 + (i % 2) * 801, y = top + (i >> 1) * 218;
    g.fillStyle = '#7d6fc8'; g.fillRect(x, y, 750, 191);
    g.fillStyle = '#5a48af'; g.fillRect(x, y, 440, 48);
    text(name, x + 84, y + 28, 32);
    icon(gender, x + 331, y + 27); icon(types[0], x + 368, y + 27); icon(types[1], x + 410, y + 27);
    if (tab === 'moves') {
      text(ability, x + 93, y + 74, 25); text(item, x + 93, y + 122, 25);
      moves.forEach(([m, type], k) => { const at = y + 30 + k * 45; icon(type, x + 473, at); text(m, x + 501, at, 25); });
    } else stats.forEach(([value, points, mark], k) => {
      const sx = x + (k > 2 ? 351 : 0), sy = y + 76 + (k % 3) * 45;
      g.fillStyle = '#fff'; g.fillRect(sx + 40, sy - 14, 34, 28);
      text(['PS', 'Ataque', 'Defensa', 'At. Esp.', 'Def. Esp.', 'Velocidad'][k], sx + 90, sy, 23);
      if (mark) { g.fillStyle = mark === '+' ? '#ff8090' : '#60d0ff'; g.fillRect(sx + 196, sy - 9, 14, 18); }
      text(String(value), sx + 273, sy, 25, true); text(String(points), sx + 349, sy, 25, true);
      g.fillStyle = '#404878'; g.fillRect(sx + 278, sy - 3, 44, 6);
    });
  });
  return c.toDataURL('image/png').split(',')[1];
}

(async () => {
  const server = start();
  let browser;
  try {
    await ready();
    browser = await chromium.launch();
    const page = await (await browser.newContext({ serviceWorkers: 'block' })).newPage(), errors = [], asked = [];
    page.on('pageerror', e => errors.push(String(e)));
    page.on('request', r => { if (!r.url().startsWith(base) && !/^(blob|data):|^https:\/\/play\.pokemonshowdown\.com\/sprites\//.test(r.url())) asked.push(r.url()); });
    await page.goto(base + '/');
    await page.waitForFunction(() => document.querySelectorAll('#format option').length > 0, null, { timeout: 60000 });
    await page.click('[data-tab=battle]');
    const png = Buffer.from(await page.evaluate(draw, [TEAM, C]), 'base64');
    if (process.env.KEEP) fs.writeFileSync(process.env.KEEP, png);

    // Chosen from disk: both tabs are in the one picture.
    await page.click('[data-from-picture=mine]');
    assert.ok(await page.locator('.picture-go button').isDisabled(), 'nothing to read yet');
    await page.setInputFiles('.picture input[type=file]', { name: 'team.png', mimeType: 'image/png', buffer: png });
    await page.waitForFunction(() => document.querySelectorAll('.picture-list canvas').length === 2);
    assert.match(await page.innerText('.picture-list'), /Moves tab[\s\S]*Stats tab/);
    await page.click('.picture-go button');
    await page.waitForFunction(() => !document.querySelector('.picture').open, null, { timeout: 60000 });
    const paste = await page.inputValue('#my-paste');
    if (process.env.UI_DEBUG) console.log(paste);
    for (const want of ['Rillaboom @ Miracle Seed', 'Salamence @ Salamencite', 'Gholdengo @ Life Orb', 'Incineroar @ Sitrus Berry', 'Arcanine-Hisui @ Focus Sash', 'Sneasler', '- High Horsepower', '- Draco Meteor', '- Make It Rain', '- Parting Shot', '- Head Smash', '- Dire Claw', 'Ability: Unburden', 'EVs: 32 HP / 20 Def / 13 SpD / 1 Spe', 'Careful Nature', 'Timid Nature']) assert.ok(paste.includes(want), `${want} in\n${paste}`);
    assert.ok(!/Sneasler @/.test(paste), 'no item stays no item');
    assert.match(await page.innerText('#my-read'), /Read from the picture \(.*Spanish\)\. Natures and stat points are the picture’s/);
    assert.deepEqual(asked, [], 'the picture goes nowhere');
    // Another team in the box: the note about the picture goes.
    await page.fill('#my-paste', 'Pikachu\n- Protect');
    await page.waitForFunction(() => !document.querySelector('#my-read').textContent);

    // From a post on X (its two services stubbed), for the opponent.
    const cors = { 'access-control-allow-origin': '*' };
    await page.route('https://api.fxtwitter.com/status/*', r => r.fulfill({ contentType: 'application/json', headers: cors, body: JSON.stringify(/\/123456$/.test(r.request().url()) ? { tweet: { media: { photos: [{ url: 'https://pbs.twimg.com/media/a.png?name=orig' }] } } } : { code: 404 }) }));
    await page.route('https://pbs.twimg.com/**', r => r.fulfill({ contentType: 'image/png', headers: cors, body: png }));
    await page.click('[data-from-picture=opp]');
    const link = page.locator('.picture-link input'), says = re => page.waitForFunction(s => new RegExp(s).test(document.querySelector('.picture-says').textContent), re);
    await link.fill('hello'); await link.press('Enter'); await says('isn’t a link');
    await link.fill('https://x.com/someone/status/999'); await link.press('Enter'); await says('can’t be read');
    await link.fill('https://x.com/someone/status/123456?s=20'); await link.press('Enter');
    await page.waitForFunction(() => document.querySelectorAll('.picture-list canvas').length === 2);
    await page.click('.picture-go button');
    await page.waitForFunction(() => !document.querySelector('.picture').open, null, { timeout: 60000 });
    assert.equal(await page.inputValue('#opp-paste'), paste, 'the same team from the post');

    // Pasted straight into a team box; and a picture that isn't a team screen.
    await page.evaluate(b64 => {
      const data = new DataTransfer();
      data.items.add(new File([Uint8Array.from(atob(b64), c => c.charCodeAt(0))], 'x.png', { type: 'image/png' }));
      document.querySelector('#my-paste').dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
    }, png.toString('base64'));
    await page.waitForFunction(() => document.querySelector('.picture').open && document.querySelectorAll('.picture-list canvas').length === 2);
    await page.keyboard.press('Escape');
    await page.click('[data-from-picture=mine]');
    assert.equal(await page.locator('.picture-list canvas').count(), 0, 'opens empty again');
    await page.setInputFiles('.picture input[type=file]', { name: 'logo.png', mimeType: 'image/png', buffer: fs.readFileSync(`${__dirname}/../web/img/${fs.readdirSync(`${__dirname}/../web/img`).find(f => f.endsWith('.png'))}`) });
    await says('No team screen found');
    assert.deepEqual(errors, []);
    console.log(`Picture test passed (${SITE ? 'web build' : 'local app'}).`);
  } finally {
    if (browser) await browser.close();
    server.kill();
  }
})().catch(e => { console.error(e); process.exit(1); });
