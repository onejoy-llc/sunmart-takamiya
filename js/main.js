(() => {
  'use strict';
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
  const lerp = (a, b, t) => a + (b - a) * t;

  /* ---------- 管理画面の内容（data.js）を画面に反映 ---------- */
  const S = window.SITE;
  if (S) {
    const esc = (v) => String(v == null ? '' : v).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const get = (k) => k.split('.').reduce((o, x) => (o == null ? o : o[x]), S);
    const lines = (v) => String(v || '').split('\n').map((x) => x.trim()).filter(Boolean);
    const mark = (v, tag) => esc(v).replace(/\*([^*]+)\*/g, tag);
    const safeUrl = (u) => (/^(https?:|mailto:|tel:)/i.test(u || '') ? u : '#');
    const set = (sel, fn) => $$(sel).forEach(fn);
    const I = S.info || {};
    const time = `${I.open || ''}〜${I.close || ''}`;
    const wave = (v) => esc(v).replace(/〜/g, '<i>〜</i>');

    set('[data-t]', (el) => { const v = get(el.dataset.t); if (v != null) el.innerHTML = esc(v).replace(/\n/g, '<br>'); });
    set('[data-rich]', (el) => { const v = get(el.dataset.rich); if (v != null) el.innerHTML = mark(v, '<strong>$1</strong>').replace(/\n/g, '<br>'); });
    set('[data-head]', (el) => { const v = get(el.dataset.head); if (v != null) el.innerHTML = lines(v).map((l) => `<span class="ln"><span class="rv-up">${mark(l, '<span class="gold">$1</span>')}</span></span>`).join(''); });
    set('[data-hero-large]', (el) => { el.innerHTML = `<em>${esc(S.hero.accent)}</em>${esc(S.hero.large)}`; });
    set('[data-heroimg]', (el) => { if (S.hero.image && el.getAttribute('src') !== S.hero.image) el.src = S.hero.image; });
    set('[data-time]', (el) => { el.innerHTML = wave(time); });
    set('[data-time-plain]', (el) => { el.textContent = time; });
    set('[data-hours]', (el) => { el.textContent = `${I.holiday || ''}　${time}`; });
    set('[data-footaddr]', (el) => { el.textContent = `${I.company || ''}　〒${I.zip || ''} ${I.address || ''}`; });
    set('a[href^="tel:"]', (el) => { el.href = 'tel:' + String(I.tel || '').replace(/[^0-9+]/g, ''); });
    set('a[href^="mailto:"]', (el) => { el.href = 'mailto:' + (I.mail || ''); });
    set('[data-insta]', (el) => { el.href = safeUrl(I.instagram); });
    set('[data-band]', (el) => { const sep = el.dataset.sep || '★'; el.innerHTML = lines(get(el.dataset.band)).map((x) => `${esc(x)}<b>${sep}</b>`).join(''); });

    const news = (S.news || []).filter((n) => n && (n.title || n.text));
    const newsSec = $('#news');
    if (newsSec && news.length) {
      newsSec.hidden = false;
      $('[data-news]').innerHTML = news.map((n) => `<li class="rv"><time>${esc(n.date)}</time><div><h3>${esc(n.title)}</h3>${n.text ? `<p>${esc(n.text).replace(/\n/g, '<br>')}</p>` : ''}</div></li>`).join('');
    }
    set('[data-nums]', (el) => { el.innerHTML = (S.about.nums || []).map((n) => { const dec = (String(n.value).split('.')[1] || '').length; return `<li class="rv"><p class="nums__v gold">${n.pre ? `<small>${esc(n.pre)}</small>` : ''}<b data-count="${esc(n.value)}" data-dec="${dec}">0</b>${n.unit ? `<small>${esc(n.unit)}</small>` : ''}</p><p class="nums__k">${esc(n.label)}</p></li>`; }).join(''); });
    const icons = ['lamp', 'hammer', 'plant', 'roller', 'wrench', 'saw'];
    set('[data-floors]', (el) => {
      const lift = $('.lift', el);
      el.innerHTML = (S.floor.floors || []).map((f, i) => `<article class="fl"><div class="fl__num"><span class="gold">${esc(f.no)}</span><small>F</small></div><div class="fl__body"><h3 class="fl__title">${esc(f.title)}</h3><ul class="chips">${lines(f.items).map((x) => (/^[★*]/.test(x) ? `<li class="is-hot">${esc(x.slice(1))}</li>` : `<li>${esc(x)}</li>`)).join('')}</ul></div><div class="fl__icon"><svg viewBox="0 0 64 64"><use href="#i-${icons[i % icons.length]}"/></svg></div></article>`).join('');
      if (lift) el.prepend(lift);
    });
    set('[data-rows]', (el) => { el.innerHTML = (S.team.rows || []).map((r, i) => `<li class="rv"><a href="${esc(safeUrl(r.url))}" target="_blank" rel="noopener" class="row"><span class="row__no">${String(i + 1).padStart(2, '0')}</span><span class="row__k">${esc(r.k)}<small>${esc(r.en)}</small></span><span class="row__t">${esc(r.t)}</span><span class="row__go"><svg viewBox="0 0 24 24"><use href="#i-insta"/></svg><i>Instagram</i></span></a></li>`).join(''); });
    set('[data-cards]', (el) => { el.innerHTML = (S.service.cards || []).map((c) => `<article class="card tilt rv"><span class="plate__bulbs"></span><p class="card__en">${esc(c.en)}</p><h3 class="card__title gold">${esc(c.title)}</h3><p class="card__big${c.unit ? ' card__big--jp' : ''}">${wave(c.big)}${c.unit ? `<small>${esc(c.unit)}</small>` : ''}</p><p class="card__text">${esc(c.text).replace(/\n/g, '<br>')}</p></article>`).join(''); });
    const score = parseFloat(S.voice.score) || 0;
    set('[data-score]', (el) => { el.dataset.count = score.toFixed(1); el.dataset.dec = 1; });
    set('[data-stars]', (el) => { const n = Math.max(0, Math.min(5, Math.round(score))); el.innerHTML = `<span>${'★'.repeat(n)}</span><span class="off">${'★'.repeat(5 - n)}</span>`; el.setAttribute('aria-label', `5点満点中${score.toFixed(1)}`); });
    set('[data-tags]', (el) => { el.innerHTML = lines(S.voice.tags).map((x) => { const [a, b] = x.split('|'); return `<li class="rv"><b>${esc(a)}</b>${b ? `<i>${esc(b)}</i>` : ''}</li>`; }).join(''); });
  }

  /* ---------- ローディング ---------- */
  const body = document.body;
  const bar = $('.loader__bar i');
  const num = $('.loader__num b');
  const finish = () => {
    body.classList.remove('is-loading');
    body.classList.add('loaded');
    setTimeout(() => $('.loader')?.remove(), 1700);
  };
  if (reduce) finish();
  else {
    const t0 = performance.now(), dur = 1500;
    const tick = (t) => {
      const p = Math.min(1, (t - t0) / dur);
      const e = 1 - Math.pow(1 - p, 3);
      bar.style.transform = `scaleX(${e})`;
      num.textContent = Math.round(e * 100);
      p < 1 ? requestAnimationFrame(tick) : setTimeout(finish, 180);
    };
    requestAnimationFrame(tick);
    setTimeout(() => body.classList.contains('loaded') || finish(), 4000); // 保険
  }

  /* ---------- 帯（流れる文字）を複製 ---------- */
  $$('[data-marquee]').forEach((el) => {
    const html = el.innerHTML;
    el.innerHTML = `<span>${html.repeat(3)}</span><span>${html.repeat(3)}</span>`;
  });

  /* ---------- 出現アニメーション ---------- */
  const io = new IntersectionObserver((ents) => {
    ents.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      io.unobserve(e.target);
    });
  }, { threshold: 0.16, rootMargin: '0px 0px -6% 0px' });
  $$('.rv, .ln, .fl').forEach((el) => io.observe(el));
  $$('.fl').forEach((fl) => $$('.chips li', fl).forEach((li, i) => { li.style.transitionDelay = `${0.35 + i * 0.05}s, ${0.35 + i * 0.05}s, 0s, 0s`; }));

  /* ---------- 数字のカウントアップ ---------- */
  const cio = new IntersectionObserver((ents) => {
    ents.forEach((e) => {
      if (!e.isIntersecting) return;
      cio.unobserve(e.target);
      const el = e.target, to = parseFloat(el.dataset.count), dec = +el.dataset.dec || 0;
      if (reduce) { el.textContent = to.toFixed(dec); return; }
      const t0 = performance.now(), dur = 1800;
      const step = (t) => {
        const p = Math.min(1, (t - t0) / dur), v = to * (1 - Math.pow(1 - p, 4));
        el.textContent = v.toFixed(dec);
        if (p < 1) requestAnimationFrame(step); else el.textContent = to.toFixed(dec);
      };
      requestAnimationFrame(step);
    });
  }, { threshold: 0.6 });
  $$('[data-count]').forEach((el) => cio.observe(el));

  /* ---------- 営業中の表示（日本時間） ---------- */
  const st = $('.js-status');
  if (st) {
    const info = (window.SITE && window.SITE.info) || {};
    const op = info.open || '7:00', cl = info.close || '19:00';
    const mins = (v) => { const m = String(v).match(/(\d+)[:：](\d+)/); return m ? +m[1] * 60 + +m[2] : 0; };
    const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Tokyo', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date()).split(':');
    const now = (+parts[0] % 24) * 60 + +parts[1];
    if (now >= mins(op) && now < mins(cl)) st.textContent = `ただいま営業中 ― ${cl}まで`;
    else { st.textContent = `本日の営業は終了 ― ${op}オープン`; st.parentElement.classList.add('is-closed'); }
  }

  /* ---------- メニュー ---------- */
  const burger = $('.burger'), menu = $('.menu');
  const setMenu = (on) => {
    body.classList.toggle('menu-open', on);
    burger.setAttribute('aria-expanded', on);
    burger.setAttribute('aria-label', on ? 'メニューを閉じる' : 'メニューを開く');
    menu.setAttribute('aria-hidden', !on);
  };
  burger.addEventListener('click', () => setMenu(!body.classList.contains('menu-open')));
  $$('.menu a').forEach((a) => a.addEventListener('click', () => setMenu(false)));

  /* ---------- スクロール連動 ---------- */
  const header = $('.header'), prog = $('.progress i'), dock = $('.dock');
  const ghost = $('.hero__ghost'), heroBody = $('.hero__body');
  const wrap = $('.floor__wrap'), liftBar = $('.lift__bar'), liftCar = $('.lift__car');
  const giant = $('.footer__giant span');
  let lastY = 0, ticking = false;
  const onScroll = () => {
    ticking = false;
    const y = scrollY, vh = innerHeight, max = document.documentElement.scrollHeight - vh;
    prog.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
    header.classList.toggle('is-scrolled', y > 40);
    header.classList.toggle('is-hidden', y > vh * 0.8 && y > lastY && !body.classList.contains('menu-open'));
    dock.classList.toggle('is-on', y > vh * 0.5);
    lastY = y;
    if (reduce) return;
    if (y < vh * 1.2) {
      ghost.style.transform = `translateY(${y * -0.18}px)`;
      heroBody.style.transform = `translateY(${y * 0.22}px)`;
      heroBody.style.opacity = Math.max(0, 1 - y / (vh * 0.85));
    }
    if (wrap) {
      const r = wrap.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (vh * 0.6 - r.top) / r.height));
      liftBar.style.transform = `scaleY(${p})`;
      liftCar.style.transform = `translateY(${p * (r.height - 28)}px)`;
    }
    if (giant) {
      const r = giant.parentElement.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (vh - r.top) / (vh * 0.9)));
      giant.style.transform = `translateY(${(1 - p) * 45}%) scale(${0.9 + p * 0.1})`;
    }
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  /* ---------- マウス連動（PCのみ） ---------- */
  if (fine && !reduce) {
    // カーソル
    const cur = $('.cursor');
    let cx = innerWidth / 2, cy = innerHeight / 2, tx = cx, ty = cy;
    cur.style.opacity = 0;
    addEventListener('mousemove', (e) => { tx = e.clientX; ty = e.clientY; cur.style.opacity = 1; });
    document.addEventListener('mouseover', (e) => cur.classList.toggle('is-on', !!e.target.closest('a,button,.chips li,.tilt')));

    // 道具のパララックス
    const tools = $$('.tool').map((el) => ({ el, d: +el.dataset.depth, x: 0, y: 0 }));
    const loop = () => {
      cx = lerp(cx, tx, 0.18); cy = lerp(cy, ty, 0.18);
      cur.style.transform = `translate(${cx}px,${cy}px)`;
      if (scrollY < innerHeight) {
        const nx = tx / innerWidth - 0.5, ny = ty / innerHeight - 0.5;
        tools.forEach((t) => {
          t.x = lerp(t.x, nx * t.d * 2.4, 0.06); t.y = lerp(t.y, ny * t.d * 2.4, 0.06);
          t.el.style.transform = `translate(${t.x}px,${t.y}px)`;
        });
      }
      requestAnimationFrame(loop);
    };
    loop();

    // 立体的に傾くカード
    $$('.tilt').forEach((el) => {
      el.addEventListener('mouseenter', () => el.classList.add('is-live'));
      el.addEventListener('mousemove', (e) => {
        const r = el.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5, py = (e.clientY - r.top) / r.height - 0.5;
        el.style.transform = `rotateY(${px * 14}deg) rotateX(${-py * 14}deg) translateY(-6px)`;
      });
      el.addEventListener('mouseleave', () => { el.classList.remove('is-live'); el.style.transform = ''; });
    });

    // 吸いつくボタン
    $$('.magnetic').forEach((el) => {
      el.addEventListener('mousemove', (e) => {
        const r = el.getBoundingClientRect();
        el.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.25}px,${(e.clientY - r.top - r.height / 2) * 0.35}px)`;
        el.style.transition = 'transform .15s linear';
      });
      el.addEventListener('mouseleave', () => { el.style.transition = 'transform .8s cubic-bezier(.16,1,.3,1)'; el.style.transform = ''; });
    });
  }

  /* ---------- ヒーローの金粉 ---------- */
  const cv = $('.hero__canvas');
  if (cv && !reduce) {
    const ctx = cv.getContext('2d');
    let w, h, dpr, parts = [], visible = true;
    const mk = (init) => ({
      x: Math.random() * w,
      y: init ? Math.random() * h : h + 10,
      r: Math.random() * 1.9 + 0.4,
      vy: Math.random() * 0.55 + 0.15,
      vx: (Math.random() - 0.5) * 0.25,
      ph: Math.random() * 6.28,
      sp: Math.random() * 0.03 + 0.01,
      star: Math.random() < 0.16,
    });
    const size = () => {
      dpr = Math.min(2, devicePixelRatio || 1);
      w = cv.clientWidth; h = cv.clientHeight;
      cv.width = w * dpr; cv.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.min(150, Math.round((w * h) / 9000));
      parts = Array.from({ length: n }, () => mk(true));
    };
    size();
    addEventListener('resize', size);
    new IntersectionObserver((e) => { visible = e[0].isIntersecting; }).observe(cv);
    const draw = () => {
      requestAnimationFrame(draw);
      if (!visible) return;
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < parts.length; i++) {
        const p = parts[i];
        p.y -= p.vy; p.x += p.vx + Math.sin(p.ph) * 0.18; p.ph += p.sp;
        if (p.y < -12) parts[i] = mk(false);
        const a = 0.35 + Math.sin(p.ph * 2.2) * 0.35;
        if (p.star) {
          const s = p.r * 4.5 * (0.6 + Math.sin(p.ph * 2.2) * 0.4);
          ctx.strokeStyle = `rgba(255,240,180,${a + 0.25})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(p.x - s, p.y); ctx.lineTo(p.x + s, p.y);
          ctx.moveTo(p.x, p.y - s); ctx.lineTo(p.x, p.y + s);
          ctx.stroke();
        }
        ctx.fillStyle = `rgba(236,196,92,${Math.max(0.08, a)})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.28); ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
    };
    draw();
  }
})();
