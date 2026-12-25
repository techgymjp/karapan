// 20言語。順番は KEYS と同じ。{t}=タイム {s}=足並みがそろった時間 {n}=秒数
const KEYS = ['name', 'title', 'load', 'start', 'how', 'back', 'h1', 'h2', 'h3', 'h4', 'h5', 'pc', 'time', 'sync', 'sec', 'again', 'share', 'home', 'copied', 'msg'];
const L = {
  ja: ['日本語', '牛レース', '読み込み中…', 'はじめる', '遊び方', 'もどる',
    '画面の左を押すと左の牛、右を押すと右の牛に声がかかり、足が速くなる。', '指を離すと、その牛は落ち着く。',
    '2頭の足音が1つに重なると、ぐんと加速する。音を出して、よく聴こう。', 'ずれると、遅い牛のほうへ曲がる。端に触れると2秒止まる。',
    '1頭はせっかち、1頭はのんびり。走る前のしぐさで見分けよう。', 'キーボード：← で左の牛、→ で右の牛',
    'タイム', '足並みがそろった時間', '{n}秒', 'もう1本', 'シェア', 'タイトルへ', 'コピーしました', '牛レース：タイム {t}、足並みがそろった時間 {s}！'],
  en: ['English', 'Bullock Cart Race', 'Loading…', 'Start', 'How to play', 'Back',
    'Hold the left side to call the left bull, the right side to call the right bull. A bull you call speeds up.', 'Let go and that bull settles down.',
    'When their hoofbeats merge into one, you surge ahead. Turn the sound on and listen.', 'Out of step, you veer toward the slower bull. Touch the edge and you stop for 2 seconds.',
    'One bull is impatient, the other easygoing. Watch how they behave before the start.', 'Keyboard: ← for the left bull, → for the right bull',
    'Time', 'Time in step', '{n} s', 'Race again', 'Share', 'Title', 'Copied', 'Bullock Cart Race: finished in {t}, in step for {s}!'],
  es: ['Español', 'Carrera de Bueyes', 'Cargando…', 'Empezar', 'Cómo jugar', 'Volver',
    'Mantén pulsado el lado izquierdo para animar al buey izquierdo y el derecho para el derecho. El buey al que animas acelera.', 'Al soltar, ese buey se calma.',
    'Cuando sus pasos suenan como uno solo, sales disparado. Activa el sonido y escucha.', 'Si se descompasan, giras hacia el buey más lento. Si tocas el borde, te detienes 2 segundos.',
    'Un buey es impaciente y el otro tranquilo. Fíjate en sus gestos antes de salir.', 'Teclado: ← buey izquierdo, → buey derecho',
    'Tiempo', 'Tiempo acompasados', '{n} s', 'Otra carrera', 'Compartir', 'Inicio', 'Copiado', 'Carrera de Bueyes: tiempo {t}, acompasados {s}.'],
  pt: ['Português', 'Corrida de Bois', 'Carregando…', 'Começar', 'Como jogar', 'Voltar',
    'Segure o lado esquerdo para chamar o boi da esquerda e o direito para o da direita. O boi chamado acelera.', 'Ao soltar, esse boi se acalma.',
    'Quando os passos dos dois soam como um só, você dispara. Ligue o som e escute.', 'Fora do ritmo, você vira para o lado do boi mais lento. Se tocar na borda, para por 2 segundos.',
    'Um boi é apressado e o outro é tranquilo. Observe os gestos antes da largada.', 'Teclado: ← boi da esquerda, → boi da direita',
    'Tempo', 'Tempo em sintonia', '{n} s', 'Correr de novo', 'Compartilhar', 'Início', 'Copiado', 'Corrida de Bois: tempo {t}, em sintonia por {s}!'],
  de: ['Deutsch', 'Ochsenrennen', 'Wird geladen…', 'Start', 'Spielanleitung', 'Zurück',
    'Halte die linke Seite gedrückt, um den linken Ochsen anzufeuern, die rechte für den rechten. Der angefeuerte Ochse wird schneller.', 'Lässt du los, beruhigt er sich.',
    'Klingen ihre Schritte wie einer, geht es mit Schwung voran. Schalte den Ton ein und hör genau hin.', 'Ohne Gleichschritt ziehst du zum langsameren Ochsen. Am Rand bleibst du 2 Sekunden stehen.',
    'Ein Ochse ist ungeduldig, der andere gemütlich. Achte vor dem Start auf ihr Verhalten.', 'Tastatur: ← linker Ochse, → rechter Ochse',
    'Zeit', 'Zeit im Gleichschritt', '{n} s', 'Noch ein Rennen', 'Teilen', 'Startseite', 'Kopiert', 'Ochsenrennen: Zeit {t}, davon {s} im Gleichschritt!'],
  fr: ['Français', 'Course de Bœufs', 'Chargement…', 'Commencer', 'Comment jouer', 'Retour',
    'Maintiens le côté gauche pour encourager le bœuf de gauche, le côté droit pour celui de droite. Le bœuf encouragé accélère.', 'Relâche et ce bœuf se calme.',
    'Quand leurs pas ne font plus qu’un, l’attelage bondit. Active le son et écoute bien.', 'S’ils se décalent, tu dévies vers le plus lent. Si tu touches le bord, tu t’arrêtes 2 secondes.',
    'L’un est impatient, l’autre tranquille. Observe leurs gestes avant le départ.', 'Clavier : ← bœuf de gauche, → bœuf de droite',
    'Temps', 'Temps au pas', '{n} s', 'Rejouer', 'Partager', 'Accueil', 'Copié', 'Course de Bœufs : temps {t}, au même pas pendant {s} !'],
  it: ['Italiano', 'Corsa dei Buoi', 'Caricamento…', 'Inizia', 'Come si gioca', 'Indietro',
    'Tieni premuto il lato sinistro per incitare il bue di sinistra, il destro per quello di destra. Il bue incitato accelera.', 'Se lasci, quel bue si calma.',
    'Quando i loro passi diventano uno solo, scatti in avanti. Attiva l’audio e ascolta.', 'Fuori tempo, curvi verso il bue più lento. Se tocchi il bordo ti fermi per 2 secondi.',
    'Un bue è impaziente, l’altro è tranquillo. Osserva i loro gesti prima del via.', 'Tastiera: ← bue di sinistra, → bue di destra',
    'Tempo', 'Tempo a passo unito', '{n} s', 'Corri ancora', 'Condividi', 'Inizio', 'Copiato', 'Corsa dei Buoi: tempo {t}, a passo unito per {s}!'],
  ko: ['한국어', '황소 레이스', '불러오는 중…', '시작', '게임 방법', '뒤로',
    '화면 왼쪽을 누르면 왼쪽 소, 오른쪽을 누르면 오른쪽 소를 불러 빨리 달리게 합니다.', '손을 떼면 그 소는 차분해집니다.',
    '두 마리의 발소리가 하나로 겹치면 힘차게 가속합니다. 소리를 켜고 잘 들어 보세요.', '어긋나면 느린 소 쪽으로 휘어집니다. 가장자리에 닿으면 2초 동안 멈춥니다.',
    '한 마리는 성급하고 한 마리는 느긋합니다. 출발 전 몸짓을 잘 살펴보세요.', '키보드: ← 왼쪽 소, → 오른쪽 소',
    '기록', '발이 맞은 시간', '{n}초', '한 번 더', '공유', '처음으로', '복사했습니다', '황소 레이스: 기록 {t}, 발이 맞은 시간 {s}!'],
  'zh-TW': ['繁體中文', '雙牛競速', '載入中…', '開始', '玩法說明', '返回',
    '按住畫面左側呼喚左邊的牛，按住右側呼喚右邊的牛，牠就會加快腳步。', '放開手指，那頭牛就會慢慢平靜下來。',
    '兩頭牛的腳步聲合而為一時，會猛然加速。請開啟聲音仔細聽。', '步伐不齊時，會偏向較慢的牛。碰到邊緣會停下 2 秒。',
    '一頭性急，一頭悠哉。起跑前先觀察牠們的動作。', '鍵盤：← 左邊的牛，→ 右邊的牛',
    '時間', '步伐一致的時間', '{n} 秒', '再跑一次', '分享', '回到標題', '已複製', '雙牛競速：時間 {t}，步伐一致 {s}！'],
  id: ['Bahasa Indonesia', 'Karapan Sapi', 'Memuat…', 'Mulai', 'Cara bermain', 'Kembali',
    'Tahan sisi kiri untuk memanggil sapi kiri, sisi kanan untuk sapi kanan. Sapi yang dipanggil berlari lebih cepat.', 'Lepaskan, dan sapi itu menjadi tenang.',
    'Saat derap kaki keduanya menyatu, kalian melesat. Nyalakan suara dan dengarkan.', 'Kalau tidak kompak, kalian berbelok ke arah sapi yang lebih lambat. Menyentuh tepi berarti berhenti 2 detik.',
    'Satu sapi tidak sabaran, satu lagi santai. Perhatikan geraknya sebelum mulai.', 'Keyboard: ← sapi kiri, → sapi kanan',
    'Waktu', 'Waktu langkah kompak', '{n} dtk', 'Balapan lagi', 'Bagikan', 'Ke awal', 'Tersalin', 'Karapan Sapi: waktu {t}, langkah kompak {s}!'],
  ru: ['Русский', 'Гонки на быках', 'Загрузка…', 'Начать', 'Как играть', 'Назад',
    'Удерживайте левую часть экрана, чтобы подозвать левого быка, правую — правого. Бык, которого зовут, бежит быстрее.', 'Отпустите — и этот бык успокоится.',
    'Когда топот двух быков сливается в один, упряжка рвётся вперёд. Включите звук и слушайте.', 'Если шаг сбился, вас уводит в сторону медленного быка. Коснётесь края — остановка на 2 секунды.',
    'Один бык нетерпеливый, другой спокойный. Присмотритесь к ним перед стартом.', 'Клавиатура: ← левый бык, → правый бык',
    'Время', 'Время в ногу', '{n} с', 'Ещё заезд', 'Поделиться', 'В начало', 'Скопировано', 'Гонки на быках: время {t}, из них в ногу {s}!'],
  vi: ['Tiếng Việt', 'Đua Bò', 'Đang tải…', 'Bắt đầu', 'Cách chơi', 'Quay lại',
    'Giữ bên trái màn hình để gọi con bò bên trái, bên phải để gọi con bên phải. Con được gọi sẽ chạy nhanh hơn.', 'Thả tay ra thì con bò đó dịu lại.',
    'Khi tiếng chân hai con hòa làm một, cả đội sẽ bứt tốc. Hãy bật âm thanh và lắng nghe.', 'Lệch nhịp thì sẽ rẽ về phía con chậm hơn. Chạm mép đường sẽ phải dừng 2 giây.',
    'Một con nóng vội, một con thong thả. Hãy quan sát cử chỉ của chúng trước khi xuất phát.', 'Bàn phím: ← bò trái, → bò phải',
    'Thời gian', 'Thời gian đều bước', '{n} giây', 'Đua lại', 'Chia sẻ', 'Về đầu', 'Đã sao chép', 'Đua Bò: thời gian {t}, đều bước {s}!'],
  tr: ['Türkçe', 'Öküz Yarışı', 'Yükleniyor…', 'Başla', 'Nasıl oynanır', 'Geri',
    'Soldaki öküze seslenmek için ekranın solunu, sağdaki için sağını basılı tut. Seslendiğin öküz hızlanır.', 'Bırakınca o öküz sakinleşir.',
    'Ayak sesleri tek ses olunca ileri atılırsın. Sesi aç ve iyi dinle.', 'Adımlar uymazsa yavaş öküzün tarafına saparsın. Kenara değersen 2 saniye durursun.',
    'Öküzlerden biri sabırsız, diğeri rahat. Yarıştan önce hareketlerini izle.', 'Klavye: ← soldaki öküz, → sağdaki öküz',
    'Süre', 'Uyumlu adım süresi', '{n} sn', 'Tekrar yarış', 'Paylaş', 'Ana ekran', 'Kopyalandı', 'Öküz Yarışı: süre {t}, uyumlu adım {s}!'],
  th: ['ไทย', 'แข่งวัวคู่', 'กำลังโหลด…', 'เริ่ม', 'วิธีเล่น', 'กลับ',
    'กดค้างฝั่งซ้ายเพื่อเรียกวัวตัวซ้าย กดค้างฝั่งขวาเพื่อเรียกวัวตัวขวา ตัวที่ถูกเรียกจะวิ่งเร็วขึ้น', 'ปล่อยนิ้วแล้ววัวตัวนั้นจะใจเย็นลง',
    'เมื่อเสียงฝีเท้าของทั้งสองตัวรวมเป็นเสียงเดียว จะพุ่งไปข้างหน้า เปิดเสียงแล้วตั้งใจฟัง', 'ถ้าก้าวไม่พร้อมกัน จะเลี้ยวไปทางวัวที่ช้ากว่า ถ้าแตะขอบสนามจะหยุด 2 วินาที',
    'ตัวหนึ่งใจร้อน อีกตัวใจเย็น สังเกตท่าทางก่อนออกตัว', 'คีย์บอร์ด: ← วัวตัวซ้าย, → วัวตัวขวา',
    'เวลา', 'เวลาที่ก้าวพร้อมกัน', '{n} วินาที', 'แข่งอีกครั้ง', 'แชร์', 'หน้าแรก', 'คัดลอกแล้ว', 'แข่งวัวคู่: เวลา {t} ก้าวพร้อมกัน {s}!'],
  ar: ['العربية', 'سباق الثيران', 'جارٍ التحميل…', 'ابدأ', 'طريقة اللعب', 'رجوع',
    'اضغط مطوّلًا على يسار الشاشة لتنادي الثور الأيسر، وعلى يمينها لتنادي الثور الأيمن. الثور الذي تناديه يسرع.', 'ارفع إصبعك فيهدأ ذلك الثور.',
    'عندما تصبح خطواتهما صوتًا واحدًا تنطلقان بقوة. شغّل الصوت وأصغِ جيدًا.', 'إذا اختلفت الخطوات تنحرف نحو الثور الأبطأ. وإذا لمست الحافة تتوقف ثانيتين.',
    'أحدهما متعجّل والآخر هادئ. راقب حركاتهما قبل الانطلاق.', 'لوحة المفاتيح: ← للثور الأيسر، → للثور الأيمن',
    'الزمن', 'زمن الخطوات الموحّدة', '{n} ث', 'سباق آخر', 'مشاركة', 'البداية', 'تم النسخ', 'سباق الثيران: الزمن {t}، والخطوات الموحّدة {s}!'],
  hi: ['हिन्दी', 'बैलगाड़ी रेस', 'लोड हो रहा है…', 'शुरू करें', 'कैसे खेलें', 'वापस',
    'बाएँ बैल को पुकारने के लिए स्क्रीन का बायाँ हिस्सा दबाए रखें, दाएँ बैल के लिए दायाँ। जिसे पुकारेंगे वह तेज़ दौड़ेगा।', 'उँगली हटाते ही वह बैल शांत होने लगता है।',
    'जब दोनों के कदमों की आवाज़ एक हो जाए, तो रफ़्तार बढ़ जाती है। आवाज़ चालू करके ध्यान से सुनें।', 'कदम न मिलें तो धीमे बैल की ओर मुड़ जाएँगे। किनारे से छू गए तो 2 सेकंड रुकना पड़ेगा।',
    'एक बैल उतावला है, दूसरा आराम पसंद। दौड़ से पहले उनके हाव-भाव देखें।', 'कीबोर्ड: ← बायाँ बैल, → दायाँ बैल',
    'समय', 'कदम मिलने का समय', '{n} से.', 'फिर दौड़ें', 'शेयर करें', 'शुरुआत', 'कॉपी हो गया', 'बैलगाड़ी रेस: समय {t}, कदम मिले {s}!'],
  bn: ['বাংলা', 'গরুর দৌড়', 'লোড হচ্ছে…', 'শুরু', 'কীভাবে খেলবেন', 'ফিরে যান',
    'বাঁ দিকের গরুকে ডাকতে স্ক্রিনের বাঁ দিক চেপে রাখুন, ডান দিকের গরুর জন্য ডান দিক। যাকে ডাকবেন সে জোরে ছুটবে।', 'আঙুল সরালে সেই গরু শান্ত হয়ে আসে।',
    'দুজনের পায়ের শব্দ এক হয়ে গেলে গতি বেড়ে যায়। শব্দ চালু করে মন দিয়ে শুনুন।', 'পা না মিললে ধীর গরুর দিকে বেঁকে যাবেন। কিনারায় লাগলে ২ সেকেন্ড থামতে হবে।',
    'একটি গরু অস্থির, অন্যটি ধীরস্থির। দৌড়ের আগে তাদের ভাবভঙ্গি দেখুন।', 'কিবোর্ড: ← বাঁ গরু, → ডান গরু',
    'সময়', 'পা মেলার সময়', '{n} সে.', 'আবার দৌড়', 'শেয়ার', 'শুরুর পাতা', 'কপি হয়েছে', 'গরুর দৌড়: সময় {t}, পা মিলেছে {s}!'],
  ur: ['اردو', 'بیلوں کی دوڑ', 'لوڈ ہو رہا ہے…', 'شروع کریں', 'کھیلنے کا طریقہ', 'واپس',
    'بائیں بیل کو پکارنے کے لیے اسکرین کا بایاں حصہ دبائے رکھیں، دائیں بیل کے لیے دایاں۔ جسے پکاریں گے وہ تیز دوڑے گا۔', 'انگلی ہٹائیں تو وہ بیل پُرسکون ہو جاتا ہے۔',
    'جب دونوں کے قدموں کی آواز ایک ہو جائے تو رفتار بڑھ جاتی ہے۔ آواز کھولیں اور غور سے سنیں۔', 'قدم نہ ملیں تو آپ سست بیل کی طرف مڑ جائیں گے۔ کنارے کو چھوا تو 2 سیکنڈ رکنا پڑے گا۔',
    'ایک بیل بے صبرا ہے، دوسرا پُرسکون۔ دوڑ سے پہلے ان کی حرکتیں دیکھیں۔', 'کی بورڈ: ← بایاں بیل، → دایاں بیل',
    'وقت', 'قدم ملنے کا وقت', '{n} سیکنڈ', 'پھر دوڑیں', 'شیئر کریں', 'آغاز', 'کاپی ہو گیا', 'بیلوں کی دوڑ: وقت {t}، قدم ملے {s}!'],
  sw: ['Kiswahili', 'Mbio za Ng’ombe', 'Inapakia…', 'Anza', 'Jinsi ya kucheza', 'Rudi',
    'Shikilia upande wa kushoto kumwita ng’ombe wa kushoto, upande wa kulia kumwita wa kulia. Unayemwita hukimbia kwa kasi zaidi.', 'Ukiachia, ng’ombe huyo hutulia.',
    'Vishindo vya miguu yao vikiwa kimoja, mnachomoka kwa kasi. Washa sauti na usikilize.', 'Hatua zisipolingana, mnapinda kuelekea ng’ombe wa polepole. Ukigusa ukingo, mnasimama kwa sekunde 2.',
    'Ng’ombe mmoja hana subira, mwingine ni mtulivu. Tazama mienendo yao kabla ya kuanza.', 'Kibodi: ← ng’ombe wa kushoto, → ng’ombe wa kulia',
    'Muda', 'Muda wa hatua sawa', 'sek. {n}', 'Kimbia tena', 'Shiriki', 'Mwanzo', 'Imenakiliwa', 'Mbio za Ng’ombe: muda {t}, hatua sawa {s}!'],
  ta: ['தமிழ்', 'மாட்டு வண்டிப் பந்தயம்', 'ஏற்றுகிறது…', 'தொடங்கு', 'விளையாடும் முறை', 'பின்செல்',
    'இடது காளையை அழைக்கத் திரையின் இடப்பக்கத்தையும், வலது காளைக்கு வலப்பக்கத்தையும் அழுத்திப் பிடிக்கவும். அழைத்த காளை வேகமெடுக்கும்.', 'விரலை எடுத்தால் அந்தக் காளை அமைதியாகும்.',
    'இரண்டின் காலடி ஓசையும் ஒன்றானால் வேகமாகப் பாயும். ஒலியை இயக்கிக் கவனமாகக் கேளுங்கள்.', 'அடிகள் பொருந்தாவிட்டால் மெதுவான காளையின் பக்கம் திரும்பும். ஓரத்தைத் தொட்டால் 2 வினாடி நிற்கும்.',
    'ஒன்று அவசரக்காரக் காளை, மற்றொன்று நிதானமானது. ஓடும் முன் அவற்றின் அசைவைக் கவனியுங்கள்.', 'விசைப்பலகை: ← இடது காளை, → வலது காளை',
    'நேரம்', 'அடிகள் பொருந்திய நேரம்', '{n} வி.', 'மீண்டும் ஓடு', 'பகிர்', 'முகப்பு', 'நகலெடுக்கப்பட்டது', 'மாட்டு வண்டிப் பந்தயம்: நேரம் {t}, அடிகள் பொருந்தியது {s}!'],
};

export const LANGS = Object.keys(L).map((k) => [k, L[k][0]]);
let cur = 'en';
const pickLang = (v) => { const s = String(v || '').toLowerCase(); if (s.startsWith('zh')) return 'zh-TW'; if (s.startsWith('in')) return 'id'; const b = s.split('-')[0]; return L[b] ? b : null; };

export const tr = (key, vars = {}) => L[cur][KEYS.indexOf(key)].replace(/\{(\w)\}/g, (_, k) => vars[k] ?? '');
export const seconds = (v) => {
  let n; try { n = new Intl.NumberFormat(cur + '-u-nu-latn', { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(v); } catch (e) { n = v.toFixed(1); }
  return tr('sec', { n });
};
export function setLang(v, save) {
  cur = pickLang(v) || 'en';
  if (save) try { localStorage.setItem('karapan.lang', cur); } catch (e) { /* 保存できない環境 */ }
  document.documentElement.lang = cur; document.title = tr('title');
  document.documentElement.dataset.rtl = cur === 'ar' || cur === 'ur' ? '1' : '';
  for (const el of document.querySelectorAll('.txt')) el.dir = cur === 'ar' || cur === 'ur' ? 'rtl' : 'ltr';
  for (const el of document.querySelectorAll('[data-t]')) el.textContent = tr(el.dataset.t);
  return cur;
}
export function firstLang() {
  const q = new URLSearchParams(location.search).get('lang'); if (pickLang(q)) return pickLang(q);
  try { const s = localStorage.getItem('karapan.lang'); if (pickLang(s)) return s; } catch (e) { /* 保存できない環境 */ }
  for (const l of navigator.languages || [navigator.language]) if (pickLang(l)) return pickLang(l);
  return 'en';
}
