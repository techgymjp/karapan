// 結果の写真。ゴールの瞬間を正面から撮り、白いふちと文字を付けて1枚の画像にする。
const PW = 960, PH = 640, M = 34, FOOT = 104;

// 泥田ではレンズにも泥が飛ぶ
function mudOnLens(g) {
  for (let i = 0; i < 11; i++) {
    const a = Math.random() * 6.283, x = PW / 2 + Math.cos(a) * PW * (0.44 + Math.random() * 0.1), y = PH / 2 + Math.sin(a) * PH * (0.42 + Math.random() * 0.12), r = 10 + Math.random() ** 2 * 46;
    const blot = (cx, cy, q) => { g.beginPath(); for (let k = 0; k < 60; k++) { const t = k / 60 * 6.283, w = q * (1 + 0.11 * Math.sin(t * 3 + i) + 0.09 * Math.sin(t * 5 + i * 2) + 0.07 * Math.sin(t * 8 + i * 3)); g.lineTo(cx + Math.cos(t) * w, cy + Math.sin(t) * w * 0.86); } g.fill(); };
    g.fillStyle = 'rgba(74,46,26,.93)'; const q = g.createRadialGradient(x - r * 0.3, y - r * 0.35, 0, x, y, r * 1.2); q.addColorStop(0, 'rgba(128,90,58,.95)'); q.addColorStop(0.5, 'rgba(88,56,32,.95)'); q.addColorStop(1, 'rgba(62,38,20,.95)'); g.fillStyle = q; blot(x, y, r); g.fillStyle = 'rgba(80,50,28,.95)';
    for (let k = 0; k < 9; k++) { const t = Math.random() * 6.283, d = r * (1.15 + Math.random() * 1.1); blot(x + Math.cos(t) * d, y + Math.sin(t) * d, r * (0.06 + Math.random() * 0.14)); }
  }
}
// shoot: 960x640 で描いて canvas を返す関数
export function takePhoto(shoot, { title, line, url, mud }) {
  const c = document.createElement('canvas'); c.width = PW + M * 2; c.height = PH + M + FOOT; const g = c.getContext('2d');
  g.fillStyle = '#fffaf0'; g.fillRect(0, 0, c.width, c.height);
  g.save(); g.translate(M, M); g.beginPath(); g.rect(0, 0, PW, PH); g.clip(); g.drawImage(shoot(PW, PH), 0, 0, PW, PH);
  if (mud) mudOnLens(g); g.restore();
  const font = (px, w) => `${w} ${px}px system-ui,-apple-system,"Hiragino Sans","Noto Sans JP","Noto Sans",sans-serif`, mid = c.width / 2, y = M + PH;
  const fit = (s, px, w, max) => { do g.font = font(px, w); while (g.measureText(s).width > max && --px > 12); };
  g.fillStyle = '#3a1710'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const s = title + '　' + line; fit(s, 40, 800, PW); g.fillText(s, mid, y + 38); g.fillStyle = '#8b5a45'; g.font = font(22, 600); g.fillText('#techgym  ' + url.replace('https://', '').replace(/\/$/, ''), mid, y + 78);
  return new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.88));
}
