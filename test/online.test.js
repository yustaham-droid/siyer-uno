// Çok oyunculu uçtan uca test: node test/online.test.js (sunucu localhost:3000'de çalışıyor olmalı)
const { io } = require('socket.io-client');
const URL = process.env.URL || 'http://localhost:3000';
// Uzak sunucuda gecikme fazla: WAIT=5 gibi bir çarpanla beklemeleri uzat.
const K = Number(process.env.WAIT || 1);
const wait = (ms) => new Promise((r) => setTimeout(r, ms * K));
function client(name) {
  const s = io(URL, { forceNew: true, transports: ['websocket'] });
  const c = { s, name, state: null, errs: [], toasts: [], reveals: [] };
  s.on('state', (st) => (c.state = st));
  s.on('joined', (j) => (c.joined = j));
  s.on('err', (e) => c.errs.push(e));
  s.on('toast', (t) => c.toasts.push(t));
  s.on('reveal', (r) => c.reveals.push(r));
  return c;
}
const ok = (cond, msg) => { if (!cond) { console.error('FAIL:', msg); process.exitCode = 1; } else console.log('ok -', msg); };

(async () => {
  const A = client('Ali'), B = client('Ayşe'), C = client('Can');
  A.s.emit('create', { name: 'Ali', avatar: 'kedi' });
  await wait(300);
  const code = A.joined.code;
  B.s.emit('join', { code, name: 'Ayşe' });
  C.s.emit('join', { code, name: 'Can' });
  await wait(300);
  ok(A.state.room.members.length === 3, '3 oyuncu lobide');
  ok(A.state.room.members[0].avatar === 'kedi' && A.state.room.members[1].avatar === null, 'seçilen karakter odada görünüyor');
  A.s.emit('setOpts', { bonus: true, speed: false, smartRef: true, mode: 'turbo' });
  await wait(200);
  ok(A.state.room.opts.mode === 'turbo' && A.state.room.opts.speed === true, 'Turbo modu seçildi, hız modu açıldı');
  A.s.emit('setOpts', { bonus: true, speed: false, smartRef: true, mode: 'yok-boyle-mod' });
  await wait(200);
  ok(A.state.room.opts.mode === 'klasik', 'bilinmeyen mod klasiğe döner');
  B.s.emit('start');
  await wait(200);
  ok(B.errs.some((e) => /kurucu/.test(e)), 'kurucu olmayan başlatamaz');
  ok(A.state.room.opts.smartRef === true, 'akıllı hakem varsayılan açık');
  // Oylama akışını denemek için akıllı hakemi kapat
  A.s.emit('setOpts', { bonus: true, speed: false, smartRef: false });
  await wait(200);
  ok(A.state.room.opts.smartRef === false, 'kurucu akıllı hakemi kapatabildi');
  A.s.emit('start');
  await wait(300);
  ok(!!A.state.game, 'oyun başladı');
  const by = { [A.state.me.id]: A, [B.state.me.id]: B, [C.state.me.id]: C };
  const cur = () => by[A.state.game.cur];

  // Sırası olmayan oynayamaz
  const notCur = [A, B, C].find((x) => x !== cur());
  notCur.s.emit('act', { type: 'draw' });
  await wait(200);
  ok(notCur.errs.some((e) => /Sıra sende değil/.test(e)), 'sırası olmayan çekemez');

  // Köprü + itiraz + oylama
  let bridged = false;
  for (let i = 0; i < 30 && !bridged; i++) {
    const p = cur();
    const g = p.state.game;
    if (g.phase !== 'play') { await wait(300); continue; }
    const bc = g.hand.find((c) => c.bridgeable);
    if (bc) {
      p.s.emit('act', { type: 'play', cardId: bc.id, bridge: { type: 'cause', text: 'Bu olay öbürüne yol açtı.' } });
      await wait(250);
      ok(A.state.game.phase === 'bridge', 'köprü fazı başladı');
      const others = [A, B, C].filter((x) => x !== p);
      const before = p.state.game.hand.length;
      others[0].s.emit('act', { type: 'challenge' });
      await wait(200);
      ok(A.state.game.bridge.challenger === others[0].state.me.id, 'itiraz kaydedildi');
      others[1].s.emit('act', { type: 'vote', valid: false });
      await wait(300);
      ok(A.state.game.phase !== 'bridge', 'tek seçmen oy verince karar çıktı');
      ok(p.state.game.hand.length === before + 3, 'geçersiz köprü: kart geri + 2 kart (' + before + '→' + p.state.game.hand.length + ')');
      bridged = true;
    } else {
      // köprülenecek kart yoksa normal oyna / çek
      const pl = g.hand.find((c) => c.playable && !['wild','plus4','mekke','elemin','kervan'].includes(c.kind));
      if (pl) p.s.emit('act', { type: 'play', cardId: pl.id });
      else { p.s.emit('act', { type: 'draw' }); await wait(150); if (p.state.game.drawnCardId) p.s.emit('act', { type: 'pass' }); }
      await wait(250);
    }
  }
  ok(bridged, 'köprü testi yapıldı');

  // Yeniden bağlanma
  const tokenB = B.joined.token, idB = B.state.me.id, handB = B.state.game.hand.length;
  B.s.disconnect();
  await wait(200);
  const B2 = client('Ayşe');
  B2.s.emit('join', { code, name: 'Ayşe', token: tokenB });
  await wait(300);
  ok(B2.state && B2.state.me.id === idB && B2.state.game.hand.length === handB, 'yeniden bağlanınca aynı koltuk ve el');

  // İzleyici katılımı
  const D = client('Deniz');
  D.s.emit('join', { code, name: 'Deniz' });
  await wait(300);
  ok(D.state.me.role === 'spectator' && D.state.game.hand.length === 0, 'oyun sürerken gelen izleyici olur');

  // Sohbet
  let got = null; A.s.on('chat', (m) => (got = m));
  D.s.emit('chat', 'merhaba');
  await wait(200);
  ok(got && got.text === 'merhaba', 'sohbet iletildi');

  for (const x of [A, B2, C, D]) x.s.disconnect();
  console.log(process.exitCode ? 'BAZI TESTLER BAŞARISIZ' : 'TÜM TESTLER GEÇTİ');
})();
