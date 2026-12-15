/* GitHub version: after every finished game the student's result (right/wrong per question) is sent to the teacher's
   Google Apps Script, and shown on teacher.html. Nothing for the student to do. */
(function () {
  'use strict';
  const URL_ = String(window.SYNC_URL || '').trim(), CLS = window.SYNC_CLASS || 'EXTRA';
  if (!URL_) return;
  const KR = 'extra-wb-games', KQ = 'extra-wb-queue';
  const jget = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  const jset = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const clean = (s, n) => { s = String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
  const ep = ev => +(String(ev.unit).match(/Ep (\d+)/) || [0, 0])[1];
  const title = ev => String(ev.unit).replace(/^Ep \d+\s*/, '');
  const slug = s => String(s).replace(/\s+/g, '').toLowerCase();
  const buf = {};
  let flushing = false;

  function rowOf(g) {
    const bad = g.items.filter(i => !i.ok).length;
    const lines = ['@' + g.title + '|' + g.act].concat(g.items.map(i => (i.ok ? '✓ ' : '✗ ') + i.q + ' → ' + i.g + (i.a > 1 ? ' (try ' + i.a + ')' : '')));
    return { user: g.user, cls: CLS, door: g.ep, task: slug(g.act), score: g.score, total: g.items.length, att: bad, star: g.stars, text: lines.join('\n').slice(0, 2900), ts: new Date(g.t).toISOString() };
  }
  function enqueue(rows) {
    const q = jget(KQ, []);
    rows.forEach(r => { const i = q.findIndex(x => x.user === r.user && x.door === r.door && x.task === r.task); if (i >= 0) q.splice(i, 1); q.push(r); });
    jset(KQ, q.slice(-120)); flush();
  }
  async function flush() {
    if (flushing) return; const q = jget(KQ, []); if (!q.length) return;
    flushing = true;
    try { await fetch(URL_, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ rows: q }) }); jset(KQ, []); } catch (e) {}
    flushing = false;
  }

  window.PE_READY = true;               // lets the game ask for the name first
  window.PE_SINK = function (ev) {
    try {
      const k = ep(ev) + '-' + slug(ev.act || '');
      if (ev.type === 'start') { buf[k] = []; return; }
      if (ev.type === 'answer') { (buf[k] = buf[k] || []).push({ q: clean(ev.q, 90), g: clean(ev.given, 50), ok: !!ev.ok, a: ev.attempt || 1 }); if (buf[k].length > 40) buf[k].shift(); return; }
      if (ev.type === 'finish') {
        const g = { user: ev.name, ep: ep(ev), title: title(ev), act: ev.act, score: ev.score, stars: ev.stars, t: Date.now(), items: buf[k] || [] };
        const all = jget(KR, {}); all[k] = g; jset(KR, all); buf[k] = [];
        enqueue([rowOf(g)]);
        return;
      }
      if (ev.type === 'open') {                                  // self-heal: resend everything once per visit
        const all = jget(KR, {}); const rows = Object.values(all).filter(g => g.user === ev.name).map(rowOf);
        if (rows.length) enqueue(rows); else flush();
      }
    } catch (e) { /* never break the game */ }
  };
})();
