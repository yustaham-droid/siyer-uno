# Siyer-Uno

6. Sınıf Din Kültürü ve Ahlak Bilgisi, *Peygamberimizin Hayatı* 1. ünite için Uno tarzı kart oyunu.
Kart görselleri Canva'daki **“SİYER-UNO Kart”** tasarımından (123 kart), kurallar *Genişletilmiş Oyun Rehberi*'nden.

Üç şekilde çalışır:

| | Ne gerekir |
| --- | --- |
| **Web sitesi** | https://siyer-uno.onrender.com (ana sayfa tanıtım, oyun `/oyna` adresinde) |
| **Tarayıcıda, kendi bilgisayarında** | `npm start`, sonra `http://localhost:3000` |
| **Android uygulaması** (Play Store) | `store/` klasöründeki paket; botlarla oyun internetsiz çalışır |
| **Çevrimiçi odalar** | Sunucunun internette ya da okul ağında açık olması |

## Çalıştırma (bilgisayar)

Node.js 18+ gerekir.

```powershell
cd C:\Users\schlube\siyer-uno
npm install
npm start
```

Sunucu, aynı Wi-Fi'deki cihazların kullanacağı adresi de yazar (ör. `http://192.168.1.20:3000`).

## Android / Play Store

Hazır dosyalar `store/` klasöründe:

| Dosya | Ne işe yarar |
| --- | --- |
| `SiyerUno-deneme.apk` | Telefona doğrudan kurup denemek için (hata ayıklama imzalı) |
| `SiyerUno-imzasiz.aab` | Play paketi, **imzasız**. Play Console imzasız paketi kabul etmez |
| `play-icon-512.png`, `feature-1024x500.png`, `ekran-*.png` | Mağaza sayfası görselleri |
| `magaza-metni.md` | Mağaza adı, kısa ve uzun açıklama |

### İmzalı paket (Play Console'a yüklenecek dosya)

```powershell
cd C:\Users\schlube\siyer-uno\android; .\imzala.ps1
```

İlk çalıştırmada senin belirleyeceğin şifreyle bir yükleme anahtarı (`android/upload-key.jks`) oluşturur, sonra
`store/SiyerUno-imzali.aab` dosyasını üretir. **Anahtarı ve şifresini yedekle**: her güncellemeyi aynı anahtarla
imzalaman gerekir. Play Console'da “Play Uygulama İmzalama” açık kalsın.

### Yüklemeden önce

1. **Paket adı:** `com.siyeruno.app`. İlk yüklemeden sonra değiştirilemez; istersen
   `android/app/build.gradle.kts` içindeki `applicationId` satırını kendi adınla değiştir.
2. **Sunucu adresi:** Uygulama `public/config.js` içindeki Render adresine bağlanır (aşağıda). Adres değişirse
   orayı güncelleyip paketi yeniden üret. Oyuncular Ayarlar’dan başka bir sunucu da girebilir.
3. **Gizlilik politikası:** Play, bir gizlilik politikası adresi ister. `public/gizlilik.html` hazır
   (içindeki e-posta yerini doldur); sunucu açıkken `https://SUNUCU/gizlilik.html` adresinde yayınlanır.
4. **Hedef kitle:** Oyun 13 yaş altını da kapsadığı için Play Console'daki *Hedef kitle ve içerik* bölümünde
   Aileler Politikası sorularını cevaplaman gerekir. Uygulamada reklam, satın alma ve izleme aracı yok.
5. **Sürüm:** Her güncellemede `versionCode` sayısını 1 artır (`android/app/build.gradle.kts`).

Web dosyalarını değiştirdikten sonra: `npm run build`, ardından `.\imzala.ps1` (ya da deneme için
`npm run android:debug`).

## İnternetsiz kopya (USB bellek)

Okul ağı siteyi engellerse: `python scripts/make_usb.py` → `store/SiyerUno-USB/` klasörü ve `store/SiyerUno-USB.zip`.
Klasörü USB belleğe kopyala, tahtada `Siyer-Uno TAHTA.html` dosyasını aç. Botlarla ve takımlarla oyun internetsiz çalışır;
çevrimiçi oda için internet gerekir. Oyunu değiştirdikten sonra betiği yeniden çalıştır.

## Çevrimiçi sunucu (Render)

Sunucu yayında: **https://siyer-uno.onrender.com** (Render, ücretsiz plan, Frankfurt).
Ayarlar `render.yaml` dosyasında; kod `github.com/yustaham-droid/siyer-uno` deposundan çekiliyor.
Android uygulaması bu adrese `public/config.js` üzerinden bağlanır.

- **Güncelleme yayınlamak:** `git push`, sonra Render panelinde servis sayfasında
  *Manual Deploy → Deploy latest commit*. (Servis herkese açık depo adresiyle kuruldu; her push'ta
  kendiliğinden yayınlansın istersen Render'a GitHub hesabını bağla.)
- **Uyku:** Ücretsiz sunucu 15 dakika kimse bağlanmazsa uyur; ilk bağlantıda uyanması yaklaşık bir dakika
  sürer. Oyun bu sırada “Sunucu uykudaysa uyanması bir dakika kadar sürebilir” der. Uyanınca normal çalışır.
- **Odalar bellekte tutulur:** Sunucu uyuyunca ya da yeniden başlayınca açık odalar silinir.
- **Depo görünürlüğü:** Depoyu özele çevirirsen Render kodu çekemez; önce Render'a GitHub hesabını bağla.

## Web sitesi

Ana adres (`/`) tanıtım sayfasıdır: `site/index.html` ve `site/site.css`, görseller `site/img/`.
Oyun `/oyna` adresinde açılır. Eski davet bağlantıları (`/?oda=KOD`) kendiliğinden `/oyna?oda=KOD`'a gider.
Sayfadaki gece sahnesi `public/index.html`'deki sahneyle aynıdır; sahneyi değiştirirsen ikisini birlikte güncelle.
Sitedeki oyun ekran görüntüleri sunucu açıkken Chrome ile çekildi (`/oyna?demo=bots`).

## Oyun içi özellikler

- Ana menü: botlarla oyna, arkadaşlarla oyna, kart albümü, kurallar, ayarlar.
- Tahta modu (Ayarlar, `/tahta` ya da `/oyna?tahta=1`): akıllı tahta ve projeksiyon için yazı, kart ve düğmeleri büyütür. `?tahta=0` kapatır.
- Botlarla oyun cihazın içinde çalışır; botlar köprülere ara sıra “Senet göster!” der.
- Akıllı hakem (`referee.js`): köprü cümlesini internetsiz değerlendirir (tarih sırası, yazılan yıl/yaş, ortak
  kişi/yer, bilinen sebep-sonuç bağları) ve gerekçesini yazar. Odada/masada `smartRef` ayarıyla açılır (varsayılan açık);
  takım modunda ve öğretmen-hakemli odada öğretmen kararı değiştirebilir. Test: `node test/referee.test.js`.
- Öğretici notlar: `cards.js` içindeki `INFO` (sayı kartları) ve `KIND_INFO` (özel kartlar) her kartın Siyer’deki
  karşılığını ve zamanını tutar. Masada Açık Yol’un yanında, köprü penceresinde ve albümde görünür.
  `questions.json`daki her sorunun `exp` açıklaması cevaptan sonra herkese gösterilir (takım perdesinin de üstünde).
- Tahtada takımlarla: 2-6 takım aynı ekranda sırayla oynar (telefon gerekmez). Sıra değişince masa perdelenir,
  takım dokununca kartlarını görür. Köprü itirazına takımlar kendi adına dokunur, kararı öğretmen verir
  (itiraz süresi 20 sn, karar süresi 60 sn). Test: `node test/teams.test.js`.
- Çevrimiçi oda: 2-8 kişi (5+ oyuncuda çift deste), bot eklenebilir, öğretmen-hakem modu.
- Tüm klasik ve bonus kartlar, Siyer Köprüsü, OKU!/Yakala, Hilfülfudul ve Hira soruları, Hız Modu,
  puan tablosu ve rütbeler.
- Oyun modları (`game.js` içinde `MODES`): Klasik, Klasik Turbo (hız + aynı sayıdan kombo), 0 ve 7 Kaosu
  (0'da eller döner, 7'de takas), Zaman Tüneli (sonraki olayın kartı her zaman oynanır), Ensar ve Muhacir
  (4/6 kişi, karşılıklı takımlar, eşinin eli görünür), Kampüs UNO (her sayı kartında soru; yanlışta bir tur beklenir).
  Test: `node test/modes.test.js`.
- Soru üretici (`quizgen.js`): kartların hikâye ve tarihlerinden “hangisi önce”, “ne zaman”, “hangi kartın
  hikâyesi” soruları üretir; `questions.json`daki 309 sorunun yanına yüzlerce soru ekler.
- Siyer’i öğren (menü): 40 olayın dönemlere ayrılmış zaman çizelgesi (masada görülenler işaretlenir), 10 soruluk
  soru çalışma turları ve “Yanlışlarım” tekrarı. El sonunda “Bu elde öğrendiklerin” özeti: olaylar yaşandığı sırayla,
  sorular cevap ve açıklamalarıyla, köprüler ve hakemin gerekçesi; takım modunda sınıf karnesi. Motor bunu
  `game.journal` içinde tutar.
- Altın, seviye, kupa ligi ve kupa dolabı (`public/profile.js`): cihazda `localStorage`'da saklanır.
- Karakterler (`public/chars.js`): 3 ücretsiz, 6 altınla açılan 3B maskot (Higgsfield ile üretildi). Her karakterin
  `public/chars/` altında `<id>.webp` (yuvarlak simge), `<id>-poster.webp` ve `<id>.glb` (karakter menüsünde döndürülebilir
  model) dosyası var. Görüntüleyici `@google/model-viewer`; `npm run build` onu `public/vendor/` altına kopyalar.
  USB kopyasında (file://) 3B yerine poster resmi görünür. Yeni karakter: üç dosyayı koy, listeye ekle.
  `chars.js` içindeki `STORY`: her karakterin amacı (`role`), karakterin ağzından 3 bölümlük hikâyesi ve 3 görevi.
  Görev tamamlandıkça bölüm açılır; “Dinle” düğmesi tarayıcının Türkçe sesiyle okur.
- Ana menü (lobi): ortada seçili karakterin 3B modeli ve sıradaki görevi, solda Karakterler/Görevler/Öğren/Albüm,
  sağda Kupa Yolu/Kupalar/Kurallar/Ayarlar, altta mod seçimi ve tek dokunuşla “OYNA” (son ayarlarla botlara karşı).
- Görevler ve Kupa Yolu (`profile.js`): günde 3 günlük görev (`DAILY_POOL`), karakter görev zinciri ve en yüksek
  kupaya göre açılan `ROAD` ödülleri (altın, lig, karakter). El sonu penceresinde tamamlanan görevler görünür.

## Soruları değiştirmek

`questions.json` içindeki her soru: `q` (soru), `a` (doğru cevap), `wrong` (3 yanlış seçenek), `exp` (kısa açıklama),
`src` (kaynak: “Ders kitabı, s. 23” ya da “TDV İslâm Ansiklopedisi, “Hicret” md.”). Sorular yayımlanmış soru
bankalarından kopyalanmaz; ders kitabı ve TDV İslâm Ansiklopedisi esas alınarak özgün yazılır.
Değiştirdikten sonra `npm run build` (uygulama için) ve sunucuyu yeniden başlat.

## Dosyalar

| Dosya | Görev |
| --- | --- |
| `cards.js` | Deste: Canva sayfa no ↔ kart eşlemesi |
| `game.js` | Oyun kuralları (sunucuda ve uygulamada aynı motor) |
| `server.js` | Express + Socket.IO sunucusu, odalar |
| `site/` | Tanıtım sitesi (ana adres) |
| `public/` | Arayüz: `index.html` (sahne SVG'si dahil), `client.js`, `local.js` (botlu masa), `style.css`, `scene.css` |
| `public/engine.js` | `npm run build` ile üretilir, elle düzenleme |
| `android/` | Android projesi (WebView, ek kütüphane yok) |
| `scripts/` | `build-web.js`, `make_icons.py`, `make_store_art.py` |
| `quizgen.js` | Kartlardan otomatik soru üretir |
| `test/` | `node test/cards.test.js`, `referee`, `modes`, `teams`, `online` (sunucu açıkken) |

## Bilinen not

Canva tasarımındaki **ikinci mavi takımda** adlar bir sayı kaymış basılmış (kartta “1 – El-Emin” yazıyor,
ilk takımda El-Emin 0). Oyun kartta ne yazıyorsa onu gösterir. Düzeltmek için Canva'da 63-71. sayfalardaki
adları değiştirip görselleri yeniden dışa aktarmak yeterli.
