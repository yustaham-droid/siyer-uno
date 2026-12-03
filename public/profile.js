/* Oyuncu profili: altın, seviye (XP), kupa puanı ve kupa dolabı. Bu cihazda (localStorage) saklanır. */
(() => {
  const KEY = 'siyeruno:profile';
  const FREE = ['deve', 'guvercin', 'kuzu'];
  const fresh = () => ({
    gold: 50, xp: 0, cups: 0, owned: FREE.slice(), avatar: 'deve', badges: {}, rewarded: [],
    stats: { games: 0, wins: 0, correct: 0, bridges: 0, combos: 0, modeWins: {}, practice: 0, perfect: 0, fixed: 0 },
    seen: [], // masada gördüğün olay kartları
    missed: [], // yanlış cevapladığın sorular: tekrar için saklanır
  });
  let P;
  try {
    P = { ...fresh(), ...JSON.parse(localStorage.getItem(KEY) || '{}') };
    P.stats = { ...fresh().stats, ...P.stats };
    if (!Array.isArray(P.seen)) P.seen = [];
    if (!Array.isArray(P.missed)) P.missed = [];
  } catch (e) {
    P = fresh();
  }
  const save = () => localStorage.setItem(KEY, JSON.stringify(P));

  // Seviye L'den L+1'e geçmek için 100 + 50·(L-1) XP gerekir.
  const need = (l) => 100 + 50 * (l - 1);
  function level(xp = P.xp) {
    let l = 1, left = xp;
    while (left >= need(l)) left -= need(l++);
    return { level: l, into: left, need: need(l) };
  }
  const TITLES = [[1, 'Çırak'], [3, 'Talebe'], [5, 'Kervancı'], [8, 'Kâtip'], [12, 'Âlim'], [16, 'Siyer Üstadı']];
  const title = (l) => TITLES.filter(([m]) => l >= m).pop()[1];
  const LEAGUES = [[0, 'Bronz Kupa', '#c07a3e'], [150, 'Gümüş Kupa', '#a9b4c2'], [400, 'Altın Kupa', '#e2b33c'], [800, 'Elmas Kupa', '#6fd3e8'], [1500, 'Siyer Şampiyonu', '#c46cf0']];
  const league = (c = P.cups) => {
    const i = LEAGUES.filter(([m]) => c >= m).length - 1;
    const [, name, color] = LEAGUES[i];
    const next = LEAGUES[i + 1];
    return { name, color, next: next ? { at: next[0], name: next[1] } : null };
  };

  // Kupa dolabı: her biri bir kez kazanılır ve altın verir.
  const BADGES = [
    { id: 'ilk-zafer', name: 'İlk Zafer', desc: 'İlk elini kazan.', gold: 50, test: (s) => s.wins >= 1 },
    { id: 'bes-zafer', name: 'Kervanbaşı', desc: '5 el kazan.', gold: 100, test: (s) => s.wins >= 5 },
    { id: 'yirmi-zafer', name: 'Siyer Ustası', desc: '20 el kazan.', gold: 300, test: (s) => s.wins >= 20 },
    { id: 'bilgin-10', name: 'Meraklı Talebe', desc: '10 soruyu doğru bil.', gold: 60, test: (s) => s.correct >= 10 },
    { id: 'bilgin-50', name: 'Kampüs Bilgini', desc: '50 soruyu doğru bil.', gold: 150, test: (s) => s.correct >= 50 },
    { id: 'bilgin-200', name: 'Siyer Âlimi', desc: '200 soruyu doğru bil.', gold: 400, test: (s) => s.correct >= 200 },
    { id: 'kopru-5', name: 'Köprü Kurucu', desc: '5 Siyer Köprün geçerli sayılsın.', gold: 80, test: (s) => s.bridges >= 5 },
    { id: 'kopru-25', name: 'Köprü Mimarı', desc: '25 Siyer Köprün geçerli sayılsın.', gold: 250, test: (s) => s.bridges >= 25 },
    { id: 'kombo', name: 'Turbo Kombo', desc: 'Klasik Turbo’da 5 kombo yap.', gold: 80, test: (s) => s.combos >= 5 },
    { id: 'kampus', name: 'Kampüs Mezunu', desc: 'Kampüs UNO’da bir el kazan.', gold: 100, test: (s) => s.modeWins.kampus >= 1 },
    { id: 'zaman', name: 'Zaman Yolcusu', desc: 'Zaman Tüneli’nde bir el kazan.', gold: 100, test: (s) => s.modeWins.zaman >= 1 },
    { id: 'kaos', name: 'Kaos Kaptanı', desc: '0 ve 7 Kaosu’nda bir el kazan.', gold: 100, test: (s) => s.modeWins.kaos >= 1 },
    { id: 'ensar', name: 'Kardeşlik Kupası', desc: 'Ensar ve Muhacir’de takımınla kazan.', gold: 100, test: (s) => s.modeWins.ensar >= 1 },
    { id: 'seviye-5', name: 'Kervancı', desc: '5. seviyeye ulaş.', gold: 150, test: () => level().level >= 5 },
    { id: 'seviye-10', name: 'Kâtip', desc: '10. seviyeye ulaş.', gold: 300, test: () => level().level >= 10 },
    { id: 'koleksiyon', name: 'Koleksiyoncu', desc: '6 karaktere sahip ol.', gold: 200, test: () => P.owned.length >= 6 },
    { id: 'yolcu', name: 'Tarih Yolcusu', desc: '20 farklı olay kartını masada gör.', gold: 80, test: () => P.seen.length >= 20 },
    { id: 'kasif', name: 'Siyer Kâşifi', desc: '40 olay kartının hepsini masada gör.', gold: 300, test: () => P.seen.length >= 40 },
    { id: 'tam-isabet', name: 'Tam İsabet', desc: 'Soru çalışmada 10 sorunun 10’unu bil.', gold: 80, test: (s) => s.perfect >= 1 },
    { id: 'tekrar', name: 'Hatasından Öğrenen', desc: 'Yanlış yaptığın 10 soruyu tekrar çalışıp doğru bil.', gold: 120, test: (s) => s.fixed >= 10 },
  ];
  function checkBadges() {
    const got = [];
    for (const b of BADGES) {
      if (P.badges[b.id] || !b.test(P.stats)) continue;
      P.badges[b.id] = Date.now();
      P.gold += b.gold;
      got.push(b);
    }
    return got;
  }

  /** Bir el bitince çağrılır. Aynı el için iki kez ödül verilmez.
   *  r: { gid, won, mode, stats: {correct, bridgeOk, combo} } */
  function reward(r) {
    if (!r.gid || P.rewarded.includes(r.gid)) return null;
    P.rewarded = [...P.rewarded.slice(-30), r.gid];
    const s = r.stats || { correct: 0, bridgeOk: 0, combo: 0 };
    const before = level().level;
    const lines = [];
    let gold = 10, xp = 20;
    lines.push(['Ele katıldın', 10]);
    if (s.correct) lines.push([`${s.correct} doğru cevap`, s.correct * 5]);
    if (s.bridgeOk) lines.push([`${s.bridgeOk} geçerli köprü`, s.bridgeOk * 8]);
    if (s.combo) lines.push([`${s.combo} kombo`, s.combo * 3]);
    gold += s.correct * 5 + s.bridgeOk * 8 + s.combo * 3;
    xp += s.correct * 10 + s.bridgeOk * 15 + s.combo * 5;
    let cups;
    if (r.won) {
      gold += 40;
      xp += 60;
      cups = 30;
      lines.push(['Eli kazandın', 40]);
    } else cups = -Math.min(10, P.cups);
    P.gold += gold;
    P.xp += xp;
    P.cups += cups;
    P.stats.games++;
    P.stats.correct += s.correct;
    P.stats.bridges += s.bridgeOk;
    P.stats.combos += s.combo;
    if (r.won) {
      P.stats.wins++;
      P.stats.modeWins[r.mode] = (P.stats.modeWins[r.mode] || 0) + 1;
    }
    const after = level().level;
    let levelGold = 0;
    if (after > before) {
      levelGold = 50 * (after - before);
      P.gold += levelGold;
    }
    const badges = checkBadges();
    save();
    return { gold: gold + levelGold + badges.reduce((a, b) => a + b.gold, 0), xp, cups, lines, levelUp: after > before ? after : 0, levelGold, badges };
  }

  // ---------- öğrenme ----------
  const MISSED_MAX = 80;
  function addMissed(q) {
    if (!q || !q.q) return;
    P.missed = P.missed.filter((m) => m.q !== q.q);
    P.missed.push({ q: q.q, a: q.a, wrong: q.wrong.slice(0, 3), exp: q.exp || '' });
    if (P.missed.length > MISSED_MAX) P.missed = P.missed.slice(-MISSED_MAX);
  }
  function fixMissed(text) {
    const n = P.missed.length;
    P.missed = P.missed.filter((m) => m.q !== text);
    return P.missed.length < n;
  }
  // Oyundaki soruyu {q, a, wrong} biçimine çevir (şıklar karışık gelir).
  const fromQuiz = (z) => ({ q: z.q, a: z.options[z.answer], wrong: z.options.filter((_, i) => i !== z.answer), exp: z.exp });

  /** El bitince: görülen olay kartları ve yanlış/doğru cevaplanan sorular profile işlenir. */
  function noteGame(gid, journal, myId) {
    if (!journal || !gid) return null;
    const key = 'L' + gid;
    if (P.rewarded.includes(key)) return null;
    P.rewarded = [...P.rewarded.slice(-30), key];
    const fresh = journal.events.filter((e) => !P.seen.includes(e));
    P.seen.push(...fresh);
    let fixed = 0;
    for (const z of journal.quizzes) {
      if (z.pid !== myId) continue;
      if (z.ok) fixed += fixMissed(z.q) ? 1 : 0;
      else addMissed(fromQuiz(z));
    }
    P.stats.fixed += fixed;
    const badges = checkBadges();
    save();
    return { fresh, fixed, badges };
  }

  /** Soru çalışma turu bitince. results: [{q, ok, fromMissed}] */
  function practiceDone(results) {
    const correct = results.filter((r) => r.ok).length;
    let fixed = 0;
    for (const r of results) {
      if (r.ok && r.fromMissed && fixMissed(r.q.q)) fixed++;
      if (!r.ok) addMissed(r.q);
    }
    const perfect = results.length >= 10 && correct === results.length;
    const gold = correct * 2 + (perfect ? 15 : 0) + fixed * 2;
    const xp = correct * 6 + fixed * 4;
    const before = level().level;
    P.gold += gold;
    P.xp += xp;
    P.stats.correct += correct;
    P.stats.practice++;
    P.stats.fixed += fixed;
    if (perfect) P.stats.perfect++;
    const after = level().level;
    const levelGold = after > before ? 50 * (after - before) : 0;
    P.gold += levelGold;
    const badges = checkBadges();
    save();
    return { correct, total: results.length, gold: gold + levelGold + badges.reduce((a, b) => a + b.gold, 0), xp, fixed, perfect, levelUp: after > before ? after : 0, badges };
  }

  function buy(id, price) {
    if (P.owned.includes(id)) return { ok: true };
    if (P.gold < price) return { ok: false, msg: `Bu karakter için ${price - P.gold} altın daha gerekiyor.` };
    P.gold -= price;
    P.owned.push(id);
    P.avatar = id;
    const badges = checkBadges();
    save();
    return { ok: true, badges };
  }
  function select(id) {
    if (!P.owned.includes(id)) return false;
    P.avatar = id;
    save();
    return true;
  }

  window.SiyerProfile = {
    get: () => P,
    level, title, league, LEAGUES, BADGES, reward, buy, select, noteGame, practiceDone, addMissed,
  };
})();
