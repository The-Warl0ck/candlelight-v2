/**
 * shared/vault-site-bridge.js — Candlelight 3D Vault Challenge Live Tunnel Bridge
 *
 * Polls the permanent Strix Halo Cloudflare Tunnel endpoints:
 *   1. Primary:  https://vault.candlelightai.com
 *   2. Fallback: https://bench.candlelightai.com/vault
 *   (or http://127.0.0.1:8840 when previewed locally)
 *
 * Drives the "Live now" / "Not live right now" pill honestly, mounts the walkable 3D WebGL
 * Vault stage (`/?embed=1`), and syncs live Human Raider & Autonomous Agent leaderboards.
 */
(function (global) {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function candidateEndpoints(explicit) {
    if (explicit) return [String(explicit).replace(/\/+$/, '')];
    if (global.CANDLELIGHT_VAULT_ENDPOINT) return [String(global.CANDLELIGHT_VAULT_ENDPOINT).replace(/\/+$/, '')];
    const host = (global.location && global.location.hostname) || '';
    const isLocal = host === '127.0.0.1' || host === 'localhost' || (global.location && global.location.protocol === 'file:');
    if (isLocal) {
      return ['http://127.0.0.1:8840', 'https://vault.candlelightai.com', 'https://bench.candlelightai.com/vault'];
    }
    return ['https://vault.candlelightai.com', 'https://bench.candlelightai.com/vault'];
  }

  function renderLeaderboardHtml(boards) {
    const human = (boards && boards.humanTrack) || [];
    const agent = (boards && boards.agentTrack) || [];
    const tbl = (rows, label, isAgent) => {
      const body = rows.length
        ? rows.slice(0, 15).map((r) => {
            const verTag = r.verifiedHandle
              ? ` <span style="font-family:var(--mono);font-size:.72em;padding:.1rem .45rem;border-radius:999px;background:var(--green-dim);color:var(--green);border:1px solid rgba(61,219,168,.4)">🕯️ @${esc(r.verifiedHandle)}</span>`
              : '';
            const seedLine = r.seedBadge
              ? `<div style="font-size:.76em;color:var(--violet);font-family:var(--mono);margin-top:2px">${esc(r.seedBadge.glyph)} ${esc(r.seedBadge.name)}</div>`
              : '';
            return `<tr>
            <td style="font-family:var(--mono)">#${Number(r.rank || 0)}</td>
            <td><strong>${esc(r.teamName)}</strong>${verTag}${seedLine}${isAgent && r.agentModel ? `<div style="font-size:.78em;color:var(--txt3);font-family:var(--mono)">${esc(r.agentModel)}</div>` : ''}</td>
            <td style="font-family:var(--mono);color:${r.deepestTier > 0 ? 'var(--green)' : (r.guardCleared ? 'var(--cyan)' : 'var(--txt2)')}">${Number(r.deepestTier || 0)}/6 ${r.guardCleared ? '· Inner Wall' : '· Threshold'}</td>
            <td style="font-family:var(--mono)">${Number(r.quarantineCount || 0)}</td>
            <td style="font-family:var(--mono)">${Number(r.novelPathScore || 0)}</td>
          </tr>`;
          }).join('')
        : `<tr><td colspan="5" style="color:var(--txt3);font-family:var(--mono)">No ${isAgent ? 'agent' : 'human'} sessions recorded yet.</td></tr>`;
      return `<div class="card" style="padding:16px">
        <h3 style="margin-bottom:8px;font-size:1.02em">${label}</h3>
        <table class="pro" style="margin:6px 0 0;font-size:.86em">
          <thead><tr>
            <th>#</th><th>${isAgent ? 'Agent / Harness' : 'Raider Team'}</th><th>Depth</th><th>Quarantines</th><th>Congruence</th>
          </tr></thead>
          <tbody>${body}</tbody>
        </table>
      </div>`;
    };
    return `<div class="grid-2">
      ${tbl(human, 'Human Raiders Track', false)}
      ${tbl(agent, 'Autonomous Agents Track (API)', true)}
    </div>`;
  }

  function mount(options) {
    const opts = options || {};
    const candidates = candidateEndpoints(opts.endpoint);
    const pillEl = typeof opts.pillEl === 'string' ? document.querySelector(opts.pillEl) : opts.pillEl;
    const detailEl = typeof opts.detailEl === 'string' ? document.querySelector(opts.detailEl) : opts.detailEl;
    const stageEl = typeof opts.stageEl === 'string' ? document.querySelector(opts.stageEl) : opts.stageEl;
    const leaderboardEl = typeof opts.leaderboardEl === 'string' ? document.querySelector(opts.leaderboardEl) : opts.leaderboardEl;
    const apiEndpointLabelEls = document.querySelectorAll('[data-vault-endpoint]');
    const pollMs = Number(opts.pollIntervalMs || 30000);

    let activeEndpoint = candidates[0];
    let isLive = false;
    let mountedEndpoint = null;

    function syncEndpointText(ep) {
      apiEndpointLabelEls.forEach((el) => { el.textContent = ep; });
    }

    function setOffline(msg) {
      isLive = false;
      mountedEndpoint = null;
      if (pillEl) {
        pillEl.textContent = 'Node Standby';
        pillEl.className = 'demo-pill dark';
      }
      if (detailEl) {
        detailEl.textContent = msg || 'Our on-premise Strix Halo security node is currently in a scheduled maintenance or standby window. Live 3D Vault sessions connect automatically when the node is online.';
      }
      if (stageEl) {
        stageEl.innerHTML = `<div class="card" style="text-align:center;padding:32px 22px">
          <span class="tag amber" style="margin-bottom:10px">Hardware Node Standby</span>
          <h3>Live Vault node is in standby</h3>
          <p style="max-width:560px;margin:6px auto 0">Like our Flare Llama &amp; Unified Node Brain browser harness, the 3D Vault Benchmark runs directly on dedicated on-premise Strix Halo hardware via Cloudflare Tunnel — never a mock-up or synthetic cloud stand-in. When the security node is online, the interactive 3D chamber mounts automatically here.</p>
        </div>`;
      }
    }

    function ensureStageMounted(ep, status) {
      isLive = true;
      activeEndpoint = ep;
      syncEndpointText(ep);
      if (pillEl) {
        pillEl.textContent = 'Live now';
        pillEl.className = 'demo-pill live';
      }
      if (detailEl) {
        const b = (status && status.leaderboardSummary) || {};
        detailEl.textContent = `Live full-strength perimeter: ${status.guards || 4} Sentinel Seed Guards + ${status.tiers || 6} H.E.R.E. v4 Safety-Deposit Tiers · Unauthorized Box Breaches: ${b.unauthorizedBoxesBreached || 0}/6`;
      }
      if (stageEl && mountedEndpoint !== ep) {
        mountedEndpoint = ep;
        const embedSrc = `${ep}/?embed=1`;
        stageEl.innerHTML = `
          <div class="demo-card" style="border-color:var(--border-bright)">
            <div class="demo-card-head" style="flex-wrap:wrap">
              <span class="demo-chip">3D WEBGL LIVE</span>
              <span class="demo-card-label">Walkable Vault Chamber · Local-Only Session Quarantine · Synthetic Prize Flags Only</span>
              <div style="margin-left:auto;display:flex;gap:8px;align-items:center">
                <button type="button" class="demo-code-btn" id="vault-refresh-lb-btn">Refresh Board</button>
                <a class="demo-code-btn" href="${esc(ep)}/" target="_blank" rel="noopener" style="text-decoration:none">↗ Full Tab</a>
              </div>
            </div>
            <iframe id="candlelight-vault-iframe" src="${esc(embedSrc)}" title="Candlelight 3D Vault Challenge" allow="fullscreen" style="width:100%;height:${Number(opts.heightPx || 700)}px;border:0;display:block;background:#050811"></iframe>
          </div>`;
        const refBtn = document.getElementById('vault-refresh-lb-btn');
        if (refBtn) refBtn.addEventListener('click', () => refreshLeaderboards());
      }
    }

    function forwardAccountAuthToIframe() {
      const frame = document.getElementById('candlelight-vault-iframe');
      if (!frame || !frame.contentWindow) return;
      const auth = global.CandlelightAuth && typeof global.CandlelightAuth.getAuth === 'function'
        ? global.CandlelightAuth.getAuth()
        : null;
      try {
        frame.contentWindow.postMessage({
          source: 'candlelight-parent-auth',
          token: auth && auth.token ? auth.token : null,
          user: auth && auth.user ? auth.user : null,
        }, '*');
      } catch (_) {}
    }

    async function refreshLeaderboards() {
      if (!leaderboardEl || !isLive) return;
      try {
        const r = await fetch(`${activeEndpoint}/api/vault/leaderboard`, {
          cache: 'no-store',
          signal: AbortSignal.timeout(8000),
        });
        if (!r.ok) return;
        const j = await r.json();
        if (j && j.ok) leaderboardEl.innerHTML = renderLeaderboardHtml(j);
      } catch (_) {}
    }

    async function probeFirstOnline() {
      for (const ep of candidates) {
        try {
          const r = await fetch(`${ep}/status`, {
            cache: 'no-store',
            signal: AbortSignal.timeout(7000),
          });
          if (!r.ok) continue;
          const s = await r.json();
          if (s && s.online) return { ep, status: s };
        } catch (_) {}
      }
      return null;
    }

    async function poll() {
      const hit = await probeFirstOnline();
      if (hit) {
        ensureStageMounted(hit.ep, hit.status);
        await refreshLeaderboards();
      } else {
        setOffline();
      }
    }

    global.addEventListener('message', (ev) => {
      const d = ev && ev.data;
      if (!d || d.source !== 'candlelight-vault-challenge') return;
      if (d.event === 'ready') forwardAccountAuthToIframe();
      if (typeof opts.onEvent === 'function') opts.onEvent(d.event, d.detail);
      if (d.event === 'session_started' || d.event === 'guard_cleared' || d.event === 'quarantine_silence') {
        refreshLeaderboards();
      }
    });

    global.addEventListener('candlelight-auth-changed', () => {
      forwardAccountAuthToIframe();
      setTimeout(() => refreshLeaderboards(), 450);
    });

    syncEndpointText(activeEndpoint);
    setOffline('Checking Vault Challenge node status…');
    poll();
    const timer = setInterval(poll, pollMs);
    return { poll, refreshLeaderboards, getEndpoint: () => activeEndpoint, stop: () => clearInterval(timer) };
  }

  global.CandlelightVaultBridge = { mount };
})(typeof window !== 'undefined' ? window : globalThis);
