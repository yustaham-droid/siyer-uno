/* Çevrimdışı masa: oyun motorunu tarayıcıda çalıştırır, sunucu soketiyle aynı olayları yayar.
   Takım modunda aynı ekranda birden fazla insan oyuncu (takım) sırayla oynar: sıra başka bir takıma
   geçince masa perdelenir, takım dokununca kendi kartlarını görür. */
(() => {
  const BOT_NAMES = ['Kervan', 'Hira', 'Sabır', 'Emin', 'Vefa', 'Nur'];
  const rankOf = (w) => (w >= 5 ? 'Siyer Üstadı' : w >= 2 ? 'Sahabi' : 'Çırak');
  const QUIZ_MS = 25000;
  const ERKAM_MS = 20000;
  const TEAM_WINDOW_MS = 20000; // takım modunda köprüye itiraz süresi (takımlar sıralarından karar verir)
  const TEAM_VOTE_MS = 60000; // takım modunda öğretmenin köprüye karar verme süresi
  const TEAM_VERDICT_MS = 25000; // takım modunda akıllı hakemin kararını sınıf okusun, öğretmen isterse değiştirsin

  class LocalTable {
    constructor({ name, teams = null, bots = 3, bonus = true, speed = false, smartRef = true, mode = 'klasik' }) {
      this.handlers = {};
      this.opts = { bonus, speed, smartRef, mode };
      this.teamMode = Array.isArray(teams) && teams.length > 1;
      this.members = this.teamMode
        ? teams.map((n, i) => ({ id: 't' + i, name: n, bot: false, role: 'player' }))
        : [{ id: 'me', name: name || 'Sen', bot: false, role: 'player' }];
      for (let i = 0; i < bots; i++) this.members.push({ id: 'bot' + i, name: BOT_NAMES[i % BOT_NAMES.length], bot: true, role: 'player' });
      this.humans = this.members.filter((m) => !m.bot).map((m) => m.id);
      this.viewer = this.humans[0];
      this.covered = false;
      this.inbox = {}; // görünmeyen takımlara gelen özel olaylar, sıraları gelince gösterilir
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
      // Takım modunda köprü itirazlarına tahtanın başındaki öğretmen karar verir.
      this.game.hasReferee = this.teamMode;
      this.covered = this.teamMode;
      this.broadcast();
    }
    // Şu anda girdi beklenen insan oyuncu (yoksa null).
    actor() {
      const g = this.game;
      if (!g || g.phase === 'over' || g.phase === 'bridge') return null;
      let id = null;
      if (g.phase === 'quiz' && g.quiz) id = g.quiz.pid;
      else if (g.phase === 'erkam' && g.erkam) id = g.erkam.pid;
      else if (g.phase === 'play') id = g.curPlayer().id;
      return this.humans.includes(id) ? id : null;
    }
    room() {
      const viewer = this.members.find((m) => m.id === this.viewer);
      return {
        code: this.teamMode ? 'Takımlar' : 'Botlarla',
        local: true,
        teams: this.teamMode ? this.humans : null,
        cover: this.covered ? { name: viewer.name } : null,
        hostId: this.viewer,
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
        // Ensar ve Muhacir'de takımın iki oyuncusu da eli kazanmış sayılır.
        for (const id of g.winner.team || [g.winner.id]) {
          const sc = (this.scores[id] ||= { points: 0, wins: 0 });
          sc.points += g.winner.points;
          sc.wins += 1;
        }
      }
      if (this.teamMode) {
        const a = this.actor();
        if (a && a !== this.viewer) {
          this.viewer = a;
          this.covered = true;
        }
        if (g && g.phase === 'over') this.covered = false;
        // Sınıfta itiraz ve tartışma için daha uzun süre ver.
        const b = g && g.bridge;
        if (b && b.verdict && !b.longVerdict) {
          b.longVerdict = true;
          b.deadline = Date.now() + TEAM_VERDICT_MS;
        }
        if (b && !b.verdict && !b.challenger && !b.longWindow) {
          b.longWindow = true;
          b.deadline = Date.now() + TEAM_WINDOW_MS;
        }
        if (b && b.challenger && !b.longVote) {
          b.longVote = true;
          b.deadline = Date.now() + TEAM_VOTE_MS;
        }
      }
      if (g) for (const ev of g.privateEvents.splice(0)) (this.inbox[ev.to] ||= []).push(ev);
      this.fire('state', { now: Date.now(), room: this.room(), me: { id: this.viewer, role: 'player' }, game: g ? g.viewFor(this.viewer) : null });
      if (!this.covered) {
        const box = this.inbox[this.viewer] || [];
        this.inbox[this.viewer] = [];
        for (const ev of box) this.fire(ev.type, ev.data);
      }
    }
    uncover() {
      if (!this.covered) return;
      this.covered = false;
      // Takım tahtaya gelene kadar geçen süre sayılmasın.
      const g = this.game;
      if (g && g.phase === 'quiz' && g.quiz) g.quiz.deadline = Date.now() + QUIZ_MS;
      if (g && g.phase === 'erkam' && g.erkam) g.erkam.deadline = Date.now() + ERKAM_MS;
      this.broadcast();
    }
    // Oyuncu bir pencerede (köprü, renk seçimi…) düşünürken botlar ve süreler bekler.
    pause(on) {
      if (on) {
        if (!this.pausedAt) this.pausedAt = Date.now();
        return;
      }
      if (!this.pausedAt) return;
      if (this.game) this.game.shiftTimers(Date.now() - this.pausedAt);
      this.pausedAt = 0;
      this.broadcast();
    }
    tick() {
      if (!this.game || this.pausedAt) return;
      let changed = false;
      for (let i = 0; i < 5 && this.game.tick(Date.now()); i++) changed = true;
      if (changed) this.broadcast();
    }
    emit(evt, a = {}) {
      const g = this.game;
      try {
        if (evt === 'start') return this.newRound();
        if (evt === 'toLobby') return this.fire('exit');
        if (evt === 'uncover') return this.uncover();
        if (evt === 'chat') return this.fire('chat', { name: this.members[0].name, text: String(a).slice(0, 200), t: Date.now() });
        if (evt !== 'act' || !g) return;
        if (this.covered && !['challenge', 'referee', 'verdictOk'].includes(a.type)) return;
        // Takım modunda itiraz eden takım düğmeden seçilir; diğer hamleler sırası gelen takımındır.
        const id = this.teamMode && a.as && this.humans.includes(a.as) ? a.as : this.viewer;
        switch (a.type) {
          case 'play': g.play(id, a.cardId, { color: a.color, target: a.target, bridge: a.bridge, combo: Array.isArray(a.combo) ? a.combo : [] }); break;
          case 'isra': g.isra(id, a.israId, a.cardId, { color: a.color, target: a.target }); break;
          case 'draw': g.draw(id); break;
          case 'pass': g.pass(id); break;
          case 'answer': g.answer(id, Number(a.choice)); break;
          case 'erkam': g.erkamPick(id, Number(a.index)); break;
          case 'oku': g.oku(id); break;
          case 'catch': g.catchOku(id, a.target); break;
          case 'challenge': g.challenge(id); break;
          case 'vote': g.vote(id, !!a.valid); break;
          case 'referee':
            if (!this.teamMode) return;
            g.refereeDecide(!!a.valid);
            break;
          case 'verdictOk': g.acceptVerdict(); break;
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
