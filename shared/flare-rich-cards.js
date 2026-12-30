/**
 * shared/flare-rich-cards.js
 *
 * Flare Llama `FamRich` Card & Code Workbench Engine — Ported & Upgraded for Candlelight Web Harness.
 *
 * Includes everything from `products/flare-llama/web/rich.js` + `chat.js` cards AND upgrades it with:
 *   1. Rich Markdown (`h1`–`h4`, tables, blockquotes, lists, bold/italic, inline code, links, images)
 *   2. Zero-CDN Multi-Language Syntax Highlighting + Line-Number Toggle (`# Lines`)
 *   3. 4-Mode Interactive Preview Cards (`▶ Live`, `◫ Split`, `</> Code`, `⛶ Fullscreen`) —
 *      auto-mounting interactive Three.js / WebGL / HTML5 / Canvas / SVG apps live inline!
 *   4. 1-Click `▶ Run JS` Sandboxed Runner with inline Console output (`console.log`, return value, timing, errors)
 *   5. Multi-File Project Pack Bundler (`index.html` + `styles.css` + `app.js` -> unified live preview + 1-click Pack download)
 *   6. Mermaid Diagram Live SVG Renderer
 *   7. Full Message Card Export Actions (`Copy`, `MD`, `TXT`, `PDF`, `Slides`, `Pack`, `Pin to Field`, `Edit`, `Regen`)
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

  function showToast(msg) {
    let el = document.getElementById('fl-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'fl-toast';
      el.className = 'fl-toast';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(function () {
      el.classList.remove('show');
    }, 2400);
  }

  function copyFallback(t) {
    const ta = document.createElement('textarea');
    ta.value = t;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;left:-9999px;top:0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (_) {}
    document.body.removeChild(ta);
    return ok;
  }

  function copyText(text) {
    const t = String(text || '');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(t).then(function () { return true; }).catch(function () {
        return copyFallback(t);
      });
    }
    return Promise.resolve(copyFallback(t));
  }

  function downloadBlob(name, content, mime) {
    const blob = new Blob([content], { type: mime || 'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1800);
  }

  function downloadTxt(name, text) {
    downloadBlob(name, text || '', 'text/plain;charset=utf-8');
  }

  function inlineFmt(s) {
    let t = esc(s);
    t = t.replace(/`([^`]+)`/g, '<code class="fn-inline">$1</code>');
    t = t.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    t = t.replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
    t = t.replace(/!\[([^\]]*)\]\((https?:\/\/[^)]+)\)/g, '<img class="fn-md-img" alt="$1" src="$2">');
    t = t.replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
    return t;
  }

  function renderMd(text) {
    const raw = String(text || '').replace(/\r\n/g, '\n');
    if (!raw.trim()) return '';
    const lines = raw.split('\n');
    const out = [];
    let i = 0;
    while (i < lines.length) {
      const line = lines[i];
      if (/^#{1,4}\s+/.test(line)) {
        const m = line.match(/^(#{1,4})\s+(.*)$/);
        const lvl = m[1].length;
        out.push('<h' + lvl + '>' + inlineFmt(m[2]) + '</h' + lvl + '>');
        i++;
        continue;
      }
      if (/^(-{3,}|\*{3,})\s*$/.test(line)) {
        out.push('<hr>');
        i++;
        continue;
      }
      if (/^\|.+\|/.test(line) && i + 1 < lines.length && /^\|?\s*:?-{3,}/.test(lines[i + 1] || '')) {
        const rows = [];
        while (i < lines.length && /^\|/.test(lines[i])) {
          rows.push(
            lines[i]
              .replace(/^\||\|$/g, '')
              .split('|')
              .map(function (c) { return c.trim(); })
          );
          i++;
        }
        if (rows.length >= 2) {
          const head = rows[0];
          const body = rows.slice(2);
          let html = '<table><thead><tr>' + head.map(function (c) { return '<th>' + inlineFmt(c) + '</th>'; }).join('') + '</tr></thead><tbody>';
          body.forEach(function (r) {
            html += '<tr>' + r.map(function (c) { return '<td>' + inlineFmt(c) + '</td>'; }).join('') + '</tr>';
          });
          html += '</tbody></table>';
          out.push(html);
        }
        continue;
      }
      if (/^>\s?/.test(line)) {
        const body = [];
        while (i < lines.length && /^>\s?/.test(lines[i])) {
          body.push(lines[i].replace(/^>\s?/, ''));
          i++;
        }
        out.push('<blockquote>' + inlineFmt(body.join('\n')).replace(/\n/g, '<br>') + '</blockquote>');
        continue;
      }
      if (/^\s*([-*+•]|\d+\.)\s+/.test(line)) {
        const ordered = /^\s*\d+\./.test(line);
        const items = [];
        while (i < lines.length && /^\s*([-*+•]|\d+\.)\s+/.test(lines[i])) {
          items.push('<li>' + inlineFmt(lines[i].replace(/^\s*([-*+•]|\d+\.)\s+/, '')) + '</li>');
          i++;
        }
        out.push((ordered ? '<ol>' : '<ul>') + items.join('') + (ordered ? '</ol>' : '</ul>'));
        continue;
      }
      if (!line.trim()) {
        i++;
        continue;
      }
      const para = [];
      while (i < lines.length && lines[i].trim() && !/^(#{1,4}\s|>\s?|[-*+•]\s|\d+\.\s|\|.+\||---)/.test(lines[i])) {
        para.push(lines[i]);
        i++;
      }
      out.push('<p>' + inlineFmt(para.join('\n')).replace(/\n/g, '<br>') + '</p>');
    }
    return '<div class="fn-md">' + out.join('') + '</div>';
  }

  // ── Zero-CDN Multi-Language Syntax Highlighter ──
  const KW_RE = /\b(async|await|break|case|catch|class|const|continue|def|default|delete|do|elif|else|enum|export|extends|false|final|finally|fn|for|from|function|if|impl|import|in|interface|lambda|let|loop|match|mod|mut|new|None|null|pass|private|protected|pub|public|raise|return|SELECT|FROM|WHERE|INSERT|UPDATE|DELETE|CREATE|TABLE|JOIN|GROUP|ORDER|BY|LIMIT|WITH|AS|self|static|struct|super|switch|this|throw|trait|true|True|False|try|type|typeof|undefined|use|var|void|while|with|yield)\b/g;

  function highlightLine(rawLine, lang) {
    const L = String(lang || '').toLowerCase();
    if (L === 'html' || L === 'xml' || L === 'svg') {
      return esc(rawLine)
        .replace(/(&lt;!--[\s\S]*?--&gt;)/g, '<span class="tok-com">$1</span>')
        .replace(/(&lt;\/?[a-zA-Z0-9:-]+)/g, '<span class="tok-tag">$1</span>')
        .replace(/\b([a-zA-Z_:][-a-zA-Z0-9_:.]*)(=)(&quot;[^&]*&quot;)/g, '<span class="tok-attr">$1</span>$2<span class="tok-str">$3</span>');
    }

    // Single-pass tokenizer so spans never corrupt one another!
    const tokenRe = /(\/\/.*$|#(?!include|define|pragma).*$|--.*$|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|\b\d+(?:\.\d+)?\b|\b[A-Za-z_][A-Za-z0-9_]*(?=\s*\())/gm;
    let out = '';
    let last = 0;
    let m;
    while ((m = tokenRe.exec(rawLine)) !== null) {
      if (m.index > last) {
        out += esc(rawLine.slice(last, m.index)).replace(KW_RE, '<span class="tok-kw">$1</span>');
      }
      const tok = m[0];
      if (tok.startsWith('//') || tok.startsWith('#') || (L === 'sql' && tok.startsWith('--'))) {
        out += '<span class="tok-com">' + esc(tok) + '</span>';
      } else if (tok.startsWith('"') || tok.startsWith("'") || tok.startsWith('`')) {
        out += '<span class="tok-str">' + esc(tok) + '</span>';
      } else if (/^\d/.test(tok)) {
        out += '<span class="tok-num">' + esc(tok) + '</span>';
      } else {
        out += KW_RE.test(tok)
          ? '<span class="tok-kw">' + esc(tok) + '</span>'
          : '<span class="tok-fn">' + esc(tok) + '</span>';
      }
      KW_RE.lastIndex = 0;
      last = m.index + tok.length;
    }
    if (last < rawLine.length) {
      out += esc(rawLine.slice(last)).replace(KW_RE, '<span class="tok-kw">$1</span>');
    }
    return out;
  }

  function highlightCode(code, lang, withLineNumbers) {
    const lines = String(code || '').split('\n');
    return lines.map(function (ln, idx) {
      const prefix = withLineNumbers ? '<span class="fl-ln">' + (idx + 1) + '</span>' : '';
      return prefix + highlightLine(ln, lang);
    }).join('\n');
  }

  // ── Multi-File Pack Parser & Composer (ported from Flare Llama `rich.js`) ──
  const snips = {};
  const snipMeta = {};
  let snipCounter = 0;

  function safeRelPath(p) {
    let s = String(p || 'file.txt').replace(/\\/g, '/').replace(/^\/+/, '');
    s = s.replace(/\.\.+/g, '.').replace(/^(\.\/)+/, '');
    if (!s || s === '.' || s === '/') s = 'file.txt';
    if (/^[a-zA-Z]:/.test(s) || s.charAt(0) === '/') s = s.replace(/^[a-zA-Z]:/, '').replace(/^\/+/, '');
    return s.slice(0, 240);
  }
  function slug(s) {
    return String(s || 'project').toLowerCase().replace(/[^a-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 64) || 'project';
  }
  function extOfPath(p) {
    const b = String(p || '').split('/').pop() || '';
    const i = b.lastIndexOf('.');
    return i >= 0 ? b.slice(i + 1).toLowerCase() : '';
  }
  function extLang(p) {
    const e = extOfPath(p);
    const map = {
      js: 'javascript', mjs: 'javascript', ts: 'typescript', tsx: 'tsx', jsx: 'jsx',
      html: 'html', htm: 'html', css: 'css', scss: 'scss', svg: 'svg', json: 'json',
      md: 'markdown', py: 'python', rs: 'rust', cpp: 'cpp', sql: 'sql', sh: 'bash', txt: 'text',
    };
    return map[e] || e || 'text';
  }
  function mimeFor(p) {
    const e = extOfPath(p);
    const map = {
      html: 'text/html', htm: 'text/html', css: 'text/css', js: 'text/javascript', mjs: 'text/javascript',
      json: 'application/json', svg: 'image/svg+xml', txt: 'text/plain', py: 'text/x-python',
    };
    return map[e] || 'text/plain';
  }
  function normBody(s) {
    return String(s == null ? '' : s).replace(/^\r?\n/, '').replace(/\r?\n$/, '');
  }

  function readFenceHeader(header, body) {
    const h = String(header || '').trim();
    let path = '';
    let lang = '';
    const fileTag = h.match(/^file\s*:\s*(.+)$/i);
    const pathEq = h.match(/^(?:[\w.+#-]+)?\s*(?:path|file)\s*[=:]\s*["']?([^\s"']+)/i);
    const langPath = h.match(/^([\w.+#-]+)\s*:\s*(\S.+)$/);
    if (fileTag) path = fileTag[1].trim();
    else if (pathEq && /\b(?:path|file)\s*[=:]/i.test(h)) {
      path = pathEq[1].trim();
      const lm = h.match(/^([\w.+#-]+)/);
      if (lm && !/^(?:path|file)$/i.test(lm[1])) lang = lm[1];
    } else if (langPath && /[/\\.]/.test(langPath[2])) {
      lang = langPath[1];
      path = langPath[2].trim();
    } else if (/^[a-zA-Z0-9_./\\-]+\.[a-zA-Z0-9]{1,12}$/.test(h)) path = h;
    else lang = (h.match(/^[\w.+#-]+/) || [''])[0];
    path = String(path || '').replace(/^["']|["']$/g, '');
    if (/^file$/i.test(lang)) lang = '';
    if (!lang && path) lang = extLang(path);
    const rawBody = String(body || '');
    if (!lang) {
      const b = rawBody.trim();
      if (/^(flowchart|graph|sequenceDiagram|classDiagram|stateDiagram|erDiagram)\b/i.test(b)) lang = 'mermaid';
      else if (/^<!DOCTYPE|^<html[\s>]|^<svg[\s>]/i.test(b)) lang = 'html';
      else if (/^\s*[\{\[]/.test(b) && /":\s*/.test(b)) lang = 'json';
      else lang = 'text';
    }
    return { lang: String(lang || 'text').toLowerCase(), path: path, body: rawBody };
  }

  function parseFilesFromText(text) {
    const files = [];
    const seen = {};
    const raw = String(text || '');
    let htmlN = 0, cssN = 0, jsN = 0;

    function addFile(p, content, lang) {
      p = safeRelPath(String(p || '').replace(/^["']|["']$/g, ''));
      if (!p || seen[p]) return false;
      if (/^mermaid$/i.test(lang || '') && p.indexOf('.') < 0) return false;
      const body = normBody(content);
      if (body.length < 2) return false;
      seen[p] = 1;
      files.push({ path: p, content: body, lang: lang || extLang(p) });
      return true;
    }

    const fenceRe = /```([^\n`]*)\r?\n([\s\S]*?)```/g;
    let m;
    while ((m = fenceRe.exec(raw)) !== null) {
      const info = readFenceHeader(m[1], m[2]);
      let p = info.path;
      let lang = info.lang;
      const body = info.body;
      const trimLen = body.trim().length;
      if (!p) {
        if ((lang === 'html' || lang === 'htm') && trimLen > 20) {
          p = !seen['index.html'] ? 'index.html' : ('page' + (++htmlN) + '.html');
          lang = 'html';
        } else if ((lang === 'css' || lang === 'scss') && trimLen > 8) {
          p = !seen['styles.css'] ? 'styles.css' : ('styles' + (++cssN) + '.css');
          lang = 'css';
        } else if ((lang === 'js' || lang === 'javascript' || lang === 'mjs') && trimLen > 8) {
          p = !seen['app.js'] ? 'app.js' : (!seen['main.js'] ? 'main.js' : ('app' + (++jsN) + '.js'));
          lang = 'javascript';
        }
      }
      if (!p) continue;
      if (lang === 'mermaid' && !info.path) continue;
      addFile(p, body, lang || extLang(p));
    }

    let name = 'project';
    const titleM = raw.match(/(?:^|\n)#\s+([^\n]{3,80})/);
    if (titleM) name = slug(titleM[1]);
    else if (files[0]) name = slug(String(files[0].path).split('/')[0].replace(/\.[^.]+$/, '')) || 'project';
    return { name: name, files: files, source: files.length ? 'fences' : 'none' };
  }

  function pickHtmlEntry(paths) {
    const htmls = (paths || []).filter(function (p) { return /\.html?$/i.test(p); });
    if (!htmls.length) return null;
    const prefer = ['index.html', 'index.htm', 'app.html', 'main.html', 'demo.html'];
    for (let i = 0; i < prefer.length; i++) if (htmls.indexOf(prefer[i]) >= 0) return prefer[i];
    return htmls[0];
  }

  function guardScript(js) { return String(js || '').replace(/<\/script/gi, '<\\/script'); }
  function guardStyle(css) { return String(css || '').replace(/<\/style/gi, '<\\/style'); }

  function composePackDocument(pack, entryOverride) {
    const list = (pack && pack.files) || [];
    const fileMap = {};
    list.forEach(function (f) {
      const p = safeRelPath(f.path);
      if (p) fileMap[p] = String(f.content != null ? f.content : '');
    });
    const paths = Object.keys(fileMap);
    const entry = entryOverride || pickHtmlEntry(paths);
    if (!entry || fileMap[entry] == null) throw new Error('No HTML entry found.');

    let text = fileMap[entry];
    const trimmed = text.trim();
    if (trimmed && trimmed.indexOf('<!') !== 0 && !/^<html[\s>]/i.test(trimmed)) {
      text = '<!DOCTYPE html><html><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' +
        esc(pack.name || 'App') + '</title></head><body>\n' + text + '\n</body></html>';
    }

    const inlined = Object.create(null);
    text = text.replace(/<link\b[^>]*>/gi, function (tag) {
      if (!/stylesheet/i.test(tag)) return tag;
      const hm = tag.match(/href=["']([^"']+)["']/i);
      if (!hm) return tag;
      const base = hm[1].split('/').pop();
      const hit = paths.find(function (p) { return p === hm[1] || p.endsWith('/' + base) || p === base; });
      if (!hit || extOfPath(hit) !== 'css') return tag;
      inlined[hit] = 1;
      return '<style data-inlined="' + esc(hit) + '">\n' + guardStyle(fileMap[hit]) + '\n</style>';
    });

    text = text.replace(/<script\b([^>]*)>\s*<\/script>/gi, function (tag, attrs) {
      const sm = String(attrs || '').match(/src=["']([^"']+)["']/i);
      if (!sm) return tag;
      const base = sm[1].split('/').pop();
      const hit = paths.find(function (p) { return p === sm[1] || p.endsWith('/' + base) || p === base; });
      if (!hit || (extOfPath(hit) !== 'js' && extOfPath(hit) !== 'mjs')) return tag;
      inlined[hit] = 1;
      const isMod = /\btype\s*=\s*["']module["']/i.test(attrs);
      return '<script data-inlined="' + esc(hit) + '"' + (isMod ? ' type="module"' : '') + '>\n' + guardScript(fileMap[hit]) + '\n</' + 'script>';
    });

    let injectCss = '', injectJs = '';
    paths.forEach(function (p) {
      if (inlined[p] || p === entry) return;
      const e = extOfPath(p);
      if (e === 'css') injectCss += '\n/* ' + p + ' */\n' + guardStyle(fileMap[p]) + '\n';
      if (e === 'js' || e === 'mjs') injectJs += '\n/* ' + p + ' */\n' + guardScript(fileMap[p]) + '\n';
    });
    if (injectCss) {
      const b = '<style data-inlined="pack-css">' + injectCss + '</style>';
      text = /<\/head>/i.test(text) ? text.replace(/<\/head>/i, b + '</head>') : (b + '\n' + text);
    }
    if (injectJs) {
      const b = '<script data-inlined="pack-js">\n' + injectJs + '\n</' + 'script>';
      text = /<\/body>/i.test(text) ? text.replace(/<\/body>/i, b + '</body>') : (text + '\n' + b);
    }
    return {
      entry: entry,
      html: text,
      paths: paths,
      htmls: paths.filter(function (p) { return /\.html?$/i.test(p); }),
      name: pack.name || 'project',
    };
  }

  const packs = {};
  const packOrder = [];
  function packKey(pack) {
    const s = pack.files.map(function (f) { return f.path + ':' + f.content.length + ':' + f.content.slice(0, 24); }).join('|');
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return 'pk' + (h >>> 0).toString(36);
  }
  function ensurePack(text) {
    const parsed = parseFilesFromText(text);
    if (!parsed || !parsed.files || parsed.files.length < 2) return null;
    if (!pickHtmlEntry(parsed.files.map(function (f) { return f.path; }))) return null;
    const id = packKey(parsed);
    parsed.id = id;
    if (!packs[id]) {
      packs[id] = parsed;
      packOrder.push(id);
      while (packOrder.length > 40) delete packs[packOrder.shift()];
    }
    return packs[id];
  }

  // ── Fullscreen Modal Shell for Both Multi-File Packs & Single-File 3D/HTML Apps ──
  let escModalWired = false;
  function ensurePreviewModal() {
    let shell = document.getElementById('fn-pack-preview-shell');
    if (shell) return shell;
    shell = document.createElement('div');
    shell.id = 'fn-pack-preview-shell';
    shell.className = 'fn-pack-preview-shell';
    shell.innerHTML =
      '<div class="fn-pack-preview-card">' +
        '<div class="fn-pack-preview-bar">' +
          '<span class="fn-pp-title">⚡ Live Sandbox Workbench</span>' +
          '<span class="fn-pp-meta" id="fn-pp-meta"></span>' +
          '<span class="fn-pp-spacer"></span>' +
          '<select id="fn-pp-entry" hidden></select>' +
          '<button type="button" data-pp="reload">↻ Reload</button>' +
          '<button type="button" data-pp="pop">↗ Pop Out</button>' +
          '<button type="button" data-pp="close">✕ Close</button>' +
        '</div>' +
        '<div class="fn-pack-preview-frame-wrap">' +
          '<iframe id="fn-pp-iframe" sandbox="allow-scripts allow-forms allow-modals allow-popups" title="Live Sandbox"></iframe>' +
          '<div class="fn-pack-preview-err" id="fn-pp-err"></div>' +
        '</div>' +
      '</div>';
    document.body.appendChild(shell);

    shell.addEventListener('click', function (ev) {
      if (ev.target === shell) { closePreviewModal(); return; }
      const b = ev.target.closest && ev.target.closest('[data-pp]');
      if (!b) return;
      const act = b.getAttribute('data-pp');
      if (act === 'close') closePreviewModal();
      else if (act === 'reload') {
        const ifr = shell.querySelector('#fn-pp-iframe');
        if (ifr && shell._html) { ifr.srcdoc = ''; setTimeout(function () { ifr.srcdoc = shell._html; }, 20); }
      } else if (act === 'pop' && shell._html) {
        const blob = new Blob([shell._html], { type: 'text/html;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        window.open(url, '_blank', 'noopener');
      }
    });
    const sel = shell.querySelector('#fn-pp-entry');
    sel.addEventListener('change', function () {
      if (shell._pack) openPackPreview(shell._pack.id, sel.value);
    });
    if (!escModalWired) {
      escModalWired = true;
      document.addEventListener('keydown', function (ev) {
        if (ev.key === 'Escape' && shell.classList.contains('is-open')) closePreviewModal();
      });
    }
    return shell;
  }

  function closePreviewModal() {
    const shell = document.getElementById('fn-pack-preview-shell');
    if (!shell) return;
    shell.classList.remove('is-open');
    const ifr = shell.querySelector('#fn-pp-iframe');
    if (ifr) ifr.removeAttribute('srcdoc');
  }

  function openRawHtmlFullscreen(html, label) {
    const shell = ensurePreviewModal();
    shell._pack = null;
    shell._html = html;
    shell.querySelector('#fn-pp-meta').textContent = label || 'Interactive HTML / WebGL Sandbox';
    shell.querySelector('#fn-pp-entry').hidden = true;
    shell.querySelector('#fn-pp-err').classList.remove('is-show');
    shell.querySelector('#fn-pp-iframe').srcdoc = html;
    shell.classList.add('is-open');
  }

  function openPackPreview(packId, entryOverride) {
    const pack = packs[packId];
    const shell = ensurePreviewModal();
    if (!pack) return;
    shell._pack = pack;
    try {
      const doc = composePackDocument(pack, entryOverride || null);
      shell._html = doc.html;
      shell.querySelector('#fn-pp-meta').textContent = pack.name + ' · ' + pack.files.length + ' files · ' + doc.entry;
      const sel = shell.querySelector('#fn-pp-entry');
      sel.innerHTML = doc.htmls.map(function (p) {
        return '<option value="' + esc(p) + '"' + (p === doc.entry ? ' selected' : '') + '>' + esc(p) + '</option>';
      }).join('');
      sel.hidden = doc.htmls.length <= 1;
      shell.querySelector('#fn-pp-err').classList.remove('is-show');
      shell.querySelector('#fn-pp-iframe').srcdoc = doc.html;
      shell.classList.add('is-open');
    } catch (err) {
      const errEl = shell.querySelector('#fn-pp-err');
      errEl.textContent = 'Preview error: ' + err.message;
      errEl.classList.add('is-show');
      shell.classList.add('is-open');
    }
  }

  function isRenderableHtmlOrSvg(lang, code) {
    const L = String(lang || '').toLowerCase();
    if (L === 'svg') return true;
    if (L === 'html' || L === 'htm') return true;
    if (!L || L === 'xml' || L === 'text') {
      return /^<!DOCTYPE\s+html|^<html[\s>]|^<svg[\s>]/i.test(String(code || '').trim());
    }
    return false;
  }

  function isRunnableJs(lang, code) {
    const L = String(lang || '').toLowerCase();
    if (!/^(js|javascript|mjs)$/.test(L)) return false;
    // Skip Node-only `require('node:...')` or browser DOM-external snippets that need a server
    if (/\brequire\s*\(\s*['"](?:node:|fs|http|https|net|child_process|os|path)/.test(code)) return false;
    return true;
  }

  function wrapHtmlWithConsoleBridge(rawHtml, snipId) {
    const str = String(rawHtml || '').trim();
    const full = (/^<!DOCTYPE|^<html[\s>]/i.test(str))
      ? str
      : ('<!DOCTYPE html><html><head><meta charset="utf-8"><style>body{margin:0;background:#070b14;color:#e2e8f0;font-family:system-ui,sans-serif}</style></head><body>' + str + '</body></html>');
    const hook = '<script>(function(){var sid=' + JSON.stringify(snipId) + ';window.addEventListener("error",function(e){try{parent.postMessage({__flareSnip:sid,kind:"err",msg:String((e&&e.message)||e)},"*");}catch(_){}});})();</' + 'script>';
    return /<\/head>/i.test(full) ? full.replace(/<\/head>/i, hook + '</head>') : (hook + full);
  }

  function runJsInSandboxedIframe(snipId, jsCode) {
    const conEl = document.querySelector('[data-snip-con="' + snipId + '"]');
    if (!conEl) return;
    conEl.hidden = false;
    conEl.classList.remove('has-err');
    conEl.textContent = '▶ Running in isolated sandbox…';

    // Strip simple `export ` prefixes so ES module utility functions can run directly
    const runnable = String(jsCode || '').replace(/^\s*export\s+(default\s+)?/gm, '');
    const runnerDoc = [
      '<!DOCTYPE html><html><body><script>',
      '(async function(){',
      '  var sid = ' + JSON.stringify(snipId) + ';',
      '  var logs = [];',
      '  var t0 = performance.now();',
      '  function fmt(v){ try { return typeof v === "string" ? v : JSON.stringify(v, null, 2); } catch(e){ return String(v); } }',
      '  console.log = console.info = function(){ logs.push(Array.from(arguments).map(fmt).join(" ")); };',
      '  console.warn = function(){ logs.push("[warn] " + Array.from(arguments).map(fmt).join(" ")); };',
      '  console.error = function(){ logs.push("[error] " + Array.from(arguments).map(fmt).join(" ")); };',
      '  try {',
      '    var fn = new Function("return (async () => {\\n" + ' + JSON.stringify(runnable) + ' + "\\n})();");',
      '    var ret = await fn();',
      '    var ms = (performance.now() - t0).toFixed(1);',
      '    if (ret !== undefined) logs.push("→ " + fmt(ret));',
      '    if (!logs.length) logs.push("✓ Executed cleanly (" + ms + " ms, no console output)");',
      '    else logs.push("— Done in " + ms + " ms —");',
      '    parent.postMessage({ __flareSnip: sid, kind: "js-done", ok: true, out: logs.join("\\n") }, "*");',
      '  } catch (err) {',
      '    parent.postMessage({ __flareSnip: sid, kind: "js-done", ok: false, out: (logs.length ? logs.join("\\n") + "\\n" : "") + "✖ " + ((err && err.stack) || err) }, "*");',
      '  }',
      '})();',
      '</' + 'script></body></html>',
    ].join('\n');

    let hiddenFrame = document.getElementById('__fl_js_runner_' + snipId);
    if (!hiddenFrame) {
      hiddenFrame = document.createElement('iframe');
      hiddenFrame.id = '__fl_js_runner_' + snipId;
      hiddenFrame.setAttribute('sandbox', 'allow-scripts');
      hiddenFrame.style.display = 'none';
      document.body.appendChild(hiddenFrame);
    }
    hiddenFrame.srcdoc = runnerDoc;
  }

  window.addEventListener('message', function (ev) {
    const d = ev && ev.data;
    if (!d || !d.__flareSnip) return;
    const conEl = document.querySelector('[data-snip-con="' + d.__flareSnip + '"]');
    if (!conEl) return;
    if (d.kind === 'js-done') {
      conEl.hidden = false;
      conEl.classList.toggle('has-err', !d.ok);
      conEl.textContent = d.out || '';
    } else if (d.kind === 'err') {
      conEl.hidden = false;
      conEl.classList.add('has-err');
      conEl.textContent = '⚠ Sandbox error: ' + d.msg;
    }
  });

  function renderMermaidInto(container, code, id) {
    container.innerHTML = '<div style="padding:14px;color:#94a3b8;font-family:monospace;font-size:12px">Rendering Mermaid diagram…</div>';
    const go = function (mm) {
      mm.render('mm_' + id + '_' + Date.now(), code)
        .then(function (out) {
          container.innerHTML = '<div style="padding:14px;overflow:auto">' + (out && out.svg ? out.svg : '') + '</div>';
        })
        .catch(function (err) {
          container.innerHTML = '<div style="padding:14px;color:#fda4af;font-family:monospace;font-size:12px">' + esc((err && err.message) || 'Mermaid syntax error') + '</div>';
        });
    };
    if (window.mermaid) {
      try { window.mermaid.initialize({ startOnLoad: false, theme: 'dark' }); } catch (_) {}
      go(window.mermaid);
    } else {
      const s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.min.js';
      s.onload = function () {
        try { window.mermaid.initialize({ startOnLoad: false, theme: 'dark' }); } catch (_) {}
        go(window.mermaid);
      };
      s.onerror = function () {
        container.innerHTML = '<div style="padding:14px;color:#fda4af">Could not load Mermaid renderer.</div>';
      };
      document.head.appendChild(s);
    }
  }

  function snippetCard(lang, body, path, packId) {
    const id = 'snip' + (++snipCounter);
    const clean = normBody(body);
    snips[id] = clean;

    const L = String(lang || 'text').toLowerCase() || 'text';
    const filePath = String(path || '');
    const extMap = { javascript: 'js', typescript: 'ts', python: 'py', rust: 'rs', markdown: 'md', bash: 'sh', text: 'txt' };
    const ext = (filePath ? extOfPath(filePath) : (extMap[L] || L.replace(/[^a-z0-9]+/g, ''))) || 'txt';
    const label = filePath ? filePath.split('/').pop() : L;
    const saveName = filePath ? filePath.split('/').pop() : ('flare-snippet.' + ext);
    const lineCount = clean ? clean.split('\n').length : 0;

    const isHtml = isRenderableHtmlOrSvg(L, clean);
    const isThreeOrShader = isHtml && /\b(three|THREE|WebGLRenderer|gl_FragColor|createProgram|requestAnimationFrame|<canvas)\b/.test(clean);
    const isMm = L === 'mermaid';
    const canRunJs = !isHtml && isRunnableJs(L, clean);

    snipMeta[id] = { lang: L, ext: ext, saveName: saveName, packId: packId || '', showLines: false, isHtml: isHtml, isMm: isMm };

    // Auto-mount live preview on interactive single-file HTML / Three.js / WebGL / Canvas / SVG!
    const autoLive = (isHtml && !packId && clean.length > 60) || isMm;
    const badgeHtml = isThreeOrShader
      ? '<span class="fn-snip-badge">3D / CANVAS LIVE</span>'
      : (isHtml ? '<span class="fn-snip-badge">LIVE SANDBOX</span>' : (isMm ? '<span class="fn-snip-badge">DIAGRAM</span>' : ''));

    let modeBtns = '';
    if (packId) {
      modeBtns += '<button type="button" class="ty-act run-btn" data-snip-act="pack-open" data-pack="' + esc(packId) + '">▶ Run Pack</button>';
    } else if (isHtml) {
      modeBtns +=
        '<button type="button" class="ty-act' + (autoLive ? ' is-active' : '') + '" data-snip-act="mode-live" data-snip="' + id + '">▶ Live</button>' +
        '<button type="button" class="ty-act" data-snip-act="mode-split" data-snip="' + id + '">◫ Split</button>' +
        '<button type="button" class="ty-act' + (!autoLive ? ' is-active' : '') + '" data-snip-act="mode-code" data-snip="' + id + '">&lt;/&gt; Code</button>' +
        '<button type="button" class="ty-act" data-snip-act="fullscreen" data-snip="' + id + '" title="Expand Live Sandbox">⛶</button>' +
        '<button type="button" class="ty-act" data-snip-act="reload" data-snip="' + id + '" title="Reload Sandbox">↻</button>';
    } else if (isMm) {
      modeBtns +=
        '<button type="button" class="ty-act is-active" data-snip-act="mode-live" data-snip="' + id + '">Diagram</button>' +
        '<button type="button" class="ty-act" data-snip-act="mode-code" data-snip="' + id + '">&lt;/&gt; Code</button>';
    } else if (canRunJs) {
      modeBtns += '<button type="button" class="ty-act run-btn" data-snip-act="run-js" data-snip="' + id + '">▶ Run JS</button>';
    }

    const initialFrame = (autoLive && isHtml)
      ? '<iframe sandbox="allow-scripts allow-forms" title="Live HTML/3D Sandbox" srcdoc="' + esc(wrapHtmlWithConsoleBridge(clean, id)) + '"></iframe>'
      : '';

    return (
      '<div class="fn-snippet" data-snip-card="' + id + '" data-lang="' + esc(L) + '">' +
        '<div class="fn-snip-hd">' +
          '<span class="fn-snip-lang" title="' + esc(filePath || L) + '">' + esc(label) + '</span>' +
          badgeHtml +
          '<span>' + lineCount + ' ln</span>' +
          '<span class="fn-snip-acts">' +
            modeBtns +
            '<button type="button" class="ty-act" data-snip-act="lines" data-snip="' + id + '" title="Toggle Line Numbers">#</button>' +
            '<button type="button" class="ty-act" data-snip-act="wrap" data-snip="' + id + '">Wrap</button>' +
            '<button type="button" class="ty-act" data-snip-act="dl" data-snip="' + id + '">Save .' + esc(ext) + '</button>' +
            '<button type="button" class="ty-act" data-snip-act="copy" data-snip="' + id + '">Copy</button>' +
          '</span>' +
        '</div>' +
        '<div class="fn-snip-body" data-snip-body="' + id + '">' +
          '<pre class="fn-snip-pre" data-snip-pre="' + id + '"' + (autoLive ? ' hidden' : '') + '><code>' +
            highlightCode(clean, L, false) +
          '</code></pre>' +
          '<div class="fn-snip-preview" data-snip-prev="' + id + '"' + (autoLive ? '' : ' hidden') + '>' +
            initialFrame +
          '</div>' +
        '</div>' +
        '<div class="fn-snip-console" data-snip-con="' + id + '" hidden></div>' +
      '</div>'
    );
  }

  function splitFences(text) {
    const re = /```([^\n`]*)\r?\n([\s\S]*?)```/g;
    const parts = [];
    let last = 0;
    let m;
    while ((m = re.exec(text)) !== null) {
      if (m.index > last) parts.push({ t: 'text', v: text.slice(last, m.index) });
      const info = readFenceHeader(m[1], m[2]);
      parts.push({ t: 'code', lang: info.lang, path: info.path, v: info.body });
      last = m.index + m[0].length;
    }
    if (last < text.length) parts.push({ t: 'text', v: text.slice(last) });
    return parts;
  }

  function extractThinkingAndBody(rawText) {
    let text = String(rawText || '');
    const reasons = [];
    text = text.replace(/<think>([\s\S]*?)<\/think>/gi, function (_, inner) {
      if (inner && inner.trim()) reasons.push(inner.trim());
      return '';
    });
    return { reasoning: reasons.join('\n\n'), cleanText: text.trim() };
  }

  function renderRich(raw) {
    const extracted = extractThinkingAndBody(raw);
    const thinkBlock = extracted.reasoning
      ? '<details class="fl-think-done"><summary>🧠 Reasoning Trace</summary><pre>' + esc(extracted.reasoning) + '</pre></details>'
      : '';
    const text = extracted.cleanText;
    const parts = splitFences(text);
    if (!parts.length) return thinkBlock + renderMd(text);

    const pack = ensurePack(text);
    const rendered = [thinkBlock];
    let barPlaced = false;
    function placeBar() {
      if (!pack || barPlaced) return;
      const entry = pickHtmlEntry(pack.files.map(function (f) { return f.path; })) || '';
      rendered.push(
        '<div class="fn-pack-bar">' +
          '<span class="fn-pack-bar-title">⚡ Multi-File Live Project</span>' +
          '<span class="fn-pack-bar-meta">' + pack.files.length + ' files' + (entry ? ' · ' + esc(entry) : '') + '</span>' +
          '<button type="button" class="ty-act run-btn" data-pack-act="open" data-pack="' + esc(pack.id) + '">▶ Launch App</button>' +
        '</div>'
      );
      barPlaced = true;
    }

    parts.forEach(function (p) {
      if (p.t === 'text') {
        if (String(p.v || '').trim()) {
          rendered.push(renderMd(p.v));
          placeBar();
        }
        return;
      }
      if (!barPlaced && rendered.length <= 1) placeBar();
      let matchedFile = null;
      if (pack) {
        const want = normBody(p.v);
        matchedFile = pack.files.find(function (f) { return f.content === want; }) || null;
      }
      const cardPath = (matchedFile && matchedFile.path) || p.path || '';
      const cardLang = (matchedFile && matchedFile.lang) || p.lang;
      rendered.push(snippetCard(cardLang, p.v, cardPath, matchedFile ? pack.id : ''));
    });
    if (!barPlaced) placeBar();

    // Queue Mermaid hydration on next microtask if any mermaid card auto-mounted
    setTimeout(function () {
      document.querySelectorAll('.fn-snippet[data-lang="mermaid"]').forEach(function (card) {
        const sid = card.getAttribute('data-snip-card');
        const prev = card.querySelector('[data-snip-prev="' + sid + '"]');
        if (prev && !prev.hidden && !prev.dataset.hydrated) {
          prev.dataset.hydrated = '1';
          renderMermaidInto(prev, snips[sid] || '', sid);
        }
      });
    }, 20);

    return rendered.join('');
  }

  function setModeButtonsActive(card, activeAct) {
    if (!card) return;
    ['mode-live', 'mode-split', 'mode-code'].forEach(function (a) {
      const btn = card.querySelector('[data-snip-act="' + a + '"]');
      if (btn) btn.classList.toggle('is-active', a === activeAct);
    });
  }

  function ensureHtmlPreviewMounted(sid, prev, forceReload) {
    if (!prev) return;
    if (!forceReload && prev.querySelector('iframe')) return;
    prev.innerHTML = '';
    const ifr = document.createElement('iframe');
    ifr.setAttribute('sandbox', 'allow-scripts allow-forms');
    ifr.setAttribute('title', 'Live HTML/3D Sandbox');
    ifr.srcdoc = wrapHtmlWithConsoleBridge(snips[sid] || '', sid);
    prev.appendChild(ifr);
  }

  // Global delegated click handler for all code card buttons
  document.addEventListener('click', function (e) {
    const packBtn = e.target.closest && e.target.closest('[data-pack-act]');
    if (packBtn) {
      const pid = packBtn.getAttribute('data-pack');
      if (pid) openPackPreview(pid);
      return;
    }

    const b = e.target.closest && e.target.closest('[data-snip-act]');
    if (!b) return;
    const act = b.getAttribute('data-snip-act');
    if (act === 'pack-open') {
      openPackPreview(b.getAttribute('data-pack'));
      return;
    }

    const id = b.getAttribute('data-snip');
    const body = snips[id] || '';
    const meta = snipMeta[id] || {};
    const card = document.querySelector('[data-snip-card="' + id + '"]');
    const bodyWrap = document.querySelector('[data-snip-body="' + id + '"]');
    const pre = document.querySelector('[data-snip-pre="' + id + '"]');
    const prev = document.querySelector('[data-snip-prev="' + id + '"]');

    if (act === 'copy') {
      copyText(body).then(function () { showToast('Copied code to clipboard'); });
    } else if (act === 'dl') {
      downloadBlob(meta.saveName || ('snippet.' + (meta.ext || 'txt')), body, mimeFor(meta.saveName || ''));
      showToast('Saved ' + (meta.saveName || 'file'));
    } else if (act === 'wrap') {
      if (pre) pre.classList.toggle('wrap');
      b.classList.toggle('is-active');
    } else if (act === 'lines') {
      meta.showLines = !meta.showLines;
      if (pre) {
        pre.classList.toggle('show-lines', meta.showLines);
        const codeEl = pre.querySelector('code');
        if (codeEl) codeEl.innerHTML = highlightCode(body, meta.lang, meta.showLines);
      }
      b.classList.toggle('is-active', meta.showLines);
    } else if (act === 'mode-code') {
      if (bodyWrap) bodyWrap.classList.remove('is-split');
      if (pre) pre.hidden = false;
      if (prev) prev.hidden = true;
      setModeButtonsActive(card, 'mode-code');
    } else if (act === 'mode-live') {
      if (bodyWrap) bodyWrap.classList.remove('is-split');
      if (pre) pre.hidden = true;
      if (prev) {
        prev.hidden = false;
        if (meta.isHtml) ensureHtmlPreviewMounted(id, prev, false);
        else if (meta.isMm) renderMermaidInto(prev, body, id);
      }
      setModeButtonsActive(card, 'mode-live');
    } else if (act === 'mode-split') {
      if (bodyWrap) bodyWrap.classList.add('is-split');
      if (pre) pre.hidden = false;
      if (prev) {
        prev.hidden = false;
        if (meta.isHtml) ensureHtmlPreviewMounted(id, prev, false);
      }
      setModeButtonsActive(card, 'mode-split');
    } else if (act === 'reload') {
      const conEl = document.querySelector('[data-snip-con="' + id + '"]');
      if (conEl) { conEl.hidden = true; conEl.textContent = ''; }
      if (prev && meta.isHtml) {
        prev.hidden = false;
        ensureHtmlPreviewMounted(id, prev, true);
        showToast('Sandbox reloaded');
      }
    } else if (act === 'fullscreen') {
      openRawHtmlFullscreen(wrapHtmlWithConsoleBridge(body, id), meta.saveName || 'Live Sandbox');
    } else if (act === 'run-js') {
      runJsInSandboxedIframe(id, body);
    }
  });

  // ── Flare Llama Export Helpers (PDF, Slides, Pack) ──
  function pdfHtml(who, rich, when) {
    return (
      '<!DOCTYPE html><html><head><meta charset="utf-8"><title>' + esc(who) + '</title><style>' +
      'body{font-family:Segoe UI,system-ui,sans-serif;padding:36px;line-height:1.65;color:#0f172a;max-width:840px;margin:0 auto;background:#fff}' +
      'h1{font-size:1.55em;border-bottom:2px solid #38bdf8;padding-bottom:8px} h2{font-size:1.2em;margin-top:1.3em}' +
      'pre{background:#0f172a;color:#e2e8f0;padding:12px;border-radius:8px;overflow:auto;white-space:pre-wrap;font-size:12.5px}' +
      'code{font-family:Consolas,ui-monospace,monospace} table{border-collapse:collapse;width:100%;margin:1em 0} th,td{border:1px solid #cbd5e1;padding:8px} th{background:#f1f5f9}' +
      '.fn-snip-hd,.fn-pack-bar,.fn-snip-preview{display:none}' +
      '.meta{color:#64748b;font-size:12.5px;margin:0 0 22px}' +
      '</style></head><body><h1>' + esc(who) + '</h1><div class="meta">' + esc(when) + ' · Candlelight F.L.A.R.E. Harness</div>' +
      '<div>' + rich + '</div><script>window.onload=function(){window.print()}<\/script></body></html>'
    );
  }

  function openPdf(title, text) {
    const html = pdfHtml(title || 'Candlelight F.L.A.R.E. Reply', renderRich(text || ''), new Date().toLocaleString());
    const w = window.open('', '_blank');
    if (w) { w.document.write(html); w.document.close(); }
    else downloadBlob((slug(title) || 'reply') + '.html', html, 'text/html');
  }

  function openSlides(title, text) {
    const raw = String(text || '');
    const parts = raw.split(/\n(?=##?\s)/);
    const slides = (parts.length > 1 ? parts : raw.split(/\n{2,}/)).filter(function (s) { return s.trim(); });
    const html =
      '<!DOCTYPE html><html><head><meta charset="utf-8"><title>' + esc(title || 'Slides') + '</title><style>' +
      'html,body{height:100%;margin:0;background:#090d18;color:#e8f6ff;font-family:Inter,Segoe UI,sans-serif}' +
      '.s{min-height:100vh;padding:8vh 10vw;box-sizing:border-box;border-bottom:1px solid #1e2d4a;display:flex;flex-direction:column;justify-content:center}' +
      'h1,h2{color:#7dd3fc} pre{background:#05080f;padding:14px;border-radius:10px;overflow:auto}' +
      '.nav{position:fixed;bottom:16px;right:16px} button{padding:8px 14px;border-radius:8px;border:1px solid #38bdf8;background:#0d1322;color:#e8f6ff;cursor:pointer}' +
      '</style></head><body>' +
      slides.map(function (p, i) { return '<section class="s" id="s' + i + '">' + renderMd(p) + '</section>'; }).join('') +
      '<div class="nav"><button onclick="window.print()">Print / Save PDF</button></div></body></html>';
    const w = window.open('', '_blank');
    if (w) { w.document.write(html); w.document.close(); }
    else downloadBlob((slug(title) || 'slides') + '-slides.html', html, 'text/html');
  }

  function savePack(title, text) {
    downloadBlob((slug(title) || 'flare-reply') + '.md', text || '', 'text/markdown');
    const parsed = parseFilesFromText(text || '');
    if (parsed.files && parsed.files.length) {
      parsed.files.forEach(function (f) {
        downloadBlob(String(f.path || 'file.txt').split('/').pop(), f.content || '', mimeFor(f.path));
      });
      showToast('Downloaded ' + parsed.files.length + ' project file(s) + .md');
      return;
    }
    const re = /```([a-zA-Z0-9_#.+-]*)[ \t]*\r?\n([\s\S]*?)```/g;
    let m, i = 0;
    while ((m = re.exec(String(text || ''))) !== null) {
      i++;
      const ext = (m[1] || 'txt').replace(/[^a-z0-9]+/gi, '') || 'txt';
      downloadBlob('snippet-' + i + '.' + ext, m[2] || '');
    }
    showToast(i ? ('Downloaded ' + i + ' code snippet(s) + .md') : 'Downloaded Markdown');
  }

  global.FamRich = {
    esc: esc,
    toast: showToast,
    renderMd: renderMd,
    renderRich: renderRich,
    highlightCode: highlightCode,
    copyText: copyText,
    downloadBlob: downloadBlob,
    downloadTxt: downloadTxt,
    openPdf: openPdf,
    openSlides: openSlides,
    savePack: savePack,
    parsePack: parseFilesFromText,
    composePack: composePackDocument,
    livePack: ensurePack,
    openPackPreview: openPackPreview,
    openRawHtmlFullscreen: openRawHtmlFullscreen,
    snips: snips,
  };
})(window);
