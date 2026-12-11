// The trip film feature's screenshot (v1.2.0), made until a real capture of the film exists:
// one frame of a film as the app draws it (NomadBudget src/components/tripFilm/drawFilmFrame.ts),
// at the moment the route lands in Turkey. The globe is the hero's own, close up, with the
// legs flown so far; over it the film's veil, the polaroid stack (the country covers the
// app ships), the country's name pill, the money it scored and the days spent.
//
//   node scripts/film-shot.mjs            (APP defaults to ../NomadBudget)
//
// The globe comes from scripts/globe-still.mjs, which needs the dev server
// (npm run dev -- --port 4399). Once made it is kept in .work/film-globe.png and reused;
// delete it to shoot the globe again. Sizes are the film's, at 1080 wide, times K.
// Needs Chrome (CHROME to point elsewhere). Writes public/shots/film.webp.

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import sharp from 'sharp';
import { chromium } from 'playwright-core';

const APP = path.resolve(process.env.APP ?? '../NomadBudget');
const CHROME = process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const file = (p) => `file:///${path.resolve(p).replace(/\\/g, '/')}`;
const dataUrl = (p, type) => `data:${type};base64,${fs.readFileSync(p).toString('base64')}`;

/** The phone's screen in points; the film fills it edge to edge, as the app's preview does. */
const W = 390, H = 844;
const K = W / 1080;
/** The stop's dot: the camera's focus, ~64% down the screen (`camera.ts`). */
const DOT = { x: W / 2, y: Math.round(H * 0.64) };
/** The polaroid stack's rest point (`STACK_CY`). */
const STACK_Y = H * 0.27;
/** The globe still's size in points; its centre is put on the dot. */
const GLOBE = 1100;

const globe = '.work/film-globe.png';
if (!fs.existsSync(globe)) {
  // Turkey's anchor (src/data/geo.json), close in, at 14 s: the third leg landed, the
  // fourth not yet flown. No chips: the film names the place with its own pill.
  fs.mkdirSync('.work', { recursive: true });
  execFileSync('node', ['scripts/globe-still.mjs', globe, '14000', String(GLOBE), 'en'], {
    stdio: 'inherit',
    env: { ...process.env, NOSPACE: '1', EDGE: '0', PAD: '0', DSF: '3', VIEW: '34.6,39.4,1.35', HIDE: 'FR,ES,MA,TR,GE,TH,MY,ID,MX' },
  });
}

const caveat = path.join(APP, 'node_modules/@expo-google-fonts/caveat/600SemiBold/Caveat_600SemiBold.ttf');
const inter = path.resolve('node_modules/@fontsource-variable/inter/index.css');

/** Under the top card, each pushed further down the stack: darker, turned the other way. */
const CARDS = [
  { cc: 'es', name: 'Spain', line: '9 days · €52/day', x: -16, y: 6, rot: -9, shade: 0.5 },
  { cc: 'ma', name: 'Morocco', line: '14 days · €31/day', x: 14, y: 3, rot: 8, shade: 0.25 },
  { cc: 'tr', name: 'Turkey', line: '24 days · €38/day', x: 0, y: 0, rot: -3, shade: 0 },
];
const CARD_W = 600 * K, PAD = 26 * K;
const PIC_W = CARD_W - 2 * PAD, PIC_H = PIC_W * 0.75;
const CARD_H = PAD + PIC_H + 150 * K;

const polaroid = (c) => `
  <div class="card" style="left:${W / 2 - CARD_W / 2 + c.x}px;top:${STACK_Y - CARD_H / 2 + c.y}px;transform:rotate(${c.rot}deg)">
    <img class="pic" src="${dataUrl(`public/countries/${c.cc}.webp`, 'image/webp')}" alt="">
    <div class="strip">
      <img class="flag" src="${dataUrl(`public/flags/${c.cc}.svg`, 'image/svg+xml')}" alt="">
      <div><div class="name">${c.name}</div><div class="line">${c.line}</div></div>
    </div>
    ${c.shade ? `<div class="shade" style="opacity:${0.45 * c.shade}"></div>` : ''}
  </div>`;

// The pill over the dot (`drawCaption`), the score over the pill and the stay under the dot
// (`drawScore`), each a little way into its rise.
const PILL_H = 80 * K, PILL_GAP = 34 * K;
const pillTop = DOT.y - PILL_GAP - PILL_H;
const SCORE = 84 * K, STAY = 64 * K;
const scoreY = pillTop - 22 * K - 18;
const stayY = DOT.y + 30 * K + STAY * 0.72 + 10;
const edgeText = (text, y, size, ink, edge) => `
  <svg class="score" width="${W}" height="${size * 1.4}" style="top:${y - size * 0.72 - size * 0.2}px">
    <text x="${W / 2}" y="${size * 0.72 + size * 0.2}" text-anchor="middle" font-size="${size}" fill="${ink}"
      stroke="${edge}" stroke-opacity="0.85" stroke-width="${10 * K}" stroke-linejoin="round" paint-order="stroke">${text}</text>
  </svg>`;

const html = `<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="${file(inter)}">
<style>
  @font-face { font-family: Caveat; src: url('${file(caveat)}'); font-weight: 600; }
  * { margin: 0; box-sizing: border-box; }
  body { width: ${W}px; height: ${H}px; position: relative; overflow: hidden; background: #05070F;
    font-family: 'Inter Variable', sans-serif; -webkit-font-smoothing: antialiased; }
  .globe { position: absolute; width: ${GLOBE}px; height: ${GLOBE}px; left: ${DOT.x - GLOBE / 2}px; top: ${DOT.y - GLOBE / 2}px; }
  .veil { position: absolute; left: 0; top: 0; width: ${W}px; height: ${H * 0.62}px;
    background: linear-gradient(rgba(5,7,15,.85), rgba(5,7,15,0)); }
  .card { position: absolute; width: ${CARD_W}px; height: ${CARD_H}px; background: #FBFAF6; padding: ${PAD}px;
    box-shadow: ${6 * K}px ${14 * K}px ${18 * K}px rgba(0,0,0,.28); }
  .pic { display: block; width: ${PIC_W}px; height: ${PIC_H}px; object-fit: cover; }
  .strip { display: flex; align-items: center; gap: ${22 * K}px; height: ${150 * K}px; }
  .flag { width: ${80 * K}px; height: ${80 * K}px; border-radius: 50%; object-fit: cover; flex: none; }
  .name { font-family: Caveat; font-weight: 600; font-size: ${60 * K}px; line-height: 1; color: #1C1C1C; }
  .line { font-family: Caveat; font-weight: 600; font-size: ${48 * K}px; line-height: 1.05; color: #5A5A5A; }
  .shade { position: absolute; inset: 0; background: #000; }
  .pill { position: absolute; top: ${pillTop}px; left: 50%; transform: translateX(-50%); height: ${PILL_H}px;
    display: flex; align-items: center; gap: ${16 * K}px; padding: 0 ${26 * K}px; border-radius: ${PILL_H / 2}px;
    background: rgba(5,7,15,.78); border: ${1.5 * K}px solid rgba(255,255,255,.16); box-shadow: 0 ${4 * K}px ${10 * K}px rgba(0,0,0,.35);
    color: #fff; font-size: ${46 * K}px; font-weight: 600; white-space: nowrap; }
  .pill img { width: ${52 * K}px; height: ${52 * K}px; border-radius: 50%; object-fit: cover; }
  .score { position: absolute; left: 0; overflow: visible; font-family: 'Inter Variable'; font-weight: 900; }
</style></head><body>
  <img class="globe" src="${file(globe)}" alt="">
  <div class="veil"></div>
  ${CARDS.map(polaroid).join('')}
  <div class="pill"><img src="${dataUrl('public/flags/tr.svg', 'image/svg+xml')}" alt="">Turkey</div>
  ${edgeText('€912', scoreY, SCORE, '#52D69B', '#11371C')}
  ${edgeText('24 days', stayY, STAY, '#FFFFFF', '#05070F')}
</body></html>`;

fs.writeFileSync('.work/film-shot.html', html);
const browser = await chromium.launch({ executablePath: CHROME });
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 3 });
await page.goto(file('.work/film-shot.html'));
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(300);
const png = await page.screenshot({ type: 'png' });
await browser.close();
fs.writeFileSync('.work/film-shot.png', png);
await sharp(png).resize(720).webp({ quality: 82 }).toFile('public/shots/film.webp');
console.log('public/shots/film.webp');
