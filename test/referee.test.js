// Akıllı hakem testi: node test/referee.test.js
const { judge, hints, KB } = require('../referee');
const { buildDeck } = require('../cards');

const deck = buildDeck({ bonus: true });
const byName = (n) => deck.find((c) => c.name === n) || (() => { throw new Error('kart yok: ' + n); })();
const byKind = (k) => deck.find((c) => c.kind === k);
let fails = 0;
const ok = (cond, msg) => { if (!cond) { fails++; console.error('FAIL:', msg); } else console.log('ok -', msg); };
const J = (a, b, type, text) => judge(typeof a === 'string' ? byName(a) : a, typeof b === 'string' ? byName(b) : b, type, text);
const expect = (want, a, b, type, text) => {
  const v = J(a, b, type, text);
  ok(v.ok === want, `${want ? 'geçerli' : 'geçersiz'}: [${type}] ${text}  →  ${v.reason}${v.tip ? ' | ' + v.tip : ''}`);
};

// Her kartın bilgisi var
for (const c of deck) ok(KB[c.kind === 'number' ? c.name : 'k:' + c.kind], 'hakem biliyor: ' + c.name);

// Kronoloji
expect(true, 'Fil Vakası', 'Şam Yolculuğu', 'chrono', "Fil Vakası'ndan sonra Peygamberimiz 12 yaşında Şam'a gitti.");
expect(true, 'Şam Yolculuğu', 'Fil Vakası', 'chrono', "Şam yolculuğundan önce Fil Vakası yaşandı.");
expect(false, 'İkinci Akabe Biatı', 'Fil Vakası', 'chrono', 'İkinci Akabe Biatından sonra Fil Vakası oldu.');
expect(true, 'İkinci Akabe Biatı', 'Fil Vakası', 'chrono', 'Fil Vakası, İkinci Akabe Biatından çok önce oldu.');
expect(true, 'Hüzün Yılı', 'Tâif Yolculuğu', 'chrono', "Hüzün Yılı'nın ardından Peygamberimiz Taif'e gitti.");
expect(false, 'Boykot', 'Habeşistan Hicreti', 'chrono', "Boykot bittikten sonra Müslümanlar Habeşistan'a hicret etti.");
expect(true, 'Boykot', 'Habeşistan Hicreti', 'chrono', "Habeşistan'a hicretten sonra Mekkeliler boykot uyguladı.");
expect(false, 'Hira Mağarası', 'Ebu Talib', 'chrono', 'Ebu Talib ve Hira ikisi de güzel.');
expect(false, 'İlk Vahiy', 'Hz. Hatice ile Evlilik', 'chrono', 'Peygamberimiz 40 yaşında Hz. Hatice ile evlendi ve sonra vahiy geldi.');
expect(true, 'İlk Vahiy', 'Hz. Hatice ile Evlilik', 'chrono', 'Peygamberimiz 25 yaşında Hz. Hatice ile evlendi, 40 yaşında ilk vahiy geldi.');
expect(true, 'Fil Vakası', "Mekke'de Doğum", 'chrono', 'Fil Vakası ile aynı yıl Peygamberimiz doğdu.');
expect(false, 'Boykot', 'Hüzün Yılı', 'chrono', 'Hüzün Yılı 615 yılında oldu, boykottan önce.');

// Ortak kişi/mekân
expect(true, 'Hatice ile Ticaret', "Hz. Hatice'nin İmanı", 'common', 'İkisi de Hz. Hatice ile ilgili.');
expect(true, 'Ebu Talib', 'Şam Yolculuğu', 'common', "Peygamberimiz amcası Ebu Talib ile Şam'a gitti.");
expect(true, 'Hira Mağarası', 'Cebrâil', 'common', "Cebrail, Peygamberimize Hira'da geldi.");
expect(false, 'Fil Vakası', 'Addas', 'common', 'İkisi de Peygamberimizle ilgili.');
expect(false, 'Halime', 'Boykot', 'common', 'Halime ve boykot ikisi de Mekkede oldu.');
expect(false, 'Tâif Yolculuğu', 'Hz. Hatice ile Evlilik', 'common', "Hz. Hatice Taif'e de gitti.");
expect(true, 'Tâif Yolculuğu', 'Zeyd b. Hârise', 'common', "Zeyd, Peygamberimizle Taif'e gitti.");

// Sebep-sonuç
expect(true, 'Hüzün Yılı', 'Tâif Yolculuğu', 'cause', "Hüzün Yılı'ndan sonra destek bulmak için Taif'e gitti.");
expect(true, "Kâbe'nin Onarımı", 'Hakemlik', 'cause', 'Kabe onarılırken çıkan tartışma yüzünden Peygamberimiz hakem oldu.');
expect(true, 'El-Emin', 'Hatice ile Ticaret', 'cause', 'Peygamberimiz güvenilir olduğu için Hz. Hatice ona kervanını verdi.');
expect(false, 'Fil Vakası', 'Birinci Akabe Biatı', 'cause', 'Fil Vakası yüzünden Akabe biatı yapıldı.');
expect(false, 'Boykot', "Şi'b-i Ebî Tâlib", 'cause', "Boykot ve Şi'b-i Ebi Talib.");
expect(true, 'Boykot', "Şi'b-i Ebî Tâlib", 'cause', "Boykot yüzünden Haşimoğulları Ebu Talib'in vadisine sıkıştı.");

// Özel kartlar
expect(true, byKind('reverse'), 'İkinci Akabe Biatı', 'cause', 'Medineliler İkinci Akabe Biatında söz verdiği için hicret başladı.');
expect(true, byKind('wild'), "Kâbe'nin Onarımı", 'common', 'İkisi de Kabe ile ilgili.');
expect(true, byKind('plus2'), 'İlk Vahiy', 'chrono', 'Peygamberimiz Hirada tefekkür etti, ardından ilk vahiy geldi.');

// İpuçları her çift için üretiliyor
let pairs = 0, empty = 0;
for (const a of deck) for (const b of deck) if (b.color) { pairs++; if (!hints(a, b).length) empty++; }
ok(empty === 0, `${pairs} kart çiftinin hepsine ipucu var`);

// Hiçbir kart çifti ve cümle hakemi çökertmesin
const samples = ['Fil Vakası 571 yılında oldu, 12 yaşında Şam yolculuğu yapıldı.', 'İkisi de Hz. Hatice ile ilgili.', 'Bu yüzden hicret başladı.', '', 'Peygamberimiz 40 yaşındayken, sonra.'];
let crashes = 0;
for (const a of deck) for (const b of deck) if (b.color) for (const ty of ['chrono', 'cause', 'common']) for (const s of samples) {
  try { const v = judge(a, b, ty, s); if (typeof v.ok !== 'boolean' || !v.reason) crashes++; } catch (e) { crashes++; }
}
ok(crashes === 0, 'tüm kart çiftleri ve örnek cümlelerde hakem çökmedi');

// Öğrencilerin doğal cümleleri: doğrular kabul, açık yanlışlar ret.
const NATURAL = require('./referee-natural');
for (const [a, b, ty, s] of NATURAL) expect(true, a, b, ty, s);
for (const [a, b, ty, s] of NATURAL.wrong) expect(false, a, b, ty, s);

if (fails) { console.error(fails + ' HATA'); process.exit(1); }
console.log('TÜM HAKEM TESTLERİ GEÇTİ');
