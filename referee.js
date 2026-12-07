// Akıllı hakem: Siyer Köprüsü cümlelerini internetsiz değerlendirir.
// Her kartın yılını, ilgili kişi/yer/temalarını ve bilinen sebep-sonuç bağlarını bilir.
// Karar açıklamalıdır: neden geçerli ya da geçersiz olduğunu ve doğru bilgiyi söyler.
// Şüphede köprü geçer (şüpheden sanık yararlanır); yalnızca açık hatalarda geçersiz sayar.
const { infoFor } = require('./cards');

const TR = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' };
const norm = (s) =>
  ' ' +
  String(s || '')
    .toLocaleLowerCase('tr')
    .replace(/[çğıöşüâîû]/g, (c) => TR[c])
    .replace(/['’‘`´]/g, '')
    .replace(/[,.;:!?]+/g, ' , ') // cümle parçalarını ayırt etmek için virgül kalır
    .replace(/[^a-z0-9,]+/g, ' ')
    .trim() +
  ' ';

// Kısa adlar ("ali", "şam") başka kelimelerin içinde geçmesin diye yalnızca bu eklerle kabul edilir.
const SUFFIX = '(?:|nin|nun|in|un|ye|ya|yi|yu|e|a|i|u|de|da|te|ta|den|dan|ten|tan|le|la|yle|yla|ile|ler|lar|si|su|ni|nu|yi|ma|mak|yor|di|du)';
function compile(alias) {
  const exact = alias.endsWith('=');
  const a = norm(exact ? alias.slice(0, -1) : alias).trim();
  return exact ? new RegExp(' ' + a.replace(/ /g, ' ') + SUFFIX + ' ', 'g') : new RegExp(' ' + a.replace(/ /g, ' '), 'g');
}
// Bir harf eksik/fazla/yanlış yazılmış kelimeleri de tanı (5 harf ve üstü kelimelerde).
function lev1(a, b) {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0, diff = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) (i++, j++);
    else {
      if (++diff > 1) return false;
      if (a.length > b.length) i++;
      else if (b.length > a.length) j++;
      else (i++, j++);
    }
  }
  return diff + (a.length - i) + (b.length - j) <= 1;
}
// alias: normalize edilmiş takma ad ("ebu talib", "emin=" gibi). Kelime başlarını yaklaşık karşılaştırır.
function fuzzyPositions(t, alias) {
  const exact = alias.endsWith('=');
  const words = norm(exact ? alias.slice(0, -1) : alias).trim().split(' ');
  if (words.some((w) => w.length < 5) && words.length === 1) return [];
  const toks = [];
  const re = / ([a-z0-9]+)/g;
  let m;
  while ((m = re.exec(t))) toks.push([m.index, m[1]]);
  const out = [];
  for (let k = 0; k + words.length <= toks.length; k++) {
    let okAll = true;
    for (let w = 0; w < words.length && okAll; w++) {
      const want = words[w], tok = toks[k + w][1];
      if (want.length < 5) okAll = tok.startsWith(want) && (!exact || tok.length <= want.length + 4);
      else okAll = lev1(tok.slice(0, want.length), want) || lev1(tok.slice(0, want.length + 1), want) || lev1(tok.slice(0, want.length - 1), want);
    }
    if (okAll) out.push(toks[k][0]);
  }
  return out;
}
function positions(t, regs) {
  const out = [];
  for (const r of regs) {
    r.lastIndex = 0;
    let m;
    while ((m = r.exec(t))) {
      out.push(m.index);
      r.lastIndex = m.index + 1;
    }
  }
  return out;
}

// Kişiler, yerler ve temalar. Etiket, kartların ortak noktasını öğrenciye söylerken kullanılır.
const TAGS = {
  abdullah: ['babası Abdullah', 'abdullah|babas'],
  amine: ['annesi Âmine', 'amine|annes|anne='],
  halime: ['süt annesi Halime', 'halime|sut anne|sutanne'],
  seyma: ['süt kardeşleri', 'seyma|sut kardes'],
  col: ['çöl hayatı', 'col|bedevi|sadogul|sad ogul'],
  abdulmuttalib: ['dedesi Abdülmuttalib', 'abdulmuttalib|dedes'],
  ebutalib: ['amcası Ebu Talib', 'ebu talib|ebutalib|amcas'],
  bahira: ['Rahip Bahîra', 'bahira|rahip'],
  hatice: ['Hz. Hatice', 'hatice'],
  meysere: ['Meysere', 'meysere'],
  ali: ['Hz. Ali', 'ali='],
  ebubekir: ['Hz. Ebû Bekir', 'ebu bekir|ebubekir|siddik'],
  zeyd: ['Zeyd b. Hârise', 'zeyd'],
  cebrail: ['Cebrâil', 'cebrail|cibril|melek'],
  varaka: ['Varaka b. Nevfel', 'varaka'],
  erkam: ['Erkam', 'erkam|darulerkam'],
  omer: ['Hz. Ömer', 'omer='],
  osman: ['Hz. Osman', 'osman='],
  cafer: ['Cafer b. Ebû Tâlib', 'cafer'],
  necasi: ['Necâşî', 'necasi|kral|hukumdar'],
  addas: ['Addas', 'addas|uzum'],
  musab: ['Mus‘ab b. Umeyr', 'musab|mus ab'],
  ebrehe: ['Ebrehe', 'ebrehe|fil=|filler|ebabil'],
  kureys: ['Kureyş ve Mekkeli müşrikler', 'kureys|musrik|mekkeli'],
  hasim: ['Hâşimoğulları', 'hasim'],
  kabe: ['Kâbe', 'kabe|tavaf'],
  hacer: ['Hacerülesved', 'hacerulesved|hacer ul esved|hacer=|siyah tas|kara tas'],
  mekke: ['Mekke', 'mekke'],
  sam: ['Şam', 'sam=|busra'],
  medine: ['Medine', 'medine|yesrib|ensar'],
  taif: ['Tâif', 'taif'],
  habesistan: ['Habeşistan', 'habes'],
  hira: ['Hira Mağarası', 'hira|nur dag|magara'],
  safa: ['Safa tepesi', 'safa='],
  akabe: ['Akabe', 'akabe|mina='],
  sib: ['Ebu Talib vadisi', 'sib=|vadi'],
  ebva: ['Ebvâ', 'ebva'],
  sevr: ['Sevr Mağarası', 'sevr'],
  kudus: ['Kudüs', 'kudus|aksa'],
  zemzem: ['Zemzem', 'zemzem'],
  sel: ['sel ve depremler', 'sel=|su baskin|deprem'],
  ticaret: ['ticaret', 'ticaret|tuccar|kervan|alisveris|alim satim'],
  guven: ['güvenilirlik', 'guven|emin=|emanet|durust|dogru soz|sozunde|vefa|yalan'],
  adalet: ['adalet ve haksızlığa karşı durmak', 'adalet|adil|haksiz|zulum|zulm|mazlum|hakki koru'],
  hakem: ['hakemlik', 'hakem|anlasmazl|kavga|tartism|uzlas|hirka|ortu'],
  vahiy: ['vahiy', 'vahiy|vahy|ayet|kuran|sure=|risalet|peygamberlik gorev'],
  oku: ['“Oku!” emri', 'oku=|okuma|ilim|kalem'],
  iman: ['iman', 'iman|musluman|inan'],
  davet: ['İslam’a davet', 'davet|cagir|teblig|anlatt'],
  eziyet: ['baskı ve eziyet', 'eziyet|baski|iskence|zulum|zorluk|tas att|taslad'],
  sabir: ['sabır', 'sabir|sabr|sabret|dayan'],
  hicret: ['hicret', 'hicret|goc'],
  aile: ['aile', 'aile|evlil|evlen|cocuk|kizi|kizlari|ogul|anne baba|annesi ve baba|esi='],
  yetim: ['yetimlik', 'yetim|oksuz'],
  vefat: ['vefat', 'vefat|kaybet|olum|olunce|oldu'],
  tefekkur: ['tefekkür', 'tefekkur|dusun|inziva'],
  biat: ['söz verme (biat)', 'biat|soz ver|yemin|antlasma|sozlesme'],
  huzun: ['hüzün', 'huzun|uzul|keder'],
  dua: ['dua', 'dua='],
  af: ['affetmek', 'af=|affet|bagisla'],
  cocukluk: ['çocukluk', 'cocuk|kucuk|bebek|dogum|dogdu'],
  genclik: ['gençlik', 'genc'],
  koruma: ['koruma (himaye)', 'koru|himaye|sahip cik'],
  boykot: ['boykot', 'boykot|ambargo|abluka|aclik'],
  namaz: ['namaz', 'namaz'],
  put: ['putlar', 'put='],
};
const TAG_RE = Object.fromEntries(Object.entries(TAGS).map(([k, [, a]]) => [k, a.split('|').map(compile)]));
const TAG_RAW = Object.fromEntries(Object.entries(TAGS).map(([k, [, a]]) => [k, a.split('|')]));
// "Mekke" neredeyse her kartta var: ortak nokta olarak geçerli ama sebep-sonuç kanıtı sayılmaz.
const WEAK = new Set(['mekke', 'kureys', 'vefat', 'cocukluk', 'aile', 'iman', 'davet', 'eziyet', 'sabir', 'guven']);

// Kartlar: [yıl aralığı], kendi adları/takma adları, etiketleri.
const KB = {};
const E = (key, years, aliases, tags) => (KB[key] = { key, years, aliases: aliases.split('|').map(compile), raw: aliases.split('|'), tags: tags.split(' ') });
E('Fil Vakası', [571, 571], 'fil vakas|fil yil|fil olay|filler|fil=|ebabil|ebrehe', 'ebrehe kabe mekke cocukluk');
E('Abdullah', [570, 571], 'abdullah|babas|baba=', 'abdullah yetim vefat medine aile abdulmuttalib');
E('Âmine', [571, 577], 'amine|annes|anne=', 'amine yetim vefat ebva medine aile cocukluk');
E('Halime', [571, 575], 'halime|sut anne', 'halime seyma col cocukluk');
E('Süt Kardeşleri', [571, 575], 'sut kardes|seyma', 'halime seyma col cocukluk aile');
E('Abdülmuttalib', [577, 579], 'abdulmuttalib|dedes', 'abdulmuttalib yetim kabe mekke zemzem aile vefat koruma');
E("Mekke'de Doğum", [571, 571], 'dogum|dogdu|dunyaya gel', 'cocukluk mekke amine abdulmuttalib ebrehe');
E('Yetimlik', [571, 579], 'yetim|oksuz', 'yetim abdullah amine abdulmuttalib ebutalib vefat cocukluk koruma');
E('Ebu Talib', [579, 620], 'ebu talib|ebutalib|amcas', 'ebutalib sam ali hasim mekke koruma aile ticaret');
E('Şam Yolculuğu', [583, 583], 'sam yolcu|sam=|busra', 'sam ebutalib bahira ticaret cocukluk');
E('El-Emin', [586, 610], 'el emin|elemin|emin=|muhammedulemin', 'guven ticaret mekke hakem genclik');
E("Hılfü'l-Fudûl", [585, 591], 'hilfulfudul|hilful|fudul|erdemliler|cudan|iyilik birlig|yemenli', 'adalet guven biat mekke genclik hasim kureys');
E("Hacerü'l-Esved", [605, 605], 'hacerulesved|hacer=|hacer ul esved|siyah tas|kara tas|tas=', 'hacer kabe hakem mekke kureys');
E('Hatice ile Ticaret', [595, 595], 'ticaret|kervan', 'hatice ticaret sam meysere guven');
E('Hz. Hatice ile Evlilik', [595, 595], 'evlil|evlen', 'hatice aile meysere guven');
E("Kâbe'nin Onarımı", [605, 605], 'onarim|onar|tamir|yeniden yap|insa', 'kabe hacer mekke hakem kureys sel');
E('Hakemlik', [605, 605], 'hakem|hirka|ortu', 'hakem kabe hacer adalet guven mekke kureys');
E('Ticaret Ahlakı', [586, 610], 'ahlak|hile|aldat|olcu|tarti', 'ticaret guven adalet');
E('Güvenilirlik', [586, 632], 'guvenilir|guven', 'guven adalet safa mekke davet');
E('Gençlik Yılları', [586, 596], 'genclik|genc|coban', 'genclik ticaret guven ebutalib');
E('Hira Mağarası', [605, 610], 'hira|magara|nur dag', 'hira tefekkur vahiy mekke cebrail');
E('Alak İlk Ayetler', [610, 610], 'alak|ilk ayet|ayet', 'vahiy hira cebrail oku');
E("Hz. Hatice'nin İmanı", [610, 610], 'hatice|ilk iman', 'hatice iman vahiy varaka aile');
E("Erkam'ın Evi", [613, 616], 'erkam|darulerkam|gizli', 'erkam iman eziyet safa omer mekke davet');
E('Cebrâil', [610, 632], 'cebrail|cibril|melek', 'cebrail vahiy hira oku');
E('İlk Vahiy', [610, 610], 'ilk vahiy|vahiy|vahy|kadir gece|peygamber ol|peygamberlik|nubuvvet|ilk ayet|kuran in|ayetler gel', 'vahiy hira cebrail oku');
E('Oku Emri', [610, 610], 'oku=|okuma|oku emri', 'oku vahiy cebrail hira');
E("Hz. Ali'nin İmanı", [610, 610], 'ali=', 'ali iman ebutalib aile cocukluk');
E('Hz. Ebû Bekir', [610, 610], 'ebu bekir|ebubekir|siddik', 'ebubekir iman davet osman hicret');
E('Zeyd b. Hârise', [610, 610], 'zeyd', 'zeyd iman hatice aile taif');
E('Boykot', [616, 619], 'boykot|ambargo|abluka|aclik', 'boykot eziyet kureys hasim sib ebutalib sabir mekke');
E('Habeşistan Hicreti', [615, 615], 'habes', 'habesistan hicret eziyet necasi osman cafer');
E('Hüzün Yılı', [620, 620], 'huzun', 'huzun hatice ebutalib vefat sabir');
E('Tâif Yolculuğu', [620, 620], 'taif', 'taif zeyd eziyet davet sabir addas dua');
E('Akabe Biatları', [621, 622], 'akabe|biat', 'akabe biat medine hicret musab davet');
E("Şi'b-i Ebî Tâlib", [616, 619], 'sib=|vadi', 'sib boykot ebutalib hasim eziyet sabir');
E("Cafer'in Habeşistan'a Gidişi", [616, 616], 'cafer|necasi', 'cafer habesistan necasi hicret ali ebutalib');
E('Addas', [620, 620], 'addas|uzum', 'addas taif iman');
E('Birinci Akabe Biatı', [621, 621], 'birinci akabe|ilk akabe|i akabe|on iki|12 kisi', 'akabe biat medine musab');
E('İkinci Akabe Biatı', [622, 622], 'ikinci akabe|ii akabe|yetmis|75', 'akabe biat medine hicret');
// Özel kartlar (renkli eylem, joker, bonus)
E('k:plus2', [605, 610], 'tefekkur|dusun', 'tefekkur hira vahiy');
E('k:skip', [586, 610], 'vefa|uc gun|3 gun|bekle', 'guven ticaret');
E('k:reverse', [622, 622], 'hicret|goc|sevr|hicret yolu', 'hicret medine sevr ebubekir ali');
E('k:wild', [605, 605], 'hakem|hirka|kabe hakem', 'hakem kabe hacer adalet guven mekke');
E('k:plus4', [585, 591], 'hilfulfudul|hilful|fudul|erdemliler', 'adalet biat mekke genclik kureys');
E('k:mekke', [630, 630], 'fetih|feth|fethet', 'mekke kabe af put');
E('k:hira', [605, 610], 'hira|tefekkur', 'hira tefekkur vahiy');
E('k:elemin', [586, 610], 'el emin|emin=|muhur', 'guven ticaret');
E('k:hilm', [586, 632], 'hilm|yumusak|ofke', 'sabir taif dua af');
E('k:kervan', [583, 595], 'kervan|takas', 'ticaret sam hatice');
E('k:erkam', [613, 616], 'erkam|darulerkam|gizli', 'erkam iman eziyet safa omer mekke davet');
E('k:huzun', [620, 620], 'huzun', 'huzun hatice ebutalib vefat sabir');
E('k:isra', [620, 621], 'isra|mirac|kudus|aksa', 'kudus namaz huzun');

// Özel kartın anlattığı olay, sayı kartlarındaki olayla aynıysa sebep-sonuç bakarken o kart sayılır.
const CANON = {
  'k:plus4': "Hılfü'l-Fudûl", 'k:erkam': "Erkam'ın Evi", 'k:huzun': 'Hüzün Yılı', 'k:wild': 'Hakemlik',
  'k:hira': 'Hira Mağarası', 'k:plus2': 'Hira Mağarası', 'k:elemin': 'El-Emin', 'k:skip': 'Güvenilirlik', 'k:kervan': 'Hatice ile Ticaret',
};
const canon = (k) => CANON[k] || k;

// Bilinen sebep-sonuç bağları (ders kitabı ve Siyer kaynaklarına göre). Yön önemli değil.
const CAUSES = [
  ['Abdullah', 'Yetimlik', 'Babası Abdullah, Peygamberimiz doğmadan vefat ettiği için yetim büyüdü.'],
  ['Âmine', 'Yetimlik', 'Annesi Âmine 6 yaşındayken vefat edince öksüz kaldı.'],
  ['Âmine', 'Abdülmuttalib', 'Annesi vefat edince dedesi Abdülmuttalib onu yanına aldı.'],
  ['Yetimlik', 'Abdülmuttalib', 'Yetim kaldığı için dedesi Abdülmuttalib onu himayesine aldı.'],
  ['Abdülmuttalib', 'Ebu Talib', 'Dedesi vefat edince amcası Ebu Talib onu yanına aldı.'],
  ['Yetimlik', 'Ebu Talib', 'Annesini ve dedesini kaybedince amcası Ebu Talib onu yanına aldı.'],
  ["Mekke'de Doğum", 'Halime', 'Mekkeliler yeni doğan çocuklarını çöldeki süt annelere verirdi; o da Halime’ye verildi.'],
  ['Halime', 'Süt Kardeşleri', 'Halime onu emzirdiği için Halime’nin çocukları süt kardeşi oldu.'],
  ['Ebu Talib', 'Şam Yolculuğu', 'Amcası Ebu Talib ticaret için Şam’a giderken onu da yanına aldı.'],
  ['Gençlik Yılları', 'El-Emin', 'Gençliğindeki dürüstlüğü ona El-Emin adını kazandırdı.'],
  ['Güvenilirlik', 'El-Emin', 'Herkes ona güvendiği için “El-Emin” dendi.'],
  ['Ticaret Ahlakı', 'El-Emin', 'Ticarette hile yapmadığı için “El-Emin” diye tanındı.'],
  ['El-Emin', 'Hatice ile Ticaret', 'Güvenilirliğini duyan Hz. Hatice ticaret kervanını ona emanet etti.'],
  ['Güvenilirlik', 'Hatice ile Ticaret', 'Güvenilirliğini duyan Hz. Hatice ticaret kervanını ona emanet etti.'],
  ['Ticaret Ahlakı', 'Hatice ile Ticaret', 'Ticaretteki dürüstlüğü yüzünden Hz. Hatice onunla iş yapmak istedi.'],
  ['Hatice ile Ticaret', 'Hz. Hatice ile Evlilik', 'Meysere’nin anlattıklarından etkilenen Hz. Hatice evlilik teklif etti.'],
  ['Ticaret Ahlakı', 'Hz. Hatice ile Evlilik', 'Ahlakının güzelliği Hz. Hatice’yi etkiledi ve evlilik teklif etti.'],
  ["Kâbe'nin Onarımı", "Hacerü'l-Esved", 'Kâbe onarılırken Hacerülesved’i yerine koyma sırası gelince tartışma çıktı.'],
  ["Hacerü'l-Esved", 'Hakemlik', 'Taşı kimin koyacağı tartışması Peygamberimizin hakemliğine yol açtı.'],
  ["Kâbe'nin Onarımı", 'Hakemlik', 'Onarım sırasında çıkan tartışmayı Peygamberimiz hakem olarak çözdü.'],
  ['El-Emin', 'Hakemlik', 'Güvenilir olduğu için hakemliğine herkes razı oldu.'],
  ['Güvenilirlik', 'Hakemlik', 'Güvenilir olduğu için hakemliğine herkes razı oldu.'],
  ['Hira Mağarası', 'İlk Vahiy', 'Hira’da tefekkür ederken ilk vahiy geldi.'],
  ['Hira Mağarası', 'Alak İlk Ayetler', 'Hira’da tefekkür ederken Alak Sûresi’nin ilk ayetleri indi.'],
  ['Hira Mağarası', 'Oku Emri', '“Oku!” emri Hira Mağarası’nda geldi.'],
  ['Hira Mağarası', 'Cebrâil', 'Cebrâil, Peygamberimize Hira Mağarası’nda göründü.'],
  ['Cebrâil', 'İlk Vahiy', 'İlk vahyi Cebrâil getirdi.'],
  ['Cebrâil', 'Alak İlk Ayetler', 'Alak Sûresi’nin ilk ayetlerini Cebrâil okudu.'],
  ['Cebrâil', 'Oku Emri', '“Oku!” emrini Cebrâil getirdi.'],
  ['İlk Vahiy', "Hz. Hatice'nin İmanı", 'Peygamberimiz ilk vahyi önce eşine anlattı, o da hemen inandı.'],
  ['Alak İlk Ayetler', "Hz. Hatice'nin İmanı", 'Peygamberimiz ilk ayetleri önce eşine anlattı, o da hemen inandı.'],
  ['Oku Emri', "Hz. Hatice'nin İmanı", 'Peygamberimiz yaşadığını önce eşine anlattı, o da hemen inandı.'],
  ['Hz. Hatice ile Evlilik', "Hz. Hatice'nin İmanı", 'Eşi olduğu için vahyi ilk ona anlattı ve o ilk iman eden oldu.'],
  ['İlk Vahiy', "Hz. Ali'nin İmanı", 'Vahiy gelince önce ailesini davet etti; Hz. Ali çocuklardan ilk iman eden oldu.'],
  ['İlk Vahiy', 'Hz. Ebû Bekir', 'Vahiy gelince yakın arkadaşlarını davet etti; Hz. Ebû Bekir hemen inandı.'],
  ['İlk Vahiy', 'Zeyd b. Hârise', 'Vahiy gelince ailesini davet etti; evlatlığı Zeyd de iman etti.'],
  ['Hz. Hatice ile Evlilik', 'Zeyd b. Hârise', 'Zeyd, Hz. Hatice’nin hediyesi olarak Peygamberimizin yanına geldi.'],
  ['Ebu Talib', "Hz. Ali'nin İmanı", 'Hz. Ali, Ebu Talib’in oğluydu ve Peygamberimizin evinde büyüdüğü için erkenden iman etti.'],
  ["Erkam'ın Evi", 'Habeşistan Hicreti', 'Müşriklerin baskısı artınca Müslümanlar Erkam’ın evinde gizlendi, bir kısmı da Habeşistan’a göç etti.'],
  ['Habeşistan Hicreti', "Cafer'in Habeşistan'a Gidişi", 'İlk hicretten bir yıl sonra daha kalabalık bir grup Cafer’in liderliğinde gitti.'],
  ['Boykot', "Şi'b-i Ebî Tâlib", 'Boykot yüzünden Hâşimoğulları Ebu Talib’in vadisinde yaşamak zorunda kaldı.'],
  ['Boykot', 'Hüzün Yılı', 'Boykot yıllarının zorluklarından kısa süre sonra Ebu Talib ve Hz. Hatice vefat etti.'],
  ["Şi'b-i Ebî Tâlib", 'Hüzün Yılı', 'Vadideki zor yıllardan kısa süre sonra Ebu Talib ve Hz. Hatice vefat etti.'],
  ['Ebu Talib', 'Hüzün Yılı', 'Amcası Ebu Talib’in vefatı bu yıla Hüzün Yılı denmesinin sebeplerindendir.'],
  ["Hz. Hatice'nin İmanı", 'Hüzün Yılı', 'En büyük destekçisi Hz. Hatice’nin vefatı onu çok üzdü.'],
  ['Hz. Hatice ile Evlilik', 'Hüzün Yılı', 'Eşi Hz. Hatice’nin vefatı onu çok üzdü; o yıla Hüzün Yılı dendi.'],
  ['Hüzün Yılı', 'Tâif Yolculuğu', 'Hüzün Yılı’nın ardından destek bulmak için Tâif’e gitti.'],
  ['Ebu Talib', 'Tâif Yolculuğu', 'Koruyucusu Ebu Talib vefat edince destek bulmak için Tâif’e gitti.'],
  ['Tâif Yolculuğu', 'Addas', 'Tâif’ten dönerken dinlendiği bağda Addas ile tanıştı.'],
  ['Hüzün Yılı', 'k:isra', 'İsrâ ve Mi‘rac, Hüzün Yılı’nın acısından sonra bir teselli oldu.'],
  ['Tâif Yolculuğu', 'k:isra', 'İsrâ ve Mi‘rac, Tâif’teki zor günlerden sonra bir teselli oldu.'],
  ['Tâif Yolculuğu', 'Akabe Biatları', 'Tâif’te destek bulamayınca hacca gelen Medinelilere İslam’ı anlattı.'],
  ['Tâif Yolculuğu', 'Birinci Akabe Biatı', 'Tâif’te destek bulamayınca hacca gelen Medinelilere İslam’ı anlattı.'],
  ['Birinci Akabe Biatı', 'İkinci Akabe Biatı', 'Mus‘ab’ın Medine’de İslam’ı anlatması sayesinde ertesi yıl daha kalabalık bir grup geldi.'],
  ['Akabe Biatları', 'k:reverse', 'Medineliler onu koruma sözü verince hicret kararı alındı.'],
  ['İkinci Akabe Biatı', 'k:reverse', 'Medineliler onu koruma sözü verince hicret kararı alındı.'],
  ['k:reverse', 'k:mekke', 'Hicretten sonra güçlenen Müslümanlar 630’da Mekke’yi fethetti.'],
  ['Hz. Ebû Bekir', 'k:reverse', 'Hz. Ebû Bekir hicret yolculuğunda Peygamberimizin yol arkadaşıydı.'],
  ['Boykot', 'k:hilm', 'Boykot yıllarında Müslümanlar büyük bir sabır gösterdi.'],
  ['Tâif Yolculuğu', 'k:hilm', 'Tâif’te taşlandığında bile beddua etmedi; bu hilmdir.'],
  ['Hatice ile Ticaret', 'Şam Yolculuğu', 'Hz. Hatice’nin kervanıyla ticaret için Şam’a gitti.'],
].filter(([, , w]) => w);

const CAUSE_RE = / [a-z]{2,}(?:ince|inca|unca|unce|yince|yinca|yunca|yunce|ken|erek|arak|dikten|diktan|dukten|duktan|tikten|tiktan|tukten|tuktan|digi|digin|dugu|tigi|tugu|nca) /;
const CAUSE_WORDS = ['icin', 'yuzunden', 'sebep', 'neden ol', 'dolayi', 'uzerine', 'yol ac', 'sayesinde', 'bu yuzden', 'sonucu', 'etkile', 'oldugundan', 'diye', 'cunku', 'oldu ve', 'bu nedenle', 'bunun icin', 'nedeni', 'nedeniyle', 'sebebiyle', 'etkiledi', 'etkisiyle', 'sonucunda', 'sonra', 'zaman', 'getirdi', 'gonderdi', 'aldi', 'verdi'];
const AFTER = /^(sonra|sonrasinda|ardindan|akabinde|takiben|devaminda)/;
const BEFORE = /^(once|oncesinde|evvel)/;

const keyOf = (card) => (!card ? null : card.kind === 'number' ? card.name : 'k:' + card.kind);
const whenOf = (card) => (infoFor(card) || {}).when || '';
const label = (k) => TAGS[k][0];
const yearsText = (e, card) => whenOf(card) || (e.years[0] === e.years[1] ? String(e.years[0]) : `${e.years[0]}-${e.years[1]}`);

function hitsOf(t, e, exclude = new Set()) {
  const regs = [...e.aliases];
  for (const tg of e.tags) if (!exclude.has(tg)) regs.push(...TAG_RE[tg]);
  const hits = positions(t, regs);
  if (hits.length) return hits;
  // Yazım hatası payı: "hirada", "hatçe", "ebu talip", "habeşe" gibi.
  const raws = [...e.raw];
  for (const tg of e.tags) if (!exclude.has(tg)) raws.push(...TAG_RAW[tg]);
  return [...new Set(raws.flatMap((a) => fuzzyPositions(t, a)))];
}
const tagsIn = (t) => new Set(Object.keys(TAG_RE).filter((k) => positions(t, TAG_RE[k]).length));

// İki kart için öğrenciye yol gösteren bilgiler (cümle yazmaz, malzeme verir).
function hints(top, card) {
  const A = KB[keyOf(top)], B = KB[keyOf(card)];
  if (!A || !B) return [];
  const out = [];
  const [first, second] = A.years[0] <= B.years[0] ? [[A, top], [B, card]] : [[B, card], [A, top]];
  if (A.years[1] < B.years[0] || B.years[1] < A.years[0])
    out.push(`Kronoloji: önce ${first[1].name} (${yearsText(...first)}), sonra ${second[1].name} (${yearsText(...second)}).`);
  else out.push(`Kronoloji: ${top.name} (${yearsText(A, top)}) ve ${card.name} (${yearsText(B, card)}) aynı döneme denk geliyor.`);
  const shared = A.tags.filter((x) => B.tags.includes(x));
  if (canon(A.key) === canon(B.key)) out.push('Ortak nokta: ikisi de aynı olayı anlatıyor.');
  else if (shared.length) out.push(`Ortak nokta: ${shared.map(label).join(', ')}.`);
  else out.push('Ortak kişi ya da yer yok; kronoloji köprüsü daha kolay.');
  const c = CAUSES.find(([x, y]) => (x === canon(A.key) && y === canon(B.key)) || (y === canon(A.key) && x === canon(B.key)));
  if (c) out.push(`Sebep-sonuç: ${c[2]}`);
  return out;
}

/**
 * top: Açık Yol'daki kart, card: köprüyle oynanan kart, type: chrono | cause | common, text: öğrencinin cümlesi.
 * Dönüş: { ok, sure, reason, tip }
 */
function judge(top, card, type, text) {
  const A = KB[keyOf(top)], B = KB[keyOf(card)];
  const pass = (reason, sure = true) => ({ ok: true, sure, reason, tip: '' });
  const fail = (reason) => ({ ok: false, sure: true, reason, tip: hints(top, card)[type === 'chrono' ? 0 : type === 'cause' ? 2 : 1] || hints(top, card)[0] || '' });
  if (!A || !B) return pass('Bu kartlar hakkında bilgim yok, köprü kabul.', false);
  const t = norm(text);
  const nameA = top.name, nameB = card.name;

  // 1) Cümle iki kartla da ilgili mi?
  const hA = hitsOf(t, A), hB = hitsOf(t, B);
  if (!hA.length && !hB.length) {
    if (/ (peygamber|muhammed|resul|efendimiz)/.test(t)) return fail(`Her kart Peygamberimizle ilgili; bu yetmez. ${nameA} ve ${nameB} olaylarını cümlede anmalısın.`);
    return fail(`Cümlede ${nameA} ve ${nameB} ile ilgili bir şey geçmiyor.`);
  }
  if (!hA.length) return fail(`Cümlede Açık Yol’daki ${nameA} ile ilgili bir şey geçmiyor.`);
  if (!hB.length) return fail(`Cümlede oynadığın ${nameB} ile ilgili bir şey geçmiyor.`);

  // 2) Yazılan yıl ve yaşlar doğru mu?
  const own = (e, other) => hitsOf(t, e, new Set(other.tags)).concat(positions(t, e.aliases));
  const uA = own(A, B), uB = own(B, A);
  // Sayı, aynı cümle parçasındaki (virgüle kadar) en yakın olaya aittir.
  const clause = (p) => (t.slice(0, p + 1).match(/ ,/g) || []).length;
  const nearest = (p) => {
    const cands = [...uA.map((x) => [x, A, top]), ...uB.map((x) => [x, B, card])];
    if (!cands.length) return null;
    const same = cands.filter(([x]) => clause(x) === clause(p));
    const pool = same.length ? same : cands;
    pool.sort((x, y) => Math.abs(x[0] - p) - Math.abs(y[0] - p));
    return [pool[0][1], pool[0][2]];
  };
  const numRe = / (\d{1,3})(?: (?:yil|yasinda|yasindayken|yasindaydi|yas))?/g;
  let m;
  while ((m = numRe.exec(t))) {
    const n = Number(m[1]);
    const isAge = / yas/.test(m[0]);
    const isYear = n >= 560 && n <= 640;
    if (!isAge && !isYear) continue;
    const who = nearest(m.index);
    if (!who) continue;
    const [e, c] = who;
    const y = isAge ? 571 + n : n;
    const tol = isAge ? 2 : 0;
    if (y < e.years[0] - tol || y > e.years[1] + tol) {
      const w = yearsText(e, c);
      return fail(`Bilgi hatası: ${c.name} ${/^\d/.test(w) ? w + ' yılında' : '(' + w + ')'} oldu, cümlede ${isAge ? n + ' yaş' : n} yazıyor.`);
    }
  }

  const sharedTags = A.tags.filter((x) => B.tags.includes(x));
  const sameEvent = canon(A.key) === canon(B.key);

  if (type === 'chrono') {
    // "X'ten sonra Y" / "Y, X'ten önce": bağlaçtan hemen önce anılan kart referanstır.
    const words = t.split(' ');
    let pos = 0, claim = null;
    for (const w of words) {
      const p = t.indexOf(' ' + w + ' ', pos);
      pos = p + 1;
      const dir = AFTER.test(w) ? 'after' : BEFORE.test(w) ? 'before' : null;
      if (!dir || p < 0) continue;
      const before = (arr) => Math.max(-1, ...arr.filter((x) => x < p));
      const a = before(uA), b = before(uB);
      if (a < 0 && b < 0) continue;
      const ref = a >= b ? 'A' : 'B';
      const earlier = (dir === 'after') === (ref === 'A') ? 'A' : 'B';
      claim = earlier;
      break;
    }
    const [eE, cE, eL, cL] = claim === 'A' ? [A, top, B, card] : [B, card, A, top];
    if (claim) {
      if (eE.years[0] > eL.years[1])
        return fail(`Sıra ters: ${cL.name} (${yearsText(eL, cL)}) önce, ${cE.name} (${yearsText(eE, cE)}) sonra oldu.`);
      if (eE.years[1] < eL.years[0]) return pass(`Sıra doğru: ${cE.name} (${yearsText(eE, cE)}), ${cL.name} (${yearsText(eL, cL)}) olayından önce.`);
      return pass(`${cE.name} ve ${cL.name} aynı döneme denk geliyor; sıralama kabul.`, false);
    }
    if (/ ayni (yil|donem|zaman|gun)| o yil| o sirada| ayni yasta| [a-z]{2,}ken | iken | sirasinda | doneminde | yillarinda | zamaninda /.test(t)) {
      if (A.years[0] <= B.years[1] && B.years[0] <= A.years[1]) return pass(`Doğru: ${nameA} (${yearsText(A, top)}) ve ${nameB} (${yearsText(B, card)}) aynı döneme denk geliyor.`);
      return fail(`${nameA} (${yearsText(A, top)}) ile ${nameB} (${yearsText(B, card)}) aynı dönemde değil.`);
    }
    if (/ \d/.test(t) || / (yil|yas)/.test(t)) return pass('Tarihler doğru görünüyor, köprü kabul.', false);
    return fail('Kronoloji köprüsünde hangisinin önce olduğunu söylemelisin (“…den sonra”, “…den önce”).');
  }

  if (type === 'common') {
    if (sameEvent) return pass('İki kart da aynı olayı anlatıyor.');
    const said = tagsIn(t);
    const sharedSaid = sharedTags.filter((x) => said.has(x));
    if (sharedSaid.length) return pass(`Doğru: ikisi de ${sharedSaid.map(label).join(', ')} ile ilgili.`, !sharedSaid.every((x) => WEAK.has(x)));
    if (!sharedTags.length)
      return fail(`${nameA} ile ${nameB} arasında ortak bir kişi ya da yer yok.`);
    const wrong = [...said].filter((x) => A.tags.includes(x) !== B.tags.includes(x));
    if (wrong.length) {
      const x = wrong[0];
      const only = A.tags.includes(x) ? nameA : nameB;
      return fail(`${label(x)} sadece ${only} ile ilgili. Ortak noktaları: ${sharedTags.map(label).join(', ')}.`);
    }
    return pass(`Ortak noktaları var (${sharedTags.map(label).join(', ')}), köprü kabul. Ortak noktayı cümlede açıkça söylersen daha iyi olur.`, false);
  }

  // cause
  // Bilinen bir sebep-sonuç bağıysa bağlaç şart değil; yine de cümle bir şey anlatmalı (yalnızca iki ad yetmez).
  const linked = CAUSE_WORDS.some((w) => t.includes(' ' + w)) || CAUSE_RE.test(t);
  const told = linked || / [a-z]{2,}(?:di|du|ti|tu|mis|mus|dir|dur|tir|tur|yor|iyor|uyor) /.test(t);
  const c = CAUSES.find(([x, y]) => (x === canon(A.key) && y === canon(B.key)) || (y === canon(A.key) && x === canon(B.key)));
  if (c && told) return pass(`Doğru bağ: ${c[2]}`);
  if (!linked) return fail('Sebep-sonuç köprüsünde “bu yüzden”, “…için”, “…ince”, “sayesinde” gibi bir bağ kurmalısın.');
  if (sameEvent) return pass('İki kart da aynı olayı anlatıyor, bağ kabul.', false);
  const strong = sharedTags.filter((x) => !WEAK.has(x) && x !== 'mekke');
  if (strong.length) return pass(`Bu bağı kitaplarımda doğrudan bulamadım ama ikisi de ${strong.map(label).join(', ')} ile ilgili, köprü kabul.`, false);
  return fail(`${nameA} ile ${nameB} arasında bilinen bir sebep-sonuç bağı yok.`);
}

// Bilinmeyen etiket kullanılırsa hemen fark edilsin.
for (const e of Object.values(KB)) for (const tg of e.tags) if (!TAG_RE[tg]) throw new Error('Hakem: bilinmeyen etiket ' + tg + ' (' + e.key + ')');

module.exports = { judge, hints, norm, KB };
