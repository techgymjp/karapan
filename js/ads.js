// Google AdMob の広告（アプリのときだけ動く。Web 版では何もしない）。構成は techgymjp/jackal の ads.js と同じ
import './ads-config.js';

// 空の種類は本番ビルド（ストア用）では出さない
const UNITS = {
  // Google 公式のテスト用広告ユニット
  test: { inter: 'ca-app-pub-3940256099942544/1033173712', reward: 'ca-app-pub-3940256099942544/5224354917', banner: 'ca-app-pub-3940256099942544/6300978111' },
  production: { inter: 'ca-app-pub-6411535997477460/3923258391', reward: 'ca-app-pub-6411535997477460/3434650720', banner: 'ca-app-pub-6411535997477460/9944218752' },
};
const RETRY_MS = 20000; // 読み込みに失敗したら少し待って再挑戦する
const cap = window.Capacitor;
export const NATIVE = !!cap?.isNativePlatform?.();
export const plugin = (name) => (NATIVE ? cap.Plugins?.[name] : null) || null;
const testing = window.AD_MODE !== 'production', ids = UNITS[testing ? 'test' : 'production'];
const AdMob = ids.inter || ids.reward || ids.banner ? plugin('AdMob') : null;

let ready = false, showing = false, privacy = false; // ready: 初期化と同意確認が済んだ / privacy: 「広告の設定」が必要な地域（EU など）
let onShow = () => {}, onHide = () => {};
const waiters = {};
const slots = {
  inter: { loaded: false, pending: null, load: () => AdMob.prepareInterstitial({ adId: ids.inter, isTesting: testing }) },
  reward: { loaded: false, pending: null, load: () => AdMob.prepareRewardVideoAd({ adId: ids.reward, isTesting: testing }) },
};
function prepare(kind) {
  const s = slots[kind];
  if (!ready || !ids[kind]) return Promise.resolve(false);
  if (s.loaded) return Promise.resolve(true);
  if (!s.pending) s.pending = s.load().then(() => { s.loaded = true; return true; }).catch(() => { setTimeout(() => prepare(kind), RETRY_MS); return false; }).finally(() => { s.pending = null; });
  return s.pending;
}
const within = (p, ms) => Promise.race([p, new Promise((r) => setTimeout(() => r(false), ms))]);
function finish(kind, result) { if (!showing) return; showing = false; onHide(); syncBanner(); const w = waiters[kind]; waiters[kind] = null; prepare(kind); if (w) w(result); }

async function init() {
  try { await AdMob.initialize({ initializeForTesting: testing }); } catch (e) { return; }
  // EU・英国などで必要な同意の確認。確認自体が失敗しても広告は続ける（ここで止まると一切出なくなる）
  try {
    let c = await AdMob.requestConsentInfo();
    if (c.status === 'REQUIRED' && c.isConsentFormAvailable) c = await AdMob.showConsentForm();
    ready = c.canRequestAds !== false; privacy = c.privacyOptionsRequirementStatus === 'REQUIRED';
  } catch (e) { ready = true; }
  let rewarded = false;
  AdMob.addListener('interstitialAdDismissed', () => finish('inter'));
  AdMob.addListener('interstitialAdFailedToShow', () => finish('inter'));
  AdMob.addListener('onRewardedVideoAdShowed', () => { rewarded = false; });
  AdMob.addListener('onRewardedVideoAdReward', () => { rewarded = true; });
  AdMob.addListener('onRewardedVideoAdDismissed', () => finish('reward', rewarded));
  AdMob.addListener('onRewardedVideoAdFailedToShow', () => finish('reward', false));
  prepare('inter'); prepare('reward'); syncBanner();
}
const started = AdMob ? init() : Promise.resolve();

async function show(kind, call, ms) {
  if (!AdMob || showing || !ids[kind]) return false;
  if (!(await within(started.then(() => prepare(kind)), ms)) || showing) return false;
  showing = true; slots[kind].loaded = false; onShow(); syncBanner();
  return new Promise((r) => { waiters[kind] = r; call().catch(() => finish(kind, false)); });
}

// バナーは操作ボタンと重なるので、走っている間は隠す
let want = false, state = 'none', busy = false;
async function syncBanner() {
  if (!AdMob || !ready || busy || !ids.banner) return;
  const goal = () => (want && !showing ? 'shown' : 'hidden'), t = goal();
  if (t === state || (t === 'hidden' && state === 'none')) return;
  busy = true; let ok = true;
  try {
    if (t === 'hidden') await AdMob.hideBanner();
    else if (state === 'none') await AdMob.showBanner({ adId: ids.banner, adSize: 'BANNER', position: 'BOTTOM_CENTER', margin: 0, isTesting: testing });
    else await AdMob.resumeBanner();
    state = t;
  } catch (e) { ok = false; if (t === 'shown') state = 'none'; }
  busy = false; if (ok && goal() !== state) syncBanner(); // 読み込めなかったときは、次に画面が変わったときにやり直す
}

export const ads = {
  started,
  get showing() { return showing; },
  get banner() { return !!AdMob && !!ids.banner; },
  get canReward() { return !!AdMob && ready && slots.reward.loaded; }, // 読み込めているときだけ案内を出す
  get privacy() { return privacy; },
  hooks(show, hide) { onShow = show; onHide = hide; },
  // 全画面広告。閉じるか、出せないと分かったら先へ進む
  inter: () => { want = false; return show('inter', () => AdMob.showInterstitial(), 3000); }, // 次の画面が決まるまでバナーは戻さない
  // リワード広告。最後まで見たときだけ true
  reward: () => show('reward', () => AdMob.showRewardVideoAd(), 8000).then((v) => v === true),
  setBanner(on) { want = on; syncBanner(); },
  privacyForm: () => AdMob?.showPrivacyOptionsForm().catch(() => {}),
};
