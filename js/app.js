/* إتقان Quiz — ETQAN QUIZ
   تطبيق تدريب على IFRS و SOCPA: تدريب حسب المعيار، امتحان شامل، تحدّي بين الزوار، لوحة ترتيب.
   ملاحظة: كل الأسئلة مؤلَّفة داخل التطبيق بأسلوب الامتحان، وليست أسئلة رسمية من الجهات المصدرة. */
(function () {
  'use strict';
  const view = document.getElementById('view');
  const RAW = (window.EQ_DATA || []);
  const TRACKS = [];
  const _byId = {};
  const TOPICS = {};   // topicId -> {trackId, trackName, id, name, qs:[{id,q,o,c,e}]}
  const TIDS = {};     // trackId -> [topicId]
  const ALLQ = [];     // [{tid, qi, id}]
  let TOTALQ = 0;
  let SESSIONS = [];

  // أقسام الشهادات: ملفات بنك الأسئلة كبيرة، فبتتحمّل أول مرة يتفتح القسم
  const EXTRA_TRACKS = [
    { id: 'cia', name: 'CIA', sub: 'مراجع داخلي معتمد — Certified Internal Auditor', qs: 954,
      files: ['data/cia-p1.js', 'data/cia-p2.js', 'data/cia-p3.js'] },
    { id: 'cpa', name: 'CPA', sub: 'محاسب قانوني أمريكي — Uniform CPA Examination', qs: 1026,
      files: ['data/cpa-p1.js', 'data/cpa-p2.js', 'data/cpa-p3.js', 'data/cpa-p4.js', 'data/cpa-p5.js', 'data/cpa-p6.js'] },
    { id: 'cma', name: 'CMA', sub: 'محاسب إداري معتمد — Certified Management Accountant', qs: 1230,
      files: ['data/cma-p1.js', 'data/cma-p2.js'] }
  ];
  const _loading = {};

  function buildData() {
    TRACKS.length = 0;
    Object.keys(_byId).forEach(k => { delete _byId[k]; });
    Object.keys(TOPICS).forEach(k => { delete TOPICS[k]; });
    Object.keys(TIDS).forEach(k => { delete TIDS[k]; });
    ALLQ.length = 0;
    TOTALQ = 0;

    (window.EQ_DATA || []).forEach(t => {
      if (!_byId[t.id]) { _byId[t.id] = { id: t.id, name: t.name, sub: t.sub, topics: [] }; TRACKS.push(_byId[t.id]); }
      (t.topics || []).forEach(tp => _byId[t.id].topics.push(tp));
    });

    TRACKS.forEach(t => {
      TIDS[t.id] = [];
      t.topics.forEach(tp => {
        const key = t.id + ':' + tp.id;
        tp.qs.forEach((q, i) => { q.id = key + ':' + i; });
        TOPICS[key] = { trackId: t.id, trackName: t.name, id: tp.id, key, name: tp.name, qs: tp.qs };
        TIDS[t.id].push(key);
        tp.qs.forEach((q, i) => ALLQ.push({ key, i }));
        TOTALQ += tp.qs.length;
      });
    });

    // الدورات التدريبية (أسئلة بنمط كل دورة) تُدمج كمواضيع داخل المسار
    SESSIONS = (window.EQ_SESSIONS || []).slice();
    SESSIONS.forEach(sn => {
      const tr = TRACKS.find(t => t.id === sn.track);
      if (!tr) return;
      const key = sn.track + ':s-' + sn.id;
      const qs = sn.mcq.map(q => ({ id: key, q: q.q, o: q.o, c: q.c, e: q.e, en: q.en, oen: q.oen, een: q.een }));
      qs.forEach((q, i) => { q.id = key + ':' + i; });
      TOPICS[key] = { trackId: sn.track, trackName: tr.name, id: 's-' + sn.id, key, name: sn.name, nameEn: sn.nameEn, qs };
      TIDS[sn.track].push(key);
      qs.forEach((q, i) => ALLQ.push({ key, i }));
      TOTALQ += qs.length;
      tr.topics.push({ id: 's-' + sn.id, name: sn.name, qs });
    });
  }
  buildData();

  function trackInfo(tid) {
    for (let i = 0; i < EXTRA_TRACKS.length; i++) if (EXTRA_TRACKS[i].id === tid) return EXTRA_TRACKS[i];
    return null;
  }
  function trackRows() {
    const rows = TRACKS.map(t => ({ id: t.id, name: t.name, sub: t.sub, topics: t.topics.length, qs: countsFor(t.id), loaded: true }));
    EXTRA_TRACKS.forEach(x => {
      if (TRACKS.some(t => t.id === x.id)) return;
      rows.push({ id: x.id, name: x.name, sub: x.sub, topics: 0, qs: x.qs || 0, loaded: false });
    });
    return rows;
  }
  function totalQuestions() {
    let n = TOTALQ;
    EXTRA_TRACKS.forEach(x => { if (!TRACKS.some(t => t.id === x.id)) n += (x.qs || 0); });
    return n;
  }
  function loadTrackData(tid, cb) {
    const x = trackInfo(tid);
    if (!x || TRACKS.some(t => t.id === tid)) { if (cb) cb(); return; }
    if (_loading[tid]) return;
    _loading[tid] = true;
    let left = x.files.length;
    const done = () => { left--; if (left <= 0) { buildData(); if (cb) cb(); } };
    x.files.forEach(src => {
      const sc = document.createElement('script');
      sc.src = src + '?v=3';
      sc.onload = done;
      sc.onerror = done;
      document.head.appendChild(sc);
    });
  }

  // ---------- state ----------
  const SK = 'eq-state-v1';
  const def = { name: '', points: 0, solved: {}, streakDay: '', streakN: 0, best: {}, history: [], lastDaily: '', lastWeek: '' };
  let S = load();
  function load() {
    try { return Object.assign({}, def, JSON.parse(localStorage.getItem(SK) || '{}')); }
    catch (e) { return Object.assign({}, def); }
  }
  function save() { try { localStorage.setItem(SK, JSON.stringify(S)); } catch (e) { } paintPts(); }
  function paintPts() {
    const b = document.getElementById('pts-badge');
    if (b) b.textContent = String(S.points || 0);
  }
  const today = () => {
    const d = new Date(Date.now() + 3 * 3600e3); // توقيت الرياض
    return d.toISOString().slice(0, 10);
  };
  function weekKey() {
    const d = new Date(Date.now() + 3 * 3600e3);
    const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
    const day = t.getUTCDay() || 7;
    t.setUTCDate(t.getUTCDate() + 4 - day);
    const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
    const wk = Math.ceil(((t - y0) / 86400000 + 1) / 7);
    return t.getUTCFullYear() + '-W' + String(wk).padStart(2, '0');
  }
  const myName = () => (S.name && S.name.trim()) || 'ضيف';

  // ---------- helpers ----------
  function esc(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
  function toast(msg) {
    let t = document.querySelector('.toast');
    if (!t) { t = document.createElement('div'); t.className = 'toast'; document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('on');
    clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('on'), 2600);
  }
  function rnd(n) { return Math.floor(Math.random() * n); }
  function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1);[a[i], a[j]] = [a[j], a[i]]; } return a; }
  function seedRnd(seed) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return function () { h ^= h << 13; h >>>= 0; h ^= h >> 17; h ^= h << 5; h >>>= 0; return h / 4294967296; };
  }
  function fmtTime(s) { const m = Math.floor(s / 60), x = s % 60; return m + ':' + String(x).padStart(2, '0'); }
  function go(h) { location.hash = h; }

  // ---------- data selection ----------
  function pickFromTopic(key, n) {
    const t = TOPICS[key]; if (!t) return [];
    const idx = shuffle(t.qs.map((_, i) => i)).slice(0, n);
    return idx.map(i => ({ key, i }));
  }
  function pickMixed(n, seed) {
    const pool = ALLQ;
    if (seed) {
      const r = seedRnd(seed); const a = pool.slice();
      for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1));[a[i], a[j]] = [a[j], a[i]]; }
      return a.slice(0, n);
    }
    return shuffle(pool).slice(0, n);
  }
  function pickTrack(trackId, n, seed) {
    const pool = ALLQ.filter(r => TOPICS[r.key].trackId === trackId);
    if (seed) {
      const r = seedRnd(seed); const a = pool.slice();
      for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1));[a[i], a[j]] = [a[j], a[i]]; }
      return a.slice(0, n);
    }
    return shuffle(pool).slice(0, n);
  }
  const MOCKS = [];
  [['ifrs', 6, 'امتحان IFRS شامل'], ['socpa', 4, 'امتحان SOCPA شامل']].forEach(([t, n, nm]) => {
    for (let i = 1; i <= n; i++) MOCKS.push({ id: t + '-' + i, track: t, name: nm + ' ' + i, seed: 'eq-mock-' + t + '-' + i });
  });
  function mockRefs(m) { return pickTrack(m.track, 25, m.seed); }
  function qOf(ref) { const t = TOPICS[ref.key]; return t ? { t, q: t.qs[ref.i] } : null; }
  function byId(qid) {
    const parts = String(qid).split(':'); // track:topic:idx
    if (parts.length < 3) return null;
    const key = parts[0] + ':' + parts[1]; const i = +parts[2];
    const t = TOPICS[key]; if (!t || !t.qs[i]) return null;
    return { key, i };
  }
  function countsFor(trackId) {
    let n = 0; TIDS[trackId].forEach(k => n += TOPICS[k].qs.length);
    return n;
  }

  // امتحانات الشهادات: كل جزء امتحان بالوقت بعدد أسئلة ومدة على نمط الشهادة
  const CERT_EXAMS = {
    cia: [
      { id: 'p1', short: 'الجزء الأول', name: 'الجزء الأول — أساسيات المراجعة الداخلية', prefix: 'c1-', n: 125, mins: 150 },
      { id: 'p2', short: 'الجزء الثاني', name: 'الجزء الثاني — ممارسة المراجعة الداخلية', prefix: 'c2-', n: 100, mins: 120 },
      { id: 'p3', short: 'الجزء الثالث', name: 'الجزء الثالث — معارف الأعمال للمراجعة الداخلية', prefix: 'c3-', n: 100, mins: 120 }
    ],
    cpa: [
      { id: 'p1', short: 'AUD', name: 'AUD — التدقيق والمراجعة', prefix: 'a-', n: 75, mins: 120 },
      { id: 'p2', short: 'FAR', name: 'FAR — المحاسبة والتقرير المالي', prefix: 'f-', n: 75, mins: 120 },
      { id: 'p3', short: 'REG', name: 'REG — التنظيم والضريبة', prefix: 'r-', n: 75, mins: 120 },
      { id: 'p4', short: 'BAR', name: 'BAR — تحليل الأعمال والتقارير', prefix: 'b-', n: 50, mins: 80 },
      { id: 'p5', short: 'ISC', name: 'ISC — نظم المعلومات والضوابط', prefix: 'i-', n: 50, mins: 80 },
      { id: 'p6', short: 'TCP', name: 'TCP — الضريبة والامتثال والتخطيط', prefix: 't-', n: 50, mins: 80 }
    ],
    cma: [
      { id: 'p1', short: 'الجزء الأول', name: 'الجزء الأول — التخطيط المالي والأداء والتحليلات', prefix: 'p1-', n: 100, mins: 150 },
      { id: 'p2', short: 'الجزء الثاني', name: 'الجزء الثاني — الإدارة المالية الاستراتيجية', prefix: 'p2-', n: 100, mins: 150 }
    ]
  };
  function certRefs(track, part) {
    const pool = [];
    (TIDS[track] || []).forEach(k => {
      if (TOPICS[k].id.indexOf(part.prefix) !== 0) return;
      TOPICS[k].qs.forEach((_, i) => pool.push({ key: k, i }));
    });
    const r = seedRnd('eq-cert-' + track + '-' + part.id);
    const a = pool.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const tmp = a[i]; a[i] = a[j]; a[j] = tmp; }
    return a.slice(0, Math.min(part.n, a.length));
  }

  // امتحانات محاكية: سنة/نافذة لكل جزء — توزيع مواضيع متوازن وثابت، بدون تكرار داخل الامتحان
  const MOCK_YEARS = {
    cia: ['٢٠٢٢', '٢٠٢٣', '٢٠٢٤', '٢٠٢٥'],
    cpa: ['٢٠٢٣', '٢٠٢٤', '٢٠٢٥'],
    cma: ['يناير ٢٠٢٤', 'مايو ٢٠٢٤', 'سبتمبر ٢٠٢٤', 'يناير ٢٠٢٥', 'مايو ٢٠٢٥']
  };
  function yearExams(track) {
    const parts = CERT_EXAMS[track] || [];
    const yrs = MOCK_YEARS[track] || [];
    const out = [];
    yrs.forEach(y => parts.forEach(pt => {
      out.push({
        id: track + '-' + pt.id + '-' + String(y).replace(/\s+/g, '_'),
        year: y, part: pt,
        name: (track.toUpperCase() + ' — ' + y + (parts.length > 1 ? ' · ' + pt.short : '')),
        n: pt.n, mins: pt.mins
      });
    }));
    return out;
  }
  function balancedRefs(track, prefix, n, seed) {
    const keys = (TIDS[track] || []).filter(k => TOPICS[k].id.indexOf(prefix) === 0);
    const r = seedRnd(seed);
    const order = keys.slice();
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = order[i]; order[i] = order[j]; order[j] = t; }
    const pools = order.map(k => {
      const idx = TOPICS[k].qs.map((_, i) => i);
      for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = idx[i]; idx[i] = idx[j]; idx[j] = t; }
      return { k, idx, p: 0 };
    });
    const out = [];
    let guard = 0;
    while (out.length < n && guard < 1000) {
      let added = false;
      for (let i = 0; i < pools.length && out.length < n; i++) {
        const pl = pools[i];
        if (pl.p < pl.idx.length) { out.push({ key: pl.k, i: pl.idx[pl.p++] }); added = true; }
      }
      if (!added) break;
      guard++;
    }
    return out;
  }
  function quickRefs(track, n) {
    const pool = [];
    (TIDS[track] || []).forEach(k => TOPICS[k].qs.forEach((_, i) => pool.push({ key: k, i })));
    return shuffle(pool).slice(0, Math.min(n, pool.length));
  }

  // ---------- quiz session ----------
  let QS = null;
  function startQuiz(cfg) {
    const ords = cfg.refs.map(r => shuffle(TOPICS[r.key].qs[r.i].o.map((_, i) => i)));
    const list = buildList(cfg.refs, ords);
    QS = {
      list, refs: cfg.refs, ords, i: 0, picks: new Array(list.length).fill(null), mode: cfg.mode, title: cfg.title,
      limit: cfg.seconds || 0, left: cfg.seconds || 0, start: Date.now(), key: cfg.key || '',
      duel: cfg.duel || null, track: cfg.track || '',
      rev: new Array(list.length).fill(false)
    };
    if (QS.limit) {
      clearInterval(QS._t);
      QS._t = setInterval(() => {
        QS.left--;
        const el = document.getElementById('q-timer');
        if (el) { el.textContent = fmtTime(Math.max(0, QS.left)); el.classList.toggle('warn', QS.left <= 60); }
        if (QS.left <= 0) { clearInterval(QS._t); finishQuiz(true); }
      }, 1000);
    }
    go('quiz');
  }
  function buildList(refs, ords) {
    const EN = !!(window.EQ_I18N && window.EQ_I18N.lang === 'en');
    return refs.map((r, idx) => {
      const t = TOPICS[r.key], q = t.qs[r.i];
      const useEn = EN && q.en && q.oen && q.oen.length === 4;
      const arr = useEn ? q.oen : q.o;
      const ord = (ords && ords[idx]) || arr.map((_, i) => i);
      const opts = ord.map(i => ({ txt: arr[i], ok: i === q.c }));
      return { key: r.key, i: r.i, q: useEn ? q.en : q.q, e: (useEn && q.een) ? q.een : q.e, opts, topic: (EN && t.nameEn) ? t.nameEn : t.name };
    });
  }
  function relangQuiz() {
    if (!QS || !QS.refs) return;
    QS.list = buildList(QS.refs, QS.ords);
    if (location.hash.slice(1).split('/')[0] === 'quiz') renderQuiz();
  }
  window.EQ_ONLANG = relangQuiz;

  function stopTimer() { if (QS && QS._t) clearInterval(QS._t); }

  function renderQuiz() {
    if (!QS) return go('home');
    if (QS.i >= QS.list.length) return finishQuiz(false);
    const it = QS.list[QS.i];
    const picked = QS.picks[QS.i];
    const practice = QS.mode === 'practice';
    const rev = !!(QS.rev && QS.rev[QS.i]);
    const letters = (window.EQ_I18N && window.EQ_I18N.lang === 'en') ? ['A', 'B', 'C', 'D', 'E'] : ['أ', 'ب', 'ج', 'د', 'هـ'];
    view.innerHTML = `
      <div class="q-head">
        <button class="back" data-act="quit">← خروج</button>
        <div class="progress"><i style="width:${Math.round((QS.i / QS.list.length) * 100)}%"></i></div>
        ${QS.limit ? `<div class="timer" id="q-timer">${fmtTime(Math.max(0, QS.left))}</div>` : `<div class="pill">${QS.i + 1}/${QS.list.length}</div>`}
      </div>
      <div class="card">
        <div class="muted small">${QS.title && QS.title !== it.topic ? esc(QS.title) + ' · ' : ''}${esc(it.topic)}</div>
        <div class="q-text">${esc(it.q)}</div>
        ${it.opts.map((o, k) => {
      let cls = 'opt';
      if (picked !== null || rev) {
        if (practice) { if (o.ok) cls += ' correct'; else if (k === picked) cls += ' wrong'; }
        else if (k === picked) cls += ' sel';
      }
      return `<button class="${cls}" data-act="pick" data-k="${k}" ${(picked !== null && practice) || rev ? 'disabled' : ''}>
            <span class="k">${letters[k]}</span><span>${esc(o.txt)}</span></button>`;
    }).join('')}
        ${picked !== null && practice ? `<div class="explain ${it.opts[picked].ok ? 'ok' : 'no'}">
            ${it.opts[picked].ok ? 'إجابة صحيحة.' : 'الإجابة الصحيحة: ' + esc(it.opts.find(o => o.ok).txt)}
            ${it.e ? '<br>' + esc(it.e) : ''}</div>` : (rev ? `<div class="explain">الإجابة الصحيحة: ${esc(it.opts.find(o => o.ok).txt)}${it.e ? '<br>' + esc(it.e) : ''}</div>` : '')}
      </div>
      <div class="q-foot">
        ${practice && picked === null && !rev ? `<button class="btn ghost" data-act="reveal">شوف الحل</button>` : ''}
        ${picked === null ? `<button class="btn gold" data-act="pick-none" ${QS.mode === 'exam' || QS.mode === 'daily' || QS.mode === 'duel' ? '' : 'disabled'}>تخطي</button>` : ''}
        <button class="btn" data-act="next" ${picked === null && practice && !rev ? 'disabled' : ''}>${QS.i === QS.list.length - 1 ? 'إنهاء وعرض النتيجة' : 'التالي'}</button>
      </div>
      <p class="foot-note">أسئلة تدريبية بأسلوب الامتحان — من تأليف إتقان Quiz.</p>`;
  }

  function pick(k) {
    if (!QS) return;
    const it = QS.list[QS.i];
    if (QS.picks[QS.i] !== null && QS.mode === 'practice') return;
    QS.picks[QS.i] = k;
    if (QS.mode === 'practice') {
      const ok = it.opts[k].ok;
      if (ok) { S.points += 10; const id = it.key + ':' + it.i; S.solved[id] = (S.solved[id] || 0) + 1; }
      save();
      renderQuiz();
    } else {
      renderQuiz();
    }
  }
  function next() {
    if (!QS) return;
    QS.i++;
    if (QS.i >= QS.list.length) finishQuiz(false); else renderQuiz();
  }
  function finishQuiz(auto) {
    if (!QS) return;
    stopTimer();
    const total = QS.list.length;
    let score = 0;
    QS.list.forEach((it, idx) => { const p = QS.picks[idx]; if (p !== null && it.opts[p].ok) score++; });
    const secs = Math.max(1, Math.round((Date.now() - QS.start) / 1000));
    const pct = Math.round((score / total) * 100);
    const mode = QS.mode;

    if (mode !== 'duel') { S.points += score * 2; }
    // streak
    const d = today();
    if (S.streakDay !== d) { S.streakDay = d; S.streakN = (S.streakN || 0) + 1; }
    S.history.unshift({ d: Date.now(), mode, title: QS.title, score, total, secs });
    S.history = S.history.slice(0, 40);
    save();
    const qsRef = QS; QS = null;

    CERT_D = { exam: qsRef.title, score, total, pct, marks: pct, correct: score, questions: total, secs, mode, ts: Date.now(), id: '', saved: false };
    const boardKey = mode === 'daily' ? 'EQ-D-' + d : (mode === 'weekly' ? 'EQ-W-' + weekKey() : '');
    const after = (dup) => {
      view.innerHTML = `
        <div class="card center">
          <div class="score-ring" style="--p:${pct}"><b>${mode === 'exam' ? pct : score + '/' + total}</b><span>${mode === 'exam' ? 'من ١٠٠' : pct + '%'}</span></div>
          <h2>${pct >= 80 ? 'ممتاز، نتيجة قوية' : pct >= 60 ? 'جيد جدًا' : pct >= 40 ? 'مقبول، كمّل تدريب' : 'محتاج مراجعة'}</h2>
          ${mode === 'exam' ? `<p class="muted small" style="margin:2px 0 0">${score} صح من ${total} سؤال — الدرجة من ١٠٠</p>` : ''}
          <p class="muted">${esc(qsRef.title)}${auto ? ' · انتهى الوقت' : ''}</p>
          <p class="muted small">الوقت: ${fmtTime(secs)} · +${mode === 'duel' ? 0 : score * 2} نقطة</p>
          ${boardKey ? `<p class="pill">${dup === 'dup' ? 'سجّلت محاولتك في هذه اللوحة بالفعل — النتيجة الأولى هي المعتمدة' : (mode === 'daily' ? 'تم تسجيل نتيجتك في لوحة ترتيب اليوم' : 'تم تسجيل نتيجتك في لوحة ترتيب الأسبوع')}</p>` : ''}
          ${qsRef.duel ? `<div class="divider"></div><div id="duel-box" class="muted small">جاري انتظار نتيجة المنافس…</div>` : ''}
        </div>
        <div class="card">
          <h3>مراجعة الأسئلة</h3>
          ${qsRef.list.map((it, idx) => {
        const p = qsRef.picks[idx]; const ok = p !== null && it.opts[p].ok;
        return `<div style="padding:10px 0;border-bottom:1px solid var(--line)">
              <div style="font-weight:600;font-size:.92rem">${ok ? '<svg class="ic" style="display:inline-block;vertical-align:-4px;color:var(--ok)"><use href="#i-check"/></svg>' : '<svg class="ic" style="display:inline-block;vertical-align:-4px;color:var(--bad)"><use href="#i-x"/></svg>'} ${esc(it.q)}</div>
              <div class="small" style="color:${ok ? 'var(--ok)' : 'var(--bad)'}">إجابتك: ${p === null ? 'لم تُجب' : esc(it.opts[p].txt)}</div>
              ${ok ? '' : `<div class="small" style="color:var(--ok)">الصحيح: ${esc(it.opts.find(o => o.ok).txt)}</div>`}
              ${it.e ? `<div class="small muted">${esc(it.e)}</div>` : ''}
            </div>`;
      }).join('')}
        </div>
        <div class="card center">
          <h3 style="margin:0 0 6px">🎓 شهادة إتمام</h3>
          <p class="muted small" style="margin:0 0 10px">شهادة باسمك ودرجتك في «${esc(qsRef.title)}» — صورة تتنشر على لينكدإن/واتساب، ولينك تحقق يقدر أي حد يفتحه.</p>
          <button class="btn gold" data-act="cert">استلم شهادتك</button>
        </div>
        <div class="grid2">
          <button class="btn" data-act="home">الرئيسية</button>
          <button class="btn ghost" data-act="again">إعادة</button>
        </div>
        <p class="foot-note">أسئلة تدريبية بأسلوب الامتحان — من تأليف إتقان Quiz.</p>`;
      window.scrollTo(0, 0);

      if (qsRef.duel) {
        renderDuelShare(qsRef.duel.code, score, secs, total);
      }
    };

    if (boardKey) {
      MP.boardSubmit(boardKey, myName(), score, total, secs).then(r => after(r)).catch(() => after());
    } else after();
  }

  // ---------- تحدّي بالكود (بدون سيرفر) ----------
  // الكود بذرة: نفس الكود = نفس الأسئلة عند الطرفين، بدون قراءة بيانات أي طرف من أي سيرفر.
  function duelTrackOf(code) { return code[0] === 'i' ? 'ifrs' : (code[0] === 's' ? 'socpa' : 'mix'); }
  function duelRefs(code) {
    const t = duelTrackOf(code);
    return t === 'mix' ? pickMixed(10, 'duel:' + code) : pickTrack(t, 10, 'duel:' + code);
  }
  function duelLink(code, score, secs) {
    let u = location.origin + location.pathname + '#duel=' + code;
    if (typeof score === 'number') u += '&s=' + score + '&t=' + secs;
    return u;
  }
  function renderDuelShare(code, score, secs, total) {
    const box = document.getElementById('duel-box');
    if (!box) return;
    const link = duelLink(code, score, secs);
    box.innerHTML = `
      <div style="text-align:right">
        <p class="small" style="margin:0 0 8px">نتيجتك: <b>${score}/${total}</b> في ${fmtTime(secs)}. ابعت الرابط ده لصاحبك، ولما يفتحه ويلعب نفس الأسئلة تشوفوا مين الأعلى.</p>
        <div class="grid2">
          <button class="btn gold sm" data-act="share" data-code="${code}" data-score="${score}" data-secs="${secs}">مشاركة النتيجة</button>
          <button class="btn ghost sm" data-act="copy" data-text="${link}">نسخ الرابط</button>
        </div>
        <p class="muted small" style="margin-top:8px">التحدّي ودّي: النتيجة بتتنقل في الرابط، ومش موثّقة من أي سيرفر.</p>
      </div>`;
  }
  function duelCompare(code, sParam, tParam) {
    view.innerHTML = `
      <h1>تحدّي ودّي</h1>
      <div class="card">
        <p class="small">صاحبك بعتلك نتيجته على نفس الأسئلة (كود ${esc(code)}):</p>
        <div class="lb"><div class="rk g1">1</div><div class="nm">نتيجة صاحبك</div><div><div class="sc">${esc(String(sParam))}/10</div><div class="tm">${fmtTime(+tParam || 0)}</div></div></div>
        <div class="divider"></div>
        <button class="btn gold" data-act="duel-play" data-code="${esc(code)}" data-side="b">العب نفس الأسئلة (١٠ أسئلة)</button>
      </div>
      <p class="foot-note">النتيجة جاية من رابط صاحبك، والتحدّي للتحفيز فقط.</p>`;
  }

  // ---------- views ----------
  // ---------- سؤال اليوم ----------
  function dqToday() {
    if (!window.DQ || !ALLQ.length) return null;
    const day = today();
    const ref = ALLQ[DQ.pick(ALLQ.length, day)];
    const t = TOPICS[ref.key], q = t.qs[ref.i];
    return { day, ref, t, q };
  }
  function dqCard() {
    const d = dqToday();
    if (!d) return '';
    const st = DQ.state();
    const answered = st.last === d.day;
    const en = (window.EQ_I18N && window.EQ_I18N.lang === 'en');
    const qt = (en && d.q.en) ? d.q.en : d.q.q;
    const opts = (en && d.q.oen) ? d.q.oen : d.q.o;
    const exp = (en && d.q.een) ? d.q.een : d.q.e;
    const letters = en ? ['A', 'B', 'C', 'D', 'E'] : ['أ', 'ب', 'ج', 'د', 'هـ'];
    const perm = DQ.permission();
    const remind = perm === 'granted'
      ? '<span class="pill">\ud83d\udd14 تذكير سؤال اليوم مفعّل</span>'
      : perm === 'unsupported'
        ? '<span class="small muted">التنبيه مش مدعوم في المتصفح ده — التذكير هيظهر جوه الموقع.</span>'
        : '<button class="btn ghost sm" data-act="dq-remind">فعّل تذكير سؤال اليوم</button>';
    const body = answered
      ? `<div class="q-text" style="font-size:16px">${esc(qt)}</div>
         <div style="margin-top:8px">${opts.map((o, k) => {
        let cls = 'opt';
        if (k === d.q.c) cls += ' correct';
        else if (k === st.picked) cls += ' wrong';
        return `<div class="${cls}"><span class="k">${letters[k]}</span><span>${esc(o)}</span></div>`;
      }).join('')}</div>
         ${exp ? `<div class="explain ${st.ok ? 'ok' : 'no'}">${esc(exp)}</div>` : ''}
         <div class="row between" style="margin-top:10px;align-items:center;gap:8px">
           <span class="pill">\ud83d\udd25 ${st.streak || 0} ${(st.streak || 0) === 1 ? 'يوم' : 'أيام'} متواصلة</span>
           <button class="btn sm gold" data-act="dq-share">شارك النتيجة كصورة</button>
         </div>`
      : `<div class="q-text" style="font-size:16px">${esc(qt)}</div>
         <div style="margin-top:8px">${opts.map((o, k) => `<button class="opt" data-act="dq-pick" data-k="${k}"><span class="k">${letters[k]}</span><span>${esc(o)}</span></button>`).join('')}</div>
         <p class="small muted" style="margin:10px 0 0">سؤال واحد بس، ١٠ ثواني. سلسلتك دلوقتي: ${st.streak || 0}</p>`;
    return `<div class="card">
        <div class="row between"><h3 style="margin:0">سؤال اليوم</h3><span class="badge soft">${esc(d.t.name)}</span></div>
        ${body}
        <div class="row between" style="margin-top:10px;align-items:center;gap:8px">${remind}</div>
      </div>`;
  }

  function vHome() {
    const solved = Object.keys(S.solved).length;
    view.innerHTML = `
      <div class="hero">
        <h1>جاهز تختبر مستواك؟</h1>
        <p>بنك أسئلة تدريبية بأسلوب امتحانات IFRS و SOCPA، امتحانات شاملة، وتحدّي مباشر مع زملائك.</p>
        <div class="row" style="gap:8px;flex-wrap:wrap">
          <button class="btn gold" data-act="go" data-h="tracks">ابدأ التدريب</button>
          <button class="btn ghost" style="background:rgba(255,255,255,.12);color:#fff;border-color:rgba(255,255,255,.3)" data-act="go" data-h="duel">تحدّي صاحبك</button>
        </div>
        <div class="hero-stats">
          <div><b>${totalQuestions()}</b>سؤال مؤلَّف</div>
          <div><b>${solved}</b>سؤال حلّيته</div>
          <div><b>${S.points}</b>نقطة</div>
          <div><b>${S.streakN || 0}</b>يوم متواصل</div>
        </div>
      </div>
      ${dqCard()}
      ${trackRows().map(t => `
        <button class="track" data-act="opentrack" data-t="${t.id}">
          <div class="em">${t.id === 'ifrs' ? '<svg class="ic"><use href="#i-book"/></svg>' : '<svg class="ic"><use href="#i-card"/></svg>'}</div>
          <div class="t-main"><b>${esc(t.name)}</b><span>${esc(t.sub)} · ${t.loaded ? t.topics + ' موضوع · ' : ''}${t.qs} سؤال</span></div>
          <div class="chev">‹</div>
        </button>`).join('')}
      <div class="card">
        <h3>امتحانات السنين</h3>
        <p class="muted small">دورات IFRS و SOCPA من ٢٠٢١ لـ ٢٠٢٥ كامتحان كامل بعدّاد، وبعد التسليم حل كل سؤال بشرحه.</p>
        <button class="btn gold sm" style="width:100%" data-act="go" data-h="past">افتح امتحانات السنين (${SESSIONS.length})</button>
      </div>
      <div class="card">
        <h3>الدورات التدريبية والملفات</h3>
        <p class="muted small">${SESSIONS.length} دورة تدريبية بنمط الامتحان، مع مسائل طويلة وملفات Word و Excel للتحميل.</p>
        <button class="btn gold sm" style="width:100%" data-act="go" data-h="sessions">افتح الدورات (${SESSIONS.length})</button>
      </div>
      <div class="card">
        <h3>امتحانات شاملة</h3>
        <p class="muted small">${MOCKS.length} امتحانات جاهزة بنفس أسلوب الامتحان: ٢٥ سؤال و٤٥ دقيقة، ونتيجة بتفصيل كل معيار.</p>
        <div class="grid2" style="margin-top:8px">
          <button class="btn sm" data-act="go" data-h="exams">كل الامتحانات (${MOCKS.length})</button>
          <button class="btn ghost sm" data-act="exam" data-t="ifrs">امتحان سريع IFRS</button>
        </div>
      </div>
      <div class="card">
        <h3>تطبيق أندرويد</h3>
        <p class="muted small">نفس المحتوى داخل تطبيق مستقل، ويشتغل حتى بدون إنترنت بعد أول فتح.</p>
        <a class="btn gold" href="https://github.com/Elsayed1334/itqan-quiz/releases/download/v1.1/itqan-quiz-1.1.apk" rel="noopener">تحميل التطبيق (APK)</a>
        <p class="muted small" style="margin-top:8px">آيفون: افتح الموقع من Safari ثم زر المشاركة ← إضافة إلى الشاشة الرئيسية.</p>
      </div>
      <div class="notice">
        <b>عن الأسئلة:</b> كل الأسئلة هنا مؤلَّفة داخل إتقان Quiz بنفس شكل وصعوبة الامتحان، ومكتوب عليها «أسئلة تدريبية بأسلوب الامتحان». لا ننشر أسئلة امتحانات رسمية لأن حقوقها للجهات المصدرة (ACCA / SOCPA).
      </div>`;
  }

  function vTracks() {
    view.innerHTML = `<h1>التدريب حسب القسم</h1>
      <p class="muted small">اختار القسم، بعدين الموضوع، وابدأ ١٠ أسئلة أو الموضوع كله. وشهادات CIA و CPA فيها امتحان كامل بالوقت على نمط الشهادة.</p>
      ${trackRows().map(t => {
      const tr = TRACKS.find(x => x.id === t.id);
      return `<div class="card">
          <div class="row between"><h3 style="margin:0">${esc(t.name)}</h3><span class="badge soft">${t.qs} سؤال</span></div>
          <div class="muted small" style="margin:2px 0 8px">${esc(t.sub)}</div>
          ${tr ? `<div style="margin-top:6px">
            ${tr.topics.map(tp => {
        const k = t.id + ':' + tp.id; const done = tp.qs.filter(q => S.solved[q.id]).length;
        return `<button class="topic" data-act="go" data-h="topic/${t.id}/${tp.id}">
                <div class="t-name">${esc(tp.name)}<div class="bar"><i style="width:${Math.round(done / tp.qs.length * 100)}%"></i></div></div>
                <span class="t-count">${tp.qs.length}</span></button>`;
      }).join('')}
          </div>` : `<button class="btn gold sm" style="width:100%" data-act="opentrack" data-t="${t.id}">افتح القسم (${t.qs} سؤال)</button>`}
          ${CERT_EXAMS[t.id] ? `<div class="divider"></div>
            <div class="muted small" style="font-weight:800;margin:2px 0 6px">امتحان بالوقت على نمط الشهادة</div>
            ${CERT_EXAMS[t.id].map(pt => `<div class="topic" style="align-items:flex-start;flex-wrap:wrap;gap:8px">
              <div class="t-name">${esc(pt.name)}<div class="muted small">${pt.n} سؤال · ${pt.mins} دقيقة · بعد التسليم مراجعة بشرح كل اختيار</div></div>
              <button class="btn sm" data-act="certexam" data-t="${t.id}" data-p="${pt.id}">ابدأ</button></div>`).join('')}
            <div class="divider"></div>
            <div class="muted small" style="font-weight:800;margin:2px 0 6px">امتحانات محاكية (سنة / نافذة)</div>
            <div class="notice" style="margin:0 0 8px;font-size:.86rem">امتحان محاكي بنمط الامتحان الرسمي — أسئلة من بنك إتقان كويز، مش ورقة امتحان رسمية منشورة.</div>
            ${(() => { const ex = yearExams(t.id); const yrs = []; ex.forEach(e => { if (yrs.indexOf(e.year) < 0) yrs.push(e.year); });
      return yrs.map(y => `<div class="muted small" style="margin:10px 0 2px;font-weight:800">${esc(y)}</div>` +
        ex.filter(e => e.year === y).map(e => `<div class="topic" style="align-items:flex-start;flex-wrap:wrap;gap:8px">
                  <div class="t-name">${esc(e.name)}<div class="muted small">${e.n} سؤال · ${e.mins} دقيقة · توزيع مواضيع متوازن</div></div>
                  <button class="btn gold sm" data-act="yearexam" data-t="${t.id}" data-id="${esc(e.id)}">ابدأ</button></div>`).join('')).join('');
    })()}
            <button class="btn ghost sm" style="width:100%;margin-top:10px" data-act="quick" data-t="${t.id}">تدريب سريع — ١٥ سؤال عشوائي من كل المواضيع</button>
          </div>` : `<button class="btn ghost sm" style="width:100%;margin-top:8px" data-act="go" data-h="past">امتحانات السنين (${SESSIONS.filter(x => x.track === t.id).length})</button>`}
        </div>`;
    }).join('')}`;
  }

  function vTopic(trackId, topicId) {
    const key = trackId + ':' + topicId; const t = TOPICS[key];
    if (!t) return go('tracks');
    const done = t.qs.filter(q => S.solved[q.id]).length;
    view.innerHTML = `
      <button class="back" data-act="go" data-h="track/${trackId}">→ ${esc(t.trackName)}</button>
      <div class="card">
        <h2>${esc(t.name)}</h2>
        <p class="muted small">${t.qs.length} سؤال · حلّيت ${done}</p>
        <div class="grid2" style="margin-top:10px">
          <button class="btn" data-act="practice" data-k="${key}" data-n="10">١٠ أسئلة</button>
          <button class="btn ghost" data-act="practice" data-k="${key}" data-n="${t.qs.length}">كل الأسئلة</button>
        </div>
        <div class="divider"></div>
        <button class="btn gold" data-act="exam" data-t="${trackId}" data-k="${key}">امتحان على المعيار (١٠ أسئلة بمؤقّت)</button>
      </div>
      <p class="foot-note">أسئلة تدريبية بأسلوب الامتحان — من تأليف إتقان Quiz.</p>`;
  }

  function vSessions() {
    view.innerHTML = `<h1>الدورات التدريبية</h1>
      <p class="muted small">لكل دورة: أسئلة اختيار بنمط الدورة، ومسائل طويلة، وملفات Word و Excel تنزّل من هنا. الملفات تتولد من نفس قاعدة الأسئلة.</p>
      <div class="notice" style="margin-bottom:12px">كل الأسئلة من تأليف إتقان Quiz على نمط الامتحان — ليست الأوراق الرسمية ولا منقولة من ACCA أو SOCPA.</div>
      ${SESSIONS.length ? SESSIONS.map(sn => `
        <div class="card">
          <div class="row between"><h3 style="margin:0">${esc(sn.name)}</h3><span class="badge soft">${sn.track === 'ifrs' ? 'IFRS' : 'SOCPA'}</span></div>
          <p class="muted small">${sn.mcq.length} سؤال اختيار · ${sn.cases.length} مسألة طويلة</p>
          <div class="grid2" style="margin-top:6px">
            <button class="btn sm" data-act="go" data-h="topic/${sn.track}/s-${sn.id}">تدريب على الأسئلة</button>
            <button class="btn ghost sm" data-act="go" data-h="session/${sn.id}">المسائل والحلول</button>
          </div>
          <div class="grid2" style="margin-top:8px">
            <a class="btn ghost sm" href="sheets/${sn.id}.docx" download>تحميل Word</a>
            <a class="btn ghost sm" href="sheets/${sn.id}.xlsx" download>تحميل Excel</a>
          </div>
        </div>`).join('') : '<div class="card center muted">الدورات قيد الإعداد.</div>'}`;
  }

  function vSession(id) {
    const sn = SESSIONS.find(x => x.id === id);
    if (!sn) return go('sessions');
    view.innerHTML = `
      <button class="back" data-act="go" data-h="sessions">→ الدورات</button>
      <h1>${esc(sn.name)}</h1>
      <div class="notice" style="margin-bottom:12px">${esc(sn.note || 'أسئلة تدريبية بنمط الدورة — ليست الأوراق الرسمية.')}</div>
      ${sn.cases.map(c => `
        <div class="card">
          <h3>${esc(c.title)}</h3>
          <p class="small">${esc((window.EQ_I18N && window.EQ_I18N.lang === 'en' && c.en) ? c.en.scenario : c.scenario)}</p>
          <p class="small" style="font-weight:700;margin-top:8px">المطلوب:</p>
          <ol class="small" style="padding-inline-start:20px;margin:4px 0">${((window.EQ_I18N && window.EQ_I18N.lang === 'en' && c.en) ? c.en.req : c.req).map(r => `<li>${esc(r)}</li>`).join('')}</ol>
          <details style="margin-top:8px"><summary class="btn-link" style="cursor:pointer">إظهار الحل</summary>
            <p class="small" style="background:#f6f8fd;border-radius:12px;padding:10px;margin-top:6px">${esc((window.EQ_I18N && window.EQ_I18N.lang === 'en' && c.en) ? c.en.solution : c.solution)}</p></details>
        </div>`).join('')}
      <div class="grid2">
        <a class="btn ghost sm" href="sheets/${sn.id}.docx" download>تحميل Word</a>
        <a class="btn ghost sm" href="sheets/${sn.id}.xlsx" download>تحميل Excel</a>
      </div>
      <p class="foot-note">ملف Excel فيه خلايا إدخال وصيغ تتحقق من الحل تلقائياً.</p>`;
  }

  // ---------- امتحانات السنين ----------
  function sessionRefs(sn) {
    const key = sn.track + ':s-' + sn.id;
    const t = TOPICS[key];
    return t ? t.qs.map((_, i) => ({ key, i })) : [];
  }
  function startSession(sn, timed) {
    const refs = sessionRefs(sn);
    if (!refs.length) return toast('أسئلة الدورة قيد الإعداد');
    const secs = timed ? refs.length * 90 : 0;
    QS_LAST = { refs, mode: timed ? 'session' : 'practice', title: sn.name, seconds: secs };
    startQuiz(QS_LAST);
  }
  function vPast() {
    const row = (sn) => `<div class="topic" style="align-items:flex-start;flex-wrap:wrap;gap:8px">
            <div class="t-name">${esc(sn.round)}<div class="muted small">${sn.mcq.length} سؤال · ${sn.cases.length} مسائل · ${Math.round(sn.mcq.length * 1.5)} دقيقة</div></div>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              <button class="btn gold sm" data-act="session-exam" data-id="${sn.id}">امتحان كامل</button>
              <button class="btn ghost sm" data-act="session-practice" data-id="${sn.id}">سؤال بسؤال + شوف الحل</button>
              <button class="btn ghost sm" data-act="go" data-h="session/${sn.id}">المسائل</button>
            </div>
          </div>`;
    const block = (tid, label) => {
      const list = SESSIONS.filter(s => s.track === tid).sort((a, b) => (b.year - a.year) || (a.round < b.round ? -1 : 1));
      if (!list.length) return '';
      const yrs = list.map(s => s.year).filter((y, i, a) => a.indexOf(y) === i);
      return `<div class="card"><h3>${label}</h3>${yrs.map(y => `
        <div class="muted small" style="margin:12px 0 2px;font-weight:800">${y}</div>
        ${list.filter(s => s.year === y).map(row).join('')}`).join('')}</div>`;
    };
    view.innerHTML = `<h1>امتحانات السنين</h1>
      <p class="muted small">كل دورة بتفتح كامتحان كامل بعدّاد، وبعد التسليم بتشوف الإجابة الصح وشرحها لكل سؤال. وتقدر تمشي سؤال بسؤال مع زرار «شوف الحل».</p>
      <div class="notice" style="margin-bottom:12px">الأسئلة مؤلَّفة على نمط الدورات — ليست الأوراق الرسمية ولا منقولة من ACCA أو SOCPA.</div>
      ${block('ifrs', 'IFRS')}${block('socpa', 'SOCPA')}
      <p class="foot-note">عدد الدورات: ${SESSIONS.length} · الأسئلة من تأليف إتقان Quiz.</p>`;
  }

  function vExams() {
    view.innerHTML = `<h1>الامتحانات الشاملة</h1>
      <p class="muted small">${MOCKS.length} امتحانات جاهزة، كل امتحان ٢٥ سؤال بمؤقّت ٤٥ دقيقة، والنتيجة بتفصيل كل معيار. الأسئلة مؤلَّفة بأسلوب الامتحان.</p>
      ${['ifrs', 'socpa'].map(t => `<div class="card"><h3>${t === 'ifrs' ? 'IFRS' : 'SOCPA'}</h3>
        ${MOCKS.filter(m => m.track === t).map(m => `<div class="topic"><div class="t-name">${esc(m.name)}<div class="muted small">٢٥ سؤال · ٤٥ دقيقة</div></div>
          <button class="btn sm" data-act="mock" data-id="${m.id}">ابدأ</button></div>`).join('')}
      </div>`).join('')}
      <p class="foot-note">أسئلة تدريبية بأسلوب الامتحان — من تأليف إتقان Quiz.</p>`;
  }

  function vDuel() {
    view.innerHTML = `
      <h1>تحدّي بين الزوار</h1>
      <p class="muted small">اعمل تحدّي، ابعت الكود لصاحبك، وكل واحد يجاوب نفس ١٠ أسئلة. التحدّي ودّي: النتيجة بتتنقل بالرابط ومش موثّقة من سيرفر.</p>
      <div class="card">
        <h3>اعمل تحدّي جديد</h3>
        <div class="field"><label>المسار</label>
          <select id="duel-track">
            <option value="mix">مختلط (IFRS + SOCPA)</option>
            <option value="ifrs">IFRS</option>
            <option value="socpa">SOCPA</option>
          </select></div>
        <button class="btn gold" data-act="duel-create">إنشاء كود تحدّي</button>
      </div>
      <div class="card">
        <h3>عندك كود؟</h3>
        <div class="field"><label>كود التحدّي</label><input id="duel-code" placeholder="مثال: K7M2QP" maxlength="6" style="text-align:center;letter-spacing:.2em;font-weight:700"></div>
        <button class="btn" data-act="duel-join">دخول التحدّي</button>
      </div>`;
  }

  async function vBoard(tab) {
    tab = tab || 'daily';
    const key = tab === 'daily' ? 'EQ-D-' + today() : 'EQ-W-' + weekKey();
    view.innerHTML = `
      <h1>لوحة ترتيب ودّية</h1>
      <div class="tabs2">
        <button class="${tab === 'daily' ? 'on' : ''}" data-act="board-tab" data-tab="daily">اليوم</button>
        <button class="${tab === 'weekly' ? 'on' : ''}" data-act="board-tab" data-tab="weekly">هذا الأسبوع</button>
        <button class="${tab === 'me' ? 'on' : ''}" data-act="board-tab" data-tab="me">أفضلي</button>
      </div>
      <div class="notice" style="margin-bottom:10px">اللوحة ودّية: كل مشارك بيرفع نتيجته من متصفحه، فالأرقام للتحفيز فقط ومش موثّقة أو متحقَّق منها.</div>
      <div id="board-body"><div class="card center muted">جاري التحميل…</div></div>`;

    const body = document.getElementById('board-body');
    if (tab === 'me') {
      const hist = S.history.filter(h => h.mode !== 'duel').slice(0, 15);
      body.innerHTML = `<div class="card">
        <div class="row between"><span>نقاطك</span><b>${S.points}</b></div>
        <div class="row between"><span>أسئلة حلّلتها</span><b>${Object.keys(S.solved).length}</b></div>
        <div class="row between"><span>أيام متواصلة</span><b>${S.streakN || 0}</b></div>
      </div>
      <div class="card"><h3>آخر المحاولات</h3>
        ${hist.length ? hist.map(h => `<div class="lb"><div class="rk">${h.score}/${h.total}</div><div class="nm">${esc(h.title)}</div><div class="tm">${fmtTime(h.secs)}</div></div>`).join('') : '<p class="muted small">لسه مفيش محاولات — ابدأ تدريب.</p>'}
      </div>`;
      return;
    }
    try {
      const rows = await MP.board(key);
      const mine = MP.myUid();
      body.innerHTML = `<div class="card">
        <p class="muted small">${tab === 'daily' ? 'تحدّي اليوم: ٢٠ سؤال مختلط — كل واحد ليه محاولة واحدة في اليوم.' : 'تحدّي الأسبوع: ٢٠ سؤال مختلط — محاولة واحدة في الأسبوع.'}</p>
        ${rows.length ? rows.map((r, i) => `<div class="lb ${r.uid === mine ? 'me' : ''}">
            <div class="rk ${i < 3 ? 'g' + (i + 1) : ''}">${i + 1}</div>
            <div class="nm">${esc(r.name || 'مشارك')}</div>
            <div><div class="sc">${r.s}/${r.n}</div><div class="tm">${fmtTime(r.t || 0)}</div></div>
          </div>`).join('') : '<p class="muted small">لسه محدش سجّل نتيجة — كن الأول!</p>'}
      </div>
      <button class="btn gold" data-act="daily-run">${tab === 'daily' ? 'ابدأ تحدّي اليوم' : 'ابدأ تحدّي الأسبوع'}</button>`;
    } catch (e) {
      body.innerHTML = `<div class="card center muted">تعذّر تحميل اللوحة (مشكلة اتصال). جرّب تاني بعد شوية.</div>`;
    }
  }

  function vAccount() {
    const a = MP.acctInfo();
    view.innerHTML = `
      <h1>حسابي</h1>
      <div class="card">
        <h3>الاسم (يظهر للمنافسين)</h3>
        <div class="field"><input id="acc-name" value="${esc(S.name)}" maxlength="20" placeholder="مثال: السيد إبراهيم" aria-label="الاسم (يظهر للمنافسين)"></div>
        <button class="btn" data-act="save-name">حفظ الاسم</button>
      </div>
      ${a ? `<div class="card">
          <h3>الحساب</h3>
          <p class="small">${esc(a.email)}</p>
          <p class="small muted" id="verify-state">جاري التحقق…</p>
          <div class="grid2" style="margin-top:8px">
            <button class="btn sm" data-act="sync">مزامنة تقدّمي</button>
            <button class="btn ghost sm" data-act="signout">تسجيل خروج</button>
          </div>
          <div style="margin-top:8px"><button class="btn-link" data-act="verify">إرسال رابط تأكيد الإيميل</button></div>
        </div>
        <div class="card">
          <h3>حساب واحد لكل شبكة إتقان</h3>
          <p class="small muted">نفس الحساب بيفتح <a href="https://itqan-ifrs.com/">إتقان IFRS</a> و<a href="https://elsayed1334.github.io/zomala/">إتقان SOCPA</a> — سجّلت هنا، هتلاقي نفسك داخل هناك.</p>
        </div>` : `<div class="card">
          <h3>حساب واحد لكل شبكة إتقان</h3>
          <p class="muted small">اختياري — تقدر تفضل ضيف. الضيف بيحفظ تقدّمه على الجهاز. بحساب واحد، تقدّمك يتزامن مع كل أجهزتك، ونفس الحساب يفتح <b>إتقان IFRS</b> و<b>إتقان SOCPA</b>.</p>
          ${(location.hostname === 'elsayed1334.github.io' || location.hostname === 'quiz.itqan-ifrs.com') ? `<button class="btn" data-act="google" style="margin:8px 0 4px">الدخول بحساب Google</button><button class="btn ghost" data-act="netin" style="margin:0 0 4px">الدخول بحساب إتقان IFRS</button><p class="muted small" style="margin:0 0 10px">نفس حسابك على إتقان IFRS — من غير ما تكتبه تاني.</p>` : ''}
          <button class="btn ghost" data-act="guest" style="margin:0 0 8px">المتابعة كضيف — من غير تسجيل</button>
          <div class="tabs2" style="margin-top:8px">
            <button class="on" data-act="auth-tab" data-tab="in" id="tab-in">دخول</button>
            <button data-act="auth-tab" data-tab="up" id="tab-up">حساب جديد</button>
          </div>
          <div class="field"><label>الإيميل</label><input id="acc-email" type="email" inputmode="email" dir="ltr" placeholder="you@example.com"></div>
          <div class="field"><label>كلمة المرور</label><input id="acc-pass" type="password" minlength="6" dir="ltr"></div>
          <button class="btn gold" data-act="auth-go" data-mode="in">تسجيل الدخول</button>
          <div class="center" style="margin-top:6px"><button class="btn-link" data-act="reset">نسيت كلمة المرور</button></div>
        </div>`}
      <div class="notice">
        <b>عن المحتوى:</b> الأسئلة مؤلَّفة داخل إتقان Quiz بأسلوب امتحانات IFRS و SOCPA، وليست منقولة من امتحانات رسمية. المحتوى التدريبي مش بديل عن كتب الهيئات أو مذكّرات ACCA.
      </div>
      <p class="foot-note">إتقان Quiz v1.1 · جزء من عائلة إتقان</p>`;

    if (a) MP.me().then(m => {
      const el = document.getElementById('verify-state');
      if (!el) return;
      el.textContent = m && m.emailVerified ? 'الإيميل مؤكَّد ✅' : 'الإيميل مش مؤكَّد — مش مشكلة، المزامنة شغّالة عادي. التفعيل بيحمي حسابك بس.';
    }).catch(() => { });
  }

  // ---------- account actions ----------
  async function authGo(mode) {
    const email = (document.getElementById('acc-email') || {}).value || '';
    const pass = (document.getElementById('acc-pass') || {}).value || '';
    if (!email || !pass) return toast('اكتب الإيميل وكلمة المرور');
    try {
      if (mode === 'up') await MP.signUp(email.trim(), pass); else await MP.signIn(email.trim(), pass);
      toast(mode === 'up' ? 'تم إنشاء الحساب — أكّد إيميلك للمزامنة' : 'تم تسجيل الدخول');
      if (mode === 'up') { try { await MP.sendVerify(); } catch (e) { } }
      render();
    } catch (e) { toast(e.message || 'تعذّر تسجيل الدخول'); }
  }
  async function syncProgress() {
    try {
      const remote = await MP.pullProgress();
      if (remote) {
        S.points = Math.max(S.points, remote.points || 0);
        if (remote.solved && typeof remote.solved === 'object') {
          Object.keys(remote.solved).forEach(k => { S.solved[k] = Math.max(S.solved[k] || 0, remote.solved[k] || 0); });
        }
        if (remote.best) Object.keys(remote.best).forEach(k => { S.best[k] = Math.max(S.best[k] || 0, remote.best[k] || 0); });
        S.streakN = Math.max(S.streakN || 0, remote.streakN || 0);
      }
      save();
      await MP.pushProgress({ points: S.points, solved: S.solved, best: S.best, streakN: S.streakN, name: S.name });
      toast('تمت المزامنة');
      render();
    } catch (e) { toast('تعذّرت المزامنة — جرّب تاني'); }
  }

  // ---------- الشهادة ----------
  let CERT_D = null;
  function arDate(ts) {
    try { return new Date(ts).toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' }); }
    catch (e) { return new Date(ts).toISOString().slice(0, 10); }
  }
  function vCert() {
    if (!CERT_D) { view.innerHTML = `<div class="card center muted">مفيش شهادة جاهزة — اخلّص امتحان الأول.</div>`; return; }
    view.innerHTML = `
      <h1>شهادة إتمام</h1>
      <div class="card center">
        <canvas id="cert-cv" style="width:100%;height:auto;border-radius:12px;box-shadow:0 6px 24px rgba(0,0,0,.18)"></canvas>
      </div>
      <div class="card">
        <h3>الاسم على الشهادة</h3>
        <div class="field"><input id="cert-name" value="${esc(S.name)}" maxlength="34" placeholder="اكتب اسمك زي ما تحب يظهر"></div>
        <button class="btn" data-act="cert-name">حفظ الاسم وإعادة الرسم</button>
        <p class="small muted" style="margin:8px 0 0">${MP.hasAcct() ? 'الشهادة هتتسجل على حسابك ويتولد لينك تحقق.' : 'من غير حساب: الصورة تطلع عادي، بس لينك التحقق محتاج تسجيل دخول.'}</p>
      </div>
      <div class="grid2">
        <button class="btn gold" data-act="cert-dl">تحميل الصورة</button>
        <button class="btn" data-act="cert-share">مشاركة</button>
      </div>
      <div class="card center" id="cert-link-box">
        <p class="small muted" style="margin:0 0 8px">لينك التحقق (أي حد يفتحه يتأكد إن الشهادة حقيقية):</p>
        <p class="small" id="cert-link" dir="ltr" style="word-break:break-all">—</p>
        <button class="btn ghost sm" data-act="cert-link">توليد/نسخ لينك التحقق</button>
      </div>
      <p class="foot-note">شهادة إتمام تدريب من إتقان Quiz — ليست شهادة مهنية معتمدة.</p>`;
    drawCert();
    window.scrollTo(0, 0);
  }
  function certData() {
    const d = CERT_D;
    return {
      id: d.id || '', name: S.name || 'ضيف', exam: d.exam,
      score: (d.marks != null ? d.marks : d.score), total: (d.marks != null ? 100 : d.total),
      pct: d.pct, date: d.ts, dateAr: arDate(d.ts)
    };
  }
  function drawCert() {
    const cv = document.getElementById('cert-cv');
    if (cv && window.CERT) CERT.draw(cv, certData());
  }
  async function certIssue() {
    if (CERT_D.saved) return true;
    if (!MP.hasAcct()) return false;
    if (!CERT_D.id) CERT_D.id = CERT.newId();
    const d = certData();
    await MP.certCreate({
      id: d.id, name: d.name.slice(0, 34), exam: String(d.exam).slice(0, 60), score: d.score, total: d.total,
      pct: d.pct, date: d.date, uid: (MP.acctInfo() || {}).uid || '', site: 'quiz', ts: Date.now()
    });
    CERT_D.saved = true;
    try { drawCert(); showCertLink(); } catch (e) { }
    return true;
  }

  function showCertLink(copy) {
    const el = document.getElementById('cert-link');
    if (!el || !CERT_D || !CERT_D.id) return;
    const u = CERT.verifyUrl(CERT_D.id);
    el.innerHTML = `<a href="${u}" target="_blank" rel="noopener">${u}</a>`;
    if (copy) { try { navigator.clipboard.writeText(u); toast('اتنسخ لينك التحقق'); } catch (e) { } }
  }

  // ---------- router ----------
  function render() {
    paintPts();
    const h = (location.hash || '#home').slice(1);
    const parts = h.split('/');
    const cur = parts[0] || 'home';
    document.querySelectorAll('.tab').forEach(b => {
      const t = b.dataset.go;
      b.classList.toggle('active', t === cur || (t === 'tracks' && (cur === 'track' || cur === 'topic')));
    });
    if (cur === 'home') vHome();
    else if (cur === 'tracks') vTracks();
    else if (cur === 'track') vTracks();
    else if (cur === 'topic') vTopic(parts[1], parts[2]);
    else if (cur === 'quiz') renderQuiz();
    else if (cur === 'exams') vExams();
    else if (cur === 'sessions') vSessions();
    else if (cur === 'session') vSession(parts[1]);
    else if (cur === 'past') vPast();
    else if (cur === 'duel') vDuel();
    else if (cur === 'board') vBoard(parts[1]);
    else if (cur === 'cert') vCert();
    else if (cur === 'account') vAccount();
    else vHome();
    window.scrollTo(0, 0);
  }

  // ---------- events ----------
  document.addEventListener('click', async (ev) => {
    const el = ev.target.closest('[data-act],[data-go]');
    if (!el) return;
    if (el.dataset.go) {
      if (QS) { stopTimer(); QS = null; }
      return go(el.dataset.go);
    }
    const act = el.dataset.act;
    if (act === 'go') { if (QS) { stopTimer(); QS = null; } go(el.dataset.h); }
    else if (act === 'opentrack') {
      const tid = el.dataset.t;
      if (QS) { stopTimer(); QS = null; }
      if (TRACKS.some(t => t.id === tid)) return go('tracks');
      el.disabled = true;
      loadTrackData(tid, () => { if (location.hash === '#tracks') render(); else go('tracks'); });
    }
    else if (act === 'yearexam') {
      const tid = el.dataset.t, eid = el.dataset.id;
      const ex = yearExams(tid).find(x => x.id === eid);
      if (!ex) return;
      const refs = balancedRefs(tid, ex.part.prefix, ex.n, 'eq-yr-' + eid);
      if (!refs.length) return toast('أسئلة القسم لسه بتتحمّل — جرّب تاني بعد لحظة');
      QS_LAST = { refs, mode: 'exam', title: ex.name, seconds: ex.mins * 60 };
      startQuiz(QS_LAST);
    }
    else if (act === 'quick') {
      const tid = el.dataset.t;
      const refs = quickRefs(tid, 15);
      if (!refs.length) return toast('أسئلة القسم لسه بتتحمّل — جرّب تاني بعد لحظة');
      QS_LAST = { refs, mode: 'practice', title: 'تدريب سريع — ' + tid.toUpperCase(), seconds: 0 };
      startQuiz(QS_LAST);
    }
    else if (act === 'certexam') {
      const tid = el.dataset.t, pid = el.dataset.p;
      const part = (CERT_EXAMS[tid] || []).find(x => x.id === pid);
      if (!part) return;
      const refs = certRefs(tid, part);
      if (!refs.length) return toast('أسئلة القسم لسه بتتحمّل — جرّب تاني بعد لحظة');
      QS_LAST = { refs, mode: 'exam', title: part.name, seconds: part.mins * 60 };
      startQuiz(QS_LAST);
    }
    else if (act === 'home') { if (QS) { stopTimer(); QS = null; } go('home'); }
    else if (act === 'quit') { stopTimer(); QS = null; go('home'); }
    else if (act === 'pick') pick(+el.dataset.k);
    else if (act === 'reveal') { if (QS && QS.mode === 'practice') { QS.rev[QS.i] = true; renderQuiz(); } }
    else if (act === 'session-exam') { const sn = SESSIONS.find(x => x.id === el.dataset.id); if (sn) startSession(sn, true); }
    else if (act === 'session-practice') { const sn = SESSIONS.find(x => x.id === el.dataset.id); if (sn) startSession(sn, false); }
    else if (act === 'pick-none') { QS.picks[QS.i] = null; next(); }
    else if (act === 'next') next();
    else if (act === 'again') { startQuiz({ refs: QS_LAST.refs, mode: QS_LAST.mode, title: QS_LAST.title, seconds: QS_LAST.seconds }); }
    else if (act === 'practice') {
      const key = el.dataset.k, n = +el.dataset.n;
      const refs = pickFromTopic(key, n);
      QS_LAST = { refs, mode: 'practice', title: TOPICS[key].name, seconds: 0 };
      startQuiz(QS_LAST);
    }
    else if (act === 'exam') {
      const t = el.dataset.t, k = el.dataset.k;
      let refs;
      if (k) { refs = pickFromTopic(k, 10); QS_LAST = { refs, mode: 'practice', title: 'امتحان: ' + TOPICS[k].name, seconds: 12 * 60 }; }
      else {
        const pool = [];
        TIDS[t].forEach(key => pool.push(key));
        const chosen = [];
        const per = Math.ceil(25 / pool.length);
        pool.forEach(key => { chosen.push(...pickFromTopic(key, per)); });
        refs = shuffle(chosen).slice(0, 25);
        QS_LAST = { refs, mode: 'exam', title: 'امتحان شامل ' + (t === 'ifrs' ? 'IFRS' : 'SOCPA'), seconds: 45 * 60 };
      }
      startQuiz(QS_LAST);
    }
    else if (act === 'mock') {
      const m = MOCKS.find(x => x.id === el.dataset.id);
      if (!m) return;
      QS_LAST = { refs: mockRefs(m), mode: 'exam', title: m.name, seconds: 45 * 60 };
      startQuiz(QS_LAST);
    }
    else if (act === 'daily-run') {
      const isDaily = el.textContent.indexOf('اليوم') >= 0;
      const mode = isDaily ? 'daily' : 'weekly';
      const key = isDaily ? 'EQ-D-' + today() : 'EQ-W-' + weekKey();
      const seed = key;
      const refs = pickMixed(20, seed);
      QS_LAST = { refs, mode, title: isDaily ? 'تحدّي اليوم' : 'تحدّي الأسبوع', seconds: 20 * 60 };
      startQuiz(QS_LAST);
    }
    else if (act === 'board-tab') vBoard(el.dataset.tab);
    else if (act === 'save-name') {
      const v = (document.getElementById('acc-name') || {}).value || '';
      S.name = v.trim().slice(0, 20); save(); toast('تم حفظ الاسم');
      render();
    }
    else if (act === 'auth-tab') {
      document.querySelectorAll('.tabs2 [data-act="auth-tab"]').forEach(b => b.classList.toggle('on', b === el));
      const btn = document.querySelector('[data-act="auth-go"]');
      if (btn) { btn.dataset.mode = el.dataset.tab; btn.textContent = el.dataset.tab === 'up' ? 'إنشاء الحساب' : 'تسجيل الدخول'; }
    }
    else if (act === 'auth-go') authGo(el.dataset.mode);
    else if (act === 'signout') { await MP.signOut(); toast('تم تسجيل الخروج'); render(); }
    else if (act === 'netin') { if (window.NET) NET.goIfrs('account'); }
    else if (act === 'dq-pick') {
      const d = dqToday(); if (!d) return;
      const k = +el.dataset.k;
      const ok = k === d.q.c;
      DQ.answer(d.day, ok, k);
      S.solved[d.q.id] = 1;
      if (ok) S.points += 2;
      save(); render();
      toast(ok ? 'صح \u2705 +\u0662 نقطة' : 'الإجابة الصح: ' + d.q.o[d.q.c]);
    }
    else if (act === 'dq-share') {
      const d = dqToday(); if (!d) return;
      const st = DQ.state();
      const cv = document.createElement('canvas');
      const data = { ok: !!st.ok, q: d.q.q, ans: d.q.o[d.q.c], streak: st.streak || 0, best: st.best || 0, day: d.day, dateAr: arDate(Date.now()) };
      DQ.draw(cv, data);
      const r = await DQ.share(cv, data);
      if (r === 'none') { await DQ.download(cv, data); toast('اتحمّلت صورة النتيجة'); }
      else toast(r === 'shared' ? 'تم فتح المشاركة' : 'اتنسخ نص النتيجة');
    }
    else if (act === 'dq-remind') {
      const p = await DQ.ask();
      if (p === 'granted') {
        await DQ.maybeNotify(today(), DQ.state().last !== today());
        toast('تمام — هنبعتلك تنبيه بسؤال اليوم');
      }
      else if (p === 'denied') toast('المتصفح رافض الإشعارات — فعّلها من إعدادات الموقع');
      else toast('التنبيه مش مدعوم هنا — التذكير هيظهر جوه الموقع');
      render();
    }
    else if (act === 'cert') { if (!CERT_D) return toast('اخلّص امتحان الأول'); go('cert'); }
    else if (act === 'cert-name') {
      const v = (document.getElementById('cert-name') || {}).value || '';
      S.name = v.trim().slice(0, 34); save(); drawCert(); toast('تم حفظ الاسم');
    }
    else if (act === 'cert-dl') {
      const cv = document.getElementById('cert-cv'); if (!cv) return;
      try { await certIssue(); } catch (e) { toast('اتعملت الصورة بس التحقق مش متاح دلوقتي'); }
      CERT.download(cv, certData());
      if (CERT_D.saved) showCertLink();
    }
    else if (act === 'cert-share') {
      const cv = document.getElementById('cert-cv'); if (!cv) return;
      try { await certIssue(); } catch (e) { }
      const r = await CERT.share(cv, certData());
      toast(r === 'shared' ? 'تم فتح المشاركة' : r === 'copied' ? 'اتنسخ نص الشهادة واللينك' : 'المشاركة مش مدعومة هنا');
      if (CERT_D.saved) showCertLink();
    }
    else if (act === 'cert-link') {
      try { const ok = await certIssue(); if (!ok) return toast('سجّل دخول الأول عشان لينك التحقق يشتغل'); showCertLink(true); }
      catch (e) { toast('تعذّر توليد اللينك'); }
    }
    else if (act === 'guest') { toast('تمام، أنت داخل كضيف — تقدّمك محفوظ على الجهاز ده'); go('home'); }
    else if (act === 'google') {
      try { const s = await MP.signInGoogle(); toast('تم الدخول: ' + (s.email || '')); render(); }
      catch (e) {
        const m = e && e.message;
        toast(m === 'POPUP_BLOCKED' ? 'المتصفح منع النافذة — اسمح بالنوافذ وجرّب تاني' : m === 'GOOGLE_CANCEL' ? 'اتلغى الدخول' : 'تعذّر الدخول بـ Google');
      }
    }
    else if (act === 'sync') syncProgress();
    else if (act === 'verify') {
      try { await MP.sendVerify(); toast('اتبعت رابط التأكيد على إيميلك'); } catch (e) { toast(e.message || 'تعذّر الإرسال'); }
    }
    else if (act === 'reset') {
      const email = (document.getElementById('acc-email') || {}).value || '';
      if (!email) return toast('اكتب إيميلك الأول');
      try { await MP.sendReset(email.trim()); toast('اتبعت رابط إعادة تعيين كلمة المرور'); } catch (e) { toast(e.message || 'تعذّر الإرسال'); }
    }
    else if (act === 'duel-create') {
      const track = (document.getElementById('duel-track') || {}).value || 'mix';
      const code = (track === 'ifrs' ? 'i' : track === 'socpa' ? 's' : 'm') + MP.code().slice(0, 6);
      const link = duelLink(code);
      view.innerHTML = `<h1>تم إنشاء التحدّي</h1>
        <div class="card center">
          <p class="muted small">ابعت الكود أو الرابط لصاحبك</p>
          <div class="code">${code}</div>
          <div class="row" style="margin-top:12px;gap:8px">
            <button class="btn sm" data-act="share" data-code="${code}">مشاركة الرابط</button>
            <button class="btn ghost sm" data-act="copy" data-text="${link}">نسخ الرابط</button>
          </div>
          <div class="divider"></div>
          <button class="btn gold" data-act="duel-play" data-code="${code}" data-side="a">ابدأ أنت الأول (١٠ أسئلة)</button>
        </div>
        <p class="foot-note">نفس الكود بيدي نفس الأسئلة عند الطرفين، والنتيجة بتتنقل بالرابط — التحدّي ودّي ومش موثّق من سيرفر.</p>`;
    }
    else if (act === 'copy') {
      try { await navigator.clipboard.writeText(el.dataset.text); toast('تم النسخ'); } catch (e) { toast('انسخ الرابط من العنوان'); }
    }
    else if (act === 'share') {
      const code = el.dataset.code;
      const hasScore = el.dataset.score !== undefined && el.dataset.score !== '';
      const link = hasScore ? duelLink(code, +el.dataset.score, +el.dataset.secs || 0) : duelLink(code);
      const txt = 'تحدّي إتقان Quiz — كود: ' + code + (hasScore ? (' — نتيجتي: ' + el.dataset.score + '/10') : '') + '\n' + link;
      if (navigator.share) { try { await navigator.share({ title: 'تحدّي إتقان Quiz', text: txt, url: link }); } catch (e) { } }
      else { try { await navigator.clipboard.writeText(txt); toast('تم نسخ الكود والرابط'); } catch (e) { } }
    }
    else if (act === 'duel-play') {
      const code = (el.dataset.code || '').toUpperCase().trim();
      const refs = duelRefs(code);
      if (!refs.length) return toast('كود غير صالح');
      startQuiz({ refs, mode: 'duel', title: 'تحدّي ' + code, seconds: 10 * 60, duel: { code, side: el.dataset.side || 'b' } });
    }
    else if (act === 'duel-join') {
      const code = ((document.getElementById('duel-code') || {}).value || '').toUpperCase().trim();
      if (code.length < 4) return toast('اكتب الكود');
      const refs = duelRefs(code);
      if (!refs.length) return toast('كود غير صالح');
      startQuiz({ refs, mode: 'duel', title: 'تحدّي ' + code, seconds: 10 * 60, duel: { code, side: 'b' } });
    }
  });

  let QS_LAST = null;

  window.addEventListener('hashchange', () => { if (QS && location.hash.slice(1).split('/')[0] !== 'quiz') { stopTimer(); QS = null; } render(); });

  // ---------- boot ----------
  // جلسة شبكة إتقان: لو مفيش حساب على الجهاز، خدها من إتقان IFRS (لو المستخدم داخل هناك)
  if (window.NET) {
    window.addEventListener('storage', (e) => {
      if (e.key !== NET.key) return;
      const n = window.NET.get();
      if (n && n.rt) { if (!MP.acctInfo() || MP.acctInfo().uid !== n.uid) { MP.adopt(n); render(); } }
      else if (!n && MP.acctInfo()) { MP.signOut(); render(); }
    });
    if (!MP.hasAcct()) {
      window.NET.boot().then((s) => {
        if (!s || !s.rt || MP.hasAcct()) return;
        MP.adopt(s);
        toast('دخلت بحساب شبكة إتقان: ' + (s.email || ''));
        if (location.hash.indexOf('#account') === 0) render();
      }).catch(() => { });
    }
  }
  document.getElementById('btn-account').addEventListener('click', () => go('account'));
  if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => { }));

  if (window.DQ) {
    setTimeout(() => {
      const d0 = dqToday();
      if (d0) DQ.maybeNotify(d0.day, DQ.state().last !== d0.day).catch(() => { });
    }, 2500);
  }
  const bootHash = location.hash.slice(1);
  if (/^duel=/.test(bootHash)) {
    const m = bootHash.match(/^duel=([A-Za-z0-9]+)(?:&s=(\d+))?(?:&t=(\d+))?/);
    const code = m ? m[1].toUpperCase() : '';
    history.replaceState(null, '', location.pathname + '#duel');
    render();
    setTimeout(() => {
      if (!code) return;
      if (m && m[2] !== undefined) return duelCompare(code, m[2], m[3]);
      const nm = prompt('اكتب اسمك للدخول على التحدّي:', S.name || 'ضيف');
      if (nm) { S.name = nm.slice(0, 20); save(); }
      const refs = duelRefs(code);
      if (!refs.length) return toast('كود غير صالح');
      startQuiz({ refs, mode: 'duel', title: 'تحدّي ' + code, seconds: 10 * 60, duel: { code, side: 'b' } });
    }, 400);
  } else {
    render();
  }
})();
