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

// Öğretici notlar: her kartın Siyer'deki karşılığı. when = olayın yılı ya da Peygamberimizin yaşı
// (Siyer Köprüsü'nde kronoloji kurmaya yardım eder). Dil 5-6. sınıf düzeyinde tutuldu.
const INFO = {
  // Kırmızı, Nur Kuşağı: doğum ve çocukluk
  'Fil Vakası': { when: '571', text: 'Yemen valisi Ebrehe, Kâbe’yi yıkmak için fillerle Mekke’ye yürüdü. Allah, Ebabil kuşlarını gönderdi ve ordu dağıldı. Peygamberimiz bu yıl doğdu. Olay Fil Sûresi’nde anlatılır.' },
  'Abdullah': { when: 'doğumdan önce', text: 'Peygamberimizin babası, Abdülmuttalib’in oğlu. Ticaret yolculuğundan dönerken Yesrib’de (Medine) vefat etti. Peygamberimiz onu hiç görmedi.' },
  'Âmine': { when: '0-6 yaş', text: 'Peygamberimizin annesi. Oğlunu Yesrib’deki akrabalarına götürüp dönerken Ebvâ köyünde vefat etti. Peygamberimiz o sırada 6 yaşındaydı.' },
  'Halime': { when: '0-4 yaş', text: 'Sa‘doğulları kabilesinden süt annesi. Mekkeliler çocuklarını temiz havada büyüsünler ve güzel Arapça öğrensinler diye çöldeki ailelere verirdi. Peygamberimiz yaklaşık 4 yaşına kadar onun yanında kaldı.' },
  'Süt Kardeşleri': { when: '0-4 yaş', text: 'Halime’nin çocukları Abdullah, Üneyse ve Şeymâ. Şeymâ ona ninniler söylerdi. Peygamberimiz yıllar sonra Şeymâ’yı görünce hırkasını yere serip onu üzerine oturttu.' },
  'Abdülmuttalib': { when: '6-8 yaş', text: 'Peygamberimizin dedesi, Kureyş’in sözü dinlenen büyüğü. Zemzem kuyusunu yeniden açtı. Annesi vefat edince torununu yanına aldı. Peygamberimiz 8 yaşındayken vefat etti.' },
  "Mekke'de Doğum": { when: '571', text: 'Peygamberimiz Fil Vakası’nın olduğu yıl, Rebîülevvel ayının 12. gecesi Mekke’de doğdu. Dedesi ona “çok övülen” anlamına gelen Muhammed adını verdi. Bu gece Mevlid Kandili olarak anılır.' },
  'Yetimlik': { when: '0-8 yaş', text: 'Babasını doğmadan, annesini 6, dedesini 8 yaşında kaybetti. Duhâ Sûresi’nde “Seni yetim bulup barındırmadı mı?” buyrulur. Peygamberimiz ömrü boyunca yetimleri korudu.' },
  'Ebu Talib': { when: '8 yaşından sonra', text: 'Peygamberimizin amcası. Dedesi vefat edince 8 yaşındaki yeğenini yanına aldı. Müslüman olmadı ama ömrü boyunca onu Kureyş’e karşı korudu.' },
  'Şam Yolculuğu': { when: '12 yaş', text: 'Peygamberimiz 12 yaşında amcası Ebu Talib’in ticaret kervanıyla Şam’a gitti. Busra’da Rahip Bahîra onda peygamberlik belirtileri gördü ve amcasını uyardı.' },

  // Mavi, Emanet Kuşağı: gençlik ve ticaret
  'El-Emin': { when: 'gençlik yılları', text: '“Güvenilir kişi” demektir. Mekkeliler doğruluğu yüzünden ona bu adı verdi. Ona inanmayanlar bile değerli eşyalarını ona emanet ederdi. Hicret gecesi emanetleri sahiplerine vermesi için Hz. Ali’yi bıraktı.' },
  "Hılfü'l-Fudûl": { when: '580’li yıllar', text: '“Erdemliler Yemini.” Malı alınıp parası ödenmeyen bir yabancı tüccar için Mekke’nin bazı büyükleri Abdullah bin Cüdan’ın evinde toplandı. Kim olursa olsun haksızlığa uğrayanı koruyacaklarına yemin ettiler. Peygamberimiz de oradaydı ve peygamberlikten sonra “Yine çağrılsam yine katılırım” dedi.' },
  "Hacerü'l-Esved": { when: '35 yaş', text: 'Kâbe’nin bir köşesine yerleştirilmiş siyah taş. Kâbe’nin etrafında dönme (tavaf) bu köşeden başlar. Kâbe onarılırken taşı kimin yerine koyacağı tartışma çıkardı.' },
  'Hatice ile Ticaret': { when: '25 yaş', text: 'Hz. Hatice, Mekke’nin saygın bir tüccarıydı. Peygamberimizin dürüstlüğünü duyunca kervanını ona emanet etti. Peygamberimiz yardımcısı Meysere ile Şam’a gitti ve kazançla döndü.' },
  'Hz. Hatice ile Evlilik': { when: '25 yaş', text: 'Meysere’nin anlattıklarından etkilenen Hz. Hatice evlenmeyi teklif etti. Mutlu evlilikleri 25 yıl sürdü. Hz. Fâtıma dahil altı çocukları oldu.' },
  "Kâbe'nin Onarımı": { when: '35 yaş', text: 'Bir sel Kâbe’nin duvarlarını zayıflattı. Kureyş kabileleri Kâbe’yi birlikte yeniden yaptı. Peygamberimiz de amcası Abbas ile taş taşıdı.' },
  'Hakemlik': { when: '35 yaş', text: 'Kabileler Hacerü’l-Esved’i kimin koyacağı yüzünden kavga etmek üzereydi. İlk gelen kişiyi hakem seçtiler: Peygamberimiz. Taşı bir örtüye koydu, her kabile bir ucundan tuttu, taşı da kendi eliyle yerine koydu. Kimse kırılmadı.' },
  'Ticaret Ahlakı': { when: 'gençlik yılları', text: 'Peygamberimiz alışverişte malın kusurunu saklamaz, ölçü ve tartıda hile yapmazdı. Pazarda altı ıslak bir buğday yığını görünce “Bizi aldatan bizden değildir” buyurdu.' },
  'Güvenilirlik': { when: 'her dönem', text: 'Peygamberimiz Safa tepesinde Mekkelilere “Bu dağın arkasında düşman var desem inanır mısınız?” diye sordu. “Senin yalan söylediğini hiç görmedik” dediler. Güveni, davetinin en büyük dayanağıydı.' },
  'Gençlik Yılları': { when: '15-25 yaş', text: 'Gençliğinde Mekkelilerin koyunlarını güttü, sonra ticaretle uğraştı. Putlara tapmadı, kötü alışkanlıklardan uzak durdu. Herkes onu dürüstlüğüyle tanıdı.' },

  // Yeşil, Vahiy Kuşağı: ilk vahiy ve ilk Müslümanlar
  'Hira Mağarası': { when: '40 yaşına doğru', text: 'Mekke yakınındaki Nur Dağı’nda küçük bir mağara. Peygamberimiz burada günlerce kalır, yaratılışı düşünürdü (tefekkür). İlk vahiy bu mağarada geldi.' },
  'Alak İlk Ayetler': { when: '610', text: 'İlk inen ayetler Alak Sûresi’nin ilk 5 ayetidir: “Oku! Yaratan Rabbinin adıyla oku!” Bu ayetler okumayı ve kalemle öğrenmeyi anlatır.' },
  "Hz. Hatice'nin İmanı": { when: '610', text: 'Hira’dan heyecanla dönen Peygamberimizi teselli etti: “Allah seni asla utandırmaz; sen akrabanı gözetir, doğru konuşur, yoksula yardım edersin.” İlk iman eden kişi oldu.' },
  "Erkam'ın Evi": { when: '613 civarı', text: 'Safa tepesinin yanındaki bu ev, genç sahabi Erkam’ındı. Müşriklerin baskısı artınca ilk Müslümanlar burada gizlice toplanıp Kur’an öğrendi. Hz. Ömer burada Müslüman oldu. İlk İslam okulu sayılır.' },
  'Cebrâil': { when: '610', text: 'Vahiy meleği. Allah’ın mesajlarını peygamberlere getirir. Hira Mağarası’nda Peygamberimize ilk ayetleri o getirdi.' },
  'İlk Vahiy': { when: '610', text: 'Peygamberimiz 40 yaşındayken, Ramazan ayında Kadir Gecesi ilk vahiy geldi. Kur’an bundan sonra 23 yılda, parça parça indi.' },
  'Oku Emri': { when: '610', text: 'İslam’ın ilk emri “Oku!” oldu. Peygamberimiz “Ben okuma bilmem” deyince Cebrâil emri üç kez tekrarladı. Bu, bilgiye ve öğrenmeye verilen önemi gösterir.' },
  "Hz. Ali'nin İmanı": { when: '610', text: 'Ebu Talib’in oğlu, Peygamberimizin amcasının oğlu. Küçükken Peygamberimizin evinde büyüdü. 10 yaşlarında iman etti ve çocuklar arasında ilk Müslüman oldu.' },
  'Hz. Ebû Bekir': { when: '610', text: 'Peygamberimizin yakın dostu, saygın bir tüccar. Hür erkekler arasında ilk iman eden kişi. Her sözünü hemen doğruladığı için “Sıddık” denildi. Hicret yolculuğunda Peygamberimizin yol arkadaşıydı.' },
  'Zeyd b. Hârise': { when: '610', text: 'Küçükken kaçırılıp köle olarak satıldı, Hz. Hatice onu Peygamberimize verdi. Babası onu almaya gelince Zeyd, Peygamberimizin yanında kalmayı seçti. Peygamberimiz onu özgür bırakıp evlat edindi. Azatlılar arasında ilk iman eden odur.' },

  // Sarı, Sabır Kuşağı: zorluklar ve hazırlık
  'Boykot': { when: '616-619', text: 'Kureyş, Hâşimoğullarıyla alışverişi, evlenmeyi ve konuşmayı yasaklayan bir anlaşma yazıp Kâbe’ye astı. Boykot üç yıl sürdü (616-619), Müslümanlar açlık çekti. Sonunda anlaşma kâğıdını güvelerin yediği görüldü.' },
  'Habeşistan Hicreti': { when: '615', text: 'Eziyetler artınca Peygamberimiz bazı Müslümanlara, adaletli bir kral olan Necâşî’nin ülkesine gitmelerini söyledi. Hz. Osman ve eşi Rukiye de bu ilk kafiledeydi. İslam tarihinin ilk hicretidir.' },
  'Hüzün Yılı': { when: '620', text: 'Boykottan kısa süre sonra eşi Hz. Hatice ve amcası Ebu Talib yaklaşık bir ay arayla vefat etti. Peygamberimiz en büyük destekçisini ve en yakın dostunu kaybettiği bu yıla Hüzün Yılı denir.' },
  'Tâif Yolculuğu': { when: '620', text: 'Peygamberimiz Zeyd b. Hârise ile Tâif’e gidip halkı İslam’a çağırdı. Kabul etmediler, arkasından taş attırdılar. Peygamberimiz yine de beddua etmedi, onların soyundan iman edenler çıkması için dua etti.' },
  'Akabe Biatları': { when: '621-622', text: 'Mina’daki Akabe denen yerde Yesribli (Medineli) Müslümanlar Peygamberimize iki kez söz verdi. Bu sözler Hicret’in yolunu açtı.' },
  "Şi'b-i Ebî Tâlib": { when: '616-619', text: 'Mekke’de Ebu Talib’e ait bir vadi mahallesi. Boykot yıllarında Hâşimoğulları burada kaldı. Yiyecek bulamayınca ağaç yaprağı yedikleri oldu. Bazı iyi kalpli Mekkeliler gizlice yiyecek getirdi.' },
  "Cafer'in Habeşistan'a Gidişi": { when: '616', text: 'Hz. Ali’nin ağabeyi Cafer b. Ebû Tâlib, Kureyş elçileri Müslümanları geri isteyince Necâşî’nin karşısında konuştu. İslam’ın doğruluğu ve iyiliği öğrettiğini anlattı, Meryem Sûresi’nden okudu. Necâşî Müslümanları korudu.' },
  'Addas': { when: '620', text: 'Tâif’te bir bağda çalışan Hristiyan köle. Yorgun düşen Peygamberimize bir tabak üzüm getirdi. Peygamberimizin “Bismillah” dediğini ve Yunus Peygamber’i tanıdığını görünce iman etti.' },
  'Birinci Akabe Biatı': { when: '621', text: 'Yesrib’den gelen 12 kişi Allah’a ortak koşmamak, hırsızlık yapmamak, yalan söylememek üzere söz verdi. Peygamberimiz onlara öğretmen olarak Mus‘ab b. Umeyr’i gönderdi.' },
  'İkinci Akabe Biatı': { when: '622', text: 'Ertesi yıl 70’ten fazla Medineli geldi. Peygamberimizi Medine’ye davet edip onu canları gibi koruyacaklarına söz verdiler. Bundan sonra Hicret başladı.' },
};

// Sayı dışındaki kartların Siyer'deki karşılığı (rehberdeki anlamlarından).
const KIND_INFO = {
  plus2: { when: '40 yaşına doğru', text: 'Tefekkür derin düşünmek demektir. Peygamberimiz Hira Mağarası’nda günlerce yaratılışı düşünürdü. Kur’an da insanları göklere ve yere bakıp düşünmeye çağırır.' },
  skip: { when: 'gençlik yılları', text: 'Peygamberimiz gençliğinde Abdullah bin Ebu Hamsa ile alışveriş yaptı. Adam “Burada bekle, geliyorum” deyip unuttu. Üç gün sonra geldiğinde onu aynı yerde buldu. Peygamberimiz “Üç gündür seni bekliyorum” dedi. Verilen söze vefa böyle olur.' },
  reverse: { when: '622', text: 'Peygamberimiz Hz. Ebû Bekir ile Mekke’den Medine’ye göç etti. Takipçileri şaşırtmak için önce ters yöne, güneydeki Sevr Mağarası’na gidip üç gün saklandılar. Hicret, Hicrî takvimin başlangıcıdır.' },
  wild: { when: '35 yaş', text: 'Kabileler Hacerü’l-Esved yüzünden savaşın eşiğine gelmişti. Peygamberimiz taşı bir örtüye koyup her kabileye bir ucundan tutturdu. Herkesi memnun eden adil bir çözümdü.' },
  plus4: { when: '580’li yıllar', text: 'Hılfülfudul (580’li yıllar): Abdullah bin Cüdan’ın evinde toplanan Mekke’nin bazı büyükleri haksızlığa uğrayan kim olursa olsun onu koruyacaklarına yemin etti. Peygamberimiz de bu yemine katıldı.' },
  mekke: { when: '630', text: 'Peygamberimiz 10.000 kişilik orduyla Mekke’ye neredeyse savaşmadan girdi. Yıllarca kendisine eziyet edenlere “Bugün size kınama yok, hepiniz serbestsiniz” diyerek genel af ilan etti.' },
  hira: { when: '610', text: 'Hira Mağarası’ndaki tefekkürün sonunda ilk vahiy geldi. Bu kart, düşünüp doğru cevabı bulanı ödüllendirir.' },
  elemin: { when: 'gençlik yılları', text: 'Mekkeliler Peygamberimize El-Emin (güvenilir) derdi. Ona inanmayanlar bile değerli eşyalarını ona emanet ederdi. Güvenilen insan saklayacak bir şeyi olmayan insandır.' },
  hilm: { when: 'her dönem', text: 'Hilm, yumuşak huylu olmak ve öfkeye hâkim olmak demektir. Peygamberimiz Tâif’te taşlandığında bile beddua etmedi, kendisine kaba davranana kızmadan karşılık verdi.' },
  kervan: { when: 'gençlik yılları', text: 'Mekke bir ticaret şehriydi. Kureyş kışın Yemen’e, yazın Şam’a kervan gönderirdi (Kureyş Sûresi). Peygamberimiz de gençliğinde kervanlarla ticaret yaptı.' },
  erkam: { when: '613 civarı', text: 'İlk Müslümanlar baskıdan korunmak için Erkam’ın evinde gizlice toplanıp Kur’an öğrendi. Hz. Ömer burada Müslüman oldu.' },
  huzun: { when: '620', text: 'Amcası Ebu Talib ve eşi Hz. Hatice’nin kısa arayla vefat ettiği yıl. Peygamberimiz en büyük destekçisini ve en yakın dostunu kaybetti.' },
  isra: { when: '620-621', text: 'Peygamberimiz bir gece Mekke’deki Mescid-i Haram’dan Kudüs’teki Mescid-i Aksâ’ya götürüldü (İsrâ), oradan göklere yükseldi (Mi‘rac). Beş vakit namaz bu gece farz kılındı. Hüzün Yılı’ndan sonra bir teselliydi.' },
};

const infoFor = (card) => (card ? (card.kind === 'number' ? INFO[card.name] : KIND_INFO[card.kind]) || null : null);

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

module.exports = { COLORS, COLOR_TR, BELT_TR, EFFECT_TEXT, INFO, KIND_INFO, infoFor, buildDeck };
