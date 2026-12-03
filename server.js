// SİYER-UNO çevrimiçi sunucu: Express (statik dosyalar) + Socket.IO (oda ve oyun).
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const { Game, GameError, MODES } = require('./game');
const { EFFECT_TEXT, COLOR_TR, BELT_TR } = require('./cards');

const PORT = process.env.PORT || 3000;
const app = express();
// Kart görselleri değişmez, uzun önbellek; arayüz dosyaları her açılışta kontrol edilir.
app.use('/cards', express.static(path.join(__dirname, 'public', 'cards'), { maxAge: '7d' }));
// Ana adres tanıtım sitesi, oyun /oyna'da. Eski davet bağlantıları (/?oda=KOD) oyuna yönlenir.
app.get('/', (req, res) => {
  if (req.query.oda || req.query.demo) return res.redirect('/oyna' + req.originalUrl.slice(1));
  res.sendFile(path.join(__dirname, 'site', 'index.html'));
});
app.get('/oyna', (req, res) => {
  // /oyna/ ile gelinirse göreli dosya yolları bozulur; eğik çizgisiz adrese yönlendir.
  if (req.path.endsWith('/')) return res.redirect(301, '/oyna' + req.originalUrl.slice(6));
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});
// Akıllı tahta için kısa adres: tahta modunu açıp oyuna götürür.
app.get('/tahta', (_req, res) => res.redirect('/oyna?tahta=1'));
app.use('/site', express.static(path.join(__dirname, 'site'), { maxAge: 0 }));
app.use(express.static(path.join(__dirname, 'public'), { maxAge: 0, index: false }));
app.get('/healthz', (_req, res) => res.send('ok')); // Render sağlık kontrolü
app.get('/meta.json', (_req, res) => res.json({ EFFECT_TEXT, COLOR_TR, BELT_TR }));
const server = http.createServer(app);
// Android uygulaması başka bir adresten (appassets.androidplatform.net) bağlanır; çerez kullanılmadığı için her kaynağa açık.
const io = new Server(server, { cors: { origin: '*' } });

const rooms = new Map();
const BOT_NAMES = ['Bot Kervan', 'Bot Hira', 'Bot Sabır', 'Bot Emin', 'Bot Vefa', 'Bot Nur', 'Bot Sevr'];
const MAX_PLAYERS = 8;

const rid = () => crypto.randomBytes(6).toString('hex');
function newCode() {
  const A = 'ABCDEFGHJKLMNPRSTUVYZ';
  let c;
  do c = Array.from({ length: 4 }, () => A[Math.floor(Math.random() * A.length)]).join('');
  while (rooms.has(c));
  return c;
}
function rankOf(wins) {
  if (wins >= 5) return 'Siyer Üstadı';
  if (wins >= 2) return 'Sahabi';
  return 'Çırak';
}
const inPlay = (room) => !!room.game && room.game.phase !== 'over';
const cleanName = (n) => String(n || '').replace(/\s+/g, ' ').trim().slice(0, 18) || 'Oyuncu';
// Karakter kimliği (public/chars.js): yalnızca küçük harf, rakam ve tire.
const cleanAvatar = (a) => (/^[a-z0-9-]{1,24}$/.test(String(a || '')) ? String(a) : null);

function publicRoom(room) {
  return {
    code: room.code,
    hostId: room.hostId,
    opts: room.opts,
    started: !!room.game,
    members: room.members.map((m) => ({
      id: m.id, name: m.name, bot: m.bot, role: m.role, connected: m.bot || m.connected, avatar: m.avatar || null,
      score: room.scores[m.id]?.points || 0, wins: room.scores[m.id]?.wins || 0,
      rank: rankOf(room.scores[m.id]?.wins || 0),
    })),
  };
}

function broadcast(room) {
  if (room.game) room.game.hasReferee = room.members.some((m) => m.role === 'teacher' && m.connected);
  const pub = publicRoom(room);
  for (const m of room.members) {
    if (m.bot || !m.socketId) continue;
    const s = io.sockets.sockets.get(m.socketId);
    if (!s) continue;
    s.emit('state', { now: Date.now(), room: pub, me: { id: m.id, role: m.role }, game: room.game ? room.game.viewFor(m.id) : null });
  }
  if (room.game) {
    for (const ev of room.game.privateEvents.splice(0)) {
      const m = room.members.find((x) => x.id === ev.to);
      const s = m && m.socketId && io.sockets.sockets.get(m.socketId);
      if (s) s.emit(ev.type, ev.data);
    }
    if (room.game.phase === 'over' && !room.game.scored) {
      room.game.scored = true;
      const w = room.game.winner;
      for (const id of w.team || [w.id]) {
        const sc = (room.scores[id] ||= { points: 0, wins: 0 });
        sc.points += w.points;
        sc.wins += 1;
      }
      // Puan güncellendi, tekrar yayınla.
      broadcast(room);
    }
  }
}

function memberBySocket(socket) {
  const room = rooms.get(socket.data.code);
  if (!room) return {};
  const m = room.members.find((x) => x.id === socket.data.memberId);
  return { room, m };
}

io.on('connection', (socket) => {
  const fail = (msg) => socket.emit('err', msg);

  function attach(room, m) {
    m.socketId = socket.id;
    m.connected = true;
    socket.data.code = room.code;
    socket.data.memberId = m.id;
    socket.join(room.code);
    socket.emit('joined', { code: room.code, token: m.token });
    broadcast(room);
  }

  socket.on('create', ({ name, teacher, avatar } = {}) => {
    const code = newCode();
    const m = { id: rid(), token: rid() + rid(), name: cleanName(name), avatar: cleanAvatar(avatar), bot: false, role: teacher ? 'teacher' : 'player' };
    const room = { code, hostId: m.id, members: [m], opts: { bonus: true, speed: false, smartRef: true, mode: 'klasik' }, game: null, scores: {}, lastActive: Date.now() };
    rooms.set(code, room);
    attach(room, m);
  });

  socket.on('join', ({ code, name, token, avatar } = {}) => {
    const room = rooms.get(String(code || '').toUpperCase().trim());
    if (!room) return fail('Oda bulunamadı.');
    room.lastActive = Date.now();
    const existing = token && room.members.find((x) => x.token === token);
    if (existing) {
      if (cleanAvatar(avatar)) existing.avatar = cleanAvatar(avatar);
      return attach(room, existing);
    }
    const players = room.members.filter((x) => x.role === 'player');
    const role = inPlay(room) || players.length >= MAX_PLAYERS ? 'spectator' : 'player';
    const m = { id: rid(), token: rid() + rid(), name: cleanName(name), avatar: cleanAvatar(avatar), bot: false, role };
    room.members.push(m);
    attach(room, m);
  });

  const hostOnly = (fn) => (arg) => {
    const { room, m } = memberBySocket(socket);
    if (!room) return fail('Odada değilsin.');
    if (room.hostId !== m.id) return fail('Bunu yalnızca oda kurucusu yapabilir.');
    try {
      fn(room, m, arg || {});
    } catch (e) {
      return fail(e.message);
    }
    broadcast(room);
  };

  socket.on('addBot', hostOnly((room) => {
    if (inPlay(room)) throw new Error('Oyun sürerken bot eklenemez.');
    const players = room.members.filter((x) => x.role === 'player');
    if (players.length >= MAX_PLAYERS) throw new Error('Oda dolu (en fazla 8).');
    const used = new Set(room.members.map((x) => x.name));
    const name = BOT_NAMES.find((n) => !used.has(n)) || `Bot ${players.length + 1}`;
    room.members.push({ id: rid(), token: null, name, bot: true, role: 'player' });
  }));

  socket.on('kick', hostOnly((room, m, { id }) => {
    if (inPlay(room)) throw new Error('Oyun sürerken çıkarılamaz.');
    if (id === m.id) throw new Error('Kendini çıkaramazsın.');
    const t = room.members.find((x) => x.id === id);
    if (!t) return;
    room.members = room.members.filter((x) => x.id !== id);
    if (t.socketId) io.sockets.sockets.get(t.socketId)?.emit('kicked');
  }));

  socket.on('setRole', hostOnly((room, m, { id, role }) => {
    if (inPlay(room)) throw new Error('Oyun sürerken değiştirilemez.');
    const t = room.members.find((x) => x.id === id);
    if (!t || t.bot) return;
    if (role === 'teacher' && t.id !== room.hostId) throw new Error('Yalnızca oda kurucusu öğretmen-hakem olabilir.');
    if (!['player', 'spectator', 'teacher'].includes(role)) return;
    t.role = role;
  }));

  socket.on('setOpts', hostOnly((room, _m, opts) => {
    if (inPlay(room)) throw new Error('Oyun sürerken değiştirilemez.');
    const mode = MODES[opts.mode] ? opts.mode : 'klasik';
    room.opts = { bonus: !!opts.bonus, speed: !!opts.speed || mode === 'turbo', smartRef: !!opts.smartRef, mode };
  }));

  socket.on('start', hostOnly((room) => {
    if (room.game && room.game.phase !== 'over') throw new Error('Oyun zaten sürüyor.');
    // El arasında katılanları oyuncu yap.
    const players = room.members.filter((x) => x.role === 'player');
    if (players.length < 2) throw new Error('En az 2 oyuncu gerekli (bot ekleyebilirsin).');
    if (players.length > MAX_PLAYERS) throw new Error('En fazla 8 oyuncu.');
    room.game = new Game(players.map((p) => ({ id: p.id, name: p.name, bot: p.bot })), room.opts);
  }));

  socket.on('toLobby', hostOnly((room) => {
    room.game = null;
  }));

  socket.on('resetScores', hostOnly((room) => {
    room.scores = {};
  }));

  socket.on('act', (a = {}) => {
    const { room, m } = memberBySocket(socket);
    if (!room || !room.game) return fail('Oyun yok.');
    room.lastActive = Date.now();
    const g = room.game;
    try {
      switch (a.type) {
        case 'play': g.play(m.id, a.cardId, { color: a.color, target: a.target, bridge: a.bridge, combo: Array.isArray(a.combo) ? a.combo.slice(0, 8).map(String) : [] }); break;
        case 'isra': g.isra(m.id, a.israId, a.cardId, { color: a.color, target: a.target }); break;
        case 'draw': g.draw(m.id); break;
        case 'pass': g.pass(m.id); break;
        case 'answer': g.answer(m.id, Number(a.choice)); break;
        case 'erkam': g.erkamPick(m.id, Number(a.index)); break;
        case 'oku': g.oku(m.id); break;
        case 'catch': g.catchOku(m.id, a.target); break;
        case 'challenge': g.challenge(m.id); break;
        case 'vote': g.vote(m.id, !!a.valid); break;
        case 'referee':
          if (m.role !== 'teacher') throw new GameError('Yalnızca öğretmen-hakem karar verebilir.');
          g.refereeDecide(!!a.valid);
          break;
        default: throw new GameError('Bilinmeyen eylem.');
      }
    } catch (e) {
      if (!(e instanceof GameError)) console.error(e);
      return fail(e.message);
    }
    broadcast(room);
  });

  // Oyuncu menüye döndü. Lobide koltuğu boşalır; oyun sürerken koltuk bağlantısız kalır.
  socket.on('leave', () => {
    const { room, m } = memberBySocket(socket);
    if (!room || !m) return;
    socket.leave(room.code);
    socket.data.code = null;
    m.socketId = null;
    m.connected = false;
    if (!inPlay(room)) {
      room.members = room.members.filter((x) => x.id !== m.id);
      if (room.hostId === m.id) {
        const next = room.members.find((x) => !x.bot);
        if (next) room.hostId = next.id;
        else return rooms.delete(room.code);
      }
    }
    broadcast(room);
  });

  socket.on('chat', (text) => {
    const { room, m } = memberBySocket(socket);
    if (!room) return;
    const t = String(text || '').trim().slice(0, 200);
    if (!t) return;
    io.to(room.code).emit('chat', { name: m.name, text: t, t: Date.now() });
  });

  socket.on('disconnect', () => {
    const { room, m } = memberBySocket(socket);
    if (!room || !m || m.socketId !== socket.id) return;
    m.connected = false;
    m.socketId = null;
    // Lobideyken bağlantısı kopan oyuncuyu bir süre sonra çıkar.
    setTimeout(() => {
      if (!m.connected && !room.game && m.id !== room.hostId) {
        room.members = room.members.filter((x) => x.id !== m.id);
        broadcast(room);
      }
    }, 60000);
    broadcast(room);
  });
});

// Zamanlayıcılar (köprü itirazı, soru süresi, Hız Modu) ve botlar.
setInterval(() => {
  const now = Date.now();
  for (const [code, room] of rooms) {
    if (room.game) {
      let changed = false;
      for (let i = 0; i < 5 && room.game.tick(now); i++) changed = true;
      if (changed) broadcast(room);
    }
    const anyone = room.members.some((m) => !m.bot && m.connected);
    if (!anyone && now - room.lastActive > 2 * 60 * 60 * 1000) rooms.delete(code);
    else if (anyone) room.lastActive = now;
  }
}, 250);

server.listen(PORT, () => {
  console.log(`SİYER-UNO sunucusu çalışıyor: http://localhost:${PORT}`);
  const nets = require('os').networkInterfaces();
  for (const list of Object.values(nets))
    for (const n of list || []) if (n.family === 'IPv4' && !n.internal) console.log(`  Aynı ağdaki cihazlar için: http://${n.address}:${PORT}`);
});
