// Özel kart kuralları: node test/cards.test.js
const { Game } = require('../game');
const ok = (c, m) => { if (!c) { console.error('FAIL:', m); process.exitCode = 1; } else console.log('ok -', m); };
const mk = (n = 3) => {
  const g = new Game(Array.from({ length: n }, (_, i) => ({ id: 'p' + i, name: 'P' + i })), { bonus: true });
  g.cur = 0; g.dir = 1; g.pending = { amount: 0, kind: null, plus4Count: 0 }; g.phase = 'play'; g.drawnCardId = null; g.turnDeadline = null;
  g.activeColor = 'red'; g.activeSym = 'n5';
  return g;
};
// Kartı desteden al; destede yoksa (birinin eline dağıtılmışsa) o elden al.
const take = (g, pred) => {
  for (const pile of [g.deck, ...Object.values(g.hands)]) {
    const i = pile.findIndex(pred);
    if (i >= 0) return pile.splice(i, 1)[0];
  }
  throw new Error('kart bulunamadı');
};
const give = (g, pid, pred) => { const c = take(g, pred); g.hands[pid].push(c); return c; };

{ // +2 katlama ve Mekke'nin Fethi
  const g = mk();
  const a = give(g, 'p0', (c) => c.kind === 'plus2');
  g.activeColor = a.color;
  g.play('p0', a.id);
  const b = give(g, 'p1', (c) => c.kind === 'plus2');
  g.play('p1', b.id);
  ok(g.pending.amount === 4 && g.cur === 2, '+2 üstüne +2 katlandı (4)');
  const m = give(g, 'p2', (c) => c.kind === 'mekke');
  const n0 = g.hands.p0.length;
  g.play('p2', m.id, { color: 'green' });
  ok(g.pending.amount === 0 && g.activeColor === 'green' && g.cur === 0 && g.hands.p0.length === n0, "Mekke'nin Fethi cezayı sıfırladı");
}
{ // +4 ve soru: doğru cevap → 1 kart
  const g = mk();
  const f = give(g, 'p0', (c) => c.kind === 'plus4');
  g.play('p0', f.id, { color: 'blue' });
  const n1 = g.hands.p1.length;
  g.draw('p1');
  ok(g.phase === 'quiz' && g.quiz.pid === 'p1', '+4 cezasını alırken soru geldi');
  g.answer('p1', g.quiz.answer);
  ok(g.hands.p1.length === n1 + 1 && g.cur === 2, 'doğru cevap: ceza 1 karta düştü, sıra geçti');
  const f2 = give(g, 'p2', (c) => c.kind === 'plus4');
  g.play('p2', f2.id, { color: 'red' });
  const n0 = g.hands.p0.length;
  g.draw('p0');
  g.answer('p0', (g.quiz.answer + 1) % 4);
  ok(g.hands.p0.length === n0 + 4, 'yanlış cevap: 4 kart');
}
{ // Hılm Kalkanı pasif koruma
  const g = mk();
  const h = give(g, 'p1', (c) => c.kind === 'hilm');
  g.cur = 1;
  g.play('p1', h.id);
  ok(g.shields.has('p1') && g.activeColor === 'red', 'kalkan kuşanıldı, aktif renk değişmedi');
  g.cur = 0;
  const p2 = give(g, 'p0', (c) => c.kind === 'plus2' && c.color === 'red');
  const n1 = g.hands.p1.length;
  g.play('p0', p2.id);
  ok(!g.shields.has('p1') && g.pending.amount === 0 && g.cur === 1 && g.hands.p1.length === n1, 'kalkan +2 cezasını karşıladı');
}
{ // Hüzün Yılı
  const g = mk();
  const h = give(g, 'p0', (c) => c.kind === 'huzun');
  const n1 = g.hands.p1.length;
  g.play('p0', h.id);
  ok(g.hands.p1.length === n1 + 1 && g.cur === 2, 'Hüzün Yılı: sıradaki 1 kart çekti ve bekledi');
}
{ // 3 Gün Vefa ve Hicret Yolu
  const g = mk(4);
  const v = give(g, 'p0', (c) => c.kind === 'skip' && c.color === 'red');
  g.play('p0', v.id);
  ok(g.cur === 2, 'Vefa: 1 oyuncu atlandı');
  const r = give(g, 'p2', (c) => c.kind === 'reverse' && c.color === 'red');
  g.play('p2', r.id);
  ok(g.dir === -1 && g.cur === 1, 'Hicret Yolu: yön döndü');
}
{ // İsrâ Yıldızı: sıra dışı oynama
  const g = mk();
  const top = g.discard[g.discard.length - 1];
  const isra = give(g, 'p2', (c) => c.kind === 'isra');
  const dup = give(g, 'p2', (c) => c.kind === 'number' && c.color && g.deck.some((d) => d !== c && d.kind === 'number' && d.color === c.color && d.value === c.value));
  const twin = take(g, (c) => c.kind === 'number' && c.color === dup.color && c.value === dup.value);
  g.discard.push(twin); g.activeColor = twin.color; g.activeSym = 'n' + twin.value;
  g.isra('p2', isra.id, dup.id);
  ok(g.cur === 0 && g.discard[g.discard.length - 1].id === dup.id, 'İsrâ: P2 sırası gelmeden oynadı, oyun ondan devam etti');
}
{ // Hira Tefekkürü
  const g = mk();
  const h = give(g, 'p0', (c) => c.kind === 'hira');
  const n0 = g.hands.p0.length;
  g.play('p0', h.id);
  g.answer('p0', g.quiz.answer);
  ok(g.cur === 0 && g.phase === 'play' && g.hands.p0.length === n0, 'Hira: doğru cevap → 1 kart çekip tekrar oynuyor');
}
{ // Kervan Takası ve El-Emin Mührü
  const g = mk();
  const k = give(g, 'p0', (c) => c.kind === 'kervan');
  const n0 = g.hands.p0.length, n1 = g.hands.p1.length;
  g.play('p0', k.id, { target: 'p1' });
  ok(g.hands.p0.length === n0 - 1 && g.hands.p1.length === n1, 'Kervan: el boyları korundu');
  const e = give(g, 'p1', (c) => c.kind === 'elemin');
  g.play('p1', e.id, { target: 'p2' });
  ok(g.privateEvents.some((x) => x.type === 'reveal' && x.to === 'p1'), 'El-Emin: el yalnızca oynayana gösterildi');
}
{ // OKU! ve Yakala
  const g = mk();
  g.hands.p1 = g.hands.p1.slice(0, 1);
  g.catchOku('p0', 'p1');
  ok(g.hands.p1.length === 3, 'OKU demeyen yakalandı: +2');
  g.hands.p2 = g.hands.p2.slice(0, 2);
  g.oku('p2');
  g.hands.p2.pop();
  let threw = false; try { g.catchOku('p0', 'p2'); } catch { threw = true; }
  ok(threw, 'OKU diyen yakalanamaz');
}
console.log(process.exitCode ? 'BAZI TESTLER BAŞARISIZ' : 'TÜM KART TESTLERİ GEÇTİ');
