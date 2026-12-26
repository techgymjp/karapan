// 20言語。順番は KEYS と同じ。{t}=タイム {s}=足並みがそろった時間 {n}=秒数
const KEYS = ['name', 'title', 'load', 'start', 'how', 'back', 'h1', 'h2', 'h3', 'h4', 'h5', 'pc', 'time', 'sync', 'sec', 'again', 'share', 'home', 'copied', 'msg', 'h6', 'round', 'win', 'next', 'edge', 'late', 'won', 'best', 'mud', 'h7', 'deco', 'cloth', 'horn', 'bell', 'got', 'wins', 'h8', 'save'];
const L = {
  ja: [
    '日本語', '牛レース', '読み込み中…', 'はじめる',
    '遊び方', 'もどる', '画面の左を押すと左の牛、右を押すと右の牛に声がかかり、足が速くなる。', '指を離すと、その牛は落ち着く。',
    '2頭の足音が1つに重なると、ぐんと加速する。音を出して、よく聴こう。', 'ずれると、遅い牛のほうへ曲がる。コースの外に出たら、そこで終わり。', '1頭はせっかち、1頭はのんびり。走る前のしぐさで見分けよう。', 'キーボード：← で左の牛、→ で右の牛',
    'タイム', '足並みがそろった時間', '{n}秒', 'もう1本',
    'シェア', 'タイトルへ', 'コピーしました', '牛レース：{n}走を勝ち抜いた！足並みがそろった時間は合計{s}！',
    '隣のレーンの相手より先にゴールすれば次のレースへ。勝ち抜くほど、相手も牛も手ごわくなる。', '第{n}走', 'ゴール！', '次のレース',
    'コースアウト', '相手が先にゴール', '勝ち抜いた数', '最高記録',
    '泥田', '泥田では足が重く、一度曲がると戻しにくい。ずれたら早めに直そう。',
    '飾り', '布', '角', '鈴', '新しい飾りが手に入った！次のレースで付けて走ろう。', '通算{n}勝', 'レースに勝つと飾りが増える。飾りで速さは変わらない。', '写真を保存',
  ],
  en: [
    'English', 'Bullock Cart Race', 'Loading…', 'Start',
    'How to play', 'Back', 'Hold the left side to call the left bull, the right side to call the right bull. A bull you call speeds up.', 'Let go and that bull settles down.',
    'When their hoofbeats merge into one, you surge ahead. Turn the sound on and listen.', 'Out of step, you veer toward the slower bull. Leave the track and the run is over.', 'One bull is impatient, the other easygoing. Watch how they behave before the start.', 'Keyboard: ← for the left bull, → for the right bull',
    'Time', 'Time in step', '{n} s', 'Race again',
    'Share', 'Title', 'Copied', 'Bullock Cart Race: {n} won in a row, {s} in step!',
    'Beat the team in the next lane to reach the next race. Rivals get faster and the bulls get wilder.', 'Race {n}', 'Finish!', 'Next race',
    'Off the track', 'Beaten to the line', 'Races won', 'Best',
    'Mud field', 'In the mud field every step is heavy, and once you veer it is hard to straighten up. Fix it early.',
    'Outfits', 'Blanket', 'Horns', 'Bells', 'New decoration! Your bulls will wear it in the next race.', '{n} total wins', 'Win races to collect decorations. They never change your speed.', 'Save photo',
  ],
  es: [
    'Español', 'Carrera de Bueyes', 'Cargando…', 'Empezar',
    'Cómo jugar', 'Volver', 'Mantén pulsado el lado izquierdo para animar al buey izquierdo y el derecho para el derecho. El buey al que animas acelera.', 'Al soltar, ese buey se calma.',
    'Cuando sus pasos suenan como uno solo, sales disparado. Activa el sonido y escucha.', 'Si se descompasan, giras hacia el buey más lento. Si te sales de la pista, se acabó.', 'Un buey es impaciente y el otro tranquilo. Fíjate en sus gestos antes de salir.', 'Teclado: ← buey izquierdo, → buey derecho',
    'Tiempo', 'Tiempo acompasados', '{n} s', 'Otra carrera',
    'Compartir', 'Inicio', 'Copiado', 'Carrera de Bueyes: {n} ganadas seguidas, {s} acompasados.',
    'Llega antes que la pareja del carril de al lado para pasar a la siguiente carrera. Los rivales serán más rápidos y los bueyes, más caprichosos.', 'Carrera {n}', '¡Meta!', 'Siguiente carrera',
    'Fuera de la pista', 'El rival llegó antes', 'Carreras ganadas', 'Récord',
    'Arrozal', 'En el arrozal embarrado cuesta avanzar y, si te desvías, es difícil enderezar. Corrige pronto.',
    'Adornos', 'Manta', 'Cuernos', 'Cascabeles', '¡Nuevo adorno! Tus bueyes lo llevarán en la próxima carrera.', 'Victorias: {n}', 'Gana carreras para conseguir adornos. No cambian la velocidad.', 'Guardar foto',
  ],
  pt: [
    'Português', 'Corrida de Bois', 'Carregando…', 'Começar',
    'Como jogar', 'Voltar', 'Segure o lado esquerdo para chamar o boi da esquerda e o direito para o da direita. O boi chamado acelera.', 'Ao soltar, esse boi se acalma.',
    'Quando os passos dos dois soam como um só, você dispara. Ligue o som e escute.', 'Fora do ritmo, você vira para o lado do boi mais lento. Se sair da pista, acabou.', 'Um boi é apressado e o outro é tranquilo. Observe os gestos antes da largada.', 'Teclado: ← boi da esquerda, → boi da direita',
    'Tempo', 'Tempo em sintonia', '{n} s', 'Correr de novo',
    'Compartilhar', 'Início', 'Copiado', 'Corrida de Bois: {n} vitórias seguidas, {s} em sintonia!',
    'Chegue antes da dupla da raia ao lado para ir à próxima corrida. Os rivais ficam mais rápidos e os bois, mais imprevisíveis.', 'Corrida {n}', 'Chegada!', 'Próxima corrida',
    'Fora da pista', 'O rival chegou antes', 'Corridas vencidas', 'Recorde',
    'Arrozal', 'No arrozal enlameado os passos pesam e, se você desviar, é difícil voltar. Corrija cedo.',
    'Enfeites', 'Manta', 'Chifres', 'Sinos', 'Novo enfeite! Seus bois vão usá-lo na próxima corrida.', 'Vitórias: {n}', 'Vença corridas para ganhar enfeites. Eles não mudam a velocidade.', 'Salvar foto',
  ],
  de: [
    'Deutsch', 'Ochsenrennen', 'Wird geladen…', 'Start',
    'Spielanleitung', 'Zurück', 'Halte die linke Seite gedrückt, um den linken Ochsen anzufeuern, die rechte für den rechten. Der angefeuerte Ochse wird schneller.', 'Lässt du los, beruhigt er sich.',
    'Klingen ihre Schritte wie einer, geht es mit Schwung voran. Schalte den Ton ein und hör genau hin.', 'Ohne Gleichschritt ziehst du zum langsameren Ochsen. Verlässt du die Bahn, ist Schluss.', 'Ein Ochse ist ungeduldig, der andere gemütlich. Achte vor dem Start auf ihr Verhalten.', 'Tastatur: ← linker Ochse, → rechter Ochse',
    'Zeit', 'Zeit im Gleichschritt', '{n} s', 'Noch ein Rennen',
    'Teilen', 'Startseite', 'Kopiert', 'Ochsenrennen: {n} Siege in Folge, {s} im Gleichschritt!',
    'Sei vor dem Gespann auf der Nachbarbahn im Ziel, um weiterzukommen. Die Gegner werden schneller, die Ochsen eigensinniger.', 'Rennen {n}', 'Im Ziel!', 'Nächstes Rennen',
    'Von der Bahn abgekommen', 'Der Gegner war schneller', 'Gewonnene Rennen', 'Rekord',
    'Schlammfeld', 'Im Schlammfeld ist jeder Schritt schwer, und wer abdriftet, kommt nur mühsam zurück. Früh gegensteuern.',
    'Schmuck', 'Decke', 'Hörner', 'Glocken', 'Neuer Schmuck! Deine Ochsen tragen ihn im nächsten Rennen.', 'Siege: {n}', 'Mit Siegen sammelst du Schmuck. Er macht nicht schneller.', 'Foto sichern',
  ],
  fr: [
    'Français', 'Course de Bœufs', 'Chargement…', 'Commencer',
    'Comment jouer', 'Retour', 'Maintiens le côté gauche pour encourager le bœuf de gauche, le côté droit pour celui de droite. Le bœuf encouragé accélère.', 'Relâche et ce bœuf se calme.',
    'Quand leurs pas ne font plus qu’un, l’attelage bondit. Active le son et écoute bien.', 'S’ils se décalent, tu dévies vers le plus lent. Si tu sors de la piste, c’est fini.', 'L’un est impatient, l’autre tranquille. Observe leurs gestes avant le départ.', 'Clavier : ← bœuf de gauche, → bœuf de droite',
    'Temps', 'Temps au pas', '{n} s', 'Rejouer',
    'Partager', 'Accueil', 'Copié', 'Course de Bœufs : {n} victoires d’affilée, {s} au même pas !',
    'Arrive avant l’attelage de la piste voisine pour passer à la course suivante. Les rivaux accélèrent et les bœufs deviennent plus capricieux.', 'Course {n}', 'Arrivée !', 'Course suivante',
    'Sortie de piste', 'Le rival arrive premier', 'Courses gagnées', 'Record',
    'Rizière', 'Dans la rizière boueuse, chaque pas est lourd et il est dur de se redresser après un écart. Corrige tôt.',
    'Parures', 'Tapis', 'Cornes', 'Grelots', 'Nouvelle parure ! Tes bœufs la porteront à la prochaine course.', 'Victoires : {n}', 'Gagne des courses pour obtenir des parures. Elles ne changent pas la vitesse.', 'Enregistrer',
  ],
  it: [
    'Italiano', 'Corsa dei Buoi', 'Caricamento…', 'Inizia',
    'Come si gioca', 'Indietro', 'Tieni premuto il lato sinistro per incitare il bue di sinistra, il destro per quello di destra. Il bue incitato accelera.', 'Se lasci, quel bue si calma.',
    'Quando i loro passi diventano uno solo, scatti in avanti. Attiva l’audio e ascolta.', 'Fuori tempo, curvi verso il bue più lento. Se esci dalla pista, è finita.', 'Un bue è impaziente, l’altro è tranquillo. Osserva i loro gesti prima del via.', 'Tastiera: ← bue di sinistra, → bue di destra',
    'Tempo', 'Tempo a passo unito', '{n} s', 'Corri ancora',
    'Condividi', 'Inizio', 'Copiato', 'Corsa dei Buoi: {n} vittorie di fila, {s} a passo unito!',
    'Arriva prima della coppia nella corsia accanto per passare alla corsa successiva. I rivali diventano più veloci e i buoi più capricciosi.', 'Corsa {n}', 'Traguardo!', 'Prossima corsa',
    'Fuori pista', 'Il rivale è arrivato prima', 'Corse vinte', 'Record',
    'Risaia', 'Nella risaia fangosa ogni passo pesa e, se sbandi, è difficile raddrizzarsi. Correggi subito.',
    'Addobbi', 'Coperta', 'Corna', 'Campanelli', 'Nuovo addobbo! I tuoi buoi lo indosseranno nella prossima corsa.', 'Vittorie: {n}', 'Vinci le corse per ottenere addobbi. Non cambiano la velocità.', 'Salva foto',
  ],
  ko: [
    '한국어', '황소 레이스', '불러오는 중…', '시작',
    '게임 방법', '뒤로', '화면 왼쪽을 누르면 왼쪽 소, 오른쪽을 누르면 오른쪽 소를 불러 빨리 달리게 합니다.', '손을 떼면 그 소는 차분해집니다.',
    '두 마리의 발소리가 하나로 겹치면 힘차게 가속합니다. 소리를 켜고 잘 들어 보세요.', '어긋나면 느린 소 쪽으로 휘어집니다. 코스를 벗어나면 그대로 끝납니다.', '한 마리는 성급하고 한 마리는 느긋합니다. 출발 전 몸짓을 잘 살펴보세요.', '키보드: ← 왼쪽 소, → 오른쪽 소',
    '기록', '발이 맞은 시간', '{n}초', '한 번 더',
    '공유', '처음으로', '복사했습니다', '황소 레이스: {n}연승! 발이 맞은 시간 합계 {s}!',
    '옆 레인의 상대보다 먼저 들어오면 다음 레이스로 갑니다. 갈수록 상대는 빨라지고 소는 변덕스러워집니다.', '{n}번째 레이스', '골인!', '다음 레이스',
    '코스 이탈', '상대가 먼저 골인', '이긴 레이스', '최고 기록',
    '진흙 논', '진흙 논에서는 발이 무겁고, 한번 휘면 되돌리기 어렵습니다. 어긋나면 빨리 바로잡으세요.',
    '장식', '천', '뿔', '방울', '새 장식을 얻었습니다! 다음 레이스에서 달고 달립니다.', '통산 {n}승', '레이스에서 이기면 장식이 늘어납니다. 속도는 변하지 않습니다.', '사진 저장',
  ],
  'zh-TW': [
    '繁體中文', '雙牛競速', '載入中…', '開始',
    '玩法說明', '返回', '按住畫面左側呼喚左邊的牛，按住右側呼喚右邊的牛，牠就會加快腳步。', '放開手指，那頭牛就會慢慢平靜下來。',
    '兩頭牛的腳步聲合而為一時，會猛然加速。請開啟聲音仔細聽。', '步伐不齊時，會偏向較慢的牛。衝出賽道就結束了。', '一頭性急，一頭悠哉。起跑前先觀察牠們的動作。', '鍵盤：← 左邊的牛，→ 右邊的牛',
    '時間', '步伐一致的時間', '{n} 秒', '再跑一次',
    '分享', '回到標題', '已複製', '雙牛競速：連勝 {n} 場，步伐一致共 {s}！',
    '比隔壁賽道的對手先抵達終點，就能進入下一場。越往後對手越快，牛也越任性。', '第 {n} 場', '抵達終點！', '下一場',
    '衝出賽道', '對手先抵達終點', '連勝場數', '最佳紀錄',
    '水田', '在泥濘的水田裡腳步沉重，一旦偏了就很難拉回來。步伐一亂就要趕快修正。',
    '裝飾', '披布', '牛角', '鈴鐺', '獲得新裝飾！下一場就會戴上。', '累計 {n} 勝', '贏得比賽就能收集裝飾。裝飾不影響速度。', '儲存照片',
  ],
  id: [
    'Bahasa Indonesia', 'Karapan Sapi', 'Memuat…', 'Mulai',
    'Cara bermain', 'Kembali', 'Tahan sisi kiri untuk memanggil sapi kiri, sisi kanan untuk sapi kanan. Sapi yang dipanggil berlari lebih cepat.', 'Lepaskan, dan sapi itu menjadi tenang.',
    'Saat derap kaki keduanya menyatu, kalian melesat. Nyalakan suara dan dengarkan.', 'Kalau tidak kompak, kalian berbelok ke arah sapi yang lebih lambat. Keluar lintasan berarti selesai.', 'Satu sapi tidak sabaran, satu lagi santai. Perhatikan geraknya sebelum mulai.', 'Keyboard: ← sapi kiri, → sapi kanan',
    'Waktu', 'Waktu langkah kompak', '{n} dtk', 'Balapan lagi',
    'Bagikan', 'Ke awal', 'Tersalin', 'Karapan Sapi: menang {n} kali beruntun, langkah kompak {s}!',
    'Kalahkan pasangan di lintasan sebelah untuk lanjut ke balapan berikutnya. Makin jauh, lawan makin cepat dan sapi makin sulit ditebak.', 'Balapan {n}', 'Finis!', 'Balapan berikutnya',
    'Keluar lintasan', 'Lawan finis lebih dulu', 'Balapan dimenangkan', 'Rekor',
    'Sawah berlumpur', 'Di sawah berlumpur langkah terasa berat, dan sekali melenceng sulit diluruskan. Perbaiki sejak awal.',
    'Hiasan', 'Kain', 'Tanduk', 'Lonceng', 'Hiasan baru! Sapimu memakainya di balapan berikutnya.', 'Total menang: {n}', 'Menangkan balapan untuk mendapat hiasan. Kecepatan tidak berubah.', 'Simpan foto',
  ],
  ru: [
    'Русский', 'Гонки на быках', 'Загрузка…', 'Начать',
    'Как играть', 'Назад', 'Удерживайте левую часть экрана, чтобы подозвать левого быка, правую — правого. Бык, которого зовут, бежит быстрее.', 'Отпустите — и этот бык успокоится.',
    'Когда топот двух быков сливается в один, упряжка рвётся вперёд. Включите звук и слушайте.', 'Если шаг сбился, вас уводит в сторону медленного быка. Вылетите с трассы — забег окончен.', 'Один бык нетерпеливый, другой спокойный. Присмотритесь к ним перед стартом.', 'Клавиатура: ← левый бык, → правый бык',
    'Время', 'Время в ногу', '{n} с', 'Ещё заезд',
    'Поделиться', 'В начало', 'Скопировано', 'Гонки на быках: побед подряд — {n}, шаг в ногу — {s}!',
    'Обгоните упряжку на соседней дорожке, чтобы перейти к следующей гонке. Соперники всё быстрее, а быки всё капризнее.', 'Гонка {n}', 'Финиш!', 'Следующая гонка',
    'Вылет с трассы', 'Соперник пришёл первым', 'Побед подряд', 'Рекорд',
    'Рисовое поле', 'На залитом поле ноги вязнут, и выровняться после увода трудно. Исправляйте сразу.',
    'Украшения', 'Попона', 'Рога', 'Бубенцы', 'Новое украшение! Быки наденут его в следующей гонке.', 'Всего побед: {n}', 'Побеждайте, чтобы собирать украшения. На скорость они не влияют.', 'Сохранить фото',
  ],
  vi: [
    'Tiếng Việt', 'Đua Bò', 'Đang tải…', 'Bắt đầu',
    'Cách chơi', 'Quay lại', 'Giữ bên trái màn hình để gọi con bò bên trái, bên phải để gọi con bên phải. Con được gọi sẽ chạy nhanh hơn.', 'Thả tay ra thì con bò đó dịu lại.',
    'Khi tiếng chân hai con hòa làm một, cả đội sẽ bứt tốc. Hãy bật âm thanh và lắng nghe.', 'Lệch nhịp thì sẽ rẽ về phía con chậm hơn. Ra khỏi đường đua là kết thúc.', 'Một con nóng vội, một con thong thả. Hãy quan sát cử chỉ của chúng trước khi xuất phát.', 'Bàn phím: ← bò trái, → bò phải',
    'Thời gian', 'Thời gian đều bước', '{n} giây', 'Đua lại',
    'Chia sẻ', 'Về đầu', 'Đã sao chép', 'Đua Bò: thắng liên tiếp {n} cuộc, đều bước {s}!',
    'Về đích trước cặp bò ở làn bên cạnh để vào cuộc đua tiếp theo. Càng về sau đối thủ càng nhanh và bò càng khó đoán.', 'Cuộc đua {n}', 'Về đích!', 'Cuộc đua tiếp',
    'Ra khỏi đường đua', 'Đối thủ về đích trước', 'Số cuộc đua đã thắng', 'Kỷ lục',
    'Ruộng bùn', 'Trên ruộng bùn bước chân rất nặng, đã lệch thì khó chỉnh lại. Hãy sửa thật sớm.',
    'Trang trí', 'Khăn', 'Sừng', 'Chuông', 'Có đồ trang trí mới! Đôi bò sẽ đeo ở cuộc đua tới.', 'Tổng số trận thắng: {n}', 'Thắng đua để nhận đồ trang trí. Tốc độ không thay đổi.', 'Lưu ảnh',
  ],
  tr: [
    'Türkçe', 'Öküz Yarışı', 'Yükleniyor…', 'Başla',
    'Nasıl oynanır', 'Geri', 'Soldaki öküze seslenmek için ekranın solunu, sağdaki için sağını basılı tut. Seslendiğin öküz hızlanır.', 'Bırakınca o öküz sakinleşir.',
    'Ayak sesleri tek ses olunca ileri atılırsın. Sesi aç ve iyi dinle.', 'Adımlar uymazsa yavaş öküzün tarafına saparsın. Pistten çıkarsan oyun biter.', 'Öküzlerden biri sabırsız, diğeri rahat. Yarıştan önce hareketlerini izle.', 'Klavye: ← soldaki öküz, → sağdaki öküz',
    'Süre', 'Uyumlu adım süresi', '{n} sn', 'Tekrar yarış',
    'Paylaş', 'Ana ekran', 'Kopyalandı', 'Öküz Yarışı: üst üste {n} galibiyet, uyumlu adım {s}!',
    'Sonraki yarışa geçmek için yan kulvardaki rakipten önce bitir. Rakipler hızlanır, öküzler daha huysuz olur.', '{n}. yarış', 'Bitiş!', 'Sonraki yarış',
    'Pist dışı', 'Rakip önce bitirdi', 'Kazanılan yarış', 'Rekor',
    'Çamur tarlası', 'Çamur tarlasında adımlar ağırdır; bir kez saparsan düzeltmek zordur. Erken toparla.',
    'Süsler', 'Örtü', 'Boynuz', 'Çanlar', 'Yeni süs! Öküzlerin sonraki yarışta takacak.', 'Toplam galibiyet: {n}', 'Yarış kazandıkça süs kazanırsın. Süsler hızı değiştirmez.', 'Fotoğrafı kaydet',
  ],
  th: [
    'ไทย', 'แข่งวัวคู่', 'กำลังโหลด…', 'เริ่ม',
    'วิธีเล่น', 'กลับ', 'กดค้างฝั่งซ้ายเพื่อเรียกวัวตัวซ้าย กดค้างฝั่งขวาเพื่อเรียกวัวตัวขวา ตัวที่ถูกเรียกจะวิ่งเร็วขึ้น', 'ปล่อยนิ้วแล้ววัวตัวนั้นจะใจเย็นลง',
    'เมื่อเสียงฝีเท้าของทั้งสองตัวรวมเป็นเสียงเดียว จะพุ่งไปข้างหน้า เปิดเสียงแล้วตั้งใจฟัง', 'ถ้าก้าวไม่พร้อมกัน จะเลี้ยวไปทางวัวที่ช้ากว่า ถ้าออกนอกสนามถือว่าจบ', 'ตัวหนึ่งใจร้อน อีกตัวใจเย็น สังเกตท่าทางก่อนออกตัว', 'คีย์บอร์ด: ← วัวตัวซ้าย, → วัวตัวขวา',
    'เวลา', 'เวลาที่ก้าวพร้อมกัน', '{n} วินาที', 'แข่งอีกครั้ง',
    'แชร์', 'หน้าแรก', 'คัดลอกแล้ว', 'แข่งวัวคู่: ชนะติดต่อกัน {n} สนาม ก้าวพร้อมกัน {s}!',
    'เข้าเส้นชัยก่อนคู่แข่งในลู่ข้าง ๆ เพื่อไปแข่งสนามถัดไป ยิ่งไปไกล คู่แข่งยิ่งเร็วและวัวยิ่งเอาใจยาก', 'สนามที่ {n}', 'เข้าเส้นชัย!', 'แข่งต่อ',
    'ออกนอกสนาม', 'คู่แข่งเข้าเส้นชัยก่อน', 'จำนวนที่ชนะ', 'สถิติสูงสุด',
    'นาโคลน', 'ในนาโคลนก้าวเท้าจะหนัก และถ้าเบี่ยงแล้วจะกลับมาตรงได้ยาก รีบแก้ตั้งแต่เนิ่น ๆ',
    'ของตกแต่ง', 'ผ้า', 'เขา', 'กระดิ่ง', 'ได้ของตกแต่งใหม่! วัวจะใส่ในการแข่งครั้งหน้า', 'ชนะรวม {n} ครั้ง', 'ชนะการแข่งเพื่อรับของตกแต่ง ความเร็วไม่เปลี่ยน', 'บันทึกรูป',
  ],
  ar: [
    'العربية', 'سباق الثيران', 'جارٍ التحميل…', 'ابدأ',
    'طريقة اللعب', 'رجوع', 'اضغط مطوّلًا على يسار الشاشة لتنادي الثور الأيسر، وعلى يمينها لتنادي الثور الأيمن. الثور الذي تناديه يسرع.', 'ارفع إصبعك فيهدأ ذلك الثور.',
    'عندما تصبح خطواتهما صوتًا واحدًا تنطلقان بقوة. شغّل الصوت وأصغِ جيدًا.', 'إذا اختلفت الخطوات تنحرف نحو الثور الأبطأ. وإذا خرجت عن المضمار تنتهي اللعبة.', 'أحدهما متعجّل والآخر هادئ. راقب حركاتهما قبل الانطلاق.', 'لوحة المفاتيح: ← للثور الأيسر، → للثور الأيمن',
    'الزمن', 'زمن الخطوات الموحّدة', '{n} ث', 'سباق آخر',
    'مشاركة', 'البداية', 'تم النسخ', 'سباق الثيران: عدد الانتصارات المتتالية {n}، والخطوات الموحّدة {s}!',
    'اسبق الفريق في المسار المجاور إلى خط النهاية لتنتقل إلى السباق التالي. في كل مرة يصبح الخصم أسرع ويزداد الثوران تقلبًا.', 'السباق {n}', 'خط النهاية!', 'السباق التالي',
    'خارج المضمار', 'وصل الخصم أولًا', 'السباقات المكسوبة', 'أفضل نتيجة',
    'حقل موحل', 'في الحقل الموحل تثقل الخطوات، وإذا انحرفت يصعب العودة. صحّح مبكرًا.',
    'الزينة', 'الغطاء', 'القرون', 'الأجراس', 'زينة جديدة! سيرتديها الثوران في السباق القادم.', 'مجموع الانتصارات: {n}', 'اربح السباقات لتجمع الزينة. الزينة لا تغيّر السرعة.', 'حفظ الصورة',
  ],
  hi: [
    'हिन्दी', 'बैलगाड़ी रेस', 'लोड हो रहा है…', 'शुरू करें',
    'कैसे खेलें', 'वापस', 'बाएँ बैल को पुकारने के लिए स्क्रीन का बायाँ हिस्सा दबाए रखें, दाएँ बैल के लिए दायाँ। जिसे पुकारेंगे वह तेज़ दौड़ेगा।', 'उँगली हटाते ही वह बैल शांत होने लगता है।',
    'जब दोनों के कदमों की आवाज़ एक हो जाए, तो रफ़्तार बढ़ जाती है। आवाज़ चालू करके ध्यान से सुनें।', 'कदम न मिलें तो धीमे बैल की ओर मुड़ जाएँगे। रास्ते से बाहर गए तो खेल खत्म।', 'एक बैल उतावला है, दूसरा आराम पसंद। दौड़ से पहले उनके हाव-भाव देखें।', 'कीबोर्ड: ← बायाँ बैल, → दायाँ बैल',
    'समय', 'कदम मिलने का समय', '{n} से.', 'फिर दौड़ें',
    'शेयर करें', 'शुरुआत', 'कॉपी हो गया', 'बैलगाड़ी रेस: लगातार {n} जीत, कदम मिले {s}!',
    'बगल की लेन वाली जोड़ी से पहले पहुँचें और अगली रेस में जाएँ। हर बार मुक़ाबला तेज़ होगा और बैल ज़्यादा मनमौजी होंगे।', 'रेस {n}', 'दौड़ पूरी!', 'अगली रेस',
    'रास्ते से बाहर', 'दूसरी जोड़ी पहले पहुँची', 'जीती हुई रेस', 'सबसे अच्छा',
    'कीचड़ वाला खेत', 'कीचड़ वाले खेत में क़दम भारी होते हैं और एक बार मुड़ गए तो सीधा होना मुश्किल है। जल्दी सँभालें।',
    'सजावट', 'कपड़ा', 'सींग', 'घंटियाँ', 'नई सजावट मिली! अगली रेस में बैल इसे पहनेंगे।', 'कुल जीत: {n}', 'रेस जीतकर सजावट पाएँ। इससे रफ़्तार नहीं बदलती।', 'फ़ोटो सहेजें',
  ],
  bn: [
    'বাংলা', 'গরুর দৌড়', 'লোড হচ্ছে…', 'শুরু',
    'কীভাবে খেলবেন', 'ফিরে যান', 'বাঁ দিকের গরুকে ডাকতে স্ক্রিনের বাঁ দিক চেপে রাখুন, ডান দিকের গরুর জন্য ডান দিক। যাকে ডাকবেন সে জোরে ছুটবে।', 'আঙুল সরালে সেই গরু শান্ত হয়ে আসে।',
    'দুজনের পায়ের শব্দ এক হয়ে গেলে গতি বেড়ে যায়। শব্দ চালু করে মন দিয়ে শুনুন।', 'পা না মিললে ধীর গরুর দিকে বেঁকে যাবেন। মাঠের বাইরে গেলেই খেলা শেষ।', 'একটি গরু অস্থির, অন্যটি ধীরস্থির। দৌড়ের আগে তাদের ভাবভঙ্গি দেখুন।', 'কিবোর্ড: ← বাঁ গরু, → ডান গরু',
    'সময়', 'পা মেলার সময়', '{n} সে.', 'আবার দৌড়',
    'শেয়ার', 'শুরুর পাতা', 'কপি হয়েছে', 'গরুর দৌড়: টানা {n} জয়, পা মিলেছে {s}!',
    'পাশের লেনের জোড়ার আগে শেষ সীমায় পৌঁছালে পরের দৌড়ে যাবেন। যত এগোবেন, প্রতিপক্ষ তত দ্রুত আর গরু তত খামখেয়ালি হবে।', 'দৌড় {n}', 'দৌড় শেষ!', 'পরের দৌড়',
    'মাঠের বাইরে', 'প্রতিপক্ষ আগে পৌঁছেছে', 'জেতা দৌড়', 'সেরা',
    'কাদার খেত', 'কাদার খেতে পা ভারী হয়ে যায়, একবার বেঁকে গেলে সোজা হওয়া কঠিন। আগেভাগে সামলে নিন।',
    'সাজ', 'কাপড়', 'শিং', 'ঘণ্টা', 'নতুন সাজ পেয়েছেন! পরের দৌড়ে গরু দুটি এটি পরবে।', 'মোট জয়: {n}', 'দৌড়ে জিতে সাজ সংগ্রহ করুন। এতে গতি বদলায় না।', 'ছবি সংরক্ষণ',
  ],
  ur: [
    'اردو', 'بیلوں کی دوڑ', 'لوڈ ہو رہا ہے…', 'شروع کریں',
    'کھیلنے کا طریقہ', 'واپس', 'بائیں بیل کو پکارنے کے لیے اسکرین کا بایاں حصہ دبائے رکھیں، دائیں بیل کے لیے دایاں۔ جسے پکاریں گے وہ تیز دوڑے گا۔', 'انگلی ہٹائیں تو وہ بیل پُرسکون ہو جاتا ہے۔',
    'جب دونوں کے قدموں کی آواز ایک ہو جائے تو رفتار بڑھ جاتی ہے۔ آواز کھولیں اور غور سے سنیں۔', 'قدم نہ ملیں تو آپ سست بیل کی طرف مڑ جائیں گے۔ راستے سے باہر گئے تو کھیل ختم۔', 'ایک بیل بے صبرا ہے، دوسرا پُرسکون۔ دوڑ سے پہلے ان کی حرکتیں دیکھیں۔', 'کی بورڈ: ← بایاں بیل، → دایاں بیل',
    'وقت', 'قدم ملنے کا وقت', '{n} سیکنڈ', 'پھر دوڑیں',
    'شیئر کریں', 'آغاز', 'کاپی ہو گیا', 'بیلوں کی دوڑ: لگاتار {n} جیت، قدم ملے {s}!',
    'ساتھ والی لین کی جوڑی سے پہلے پہنچیں اور اگلی دوڑ میں جائیں۔ ہر بار حریف تیز اور بیل زیادہ من موجی ہوں گے۔', 'دوڑ {n}', 'دوڑ مکمل!', 'اگلی دوڑ',
    'راستے سے باہر', 'حریف پہلے پہنچ گیا', 'جیتی ہوئی دوڑیں', 'بہترین',
    'کیچڑ والا کھیت', 'کیچڑ والے کھیت میں قدم بھاری ہوتے ہیں اور ایک بار مڑ جائیں تو سیدھا ہونا مشکل ہے۔ جلدی سنبھالیں۔',
    'سجاوٹ', 'کپڑا', 'سینگ', 'گھنٹیاں', 'نئی سجاوٹ مل گئی! اگلی دوڑ میں بیل اسے پہنیں گے۔', 'کل جیت: {n}', 'دوڑ جیت کر سجاوٹ حاصل کریں۔ اس سے رفتار نہیں بدلتی۔', 'تصویر محفوظ کریں',
  ],
  sw: [
    'Kiswahili', 'Mbio za Ng’ombe', 'Inapakia…', 'Anza',
    'Jinsi ya kucheza', 'Rudi', 'Shikilia upande wa kushoto kumwita ng’ombe wa kushoto, upande wa kulia kumwita wa kulia. Unayemwita hukimbia kwa kasi zaidi.', 'Ukiachia, ng’ombe huyo hutulia.',
    'Vishindo vya miguu yao vikiwa kimoja, mnachomoka kwa kasi. Washa sauti na usikilize.', 'Hatua zisipolingana, mnapinda kuelekea ng’ombe wa polepole. Mkitoka nje ya njia, mchezo umeisha.', 'Ng’ombe mmoja hana subira, mwingine ni mtulivu. Tazama mienendo yao kabla ya kuanza.', 'Kibodi: ← ng’ombe wa kushoto, → ng’ombe wa kulia',
    'Muda', 'Muda wa hatua sawa', 'sek. {n}', 'Kimbia tena',
    'Shiriki', 'Mwanzo', 'Imenakiliwa', 'Mbio za Ng’ombe: ushindi {n} mfululizo, hatua sawa {s}!',
    'Washinde jozi ya njia ya jirani ili uende mbio zinazofuata. Kila mara wapinzani huwa na kasi zaidi na ng’ombe huwa wagumu kutabirika.', 'Mbio {n}', 'Mmefika!', 'Mbio zinazofuata',
    'Nje ya njia', 'Mpinzani amefika kwanza', 'Mbio ulizoshinda', 'Rekodi',
    'Shamba la matope', 'Kwenye shamba la matope hatua ni nzito, na ukipinda ni vigumu kunyooka tena. Rekebisha mapema.',
    'Mapambo', 'Kitambaa', 'Pembe', 'Kengele', 'Pambo jipya! Ng’ombe wako watalivaa katika mbio zijazo.', 'Jumla ya ushindi: {n}', 'Shinda mbio upate mapambo. Hayabadilishi kasi.', 'Hifadhi picha',
  ],
  ta: [
    'தமிழ்', 'மாட்டு வண்டிப் பந்தயம்', 'ஏற்றுகிறது…', 'தொடங்கு',
    'விளையாடும் முறை', 'பின்செல்', 'இடது காளையை அழைக்கத் திரையின் இடப்பக்கத்தையும், வலது காளைக்கு வலப்பக்கத்தையும் அழுத்திப் பிடிக்கவும். அழைத்த காளை வேகமெடுக்கும்.', 'விரலை எடுத்தால் அந்தக் காளை அமைதியாகும்.',
    'இரண்டின் காலடி ஓசையும் ஒன்றானால் வேகமாகப் பாயும். ஒலியை இயக்கிக் கவனமாகக் கேளுங்கள்.', 'அடிகள் பொருந்தாவிட்டால் மெதுவான காளையின் பக்கம் திரும்பும். பாதையை விட்டு வெளியேறினால் ஆட்டம் முடிந்தது.', 'ஒன்று அவசரக்காரக் காளை, மற்றொன்று நிதானமானது. ஓடும் முன் அவற்றின் அசைவைக் கவனியுங்கள்.', 'விசைப்பலகை: ← இடது காளை, → வலது காளை',
    'நேரம்', 'அடிகள் பொருந்திய நேரம்', '{n} வி.', 'மீண்டும் ஓடு',
    'பகிர்', 'முகப்பு', 'நகலெடுக்கப்பட்டது', 'மாட்டு வண்டிப் பந்தயம்: தொடர்ந்து {n} வெற்றி, அடிகள் பொருந்தியது {s}!',
    'பக்கத்துப் பாதையின் ஜோடியை முந்தி எல்லையை அடைந்தால் அடுத்த பந்தயம். போகப் போக எதிரணி வேகமாகும், காளைகளின் போக்கும் மாறிக்கொண்டே இருக்கும்.', 'பந்தயம் {n}', 'எல்லையை அடைந்தது!', 'அடுத்த பந்தயம்',
    'பாதைக்கு வெளியே', 'எதிரணி முந்தியது', 'வென்ற பந்தயங்கள்', 'சிறந்த சாதனை',
    'சேற்று வயல்', 'சேற்று வயலில் அடிகள் கனமாகும்; ஒருமுறை திரும்பினால் நேராக்குவது கடினம். உடனே சரிசெய்யுங்கள்.',
    'அலங்காரம்', 'துணி', 'கொம்பு', 'மணிகள்', 'புதிய அலங்காரம்! அடுத்த பந்தயத்தில் காளைகள் அணியும்.', 'மொத்த வெற்றிகள்: {n}', 'வென்று அலங்காரங்களைச் சேருங்கள். வேகம் மாறாது.', 'படத்தைச் சேமி',
  ],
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
