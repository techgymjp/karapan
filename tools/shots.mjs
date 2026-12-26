// ストア用のスクリーンショット（1920×1080、日英 各5枚）とフィーチャーグラフィック（1024×500）を撮る。Playwright が必要。
// python3 -m http.server 8123 を動かしてから node tools/shots.mjs ja（en、feature も同じ）
import { createRequire } from 'node:module';
import fs from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const OUT = new URL('../docs/store/', import.meta.url).pathname, job = process.argv[2] || 'ja', lang = job === 'en' ? 'en' : 'ja';
const TEXT = {
  ja: ['2頭の足音を、ひとつに', '泥を蹴って、追い越せ', '丘の村は、牛車で走る', '夕暮れの祭りで、見せ場を作れ', '1台を2人で持って、息を合わせる'],
  en: ['Two bulls. One rhythm.', 'Charge through the mud', 'Ride a cart through the hills', 'Shine at the dusk festival', 'Share one phone, share the beat'],
}[lang];
const SHOT = [{ q: '', d: 46 }, { q: '&round=2', d: 64 }, { q: '&round=3', d: 30 }, { q: '&round=4', d: 66 }, { q: '', two: true }];
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
async function open(q, size, scale) {
  const page = await browser.newPage({ viewport: size, deviceScaleFactor: scale }); page.on('pageerror', (e) => console.log('ERR', e.message)); await page.addInitScript(() => { window.requestAnimationFrame = () => 0; }); // 描画は撮るときだけ
  await page.goto(`http://localhost:8123/?debug&deco=all&lang=${lang}${q}`); await page.waitForSelector('#start:not([disabled])'); await page.evaluate(() => __game.stop()); return page;
}
const start = async (page, id) => { await page.click(id); await page.waitForFunction(() => __game.mode === 'intro', null, { polling: 50 }); };
// 走らせる：足並みをそろえた状態で d (m) まで進める
const ride = (page, d) => page.evaluate((d) => {
  const G = __game; while (G.mode !== 'run') G.sim(1 / 60);
  for (let i = 0; i < 4000 && G.race.dist < d; i++) { const g = G.race.paceGap; G.race.hold(0, g < 0.05); G.race.hold(1, g > -0.05); G.race.x *= 0.97; G.rival.race.dist = G.race.dist - 1.6; G.sim(1 / 60); }
}, d);
async function photo(page, file, size) { await page.evaluate(() => __game.draw()); await page.waitForTimeout(450); await page.screenshot({ path: file, type: 'jpeg', quality: 92 }); console.log(file.replace(OUT, '')); }
if (job === 'feature') {
  const page = await open('&round=4', { width: 1024, height: 500 }, 1); await start(page, '#start');
  await page.evaluate(() => { const G = __game; for (let i = 0; i < 110; i++) G.sim(1 / 60); const { me, foe, world } = G.parts, c = G.camera, x = me.lane; foe.root.visible = false; for (const e of document.querySelectorAll('#hud,#pad,#stop,#warn')) e.remove(); c.fov = 30; c.position.set(x + 1.3, 1.3, -7.6); c.lookAt(x, 1.35, -1); c.updateProjectionMatrix(); c.updateMatrixWorld(); world.update(c, 3, x, 0, 1); G.renderer.render(G.scene, c); });
  await page.screenshot({ path: OUT + 'feature-graphic.png' });
} else {
  fs.mkdirSync(OUT + lang, { recursive: true });
  for (let i = 0; i < SHOT.length; i++) {
    const s = SHOT[i], page = await open(s.q, { width: 960, height: 540 }, 2); await start(page, s.two ? '#duo' : '#start');
    if (s.two) await page.evaluate(() => { for (let k = 0; k < 160; k++) __game.sim(1 / 60); }); else await ride(page, s.d);
    await page.evaluate((t) => { document.getElementById('stop').remove(); const e = document.createElement('div'); e.textContent = t; e.style.cssText = 'position:absolute;left:0;right:0;bottom:22px;margin:auto;width:max-content;padding:9px 26px;border-radius:14px;background:#c9252d;color:#fff6e0;font-weight:900;font-size:34px;line-height:1.3'; document.getElementById('app').append(e); }, TEXT[i]);
    await photo(page, `${OUT}${lang}/${i + 1}.jpg`); await page.close();
  }
}
await browser.close();
