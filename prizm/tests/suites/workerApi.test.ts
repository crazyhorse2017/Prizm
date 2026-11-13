import { handleApiRequest } from '../../src/worker/router.ts';
import { sha256Hex } from '../../src/worker/auth.ts';
import { generatePromptAvatarSvg } from '../../src/utils/avatarGenerator.ts';
import {
  formatCssVariablesExport,
  formatScssExport,
  formatTailwindThemeExport,
  formatTxtExport,
} from '../../src/utils/exportHelpers.ts';
import { exportGradientToPng } from '../../src/utils/gradientExport.ts';
import { apiClient, createApiError, ApiError } from '../../src/utils/apiClient.ts';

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
    daily_color_history: [],
    ai_daily_usage: [],
    saved_payment_methods: [],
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
        if (q.startsWith('SELECT') && q.includes('FROM users WHERE LOWER(email)') && q.includes('AND id != ?')) {
          const email = String(params[0] || '').toLowerCase();
          const excludeId = params[1];
          return { results: store.users.filter((u) => (u.email || '').toLowerCase() === email && u.id !== excludeId) };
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
        if (q.startsWith('SELECT COUNT(*) AS cnt FROM saved_colors WHERE user_id =')) {
          const cnt = store.saved_colors.filter((c) => c.user_id === params[0]).length;
          return { results: [{ cnt }] };
        }
        if (q.startsWith('SELECT COUNT(*) AS cnt FROM saved_palettes WHERE user_id =')) {
          const cnt = store.saved_palettes.filter((p) => p.user_id === params[0]).length;
          return { results: [{ cnt }] };
        }
        if (q.startsWith('SELECT') && q.includes('FROM saved_colors WHERE user_id =') && q.includes('hex =')) {
          const [uid, hex] = params;
          const row = store.saved_colors.find((c) => c.user_id === uid && c.hex.toLowerCase() === String(hex || '').toLowerCase());
          return { results: row ? [row] : [] };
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
                ? {
                    id: u.id,
                    username: u.username,
                    display_name: u.display_name,
                    avatar_data_url: u.avatar_data_url,
                    bio: u.bio,
                    plan_tier: u.plan_tier,
                    premium_expires_at: u.premium_expires_at,
                    email: u.email,
                  }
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
                author_plan_tier: u.plan_tier,
                author_premium_expires_at: u.premium_expires_at,
                author_email: u.email,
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
        if (q.startsWith('SELECT') && q.includes('FROM daily_color_history WHERE pick_date =')) {
          const date = params[0];
          const row = store.daily_color_history.find((d) => d.pick_date === date);
          return { results: row ? [row] : [] };
        }
        if (q.startsWith('SELECT') && q.includes('FROM daily_color_history WHERE pick_date >')) {
          const cutoff = params[0];
          const rows = store.daily_color_history
            .filter((d) => d.pick_date > cutoff)
            .sort((a, b) => b.pick_date.localeCompare(a.pick_date));
          return { results: rows };
        }
        if (q.startsWith('SELECT') && q.includes('FROM daily_color_history WHERE pick_date <=')) {
          const today = params[0];
          const rows = store.daily_color_history
            .filter((d) => d.pick_date <= today)
            .sort((a, b) => b.pick_date.localeCompare(a.pick_date))
            .slice(0, 14);
          return { results: rows };
        }
        if (q.startsWith('SELECT') && q.includes('FROM ai_daily_usage WHERE user_id =') && q.includes('usage_date =')) {
          const [uid, udate] = params;
          const row = store.ai_daily_usage.find((a) => a.user_id === uid && a.usage_date === udate);
          return { results: row ? [row] : [] };
        }
        if (q.startsWith('SELECT') && q.includes('FROM saved_payment_methods WHERE user_id =')) {
          const uid = params[0];
          const rows = store.saved_payment_methods
            .filter((pm) => pm.user_id === uid)
            .sort((a, b) => b.created_at.localeCompare(a.created_at));
          return { results: rows };
        }
        return { results: [] };
      },
      async run() {
        if (q.startsWith('INSERT INTO users')) {
          const id = params[0];
          const username = params[1];
          const display_name = params[2];
          const email = params[3];
          const phone = params[4];
          const password_hash = params[5];
          const password_salt = params[6];
          const auth_provider = params[7];
          let plan_tier = 'free';
          let preferences_json = '{}';
          let premium_expires_at = null;
          let created_at = params[params.length - 1];
          if (params.length >= 10 && q.includes('plan_tier')) {
            plan_tier = params[8] || 'free';
            preferences_json = params[9] || '{}';
            premium_expires_at = params[10] || null;
            created_at = params[11] || params[params.length - 1];
          }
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
            plan_tier,
            preferences_json,
            premium_expires_at,
            created_at,
          });
        } else if (q.startsWith('INSERT INTO sessions')) {
          const [token_hash, user_id, expires_at, created_at] = params;
          store.sessions.push({ token_hash, user_id, expires_at, created_at });
        } else if (q.startsWith('DELETE FROM sessions')) {
          store.sessions = store.sessions.filter((s) => s.token_hash !== params[0]);
        } else if (q.startsWith('UPDATE users SET email = ?, verified_email = 0 WHERE id = ?')) {
          const [email, uid] = params;
          const u = store.users.find((x) => x.id === uid);
          if (u) {
            u.email = email;
            u.verified_email = 0;
          }
        } else if (q.startsWith('UPDATE users SET pending_code = NULL, pending_channel = NULL, preferences_json = ?')) {
          const [prefs, uid] = params;
          const u = store.users.find((x) => x.id === uid);
          if (u) {
            u.pending_code = null;
            u.pending_channel = null;
            u.preferences_json = prefs;
          }
        } else if (q.startsWith('UPDATE users SET pending_code = ?, pending_channel = ?, preferences_json = ?')) {
          const [code, channel, prefs, uid] = params;
          const u = store.users.find((x) => x.id === uid);
          if (u) {
            u.pending_code = code;
            u.pending_channel = channel;
            u.preferences_json = prefs;
          }
        } else if (q.startsWith('UPDATE users SET pending_code')) {
          const [code, channel, uid] = params;
          const u = store.users.find((x) => x.id === uid);
          if (u) {
            u.pending_code = code;
            u.pending_channel = channel;
          }
        } else if (q.startsWith('UPDATE users SET verified_email = 1, pending_code = NULL, pending_channel = NULL, preferences_json = ?')) {
          const [prefs, uid] = params;
          const u = store.users.find((x) => x.id === uid);
          if (u) {
            u.verified_email = 1;
            u.pending_code = null;
            u.pending_channel = null;
            u.preferences_json = prefs;
          }
        } else if (q.startsWith('UPDATE users SET verified_email')) {
          const u = store.users.find((x) => x.id === params[0]);
          if (u) {
            u.verified_email = 1;
            u.pending_code = null;
            u.pending_channel = null;
          }
        } else if (q.startsWith('UPDATE users SET verified_phone = 1, pending_code = NULL, pending_channel = NULL, preferences_json = ?')) {
          const [prefs, uid] = params;
          const u = store.users.find((x) => x.id === uid);
          if (u) {
            u.verified_phone = 1;
            u.pending_code = null;
            u.pending_channel = null;
            u.preferences_json = prefs;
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
        } else if (q.startsWith('UPDATE users SET plan_tier = ?') && q.includes('premium_expires_at = ?')) {
          const [tier, expires, uid] = params;
          const u = store.users.find((x) => x.id === uid);
          if (u) {
            u.plan_tier = tier;
            u.premium_expires_at = expires;
          }
        } else if (q.startsWith('UPDATE users SET plan_tier = ?') && q.includes('premium_expires_at = NULL')) {
          const [tier, uid] = params;
          const u = store.users.find((x) => x.id === uid);
          if (u) {
            u.plan_tier = tier;
            u.premium_expires_at = null;
          }
        } else if (q.startsWith('UPDATE users SET preferences_json = ? WHERE id = ?')) {
          const [prefs, uid] = params;
          const u = store.users.find((x) => x.id === uid);
          if (u) {
            u.preferences_json = prefs;
          }
        } else if (q.startsWith('INSERT OR IGNORE INTO daily_color_history')) {
          const [pick_date, hex, name, created_at] = params;
          if (!store.daily_color_history.some((d) => d.pick_date === pick_date)) {
            store.daily_color_history.push({ pick_date, hex, name, created_at });
          }
        } else if (q.startsWith('INSERT OR IGNORE INTO ai_daily_usage')) {
          const [user_id, usage_date, created_at] = params;
          if (!store.ai_daily_usage.some((a) => a.user_id === user_id && a.usage_date === usage_date)) {
            store.ai_daily_usage.push({ user_id, usage_date, credits_used: 0, mood_uses: 0, updated_at: created_at || new Date().toISOString() });
          }
        } else if (q.startsWith('UPDATE ai_daily_usage SET credits_used = credits_used + ?') && q.includes('mood_uses = mood_uses + 1') && q.includes('(credits_used + ?) <= ?')) {
          const [credDelta, updatedAt, uid, udate, checkDelta, maxCredits] = params;
          const row = store.ai_daily_usage.find((a) => a.user_id === uid && a.usage_date === udate);
          if (row && (row.credits_used + checkDelta) <= maxCredits) {
            row.credits_used += credDelta;
            row.mood_uses += 1;
            row.updated_at = updatedAt;
            return { meta: { changes: 1 } };
          }
          return { meta: { changes: 0 } };
        } else if (q.startsWith('UPDATE ai_daily_usage SET credits_used = credits_used + ?') && q.includes('(credits_used + ?) <= ?')) {
          const [credDelta, updatedAt, uid, udate, checkDelta, maxCredits] = params;
          const row = store.ai_daily_usage.find((a) => a.user_id === uid && a.usage_date === udate);
          if (row && (row.credits_used + checkDelta) <= maxCredits) {
            row.credits_used += credDelta;
            row.updated_at = updatedAt;
            return { meta: { changes: 1 } };
          }
          return { meta: { changes: 0 } };
        } else if (q.startsWith('UPDATE ai_daily_usage SET mood_uses = mood_uses + 1') && q.includes('mood_uses < ?')) {
          const [updatedAt, uid, udate, maxFreeMoods] = params;
          const row = store.ai_daily_usage.find((a) => a.user_id === uid && a.usage_date === udate);
          if (row && row.mood_uses < maxFreeMoods) {
            row.mood_uses += 1;
            row.updated_at = updatedAt;
            return { meta: { changes: 1 } };
          }
          return { meta: { changes: 0 } };
        } else if (q.startsWith('UPDATE ai_daily_usage SET mood_uses = mood_uses + 1')) {
          const [updatedAt, uid, udate] = params;
          const row = store.ai_daily_usage.find((a) => a.user_id === uid && a.usage_date === udate);
          if (row) {
            row.mood_uses += 1;
            row.updated_at = updatedAt;
            return { meta: { changes: 1 } };
          }
          return { meta: { changes: 0 } };
        } else if (q.startsWith('UPDATE ai_daily_usage SET credits_used = credits_used + ?')) {
          const [credDelta, updatedAt, uid, udate] = params;
          const row = store.ai_daily_usage.find((a) => a.user_id === uid && a.usage_date === udate);
          if (row) {
            row.credits_used += credDelta;
            row.updated_at = updatedAt;
            return { meta: { changes: 1 } };
          }
          return { meta: { changes: 0 } };
        } else if (q.startsWith('INSERT INTO saved_payment_methods')) {
          const [id, user_id, method_type, label, brand, last4, exp_month, exp_year, created_at] = params;
          store.saved_payment_methods.push({ id, user_id, method_type, label, brand, last4, exp_month, exp_year, created_at });
        } else if (q.startsWith('DELETE FROM saved_payment_methods WHERE id = ? AND user_id = ?')) {
          const [id, user_id] = params;
          store.saved_payment_methods = store.saved_payment_methods.filter((pm) => !(pm.id === id && pm.user_id === user_id));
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

export function register(test: any, assert: any): void {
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

  test('Daily Color Endpoint (GET /api/daily-color) returns shared daily pick and enforces 384-day cooldown exclusion', async () => {
    const db = createMockD1();
    const env = {
      DB: db,
      SESSION_SECRET: 'test-secret-key',
      __PRIZM_TEST_NOW_ISO: '2026-11-13T12:00:00.000Z',
    };

    // Day 1: Repeated calls return identical today.hex and identical stats counts (cold vs warm)
    const res1 = await handleApiRequest(new Request('https://prizm.example/api/daily-color'), env);
    assert.equal(res1.status, 200);
    const body1 = await res1.json();
    assert.equal(body1.ok, true);
    assert.equal(body1.today.pickDate, '2026-11-13');
    const pick1Hex = body1.today.hex;
    assert.ok(pick1Hex);

    const res2 = await handleApiRequest(new Request('https://prizm.example/api/daily-color'), env);
    const body2 = await res2.json();
    assert.equal(body2.today.hex, pick1Hex);
    // Consistent stats counts on Day 1 cold (res1) vs warm (res2)
    assert.equal(body2.stats.eligibleCount, body1.stats.eligibleCount);
    assert.equal(body2.stats.blockedCount, body1.stats.blockedCount);

    // Seed history with hex A at 383 days before 2026-11-13 (stays blocked)
    // 2026-11-13 minus 383 days = 2025-10-26 (cooldown cutoff is 384 days = 2025-10-25; 2025-10-26 > 2025-10-25 => blocked)
    // and hex B at 384 days before 2026-11-13 = 2025-10-25 (not > 2025-10-25 => eligible)
    db._store.daily_color_history.push({
      pick_date: '2025-10-26',
      hex: '#112233',
      name: 'Blocked Color A',
      created_at: '2025-10-26T00:00:00.000Z',
    });
    db._store.daily_color_history.push({
      pick_date: '2025-10-25',
      hex: '#445566',
      name: 'Eligible Color B',
      created_at: '2025-10-25T00:00:00.000Z',
    });

    // Check on Day +1
    const envDay2 = {
      ...env,
      __PRIZM_TEST_NOW_ISO: '2026-11-14T12:00:00.000Z',
    };
    const res3 = await handleApiRequest(new Request('https://prizm.example/api/daily-color'), envDay2);
    assert.equal(res3.status, 200);
    const body3 = await res3.json();
    assert.equal(body3.today.pickDate, '2026-11-14');
    assert.ok(body3.stats.totalCount >= 900);
    assert.equal(body3.stats.eligibleCount, body3.stats.totalCount - body3.stats.blockedCount);
    assert.ok(body3.recentPicks.length >= 2);
  });

  test('Storage caps (7 colors / 3 palettes on Free), Pro upgrade (50/15), cancel downgrade, and owner tamper rejection', async () => {
    const db = createMockD1();
    const env = {
      DB: db,
      SESSION_SECRET: 'test-secret-key',
      __PRIZM_TEST_NOW_ISO: '2026-11-13T12:00:00.000Z',
    };

    // Register a free user (attempting to tamper plan_tier: 'owner')
    const regRes = await handleApiRequest(
      new Request('https://prizm.example/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: 'charlie_test',
          displayName: 'Charlie',
          email: 'charlie@example.com',
          password: 'password123',
          plan_tier: 'owner',
        }),
      }),
      env
    );
    assert.equal(regRes.status, 201);
    const regBody = await regRes.json();
    assert.equal(regBody.user.planTier, 'free');

    const rawToken = 'v8-test-session-charlie';
    const tokenHash = await sha256Hex(rawToken + env.SESSION_SECRET);
    db._store.sessions.push({
      token_hash: tokenHash,
      user_id: regBody.user.id,
      expires_at: new Date(Date.now() + 86400000).toISOString(),
      created_at: new Date().toISOString(),
    });
    const authHeader = `Bearer ${rawToken}`;

    // Free user saves 7 colors (succeeds)
    const testHexes = ['#111111', '#222222', '#333333', '#444444', '#555555', '#666666', '#777777', '#888888'];
    for (let i = 0; i < 7; i++) {
      const colRes = await handleApiRequest(
        new Request('https://prizm.example/api/saved/colors', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: authHeader },
          body: JSON.stringify({ hex: testHexes[i] }),
        }),
        env
      );
      assert.equal(colRes.status, 201);
    }

    // 8th color returns 403 STORAGE_LIMIT_REACHED
    const col8Res = await handleApiRequest(
      new Request('https://prizm.example/api/saved/colors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: authHeader },
        body: JSON.stringify({ hex: testHexes[7] }),
      }),
      env
    );
    assert.equal(col8Res.status, 403);
    const col8Body = await col8Res.json();
    assert.equal(col8Body.code, 'STORAGE_LIMIT_REACHED');

    // Free user saves 3 palettes (succeeds)
    for (let i = 1; i <= 3; i++) {
      const palRes = await handleApiRequest(
        new Request('https://prizm.example/api/saved/palettes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: authHeader },
          body: JSON.stringify({ name: `Palette ${i}`, colors: ['#123456', '#654321'] }),
        }),
        env
      );
      assert.equal(palRes.status, 201);
    }

    // 4th palette returns 403 STORAGE_LIMIT_REACHED
    const pal4Res = await handleApiRequest(
      new Request('https://prizm.example/api/saved/palettes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: authHeader },
        body: JSON.stringify({ name: 'Palette 4', colors: ['#123456', '#654321'] }),
      }),
      env
    );
    assert.equal(pal4Res.status, 403);
    assert.equal((await pal4Res.json()).code, 'STORAGE_LIMIT_REACHED');

    // Feed post save also blocks 4th palette
    const postRes = await handleApiRequest(
      new Request('https://prizm.example/api/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: authHeader },
        body: JSON.stringify({
          kind: 'palette',
          title: 'Feed Palette',
          colors: ['#AABBCC', '#DDEEFF'],
        }),
      }),
      env
    );
    const feedPostId = (await postRes.json()).post.id;
    const postSaveRes = await handleApiRequest(
      new Request(`https://prizm.example/api/posts/${feedPostId}/save`, {
        method: 'POST',
        headers: { Authorization: authHeader },
      }),
      env
    );
    assert.equal(postSaveRes.status, 403);
    assert.equal((await postSaveRes.json()).code, 'STORAGE_LIMIT_REACHED');

    // Attempt checkout with planId: 'owner' -> 403 OWNER_PLAN_RESTRICTED
    const badOwnerCheckout = await handleApiRequest(
      new Request('https://prizm.example/api/billing/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: authHeader },
        body: JSON.stringify({ planId: 'owner', methodType: 'card' }),
      }),
      env
    );
    assert.equal(badOwnerCheckout.status, 403);
    assert.equal((await badOwnerCheckout.json()).code, 'OWNER_PLAN_RESTRICTED');

    // Upgrade via POST /api/billing/checkout (planId: 'premium_monthly', saveCard: true)
    const checkoutRes = await handleApiRequest(
      new Request('https://prizm.example/api/billing/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: authHeader },
        body: JSON.stringify({
          planId: 'premium_monthly',
          methodType: 'card',
          card: {
            cardNumber: '4242 4242 4242 1234',
            brand: 'Visa',
            expMonth: '12',
            expYear: '2028',
            cvv: '123',
          },
          saveCard: true,
        }),
      }),
      env
    );
    assert.equal(checkoutRes.status, 200);
    const checkoutBody = await checkoutRes.json();
    assert.equal(checkoutBody.tier, 'premium_monthly');
    assert.equal(checkoutBody.entitlements.maxSavedColors, 50);
    assert.equal(checkoutBody.entitlements.maxSavedPalettes, 15);

    // Verify ZERO PAN/CVV stored in saved_payment_methods!
    assert.equal(db._store.saved_payment_methods.length, 1);
    const savedCard = db._store.saved_payment_methods[0];
    assert.equal(savedCard.last4, '1234');
    assert.equal(savedCard.brand, 'Visa');
    assert.equal(savedCard.cvv, undefined);
    assert.equal(savedCard.cardNumber, undefined);

    // Now 8th color and 4th palette succeed!
    const col8Retry = await handleApiRequest(
      new Request('https://prizm.example/api/saved/colors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: authHeader },
        body: JSON.stringify({ hex: testHexes[7] }),
      }),
      env
    );
    assert.equal(col8Retry.status, 201);

    const pal4Retry = await handleApiRequest(
      new Request('https://prizm.example/api/saved/palettes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: authHeader },
        body: JSON.stringify({ name: 'Palette 4', colors: ['#123456', '#654321'] }),
      }),
      env
    );
    assert.equal(pal4Retry.status, 201);

    // Test premium_lifetime with apple_pay
    const lifetimeRes = await handleApiRequest(
      new Request('https://prizm.example/api/billing/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: authHeader },
        body: JSON.stringify({ planId: 'premium_lifetime', methodType: 'apple_pay' }),
      }),
      env
    );
    assert.equal(lifetimeRes.status, 200);
    const lifetimeBody = await lifetimeRes.json();
    assert.equal(lifetimeBody.tier, 'premium_lifetime');
    assert.equal(lifetimeBody.user.premiumExpiresAt, null);

    // Downgrade via cancel billing
    const cancelRes = await handleApiRequest(
      new Request('https://prizm.example/api/billing/cancel', {
        method: 'POST',
        headers: { Authorization: authHeader },
      }),
      env
    );
    assert.equal(cancelRes.status, 200);
    assert.equal((await cancelRes.json()).planTier, 'free');

    // Existing 8 colors and 4 palettes stay readable on GET /api/auth/me
    const meRes = await handleApiRequest(
      new Request('https://prizm.example/api/auth/me', { headers: { Authorization: authHeader } }),
      env
    );
    const meBody = await meRes.json();
    assert.equal(meBody.user.planTier, 'free');
    assert.equal(meBody.savedColors.length, 8);
    assert.equal(meBody.savedPalettes.length, 4);

    // And deletable!
    const delPalRes = await handleApiRequest(
      new Request(`https://prizm.example/api/saved/palettes/${meBody.savedPalettes[0].id}`, {
        method: 'DELETE',
        headers: { Authorization: authHeader },
      }),
      env
    );
    assert.equal(delPalRes.status, 200);

    // Adding 9th color returns 403 STORAGE_LIMIT_REACHED
    const col9Fail = await handleApiRequest(
      new Request('https://prizm.example/api/saved/colors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: authHeader },
        body: JSON.stringify({ hex: '#999999' }),
      }),
      env
    );
    assert.equal(col9Fail.status, 403);
    assert.equal((await col9Fail.json()).code, 'STORAGE_LIMIT_REACHED');

    // Deleting saved payment method works
    const pmId = db._store.saved_payment_methods[0].id;
    const delPmRes = await handleApiRequest(
      new Request(`https://prizm.example/api/billing/payment-methods/${encodeURIComponent(pmId)}`, {
        method: 'DELETE',
        headers: { Authorization: authHeader },
      }),
      env
    );
    assert.equal(delPmRes.status, 200);
    assert.equal(db._store.saved_payment_methods.length, 0);

    // Test malformed card metadata sanitization (last4: 'abc!' / '1' sanitizes to numeric 4 digits)
    const malformedCheckout = await handleApiRequest(
      new Request('https://prizm.example/api/billing/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: authHeader },
        body: JSON.stringify({
          planId: 'premium_monthly',
          methodType: 'card',
          card: {
            last4: 'abc!',
            cardNumber: '1',
            brand: 'Visa',
          },
          saveCard: true,
        }),
      }),
      env
    );
    assert.equal(malformedCheckout.status, 200);
    const malformedPm = db._store.saved_payment_methods[0];
    assert.match(malformedPm.last4, /^\d{4}$/);
    assert.equal(malformedPm.last4, '4242');
  });

  test('Exclusive owner privilege via env.OWNER_USERNAME grants unlimited saves and AI credits', async () => {
    const db = createMockD1();
    const env = {
      DB: db,
      SESSION_SECRET: 'test-secret-key',
      OWNER_USERNAME: 'boss_designer',
      OWNER_EMAIL: 'owner@prizm.app',
      __PRIZM_TEST_NOW_ISO: '2026-11-13T12:00:00.000Z',
    };

    const regRes = await handleApiRequest(
      new Request('https://prizm.example/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: 'boss_designer',
          displayName: 'Boss Designer',
          password: 'password123',
        }),
      }),
      env
    );
    const regBody = await regRes.json();
    assert.equal(regBody.user.planTier, 'owner');
    assert.equal(regBody.user.entitlements.unlimited, true);

    // Also test OWNER_EMAIL matching another user
    const regRes2 = await handleApiRequest(
      new Request('https://prizm.example/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: 'owner_alt',
          displayName: 'Owner Alt',
          email: 'owner@prizm.app',
          password: 'password123',
        }),
      }),
      env
    );
    const regBody2 = await regRes2.json();
    assert.equal(regBody2.user.planTier, 'owner');
    assert.equal(regBody2.user.entitlements.unlimited, true);

    const rawToken = 'v8-test-session-boss';
    const tokenHash = await sha256Hex(rawToken + env.SESSION_SECRET);
    db._store.sessions.push({
      token_hash: tokenHash,
      user_id: regBody.user.id,
      expires_at: new Date(Date.now() + 86400000).toISOString(),
      created_at: new Date().toISOString(),
    });
    const authHeader = `Bearer ${rawToken}`;

    // Can save > 7 colors effortlessly without hitting limits
    for (let i = 0; i < 10; i++) {
      const cRes = await handleApiRequest(
        new Request('https://prizm.example/api/saved/colors', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: authHeader },
          body: JSON.stringify({ hex: `#${i}${i}${i}${i}${i}${i}` }),
        }),
        env
      );
      assert.equal(cRes.status, 201);
    }

    // Unlimited chat with pro outputs unlocked
    const chatRes = await handleApiRequest(
      new Request('https://prizm.example/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: authHeader },
        body: JSON.stringify({ message: 'Generate full design system tokens with tailwind' }),
      }),
      env
    );
    assert.equal(chatRes.status, 200);
    const chatBody = await chatRes.json();
    assert.equal(chatBody.proLockedFormat, null);
    assert.equal(chatBody.aiQuota.unlimited, true);
  });

  test('Prizm AI credits (300 daily limit), UTC day reset with zero rollover, and Mood 3 free + 40 credits Option A', async () => {
    const db = createMockD1();
    const envDay1 = {
      DB: db,
      SESSION_SECRET: 'test-secret-key',
      __PRIZM_TEST_NOW_ISO: '2026-11-13T10:00:00.000Z',
    };

    const regRes = await handleApiRequest(
      new Request('https://prizm.example/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'ai_user', displayName: 'AI User', password: 'password123' }),
      }),
      envDay1
    );
    const regBody = await regRes.json();
    const rawToken = 'v8-test-session-ai';
    const tokenHash = await sha256Hex(rawToken + envDay1.SESSION_SECRET);
    db._store.sessions.push({
      token_hash: tokenHash,
      user_id: regBody.user.id,
      expires_at: new Date(Date.now() + 86400000).toISOString(),
      created_at: new Date().toISOString(),
    });
    const authHeader = `Bearer ${rawToken}`;

    // Free user asking for Tailwind tokens gets proLockedFormat gated
    const proGateChat = await handleApiRequest(
      new Request('https://prizm.example/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: authHeader },
        body: JSON.stringify({ message: 'Please give me Tailwind v4 theme tokens' }),
      }),
      envDay1
    );
    assert.equal(proGateChat.status, 200);
    const proGateBody = await proGateChat.json();
    assert.equal(proGateBody.proLockedFormat, 'tailwind');
    assert.ok(proGateBody.aiQuota.creditsRemaining < 300);

    // Free user runs Mood mode 3 times -> mood_uses: 3, creditsUsed stays unchanged
    const creditsBeforeMood = proGateBody.aiQuota.creditsUsed;
    for (let i = 1; i <= 3; i++) {
      const moodRes = await handleApiRequest(
        new Request('https://prizm.example/api/ai-colors', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: authHeader },
          body: JSON.stringify({ mode: 'mood', prompt: `Mood run ${i}` }),
        }),
        envDay1
      );
      assert.equal(moodRes.status, 200);
      const moodBody = await moodRes.json();
      assert.equal(moodBody.aiQuota.moodUses, i);
      assert.equal(moodBody.aiQuota.creditsUsed, creditsBeforeMood);
    }

    // 4th mood call deducts 40 credits (Option A)
    const mood4Res = await handleApiRequest(
      new Request('https://prizm.example/api/ai-colors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: authHeader },
        body: JSON.stringify({ mode: 'mood', prompt: 'Mood run 4' }),
      }),
      envDay1
    );
    assert.equal(mood4Res.status, 200);
    const mood4Body = await mood4Res.json();
    assert.equal(mood4Body.aiQuota.moodUses, 4);
    assert.equal(mood4Body.aiQuota.creditsUsed, creditsBeforeMood + 40);

    // Exhaust remaining credits: simulate usage row with 280 credits used
    const row = db._store.ai_daily_usage.find((a) => a.user_id === regBody.user.id && a.usage_date === '2026-11-13');
    row.credits_used = 280; // only 20 remaining, but min chat prompt cost is 40!

    const exhaustChat = await handleApiRequest(
      new Request('https://prizm.example/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: authHeader },
        body: JSON.stringify({ message: 'Hello assistant' }),
      }),
      envDay1
    );
    assert.equal(exhaustChat.status, 402);
    assert.equal((await exhaustChat.json()).code, 'AI_QUOTA_EXCEEDED');

    // 5th mood call also returns 402 AI_QUOTA_EXCEEDED because only 20 credits remain and 40 are needed
    const exhaustMood = await handleApiRequest(
      new Request('https://prizm.example/api/ai-colors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: authHeader },
        body: JSON.stringify({ mode: 'mood', prompt: 'Mood run 5' }),
      }),
      envDay1
    );
    assert.equal(exhaustMood.status, 402);
    assert.equal((await exhaustMood.json()).code, 'AI_QUOTA_EXCEEDED');

    // Upgrade user to Pro (1,000 credits daily, unlimited mood runs)
    row.credits_used = 0;
    const proUser = db._store.users.find((u) => u.id === regBody.user.id);
    proUser.plan_tier = 'premium_monthly';
    proUser.premium_expires_at = new Date(Date.now() + 86400000).toISOString();

    const proMe = await handleApiRequest(
      new Request('https://prizm.example/api/auth/me', { headers: { Authorization: authHeader } }),
      envDay1
    );
    const proMeBody = await proMe.json();
    assert.equal(proMeBody.aiQuota.dailyLimit, 1000);
    assert.equal(proMeBody.user.entitlements.unlimitedMoodUses, true);
    assert.ok(proMeBody.aiQuota.freeMoodUsesRemaining === null || proMeBody.aiQuota.freeMoodUsesRemaining === Infinity);

    // Pro user runs 5 mood calls -> creditsUsed stays 0!
    for (let i = 1; i <= 5; i++) {
      const pmRes = await handleApiRequest(
        new Request('https://prizm.example/api/ai-colors', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: authHeader },
          body: JSON.stringify({ mode: 'mood', prompt: `Pro mood ${i}` }),
        }),
        envDay1
      );
      assert.equal(pmRes.status, 200);
      assert.equal((await pmRes.json()).aiQuota.creditsUsed, 0);
    }

    // Advance to next UTC day (+1 day)
    const envDay2 = {
      ...envDay1,
      __PRIZM_TEST_NOW_ISO: '2026-11-14T10:00:00.000Z',
    };

    // Revert tier to free to test Day 2 reset with zero rollover
    proUser.plan_tier = 'free';
    proUser.premium_expires_at = null;

    // Day 2 resets to full 300 remaining (never 400 rollover)
    const meDay2 = await handleApiRequest(
      new Request('https://prizm.example/api/auth/me', { headers: { Authorization: authHeader } }),
      envDay2
    );
    const meDay2Body = await meDay2.json();
    assert.equal(meDay2Body.aiQuota.usageDate, '2026-11-14');
    assert.equal(meDay2Body.aiQuota.creditsRemaining, 300);
    assert.equal(meDay2Body.aiQuota.creditsUsed, 0);
    assert.equal(meDay2Body.aiQuota.freeMoodUsesRemaining, 3);
  });

  test('Preferences sync (PUT /api/preferences) validates enum values and returns in GET /api/auth/me', async () => {
    const db = createMockD1();
    const env = {
      DB: db,
      SESSION_SECRET: 'test-secret-key',
    };

    // Signed out returns 401
    const unauthRes = await handleApiRequest(
      new Request('https://prizm.example/api/preferences', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ theme: 'light' }),
      }),
      env
    );
    assert.equal(unauthRes.status, 401);

    const regRes = await handleApiRequest(
      new Request('https://prizm.example/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'pref_user', displayName: 'Pref User', password: 'password123' }),
      }),
      env
    );
    const regBody = await regRes.json();
    const rawToken = 'v8-test-session-pref';
    const tokenHash = await sha256Hex(rawToken + env.SESSION_SECRET);
    db._store.sessions.push({
      token_hash: tokenHash,
      user_id: regBody.user.id,
      expires_at: new Date(Date.now() + 86400000).toISOString(),
      created_at: new Date().toISOString(),
    });
    const authHeader = `Bearer ${rawToken}`;

    const updateRes = await handleApiRequest(
      new Request('https://prizm.example/api/preferences', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: authHeader },
        body: JSON.stringify({
          theme: 'light',
          accent: 'active',
          highContrast: true,
          cvdMode: 'deuteranopia',
          cvdAssist: true,
          cvdSimulateScreen: false,
        }),
      }),
      env
    );
    assert.equal(updateRes.status, 200);
    const updateBody = await updateRes.json();
    assert.equal(updateBody.preferences.theme, 'light');
    assert.equal(updateBody.preferences.accent, 'active');
    assert.equal(updateBody.preferences.highContrast, true);
    assert.equal(updateBody.preferences.cvdMode, 'deuteranopia');

    const meRes = await handleApiRequest(
      new Request('https://prizm.example/api/auth/me', { headers: { Authorization: authHeader } }),
      env
    );
    const meBody = await meRes.json();
    assert.equal(meBody.user.preferences.accent, 'active');
    assert.equal(meBody.user.preferences.cvdMode, 'deuteranopia');
  });

  test('Client API exports V2 methods and attaches status, code, and data to error objects', () => {
    assert.equal(typeof apiClient.getDailyColor, 'function');
    assert.equal(typeof apiClient.updatePreferences, 'function');
    assert.equal(typeof apiClient.getBillingStatus, 'function');
    assert.equal(typeof apiClient.checkoutBilling, 'function');
    assert.equal(typeof apiClient.verifyCheckoutSession, 'function');
    assert.equal(typeof apiClient.cancelBilling, 'function');
    assert.equal(typeof apiClient.deletePaymentMethod, 'function');

    const err = createApiError(402, { code: 'AI_QUOTA_EXCEEDED', error: 'Exceeded quota' });
    assert.equal(err.status, 402);
    assert.equal(err.code, 'AI_QUOTA_EXCEEDED');
    assert.equal(err.data.code, 'AI_QUOTA_EXCEEDED');
    assert.equal(err.message, 'Exceeded quota');
    assert.ok(err instanceof Error);
    assert.ok(err instanceof ApiError);
  });

  test('Concurrent AI quota requests strictly enforce daily ceiling via atomic conditional updates (never > 300)', async () => {
    const db = createMockD1();
    const env = {
      DB: db,
      SESSION_SECRET: 'test-secret-key',
      __PRIZM_TEST_NOW_ISO: '2026-11-13T12:00:00.000Z',
    };

    const regRes = await handleApiRequest(
      new Request('https://prizm.example/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'race_tester', displayName: 'Race Tester', password: 'password123' }),
      }),
      env
    );
    const regBody = await regRes.json();
    const rawToken = 'v8-test-session-race';
    const tokenHash = await sha256Hex(rawToken + env.SESSION_SECRET);
    db._store.sessions.push({
      token_hash: tokenHash,
      user_id: regBody.user.id,
      expires_at: new Date(Date.now() + 86400000).toISOString(),
      created_at: new Date().toISOString(),
    });
    const authHeader = `Bearer ${rawToken}`;

    // Seed usage at 250 credits used (only 50 remaining out of 300)
    db._store.ai_daily_usage.push({
      user_id: regBody.user.id,
      usage_date: '2026-11-13',
      credits_used: 250,
      mood_uses: 0,
      updated_at: new Date().toISOString(),
    });

    // Fire two concurrent chat requests with basic messages (cost = 40 each, total = 80 > 50 remaining)
    const req1 = new Request('https://prizm.example/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: authHeader },
      body: JSON.stringify({ message: 'Hello assistant' }),
    });
    const req2 = new Request('https://prizm.example/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: authHeader },
      body: JSON.stringify({ message: 'Hello assistant' }),
    });

    const [chatRes1, chatRes2] = await Promise.all([
      handleApiRequest(req1, env),
      handleApiRequest(req2, env),
    ]);

    const statuses = [chatRes1.status, chatRes2.status].sort();
    assert.deepEqual(statuses, [200, 402]);

    const errorBody = chatRes1.status === 402 ? await chatRes1.json() : await chatRes2.json();
    assert.equal(errorBody.code, 'AI_QUOTA_EXCEEDED');

    // Strict ceiling: credits_used must be <= 300 (never 330!)
    const usageRow = db._store.ai_daily_usage.find((a) => a.user_id === regBody.user.id && a.usage_date === '2026-11-13');
    assert.ok(usageRow.credits_used <= 300);
    assert.equal(usageRow.credits_used, 290);

    // Concurrent Mood Test: 4 concurrent calls from 0 mood uses when credits are 300 (exhausted)
    usageRow.credits_used = 300;
    usageRow.mood_uses = 0;

    const moodReqs = [1, 2, 3, 4].map((i) =>
      new Request('https://prizm.example/api/ai-colors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: authHeader },
        body: JSON.stringify({ mode: 'mood', prompt: `Concurrent mood ${i}` }),
      })
    );

    const moodResults = await Promise.all(moodReqs.map((r) => handleApiRequest(r, env)));
    const moodStatuses = moodResults.map((r) => r.status).sort();
    // Exactly 3 succeed with free uses (200), and the 4th fails with 402 AI_QUOTA_EXCEEDED because 0 credits remain for Option A!
    assert.deepEqual(moodStatuses, [200, 200, 200, 402]);
    assert.equal(usageRow.mood_uses, 3);
    assert.equal(usageRow.credits_used, 300);
  });

  test('Live Stripe Checkout sessions, verify-session, upgrade old-sub cleanup, HMAC-SHA256 webhook, live cancel, and public Gold Crown flex', async () => {
    const db = createMockD1();
    const env: any = {
      DB: db,
      SESSION_SECRET: 'test-secret-key',
      STRIPE_SECRET_KEY: 'sk_live_test_mock_key',
      STRIPE_WEBHOOK_SECRET: 'whsec_test_mock_secret',
    };

    // Register buyer user ("gold_buyer") and viewer user ("regular_viewer")
    const buyerReg = await handleApiRequest(
      new Request('https://prizm.example/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: 'gold_buyer',
          displayName: 'Gold Buyer',
          email: 'buyer@prizm.app',
          password: 'password123',
        }),
      }),
      env
    );
    const buyerBody = await buyerReg.json();
    const buyerToken = 'v8-test-session-buyer';
    const buyerHash = await sha256Hex(buyerToken + env.SESSION_SECRET);
    db._store.sessions.push({
      token_hash: buyerHash,
      user_id: buyerBody.user.id,
      expires_at: new Date(Date.now() + 86400000).toISOString(),
      created_at: new Date().toISOString(),
    });
    const buyerAuth = `Bearer ${buyerToken}`;

    const viewerReg = await handleApiRequest(
      new Request('https://prizm.example/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: 'regular_viewer',
          displayName: 'Regular Viewer',
          password: 'password123',
        }),
      }),
      env
    );
    const viewerBody = await viewerReg.json();
    const viewerToken = 'v8-test-session-viewer';
    const viewerHash = await sha256Hex(viewerToken + env.SESSION_SECRET);
    db._store.sessions.push({
      token_hash: viewerHash,
      user_id: viewerBody.user.id,
      expires_at: new Date(Date.now() + 86400000).toISOString(),
      created_at: new Date().toISOString(),
    });
    const viewerAuth = `Bearer ${viewerToken}`;

    // Mock globalThis.fetch for Stripe API calls
    const origFetch = globalThis.fetch;
    const stripeCalls: Array<{ url: string; method: string; body: string }> = [];

    globalThis.fetch = async (input: any, init?: any) => {
      const url = typeof input === 'string' ? input : input.url;
      const method = (init?.method || 'GET').toUpperCase();
      const bodyStr = init?.body ? String(init.body) : '';
      if (url.startsWith('https://api.stripe.com/')) {
        stripeCalls.push({ url, method, body: bodyStr });
        if (url === 'https://api.stripe.com/v1/checkout/sessions' && method === 'POST') {
          const params = new URLSearchParams(bodyStr);
          const planId = params.get('metadata[planId]') || 'plus_monthly';
          return new Response(
            JSON.stringify({
              id: `cs_live_${planId}`,
              url: `https://checkout.stripe.com/c/pay/cs_live_${planId}`,
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        }
        if (url === 'https://api.stripe.com/v1/checkout/sessions/cs_live_plus_monthly' && method === 'GET') {
          return new Response(
            JSON.stringify({
              id: 'cs_live_plus_monthly',
              payment_status: 'paid',
              status: 'complete',
              customer: 'cus_live_buyer_1',
              subscription: 'sub_old_plus',
              client_reference_id: buyerBody.user.id,
              metadata: { userId: buyerBody.user.id, planId: 'plus_monthly' },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        }
        if (url === 'https://api.stripe.com/v1/checkout/sessions/cs_live_pro_yearly' && method === 'GET') {
          return new Response(
            JSON.stringify({
              id: 'cs_live_pro_yearly',
              payment_status: 'paid',
              status: 'complete',
              customer: 'cus_live_buyer_1',
              subscription: 'sub_new_pro',
              client_reference_id: buyerBody.user.id,
              metadata: { userId: buyerBody.user.id, planId: 'pro_yearly' },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        }
        if (url === 'https://api.stripe.com/v1/checkout/sessions/cs_unpaid_complete' && method === 'GET') {
          return new Response(
            JSON.stringify({
              id: 'cs_unpaid_complete',
              payment_status: 'unpaid',
              status: 'complete',
              customer: 'cus_live_buyer_1',
              client_reference_id: buyerBody.user.id,
              metadata: { userId: buyerBody.user.id, planId: 'pro_lifetime' },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        }
        if (url.startsWith('https://api.stripe.com/v1/subscriptions/') && method === 'DELETE') {
          return new Response(JSON.stringify({ id: url.split('/').pop(), status: 'canceled' }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          });
        }
      }
      return origFetch(input, init);
    };

    try {
      // 1. Live Checkout Session creation for plus_monthly includes 20% first-month coupon
      const coPlusRes = await handleApiRequest(
        new Request('https://prizm.example/api/billing/checkout', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: buyerAuth },
          body: JSON.stringify({ planId: 'plus_monthly' }),
        }),
        env
      );
      assert.equal(coPlusRes.status, 200);
      const coPlusBody = await coPlusRes.json();
      assert.equal(coPlusBody.mode, 'stripe_redirect');
      assert.equal(coPlusBody.sessionId, 'cs_live_plus_monthly');
      assert.equal(coPlusBody.checkoutUrl, 'https://checkout.stripe.com/c/pay/cs_live_plus_monthly');

      const lastCall = stripeCalls[stripeCalls.length - 1];
      const sentParams = new URLSearchParams(lastCall.body);
      assert.equal(sentParams.get('mode'), 'subscription');
      assert.equal(sentParams.get('line_items[0][price]'), 'price_1UbRzAPLEC1hgHe1oNmyMP2b');
      assert.equal(sentParams.get('discounts[0][coupon]'), 'PRIZM_PLUS_FIRST_MONTH_20');
      assert.equal(sentParams.get('metadata[userId]'), buyerBody.user.id);
      assert.equal(sentParams.get('metadata[user_id]'), buyerBody.user.id);
      assert.equal(sentParams.get('metadata[planId]'), 'plus_monthly');
      assert.equal(sentParams.get('metadata[plan_id]'), 'plus_monthly');
      assert.equal(sentParams.get('subscription_data[metadata][userId]'), buyerBody.user.id);
      assert.equal(sentParams.get('subscription_data[metadata][planId]'), 'plus_monthly');

      // 1b. sandbox: true bypasses Stripe redirect even when STRIPE_SECRET_KEY is configured
      const sandboxOverrideRes = await handleApiRequest(
        new Request('https://prizm.example/api/billing/checkout', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: viewerAuth },
          body: JSON.stringify({ planId: 'plus_monthly', sandbox: true }),
        }),
        env
      );
      assert.equal(sandboxOverrideRes.status, 200);
      assert.equal((await sandboxOverrideRes.json()).mode, 'sandbox');
      // Reset viewer back to free
      const viewerRow = db._store.users.find((u: any) => u.id === viewerBody.user.id);
      viewerRow.plan_tier = 'free';
      viewerRow.premium_expires_at = null;

      // 1c. verify-session rejects status: 'complete' when payment_status === 'unpaid'
      const unpaidVerRes = await handleApiRequest(
        new Request('https://prizm.example/api/billing/verify-session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: buyerAuth },
          body: JSON.stringify({ sessionId: 'cs_unpaid_complete' }),
        }),
        env
      );
      assert.equal(unpaidVerRes.status, 400);

      // 2. Verify session activates plus_monthly and persists _billing without leaking _billing to user.preferences
      const verPlusRes = await handleApiRequest(
        new Request('https://prizm.example/api/billing/verify-session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: buyerAuth },
          body: JSON.stringify({ sessionId: 'cs_live_plus_monthly' }),
        }),
        env
      );
      assert.equal(verPlusRes.status, 200);
      const verPlusBody = await verPlusRes.json();
      assert.equal(verPlusBody.tier, 'plus_monthly');
      assert.equal(verPlusBody.entitlements.maxSavedPalettes, 15);
      assert.equal(verPlusBody.entitlements.maxSavedColors, 50);
      assert.equal(verPlusBody.entitlements.dailyAiCredits, 1000);
      assert.equal(verPlusBody.entitlements.badge, 'Plus');
      assert.equal(verPlusBody.user.preferences._billing, undefined);

      // Plus user can ask Prizm AI for Tailwind/SCSS without proLockedFormat, while W3C JSON remains Pro-locked
      const plusTailwindChat = await handleApiRequest(
        new Request('https://prizm.example/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: buyerAuth },
          body: JSON.stringify({ message: 'Please give me Tailwind v4 theme tokens' }),
        }),
        env
      );
      assert.equal((await plusTailwindChat.json()).proLockedFormat, null);

      const plusJsonChat = await handleApiRequest(
        new Request('https://prizm.example/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: buyerAuth },
          body: JSON.stringify({ message: 'Export W3C JSON design tokens please' }),
        }),
        env
      );
      assert.equal((await plusJsonChat.json()).proLockedFormat, 'json');

      // 3. Updating user preferences preserves internal _billing metadata
      await handleApiRequest(
        new Request('https://prizm.example/api/preferences', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', Authorization: buyerAuth },
          body: JSON.stringify({ theme: 'light' }),
        }),
        env
      );
      const rawUserRow = db._store.users.find((u: any) => u.id === buyerBody.user.id);
      const parsedStoredPrefs = JSON.parse(rawUserRow.preferences_json);
      assert.equal(parsedStoredPrefs._billing.stripeSubscriptionId, 'sub_old_plus');

      // 4. Upgrading to pro_yearly via verify-session cancels old subscription sub_old_plus automatically
      const verProRes = await handleApiRequest(
        new Request('https://prizm.example/api/billing/verify-session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: buyerAuth },
          body: JSON.stringify({ sessionId: 'cs_live_pro_yearly' }),
        }),
        env
      );
      assert.equal(verProRes.status, 200);
      const verProBody = await verProRes.json();
      assert.equal(verProBody.tier, 'pro_yearly');
      assert.equal(verProBody.entitlements.maxSavedPalettes, 50);
      assert.equal(verProBody.entitlements.maxSavedColors, 200);
      assert.equal(verProBody.entitlements.dailyAiCredits, 3000);
      assert.equal(verProBody.entitlements.badge, 'Pro');
      assert.ok(
        stripeCalls.some(
          (c) => c.url === 'https://api.stripe.com/v1/subscriptions/sub_old_plus' && c.method === 'DELETE'
        )
      );

      // 5. Public Gold Crown Flex: buyer publishes a post and viewer adds buyer as friend
      const postRes = await handleApiRequest(
        new Request('https://prizm.example/api/posts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: buyerAuth },
          body: JSON.stringify({
            kind: 'palette',
            title: 'Golden Pro Palette',
            colors: ['#E0AF68', '#9D86E9', '#13141C'],
          }),
        }),
        env
      );
      assert.equal(postRes.status, 201);
      const createdPost = (await postRes.json()).post;
      assert.equal(createdPost.author.planTier, 'pro_yearly');
      assert.equal(createdPost.author.isPro, true);
      assert.equal(createdPost.author.badge, 'Pro');

      const feedRes = await handleApiRequest(new Request('https://prizm.example/api/posts'), env);
      const feedPosts = (await feedRes.json()).posts;
      assert.equal(feedPosts[0].author.isPro, true);
      assert.equal(feedPosts[0].author.badge, 'Pro');

      const addFriendRes = await handleApiRequest(
        new Request('https://prizm.example/api/friends', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: viewerAuth },
          body: JSON.stringify({ username: 'gold_buyer' }),
        }),
        env
      );
      assert.equal(addFriendRes.status, 201);
      const addedFriends = (await addFriendRes.json()).friends;
      assert.equal(addedFriends[0].username, 'gold_buyer');
      assert.equal(addedFriends[0].isPro, true);
      assert.equal(addedFriends[0].badge, 'Pro');

      // 5b. Expired recurring subscription suppresses public Gold Crown on Feed and Friends
      const savedExpiresAt = rawUserRow.premium_expires_at;
      rawUserRow.premium_expires_at = '2020-01-01T00:00:00.000Z';
      const expiredFeedRes = await handleApiRequest(new Request('https://prizm.example/api/posts'), env);
      const expiredFeedPosts = (await expiredFeedRes.json()).posts;
      assert.equal(expiredFeedPosts[0].author.planTier, 'free');
      assert.equal(expiredFeedPosts[0].author.isPro, false);
      assert.equal(expiredFeedPosts[0].author.badge, null);

      const expiredViewerMe = await handleApiRequest(
        new Request('https://prizm.example/api/auth/me', { headers: { Authorization: viewerAuth } }),
        env
      );
      const expiredViewerFriends = (await expiredViewerMe.json()).friends;
      assert.equal(expiredViewerFriends[0].planTier, 'free');
      assert.equal(expiredViewerFriends[0].isPro, false);
      assert.equal(expiredViewerFriends[0].badge, null);
      rawUserRow.premium_expires_at = savedExpiresAt;

      // 6. Live POST /api/billing/cancel cancels active Stripe subscription sub_new_pro and downgrades to free
      const cancelRes = await handleApiRequest(
        new Request('https://prizm.example/api/billing/cancel', {
          method: 'POST',
          headers: { Authorization: buyerAuth },
        }),
        env
      );
      assert.equal(cancelRes.status, 200);
      assert.equal((await cancelRes.json()).planTier, 'free');
      assert.ok(
        stripeCalls.some(
          (c) => c.url === 'https://api.stripe.com/v1/subscriptions/sub_new_pro' && c.method === 'DELETE'
        )
      );

      // 7. Webhook HMAC-SHA256 verification (POST /api/billing/webhook)
      const invalidWh = await handleApiRequest(
        new Request('https://prizm.example/api/billing/webhook', {
          method: 'POST',
          headers: { 'Stripe-Signature': 't=12345,v1=deadbeef' },
          body: JSON.stringify({ type: 'checkout.session.completed' }),
        }),
        env
      );
      assert.equal(invalidWh.status, 400);

      const whPayload = JSON.stringify({
        id: 'evt_live_lifetime',
        type: 'checkout.session.completed',
        data: {
          object: {
            id: 'cs_live_pro_lifetime',
            payment_status: 'paid',
            customer: 'cus_live_buyer_1',
            metadata: { userId: buyerBody.user.id, planId: 'pro_lifetime' },
          },
        },
      });
      const enc = new TextEncoder();
      const key = await crypto.subtle.importKey(
        'raw',
        enc.encode(env.STRIPE_WEBHOOK_SECRET),
        { name: 'HMAC', hash: 'SHA-256' },
        false,
        ['sign']
      );

      // 7a. Stale timestamp (> 300s drift) is rejected with 400 even when HMAC matches
      const staleTs = String(Math.floor(Date.now() / 1000) - 600);
      const staleSigBuf = await crypto.subtle.sign('HMAC', key, enc.encode(`${staleTs}.${whPayload}`));
      const staleSigHex = Array.from(new Uint8Array(staleSigBuf))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
      const staleWh = await handleApiRequest(
        new Request('https://prizm.example/api/billing/webhook', {
          method: 'POST',
          headers: { 'Stripe-Signature': `t=${staleTs},v1=${staleSigHex}` },
          body: whPayload,
        }),
        env
      );
      assert.equal(staleWh.status, 400);

      // 7b. Valid fresh timestamp succeeds
      const timestamp = String(Math.floor(Date.now() / 1000));
      const sigBuf = await crypto.subtle.sign('HMAC', key, enc.encode(`${timestamp}.${whPayload}`));
      const sigHex = Array.from(new Uint8Array(sigBuf))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');

      const validWh = await handleApiRequest(
        new Request('https://prizm.example/api/billing/webhook', {
          method: 'POST',
          headers: { 'Stripe-Signature': `t=${timestamp},v1=${sigHex}` },
          body: whPayload,
        }),
        env
      );
      assert.equal(validWh.status, 200);

      const afterWhMe = await handleApiRequest(
        new Request('https://prizm.example/api/auth/me', { headers: { Authorization: buyerAuth } }),
        env
      );
      const afterWhBody = await afterWhMe.json();
      assert.equal(afterWhBody.user.planTier, 'pro_lifetime');
      assert.equal(afterWhBody.user.premiumExpiresAt, null);
      assert.equal(afterWhBody.user.entitlements.badge, 'Lifetime Pro');

      // 7c. invoice.paid webhook renews/extends recurring subscription
      const invPayload = JSON.stringify({
        id: 'evt_invoice_paid_1',
        type: 'invoice.paid',
        data: {
          object: {
            id: 'in_live_1',
            customer: 'cus_live_buyer_1',
            subscription: 'sub_renewed_plus',
            subscription_details: {
              metadata: { userId: buyerBody.user.id, planId: 'plus_yearly' },
            },
          },
        },
      });
      const invSigBuf = await crypto.subtle.sign('HMAC', key, enc.encode(`${timestamp}.${invPayload}`));
      const invSigHex = Array.from(new Uint8Array(invSigBuf))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
      const invWhRes = await handleApiRequest(
        new Request('https://prizm.example/api/billing/webhook', {
          method: 'POST',
          headers: { 'Stripe-Signature': `t=${timestamp},v1=${invSigHex}` },
          body: invPayload,
        }),
        env
      );
      assert.equal(invWhRes.status, 200);
      assert.equal(rawUserRow.plan_tier, 'plus_yearly');
      assert.ok(rawUserRow.premium_expires_at && Date.parse(rawUserRow.premium_expires_at) > Date.now() + 300 * 86400000);
    } finally {
      globalThis.fetch = origFetch;
    }
  });

  test('Live Brevo email verification dispatch, SHA-256 OTP hashing, cooldown, expiry, 5-attempt lockout, and email uniqueness', async () => {
    const db = createMockD1();
    let nowMs = Date.parse('2026-11-13T18:00:00.000Z');
    const env: any = {
      DB: db,
      SESSION_SECRET: 'test-email-secret-key',
      BREVO_API_KEY: 'xkeysib-live-test-key-999',
      EMAIL_FROM: 'Prizm Studio <verify@example.com>',
      get __PRIZM_TEST_NOW_ISO() {
        return new Date(nowMs).toISOString();
      },
    };

    const brevoCalls: Array<{ url: string; headers: Record<string, string>; body: any }> = [];
    const resendCalls: Array<{ url: string; auth: string; body: any }> = [];
    let simulateBrevoFailure = false;
    let simulateBrevoThrow = false;
    const origFetch = globalThis.fetch;
    globalThis.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      if (url === 'https://api.brevo.com/v3/smtp/email') {
        const headersObj: Record<string, string> = {};
        const h = new Headers(init?.headers || {});
        h.forEach((v, k) => {
          headersObj[k.toLowerCase()] = v;
        });
        const parsedBody = JSON.parse(String(init?.body || '{}'));
        brevoCalls.push({ url, headers: headersObj, body: parsedBody });
        if (simulateBrevoThrow) {
          throw new TypeError('DNS resolution failure');
        }
        if (simulateBrevoFailure) {
          return new Response(JSON.stringify({ message: 'Unauthorized key' }), { status: 401 });
        }
        return new Response(JSON.stringify({ messageId: '<msg_123@brevo>' }), { status: 201 });
      }
      if (url === 'https://api.resend.com/emails') {
        const h = new Headers(init?.headers || {});
        resendCalls.push({
          url,
          auth: h.get('authorization') || '',
          body: JSON.parse(String(init?.body || '{}')),
        });
        return new Response(JSON.stringify({ id: 'email_resend_1' }), { status: 200 });
      }
      return origFetch(input, init);
    };

    try {
      // 1. Register user1 without an email and user2 with an existing email
      const reg1 = await handleApiRequest(
        new Request('https://prizm.example/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: 'verify_user1', password: 'password123' }),
        }),
        env
      );
      const reg1Body = await reg1.json();
      const token1 = 'v8-email-verify-token-1';
      const tokenHash1 = await sha256Hex(token1 + env.SESSION_SECRET);
      db._store.sessions.push({
        token_hash: tokenHash1,
        user_id: reg1Body.user.id,
        expires_at: new Date(nowMs + 86400000).toISOString(),
        created_at: new Date(nowMs).toISOString(),
      });
      const auth1 = `Bearer ${token1}`;

      await handleApiRequest(
        new Request('https://prizm.example/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: 'verify_user2', email: 'taken@example.com', password: 'password123' }),
        }),
        env
      );

      // 2. Requesting email code with no email on file and none in body returns 400 in live mode
      const noEmailRes = await handleApiRequest(
        new Request('https://prizm.example/api/auth/request-code', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: auth1 },
          body: JSON.stringify({ channel: 'email' }),
        }),
        env
      );
      assert.equal(noEmailRes.status, 400);

      // 3. Invalid email format returns 400; taken email returns 409
      const badEmailRes = await handleApiRequest(
        new Request('https://prizm.example/api/auth/request-code', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: auth1 },
          body: JSON.stringify({ channel: 'email', email: 'not-an-email' }),
        }),
        env
      );
      assert.equal(badEmailRes.status, 400);

      const takenEmailRes = await handleApiRequest(
        new Request('https://prizm.example/api/auth/request-code', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: auth1 },
          body: JSON.stringify({ channel: 'email', email: 'TAKEN@example.com' }),
        }),
        env
      );
      assert.equal(takenEmailRes.status, 409);

      // 4. Valid live Brevo request updates user email, hashes code in D1, strips _verification, and omits simulatedCode
      const req1 = await handleApiRequest(
        new Request('https://prizm.example/api/auth/request-code', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: auth1 },
          body: JSON.stringify({ channel: 'email', email: 'buyer1@example.com' }),
        }),
        env
      );
      assert.equal(req1.status, 200);
      const req1Body = await req1.json();
      assert.equal(req1Body.ok, true);
      assert.equal(req1Body.delivery, 'email');
      assert.equal(req1Body.email, 'buyer1@example.com');
      assert.equal(req1Body.simulatedCode, undefined);
      assert.equal(brevoCalls.length, 1);
      assert.equal(brevoCalls[0].headers['api-key'], 'xkeysib-live-test-key-999');
      assert.equal(brevoCalls[0].body.sender.name, 'Prizm Studio');
      assert.equal(brevoCalls[0].body.sender.email, 'verify@example.com');
      assert.equal(brevoCalls[0].body.to[0].email, 'buyer1@example.com');

      const codeMatch = String(brevoCalls[0].body.textContent || '').match(/\b(\d{6})\b/);
      assert.ok(codeMatch, 'Expected 6-digit code inside Brevo textContent');
      const liveCode1 = codeMatch ? codeMatch[1] : '';

      const userRow1 = db._store.users.find((u: any) => u.id === reg1Body.user.id);
      assert.equal(userRow1.email, 'buyer1@example.com');
      assert.notEqual(userRow1.pending_code, liveCode1, 'pending_code must be SHA-256 hashed, not plaintext');
      assert.equal(String(userRow1.pending_code).length, 64);

      const meRes = await handleApiRequest(
        new Request('https://prizm.example/api/auth/me', { headers: { Authorization: auth1 } }),
        env
      );
      const meBody = await meRes.json();
      assert.equal(meBody.user.preferences._verification, undefined);

      // 5. Resend within 60s returns 429 cooldown
      nowMs += 20 * 1000;
      const cooldownRes = await handleApiRequest(
        new Request('https://prizm.example/api/auth/request-code', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: auth1 },
          body: JSON.stringify({ channel: 'email' }),
        }),
        env
      );
      assert.equal(cooldownRes.status, 429);

      // 6. Advancing past 10 minutes (660s) expires the code
      nowMs += 11 * 60 * 1000;
      const expiredVerify = await handleApiRequest(
        new Request('https://prizm.example/api/auth/verify-code', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: auth1 },
          body: JSON.stringify({ code: liveCode1 }),
        }),
        env
      );
      assert.equal(expiredVerify.status, 400);

      // 7. Request fresh code and test 5-attempt brute-force lockout
      const req2 = await handleApiRequest(
        new Request('https://prizm.example/api/auth/request-code', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: auth1 },
          body: JSON.stringify({ channel: 'email' }),
        }),
        env
      );
      assert.equal(req2.status, 200);
      for (let attempt = 1; attempt <= 5; attempt++) {
        const wrongRes = await handleApiRequest(
          new Request('https://prizm.example/api/auth/verify-code', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: auth1 },
            body: JSON.stringify({ code: '000000' }),
          }),
          env
        );
        if (attempt < 5) {
          assert.equal(wrongRes.status, 400);
        } else {
          assert.equal(wrongRes.status, 429);
        }
      }
      assert.equal(userRow1.pending_code, null);

      // 8. Advance >60s, test upstream Brevo HTTP error (502) and network exception (502), then succeed and verify code
      nowMs += 65 * 1000;
      simulateBrevoThrow = true;
      const throwBrevoRes = await handleApiRequest(
        new Request('https://prizm.example/api/auth/request-code', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: auth1 },
          body: JSON.stringify({ channel: 'email' }),
        }),
        env
      );
      assert.equal(throwBrevoRes.status, 502);
      simulateBrevoThrow = false;

      simulateBrevoFailure = true;
      const failBrevoRes = await handleApiRequest(
        new Request('https://prizm.example/api/auth/request-code', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: auth1 },
          body: JSON.stringify({ channel: 'email' }),
        }),
        env
      );
      assert.equal(failBrevoRes.status, 502);
      simulateBrevoFailure = false;

      const req3 = await handleApiRequest(
        new Request('https://prizm.example/api/auth/request-code', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: auth1 },
          body: JSON.stringify({ channel: 'email' }),
        }),
        env
      );
      assert.equal(req3.status, 200);
      const lastBrevoCall = brevoCalls[brevoCalls.length - 1];
      const finalMatch = String(lastBrevoCall.body.textContent || '').match(/\b(\d{6})\b/);
      const finalCode = finalMatch ? finalMatch[1] : '';

      const okVerify = await handleApiRequest(
        new Request('https://prizm.example/api/auth/verify-code', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: auth1 },
          body: JSON.stringify({ code: finalCode }),
        }),
        env
      );
      assert.equal(okVerify.status, 200);
      const okVerifyBody = await okVerify.json();
      assert.equal(okVerifyBody.verifiedEmail, true);
      assert.equal(userRow1.verified_email, 1);
      assert.equal(userRow1.pending_code, null);

      // 9. Changing email resets verified_email to 0 and RESEND_API_KEY fallback parses bare EMAIL_FROM
      nowMs += 65 * 1000;
      const resendEnv: any = {
        DB: db,
        SESSION_SECRET: 'test-email-secret-key',
        RESEND_API_KEY: 're_test_fallback_456',
        EMAIL_FROM: 'verify@example.com',
        get __PRIZM_TEST_NOW_ISO() {
          return new Date(nowMs).toISOString();
        },
      };
      const reqResend = await handleApiRequest(
        new Request('https://prizm.example/api/auth/request-code', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: auth1 },
          body: JSON.stringify({ channel: 'email', email: 'buyer1_new@example.com' }),
        }),
        resendEnv
      );
      assert.equal(reqResend.status, 200);
      assert.equal(resendCalls.length, 1);
      assert.equal(resendCalls[0].auth, 'Bearer re_test_fallback_456');
      assert.equal(resendCalls[0].body.from, 'Prizm Studio <verify@example.com>');
      assert.equal(userRow1.email, 'buyer1_new@example.com');
      assert.equal(userRow1.verified_email, 0);
    } finally {
      globalThis.fetch = origFetch;
    }
  });
}
