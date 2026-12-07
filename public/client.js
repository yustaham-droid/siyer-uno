/* Siyer-Uno istemcisi: menü, çevrimdışı bot masası ve çevrimiçi odalar. */
(() => {
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const { COLOR_TR, BELT_TR, EFFECT_TEXT, buildDeck, infoFor } = window.SiyerCards;
  const { MODES, TEAM_NAMES } = window.SiyerEngine;
  const Prof = window.SiyerProfile;
  const Chars = window.SiyerChars;
  const Fx = window.SiyerFx;
  const modeName = (m) => (MODES[m] || MODES.klasik).name;
  // Oyuncunun karakteri: kendi seçimi; botlar ve takımlar adlarına göre sabit bir karakter alır.
  // Karakter seçmemiş oyunculara (botlar, takımlar) masada herkesten farklı bir karakter düşer.
  let avMapKey = null, avMap = {};
  function tableAvatars() {
    const ms = S.room.members;
    const meAv = !S.room.teams ? Prof.get().avatar : null;
    const key = ms.map((m) => m.id + ':' + (m.avatar || '')).join() + '|' + meAv;
    if (key === avMapKey) return avMap;
    avMapKey = key;
    avMap = {};
    const used = new Set();
    for (const m of ms) {
      const own = m.id === S.me.id && meAv ? meAv : m.avatar;
      if (own && Chars.byId(own)) (avMap[m.id] = own), used.add(own);
    }
    const L = Chars.LIST;
    for (const m of ms) {
      if (avMap[m.id]) continue;
      let i = L.indexOf(Chars.forName(m.name));
      for (let k = 0; k < L.length && used.has(L[i].id); k++) i = (i + 1) % L.length;
      avMap[m.id] = L[i].id;
      used.add(L[i].id);
    }
    return avMap;
  }
  const avatarOf = (id, cls = '') => {
    const m = S && S.room.members.find((x) => x.id === id);
    return Chars.avatarHTML(S ? tableAvatars()[id] : null, m ? m.name : id, cls);
  };
  // Kartın Siyer'deki karşılığı: adı, ne zaman olduğu ve kısa hikâyesi.
  const whenTag = (inf) => (inf && inf.when ? `<span class="when">${esc(inf.when)}</span>` : '');
  const storyHTML = (c, head = '') => {
    const inf = infoFor(c);
    if (!inf) return '';
    return `<div class="story"><div class="story-h">${head}<b>${esc(c.name)}</b>${whenTag(inf)}</div><p>${esc(inf.text)}</p></div>`;
  };
  const showCardStory = (c) =>
    ask(`<div class="card big-card story-card"><img src="cards/p${c.img}.webp" alt="${esc(label(c))}" /></div>${storyHTML(c)}${EFFECT_TEXT[c.kind] ? `<p class="muted small">Oyundaki etkisi: ${esc(EFFECT_TEXT[c.kind])}</p>` : ''}`, () => {});
  const isApp = location.hostname === 'appassets.androidplatform.net' || location.protocol === 'file:';

  let net = null;          // aktif bağlantı: LocalTable ya da socket.io soketi
  let mode = null;         // 'local' | 'online' | null
  let socket = null;       // çevrimiçi soket (bir kez kurulur)
  let S = null;            // son durum
  let offset = 0;          // sunucu saati - yerel saat
  let code = null;
  let chats = [];
  let serverModalKey = null;
  let localModal = null;
  let screen = 'menu';

  // ---------- yardımcılar ----------
  function toast(msg, err) {
    const d = document.createElement('div');
    d.className = 'toast' + (err ? ' err' : '');
    d.textContent = msg;
    $('#toasts').appendChild(d);
    setTimeout(() => d.remove(), err ? 3500 : 5000);
  }
  const now = () => Date.now() + offset;
  const tokenKey = (c) => 'siyeruno:token:' + c;
  const getStoredName = () => localStorage.getItem('siyeruno:name') || '';
  // Tahta modu: akıllı tahta ve projeksiyon için her şey büyür. ?tahta=1 ile de açılır (?tahta=0 kapatır).
  const setBoard = (on) => {
    localStorage.setItem('siyeruno:tahta', on ? '1' : '0');
    document.documentElement.classList.toggle('board', on);
  };
  {
    const t = new URLSearchParams(location.search).get('tahta');
    if (t === '1' || t === '0') setBoard(t === '1');
    else document.documentElement.classList.toggle('board', localStorage.getItem('siyeruno:tahta') === '1');
  }
  const label = (c) => {
    if (!c) return '';
    if (c.kind === 'number') return `${COLOR_TR[c.color]} ${c.value}, ${c.name}`;
    return c.color ? `${COLOR_TR[c.color]} ${c.name}` : c.name;
  };
  function cardHTML(c, extra = '', attrs = '', lazy = false) {
    const colored = c.color && c.kind !== 'number' ? ` colored c-${c.color}` : '';
    const tip = label(c) + (EFFECT_TEXT[c.kind] ? '. ' + EFFECT_TEXT[c.kind] : '');
    const inf = S && S.game && S.game.mode === 'zaman' && screen === 'game' ? infoFor(c) : null;
    const chip = inf && inf.when ? `<span class="when-chip">${esc(inf.when)}</span>` : '';
    return `<div class="card${colored} ${extra}" title="${esc(tip)}" ${attrs}><img src="cards/p${c.img}.webp" alt="${esc(label(c))}"${lazy ? ' loading="lazy"' : ''} />${chip}</div>`;
  }
  function show(name) {
    screen = name;
    for (const s of ['menu', 'online', 'lobby', 'album', 'chars', 'cups', 'learn', 'quests', 'road', 'game']) $('#' + s).classList.toggle('hidden', s !== name);
    if (name === 'menu') renderProfileBar();
    if (window.speechSynthesis) speechSynthesis.cancel();
  }
  const myPlayer = () => S && S.game && S.game.players.find((p) => p.id === S.me.id);
  const nameOf = (id) => (S.room.members.find((m) => m.id === id) || {}).name || '?';
  const isHost = () => S && S.room.hostId === S.me.id;
  function serverUrl() {
    // Tarayıcıda: sayfanın geldiği sunucu. Uygulamada: config.js'teki sunucu. Ayarlar'dan girilen adres hepsinden önce gelir.
    const v = localStorage.getItem('siyeruno:server') || (isApp ? (window.SIYER_CONFIG && window.SIYER_CONFIG.server) || '' : location.origin);
    return v.replace(/\/+$/, '');
  }

  // ---------- sahne: yıldızlar ----------
  (function stars() {
    const g = document.getElementById('stars');
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    let html = '';
    for (let i = 0; i < 170; i++) {
      const x = rnd() * 1600, y = rnd() * 520 * rnd() + 10;
      const r = 0.5 + rnd() * 1.3;
      const o = 0.3 + rnd() * 0.6;
      const tw = i % 9 === 0 ? ` class="tw" style="animation-delay:${(rnd() * 5).toFixed(2)}s"` : '';
      html += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(2)}" fill="#fff6e0" opacity="${o.toFixed(2)}"${tw}/>`;
    }
    g.innerHTML = html;
  })();

  // ---------- pencereler ----------
  function openModal(html, { local = false, key = null } = {}) {
    $('#modalBox').innerHTML = html;
    $('#modal').classList.remove('hidden');
    serverModalKey = local ? null : key;
  }
  function closeModal() {
    $('#modal').classList.add('hidden');
    $('#modalBox').innerHTML = '';
    serverModalKey = null;
    if (localModal) {
      const r = localModal.resolve;
      localModal = null;
      r(null);
    }
  }
  function ask(html, bind, { closeLabel = 'Kapat' } = {}) {
    return new Promise((resolve) => {
      if (localModal) localModal.resolve(null);
      localModal = { resolve };
      // Bilgisayara karşı oyunda pencere açıkken oyun durur; botlar beklesin, süre işlemesin.
      const pausable = net && typeof net.pause === 'function' && screen === 'game';
      if (pausable) net.pause(true);
      openModal(html + (closeLabel ? `<div class="row"><button class="btn small" data-cancel>${closeLabel}</button></div>` : ''), { local: true });
      let finished = false;
      const done = (v) => {
        if (finished) return;
        finished = true;
        if (localModal && localModal.resolve !== resolve) return resolve(v);
        if (pausable) net.pause(false);
        localModal = null;
        $('#modal').classList.add('hidden');
        resolve(v);
        if (S && S.game && screen === 'game') renderServerModals();
      };
      localModal.done = done;
      const c = $('#modalBox').querySelector('[data-cancel]');
      if (c) c.onclick = () => done(null);
      bind($('#modalBox'), done);
    });
  }
  const pickColor = () =>
    ask(
      `<h3>Renk seç</h3><div class="colors">${['red', 'blue', 'green', 'yellow']
        .map((c) => `<button style="--c:var(--${c})" data-c="${c}">${COLOR_TR[c]}<small>${BELT_TR[c]}</small></button>`)
        .join('')}</div>`,
      (box, done) => box.querySelectorAll('[data-c]').forEach((b) => (b.onclick = () => done(b.dataset.c))),
      { closeLabel: 'Vazgeç' }
    );
  const pickTarget = (title) =>
    ask(
      `<h3>${esc(title)}</h3><div class="opts">${S.game.players
        .filter((p) => p.id !== S.me.id)
        .map((p) => `<button data-t="${p.id}">${esc(p.name)} <span class="hint">${p.count} kart</span></button>`)
        .join('')}</div>`,
      (box, done) => box.querySelectorAll('[data-t]').forEach((b) => (b.onclick = () => done(b.dataset.t))),
      { closeLabel: 'Vazgeç' }
    );
  const confirmBox = (title, text, yes) =>
    ask(
      `<h3>${esc(title)}</h3><p class="muted">${esc(text)}</p><div class="row"><button class="btn primary" data-yes>${esc(yes)}</button></div>`,
      (box, done) => (box.querySelector('[data-yes]').onclick = () => done(true)),
      { closeLabel: 'Vazgeç' }
    );
  const bridgeDialog = (card) =>
    ask(
      `<h3>Siyer Köprüsü</h3>
       <p class="muted">Açık Yol'da <b>${esc(label(S.game.top))}</b> var. Sen <b>${esc(label(card))}</b> oynayacaksın. İkisini bir cümleyle bağla.</p>
       <div class="stories">${storyHTML(S.game.top, '<span class="k">Açık Yol</span>')}${storyHTML(card, '<span class="k">Senin kartın</span>')}</div>
       <div class="opts" id="btypes">
         <button data-k="chrono">Kronoloji <span class="hint">“Bundan sonra şu olay yaşandı.”</span></button>
         <button data-k="cause">Sebep-sonuç <span class="hint">“Bu olay şunun yaşanmasına yol açtı.”</span></button>
         <button data-k="common">Ortak kişi ya da mekân <span class="hint">“İkisi de aynı kişiyle/yerle ilgili.”</span></button>
       </div>
       <p><textarea id="btext" maxlength="240" placeholder="ör. Fil Vakası'nın yaşandığı yıl Peygamberimiz Mekke'de doğdu."></textarea></p>
       <div class="row"><button class="btn small" id="bhint">Köprü bulamıyorum, ipucu ver</button></div>
       <div id="bhints" class="hints hidden"></div>
       <div class="row"><button class="btn primary" id="bsend">Köprüyü kur, kartı oyna</button></div>
       <p class="muted small">${S && S.room.opts && S.room.opts.smartRef ? 'Akıllı hakem köprünü hemen değerlendirecek: tarihleri, kişileri ve sebepleri kontrol eder.' : `Diğerlerinin “Senet göster!” demek için ${S && S.room.teams ? 20 : 8} saniyesi var.`} Köprü geçersiz sayılırsa kartın eline döner ve 2 kart çekersin.</p>`,
      (box, done) => {
        let k = null;
        box.querySelectorAll('[data-k]').forEach(
          (b) =>
            (b.onclick = () => {
              k = b.dataset.k;
              box.querySelectorAll('[data-k]').forEach((x) => x.classList.toggle('sel', x === b));
            })
        );
        box.querySelector('#bhint').onclick = () => {
          const h = window.SiyerReferee.hints(S.game.top, card);
          const el = box.querySelector('#bhints');
          el.innerHTML = h.map((x) => `<p>${esc(x)}</p>`).join('') + '<p class="muted small">Bu bilgilerle kendi cümleni yaz.</p>';
          el.classList.remove('hidden');
        };
        box.querySelector('#bsend').onclick = () => {
          const text = box.querySelector('#btext').value.trim();
          if (!k) return toast('Köprü türünü seç.', true);
          if (text.length < 8) return toast('Köprü cümlesi çok kısa.', true);
          done({ type: k, text });
        };
      },
      { closeLabel: 'Vazgeç' }
    );

  async function optsFor(card) {
    const o = {};
    if (['wild', 'plus4', 'mekke'].includes(card.kind)) {
      o.color = await pickColor();
      if (!o.color) return null;
    }
    if (card.kind === 'elemin' || card.kind === 'kervan') {
      o.target = await pickTarget(card.kind === 'elemin' ? 'Kimin eline bakacaksın?' : 'Kiminle kart takas edeceksin?');
      if (!o.target) return null;
    }
    if (S.game.mode === 'kaos' && card.kind === 'number' && card.value === 7) {
      o.target = await pickTarget('7 Kaosu: kiminle elini değiştireceksin?');
      if (!o.target) return null;
    }
    return o;
  }
  // Klasik Turbo: elindeki aynı sayıdaki kartları da birlikte atmak ister misin?
  async function comboFor(card) {
    const g = S.game;
    if (g.mode !== 'turbo' || card.kind !== 'number' || g.drawnCardId) return [];
    const same = g.hand.filter((c) => c.id !== card.id && c.kind === 'number' && c.value === card.value);
    if (!same.length) return [];
    return ask(
      `<h3>Kombo!</h3><p class="muted">Elinde başka ${card.value} kartları da var. İşaretlediklerin bu kartla birlikte atılır. En son atılan kartın rengi geçerli olur.</p>
       <div class="cards-row combo-row">${same.map((c) => cardHTML(c, 'sel', `data-cid="${c.id}"`)).join('')}</div>
       <div class="row"><button class="btn primary" id="cAll">Seçilenleri de at</button><button class="btn" id="cOne">Yalnızca bu kartı at</button></div>`,
      (box, done) => {
        box.querySelectorAll('[data-cid]').forEach((el) => (el.onclick = () => el.classList.toggle('sel')));
        box.querySelector('#cAll').onclick = () => done([...box.querySelectorAll('[data-cid].sel')].map((el) => el.dataset.cid));
        box.querySelector('#cOne').onclick = () => done([]);
      },
      { closeLabel: 'Vazgeç' }
    );
  }

  // ---------- bağlantılar ----------
  function bindCommon(n) {
    n.on('state', onState);
    n.on('err', (m) => toast(m, true));
    n.on('toast', (m) => toast(m));
    n.on('reveal', ({ name, cards }) => {
      ask(`<h3>${esc(name)} adlı oyuncunun eli</h3><p class="muted small">El-Emin Mührü. Pencere 10 saniye sonra kapanır.</p><div class="cards-row">${cards.map((c) => cardHTML(c)).join('')}</div>`, (box, done) => setTimeout(() => done(null), 10000));
    });
    n.on('chat', (m) => {
      chats.push(m);
      if (chats.length > 60) chats.shift();
      if (S && S.game && screen === 'game') renderLog();
    });
  }
  function leaveTable() {
    $('#cover').classList.add('hidden');
    if (mode === 'local' && net) net.close();
    if (mode === 'online' && socket) socket.emit('leave');
    if (code) localStorage.removeItem(tokenKey(code));
    mode = null;
    net = null;
    S = null;
    code = null;
    chats = [];
    closeModal();
    $('#bridgeBanner').classList.add('hidden');
    $('#learnBanner').classList.add('hidden');
    if (!isApp) history.replaceState(null, '', location.pathname);
    show('menu');
  }
  const smartPref = () => localStorage.getItem('siyeruno:smartRef') !== '0';
  function startLocal({ bots, bonus, speed, teams = null, smartRef = smartPref(), mode: gameMode = 'klasik' }) {
    localStorage.setItem('siyeruno:smartRef', smartRef ? '1' : '0');
    if (mode === 'online' && socket) socket.emit('leave');
    if (net && mode === 'local') net.close();
    chats = [];
    mode = 'local';
    net = new window.LocalTable({ name: getStoredName() || 'Sen', teams, bots, bonus, speed, smartRef, mode: gameMode });
    bindCommon(net);
    net.on('exit', leaveTable);
  }
  function ensureSocket() {
    const url = serverUrl();
    if (!url) {
      toast('Çevrimiçi oyun için Ayarlar’dan sunucu adresini gir.', true);
      openSettings();
      return null;
    }
    if (socket && socket.io.uri.replace(/\/+$/, '') === url) return socket;
    if (socket) socket.disconnect();
    socket = io(url, { transports: ['websocket', 'polling'] });
    bindCommon(socket);
    let warned = false;
    socket.on('connect', () => {
      if (warned && mode === 'online') toast('Sunucuya bağlanıldı.');
      warned = false;
      if (mode === 'online' && code && localStorage.getItem(tokenKey(code))) {
        socket.emit('join', { code, name: getStoredName() || 'Oyuncu', token: localStorage.getItem(tokenKey(code)), avatar: Prof.get().avatar });
      }
    });
    socket.on('connect_error', () => {
      // Ücretsiz sunucular uykudan uyanırken bir dakika kadar cevap vermez; tek bir kez haber ver.
      if (mode === 'online' && !warned) {
        warned = true;
        toast('Sunucuya bağlanılıyor. Sunucu uykudaysa uyanması bir dakika kadar sürebilir.');
      }
    });
    socket.on('disconnect', () => mode === 'online' && toast('Bağlantı koptu. Yeniden bağlanıyor.', true));
    socket.on('joined', ({ code: c, token }) => {
      code = c;
      localStorage.setItem(tokenKey(c), token);
      if (!isApp) history.replaceState(null, '', '?oda=' + c);
    });
    socket.on('kicked', () => {
      toast('Odadan çıkarıldın.', true);
      leaveTable();
    });
    return socket;
  }
  const act = (a) => net && net.emit('act', a);
  const send = (evt, data) => net && net.emit(evt, data);

  // ---------- ana menü ----------
  function renderHello() {
    const n = getStoredName();
    $('#helloName').textContent = n ? `Oyuncu: ${n}` : '';
  }
  renderHello();

  // ---------- ana menü (lobi): profil, karakter, görev balonu, OYNA ----------
  const savedMode = () => (MODES[localStorage.getItem('siyeruno:mode')] ? localStorage.getItem('siyeruno:mode') : 'klasik');
  const savedBots = (gm) => {
    let b = Number(localStorage.getItem('siyeruno:bots') || 3);
    if (gm === 'ensar' && b !== 3 && b !== 5) b = 3;
    return b;
  };
  // Seçili karakterin sıradaki görevi (lobideki konuşma balonu ve görevler ekranı için).
  function currentQuest(c) {
    const P = Prof.get();
    if (!c || !c.quests || !P.owned.includes(c.id)) return null;
    const st = Prof.questState(c.id);
    if (st.step >= c.quests.length) return { all: true };
    const q = c.quests[st.step];
    const prog = q.goal.t === 'seenTotal' ? Math.min(q.n, P.seen.length) : st.prog;
    return { q, prog, step: st.step };
  }
  function renderProfileBar() {
    const P = Prof.get();
    const L = Prof.level();
    const lg = Prof.league();
    const c = Chars.byId(P.avatar) || Chars.LIST[0];
    $('#profileBar').innerHTML = `${Chars.avatarHTML(P.avatar, '', 'big')}
      <span class="pb-main"><b>${esc(getStoredName() || 'Oyuncu')}</b><small><span class="lvl">${L.level}</span>${esc(Prof.title(L.level))}</small>
        <span class="xpbar" title="${L.into}/${L.need} XP"><i style="width:${Math.round((L.into / L.need) * 100)}%"></i></span></span>`;
    $('#lbCups').innerHTML = `<i class="trophy" style="--lc:${lg.color}"></i><b>${P.cups}</b><small>${esc(lg.name)}</small>`;
    $('#lbGold').innerHTML = `<i class="coin"></i><b>${P.gold}</b>`;
    // Karakter: 3B model (USB kopyasında resim). Aynı karakterse yeniden yüklenmez.
    const box = $('#lbModel');
    if (box.dataset.av !== c.id) {
      box.dataset.av = c.id;
      const can3d = c.model && location.protocol !== 'file:';
      box.innerHTML = can3d
        ? `<model-viewer src="${esc(c.model)}" poster="${esc(c.poster)}" auto-rotate rotation-per-second="14deg" camera-orbit="150deg 80deg auto" disable-zoom disable-pan interaction-prompt="none" shadow-intensity="1.1" shadow-softness="0.9" exposure="1.1" alt="${esc(c.name)}"></model-viewer>`
        : `<img src="${esc(c.poster)}" alt="${esc(c.name)}" />`;
      if (can3d) loadModelViewer(), Fx.bindMv(box.querySelector('model-viewer'));
    }
    $('#lbName').innerHTML = `<b>${esc(c.name)}</b>${c.legend ? '<span class="legend-tag">Efsane</span>' : ''}`;
    const cq = currentQuest(c);
    $('#lbBubble').innerHTML = cq && cq.q
      ? `<small>${esc(c.name)} diyor ki:</small><span>${esc(cq.q.text)}</span><span class="qbar"><i style="width:${Math.round((100 * cq.prog) / cq.q.n)}%"></i></span><em>${cq.prog}/${cq.q.n} · <i class="coin"></i>${cq.q.gold}</em>`
      : cq && cq.all
      ? `<small>${esc(c.name)} diyor ki:</small><span>Bütün görevlerimi bitirdin, sağ ol! Hikâyemi baştan dinlemek ister misin?</span>`
      : `<small>${esc(c.name)} diyor ki:</small><span>${esc(c.role || c.desc)}</span>`;
    const gm = savedMode();
    $('#lbMode').textContent = MODES[gm].name;
    $('#lbBots').textContent = `${savedBots(gm)} rakip · değiştir`;
    $('#roadDot').classList.toggle('hidden', !Prof.roadReady());
    const daily = Prof.dailyList();
    $('#questDot').classList.toggle('hidden', daily.every((q) => q.done));
  }
  renderProfileBar();
  $('#profileBar').onclick = () => openCups();
  $('#lbCups').onclick = () => openRoad();
  $('#lbGold').onclick = () => openChars();
  $('#lbHero').onclick = () => openChars();
  $('#lbBubble').onclick = () => openQuests();
  $('#mChars').onclick = () => openChars();
  $('#mCups').onclick = () => openCups();
  $('#mQuests').onclick = () => openQuests();
  $('#mRoad').onclick = () => openRoad();
  // OYNA: son seçilen modla hemen botlu masaya otur. Adı yoksa önce ayar penceresi açılır.
  $('#mPlay').onclick = () => {
    if (!getStoredName()) return $('#mPlayBots').onclick();
    const gm = savedMode();
    startLocal({
      bots: savedBots(gm), mode: gm,
      bonus: localStorage.getItem('siyeruno:bonus') !== '0',
      speed: gm === 'turbo' || localStorage.getItem('siyeruno:speed') === '1',
      smartRef: smartPref(),
    });
  };

  // Mod seçici: botlu masada, tahtada ve lobide aynı açıklamalar.
  const modeButtons = (keys, sel) =>
    `<div class="modes" role="radiogroup" aria-label="Oyun modu">${keys.map((k) => `<button type="button" data-mode="${k}" class="${k === sel ? 'sel' : ''}" role="radio" aria-checked="${k === sel}"><b>${esc(MODES[k].name)}</b><small>${esc(MODES[k].short)}</small></button>`).join('')}</div><p class="mode-desc muted small" data-mdesc>${esc(MODES[sel].desc)}</p>`;
  const bindModes = (box, onPick) =>
    box.querySelectorAll('[data-mode]').forEach((b) => (b.onclick = () => {
      box.querySelectorAll('[data-mode]').forEach((x) => (x.classList.toggle('sel', x === b), x.setAttribute('aria-checked', x === b)));
      box.querySelector('[data-mdesc]').textContent = MODES[b.dataset.mode].desc;
      onPick(b.dataset.mode);
    }));

  $('#mPlayBots').onclick = () => {
    let bots = Number(localStorage.getItem('siyeruno:bots') || 3);
    let gmode = MODES[localStorage.getItem('siyeruno:mode')] ? localStorage.getItem('siyeruno:mode') : 'klasik';
    ask(
      `<h3>Botlarla oyna</h3>
       <label class="field">Adın<input id="bName" maxlength="18" value="${esc(getStoredName())}" placeholder="ör. Yusuf" autocomplete="off" /></label>
       <p class="muted small" style="margin:14px 0 0">Oyun modu</p>
       ${modeButtons(Object.keys(MODES), gmode)}
       <p class="muted small" style="margin:14px 0 0">Rakip sayısı</p>
       <div class="seg" id="bSeg">${[1, 2, 3, 4, 5].map((n) => `<button data-n="${n}" class="${n === bots ? 'sel' : ''}">${n}</button>`).join('')}</div>
       <div class="settings">
         <label class="check"><input type="checkbox" id="bBonus" ${localStorage.getItem('siyeruno:bonus') !== '0' ? 'checked' : ''} /> Bonus kartlar</label>
         <label class="check"><input type="checkbox" id="bSpeed" ${localStorage.getItem('siyeruno:speed') === '1' ? 'checked' : ''} /> Hız Modu: her hamleye 10 saniye</label>
         <label class="check"><input type="checkbox" id="bSmart" ${smartPref() ? 'checked' : ''} /> Akıllı hakem: köprülere bilgisayar karar versin, nedenini açıklasın</label>
       </div>
       <div class="row"><button class="btn primary" id="bGo">Masaya otur</button></div>`,
      (box, done) => {
        // Ensar ve Muhacir 4 ya da 6 kişiyle (3 ya da 5 bot); Turbo hız modunu açar.
        const sync = () => {
          const ensar = gmode === 'ensar';
          if (ensar && bots !== 3 && bots !== 5) bots = 3;
          box.querySelectorAll('[data-n]').forEach((x) => {
            x.classList.toggle('sel', Number(x.dataset.n) === bots);
            x.disabled = ensar && ![3, 5].includes(Number(x.dataset.n));
          });
          const sp = box.querySelector('#bSpeed');
          sp.disabled = gmode === 'turbo';
          if (gmode === 'turbo') sp.checked = true;
        };
        bindModes(box, (m) => ((gmode = m), sync()));
        box.querySelectorAll('[data-n]').forEach((b) => (b.onclick = () => {
          bots = Number(b.dataset.n);
          sync();
        }));
        sync();
        box.querySelector('#bGo').onclick = () => {
          const nm = box.querySelector('#bName').value.trim();
          if (nm) localStorage.setItem('siyeruno:name', nm);
          localStorage.setItem('siyeruno:bots', bots);
          localStorage.setItem('siyeruno:mode', gmode);
          localStorage.setItem('siyeruno:bonus', box.querySelector('#bBonus').checked ? '1' : '0');
          localStorage.setItem('siyeruno:speed', box.querySelector('#bSpeed').checked ? '1' : '0');
          renderHello();
          done({ bots, mode: gmode, bonus: box.querySelector('#bBonus').checked, speed: box.querySelector('#bSpeed').checked, smartRef: box.querySelector('#bSmart').checked });
        };
      },
      { closeLabel: 'Vazgeç' }
    ).then((o) => o && startLocal(o));
  };
  // Tahtada takımlarla: aynı ekranda sırayla oynayan takımlar, köprülere öğretmen karar verir.
  $('#mTeams').onclick = () => {
    let saved = [];
    try {
      saved = JSON.parse(localStorage.getItem('siyeruno:teams') || '[]');
    } catch (e) {}
    let count = Math.min(6, Math.max(2, saved.length || 4));
    let bots = Number(localStorage.getItem('siyeruno:teamBots') || 0);
    const names = Array.from({ length: 6 }, (_, i) => saved[i] || `${i + 1}. Takım`);
    const TEAM_MODES = ['klasik', 'kampus', 'zaman', 'kaos'];
    let tmode = TEAM_MODES.includes(localStorage.getItem('siyeruno:teamMode')) ? localStorage.getItem('siyeruno:teamMode') : 'klasik';
    ask(
      `<h3>Tahtada takımlarla</h3>
       <p class="muted small" style="margin:0">Sınıfı takımlara ayır. Sırası gelen takım tahtaya gelir, kartlarını açar ve oynar. Köprülere akıllı hakem karar verir, sen istersen değiştirirsin.</p>
       <p class="muted small" style="margin:16px 0 0">Takım sayısı</p>
       <div class="seg" id="tSeg">${[2, 3, 4, 5, 6].map((n) => `<button data-n="${n}" class="${n === count ? 'sel' : ''}">${n}</button>`).join('')}</div>
       <div class="team-names" id="tNames"></div>
       <p class="muted small" style="margin:16px 0 0">Oyun modu</p>
       ${modeButtons(TEAM_MODES, tmode)}
       <p class="muted small" style="margin:16px 0 0">Takımlara ek olarak bot</p>
       <div class="seg" id="tBots"></div>
       <div class="settings"><label class="check"><input type="checkbox" id="tBonus" checked /> Bonus kartlar</label>
         <label class="check"><input type="checkbox" id="tSmart" ${smartPref() ? 'checked' : ''} /> Akıllı hakem: köprüye bilgisayar karar versin, sen istersen değiştir</label></div>
       <div class="row"><button class="btn primary" id="tGo">Oyunu başlat</button></div>`,
      (box, done) => {
        const keep = () => box.querySelectorAll('#tNames input').forEach((inp, i) => (names[i] = inp.value));
        bindModes(box, (m) => (tmode = m));
        const draw = () => {
          box.querySelector('#tNames').innerHTML = names
            .slice(0, count)
            .map((n, i) => `<input aria-label="${i + 1}. takımın adı" maxlength="18" value="${esc(n)}" autocomplete="off" />`)
            .join('');
          const maxBots = Math.min(3, 8 - count);
          bots = Math.min(bots, maxBots);
          box.querySelector('#tBots').innerHTML = Array.from({ length: maxBots + 1 }, (_, n) => `<button data-b="${n}" class="${n === bots ? 'sel' : ''}">${n === 0 ? 'Yok' : n}</button>`).join('');
          box.querySelectorAll('[data-b]').forEach((b) => (b.onclick = () => {
            bots = Number(b.dataset.b);
            box.querySelectorAll('[data-b]').forEach((x) => x.classList.toggle('sel', x === b));
          }));
        };
        box.querySelectorAll('[data-n]').forEach((b) => (b.onclick = () => {
          keep();
          count = Number(b.dataset.n);
          box.querySelectorAll('[data-n]').forEach((x) => x.classList.toggle('sel', x === b));
          draw();
        }));
        draw();
        box.querySelector('#tGo').onclick = () => {
          keep();
          const teams = names.slice(0, count).map((n, i) => n.replace(/\s+/g, ' ').trim() || `${i + 1}. Takım`);
          if (new Set(teams).size !== teams.length) return toast('Takım adları birbirinden farklı olmalı.', true);
          localStorage.setItem('siyeruno:teams', JSON.stringify(teams));
          localStorage.setItem('siyeruno:teamBots', bots);
          localStorage.setItem('siyeruno:teamMode', tmode);
          done({ teams, bots, mode: tmode, bonus: box.querySelector('#tBonus').checked, speed: false, smartRef: box.querySelector('#tSmart').checked });
        };
      },
      { closeLabel: 'Vazgeç' }
    ).then((o) => o && startLocal(o));
  };
  $('#coverBtn').onclick = (e) => {
    e.stopPropagation();
    if (net) net.emit('uncover');
  };
  $('#cover').onclick = () => net && net.emit('uncover');
  $('#mOnline').onclick = () => {
    $('#nameInput').value = getStoredName();
    const url = serverUrl();
    $('#serverNote').classList.toggle('hidden', !!url && !isApp);
    $('#serverNote').innerHTML = url ? `Sunucu: <b>${esc(url)}</b>. <button class="btn ghost" id="chgServer">Değiştir</button>` : 'Çevrimiçi oynamak için önce oyun sunucusunun adresini girmelisin. <button class="btn ghost" id="chgServer">Sunucu adresini gir</button>';
    const cs = $('#chgServer');
    if (cs) cs.onclick = openSettings;
    show('online');
  };
  $('#mAlbum').onclick = () => {
    renderAlbum();
    show('album');
    $('#album').scrollTop = 0;
  };
  $('#mRules').onclick = openRules;
  $('#mSettings').onclick = openSettings;
  document.querySelectorAll('[data-back]').forEach((b) => (b.onclick = () => show('menu')));

  function openSettings() {
    ask(
      `<h3>Ayarlar</h3>
       <label class="field">Adın<input id="sName" maxlength="18" value="${esc(getStoredName())}" autocomplete="off" /></label>
       <label class="field">Oyun sunucusu (çevrimiçi mod için)
         <input id="sServer" placeholder="https://..." value="${esc(localStorage.getItem('siyeruno:server') || '')}" autocomplete="off" inputmode="url" />
       </label>
       <p class="muted small">${isApp ? `Boş bırakırsan ${esc((window.SIYER_CONFIG && window.SIYER_CONFIG.server) || 'varsayılan sunucu')} kullanılır. Okulunuzun kendi sunucusu varsa adresini yaz.` : 'Boş bırakırsan bu sayfanın sunucusu kullanılır.'}</p>
       <label class="check board-check"><input type="checkbox" id="sBoard" ${document.documentElement.classList.contains('board') ? 'checked' : ''} /><span><b>Tahta modu</b><br />Yazılar, kartlar ve düğmeler büyür. Akıllı tahta ve projeksiyon için.</span></label>
       <div class="row"><button class="btn primary" id="sSave">Kaydet</button></div>`,
      (box, done) => {
        box.querySelector('#sSave').onclick = () => {
          const nm = box.querySelector('#sName').value.trim();
          let sv = box.querySelector('#sServer').value.trim();
          if (sv && !/^https?:\/\//i.test(sv)) sv = 'http://' + sv;
          setBoard(box.querySelector('#sBoard').checked);
          if (nm) localStorage.setItem('siyeruno:name', nm);
          if (sv) localStorage.setItem('siyeruno:server', sv.replace(/\/+$/, ''));
          else localStorage.removeItem('siyeruno:server');
          renderHello();
          done(true);
          if (screen === 'online') $('#mOnline').onclick();
        };
      },
      { closeLabel: 'Vazgeç' }
    );
  }
  function openRules() {
    $('#rulesContent').innerHTML = window.RULES_HTML;
    $('#rules').classList.remove('hidden');
  }
  document.querySelectorAll('.rules-open').forEach((b) => (b.onclick = openRules));
  document.querySelector('.rules-close').onclick = () => $('#rules').classList.add('hidden');
  $('#rules').onclick = (e) => e.target.id === 'rules' && $('#rules').classList.add('hidden');
  $('#topInfo').onclick = () => S && S.game && showCardStory(S.game.top);
  $('#discard').onclick = () => S && S.game && showCardStory(S.game.top);

  // ---------- Siyer'i öğren: zaman çizelgesi, soru çalışma, yanlışlarım ----------
  const KB = window.SiyerReferee.KB;
  const QZ = window.SiyerQuiz;
  const yearsOf = (name) => (KB[name] && KB[name].years) || [9999, 9999];
  const shuffle = (a) => {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  // Olayın başladığı yıla göre dönemler (üst sınır, ad, kısa açıklama).
  // Sorunun dayandığı kaynak (ders kitabı sayfası ya da TDV İslâm Ansiklopedisi maddesi).
  const srcHTML = (src) => (src ? `<p class="q-src">Kaynak: ${esc(src)}</p>` : '');
  const PERIODS = [
    [571, 'Doğum yılı', 'Fil Vakası, Mekke’de doğum ve yetim büyüyen bir çocuk.'],
    [584, 'Çocukluk', 'Dedesi ve amcasının yanında geçen yıllar, Şam yolculuğu.'],
    [609, 'Gençlik', 'Ticaret, güvenilirlik, Hz. Hatice ile evlilik ve Kâbe’nin onarımı.'],
    [612, 'İlk vahiy (610)', 'Hira’da gelen ilk ayetler ve ilk Müslümanlar.'],
    [99999, 'Mekke’de davet ve zor yıllar', 'Erkam’ın evi, Habeşistan’a hicret, boykot, Hüzün Yılı, Tâif ve Akabe biatları.'],
  ];
  let eventCards = null;
  function eventList() {
    if (!eventCards) {
      eventCards = { ev: new Map(), kinds: new Map() };
      for (const c of buildDeck({ bonus: true })) {
        if (c.kind === 'number') eventCards.ev.has(c.name) || eventCards.ev.set(c.name, c);
        else if (infoFor(c) && !eventCards.kinds.has(c.kind)) eventCards.kinds.set(c.kind, c);
      }
    }
    return [...eventCards.ev.values()]
      .map((c, i) => ({ c, i, y: yearsOf(c.name) }))
      .sort((a, b) => a.y[0] - b.y[0] || a.y[1] - b.y[1] || a.i - b.i);
  }

  let learnTab = 'timeline';
  let practice = null;
  function openLearn(tab) {
    if (tab) learnTab = tab;
    renderLearnScreen();
    show('learn');
    $('#learn').scrollTop = 0;
  }
  function renderLearnScreen() {
    const P = Prof.get();
    const tabs = [['timeline', 'Zaman çizelgesi'], ['practice', 'Soru çalış'], ['missed', `Yanlışlarım (${P.missed.length})`]];
    $('#learnTabs').innerHTML = tabs.map(([k, t]) => `<button class="${k === learnTab ? 'sel' : ''}" data-t="${k}">${t}</button>`).join('');
    $('#learnTabs').querySelectorAll('[data-t]').forEach(
      (b) => (b.onclick = () => {
        learnTab = b.dataset.t;
        if (learnTab !== 'practice') practice = null;
        renderLearnScreen();
      })
    );
    if (learnTab === 'timeline') renderTimeline();
    else if (learnTab === 'practice') renderPractice();
    else renderMissed();
  }

  function renderTimeline() {
    const P = Prof.get();
    const ev = eventList();
    const seen = new Set(P.seen);
    const n = ev.filter((e) => seen.has(e.c.name)).length;
    let html = `<div class="tl-head"><p><b>${n}/${ev.length}</b> olayı oyunda masada gördün.</p><div class="xpbar"><i style="width:${Math.round((100 * n) / ev.length)}%"></i></div>
      <p class="muted small">Peygamberimizin doğumundan Hicret’e kadar desteki 40 olay, yaşandığı sırayla. Bir olay kartı oyunda masaya gelince burada işaretlenir. Kartın resmine dokununca büyür.</p></div><ol class="timeline">`;
    let pi = -1;
    for (const e of ev) {
      let p = 0;
      while (e.y[0] > PERIODS[p][0]) p++;
      if (p !== pi) {
        pi = p;
        html += `<li class="tl-period"><h3>${esc(PERIODS[p][1])}</h3><p>${esc(PERIODS[p][2])}</p></li>`;
      }
      const inf = infoFor(e.c);
      const s = seen.has(e.c.name);
      html += `<li class="tl-item${s ? ' seen' : ''}"><button class="tl-card" data-n="${esc(e.c.name)}" aria-label="${esc(e.c.name)} kartını büyüt">${cardHTML(e.c, '', '', true)}</button><div class="tl-txt"><div class="tl-h"><b>${esc(e.c.name)}</b>${whenTag(inf)}${s ? '<span class="tl-seen">masada gördün</span>' : ''}</div><p>${esc(inf.text)}</p></div></li>`;
    }
    html += '</ol>';
    const kinds = [...eventCards.kinds.values()];
    html += `<h3 class="tl-kinds-h">Özel kartlardaki değerler</h3><p class="muted small">Özel kartlar bir olayı değil, Peygamberimizin hayatından çıkan bir değeri ya da kavramı anlatır.</p><div class="tl-kinds">${kinds
      .map((c) => `<div class="tl-kind"><button class="tl-card" data-k="${c.kind}">${cardHTML({ ...c, color: null }, '', '', true)}</button><div><b>${esc(c.name)}</b>${whenTag(infoFor(c))}<p>${esc(infoFor(c).text)}</p></div></div>`)
      .join('')}</div>`;
    $('#learnBody').innerHTML = html;
    $('#learnBody').querySelectorAll('[data-n]').forEach((b) => (b.onclick = () => showCardStory(eventCards.ev.get(b.dataset.n))));
    $('#learnBody').querySelectorAll('[data-k]').forEach((b) => (b.onclick = () => showCardStory(eventCards.kinds.get(b.dataset.k))));
  }

  const toItem = (src) => {
    const options = shuffle([src.a, ...src.wrong.slice(0, 3)]);
    return { src, options, answer: options.indexOf(src.a) };
  };
  function startPractice(fromMissed) {
    let list = [];
    if (fromMissed) list = shuffle(Prof.get().missed.slice()).slice(0, 10);
    else {
      // Yarısı ders kitabı soru bankasından, yarısı kartların hikâyelerinden üretilir.
      const bank = shuffle(QZ.bank.slice());
      const used = new Set();
      for (let bi = 0, guard = 0; list.length < 10 && guard < 80; guard++) {
        const q = Math.random() < 0.55 ? bank[bi++ % bank.length] : QZ.make();
        if (!q || used.has(q.q) || !q.wrong || q.wrong.length < 3) continue;
        used.add(q.q);
        list.push(q);
      }
    }
    if (!list.length) return toast('Tekrar edilecek soru yok.');
    practice = { fromMissed, list: list.map(toItem), i: 0, picked: null, results: [], done: null };
    learnTab = 'practice';
    renderLearnScreen();
  }
  function renderPractice() {
    const P = Prof.get();
    const body = $('#learnBody');
    const missedBtn = P.missed.length ? `<button class="btn" data-pm>Yanlışlarımı tekrar et (${Math.min(10, P.missed.length)} soru)</button>` : '';
    if (!practice) {
      body.innerHTML = `<div class="pr-intro"><h3>10 soruluk tur</h3>
        <p>Soruların bir kısmı ders kitabına göre hazırlanmış ${QZ.bank.length} soruluk bankadan, bir kısmı kartların hikâyelerinden gelir. Her sorudan sonra doğru cevap ve kısa açıklaması çıkar.</p>
        <p class="muted small">Her doğru cevap 2 altın ve 6 XP. 10 soruyu da bilirsen +15 altın ve “Tam İsabet” kupası. Yanlış yaptığın sorular “Yanlışlarım” bölümüne eklenir; tekrar edip doğru bildiğinde oradan silinir.</p>
        <div class="row"><button class="btn primary" data-ps>Başla</button>${missedBtn}</div></div>`;
    } else if (practice.done) {
      const r = practice.done;
      const wrong = practice.results.filter((x) => !x.ok);
      body.innerHTML = `<div class="pr-result"><div class="pr-score"><b>${r.correct}</b>/${r.total}</div>
        <p>${r.perfect ? 'Hepsini bildin, maşallah!' : r.correct >= 7 ? 'Çok iyi gidiyorsun.' : r.correct >= 4 ? 'Fena değil, yanlışlarını tekrar et.' : 'Zaman çizelgesine bir göz atıp yeniden dene.'}</p>
        <div class="reward"><div class="rw-top"><span class="gold"><i class="coin"></i>+${r.gold} altın</span><span class="xp">+${r.xp} XP</span></div>
        ${r.fixed ? `<p class="muted small">${r.fixed} eski yanlışını düzelttin.</p>` : ''}
        ${r.levelUp ? `<p class="rw-level">Seviye atladın: ${r.levelUp}. seviye, ${esc(Prof.title(r.levelUp))}!</p>` : ''}
        ${r.badges.map((b) => `<p class="rw-badge"><i class="trophy"></i> Yeni kupa: <b>${esc(b.name)}</b> (+${b.gold} altın)</p>`).join('')}</div>
        ${questDoneHTML(r.quests)}
        ${wrong.length ? `<h4>Yanlış yaptıkların</h4>${wrong.map((x) => `<div class="ls-q no"><span class="ls-mark">✗</span><div><p>${esc(x.q.q)}</p><p class="ls-a">Doğru cevap: <b>${esc(x.q.a)}</b></p>${x.q.exp ? `<p class="ls-x">${esc(x.q.exp)}</p>` : ''}${srcHTML(x.q.src)}</div></div>`).join('')}` : ''}
        <div class="row"><button class="btn primary" data-ps>Yeni tur</button>${missedBtn}<button class="btn ghost" data-tl>Zaman çizelgesi</button></div></div>`;
    } else {
      const it = practice.list[practice.i];
      const picked = practice.picked;
      const ok = picked === it.answer;
      body.innerHTML = `<div class="pr-q"><div class="pr-dots">${practice.list
        .map((_, k) => `<i class="${k < practice.results.length ? (practice.results[k].ok ? 'ok' : 'no') : k === practice.i ? 'cur' : ''}"></i>`)
        .join('')}</div><p class="muted small">${practice.fromMissed ? 'Yanlışlarını tekrar ediyorsun' : 'Soru çalış'} · ${practice.i + 1}/${practice.list.length}</p>
        <p class="question">${esc(it.src.q)}</p>
        <div class="opts">${it.options.map((o, k) => `<button data-i="${k}" class="${picked == null ? '' : k === it.answer ? 'right' : k === picked ? 'wrong' : 'dim'}" ${picked == null ? '' : 'disabled'}><span class="letter">${'ABCD'[k]}</span>${esc(o)}</button>`).join('')}</div>
        ${picked == null ? '' : `<div class="pr-exp ${ok ? 'ok' : 'no'}"><b>${ok ? 'Doğru!' : `Doğrusu: ${esc(it.src.a)}`}</b>${it.src.exp ? `<p>${esc(it.src.exp)}</p>` : ''}${srcHTML(it.src.src)}</div><div class="row"><button class="btn primary" data-next>${practice.i + 1 < practice.list.length ? 'Sonraki soru' : 'Sonucu gör'}</button></div>`}</div>`;
      body.querySelectorAll('[data-i]').forEach(
        (b) => (b.onclick = () => {
          if (practice.picked != null) return;
          practice.picked = Number(b.dataset.i);
          practice.results.push({ q: it.src, ok: practice.picked === it.answer, fromMissed: practice.fromMissed });
          renderPractice();
        })
      );
      const nx = body.querySelector('[data-next]');
      if (nx) {
        nx.onclick = () => {
          practice.i++;
          practice.picked = null;
          if (practice.i >= practice.list.length) practice.done = Prof.practiceDone(practice.results);
          renderLearnScreen();
        };
        nx.focus();
      }
    }
    const ps = body.querySelector('[data-ps]');
    if (ps) ps.onclick = () => startPractice(false);
    const pm = body.querySelector('[data-pm]');
    if (pm) pm.onclick = () => startPractice(true);
    const tl = body.querySelector('[data-tl]');
    if (tl) tl.onclick = () => ((practice = null), openLearn('timeline'));
  }
  function renderMissed() {
    const P = Prof.get();
    const body = $('#learnBody');
    if (!P.missed.length) {
      body.innerHTML = '<div class="pr-intro"><h3>Yanlışın yok</h3><p>Oyunda ya da soru çalışmada yanlış cevapladığın sorular burada toplanır. Tekrar edip doğru bildiğinde listeden silinir.</p><div class="row"><button class="btn primary" data-ps>Soru çalış</button></div></div>';
    } else {
      body.innerHTML = `<p class="muted">${P.missed.length} soru tekrar bekliyor. Doğru cevapları oku, sonra kendini sına.</p><div class="row"><button class="btn primary" data-pm>Tekrar et (${Math.min(10, P.missed.length)} soru)</button></div>
        ${P.missed.slice().reverse().map((m) => `<div class="ls-q no"><span class="ls-mark">✗</span><div><p>${esc(m.q)}</p><p class="ls-a">Doğru cevap: <b>${esc(m.a)}</b></p>${m.exp ? `<p class="ls-x">${esc(m.exp)}</p>` : ''}${srcHTML(m.src)}</div></div>`).join('')}`;
    }
    const ps = body.querySelector('[data-ps]');
    if (ps) ps.onclick = () => startPractice(false);
    const pm = body.querySelector('[data-pm]');
    if (pm) pm.onclick = () => startPractice(true);
  }

  // El sonunda: bu elde masaya gelen olaylar, sorular ve köprüler. Takım modunda sınıf karnesi.
  function learnSummaryHTML(g) {
    const j = g.journal;
    if (!j) return '';
    const teams = !!S.room.teams;
    const player = !!myPlayer() && !teams;
    const L = (player && notesFor(g)) || { fresh: [], badges: [] };
    const ev = j.events.map((n) => ({ n, y: yearsOf(n), inf: infoFor({ kind: 'number', name: n }) })).sort((a, b) => a.y[0] - b.y[0] || a.y[1] - b.y[1]);
    const evHTML = ev.length
      ? `<div class="ls-sec"><h4>Masaya gelen olaylar, yaşandığı sırayla</h4><ol class="ls-events">${ev
          .map((e) => `<li><b>${esc(e.n)}</b>${whenTag(e.inf)}${L.fresh.includes(e.n) ? '<span class="ls-new">ilk kez</span>' : ''}</li>`)
          .join('')}</ol></div>`
      : '';
    const mine = (z) => teams || !player || z.pid === S.me.id;
    const qs = j.quizzes.filter(mine);
    const others = j.quizzes.filter((z) => !mine(z));
    const qHTML = qs.length
      ? `<div class="ls-sec"><h4>Sorular</h4>${qs
          .map((z) => `<div class="ls-q ${z.ok ? 'ok' : 'no'}"><span class="ls-mark">${z.ok ? '✓' : '✗'}</span><div><p>${!player ? `<b>${esc(nameOf(z.pid))}:</b> ` : ''}${esc(z.q)}</p><p class="ls-a">Doğru cevap: <b>${esc(z.options[z.answer])}</b>${!z.ok && z.chosen >= 0 ? ` <span class="muted">(verilen: ${esc(z.options[z.chosen])})</span>` : ''}</p>${z.exp ? `<p class="ls-x">${esc(z.exp)}</p>` : ''}${srcHTML(z.src)}</div></div>`)
          .join('')}</div>`
      : '';
    const oHTML = others.length ? `<p class="muted small">Diğer oyunculara ${others.length} soru soruldu, ${others.filter((z) => z.ok).length} tanesi doğru bilindi.</p>` : '';
    const bHTML = j.bridges.length
      ? `<div class="ls-sec"><h4>Kurulan Siyer köprüleri</h4>${j.bridges
          .map((b) => `<div class="ls-b ${b.ok ? 'ok' : 'no'}"><p><b>${esc(nameOf(b.pid))}</b>: ${esc(b.from)} → ${esc(b.to)} <span class="ls-tag">${b.ok ? 'geçerli' : 'geçersiz'}</span></p><blockquote>${esc(b.text)}</blockquote>${b.why ? `<p class="ls-x">${esc(b.why)}</p>` : ''}</div>`)
          .join('')}</div>`
      : '';
    const tHTML = teams || S.me.role === 'teacher' ? classTable(g) : '';
    const note = player && j.quizzes.some((z) => z.pid === S.me.id && !z.ok) ? '<p class="muted small">Yanlış yaptığın sorular Siyer’i öğren → Yanlışlarım bölümüne eklendi.</p>' : '';
    const badges = (L.badges || []).map((b) => `<p class="rw-badge"><i class="trophy"></i> Yeni kupa: <b>${esc(b.name)}</b> (+${b.gold} altın)</p>`).join('');
    if (!(evHTML || qHTML || bHTML || tHTML)) return '';
    return `<details class="learn-sum" open><summary>Bu elde öğrendiklerin</summary>${tHTML}${evHTML}${qHTML}${oHTML}${bHTML}${note}${badges}</details>`;
  }
  function classTable(g) {
    const st = g.journal.stats || {};
    const rows = g.players
      .map((p) => {
        const s = st[p.id] || {};
        return `<tr><td>${esc(nameOf(p.id) !== '?' ? nameOf(p.id) : p.name)}</td><td>${s.correct || 0}</td><td>${s.wrong || 0}</td><td>${s.bridgeOk || 0}</td><td>${s.bridgeBad || 0}</td></tr>`;
      })
      .join('');
    return `<div class="ls-sec"><h4>Sınıf karnesi</h4><table class="ls-table"><thead><tr><th></th><th>Doğru</th><th>Yanlış</th><th>Geçerli köprü</th><th>Geçersiz köprü</th></tr></thead><tbody>${rows}</tbody></table></div>`;
  }
  $('#mLearn').onclick = () => openLearn();

  // ---------- kart albümü ----------
  let albumDone = false;
  const albumCards = new Map();
  function renderAlbum() {
    if (albumDone) return;
    albumDone = true;
    const deck = buildDeck({ bonus: true });
    const groups = new Map();
    for (const c of deck) {
      // Aynı ad ve sayıdaki kartlar tek kutuda, adediyle gösterilir.
      const key = c.kind === 'number' ? `${c.color}|${c.value}|${c.name}` : c.kind;
      if (!groups.has(key)) groups.set(key, { card: c, count: 0 });
      groups.get(key).count++;
      albumCards.set(key, c);
    }
    const sec = (title, intro, items) =>
      `<section class="album-sec"><h3>${title}</h3><p>${intro}</p><div class="album-grid">${items
        .map(({ card, count }) => `<button class="album-card" data-key="${esc(card.kind === 'number' ? `${card.color}|${card.value}|${card.name}` : card.kind)}" data-img="${card.img}" data-kind="${card.kind}" data-n="${count}" data-label="${esc(card.kind === 'number' ? `${card.value}, ${card.name}` : card.name)}">${cardHTML({ ...card, color: card.kind === 'number' ? card.color : null }, '', '', true)}<span class="cap">${esc(card.kind === 'number' ? `${card.value} · ${card.name}` : card.name)}<br /><small>${count} adet</small></span></button>`)
        .join('')}</div></section>`;
    const all = [...groups.values()];
    let html = '';
    const intro = {
      red: 'Doğum ve çocukluk.',
      blue: 'Gençlik ve ticaret.',
      green: 'İlk vahiy ve ilk Müslümanlar.',
      yellow: 'Zorluklar ve hazırlık.',
    };
    for (const col of ['red', 'blue', 'green', 'yellow']) {
      const items = all.filter((x) => x.card.kind === 'number' && x.card.color === col).sort((a, b) => a.card.value - b.card.value || a.card.img - b.card.img);
      html += sec(`<span class="dot ${col}"></span>${COLOR_TR[col]}, ${BELT_TR[col]}`, intro[col], items);
    }
    html += sec('Renkli eylem kartları', 'Her renkten ikişer tane. Oyunda kartın etrafında rengi görünür.', all.filter((x) => ['plus2', 'skip', 'reverse'].includes(x.card.kind)));
    html += sec('Renksiz kartlar', 'Her zaman oynanabilir, rengi sen seçersin.', all.filter((x) => x.card.wild));
    html += sec('Bonus kartlar', 'İsteğe bağlı genişleme paketi.', all.filter((x) => x.card.bonus));
    $('#albumBody').innerHTML = html;
    $('#albumBody').onclick = (e) => {
      const b = e.target.closest('.album-card');
      if (!b) return;
      const eff = EFFECT_TEXT[b.dataset.kind];
      const c = albumCards.get(b.dataset.key);
      ask(`<div class="card big-card"><img src="cards/p${b.dataset.img}.webp" alt="" /></div><h3>${esc(b.dataset.label)}</h3>${c ? storyHTML(c) : ''}<p class="muted">${eff ? 'Oyundaki etkisi: ' + esc(eff) : 'Sayı kartı. Kartı oynarken üstündeki olayı anlat.'} Destede ${b.dataset.n} adet var.</p>`, () => {});
    };
  }

  // ---------- çevrimiçi giriş ----------
  const params = new URLSearchParams(location.search);
  if (params.get('oda')) $('#codeInput').value = params.get('oda').toUpperCase();
  const getName = () => {
    const n = $('#nameInput').value.trim();
    if (!n) {
      toast('Önce adını yaz.', true);
      $('#nameInput').focus();
      return null;
    }
    localStorage.setItem('siyeruno:name', n);
    renderHello();
    return n;
  };
  function goOnline() {
    const s = ensureSocket();
    if (!s) return null;
    if (mode === 'local' && net) net.close();
    mode = 'online';
    net = s;
    chats = [];
    return s;
  }
  $('#createBtn').onclick = () => {
    const name = getName();
    if (name && goOnline()) send('create', { name, teacher: $('#teacherCheck').checked, avatar: Prof.get().avatar });
  };
  function join() {
    const name = getName();
    if (!name) return;
    const c = $('#codeInput').value.toUpperCase().trim();
    if (c.length !== 4) return toast('4 harfli oda kodunu yaz.', true);
    if (!goOnline()) return;
    code = c;
    send('join', { code: c, name, token: localStorage.getItem(tokenKey(c)), avatar: Prof.get().avatar });
  }
  $('#joinBtn').onclick = join;
  $('#codeInput').addEventListener('keydown', (e) => e.key === 'Enter' && join());
  // Davet bağlantısıyla gelindiyse doğrudan katılma ekranını aç.
  if (params.get('oda')) {
    const c = params.get('oda').toUpperCase();
    if (localStorage.getItem(tokenKey(c)) && getStoredName()) {
      if (goOnline()) {
        code = c;
        send('join', { code: c, name: getStoredName(), token: localStorage.getItem(tokenKey(c)), avatar: Prof.get().avatar });
      }
    } else $('#mOnline').onclick();
  }

  // Mağaza ekran görüntüleri için: ?demo=bots ya da ?demo=album
  if (params.get('demo') === 'bots') startLocal({ bots: 3, bonus: true, speed: false });
  if (params.get('demo') === 'album') $('#mAlbum').onclick();

  // ---------- lobi ----------
  $('#copyLink').onclick = () => {
    const url = serverUrl() + '/oyna?oda=' + code;
    navigator.clipboard?.writeText(url).then(() => toast('Kopyalandı. ' + url), () => toast(url));
  };
  $('#addBot').onclick = () => send('addBot');
  $('#startBtn').onclick = () => send('start');
  $('#optMode').innerHTML = Object.keys(MODES).map((k) => `<option value="${k}">${esc(MODES[k].name)}</option>`).join('');
  const sendOpts = () => send('setOpts', { bonus: $('#optBonus').checked, speed: $('#optSpeed').checked, smartRef: $('#optSmart').checked, mode: $('#optMode').value });
  $('#optMode').onchange = sendOpts;
  $('#optSmart').onchange = sendOpts;
  $('#optBonus').onchange = sendOpts;
  $('#optSpeed').onchange = sendOpts;
  $('#leaveLobby').onclick = leaveTable;

  function renderLobby() {
    show('lobby');
    const r = S.room;
    $('#lobbyCode').textContent = r.code;
    const host = isHost();
    const roleTr = { player: 'Oyuncu', spectator: 'İzleyici', teacher: 'Öğretmen-hakem' };
    $('#memberList').innerHTML = r.members
      .map((m) => {
        const tags = [];
        if (m.id === r.hostId) tags.push('<span class="tag">kurucu</span>');
        if (m.bot) tags.push('<span class="tag">bot</span>');
        else tags.push(`<span class="tag">${m.rank}</span>`);
        let ctrl = '';
        if (host && !m.bot) {
          const roles = m.id === r.hostId ? ['player', 'spectator', 'teacher'] : ['player', 'spectator'];
          ctrl = `<select data-role="${m.id}">${roles.map((x) => `<option value="${x}" ${x === m.role ? 'selected' : ''}>${roleTr[x]}</option>`).join('')}</select>`;
        } else if (!m.bot) ctrl = `<span class="tag">${roleTr[m.role]}</span>`;
        if (host && m.id !== r.hostId) ctrl += ` <button class="btn small x" data-kick="${m.id}" aria-label="${esc(m.name)} adlı oyuncuyu çıkar">✕</button>`;
        return `<li class="${m.connected ? '' : 'off'}">${Chars.avatarHTML(m.id === S.me.id ? Prof.get().avatar : m.avatar, m.name, 'sm')}<span class="nm">${esc(m.name)}${m.id === S.me.id ? ' (sen)' : ''}${m.connected ? '' : ' · bağlı değil'}</span>${tags.join('')}${ctrl}</li>`;
      })
      .join('');
    $('#memberList').querySelectorAll('[data-kick]').forEach((b) => (b.onclick = () => send('kick', { id: b.dataset.kick })));
    $('#memberList').querySelectorAll('[data-role]').forEach((s) => (s.onchange = () => send('setRole', { id: s.dataset.role, role: s.value })));
    $('#hostControls').classList.toggle('hidden', !host);
    $('#optBonus').checked = r.opts.bonus;
    $('#optSpeed').checked = r.opts.speed;
    $('#optSmart').checked = !!r.opts.smartRef;
    const om = MODES[r.opts.mode] ? r.opts.mode : 'klasik';
    $('#optMode').value = om;
    $('#optMode').disabled = !host;
    $('#modeDesc').textContent = MODES[om].desc + (om === 'ensar' ? ' Oyuncu sayısı tek olursa klasik kurallarla oynanır.' : '');
    $('#optSmart').disabled = !host;
    $('#optBonus').disabled = $('#optSpeed').disabled = !host;
    $('#startBtn').classList.toggle('hidden', !host);
    $('#waitHost').classList.toggle('hidden', host);
  }

  // ---------- oyun ----------
  async function onCardClick(id) {
    const g = S.game;
    const c = g.hand.find((x) => x.id === id);
    if (!c) return;
    if (c.kind === 'isra') return toast('İsrâ Yıldızı tek başına oynanmaz. Açık Yol\'daki kartın ikizi elindeyse “İsrâ ile şimdi oyna” düğmesi çıkar.');
    if (c.playable) {
      const combo = await comboFor(c);
      if (!combo) return;
      const o = await optsFor(c);
      if (!o) return;
      return act({ type: 'play', cardId: c.id, ...o, combo });
    }
    if (c.bridgeable) {
      const br = await bridgeDialog(c);
      if (!br) return;
      return act({ type: 'play', cardId: c.id, bridge: br });
    }
    if (g.cur !== S.me.id) return toast('Sıra sende değil.');
    if (g.pending.amount > 0) return toast(`Sende ${g.pending.amount} kartlık ceza bekliyor. Üstüne +2/+4 koy, Mekke'nin Fethi ya da Hılm Kalkanı oyna, ya da cezayı al. Ceza beklerken köprü kurulamaz.`);
    if (g.drawnCardId) return toast('Çektikten sonra yalnızca çektiğin kartı oynayabilirsin. Köprüyü kart çekmeden önce kurmalısın.');
    toast('Bu kart şimdi oynanamaz.');
  }
  function israPair() {
    const g = S.game;
    if (!g || g.phase !== 'play' || g.pending.amount > 0) return null;
    const isra = g.hand.find((c) => c.kind === 'isra');
    if (!isra) return null;
    const t = g.top;
    const dup = g.hand.find((c) => c.color && c.color === t.color && c.kind === t.kind && c.value === t.value);
    return dup ? { isra, dup } : null;
  }
  $('#deck').onclick = () => act({ type: 'draw' });
  $('#drawBtn').onclick = () => act({ type: 'draw' });
  $('#passBtn').onclick = () => act({ type: 'pass' });
  $('#okuBtn').onclick = () => act({ type: 'oku' });
  $('#israBtn').onclick = async () => {
    const p = israPair();
    if (!p) return;
    const o = await optsFor(p.dup);
    if (o) act({ type: 'isra', israId: p.isra.id, cardId: p.dup.id, ...o });
  };
  $('#hand').addEventListener('click', (e) => {
    const el = e.target.closest('[data-id]');
    if (el) onCardClick(el.dataset.id);
  });
  $('#opponents').addEventListener('click', (e) => {
    const b = e.target.closest('[data-catch]');
    if (b) act({ type: 'catch', target: b.dataset.catch });
  });
  $('#sideToggle').onclick = () => $('#side').classList.toggle('open');
  $('#scoresBtn').onclick = () => ask(`<h3>Puanlar</h3>${scoresTable()}`, () => {});
  $('#chatForm').onsubmit = (e) => {
    e.preventDefault();
    const v = $('#chatInput').value.trim();
    if (v) send('chat', v);
    $('#chatInput').value = '';
  };
  $('#leaveGame').onclick = async () => {
    const over = S && S.game && S.game.phase === 'over';
    if (over || (await confirmBox('Masadan kalk', mode === 'local' ? 'Bu el yarıda kalacak.' : 'Kartların masada kalır; aynı bağlantıyla geri dönebilirsin.', 'Masadan kalk'))) leaveTable();
  };

  function scoresTable(winnerId) {
    const rows = S.room.members
      .filter((m) => m.role === 'player')
      .sort((a, b) => b.score - a.score)
      .map((m) => `<tr class="${m.id === winnerId ? 'win' : ''}"><td>${esc(m.name)}</td><td>${m.score}</td><td>${m.wins}</td><td>${m.rank}</td></tr>`)
      .join('');
    return `<table class="scores"><tr><th>Oyuncu</th><th>Puan</th><th>El</th><th>Rütbe</th></tr>${rows}</table><p class="muted small">300 puana ilk ulaşan genel şampiyon olur.</p>`;
  }

  function renderLog() {
    const g = S.game;
    const items = g.log.map((l) => ({ t: l.t, html: (l.card ? `<img class="th" src="cards/p${l.card}.webp" alt="">` : '') + esc(l.text) }));
    for (const c of chats) items.push({ t: c.t, html: `<b>${esc(c.name)}:</b> ${esc(c.text)}`, chat: true });
    items.sort((a, b) => a.t - b.t);
    const el = $('#log');
    const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
    el.innerHTML = items.slice(-70).map((i) => `<li class="${i.chat ? 'chat' : ''}">${i.html}</li>`).join('');
    if (atBottom) el.scrollTop = el.scrollHeight;
  }

  let timerSpec = null;
  function renderGame() {
    show('game');
    const g = S.game;
    const myId = S.me.id;
    const mine = myPlayer();
    $('#gameCode').textContent = (S.room.teams ? 'takımlar' : S.room.local ? 'botlarla' : S.room.code) + (g.mode && g.mode !== 'klasik' ? ' · ' + modeName(g.mode) : '');
    const cover = S.room.cover;
    $('#cover').classList.toggle('hidden', !cover);
    if (cover) $('#coverName').textContent = cover.name;
    $('#chatForm').classList.toggle('hidden', !!S.room.local);

    const order = g.players;
    const myIdx = order.findIndex((p) => p.id === myId);
    const rotated = myIdx >= 0 ? [...order.slice(myIdx + 1), ...order.slice(0, myIdx)] : order;
    // 2-4 oyuncuda yer bol: karakterler büyük görünsün.
    $('#game').classList.toggle('few', order.length <= 4);
    const oldAv = keepAvatars($('#opponents'));
    $('#opponents').innerHTML = rotated
      .map((p) => {
        const stack = '<i></i>'.repeat(Math.max(1, Math.min(p.count, 3)));
        const flags = [];
        if (p.saidOku) flags.push('<b>OKU! dedi</b>');
        if (p.shield) flags.push('kalkanlı');
        const canCatch = mine && p.count === 1 && !p.saidOku && g.phase !== 'over';
        const turn = g.cur === p.id && g.phase !== 'over';
        const mate = mine && p.team !== null && p.team !== undefined && p.team === mine.team;
        const team = p.team !== null && p.team !== undefined ? `<span class="team-tag t${p.team}">${esc(TEAM_NAMES[p.team])}${mate ? ' · eşin' : ''}</span>` : '';
        return `<div class="opp ${turn ? 'turn' : ''} ${mate ? 'mate' : ''}" data-pid="${esc(p.id)}">
          ${avatarOf(p.id, 'opp-av')}
          <div class="stack" aria-hidden="true">${p.count ? stack : ''}</div>
          <div class="nm">${esc(p.name)}</div>${team}
          <div class="meta">${p.count} kart${p.bot && !S.room.local ? ' · bot' : ''}${turn ? ' · sırada' : ''}</div>
          <div class="flags">${flags.join(' · ')}</div>
          ${canCatch ? `<button class="btn small catch" data-catch="${p.id}">Yakala</button>` : ''}
        </div>`;
      })
      .join('');
    reuseAvatars($('#opponents'), oldAv);

    const disc = $('#discard');
    if (disc.dataset.k !== g.top.id) {
      disc.dataset.k = g.top.id;
      disc.innerHTML = cardHTML(g.top);
      const inf = infoFor(g.top);
      const ti = $('#topInfo');
      ti.classList.toggle('hidden', !inf);
      ti.innerHTML = inf ? `<span class="ti-k">Bu kartın hikâyesi</span><span class="ti-n">${esc(g.top.name)}${whenTag(inf)}</span><span class="ti-t">${esc(inf.text)}</span>` : '';
    }
    $('#deckCount').textContent = g.deckCount;
    const ac = g.activeColor;
    $('#activeColor').innerHTML = ac ? `<span class="sw" style="--c:var(--${ac})"></span><span><b>${COLOR_TR[ac]}</b><small>${BELT_TR[ac]}</small></span>` : '';
    $('#dirInfo').textContent = g.dir === 1 ? 'Yön: saat yönü' : 'Yön: saat yönünün tersi';
    const pend = $('#pendingInfo');
    pend.classList.toggle('hidden', !g.pending.amount);
    pend.textContent = g.pending.amount ? `${g.pending.amount} kartlık ceza bekliyor` : '';

    const myTurn = g.cur === myId && g.phase === 'play';
    let st = '';
    const curName = (g.players.find((p) => p.id === g.cur) || {}).name;
    if (g.phase === 'over') st = `${nameOf(g.winner.id)} eli kazandı.`;
    else if (g.phase === 'bridge') st = g.bridge.verdict ? `${nameOf(g.bridge.pid)} köprü kurdu. Akıllı hakem karar verdi.` : `${nameOf(g.bridge.pid)} köprü kurdu. İtiraz eden var mı?`;
    else if (g.phase === 'quiz') st = g.quiz.pid === myId ? 'Soruyu cevapla.' : `${nameOf(g.quiz.pid)} bir soruyu cevaplıyor.`;
    else if (g.phase === 'erkam') st = g.erkam.pid === myId ? "Erkam'ın Evi'nden bir kart seç." : `${nameOf(g.erkam.pid)} Erkam'ın Evi'nden kart seçiyor.`;
    else if (myTurn) {
      const who = S.room.teams ? `${nameOf(myId)}, sıra sizde.` : 'Sıra sende.';
      st = g.pending.amount ? `${who} ${g.pending.amount} kartlık cezayı katla ya da al.` : g.drawnCardId ? 'Çektiğin kart oynanabilir. Oyna ya da pas geç.' : who;
    }
    else st = `Sıra ${curName} adlı oyuncuda.`;
    $('#status').textContent = st;
    $('#status').classList.toggle('mine', myTurn || !!(g.quiz && g.quiz.pid === myId));

    timerSpec = null;
    if (g.phase === 'bridge') timerSpec = { deadline: g.bridge.deadline, total: g.bridge.verdict ? (S.room.teams ? 25000 : 7000) : S.room.teams ? (g.bridge.challenger ? 60000 : 20000) : g.bridge.challenger ? 20000 : 8000 };
    else if (g.phase === 'quiz') timerSpec = { deadline: g.quiz.deadline, total: 25000 };
    else if (g.phase === 'erkam') timerSpec = { deadline: g.erkam.deadline, total: 20000 };
    else if (g.turnDeadline) timerSpec = { deadline: g.turnDeadline, total: 10000 };

    $('#spectatorNote').classList.toggle('hidden', !!mine);
    $('.my-actions').classList.toggle('hidden', !mine);
    const hand = $('#hand');
    const n = g.hand.length;
    const avail = hand.clientWidth - 30;
    const cw = $('#deck').getBoundingClientRect().width || 112;
    const overlap = n > 1 ? Math.min(-8, Math.max(-cw * 0.72, (avail - cw * n) / (n - 1))) : 0;
    hand.style.setProperty('--overlap', overlap + 'px');
    hand.innerHTML = g.hand
      .map((c) => cardHTML(c, `${c.playable ? 'play' : c.bridgeable ? 'bridge' : 'dim'} ${g.drawnCardId === c.id ? 'drawn' : ''}`, `data-id="${c.id}"`))
      .join('');
    let hint = myTurn && g.hand.some((c) => c.bridgeable) ? 'Uymayan renkli bir kartı, iki kartı bağlayan bir cümleyle (Siyer Köprüsü) oynayabilirsin. Bağ bulamazsan köprü penceresinde ipucu iste.' : '';
    if (myTurn && g.mode === 'zaman') hint = 'Zaman Tüneli: Açık Yol’daki olaydan sonra yaşanmış olayların kartları da oynanır. Kartların üstünde tarihleri yazıyor. ' + hint;
    if (myTurn && g.mode === 'turbo' && g.hand.some((c) => c.playable && c.kind === 'number' && g.hand.some((d) => d !== c && d.kind === 'number' && d.value === c.value))) hint = 'Kombo yapabilirsin: aynı sayıdaki kartlarını birlikte at. ' + hint;
    $('#handHint').textContent = hint;

    const draw = $('#drawBtn');
    draw.textContent = g.pending.amount && myTurn ? `Cezayı al (${g.pending.amount} kart)` : 'Kart çek';
    draw.disabled = !myTurn || !!g.drawnCardId;
    $('#deck').classList.toggle('can', myTurn && !g.drawnCardId && !g.hand.some((c) => c.playable));
    $('#passBtn').classList.toggle('hidden', !g.drawnCardId);
    const okuSaid = mine && mine.saidOku;
    $('#okuBtn').disabled = !mine || okuSaid || n > 2 || g.phase === 'over';
    $('#okuBtn').classList.toggle('said', !!okuSaid);
    $('#okuBtn').textContent = okuSaid ? 'OKU! dedin' : 'OKU!';
    $('#israBtn').classList.toggle('hidden', !israPair());
    $('#myBadges').textContent = mine && mine.shield ? 'Hılm Kalkanı seni koruyor' : '';
    const myOld = $('#myAvatar .avatar');
    $('#myAvatar').innerHTML = mine
      ? avatarOf(myId) + `<span class="my-nm">${esc(mine.name)}${g.cur === myId && g.phase !== 'over' ? '<small>sıra sende</small>' : ''}</span>` + (mine.team !== null && mine.team !== undefined ? `<span class="team-tag t${mine.team}">${esc(TEAM_NAMES[mine.team])}</span>` : '')
      : '';
    const myNew = $('#myAvatar .avatar');
    if (myOld && myNew && myOld.dataset.av === myNew.dataset.av) myNew.replaceWith(myOld);
    $('#myAvatar').classList.toggle('turn', !!mine && g.cur === myId && g.phase !== 'over');
    const ph = $('#partnerHand');
    const partners = g.partners && g.partners.length ? g.partners : null;
    ph.classList.toggle('hidden', !partners);
    if (partners) ph.innerHTML = partners.map((pt) => `<div class="pt"><span class="pt-h">Eşin ${esc(pt.name)} (${pt.hand.length} kart)</span><div class="pt-cards">${pt.hand.map((c) => cardHTML(c, 'mini')).join('')}</div></div>`).join('');

    renderBridge();
    renderLearn();
    renderServerModals();
    renderLog();
    Fx.onState(g, (id) => (id === myId ? $('#myAvatar .avatar') : document.querySelector(`#opponents .opp[data-pid="${CSS.escape(id)}"] .opp-av`)));
  }
  // Masa her çizildiğinde simgeler yeniden oluşmasın: aynı karakterin eski düğümü yerine konur,
  // böylece süren hareket yarıda kesilmez.
  function keepAvatars(root) {
    const m = {};
    root.querySelectorAll('.opp[data-pid]').forEach((o) => {
      const av = o.querySelector('.opp-av');
      if (av) m[o.dataset.pid] = av;
    });
    return m;
  }
  function reuseAvatars(root, old) {
    root.querySelectorAll('.opp[data-pid]').forEach((o) => {
      const av = o.querySelector('.opp-av'), prev = old[o.dataset.pid];
      if (av && prev && prev.dataset.av === av.dataset.av) av.replaceWith(prev);
    });
  }

  function bridgeWhen(a, b) {
    const ia = infoFor(a), ib = infoFor(b);
    if (!ia || !ib || !(ia.when || ib.when)) return '';
    const one = (c, i) => `${esc(c.name)}${i.when ? ` <span class="when">${esc(i.when)}</span>` : ''}`;
    return `<p class="bridge-when">${one(a, ia)} <span aria-hidden="true">→</span> ${one(b, ib)}</p>`;
  }
  // Soru cevaplanınca herkes doğru cevabı ve kısa açıklamasını görür (takım perdesinin de üstünde).
  let learnKey = null, learnTimer = null;
  function renderLearn() {
    const lq = S.game.lastQuiz;
    const ban = $('#learnBanner');
    if (!lq) return;
    const key = lq.t + ':' + lq.seq;
    if (key === learnKey) return;
    learnKey = key;
    if (now() - lq.t > 20000) return; // oyuna sonradan katılana eski soruyu gösterme
    const asker = g0().players.find((p) => p.id === lq.pid);
    if (S.game.mode === 'kampus' && asker && asker.bot) return; // Kampüs'te botlar çok soru cevaplar, akış günlüğünde görünür
    const who = nameOf(lq.pid);
    const verdict = lq.ok ? `${esc(who)} doğru bildi.` : lq.chosen ? `${esc(who)} “${esc(lq.chosen)}” dedi, doğrusu başka.` : `${esc(who)} cevap veremedi.`;
    ban.innerHTML = `<div class="learn-h ${lq.ok ? 'ok' : 'no'}">${verdict}</div><p class="learn-q">${esc(lq.q)}</p><p class="learn-a">Doğru cevap: <b>${esc(lq.answer)}</b></p>${lq.exp ? `<p class="learn-x">${esc(lq.exp)}</p>` : ''}${srcHTML(lq.src)}<div class="row"><button class="btn small" data-close>Tamam</button></div>`;
    ban.querySelector('[data-close]').onclick = () => ban.classList.add('hidden');
    ban.classList.remove('hidden');
    clearTimeout(learnTimer);
    learnTimer = setTimeout(() => ban.classList.add('hidden'), S.room.teams ? 25000 : S.game.mode === 'kampus' ? 9000 : 15000);
  }

  const g0 = () => S.game;
  function renderBridge() {
    const g = S.game;
    const ban = $('#bridgeBanner');
    if (g.phase !== 'bridge' || !g.bridge) return ban.classList.add('hidden');
    const b = g.bridge;
    const myId = S.me.id;
    let actions = '';
    const canOverride = S.room.teams || S.me.role === 'teacher';
    if (b.verdict) {
      const v = b.verdict;
      actions = `<div class="verdict ${v.ok ? 'ok' : 'no'}"><b>Akıllı hakem: ${v.ok ? 'Geçerli' : 'Geçersiz'}</b><span>${esc(v.reason)}</span>${v.tip ? `<span class="tip">${esc(v.tip)}</span>` : ''}</div>`;
      const btns = [];
      if (S.room.local || canOverride) btns.push(`<button class="btn primary" data-a="${S.room.local ? 'vok' : v.ok ? 'ref1' : 'ref0'}">Devam</button>`);
      if (canOverride) btns.push(`<button class="btn" data-a="${v.ok ? 'ref0' : 'ref1'}">Öğretmen: ${v.ok ? 'geçersiz say' : 'geçerli say'}</button>`);
      actions += btns.length ? `<div class="row">${btns.join('')}</div>` : '<span class="muted">Karar birkaç saniye içinde uygulanacak.</span>';
    } else if (!b.challenger) {
      if (S.room.teams) {
        // Tahtada her takımın kendi itiraz düğmesi var.
        const others = S.room.teams.filter((id) => id !== b.pid);
        actions = `<span class="muted">Senet göster! İtiraz eden takım dokunsun:</span>${others.map((id) => `<button class="btn" data-a="ch:${id}">${esc(nameOf(id))}</button>`).join('')}`;
      } else actions = b.pid !== myId && myPlayer() ? '<button class="btn primary" data-a="challenge">Senet göster!</button>' : '<span class="muted">İtiraz süresi işliyor.</span>';
    } else {
      const votes = Object.values(b.votes);
      const yes = votes.filter(Boolean).length;
      const info = `<span class="muted">${esc(nameOf(b.challenger))} itiraz etti. ${b.referee ? (S.room.teams ? 'Öğretmen karar versin.' : 'Hakem karar veriyor.') : `Geçerli ${yes}, geçersiz ${votes.length - yes}.`}</span>`;
      if (b.referee && (S.me.role === 'teacher' || S.room.teams)) actions = '<button class="btn primary" data-a="ref1">Geçerli</button><button class="btn" data-a="ref0">Geçersiz</button>';
      else if (!b.referee && b.voters.includes(myId) && !(myId in b.votes)) actions = '<button class="btn primary" data-a="v1">Geçerli</button><button class="btn" data-a="v0">Geçersiz</button>';
      actions = info + '<div class="row">' + actions + '</div>';
    }
    const key = JSON.stringify([b.pid, b.card.id, b.challenger, b.votes, S.me.role, b.verdict && b.verdict.reason]);
    if (ban.dataset.k !== key) {
      ban.dataset.k = key;
      ban.innerHTML = `${cardHTML(b.card)}<div class="txt"><div class="who"><b>${esc(nameOf(b.pid))}</b>, ${esc(label(g.top))} kartına köprü kurdu (${esc(b.typeName.toLowerCase())})</div><blockquote>${esc(b.text)}</blockquote>${bridgeWhen(g.top, b.card)}<div class="row">${actions}</div></div>`;
      ban.querySelectorAll('[data-a]').forEach(
        (x) =>
          (x.onclick = () => {
            const a = x.dataset.a;
            if (a === 'vok') act({ type: 'verdictOk' });
            else if (a === 'challenge') act({ type: 'challenge' });
            else if (a.startsWith('ch:')) act({ type: 'challenge', as: a.slice(3) });
            else if (a.startsWith('ref')) act({ type: 'referee', valid: a === 'ref1' });
            else act({ type: 'vote', valid: a === 'v1' });
          })
      );
    }
    ban.classList.remove('hidden');
  }

  function renderServerModals() {
    const g = S.game;
    const myId = S.me.id;
    let key = null, html = null, bind = null;
    if (g.phase === 'quiz' && g.quiz && g.quiz.pid === myId && g.quiz.q) {
      key = 'quiz:' + g.quiz.deadline;
      const why = g.quiz.reason === 'hira' ? 'Hira Tefekkürü. Doğru cevaplarsan 1 kart çekip tekrar oynarsın.' : g.quiz.reason === 'kampus' ? `Kampüs UNO: ${g.quiz.card ? esc(label(g.quiz.card)) + ' kartın' : 'Kartın'} masaya gitmeden önce soruyu cevapla. Doğruysa altın kazanırsın; yanlışsa kart yine gider ama bir sonraki turunu beklersin.` : 'Hilfülfudul cezası. Doğru cevaplarsan her +4 için yalnızca 1 kart çekersin.';
      html = `<p class="muted small">${why}</p><p class="question">${esc(g.quiz.q)}</p><div class="qtimer"><div id="qbar"></div></div><div class="opts">${g.quiz.options
        .map((o, i) => `<button data-i="${i}"><span class="letter">${'ABCD'[i]}</span>${esc(o)}</button>`)
        .join('')}</div>`;
      bind = (box) => box.querySelectorAll('[data-i]').forEach((b) => (b.onclick = () => act({ type: 'answer', choice: Number(b.dataset.i) })));
    } else if (g.phase === 'erkam' && g.erkam && g.erkam.pid === myId && g.erkam.cards) {
      key = 'erkam:' + g.erkam.deadline;
      html = `<h3>Erkam'ın Evi</h3><p class="muted">Destenin üstündeki üç kart bunlar. Birini al, kalanlar destenin altına gider.</p><div class="cards-row">${g.erkam.cards
        .map((c, i) => cardHTML(c, '', `data-i="${i}"`))
        .join('')}</div>`;
      bind = (box) => box.querySelectorAll('[data-i]').forEach((b) => (b.onclick = () => act({ type: 'erkam', index: Number(b.dataset.i) })));
    } else if (g.phase === 'over' && g.winner) {
      key = 'over:' + g.winner.id + ':' + g.log[g.log.length - 1]?.t + ':' + S.room.members.map((m) => m.score).join(',');
      const w = g.winner;
      const back = S.room.local ? 'Menüye dön' : 'Lobiye dön';
      const iWon = !S.room.teams && (w.id === S.me.id || (w.team && w.team.includes(S.me.id)));
      const notes = notesFor(g) || {}; // önce görevler: toplam altın görev ödülünü de göstersin
      const head = w.team ? `${esc(w.teamName)} takımı kazandı (${w.team.map((id) => esc(nameOf(id))).join(' ve ')})` : w.id === S.me.id && !S.room.teams ? 'Eli kazandın' : esc(nameOf(w.id)) + ' eli kazandı';
      const winIds = w.team || [w.id];
      html = `<div class="win-avs">${winIds.map((id) => avatarOf(id, 'hero celebrate')).join('')}</div><h3>${head}</h3>
        <p class="muted">${w.team ? 'Rakip takımın' : 'Diğerlerinin'} elinde kalan kartlar ${w.points} puan etti.</p>${rewardHTML(g, iWon)}${questDoneHTML(notes.quests)}${learnSummaryHTML(g)}${scoresTable(w.id)}
        ${isHost() ? `<div class="row"><button class="btn primary" id="nextRound">Yeni el</button><button class="btn" id="toLobby">${back}</button></div>` : '<p class="muted">Yeni eli oda kurucusu başlatacak.</p>'}`;
      bind = (box) => {
        const nr = box.querySelector('#nextRound');
        if (nr) nr.onclick = () => send('start');
        const tl = box.querySelector('#toLobby');
        if (tl) tl.onclick = () => send('toLobby');
      };
    }
    if (localModal) return;
    if (key) {
      if (key !== serverModalKey) {
        openModal(html, { key });
        bind($('#modalBox'));
      }
    } else if (serverModalKey) {
      closeModal();
    }
  }

  // El bitince ödül: bir kez hesaplanır, pencere yeniden çizilse de aynı sonuç gösterilir.
  const rewardCache = {};
  function rewardHTML(g, won) {
    if (S.room.teams || !myPlayer()) return '';
    if (!rewardCache[g.gid]) rewardCache[g.gid] = Prof.reward({ gid: g.gid, won, mode: g.mode, stats: g.myStats }) || { seen: true };
    const r = rewardCache[g.gid];
    if (r.seen) return '';
    const lg = Prof.league();
    return `<div class="reward">
      <div class="rw-top"><span class="gold"><i class="coin"></i>+${r.gold} altın</span><span class="xp">+${r.xp} XP</span><span class="cup" style="--lc:${lg.color}"><i class="trophy"></i>${r.cups >= 0 ? '+' : ''}${r.cups} kupa</span></div>
      <p class="muted small">${r.lines.map(([t, v]) => `${esc(t)} +${v}`).join(' · ')}</p>
      ${r.levelUp ? `<p class="rw-level">Seviye atladın: ${r.levelUp}. seviye, ${esc(Prof.title(r.levelUp))}! +${r.levelGold} altın</p>` : ''}
      ${r.badges.map((b) => `<p class="rw-badge"><i class="trophy"></i> Yeni kupa: <b>${esc(b.name)}</b> (+${b.gold} altın)</p>`).join('')}
      <p class="muted small">Toplam: ${Prof.get().gold} altın · ${Prof.get().cups} kupa (${esc(lg.name)})</p>
    </div>`;
  }

  let charPreview = null;
  function openChars() {
    renderChars();
    show('chars');
    $('#chars').scrollTop = 0;
  }
  function renderChars() {
    const P = Prof.get();
    const sel = charPreview || P.avatar;
    const c = Chars.byId(sel) || Chars.LIST[0];
    const owned = P.owned.includes(c.id);
    // USB kopyasında (file://) tarayıcı .glb dosyasını okuyamaz; orada 3B yerine resmi göster.
    const can3d = c.model && location.protocol !== 'file:';
    const hero = !can3d && c.poster
      ? `<img class="mv" src="${esc(c.poster)}" alt="${esc(c.name)}" />`
      : can3d
      ? `<model-viewer src="${esc(c.model)}" ${c.poster ? `poster="${esc(c.poster)}"` : ''} camera-controls disable-zoom auto-rotate auto-rotate-delay="2500" rotation-per-second="18deg" camera-orbit="150deg 78deg auto" shadow-intensity="1" shadow-softness="0.8" exposure="1.05" interaction-prompt="none" class="mv" alt="${esc(c.name)}"></model-viewer>`
      : Chars.avatarHTML(c.id, '', 'hero');
    if (can3d) loadModelViewer();
    const oldMv = $('#charsBody .ch-stage model-viewer');
    $('#charsBody').innerHTML = `
      <div class="char-hero">
        <div class="ch-stage">${hero}</div>
        <div class="ch-info">
          <h3>${esc(c.name)}${c.legend ? ' <span class="legend-tag">Efsane</span>' : ''}${c.model ? ' <span class="legend-tag d3">3B</span>' : ''}</h3>
          <p>${esc(c.desc)}</p>${can3d ? '<p class="muted small">Karakteri parmağınla ya da fareyle çevirebilirsin.</p>' : ''}
          <div class="row">${owned
            ? P.avatar === c.id ? '<span class="tag">Seçili karakterin</span>' : `<button class="btn primary" data-pick="${c.id}">Bu karakteri seç</button>`
            : `<button class="btn primary" data-buy="${c.id}" ${P.gold < c.price ? 'disabled' : ''}><i class="coin"></i> ${c.price} altına al</button>${P.gold < c.price ? `<span class="muted small">${c.price - P.gold} altın daha lazım.</span>` : ''}`}</div>
        </div>
        <div class="ch-wallet"><span class="gold"><i class="coin"></i>${P.gold}</span><small>altının var</small></div>
      </div>
      ${charStoryHTML(c)}
      <div class="char-grid">${Chars.LIST.map((x) => {
        const own = P.owned.includes(x.id);
        const qs = own ? Prof.questState(x.id).step : 0;
        return `<button class="char-card ${x.id === sel ? 'sel' : ''} ${own ? 'own' : 'locked'}" data-c="${x.id}">${Chars.avatarHTML(x.id, '', 'md')}<b>${esc(x.name)}</b><small>${P.avatar === x.id ? 'Seçili' : own ? 'Senin' : `<i class="coin"></i>${x.price}`}${own ? ` · ${qs}/3 görev` : ''}</small></button>`;
      }).join('')}</div>
      <p class="muted small">Altın nasıl kazanılır? Her elde 10, her doğru cevapta 5, her geçerli köprüde 8, kazandığın elde 40 altın. Seviye atlayınca ve kupa kazanınca da altın gelir.</p>`;
    $('#charsBody').querySelectorAll('[data-c]').forEach((b) => (b.onclick = () => ((charPreview = b.dataset.c), renderChars())));
    bindStory($('#charsBody'), c);
    const mv = $('#charsBody .ch-stage model-viewer');
    Fx.bindMv(mv);
    // Yeni karakter sahneye gelince bir kez zıplar.
    if (mv && (!oldMv || oldMv.getAttribute('src') !== mv.getAttribute('src'))) mv.addEventListener('load', () => Fx.mvHop(mv), { once: true });
    const pick = $('#charsBody').querySelector('[data-pick]');
    if (pick) pick.onclick = () => (Prof.select(pick.dataset.pick), (charPreview = null), renderChars(), Fx.mvHop($('#charsBody .ch-stage model-viewer')), toast('Karakterin değişti.'));
    const buy = $('#charsBody').querySelector('[data-buy]');
    if (buy) buy.onclick = async () => {
      const ch = Chars.byId(buy.dataset.buy);
      if (!(await confirmBox(`${ch.name} alınsın mı?`, `${ch.price} altın harcanacak. Kalan: ${Prof.get().gold - ch.price} altın.`, 'Satın al'))) return;
      const r = Prof.buy(ch.id, ch.price);
      if (!r.ok) return toast(r.msg, true);
      charPreview = null;
      renderChars();
      toast(`${ch.name} artık senin!` + (r.badges && r.badges.length ? ` Yeni kupa: ${r.badges.map((b) => b.name).join(', ')}.` : ''));
    };
  }
  // ---------- karakter hikâyesi, görevler, kupa yolu ----------
  function say(text) {
    if (!window.speechSynthesis) return toast('Bu cihaz sesli okumayı desteklemiyor.', true);
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'tr-TR';
    u.rate = 0.95;
    const v = speechSynthesis.getVoices().find((x) => /^tr/i.test(x.lang));
    if (v) u.voice = v;
    speechSynthesis.speak(u);
  }
  const qbar = (prog, n) => `<span class="qbar"><i style="width:${Math.round((100 * Math.min(prog, n)) / n)}%"></i></span>`;
  function charStoryHTML(c) {
    const P = Prof.get();
    const owned = P.owned.includes(c.id);
    const st = Prof.questState(c.id);
    const chapters = c.story
      .map((ch, i) => {
        const open = owned ? i <= st.step : i === 0;
        return open
          ? `<article class="chap"><header><span class="chap-n">${i + 1}. bölüm</span><b>${esc(ch.t)}</b><button class="btn ghost small" data-say="${i}">Dinle</button></header><p>${esc(ch.x)}</p></article>`
          : `<article class="chap locked"><header><span class="chap-n">${i + 1}. bölüm</span><b>${esc(ch.t)}</b></header><p>${owned ? `${i}. görevi tamamlayınca açılır.` : 'Karakteri alınca hikâyenin devamı açılır.'}</p></article>`;
      })
      .join('');
    const quests = c.quests
      .map((q, i) => {
        const done = owned && i < st.step;
        const cur = owned && i === st.step;
        const prog = done ? q.n : cur ? (q.goal.t === 'seenTotal' ? Math.min(q.n, P.seen.length) : st.prog) : 0;
        return `<li class="qst ${done ? 'done' : cur ? 'cur' : 'locked'}"><span class="qst-mark">${done ? '✓' : i + 1}</span><div><b>${esc(q.text)}</b>${qbar(prog, q.n)}<small>${prog}/${q.n}${i + 1 < c.story.length ? ` · ${i + 2}. bölümü açar` : ''}</small></div><span class="gold"><i class="coin"></i>${q.gold}</span></li>`;
      })
      .join('');
    const note = !owned
      ? 'Görevler karakteri alınca başlar.'
      : st.step >= c.quests.length
      ? 'Bütün görevleri bitirdin; hikâyenin tamamı açık!'
      : P.avatar === c.id
      ? 'Bu karakterle oynadıkça görevi ilerler.'
      : 'Görevin ilerlemesi için bu karakteri seç.';
    return `<div class="char-story"><p class="ch-role"><b>Amacı:</b> ${esc(c.role)}</p><h4>Hikâyesi</h4><div class="chaps">${chapters}</div><h4>Görevleri</h4><ol class="qsts">${quests}</ol><p class="muted small">${note}</p></div>`;
  }
  function bindStory(root, c) {
    root.querySelectorAll('[data-say]').forEach((b) => (b.onclick = () => {
      const ch = c.story[Number(b.dataset.say)];
      say(`${ch.t}. ${ch.x}`);
    }));
  }

  function openQuests() {
    const P = Prof.get();
    const daily = Prof.dailyList();
    const c = Chars.byId(P.avatar) || Chars.LIST[0];
    const owned = Chars.LIST.filter((x) => P.owned.includes(x.id));
    $('#questsBody').innerHTML = `
      <section class="q-sec"><h3>Günlük görevler</h3><p class="muted small">Her gün üç yeni görev. Ödül görev bitince kendiliğinden gelir.</p>
        <ol class="qsts">${daily.map((q, i) => `<li class="qst ${q.done ? 'done' : 'cur'}"><span class="qst-mark">${q.done ? '✓' : i + 1}</span><div><b>${esc(q.text)}</b>${qbar(q.prog, q.n)}<small>${q.prog}/${q.n}</small></div><span class="gold"><i class="coin"></i>${q.gold}</span></li>`).join('')}</ol></section>
      <section class="q-sec"><h3>${esc(c.name)} ile görevler</h3>${charStoryHTML(c).replace('<div class="char-story">', '<div class="char-story compact">')}</section>
      <section class="q-sec"><h3>Bütün karakterlerin</h3><div class="q-chars">${owned
        .map((x) => {
          const st = Prof.questState(x.id);
          return `<button class="q-char" data-c="${x.id}">${Chars.avatarHTML(x.id, '', 'md')}<b>${esc(x.name)}</b>${qbar(st.step, x.quests.length)}<small>${st.step}/${x.quests.length} görev · ${Math.min(st.step + 1, x.story.length)}/${x.story.length} bölüm</small></button>`;
        })
        .join('')}</div><p class="muted small">Yeni karakterleri altınla ya da Kupa Yolu’nda kazanırsın.</p></section>`;
    bindStory($('#questsBody'), c);
    $('#questsBody').querySelectorAll('[data-c]').forEach((b) => (b.onclick = () => ((charPreview = b.dataset.c), openChars())));
    show('quests');
    $('#quests').scrollTop = 0;
  }

  function openRoad() {
    const P = Prof.get();
    const L = Prof.level();
    const lg = Prof.league();
    const road = Prof.ROAD;
    const next = road.find((r) => P.best < r.at);
    const item = (r) => {
      const got = P.road.includes(r.at);
      const ready = !got && P.best >= r.at;
      const ch = r.char && Chars.byId(r.char);
      const reward = ch && !P.owned.includes(ch.id) || (ch && got)
        ? `${Chars.avatarHTML(ch.id, '', 'md')}<span><b>${esc(ch.name)}</b><small>karakter</small></span>`
        : `<i class="coin big"></i><span><b>${r.gold} altın</b>${ch ? `<small>${esc(ch.name)} zaten sende</small>` : ''}</span>`;
      return `<li class="rd ${got ? 'got' : ready ? 'ready' : 'lock'}"><span class="rd-at"><i class="trophy"></i>${r.at}</span><div class="rd-rw">${reward}${r.league ? `<span class="rd-lg">${esc(r.league)} ligi</span>` : ''}</div>${ready ? `<button class="btn primary small" data-claim="${r.at}">Al</button>` : got ? '<span class="rd-ok">Alındı</span>' : `<span class="rd-left">${r.at - P.best} kupa kaldı</span>`}</li>`;
    };
    $('#roadBody').innerHTML = `
      <div class="league" style="--lc:${lg.color}"><i class="trophy big"></i><div><b>${P.cups} kupa · ${esc(lg.name)}</b><small>En yüksek: ${P.best} kupa. ${next ? `Sonraki ödül ${next.at} kupada.` : 'Bütün ödülleri açtın!'} Kazandığın her el +30, kaybettiğin her el −10 kupa.</small></div></div>
      <ol class="road">${road.map(item).join('')}</ol>
      <h3>Rütbeler</h3>
      <p class="muted small">Ligler kupanla, unvanlar seviyenle yükselir. Seviye için XP; her el, doğru cevap, köprü ve soru çalışma XP getirir.</p>
      <div class="leagues">${Prof.LEAGUES.map(([at, name, color]) => `<span class="lg ${P.cups >= at ? 'on' : ''}" style="--lc:${color}"><i class="trophy"></i>${esc(name)}<small>${at}</small></span>`).join('')}</div>
      <div class="titles">${[[1, 'Çırak'], [3, 'Talebe'], [5, 'Kervancı'], [8, 'Kâtip'], [12, 'Âlim'], [16, 'Siyer Üstadı']].map(([lv, t]) => `<span class="ttl ${L.level >= lv ? 'on' : ''}"><b>${esc(t)}</b><small>${lv}. seviye</small></span>`).join('')}</div>`;
    $('#roadBody').querySelectorAll('[data-claim]').forEach((b) => (b.onclick = () => {
      const r = Prof.claimRoad(Number(b.dataset.claim));
      if (!r) return;
      toast(r.char ? `Yeni karakter: ${Chars.byId(r.char).name}!` : `+${r.gold} altın!`);
      openRoad();
    }));
    show('road');
  }

  // El sonunda görev ve hikâye bildirimleri.
  const notesCache = {};
  function notesFor(g) {
    if (notesCache[g.gid]) return notesCache[g.gid];
    if (!g.journal || S.room.teams || !myPlayer()) return null;
    const w = g.winner;
    const won = !!w && (w.id === S.me.id || (w.team && w.team.includes(S.me.id)));
    return (notesCache[g.gid] = Prof.noteGame(g.gid, g.journal, S.me.id, { won, mode: g.mode }) || { fresh: [], badges: [], quests: [] });
  }
  const questDoneHTML = (list) =>
    list && list.length
      ? `<div class="quest-done">${list
          .map((q) => `<p><i class="coin"></i><b>Görev tamam:</b> ${esc(q.text)} <span class="gold">+${q.gold}</span>${q.chapter ? `<br /><small>${esc(q.char)} hikâyesinin yeni bölümü açıldı: “${esc(q.chapter)}”</small>` : q.last ? `<br /><small>${esc(q.char)} ile bütün görevleri bitirdin!</small>` : ''}</p>`)
          .join('')}</div>`
      : '';

  // 3B karakterler için model-viewer yalnızca gerektiğinde yüklenir.
  // (Lobi bunu dosyanın başında çağırdığı için durum değişkeni yerine DOM'a bakılır.)
  function loadModelViewer() {
    if (customElements.get('model-viewer') || document.getElementById('mvScript')) return;
    const sc = document.createElement('script');
    sc.id = 'mvScript';
    sc.src = 'vendor/model-viewer.min.js';
    document.head.appendChild(sc);
  }

  function openCups() {
    const P = Prof.get();
    const L = Prof.level();
    const lg = Prof.league();
    const st = P.stats;
    $('#cupsBody').innerHTML = `
      <div class="cup-head">
        ${Chars.avatarHTML(P.avatar, '', 'hero')}
        <div>
          <h3>${esc(getStoredName() || 'Oyuncu')}</h3>
          <p><b>Seviye ${L.level}</b> · ${esc(Prof.title(L.level))}</p>
          <span class="xpbar wide"><i style="width:${Math.round((L.into / L.need) * 100)}%"></i></span>
          <p class="muted small">Sonraki seviyeye ${L.need - L.into} XP</p>
        </div>
      </div>
      <div class="league" style="--lc:${lg.color}"><i class="trophy big"></i><div><b>${P.cups} kupa · ${esc(lg.name)}</b><small>${lg.next ? `${esc(lg.next.name)} için ${lg.next.at - P.cups} kupa daha. Kazandığın her el +30, kaybettiğin her el -10 kupa.` : 'En yüksek ligdesin!'}</small></div></div>
      <div class="leagues">${Prof.LEAGUES.map(([at, name, color]) => `<span class="lg ${P.cups >= at ? 'on' : ''}" style="--lc:${color}"><i class="trophy"></i>${esc(name)}<small>${at}</small></span>`).join('')}</div>
      <h3>Kupalar <span class="muted small">(${Object.keys(P.badges).length}/${Prof.BADGES.length})</span></h3>
      <div class="badges">${Prof.BADGES.map((b) => `<div class="badge ${P.badges[b.id] ? 'on' : ''}"><i class="trophy"></i><b>${esc(b.name)}</b><small>${esc(b.desc)}</small><span class="gold"><i class="coin"></i>${b.gold}</span></div>`).join('')}</div>
      <h3>İstatistikler</h3>
      <p class="muted">${st.games} el oynadın, ${st.wins} el kazandın. ${st.correct} soruyu doğru bildin, ${st.bridges} köprün geçerli sayıldı, ${st.combos} kombo yaptın.</p>`;
    show('cups');
    $('#cups').scrollTop = 0;
  }

  setInterval(() => {
    const bar = $('#timerBar div');
    $('#timerBar').classList.toggle('on', !!timerSpec && screen === 'game');
    if (!timerSpec) return (bar.style.width = '0');
    const left = Math.max(0, timerSpec.deadline - now());
    const pct = Math.min(100, (left / timerSpec.total) * 100);
    bar.style.width = pct + '%';
    const q = document.getElementById('qbar');
    if (q) q.style.width = pct + '%';
  }, 200);

  function onState(st) {
    // Ayrıldığımız bağlantıdan gelen geç durumları yok say.
    if (!mode || (mode === 'local') !== !!st.room.local) return;
    offset = st.now - Date.now();
    const wasGame = S && S.game;
    S = st;
    code = st.room.local ? null : st.room.code;
    if (st.game) renderGame();
    else {
      if (wasGame) {
        closeModal();
        $('#bridgeBanner').classList.add('hidden');
        $('#learnBanner').classList.add('hidden');
      }
      renderLobby();
    }
  }
  window.addEventListener('resize', () => S && S.game && screen === 'game' && renderGame());

  // Android geri tuşu: true dönerse uygulama içinde işlendi, false ise uygulama kapanır.
  window.siyerBack = () => {
    if (!$('#rules').classList.contains('hidden')) {
      $('#rules').classList.add('hidden');
      return true;
    }
    if (localModal && localModal.done) {
      localModal.done(null);
      return true;
    }
    if ($('#side').classList.contains('open')) {
      $('#side').classList.remove('open');
      return true;
    }
    if (screen === 'game') {
      $('#leaveGame').onclick();
      return true;
    }
    if (screen === 'lobby') {
      leaveTable();
      return true;
    }
    if (screen !== 'menu') {
      show('menu');
      return true;
    }
    return false;
  };
})();
