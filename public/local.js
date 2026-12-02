/* Çevrimdışı masa: oyun motorunu tarayıcıda çalıştırır, sunucu soketiyle aynı olayları yayar. */
(() => {
  const BOT_NAMES = ['Ensar', 'Muhacir', 'Kervan', 'Hira', 'Sabır', 'Emin'];
  const rankOf = (w) => (w >= 5 ? 'Siyer Üstadı' : w >= 2 ? 'Sahabi' : 'Çırak');

  class LocalTable {
    constructor({ name, bots = 3, bonus = true, speed = false }) {
      this.handlers = {};
      this.opts = { bonus, speed };
      this.members = [{ id: 'me', name: name || 'Sen', bot: false, role: 'player' }];
      for (let i = 0; i < bots; i++) this.members.push({ id: 'bot' + i, name: BOT_NAMES[i % BOT_NAMES.length], bot: true, role: 'player' });
      this.scores = {};
      this.game = null;
      this.timer = setInterval(() => this.tick(), 250);
      setTimeout(() => this.newRound(), 0);
    }
    on(evt, fn) {
      (this.handlers[evt] ||= []).push(fn);
      return this;
    }
    fire(evt, data) {
      for (const fn of this.handlers[evt] || []) fn(data);
    }
    close() {
      clearInterval(this.timer);
      this.handlers = {};
    }
    newRound() {
      const { Game } = window.SiyerEngine;
      this.game = new Game(this.members.map((m) => ({ id: m.id, name: m.name, bot: m.bot })), this.opts);
      this.broadcast();
    }
    room() {
      return {
        code: 'Botlarla',
        local: true,
        hostId: 'me',
        opts: this.opts,
        started: true,
        members: this.members.map((m) => ({
          ...m, connected: true,
          score: this.scores[m.id]?.points || 0,
          wins: this.scores[m.id]?.wins || 0,
          rank: rankOf(this.scores[m.id]?.wins || 0),
        })),
      };
    }
    broadcast() {
      const g = this.game;
      if (g && g.phase === 'over' && !g.scored) {
        g.scored = true;
        const sc = (this.scores[g.winner.id] ||= { points: 0, wins: 0 });
        sc.points += g.winner.points;
        sc.wins += 1;
      }
      this.fire('state', { now: Date.now(), room: this.room(), me: { id: 'me', role: 'player' }, game: g ? g.viewFor('me') : null });
      if (g) for (const ev of g.privateEvents.splice(0)) if (ev.to === 'me') this.fire(ev.type, ev.data);
    }
    tick() {
      if (!this.game) return;
      let changed = false;
      for (let i = 0; i < 5 && this.game.tick(Date.now()); i++) changed = true;
      if (changed) this.broadcast();
    }
    emit(evt, a = {}) {
      const g = this.game;
      try {
        if (evt === 'start') return this.newRound();
        if (evt === 'toLobby') return this.fire('exit');
        if (evt === 'chat') return this.fire('chat', { name: this.members[0].name, text: String(a).slice(0, 200), t: Date.now() });
        if (evt !== 'act' || !g) return;
        const id = 'me';
        switch (a.type) {
          case 'play': g.play(id, a.cardId, { color: a.color, target: a.target, bridge: a.bridge }); break;
          case 'isra': g.isra(id, a.israId, a.cardId, { color: a.color, target: a.target }); break;
          case 'draw': g.draw(id); break;
          case 'pass': g.pass(id); break;
          case 'answer': g.answer(id, Number(a.choice)); break;
          case 'erkam': g.erkamPick(id, Number(a.index)); break;
          case 'oku': g.oku(id); break;
          case 'catch': g.catchOku(id, a.target); break;
          case 'challenge': g.challenge(id); break;
          case 'vote': g.vote(id, !!a.valid); break;
          default: return;
        }
      } catch (e) {
        if (!(e instanceof window.SiyerEngine.GameError)) console.error(e);
        return this.fire('err', e.message);
      }
      this.broadcast();
    }
  }
  window.LocalTable = LocalTable;
})();
