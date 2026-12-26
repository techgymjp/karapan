// アプリに入れるファイルを www/ にまとめる（Web 版は main のルートをそのまま公開するので使わない）。アプリ用は --app を付ける
import fs from 'node:fs';
import path from 'node:path';

const root = path.join(import.meta.dirname, '..'), out = path.join(root, 'www');
fs.rmSync(out, { recursive: true, force: true });
for (const item of ['index.html', 'css', 'js', 'lib', 'assets']) fs.cpSync(path.join(root, item), path.join(out, item), { recursive: true });
// Google Play 用のビルドでは本番の広告を使う
const mode = process.env.ADMOB_MODE === 'production' ? 'production' : 'test';
fs.writeFileSync(path.join(out, 'js/ads-config.js'), `// ビルド時に生成\nwindow.AD_MODE = '${mode}';\n`);
// タイトル画面に出すバージョン（CI では VERSION_NAME / VERSION_CODE を使う）
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const version = process.env.VERSION_CODE ? `v${process.env.VERSION_NAME || pkg.version} (build ${process.env.VERSION_CODE})` : 'dev';
fs.writeFileSync(path.join(out, 'js/build-info.js'), `// ビルド時に生成\nwindow.APP_VERSION = '${version}';\n`);
// アプリに入れるときは、Web 版だけの行（撮影・テスト用の window.__game など）を取り除く
const app = process.argv.includes('--app');
if (app) {
  const f = path.join(out, 'js/main.js'), lines = fs.readFileSync(f, 'utf8').split('\n'), kept = lines.filter((l) => !l.includes('@web-only'));
  if (kept.length === lines.length) throw new Error('@web-only not found');
  fs.writeFileSync(f, kept.join('\n'));
}
console.log(`built www/ (${app ? 'app' : 'web'}, ads: ${mode}, version: ${version})`);
