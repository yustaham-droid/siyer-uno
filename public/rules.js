window.RULES_HTML = `
<h2>Nasıl oynanır?</h2>
<p>Kart oynarken üstündeki olayı, kişiyi ya da kavramı sesli söyle. Elindeki kartları ilk bitiren eli kazanır.</p>

<h3>Temel kurallar</h3>
<p>Herkese 7 kart dağıtılır. Kalanlar Kervan Destesi olur, ortadaki açık kart Açık Yol'dur. Sıran gelince Açık Yol'daki kartla aynı renkte ya da aynı sayıda bir kart oyna; oynayabileceğin kartlar elinde öne çıkar. Oynayamıyorsan Kervan Destesi'nden 1 kart çek. Çektiğin kart uyuyorsa hemen oynayabilirsin, uymuyorsa sıra geçer.</p>
<p>2-4 kişide tek deste, 5-8 kişide iki deste kullanılır.</p>

<h3>Renkler ve dönemler</h3>
<table>
  <tr><td><span class="dot red"></span>Kırmızı, Nur Kuşağı</td><td>Doğum ve çocukluk</td></tr>
  <tr><td><span class="dot blue"></span>Mavi, Emanet Kuşağı</td><td>Gençlik ve ticaret</td></tr>
  <tr><td><span class="dot green"></span>Yeşil, Vahiy Kuşağı</td><td>İlk vahiy ve ilk Müslümanlar</td></tr>
  <tr><td><span class="dot yellow"></span>Sarı, Sabır Kuşağı</td><td>Zorluklar ve hazırlık</td></tr>
</table>

<h3>Kartların hikâyesi</h3>
<p>Her kartın Siyer’de bir karşılığı var. Masada Açık Yol’daki kartın yanında kısa hikâyesi ve ne zaman olduğu (yıl ya da Peygamberimizin yaşı) yazar; karta ya da kutuya dokununca tamamı açılır. Köprü kurarken iki kartın hikâyesi yan yana gelir. Bir soru cevaplanınca herkes doğru cevabı ve kısa açıklamasını görür.</p>

<h3>Siyer Köprüsü</h3>
<p>Renkli kartın Açık Yol'a uymuyorsa çekmek zorunda değilsin. Karta tıkla, iki kartı bağlayan tek bir tarihî cümle yaz ve oyna. Cümle üç türden biri olmalı: kronoloji (“Bundan sonra şu olay yaşandı.”), sebep-sonuç (“Bu olay şunun yaşanmasına yol açtı.”) ya da ortak kişi/mekân (“İkisi de aynı kişiyle/yerle ilgili.”).</p>
<p><b>Akıllı hakem</b> açıksa (ayarlarda) her köprüyü bilgisayar hemen değerlendirir: tarihlerin sırasını, iki kartın ortak kişi ya da yerini ve bilinen sebep-sonuç bağlarını kontrol eder, kararının nedenini yazar. Tahtada ve öğretmen-hakemli odalarda öğretmen bu kararı değiştirebilir. Bağ bulamazsan köprü penceresindeki “ipucu” düğmesi iki kartın tarihlerini ve ortak noktalarını gösterir. Ceza beklerken ya da kart çektikten sonra köprü kurulamaz.</p>
<p>Akıllı hakem kapalıysa köprüye inanmayan 8 saniye içinde “Senet göster!” der. Odada öğretmen-hakem varsa ya da tahtada takımlarla oynanıyorsa kararı öğretmen verir (tahtada itiraz süresi 20 saniye), yoksa diğer oyuncular oylar; oylar eşitse köprü geçer. Köprü geçersizse kart sahibinin eline döner ve 2 kart çeker. Geçerliyse itiraz eden 1 kart çeker.</p>

<h3>Klasik özel kartlar</h3>
<table>
  <tr><td>Hicret Yolu</td><td>Oyunun yönünü çevirir. İki kişilik oyunda rakibi bekletir.</td></tr>
  <tr><td>3 Gün Vefa</td><td>Sıradaki oyuncu bir tur bekler.</td></tr>
  <tr><td>Tefekkür (+2)</td><td>Sıradaki 2 kart çeker. Üstüne +2 ya da +4 konursa ceza büyür ve bir sonrakine geçer.</td></tr>
  <tr><td>Kâbe Hakemliği</td><td>Rengi sen seçersin.</td></tr>
  <tr><td>Hilfülfudul (+4)</td><td>Rengi seçersin, sıradaki 4 kart çeker. Cezayı alan bir soruyu doğru cevaplarsa her +4 yalnızca 1 kart sayılır.</td></tr>
  <tr><td>Mekke'nin Fethi</td><td>Genel af: bekleyen bütün +2 ve +4 cezalarını siler. Ceza yokken renk seçtirir.</td></tr>
</table>

<h3>Bonus kartlar</h3>
<p>Bonus kartlar her zaman oynanabilir ve oyundaki rengi değiştirmez.</p>
<table>
  <tr><td>Hira Tefekkürü</td><td>Sana bir soru gelir. Doğru cevaplarsan 1 kart çekip tekrar oynarsın, yanlışsa sıra geçer.</td></tr>
  <tr><td>El-Emin Mührü</td><td>Seçtiğin rakibin elini 10 saniye görürsün.</td></tr>
  <tr><td>Hılm Kalkanı</td><td>Sana gelen ilk cezayı (Tefekkür, Hilfülfudul, Hüzün Yılı) karşılar. Bekleyen bir cezaya karşı da oynanabilir.</td></tr>
  <tr><td>Kervan Takası</td><td>Seçtiğin oyuncuyla rastgele birer kart değiştirirsiniz.</td></tr>
  <tr><td>Erkam'ın Evi</td><td>Destenin üstteki 3 kartına bakıp birini alırsın. Kalanlar destenin altına gider.</td></tr>
  <tr><td>Hüzün Yılı</td><td>Sıradaki oyuncu 1 kart çeker ve bir tur bekler.</td></tr>
  <tr><td>İsrâ Yıldızı</td><td>Açık Yol'daki kartın ikizi (aynı renk, aynı sayı) elindeyse, sıranı beklemeden ikisini birlikte oynarsın. Oyun senden devam eder.</td></tr>
</table>

<h3>“OKU!” demeyi unutma</h3>
<p>Elinde 1-2 kart kaldığında OKU! düğmesine bas. Tek kartla kalıp demediysen bir rakip Yakala'ya basar ve 2 kart çekersin.</p>

<h3>Puanlar ve rütbeler</h3>
<p>El bitince diğerlerinin elinde kalan kartlar kazanana puan olarak yazılır. Sayı kartları kendi değerinde, renkli eylem kartları 20, bonus kartlar 30, renksiz kartlar 50 puandır. 300 puana ilk ulaşan genel şampiyon olur. Kazandığın el sayısına göre rütben Çırak'tan Sahabi'ye (2 el), oradan Siyer Üstadı'na (5 el) yükselir.</p>

<h3>Hız Modu</h3>
<p>Açıksa herkesin hamle için 10 saniyesi olur. Süre dolarsa otomatik kart çekilir ve sıra geçer.</p>

<h3>Oyun modları</h3>
<p>Aynı desteyle altı farklı oyun oynanır. Modu botlu masada, tahtada ve çevrimiçi odanın ayarlarında seçersin.</p>
<table>
  <tr><td>Klasik</td><td>Yukarıdaki kurallar.</td></tr>
  <tr><td>Klasik Turbo</td><td>Her hamleye 10 saniye. Elinde aynı sayıdan birden çok kart varsa (ör. Mavi 4 + Yeşil 4 + Sarı 4) hepsini tek seferde atabilirsin (kombo). En son atılan kartın rengi geçerli olur.</td></tr>
  <tr><td>0 ve 7 Kaosu</td><td>0 atılınca herkes elini oyun yönündeki yanındakine verir. 7 atan, seçtiği oyuncuyla elini takas eder.</td></tr>
  <tr><td>Zaman Tüneli</td><td>Rengi ya da sayısı tutmasa da, Açık Yol’daki olaydan sonra yaşanmış bir olayın kartını oynayabilirsin. Kartların üstünde tarihleri yazar. Geçmişe dönemezsin.</td></tr>
  <tr><td>Ensar ve Muhacir</td><td>4 ya da 6 kişiyle oynanır. Karşılıklı oturanlar takım olur ve eşinin kartlarını görür. Takımdan biri elini bitirince takım kazanır.</td></tr>
  <tr><td>Kampüs UNO</td><td>Sayı kartı atan önce bir soruyu cevaplar. Doğruysa kart geçer ve altın kazanır; yanlışsa kart yine geçer ama bir sonraki turunu bekler. Sorular 309 soruluk bankadan ve kartlardan üretilen yüzlerce sorudan gelir.</td></tr>
</table>

<h3>Altın, seviye ve kupalar</h3>
<p>Her elden sonra altın ve XP kazanırsın: ele katılmak 10, her doğru cevap 5, her geçerli köprü 8, her kombo 3, eli kazanmak 40 altın. XP biriktikçe seviye atlarsın (Çırak, Talebe, Kervancı, Kâtip, Âlim, Siyer Üstadı); her yeni seviye 50 altın getirir.</p>
<p>Kazandığın her el 30 kupa, kaybettiğin her el 10 kupa demektir. Kupalar seni Bronz’dan Gümüş, Altın, Elmas ve Siyer Şampiyonu ligine taşır. Kupa dolabında ilk zafer, 50 doğru cevap, köprü mimarı gibi kupalar vardır; her biri bir kez kazanılır ve altın verir. Bunlar bu cihazda saklanır.</p>
<p><b>Kupa Yolu:</b> Ana menüde sağ üstteki Kupa Yolu’nda 25, 50, 100… diye giden duraklar var. En yüksek kupa sayın bir durağa ulaşınca ödülünü “Al” düğmesiyle alırsın: altın, yeni lig ya da yeni bir karakter (200’de kedi, 500’de ceylan, 1000’de at, 1500’de Altın Deve). Karakter zaten sendeyse yerine altın verilir. Kupa kaybetsen de aldığın ödüller gitmez.</p>
<p><b>Görevler:</b> Her gün üç yeni günlük görev gelir (ör. 3 özel kart oyna, 5 soruyu doğru bil). Görev bitince altını kendiliğinden gelir.</p>

<h3>Siyer’i öğren</h3>
<p>Ana menüdeki <b>Siyer’i öğren</b> bölümünde üç şey var:</p>
<ul>
  <li><b>Zaman çizelgesi:</b> Desteki 40 olay, Peygamberimizin doğumundan Akabe biatlarına kadar yaşandığı sırayla ve dönem dönem. Oyunda masaya gelen olaylar işaretlenir; hepsini gören “Siyer Kâşifi” kupasını alır.</li>
  <li><b>Soru çalış:</b> 10 soruluk turlar. Her sorudan sonra doğru cevap ve kısa açıklaması çıkar. Her doğru 2 altın, 10’da 10 yaparsan +15 altın.</li>
  <li><b>Yanlışlarım:</b> Oyunda ya da çalışırken yanlış cevapladığın sorular burada toplanır. Tekrar edip doğru bildiğinde silinir ve ek altın kazanırsın.</li>
</ul>
<p>Her elin sonunda “Bu elde öğrendiklerin” özeti çıkar: masaya gelen olaylar yaşandığı sırayla, sorulan sorular cevap ve açıklamalarıyla, kurulan köprüler ve hakemin gerekçesi. Tahtada takımlarla oynarken sınıf karnesi de görünür (takım takım doğru, yanlış ve köprü sayısı).</p>

<h3>Karakterler</h3>
<p>Masada adının yanında seçtiğin karakter görünür. Deve, güvercin ve kuzu baştan senindir; kedi, ceylan, şahin, at, baykuş ve efsanevi Altın Deve altınla alınır. Karakterler menüsünde her karakteri 3B olarak çevirip inceleyebilirsin.</p>
<p>Her karakterin bir amacı ve üç bölümlük bir hikâyesi vardır; hikâyeyi karakter kendi ağzından anlatır (ör. Kervan Devesi, Hicret’te Peygamberimizi taşıyan Kasvâ’nın arkadaşıdır). “Dinle” düğmesi bölümü sesli okur. Her karakterin üç görevi vardır: seçili karakterinle oynadıkça görev ilerler, bitince altın kazanır ve hikâyenin yeni bölümünü açarsın.</p>
<h3>Sorular nereden geliyor?</h3>
<p>Sorular yayımlanmış soru bankalarından kopyalanmadı; MEB <i>Peygamberimizin Hayatı</i> ders kitabı ve TDV İslâm Ansiklopedisi maddeleri esas alınarak özgün olarak yazıldı. Her sorunun açıklamasının altında kaynağı yazar (ör. “Ders kitabı, s. 23” ya da “TDV İslâm Ansiklopedisi, “Hicret” md.”). Zayıf rivayetlere dayanan bilgiler soru yapılmadı; hikâyelerde geçenler “rivayete göre” diye belirtildi.</p>
`;
