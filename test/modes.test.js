// Oyun modları testi: node test/modes.test.js
const assert = require('assert');
const { Game, MODES } = require('../game');
const quizgen = require('../quizgen');

let fails = 0;
const ok = (cond, msg) => {
  if (!cond) {
    fails++;
    console.error('FAIL:', msg);
  } else console.log('ok -', msg);
};
const bots = (n) => Array.from({ length: n }, (_, i) => ({ id: 'b' + i, name: 'Bot' + i, bot: true }));
const total = (g) => {
  let n = g.deck.length + g.discard.length;
  for (const id in g.hands) n += g.hands[id].length;
  if (g.quiz && g.quiz.card) n += 1 + g.quiz.combo.length;
  if (g.erkam) n += g.erkam.cards.length;
  if (g.bridge) n += 1;
  return n;
};

// Botlar her modda eli bitirebiliyor, kart kaybolmuyor.
for (const mode of Object.keys(MODES)) {
  let finished = 0, errors = 0, lost = 0, stats = { correct: 0, combo: 0 };
  for (let k = 0; k < 40; k++) {
    const n = mode === 'ensar' ? (k % 2 ? 6 : 4) : 2 + (k % 5);
    const g = new Game(bots(n), { bonus: true, smartRef: k % 2 === 0, mode });
    const start = total(g);
    let T = Date.now();
    for (let i = 0; i < 6000 && g.phase !== 'over'; i++) {
      T += 700;
      try {
        g.tick(T);
      } catch (e) {
        errors++;
        console.error(mode, e.stack);
        break;
      }
      if (total(g) !== start) {
        lost++;
        break;
      }
    }
    if (g.phase === 'over') finished++;
    for (const id in g.stats) (stats.correct += g.stats[id].correct), (stats.combo += g.stats[id].combo);
    if (mode === 'ensar' && g.phase === 'over') assert(g.winner.team && g.winner.team.length === n / 2, 'ensar takımı');
    assert.strictEqual(g.mode, mode);
  }
  ok(errors === 0 && lost === 0 && finished >= 38, `${MODES[mode].name}: ${finished}/40 el bitti, hata ${errors}, kayıp kart ${lost}`);
  if (mode === 'kampus') ok(stats.correct > 100, `Kampüs UNO'da çok soru soruldu (${stats.correct} doğru cevap)`);
  if (mode === 'turbo') ok(stats.combo > 10, `Turbo'da botlar kombo yaptı (${stats.combo})`);
}

// Ensar için tek sayıda oyuncu: klasik kurala düşer.
ok(new Game(bots(3), { mode: 'ensar' }).mode === 'klasik', 'Ensar 3 kişiyle klasiğe döner');

// Elle kurulan durumlar
const setup = (mode, n = 3) => {
  const g = new Game(bots(n).map((p) => ({ ...p, bot: false })), { mode, bonus: false });
  g.cur = 0;
  g.pending = { amount: 0, kind: null, plus4Count: 0 };
  g.drawnCardId = null;
  g.phase = 'play';
  g.dir = 1; // başlangıç kartı yönü çevirmiş olabilir
  return g;
};
const num = (g, color, value) => {
  // Desteden istenen kartı bul (elde, destede ya da yığında).
  for (const id in g.hands) {
    const i = g.hands[id].findIndex((c) => c.kind === 'number' && c.color === color && c.value === value);
    if (i >= 0) return g.hands[id].splice(i, 1)[0];
  }
  const i = g.deck.findIndex((c) => c.kind === 'number' && c.color === color && c.value === value);
  if (i >= 0) return g.deck.splice(i, 1)[0];
  throw new Error('kart yok ' + color + value);
};
const top = (g, c) => {
  g.discard.push(c);
  g.activeColor = c.color;
  g.activeSym = g.symOf(c);
};

{
  // 0 Kaosu: eller yön boyunca döner.
  const g = setup('kaos');
  top(g, num(g, 'red', 5));
  const zero = num(g, 'blue', 0);
  zero.color = 'red';
  g.hands.b0.push(zero);
  const before = ['b0', 'b1', 'b2'].map((id) => g.hands[id].filter((c) => c !== zero).map((c) => c.id).join());
  g.play('b0', zero.id);
  ok(g.hands.b1.map((c) => c.id).join() === before[0] && g.hands.b2.map((c) => c.id).join() === before[1] && g.hands.b0.map((c) => c.id).join() === before[2], '0 Kaosu: herkesin eli yanındakine geçti');
}
{
  // 7 Kaosu: seçilen oyuncuyla el takası.
  const g = setup('kaos');
  top(g, num(g, 'red', 5));
  const seven = num(g, 'red', 7);
  g.hands.b0.push(seven);
  const mine = g.hands.b0.filter((c) => c !== seven).map((c) => c.id).join();
  const theirs = g.hands.b2.map((c) => c.id).join();
  g.play('b0', seven.id, { target: 'b2' });
  ok(g.hands.b0.map((c) => c.id).join() === theirs && g.hands.b2.map((c) => c.id).join() === mine, '7 Kaosu: seçilen oyuncuyla eller takas edildi');
}
{
  // Turbo kombo: aynı sayıdaki kartlar birlikte, en üstteki rengi belirler.
  const g = setup('turbo');
  top(g, num(g, 'red', 5));
  const a = num(g, 'red', 4), b = num(g, 'blue', 4), c = num(g, 'green', 4);
  g.hands.b0.push(a, b, c);
  const n0 = g.hands.b0.length;
  g.play('b0', a.id, { combo: [b.id, c.id] });
  ok(g.hands.b0.length === n0 - 3 && g.activeColor === 'green' && g.topCard() === c, 'Turbo: üç kart birlikte atıldı, renk yeşil oldu');
  ok(g.turnDeadline > 0, 'Turbo hız modunu açar');
  let threw = false;
  const g2 = setup('turbo');
  top(g2, num(g2, 'red', 5));
  const x = num(g2, 'red', 3), y = num(g2, 'blue', 6);
  g2.hands.b0.push(x, y);
  try { g2.play('b0', x.id, { combo: [y.id] }); } catch (e) { threw = true; }
  ok(threw, 'Turbo: farklı sayılar kombo olamaz');
  threw = false;
  const g3 = setup('klasik');
  top(g3, num(g3, 'red', 5));
  const p = num(g3, 'red', 2), q = num(g3, 'blue', 2);
  g3.hands.b0.push(p, q);
  try { g3.play('b0', p.id, { combo: [q.id] }); } catch (e) { threw = true; }
  ok(threw, 'Klasik modda kombo yok');
}
{
  // Zaman Tüneli: sonraki olay oynanır, önceki oynanmaz.
  const g = setup('zaman');
  top(g, num(g, 'blue', 4)); // Hz. Hatice ile Evlilik (25 yaş)
  const later = num(g, 'yellow', 2); // Hüzün Yılı (620)
  const earlier = num(g, 'red', 0); // Fil Vakası (571)
  ok(g.isPlayable(later) && !g.isPlayable(earlier), 'Zaman Tüneli: 620 oynanır, 571 oynanmaz (Açık Yol 25 yaş)');
  const k = setup('klasik');
  top(k, num(k, 'blue', 4));
  ok(!k.isPlayable(num(k, 'yellow', 2)), 'Klasik modda aynı kart uymaz');
}
{
  // Kampüs: sayı kartı soru açar; yanlışta kart yine gider, 1 kart çekilir.
  const g = setup('kampus');
  top(g, num(g, 'red', 5));
  const c = num(g, 'red', 3);
  g.hands.b0.push(c);
  const n0 = g.hands.b0.length;
  g.play('b0', c.id);
  ok(g.phase === 'quiz' && g.quiz.reason === 'kampus' && g.hands.b0.length === n0 - 1, 'Kampüs: kart oynanınca soru geldi');
  g.answer('b0', (g.quiz.answer + 1) % 4);
  ok(g.topCard() === c && g.hands.b0.length === n0 - 1 && g.waitNext.has('b0'), 'Kampüs: yanlış cevapta kart geçti, oyuncu bir tur bekleyecek');
  ok(g.stats.b0.wrong === 1 && g.lastQuiz && g.lastQuiz.exp !== undefined, 'Kampüs: istatistik ve açıklama tutuldu');
  const d = num(g, 'red', 8);
  g.cur = 1;
  g.hands.b1.push(d);
  const n1 = g.hands.b1.length;
  g.play('b1', d.id);
  g.answer('b1', g.quiz.answer);
  ok(g.topCard() === d && g.hands.b1.length === n1 - 1 && g.stats.b1.correct === 1, 'Kampüs: doğru cevapta kart geçti');
  // b1'den sonra sıra b2'de; b2 oynayınca b0 atlanmalı (3 kişilik masa).
  g.cur = 2;
  g.phase = 'play';
  g.pending = { amount: 0, kind: null, plus4Count: 0 };
  g.endTurn(1);
  ok(g.curPlayer().id === 'b1' && !g.waitNext.has('b0'), 'Kampüs: yanlış cevap veren b0 sırasını bekledi');
}
{
  // Ensar: eşinin kartlarını görürsün, eşin bitirince takım kazanır.
  const g = setup('ensar', 4);
  const v = g.viewFor('b0');
  ok(v.partners.length === 1 && v.partners[0].id === 'b2' && v.players.map((p) => p.team).join() === '0,1,0,1', 'Ensar: karşılıklı oturanlar takım, eşin eli görünüyor');
  g.hands.b2 = [];
  g.checkWin();
  ok(g.phase === 'over' && g.winner.team.join() === 'b2,b0' && g.winner.teamName === 'Ensar', 'Ensar: eş bitirince takım kazandı');
}

// Soru üretici: şıklar dörder, doğru cevap şıklarda, çeşit bol.
{
  const seen = new Set();
  let bad = 0;
  for (let i = 0; i < 3000; i++) {
    const q = quizgen.make();
    if (!q || q.wrong.length < 3 || q.wrong.includes(q.a) || new Set(q.wrong).size !== q.wrong.length) bad++;
    else seen.add(q.q + '|' + q.a);
  }
  ok(bad === 0 && seen.size > 300, `Soru üretici: 3000 soruda hata yok, ${seen.size} farklı soru`);
}

if (fails) {
  console.error(fails + ' HATA');
  process.exit(1);
}
console.log('TÜM MOD TESTLERİ GEÇTİ');
