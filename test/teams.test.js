// Tahtada takım modu: LocalTable'ı tarayıcı dışında, sahte saatle oynatır.
// node test/teams.test.js
const assert = require('assert');
const path = require('path');

global.window = global;
require(path.join(__dirname, '..', 'public', 'engine.js'));
require(path.join(__dirname, '..', 'public', 'local.js'));
const { BRIDGE_TYPES } = window.SiyerEngine;

const realNow = Date.now;
let T = realNow();
Date.now = () => T;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ok = (m) => console.log('ok -', m);

async function playOne(seed, { teams, bots, smartRef = false, mode = 'klasik' }) {
  const t = new window.LocalTable({ teams, bots, bonus: true, smartRef, mode });
  clearInterval(t.timer); // saati biz ilerletiyoruz
  let st = null;
  const errors = [];
  t.on('state', (s) => (st = s));
  t.on('err', (m) => errors.push(m));
  t.on('reveal', () => {});
  await sleep(1);
  assert(st && st.game, 'oyun başlamadı');
  assert(st.room.cover, 'ilk takım için perde gösterilmeli');
  assert.deepStrictEqual(st.room.teams, teams.map((_, i) => 't' + i));

  // Perde açıkken hamle yapılamaz.
  const before = JSON.stringify(st.game.hand);
  t.emit('act', { type: 'draw' });
  assert.strictEqual(JSON.stringify(st.game.hand), before, 'perde açıkken kart çekildi');

  let rnd = seed;
  const r = () => ((rnd = (rnd * 16807) % 2147483647) / 2147483647);
  let covers = 0, challenges = 0, rulings = 0, verdicts = 0, steps = 0;
  let lastViewer = st.me.id;

  while (st.game.phase !== 'over' && steps < 20000) {
    steps++;
    const g = st.game;
    const me = st.me.id;
    if (me !== lastViewer) {
      assert(st.room.cover, 'sıra başka takıma geçti ama perde yok');
      lastViewer = me;
    }
    if (st.room.cover) {
      covers++;
      // Perdedeyken eldeki kartlar görünse de oynanamaz.
      t.emit('uncover');
      continue;
    }
    if (g.phase === 'bridge' && g.bridge) {
      assert.strictEqual(!!g.bridge.verdict, smartRef, 'akıllı hakem kararı ' + (smartRef ? 'yok' : 'olmamalı'));
      if (g.bridge.verdict) {
        verdicts++;
        assert(g.bridge.verdict.reason, 'hakem gerekçe yazmadı');
        assert(g.bridge.deadline - T >= 24000, 'takım modunda hakem kararını okuma süresi uzamadı');
        const x = r();
        if (x < 0.4) t.emit('act', { type: 'verdictOk' });
        else if (x < 0.7) { t.emit('act', { type: 'referee', valid: r() < 0.5 }); rulings++; }
        else { T += 26000; t.tick(); }
        assert(st.game.phase !== 'bridge' || st.game.bridge.card.id !== g.bridge.card.id, 'hakem kararı uygulanmadı');
        continue;
      }
      if (!g.bridge.challenger && r() < 0.5) {
        const other = st.room.teams.find((id) => id !== g.bridge.pid);
        t.emit('act', { type: 'challenge', as: other });
        assert.strictEqual(st.game.bridge && st.game.bridge.challenger, other, 'itiraz eden takım yanlış');
        assert(st.game.bridge.deadline - T >= 59000, 'takım modunda karar süresi uzamadı');
        challenges++;
      } else if (g.bridge.challenger) {
        t.emit('act', { type: 'referee', valid: r() < 0.5 });
        rulings++;
      } else {
        T += 9000;
        t.tick();
      }
      continue;
    }
    if (g.phase === 'quiz' && g.quiz && g.quiz.pid === me) {
      t.emit('act', { type: 'answer', choice: Math.floor(r() * 4) });
      continue;
    }
    if (g.phase === 'erkam' && g.erkam && g.erkam.pid === me) {
      t.emit('act', { type: 'erkam', index: 0 });
      continue;
    }
    if (g.phase === 'play' && g.cur === me) {
      if (g.hand.length <= 2 && !g.players.find((p) => p.id === me).saidOku) t.emit('act', { type: 'oku' });
      const others = g.players.filter((p) => p.id !== me).map((p) => p.id);
      const extra = { color: ['red', 'blue', 'green', 'yellow'][Math.floor(r() * 4)], target: others[0] };
      const play = st.game.hand.find((c) => c.playable);
      const bridge = st.game.hand.find((c) => c.bridgeable);
      if (bridge && r() < 0.25) {
        t.emit('act', { type: 'play', cardId: bridge.id, ...extra, bridge: { type: Object.keys(BRIDGE_TYPES)[0], text: 'İki kartı bağlayan bir cümle.' } });
      } else if (play) t.emit('act', { type: 'play', cardId: play.id, ...extra });
      else if (st.game.drawnCardId) t.emit('act', { type: 'pass' });
      else t.emit('act', { type: 'draw' });
      continue;
    }
    // Botların ya da zamanlayıcıların sırası.
    T += 400;
    t.tick();
  }
  t.close();
  assert.strictEqual(st.game.phase, 'over', `el bitmedi (${steps} adım)`);
  assert(!st.room.cover, 'el bitince perde kalkmalı');
  assert(st.room.members.some((m) => m.wins === 1), 'kazanan puan almadı');
  return { covers, challenges, rulings, verdicts, errors };
}

(async () => {
  let covers = 0, challenges = 0, rulings = 0, verdicts = 0;
  const shapes = [{ teams: ['A Takımı', 'B Takımı'], bots: 0 }, { teams: ['1. Takım', '2. Takım', '3. Takım', '4. Takım'], bots: 1 }, { teams: ['K', 'M', 'Y', 'S', 'T', 'R'], bots: 2 }];
  for (let i = 0; i < 150; i++) {
    // Sınıfta seçilebilen modlar: klasik, Kampüs UNO, Zaman Tüneli, 0 ve 7 Kaosu
    const res = await playOne(1000 + i * 7919, { ...shapes[i % shapes.length], smartRef: i % 2 === 1, mode: ['klasik', 'kampus', 'zaman', 'kaos'][Math.floor(i / 2) % 4] });
    covers += res.covers;
    challenges += res.challenges;
    rulings += res.rulings;
    verdicts += res.verdicts;
  }
  ok(`150 takım eli bitti (perde ${covers}, itiraz ${challenges}, öğretmen kararı ${rulings}, akıllı hakem ${verdicts})`);
  assert(challenges > 0 && rulings > 0, 'köprü itirazı hiç denenmedi');
  assert(verdicts > 0, 'akıllı hakem hiç denenmedi');

  // Tek kişilik botlu masa eskisi gibi: perde yok, oyuncu "me".
  const solo = new window.LocalTable({ name: 'Ali', bots: 2 });
  clearInterval(solo.timer);
  let s = null;
  solo.on('state', (x) => (s = x));
  await sleep(1);
  assert.strictEqual(s.me.id, 'me');
  assert(!s.room.cover && !s.room.teams);
  solo.close();
  ok('botlarla oyun değişmedi');
  console.log('TÜM TAKIM TESTLERİ GEÇTİ');
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
