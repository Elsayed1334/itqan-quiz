// إتقان كويز — طبقة التحدّي والترتيب والحساب (Firestore + Auth REST، بدون SDK)
(function (root) {
  const PID = 'itqan-ifrs';
  const KEY = 'AIzaSyCWFxI-jWaO6XjdHCC8AAb780wjeWThg8U';
  const FS = 'https://firestore.googleapis.com/v1/projects/' + PID + '/databases/(default)/documents';
  const IDT = 'https://identitytoolkit.googleapis.com/v1/';
  const TOK = 'https://securetoken.googleapis.com/v1/token?key=' + KEY;
  const LS = (typeof localStorage !== 'undefined') ? localStorage : { _d: {}, getItem(k) { return this._d[k] || null }, setItem(k, v) { this._d[k] = v }, removeItem(k) { delete this._d[k] } };
  const NK = 'eq-anon';
  const AK = 'eq-acct';
  let N = null, ACCT = null;
  try { N = JSON.parse(LS.getItem(NK) || 'null'); } catch (e) { N = null; }
  try { ACCT = JSON.parse(LS.getItem(AK) || 'null'); } catch (e) { ACCT = null; }
  // جلسة شبكة إتقان المشتركة (كويز + SOCPA على نفس الأصل، وأي حساب داخل من إتقان IFRS)
  try { if (!ACCT && root.NET) { const n = root.NET.get(); if (n && n.rt) { ACCT = { uid: n.uid, tok: n.tok, rt: n.rt, exp: n.exp, email: n.email, ver: n.ver }; LS.setItem(AK, JSON.stringify(ACCT)); } } } catch (e) { }

  function enc(v) {
    if (typeof v === 'string') return { stringValue: v };
    if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
    if (typeof v === 'boolean') return { booleanValue: v };
    if (Array.isArray(v)) return { arrayValue: { values: v.map(enc) } };
    if (v && typeof v === 'object') return { mapValue: { fields: encF(v) } };
    return { nullValue: null };
  }
  function encF(o) { const f = {}; for (const k in o) if (o[k] !== undefined) f[k] = enc(o[k]); return f; }
  function dec(v) {
    if ('stringValue' in v) return v.stringValue;
    if ('integerValue' in v) return +v.integerValue;
    if ('doubleValue' in v) return v.doubleValue;
    if ('booleanValue' in v) return v.booleanValue;
    if ('arrayValue' in v) return (v.arrayValue.values || []).map(dec);
    if ('mapValue' in v) return decF(v.mapValue.fields || {});
    return null;
  }
  function decF(f) { const o = {}; for (const k in f) o[k] = dec(f[k]); return o; }
  const docOut = d => (d && d.fields) ? decF(d.fields) : null;

  async function f(url, opt) {
    const c = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    const to = c && setTimeout(() => c.abort(), 15000);
    try {
      const r = await fetch(url, Object.assign({ signal: c && c.signal }, opt));
      let j = null; try { j = await r.json(); } catch (e) { }
      return { ok: r.ok, status: r.status, j };
    } finally { if (to) clearTimeout(to); }
  }

  // ---- anonymous identity (guest) ----
  async function anon() {
    if (N && N.uid) {
      if (Date.now() < N.exp) return N;
      const r = await f(TOK, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(N.rt) });
      if (r.ok) { N.tok = r.j.id_token; N.rt = r.j.refresh_token || N.rt; N.exp = Date.now() + (+r.j.expires_in || 3600) * 1000 - 60000; LS.setItem(NK, JSON.stringify(N)); return N; }
      if (r.status >= 500 || r.status === 0) throw new Error('NET');
      N = null; LS.removeItem(NK);
    }
    const r = await f(IDT + 'accounts:signUp?key=' + KEY, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ returnSecureToken: true }) });
    if (!r.ok) throw new Error('AUTH');
    N = { uid: r.j.localId, tok: r.j.idToken, rt: r.j.refreshToken, exp: Date.now() + (+r.j.expiresIn || 3600) * 1000 - 60000 };
    LS.setItem(NK, JSON.stringify(N));
    return N;
  }

  // ---- email account (optional) ----
  function acct() { return ACCT; }
  function saveAcct(a) {
    ACCT = a;
    if (a) {
      LS.setItem(AK, JSON.stringify(a));
      try { if (root.NET) root.NET.set({ uid: a.uid, email: a.email, tok: a.tok, rt: a.rt, exp: a.exp, ver: a.ver, src: 'quiz' }); } catch (e) { }
    } else {
      LS.removeItem(AK);
      try { if (root.NET) root.NET.clear(); } catch (e) { }
    }
  }
  async function acctToken() {
    if (!ACCT) throw new Error('NOACCT');
    if (Date.now() < ACCT.exp) return ACCT.tok;
    const r = await f(TOK, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(ACCT.rt) });
    if (!r.ok) { saveAcct(null); throw new Error('AUTH'); }
    ACCT.tok = r.j.id_token; ACCT.rt = r.j.refresh_token || ACCT.rt; ACCT.exp = Date.now() + (+r.j.expires_in || 3600) * 1000 - 60000;
    saveAcct(ACCT);
    return ACCT.tok;
  }
  function authErr(msg, code) {
    const m = {
      EMAIL_EXISTS: 'الإيميل مسجّل بالفعل — جرّب تسجيل الدخول.',
      EMAIL_NOT_FOUND: 'مفيش حساب بالإيميل ده.',
      INVALID_PASSWORD: 'كلمة المرور غير صحيحة.',
      INVALID_LOGIN_CREDENTIALS: 'الإيميل أو كلمة المرور غير صحيحة.',
      WEAK_PASSWORD: 'كلمة المرور ضعيفة (٦ أحرف على الأقل).',
      INVALID_EMAIL: 'صيغة الإيميل غير صحيحة.',
      TOO_MANY_ATTEMPTS_TRY_LATER: 'محاولات كتير — استنى شوية وجرّب تاني.',
      MISSING_PASSWORD: 'اكتب كلمة المرور.',
    };
    return m[code] || msg || 'حصل خطأ، جرّب تاني.';
  }
  function pickErr(j) { const c = j && j.error && j.error.message ? j.error.message.split(' ')[0] : ''; return authErr(null, c); }
  function mkAcct(j, email) {
    return { uid: j.localId, tok: j.idToken, rt: j.refreshToken, exp: Date.now() + (+j.expiresIn || 3600) * 1000 - 60000, email: j.email || email };
  }
  const MP = {
    enc, dec,
    hasAcct() { return !!ACCT; },
    acctInfo() { return ACCT ? { email: ACCT.email, uid: ACCT.uid } : null; },
    async signUp(email, pass) {
      const r = await f(IDT + 'accounts:signUp?key=' + KEY, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: pass, returnSecureToken: true }) });
      if (!r.ok) throw new Error(pickErr(r.j));
      saveAcct(mkAcct(r.j, email));
      return true;
    },
    async signIn(email, pass) {
      const r = await f(IDT + 'accounts:signInWithPassword?key=' + KEY, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: pass, returnSecureToken: true }) });
      if (!r.ok) throw new Error(pickErr(r.j));
      saveAcct(mkAcct(r.j, email));
      return true;
    },
    async signOut() { saveAcct(null); },
    token() { return acctToken(); },
    async certCreate(d) {
      const t = await acctToken();
      const r = await f(FS + '/certs/' + d.id, { method: 'PATCH', headers: { Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' }, body: JSON.stringify({ fields: encF(d) }) });
      if (!r.ok) throw new Error('E' + r.status);
      return true;
    },
    async certGet(id) {
      const r = await f(FS + '/certs/' + String(id).toUpperCase());
      if (r.status === 404) return null;
      if (!r.ok) throw new Error('E' + r.status);
      return docOut(r.j);
    },
    netSession() { return root.NET ? root.NET.get() : null; },
    adopt(s) { if (!s || !s.rt) return false; saveAcct({ uid: s.uid, tok: s.tok, rt: s.rt, exp: s.exp, email: s.email, ver: s.ver }); return true; },
    async signInGoogle() {
      const s = await root.NET.google();
      saveAcct({ uid: s.uid, tok: s.tok, rt: s.rt, exp: s.exp, email: s.email, ver: s.ver });
      return s;
    },
    async sendVerify() {
      const t = await acctToken();
      const r = await f(IDT + 'accounts:sendOobCode?key=' + KEY, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ requestType: 'VERIFY_EMAIL', idToken: t }) });
      if (!r.ok) throw new Error(pickErr(r.j));
      return true;
    },
    async sendReset(email) {
      const r = await f(IDT + 'accounts:sendOobCode?key=' + KEY, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ requestType: 'PASSWORD_RESET', email }) });
      if (!r.ok) throw new Error(pickErr(r.j));
      return true;
    },
    // returns {emailVerified, email}
    async me() {
      if (!ACCT) return null;
      const t = await acctToken();
      const r = await f(IDT + 'accounts:lookup?key=' + KEY, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken: t }) });
      if (!r.ok || !r.j.users || !r.j.users[0]) return { email: ACCT.email, emailVerified: false };
      const u = r.j.users[0];
      return { email: u.email, emailVerified: !!u.emailVerified, uid: u.localId };
    },
    // تقدّم متزامن على مستند الشبكة zomala_users/{uid} — مسموح لأي حساب مسجّل على مستنده، من غير شرط تفعيل الإيميل
    async pullProgress() {
      const t = await acctToken();
      const r = await f(FS + '/zomala_users/' + ACCT.uid, { headers: { Authorization: 'Bearer ' + t } });
      if (r.status === 404) return null;
      if (!r.ok) throw new Error('E' + r.status);
      const d = docOut(r.j) || {};
      if (d.quiz) { try { return JSON.parse(d.quiz); } catch (e) { } }
      return d;
    },
    async pushProgress(obj) {
      const t = await acctToken();
      const fields = encF({ quiz: JSON.stringify(obj), name: String(obj.name || ''), email: ACCT.email || '', updated: Date.now() });
      const qs = 'updateMask.fieldPaths=quiz&updateMask.fieldPaths=name&updateMask.fieldPaths=email&updateMask.fieldPaths=updated';
      const r = await f(FS + '/zomala_users/' + ACCT.uid + '?' + qs, { method: 'PATCH', headers: { Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' }, body: JSON.stringify({ fields }) });
      if (!r.ok) throw new Error('E' + r.status);
      return true;
    },

    // ---- shared Firestore docs via anonymous auth ----
    async api(method, path, body, qs) {
      const a = await anon();
      const r = await f(FS + '/' + path + (qs ? '?' + qs : ''), { method, headers: { Authorization: 'Bearer ' + a.tok, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
      r.uid = a.uid; return r;
    },
    code() {
      const A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
      let c = ''; const b = new Uint8Array(6);
      (root.crypto || { getRandomValues: x => x.forEach((_, i) => x[i] = Math.random() * 256) }).getRandomValues(b);
      for (const x of b) c += A[x % A.length];
      return c;
    },
    // set of 20 (or n) question ids shared for a board day/week
    async boardSet(key, ids, ver) {
      let r = await this.api('GET', 'daily/' + key);
      if (r.ok) return docOut(r.j).q;
      if (r.status !== 404) throw new Error('E' + r.status);
      r = await this.api('PATCH', 'daily/' + key, { fields: encF({ q: ids, ver: ver }) }, 'currentDocument.exists=false');
      if (r.ok) return ids;
      r = await this.api('GET', 'daily/' + key);
      if (r.ok) return docOut(r.j).q;
      throw new Error('E' + r.status);
    },
    async boardSubmit(key, name, s, n, t) {
      const a = await anon();
      const r = await this.api('PATCH', 'daily/' + key + '/entries/' + a.uid, { fields: encF({ name: String(name).slice(0, 20), s, n, t: Math.max(0, Math.floor(t)), ts: Date.now() }) }, 'currentDocument.exists=false');
      if (r.ok) return 'ok';
      if (r.status === 409 || r.status === 403) return 'dup';
      throw new Error('E' + r.status);
    },
    async boardMine(key) {
      const a = await anon();
      const r = await this.api('GET', 'daily/' + key + '/entries/' + a.uid);
      return r.ok ? docOut(r.j) : null;
    },
    async board(key) {
      const r = await this.api('GET', 'daily/' + key + '/entries', '', 'pageSize=300');
      if (r.status === 404) return [];
      if (!r.ok) throw new Error('E' + r.status);
      const a = ((r.j && r.j.documents) || []).map(d => Object.assign({ uid: d.name.split('/').pop() }, docOut(d)));
      a.sort((x, y) => y.s - x.s || x.t - y.t || x.ts - y.ts);
      return a;
    },
    // ---- duels (تحدّي بين الزوار) ----
    async duelCreate(name, q, ver) {
      const a = await anon();
      for (let i = 0; i < 5; i++) {
        const code = this.code();
        const r = await this.api('PATCH', 'duels/' + code, { fields: encF({ a: { uid: a.uid, name: String(name).slice(0, 20), s: -1, t: 0 }, q, ver, ts: Date.now() }) }, 'currentDocument.exists=false');
        if (r.ok) return code;
        if (r.status !== 409) throw new Error('E' + r.status);
      }
      throw new Error('E409');
    },
    async duelGet(code) {
      const r = await this.api('GET', 'duels/' + String(code).toUpperCase().trim());
      if (r.status === 404) return null;
      if (!r.ok) throw new Error('E' + r.status);
      return docOut(r.j);
    },
    async duelJoin(code, name) {
      const a = await anon();
      const r = await this.api('PATCH', 'duels/' + code, { fields: { b: enc({ uid: a.uid, name: String(name).slice(0, 20), s: -1, t: 0 }) } }, 'updateMask.fieldPaths=b&currentDocument.exists=true');
      if (!r.ok) throw new Error('E' + r.status);
      return true;
    },
    async duelScore(code, side, name, s, t) {
      const a = await anon();
      const r = await this.api('PATCH', 'duels/' + code, { fields: { [side]: enc({ uid: a.uid, name: String(name).slice(0, 20), s, t: Math.max(0, Math.floor(t)) }) } }, 'updateMask.fieldPaths=' + side + '&currentDocument.exists=true');
      if (!r.ok) throw new Error('E' + r.status);
      return true;
    },
    duelWinner(d) {
      if (!d || !d.a || !d.b || d.a.s < 0 || d.b.s < 0) return null;
      if (d.a.s !== d.b.s) return d.a.s > d.b.s ? 'a' : 'b';
      if (d.a.t !== d.b.t) return d.a.t < d.b.t ? 'a' : 'b';
      return 'tie';
    },
    myUid() { return N ? N.uid : null; }
  };
  root.MP = MP;
})(typeof window !== 'undefined' ? window : globalThis);
