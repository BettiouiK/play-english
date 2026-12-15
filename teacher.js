/* Teacher page: loads the students' results from the Apps Script and shows right/wrong per question. */
(function () {
  'use strict';
  const URL_ = String(window.SYNC_URL || '').trim(), CLS = window.SYNC_CLASS || 'EXTRA', KK = 'extra-wb-teacher-key';
  const $ = s => document.querySelector(s);
  function h(tag, attrs, ...kids) {
    const e = document.createElement(tag);
    for (const k in (attrs || {})) { const v = attrs[k]; if (k === 'class') e.className = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (v !== false && v != null) e.setAttribute(k, v === true ? '' : v); }
    kids.flat().forEach(c => c != null && e.append(c.nodeType ? c : document.createTextNode(c)));
    return e;
  }
  const COLORS = ['pink', 'blue', 'yellow', 'orange', 'violet', 'lime'];
  const ago = t => { if (!t) return 'never'; const m = Math.round((Date.now() - t) / 60000); return m < 2 ? 'just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }); };
  const when = t => new Date(t).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const starStr = n => '★'.repeat(n) + '☆'.repeat(3 - n);
  const toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 2200); };

  let rows = [], tab = 'students', sel = null, loaded = false, filter = '';
  const keyIn = h('input', { type: 'password', placeholder: 'Teacher key', style: 'border:3px solid #111;border-radius:14px;padding:10px 12px;font:700 16px var(--f2);flex:1;min-width:160px' });
  try { keyIn.value = localStorage.getItem(KK) || ''; } catch (e) {}
  const status = h('span', { style: 'font-weight:700' });
  const load = h('button', { class: 'go', onclick: () => fetchRows(true) }, '🔄 Load results');
  const search = h('input', { placeholder: 'Search nickname', style: 'border:3px solid #111;border-radius:14px;padding:10px 12px;font:700 16px var(--f2);min-width:150px', oninput: e => { filter = e.target.value.trim().toLowerCase(); sel = null; draw(); } });
  const tabs = h('div', { class: 'tabs' }), body = h('div');
  $('#app').append(h('h1', { class: 'f1 thead' }, '👩‍🏫 Your students'),
    h('div', { class: 'card' }, h('div', { style: 'display:flex;gap:10px;flex-wrap:wrap;align-items:center' }, keyIn, load, search, h('button', { class: 'go alt', onclick: csv }, '⬇ CSV')), h('div', { style: 'margin-top:10px' }, status)),
    tabs, body);
  keyIn.addEventListener('keydown', e => { if (e.key === 'Enter') fetchRows(true); });

  async function fetchRows(manual) {
    if (!URL_) { status.textContent = 'No results address in config.js'; return; }
    const key = keyIn.value.trim(); if (!key) { if (manual) status.textContent = 'Type your teacher key first.'; return; }
    status.textContent = 'Loading…';
    try {
      const r = await fetch(URL_ + '?mode=all&key=' + encodeURIComponent(key)); const j = await r.json();
      if (j.error) { status.textContent = 'Wrong teacher key.'; return; }
      try { localStorage.setItem(KK, key); } catch (e) {}
      rows = (j.rows || []).filter(x => String(x.cls) === CLS && !String(x.user).startsWith('_'));
      loaded = true; status.textContent = 'Updated ' + new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) + ' · ' + rows.length + ' games';
      draw();
    } catch (e) { status.textContent = 'Could not load results. Check the internet and try again.'; }
  }

  function parseRow(r) {
    const lines = String(r.text || '').split('\n'); const head = (lines[0] || '').startsWith('@') ? lines.shift().slice(1).split('|') : ['', ''];
    return { ep: +r.door, title: head[0] || 'Episode ' + r.door, act: head[1] || r.task, score: +r.score, stars: +r.star || 0, ok: (+r.total) - (+r.att), bad: +r.att, t: Date.parse(r.ts) || 0,
      items: lines.filter(Boolean).map(l => ({ ok: l.startsWith('✓'), txt: l.slice(2) })) };
  }
  function students() {
    const m = new Map();
    rows.forEach(r => { const u = String(r.user); if (filter && !u.toLowerCase().includes(filter)) return; const s = m.get(u) || { name: u, games: [], seen: 0 }; const g = parseRow(r); s.games.push(g); s.seen = Math.max(s.seen, g.t); m.set(u, s); });
    return [...m.values()].map(s => { s.stars = s.games.reduce((a, g) => a + g.stars, 0); s.wrong = s.games.reduce((a, g) => a + g.bad, 0); return s; }).sort((a, b) => b.seen - a.seen);
  }

  function drawTabs() { tabs.textContent = ''; [['students', '👥 Students'], ['hard', '🔥 Hardest questions']].forEach(([k, t]) => tabs.append(h('button', { class: 'tabb' + (tab === k ? ' on' : ''), onclick: () => { tab = k; sel = null; draw(); } }, t))); }
  function draw() {
    drawTabs(); body.textContent = '';
    if (!loaded) { body.append(h('div', { class: 'card' }, h('div', { class: 'q' }, 'Type your teacher key and press “Load results”.'), h('p', null, 'The key is the same one as for the Advent calendar. The browser remembers it.'))); return; }
    if (tab === 'hard') return drawHard();
    const list = students();
    if (sel) { const s = list.find(x => x.name === sel); if (s) return drawStudent(s); sel = null; }
    if (!list.length) { body.append(h('div', { class: 'card' }, h('div', { class: 'q' }, 'No results yet'), h('p', null, 'When a student finishes a game, it appears here.'))); return; }
    body.append(h('div', { class: 'grid' }, list.map((s, i) => h('button', { class: 'uc c-' + COLORS[i % COLORS.length], onclick: () => { sel = s.name; draw(); } },
      h('span', { class: 'n' }, ago(s.seen)), h('h3', null, s.name), h('span', { class: 'g' }, s.games.length + ' games · ⭐ ' + s.stars + ' · ✗ ' + s.wrong + ' mistakes')))));
  }
  function drawStudent(s) {
    body.append(h('button', { class: 'crumb', onclick: () => { sel = null; draw(); } }, '← All students'), h('h2', { class: 'f1', style: 'font-size:34px;margin-bottom:6px' }, s.name),
      h('p', { style: 'font-weight:700;margin-bottom:16px' }, 'Last played ' + ago(s.seen) + ' · ' + s.games.length + ' of 75 games · ⭐ ' + s.stars + ' / 225'));
    s.games.sort((a, b) => b.t - a.t).forEach(g => {
      const det = h('div', { class: 'items', hidden: true }, g.items.map(i => h('div', { class: 'it ' + (i.ok ? 'ok' : 'no') }, h('b', null, i.ok ? '✓' : '✗'), h('span', null, i.txt))));
      body.append(h('div', { class: 'gcard' }, h('button', { class: 'ghead', onclick: () => { det.hidden = !det.hidden; } },
        h('span', null, 'Ep ' + g.ep + ' ' + g.title + ' · ' + g.act), h('span', { class: 'sc' }, g.score + '% ' + starStr(g.stars) + (g.bad ? ' · ' + g.bad + (g.bad === 1 ? ' mistake' : ' mistakes') : ' · no mistakes')), h('small', null, when(g.t))), det));
    });
  }
  function drawHard() {
    const agg = new Map();
    students().forEach(s => s.games.forEach(g => g.items.filter(i => !i.ok).forEach(i => { const q = i.txt.split(' → ')[0]; const k = g.ep + '|' + q; const o = agg.get(k) || { ep: g.ep, title: g.title, act: g.act, q, n: 0, who: new Set() }; o.n++; o.who.add(s.name); agg.set(k, o); })));
    const list = [...agg.values()].sort((a, b) => b.n - a.n).slice(0, 25);
    if (!list.length) { body.append(h('div', { class: 'card' }, 'No mistakes recorded yet.')); return; }
    list.forEach(o => body.append(h('div', { class: 'it no' }, h('b', null, o.n + '✗'), h('span', null, o.q), h('em', null, ' · Ep ' + o.ep + ' · ' + o.act + ' · ' + [...o.who].join(', ')))));
  }
  function csv() {
    if (!rows.length) { toast('Load results first'); return; }
    const esc = v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
    const out = [['student', 'episode', 'game', 'score %', 'stars', 'right', 'mistakes', 'when', 'answers']].concat(rows.map(r => { const g = parseRow(r); return [r.user, g.ep + ' ' + g.title, g.act, g.score, g.stars, g.ok, g.bad, r.ts, g.items.map(i => (i.ok ? '✓ ' : '✗ ') + i.txt).join(' | ')]; })).map(r => r.map(esc).join(',')).join('\n');
    const a = h('a', { href: URL.createObjectURL(new Blob(['﻿' + out], { type: 'text/csv' })), download: 'play-english-results.csv' }); document.body.append(a); a.click(); a.remove();
  }
  draw();
  if (keyIn.value) fetchRows(false);
  setInterval(() => { if (loaded && !document.hidden) fetchRows(false); }, 45000);
})();
