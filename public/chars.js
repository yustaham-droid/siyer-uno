/* Karakterler: oyuncunun masadaki simgesi.
   Her karakterin public/chars/ altında üç dosyası var: <id>.webp (yuvarlak simge), <id>-poster.webp
   (3B yüklenirken görünen resim) ve <id>.glb (karakter menüsündeki döndürülebilir 3B model).
   Yeni karakter: üç dosyayı koy, listeye { id, name, price, desc, d3: true } ekle.
   d3 olmayan karakterler aşağıdaki SVG çizimle gösterilir (resim yüklenemezse de SVG'ye dönülür). */
(() => {
  let uid = 0;
  const eye = (x, y, r, iris = '#2a1a12', ring = null) =>
    `${ring ? `<circle cx="${x}" cy="${y}" r="${r * 1.35}" fill="${ring}"/>` : ''}<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 1.12}" fill="#fff"/>` +
    `<circle cx="${x + r * 0.12}" cy="${y + r * 0.15}" r="${r * 0.64}" fill="${iris}"/><circle cx="${x + r * 0.12}" cy="${y + r * 0.15}" r="${r * 0.34}" fill="#120a06"/>` +
    `<circle cx="${x - r * 0.18}" cy="${y - r * 0.28}" r="${r * 0.26}" fill="#fff"/>`;
  const cheeks = (y = 70, dx = 22) => `<ellipse cx="${60 - dx}" cy="${y}" rx="6" ry="3.5" fill="#ff7a8a" opacity=".35"/><ellipse cx="${60 + dx}" cy="${y}" rx="6" ry="3.5" fill="#ff7a8a" opacity=".35"/>`;
  // Her çizimde benzersiz gradyan kimlikleri (aynı karakter sayfada birden çok kez görünebilir).
  const frame = (bg, skin, body, extra = '') => {
    const p = 'cv' + ++uid;
    const g = (id, [a, b, c]) => `<radialGradient id="${p}${id}" cx=".36" cy=".3" r=".85"><stop offset="0" stop-color="${a}"/><stop offset=".55" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></radialGradient>`;
    const u = (id) => `url(#${p}${id})`;
    return `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs>` +
      `<radialGradient id="${p}bg" cx=".5" cy=".32" r=".8"><stop offset="0" stop-color="${bg[0]}"/><stop offset="1" stop-color="${bg[1]}"/></radialGradient>` +
      g('s', skin) + extra.replace(/\$P/g, p) +
      `</defs><circle cx="60" cy="60" r="58" fill="${u('bg')}"/><ellipse cx="60" cy="108" rx="34" ry="6" fill="#000" opacity=".2"/>` +
      body(u, p) + `</svg>`;
  };

  const DRAW = {
    deve: (pal = ['#f0c88e', '#c9955a', '#8e6233'], bg = ['#ffe7b8', '#e0a15a'], crown = false) =>
      frame(bg, pal, (u, p) => `
        <path d="M40 84 Q60 78 80 84 L86 120 L34 120 Z" fill="${u('s')}"/>
        <ellipse cx="33" cy="38" rx="7" ry="10" transform="rotate(-30 33 38)" fill="${pal[2]}"/>
        <ellipse cx="87" cy="38" rx="7" ry="10" transform="rotate(30 87 38)" fill="${pal[2]}"/>
        <ellipse cx="60" cy="56" rx="29" ry="30" fill="${u('s')}"/>
        <circle cx="52" cy="28" r="6" fill="${pal[1]}"/><circle cx="60" cy="25" r="7" fill="${pal[1]}"/><circle cx="68" cy="28" r="6" fill="${pal[1]}"/>
        <ellipse cx="60" cy="78" rx="22" ry="15" fill="${pal[0]}" opacity=".95"/>
        <ellipse cx="53" cy="75" rx="2.6" ry="1.6" fill="#4a2e18"/><ellipse cx="67" cy="75" rx="2.6" ry="1.6" fill="#4a2e18"/>
        <path d="M53 84 Q60 89 67 84" stroke="#4a2e18" stroke-width="2" fill="none" stroke-linecap="round"/>
        ${eye(48, 52, 6.5)}${eye(72, 52, 6.5)}
        <path d="M41 45 l-3 -3 M44 44 l-1.5 -3.5 M76 44 l1.5 -3.5 M79 45 l3 -3" stroke="#3a2412" stroke-width="1.6" stroke-linecap="round"/>
        ${cheeks(66, 25)}
        ${crown ? `<path d="M44 22 L48 8 L55 17 L60 4 L65 17 L72 8 L76 22 Z" fill="#ffd54a" stroke="#b07a10" stroke-width="1.5"/><circle cx="60" cy="13" r="2.4" fill="#e8455a"/>
          <path d="M18 30 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3z M100 70 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z" fill="#fff6c8"/>` : ''}`),
    guvercin: () =>
      frame(['#dff3ff', '#7fb6dd'], ['#ffffff', '#dfe3ee', '#9aa3b8'], (u, p) => `
        <ellipse cx="60" cy="96" rx="30" ry="22" fill="url(#${p}n)"/>
        <circle cx="60" cy="56" r="32" fill="${u('s')}"/>
        <path d="M30 44 Q20 30 36 26 Q32 36 40 40Z" fill="#c9cfdd"/><path d="M90 44 Q100 30 84 26 Q88 36 80 40Z" fill="#c9cfdd"/>
        ${eye(46, 52, 6.2, '#e0701c', '#f6c08a')}${eye(74, 52, 6.2, '#e0701c', '#f6c08a')}
        <ellipse cx="60" cy="61" rx="5" ry="3" fill="#fff"/>
        <path d="M53 64 L67 64 L60 76 Z" fill="#f2a43a" stroke="#c97a16" stroke-width="1"/>
        ${cheeks(68, 22)}`,
        `<linearGradient id="$Pn" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5fc9a0"/><stop offset=".5" stop-color="#8f6fd0"/><stop offset="1" stop-color="#4aa3c9"/></linearGradient>`),
    kuzu: () =>
      frame(['#e9ffd9', '#8fcf6a'], ['#fff7ee', '#f4dcc6', '#d1ad8e'], (u) => `
        ${[[30, 44], [40, 30], [56, 24], [72, 26], [86, 36], [92, 52], [28, 60], [90, 70], [32, 76]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="14" fill="#fff" stroke="#e6e0d6" stroke-width="2"/>`).join('')}
        <path d="M38 90 Q60 82 82 90 L88 120 L32 120Z" fill="#fff" stroke="#e6e0d6" stroke-width="2"/>
        <ellipse cx="28" cy="64" rx="13" ry="6" transform="rotate(25 28 64)" fill="#e9c5ad"/><ellipse cx="92" cy="64" rx="13" ry="6" transform="rotate(-25 92 64)" fill="#e9c5ad"/>
        <ellipse cx="60" cy="64" rx="23" ry="26" fill="${u('s')}"/>
        <circle cx="52" cy="40" r="9" fill="#fff"/><circle cx="62" cy="37" r="10" fill="#fff"/><circle cx="70" cy="42" r="8" fill="#fff"/>
        ${eye(51, 60, 5.2)}${eye(69, 60, 5.2)}
        <path d="M55 73 L65 73 L60 79Z" fill="#f08aa0"/>
        <path d="M60 79 v4 M54 85 Q60 89 66 85" stroke="#8a5a48" stroke-width="1.8" fill="none" stroke-linecap="round"/>
        ${cheeks(74, 15)}`),
    kedi: () =>
      frame(['#fff0dc', '#f0a868'], ['#ffc27a', '#f3963c', '#c3641e'], (u) => `
        <path d="M38 88 Q60 80 82 88 L88 120 L32 120Z" fill="${u('s')}"/>
        <path d="M30 50 L34 16 L56 36Z" fill="${u('s')}"/><path d="M90 50 L86 16 L64 36Z" fill="${u('s')}"/>
        <path d="M35 42 L37 24 L50 36Z" fill="#ffb3c0"/><path d="M85 42 L83 24 L70 36Z" fill="#ffb3c0"/>
        <ellipse cx="60" cy="62" rx="33" ry="29" fill="${u('s')}"/>
        <path d="M54 36 q2 8 0 12 M60 34 q2 9 0 14 M66 36 q2 8 0 12" stroke="#c3641e" stroke-width="3" fill="none" stroke-linecap="round"/>
        <ellipse cx="53" cy="75" rx="9" ry="7" fill="#fff4e8"/><ellipse cx="67" cy="75" rx="9" ry="7" fill="#fff4e8"/>
        <ellipse cx="46" cy="60" rx="7" ry="8" fill="#fff"/><ellipse cx="74" cy="60" rx="7" ry="8" fill="#fff"/>
        <ellipse cx="47" cy="61" rx="5" ry="6.5" fill="#53b04a"/><ellipse cx="73" cy="61" rx="5" ry="6.5" fill="#53b04a"/>
        <ellipse cx="47" cy="61" rx="1.6" ry="5" fill="#111"/><ellipse cx="73" cy="61" rx="1.6" ry="5" fill="#111"/>
        <circle cx="45" cy="57" r="1.6" fill="#fff"/><circle cx="71" cy="57" r="1.6" fill="#fff"/>
        <path d="M56 69 L64 69 L60 74Z" fill="#f07a8e"/>
        <path d="M44 73 L24 70 M44 77 L24 79 M76 73 L96 70 M76 77 L96 79" stroke="#7a4a22" stroke-width="1.4" stroke-linecap="round"/>
        ${cheeks(72, 24)}`),
    ceylan: () =>
      frame(['#fff3d6', '#d9a25e'], ['#f0c38c', '#d39a5a', '#a06a34'], (u) => `
        <path d="M44 88 Q60 82 76 88 L82 120 L38 120Z" fill="${u('s')}"/>
        <path d="M50 34 C44 22 40 12 46 2" stroke="#4a2e18" stroke-width="5" fill="none" stroke-linecap="round"/>
        <path d="M70 34 C76 22 80 12 74 2" stroke="#4a2e18" stroke-width="5" fill="none" stroke-linecap="round"/>
        <path d="M44 16 h6 M43 24 h7 M70 16 h6 M70 24 h7" stroke="#2a1a0c" stroke-width="1.5"/>
        <ellipse cx="28" cy="44" rx="16" ry="7" transform="rotate(-28 28 44)" fill="${u('s')}"/><ellipse cx="92" cy="44" rx="16" ry="7" transform="rotate(28 92 44)" fill="${u('s')}"/>
        <ellipse cx="28" cy="44" rx="10" ry="3.5" transform="rotate(-28 28 44)" fill="#f7d7c4"/><ellipse cx="92" cy="44" rx="10" ry="3.5" transform="rotate(28 92 44)" fill="#f7d7c4"/>
        <ellipse cx="60" cy="62" rx="25" ry="31" fill="${u('s')}"/>
        <ellipse cx="60" cy="84" rx="16" ry="12" fill="#fbe7cc"/>
        <path d="M46 46 Q50 62 54 80 M74 46 Q70 62 66 80" stroke="#fff" stroke-width="3" fill="none" opacity=".7"/>
        ${eye(48, 56, 6.8)}${eye(72, 56, 6.8)}
        <ellipse cx="60" cy="80" rx="5" ry="3.4" fill="#3a2412"/>
        <path d="M55 88 Q60 91 65 88" stroke="#3a2412" stroke-width="1.8" fill="none" stroke-linecap="round"/>
        ${cheeks(72, 20)}`),
    sahin: () =>
      frame(['#e2f0ff', '#5d8fc8'], ['#c08a58', '#93603a', '#5e3a1e'], (u) => `
        <path d="M34 90 Q60 78 86 90 L92 120 L28 120Z" fill="${u('s')}"/>
        <path d="M44 96 l4 6 4 -6 M56 100 l4 6 4 -6 M68 96 l4 6 4 -6" stroke="#f3e4c8" stroke-width="2" fill="none"/>
        <circle cx="60" cy="56" r="32" fill="${u('s')}"/>
        <path d="M34 62 Q60 50 86 62 Q82 86 60 90 Q38 86 34 62Z" fill="#f3e4c8"/>
        ${eye(47, 56, 6.4, '#1c1208', '#f2c14e')}${eye(73, 56, 6.4, '#1c1208', '#f2c14e')}
        <path d="M36 44 Q46 40 56 48 M84 44 Q74 40 64 48" stroke="#3a2210" stroke-width="4" fill="none" stroke-linecap="round"/>
        <path d="M52 64 Q60 58 68 64 Q68 76 59 84 Q61 74 52 64Z" fill="#f2c14e" stroke="#b5871c" stroke-width="1.2"/>
        <path d="M59 84 Q62 78 63 74" stroke="#5a3a10" stroke-width="2" fill="none"/>`),
    at: () =>
      frame(['#ffe9e0', '#c97a5a'], ['#b0774c', '#80502c', '#4e2e16'], (u) => `
        <path d="M42 88 Q60 82 78 88 L84 120 L36 120Z" fill="${u('s')}"/>
        <path d="M46 30 L42 8 L56 24Z" fill="${u('s')}"/><path d="M74 30 L78 8 L64 24Z" fill="${u('s')}"/>
        <ellipse cx="60" cy="60" rx="24" ry="36" fill="${u('s')}"/>
        <ellipse cx="60" cy="86" rx="19" ry="13" fill="#c99a74"/>
        <path d="M60 28 Q56 50 60 72 Q64 50 60 28Z" fill="#fff" opacity=".92"/>
        <path d="M44 26 Q30 40 34 66 Q40 46 50 34 Q46 50 50 60 Q54 40 62 26 Z" fill="#2a1a10"/>
        ${eye(45, 54, 6)}${eye(75, 54, 6)}
        <ellipse cx="53" cy="86" rx="3" ry="2.2" fill="#3a2412"/><ellipse cx="67" cy="86" rx="3" ry="2.2" fill="#3a2412"/>
        <path d="M54 93 Q60 96 66 93" stroke="#3a2412" stroke-width="1.8" fill="none" stroke-linecap="round"/>`),
    baykus: () =>
      frame(['#ece4ff', '#7c64c8'], ['#c39a6c', '#8c6440', '#5a3c22'], (u) => `
        <path d="M30 34 L36 14 L48 30Z" fill="${u('s')}"/><path d="M90 34 L84 14 L72 30Z" fill="${u('s')}"/>
        <ellipse cx="60" cy="66" rx="36" ry="40" fill="${u('s')}"/>
        <path d="M44 92 l4 5 4 -5 M56 96 l4 5 4 -5 M68 92 l4 5 4 -5 M50 104 l4 5 4 -5 M62 104 l4 5 4 -5" stroke="#f3e2c4" stroke-width="2" fill="none"/>
        <circle cx="45" cy="58" r="16" fill="#f3e2c4"/><circle cx="75" cy="58" r="16" fill="#f3e2c4"/>
        ${eye(45, 58, 9, '#f5a623')}${eye(75, 58, 9, '#f5a623')}
        <path d="M55 70 L65 70 L60 79Z" fill="#e7a63a"/>
        <path d="M34 26 L60 14 L86 26 L60 38Z" fill="#1d1d2b"/><rect x="50" y="28" width="20" height="8" fill="#1d1d2b"/>
        <path d="M84 26 Q90 34 88 44" stroke="#f2c14e" stroke-width="2.4" fill="none"/><circle cx="88" cy="46" r="3" fill="#f2c14e"/>`),
  };

  const LIST = [
    { id: 'deve', name: 'Kervan Devesi', price: 0, desc: 'Mekke’nin ticaret kervanlarının sabırlı yolcusu.', draw: () => DRAW.deve() },
    { id: 'guvercin', name: 'Sevr Güvercini', price: 0, desc: 'Hicret yolunda Sevr Mağarası’nın ağzına yuva yapan güvercinlerin torunu.', draw: DRAW.guvercin },
    { id: 'kuzu', name: 'Çoban Kuzusu', price: 0, desc: 'Peygamberimiz gençliğinde çobanlık yaptı. Bu kuzu sabrı ve sorumluluğu hatırlatır.', draw: DRAW.kuzu },
    { id: 'kedi', name: 'Pamuk Kedi', price: 150, desc: 'Hayvanlara şefkat göstermeyi hatırlatan sevimli dost.', draw: DRAW.kedi },
    { id: 'ceylan', name: 'Çöl Ceylanı', price: 250, desc: 'Arabistan çöllerinin hızlı ve zarif koşucusu.', draw: DRAW.ceylan },
    { id: 'sahin', name: 'Kum Şahini', price: 400, desc: 'Keskin gözlü avcı. Kartları uzaktan görür (gibi yapar).', draw: DRAW.sahin },
    { id: 'at', name: 'Rüzgâr Atı', price: 600, desc: 'Çölde rüzgârla yarışan asil Arap atı.', draw: DRAW.at },
    { id: 'baykus', name: 'Bilge Baykuş', price: 900, desc: 'Kampüsün en çalışkan öğrencisi. Kepini hiç çıkarmaz.', draw: DRAW.baykus },
    { id: 'altin-deve', name: 'Altın Deve', price: 1500, legend: true, desc: 'Efsanevi kervanın taçlı lideri. Yalnızca en çok altın biriktirenler alabilir.', draw: () => DRAW.deve(['#fff1b0', '#e8b53a', '#a8741a'], ['#3b2a6e', '#120c2a'], true) },
  ];
  // Her karakterin bir amacı, üç bölümlük hikâyesi ve üç görevi var.
  // İlk bölüm karakteri alınca açılır; her görev bir sonraki bölümü açar. Görevler karakter seçiliyken ilerler.
  // Görev hedefleri (goal.t): games, win (isteğe bağlı mode), correct, bridge, combo, practice, perfect, fixed,
  // play (kind: oynanan kart türü), see (names: masada görülecek olaylardan biri), seenTotal (toplam görülen olay).
  const STORY = {
    deve: {
      role: 'Kervan yollarının hikâyesini anlatır. En yakın arkadaşı Kasvâ’dır.',
      story: [
        { t: 'Kervan yolunda', x: 'Ben Mekke kervanlarında yük taşıyan bir deveyim. Dedem, Peygamberimiz 12 yaşındayken amcası Ebû Tâlib’in kervanıyla Şam’a gittiğini anlatırdı. Busrâ’da Rahip Bahîrâ bu çocukta peygamberlik işaretleri gördüğünü söylemiş, Ebû Tâlib’e onu iyi korumasını öğütlemiş.' },
        { t: 'Güvenilir tüccar', x: 'Yıllar sonra Hz. Hatice’nin kervanı Şam’a yola çıktı. Kervanı Peygamberimiz yönetiyordu, yanında Hz. Hatice’nin yardımcısı Meysere vardı. Alışverişte yalan söylemedi, malın kusurunu saklamadı. Mekkeliler ona zaten El-Emin, yani güvenilir diyorlardı.' },
        { t: 'Arkadaşım Kasvâ', x: 'En yakın arkadaşım Kasvâ, Hicret’te Peygamberimizi taşıyan devedir. Hz. Ebû Bekir hicret için iki deve hazırlamıştı; Peygamberimiz birini parasını ödeyerek aldı. Medine’de herkes “Bize buyurun!” diye çağırınca “Bırakın onu, o emrolunmuştur” buyurdu. Kasvâ’nın çöktüğü yere Mescid-i Nebevî yapıldı.' },
      ],
      quests: [
        { text: 'Şam Yolculuğu kartını masada gör.', goal: { t: 'see', names: ['Şam Yolculuğu'] }, n: 1, gold: 60 },
        { text: 'Kervan Takası kartını 2 kez oyna.', goal: { t: 'play', kind: 'kervan' }, n: 2, gold: 80 },
        { text: '3 el kazan.', goal: { t: 'win' }, n: 3, gold: 150 },
      ],
    },
    guvercin: {
      role: 'Hicret’in ve dostluğun hikâyesini anlatır.',
      story: [
        { t: 'Mağaranın ağzında', x: 'Atalarım Sevr Dağı’nda yaşardı. Rivayete göre Peygamberimiz ile Hz. Ebû Bekir Sevr Mağarası’na sığındığında mağaranın ağzına bir güvercin yuva yapmış, bir örümcek de ağ örmüş. Peşlerindeki Mekkeliler bunu görünce içeride kimse olmadığını düşünüp dönmüşler.' },
        { t: 'Üzülme, Allah bizimle', x: 'Mekkeliler mağaranın ağzına kadar gelince Hz. Ebû Bekir çok endişelendi. Peygamberimiz ona “Üzülme, Allah bizimle beraberdir” dedi. Bu an Kur’an’da, Tevbe Sûresi’nde anlatılır. Üç gün mağarada kaldıktan sonra Medine yoluna çıktılar.' },
        { t: 'Sadık dost', x: 'Hz. Ebû Bekir bu yolculukta bir an bile arkadaşını yalnız bırakmadı; bu yüzden ona “mağara arkadaşı” denir. Kâbe’nin çevresindeki Harem bölgesinde güvercinler ürkütülmez. Ben de güvenin ve sadakatin kuşuyum: dostunu zor günde bırakma!' },
      ],
      quests: [
        { text: '1 Siyer Köprüsü kur ve geçerli sayılsın.', goal: { t: 'bridge' }, n: 1, gold: 60 },
        { text: 'Akabe biatlarından birini masada gör.', goal: { t: 'see', names: ['Akabe Biatları', 'Birinci Akabe Biatı', 'İkinci Akabe Biatı'] }, n: 1, gold: 80 },
        { text: '15 soruyu doğru bil (oyunda ya da soru çalışmada).', goal: { t: 'correct' }, n: 15, gold: 150 },
      ],
    },
    kuzu: {
      role: 'Sabrı ve sorumluluğu anlatır.',
      story: [
        { t: 'Halime’nin sürüsü', x: 'Benim soyum Sa‘doğulları yurdunun otlaklarından gelir. Halime, Peygamberimizi süt oğlu olarak çöle götürdüğünde o yıl kıtlık vardı. Halime’nin anlattığına göre bu bebek yanlarına geldikten sonra sürülerinin sütü bereketlendi.' },
        { t: 'Genç çoban', x: 'Peygamberimiz gençliğinde Mekkelilerin koyunlarını ücret karşılığında otlattı. Sonra “Allah’ın gönderdiği her peygamber koyun gütmüştür” buyurdu. Çobanlık sabrı, dikkati ve zayıfı korumayı öğretir.' },
        { t: 'Hepimiz çobanız', x: 'Peygamberimiz “Hepiniz çobansınız ve hepiniz sorumluluğunuz altındakilerden sorumlusunuz” buyurdu. Herkes bir şeyi korur: kardeşini, arkadaşını, sınıfını. Kuzu küçüktür ama sürüdeki her kuzu sayılır!' },
      ],
      quests: [
        { text: '2 el oyna.', goal: { t: 'games' }, n: 2, gold: 50 },
        { text: 'Halime ya da Süt Kardeşleri kartını masada gör.', goal: { t: 'see', names: ['Halime', 'Süt Kardeşleri'] }, n: 1, gold: 70 },
        { text: 'Kampüs UNO’da 1 el kazan.', goal: { t: 'win', mode: 'kampus' }, n: 1, gold: 150 },
      ],
    },
    kedi: {
      role: 'Hayvanlara ve insanlara merhameti anlatır.',
      story: [
        { t: 'Kediciğin babası', x: 'Miyav! Benim büyük büyük ninem bir sahabinin kucağında gezerdi. Sahabeden Ebû Hüreyre kedileri çok severdi; yanında küçük bir kedi taşırdı. Bu yüzden ona “kediciğin babası” anlamına gelen Ebû Hüreyre adı verildi. Asıl adını bilen az, lakabını bilmeyen yoktur!' },
        { t: 'Bir kova su', x: 'Peygamberimiz, susuzluktan dili dışarı çıkmış bir köpeğe kuyudan su çıkarıp içiren bir adamın bu iyiliği yüzünden bağışlandığını anlattı. Merhamet eden merhamet bulur; hayvanlara iyilik de ibadettir.' },
        { t: 'Hılm: yumuşak kalp', x: 'Peygamberimiz öfkelendiğinde bile yumuşak davranırdı; buna hılm denir. Tâif’te taşlandığında bile beddua etmedi, onların soyundan iman edecekler çıkmasını diledi. Ben de patilerimi hep yumuşak tutarım!' },
      ],
      quests: [
        { text: 'Hılm Kalkanı kartını oyna.', goal: { t: 'play', kind: 'hilm' }, n: 1, gold: 60 },
        { text: 'Tâif Yolculuğu ya da Addas kartını masada gör.', goal: { t: 'see', names: ['Tâif Yolculuğu', 'Addas'] }, n: 1, gold: 80 },
        { text: '5 geçerli Siyer Köprüsü kur.', goal: { t: 'bridge' }, n: 5, gold: 150 },
      ],
    },
    ceylan: {
      role: 'Adaletin ve güvenli toprakların hikâyesini anlatır.',
      story: [
        { t: 'Güvenli topraklar', x: 'Ben Mekke çevresindeki Harem bölgesinde yaşarım. Hz. İbrâhim’den beri burada avlanmak ve ağaç kesmek yasaktır. Fil Vakası’nda Ebrehe’nin ordusu Kâbe’yi yıkmak için geldi ama Allah Kâbe’yi korudu.' },
        { t: 'Erdemliler Birliği', x: 'Bir gün Mekke’ye mal satan Yemenli bir tüccarın parası ödenmedi. Gençler toplanıp kim olursa olsun haksızlığa uğrayanı koruyacaklarına söz verdiler: Hılfü’l-Fudûl. Peygamberimiz de oradaydı ve yıllar sonra “Böyle bir çağrı gelse yine katılırım” buyurdu.' },
        { t: 'Hızlı ama dikkatli', x: 'Ceylan hızlıdır ama koşarken yolu iyi seçer. Kâbe’nin onarımında Hacerü’l-Esved’i kimin yerine koyacağı tartışılınca Peygamberimiz acele etmeden herkesi memnun eden bir çözüm buldu: Taşı bir örtüye koydu, her kabile bir ucundan tuttu.' },
      ],
      quests: [
        { text: 'Klasik Turbo’da 1 el oyna.', goal: { t: 'games', mode: 'turbo' }, n: 1, gold: 60 },
        { text: '3 kombo yap.', goal: { t: 'combo' }, n: 3, gold: 80 },
        { text: 'Klasik Turbo’da 2 el kazan.', goal: { t: 'win', mode: 'turbo' }, n: 2, gold: 150 },
      ],
    },
    sahin: {
      role: 'Zor günlerde sabrı anlatır.',
      story: [
        { t: 'Hira’nın üstünde', x: 'Ben Mekke dağlarının üstünde süzülürüm. Peygamberimizin Hira Mağarası’na çıkıp tefekkür ettiğini, yani derin derin düşündüğünü gördüm. 610 yılında orada ilk vahiy geldi; ilk emir “Oku!” oldu.' },
        { t: 'Tâif yolu', x: '620 yılında Peygamberimiz Zeyd b. Hârise ile Tâif’e gitti. Oradakiler onu dinlemedi, taşladı. Bir bahçede dinlenirken Ninovalı Addas ona üzüm ikram etti ve iman etti. Peygamberimiz Tâiflilere beddua etmedi.' },
        { t: 'Zorlukla beraber kolaylık', x: 'Hüzün Yılı’ndan sonra Allah, Peygamberimize İsrâ ve Mi‘rac ile teselli verdi. Ardından Akabe’de Medineliler biat etti, Hicret’in yolu açıldı. Kur’an’ın dediği gibi: Zorlukla beraber bir kolaylık vardır.' },
      ],
      quests: [
        { text: 'Hira ya da ilk vahiy kartlarından birini masada gör.', goal: { t: 'see', names: ['Hira Mağarası', 'İlk Vahiy', 'Oku Emri', 'Alak İlk Ayetler'] }, n: 1, gold: 60 },
        { text: '0 ve 7 Kaosu’nda 1 el kazan.', goal: { t: 'win', mode: 'kaos' }, n: 1, gold: 100 },
        { text: 'Yanlış yaptığın 5 soruyu tekrar edip doğru bil.', goal: { t: 'fixed' }, n: 5, gold: 150 },
      ],
    },
    at: {
      role: 'Sözünde durmayı anlatır.',
      story: [
        { t: 'Sürâka’nın atı', x: 'Şimdi sana dedemin dedesinin başından geçeni anlatayım. Hicret sırasında Mekkeliler Peygamberimizi yakalayana büyük ödül vaat etti. Sürâka b. Mâlik o ata atlayıp peşlerine düştü. Ama yaklaşınca atın ayakları kuma saplandı; bu birkaç kez tekrarlandı.' },
        { t: 'Bir söz', x: 'Sürâka bu yolculuğun korunduğunu anladı. Aman diledi ve peşlerine düşenleri geri çevireceğine söz verdi. Rivayete göre Peygamberimiz ona bir gün İran hükümdarının bileziklerini takacağını müjdeledi; bu, yıllar sonra Hz. Ömer döneminde gerçekleşti.' },
        { t: 'Sözünde durmak', x: 'Sürâka sözünü tuttu; karşılaştığı kimseye yolu söylemedi. Hızlı koşmak güzeldir ama sözünde durmak daha güzeldir. Peygamberimizin de en bilinen özelliği verdiği söze sadakatiydi.' },
      ],
      quests: [
        { text: '3 el oyna.', goal: { t: 'games' }, n: 3, gold: 60 },
        { text: 'İkinci Akabe Biatı kartını masada gör.', goal: { t: 'see', names: ['İkinci Akabe Biatı'] }, n: 1, gold: 80 },
        { text: '5 el kazan.', goal: { t: 'win' }, n: 5, gold: 200 },
      ],
    },
    baykus: {
      role: 'Okumanın ve öğrenmenin önemini anlatır.',
      story: [
        { t: 'İlk emir: Oku!', x: 'Ben baykuşum, gece uyumam, hep okurum. En sevdiğim bilgiyi sana söyleyeyim: İlk inen ayetler Alak Sûresi’nin ilk beş ayetidir ve ilk emir “Oku!”dur. Bu ayetlerde kalemle öğretmekten söz edilir. Yani İslam’ın ilk sözü okumaya ve öğrenmeye çağırır.' },
        { t: 'Erkam’ın evi', x: 'Davet zorlaşınca Müslümanlar Safâ tepesi yakınındaki Erkam’ın evinde toplandı. Peygamberimiz orada ayetleri okuyup açıkladı. Bu ev İslam’ın ilk eğitim yeri sayılır.' },
        { t: 'İlk öğretmen', x: 'Birinci Akabe Biatı’ndan sonra Peygamberimiz Mus‘ab b. Umeyr’i Medine’ye gönderdi. Mus‘ab orada Kur’an öğretti, birçok kişinin iman etmesine vesile oldu. Öğrenmek ve öğretmek peygamber yoludur.' },
      ],
      quests: [
        { text: 'Soru çalışmada 1 tur bitir.', goal: { t: 'practice' }, n: 1, gold: 60 },
        { text: 'Erkam’ın Evi kartını oyna.', goal: { t: 'play', kind: 'erkam' }, n: 1, gold: 80 },
        { text: 'Soru çalışmada 10 sorunun 10’unu bil.', goal: { t: 'perfect' }, n: 1, gold: 200 },
      ],
    },
    'altin-deve': {
      role: 'Efsanevi kervanbaşı: bütün yolculuğu bir arada anlatır.',
      story: [
        { t: 'Kervanbaşı', x: 'Ben bütün kervanların başıyım. Fil Vakası’ndan Hicret’e kadar her yolculuğu bilirim: Şam yolu, Tâif yolu ve Habeşistan’a giden ilk muhacirler. Hepsinin ortak noktası sabır ve güvendir.' },
        { t: 'Habeşistan', x: 'Mekke’de baskılar artınca bazı Müslümanlar Habeşistan’a hicret etti. Adil hükümdar Necâşî onları korudu. Cafer b. Ebû Tâlib, Necâşî’nin huzurunda İslam’ı ve Hz. Meryem’le ilgili ayetleri güzelce anlattı.' },
        { t: 'Medine’ye', x: '622’de Hicret gerçekleşti. Medineliler günlerce yollara çıkıp bekledi. Peygamberimiz önce Kubâ’ya, sonra Medine’ye ulaştı. Hicret daha sonra İslam takviminin başlangıcı kabul edildi.' },
      ],
      quests: [
        { text: 'Zaman Tüneli’nde 2 el kazan.', goal: { t: 'win', mode: 'zaman' }, n: 2, gold: 150 },
        { text: 'Ensar ve Muhacir modunda 1 el oyna.', goal: { t: 'games', mode: 'ensar' }, n: 1, gold: 150 },
        { text: '40 olay kartından 30’unu masada gör.', goal: { t: 'seenTotal' }, n: 30, gold: 300 },
      ],
    },
  };
  for (const c of LIST) Object.assign(c, STORY[c.id]);
  for (const c of LIST) {
    c.img = `chars/${c.id}.webp`;
    c.poster = `chars/${c.id}-poster.webp`;
    c.model = `chars/${c.id}.glb`;
  }
  const byId = (id) => LIST.find((c) => c.id === id) || null;
  // Bot ya da karakter seçmemiş oyuncu: adına göre her zaman aynı karakter.
  const forName = (name) => {
    let h = 0;
    for (const ch of String(name)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    return LIST[h % LIST.length];
  };
  const avatarHTML = (id, name = '', cls = '') => {
    const c = byId(id) || forName(name);
    const k = `avatar ${cls}${c.legend ? ' legend' : ''}`;
    if (c.img) return `<span class="${k}" data-av="${c.id}"><img src="${c.img}" alt="" onerror="SiyerChars.fallback(this)" /></span>`;
    return `<span class="${k}">${c.draw()}</span>`;
  };
  // Resim açılamazsa (ör. eksik dosya) SVG çizime dön.
  const fallback = (img) => {
    const c = byId(img.parentNode && img.parentNode.dataset.av);
    if (c) img.outerHTML = c.draw();
  };
  window.SiyerChars = { LIST, byId, forName, avatarHTML, fallback };
})();
