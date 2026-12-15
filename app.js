/* English Extra · Interactive Workbook — static, no build step. Progress lives in the browser (localStorage). */
(function () {
  'use strict';
  const UNITS = window.UNITS || [];
  const KEY = 'extra-wb-v1';
  const COLORS = ['pink', 'blue', 'yellow', 'orange', 'violet', 'lime'];
  const ACTS = [
    { k: 'words', t: 'Word Rocket', ic: '🚀', d: 'Match the words' },
    { k: 'mc', t: 'Pick It', ic: '🎯', d: 'Choose the right one' },
    { k: 'gap', t: 'Type It', ic: '⌨️', d: 'Fill the gaps' },
    { k: 'order', t: 'Build It', ic: '🧩', d: 'Put the words in order' },
    { k: 'read', t: 'Story Time', ic: '📖', d: 'Read and answer' }
  ];

  /* ---------- teacher tracking (optional): sends answers to a Google Sheet, see tracker/README ---------- */
  const TRACK = (window.TRACK_URL || '').trim();
  function sid() { try { let i = localStorage.getItem('extra-wb-sid'); if (!i) { i = Math.random().toString(36).slice(2, 8); localStorage.setItem('extra-wb-sid', i); } return i; } catch (e) { return 'x'; } }
  const tracking = () => !!TRACK || !!window.PE_SINK;
  function track(ev) {
    if (!tracking() || !S.name) return;
    ev.name = S.name; ev.sid = sid();
    if (window.PE_SINK) { try { window.PE_SINK(ev); } catch (e) {} }
    if (!TRACK) return;
    try { fetch(TRACK, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(ev), keepalive: true }).catch(() => {}); } catch (e) {}
  }

  /* ---------- state ---------- */
  let S = load();
  function load() {
    try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1) return s; } catch (e) {}
    return { v: 1, name: '', xp: 0, best: {}, sound: true, days: [] };
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  const $ = (s, r) => (r || document).querySelector(s);
  function h(tag, attrs, ...kids) {
    const e = document.createElement(tag);
    for (const k in (attrs || {})) {
      const v = attrs[k];
      if (k === 'class') e.className = v;
      else if (k === 'html') e.innerHTML = v;
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else if (v !== false && v != null) e.setAttribute(k, v === true ? '' : v);
    }
    kids.flat().forEach(c => c != null && e.append(c.nodeType ? c : document.createTextNode(c)));
    return e;
  }
  const level = xp => Math.floor(xp / 150) + 1;
  const stars = (u, a) => (S.best[u + '-' + a] || 0);
  const starStr = n => '★'.repeat(n) + '☆'.repeat(3 - n);
  const colorOf = i => COLORS[i % COLORS.length];

  /* ---------- sound + confetti ---------- */
  let ac;
  function tone(freqs, dur = .12, type = 'triangle', vol = .12) {
    if (!S.sound) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      freqs.forEach((f, i) => {
        const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * dur;
        o.type = type; o.frequency.value = f; o.connect(g); g.connect(ac.destination);
        g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur * 1.6);
        o.start(t); o.stop(t + dur * 1.7);
      });
    } catch (e) {}
  }
  const sOK = () => tone([660, 880]), sNO = () => tone([220, 165], .14, 'sawtooth', .07), sWIN = () => tone([523, 659, 784, 1046], .13), sTap = () => tone([440], .05, 'square', .04);
  const cv = $('#fx'), cx = cv.getContext('2d'); let parts = [], raf = 0;
  function fit() { cv.width = innerWidth; cv.height = innerHeight; }
  addEventListener('resize', fit); fit();
  function confetti(n = 90, x = innerWidth / 2, y = innerHeight * .35) {
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    const cols = ['#FF5FA8', '#3D7BFF', '#FFD60A', '#FF8A1F', '#8B5CF6', '#C6FF3D', '#19C37D'];
    for (let i = 0; i < n; i++) parts.push({ x, y, vx: (Math.random() - .5) * 16, vy: -Math.random() * 14 - 4, s: 6 + Math.random() * 9, r: Math.random() * 6, vr: (Math.random() - .5) * .4, c: cols[i % cols.length], l: 1 });
    if (!raf) raf = requestAnimationFrame(tick);
  }
  function tick() {
    cx.clearRect(0, 0, cv.width, cv.height);
    parts.forEach(p => { p.vy += .45; p.x += p.vx; p.y += p.vy; p.r += p.vr; p.l -= .008; cx.save(); cx.translate(p.x, p.y); cx.rotate(p.r); cx.globalAlpha = Math.max(p.l, 0); cx.fillStyle = p.c; cx.strokeStyle = '#111'; cx.lineWidth = 2; cx.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * .66); cx.strokeRect(-p.s / 2, -p.s / 3, p.s, p.s * .66); cx.restore(); });
    parts = parts.filter(p => p.l > 0 && p.y < cv.height + 40);
    raf = parts.length ? requestAnimationFrame(tick) : 0;
    if (!raf) cx.clearRect(0, 0, cv.width, cv.height);
  }
  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 2200); }

  /* ---------- helpers ---------- */
  const norm = s => s.toLowerCase().replace(/[’‘`]/g, "'").replace(/[.!?,;:]+$/g, '').replace(/\s+/g, ' ').trim();
  function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; }
  function shuffleDiff(a) { let b, n = 0; do { b = shuffle(a); n++; } while (n < 20 && b.join() === a.join()); return b; }

  /* ---------- build question list per activity ---------- */
  function buildQs(u, k) {
    if (k === 'words') return [{ type: 'match', pairs: shuffle(u.words).slice(0, 6), prompt: 'Match each word with its meaning' }];
    if (k === 'mc') return u.mc.map(([q, o, a]) => ({ type: 'mc', q, o, a, prompt: 'Choose the correct answer' }));
    if (k === 'gap') return u.gap.map(([q, a]) => ({ type: 'gap', q, a: a.split('|'), prompt: 'Type the missing word(s)' }));
    if (k === 'order') return u.order.map(s => ({ type: 'order', s, prompt: 'Tap the words to build the sentence' }));
    if (k === 'read') return u.read.qs.map(([q, o, a], i) => ({ type: 'mc', q, o, a, text: i === 0 ? null : null, read: u.read, prompt: 'Read the story, then answer' }));
  }

  /* ---------- routes ---------- */
  function route() {
    const p = location.hash.replace(/^#\/?/, '').split('/');
    window.scrollTo(0, 0);
    if (p[0] === 'teacher') { if (window.PE_TEACHER && window.PE_IS_TEACHER) { topbar(); return window.PE_TEACHER($('#app')); } if (window.PE_READY === null && window.PE_SINK) { topbar(); $('#app').textContent = 'Connecting…'; return; } location.hash = '#/'; return; }
    if (p[0] === 'u' && UNITS[p[1] - 1]) {
      if (p[2] === 'a' && ACTS[p[3]]) {
        if (tracking() && window.PE_READY !== false && !S.name && (TRACK || window.PE_READY)) { location.hash = '#/'; setTimeout(() => { toast('Write your name first 👆'); const n = $('.name-row input'); n && n.focus(); }, 150); return; }
        return play(+p[1] - 1, +p[3]);
      }
      return unitPage(+p[1] - 1);
    }
    home();
  }
  addEventListener('hashchange', route);

  function topbar() {
    const t = $('#top'); t.textContent = '';
    t.append(h('div', { class: 'in' },
      h('div', { class: 'logo', onclick: () => location.hash = '#/' }, h('i', null, 'play'), 'english'),
      h('div', { class: 'sp' }),
      window.PE_IS_TEACHER ? h('button', { class: 'chip btn', onclick: () => location.hash = '#/teacher' }, '👩‍🏫 Students') : null,
      S.name ? h('span', { class: 'chip hide' }, '👋 ' + S.name) : null,
      h('span', { class: 'chip' }, '🔥 ', h('b', { id: 'streak' }, streak())),
      h('span', { class: 'chip xp', id: 'xpchip' }, '⚡ ', h('b', null, S.xp), ' XP · Lv ', level(S.xp)),
      h('button', { class: 'chip btn', title: 'Sound', onclick: () => { S.sound = !S.sound; save(); topbar(); } }, S.sound ? '🔊' : '🔇')));
  }
  function today() { return new Date().toISOString().slice(0, 10); }
  function touchDay() { if (!S.days.includes(today())) { S.days.push(today()); S.days = S.days.slice(-120); save(); } }
  function streak() {
    let n = 0, d = new Date();
    const has = x => S.days.includes(x.toISOString().slice(0, 10));
    if (!has(d)) d.setDate(d.getDate() - 1);
    while (has(d)) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }
  function totalStars() { return Object.values(S.best).reduce((a, b) => a + b, 0); }

  function home() {
    topbar();
    const app = $('#app'); app.textContent = '';
    const max = UNITS.length * ACTS.length * 3, got = totalStars();
    const nameIn = h('input', { placeholder: tracking() ? 'Your name (first + last)' : 'Your name', value: S.name, maxlength: 24, 'aria-label': 'Your name' });
    nameIn.addEventListener('input', () => { S.name = nameIn.value.trim(); save(); });
    nameIn.addEventListener('change', () => { S.name = nameIn.value.trim(); save(); topbar(); toast(S.name ? 'Hi, ' + S.name + '! 🎉' : 'Name cleared'); });
    app.append(
      h('section', { class: 'hero' },
        h('span', { class: 'stick s1' }, '🎬'), h('span', { class: 'stick s2' }, '⭐'), h('span', { class: 'stick s3' }, '💬'),
        h('h1', null, 'Play your', h('br'), 'English!'),
        h('p', null, '15 episodes. 75 games. Win stars, get XP, keep your streak alive.'),
        h('div', { class: 'name-row' }, nameIn, tracking() ? h('span', { class: 'tag', style: 'align-self:center' }, '👀 Your teacher sees your answers') : null),
        h('div', { class: 'meter' }, h('div', { class: 'l' }, h('span', null, '⭐ Stars collected'), h('span', null, got + ' / ' + max)), h('div', { class: 'bar' }, h('i', { style: 'width:' + Math.max(got / max * 100, 3) + '%' })))),
      h('div', { class: 'grid' }, UNITS.map((u, i) => {
        const g = ACTS.reduce((s, a) => s + stars(i, a.k), 0), full = g === ACTS.length * 3;
        return h('button', { class: 'uc c-' + colorOf(i), onclick: () => location.hash = '#/u/' + (i + 1) },
          full ? h('span', { class: 'done' }, '🏆') : null,
          h('span', { class: 'n' }, 'EPISODE ' + (i + 1)), h('span', { class: 'em' }, u.emoji), h('h3', null, u.title), h('span', { class: 'g' }, u.grammar.join(' · ')),
          h('span', { class: 'stars' }, h('div', { class: 'bar sm', style: 'flex:1;background:#fff' }, h('i', { style: 'width:' + g / (ACTS.length * 3) * 100 + '%' })), g + '/' + ACTS.length * 3 + ' ⭐'));
      })),
      h('div', { class: 'share' }, tracking() ? h('div', null, h('h3', null, 'Your teacher sees your results'), h('p', null, 'Finish a game and it is sent automatically.')) : h('div', null, h('h3', null, 'Send your results to your teacher'), h('p', null, 'Copy your score card and paste it in the chat.')),
        tracking() ? null : h('button', { class: 'go', onclick: copyReport }, '📋 Copy my results'),
        h('button', { class: 'go', onclick: e => { const b = e.currentTarget; if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Tap again to delete everything'; setTimeout(() => { delete b.dataset.sure; b.textContent = '🗑 Reset'; }, 3500); return; } S = { v: 1, name: '', xp: 0, best: {}, sound: true, days: [] }; save(); home(); } }, '🗑 Reset')));
  }
  function copyReport() {
    const lines = ['Play English workbook — ' + (S.name || 'student'), 'XP: ' + S.xp + ' · Stars: ' + totalStars() + '/' + UNITS.length * 15, ''];
    UNITS.forEach((u, i) => lines.push('Ep ' + (i + 1) + ' ' + u.title + ': ' + ACTS.map(a => starStr(stars(i, a.k))).join(' ')));
    const t = lines.join('\n');
    (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast('Copied! Paste it to your teacher 📋'), () => { const ta = h('textarea', { readonly: true, style: 'width:100%;min-height:140px;margin-top:12px;border:3px solid #111;border-radius:14px;padding:10px;font:14px monospace' }); ta.value = t; $('.share').append(ta); ta.focus(); ta.select(); toast('Select all and copy'); });
  }

  function unitPage(i) {
    topbar();
    const u = UNITS[i], app = $('#app'); app.textContent = '';
    app.append(
      h('button', { class: 'crumb', onclick: () => location.hash = '#/' }, '← All episodes'),
      h('section', { class: 'uhero c-' + colorOf(i) }, h('div', { class: 'big' }, u.emoji),
        h('div', null, h('h1', null, 'Ep ' + (i + 1) + ' · ' + u.title), h('p', null, u.blurb), h('div', { class: 'tags' }, u.grammar.map(g => h('span', { class: 'tag' }, g))))),
      h('div', { class: 'acts c-' + colorOf(i) }, ACTS.map((a, j) => h('button', { class: 'act', onclick: () => location.hash = '#/u/' + (i + 1) + '/a/' + j },
        h('span', { class: 'ic' }, a.ic), h('div', null, h('h3', null, a.t), h('small', null, a.d)), h('span', { class: 'st' }, starStr(stars(i, a.k)))))),
      i < UNITS.length - 1 ? h('div', { class: 'foot' }, h('button', { class: 'go', onclick: () => location.hash = '#/u/' + (i + 2) }, 'Next episode →')) : null);
  }

  /* ---------- player ---------- */
  function play(ui, ai) {
    topbar();
    const u = UNITS[ui], A = ACTS[ai], qs = buildQs(u, A.k), app = $('#app'); app.textContent = '';
    app.className = 'c-' + colorOf(ui);
    let idx = 0, correct = 0, tries = 0, combo = 0, bestCombo = 0, gained = 0;
    const total = A.k === 'words' ? 6 : qs.length;
    const wrap = h('div', { class: 'play' }), body = h('div'), bar = h('i', { style: 'width:0' }), comboEl = h('span', { class: 'combo' }, '');
    const fb = h('div', { class: 'fb' }); document.body.append(fb);
    const cleanup = () => { fb.remove(); app.className = ''; removeEventListener('hashchange', cleanup); removeEventListener('keydown', keys); };
    addEventListener('hashchange', cleanup);
    wrap.append(h('div', { class: 'phead' }, h('button', { class: 'x', 'aria-label': 'Close', onclick: () => location.hash = '#/u/' + (ui + 1) }, '✕'), h('div', { class: 'bar' }, bar), comboEl), body);
    app.append(wrap);
    let doneFn = null, cur = null;
    function log(q, given, ok) { track({ type: 'answer', unit: 'Ep ' + (ui + 1) + ' ' + u.title, act: A.t, q: q, given: given, ok: ok, attempt: tries + 1 }); }
    function progress(n) { bar.style.width = (n / total * 100) + '%'; }
    function award(first) {
      const p = first ? 10 : 5; gained += p; S.xp += p; combo = first ? combo + 1 : 0; bestCombo = Math.max(bestCombo, combo); save();
      comboEl.textContent = combo > 1 ? '🔥 x' + combo : ''; if (combo > 1) comboEl.classList.add('bump');
      setTimeout(() => comboEl.classList.remove('bump'), 500);
      topbar();
    }
    function showFb(ok, msg, next) {
      fb.className = 'fb show ' + (ok ? 'ok' : 'no'); fb.textContent = '';
      fb.append(h('div', { class: 'in' }, h('span', { class: 'em' }, ok ? ['🎉', '🔥', '💪', '✨', '🙌'][Math.random() * 5 | 0] : '💡'), h('div', { class: 'tx' }, h('b', null, ok ? ['Nice!', 'Yes!', 'Perfect!', 'Boom!', 'Great!'][Math.random() * 5 | 0] : 'Not quite'), msg || ''), h('button', { class: 'go', id: 'nextbtn', onclick: next }, 'Continue')));
      setTimeout(() => { const b = $('#nextbtn'); b && b.focus(); }, 50);
    }
    function hideFb() { fb.classList.remove('show'); }
    function advance() { hideFb(); idx++; tries = 0; progress(idx); if (idx >= qs.length) return finish(); show(); }
    function resolved(ok, answerText) {
      // called when a question is finished (right, or revealed after 2nd miss)
      if (ok) { correct += tries === 0 ? 1 : 0.5; sOK(); const r = $('.card'); const b = r.getBoundingClientRect(); confetti(18, b.left + b.width / 2, b.top + 40); showFb(true, answerText ? 'Answer: ' + answerText : '', advance); }
      else { sNO(); showFb(false, 'Answer: ' + answerText, advance); }
    }
    function miss(answerText, canRetry) {
      award(false);
      tries++; sNO();
      if (tries >= 2 || !canRetry) { return resolved(false, answerText); }
      fb.className = 'fb show no'; fb.textContent = '';
      fb.append(h('div', { class: 'in' }, h('span', { class: 'em' }, '🤔'), h('div', { class: 'tx' }, h('b', null, 'Try again!'), 'One more go.'), h('button', { class: 'go', onclick: hideFb }, 'OK')));
      setTimeout(() => { const b = $('.fb .go'); b && b.focus(); }, 50);
    }
    function hit(answerText) { const first = tries === 0; award(first); resolved(true, answerText); }

    function qWithBlank(t) { const ps = t.split('___'); const out = []; ps.forEach((x, i) => { out.push(x); if (i < ps.length - 1) out.push(h('span', { class: 'blank' }, '\u00a0?\u00a0')); }); return out; }
    function card(q, inner, extra) {
      return h('div', { class: 'card' }, h('span', { class: 'kicker' }, A.ic + ' ' + (q.prompt || A.t)), extra || null, inner);
    }
    function show() {
      body.textContent = ''; const q = qs[idx]; cur = q;
      if (q.type === 'mc') {
        const letters = 'ABCD', opts = h('div', { class: 'opts' });
        const order = q.o.map((t, i) => i); const ord = shuffle(order);
        ord.forEach((oi, n) => opts.append(h('button', { class: 'opt', onclick: e => pick(e.currentTarget, oi) }, h('kbd', null, n + 1), q.o[oi])));
        function pick(btn, oi) {
          log(q.q, q.o[oi], oi === q.a);
          if (oi === q.a) { btn.classList.add('ok'); [...opts.children].forEach(b => b.disabled = true); hit(q.o[q.a]); }
          else { btn.classList.add('no'); btn.disabled = true; miss(q.o[q.a], true); }
        }
        const rd = q.read ? h('div', { class: 'read' }, h('b', null, q.read.title), q.read.text) : null;
        body.append(card(q, h('div', null, h('div', { class: 'q' }, qWithBlank(q.q)), opts), rd));
      }
      if (q.type === 'gap') {
        const parts = q.q.split('___'), hint = (q.q.match(/\(([^)]+)\)\s*$/) || [])[1];
        const inp = h('input', { class: 'inp', autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false', 'aria-label': 'Your answer', placeholder: 'type here…' });
        const qtxt = h('div', { class: 'q' }, parts[0], h('span', { class: 'blank' }, ' ??? '), parts[1] || '');
        const btn = h('button', { class: 'go', onclick: submit }, 'Check');
        function submit() {
          const v = norm(inp.value); if (!v) return;
          log(q.q, inp.value, q.a.some(a => norm(a) === v));
          if (q.a.some(a => norm(a) === v)) { inp.classList.add('ok'); inp.disabled = true; btn.disabled = true; hit(q.a[0]); }
          else { inp.classList.add('no'); setTimeout(() => inp.classList.remove('no'), 500); miss(q.a[0], true); if (tries < 2) { inp.select(); } }
        }
        inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.stopPropagation(); submit(); } });
        body.append(card(q, h('div', null, qtxt, inp, h('div', { class: 'foot' }, btn))));
        setTimeout(() => inp.focus(), 80);
      }
      if (q.type === 'order') {
        const PROPER = /^(I|I'm|I'll|I've|I'd|Mia|Zoe|Leo|Sam|London|Spain|Brazil|Paris|Rome|Italy|Chloe)\b/;
        const toks = q.s.split(' ').map((w, i) => (i === 0 && !PROPER.test(w)) ? w.charAt(0).toLowerCase() + w.slice(1) : w);
        const pool = h('div', { class: 'tiles' }), tray = h('div', { class: 'tray tiles' }); let placed = [];
        const tiles = shuffleDiff(toks.map((w, i) => ({ w, i })));
        const els = tiles.map(t => h('button', { class: 'tile', onclick: () => place(t, els[tiles.indexOf(t)]) }, t.w));
        els.forEach(e => pool.append(e));
        function place(t, el) { sTap(); el.classList.add('used'); placed.push(t); redraw(); }
        function redraw() {
          tray.textContent = '';
          placed.forEach((t, n) => tray.append(h('button', { class: 'tile', onclick: () => { sTap(); placed.splice(n, 1); els[tiles.indexOf(t)].classList.remove('used'); redraw(); } }, t.w)));
          btn.disabled = placed.length !== toks.length;
        }
        const btn = h('button', { class: 'go', disabled: true, onclick: () => {
          const ans = placed.map(t => t.w).join(' ');
          log(q.s, ans, norm(ans) === norm(toks.join(' ')));
          if (norm(ans) === norm(toks.join(' ')) || alt(q).some(a => norm(a) === norm(ans))) { tray.classList.add('ok'); btn.disabled = true; hit(q.s); }
          else { tray.classList.add('no'); setTimeout(() => tray.classList.remove('no'), 500); miss(q.s, true); }
        } }, 'Check');
        function alt(q) { return (q.alt || []).map(a => a); }
        body.append(card(q, h('div', null, h('div', { class: 'q' }, 'Make a sentence'), tray, pool, h('div', { class: 'foot' }, h('button', { class: 'ghost', onclick: () => { placed = []; els.forEach(e => e.classList.remove('used')); redraw(); } }, 'Clear'), btn))));
      }
      if (q.type === 'match') {
        const L = q.pairs.map((p, i) => ({ t: p[0], i })), R = shuffleDiff(q.pairs.map((p, i) => ({ t: p[1], i })));
        let sel = null, done = 0, slips = 0;
        const mk = (it, side) => { const b = h('button', { class: 'mi', onclick: () => click(b, it, side) }, it.t); b.__it = it; b.__side = side; return b; };
        const lc = h('div', { class: 'col' }, L.map(x => mk(x, 'L'))), rc = h('div', { class: 'col' }, R.map(x => mk(x, 'R')));
        function click(b, it, side) {
          sTap();
          if (!sel) { sel = b; b.classList.add('pick'); return; }
          if (sel.__side === side) { sel.classList.remove('pick'); sel = b; b.classList.add('pick'); return; }
          { const a = sel.__side === 'L' ? sel.__it : it, c = sel.__side === 'L' ? it : sel.__it; track({ type: 'answer', unit: 'Ep ' + (ui + 1) + ' ' + u.title, act: A.t, q: q.pairs[a.i][0], given: c.t, ok: a.i === c.i, attempt: 1 }); }
          if (sel.__it.i === it.i) {
            sel.classList.remove('pick'); sel.classList.add('done'); b.classList.add('done'); sel = null; done++; award(true); sOK(); progress(done);
            const r = b.getBoundingClientRect(); confetti(10, r.left, r.top);
            if (done === L.length) { correct = Math.max(L.length - slips * .5, L.length * .4); setTimeout(finish, 600); }
          } else { slips++; sNO(); award(false); const a = sel, c = b; a.classList.remove('pick'); a.classList.add('bad'); c.classList.add('bad'); sel = null; setTimeout(() => { a.classList.remove('bad'); c.classList.remove('bad'); }, 450); }
        }
        body.append(card(q, h('div', null, h('div', { class: 'q' }, 'Tap a word, then its partner'), h('div', { class: 'mt' }, lc, rc))));
      }
    }
    function keys(e) {
      if (!cur || cur.type !== 'mc') return;
      if (/^[1-4]$/.test(e.key)) { const b = $('.opts')?.children[+e.key - 1]; b && !b.disabled && b.click(); }
    }
    addEventListener('keydown', keys);

    function finish() {
      hideFb();
      const score = A.k === 'words' ? correct / total : correct / qs.length;
      const n = score >= .9 ? 3 : score >= .6 ? 2 : score >= .3 ? 1 : 0, k = ui + '-' + A.k, prev = S.best[k] || 0;
      if (n > prev) S.best[k] = n; touchDay();
      track({ type: 'finish', unit: 'Ep ' + (ui + 1) + ' ' + u.title, act: A.t, score: Math.round(score * 100), stars: n, xp: S.xp + n * 10, total: Object.values(S.best).reduce((a, b) => a + b, 0) });
      const bonus = n * 10; S.xp += bonus; gained += bonus; save(); topbar();
      sWIN(); setTimeout(() => confetti(160), 100); setTimeout(() => confetti(80, innerWidth * .2, innerHeight * .5), 400); setTimeout(() => confetti(80, innerWidth * .8, innerHeight * .5), 600);
      const titles = ['Keep going!', 'Good job!', 'Great work!', 'LEGENDARY!'];
      body.textContent = ''; progress(total);
      const nextAi = ai + 1 < ACTS.length ? ai + 1 : null;
      body.append(h('div', { class: 'card res' },
        h('div', { class: 'trophy' }, ['💪', '👏', '🥇', '🏆'][n]),
        h('h2', null, titles[n]), h('div', null, S.name ? S.name + ', you finished ' + A.t : 'You finished ' + A.t),
        h('div', { class: 'big-stars' }, [0, 1, 2].map(i => h('span', { class: i < n ? '' : 'off', style: 'animation-delay:' + (i * .2 + .2) + 's' }, '⭐'))),
        h('div', { class: 'stats' }, h('div', { class: 'stat' }, h('b', null, '+' + gained), 'XP'), h('div', { class: 'stat' }, h('b', null, Math.round(score * 100) + '%'), 'score'), h('div', { class: 'stat' }, h('b', null, '🔥' + bestCombo), 'best combo')),
        h('div', { class: 'row' }, h('button', { class: 'go alt', onclick: () => { cleanup(); play(ui, ai); } }, '↻ Again'),
          nextAi != null ? h('button', { class: 'go', onclick: () => location.hash = '#/u/' + (ui + 1) + '/a/' + nextAi }, ACTS[nextAi].ic + ' ' + ACTS[nextAi].t + ' →') : h('button', { class: 'go', onclick: () => location.hash = '#/u/' + (ui + 1) }, 'Episode menu →'))));
      if (n === 3) toast('3 stars! ⭐⭐⭐');
    }
    track({ type: 'start', unit: 'Ep ' + (ui + 1) + ' ' + u.title, act: A.t });
    progress(0); show();
  }

  window.PE = { h, $, toast, colorOf, UNITS, ACTS, getName: () => S.name, setName: n => { S.name = n; save(); topbar(); } };
  addEventListener('pe-ready', () => { const hs = location.hash; topbar(); if (/^#\/?$|^$/.test(hs)) home(); else if (/^#\/teacher/.test(hs)) route(); });
  touchDay(); route();
  setTimeout(() => track({ type: 'open' }), 0);
})();
