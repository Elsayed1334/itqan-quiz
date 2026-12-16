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
  const IFRS_SSO = 'https://itqan-ifrs.com/net.html';
  const IFRS_ORIGIN = 'https://itqan-ifrs.com';
  const NET_HOST = 'quiz.itqan-ifrs.com';
  const NET_HOSTS = ['quiz.itqan-ifrs.com', 'elsayed1334.github.io'];
  const SITES = {
    ifrs: 'https://itqan-ifrs.com/',
    socpa: 'https://elsayed1334.github.io/zomala/',
    quiz: 'https://quiz.itqan-ifrs.com/'
  };

  const LS = (typeof localStorage !== 'undefined') ? localStorage : { _d: {}, getItem(k) { return this._d[k] || null }, setItem(k, v) { this._d[k] = v }, removeItem(k) { delete this._d[k] } };
  const subs = [];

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

  /* دخول Google: تحويل كامل على مسار الموقع نفسه (مسجّل في عميل OAuth) */
  function google() {
    if (NET_HOSTS.indexOf(location.hostname) < 0) return Promise.reject(new Error('GOOGLE_HOST'));
    const nc = Math.random().toString(36).slice(2) + Date.now().toString(36);
    try { sessionStorage.setItem('itqan-gnonce', nc); } catch (e) { }
    /* نطاق quiz.itqan-ifrs.com لسه مش مسجّل في عميل OAuth، فبنرجّع على المسار المسجّل
       (elsayed1334.github.io/itqan-quiz/) وهو بيحوّل تلقائيًا للنطاق الجديد مع الـfragment. */
    const back = (location.hostname === 'quiz.itqan-ifrs.com')
      ? 'https://elsayed1334.github.io/itqan-quiz/'
      : location.origin + location.pathname;
    location.href = 'https://accounts.google.com/o/oauth2/v2/auth?client_id=' + CID +
      '&redirect_uri=' + encodeURIComponent(back) +
      '&response_type=id_token&scope=openid%20email%20profile&nonce=' + nc + '&state=' + nc + '&prompt=select_account';
    return new Promise(function () { });
  }

  /* عند الرجوع من جوجل: يقرأ id_token ويتحقق من الـnonce ويسجّل الدخول في Firebase */
  function takeGoogle() {
    const raw = location.hash || '';
    if (raw.indexOf('id_token=') < 0) return Promise.resolve(null);
    const h = new URLSearchParams(raw.slice(1));
    const idt = h.get('id_token');
    if (!idt) return Promise.resolve(null);
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { }
    let pl = {};
    try { pl = JSON.parse(atob(idt.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))); } catch (e) { return Promise.resolve(null); }
    let nc = '';
    try { nc = sessionStorage.getItem('itqan-gnonce') || ''; } catch (e) { }
    if (!pl.nonce || pl.nonce !== nc) return Promise.resolve(null);
    try { sessionStorage.removeItem('itqan-gnonce'); } catch (e) { }
    const requestUri = location.origin + location.pathname;
    return post(IDT + 'accounts:signInWithIdp?key=' + KEY, {
      postBody: 'id_token=' + encodeURIComponent(idt) + '&providerId=google.com',
      requestUri: requestUri, returnSecureToken: true
    }).then(function (j) {
      const s = { uid: j.localId || '', email: j.email || '', name: j.displayName || '', tok: j.idToken, rt: j.refreshToken, exp: Date.now() + (+j.expiresIn || 3600) * 1000 - 60000, ver: true, src: 'google' };
      return post(IDT + 'accounts:lookup?key=' + KEY, { idToken: j.idToken }).then(function (u) {
        const x = u && u.users && u.users[0];
        if (x) { s.uid = x.localId || s.uid; s.email = x.email || s.email; s.ver = !!x.emailVerified; s.name = x.displayName || s.name; }
        return s;
      }).catch(function () { return s; });
    });
  }

  /* الجلسة من إتقان IFRS: صفحة تحويل كاملة (net.html) بتقرأ جلسته هو وترجع بتوكن في الـfragment.
     مش iframe: كروم بيعزل تخزين الطرف التالت، فالـiframe مش بيشوف جلسة الموقع التاني. */
  function goIfrs(to) {
    const back = location.origin + location.pathname;
    location.href = IFRS_SSO + '?back=' + encodeURIComponent(back) + (to ? '&to=' + encodeURIComponent(to) : '');
  }

  /* يقرأ #net=<payload>&to=... بعد الرجوع من إتقان IFRS */
  function takeFragment() {
    const h = location.hash || '';
    const m = /^#net=([^&]+)/.exec(h);
    if (!m) return Promise.resolve(null);
    const to = (/[?&]to=([^&]+)/.exec(h) || [])[1] || '';
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { }
    const raw = decodeURIComponent(m[1]);
    const finish = (v) => { if (to) { try { location.hash = '#' + decodeURIComponent(to); } catch (e) { } } return v; };
    if (raw === 'none') return Promise.resolve(finish('none'));
    let rt = '';
    try { rt = JSON.parse(atob(raw)).rt || ''; } catch (e) { }
    if (!rt) return Promise.resolve(finish(null));
    return fromRefresh(rt).then(function (s) { return finish(set(s)); }).catch(function () { return finish(null); });
  }

  root.NET = {
    key: NETK, sites: SITES, host: NET_HOST,
    get: read, set: set, clear: clear, fromRefresh: fromRefresh, google: google, goIfrs: goIfrs, takeFragment: takeFragment, takeGoogle: takeGoogle,
    onChange: function (fn) { subs.push(fn); },
    /* عند فتح الصفحة: لو راجعين من إتقان IFRS، خد الجلسة من الـfragment */
    boot: function () { return takeGoogle().then(function (g) { return g ? set(g) : takeFragment(); }); }
  };
})(typeof window !== 'undefined' ? window : globalThis);
