// Kartlardan otomatik soru üretir: "hangisi önce oldu", "ne zaman oldu", "bu hangi kartın hikâyesi".
// Hazır soru bankasının yanında binlerce farklı soru çıkar; Kampüs UNO bunlarla beslenir.
const { INFO } = require('./cards');
const { KB } = require('./referee');

const shuffle = (a) => {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const pick = (a) => a[Math.floor(Math.random() * a.length)];

const NAMES = Object.keys(INFO);

// Birbirine çok benzeyen olaylar aynı soruda yanlış şık olmasın.
const GROUPS = [
  ['Akabe Biatları', 'Birinci Akabe Biatı', 'İkinci Akabe Biatı'],
  ['Boykot', "Şi'b-i Ebî Tâlib"],
  ['Habeşistan Hicreti', "Cafer'in Habeşistan'a Gidişi"],
  ['İlk Vahiy', 'Alak İlk Ayetler', 'Oku Emri', 'Cebrâil', 'Hira Mağarası'],
  ["Kâbe'nin Onarımı", 'Hakemlik', "Hacerü'l-Esved"],
  ['Hatice ile Ticaret', 'Hz. Hatice ile Evlilik', "Hz. Hatice'nin İmanı"],
  ['El-Emin', 'Güvenilirlik', 'Ticaret Ahlakı', 'Gençlik Yılları'],
  ['Abdullah', 'Âmine', 'Yetimlik', 'Abdülmuttalib', 'Ebu Talib'],
  ['Halime', 'Süt Kardeşleri'],
  ['Fil Vakası', "Mekke'de Doğum"],
  ['Tâif Yolculuğu', 'Addas', 'Hüzün Yılı'],
  ["Hz. Ali'nin İmanı", 'Hz. Ebû Bekir', 'Zeyd b. Hârise'],
];
const groupOf = (n) => GROUPS.findIndex((g) => g.includes(n));
const related = (a, b) => a === b || (groupOf(a) >= 0 && groupOf(a) === groupOf(b));

// Olayın yaklaşık yılı (sıralama ve şık seçimi için).
const yearOf = (n) => (KB[n] ? KB[n].years : null);
const exact = (n) => {
  const y = yearOf(n);
  return y && y[1] - y[0] <= 3;
};

// 4 olay seç: aralarında çakışma olmasın ki sıralama kesin olsun.
function chronoSet(k = 4) {
  for (let t = 0; t < 60; t++) {
    const out = [];
    for (const n of shuffle(NAMES.filter(exact))) {
      if (out.every((m) => !related(m, n) && (yearOf(m)[1] < yearOf(n)[0] || yearOf(n)[1] < yearOf(m)[0]))) out.push(n);
      if (out.length === k) return out.sort((a, b) => yearOf(a)[0] - yearOf(b)[0]);
    }
  }
  return null;
}
const whenText = (n) => `${n} (${INFO[n].when})`;

function chronoQ() {
  const s = chronoSet();
  if (!s) return null;
  const first = Math.random() < 0.6;
  const a = first ? s[0] : s[s.length - 1];
  return {
    q: first ? 'Bu olaylardan hangisi en önce yaşandı?' : 'Bu olaylardan hangisi en son yaşandı?',
    a,
    wrong: s.filter((x) => x !== a),
    exp: 'Sıralama: ' + s.map(whenText).join(' → ') + '.',
  };
}

function pairQ() {
  const s = chronoSet(2);
  if (!s) return null;
  const [x, y] = s;
  return {
    q: `Hangisi önce yaşandı: “${x}” ya da “${y}”?`,
    a: `Önce ${x}, sonra ${y}`,
    wrong: [`Önce ${y}, sonra ${x}`, 'İkisi aynı gün yaşandı', 'İkisi de Hicret’ten sonra yaşandı'],
    exp: `${whenText(x)} → ${whenText(y)}.`,
  };
}

// "Ne zaman oldu?" — yıl ya da Peygamberimizin yaşı. Şıklar birbirinden en az 3 yıl uzak.
const isAge = (w) => /yaş/.test(w);
const hasNum = (w) => /\d/.test(w);
function whenQ() {
  const pool = NAMES.filter((n) => hasNum(INFO[n].when) && yearOf(n));
  const a = pick(pool);
  const w = INFO[a].when;
  const others = shuffle(pool.filter((n) => isAge(INFO[n].when) === isAge(w) && INFO[n].when !== w));
  const wrong = [];
  const used = [yearOf(a)[0]];
  for (const n of others) {
    const y = yearOf(n)[0];
    if (wrong.includes(INFO[n].when) || used.some((u) => Math.abs(u - y) < 3)) continue;
    wrong.push(INFO[n].when);
    used.push(y);
    if (wrong.length === 3) break;
  }
  if (wrong.length < 3) return null;
  return {
    q: isAge(w) ? `“${a}” kartındaki olay yaşanırken Peygamberimiz kaç yaşındaydı?` : `“${a}” kartındaki olay ne zaman yaşandı?`,
    a: w,
    wrong,
    exp: INFO[a].text,
  };
}

// Hikâyeden kartı bul: kartın adı metinde geçiyorsa gizlenir.
const norm = (s) => s.toLocaleLowerCase('tr').replace(/[’'`]/g, '');
function maskName(text, name) {
  const stems = name
    .split(/[\s.-]+/)
    .map(norm)
    .filter((w) => w.length >= 4 && !['ilk', 'ile'].includes(w))
    .map((w) => w.slice(0, 5));
  return text
    .split(/(\s+)/)
    .map((tok) => (stems.some((s) => norm(tok).replace(/^[“"(]/, '').startsWith(s)) ? '…' : tok))
    .join('');
}
function storyQ() {
  const a = pick(NAMES);
  // Cümlelere böl; "Mus‘ab b. Umeyr", "Hz. Ali" gibi kısaltmalarda bölme.
  const sentences = INFO[a].text.split(/(?<=[.!?])\s+/).reduce((acc, s) => {
    if (acc.length && /(\sb\.|Hz\.)$/.test(acc[acc.length - 1])) acc[acc.length - 1] += ' ' + s;
    else acc.push(s);
    return acc;
  }, []);
  const text = maskName(sentences.slice(0, 2).join(' '), a);
  const wrong = shuffle(NAMES.filter((n) => !related(n, a))).slice(0, 3);
  return { q: `Bu hangi kartın hikâyesi? “${text}”`, a, wrong, exp: INFO[a].text };
}

const MAKERS = [chronoQ, chronoQ, pairQ, whenQ, whenQ, storyQ, storyQ];
function make() {
  for (let i = 0; i < 6; i++) {
    const q = pick(MAKERS)();
    if (q && q.wrong.length >= 3 && !q.wrong.includes(q.a)) return q;
  }
  return null;
}

module.exports = { make, chronoQ, pairQ, whenQ, storyQ };
