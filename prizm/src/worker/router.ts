import type {
  Env,
  UserRow,
  UserProfile,
  AiQuotaState,
  PlanTier,
} from '../types/prizm.ts';
import {
  answerStudioAssistantMessage,
  scorePromptCreditCost,
  suggestHarmoniesForBase,
  synthesizeMoodPalette,
} from '../utils/prizmIntelligence.ts';
import {
  contrastRatio,
  getAllColorFormats,
  normalizeHex,
} from '../utils/colorMath.ts';
import { COLOR_CATALOG } from '../data/colorCatalog.ts';
import {
  DAILY_COOLDOWN_DAYS,
  getEligibleDailyCatalog,
  getDeterministicPreviewDailyColor,
  pickUniformRandomColor,
  subtractDaysIso,
} from '../utils/dailyColor.ts';
import {
  getTierEntitlements,
  resolveEffectiveTier,
} from '../utils/plans.ts';
import {
  hashPassword,
  makeSessionCookieHeader,
  parseSessionCookie,
  randomHex,
  sha256Hex,
  verifyPassword,
} from './auth.ts';

const json = (data: any, status: number = 200, extraHeaders: Record<string, string> = {}): Response =>
  Response.json(data, { status, headers: extraHeaders });

async function parseJson(request: Request): Promise<any> {
  try {
    return await request.json();
  } catch {
    return {};
  }
}

function getNowIso(env?: Env): string {
  if (env && typeof env.__PRIZM_TEST_NOW_ISO === 'string' && env.__PRIZM_TEST_NOW_ISO.trim()) {
    return env.__PRIZM_TEST_NOW_ISO.trim();
  }
  return new Date().toISOString();
}

function getUsageDate(env?: Env): string {
  return getNowIso(env).slice(0, 10);
}

function sanitizeUserRow(row: any, env: any = {}, nowIso: string = new Date().toISOString()): UserProfile | null {
  if (!row) return null;
  let socials = { instagram: '', dribbble: '', twitter: '', website: '' };
  try {
    socials = { ...socials, ...(JSON.parse(row.socials_json || '{}') || {}) };
  } catch {
    // ignore malformed json
  }

  let preferences = {};
  try {
    preferences = { ...preferences, ...(JSON.parse(row.preferences_json || '{}') || {}) };
  } catch {
    preferences = {};
  }

  const effectiveTier = resolveEffectiveTier(row, env, nowIso);
  const entitlements = getTierEntitlements(effectiveTier);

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
    preferences,
    planTier: effectiveTier,
    entitlements,
    premiumExpiresAt: row.premium_expires_at || null,
    createdAt: row.created_at,
  };
}

function sanitizePublicAuthor(row: any): Record<string, any> {
  return {
    id: row.id,
    username: row.username,
    displayName: row.display_name,
    avatarDataUrl: row.avatar_data_url || '',
    bio: row.bio || '',
  };
}

async function getSessionUser(request: Request, env: Env): Promise<any> {
  if (!env?.DB) return null;
  const token = parseSessionCookie(request);
  if (!token) return null;
  const tokenHash = await sha256Hex(token + (env.SESSION_SECRET || ''));
  const nowIso = getNowIso(env);
  const row = await env.DB.prepare(
    `SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ? LIMIT 1`
  )
    .bind(tokenHash, nowIso)
    .first();
  return row || null;
}

async function createUserSession(userId: string, env: Env, url: string): Promise<string> {
  const rawToken = randomHex(32);
  const tokenHash = await sha256Hex(rawToken + (env.SESSION_SECRET || ''));
  const now = new Date(Date.parse(getNowIso(env)) || Date.now());
  const expires = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  await env.DB.prepare(
    `INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)`
  )
    .bind(tokenHash, userId, expires.toISOString(), now.toISOString())
    .run();
  return makeSessionCookieHeader(rawToken, url, false);
}

async function getUserAiQuota(userId: string, tier: string, entitlements: any, env: Env): Promise<AiQuotaState> {
  const usageDate = getUsageDate(env);
  if (entitlements.unlimited) {
    return {
      usageDate,
      creditsUsed: 0,
      creditsRemaining: Infinity,
      dailyLimit: Infinity,
      freeMoodUsesRemaining: Infinity,
      moodUses: 0,
      unlimited: true,
    };
  }

  const row = await env.DB.prepare(
    `SELECT credits_used, mood_uses FROM ai_daily_usage WHERE user_id = ? AND usage_date = ? LIMIT 1`
  )
    .bind(userId, usageDate)
    .first();

  const creditsUsed = Number(row?.credits_used || 0);
  const moodUses = Number(row?.mood_uses || 0);
  const dailyLimit = entitlements.dailyAiCredits;
  const creditsRemaining = Math.max(0, dailyLimit - creditsUsed);
  const freeMoodUsesRemaining = entitlements.unlimitedMoodUses
    ? Infinity
    : Math.max(0, entitlements.dailyFreeMoodUses - moodUses);

  return {
    usageDate,
    creditsUsed,
    creditsRemaining,
    dailyLimit,
    freeMoodUsesRemaining,
    moodUses,
    unlimited: false,
  };
}

async function loadUserBundle(userRow: any, env: Env): Promise<any> {
  const uid = userRow.id;
  const nowIso = getNowIso(env);
  const tier = resolveEffectiveTier(userRow, env, nowIso);
  const entitlements = getTierEntitlements(tier);

  const [colorsRes, palettesRes, friendsRes, pmRes] = await Promise.all([
    env.DB.prepare(`SELECT * FROM saved_colors WHERE user_id = ? ORDER BY created_at DESC`).bind(uid).all(),
    env.DB.prepare(`SELECT * FROM saved_palettes WHERE user_id = ? ORDER BY updated_at DESC`).bind(uid).all(),
    env.DB.prepare(
      `SELECT u.id, u.username, u.display_name, u.avatar_data_url, u.bio FROM friends f JOIN users u ON u.id = f.friend_id WHERE f.user_id = ? ORDER BY f.created_at DESC`
    )
      .bind(uid)
      .all(),
    env.DB.prepare(
      `SELECT id, method_type, label, brand, last4, exp_month, exp_year, created_at FROM saved_payment_methods WHERE user_id = ? ORDER BY created_at DESC`
    )
      .bind(uid)
      .all(),
  ]);

  const savedColors = (colorsRes.results || []).map((c: any) => {
    let meta = {};
    try {
      meta = JSON.parse(c.meta_json || '{}');
    } catch {
      meta = {};
    }
    return { id: c.id, hex: c.hex, name: c.name, meta, createdAt: c.created_at };
  });

  const savedPalettes = (palettesRes.results || []).map((p: any) => {
    let colors: string[] = [];
    try {
      colors = JSON.parse(p.colors_json || '[]');
    } catch {
      colors = [];
    }
    return { id: p.id, name: p.name, colors, createdAt: p.created_at, updatedAt: p.updated_at };
  });

  const friends = (friendsRes.results || []).map(sanitizePublicAuthor);

  const savedPaymentMethods = (pmRes.results || []).map((m: any) => ({
    id: m.id,
    methodType: m.method_type,
    label: m.label,
    brand: m.brand,
    last4: m.last4,
    expMonth: m.exp_month,
    expYear: m.exp_year,
    createdAt: m.created_at,
  }));

  const aiQuota = await getUserAiQuota(uid, tier, entitlements, env);
  const user = sanitizeUserRow(userRow, env, nowIso);
  if (user) {
    user.aiQuota = aiQuota;
    user.savedPaymentMethods = savedPaymentMethods;
  }

  return {
    user,
    savedColors,
    savedPalettes,
    friends,
    savedPaymentMethods,
    aiQuota,
  };
}

function mapPostRow(r: any): any {
  let colors: string[] = [];
  let tags: string[] = [];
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

export async function handleApiRequest(request: Request, env: Env = {} as Env, ctx?: ExecutionContext): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method.toUpperCase();

  // 1. Health Endpoint
  if (path === '/api/health' && method === 'GET') {
    return json({
      ok: true,
      d1Bound: Boolean(env?.DB),
      engine: 'cloudflare-workers-prizm',
      timestamp: getNowIso(env),
    });
  }

  // Pre-load session user if available so AI endpoints & guest fallbacks can meter accurately
  const currentUser = await getSessionUser(request, env);

  // 2. Daily Color Endpoint (GET /api/daily-color)
  if (path === '/api/daily-color' && method === 'GET') {
    const todayIso = getUsageDate(env);
    const nowIso = getNowIso(env);

    if (!env?.DB) {
      const fallbackColor = getDeterministicPreviewDailyColor(COLOR_CATALOG, todayIso);
      const formats = fallbackColor ? getAllColorFormats(fallbackColor.hex) : null;
      return json({
        ok: true,
        offline: true,
        today: {
          pickDate: todayIso,
          hex: fallbackColor?.hex || '#8B75C9',
          name: fallbackColor?.name || 'Prizm Purple',
          createdAt: nowIso,
          catalog: fallbackColor,
          formats,
          whiteContrast: fallbackColor ? Number(contrastRatio(fallbackColor.hex, '#FFFFFF').toFixed(2)) : 4.5,
          blackContrast: fallbackColor ? Number(contrastRatio(fallbackColor.hex, '#000000').toFixed(2)) : 4.5,
        },
        recentPicks: [],
        stats: {
          totalCount: COLOR_CATALOG.length,
          eligibleCount: COLOR_CATALOG.length,
          blockedCount: 0,
          cooldownDays: DAILY_COOLDOWN_DAYS,
        },
      });
    }

    let todayRow = await env.DB.prepare(
      `SELECT pick_date, hex, name, created_at FROM daily_color_history WHERE pick_date = ? LIMIT 1`
    )
      .bind(todayIso)
      .first();

    const cutoffDate = subtractDaysIso(todayIso, DAILY_COOLDOWN_DAYS);

    if (!todayRow) {
      // Prior picks strictly before today in the cooldown window
      const priorHistory = await env.DB.prepare(
        `SELECT pick_date, hex, name FROM daily_color_history WHERE pick_date > ? AND pick_date < ? ORDER BY pick_date DESC`
      )
        .bind(cutoffDate, todayIso)
        .all();

      const { eligible } = getEligibleDailyCatalog(
        COLOR_CATALOG,
        priorHistory.results || [],
        todayIso,
        DAILY_COOLDOWN_DAYS
      );

      const pool = eligible.length > 0 ? eligible : COLOR_CATALOG;
      const chosen = pickUniformRandomColor(pool);
      await env.DB.prepare(
        `INSERT OR IGNORE INTO daily_color_history (pick_date, hex, name, created_at) VALUES (?, ?, ?, ?)`
      )
        .bind(todayIso, chosen.hex, chosen.name, nowIso)
        .run();

      todayRow = await env.DB.prepare(
        `SELECT pick_date, hex, name, created_at FROM daily_color_history WHERE pick_date = ? LIMIT 1`
      )
        .bind(todayIso)
        .first();
    }

    // Now todayRow is guaranteed to exist; query full cooldown history so cold & warm counts are 100% consistent
    const historyRes = await env.DB.prepare(
      `SELECT pick_date, hex, name FROM daily_color_history WHERE pick_date > ? ORDER BY pick_date DESC`
    )
      .bind(cutoffDate)
      .all();

    const { eligible, blockedHexes } = getEligibleDailyCatalog(
      COLOR_CATALOG,
      historyRes.results || [],
      todayIso,
      DAILY_COOLDOWN_DAYS
    );

    const recentRes = await env.DB.prepare(
      `SELECT pick_date, hex, name, created_at FROM daily_color_history WHERE pick_date <= ? ORDER BY pick_date DESC LIMIT 14`
    )
      .bind(todayIso)
      .all();

    const hex = todayRow?.hex || '#8B75C9';
    const name = todayRow?.name || 'Daily Color';
    const catalogEntry = COLOR_CATALOG.find((c) => normalizeHex(c.hex) === normalizeHex(hex)) || {
      hex,
      name,
      family: 'Daily',
    };
    const formats = getAllColorFormats(hex);
    const whiteContrast = contrastRatio(hex, '#FFFFFF');
    const blackContrast = contrastRatio(hex, '#000000');

    return json({
      ok: true,
      today: {
        pickDate: todayRow?.pick_date || todayIso,
        hex,
        name,
        createdAt: todayRow?.created_at || nowIso,
        catalog: catalogEntry,
        formats,
        whiteContrast: Number(whiteContrast.toFixed(2)),
        blackContrast: Number(blackContrast.toFixed(2)),
      },
      recentPicks: (recentRes.results || []).map((r: any) => ({
        pickDate: r.pick_date,
        hex: r.hex,
        name: r.name,
        createdAt: r.created_at,
      })),
      stats: {
        totalCount: COLOR_CATALOG.length,
        eligibleCount: eligible.length,
        blockedCount: blockedHexes.size,
        cooldownDays: DAILY_COOLDOWN_DAYS,
      },
    });
  }

  // 3. Prizm AI Color Suggestions & Mood Synthesizer
  if (path === '/api/ai-colors' && method === 'POST') {
    const body = await parseJson(request);
    const nowIso = getNowIso(env);
    const usageDate = getUsageDate(env);

    if (body?.mode === 'mood') {
      const prompt = body.prompt || 'Calm';

      if (!currentUser || !env?.DB) {
        const guestQuota = {
          usageDate,
          creditsUsed: 0,
          creditsRemaining: 300,
          dailyLimit: 300,
          freeMoodUsesRemaining: 3,
          moodUses: 0,
          unlimited: false,
        };
        return json({ ok: true, ...synthesizeMoodPalette(prompt), aiQuota: guestQuota });
      }

      const tier = resolveEffectiveTier(currentUser, env, nowIso);
      const entitlements = getTierEntitlements(tier);

      await env.DB.prepare(
        `INSERT OR IGNORE INTO ai_daily_usage (user_id, usage_date, credits_used, mood_uses, updated_at) VALUES (?, ?, 0, 0, ?)`
      )
        .bind(currentUser.id, usageDate, nowIso)
        .run();

      if (entitlements.unlimited || entitlements.unlimitedMoodUses) {
        await env.DB.prepare(
          `UPDATE ai_daily_usage SET mood_uses = mood_uses + 1, updated_at = ? WHERE user_id = ? AND usage_date = ?`
        )
          .bind(nowIso, currentUser.id, usageDate)
          .run();
      } else {
        // Try atomic free slot first
        const freeRes = await env.DB.prepare(
          `UPDATE ai_daily_usage SET mood_uses = mood_uses + 1, updated_at = ? WHERE user_id = ? AND usage_date = ? AND mood_uses < ?`
        )
          .bind(nowIso, currentUser.id, usageDate, entitlements.dailyFreeMoodUses)
          .run();

        if (!freeRes?.meta?.changes) {
          // Free slots exhausted -> Option A: atomic 40-credit deduction
          const creditRes = await env.DB.prepare(
            `UPDATE ai_daily_usage SET credits_used = credits_used + ?, mood_uses = mood_uses + 1, updated_at = ? WHERE user_id = ? AND usage_date = ? AND (credits_used + ?) <= ?`
          )
            .bind(40, nowIso, currentUser.id, usageDate, 40, entitlements.dailyAiCredits)
            .run();

          if (!creditRes?.meta?.changes) {
            const quota = await getUserAiQuota(currentUser.id, tier, entitlements, env);
            return json(
              {
                ok: false,
                code: 'AI_QUOTA_EXCEEDED',
                error:
                  'Daily AI credit quota exceeded for today. You used your 3 free mood generations and have insufficient AI credits (40 credits needed). Credits reset at 00:00 UTC, or upgrade to Pro for unlimited mood generations.',
                aiQuota: quota,
              },
              402
            );
          }
        }
      }

      const synth = synthesizeMoodPalette(prompt);
      const aiQuota = await getUserAiQuota(currentUser.id, tier, entitlements, env);
      return json({ ok: true, ...synth, aiQuota });
    }

    const harmonies = suggestHarmoniesForBase(body?.baseHex || '#8B75C9');
    let aiQuota = {
      usageDate,
      creditsUsed: 0,
      creditsRemaining: 300,
      dailyLimit: 300,
      freeMoodUsesRemaining: 3,
      moodUses: 0,
      unlimited: false,
    };
    if (currentUser && env?.DB) {
      const tier = resolveEffectiveTier(currentUser, env, nowIso);
      const entitlements = getTierEntitlements(tier);
      aiQuota = await getUserAiQuota(currentUser.id, tier, entitlements, env);
    }
    return json({ ok: true, ...harmonies, aiQuota });
  }

  // 4. Prizm AI Studio Assistant Chatbox
  if (path === '/api/chat' && method === 'POST') {
    const body = await parseJson(request);
    const message = body?.message || '';
    const nowIso = getNowIso(env);
    const usageDate = getUsageDate(env);

    let tier: PlanTier = 'free';
    let entitlements = getTierEntitlements('free');
    let allowProOutputs = false;
    let aiQuota = {
      usageDate,
      creditsUsed: 0,
      creditsRemaining: 300,
      dailyLimit: 300,
      freeMoodUsesRemaining: 3,
      moodUses: 0,
      unlimited: false,
    };

    if (currentUser && env?.DB) {
      tier = resolveEffectiveTier(currentUser, env, nowIso);
      entitlements = getTierEntitlements(tier);
      allowProOutputs = Boolean(entitlements.allowProExports);

      if (!entitlements.unlimited) {
        const cost = scorePromptCreditCost(message);

        await env.DB.prepare(
          `INSERT OR IGNORE INTO ai_daily_usage (user_id, usage_date, credits_used, mood_uses, updated_at) VALUES (?, ?, 0, 0, ?)`
        )
          .bind(currentUser.id, usageDate, nowIso)
          .run();

        const updateRes = await env.DB.prepare(
          `UPDATE ai_daily_usage SET credits_used = credits_used + ?, updated_at = ? WHERE user_id = ? AND usage_date = ? AND (credits_used + ?) <= ?`
        )
          .bind(cost, nowIso, currentUser.id, usageDate, cost, entitlements.dailyAiCredits)
          .run();

        if (!updateRes?.meta?.changes) {
          const quota = await getUserAiQuota(currentUser.id, tier, entitlements, env);
          return json(
            {
              ok: false,
              code: 'AI_QUOTA_EXCEEDED',
              error: `Daily AI credit quota exceeded for today (${cost} credits needed, ${quota.creditsRemaining} remaining). Credits reset at 00:00 UTC, or upgrade to Pro for 1,000 daily credits.`,
              aiQuota: quota,
            },
            402
          );
        }
      }

      aiQuota = await getUserAiQuota(currentUser.id, tier, entitlements, env);
    }

    const result = answerStudioAssistantMessage({
      message,
      activeColor: body?.activeColor || '#8B75C9',
      activePalette: body?.activePalette,
      history: body?.history || [],
      allowProOutputs,
    });

    return json({ ok: true, ...result, aiQuota });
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

  // 5. Public Community Feed Read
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
      const friendIds = new Set((fRes.results || []).map((x: any) => x.id));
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
          p.tags.some((t: string) => t.toLowerCase().includes(query))
      );
    }
    return json({ ok: true, posts });
  }

  // 6. Auth Endpoints
  if (path === '/api/auth/me' && method === 'GET') {
    if (!currentUser) {
      return json({
        ok: true,
        authenticated: false,
        user: null,
        savedColors: [],
        savedPalettes: [],
        friends: [],
        savedPaymentMethods: [],
        aiQuota: {
          usageDate: getUsageDate(env),
          creditsUsed: 0,
          creditsRemaining: 300,
          dailyLimit: 300,
          freeMoodUsesRemaining: 3,
          moodUses: 0,
          unlimited: false,
        },
      });
    }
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
    const nowIso = getNowIso(env);

    await env.DB.prepare(
      `INSERT INTO users (id, username, display_name, email, phone, password_hash, password_salt, auth_provider, plan_tier, preferences_json, premium_expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'free', '{}', NULL, ?)`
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

    let userRow: any = null;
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
    return json({ ok: false, code: 'AUTH_REQUIRED', error: 'Sign in or create an account to save, like, post, or manage preferences.' }, 401);
  }

  // 7. Preferences Sync (PUT /api/preferences)
  if (path === '/api/preferences' && method === 'PUT') {
    const body = await parseJson(request);
    let existingPrefs: Record<string, any> = {};
    try {
      existingPrefs = JSON.parse(currentUser.preferences_json || '{}') || {};
    } catch {
      existingPrefs = {};
    }

    const updatedPrefs: Record<string, any> = { ...existingPrefs };

    if (typeof body?.theme === 'string' && ['dark', 'light'].includes(body.theme)) {
      updatedPrefs.theme = body.theme;
    }
    if (typeof body?.accent === 'string' && ['purple', 'active', 'gold', 'coral', 'green', 'blue'].includes(body.accent)) {
      updatedPrefs.accent = body.accent;
    }
    if (typeof body?.highContrast === 'boolean') {
      updatedPrefs.highContrast = body.highContrast;
    }
    if (typeof body?.cvdMode === 'string' && ['normal', 'protanopia', 'deuteranopia', 'tritanopia', 'achromatopsia'].includes(body.cvdMode)) {
      updatedPrefs.cvdMode = body.cvdMode;
    }
    if (typeof body?.cvdAssist === 'boolean') {
      updatedPrefs.cvdAssist = body.cvdAssist;
    }
    if (typeof body?.cvdSimulateScreen === 'boolean') {
      updatedPrefs.cvdSimulateScreen = body.cvdSimulateScreen;
    }

    await env.DB.prepare(`UPDATE users SET preferences_json = ? WHERE id = ?`)
      .bind(JSON.stringify(updatedPrefs), currentUser.id)
      .run();

    return json({ ok: true, preferences: updatedPrefs });
  }

  // 8. Billing Endpoints
  if (path === '/api/billing/status' && method === 'GET') {
    const bundle = await loadUserBundle(currentUser, env);
    return json({
      ok: true,
      planTier: bundle.user.planTier,
      entitlements: bundle.user.entitlements,
      premiumExpiresAt: bundle.user.premiumExpiresAt,
      savedPaymentMethods: bundle.savedPaymentMethods,
    });
  }

  if (path === '/api/billing/checkout' && method === 'POST') {
    const body = await parseJson(request);
    const planId = body?.planId;

    if (planId === 'owner') {
      return json(
        {
          ok: false,
          code: 'OWNER_PLAN_RESTRICTED',
          error: 'The Owner plan cannot be purchased.',
        },
        403
      );
    }

    if (planId !== 'premium_monthly' && planId !== 'premium_lifetime') {
      return json(
        {
          ok: false,
          error: 'Invalid plan selected. Choose premium_monthly or premium_lifetime.',
        },
        400
      );
    }

    const methodType = String(body?.methodType || 'card').toLowerCase();
    const validMethods = ['card', 'apple_pay', 'google_pay', 'paypal', 'link', 'cash_app'];
    if (!validMethods.includes(methodType)) {
      return json({ ok: false, error: 'Invalid payment method type.' }, 400);
    }

    const nowIso = getNowIso(env);
    if (planId === 'premium_monthly') {
      const nowMs = Date.parse(nowIso) || Date.now();
      const expiresAt = new Date(nowMs + 30 * 24 * 60 * 60 * 1000).toISOString();
      await env.DB.prepare(`UPDATE users SET plan_tier = ?, premium_expires_at = ? WHERE id = ?`)
        .bind('premium_monthly', expiresAt, currentUser.id)
        .run();
    } else {
      await env.DB.prepare(`UPDATE users SET plan_tier = ?, premium_expires_at = NULL WHERE id = ?`)
        .bind('premium_lifetime', currentUser.id)
        .run();
    }

    const saveCard = Boolean(body?.saveCard || body?.saveMethod);
    if (saveCard) {
      const pmId = `pm_${crypto.randomUUID()}`;
      if (methodType === 'card') {
        const cardObj = body?.card || {};
        const rawNum = String(cardObj.cardNumber || body?.cardNumber || '');
        const rawLast4 = String(cardObj.last4 || body?.last4 || rawNum);
        const cleanDigits = rawLast4.replace(/\D/g, '');
        const last4 = cleanDigits.length >= 4 ? cleanDigits.slice(-4) : '4242';
        const brand = String(cardObj.brand || body?.brand || 'Card').trim() || 'Card';
        const expMonth = cardObj.expMonth || body?.expMonth ? String(cardObj.expMonth || body?.expMonth).padStart(2, '0') : null;
        const expYear = cardObj.expYear || body?.expYear ? String(cardObj.expYear || body?.expYear) : null;
        const label = `${brand} ending in ${last4}`;
        await env.DB.prepare(
          `INSERT INTO saved_payment_methods (id, user_id, method_type, label, brand, last4, exp_month, exp_year, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
          .bind(pmId, currentUser.id, 'card', label, brand, last4, expMonth, expYear, nowIso)
          .run();
      } else {
        const methodLabels: Record<string, string> = {
          apple_pay: 'Apple Pay',
          google_pay: 'Google Pay',
          paypal: 'PayPal',
          link: 'Link',
          cash_app: 'Cash App Pay',
        };
        const brand = methodLabels[methodType] || methodType;
        await env.DB.prepare(
          `INSERT INTO saved_payment_methods (id, user_id, method_type, label, brand, last4, exp_month, exp_year, created_at) VALUES (?, ?, ?, ?, ?, NULL, NULL, NULL, ?)`
        )
          .bind(pmId, currentUser.id, methodType, brand, brand, nowIso)
          .run();
      }
    }

    const updatedUser = await env.DB.prepare(`SELECT * FROM users WHERE id = ? LIMIT 1`).bind(currentUser.id).first();
    const bundle = await loadUserBundle(updatedUser, env);
    return json({
      ok: true,
      tier: bundle.user.planTier,
      entitlements: bundle.user.entitlements,
      user: bundle.user,
      savedPaymentMethods: bundle.savedPaymentMethods,
    });
  }

  if (path === '/api/billing/cancel' && method === 'POST') {
    await env.DB.prepare(`UPDATE users SET plan_tier = ?, premium_expires_at = NULL WHERE id = ?`)
      .bind('free', currentUser.id)
      .run();
    const updatedUser = await env.DB.prepare(`SELECT * FROM users WHERE id = ? LIMIT 1`).bind(currentUser.id).first();
    const bundle = await loadUserBundle(updatedUser, env);
    return json({ ok: true, planTier: 'free', user: bundle.user });
  }

  if (path.startsWith('/api/billing/payment-methods/') && method === 'DELETE') {
    const pmId = decodeURIComponent(path.slice('/api/billing/payment-methods/'.length));
    await env.DB.prepare(`DELETE FROM saved_payment_methods WHERE id = ? AND user_id = ?`)
      .bind(pmId, currentUser.id)
      .run();
    const bundle = await loadUserBundle(currentUser, env);
    return json({ ok: true, savedPaymentMethods: bundle.savedPaymentMethods });
  }

  // 9. Account Verification Endpoints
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
    return json({ ok: true, user: sanitizeUserRow(updated, env, getNowIso(env)) });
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
      .bind(currentUser.id, targetUser.id, getNowIso(env))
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

  // 10. Saved Colors (with Storage Cap Enforcement)
  if (path === '/api/saved/colors' && method === 'POST') {
    const body = await parseJson(request);
    const hex = normalizeHex(body?.hex);
    if (!hex) return json({ ok: false, error: 'Invalid HEX color.' }, 400);

    const nowIso = getNowIso(env);
    const tier = resolveEffectiveTier(currentUser, env, nowIso);
    const entitlements = getTierEntitlements(tier);

    const existing = await env.DB.prepare(
      `SELECT id FROM saved_colors WHERE user_id = ? AND hex = ? LIMIT 1`
    )
      .bind(currentUser.id, hex)
      .first();

    if (!existing && !entitlements.unlimited) {
      const countRow = await env.DB.prepare(
        `SELECT COUNT(*) AS cnt FROM saved_colors WHERE user_id = ?`
      )
        .bind(currentUser.id)
        .first();
      const current = Number(countRow?.cnt || 0);
      if (current >= entitlements.maxSavedColors) {
        return json(
          {
            ok: false,
            code: 'STORAGE_LIMIT_REACHED',
            error: `Storage limit reached for ${entitlements.label} tier (${entitlements.maxSavedColors} colors). Upgrade to Pro for 50 saved colors.`,
            tier,
            current,
            limit: entitlements.maxSavedColors,
          },
          403
        );
      }
    }

    const id = `col_${crypto.randomUUID()}`;
    const name = String(body?.name || hex).trim().slice(0, 60);
    const meta = JSON.stringify(body?.meta || {});
    await env.DB.prepare(
      `INSERT OR REPLACE INTO saved_colors (id, user_id, hex, name, meta_json, created_at) VALUES (?, ?, ?, ?, ?, ?)`
    )
      .bind(id, currentUser.id, hex, name, meta, nowIso)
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

  // 11. Saved Palettes (with Storage Cap Enforcement)
  if (path === '/api/saved/palettes' && method === 'POST') {
    const body = await parseJson(request);
    const colors = (Array.isArray(body?.colors) ? body.colors : []).map((c: any) => normalizeHex(c)).filter(Boolean).slice(0, 5);
    if (colors.length < 2) return json({ ok: false, error: 'Palette requires 2–5 valid colors.' }, 400);

    const nowIso = getNowIso(env);
    const tier = resolveEffectiveTier(currentUser, env, nowIso);
    const entitlements = getTierEntitlements(tier);

    if (!entitlements.unlimited) {
      const countRow = await env.DB.prepare(
        `SELECT COUNT(*) AS cnt FROM saved_palettes WHERE user_id = ?`
      )
        .bind(currentUser.id)
        .first();
      const current = Number(countRow?.cnt || 0);
      if (current >= entitlements.maxSavedPalettes) {
        return json(
          {
            ok: false,
            code: 'STORAGE_LIMIT_REACHED',
            error: `Storage limit reached for ${entitlements.label} tier (${entitlements.maxSavedPalettes} palettes). Upgrade to Pro for 15 saved palettes.`,
            tier,
            current,
            limit: entitlements.maxSavedPalettes,
          },
          403
        );
      }
    }

    const id = `pal_${crypto.randomUUID()}`;
    const name = String(body?.name || 'Untitled Palette').trim().slice(0, 60) || 'Untitled Palette';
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
    const colors = (Array.isArray(body?.colors) ? body.colors : []).map((c: any) => normalizeHex(c)).filter(Boolean).slice(0, 5);
    const name = String(body?.name || 'Untitled Palette').trim().slice(0, 60) || 'Untitled Palette';
    if (colors.length < 2) return json({ ok: false, error: 'Palette requires 2–5 valid colors.' }, 400);
    await env.DB.prepare(
      `UPDATE saved_palettes SET name = ?, colors_json = ?, updated_at = ? WHERE id = ? AND user_id = ?`
    )
      .bind(name, JSON.stringify(colors), getNowIso(env), id, currentUser.id)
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

  // 12. Community Feed Posts
  if (path === '/api/posts' && method === 'POST') {
    const body = await parseJson(request);
    const kind = ['palette', 'color', 'note'].includes(body?.kind) ? body.kind : 'palette';
    const title = String(body?.title || '').trim().slice(0, 80);
    const caption = String(body?.caption || '').trim().slice(0, 500);
    const colors = (Array.isArray(body?.colors) ? body.colors : []).map((c: any) => normalizeHex(c)).filter(Boolean).slice(0, 5);
    const tags = (Array.isArray(body?.tags) ? body.tags : [])
      .map((t: any) => String(t || '').trim().replace(/^#/, '').slice(0, 24))
      .filter(Boolean)
      .slice(0, 6);

    if (!title) return json({ ok: false, error: 'Post title is required.' }, 400);
    if ((kind === 'palette' || kind === 'color') && colors.length === 0) {
      return json({ ok: false, error: 'Attach at least one valid color.' }, 400);
    }

    const postId = `post_${crypto.randomUUID()}`;
    const nowIso = getNowIso(env);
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
        .bind(postId, currentUser.id, getNowIso(env))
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
      let colors: string[] = [];
      try {
        colors = JSON.parse(postRow.colors_json || '[]');
      } catch {
        colors = [];
      }

      const nowIso = getNowIso(env);
      const tier = resolveEffectiveTier(currentUser, env, nowIso);
      const entitlements = getTierEntitlements(tier);

      if (!entitlements.unlimited) {
        if (colors.length >= 2) {
          const countRow = await env.DB.prepare(
            `SELECT COUNT(*) AS cnt FROM saved_palettes WHERE user_id = ?`
          )
            .bind(currentUser.id)
            .first();
          const current = Number(countRow?.cnt || 0);
          if (current >= entitlements.maxSavedPalettes) {
            return json(
              {
                ok: false,
                code: 'STORAGE_LIMIT_REACHED',
                error: `Storage limit reached for ${entitlements.label} tier (${entitlements.maxSavedPalettes} palettes). Upgrade to Pro for 15 saved palettes.`,
                tier,
                current,
                limit: entitlements.maxSavedPalettes,
              },
              403
            );
          }
        } else if (colors.length === 1) {
          const hex = normalizeHex(colors[0]);
          if (hex) {
            const existingCol = await env.DB.prepare(
              `SELECT id FROM saved_colors WHERE user_id = ? AND hex = ? LIMIT 1`
            )
              .bind(currentUser.id, hex)
              .first();
            if (!existingCol) {
              const countRow = await env.DB.prepare(
                `SELECT COUNT(*) AS cnt FROM saved_colors WHERE user_id = ?`
              )
                .bind(currentUser.id)
                .first();
              const current = Number(countRow?.cnt || 0);
              if (current >= entitlements.maxSavedColors) {
                return json(
                  {
                    ok: false,
                    code: 'STORAGE_LIMIT_REACHED',
                    error: `Storage limit reached for ${entitlements.label} tier (${entitlements.maxSavedColors} colors). Upgrade to Pro for 50 saved colors.`,
                    tier,
                    current,
                    limit: entitlements.maxSavedColors,
                  },
                  403
                );
              }
            }
          }
        }
      }

      await env.DB.prepare(`INSERT INTO post_saves (post_id, user_id, created_at) VALUES (?, ?, ?)`)
        .bind(postId, currentUser.id, nowIso)
        .run();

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
