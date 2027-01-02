/**
 * Shared chrome + Optional Candlelight Account Auth Modal for Candlelight AI.
 * Usage: HubShell.mount({ section: 'company'|'portal', page: 'home'|... })
 */
(function (global) {
  'use strict';

  const AUTH_STORAGE_KEY = 'candlelight-account-v1';
  const AUTH_ENDPOINT = (function () {
    try {
      const p = new URLSearchParams(global.location?.search || '');
      return (p.get('bench') || 'https://bench.candlelightai.com').replace(/\/+$/, '');
    } catch (_) {
      return 'https://bench.candlelightai.com';
    }
  })();

  let claimGuestProvider = null;

  function loadStoredAuth() {
    try {
      const raw = global.localStorage?.getItem(AUTH_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && parsed.token && parsed.user) return parsed;
    } catch (_) {}
    return null;
  }

  function saveStoredAuth(data) {
    try {
      if (data) global.localStorage?.setItem(AUTH_STORAGE_KEY, JSON.stringify(data));
      else global.localStorage?.removeItem(AUTH_STORAGE_KEY);
    } catch (_) {}
  }

  function emitAuthChanged(detail) {
    updateNavAuthButton();
    try {
      global.dispatchEvent(new CustomEvent('candlelight-auth-changed', { detail: detail || loadStoredAuth() }));
    } catch (_) {}
  }

  async function authFetch(reqPath, opts) {
    const o = Object.assign({}, opts || {});
    const headers = Object.assign({ 'Content-Type': 'application/json' }, o.headers || {});
    const cur = loadStoredAuth();
    if (cur && cur.token) {
      headers.Authorization = 'Bearer ' + cur.token;
    }
    o.headers = headers;
    const r = await fetch(AUTH_ENDPOINT + reqPath, o);
    let json = null;
    try { json = await r.json(); } catch (_) {}
    if (r.status === 401 && cur && reqPath !== '/auth/login') {
      saveStoredAuth(null);
      emitAuthChanged(null);
    }
    return { ok: r.ok, status: r.status, json };
  }

  function depthPrefix() {
    const path = (global.location?.pathname || '').replace(/\\/g, '/');
    if (path.includes('/company/')) return '../';
    if (path.includes('/resonance/')) return '../';
    return '';
  }

  function companyLinks(p) {
    const base = p + 'company/';
    return [
      { href: p + 'index.html', label: 'Home', id: 'home' },
      { href: base + 'models.html', label: 'Flare Models', id: 'models' },
      { href: base + 'bridge.html', label: 'Bridge', id: 'bridge' },
      { href: base + 'luciddream.html', label: 'Lucid Dream', id: 'luciddream' },
      { href: base + 'security.html', label: 'Security & Sentinel', id: 'security' },
      { href: base + 'here.html', label: 'H.E.R.E.', id: 'here' },
      { href: base + 'care.html', label: 'Congruence', id: 'care' },
      { href: base + 'seeds.html', label: 'Seeds', id: 'seeds' },
      { href: base + 'engines.html', label: 'Engines', id: 'engines' },
      { href: base + 'vault.html', label: 'Vault Benchmark', id: 'vault' },
      { href: base + 'demo.html', label: 'Live Demo', id: 'demo' },
    ];
  }

  function navHTML(opts) {
    const p = depthPrefix();
    const page = opts.page || '';
    const section = opts.section || 'company';
    const links =
      section === 'company'
        ? companyLinks(p)
        : [
            { href: p + 'index.html', label: 'Home', id: 'home' },
            { href: p + 'company/models.html', label: 'Flare Models', id: 'models' },
            { href: p + 'company/security.html', label: 'Security', id: 'security' },
          ];

    const linkHtml = links
      .map((l) => {
        const active = l.id === page ? ' active' : '';
        return `<a class="${active}" href="${l.href}">${l.label}</a>`;
      })
      .join('');

    const cur = loadStoredAuth();
    const authLabel = cur && cur.user ? `🕯️ @${cur.user.handle}` : 'Sign In';

    const cta = `<a class="btn btn-primary btn-sm" href="${p}company/demo.html">Try Flare Llama</a>
           <button type="button" class="btn btn-ghost btn-sm" id="hub-auth-btn">${authLabel}</button>
           <a class="btn btn-ghost btn-sm" href="${p}company/contact.html">Contact</a>`;

    return `
      <div class="glow-strip"></div>
      <nav class="hub-nav" id="hub-nav">
        <div class="inner">
          <a class="hub-brand" href="${p}index.html">
            <img class="mark" src="${p}assets/logo-shield.jpg" alt="" aria-hidden="true">
            <span>Candlelight</span>
          </a>
          <button type="button" class="nav-burger" id="nav-burger" aria-label="Menu">☰</button>
          <div class="hub-links" id="hub-links">${linkHtml}</div>
          <div class="hub-actions">${cta}</div>
        </div>
      </nav>`;
  }

  function updateNavAuthButton() {
    const btn = document.getElementById('hub-auth-btn');
    if (!btn) return;
    const cur = loadStoredAuth();
    if (cur && cur.user) {
      btn.textContent = '🕯️ @' + cur.user.handle;
      btn.style.borderColor = 'rgba(61,219,168,.45)';
      btn.style.color = '#3ddba8';
    } else {
      btn.textContent = 'Sign In';
      btn.style.borderColor = '';
      btn.style.color = '';
    }
  }

  function ensureAuthModalMounted() {
    if (document.getElementById('cl-auth-backdrop')) return;
    const style = document.createElement('style');
    style.textContent = `
      .cl-auth-backdrop{position:fixed;inset:0;z-index:500;background:rgba(4,7,14,.78);backdrop-filter:blur(8px);display:none;align-items:center;justify-content:center;padding:18px}
      .cl-auth-backdrop.open{display:flex}
      .cl-auth-modal{width:100%;max-width:440px;background:var(--bg1,#090d18);border:1px solid var(--border-bright,#2a3f6a);border-radius:16px;padding:20px 22px;box-shadow:0 24px 70px rgba(0,0,0,.65);color:var(--txt,#e8edf8)}
      .cl-auth-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:10px}
      .cl-auth-tabs{display:flex;gap:8px;margin:12px 0 14px}
      .cl-auth-tab{flex:1;padding:8px 10px;border-radius:9px;border:1px solid var(--border,#1e2d4a);background:var(--bg2,#0d1322);color:var(--txt2,#a8b8d4);font-weight:600;cursor:pointer;font-size:.88rem}
      .cl-auth-tab.on{border-color:var(--violet,#b89dff);background:var(--violet-dim,rgba(184,157,255,.12));color:var(--txt,#e8edf8)}
      .cl-auth-field{display:flex;flex-direction:column;gap:4px;margin-bottom:11px}
      .cl-auth-field label{font-size:.78rem;color:var(--txt2,#a8b8d4);font-family:var(--mono,monospace)}
      .cl-auth-field input{padding:9px 11px;border-radius:9px;border:1px solid var(--border,#1e2d4a);background:var(--bg0,#05080f);color:var(--txt,#e8edf8);font-size:.92rem}
      .cl-auth-err{font-size:.82rem;color:#fb7185;min-height:18px;margin-bottom:8px}
      .cl-auth-note{font-size:.78rem;color:var(--txt3,#6a7a96);margin-top:12px;line-height:1.45}
      .cl-close-x{background:transparent;border:none;color:var(--txt2,#a8b8d4);font-size:1.25rem;cursor:pointer;padding:2px 6px}
    `;
    document.head.appendChild(style);

    const wrap = document.createElement('div');
    wrap.id = 'cl-auth-backdrop';
    wrap.className = 'cl-auth-backdrop';
    wrap.innerHTML = `
      <div class="cl-auth-modal" role="dialog" aria-modal="true" aria-labelledby="cl-auth-title">
        <div class="cl-auth-head">
          <h3 id="cl-auth-title" style="margin:0;font-size:1.18rem">🕯️ Candlelight Account</h3>
          <button type="button" class="cl-close-x" id="cl-auth-close" aria-label="Close">✕</button>
        </div>
        <div id="cl-auth-signedout-view">
          <p style="font-size:.86rem;margin:0;color:var(--txt2)">Save your F.L.A.R.E. conversations, pinned Session Field specs, and portable seeds across visits — or close this anytime to keep using Guest mode without an account.</p>
          <div class="cl-auth-tabs">
            <button type="button" class="cl-auth-tab on" id="cl-tab-login">Sign In</button>
            <button type="button" class="cl-auth-tab" id="cl-tab-register">Create Free Account</button>
          </div>
          <form id="cl-auth-form">
            <div class="cl-auth-field" id="cl-field-login">
              <label for="cl-inp-login">Handle or Email</label>
              <input id="cl-inp-login" type="text" autocomplete="username" placeholder="alex_chen or you@company.com">
            </div>
            <div class="cl-auth-field" id="cl-field-handle" style="display:none">
              <label for="cl-inp-handle">Choose a Handle</label>
              <input id="cl-inp-handle" type="text" autocomplete="username" placeholder="e.g. alex_chen">
            </div>
            <div class="cl-auth-field" id="cl-field-email" style="display:none">
              <label for="cl-inp-email">Work or Personal Email</label>
              <input id="cl-inp-email" type="email" autocomplete="email" placeholder="you@company.com">
            </div>
            <div class="cl-auth-field">
              <label for="cl-inp-pass">Password (8+ characters)</label>
              <input id="cl-inp-pass" type="password" autocomplete="current-password" placeholder="••••••••">
            </div>
            <div class="cl-auth-err" id="cl-auth-err"></div>
            <button type="submit" class="btn btn-primary" style="width:100%" id="cl-auth-submit">Sign In</button>
          </form>
          <div class="cl-auth-note">On-premise sovereignty: credentials are hashed with <code>scrypt</code> directly on Candlelight's dedicated Strix Halo hardware node — zero third-party auth brokers or ad trackers.</div>
        </div>

        <div id="cl-auth-signedin-view" style="display:none">
          <p style="margin:0 0 10px;font-size:.92rem">Signed in as <strong id="cl-acct-handle" style="color:var(--green)"></strong> (<span id="cl-acct-email"></span>)</p>
          <p id="cl-acct-stats" style="font-family:var(--mono);font-size:.8rem;color:var(--txt2);margin-bottom:8px"></p>
          <p id="cl-acct-seed-stats" style="font-family:var(--mono);font-size:.8rem;color:var(--violet);margin-bottom:16px"></p>
          <div style="display:flex;gap:10px;flex-wrap:wrap">
            <a class="btn btn-primary btn-sm" id="cl-acct-go-demo" href="${depthPrefix()}company/demo.html">Open Saved Chats</a>
            <a class="btn btn-ghost btn-sm" id="cl-acct-go-seeds" href="${depthPrefix()}company/seeds.html#seed-me">🌱 My Seeds &amp; Seed Me</a>
            <button type="button" class="btn btn-ghost btn-sm" id="cl-acct-logout">Sign Out</button>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(wrap);

    let mode = 'login';
    const tabLogin = document.getElementById('cl-tab-login');
    const tabReg = document.getElementById('cl-tab-register');
    const fLogin = document.getElementById('cl-field-login');
    const fHandle = document.getElementById('cl-field-handle');
    const fEmail = document.getElementById('cl-field-email');
    const submitBtn = document.getElementById('cl-auth-submit');
    const errEl = document.getElementById('cl-auth-err');

    function setTab(nextMode) {
      mode = nextMode;
      errEl.textContent = '';
      tabLogin.className = 'cl-auth-tab' + (mode === 'login' ? ' on' : '');
      tabReg.className = 'cl-auth-tab' + (mode === 'register' ? ' on' : '');
      fLogin.style.display = mode === 'login' ? '' : 'none';
      fHandle.style.display = mode === 'register' ? '' : 'none';
      fEmail.style.display = mode === 'register' ? '' : 'none';
      submitBtn.textContent = mode === 'login' ? 'Sign In' : 'Create Account & Save Chats';
    }

    tabLogin.addEventListener('click', () => setTab('login'));
    tabReg.addEventListener('click', () => setTab('register'));
    document.getElementById('cl-auth-close').addEventListener('click', () => wrap.classList.remove('open'));
    wrap.addEventListener('click', (ev) => { if (ev.target === wrap) wrap.classList.remove('open'); });

    document.getElementById('cl-auth-form').addEventListener('submit', async (ev) => {
      ev.preventDefault();
      errEl.textContent = '';
      submitBtn.disabled = true;
      const password = document.getElementById('cl-inp-pass').value;
      const claimGuestThread = typeof claimGuestProvider === 'function' ? claimGuestProvider() : null;

      try {
        const path = mode === 'login' ? '/auth/login' : '/auth/register';
        const payload = mode === 'login'
          ? { login: document.getElementById('cl-inp-login').value.trim(), password, claimGuestThread }
          : {
              handle: document.getElementById('cl-inp-handle').value.trim(),
              email: document.getElementById('cl-inp-email').value.trim(),
              password,
              claimGuestThread,
            };
        const r = await authFetch(path, { method: 'POST', body: JSON.stringify(payload) });
        if (!r.ok || !r.json || !r.json.ok) {
          errEl.textContent = (r.json && r.json.error) || 'Could not reach account server (make sure the live tunnel is online).';
          submitBtn.disabled = false;
          return;
        }
        const authState = {
          token: r.json.token,
          user: r.json.user,
          threads: r.json.threads || [],
          activeThread: r.json.activeThread || null,
          seedVault: r.json.seedVault || null,
        };
        saveStoredAuth({ token: authState.token, user: authState.user });
        document.getElementById('cl-inp-pass').value = '';
        wrap.classList.remove('open');
        emitAuthChanged(authState);
      } catch (_) {
        errEl.textContent = 'Live bench tunnel is currently offline — try again when the bench lights up.';
      }
      submitBtn.disabled = false;
    });

    document.getElementById('cl-acct-logout').addEventListener('click', async () => {
      await logout();
      wrap.classList.remove('open');
    });

    wrap._setTab = setTab;
  }

  async function openAuthModal(preferredTab) {
    ensureAuthModalMounted();
    const wrap = document.getElementById('cl-auth-backdrop');
    const signedOutView = document.getElementById('cl-auth-signedout-view');
    const signedInView = document.getElementById('cl-auth-signedin-view');
    const cur = loadStoredAuth();

    if (cur && cur.user && preferredTab !== 'login' && preferredTab !== 'register') {
      signedOutView.style.display = 'none';
      signedInView.style.display = '';
      document.getElementById('cl-acct-handle').textContent = '@' + cur.user.handle;
      document.getElementById('cl-acct-email').textContent = cur.user.email || '';
      document.getElementById('cl-acct-stats').textContent = 'Checking saved chats on Strix Halo…';
      wrap.classList.add('open');
      try {
        const me = await authFetch('/auth/me', { method: 'GET' });
        if (me.ok && me.json && me.json.ok) {
          const cnt = (me.json.threads || []).length;
          document.getElementById('cl-acct-stats').textContent = cnt + (cnt === 1 ? ' saved chat thread' : ' saved chat threads') + ' in your Candlelight Vault.';
          const sv = me.json.seedVault;
          const seedEl = document.getElementById('cl-acct-seed-stats');
          if (seedEl) {
            if (sv && sv.personalSeed) {
              const gp = sv.personalSeed.gaussianPad || {};
              seedEl.textContent = 'My Personal Seed: ' + (sv.personalSeed.glyph || '🕯️') + ' ' + sv.personalSeed.name + ' (Cohesion ' + (gp.cohesion || 80) + '%)';
            } else {
              seedEl.textContent = 'My Seeds: 1 free Personal Seed slot ready in Seed Me!';
            }
          }
        } else {
          signedInView.style.display = 'none';
          signedOutView.style.display = '';
        }
      } catch (_) {
        document.getElementById('cl-acct-stats').textContent = 'Account stored locally (live tunnel currently offline).';
      }
      return;
    }

    signedInView.style.display = 'none';
    signedOutView.style.display = '';
    if (wrap._setTab) wrap._setTab(preferredTab === 'register' ? 'register' : 'login');
    wrap.classList.add('open');
  }

  async function logout() {
    const cur = loadStoredAuth();
    if (cur && cur.token) {
      try { await authFetch('/auth/logout', { method: 'POST', body: '{}' }); } catch (_) {}
    }
    saveStoredAuth(null);
    emitAuthChanged(null);
  }

  function footerHTML() {
    const p = depthPrefix();
    return `
      <footer class="hub-footer">
        <div class="inner">
          <div>
            <h4>Candlelight AI</h4>
            <p class="note">Sovereign, local-first AI infrastructure — models, multi-stream orchestration, and self-hardening security engineered to run on your hardware and answer to your organization.</p>
            <p class="note">Public documentation outlines capabilities and measured benchmarks; core cryptographic and cognitive mechanisms remain proprietary.</p>
            <p class="note">Inquiries: <a href="mailto:candlelightai1@gmail.com" style="display:inline;padding:0;color:var(--txt)">candlelightai1@gmail.com</a></p>
          </div>
          <div>
            <h4>Platform</h4>
            <a href="${p}company/models.html">Flare Models</a>
            <a href="${p}company/custom-training.html">Custom Training</a>
            <a href="${p}company/bridge.html">Bridge Orchestration</a>
            <a href="${p}company/luciddream.html">Lucid Dream</a>
            <a href="${p}company/security.html">Sentinel &amp; Security</a>
          </div>
          <div>
            <h4>Architecture</h4>
            <a href="${p}company/here.html">H.E.R.E. Encryption</a>
            <a href="${p}company/care.html">Congruence / C.A.R.E.</a>
            <a href="${p}company/seeds.html">Cognitive Seeds</a>
            <a href="${p}company/engines.html">Modular Engines</a>
            <a href="${p}company/applications.html">Enterprise Applications</a>
          </div>
          <div>
            <h4>Evaluate &amp; Connect</h4>
            <a href="${p}company/demo.html">Live F.L.A.R.E. Demo</a>
            <a href="${p}company/vault.html">3D Vault Benchmark</a>
            <a href="${p}company/seeds.html#catalog">Seed &amp; Realm Catalog</a>
            <a href="${p}company/about.html">About Candlelight</a>
            <a href="${p}company/contact.html">Contact &amp; Licensing</a>
          </div>
        </div>
        <div class="hub-footer-bottom">
          <span>© ${new Date().getFullYear()} Candlelight AI. All rights reserved.</span>
          <span>Informational product overview. Capabilities reflect live engineering benchmarks and active enterprise release tracks, not medical, legal, or unconditional warranty claims.</span>
        </div>
      </footer>`;
  }

  function sideNavHTML(active) {
    const p = depthPrefix();
    const items = [
      ['home', 'Overview', '../index.html'],
      ['models', 'Flare Models', 'models.html'],
      ['custom-training', 'Custom Training', 'custom-training.html'],
      ['bridge', 'Bridge Hub', 'bridge.html'],
      ['luciddream', 'Lucid Dream', 'luciddream.html'],
      ['security', 'Security & Sentinel', 'security.html'],
      ['here', 'H.E.R.E. Encryption', 'here.html'],
      ['care', 'Congruence / C.A.R.E.', 'care.html'],
      ['seeds', 'Seeds & Seed Me', 'seeds.html'],
      ['engines', 'Modular Engines', 'engines.html'],
      ['applications', 'Applications', 'applications.html'],
      ['vault', '3D Vault Benchmark', 'vault.html'],
      ['demo', 'Live F.L.A.R.E. Demo', 'demo.html'],
      ['about', 'About', 'about.html'],
      ['contact', 'Contact', 'contact.html'],
    ];
    return `<aside class="side-nav" aria-label="Site sections">
      <div class="sn-label">Candlelight AI</div>
      ${items
        .map(([id, label, file]) => {
          const cls = id === active ? 'active' : '';
          const href = file.startsWith('../') ? p.replace(/\/$/, '') + '/' + file.replace('../', '') : `${p}company/${file}`;
          return `<a class="${cls}" href="${href}">${label}</a>`;
        })
        .join('')}
    </aside>`;
  }

  function mount(opts) {
    opts = opts || {};
    const p = depthPrefix();
    if (document.head && !document.head.querySelector('link[rel="icon"]')) {
      const fav = document.createElement('link');
      fav.rel = 'icon';
      fav.href = p + 'assets/logo-shield.jpg';
      document.head.appendChild(fav);
    }
    const navMount = document.getElementById('hub-nav-mount');
    const footMount = document.getElementById('hub-footer-mount');
    const sideMount = document.getElementById('hub-side-mount');
    if (navMount) navMount.outerHTML = navHTML(opts);
    if (footMount) footMount.outerHTML = footerHTML();
    if (sideMount && opts.section === 'company') sideMount.outerHTML = sideNavHTML(opts.page || 'home');

    const burger = document.getElementById('nav-burger');
    const nav = document.getElementById('hub-nav');
    if (burger && nav) {
      burger.addEventListener('click', () => nav.classList.toggle('open'));
    }
    const authBtn = document.getElementById('hub-auth-btn');
    if (authBtn) {
      authBtn.addEventListener('click', () => openAuthModal());
    }
    updateNavAuthButton();
  }

  global.HubShell = { mount, depthPrefix };
  global.CandlelightAuth = {
    endpoint: AUTH_ENDPOINT,
    getAuth: loadStoredAuth,
    openModal: openAuthModal,
    logout,
    authFetch,
    setClaimGuestProvider(fn) { claimGuestProvider = fn; },
  };
})(typeof window !== 'undefined' ? window : globalThis);
