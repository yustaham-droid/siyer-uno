// SİYER-UNO oyun motoru (sunucu tarafı, yetkili durum).
const { COLORS, COLOR_TR, BELT_TR, buildDeck } = require('./cards');
const QUESTIONS = require('./questions.json');
const referee = require('./referee');
const quizgen = require('./quizgen');

const BRIDGE_WINDOW_MS = 8000;  // "Senet göster!" için süre
const VOTE_MS = 20000;          // oylama süresi
const VERDICT_MS = 7000;        // akıllı hakemin kararını herkes okusun diye bekleme
const QUIZ_MS = 25000;
const ERKAM_MS = 20000;
const SPEED_TURN_MS = 10000;    // Hız Modu
const BOT_DELAY_MS = 1300;

// Oyun modları (kılavuzdaki 4 mod + Kampüs UNO). Hepsi aynı desteyle oynanır.
const MODES = {
  klasik: { name: 'Klasik', short: 'Standart kurallar.', desc: 'Renk ya da sayı eşleştir, uymayan kartı Siyer Köprüsü ile bağla.' },
  turbo: { name: 'Klasik Turbo', short: 'Hız + kombo.', desc: 'Her hamleye 10 saniye. Elindeki aynı sayıdaki kartları tek seferde atabilirsin (kombo); en üstteki kartın rengi geçerli olur.' },
  kaos: { name: '0 ve 7 Kaosu', short: 'Eller el değiştirir.', desc: '0 atılınca herkes elini oyun yönündeki yanındakine verir. 7 atan, seçtiği oyuncuyla elini takas eder.' },
  zaman: { name: 'Zaman Tüneli', short: 'Tarihte ileri git.', desc: 'Rengi ya da sayısı tutmasa da Açık Yol’daki olaydan SONRA yaşanmış bir olayın kartını oynayabilirsin. Geçmişe dönemezsin.' },
  ensar: { name: 'Ensar ve Muhacir', short: '2 kişilik takımlar.', desc: 'Karşılıklı oturan iki oyuncu takım olur ve eşinin kartlarını görür. Takımdan biri elini bitirince takım kazanır. 4 ya da 6 oyuncuyla oynanır.' },
  kampus: { name: 'Kampüs UNO', short: 'Her sayı kartında soru.', desc: 'Sayı kartı atan önce bir soruyu cevaplar. Doğruysa kart geçer; yanlışsa kart yine geçer ama bir sonraki turunu beklersin. Sorular hazır bankadan ve kartlardan üretilir.' },
};
const TEAM_NAMES = ['Ensar', 'Muhacir'];
const keyOf = (c) => (c.kind === 'number' ? c.name : 'k:' + c.kind);

const shuffle = (a) => {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

const BRIDGE_TYPES = {
  chrono: 'Kronoloji köprüsü',
  cause: 'Sebep-sonuç köprüsü',
  common: 'Ortak kişi/mekân köprüsü',
};

class GameError extends Error {}

class Game {
  /**
   * players: [{id, name, bot}]
   * opts: {bonus, speed, smartRef}
   */
  constructor(players, opts = {}) {
    this.opts = { bonus: true, speed: false, ...opts };
    this.players = players.map((p) => ({ id: p.id, name: p.name, bot: !!p.bot }));
    this.mode = MODES[this.opts.mode] ? this.opts.mode : 'klasik';
    const ensarFallback = this.mode === 'ensar' && (players.length < 4 || players.length % 2 === 1);
    if (ensarFallback) this.mode = 'klasik';
    if (this.mode === 'turbo') this.opts.speed = true;
    this.gid = Math.random().toString(36).slice(2, 10);
    this.stats = {};
    for (const p of this.players) this.stats[p.id] = { correct: 0, wrong: 0, bridgeOk: 0, bridgeBad: 0, combo: 0 };
    const copies = players.length >= 5 ? 2 : 1;
    this.deck = shuffle(buildDeck({ bonus: this.opts.bonus, copies }));
    this.discard = [];
    this.hands = {};
    this.shields = new Set();
    this.saidOku = new Set();
    this.waitNext = new Set(); // Kampüs UNO: yanlış cevap verenler bir tur bekler
    // Öğrenme defteri: el bitince "bu elde öğrendiklerin" özeti için.
    this.journal = { events: [], quizzes: [], bridges: [], played: [] };
    this.dir = 1;
    this.cur = Math.floor(Math.random() * this.players.length);
    this.pending = { amount: 0, kind: null, plus4Count: 0 };
    this.phase = 'play';
    this.drawnCardId = null;
    this.log = [];
    this.quiz = null;
    this.erkam = null;
    this.bridge = null;
    this.winner = null;
    this.privateEvents = []; // {to, type, data}
    this.lastPlay = null;     // {pid, cardId}
    this.version = 0;
    this.usedQuestions = [];
    this.hasReferee = false; // sunucu ayarlar: odada öğretmen-hakem varsa

    for (const p of this.players) this.hands[p.id] = this.drawN(7);

    // Açılış: sayı kartı gelene kadar değil, kılavuz gereği özel kart da açılabilir.
    let first = this.deck.pop();
    // Renksiz/bonus kartla açılırsa desteye geri koyup yeniden çek (renk belirsiz kalmasın).
    while (first.wild || first.bonus) {
      this.deck.unshift(first);
      first = this.deck.pop();
    }
    this.discard.push(first);
    this.noteCard(first);
    if (ensarFallback) this.addLog('Ensar ve Muhacir için 4 ya da 6 oyuncu gerekir; klasik kurallarla oynanıyor.');
    else if (this.mode !== 'klasik') this.addLog(`Mod: ${MODES[this.mode].name}. ${MODES[this.mode].desc}`);
    this.activeColor = first.color;
    this.activeSym = this.symOf(first);
    this.addLog(`Açık Yol ${this.cardLabel(first)} ile açıldı.`, { card: first.img });
    // Açılışta özel kart geldiyse etkisi ilk oyuncudan itibaren uygulanır.
    if (first.kind === 'plus2') {
      this.pending = { amount: 2, kind: 'plus2', plus4Count: 0 };
    } else if (first.kind === 'skip') {
      this.addLog(`${this.curPlayer().name} 3 Gün Vefa yüzünden bir tur bekliyor.`);
      this.advance(1);
    } else if (first.kind === 'reverse') {
      this.dir = -1;
    }
    this.onTurnStart();
  }

  // ---------- yardımcılar ----------
  symOf(card) {
    return card.kind === 'number' ? `n${card.value}` : card.kind;
  }
  cardLabel(c) {
    if (c.kind === 'number') return `${COLOR_TR[c.color]} ${c.value}, ${c.name}`;
    if (c.color) return `${COLOR_TR[c.color]} ${c.name}`;
    return c.name;
  }
  addLog(text, extra = {}) {
    this.log.push({ t: Date.now(), text, ...extra });
    if (this.log.length > 80) this.log.shift();
  }
  player(id) {
    return this.players.find((p) => p.id === id);
  }
  curPlayer() {
    return this.players[this.cur];
  }
  // Ensar ve Muhacir: karşılıklı oturanlar (0-2-4 ve 1-3-5) aynı takım.
  teamOf(id) {
    return this.mode === 'ensar' ? this.idx(id) % 2 : null;
  }
  mates(id) {
    const t = this.teamOf(id);
    return t === null ? [] : this.players.filter((p) => p.id !== id && this.teamOf(p.id) === t);
  }
  rivals(id) {
    const t = this.teamOf(id);
    return this.players.filter((p) => p.id !== id && (t === null || this.teamOf(p.id) !== t));
  }
  // Zaman Tüneli: kart, Açık Yol'daki olaydan sonra mı yaşandı?
  laterThanTop(card) {
    const a = referee.KB[keyOf(this.topCard())], b = referee.KB[keyOf(card)];
    return !!a && !!b && b.years[0] > a.years[1];
  }
  idx(id) {
    return this.players.findIndex((p) => p.id === id);
  }
  nextIdx(steps = 1) {
    const n = this.players.length;
    return (((this.cur + this.dir * steps) % n) + n) % n;
  }
  refill() {
    if (this.deck.length > 0) return;
    if (this.discard.length <= 1) return;
    const top = this.discard.pop();
    this.deck = shuffle(this.discard);
    this.discard = [top];
    this.addLog('Kervan Destesi bitti. Açık Yol karıştırılıp yeni deste yapıldı.');
  }
  drawN(n) {
    const out = [];
    for (let i = 0; i < n; i++) {
      this.refill();
      if (this.deck.length === 0) break;
      out.push(this.deck.pop());
    }
    return out;
  }
  give(pid, n) {
    const cards = this.drawN(n);
    this.hands[pid].push(...cards);
    if (this.hands[pid].length > 1) this.saidOku.delete(pid);
    return cards;
  }
  question() {
    // Soruların bir kısmı kartlardan üretilir (kronoloji, tarih, hikâye); Kampüs UNO'da daha çok.
    if (Math.random() < (this.mode === 'kampus' ? 0.45 : 0.3)) {
      const g = quizgen.make();
      if (g) {
        const options = shuffle([g.a, ...g.wrong.slice(0, 3)]);
        return { q: g.q, options, answer: options.indexOf(g.a), exp: g.exp || '' };
      }
    }
    if (this.usedQuestions.length >= QUESTIONS.length) this.usedQuestions = [];
    let i;
    do i = Math.floor(Math.random() * QUESTIONS.length);
    while (this.usedQuestions.includes(i));
    this.usedQuestions.push(i);
    const q = QUESTIONS[i];
    const options = shuffle([q.a, ...q.wrong.slice(0, 3)]);
    return { q: q.q, options, answer: options.indexOf(q.a), exp: q.exp || '', src: q.src || '' };
  }

  isPlayable(card) {
    if (this.pending.amount > 0) {
      if (card.kind === 'mekke' || card.kind === 'hilm' || card.kind === 'plus4') return true;
      if (card.kind === 'plus2' && this.pending.kind === 'plus2') return true;
      return false;
    }
    if (card.wild || card.bonus) return card.kind !== 'isra' || false;
    if (card.color === this.activeColor) return true;
    if (this.mode === 'zaman' && card.kind === 'number' && this.laterThanTop(card)) return true;
    return this.symOf(card) === this.activeSym;
  }
  canBridge(card) {
    return this.pending.amount === 0 && !!card.color && !this.isPlayable(card);
  }
  topCard() {
    return this.discard[this.discard.length - 1];
  }

  // ---------- tur akışı ----------
  advance(steps) {
    this.cur = this.nextIdx(steps);
    this.drawnCardId = null;
  }
  onTurnStart() {
    this.drawnCardId = null;
    // Kampüs UNO'da yanlış cevap veren bir tur bekler (bekleyen ceza yoksa).
    for (let i = 0; i < this.players.length && this.pending.amount === 0 && this.waitNext.has(this.curPlayer().id); i++) {
      this.waitNext.delete(this.curPlayer().id);
      this.addLog(`${this.curPlayer().name} yanlış cevap yüzünden bu turu bekliyor.`);
      this.advance(1);
    }
    const p = this.curPlayer();
    if (this.pending.amount > 0 && this.shields.has(p.id)) {
      this.shields.delete(p.id);
      this.addLog(`Hılm Kalkanı, ${p.name} oyuncusuna gelen ${this.pending.amount} kartlık cezayı karşıladı.`);
      this.pending = { amount: 0, kind: null, plus4Count: 0 };
    }
    this.turnDeadline = this.opts.speed ? Date.now() + SPEED_TURN_MS : null;
    this.botAt = p.bot ? Date.now() + BOT_DELAY_MS : null;
  }
  endTurn(steps = 1) {
    if (this.checkWin()) return;
    this.advance(steps);
    this.phase = 'play';
    this.onTurnStart();
  }
  checkWin() {
    for (const p of this.players) {
      if (this.hands[p.id].length === 0) {
        this.finish(p.id);
        return true;
      }
    }
    return false;
  }
  finish(pid) {
    this.phase = 'over';
    let pts = 0;
    const breakdown = {};
    for (const p of this.players) {
      const s = this.hands[p.id].reduce((a, c) => a + c.points, 0);
      breakdown[p.id] = s;
      pts += s;
    }
    if (this.mode === 'ensar') {
      const team = [pid, ...this.mates(pid).map((p) => p.id)];
      pts = this.players.filter((p) => !team.includes(p.id)).reduce((a, p) => a + breakdown[p.id], 0);
      this.winner = { id: pid, points: pts, breakdown, team, teamName: TEAM_NAMES[this.teamOf(pid)] };
      this.addLog(`${this.player(pid).name} elini bitirdi. ${TEAM_NAMES[this.teamOf(pid)]} takımı (${team.map((id) => this.player(id).name).join(' ve ')}) kazandı, ${pts} puan.`);
    } else {
      this.winner = { id: pid, points: pts, breakdown };
      this.addLog(`${this.player(pid).name} eli kazandı ve ${pts} puan aldı.`);
    }
    this.quiz = this.erkam = this.bridge = null;
    this.turnDeadline = null;
    this.botAt = null;
  }

  requireTurn(pid) {
    if (this.phase === 'over') throw new GameError('El bitti.');
    if (this.curPlayer().id !== pid) throw new GameError('Sıra sende değil.');
    if (this.phase !== 'play') throw new GameError('Şu an bekleniyor…');
  }
  takeFromHand(pid, cardId) {
    const hand = this.hands[pid];
    const i = hand.findIndex((c) => c.id === cardId);
    if (i < 0) throw new GameError('Kart elinde değil.');
    return hand.splice(i, 1)[0];
  }

  // ---------- eylemler ----------
  play(pid, cardId, opts = {}) {
    this.requireTurn(pid);
    const hand = this.hands[pid];
    const card = hand.find((c) => c.id === cardId);
    if (!card) throw new GameError('Kart elinde değil.');
    if (this.drawnCardId && this.drawnCardId !== cardId) throw new GameError('Çektikten sonra yalnızca çektiğin kartı oynayabilirsin.');
    if (card.kind === 'isra') throw new GameError('İsrâ Yıldızı, elindeki ikiz kartla birlikte oynanır (kartın altındaki İsrâ düğmesi).');

    const bridge = opts.bridge;
    if (!this.isPlayable(card)) {
      if (!bridge) throw new GameError('Bu kart uymuyor. Siyer Köprüsü kurarak oynayabilirsin.');
      if (!this.canBridge(card)) throw new GameError('Bu kart köprüyle oynanamaz.');
      const text = String(bridge.text || '').trim().slice(0, 240);
      if (text.length < 8) throw new GameError('Köprü cümlesi çok kısa.');
      if (opts.combo && opts.combo.length) throw new GameError('Köprüyle kombo yapılamaz.');
      if (!BRIDGE_TYPES[bridge.type]) throw new GameError('Köprü türünü seç.');
      this.validateOpts(pid, card, opts);
      this.takeFromHand(pid, cardId);
      this.phase = 'bridge';
      this.bridge = {
        pid, card, opts, text, type: bridge.type,
        deadline: Date.now() + BRIDGE_WINDOW_MS,
        challenger: null, votes: {},
      };
      this.addLog(`${this.player(pid).name} köprüyle ${this.cardLabel(card)} oynadı: “${text}”`, { card: card.img });
      if (this.opts.smartRef) {
        // Akıllı hakem köprüyü hemen değerlendirir; itiraz beklenmez.
        let v;
        try {
          v = referee.judge(this.topCard(), card, bridge.type, text);
        } catch (e) {
          v = { ok: true, sure: false, reason: 'Hakem bu köprüyü değerlendiremedi, köprü kabul.', tip: '' };
        }
        this.bridge.verdict = v;
        this.bridge.deadline = Date.now() + VERDICT_MS;
        this.addLog(`Akıllı hakem: ${v.ok ? 'geçerli' : 'geçersiz'}. ${v.reason}`);
      }
      this.turnDeadline = null;
      this.botAt = null;
      return;
    }
    this.validateOpts(pid, card, opts);
    const combo = this.comboCards(pid, card, opts.combo);
    this.takeFromHand(pid, cardId);
    for (const c of combo) this.takeFromHand(pid, c.id);
    if (this.mode === 'kampus' && card.kind === 'number') {
      // Kampüs UNO: kart masaya gitmeden önce soru.
      this.phase = 'quiz';
      this.quiz = { pid, reason: 'kampus', card, combo, opts, ...this.question(), deadline: Date.now() + QUIZ_MS };
      this.turnDeadline = null;
      this.botAt = this.player(pid).bot ? Date.now() + BOT_DELAY_MS * 1.5 : null;
      return;
    }
    this.playCards(pid, card, combo, opts);
  }

  // Klasik Turbo: aynı sayıdaki kartlar tek seferde atılır.
  comboCards(pid, card, ids) {
    if (!Array.isArray(ids) || !ids.length) return [];
    if (this.mode !== 'turbo') throw new GameError('Kombo yalnızca Klasik Turbo modunda yapılır.');
    if (card.kind !== 'number') throw new GameError('Kombo yalnızca sayı kartlarıyla yapılır.');
    const hand = this.hands[pid];
    const out = [];
    for (const id of ids) {
      const c = hand.find((x) => x.id === id);
      if (!c || c.id === card.id || out.includes(c)) throw new GameError('Kombo kartı elinde değil.');
      if (c.kind !== 'number' || c.value !== card.value) throw new GameError('Kombodaki kartların hepsi aynı sayıda olmalı.');
      out.push(c);
    }
    return out;
  }
  noteCard(card, pid = null) {
    if (card && card.kind === 'number' && !this.journal.events.includes(card.name)) this.journal.events.push(card.name);
    if (card && pid && this.journal.played.length < 400) this.journal.played.push({ pid, kind: card.kind, name: card.kind === 'number' ? card.name : null });
  }
  playCards(pid, card, combo, opts) {
    if (!combo || !combo.length) return this.applyCard(pid, card, opts);
    const all = [card, ...combo];
    const last = all.pop();
    for (const c of all) this.discard.push(c), this.noteCard(c, pid);
    this.stats[pid].combo++;
    this.addLog(`${this.player(pid).name} kombo yaptı: ${combo.length + 1} tane ${card.value} attı.`);
    this.applyCard(pid, last, opts);
  }

  validateOpts(pid, card, opts) {
    if (['wild', 'plus4', 'mekke'].includes(card.kind) && !COLORS.includes(opts.color)) throw new GameError('Renk seç.');
    if (['elemin', 'kervan'].includes(card.kind)) {
      const t = this.player(opts.target);
      if (!t || t.id === pid) throw new GameError('Bir rakip seç.');
    }
  }

  applyCard(pid, card, opts) {
    const me = this.player(pid);
    this.discard.push(card);
    this.noteCard(card, pid);
    this.lastPlay = { pid, cardId: card.id };
    this.drawnCardId = null;
    this.addLog(`${me.name} oynadı: ${this.cardLabel(card)}`, { card: card.img });

    if (!card.bonus) {
      this.activeColor = card.color || opts.color;
      this.activeSym = this.symOf(card);
    }
    if (card.wild && opts.color) this.addLog(`Yeni renk ${COLOR_TR[opts.color].toLowerCase()} (${BELT_TR[opts.color]}).`);

    switch (card.kind) {
      case 'number':
        if (this.mode === 'kaos' && (card.value === 0 || card.value === 7)) {
          if (this.checkWin()) return;
          if (card.value === 0) this.rotateHands();
          else this.swapHands(pid, opts.target);
        }
        return this.endTurn(1);
      case 'wild':
        return this.endTurn(1);
      case 'plus2':
        this.pending.amount += 2;
        this.pending.kind = 'plus2';
        return this.endTurn(1);
      case 'plus4':
        this.pending.amount += 4;
        this.pending.kind = 'plus4';
        this.pending.plus4Count += 1;
        return this.endTurn(1);
      case 'skip': {
        if (this.checkWin()) return;
        const skipped = this.players[this.nextIdx(1)];
        this.addLog(`${skipped.name} bir tur bekliyor.`);
        return this.endTurn(2);
      }
      case 'reverse':
        this.dir *= -1;
        this.addLog('Oyunun yönü değişti.');
        return this.endTurn(this.players.length === 2 ? 2 : 1);
      case 'mekke':
        if (this.pending.amount > 0) this.addLog(`Genel af ilan edildi, ${this.pending.amount} kartlık ceza silindi.`);
        this.pending = { amount: 0, kind: null, plus4Count: 0 };
        return this.endTurn(1);
      case 'hilm':
        if (this.pending.amount > 0) {
          this.addLog(`Hılm Kalkanı ${this.pending.amount} kartlık cezayı karşıladı.`);
          this.pending = { amount: 0, kind: null, plus4Count: 0 };
        } else {
          this.shields.add(pid);
          this.addLog(`${me.name} Hılm Kalkanı'nı kuşandı. Gelecek ilk ceza ona işlemeyecek.`);
        }
        return this.endTurn(1);
      case 'hira':
        if (this.checkWin()) return;
        this.phase = 'quiz';
        this.quiz = { pid, reason: 'hira', ...this.question(), deadline: Date.now() + QUIZ_MS };
        this.turnDeadline = null;
        this.botAt = me.bot ? Date.now() + BOT_DELAY_MS * 1.5 : null;
        return;
      case 'elemin': {
        const t = this.player(opts.target);
        this.addLog(`${me.name}, El-Emin Mührü ile ${t.name} oyuncusunun eline baktı.`);
        this.privateEvents.push({ to: pid, type: 'reveal', data: { name: t.name, cards: this.hands[t.id].slice() } });
        this.privateEvents.push({ to: t.id, type: 'toast', data: `${me.name} El-Emin Mührü ile elini gördü.` });
        return this.endTurn(1);
      }
      case 'kervan': {
        const t = this.player(opts.target);
        const a = this.hands[pid], b = this.hands[t.id];
        if (a.length && b.length) {
          const ia = Math.floor(Math.random() * a.length), ib = Math.floor(Math.random() * b.length);
          const ca = a[ia], cb = b[ib];
          a[ia] = cb; b[ib] = ca;
          this.privateEvents.push({ to: pid, type: 'toast', data: `Kervan Takası: ${this.cardLabel(ca)} gitti, ${this.cardLabel(cb)} geldi.` });
          this.privateEvents.push({ to: t.id, type: 'toast', data: `${me.name} seninle kart takas etti: ${this.cardLabel(cb)} gitti, ${this.cardLabel(ca)} geldi.` });
        }
        this.addLog(`${me.name} ile ${t.name} körlemesine birer kart takas etti.`);
        return this.endTurn(1);
      }
      case 'erkam': {
        if (this.checkWin()) return;
        const top3 = [];
        for (let i = 0; i < 3; i++) {
          this.refill();
          if (this.deck.length) top3.push(this.deck.pop());
        }
        if (!top3.length) return this.endTurn(1);
        this.phase = 'erkam';
        this.erkam = { pid, cards: top3, deadline: Date.now() + ERKAM_MS };
        this.turnDeadline = null;
        this.botAt = me.bot ? Date.now() + BOT_DELAY_MS : null;
        return;
      }
      case 'huzun': {
        if (this.checkWin()) return;
        const t = this.players[this.nextIdx(1)];
        if (this.shields.has(t.id)) {
          this.shields.delete(t.id);
          this.addLog(`Hılm Kalkanı, ${t.name} oyuncusunu Hüzün Yılı'ndan korudu.`);
          return this.endTurn(1);
        }
        this.give(t.id, 1);
        this.addLog(`Hüzün Yılı: ${t.name} 1 kart çekti ve bir tur bekliyor.`);
        return this.endTurn(2);
      }
      default:
        return this.endTurn(1);
    }
  }

  // 0 ve 7 Kaosu
  rotateHands() {
    const ids = this.players.map((p) => p.id);
    const n = ids.length;
    const old = ids.map((id) => this.hands[id]);
    ids.forEach((id, i) => (this.hands[ids[(((i + this.dir) % n) + n) % n]] = old[i]));
    for (const id of ids) if (this.hands[id].length > 1) this.saidOku.delete(id);
    this.addLog(`0 Kaosu: herkes elini ${this.dir === 1 ? 'saat yönünde' : 'saatin tersi yönünde'} yanındakine verdi.`);
    ids.forEach((id, i) => this.privateEvents.push({ to: id, type: 'toast', data: `0 Kaosu: elin ${this.player(ids[(((i + this.dir) % n) + n) % n]).name} oyuncusuna geçti, ${this.player(ids[(((i - this.dir) % n) + n) % n]).name} oyuncusunun eli sana geldi.` }));
  }
  swapHands(pid, targetId) {
    let t = this.player(targetId);
    if (!t || t.id === pid) t = this.rivals(pid).sort((a, b) => this.hands[a.id].length - this.hands[b.id].length)[0];
    if (!t) return;
    [this.hands[pid], this.hands[t.id]] = [this.hands[t.id], this.hands[pid]];
    for (const id of [pid, t.id]) if (this.hands[id].length > 1) this.saidOku.delete(id);
    this.addLog(`7 Kaosu: ${this.player(pid).name} ile ${t.name} ellerini takas etti.`);
    this.privateEvents.push({ to: t.id, type: 'toast', data: `${this.player(pid).name} 7 attı ve elini seninkiyle değiştirdi.` });
  }

  // İsrâ Yıldızı: sıra beklemeden, ortadaki kartın birebir aynısıyla birlikte.
  isra(pid, israId, dupId, opts = {}) {
    if (this.phase !== 'play') throw new GameError('Şu an bekleniyor…');
    if (this.pending.amount > 0) throw new GameError('Bekleyen ceza varken İsrâ oynanamaz.');
    const hand = this.hands[pid];
    const isra = hand.find((c) => c.id === israId && c.kind === 'isra');
    const dup = hand.find((c) => c.id === dupId);
    if (!isra || !dup) throw new GameError('Kartlar elinde değil.');
    const top = this.topCard();
    if (!dup.color || dup.color !== top.color || dup.kind !== top.kind || dup.value !== top.value)
      throw new GameError('İsrâ için ortadaki kartın birebir aynısı (renk + sayı) gerekir.');
    this.validateOpts(pid, dup, opts);
    this.takeFromHand(pid, israId);
    this.takeFromHand(pid, dupId);
    this.discard.push(isra);
    const jumped = this.curPlayer().id !== pid;
    this.cur = this.idx(pid);
    this.addLog(`${this.player(pid).name} İsrâ Yıldızı ile ${jumped ? 'sırasını beklemeden ' : ''}ikiz kartı oynadı.`, { card: isra.img });
    this.applyCard(pid, dup, opts);
  }

  draw(pid) {
    this.requireTurn(pid);
    if (this.drawnCardId) throw new GameError('Zaten kart çektin; oyna ya da pas geç.');
    const me = this.player(pid);
    if (this.pending.amount > 0) {
      if (this.pending.plus4Count > 0) {
        // Hilfülfudul: doğru cevapta her +4 yalnızca 1 kart sayılır.
        this.phase = 'quiz';
        this.quiz = { pid, reason: 'plus4', ...this.question(), deadline: Date.now() + QUIZ_MS };
        this.turnDeadline = null;
        this.botAt = me.bot ? Date.now() + BOT_DELAY_MS * 1.5 : null;
        return;
      }
      return this.takePenalty(pid, this.pending.amount);
    }
    const [c] = this.give(pid, 1);
    if (!c) {
      this.addLog(`Deste boş, ${me.name} çekemedi ve pas geçti.`);
      return this.endTurn(1);
    }
    this.addLog(`${me.name} 1 kart çekti.`);
    if (this.isPlayable(c) && c.kind !== 'isra') {
      this.drawnCardId = c.id;
      if (me.bot) this.botAt = Date.now() + BOT_DELAY_MS;
    } else {
      this.endTurn(1);
    }
  }
  takePenalty(pid, amount) {
    const me = this.player(pid);
    this.give(pid, amount);
    this.addLog(`${me.name} ceza olarak ${amount} kart çekti, sırası geçti.`);
    this.pending = { amount: 0, kind: null, plus4Count: 0 };
    this.endTurn(1);
  }
  pass(pid) {
    this.requireTurn(pid);
    if (!this.drawnCardId) throw new GameError('Önce kart çekmelisin.');
    this.addLog(`${this.player(pid).name} pas geçti.`);
    this.endTurn(1);
  }

  answer(pid, choice) {
    if (this.phase !== 'quiz' || !this.quiz || this.quiz.pid !== pid) throw new GameError('Sana soru sorulmadı.');
    const q = this.quiz;
    const ok = choice === q.answer;
    const me = this.player(pid);
    this.quiz = null;
    this.phase = 'play';
    this.stats[pid][ok ? 'correct' : 'wrong']++;
    this.addLog(`${me.name} “${q.q}” sorusunu ${ok ? 'doğru' : 'yanlış'} cevapladı. Cevap: ${q.options[q.answer]}.`);
    // Herkes doğru cevabı ve kısa açıklamasını görsün: soru sınıfta öğretici olsun.
    this.lastQuiz = {
      seq: (this.lastQuiz ? this.lastQuiz.seq : 0) + 1, t: Date.now(), pid, q: q.q, ok,
      chosen: choice >= 0 ? q.options[choice] : null, answer: q.options[q.answer], exp: q.exp, src: q.src || '',
    };
    if (this.journal.quizzes.length < 80) this.journal.quizzes.push({ pid, q: q.q, ok, options: q.options, answer: q.answer, chosen: choice, exp: q.exp || '', src: q.src || '' });
    if (q.reason === 'hira') {
      if (ok) {
        this.give(pid, 1);
        this.addLog(`${me.name} 1 kart çekti, tekrar oynuyor.`);
        this.onTurnStart();
      } else {
        this.endTurn(1);
      }
    } else if (q.reason === 'plus4') {
      let amount = this.pending.amount;
      if (ok) amount = Math.max(1, amount - 3 * this.pending.plus4Count);
      this.takePenalty(pid, amount);
    } else if (q.reason === 'kampus') {
      if (!ok) {
        this.waitNext.add(pid);
        this.addLog(`${me.name} yanlış cevap verdi: kartı masaya gitti ama bir sonraki turunu bekleyecek.`);
      }
      this.playCards(pid, q.card, q.combo, q.opts);
    }
  }

  erkamPick(pid, i) {
    if (this.phase !== 'erkam' || !this.erkam || this.erkam.pid !== pid) throw new GameError('Erkam seçimi sende değil.');
    const cards = this.erkam.cards;
    if (!(i >= 0 && i < cards.length)) throw new GameError('Geçersiz seçim.');
    const [picked] = cards.splice(i, 1);
    this.hands[pid].push(picked);
    if (this.hands[pid].length > 1) this.saidOku.delete(pid);
    this.deck.unshift(...cards); // kalanlar destenin altına
    this.privateEvents.push({ to: pid, type: 'toast', data: `Erkam'ın Evi'nden ${this.cardLabel(picked)} aldın.` });
    this.addLog(`${this.player(pid).name} Erkam'ın Evi'nde gizlice 1 kart seçti, kalanlar destenin altına gitti.`);
    this.erkam = null;
    this.phase = 'play';
    this.endTurn(1);
  }

  oku(pid) {
    if (this.phase === 'over') return;
    const n = this.hands[pid].length;
    if (n > 2) throw new GameError('“OKU!” elinde 1-2 kart kaldığında denir.');
    if (this.saidOku.has(pid)) return;
    this.saidOku.add(pid);
    this.addLog(`${this.player(pid).name}: “OKU!”`);
  }
  catchOku(pid, targetId) {
    if (this.phase === 'over') return;
    const t = this.player(targetId);
    if (!t || t.id === pid) throw new GameError('Geçersiz oyuncu.');
    if (this.hands[t.id].length !== 1 || this.saidOku.has(t.id)) throw new GameError('Yakalanacak bir şey yok.');
    this.give(t.id, 2);
    this.addLog(`${t.name} OKU! demeyi unuttu, ${this.player(pid).name} yakaladı. ${t.name} 2 kart çekti.`);
  }

  challenge(pid) {
    const b = this.bridge;
    if (this.phase !== 'bridge' || !b) throw new GameError('İtiraz edilecek köprü yok.');
    if (!this.player(pid)) throw new GameError('Yalnızca oyuncular itiraz edebilir.');
    if (b.pid === pid) throw new GameError('Kendi köprüne itiraz edemezsin.');
    if (b.challenger) throw new GameError('Zaten itiraz edildi.');
    if (b.verdict) throw new GameError('Bu köprüye akıllı hakem karar verdi.');
    b.challenger = pid;
    b.deadline = Date.now() + VOTE_MS;
    b.votes = {};
    // Botlar hemen oy verir.
    for (const p of this.voters()) if (p.bot) b.votes[p.id] = Math.random() < 0.7;
    this.addLog(`${this.player(pid).name}: “Senet göster!” ${this.hasReferee ? 'Kararı öğretmen verecek.' : 'Diğer oyuncular oyluyor.'}`);
    this.resolveVoteIfDone();
  }
  vote(pid, valid) {
    const b = this.bridge;
    if (this.phase !== 'bridge' || !b || !b.challenger) throw new GameError('Oylama yok.');
    if (this.hasReferee) throw new GameError('Bu odada kararı hakem (öğretmen) veriyor.');
    if (pid === b.pid || pid === b.challenger) throw new GameError('Taraflar oy veremez; karar sınıfın.');
    if (!this.player(pid)) throw new GameError('Oy veremezsin.');
    b.votes[pid] = !!valid;
    this.resolveVoteIfDone();
  }
  refereeDecide(valid) {
    const b = this.bridge;
    if (this.phase !== 'bridge' || !b || !(b.challenger || b.verdict)) throw new GameError('Karar bekleyen itiraz yok.');
    if (b.verdict) b.overridden = !!valid !== b.verdict.ok;
    this.resolveBridge(!!valid, b.verdict ? (b.overridden ? 'öğretmen hakemin kararını değiştirdi' : 'akıllı hakem, öğretmen onayladı') : 'hakem kararı');
  }
  // Akıllı hakemin kararını beklemeden uygula (okuyan oyuncu "Devam" der).
  acceptVerdict() {
    const b = this.bridge;
    if (this.phase !== 'bridge' || !b || !b.verdict) throw new GameError('Hakem kararı yok.');
    this.resolveBridge(b.verdict.ok, 'akıllı hakem');
  }
  // Oy verenler: köprüyü kuran ve itiraz eden dışındaki herkes.
  voters() {
    return this.players.filter((p) => p.id !== this.bridge.pid && p.id !== this.bridge.challenger);
  }
  resolveVoteIfDone(force = false) {
    const b = this.bridge;
    if (this.hasReferee && !force) return;
    const voters = this.voters();
    if (!force && !voters.every((p) => p.id in b.votes)) return;
    const vals = Object.values(b.votes);
    const invalid = vals.filter((v) => !v).length;
    const valid = vals.length - invalid;
    // Eşitlikte ya da oy yoksa köprü geçerli sayılır (şüpheden sanık yararlanır).
    this.resolveBridge(!(invalid > valid), `${valid} geçerli, ${invalid} geçersiz oy`);
  }
  resolveBridge(ok, detail = '') {
    const b = this.bridge;
    this.bridge = null;
    this.phase = 'play';
    const me = this.player(b.pid);
    this.stats[b.pid][ok ? 'bridgeOk' : 'bridgeBad']++;
    const from = this.topCard();
    if (this.journal.bridges.length < 40)
      this.journal.bridges.push({ pid: b.pid, from: from && from.name, to: b.card.name, text: b.text, ok, why: b.verdict ? b.verdict.reason : detail });
    if (ok) {
      if (b.verdict && !b.challenger) {
        this.addLog(`Köprü geçerli sayıldı (${detail}).`);
      } else if (b.challenger) {
        this.give(b.challenger, 1);
        this.addLog(`Köprü geçerli sayıldı (${detail}). İtiraz eden ${this.player(b.challenger).name} 1 kart çekti.`);
      } else {
        this.addLog('İtiraz gelmedi, köprü geçti.');
      }
      this.applyCard(b.pid, b.card, b.opts);
    } else {
      this.hands[b.pid].push(b.card);
      this.give(b.pid, 2);
      this.addLog(`Köprü geçersiz sayıldı (${detail}). ${me.name} kartını geri aldı ve 2 kart çekti.`);
      this.endTurn(1);
    }
  }

  // ---------- zamanlayıcı & botlar ----------
  // Oyun duraklatılınca (oyuncu köprü yazarken) bütün süreler bekleme kadar ileri kaydırılır.
  shiftTimers(ms) {
    if (!(ms > 0)) return;
    const add = (o, k) => o && o[k] && (o[k] += ms);
    add(this, 'turnDeadline');
    add(this, 'botAt');
    add(this.quiz, 'deadline');
    add(this.erkam, 'deadline');
    add(this.bridge, 'deadline');
    add(this.bridge, 'botCheckAt');
  }
  tick(now) {
    if (this.phase === 'over') return false;
    // Botlar köprülere ara sıra itiraz eder (2 sn düşündükten sonra, her köprüde bir kez).
    if (this.phase === 'bridge' && this.bridge && !this.bridge.challenger && !this.bridge.verdict) {
      const b = this.bridge;
      if (!b.botCheckAt) b.botCheckAt = now + 2000;
      else if (!b.botChecked && now >= b.botCheckAt) {
        b.botChecked = true;
        const bot = this.players.find((p) => p.bot && p.id !== b.pid && Math.random() < 0.15);
        if (bot) {
          this.challenge(bot.id);
          return true;
        }
      }
    }
    if (this.phase === 'bridge' && this.bridge && now >= this.bridge.deadline) {
      if (this.bridge.verdict) this.resolveBridge(this.bridge.verdict.ok, 'akıllı hakem');
      else if (this.bridge.challenger) this.resolveVoteIfDone(true);
      else this.resolveBridge(true);
      return true;
    }
    if (this.phase === 'quiz' && this.quiz) {
      const qp = this.player(this.quiz.pid);
      if (qp.bot && this.botAt && now >= this.botAt) {
        const ok = Math.random() < 0.6;
        this.answer(qp.id, ok ? this.quiz.answer : (this.quiz.answer + 1) % 4);
        return true;
      }
      if (now >= this.quiz.deadline) {
        this.answer(this.quiz.pid, -1);
        return true;
      }
    }
    if (this.phase === 'erkam' && this.erkam) {
      const ep = this.player(this.erkam.pid);
      if ((ep.bot && this.botAt && now >= this.botAt) || now >= this.erkam.deadline) {
        this.erkamPick(ep.id, 0);
        return true;
      }
    }
    if (this.phase === 'play') {
      const p = this.curPlayer();
      if (p.bot && this.botAt && now >= this.botAt) {
        this.botAt = null;
        this.botMove(p.id);
        return true;
      }
      if (this.turnDeadline && now >= this.turnDeadline) {
        this.addLog(`Süre doldu, ${p.name} için otomatik kart çekildi.`);
        if (this.drawnCardId) this.pass(p.id);
        else {
          this.draw(p.id);
          if (this.phase === 'play' && this.drawnCardId && this.curPlayer().id === p.id) this.pass(p.id);
        }
        return true;
      }
    }
    return false;
  }

  botMove(pid) {
    const hand = this.hands[pid];
    const others = this.rivals(pid);
    const colorCount = {};
    for (const c of hand) if (c.color) colorCount[c.color] = (colorCount[c.color] || 0) + 1;
    const bestColor = COLORS.slice().sort((a, b) => (colorCount[b] || 0) - (colorCount[a] || 0))[0];
    const target = others.slice().sort((a, b) => this.hands[a.id].length - this.hands[b.id].length)[0];
    const optsFor = (c) => ({ color: bestColor, target: target.id });

    // İsrâ fırsatı
    const isra = hand.find((c) => c.kind === 'isra');
    if (isra && this.pending.amount === 0) {
      const top = this.topCard();
      const dup = hand.find((c) => c.color && c.color === top.color && c.kind === top.kind && c.value === top.value);
      if (dup) return this.isra(pid, isra.id, dup.id, optsFor(dup));
    }

    let candidates = hand.filter((c) => this.isPlayable(c) && c.kind !== 'isra');
    if (this.drawnCardId) candidates = candidates.filter((c) => c.id === this.drawnCardId);
    if (candidates.length) {
      // Önce renkli kartlar, jokerleri sona sakla.
      candidates.sort((a, b) => (a.wild ? 1 : 0) - (b.wild ? 1 : 0) || (a.bonus ? 1 : 0) - (b.bonus ? 1 : 0));
      const c = candidates[0];
      const combo = this.mode === 'turbo' && c.kind === 'number' && !this.drawnCardId ? hand.filter((x) => x !== c && x.kind === 'number' && x.value === c.value).map((x) => x.id) : [];
      if (hand.length - combo.length === 2 && Math.random() < 0.8) this.saidOku.add(pid), this.addLog(`${this.player(pid).name}: “OKU!”`);
      return this.play(pid, c.id, { ...optsFor(c), combo });
    }
    if (this.drawnCardId) return this.pass(pid);
    return this.draw(pid);
  }

  // ---------- istemciye görünüm ----------
  viewFor(pid) {
    const me = this.player(pid);
    const top = this.topCard();
    const hand = me ? this.hands[pid] : [];
    const isMyTurn = me && this.curPlayer().id === pid && this.phase === 'play';
    return {
      phase: this.phase,
      mode: this.mode,
      gid: this.gid,
      myStats: me ? this.stats[pid] : null,
      partners: me && this.mode === 'ensar' ? this.mates(pid).map((p) => ({ id: p.id, name: p.name, hand: this.hands[p.id] })) : null,
      players: this.players.map((p) => ({
        id: p.id, name: p.name, bot: p.bot, team: this.teamOf(p.id),
        count: this.hands[p.id].length,
        shield: this.shields.has(p.id),
        saidOku: this.saidOku.has(p.id),
      })),
      cur: this.curPlayer().id,
      dir: this.dir,
      top,
      activeColor: this.activeColor,
      deckCount: this.deck.length,
      pending: this.pending,
      hand: hand.map((c) => ({
        ...c,
        playable: isMyTurn && this.isPlayable(c) && c.kind !== 'isra' && (!this.drawnCardId || this.drawnCardId === c.id),
        bridgeable: isMyTurn && !this.drawnCardId && this.canBridge(c),
      })),
      drawnCardId: isMyTurn ? this.drawnCardId : null,
      turnDeadline: this.turnDeadline,
      quiz: this.quiz && {
        pid: this.quiz.pid, reason: this.quiz.reason, deadline: this.quiz.deadline, card: this.quiz.card || null,
        ...(this.quiz.pid === pid ? { q: this.quiz.q, options: this.quiz.options } : {}),
      },
      erkam: this.erkam && {
        pid: this.erkam.pid, deadline: this.erkam.deadline,
        ...(this.erkam.pid === pid ? { cards: this.erkam.cards } : {}),
      },
      bridge: this.bridge && {
        pid: this.bridge.pid, card: this.bridge.card, text: this.bridge.text,
        typeName: BRIDGE_TYPES[this.bridge.type], deadline: this.bridge.deadline,
        challenger: this.bridge.challenger, votes: this.bridge.votes, referee: this.hasReferee, verdict: this.bridge.verdict || null,
        voters: this.voters().map((p) => p.id),
      },
      lastQuiz: this.lastQuiz || null,
      journal: this.phase === 'over' ? { ...this.journal, stats: this.stats } : null,
      winner: this.winner,
      log: this.log.slice(-40),
    };
  }
}

module.exports = { Game, GameError, BRIDGE_TYPES, MODES, TEAM_NAMES, referee };
