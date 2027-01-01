/* Client-side UI companion for cms.ralex.page server-side RBAC.
 * Hides locked CMS pages, collections, singletons, empty groups, and media libraries before Sveltia CMS
 * parses config.yml, redirects default media_folder away from locked image folders, and surfaces a
 * direct Form Submissions Inbox button when authorized.
 * True security is always enforced server-side by cms.ralex.page. */
(() => {
  const SEALED_PREFIX = 'ghs_rbac_';
  const RELOAD_FLAG = 'sveltia_rbac_reloaded';
  const FILTERABLE_PARENTS = new Set(['collections', 'singletons', 'asset_collections']);

  const getStoredUser = () => {
    try {
      const raw = localStorage.getItem('sveltia-cms.user');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  };

  const findBlockEnd = (lines, startIdx, itemIndent) => {
    let end = startIdx + 1;
    while (end < lines.length) {
      const next = lines[end];
      if (next.trim() === '' || next.trim().startsWith('#')) {
        end += 1;
        continue;
      }
      const nextIndent = next.match(/^(\s*)/)[1].length;
      if (nextIndent <= itemIndent) break;
      end += 1;
    }
    return end;
  };

  const filterConfigYaml = (yamlText, policy) => {
    const lockedSet = new Set(policy.locked_features || []);
    const hasEol = yamlText.includes('\r\n');
    const eol = hasEol ? '\r\n' : '\n';
    const lines = yamlText.split(/\r?\n/);

    // Pass 1: Filter items ONLY directly under collections / singletons / asset_collections
    // (never touching fields inside collections, and descending into collection_groups).
    const pass1 = [];
    const keyStack = [];
    let i = 0;
    while (i < lines.length) {
      const line = lines[i];
      const trimmed = line.trim();
      if (trimmed === '' || trimmed.startsWith('#')) {
        pass1.push(line);
        i += 1;
        continue;
      }

      const indent = line.match(/^(\s*)/)[1].length;
      const listNameMatch = line.match(/^(\s*)-\s+name:\s*["']?([^"'\s#]+)["']?\s*(?:#.*)?$/);

      if (listNameMatch) {
        while (keyStack.length > 0 && keyStack[keyStack.length - 1].indent >= indent) {
          keyStack.pop();
        }
        const parentKey = keyStack.length > 0 ? keyStack[keyStack.length - 1].key : '';
        const itemName = listNameMatch[2];

        if (FILTERABLE_PARENTS.has(parentKey)) {
          const end = findBlockEnd(lines, i, indent);
          if (lockedSet.has(itemName)) {
            i = end;
            continue;
          }

          const block = lines.slice(i, end);
          const childIndent = ' '.repeat(indent + 2);
          const folderRe = new RegExp(`^${childIndent}folder:`);
          const createRe = new RegExp(`^${childIndent}create:\\s*`);
          const deleteRe = new RegExp(`^${childIndent}delete:\\s*`);

          if (parentKey === 'collections' && block.some((b) => folderRe.test(b))) {
            let hasCreate = false;
            let hasDelete = false;
            const patched = block.map((b) => {
              if (createRe.test(b)) {
                hasCreate = true;
                return policy.can_create === false ? `${childIndent}create: false` : b;
              }
              if (deleteRe.test(b)) {
                hasDelete = true;
                return policy.can_delete === false ? `${childIndent}delete: false` : b;
              }
              return b;
            });
            if (policy.can_create === false && !hasCreate) patched.splice(1, 0, `${childIndent}create: false`);
            if (policy.can_delete === false && !hasDelete) patched.splice(1, 0, `${childIndent}delete: false`);
            pass1.push(...patched);
          } else {
            pass1.push(...block);
          }
          i = end;
          continue;
        }

        // For collection_groups items (or other lists), keep the line and descend into children
        pass1.push(line);
        i += 1;
        continue;
      }

      const keyMatch = line.match(/^(\s*)([a-zA-Z0-9_-]+):\s*(?:#.*)?$/);
      if (keyMatch) {
        while (keyStack.length > 0 && keyStack[keyStack.length - 1].indent >= indent) {
          keyStack.pop();
        }
        keyStack.push({ indent, key: keyMatch[2] });
      } else if (!trimmed.startsWith('-')) {
        while (keyStack.length > 0 && keyStack[keyStack.length - 1].indent >= indent) {
          keyStack.pop();
        }
      }

      pass1.push(line);
      i += 1;
    }

    // Pass 2: Turn emptied collections/singletons/asset_collections sections into `key: []`
    const pass2 = [];
    for (let k = 0; k < pass1.length; k += 1) {
      const line = pass1[k];
      const secMatch = line.match(/^(\s*)(collections|singletons|asset_collections):\s*$/);
      if (secMatch) {
        const secIndent = secMatch[1].length;
        let nextIdx = k + 1;
        while (nextIdx < pass1.length && (pass1[nextIdx].trim() === '' || pass1[nextIdx].trim().startsWith('#'))) {
          nextIdx += 1;
        }
        const nextLine = pass1[nextIdx];
        const hasChild = nextLine && nextLine.match(/^(\s*)/)[1].length > secIndent;
        if (!hasChild) {
          pass2.push(`${secMatch[1]}${secMatch[2]}: []`);
          continue;
        }
      }
      pass2.push(line);
    }

    // Pass 3: Remove collection_groups entries whose collections/singletons are all empty
    const pass3 = [];
    let inGroups = false;
    let groupsIndent = -1;
    let g = 0;
    while (g < pass2.length) {
      const line = pass2[g];
      const trimmed = line.trim();
      if (trimmed === '' || trimmed.startsWith('#')) {
        pass3.push(line);
        g += 1;
        continue;
      }
      const indent = line.match(/^(\s*)/)[1].length;
      if (/^\s*collection_groups:\s*$/.test(line)) {
        inGroups = true;
        groupsIndent = indent;
        pass3.push(line);
        g += 1;
        continue;
      }
      if (inGroups && indent <= groupsIndent) {
        inGroups = false;
      }
      if (inGroups && /^\s*-\s+name:/.test(line) && indent === groupsIndent + 2) {
        const end = findBlockEnd(pass2, g, indent);
        const block = pass2.slice(g, end);
        const childIndent = ' '.repeat(indent + 2);
        const hasNonEmptySection = block.some(
          (b) =>
            new RegExp(`^${childIndent}(collections|singletons):\\s*$`).test(b) ||
            new RegExp(`^${childIndent}(collections|singletons):\\s*\\[(?!\\])`).test(b),
        );
        if (!hasNonEmptySection) {
          g = end;
          continue;
        }
        pass3.push(...block);
        g = end;
        continue;
      }
      pass3.push(line);
      g += 1;
    }

    // Pass 4: If default site media library is locked, redirect top-level media_folder/public_folder
    // to the first remaining open asset_collection so the editor defaults to the allowed folder.
    let resultLines = pass3;
    if (
      lockedSet.has('_media_images') ||
      lockedSet.has('_media_general') ||
      lockedSet.has('_media_screenshots')
    ) {
      const assetIdx = pass3.findIndex((l) => /^asset_collections:\s*$/.test(l));
      if (assetIdx !== -1) {
        const assetEnd = findBlockEnd(pass3, assetIdx, 0);
        const assetBlock = pass3.slice(assetIdx + 1, assetEnd);
        const mfLine = assetBlock.find((l) => /^\s+media_folder:\s*\S+/.test(l));
        const pfLine = assetBlock.find((l) => /^\s+public_folder:\s*\S+/.test(l));
        if (mfLine && pfLine) {
          const newMf = mfLine.replace(/^\s+media_folder:\s*/, '').trim();
          const newPf = pfLine.replace(/^\s+public_folder:\s*/, '').trim();
          resultLines = pass3.map((l) => {
            if (/^media_folder:\s*/.test(l)) return `media_folder: ${newMf}`;
            if (/^public_folder:\s*/.test(l)) return `public_folder: ${newPf}`;
            return l;
          });
        }
      }
    }

    return resultLines.join(eol);
  };

  const computeParentHash = (rawHash) => {
    const clean = String(rawHash || '').replace(/^#/, '').split('?')[0].replace(/\/+$/, '');
    if (!clean || clean === '/' || clean === '/collections') return '#/collections';
    if (/^\/collections\/_singletons(\/|$)/.test(clean)) return '#/collections';
    const colEntry = clean.match(/^\/collections\/([^/]+)\/(?:entries|new|files)(\/|$)/);
    if (colEntry) return `#/collections/${colEntry[1]}`;
    const colSub = clean.match(/^\/collections\/([^/]+)\/.+/);
    if (colSub) return `#/collections/${colSub[1]}`;
    if (/^\/collections\/[^/]+$/.test(clean)) return '#/collections';
    const assetSub = clean.match(/^\/assets\/([^/]+)\/.+/);
    if (assetSub) return `#/assets/${assetSub[1]}`;
    if (/^\/assets\/.+/.test(clean)) return '#/assets';
    if (/^\/admin\/.+/.test(clean)) return '#/admin';
    if (/^\/(settings|search|workflow)\/.+/.test(clean)) return `#/${clean.split('/')[1]}`;
    return '#/collections';
  };

  if (typeof globalThis !== 'undefined' && typeof process !== 'undefined' && process.versions?.node) {
    globalThis.__sveltiaFilterConfigYaml = filterConfigYaml;
    globalThis.__sveltiaComputeParentHash = computeParentHash;
    return;
  }

  // --- Reliable Back-Button & History Navigation Guard for Sveltia CMS ---
  // Fixes cases where Sveltia's `window.navigation.back()` / `history.back()` inside
  // `document.startViewTransition` (or alongside `live_preview` iframes) fails to leave
  // an entry/singleton editor or fires `popstate` without `hashchange`.
  (() => {
    let lastHandledHref = window.location.href;
    const origPushState = window.history.pushState.bind(window.history);
    const origReplaceState = window.history.replaceState.bind(window.history);

    window.history.pushState = function patchedPushState(...args) {
      const res = origPushState(...args);
      lastHandledHref = window.location.href;
      return res;
    };
    window.history.replaceState = function patchedReplaceState(...args) {
      const res = origReplaceState(...args);
      lastHandledHref = window.location.href;
      return res;
    };

    window.addEventListener('hashchange', () => {
      lastHandledHref = window.location.href;
    });

    const syncMissedHashChange = () => {
      const prev = lastHandledHref;
      setTimeout(() => {
        const cur = window.location.href;
        if (cur !== prev && lastHandledHref === prev) {
          lastHandledHref = cur;
          try { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Shift', bubbles: false })); } catch {}
          window.dispatchEvent(new HashChangeEvent('hashchange', { oldURL: prev, newURL: cur }));
        }
      }, 30);
    };

    window.addEventListener('popstate', syncMissedHashChange);
    try {
      window.navigation?.addEventListener?.('currententrychange', syncMissedHashChange);
    } catch {}

    const forceNavigateHash = (targetHash) => {
      const oldURL = window.location.href;
      const base = `${window.location.origin}${window.location.pathname}${window.location.search}`;
      const newURL = `${base}${targetHash}`;
      if (window.location.hash === targetHash) return;
      // Nudge Sveltia's keydown listener to skip any wedged ViewTransition before changing route
      try { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Shift', bubbles: false })); } catch {}
      origPushState({ from: oldURL }, '', newURL);
      lastHandledHref = newURL;
      window.dispatchEvent(new HashChangeEvent('hashchange', { oldURL, newURL }));
      setTimeout(() => {
        if (window.location.hash !== targetHash) {
          window.location.hash = targetHash;
        }
      }, 80);
    };

    const BACK_BTN_SELECTOR = [
      'button.back',
      'button[aria-label="Cancel Editing"]',
      'button[aria-label="Back"]',
      'button[aria-label^="Back to "]',
    ].join(', ');

    const findBackButton = (ev) => {
      const path = typeof ev.composedPath === 'function' ? ev.composedPath() : [ev.target];
      for (const node of path) {
        if (!node || node.nodeType !== 1) continue;
        if (typeof node.matches === 'function' && node.matches(BACK_BTN_SELECTOR)) return node;
        if (typeof node.closest === 'function') {
          const hit = node.closest(BACK_BTN_SELECTOR);
          if (hit) return hit;
        }
      }
      return null;
    };

    document.addEventListener(
      'click',
      (ev) => {
        const btn = findBackButton(ev);
        if (!btn || btn.disabled) return;
        // Never interfere with modal/dialog close buttons
        if (btn.closest && btn.closest('dialog, [role="dialog"], [role="alertdialog"]')) return;

        const startHash = window.location.hash;
        const parentHash = computeParentHash(startHash);
        if (!startHash || parentHash === startHash) return;

        // Clear any stuck ViewTransition before Sveltia's own Back handler runs
        try { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Shift', bubbles: false })); } catch {}

        // Let Sveltia's own Back handler run first; if still stuck on the same route after 140ms,
        // force-navigate cleanly to the parent collection/list view.
        setTimeout(() => {
          if (window.location.hash !== startHash) return;
          if (document.querySelector('dialog[open], [role="alertdialog"]')) return;
          forceNavigateHash(parentHash);
        }, 140);
      },
      true,
    );
  })();

  const origFetch = window.fetch.bind(window);
  let loadedUnfiltered = false;
  let detectedBaseUrl = '';
  const ROLE_CACHE_KEY = 'sveltia_cms_base_role';

  const mountFloatingBar = ({ baseUrl, isAdmin = false, policy = null }) => {
    const mount = () => {
      const existing = document.getElementById('sveltia-rbac-bar');
      if (existing) existing.remove();
      if (!baseUrl) return;

      const cleanBase = baseUrl.replace(/\/+$/, '');
      const subTypes = Array.isArray(policy?.allowed_submission_types) ? policy.allowed_submission_types : [];
      const showSubs = isAdmin || subTypes.length > 0;
      const showPill = Boolean(policy?.restricted);
      if (!showSubs && !isAdmin && !showPill) return;

      const bar = document.createElement('div');
      bar.id = 'sveltia-rbac-bar';
      Object.assign(bar.style, {
        position: 'fixed',
        bottom: '12px',
        right: '14px',
        zIndex: '99999',
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        font: '12px/1.4 -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
      });

      if (showSubs) {
        const link = document.createElement('a');
        link.href = `${cleanBase}/submissions`;
        link.target = '_blank';
        link.rel = 'noopener';
        link.textContent =
          !isAdmin && subTypes.length === 1 && subTypes[0] === 'employment-application'
            ? '📋 View Job Applications ↗'
            : '📬 Form Submissions ↗';
        Object.assign(link.style, {
          padding: '6px 12px',
          borderRadius: '999px',
          background: '#2563eb',
          color: '#ffffff',
          textDecoration: 'none',
          fontWeight: '600',
          boxShadow: '0 6px 18px rgba(37, 99, 235, 0.35)',
        });
        bar.appendChild(link);
      }

      if (isAdmin) {
        const adminOrigin = new URL(cleanBase).origin;
        const adminLink = document.createElement('a');
        adminLink.href = `${adminOrigin}/rbac/admin`;
        adminLink.target = '_blank';
        adminLink.rel = 'noopener';
        adminLink.textContent = '🛡️ Roles & Locks ↗';
        Object.assign(adminLink.style, {
          padding: '6px 12px',
          borderRadius: '999px',
          background: 'rgba(17, 21, 32, 0.92)',
          color: '#e2e8f0',
          border: '1px solid rgba(148, 163, 184, 0.4)',
          textDecoration: 'none',
          fontWeight: '600',
          boxShadow: '0 6px 18px rgba(0, 0, 0, 0.25)',
        });
        bar.appendChild(adminLink);
      } else if (showPill) {
        const pill = document.createElement('div');
        pill.textContent = `${policy.role_name || 'Restricted'} · ${(policy.open_features || []).length} open`;
        Object.assign(pill.style, {
          padding: '5px 11px',
          borderRadius: '999px',
          background: 'rgba(17, 21, 32, 0.92)',
          color: '#bfdbfe',
          border: '1px solid rgba(59, 130, 246, 0.45)',
          pointerEvents: 'none',
        });
        bar.appendChild(pill);
      }

      document.body.appendChild(bar);
    };
    if (document.body) mount();
    else document.addEventListener('DOMContentLoaded', mount, { once: true });
  };

  window.fetch = async (input, init) => {
    const urlStr = typeof input === 'string' ? input : input instanceof Request ? input.url : String(input);
    const resp = await origFetch(input, init);

    if (/(?:^|\/)config\.yml(?:\?|$)/.test(urlStr) && resp.ok) {
      const yamlText = await resp.text();
      const baseMatch = yamlText.match(/^\s+base_url:\s*(\S+)/m);
      if (baseMatch) detectedBaseUrl = baseMatch[1].replace(/\/+$/, '');

      const user = getStoredUser();
      const token = user?.token;
      if (typeof token === 'string' && token.startsWith(SEALED_PREFIX) && detectedBaseUrl) {
        try {
          const polResp = await origFetch(`${detectedBaseUrl}/rbac/my-policy`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (polResp.ok) {
            const policy = await polResp.json();
            if (policy?.restricted) {
              sessionStorage.removeItem(RELOAD_FLAG);
              mountFloatingBar({ baseUrl: detectedBaseUrl, isAdmin: false, policy });
              const filtered = filterConfigYaml(yamlText, policy);
              return new Response(filtered, {
                status: resp.status,
                statusText: resp.statusText,
                headers: resp.headers,
              });
            }
          }
        } catch {}
        return new Response(yamlText, { status: resp.status, statusText: resp.statusText, headers: resp.headers });
      }

      loadedUnfiltered = true;
      if (!user) {
        try { localStorage.removeItem(ROLE_CACHE_KEY); } catch {}
      } else if (localStorage.getItem(ROLE_CACHE_KEY) === 'admin' && detectedBaseUrl) {
        mountFloatingBar({ baseUrl: detectedBaseUrl, isAdmin: true });
      }
      return new Response(yamlText, { status: resp.status, statusText: resp.statusText, headers: resp.headers });
    }

    if (/\/v1\/auth\/sign-out(?:\?|$)/.test(urlStr)) {
      try { localStorage.removeItem(ROLE_CACHE_KEY); } catch {}
      document.getElementById('sveltia-rbac-bar')?.remove();
    }

    if (/\/v1\/auth\/(?:session|token|sign-in)(?:\?|$)/.test(urlStr) && resp.ok) {
      try {
        const cloned = await resp.clone().json();
        const tok = cloned?.git?.token || cloned?.access_token;
        const role = cloned?.user?.role;
        if (role) localStorage.setItem(ROLE_CACHE_KEY, String(role));

        if (typeof tok === 'string' && tok.startsWith(SEALED_PREFIX)) {
          if (loadedUnfiltered && !sessionStorage.getItem(RELOAD_FLAG)) {
            sessionStorage.setItem(RELOAD_FLAG, '1');
            setTimeout(() => window.location.reload(), 250);
          }
        } else if (role === 'admin' && detectedBaseUrl) {
          mountFloatingBar({ baseUrl: detectedBaseUrl, isAdmin: true });
        }
      } catch {}
    }

    return resp;
  };
})();
