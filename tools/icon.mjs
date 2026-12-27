// アプリのアイコン、起動画面、ストア用のアイコンを描く（Playwright が必要）。 node tools/icon.mjs
import { createRequire } from 'node:module';
import fs from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const RES = new URL('../android/app/src/main/res/', import.meta.url).pathname, STORE = new URL('../docs/store/', import.meta.url).pathname;

const back = `<linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset=".12" stop-color="#1f8577"/><stop offset=".5" stop-color="#7cc3a2"/><stop offset=".72" stop-color="#fbdc8a"/></linearGradient><rect x="-54" y="-54" width="108" height="108" fill="url(#s)"/><path d="M-54 20Q-40 10 -26 18Q-8 8 10 17Q30 7 54 19V30H-54Z" fill="#3f8f5c"/><path d="M-54 25Q0 18 54 25V54H-54Z" fill="#b5652f"/>`;
// 正面を向いた牛の顔。c: 毛の色 [明, 暗]
const head = (x, y, r, c) => `<g transform="translate(${x} ${y}) rotate(${r})">
<path d="M-7 -12C-17 -13 -19 -23 -14 -31C-13 -23 -9 -19 -3 -17ZM7 -12C17 -13 19 -23 14 -31C13 -23 9 -19 3 -17Z" fill="#f3e6c8" stroke="#3a1710" stroke-width="1.5" stroke-linejoin="round"/>
<circle cx="-14" cy="-31" r="2.9" fill="#c9252d" stroke="#3a1710" stroke-width="1.2"/><circle cx="14" cy="-31" r="2.9" fill="#c9252d" stroke="#3a1710" stroke-width="1.2"/>
<path d="M-9 -9C-15 -13 -21 -11 -22 -8C-19 -3 -13 -3 -9 -5ZM9 -9C15 -13 21 -11 22 -8C19 -3 13 -3 9 -5Z" fill="${c[1]}" stroke="#3a1710" stroke-width="1.5" stroke-linejoin="round"/>
<path d="M-10 -13Q0 -19 10 -13Q12 -2 8 8Q8 18 0 19Q-8 18 -8 8Q-12 -2 -10 -13Z" fill="${c[0]}" stroke="#3a1710" stroke-width="1.6"/>
<path d="M-8 8Q0 3 8 8Q9 19 0 19.6Q-9 19 -8 8Z" fill="#fff3df" stroke="#3a1710" stroke-width="1.6"/><ellipse cx="-3.4" cy="12" rx="1.5" ry="2.1" fill="#3a1710"/><ellipse cx="3.4" cy="12" rx="1.5" ry="2.1" fill="#3a1710"/>
<path d="M-10.4 -11Q0 -16 10.4 -11L10.7 -6.6Q0 -11 -10.7 -6.6Z" fill="#c9252d"/><path d="M0 -13.6L3.4 -9.6L0 -4.6L-3.4 -9.6Z" fill="#f7c23c" stroke="#3a1710" stroke-width=".8"/>
<circle cx="-6" cy="-1" r="2.3" fill="#24110c"/><circle cx="6" cy="-1" r="2.3" fill="#24110c"/><circle cx="-5.3" cy="-1.8" r=".8" fill="#fff"/><circle cx="6.7" cy="-1.8" r=".8" fill="#fff"/></g>`;
const front = `<path d="M-32 21Q0 14 32 21" stroke="#3a1710" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M-32 21Q0 14 32 21" stroke="#c9252d" stroke-width="4.2" fill="none" stroke-linecap="round"/><circle cx="-32" cy="21" r="3.4" fill="#f7c23c" stroke="#3a1710" stroke-width="1.2"/><circle cx="32" cy="21" r="3.4" fill="#f7c23c" stroke="#3a1710" stroke-width="1.2"/>${head(-14.5, 7, -5, ['#a3512b', '#84401f'])}${head(14.5, 7, 5, ['#ead2a4', '#cfae7a'])}`;
const svg = (w, h, inner, view = '-54 -54 108 108') => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${view}" preserveAspectRatio="xMidYMid slice">${inner}</svg>`;

const browser = await chromium.launch(), page = await browser.newPage();
async function draw(file, w, h, code, alpha = false) {
  await page.setViewportSize({ width: w, height: h });
  await page.setContent(`<style>*{margin:0}body{background:transparent;overflow:hidden}svg{display:block}</style>${code}`);
  fs.mkdirSync(file.replace(/\/[^/]*$/, ''), { recursive: true }); await page.screenshot({ path: file, omitBackground: alpha });
}
const FULL = '-39 -40 78 78'; // 角丸やストア用：絵を大きく
for (const [d, n] of Object.entries({ ldpi: 36, mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 })) {
  const dir = `${RES}mipmap-${d}/`, a = n * 2.25;
  await draw(dir + 'ic_launcher_background.png', a, a, svg(a, a, back));
  await draw(dir + 'ic_launcher_foreground.png', a, a, svg(a, a, `<g transform="scale(.86)">${front}</g>`), true); // 丸く切られても角が欠けない大きさ
  await draw(dir + 'ic_launcher.png', n, n, svg(n, n, `<clipPath id="c"><rect x="-39" y="-40" width="78" height="78" rx="15"/></clipPath><g clip-path="url(#c)">${back}${front}</g>`, FULL), true);
  await draw(dir + 'ic_launcher_round.png', n, n, svg(n, n, `<clipPath id="c"><circle cx="0" cy="-1" r="39"/></clipPath><g clip-path="url(#c)">${back}<g transform="scale(.86)">${front}</g></g>`, FULL), true);
}
await draw(STORE + 'play/icon-512.png', 512, 512, svg(512, 512, back + front, FULL));
const splash = (w, h) => { const s = Math.min(w, h) * 0.5; return `<div style="width:${w}px;height:${h}px;background:#c89b5c;display:grid;place-items:center"><div style="border-radius:22%;overflow:hidden;width:${s}px;height:${s}px">${svg(s, s, back + front, FULL)}</div></div>`; };
const SIZE = { ldpi: [320, 240], mdpi: [480, 320], hdpi: [800, 480], xhdpi: [1280, 720], xxhdpi: [1600, 960], xxxhdpi: [1920, 1280] };
await draw(RES + 'drawable/splash.png', 480, 320, splash(480, 320));
for (const [d, [w, h]] of Object.entries(SIZE)) { await draw(`${RES}drawable-land-${d}/splash.png`, w, h, splash(w, h)); await draw(`${RES}drawable-port-${d}/splash.png`, h, w, splash(h, w)); }
await browser.close();
