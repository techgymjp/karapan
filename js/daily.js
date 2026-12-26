// 今日の2頭：日付から同じ組み合わせを作る。全員が同じ2頭・同じ舞台で、1日1回のタイム勝負。
const d2 = (n) => String(n).padStart(2, '0');
export const today = (d = new Date()) => `${d.getFullYear()}-${d2(d.getMonth() + 1)}-${d2(d.getDate())}`;
export const seeded = (text) => { let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = (h + 0x6d2b79f5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const KEY = 'karapan.daily';
export const daily = {
  get() { try { const v = JSON.parse(localStorage.getItem(KEY)); return v && v.day === today() ? v : null; } catch (e) { return null; } },
  // time: 秒。コースアウトは null
  set(day, time) { try { localStorage.setItem(KEY, JSON.stringify({ day, time })); } catch (e) { /* 保存できない環境 */ } },
};
