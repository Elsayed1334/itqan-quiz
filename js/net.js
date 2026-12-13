/* إتقان شبكة — جلسة حساب واحدة بين مواقع شبكة إتقان (نفس مشروع Firebase: itqan-ifrs)
   المفتاح المشترك itqan-net-v1 في localStorage: بيخدم كويز و SOCPA مع بعض لأنهم على نفس الأصل،
   والجلسة بتتاخد من إتقان IFRS عن طريق sso.html اللي بيقرأ جلسته هو ويبعتها. */
(function (root) {
  const PID = 'itqan-ifrs';
  const KEY = 'AIzaSyCWFxI-jWaO6XjdHCC8AAb780wjeWThg8U';
  const CID = '270743202291-s9aovkdugp269eb92dg2fdu6j9pg4rki.apps.googleusercontent.com';
  const NETK = 'itqan-net-v1';
  const IDT = 'https://identitytoolkit.googleapis.com/v1/';
  const TOK = 'https://securetoken.googleapis.com/v1/token?key=' + KEY;
  const G_REDIRECT = 'https://elsayed1334.github.io/zomala/'; /* المسار المسجّل في Google OAuth */
  const IFRS_SSO = 'https://itqan-ifrs.com/sso.html';
  const IFRS_ORIGIN = 'https://itqan-ifrs.com';
  const NET_HOST = 'elsayed1334.github.io';
  const SITES = {
    ifrs: 'https://itqan-ifrs.com/',
    socpa: 'https://elsayed1334.github.io/zomala/',
    quiz: 'https://elsayed1334.github.io/itqan-quiz/'
  };

  const LS = (typeof localStorage !== 'undefined') ? localStorage : { _d: {}, getItem(k) { return this._d[k] || null }, setItem(k, v) { this._d[k] = v }, removeItem(k) { delete this._d[k] } };
  const subs = [];
  let bridgeTried = false;

  function read() {
    try { const s = JSON.parse(LS.getItem(NETK) || 'null'); return (s && s.rt) ? s : null; } catch (e) { return null; }
  }
  function set(s) {
    if (!s || !s.rt) return null;
    const o = { uid: s.uid || '', email: s.email || '', name: s.name || '', tok: s.tok || '', rt: s.rt, exp: s.exp || 0, ver: !!s.ver, src: s.src || '', at: Date.now() };
    try { LS.setItem(NETK, JSON.stringify(o)); } catch (e) { }
    subs.forEach(function (fn) { try { fn(o); } catch (e) { } });
    return o;
  }
  function clear() {
    try { LS.removeItem(NETK); } catch (e) { }
    subs.forEach(function (fn) { try { fn(null); } catch (e) { } });
  }

  function post(url, body, form) {
    const opt = { method: 'POST', headers: { 'Content-Type': form ? 'application/x-www-form-urlencoded' : 'application/json' }, body: form ? body : JSON.stringify(body) };
    return fetch(url, opt).then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error((j && j.error && j.error.message) || ('E' + r.status)); return j; }); });
  }

  /* refresh token → جلسة كاملة (توكن + بيانات الحساب) */
  function fromRefresh(rt) {
    if (!rt) return Promise.reject(new Error('NO_RT'));
    return post(TOK, 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(rt), true).then(function (j) {
      if (!j.id_token) throw new Error('REFRESH');
      const s = { uid: '', email: '', name: '', tok: j.id_token, rt: j.refresh_token || rt, exp: Date.now() + (+j.expires_in || 3600) * 1000 - 60000, ver: false, src: 'net' };
      return post(IDT + 'accounts:lookup?key=' + KEY, { idToken: j.id_token }).then(function (u) {
        const x = u && u.users && u.users[0];
        if (x) { s.uid = x.localId || ''; s.email = x.email || ''; s.ver = !!x.emailVerified; s.name = x.displayName || ''; }
        return s;
      }).catch(function () { return s; });
    });
  }

  /* دخول Google: نافذة منبثقة ترجع على المسار المسجّل (zomala) وبعدها الجلسة المشتركة بتتحدث */
  function google() {
    return new Promise(function (res, rej) {
      if (location.hostname !== NET_HOST) return rej(new Error('GOOGLE_HOST'));
      const nc = Math.random().toString(36).slice(2) + Date.now().toString(36);
      const url = 'https://accounts.google.com/o/oauth2/v2/auth?client_id=' + CID +
        '&redirect_uri=' + encodeURIComponent(G_REDIRECT) +
        '&response_type=id_token&scope=openid%20email%20profile&nonce=' + nc + '&state=' + nc + '&prompt=select_account';
      const start = Date.now();
      const w = window.open(url, 'itqanGoogle', 'width=520,height=680');
      if (!w) return rej(new Error('POPUP_BLOCKED'));
      let n = 0;
      const timer = setInterval(function () {
        n++;
        const s = read();
        if (s && s.at > start) { clearInterval(timer); try { w.close(); } catch (e) { } return res(s); }
        if (w.closed || n > 240) { clearInterval(timer); const t = read(); if (t && t.at > start) return res(t); rej(new Error('GOOGLE_CANCEL')); }
      }, 500);
    });
  }

  /* الجلسة من إتقان IFRS: iframe على sso.html (نفس أصل itqan-ifrs.com) بيقرأ جلسته ويبعتها */
  function bridge() {
    return new Promise(function (res) {
      if (location.hostname !== NET_HOST || bridgeTried) return res(null);
      bridgeTried = true;
      let done = false;
      const f = document.createElement('iframe');
      f.style.cssText = 'position:absolute;width:0;height:0;border:0;visibility:hidden';
      f.setAttribute('aria-hidden', 'true');
      f.setAttribute('tabindex', '-1');
      f.src = IFRS_SSO + '?v=1&p=' + encodeURIComponent(location.pathname);
      function finish(v) {
        if (done) return; done = true;
        try { window.removeEventListener('message', h); } catch (e) { }
        try { f.remove(); } catch (e) { }
        res(v);
      }
      function h(e) {
        if (e.origin !== IFRS_ORIGIN) return;
        const d = e.data || {};
        if (d.type !== 'itqan-net-sso') return;
        if (!d.rt) return finish(null);
        fromRefresh(d.rt).then(function (s) { finish(set(s)); }).catch(function () { finish(null); });
      }
      window.addEventListener('message', h);
      (document.body || document.documentElement).appendChild(f);
      setTimeout(function () { finish(null); }, 6000);
    });
  }

  root.NET = {
    key: NETK, sites: SITES, host: NET_HOST,
    get: read, set: set, clear: clear, fromRefresh: fromRefresh, google: google, bridge: bridge,
    onChange: function (fn) { subs.push(fn); },
    /* ينفّذ مرة واحدة عند فتح الصفحة لو مفيش جلسة */
    boot: function () {
      if (read()) return Promise.resolve(read());
      return bridge().then(function (s) { return s || null; });
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
