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
