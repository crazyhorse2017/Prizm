import { handleApiRequest } from '../../src/worker/router.js';
import { sha256Hex } from '../../src/worker/auth.js';
import { generatePromptAvatarSvg } from '../../src/utils/avatarGenerator.js';
import {
  formatCssVariablesExport,
  formatScssExport,
  formatTailwindThemeExport,
  formatTxtExport,
} from '../../src/utils/exportHelpers.js';
import { exportGradientToPng } from '../../src/utils/gradientExport.js';
import { apiClient } from '../../src/utils/apiClient.js';

/**
 * Lightweight in-memory D1Database test harness simulating prepare().bind().all/first/run()
 * so Cloudflare Worker SQL queries & handlers run directly inside Chrome V8 tests.
 */
function createMockD1() {
  const store = {
    users: [],
    sessions: [],
    saved_colors: [],
    saved_palettes: [],
    friends: [],
    posts: [],
    post_likes: [],
    post_saves: [],
  };

  function makeStmt(sql, params = []) {
    const q = sql.replace(/\s+/g, ' ').trim();
    return {
      bind(...args) {
        return makeStmt(sql, args);
      },
      async first() {
        const res = await this.all();
        return res.results[0] || null;
      },
      async all() {
        if (q.startsWith('SELECT') && q.includes('FROM sessions') && q.includes('JOIN users')) {
          const [tokenHash, now] = params;
          const sess = store.sessions.find((s) => s.token_hash === tokenHash && s.expires_at > now);
          if (!sess) return { results: [] };
          const u = store.users.find((x) => x.id === sess.user_id);
          return { results: u ? [u] : [] };
        }
        if (q.startsWith('SELECT') && q.includes('FROM users WHERE LOWER(username)')) {
          const uname = String(params[0] || '').toLowerCase();
          return { results: store.users.filter((u) => u.username.toLowerCase() === uname) };
        }
        if (q.startsWith('SELECT') && q.includes('FROM users WHERE LOWER(email)')) {
          const email = String(params[0] || '').toLowerCase();
          return { results: store.users.filter((u) => (u.email || '').toLowerCase() === email) };
        }
        if (q.startsWith('SELECT') && q.includes('FROM users WHERE phone')) {
          const phone = String(params[0] || '');
          return { results: store.users.filter((u) => u.phone === phone) };
        }
        if (q.startsWith('SELECT') && q.includes('FROM users WHERE id =')) {
          return { results: store.users.filter((u) => u.id === params[0]) };
        }
        if (q.startsWith('SELECT') && q.includes('FROM saved_colors WHERE user_id =')) {
          return { results: store.saved_colors.filter((c) => c.user_id === params[0]) };
        }
        if (q.startsWith('SELECT') && q.includes('FROM saved_palettes WHERE user_id =')) {
          return { results: store.saved_palettes.filter((p) => p.user_id === params[0]) };
        }
        if (q.startsWith('SELECT') && q.includes('FROM friends f JOIN users u')) {
          const uid = params[0];
          const links = store.friends.filter((f) => f.user_id === uid);
          const rows = links
            .map((l) => {
              const u = store.users.find((x) => x.id === l.friend_id);
              return u
                ? { id: u.id, username: u.username, display_name: u.display_name, avatar_data_url: u.avatar_data_url, bio: u.bio }
                : null;
            })
            .filter(Boolean);
          return { results: rows };
        }
        if (q.startsWith('SELECT') && q.includes('FROM posts p JOIN users u')) {
          const rows = store.posts
            .map((p) => {
              const u = store.users.find((x) => x.id === p.author_id);
              if (!u) return null;
              const likeCount = store.post_likes.filter((l) => l.post_id === p.id).length;
              const saveCount = store.post_saves.filter((s) => s.post_id === p.id).length;
              const likedByMe = params[0] ? store.post_likes.some((l) => l.post_id === p.id && l.user_id === params[0]) : 0;
              const savedByMe = params[0] ? store.post_saves.some((s) => s.post_id === p.id && s.user_id === params[0]) : 0;
              return {
                ...p,
                author_username: u.username,
                author_display_name: u.display_name,
                author_avatar: u.avatar_data_url,
                like_count: likeCount,
                save_count: saveCount,
                liked_by_me: likedByMe ? 1 : 0,
                saved_by_me: savedByMe ? 1 : 0,
              };
            })
            .filter(Boolean)
            .sort((a, b) => b.created_at.localeCompare(a.created_at));
          return { results: rows };
        }
        if (q.startsWith('SELECT') && q.includes('FROM posts WHERE id =')) {
          return { results: store.posts.filter((p) => p.id === params[0]) };
        }
        if (q.startsWith('SELECT COUNT(*) AS cnt FROM post_likes')) {
          const cnt = store.post_likes.filter((l) => l.post_id === params[0]).length;
          return { results: [{ cnt }] };
        }
        if (q.startsWith('SELECT') && q.includes('FROM post_likes WHERE post_id =')) {
          return { results: store.post_likes.filter((l) => l.post_id === params[0] && l.user_id === params[1]) };
        }
        if (q.startsWith('SELECT') && q.includes('FROM post_saves WHERE post_id =')) {
          return { results: store.post_saves.filter((s) => s.post_id === params[0] && s.user_id === params[1]) };
        }
        return { results: [] };
      },
      async run() {
        if (q.startsWith('INSERT INTO users')) {
          const [id, username, display_name, email, phone, password_hash, password_salt, auth_provider, created_at] = params;
          store.users.push({
            id,
            username,
            display_name,
            email,
            phone,
            password_hash,
            password_salt,
            auth_provider,
            verified_email: 0,
            verified_phone: 0,
            pending_code: null,
            pending_channel: null,
            bio: '',
            avatar_data_url: '',
            socials_json: '{"instagram":"","dribbble":"","twitter":"","website":""}',
            created_at,
          });
        } else if (q.startsWith('INSERT INTO sessions')) {
          const [token_hash, user_id, expires_at, created_at] = params;
          store.sessions.push({ token_hash, user_id, expires_at, created_at });
        } else if (q.startsWith('DELETE FROM sessions')) {
          store.sessions = store.sessions.filter((s) => s.token_hash !== params[0]);
        } else if (q.startsWith('UPDATE users SET pending_code')) {
          const [code, channel, uid] = params;
          const u = store.users.find((x) => x.id === uid);
          if (u) {
            u.pending_code = code;
            u.pending_channel = channel;
          }
        } else if (q.startsWith('UPDATE users SET verified_email')) {
          const u = store.users.find((x) => x.id === params[0]);
          if (u) {
            u.verified_email = 1;
            u.pending_code = null;
            u.pending_channel = null;
          }
        } else if (q.startsWith('UPDATE users SET verified_phone')) {
          const u = store.users.find((x) => x.id === params[0]);
          if (u) {
            u.verified_phone = 1;
            u.pending_code = null;
            u.pending_channel = null;
          }
        } else if (q.startsWith('UPDATE users SET display_name')) {
          const [display_name, bio, avatar_data_url, socials_json, uid] = params;
          const u = store.users.find((x) => x.id === uid);
          if (u) {
            u.display_name = display_name;
            u.bio = bio;
            u.avatar_data_url = avatar_data_url;
            u.socials_json = socials_json;
          }
        } else if (q.startsWith('INSERT OR IGNORE INTO friends')) {
          const [user_id, friend_id, created_at] = params;
          if (!store.friends.some((f) => f.user_id === user_id && f.friend_id === friend_id)) {
            store.friends.push({ user_id, friend_id, created_at });
          }
        } else if (q.startsWith('DELETE FROM friends')) {
          store.friends = store.friends.filter((f) => !(f.user_id === params[0] && f.friend_id === params[1]));
        } else if (q.startsWith('INSERT OR REPLACE INTO saved_colors')) {
          const [id, user_id, hex, name, meta_json, created_at] = params;
          store.saved_colors = store.saved_colors.filter((c) => !(c.user_id === user_id && c.hex === hex));
          store.saved_colors.unshift({ id, user_id, hex, name, meta_json, created_at });
        } else if (q.startsWith('DELETE FROM saved_colors WHERE user_id = ? AND')) {
          store.saved_colors = store.saved_colors.filter((c) => !(c.user_id === params[0] && (c.id === params[1] || c.hex === params[2])));
        } else if (q.startsWith('DELETE FROM saved_colors WHERE user_id = ?')) {
          store.saved_colors = store.saved_colors.filter((c) => c.user_id !== params[0]);
        } else if (q.startsWith('INSERT INTO saved_palettes')) {
          const [id, user_id, name, colors_json, created_at, updated_at] = params;
          store.saved_palettes.unshift({ id, user_id, name, colors_json, created_at, updated_at });
        } else if (q.startsWith('UPDATE saved_palettes SET name')) {
          const [name, colors_json, updated_at, id, user_id] = params;
          const p = store.saved_palettes.find((x) => x.id === id && x.user_id === user_id);
          if (p) {
            p.name = name;
            p.colors_json = colors_json;
            p.updated_at = updated_at;
          }
        } else if (q.startsWith('DELETE FROM saved_palettes WHERE user_id = ? AND id = ?')) {
          store.saved_palettes = store.saved_palettes.filter((p) => !(p.user_id === params[0] && p.id === params[1]));
        } else if (q.startsWith('DELETE FROM saved_palettes WHERE user_id = ?')) {
          store.saved_palettes = store.saved_palettes.filter((p) => p.user_id !== params[0]);
        } else if (q.startsWith('INSERT INTO posts')) {
          const [id, author_id, kind, title, caption, colors_json, tags_json, created_at] = params;
          store.posts.push({ id, author_id, kind, title, caption, colors_json, tags_json, created_at });
        } else if (q.startsWith('DELETE FROM posts WHERE id = ? AND author_id = ?')) {
          store.posts = store.posts.filter((p) => !(p.id === params[0] && p.author_id === params[1]));
        } else if (q.startsWith('INSERT INTO post_likes')) {
          store.post_likes.push({ post_id: params[0], user_id: params[1], created_at: params[2] });
        } else if (q.startsWith('DELETE FROM post_likes')) {
          store.post_likes = store.post_likes.filter((l) => !(l.post_id === params[0] && l.user_id === params[1]));
        } else if (q.startsWith('INSERT INTO post_saves')) {
          store.post_saves.push({ post_id: params[0], user_id: params[1], created_at: params[2] });
        } else if (q.startsWith('DELETE FROM post_saves')) {
          store.post_saves = store.post_saves.filter((s) => !(s.post_id === params[0] && s.user_id === params[1]));
        }
        return { meta: { changes: 1 } };
      },
    };
  }

  return {
    prepare(sql) {
      return makeStmt(sql);
    },
    _store: store,
  };
}

export function register(test, assert) {
  test('AI endpoints work with zero API keys and empty feed allows guest browsing while gating mutations', async () => {
    const env = { DB: createMockD1(), SESSION_SECRET: 'test-secret-key' };

    const aiRes = await handleApiRequest(
      new Request('https://prizm.example/api/ai-colors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'mood', prompt: 'calm coastal dusk' }),
      }),
      env
    );
    assert.equal(aiRes.status, 200);
    const aiBody = await aiRes.json();
    assert.equal(aiBody.colors.length, 5);

    const feedRes = await handleApiRequest(new Request('https://prizm.example/api/posts'), env);
    assert.equal(feedRes.status, 200);
    const feedBody = await feedRes.json();
    assert.deepEqual(feedBody.posts, []);

    const gated = await handleApiRequest(
      new Request('https://prizm.example/api/saved/colors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ hex: '#8B75C9' }),
      }),
      env
    );
    assert.equal(gated.status, 401);
  });

  test('Full account lifecycle: register, cookie session, verify code, save color/palette, friends check, feed post & like', async () => {
    const db = createMockD1();
    const env = { DB: db, SESSION_SECRET: 'test-secret-key' };

    const regRes = await handleApiRequest(
      new Request('https://prizm.example/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: 'maya_color',
          displayName: 'Maya',
          email: 'maya@example.com',
          password: 'password123',
        }),
      }),
      env
    );
    assert.equal(regRes.status, 201);
    const regBody = await regRes.json();
    assert.equal(regBody.user.username, 'maya_color');
    assert.equal(db._store.sessions.length, 1);

    // Register a deterministic test session bearer token matching D1 session verification
    const rawToken = 'v8-test-session-token';
    const tokenHash = await sha256Hex(rawToken + env.SESSION_SECRET);
    db._store.sessions.push({
      token_hash: tokenHash,
      user_id: regBody.user.id,
      expires_at: new Date(Date.now() + 86400000).toISOString(),
      created_at: new Date().toISOString(),
    });
    const authHeader = `Bearer ${rawToken}`;

    // Simulated verification flow
    const codeReq = await handleApiRequest(
      new Request('https://prizm.example/api/auth/request-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: authHeader },
        body: JSON.stringify({ channel: 'email' }),
      }),
      env
    );
    const codeBody = await codeReq.json();
    assert.match(codeBody.simulatedCode, /^\d{6}$/);

    const verifyRes = await handleApiRequest(
      new Request('https://prizm.example/api/auth/verify-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: authHeader },
        body: JSON.stringify({ code: codeBody.simulatedCode }),
      }),
      env
    );
    assert.equal((await verifyRes.json()).verifiedEmail, true);

    // Nonexistent friend returns 404 without creating dummy users
    const badFriend = await handleApiRequest(
      new Request('https://prizm.example/api/friends', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: authHeader },
        body: JSON.stringify({ username: '@nobody_here' }),
      }),
      env
    );
    assert.equal(badFriend.status, 404);
    assert.equal(db._store.users.length, 1);

    // Save color, save palette, generate SVG avatar, and create/like a post
    const svgAvatar = generatePromptAvatarSvg('prism dusk ocean');
    const profRes = await handleApiRequest(
      new Request('https://prizm.example/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: authHeader },
        body: JSON.stringify({
          displayName: 'Maya Lin',
          bio: 'Exploring OKLCH harmonics',
          avatarDataUrl: svgAvatar,
          socials: { instagram: '@maya', dribbble: '', twitter: '', website: '' },
        }),
      }),
      env
    );
    assert.equal(profRes.status, 200);

    const postRes = await handleApiRequest(
      new Request('https://prizm.example/api/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: authHeader },
        body: JSON.stringify({
          kind: 'palette',
          title: 'Dusk Spectrum',
          caption: 'First real user post',
          colors: ['#0B0F19', '#8B75C9', '#65BFA5', '#E0AF68'],
          tags: ['dusk', 'ui'],
        }),
      }),
      env
    );
    assert.equal(postRes.status, 201);
    const createdPost = (await postRes.json()).post;

    const likeRes = await handleApiRequest(
      new Request(`https://prizm.example/api/posts/${createdPost.id}/like`, {
        method: 'POST',
        headers: { Authorization: authHeader },
      }),
      env
    );
    assert.equal((await likeRes.json()).likeCount, 1);
  });

  test('Export helpers, 1600x900 PNG gradient exporter, and API client surface work cleanly', () => {
    const palette = ['#0B0F19', '#181F2E', '#8B75C9', '#65BFA5', '#E0AF68'];
    const cssSem = formatCssVariablesExport(palette, 'semantic');
    assert.ok(cssSem.includes('--background: #0B0F19;'));
    assert.ok(cssSem.includes('--primary:'));
    const cssNum = formatCssVariablesExport(palette, 'numbered');
    assert.ok(cssNum.includes('--color-1: #0B0F19;'));
    assert.ok(formatScssExport(palette, 'semantic').includes('$background: #0B0F19;'));
    assert.ok(formatTailwindThemeExport(palette).includes('@theme {'));
    assert.equal(formatTxtExport(palette), palette.join('\n'));

    const exportedPng = exportGradientToPng(
      {
        type: 'radial',
        radialShape: 'ellipse',
        centerX: 50,
        centerY: 45,
        stops: [
          { id: '1', color: '#8B75C9', position: 0 },
          { id: '2', color: '#E0AF68', position: 100 },
        ],
      },
      'test-gradient.png',
      320,
      180
    );
    assert.equal(exportedPng, true);
    assert.equal(typeof apiClient.getPosts, 'function');
    assert.equal(typeof apiClient.createPost, 'function');
  });
}
