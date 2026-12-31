/* Client-side UI companion for cms.ralex.page server-side RBAC.
 * Hides locked CMS pages, collections, singletons, and media libraries from restricted users'
 * sidebar before Sveltia CMS parses config.yml. True security is always enforced server-side
 * by the sealed-token RBAC proxy on cms.ralex.page. */
(() => {
  const SEALED_PREFIX = 'ghs_rbac_';
  const RELOAD_FLAG = 'sveltia_rbac_reloaded';

  const getStoredUser = () => {
    try {
      const raw = localStorage.getItem('sveltia-cms.user');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  };

  /**
   * Indentation-aware YAML list-item filter for Sveltia CMS config.yml.
   * Removes any collection/singleton/asset_collection item whose `name:` is in `lockedSet`,
   * removes empty collection_groups, and enforces create: false / delete: false when restricted.
   */
  const filterConfigYaml = (yamlText, policy) => {
    const lockedSet = new Set(policy.locked_features || []);
    const hasEol = yamlText.includes('\r\n');
    const eol = hasEol ? '\r\n' : '\n';
    const lines = yamlText.split(/\r?\n/);

    // Pass 1: remove list items matching `^\s*-\s+name:\s*<lockedId>` and all indented child lines
    const pass1 = [];
    let i = 0;
    while (i < lines.length) {
      const line = lines[i];
      const m = line.match(/^(\s*)-\s+name:\s*["']?([^"'\s#]+)["']?\s*(?:#.*)?$/);
      if (m) {
        const itemIndent = m[1].length;
        const itemName = m[2];
        // Collect full block belonging to this list item
        let end = i + 1;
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

        if (lockedSet.has(itemName)) {
          i = end;
          continue;
        }

        // Keep item, optionally enforcing create: false / delete: false on folder collections
        const block = lines.slice(i, end);
        const hasFolder = block.some((b) => /^\s+folder:/.test(b));
        if (hasFolder) {
          const childIndent = ' '.repeat(itemIndent + 2);
          let hasCreate = false;
          let hasDelete = false;
          const patched = block.map((b) => {
            if (/^\s+create:\s*/.test(b)) {
              hasCreate = true;
              return policy.can_create === false ? `${childIndent}create: false` : b;
            }
            if (/^\s+delete:\s*/.test(b)) {
              hasDelete = true;
              return policy.can_delete === false ? `${childIndent}delete: false` : b;
            }
            return b;
          });
          if (policy.can_create === false && !hasCreate) {
            patched.splice(1, 0, `${childIndent}create: false`);
          }
          if (policy.can_delete === false && !hasDelete) {
            patched.splice(1, 0, `${childIndent}delete: false`);
          }
          pass1.push(...patched);
        } else {
          pass1.push(...block);
        }
        i = end;
        continue;
      }
      pass1.push(line);
      i += 1;
    }

    // Pass 2: clean up empty `collections:`, `singletons:`, or `asset_collections:` keys
    // so Sveltia never receives `collections: null`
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

    return pass2.join(eol);
  };

  // Export for Node unit testing if available
  if (typeof globalThis !== 'undefined' && typeof process !== 'undefined' && process.versions?.node) {
    globalThis.__sveltiaFilterConfigYaml = filterConfigYaml;
    return;
  }

  const origFetch = window.fetch.bind(window);
  let loadedUnfiltered = false;

  const showRoleBadge = (policy) => {
    const mount = () => {
      if (document.getElementById('sveltia-rbac-pill')) return;
      const pill = document.createElement('div');
      pill.id = 'sveltia-rbac-pill';
      pill.textContent = `${policy.role_name || 'Restricted Access'} · ${(policy.open_features || []).length} open`;
      Object.assign(pill.style, {
        position: 'fixed',
        bottom: '10px',
        right: '12px',
        zIndex: '99999',
        padding: '4px 10px',
        borderRadius: '999px',
        font: '11px/1.4 system-ui, sans-serif',
        background: 'rgba(22, 27, 38, 0.92)',
        color: '#b8d0ff',
        border: '1px solid rgba(91, 140, 255, 0.45)',
        pointerEvents: 'none',
      });
      document.body.appendChild(pill);
    };
    if (document.body) mount();
    else document.addEventListener('DOMContentLoaded', mount, { once: true });
  };

  window.fetch = async (input, init) => {
    const urlStr = typeof input === 'string' ? input : input instanceof Request ? input.url : String(input);
    const resp = await origFetch(input, init);

    // 1. Intercept config.yml load to filter locked pages/features for restricted users
    if (/(?:^|\/)config\.yml(?:\?|$)/.test(urlStr) && resp.ok) {
      const user = getStoredUser();
      const token = user?.token;
      if (typeof token === 'string' && token.startsWith(SEALED_PREFIX)) {
        const yamlText = await resp.text();
        const baseMatch = yamlText.match(/^\s+base_url:\s*(\S+)/m);
        if (baseMatch) {
          try {
            const polResp = await origFetch(`${baseMatch[1].replace(/\/+$/, '')}/rbac/my-policy`, {
              headers: { Authorization: `Bearer ${token}` },
            });
            if (polResp.ok) {
              const policy = await polResp.json();
              if (policy?.restricted) {
                sessionStorage.removeItem(RELOAD_FLAG);
                showRoleBadge(policy);
                const filtered = filterConfigYaml(yamlText, policy);
                return new Response(filtered, {
                  status: resp.status,
                  statusText: resp.statusText,
                  headers: resp.headers,
                });
              }
            }
          } catch {
            // Fall through safely; server-side proxy still enforces all restrictions
          }
        }
        return new Response(yamlText, { status: resp.status, statusText: resp.statusText, headers: resp.headers });
      }
      loadedUnfiltered = true;
      return resp;
    }

    // 2. If a restricted user just signed in after config.yml loaded unfiltered, reload once so UI locks apply immediately
    if (
      loadedUnfiltered &&
      /\/v1\/auth\/(?:session|token)(?:\?|$)/.test(urlStr) &&
      resp.ok &&
      !sessionStorage.getItem(RELOAD_FLAG)
    ) {
      try {
        const cloned = await resp.clone().json();
        const tok = cloned?.git?.token || cloned?.access_token;
        if (typeof tok === 'string' && tok.startsWith(SEALED_PREFIX)) {
          sessionStorage.setItem(RELOAD_FLAG, '1');
          setTimeout(() => window.location.reload(), 250);
        }
      } catch {}
    }

    return resp;
  };
})();
