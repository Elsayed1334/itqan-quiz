/* إتقان Quiz — سؤال اليوم: سؤال واحد بيتغير كل يوم + سلسلة أيام + صورة مشاركة + تذكير */
(function (root) {
  'use strict';
  const SK = 'eq-dq-v1';
  const FONT = '"Noto Kufi Arabic","Noto Sans Arabic",Tahoma,Arial,sans-serif';

  function blank() { return { last: '', ok: null, picked: null, streak: 0, best: 0, notifyDay: '', total: 0, right: 0 }; }
  function load() {
    try { return Object.assign(blank(), JSON.parse(localStorage.getItem(SK) || '{}')); }
    catch (e) { return blank(); }
  }
  function save(st) { try { localStorage.setItem(SK, JSON.stringify(st)); } catch (e) { } }
  function state() { return load(); }

  /* فهرس السؤال اليومي: ثابت لكل الناس في نفس اليوم، وبيتغير كل يوم */
  function hash(s) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h >>> 0;
  }
  function pick(total, day) { return total > 0 ? hash('eq-dq-' + day) % total : 0; }
  function shift(day, n) {
    const d = new Date(day + 'T00:00:00Z');
    d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
  }

  /* تسجيل إجابة اليوم وتحديث السلسلة */
  function answer(day, ok, picked) {
    const st = load();
    if (st.last === day) return st;
    st.picked = (typeof picked === 'number') ? picked : null;
    st.streak = (st.last === shift(day, -1)) ? (st.streak || 0) + 1 : 1;
    st.best = Math.max(st.best || 0, st.streak);
    st.last = day;
    st.ok = !!ok;
    st.total = (st.total || 0) + 1;
    st.right = (st.right || 0) + (ok ? 1 : 0);
    save(st);
    return st;
  }

  /* ---------- صورة النتيجة ---------- */
  function wrap(c, txt, maxW) {
    const words = String(txt || '').split(/\s+/);
    const lines = [];
    let cur = '';
    for (const w of words) {
      const t = cur ? cur + ' ' + w : w;
      if (c.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; }
      else cur = t;
    }
    if (cur) lines.push(cur);
    return lines;
  }
  function roundRect(c, x, y, w, h, r) {
    c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }

  function draw(cv, d) {
    const W = 1080, H = 1080;
    cv.width = W; cv.height = H;
    const c = cv.getContext('2d');
    const g = c.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#0a1830'); g.addColorStop(.55, '#0e2547'); g.addColorStop(1, '#0a1a33');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.strokeStyle = '#d4a13a'; c.lineWidth = 3;
    roundRect(c, 34, 34, W - 68, H - 68, 30); c.stroke();

    c.textAlign = 'center'; c.direction = 'rtl';

    c.fillStyle = '#f0c874'; c.font = '700 30px ' + FONT;
    c.fillText('شبكة إتقان · ITQAN QUIZ', W / 2, 108);
    c.fillStyle = 'rgba(240,200,116,.6)'; c.font = '500 20px ' + FONT;
    c.fillText('سؤال اليوم', W / 2, 146);

    // النتيجة
    c.fillStyle = d.ok ? '#37c07a' : '#e2604a';
    c.font = '900 46px ' + FONT;
    c.fillText(d.ok ? '✅ إجابة صح' : '❌ إجابة غلط', W / 2, 226);

    // نص السؤال
    c.fillStyle = '#ffffff'; c.font = '700 34px ' + FONT;
    let y = 300;
    const qLines = wrap(c, d.q, W - 200).slice(0, 6);
    qLines.forEach((ln, i) => { c.fillText(ln, W / 2, y + i * 48); });
    y += (qLines.length - 1) * 48 + 78;

    // الإجابة الصح
    c.fillStyle = 'rgba(200,214,234,.75)'; c.font = '500 24px ' + FONT;
    c.fillText('الإجابة الصحيحة', W / 2, y);
    c.fillStyle = '#f0c874'; c.font = '800 32px ' + FONT;
    const aLines = wrap(c, d.ans, W - 220).slice(0, 3);
    aLines.forEach((ln, i) => { c.fillText(ln, W / 2, y + 48 + i * 44); });
    y += 48 + (aLines.length - 1) * 44 + 90;

    // السلسلة
    if (d.streak > 0) {
      c.fillStyle = 'rgba(255,255,255,.92)'; c.font = '800 40px ' + FONT;
      c.fillText('🔥 ' + d.streak + (d.streak === 1 ? ' يوم' : ' أيام') + ' متواصلة', W / 2, y);
      y += 46;
      if (d.best > d.streak) {
        c.fillStyle = 'rgba(159,179,205,.8)'; c.font = '500 22px ' + FONT;
        c.fillText('أطول سلسلة: ' + d.best + ' يوم', W / 2, y);
      }
    }

    // الفوتر
    c.fillStyle = 'rgba(200,214,234,.6)'; c.font = '500 22px ' + FONT;
    c.fillText(d.dateAr || '', W / 2, H - 122);
    c.save(); c.direction = 'ltr';
    c.fillStyle = 'rgba(159,179,205,.8)'; c.font = '500 22px ' + FONT;
    c.fillText('elsayed1334.github.io/itqan-quiz', W / 2, H - 84);
    c.restore();
    c.fillStyle = 'rgba(200,214,234,.45)'; c.font = '500 17px ' + FONT;
    c.fillText('أسئلة تدريبية بأسلوب الامتحان — من تأليف إتقان Quiz', W / 2, H - 48);
    return cv;
  }

  function toBlob(cv) { return new Promise(r => cv.toBlob(r, 'image/png')); }

  async function download(cv, d) {
    const blob = await toBlob(cv);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'itqan-daily-' + (d.day || '') + '.png';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }

  async function share(cv, d) {
    const blob = await toBlob(cv);
    const file = new File([blob], 'itqan-daily-' + (d.day || '') + '.png', { type: 'image/png' });
    const txt = 'سؤال اليوم في إتقان Quiz — ' + (d.ok ? 'جاوبت صح ✅' : 'جاوبت غلط ❌') +
      (d.streak ? ' — سلسلتي ' + d.streak + ' يوم 🔥' : '') + '\nhttps://elsayed1334.github.io/itqan-quiz/';
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], text: txt, title: 'سؤال اليوم — إتقان Quiz' }); return 'shared'; } catch (e) { }
    }
    try { await navigator.clipboard.writeText(txt); return 'copied'; } catch (e) { return 'none'; }
  }

  /* ---------- التذكير ---------- */
  function notifySupported() { return (typeof root.Notification !== 'undefined') && ('serviceWorker' in navigator); }
  function permission() {
    if (!notifySupported()) return 'unsupported';
    return root.Notification.permission;
  }
  async function ask() {
    if (!notifySupported()) return 'unsupported';
    try { return await root.Notification.requestPermission(); }
    catch (e) { return root.Notification.permission || 'default'; }
  }
  async function remind(title, body) {
    try {
      const reg = await navigator.serviceWorker.ready;
      await reg.showNotification(title, {
        body: body, icon: './assets/icon-192.png', badge: './assets/icon-192.png',
        tag: 'itqan-dq', dir: 'rtl', lang: 'ar'
      });
      return true;
    } catch (e) { return false; }
  }
  /* بينبه مرة واحدة في اليوم لو الصفحة مفتوحة (أو في الخلفية) ولسه ما جاوبتش */
  async function maybeNotify(day, unanswered) {
    if (!unanswered || !notifySupported() || permission() !== 'granted') return false;
    const st = load();
    if (st.notifyDay === day) return false;
    const ok = await remind('سؤال النهاردة مستنيك 🔔', 'سؤال واحد بس، ١٠ ثواني، وبيزيد سلسلتك.');
    if (ok) { st.notifyDay = day; save(st); }
    return ok;
  }

  root.DQ = { state, answer, pick, draw, download, share, notifySupported, permission, ask, remind, maybeNotify };
})(typeof window !== 'undefined' ? window : globalThis);
