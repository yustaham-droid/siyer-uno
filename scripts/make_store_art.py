"""Play Store görselleri: tanıtım görseli (1024x500) ve telefon ekran görüntüleri.
Sunucu açıkken çalıştır (npm start): python scripts/make_store_art.py
"""
import os
import re
import subprocess

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
STORE = os.path.join(ROOT, 'store')
os.makedirs(STORE, exist_ok=True)
BROWSER = r'C:\Program Files\Google\Chrome\Application\chrome.exe'
if not os.path.exists(BROWSER):
    BROWSER = r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
BASE = os.environ.get('URL', 'http://localhost:3000')

# Tanıtım görseli: menüdeki gece sahnesi + logo + kart yelpazesi, düğmesiz.
index = open(os.path.join(ROOT, 'public', 'index.html'), encoding='utf8').read()
scene = re.search(r'<div class="scene".*?</svg>\s*</div>', index, re.S).group(0)
fan = re.search(r'<div class="fan".*?</div>', index, re.S).group(0).replace('cards/', '../public/cards/')
feature = f'''<!doctype html><html lang="tr"><head><meta charset="utf-8">
<link rel="stylesheet" href="../public/style.css"><link rel="stylesheet" href="../public/scene.css">
<style>
  html, body {{ width: 1024px; height: 500px; overflow: hidden; }}
  .wrap {{ position: relative; z-index: 1; height: 500px; display: grid; grid-template-columns: 430px 1fr; align-items: center; padding: 0 0 0 64px; }}
  .logo {{ font-size: 4.6rem; }}
  .fan {{ height: 380px; }}
  .fan img {{ width: 230px; }}
</style></head><body>
{scene}
<div class="wrap"><div><h1 class="logo">Siyer-Uno</h1>
<div class="rule"><span></span><svg viewBox="0 0 20 20"><path d="M10 1l2.6 4.4L17.6 4l-1.4 5L20 10l-3.8 1 1.4 5-5-1.4L10 19l-2.6-4.4L2.4 16l1.4-5L0 10l3.8-1-1.4-5 5 1.4z"/></svg><span></span></div>
<p class="tagline">Peygamberimizin hayatını kartlarla anlatan oyun</p></div>{fan}</div>
<script>
  const g = document.getElementById('stars'); let s = 7, h = '';
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 170; i++) h += `<circle cx="${{r()*1600}}" cy="${{r()*520*r()+10}}" r="${{0.5+r()*1.3}}" fill="#fff6e0" opacity="${{0.3+r()*0.6}}"/>`;
  g.innerHTML = h;
</script></body></html>'''
fpath = os.path.join(STORE, 'feature.html')
open(fpath, 'w', encoding='utf8').write(feature)


def shot(url, out, w, h, scale=1, wait=4000):
    subprocess.run([BROWSER, '--headless=new', '--disable-gpu', '--hide-scrollbars', f'--window-size={w},{h}',
                    f'--force-device-scale-factor={scale}', f'--virtual-time-budget={wait}',
                    f'--screenshot={out}', url], check=True, capture_output=True)
    print('yazıldı:', out)


shot('file:///' + fpath.replace('\\', '/'), os.path.join(STORE, 'feature-1024x500.png'), 1024, 500)
# Telefon ekran görüntüleri: 540x1200 dp, 2 kat ölçek -> 1080x2400 piksel. (Başsız Chrome 500 pikselden dar pencere açmıyor.)
shot(BASE + '/oyna', os.path.join(STORE, 'ekran-1-menu.png'), 540, 1200, 2)
shot(BASE + '/oyna?demo=bots', os.path.join(STORE, 'ekran-2-oyun.png'), 540, 1200, 2, 8000)
shot(BASE + '/oyna?demo=album', os.path.join(STORE, 'ekran-3-album.png'), 540, 1200, 2)
shot(BASE + '/oyna?demo=bots', os.path.join(STORE, 'ekran-4-oyun-yatay.png'), 1200, 540, 2, 6000)
