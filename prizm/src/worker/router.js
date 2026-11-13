import {
  answerStudioAssistantMessage,
  suggestHarmoniesForBase,
  synthesizeMoodPalette,
} from '../utils/prizmIntelligence.js';
import { normalizeHex } from '../utils/colorMath.js';
import {
  hashPassword,
  makeSessionCookieHeader,
  parseSessionCookie,
  randomHex,
  sha256Hex,
  verifyPassword,
} from './auth.js';

const json = (data, status = 200, extraHeaders = {}) =>
  Response.json(data, { status, headers: extraHeaders });

async function parseJson(request) {
  try {
    return await request.json();
  } catch {
    return {};
  }
}

function sanitizeUserRow(row) {
  if (!row) return null;
  let socials = { instagram: '', dribbble: '', twitter: '', website: '' };
  try {
    socials = { ...socials, ...(JSON.parse(row.socials_json || '{}') || {}) };
  } catch {
    // ignore malformed json
  }
  return {
    id: row.id,
    username: row.username,
    displayName: row.display_name,
    email: row.email || '',
    phone: row.phone || '',
    authProvider: row.auth_provider || 'local',
    verifiedEmail: Boolean(row.verified_email),
    verifiedPhone: Boolean(row.verified_phone),
    bio: row.bio || '',
    avatarDataUrl: row.avatar_data_url || '',
    socials,
    createdAt: row.created_at,
  };
}

function sanitizePublicAuthor(row) {
  return {
    id: row.id,
    username: row.username,
    displayName: row.display_name,
    avatarDataUrl: row.avatar_data_url || '',
    bio: row.bio || '',
  };
}

async function getSessionUser(request, env) {
  if (!env?.DB) return null;
  const token = parseSessionCookie(request);
  if (!token) return null;
  const tokenHash = await sha256Hex(token + (env.SESSION_SECRET || ''));
  const nowIso = new Date().toISOString();
  const row = await env.DB.prepare(
    `SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ? LIMIT 1`
  )
    .bind(tokenHash, nowIso)
    .first();
  return row || null;
}

async function createUserSession(userId, env, url) {
  const rawToken = randomHex(32);
  const tokenHash = await sha256Hex(rawToken + (env.SESSION_SECRET || ''));
  const now = new Date();
  const expires = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  await env.DB.prepare(
    `INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)`
  )
    .bind(tokenHash, userId, expires.toISOString(), now.toISOString())
    .run();
  return makeSessionCookieHeader(rawToken, url, false);
}

async function loadUserBundle(userRow, env) {
  const uid = userRow.id;
  const [colorsRes, palettesRes, friendsRes] = await Promise.all([
    env.DB.prepare(`SELECT * FROM saved_colors WHERE user_id = ? ORDER BY created_at DESC`).bind(uid).all(),
    env.DB.prepare(`SELECT * FROM saved_palettes WHERE user_id = ? ORDER BY updated_at DESC`).bind(uid).all(),
    env.DB.prepare(
      `SELECT u.id, u.username, u.display_name, u.avatar_data_url, u.bio FROM friends f JOIN users u ON u.id = f.friend_id WHERE f.user_id = ? ORDER BY f.created_at DESC`
    )
      .bind(uid)
      .all(),
  ]);

  const savedColors = (colorsRes.results || []).map((c) => {
    let meta = {};
    try {
      meta = JSON.parse(c.meta_json || '{}');
    } catch {
      meta = {};
    }
    return { id: c.id, hex: c.hex, name: c.name, meta, createdAt: c.created_at };
  });

  const savedPalettes = (palettesRes.results || []).map((p) => {
    let colors = [];
    try {
      colors = JSON.parse(p.colors_json || '[]');
    } catch {
      colors = [];
    }
    return { id: p.id, name: p.name, colors, createdAt: p.created_at, updatedAt: p.updated_at };
  });

  const friends = (friendsRes.results || []).map(sanitizePublicAuthor);
  return {
    user: sanitizeUserRow(userRow),
    savedColors,
    savedPalettes,
    friends,
  };
}

function mapPostRow(r) {
  let colors = [];
  let tags = [];
  try {
    colors = JSON.parse(r.colors_json || '[]');
  } catch {
    colors = [];
  }
  try {
    tags = JSON.parse(r.tags_json || '[]');
  } catch {
    tags = [];
  }
  return {
    id: r.id,
    kind: r.kind,
    title: r.title,
    caption: r.caption,
    colors,
    tags,
    createdAt: r.created_at,
    author: {
      id: r.author_id,
      username: r.author_username,
      displayName: r.author_display_name,
      avatarDataUrl: r.author_avatar || '',
    },
    likeCount: Number(r.like_count || 0),
    saveCount: Number(r.save_count || 0),
    likedByMe: Boolean(r.liked_by_me),
    savedByMe: Boolean(r.saved_by_me),
  };
}

export async function handleApiRequest(request, env = {}) {
  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method.toUpperCase();

  // 1. Health & Zero-API-Key Prizm AI Endpoints (always available even before D1 is linked)
  if (path === '/api/health' && method === 'GET') {
    return json({
      ok: true,
      d1Bound: Boolean(env?.DB),
      engine: 'cloudflare-workers-prizm',
      timestamp: new Date().toISOString(),
    });
  }

  if (path === '/api/ai-colors' && method === 'POST') {
    const body = await parseJson(request);
    if (body?.mode === 'mood') {
      return json({ ok: true, ...synthesizeMoodPalette(body.prompt || 'Calm') });
    }
    return json({ ok: true, ...suggestHarmoniesForBase(body?.baseHex || '#8B75C9') });
  }

  if (path === '/api/chat' && method === 'POST') {
    const body = await parseJson(request);
    const result = answerStudioAssistantMessage({
      message: body?.message || '',
      activeColor: body?.activeColor || '#8B75C9',
      activePalette: body?.activePalette,
      history: body?.history || [],
    });
    return json({ ok: true, ...result });
  }

  // All remaining account/database endpoints require D1 binding
  if (!env?.DB) {
    return json(
      {
        ok: false,
        code: 'D1_NOT_CONFIGURED',
        error: 'Cloudflare D1 database binding (DB) is not linked yet. Follow DEPLOY.md to create prizm-db.',
      },
      503
    );
  }

  const currentUser = await getSessionUser(request, env);

  // 2. Public Community Feed Read
  if (path === '/api/posts' && method === 'GET') {
    const uid = currentUser ? currentUser.id : '';
    const filter = (url.searchParams.get('filter') || 'all').toLowerCase();
    const query = (url.searchParams.get('q') || '').trim().toLowerCase();

    const rowsRes = await env.DB.prepare(
      `SELECT p.*, u.username AS author_username, u.display_name AS author_display_name, u.avatar_data_url AS author_avatar,
        (SELECT COUNT(*) FROM post_likes pl WHERE pl.post_id = p.id) AS like_count,
        (SELECT COUNT(*) FROM post_saves ps WHERE ps.post_id = p.id) AS save_count,
        (SELECT COUNT(*) FROM post_likes pl2 WHERE pl2.post_id = p.id AND pl2.user_id = ?) AS liked_by_me,
        (SELECT COUNT(*) FROM post_saves ps2 WHERE ps2.post_id = p.id AND ps2.user_id = ?) AS saved_by_me
      FROM posts p
      JOIN users u ON u.id = p.author_id
      ORDER BY p.created_at DESC`
    )
      .bind(uid, uid)
      .all();

    let posts = (rowsRes.results || []).map(mapPostRow);
    if (filter === 'palettes') posts = posts.filter((p) => p.kind === 'palette');
    else if (filter === 'colors') posts = posts.filter((p) => p.kind === 'color');
    else if (filter === 'friends' && currentUser) {
      const fRes = await env.DB.prepare(
        `SELECT u.id FROM friends f JOIN users u ON u.id = f.friend_id WHERE f.user_id = ?`
      )
        .bind(currentUser.id)
        .all();
      const friendIds = new Set((fRes.results || []).map((x) => x.id));
      friendIds.add(currentUser.id);
      posts = posts.filter((p) => friendIds.has(p.author.id));
    }

    if (query) {
      posts = posts.filter(
        (p) =>
          p.title.toLowerCase().includes(query) ||
          p.caption.toLowerCase().includes(query) ||
          p.author.username.toLowerCase().includes(query) ||
          p.author.displayName.toLowerCase().includes(query) ||
          p.tags.some((t) => t.toLowerCase().includes(query))
      );
    }
    return json({ ok: true, posts });
  }

  // 3. Auth Endpoints
  if (path === '/api/auth/me' && method === 'GET') {
    if (!currentUser) return json({ ok: true, authenticated: false, user: null, savedColors: [], savedPalettes: [], friends: [] });
    const bundle = await loadUserBundle(currentUser, env);
    return json({ ok: true, authenticated: true, ...bundle });
  }

  if (path === '/api/auth/register' && method === 'POST') {
    const body = await parseJson(request);
    const provider = ['local', 'google', 'apple', 'microsoft'].includes(body?.provider) ? body.provider : 'local';
    const rawUsername = String(body?.username || '').trim().replace(/^@/, '');
    if (!/^[a-zA-Z0-9_]{3,24}$/.test(rawUsername)) {
      return json({ ok: false, error: 'Username must be 3–24 characters using letters, numbers, or underscores.' }, 400);
    }

    const email = String(body?.email || '').trim().toLowerCase() || null;
    const phone = String(body?.phone || '').trim() || null;
    if (provider === 'local' && !email && !phone) {
      // Allow username + password registration seamlessly while keeping optional email/phone
    }

    const password = String(body?.password || '');
    if (provider === 'local' && password.length < 6) {
      return json({ ok: false, error: 'Password must be at least 6 characters.' }, 400);
    }

    const existingUser = await env.DB.prepare(`SELECT id FROM users WHERE LOWER(username) = ? LIMIT 1`)
      .bind(rawUsername.toLowerCase())
      .first();
    if (existingUser) return json({ ok: false, error: `Username "@${rawUsername}" is already taken.` }, 409);

    if (email) {
      const existingEmail = await env.DB.prepare(`SELECT id FROM users WHERE LOWER(email) = ? LIMIT 1`)
        .bind(email)
        .first();
      if (existingEmail) return json({ ok: false, error: 'An account with that email already exists.' }, 409);
    }

    if (phone) {
      const existingPhone = await env.DB.prepare(`SELECT id FROM users WHERE phone = ? LIMIT 1`).bind(phone).first();
      if (existingPhone) return json({ ok: false, error: 'An account with that phone number already exists.' }, 409);
    }

    const { salt, hash } = await hashPassword(provider === 'local' ? password : randomHex(18));
    const userId = `u_${crypto.randomUUID()}`;
    const displayName = String(body?.displayName || '').trim() || rawUsername;
    const nowIso = new Date().toISOString();

    await env.DB.prepare(
      `INSERT INTO users (id, username, display_name, email, phone, password_hash, password_salt, auth_provider, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(userId, rawUsername, displayName, email, phone, hash, salt, provider, nowIso)
      .run();

    const createdRow = await env.DB.prepare(`SELECT * FROM users WHERE id = ? LIMIT 1`).bind(userId).first();
    const cookie = await createUserSession(userId, env, request.url);
    const bundle = await loadUserBundle(createdRow, env);
    return json({ ok: true, authenticated: true, ...bundle }, 201, { 'Set-Cookie': cookie });
  }

  if (path === '/api/auth/login' && method === 'POST') {
    const body = await parseJson(request);
    const identifier = String(body?.identifier || '').trim().replace(/^@/, '');
    const password = String(body?.password || '');
    if (!identifier) return json({ ok: false, error: 'Enter your username, email, or phone number.' }, 400);

    let userRow = null;
    if (identifier.includes('@')) {
      userRow = await env.DB.prepare(`SELECT * FROM users WHERE LOWER(email) = ? LIMIT 1`).bind(identifier.toLowerCase()).first();
    }
    if (!userRow) {
      userRow = await env.DB.prepare(`SELECT * FROM users WHERE LOWER(username) = ? LIMIT 1`).bind(identifier.toLowerCase()).first();
    }
    if (!userRow) {
      userRow = await env.DB.prepare(`SELECT * FROM users WHERE phone = ? LIMIT 1`).bind(identifier).first();
    }

    if (!userRow) return json({ ok: false, error: 'Invalid credentials or account not found.' }, 401);

    const providerMatch =
      body?.provider &&
      ['google', 'apple', 'microsoft'].includes(body.provider) &&
      userRow.auth_provider === body.provider;

    if (!providerMatch) {
      const valid = await verifyPassword(password, userRow.password_salt, userRow.password_hash);
      if (!valid) return json({ ok: false, error: 'Incorrect password.' }, 401);
    }

    const cookie = await createUserSession(userRow.id, env, request.url);
    const bundle = await loadUserBundle(userRow, env);
    return json({ ok: true, authenticated: true, ...bundle }, 200, { 'Set-Cookie': cookie });
  }

  if (path === '/api/auth/logout' && method === 'POST') {
    const token = parseSessionCookie(request);
    if (token) {
      const tokenHash = await sha256Hex(token + (env.SESSION_SECRET || ''));
      await env.DB.prepare(`DELETE FROM sessions WHERE token_hash = ?`).bind(tokenHash).run();
    }
    return json({ ok: true }, 200, { 'Set-Cookie': makeSessionCookieHeader('', request.url, true) });
  }

  // All mutating personal/social endpoints require authenticated user
  if (!currentUser) {
    return json({ ok: false, code: 'AUTH_REQUIRED', error: 'Sign in or create an account to save, like, post, or manage friends.' }, 401);
  }

  if (path === '/api/auth/request-code' && method === 'POST') {
    const body = await parseJson(request);
    const channel = body?.channel === 'phone' ? 'phone' : 'email';
    const bytes = new Uint32Array(1);
    crypto.getRandomValues(bytes);
    const simulatedCode = String(100000 + (bytes[0] % 900000));
    await env.DB.prepare(`UPDATE users SET pending_code = ?, pending_channel = ? WHERE id = ?`)
      .bind(simulatedCode, channel, currentUser.id)
      .run();
    return json({ ok: true, channel, simulatedCode });
  }

  if (path === '/api/auth/verify-code' && method === 'POST') {
    const body = await parseJson(request);
    const code = String(body?.code || '').trim();
    if (!currentUser.pending_code || code !== currentUser.pending_code) {
      return json({ ok: false, error: 'Invalid or expired verification code.' }, 400);
    }
    const isPhone = currentUser.pending_channel === 'phone';
    if (isPhone) {
      await env.DB.prepare(`UPDATE users SET verified_phone = 1, pending_code = NULL, pending_channel = NULL WHERE id = ?`)
        .bind(currentUser.id)
        .run();
    } else {
      await env.DB.prepare(`UPDATE users SET verified_email = 1, pending_code = NULL, pending_channel = NULL WHERE id = ?`)
        .bind(currentUser.id)
        .run();
    }
    return json({ ok: true, verifiedEmail: !isPhone ? true : Boolean(currentUser.verified_email), verifiedPhone: isPhone ? true : Boolean(currentUser.verified_phone) });
  }

  if (path === '/api/profile' && method === 'PUT') {
    const body = await parseJson(request);
    const displayName = String(body?.displayName ?? currentUser.display_name).trim().slice(0, 48) || currentUser.username;
    const bio = String(body?.bio ?? currentUser.bio).trim().slice(0, 280);
    const avatarDataUrl = String(body?.avatarDataUrl ?? currentUser.avatar_data_url);
    if (avatarDataUrl.length > 250000) {
      return json({ ok: false, error: 'Avatar payload too large for profile storage (must be resized image or SVG).' }, 400);
    }
    const socials = {
      instagram: String(body?.socials?.instagram || '').trim().slice(0, 120),
      dribbble: String(body?.socials?.dribbble || '').trim().slice(0, 120),
      twitter: String(body?.socials?.twitter || '').trim().slice(0, 120),
      website: String(body?.socials?.website || '').trim().slice(0, 180),
    };
    await env.DB.prepare(`UPDATE users SET display_name = ?, bio = ?, avatar_data_url = ?, socials_json = ? WHERE id = ?`)
      .bind(displayName, bio, avatarDataUrl, JSON.stringify(socials), currentUser.id)
      .run();
    const updated = await env.DB.prepare(`SELECT * FROM users WHERE id = ? LIMIT 1`).bind(currentUser.id).first();
    return json({ ok: true, user: sanitizeUserRow(updated) });
  }

  if (path === '/api/friends' && method === 'POST') {
    const body = await parseJson(request);
    const targetHandle = String(body?.username || '').trim().replace(/^@/, '');
    if (!targetHandle) return json({ ok: false, error: 'Enter a @username to add.' }, 400);
    if (targetHandle.toLowerCase() === currentUser.username.toLowerCase()) {
      return json({ ok: false, error: 'You cannot add yourself as a friend.' }, 400);
    }
    const targetUser = await env.DB.prepare(`SELECT * FROM users WHERE LOWER(username) = ? LIMIT 1`)
      .bind(targetHandle.toLowerCase())
      .first();
    if (!targetUser) {
      return json({ ok: false, error: `No account "@${targetHandle}" exists yet — ask them to sign up first.` }, 404);
    }
    await env.DB.prepare(`INSERT OR IGNORE INTO friends (user_id, friend_id, created_at) VALUES (?, ?, ?)`)
      .bind(currentUser.id, targetUser.id, new Date().toISOString())
      .run();
    const bundle = await loadUserBundle(currentUser, env);
    return json({ ok: true, friends: bundle.friends });
  }

  if (path.startsWith('/api/friends/') && method === 'DELETE') {
    const targetId = decodeURIComponent(path.slice('/api/friends/'.length));
    await env.DB.prepare(`DELETE FROM friends WHERE user_id = ? AND friend_id = ?`)
      .bind(currentUser.id, targetId)
      .run();
    const bundle = await loadUserBundle(currentUser, env);
    return json({ ok: true, friends: bundle.friends });
  }

  if (path === '/api/saved/colors' && method === 'POST') {
    const body = await parseJson(request);
    const hex = normalizeHex(body?.hex);
    if (!hex) return json({ ok: false, error: 'Invalid HEX color.' }, 400);
    const id = `col_${crypto.randomUUID()}`;
    const name = String(body?.name || hex).trim().slice(0, 60);
    const meta = JSON.stringify(body?.meta || {});
    await env.DB.prepare(
      `INSERT OR REPLACE INTO saved_colors (id, user_id, hex, name, meta_json, created_at) VALUES (?, ?, ?, ?, ?, ?)`
    )
      .bind(id, currentUser.id, hex, name, meta, new Date().toISOString())
      .run();
    const bundle = await loadUserBundle(currentUser, env);
    return json({ ok: true, savedColors: bundle.savedColors }, 201);
  }

  if (path.startsWith('/api/saved/colors/') && method === 'DELETE') {
    const key = decodeURIComponent(path.slice('/api/saved/colors/'.length));
    if (key === 'all') {
      await env.DB.prepare(`DELETE FROM saved_colors WHERE user_id = ?`).bind(currentUser.id).run();
    } else {
      await env.DB.prepare(`DELETE FROM saved_colors WHERE user_id = ? AND (id = ? OR hex = ?)`)
        .bind(currentUser.id, key, normalizeHex(key) || key)
        .run();
    }
    const bundle = await loadUserBundle(currentUser, env);
    return json({ ok: true, savedColors: bundle.savedColors });
  }

  if (path === '/api/saved/palettes' && method === 'POST') {
    const body = await parseJson(request);
    const colors = (Array.isArray(body?.colors) ? body.colors : []).map((c) => normalizeHex(c)).filter(Boolean).slice(0, 5);
    if (colors.length < 2) return json({ ok: false, error: 'Palette requires 2–5 valid colors.' }, 400);
    const id = `pal_${crypto.randomUUID()}`;
    const name = String(body?.name || 'Untitled Palette').trim().slice(0, 60) || 'Untitled Palette';
    const nowIso = new Date().toISOString();
    await env.DB.prepare(
      `INSERT INTO saved_palettes (id, user_id, name, colors_json, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)`
    )
      .bind(id, currentUser.id, name, JSON.stringify(colors), nowIso, nowIso)
      .run();
    const bundle = await loadUserBundle(currentUser, env);
    return json({ ok: true, savedPalettes: bundle.savedPalettes }, 201);
  }

  if (path.startsWith('/api/saved/palettes/') && method === 'PUT') {
    const id = decodeURIComponent(path.slice('/api/saved/palettes/'.length));
    const body = await parseJson(request);
    const colors = (Array.isArray(body?.colors) ? body.colors : []).map((c) => normalizeHex(c)).filter(Boolean).slice(0, 5);
    const name = String(body?.name || 'Untitled Palette').trim().slice(0, 60) || 'Untitled Palette';
    if (colors.length < 2) return json({ ok: false, error: 'Palette requires 2–5 valid colors.' }, 400);
    await env.DB.prepare(
      `UPDATE saved_palettes SET name = ?, colors_json = ?, updated_at = ? WHERE id = ? AND user_id = ?`
    )
      .bind(name, JSON.stringify(colors), new Date().toISOString(), id, currentUser.id)
      .run();
    const bundle = await loadUserBundle(currentUser, env);
    return json({ ok: true, savedPalettes: bundle.savedPalettes });
  }

  if (path.startsWith('/api/saved/palettes/') && method === 'DELETE') {
    const key = decodeURIComponent(path.slice('/api/saved/palettes/'.length));
    if (key === 'all') {
      await env.DB.prepare(`DELETE FROM saved_palettes WHERE user_id = ?`).bind(currentUser.id).run();
    } else {
      await env.DB.prepare(`DELETE FROM saved_palettes WHERE user_id = ? AND id = ?`).bind(currentUser.id, key).run();
    }
    const bundle = await loadUserBundle(currentUser, env);
    return json({ ok: true, savedPalettes: bundle.savedPalettes });
  }

  if (path === '/api/posts' && method === 'POST') {
    const body = await parseJson(request);
    const kind = ['palette', 'color', 'note'].includes(body?.kind) ? body.kind : 'palette';
    const title = String(body?.title || '').trim().slice(0, 80);
    const caption = String(body?.caption || '').trim().slice(0, 500);
    const colors = (Array.isArray(body?.colors) ? body.colors : []).map((c) => normalizeHex(c)).filter(Boolean).slice(0, 5);
    const tags = (Array.isArray(body?.tags) ? body.tags : [])
      .map((t) => String(t || '').trim().replace(/^#/, '').slice(0, 24))
      .filter(Boolean)
      .slice(0, 6);

    if (!title) return json({ ok: false, error: 'Post title is required.' }, 400);
    if ((kind === 'palette' || kind === 'color') && colors.length === 0) {
      return json({ ok: false, error: 'Attach at least one valid color.' }, 400);
    }

    const postId = `post_${crypto.randomUUID()}`;
    const nowIso = new Date().toISOString();
    await env.DB.prepare(
      `INSERT INTO posts (id, author_id, kind, title, caption, colors_json, tags_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(postId, currentUser.id, kind, title, caption, JSON.stringify(colors), JSON.stringify(tags), nowIso)
      .run();

    const post = {
      id: postId,
      kind,
      title,
      caption,
      colors,
      tags,
      createdAt: nowIso,
      author: sanitizePublicAuthor(currentUser),
      likeCount: 0,
      saveCount: 0,
      likedByMe: false,
      savedByMe: false,
    };
    return json({ ok: true, post }, 201);
  }

  const likeMatch = path.match(/^\/api\/posts\/([^/]+)\/like$/);
  if (likeMatch && method === 'POST') {
    const postId = decodeURIComponent(likeMatch[1]);
    const postRow = await env.DB.prepare(`SELECT id FROM posts WHERE id = ? LIMIT 1`).bind(postId).first();
    if (!postRow) return json({ ok: false, error: 'Post not found.' }, 404);
    const existing = await env.DB.prepare(`SELECT post_id FROM post_likes WHERE post_id = ? AND user_id = ? LIMIT 1`)
      .bind(postId, currentUser.id)
      .first();
    if (existing) {
      await env.DB.prepare(`DELETE FROM post_likes WHERE post_id = ? AND user_id = ?`).bind(postId, currentUser.id).run();
    } else {
      await env.DB.prepare(`INSERT INTO post_likes (post_id, user_id, created_at) VALUES (?, ?, ?)`)
        .bind(postId, currentUser.id, new Date().toISOString())
        .run();
    }
    const countRow = await env.DB.prepare(`SELECT COUNT(*) AS cnt FROM post_likes WHERE post_id = ?`).bind(postId).first();
    return json({
      ok: true,
      liked: !existing,
      likeCount: Number(countRow?.cnt || 0),
    });
  }

  const saveMatch = path.match(/^\/api\/posts\/([^/]+)\/save$/);
  if (saveMatch && method === 'POST') {
    const postId = decodeURIComponent(saveMatch[1]);
    const postRow = await env.DB.prepare(`SELECT * FROM posts WHERE id = ? LIMIT 1`).bind(postId).first();
    if (!postRow) return json({ ok: false, error: 'Post not found.' }, 404);
    const existing = await env.DB.prepare(`SELECT post_id FROM post_saves WHERE post_id = ? AND user_id = ? LIMIT 1`)
      .bind(postId, currentUser.id)
      .first();
    if (existing) {
      await env.DB.prepare(`DELETE FROM post_saves WHERE post_id = ? AND user_id = ?`).bind(postId, currentUser.id).run();
    } else {
      await env.DB.prepare(`INSERT INTO post_saves (post_id, user_id, created_at) VALUES (?, ?, ?)`)
        .bind(postId, currentUser.id, new Date().toISOString())
        .run();
      let colors = [];
      try {
        colors = JSON.parse(postRow.colors_json || '[]');
      } catch {
        colors = [];
      }
      const nowIso = new Date().toISOString();
      if (colors.length >= 2) {
        await env.DB.prepare(
          `INSERT INTO saved_palettes (id, user_id, name, colors_json, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)`
        )
          .bind(`pal_${crypto.randomUUID()}`, currentUser.id, postRow.title || 'Community Palette', JSON.stringify(colors.slice(0, 5)), nowIso, nowIso)
          .run();
      } else if (colors.length === 1) {
        const hex = normalizeHex(colors[0]);
        if (hex) {
          await env.DB.prepare(
            `INSERT OR REPLACE INTO saved_colors (id, user_id, hex, name, meta_json, created_at) VALUES (?, ?, ?, ?, ?, ?)`
          )
            .bind(`col_${crypto.randomUUID()}`, currentUser.id, hex, postRow.title || hex, '{}', nowIso)
            .run();
        }
      }
    }
    const bundle = await loadUserBundle(currentUser, env);
    return json({ ok: true, saved: !existing, savedColors: bundle.savedColors, savedPalettes: bundle.savedPalettes });
  }

  if (path.startsWith('/api/posts/') && method === 'DELETE') {
    const postId = decodeURIComponent(path.slice('/api/posts/'.length));
    await env.DB.prepare(`DELETE FROM posts WHERE id = ? AND author_id = ?`).bind(postId, currentUser.id).run();
    return json({ ok: true });
  }

  return json({ ok: false, error: 'API route not found.' }, 404);
}
