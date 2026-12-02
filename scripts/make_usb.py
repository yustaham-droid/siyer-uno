"""İnternetsiz (USB bellek) kopya: store/SiyerUno-USB klasörü ve store/SiyerUno-USB.zip.
Okul ağı siteyi engellese bile tahtada çift tıklayıp açılır. Botlarla ve takımlarla oyun tamamen çalışır;
çevrimiçi odalar için internet ve sunucu gerekir.
Çalıştır: python scripts/make_usb.py
"""
import os
import shutil
import subprocess
import zipfile

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
OUT = os.path.join(ROOT, 'store', 'SiyerUno-USB')
ZIP = OUT + '.zip'

subprocess.run(['node', os.path.join('scripts', 'build-web.js')], cwd=ROOT, check=True)
if os.path.exists(OUT):
    shutil.rmtree(OUT)
shutil.copytree(os.path.join(ROOT, 'public'), os.path.join(OUT, 'oyun'))


def opener(name, target):
    html = f'''<!doctype html><html lang="tr"><head><meta charset="utf-8">
<meta http-equiv="refresh" content="0; url={target}"><title>Siyer-Uno</title></head>
<body style="background:#120e1c;color:#ece5d8;font-family:sans-serif">
<p>Oyun açılıyor. Açılmazsa <a style="color:#f6ead2" href="{target}">buraya dokun</a>.</p></body></html>'''
    open(os.path.join(OUT, name), 'w', encoding='utf8').write(html)


opener('Siyer-Uno TAHTA.html', 'oyun/index.html?tahta=1')
opener('Siyer-Uno.html', 'oyun/index.html?tahta=0')
open(os.path.join(OUT, 'BENİOKU.txt'), 'w', encoding='utf-8-sig').write(
    'SİYER-UNO, İNTERNETSİZ KOPYA\r\n'
    '\r\n'
    'Bu klasörü olduğu gibi USB belleğe kopyala.\r\n'
    '\r\n'
    'Akıllı tahtada: "Siyer-Uno TAHTA.html" dosyasına çift dokun.\r\n'
    '  Oyun tarayıcıda, büyük yazılarla açılır.\r\n'
    'Bilgisayarda: "Siyer-Uno.html" dosyasını aç.\r\n'
    '\r\n'
    'İnternet gerekmez: "Botlarla oyna" ve "Tahtada takımlarla" tamamen çalışır.\r\n'
    '"Arkadaşlarla oyna" (çevrimiçi oda) için internet gerekir.\r\n'
    '\r\n'
    'Klasörü istersen tahtanın kendi diskine de kopyalayabilirsin; o zaman USB belleğe gerek kalmaz.\r\n'
    '"oyun" klasöründeki dosyaları silme ya da taşıma.\r\n'
    '\r\n'
    'Web sitesi: https://siyer-uno.onrender.com\r\n'
)

if os.path.exists(ZIP):
    os.remove(ZIP)
with zipfile.ZipFile(ZIP, 'w', zipfile.ZIP_DEFLATED) as z:
    for base, _dirs, files in os.walk(OUT):
        for f in files:
            full = os.path.join(base, f)
            z.write(full, os.path.join('SiyerUno-USB', os.path.relpath(full, OUT)))
print('yazıldı:', OUT)
print('yazıldı:', ZIP, round(os.path.getsize(ZIP) / 1e6, 1), 'MB')
