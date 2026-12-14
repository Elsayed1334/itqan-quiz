/* إتقان Quiz — شهادات الإتمام: إنشاء + صورة PNG + لينك تحقق */
(function (root) {
  const A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  function rnd(n) { const b = new Uint8Array(n); (root.crypto || { getRandomValues: x => x.forEach((_, i) => x[i] = Math.random() * 256) }).getRandomValues(b); let s = ''; for (const x of b) s += A[x % A.length]; return s; }
  function newId() { return 'ITQ-' + rnd(4) + '-' + rnd(4); }
  function verifyUrl(id) { return location.origin + location.pathname.replace(/[^/]*$/, '') + 'verify.html?id=' + encodeURIComponent(id); }

  const FONT = '"Noto Kufi Arabic","Noto Sans Arabic",Tahoma,Arial,sans-serif';

  function roundRect(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }

  /* يرسم الشهادة على canvas بمقاس 1240×877 (A4 أفقي) */
  function draw(cv, d) {
    const W = 1240, H = 877;
    cv.width = W; cv.height = H;
    const c = cv.getContext('2d');
    const g = c.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#0a1830'); g.addColorStop(.55, '#0e2547'); g.addColorStop(1, '#0a1a33');
    c.fillStyle = g; c.fillRect(0, 0, W, H);

    // إطار ذهبي مزدوج
    c.strokeStyle = '#d4a13a'; c.lineWidth = 3; roundRect(c, 28, 28, W - 56, H - 56, 26); c.stroke();
    c.strokeStyle = 'rgba(212,161,58,.35)'; c.lineWidth = 1.5; roundRect(c, 44, 44, W - 88, H - 88, 18); c.stroke();

    c.textAlign = 'center'; c.direction = 'rtl';
    // ترويسة
    c.fillStyle = '#f0c874'; c.font = '700 30px ' + FONT;
    c.fillText('شبكة إتقان', W / 2, 120);
    c.fillStyle = 'rgba(240,200,116,.55)'; c.font = '500 18px ' + FONT;
    c.fillText('ITQAN NETWORK', W / 2, 148);

    c.fillStyle = '#ffffff'; c.font = '900 58px ' + FONT;
    c.fillText('شهادة إتمام', W / 2, 235);

    c.fillStyle = '#c8d6ea'; c.font = '500 24px ' + FONT;
    c.fillText('تشهد منصة إتقان بأن', W / 2, 300);

    // الاسم
    c.fillStyle = '#f0c874'; c.font = '900 62px ' + FONT;
    const nm = (d.name || '').slice(0, 34);
    c.fillText(nm, W / 2, 395);
    c.strokeStyle = 'rgba(240,200,116,.45)'; c.lineWidth = 2;
    const nw = Math.min(W - 260, Math.max(320, c.measureText(nm).width + 90));
    c.beginPath(); c.moveTo(W / 2 - nw / 2, 425); c.lineTo(W / 2 + nw / 2, 425); c.stroke();

    c.fillStyle = '#c8d6ea'; c.font = '500 24px ' + FONT;
    c.fillText((d.pct || 0) >= 60 ? 'قد أتمّ بنجاح' : 'قد أتمّ', W / 2, 480);

    c.fillStyle = '#ffffff'; c.font = '800 40px ' + FONT;
    const ex = (d.exam || '').slice(0, 60);
    c.fillText(ex, W / 2, 540);

    // النتيجة والتاريخ
    c.fillStyle = '#f0c874'; c.font = '900 46px ' + FONT;
    c.save(); c.direction = 'ltr'; c.textAlign = 'center';
    c.fillText(String(d.score) + ' / ' + String(d.total) + '   (' + String(d.pct) + '%)', W / 2, 615);
    c.restore();
    c.fillStyle = '#9fb3cd'; c.font = '500 21px ' + FONT;
    c.fillText('الدرجة', W / 2, 648);

    c.fillStyle = '#c8d6ea'; c.font = '500 23px ' + FONT;
    c.fillText(d.dateAr || '', W / 2, 700);

    // رقم الشهادة ولينك التحقق
    if (d.id) {
      c.fillStyle = 'rgba(255,255,255,.6)'; c.font = '700 20px ' + FONT;
      c.fillText('رقم الشهادة: ' + d.id, W / 2, 752);
      c.save(); c.direction = 'ltr'; c.textAlign = 'center';
      c.fillStyle = 'rgba(159,179,205,.8)'; c.font = '500 16px ' + FONT;
      c.fillText(verifyUrl(d.id).replace(/^https?:\/\//, ''), W / 2, 780);
      c.restore();
    }

    c.fillStyle = 'rgba(200,214,234,.5)'; c.font = '500 15px ' + FONT;
    c.fillText('أسئلة تدريبية بأسلوب الامتحان — شهادة إتمام تدريب، وليست شهادة مهنية معتمدة', W / 2, 820);
    return cv;
  }

  function fileName(d) { return 'itqan-cert-' + d.id + '.png'; }

  async function toBlob(cv) { return new Promise(r => cv.toBlob(r, 'image/png')); }

  async function download(cv, d) {
    const blob = await toBlob(cv);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = fileName(d);
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }

  async function share(cv, d) {
    const blob = await toBlob(cv);
    const file = new File([blob], fileName(d), { type: 'image/png' });
    const txt = 'شهادة إتمام من إتقان Quiz — ' + (d.exam || '') + ' — ' + d.score + '/' + d.total + '\n' + verifyUrl(d.id);
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], text: txt, title: 'شهادة إتمام' }); return 'shared'; } catch (e) { }
    }
    try { await navigator.clipboard.writeText(txt); return 'copied'; } catch (e) { return 'none'; }
  }

  root.CERT = { newId, verifyUrl, draw, download, share, fileName };
})(typeof window !== 'undefined' ? window : globalThis);
