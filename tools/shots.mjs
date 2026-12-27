// ストア用の画像を20言語ぶん撮る（スクリーンショット 1920×1080 を7枚、フィーチャーグラフィック 1024×500）。Playwright と Noto フォントが必要。
// python3 -m http.server 8123 を動かしてから node tools/shots.mjs 0（場面の番号 0〜7。7 はフィーチャーグラフィック）
// 同じ場面を1回だけ描き、文字だけを言語ごとに入れ替えて撮る
import { createRequire } from 'node:module';
import fs from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const OUT = new URL('../docs/store/play/', import.meta.url).pathname, TEXT = JSON.parse(fs.readFileSync(new URL('../docs/store/listings/captions.json', import.meta.url)));
export const CODE = { ja: 'ja-JP', en: 'en-US', es: 'es-ES', pt: 'pt-BR', de: 'de-DE', fr: 'fr-FR', it: 'it-IT', ko: 'ko-KR', 'zh-TW': 'zh-TW', id: 'id', ru: 'ru-RU', vi: 'vi', tr: 'tr-TR', th: 'th', ar: 'ar', hi: 'hi-IN', bn: 'bn-BD', ur: 'ur', sw: 'sw', ta: 'ta-IN' };
const SCENE = [{ n: 'play', d: 46 }, { n: 'mud', q: '&round=2', d: 64 }, { n: 'hill', q: '&round=3', d: 30 }, { n: 'festival', q: '&round=4', d: 66 }, { n: 'duo' }, { n: 'deco' }, { n: 'daily', q: '&round=2' }, { n: 'feature' }];
const at = +process.argv[2] || 0, s = SCENE[at], feature = s.n === 'feature';
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: feature ? { width: 1024, height: 500 } : { width: 960, height: 540 }, deviceScaleFactor: feature ? 1 : 2 });
page.on('pageerror', (e) => console.log('ERR', e.message));
await page.addInitScript(({ daily, menu }) => {
  let h = 7; Math.random = () => { h = (h + 0x6d2b79f5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; // 毎回同じ絵にする
  if (!menu) window.requestAnimationFrame = () => 0; // 描画は撮るときだけ（飾りと今日の2頭はタイトルのカメラを使う）
  localStorage['karapan.wins'] = '24'; const d = new Date(), z = (n) => String(n).padStart(2, '0'); if (daily) localStorage['karapan.daily'] = JSON.stringify({ day: `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`, time: 14.38 });
}, { daily: s.n === 'daily', menu: s.n === 'daily' || s.n === 'deco' });
await page.goto(`http://localhost:8123/?debug&deco=all&lang=ja${s.q || ''}`); await page.waitForSelector('#start:not([disabled])'); if (s.n === 'deco') { await page.click('#deco'); await page.waitForTimeout(6000); await page.evaluate(() => { for (const i of [1, 6, 11]) document.querySelectorAll('#shelf button')[i].click(); }); }
await page.waitForTimeout(300); await page.evaluate(() => __game.stop()); await page.addStyleTag({ content: '*{transition:none!important}html:lang(ur) *{font-family:"Noto Naskh Arabic"!important}' });
if (s.n === 'daily') await page.click('#daily');
else if (s.n !== 'deco') { await page.click(s.n === 'duo' ? '#duo' : '#start'); await page.waitForFunction(() => __game.mode === 'intro', null, { polling: 50 }); }
await page.evaluate(({ s, feature }) => {
  const G = __game;
  if (s.d) { while (G.mode !== 'run') G.sim(1 / 60); for (let i = 0; i < 4000 && G.race.dist < s.d; i++) { const g = G.race.paceGap; G.race.hold(0, g < 0.05); G.race.hold(1, g > -0.05); G.race.x *= 0.97; G.rival.race.dist = G.race.dist - 1.6; G.sim(1 / 60); } }
  else if (s.n === 'duo') for (let k = 0; k < 160; k++) G.sim(1 / 60);
  if (feature) {
    for (let i = 0; i < 110; i++) G.sim(1 / 60);
    const { me, foe, world } = G.parts, c = G.camera, x = me.lane; foe.root.visible = false; for (const e of document.querySelectorAll('#hud,#pad,#stop,#warn')) e.remove();
    c.fov = 34; c.position.set(x + 0.9, 1.4, -6.9); c.lookAt(x, 1.85, -1); c.updateProjectionMatrix(); c.updateMatrixWorld(); world.update(c, 3, x, 0, 1); G.renderer.render(G.scene, c);
  } else G.draw();
  document.getElementById('stop')?.remove(); document.getElementById('toast')?.remove();
  const e = document.createElement('div'); e.id = 'cap';
  e.style.cssText = feature ? 'position:absolute;left:50%;top:20px;transform:translateX(-50%);width:max-content;max-width:900px;text-align:center;color:#fff6e0;-webkit-text-stroke:10px #7a1d16;paint-order:stroke fill;font-weight:900;line-height:1.25'
    : `position:absolute;left:0;right:0;${s.n === 'deco' ? 'left:3%;right:auto;bottom:22px;margin:0;' : 'bottom:22px;margin:auto;'}width:max-content;max-width:${s.n === 'deco' ? '58%' : '92%'};padding:9px 26px;border-radius:14px;background:#c9252d;color:#fff6e0;font-weight:900;font-size:${s.n === 'deco' ? 27 : 32}px;line-height:1.3;text-align:center;z-index:9`;
  document.getElementById('app').append(e);
}, { s, feature });
await page.waitForTimeout(400);
for (const [lang, code] of Object.entries(CODE)) {
  await page.evaluate(async ({ lang, text, s, feature, round }) => {
    const m = await import('/js/i18n.js'), $ = (i) => document.getElementById(i); m.setLang(lang);
    const place = { mud: 'mud', hill: 'hill', festival: 'fest' }[s.n];
    if ($('hRound')) $('hRound').textContent = (s.n === 'duo' ? m.tr('duo') + ' · ' : '') + m.tr('round', { n: round }) + (place ? ' · ' + m.tr(place) : '');
    if (s.n === 'deco') { $('done').click(); $('deco').click(); $('cap').dir = 'auto'; }
    if (s.n === 'daily') { $('dback').click(); $('daily').click(); }
    if (feature) { $('cap').innerHTML = '<div style="font-size:64px"></div><div style="font-size:30px;margin-top:4px;-webkit-text-stroke-width:7px"></div>'; $('cap').children[0].textContent = m.tr('title'); $('cap').children[1].textContent = text[0]; } else $('cap').textContent = text[s.i];
  }, { lang, text: TEXT[lang], s: { ...s, i: at }, feature, round: at < 4 ? at + 1 : 1 });
  await page.waitForTimeout(60);
  const dir = OUT + code + (feature ? '' : '/screenshots'); fs.mkdirSync(dir, { recursive: true });
  await page.screenshot(feature ? { path: dir + '/feature-graphic.png' } : { path: `${dir}/${at + 1}-${s.n}.jpg`, type: 'jpeg', quality: 88 });
}
await browser.close(); console.log(s.n, 'ok');
