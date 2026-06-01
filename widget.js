(function () {
  'use strict';

  const GALLERY_ID = 'app-gallery-widget';
  const APPS_JSON = '/app-gallery/apps.json';

  if (document.getElementById(GALLERY_ID)) return;

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ── Shadow host ──────────────────────────────────────────────────────────────

  const host = document.createElement('div');
  host.id = GALLERY_ID;
  Object.assign(host.style, { position: 'fixed', inset: '0', zIndex: '2147483647', pointerEvents: 'none' });
  document.body.appendChild(host);

  const shadow = host.attachShadow({ mode: 'open' });

  // ── Styles ───────────────────────────────────────────────────────────────────

  const style = document.createElement('style');
  style.textContent = `
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

    :host { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; }

    /* Floating button */
    #fab {
      position: fixed;
      bottom: max(24px, env(safe-area-inset-bottom, 24px));
      right: max(24px, env(safe-area-inset-right, 24px));
      width: 48px;
      height: 48px;
      border-radius: 50%;
      background: rgba(255,255,255,0.92);
      backdrop-filter: blur(12px);
      -webkit-backdrop-filter: blur(12px);
      border: 1px solid rgba(0,0,0,0.10);
      box-shadow: 0 2px 12px rgba(0,0,0,0.14), 0 1px 4px rgba(0,0,0,0.08);
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      pointer-events: all;
      transition: transform 0.22s cubic-bezier(.34,1.56,.64,1), box-shadow 0.22s ease;
      animation: fab-idle 3s ease-in-out infinite;
      color: #1a1a2e;
      outline: none;
    }
    #fab:hover, #fab:focus-visible {
      transform: translateY(-3px) scale(1.07);
      box-shadow: 0 6px 24px rgba(0,0,0,0.18), 0 2px 8px rgba(0,0,0,0.10);
      animation: none;
    }
    #fab:focus-visible { outline: 2px solid #4f6ef7; outline-offset: 3px; }
    @keyframes fab-idle {
      0%, 100% { transform: translateY(0); }
      50% { transform: translateY(-2px); }
    }
    @media (prefers-reduced-motion: reduce) {
      #fab { animation: none; }
      #fab:hover { transform: none; }
    }

    /* Backdrop */
    #backdrop {
      display: none;
      position: fixed;
      inset: 0;
      background: rgba(0,0,0,0.35);
      backdrop-filter: blur(6px);
      -webkit-backdrop-filter: blur(6px);
      pointer-events: all;
      opacity: 0;
      transition: opacity 0.22s ease;
    }
    #backdrop.open { display: block; }
    #backdrop.visible { opacity: 1; }

    /* Modal — desktop */
    #modal {
      position: fixed;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -46%) scale(0.97);
      width: min(92vw, 780px);
      max-height: min(88vh, 700px);
      background: #fff;
      border-radius: 18px;
      box-shadow: 0 24px 64px rgba(0,0,0,0.18), 0 4px 16px rgba(0,0,0,0.08);
      display: none;
      flex-direction: column;
      pointer-events: all;
      opacity: 0;
      transition: transform 0.26s cubic-bezier(.34,1.3,.64,1), opacity 0.22s ease;
      overflow: hidden;
    }
    #modal.open { display: flex; }
    #modal.visible {
      transform: translate(-50%, -50%) scale(1);
      opacity: 1;
    }

    /* Bottom sheet on mobile */
    @media (max-width: 600px) {
      #modal {
        top: auto;
        bottom: 0;
        left: 0;
        right: 0;
        width: 100%;
        max-height: 90vh;
        border-radius: 20px 20px 0 0;
        transform: translateY(12px);
      }
      #modal.visible { transform: translateY(0); }
    }
    @media (prefers-reduced-motion: reduce) {
      #modal { transition: opacity 0.15s ease; transform: translate(-50%, -50%) scale(1); }
      #modal.visible { transform: translate(-50%, -50%) scale(1); }
      @media (max-width: 600px) {
        #modal { transform: none; }
        #modal.visible { transform: none; }
      }
    }

    /* Modal header */
    #modal-header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      padding: 24px 28px 16px;
      border-bottom: 1px solid rgba(0,0,0,0.07);
      flex-shrink: 0;
    }
    #modal-title { font-size: 15px; font-weight: 600; color: #111; line-height: 1.3; }
    #modal-subtitle { font-size: 12px; color: #888; margin-top: 3px; }
    #close-btn {
      width: 32px;
      height: 32px;
      border: none;
      background: rgba(0,0,0,0.06);
      border-radius: 50%;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      color: #555;
      flex-shrink: 0;
      margin-left: 16px;
      transition: background 0.15s;
      outline: none;
    }
    #close-btn:hover { background: rgba(0,0,0,0.12); }
    #close-btn:focus-visible { outline: 2px solid #4f6ef7; outline-offset: 2px; }

    /* Grid */
    #grid {
      overflow-y: auto;
      padding: 20px 28px 28px;
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 16px;
    }
    @media (max-width: 780px) { #grid { grid-template-columns: repeat(2, 1fr); } }
    @media (max-width: 440px) { #grid { grid-template-columns: 1fr; padding: 16px 20px 24px; } }

    /* Card */
    .card {
      border-radius: 12px;
      overflow: hidden;
      border: 1px solid rgba(0,0,0,0.08);
      background: #fafafa;
      text-decoration: none;
      color: inherit;
      display: flex;
      flex-direction: column;
      transition: transform 0.2s cubic-bezier(.34,1.3,.64,1), box-shadow 0.2s ease;
      cursor: pointer;
      outline: none;
    }
    .card:hover, .card:focus-visible {
      transform: translateY(-4px);
      box-shadow: 0 8px 28px rgba(0,0,0,0.12);
    }
    .card:focus-visible { outline: 2px solid #4f6ef7; }
    @media (prefers-reduced-motion: reduce) {
      .card { transition: box-shadow 0.15s; }
      .card:hover { transform: none; }
    }

    /* Current app card */
    .card.current {
      opacity: 0.45;
      pointer-events: none;
      cursor: default;
    }

    /* Locked card */
    .card.locked {
      opacity: 0.5;
      pointer-events: none;
      cursor: default;
      filter: brightness(0.7) saturate(0.4);
    }

    /* Preview area */
    .preview-wrap {
      width: 100%;
      aspect-ratio: 16 / 10;
      background: #e8e8e8;
      position: relative;
      overflow: hidden;
    }
    .preview-wrap video,
    .preview-wrap img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }

    /* Locked overlay */
    .lock-overlay {
      position: absolute;
      inset: 0;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 6px;
      background: rgba(0,0,0,0.45);
      color: #fff;
    }
    .lock-overlay svg { width: 24px; height: 24px; opacity: 0.9; }
    .lock-label { font-size: 11px; font-weight: 500; letter-spacing: 0.03em; opacity: 0.85; }

    /* Card body */
    .card-body { padding: 10px 12px 12px; flex: 1; }
    .card-name { font-size: 13px; font-weight: 600; color: #111; }
    .card-desc { font-size: 11px; color: #666; margin-top: 3px; line-height: 1.45; }

    /* Loading / error state */
    #grid-message {
      grid-column: 1 / -1;
      text-align: center;
      padding: 40px 0;
      font-size: 13px;
      color: #999;
    }
  `;
  shadow.appendChild(style);

  // ── Floating button ───────────────────────────────────────────────────────────

  const fab = document.createElement('button');
  fab.id = 'fab';
  fab.setAttribute('aria-label', '앱 갤러리 열기');
  fab.setAttribute('aria-haspopup', 'dialog');
  fab.innerHTML = `<svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
    <rect x="2" y="2" width="6" height="6" rx="1.5" fill="currentColor"/>
    <rect x="12" y="2" width="6" height="6" rx="1.5" fill="currentColor"/>
    <rect x="2" y="12" width="6" height="6" rx="1.5" fill="currentColor"/>
    <rect x="12" y="12" width="6" height="6" rx="1.5" fill="currentColor"/>
  </svg>`;
  shadow.appendChild(fab);

  // ── Backdrop ──────────────────────────────────────────────────────────────────

  const backdrop = document.createElement('div');
  backdrop.id = 'backdrop';
  backdrop.setAttribute('aria-hidden', 'true');
  shadow.appendChild(backdrop);

  // ── Modal ─────────────────────────────────────────────────────────────────────

  const modal = document.createElement('div');
  modal.id = 'modal';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-labelledby', 'modal-title-text');
  modal.innerHTML = `
    <div id="modal-header">
      <div>
        <div id="modal-title"><span id="modal-title-text">다른 앱 둘러보기</span></div>
        <div id="modal-subtitle">직접 만든 웹 앱 모음</div>
      </div>
      <button id="close-btn" aria-label="갤러리 닫기">
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
          <path d="M1 1l12 12M13 1L1 13" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
        </svg>
      </button>
    </div>
    <div id="grid" role="list">
      <div id="grid-message">불러오는 중…</div>
    </div>
  `;
  shadow.appendChild(modal);

  const grid = shadow.getElementById('grid');
  const closeBtn = shadow.getElementById('close-btn');

  // ── Open / close ──────────────────────────────────────────────────────────────

  let isOpen = false;
  let loaded = false;
  let previousFocus = null;

  function openGallery() {
    if (isOpen) return;
    isOpen = true;
    previousFocus = document.activeElement;

    backdrop.classList.add('open');
    modal.classList.add('open');

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        backdrop.classList.add('visible');
        modal.classList.add('visible');
      });
    });

    fab.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';

    if (!loaded) { loadApps(); loaded = true; }

    setTimeout(() => { trapFocus(); closeBtn.focus(); }, 50);
  }

  function closeGallery() {
    if (!isOpen) return;
    isOpen = false;

    backdrop.classList.remove('visible');
    modal.classList.remove('visible');

    setTimeout(() => {
      backdrop.classList.remove('open');
      modal.classList.remove('open');
    }, 260);

    fab.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
    if (previousFocus) previousFocus.focus();
  }

  // ── Focus trap ────────────────────────────────────────────────────────────────

  function trapFocus() {
    const focusable = [...modal.querySelectorAll(
      'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )];
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    modal.addEventListener('keydown', function onKey(e) {
      if (!isOpen) { modal.removeEventListener('keydown', onKey); return; }
      if (e.key !== 'Tab') return;
      if (e.shiftKey) {
        if (shadow.activeElement === first) { e.preventDefault(); last.focus(); }
      } else {
        if (shadow.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  }

  // ── Load apps ─────────────────────────────────────────────────────────────────

  function currentAppId(apps) {
    const href = location.href;
    for (const app of apps) {
      if (app.url && href.startsWith(app.url)) return app.id;
    }
    return null;
  }

  async function loadApps() {
    grid.innerHTML = '<div id="grid-message">불러오는 중…</div>';
    let apps;
    try {
      const res = await fetch(APPS_JSON, { cache: 'no-cache' });
      if (!res.ok) throw new Error(res.status);
      apps = await res.json();
    } catch {
      grid.innerHTML = '<div id="grid-message">앱 목록을 불러오지 못했습니다.</div>';
      return;
    }

    const currentId = currentAppId(apps);
    grid.innerHTML = '';

    apps.forEach(app => {
      const locked = app.status === 'locked';
      const isCurrent = app.id === currentId;

      const card = document.createElement(locked || isCurrent ? 'div' : 'a');
      card.className = 'card' + (locked ? ' locked' : '') + (isCurrent ? ' current' : '');
      card.setAttribute('role', 'listitem');

      if (!locked && !isCurrent) {
        card.href = app.url;
        card.target = '_blank';
        card.rel = 'noopener noreferrer';
        card.setAttribute('aria-label', `${app.name}: ${app.description}`);
      } else {
        card.setAttribute('aria-label', locked ? `${app.name} (비공개)` : `${app.name} (현재 앱)`);
      }

      const previewHTML = buildPreview(app, locked);
      card.innerHTML = `
        ${previewHTML}
        <div class="card-body">
          <div class="card-name">${escapeHtml(app.name)}</div>
          <div class="card-desc">${escapeHtml(locked ? '비공개' : app.description)}</div>
        </div>
      `;

      if (!locked && !isCurrent) {
        card.tabIndex = 0;
      }

      grid.appendChild(card);
    });
  }

  function buildPreview(app, locked) {
    if (locked || !app.preview) {
      return `
        <div class="preview-wrap">
          <div class="lock-overlay">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <rect x="3" y="11" width="18" height="11" rx="2"/>
              <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
            </svg>
            <span class="lock-label">비공개</span>
          </div>
        </div>`;
    }

    const { video, gif, poster } = app.preview;

    if (prefersReducedMotion) {
      return `<div class="preview-wrap"><img src="${escapeHtml(poster)}" alt="" loading="lazy" decoding="async"></div>`;
    }

    return `
      <div class="preview-wrap">
        <video
          autoplay muted loop playsinline
          poster="${escapeHtml(poster)}"
          data-src="${escapeHtml(video)}"
          data-gif="${escapeHtml(gif)}"
          aria-hidden="true"
        ></video>
      </div>`;
  }

  function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  // Lazy-load videos when modal opens (IntersectionObserver or fallback)
  function lazyLoadVideos() {
    const videos = [...grid.querySelectorAll('video[data-src]')];
    if (!videos.length) return;

    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (!entry.isIntersecting) return;
          activateVideo(entry.target);
          io.unobserve(entry.target);
        });
      }, { root: grid, rootMargin: '80px' });
      videos.forEach(v => io.observe(v));
    } else {
      videos.forEach(activateVideo);
    }
  }

  function activateVideo(video) {
    const src = video.dataset.src;
    if (!src) return;
    video.src = src;
    video.load();
    video.addEventListener('error', () => {
      const gif = video.dataset.gif;
      if (!gif) return;
      const img = document.createElement('img');
      img.src = gif;
      img.alt = '';
      img.style.cssText = 'width:100%;height:100%;object-fit:cover;display:block;';
      video.replaceWith(img);
    }, { once: true });
  }

  // ── Event listeners ───────────────────────────────────────────────────────────

  fab.addEventListener('click', () => { isOpen ? closeGallery() : openGallery(); });
  closeBtn.addEventListener('click', closeGallery);
  backdrop.addEventListener('click', closeGallery);

  document.addEventListener('keydown', e => { if (e.key === 'Escape' && isOpen) closeGallery(); });

  modal.addEventListener('transitionend', () => {
    if (isOpen) lazyLoadVideos();
  });

})();
