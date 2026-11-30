// 연도 표시
const yearEl = document.getElementById('year');
if (yearEl) yearEl.textContent = new Date().getFullYear();

// 다크 모드 토글 (선택 저장)
const root = document.documentElement;
const toggle = document.getElementById('themeToggle');
try {
  const saved = localStorage.getItem('theme');
  if (saved) root.dataset.theme = saved;
} catch (e) {}

function isDark() {
  return root.dataset.theme
    ? root.dataset.theme === 'dark'
    : matchMedia('(prefers-color-scheme: dark)').matches;
}
function syncToggleLabel() {
  if (!toggle) return;
  toggle.setAttribute('aria-label', isDark() ? '라이트 모드로 전환' : '다크 모드로 전환');
  toggle.setAttribute('aria-pressed', String(isDark()));
}
if (toggle) {
  syncToggleLabel();
  toggle.addEventListener('click', () => {
    root.dataset.theme = isDark() ? 'light' : 'dark';
    try { localStorage.setItem('theme', root.dataset.theme); } catch (e) {}
    syncToggleLabel();
  });
}

// 스크롤 시 네비게이션 테두리
const nav = document.querySelector('.nav');
if (nav) addEventListener('scroll', () => nav.classList.toggle('is-scrolled', scrollY > 10), { passive: true });

// 섹션 등장 애니메이션
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add('is-visible');
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.12 });
document.querySelectorAll('.reveal').forEach((el) => revealObserver.observe(el));

// ===== 첫 화면 인터랙션 =====
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
const hero = document.querySelector('.hx');

if (hero && !reduceMotion) {
  // 단어 회전: 서버 → API → 배포
  const words = [...hero.querySelectorAll('.hx__rotator > span')];
  let wi = 0;
  if (words.length > 1) {
    const rotator = words[0].parentElement;
    const fit = () => { rotator.style.width = words[wi].scrollWidth + 'px'; };
    document.fonts && document.fonts.ready.then(fit);
    fit();
    addEventListener('resize', fit);
    setInterval(() => {
      const cur = words[wi];
      cur.classList.remove('is-on'); cur.classList.add('is-out');
      setTimeout(() => cur.classList.remove('is-out'), 600);
      wi = (wi + 1) % words.length;
      words[wi].classList.add('is-on');
      fit();
    }, 2400);
  }

  // 모의 자산 티커와 스파크라인
  const ticker = hero.querySelector('.hx__ticker');
  const priceEl = hero.querySelector('.hx__price');
  const deltaEl = hero.querySelector('.hx__delta');
  const spark = hero.querySelector('.hx__spark');
  if (ticker && priceEl) {
    // 자산 값이 바뀌면 그래프가 왼쪽으로 흐르며 새 값까지 이어지고, 숫자도 같은 속도로 따라간다
    const area = hero.querySelector('.hx__area');
    const baseLine = hero.querySelector('.hx__base');
    const dot = hero.querySelector('.hx__dot');
    const svg = spark.ownerSVGElement;
    const W = 120, H = 40, N = 30, STEP = 1300;
    const base = Number(priceEl.dataset.base);

    // 처음 그래프는 기준값 근처에서 출발
    const pts = [base];
    for (let i = 1; i < N; i++) pts.push(pts[i - 1] + (Math.random() - 0.48) * base * 0.003);
    let from = pts[N - 1], to = from, shown = from;
    let lo = Math.min(base, ...pts), hi = Math.max(base, ...pts);
    let t0 = performance.now();

    const fmt = (v) => Math.round(v / 100) * 100;
    const setText = (v) => {
      const pct = ((v - base) / base) * 100;
      priceEl.textContent = fmt(v).toLocaleString('ko-KR') + '원';
      deltaEl.textContent = `${pct >= 0 ? '▲' : '▼'} ${Math.abs(pct).toFixed(2)}%`;
      deltaEl.className = 'hx__delta ' + (pct >= 0 ? 'is-up' : 'is-down');
      ticker.classList.toggle('down', pct < 0);
    };

    const frame = (now) => {
      const p = Math.min(1, (now - t0) / STEP);
      const e = 1 - Math.pow(1 - p, 3);            // easeOutCubic
      shown = from + (to - from) * e;

      // 점들은 왼쪽으로 한 칸씩 흐르고, 마지막 점(현재 값)은 오른쪽 끝에 고정
      const all = pts.concat(shown);
      // 세로 범위도 부드럽게 따라감 (기준선 포함)
      const tLo = Math.min(base, ...all), tHi = Math.max(base, ...all);
      lo += (tLo - lo) * 0.08; hi += (tHi - hi) * 0.08;
      const pad = (hi - lo) * 0.15 || base * 0.001;
      const y = (v) => H - 4 - ((v - (lo - pad)) / (hi - lo + pad * 2)) * (H - 8);
      const dx = W / (N - 1);

      const xy = all.map((v, j) => [j === N ? W : W - (N - j) * dx + (1 - e) * dx, y(v)]);
      const line = xy.map(([x, yy], i) => `${i ? 'L' : 'M'}${x.toFixed(2)} ${yy.toFixed(2)}`).join(' ');
      spark.setAttribute('d', line);
      area.setAttribute('d', `${line} L${W} ${H} L${xy[0][0].toFixed(2)} ${H} Z`);
      const by = y(base).toFixed(2);
      baseLine.setAttribute('y1', by); baseLine.setAttribute('y2', by);

      const [lx, ly] = xy[N];
      const sr = svg.getBoundingClientRect(), tr = ticker.getBoundingClientRect();
      const sx = ticker.offsetWidth / (tr.width || 1);   // 부모 transform 보정
      dot.style.setProperty('--dx', `${(sr.left - tr.left) * sx + (lx / W) * svg.clientWidth}px`);
      dot.style.setProperty('--dy', `${(sr.top - tr.top) * sx + (ly / H) * svg.clientHeight}px`);
      setText(shown);
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);

    setInterval(() => {
      // 지난 값을 확정하고 다음 목표값을 정함
      pts.push(to); pts.shift();
      from = to;
      to = Math.max(base * 0.95, Math.min(base * 1.08, to + (Math.random() - 0.47) * base * 0.004));
      t0 = performance.now();
      priceEl.classList.remove('flash-up', 'flash-down');
      void priceEl.offsetWidth;
      priceEl.classList.add(to >= from ? 'flash-up' : 'flash-down');
    }, STEP);
  }

  // 캘린더: 가능한 날을 골라 초대 보내기
  const free = [...hero.querySelectorAll('.hx__cal i.free')];
  const invite = hero.querySelector('.hx__invite');
  let fi = 0;
  if (free.length) {
    setInterval(() => {
      free.forEach((c) => c.classList.remove('pick'));
      free[fi].classList.add('pick');
      fi = (fi + 1) % free.length;
      setTimeout(() => {
        invite.classList.remove('is-pulse'); void invite.offsetWidth; invite.classList.add('is-pulse');
      }, 700);
    }, 2200);
  }

  // 빌드 칩: 빌드 중 → 배포 완료
  const build = hero.querySelector('.hx__build');
  const buildText = hero.querySelector('.hx__build-text');
  if (build) {
    const cycle = () => {
      build.classList.remove('is-done'); buildText.textContent = 'push → APK 빌드 중';
      setTimeout(() => { build.classList.add('is-done'); buildText.textContent = 'APK 배포 완료 ✓'; }, 3200);
    };
    cycle();
    build.querySelector('i').addEventListener('animationiteration', cycle);
  }

  // 마우스 패럴랙스와 스포트라이트 (마우스가 있는 기기만)
  if (finePointer) {
    const layers = [...hero.querySelectorAll('.hx__layer')];
    layers.forEach((l) => l.style.setProperty('--d', l.dataset.depth));
    let raf = 0;
    hero.addEventListener('pointermove', (e) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = hero.getBoundingClientRect();
        const nx = (e.clientX - r.left) / r.width - 0.5;
        const ny = (e.clientY - r.top) / r.height - 0.5;
        hero.style.setProperty('--mx', `${(nx + 0.5) * 100}%`);
        hero.style.setProperty('--my', `${(ny + 0.5) * 100}%`);
        layers.forEach((l) => { l.style.setProperty('--px', nx * -36); l.style.setProperty('--py', ny * -28); });
      });
    });
    hero.addEventListener('pointerleave', () => {
      layers.forEach((l) => { l.style.setProperty('--px', 0); l.style.setProperty('--py', 0); });
    });

    // 버튼이 커서를 살짝 따라옴
    hero.querySelectorAll('.btn--magnet').forEach((b) => {
      b.addEventListener('pointermove', (e) => {
        const r = b.getBoundingClientRect();
        b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.25}px, ${(e.clientY - r.top - r.height / 2) * 0.35}px)`;
      });
      b.addEventListener('pointerleave', () => { b.style.transform = ''; });
    });

    // 프로젝트 카드 기울기
    document.querySelectorAll('.projects .card').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        card.classList.add('is-tilting');
        card.style.setProperty('--ry', `${(x - 0.5) * 6}deg`);
        card.style.setProperty('--rx', `${(0.5 - y) * 6}deg`);
        card.style.setProperty('--gx', `${x * 100}%`);
        card.style.setProperty('--gy', `${y * 100}%`);
      });
      card.addEventListener('pointerleave', () => card.classList.remove('is-tilting'));
    });
  }
}

// 시연 영상 팝업
const dialog = document.getElementById('videoDialog');
if (dialog && typeof dialog.showModal === 'function') {
  const video = dialog.querySelector('video');
  const title = dialog.querySelector('h2');
  const fallback = dialog.querySelector('.video-dialog__fallback');
  const close = () => dialog.close();

  document.querySelectorAll('[data-video]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      fallback.hidden = true;
      fallback.querySelector('a').href = el.dataset.video;
      title.textContent = el.dataset.title || '시연 영상';
      video.src = el.dataset.video;
      dialog.showModal();
      video.play().catch(() => {});
    });
  });
  video.addEventListener('error', () => { fallback.hidden = false; });
  dialog.querySelector('[data-close]').addEventListener('click', close);
  dialog.addEventListener('click', (e) => { if (e.target === dialog) close(); });
  dialog.addEventListener('close', () => { video.pause(); video.removeAttribute('src'); video.load(); });
}

// 현재 섹션에 맞춰 메뉴 강조
const links = document.querySelectorAll('.nav__links a[href^="#"]');
if (links.length) {
  const navObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      links.forEach((a) => {
        const on = a.getAttribute('href') === '#' + entry.target.id;
        a.classList.toggle('is-active', on);
        if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
      });
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  document.querySelectorAll('section[id]').forEach((s) => navObserver.observe(s));
}
