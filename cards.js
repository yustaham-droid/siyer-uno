// SİYER-UNO deste tanımı. Görseller Canva "SİYER-UNO Kart" tasarımından (sayfa numarası = pN.webp).

const COLORS = ['red', 'blue', 'green', 'yellow'];
const COLOR_TR = { red: 'Kırmızı', blue: 'Mavi', green: 'Yeşil', yellow: 'Sarı' };
const BELT_TR = { red: 'Nur Kuşağı', blue: 'Emanet Kuşağı', green: 'Vahiy Kuşağı', yellow: 'Sabır Kuşağı' };

// Her renk için: [sayı, kart üzerindeki ad, sayfa]
const NUMBERS = {
  red: [
    [0, 'Fil Vakası', 1], [1, 'Abdullah', 2], [2, 'Âmine', 3], [3, 'Halime', 4], [4, 'Süt Kardeşleri', 5],
    [5, 'Abdülmuttalib', 6], [6, "Mekke'de Doğum", 7], [7, 'Yetimlik', 8], [8, 'Ebu Talib', 9], [9, 'Şam Yolculuğu', 10],
    [1, 'Abdullah', 54], [2, 'Âmine', 55], [3, 'Halime', 56], [4, 'Süt Kardeşleri', 57], [5, 'Abdülmuttalib', 58],
    [6, "Mekke'de Doğum", 59], [7, 'Yetimlik', 60], [8, 'Ebu Talib', 61], [9, 'Şam Yolculuğu', 62],
  ],
  blue: [
    [0, 'El-Emin', 22], [1, "Hılfü'l-Fudûl", 23], [2, "Hacerü'l-Esved", 24], [3, 'Hatice ile Ticaret', 25],
    [4, 'Hz. Hatice ile Evlilik', 26], [5, "Kâbe'nin Onarımı", 27], [6, 'Hakemlik', 28], [7, 'Ticaret Ahlakı', 29],
    [8, 'Güvenilirlik', 30], [9, 'Gençlik Yılları', 31],
    // Not: Canva'daki 2. mavi takımda adlar bir kaymış basılmış; kartta ne yazıyorsa o kullanılıyor.
    [1, 'El-Emin', 63], [2, "Hılfü'l-Fudûl", 64], [3, "Hacerü'l-Esved", 65], [4, 'Hatice ile Ticaret', 66],
    [5, 'Hz. Hatice ile Evlilik', 67], [6, "Kâbe'nin Onarımı", 68], [7, 'Hakemlik', 69], [8, 'Ticaret Ahlakı', 70],
    [9, 'Güvenilirlik', 71],
  ],
  green: [
    [0, 'Hira Mağarası', 32], [1, 'Alak İlk Ayetler', 33], [2, "Hz. Hatice'nin İmanı", 34], [3, "Erkam'ın Evi", 35],
    [4, 'Cebrâil', 36], [5, 'İlk Vahiy', 37], [6, 'Oku Emri', 38], [7, "Hz. Ali'nin İmanı", 39],
    [8, 'Hz. Ebû Bekir', 40], [9, 'Zeyd b. Hârise', 41],
    [1, 'Alak İlk Ayetler', 72], [2, "Hz. Hatice'nin İmanı", 73], [3, "Erkam'ın Evi", 74], [4, 'Cebrâil', 75],
    [5, 'İlk Vahiy', 76], [6, 'Oku Emri', 77], [7, "Hz. Ali'nin İmanı", 78], [8, 'Hz. Ebû Bekir', 79],
    [9, 'Zeyd b. Hârise', 80],
  ],
  yellow: [
    [0, 'Boykot', 42], [1, 'Habeşistan Hicreti', 43], [2, 'Hüzün Yılı', 44], [3, 'Tâif Yolculuğu', 45],
    [4, 'Akabe Biatları', 46], [5, "Şi'b-i Ebî Tâlib", 47], [6, "Cafer'in Habeşistan'a Gidişi", 48], [7, 'Addas', 49],
    [8, 'Birinci Akabe Biatı', 50], [9, 'İkinci Akabe Biatı', 51],
    [1, 'Habeşistan Hicreti', 81], [2, 'Hüzün Yılı', 82], [3, 'Tâif Yolculuğu', 83], [4, 'Akabe Biatları', 84],
    [5, "Şi'b-i Ebî Tâlib", 85], [6, "Cafer'in Habeşistan'a Gidişi", 86], [7, 'Addas', 87], [8, 'Birinci Akabe Biatı', 88],
    [9, 'İkinci Akabe Biatı', 89],
  ],
};

// Renkli eylem kartları: görsellerde renk yok, oyunda 2'şer adet her renge atanır.
const COLORED_ACTIONS = {
  plus2: { name: 'Tefekkür (+2)', pages: [16, 90, 91, 92, 93, 94, 95, 96] },
  skip: { name: '3 Gün Vefa', pages: [53, 97, 98, 99, 100, 101, 102, 103] },
  reverse: { name: 'Hicret Yolu', pages: [52, 104, 105, 106, 107, 108, 109, 110] },
};

const WILDS = {
  wild: { name: 'Kâbe Hakemliği', pages: [17, 111, 112, 113] },
  plus4: { name: 'Hilfülfudul (+4)', pages: [18, 114, 115, 116] },
  mekke: { name: "Mekke'nin Fethi", pages: [19, 117] },
};

const BONUS = {
  hira: { name: 'Hira Tefekkürü', pages: [20, 118] },
  elemin: { name: 'El-Emin Mührü', pages: [21, 119] },
  hilm: { name: 'Hılm Kalkanı', pages: [11, 120] },
  kervan: { name: 'Kervan Takası', pages: [12, 121] },
  erkam: { name: "Erkam'ın Evi", pages: [13, 122] },
  huzun: { name: 'Hüzün Yılı', pages: [14] },
  isra: { name: 'İsrâ Yıldızı', pages: [15, 123] },
};

const EFFECT_TEXT = {
  plus2: 'Sıradaki 2 kart çeker; üstüne +2 ile katlanabilir.',
  skip: 'Sıradaki oyuncu 1 tur bekler.',
  reverse: 'Oyun yönünü tersine çevirir.',
  wild: 'Renk değiştirme jokeri.',
  plus4: 'Renk değiştirir, 4 kart çektirir. Ceza alan soruyu doğru cevaplarsa ceza 1 karta düşer.',
  mekke: 'Üzerine gelen tüm +2/+4 cezalarını sıfırlar (genel af). Ceza yoksa renk jokeri olur.',
  hira: 'Bir Siyer sorusu gelir: doğruysa 1 kart çekip tekrar oynarsın, yanlışsa sıra geçer.',
  elemin: 'Seçtiğin rakibin elini kısa süre görürsün.',
  hilm: 'Tek kullanımlık kalkan: sana gelecek ilk cezayı etkisiz kılar. Bekleyen cezaya karşı da oynanabilir.',
  kervan: 'Seçtiğin oyuncuyla körlemesine birer kart takas edersin.',
  erkam: 'Çekme destesinin üstteki 3 kartına bakar, birini alırsın; kalanlar alta gider.',
  huzun: 'Sıradaki oyuncu hem 1 tur bekler hem 1 kart çeker.',
  isra: 'Elinde ortadaki kartın birebir aynısı varsa, sıranı beklemeden İsrâ ile birlikte oynarsın.',
};

function buildDeck({ bonus = true, copies = 1 } = {}) {
  const deck = [];
  let uid = 0;
  for (let c = 0; c < copies; c++) {
    for (const color of COLORS) {
      for (const [value, name, page] of NUMBERS[color]) {
        deck.push({ id: `c${uid++}`, kind: 'number', color, value, name, img: page, points: value });
      }
    }
    for (const [kind, def] of Object.entries(COLORED_ACTIONS)) {
      def.pages.forEach((page, i) => {
        deck.push({ id: `c${uid++}`, kind, color: COLORS[Math.floor(i / 2)], name: def.name, img: page, points: 20 });
      });
    }
    for (const [kind, def] of Object.entries(WILDS)) {
      for (const page of def.pages) deck.push({ id: `c${uid++}`, kind, color: null, wild: true, name: def.name, img: page, points: 50 });
    }
    if (bonus) {
      for (const [kind, def] of Object.entries(BONUS)) {
        for (const page of def.pages) deck.push({ id: `c${uid++}`, kind, color: null, bonus: true, name: def.name, img: page, points: 30 });
      }
    }
  }
  return deck;
}

module.exports = { COLORS, COLOR_TR, BELT_TR, EFFECT_TEXT, buildDeck };
