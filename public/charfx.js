/* Karakter hareketleri: masadaki simgeler oyundaki olaylara tepki verir, 3B karakterler dokununca zıplar.
   Kodla yapılır; ek dosya ya da servis gerekmez. "Hareketi azalt" açık cihazlarda (Windows'ta animasyon
   efektleri kapalıysa) zıplama ve sallanma yerine yerinde hafif bir büyüyüp küçülme görünür. */
(() => {
  const reduce = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const EASE_OUT = 'cubic-bezier(0.23, 1, 0.32, 1)';
  const EASE_IN_OUT = 'cubic-bezier(0.77, 0, 0.175, 1)';
  // Eğri her adıma ayrı uygulanır; tüm animasyona verilse ara adımların zamanı kayar.
  const run = (el, frames, { duration, easing }) => el.animate(frames.map((f, i) => (i < frames.length - 1 ? { easing, ...f } : f)), { duration });
  // Simge alttan zıplar: ayakları yere basıyormuş gibi alt kenar sabit kalır.
  const MOVES = {
    // Kart oynadı: sevinçle zıplar.
    hop: [[
      { transform: 'translateY(0) scale(1, 1)' },
      { transform: 'translateY(2px) scale(1.08, 0.9)', offset: 0.15 },
      { transform: 'translateY(-16px) scale(0.95, 1.07)', offset: 0.45 },
      { transform: 'translateY(0) scale(1.06, 0.93)', offset: 0.8 },
      { transform: 'translateY(0) scale(1, 1)' },
    ], { duration: 480, easing: 'ease-out' }],
    // Kart çekti: hafifçe eğilir.
    dip: [[
      { transform: 'translateY(0) scale(1)' },
      { transform: 'translateY(3px) scale(0.96)', offset: 0.4 },
      { transform: 'translateY(0) scale(1)' },
    ], { duration: 260, easing: EASE_OUT }],
    // Ceza aldı: başını sallar.
    wobble: [[
      { transform: 'rotate(0)' },
      { transform: 'rotate(-12deg)', offset: 0.18 },
      { transform: 'rotate(10deg)', offset: 0.38 },
      { transform: 'rotate(-7deg)', offset: 0.58 },
      { transform: 'rotate(4deg)', offset: 0.78 },
      { transform: 'rotate(0)' },
    ], { duration: 620, easing: EASE_IN_OUT }],
    // OKU! dedi: büyüyüp zıplar.
    shout: [[
      { transform: 'translateY(0) scale(1)' },
      { transform: 'translateY(-10px) scale(1.18)', offset: 0.35 },
      { transform: 'translateY(0) scale(0.96)', offset: 0.7 },
      { transform: 'translateY(0) scale(1)' },
    ], { duration: 560, easing: EASE_OUT }],
    // Hareketi azalt açıkken: yer değiştirmeden kısa bir nabız.
    pulse: [[
      { transform: 'scale(1)' },
      { transform: 'scale(1.08)', offset: 0.4 },
      { transform: 'scale(1)' },
    ], { duration: 320, easing: EASE_OUT }],
  };

  function play(el, kind) {
    if (!el || !el.animate || !MOVES[kind]) return;
    const [frames, opts] = MOVES[reduce() ? 'pulse' : kind];
    el.style.transformOrigin = kind === 'wobble' ? '50% 85%' : '50% 100%';
    // Yeni hareket öncekini keser; yarıda kalan hareket üst üste binmez.
    (el._fx && el._fx.cancel());
    el._fx = run(el, frames, opts);
  }

  // Simgenin üstünde kısa bir yazı ("OKU!", "+2"). Masa yeniden çizilse de kaybolmasın diye body'ye eklenir.
  function bubble(el, text, cls = '') {
    if (!el || !el.isConnected) return;
    const r = el.getBoundingClientRect();
    if (!r.width) return;
    const b = document.createElement('div');
    b.className = 'fx-bubble ' + cls;
    b.textContent = text;
    b.style.left = r.left + r.width / 2 + 'px';
    b.style.top = r.top + 'px';
    document.body.appendChild(b);
    const rise = reduce() ? '0' : '-18px';
    const a = run(
      b,
      [
        { opacity: 0, transform: 'translate(-50%, -70%) scale(0.9)' },
        { opacity: 1, transform: 'translate(-50%, -100%) scale(1)', offset: 0.15 },
        { opacity: 1, transform: 'translate(-50%, -100%) scale(1)', offset: 0.75 },
        { opacity: 0, transform: `translate(-50%, calc(-100% + ${rise})) scale(1)` },
      ],
      { duration: 1300, easing: EASE_OUT }
    );
    a.onfinish = a.oncancel = () => b.remove();
  }

  // Masa durumundaki değişikliklerden kimin ne yaptığını bulup simgesini oynatır.
  let last = null;
  function onState(g, findAv) {
    const counts = {};
    for (const p of g.players) counts[p.id] = { n: p.count, oku: !!p.saidOku };
    const prev = last;
    last = { gid: g.gid, counts, over: g.phase === 'over' };
    if (!prev || prev.gid !== g.gid) return;
    for (const id in counts) {
      const a = prev.counts[id], b = counts[id];
      if (!a) continue;
      const el = findAv(id);
      if (!el) continue;
      const d = b.n - a.n;
      if (b.oku && !a.oku) play(el, 'shout'), bubble(el, 'OKU!', 'oku');
      else if (d < 0) play(el, 'hop');
      else if (d >= 2) play(el, 'wobble'), bubble(el, '+' + d, 'pen');
      else if (d === 1) play(el, 'dip');
    }
  }

  // 3B karakter: zıplayıp kendi etrafında bir tur döner.
  function mvHop(mv) {
    if (!mv || mv._hopping) return;
    mv._hopping = true;
    setTimeout(() => (mv._hopping = false), 800);
    if (mv.animate) {
      mv.style.transformOrigin = '50% 90%';
      if (reduce()) return void run(mv, ...MOVES.pulse);
      run(mv, MOVES.hop[0], { duration: 620, easing: 'ease-out' });
    }
    const t0 = performance.now(), T = 760;
    const step = (t) => {
      const k = Math.min(1, (t - t0) / T);
      const e = 1 - Math.pow(1 - k, 3);
      mv.setAttribute('orientation', `0deg 0deg ${Math.round(e * 360)}deg`);
      if (k < 1) requestAnimationFrame(step);
      else mv.setAttribute('orientation', '0deg 0deg 0deg');
    };
    requestAnimationFrame(step);
  }
  // Dokununca zıplasın (sürükleyip çevirmeyi engellemeden: yalnızca kısa dokunuşta).
  function bindMv(mv) {
    if (!mv || mv._fxBound) return;
    mv._fxBound = true;
    let down = null;
    mv.addEventListener('pointerdown', (e) => (down = { x: e.clientX, y: e.clientY, t: Date.now() }));
    mv.addEventListener('pointerup', (e) => {
      if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 8 && Date.now() - down.t < 400) mvHop(mv);
      down = null;
    });
  }

  window.SiyerFx = { play, bubble, onState, mvHop, bindMv };
})();
