(() => {
  'use strict';
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
  const lerp = (a, b, t) => a + (b - a) * t;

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
    const h = +new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Tokyo', hour: 'numeric', hour12: false }).format(new Date());
    if (h >= 7 && h < 19) st.textContent = 'ただいま営業中 ― 19:00まで';
    else { st.textContent = '本日の営業は終了 ― 朝7:00オープン'; st.parentElement.classList.add('is-closed'); }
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
