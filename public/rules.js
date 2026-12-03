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
`;
