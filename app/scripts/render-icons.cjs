// Renders the Stockvish app icon (direction B) to PNGs with Playwright: node scripts/render-icons.cjs
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const web = path.join(__dirname, '..', 'web');
const art = fs.readFileSync(path.join(web, 'img', 'dracovish.png')).toString('base64');
const pixel = fs.readFileSync(path.join(web, 'img', 'dracovish-pixel.png')).toString('base64');
const icon = (size) => {
  const small = size <= 48;
  const cell = size / 4;
  const pad = size * 0.065;
  return `<!DOCTYPE html><html><body style="margin:0;background:transparent">
<div style="width:${size}px;height:${size}px;border-radius:${size * 0.227}px;position:relative;overflow:hidden;
  background:conic-gradient(#1d2a36 25%,#16212b 0 50%,#1d2a36 0 75%,#16212b 0) 0 0/${cell}px ${cell}px;
  box-shadow:inset 0 0 0 ${Math.max(1, size / 110)}px #2f4d6e">
  <div style="position:absolute;inset:0;background:radial-gradient(circle at 50% 45%,rgba(124,196,236,.28),transparent 62%)"></div>
  <img src="data:image/png;base64,${small ? pixel : art}" style="position:absolute;inset:${small ? 0 : pad}px;width:${small ? size : size - 2 * pad}px;height:${small ? size : size - 2 * pad}px;${small ? 'image-rendering:pixelated;' : `filter:drop-shadow(0 ${size / 28}px ${size / 22}px rgba(0,0,0,.5));`}">
  ${small ? '' : `<div style="position:absolute;right:${size * 0.073}px;top:${size * 0.1}px;bottom:${size * 0.1}px;width:${size * 0.045}px;border-radius:${size}px;background:#e0505a;overflow:hidden">
    <i style="position:absolute;left:0;right:0;bottom:0;height:68%;background:#f2f6fa"></i></div>`}
</div></body></html>`;
};
(async () => {
  const outDir = process.argv[2] || path.join(web, 'img');
  const browser = await chromium.launch();
  for (const size of [1024, 512, 192, 180, 32, 16]) {
    const page = await browser.newPage({ viewport: { width: size, height: size } });
    await page.setContent(icon(size));
    await page.screenshot({ path: path.join(outDir, `icon-${size}.png`), omitBackground: true, clip: { x: 0, y: 0, width: size, height: size } });
    await page.close();
  }
  await browser.close();
  console.log('icons written to', outDir);
})();
