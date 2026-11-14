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
import { ensureDeveloperSchema, syncPermanentOwnerAdminRow, syncDefaultTeamAdminRows } from '../../src/worker/schema.ts';
import { DEFAULT_ADMIN_USERNAME } from '../../src/utils/plans.ts';
import {
  DEFAULT_SITE_CONTROLS,
  getSiteControls,
  escapeCsvCell,
} from '../../src/worker/admin.ts';

/**
 * Lightweight in-memory D1Database test harness simulating prepare().bind().all/first/run()
 * so Cloudflare Worker SQL queries & handlers run directly inside Chrome V8 tests.
 */
function createMockD1() {
  const store: Record<string, any[]> = {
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
    admin_users: [],
    daily_color_meta: [],
    announcements: [],
    admin_audit_logs: [],
    site_settings: [],
  };

  const TABLE_COLUMNS: Record<string, { cid: number; name: string; type: string; notnull: number; dflt_value: any; pk: number }[]> = {
    users: [
      { cid: 0, name: 'id', type: 'TEXT', notnull: 1, dflt_value: null, pk: 1 },
      { cid: 1, name: 'username', type: 'TEXT', notnull: 1, dflt_value: null, pk: 0 },
      { cid: 2, name: 'display_name', type: 'TEXT', notnull: 1, dflt_value: null, pk: 0 },
      { cid: 3, name: 'email', type: 'TEXT', notnull: 0, dflt_value: null, pk: 0 },
      { cid: 4, name: 'phone', type: 'TEXT', notnull: 0, dflt_value: null, pk: 0 },
      { cid: 5, name: 'password_hash', type: 'TEXT', notnull: 1, dflt_value: null, pk: 0 },
      { cid: 6, name: 'password_salt', type: 'TEXT', notnull: 1, dflt_value: null, pk: 0 },
      { cid: 7, name: 'auth_provider', type: 'TEXT', notnull: 1, dflt_value: "'local'", pk: 0 },
      { cid: 8, name: 'verified_email', type: 'INTEGER', notnull: 1, dflt_value: '0', pk: 0 },
      { cid: 9, name: 'verified_phone', type: 'INTEGER', notnull: 1, dflt_value: '0', pk: 0 },
      { cid: 10, name: 'pending_code', type: 'TEXT', notnull: 0, dflt_value: null, pk: 0 },
      { cid: 11, name: 'pending_channel', type: 'TEXT', notnull: 0, dflt_value: null, pk: 0 },
      { cid: 12, name: 'bio', type: 'TEXT', notnull: 1, dflt_value: "''", pk: 0 },
      { cid: 13, name: 'avatar_data_url', type: 'TEXT', notnull: 1, dflt_value: "''", pk: 0 },
      { cid: 14, name: 'socials_json', type: 'TEXT', notnull: 1, dflt_value: "'{}'", pk: 0 },
      { cid: 15, name: 'created_at', type: 'TEXT', notnull: 1, dflt_value: null, pk: 0 },
      { cid: 16, name: 'plan_tier', type: 'TEXT', notnull: 1, dflt_value: "'free'", pk: 0 },
      { cid: 17, name: 'preferences_json', type: 'TEXT', notnull: 1, dflt_value: "'{}'", pk: 0 },
      { cid: 18, name: 'premium_expires_at', type: 'TEXT', notnull: 0, dflt_value: null, pk: 0 },
      { cid: 19, name: 'suspended_at', type: 'TEXT', notnull: 0, dflt_value: null, pk: 0 },
      { cid: 20, name: 'suspended_reason', type: 'TEXT', notnull: 1, dflt_value: "''", pk: 0 },
      { cid: 21, name: 'suspended_by', type: 'TEXT', notnull: 0, dflt_value: null, pk: 0 },
    ],
    sessions: [
      { cid: 0, name: 'token_hash', type: 'TEXT', notnull: 1, dflt_value: null, pk: 1 },
      { cid: 1, name: 'user_id', type: 'TEXT', notnull: 1, dflt_value: null, pk: 0 },
      { cid: 2, name: 'expires_at', type: 'TEXT', notnull: 1, dflt_value: null, pk: 0 },
      { cid: 3, name: 'created_at', type: 'TEXT', notnull: 1, dflt_value: null, pk: 0 },
    ],
    saved_colors: [
      { cid: 0, name: 'id', type: 'TEXT', notnull: 1, dflt_value: null, pk: 1 },
      { cid: 1, name: 'user_id', type: 'TEXT', notnull: 1, dflt_value: null, pk: 0 },
      { cid: 2, name: 'hex', type: 'TEXT', notnull: 1, dflt_value: null, pk: 0 },
      { cid: 3, name: 'name', type: 'TEXT', notnull: 1, dflt_value: null, pk: 0 },
      { cid: 4, name: 'meta_json', type: 'TEXT', notnull: 1, dflt_value: "'{}'", pk: 0 },
      { cid: 5, name: 'created_at', type: 'TEXT', notnull: 1, dflt_value: null, pk: 0 },
    ],
    saved_palettes: [
      { cid: 0, name: 'id', type: 'TEXT', notnull: 1, dflt_value: null, pk: 1 },
      { cid: 1, name: 'user_id', type: 'TEXT', notnull: 1, dflt_value: null, pk: 0 },
      { cid: 2, name: 'name', type: 'TEXT', notnull: 1, dflt_value: null, pk: 0 },
      { cid: 3, name: 'colors_json', type: 'TEXT', notnull: 1, dflt_value: null, pk: 0 },
      { cid: 4, name: 'created_at', type: 'TEXT', notnull: 1, dflt_value: null, pk: 0 },
      { cid: 5, name: 'updated_at', type: 'TEXT', notnull: 1, dflt_value: null, pk: 0 },
    ],
    friends: [
      { cid: 0, name: 'user_id', type: 'TEXT', notnull: 1, dflt_value: null, pk: 1 },
      { cid: 1, name: 'friend_id', type: 'TEXT', notnull: 1, dflt_value: null, pk: 2 },
      { cid: 2, name: 'created_at', type: 'TEXT', notnull: 1, dflt_value: null, pk: 0 },
    ],
    posts: [
      { cid: 0, name: 'id', type: 'TEXT', notnull: 1, dflt_value: null, pk: 1 },
      { cid: 1, name: 'author_id', type: 'TEXT', notnull: 1, dflt_value: null, pk: 0 },
      { cid: 2, name: 'kind', type: 'TEXT', notnull: 1, dflt_value: null, pk: 0 },
      { cid: 3, name: 'title', type: 'TEXT', notnull: 1, dflt_value: null, pk: 0 },
      { cid: 4, name: 'caption', type: 'TEXT', notnull: 1, dflt_value: "''", pk: 0 },
      { cid: 5, name: 'colors_json', type: 'TEXT', notnull: 1, dflt_value: "'[]'", pk: 0 },
      { cid: 6, name: 'tags_json', type: 'TEXT', notnull: 1, dflt_value: "'[]'", pk: 0 },
      { cid: 7, name: 'created_at', type: 'TEXT', notnull: 1, dflt_value: null, pk: 0 },
    ],
    post_likes: [
      { cid: 0, name: 'post_id', type: 'TEXT', notnull: 1, dflt_value: null, pk: 1 },
      { cid: 1, name: 'user_id', type: 'TEXT', notnull: 1, dflt_value: null, pk: 2 },
      { cid: 2, name: 'created_at', type: 'TEXT', notnull: 1, dflt_value: null, pk: 0 },
    ],
    post_saves: [
      { cid: 0, name: 'post_id', type: 'TEXT', notnull: 1, dflt_value: null, pk: 1 },
      { cid: 1, name: 'user_id', type: 'TEXT', notnull: 1, dflt_value: null, pk: 2 },
      { cid: 2, name: 'created_at', type: 'TEXT', notnull: 1, dflt_value: null, pk: 0 },
    ],
    daily_color_history: [
      { cid: 0, name: 'pick_date', type: 'TEXT', notnull: 1, dflt_value: null, pk: 1 },
      { cid: 1, name: 'hex', type: 'TEXT', notnull: 1, dflt_value: null, pk: 0 },
      { cid: 2, name: 'name', type: 'TEXT', notnull: 1, dflt_value: null, pk: 0 },
      { cid: 3, name: 'created_at', type: 'TEXT', notnull: 1, dflt_value: null, pk: 0 },
    ],
    ai_daily_usage: [
      { cid: 0, name: 'user_id', type: 'TEXT', notnull: 1, dflt_value: null, pk: 1 },
      { cid: 1, name: 'usage_date', type: 'TEXT', notnull: 1, dflt_value: null, pk: 2 },
      { cid: 2, name: 'credits_used', type: 'INTEGER', notnull: 1, dflt_value: '0', pk: 0 },
      { cid: 3, name: 'mood_uses', type: 'INTEGER', notnull: 1, dflt_value: '0', pk: 0 },
      { cid: 4, name: 'updated_at', type: 'TEXT', notnull: 1, dflt_value: null, pk: 0 },
    ],
    saved_payment_methods: [
      { cid: 0, name: 'id', type: 'TEXT', notnull: 1, dflt_value: null, pk: 1 },
      { cid: 1, name: 'user_id', type: 'TEXT', notnull: 1, dflt_value: null, pk: 0 },
      { cid: 2, name: 'method_type', type: 'TEXT', notnull: 1, dflt_value: null, pk: 0 },
      { cid: 3, name: 'label', type: 'TEXT', notnull: 1, dflt_value: null, pk: 0 },
      { cid: 4, name: 'brand', type: 'TEXT', notnull: 1, dflt_value: null, pk: 0 },
      { cid: 5, name: 'last4', type: 'TEXT', notnull: 0, dflt_value: null, pk: 0 },
      { cid: 6, name: 'exp_month', type: 'INTEGER', notnull: 0, dflt_value: null, pk: 0 },
      { cid: 7, name: 'exp_year', type: 'INTEGER', notnull: 0, dflt_value: null, pk: 0 },
      { cid: 8, name: 'created_at', type: 'TEXT', notnull: 1, dflt_value: null, pk: 0 },
    ],
    admin_users: [
      { cid: 0, name: 'user_id', type: 'TEXT', notnull: 1, dflt_value: null, pk: 1 },
      { cid: 1, name: 'role', type: 'TEXT', notnull: 1, dflt_value: null, pk: 0 },
      { cid: 2, name: 'permissions_json', type: 'TEXT', notnull: 1, dflt_value: "'{}'", pk: 0 },
      { cid: 3, name: 'granted_by', type: 'TEXT', notnull: 0, dflt_value: null, pk: 0 },
      { cid: 4, name: 'notes', type: 'TEXT', notnull: 1, dflt_value: "''", pk: 0 },
      { cid: 5, name: 'created_at', type: 'TEXT', notnull: 1, dflt_value: null, pk: 0 },
      { cid: 6, name: 'updated_at', type: 'TEXT', notnull: 1, dflt_value: null, pk: 0 },
    ],
    daily_color_meta: [
      { cid: 0, name: 'id', type: 'INTEGER', notnull: 1, dflt_value: null, pk: 1 },
      { cid: 1, name: 'reset_at', type: 'TEXT', notnull: 0, dflt_value: null, pk: 0 },
      { cid: 2, name: 'reset_by', type: 'TEXT', notnull: 0, dflt_value: null, pk: 0 },
      { cid: 3, name: 'override_pick_date', type: 'TEXT', notnull: 0, dflt_value: null, pk: 0 },
      { cid: 4, name: 'override_hex', type: 'TEXT', notnull: 0, dflt_value: null, pk: 0 },
      { cid: 5, name: 'override_name', type: 'TEXT', notnull: 0, dflt_value: null, pk: 0 },
      { cid: 6, name: 'reset_count', type: 'INTEGER', notnull: 1, dflt_value: '0', pk: 0 },
      { cid: 7, name: 'updated_at', type: 'TEXT', notnull: 1, dflt_value: null, pk: 0 },
    ],
    announcements: [
      { cid: 0, name: 'id', type: 'TEXT', notnull: 1, dflt_value: null, pk: 1 },
      { cid: 1, name: 'author_id', type: 'TEXT', notnull: 0, dflt_value: null, pk: 0 },
      { cid: 2, name: 'title', type: 'TEXT', notnull: 1, dflt_value: null, pk: 0 },
      { cid: 3, name: 'body', type: 'TEXT', notnull: 1, dflt_value: null, pk: 0 },
      { cid: 4, name: 'badge_label', type: 'TEXT', notnull: 1, dflt_value: "''", pk: 0 },
      { cid: 5, name: 'cta_label', type: 'TEXT', notnull: 1, dflt_value: "''", pk: 0 },
      { cid: 6, name: 'cta_url', type: 'TEXT', notnull: 1, dflt_value: "''", pk: 0 },
      { cid: 7, name: 'colors_json', type: 'TEXT', notnull: 1, dflt_value: "'[]'", pk: 0 },
      { cid: 8, name: 'style_json', type: 'TEXT', notnull: 1, dflt_value: "'{}'", pk: 0 },
      { cid: 9, name: 'priority', type: 'INTEGER', notnull: 1, dflt_value: '100', pk: 0 },
      { cid: 10, name: 'dismissible', type: 'INTEGER', notnull: 1, dflt_value: '0', pk: 0 },
      { cid: 11, name: 'active', type: 'INTEGER', notnull: 1, dflt_value: '1', pk: 0 },
      { cid: 12, name: 'starts_at', type: 'TEXT', notnull: 0, dflt_value: null, pk: 0 },
      { cid: 13, name: 'expires_at', type: 'TEXT', notnull: 0, dflt_value: null, pk: 0 },
      { cid: 14, name: 'created_at', type: 'TEXT', notnull: 1, dflt_value: null, pk: 0 },
      { cid: 15, name: 'updated_at', type: 'TEXT', notnull: 1, dflt_value: null, pk: 0 },
    ],
    admin_audit_logs: [
      { cid: 0, name: 'id', type: 'TEXT', notnull: 1, dflt_value: null, pk: 1 },
      { cid: 1, name: 'actor_user_id', type: 'TEXT', notnull: 1, dflt_value: null, pk: 0 },
      { cid: 2, name: 'actor_username', type: 'TEXT', notnull: 1, dflt_value: null, pk: 0 },
      { cid: 3, name: 'action', type: 'TEXT', notnull: 1, dflt_value: null, pk: 0 },
      { cid: 4, name: 'target_type', type: 'TEXT', notnull: 1, dflt_value: null, pk: 0 },
      { cid: 5, name: 'target_id', type: 'TEXT', notnull: 1, dflt_value: null, pk: 0 },
      { cid: 6, name: 'details_json', type: 'TEXT', notnull: 1, dflt_value: "'{}'", pk: 0 },
      { cid: 7, name: 'created_at', type: 'TEXT', notnull: 1, dflt_value: null, pk: 0 },
    ],
    site_settings: [
      { cid: 0, name: 'key', type: 'TEXT', notnull: 1, dflt_value: null, pk: 1 },
      { cid: 1, name: 'value_json', type: 'TEXT', notnull: 1, dflt_value: "'{}'", pk: 0 },
      { cid: 2, name: 'updated_by', type: 'TEXT', notnull: 0, dflt_value: null, pk: 0 },
      { cid: 3, name: 'updated_at', type: 'TEXT', notnull: 1, dflt_value: null, pk: 0 },
    ],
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
              if (!u) return null;
              const au = store.admin_users.find((a) => a.user_id === u.id);
              return {
                id: u.id,
                username: u.username,
                display_name: u.display_name,
                avatar_data_url: u.avatar_data_url,
                bio: u.bio,
                plan_tier: u.plan_tier,
                premium_expires_at: u.premium_expires_at,
                email: u.email,
                admin_role: au?.role || null,
              };
            })
            .filter(Boolean);
          return { results: rows };
        }
        if (q.startsWith('SELECT') && q.includes('FROM posts p JOIN users u')) {
          const rows = store.posts
            .map((p) => {
              const u = store.users.find((x) => x.id === p.author_id);
              if (!u) return null;
              const au = store.admin_users.find((a) => a.user_id === u.id);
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
                author_admin_role: au?.role || null,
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
        if (q.startsWith('PRAGMA table_info')) {
          const m = q.match(/PRAGMA\s+table_info\(["']?([a-zA-Z0-9_]+)["']?\)/i);
          const tbl = m ? m[1] : '';
          return { results: TABLE_COLUMNS[tbl] || [] };
        }
        if (q.includes('sqlite_master') && q.includes('table')) {
          const tableNames = [
            'admin_audit_logs',
            'admin_users',
            'ai_daily_usage',
            'announcements',
            'daily_color_history',
            'daily_color_meta',
            'friends',
            'post_likes',
            'post_saves',
            'posts',
            'saved_colors',
            'saved_palettes',
            'saved_payment_methods',
            'sessions',
            'site_settings',
            'users',
          ];
          return { results: tableNames.map((name) => ({ name })) };
        }
        if (q.includes('COUNT(*)') && q.includes('FROM') && !q.includes('WHERE user_id =') && !q.includes('post_likes') && !q.includes('post_saves')) {
          const m = q.match(/FROM\s+["']?([a-zA-Z0-9_]+)["']?/i);
          const tbl = m ? m[1] : '';
          const cnt = store[tbl] ? store[tbl].length : 0;
          return { results: [{ total: cnt, cnt, count: cnt }] };
        }
        if (q.startsWith('SELECT') && q.includes('FROM admin_users WHERE user_id =')) {
          const uid = params[0];
          const row = store.admin_users.find((a) => a.user_id === uid);
          return { results: row ? [row] : [] };
        }
        if (q.startsWith('SELECT') && q.includes('FROM admin_users a JOIN users u')) {
          const rows = store.admin_users
            .map((a) => {
              const u = store.users.find((x) => x.id === a.user_id);
              return u
                ? {
                    ...a,
                    username: u.username,
                    display_name: u.display_name,
                    email: u.email,
                    avatar_data_url: u.avatar_data_url,
                    plan_tier: u.plan_tier,
                  }
                : null;
            })
            .filter(Boolean)
            .sort((x, y) => (y.role === 'owner' ? 1 : 0) - (x.role === 'owner' ? 1 : 0) || x.created_at.localeCompare(y.created_at));
          return { results: rows };
        }
        if (q.startsWith('SELECT') && q.includes('FROM daily_color_meta')) {
          const row = store.daily_color_meta.find((m) => m.id === 1) || store.daily_color_meta[0] || null;
          return { results: row ? [row] : [] };
        }
        if (q.startsWith('SELECT') && q.includes('FROM announcements a') && q.includes('JOIN users u')) {
          const nowIso = params[0] || new Date().toISOString();
          const rows = store.announcements
            .filter((a) => {
              if (Number(a.active) !== 1) return false;
              if (a.starts_at && a.starts_at > nowIso) return false;
              if (a.expires_at && a.expires_at <= nowIso) return false;
              return true;
            })
            .map((a) => {
              const u = store.users.find((x) => x.id === a.author_id);
              return {
                ...a,
                author_username: u?.username || null,
                author_display_name: u?.display_name || null,
                author_avatar: u?.avatar_data_url || null,
              };
            })
            .sort((x, y) => (Number(y.priority) - Number(x.priority)) || String(y.updated_at).localeCompare(String(x.updated_at)));
          return { results: rows };
        }
        if (q.startsWith('SELECT') && q.includes('FROM announcements WHERE id =')) {
          const row = store.announcements.find((a) => a.id === params[0]);
          return { results: row ? [row] : [] };
        }
        if (q.startsWith('SELECT') && q.includes('FROM announcements')) {
          const rows = [...store.announcements].sort(
            (x, y) => (Number(y.priority) - Number(x.priority)) || String(y.updated_at).localeCompare(String(x.updated_at))
          );
          return { results: rows };
        }
        if (q.startsWith('SELECT') && q.includes('FROM admin_audit_logs')) {
          return { results: [...store.admin_audit_logs].sort((a, b) => b.created_at.localeCompare(a.created_at)) };
        }
        if (q.startsWith('SELECT') && q.includes('FROM site_settings WHERE key =')) {
          const m = q.match(/key\s*=\s*['"]([^'"]+)['"]/);
          const k = params[0] || (m ? m[1] : null);
          const row = store.site_settings.find((s) => s.key === k);
          return { results: row ? [row] : [] };
        }
        if (q.startsWith('SELECT') && q.includes('FROM site_settings')) {
          return { results: [...store.site_settings] };
        }
        if (q.startsWith('SELECT') && q.includes('plan_tier') && q.includes('FROM users') && !q.includes('WHERE id =')) {
          return { results: [...store.users] };
        }
        if (q.startsWith('SELECT') && q.includes('FROM ai_daily_usage') && !q.includes('WHERE user_id =')) {
          return { results: [...store.ai_daily_usage] };
        }
        const dynamicSelect = q.match(/^SELECT\s+(?:\*|COUNT\(\*\))\s+FROM\s+["']?([a-zA-Z0-9_]+)["']?(?:\s+ORDER\s+BY|\s+LIMIT|$)/i);
        if (dynamicSelect && store[dynamicSelect[1]]) {
          return { results: [...store[dynamicSelect[1]]] };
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
        } else if (q.startsWith('DELETE FROM sessions WHERE user_id NOT IN')) {
          const adminIds = new Set(store.admin_users.map((a: any) => a.user_id));
          const ghostUser = store.users.find((u: any) => u.username.toLowerCase() === 'ghostrider279');
          if (ghostUser) adminIds.add(ghostUser.id);
          const beforeLen = store.sessions.length;
          store.sessions = store.sessions.filter((s: any) => adminIds.has(s.user_id));
          const changes = beforeLen - store.sessions.length;
          return { meta: { changes }, changes };
        } else if (q.startsWith('DELETE FROM sessions WHERE user_id = ?')) {
          store.sessions = store.sessions.filter((s: any) => s.user_id !== params[0]);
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
        } else if (q.startsWith('UPDATE users SET verified_email = ?')) {
          const [val, uid] = params;
          const u = store.users.find((x) => x.id === uid);
          if (u) {
            u.verified_email = Number(val);
            u.pending_code = null;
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
        } else if (q.startsWith('DELETE FROM post_likes WHERE post_id IN')) {
          const authorId = params[0];
          const postIds = new Set(store.posts.filter((p) => p.author_id === authorId).map((p) => p.id));
          store.post_likes = store.post_likes.filter((l) => !postIds.has(l.post_id));
        } else if (q.startsWith('DELETE FROM post_likes')) {
          store.post_likes = store.post_likes.filter((l) => !(l.post_id === params[0] && l.user_id === params[1]));
        } else if (q.startsWith('INSERT INTO post_saves')) {
          store.post_saves.push({ post_id: params[0], user_id: params[1], created_at: params[2] });
        } else if (q.startsWith('DELETE FROM post_saves WHERE post_id IN')) {
          const authorId = params[0];
          const postIds = new Set(store.posts.filter((p) => p.author_id === authorId).map((p) => p.id));
          store.post_saves = store.post_saves.filter((s) => !postIds.has(s.post_id));
        } else if (q.startsWith('DELETE FROM post_saves')) {
          store.post_saves = store.post_saves.filter((s) => !(s.post_id === params[0] && s.user_id === params[1]));
        } else if (q.startsWith('INSERT INTO admin_users')) {
          let user_id: string;
          let role: string;
          let permissions_json: string;
          let granted_by: any;
          let notes: string;
          let created_at: string;
          let updated_at: string;

          if (q.includes("'owner'")) {
            user_id = params[0];
            role = 'owner';
            permissions_json = params[1];
            granted_by = params[2];
            notes = 'Permanent Prizm owner';
            created_at = params[3];
            updated_at = params[4];
          } else if (q.includes("'admin'")) {
            user_id = params[0];
            role = 'admin';
            permissions_json = params[1];
            granted_by = null;
            notes = 'Auto-seeded default Prizm Admin (@genai)';
            created_at = params[2];
            updated_at = params[3];
          } else {
            [user_id, role, permissions_json, granted_by, notes, created_at, updated_at] = params;
          }

          const existing = store.admin_users.find((a) => a.user_id === user_id);
          if (existing) {
            existing.role = role;
            existing.permissions_json = permissions_json;
            existing.notes = notes ?? existing.notes;
            existing.updated_at = updated_at;
          } else {
            store.admin_users.push({
              user_id,
              role,
              permissions_json,
              granted_by,
              notes: notes || '',
              created_at,
              updated_at,
            });
          }
        } else if (q.startsWith('DELETE FROM admin_users WHERE user_id = ?')) {
          store.admin_users = store.admin_users.filter((a) => a.user_id !== params[0]);
        } else if (q.startsWith('INSERT INTO daily_color_meta')) {
          let existing = store.daily_color_meta.find((m) => m.id === 1);
          if (!existing) {
            existing = {
              id: 1,
              reset_at: null,
              reset_by: null,
              override_pick_date: null,
              override_hex: null,
              override_name: null,
              reset_count: 0,
              updated_at: '',
            };
            store.daily_color_meta.push(existing);
          }
          if (q.includes('reset_count = daily_color_meta.reset_count + 1')) {
            const [reset_at, reset_by, updated_at] = params;
            existing.reset_at = reset_at;
            existing.reset_by = reset_by;
            existing.override_pick_date = null;
            existing.override_hex = null;
            existing.override_name = null;
            existing.reset_count = (existing.reset_count || 0) + 1;
            existing.updated_at = updated_at;
          } else {
            const [reset_at, reset_by, override_pick_date, override_hex, override_name, updated_at] = params;
            existing.reset_at = reset_at ?? existing.reset_at;
            existing.reset_by = reset_by ?? existing.reset_by;
            existing.override_pick_date = override_pick_date;
            existing.override_hex = override_hex;
            existing.override_name = override_name;
            existing.updated_at = updated_at;
          }
        } else if (q.startsWith('INSERT INTO daily_color_history') && q.includes('ON CONFLICT')) {
          const [pick_date, hex, name, created_at] = params;
          const existing = store.daily_color_history.find((d) => d.pick_date === pick_date);
          if (existing) {
            existing.hex = hex;
            existing.name = name;
            existing.created_at = created_at;
          } else {
            store.daily_color_history.push({ pick_date, hex, name, created_at });
          }
        } else if (q.startsWith('DELETE FROM daily_color_history WHERE pick_date < ?')) {
          store.daily_color_history = store.daily_color_history.filter((d) => d.pick_date >= params[0]);
        } else if (q.startsWith('DELETE FROM daily_color_history')) {
          store.daily_color_history = [];
        } else if (q.startsWith('INSERT INTO announcements')) {
          const [id, author_id, title, body, badge_label, cta_label, cta_url, colors_json, style_json, priority, dismissible, active, starts_at, expires_at, created_at, updated_at] = params;
          store.announcements.push({
            id,
            author_id,
            title,
            body,
            badge_label,
            cta_label,
            cta_url,
            colors_json,
            style_json,
            priority,
            dismissible,
            active,
            starts_at,
            expires_at,
            created_at,
            updated_at,
          });
        } else if (q.startsWith('UPDATE announcements SET')) {
          const [title, body, badge_label, cta_label, cta_url, colors_json, style_json, priority, dismissible, active, starts_at, expires_at, updated_at, id] = params;
          const a = store.announcements.find((x) => x.id === id);
          if (a) {
            a.title = title; a.body = body; a.badge_label = badge_label; a.cta_label = cta_label; a.cta_url = cta_url;
            a.colors_json = colors_json; a.style_json = style_json; a.priority = priority; a.dismissible = dismissible;
            a.active = active; a.starts_at = starts_at; a.expires_at = expires_at; a.updated_at = updated_at;
          }
        } else if (q.startsWith('DELETE FROM announcements WHERE id = ?')) {
          store.announcements = store.announcements.filter((a) => a.id !== params[0]);
        } else if (q.startsWith('INSERT INTO admin_audit_logs')) {
          const [id, actor_user_id, actor_username, action, target_type, target_id, details_json, created_at] = params;
          store.admin_audit_logs.push({
            id,
            actor_user_id,
            actor_username,
            action,
            target_type,
            target_id,
            details_json,
            created_at,
          });
        } else if (q.startsWith('UPDATE users SET suspended_at = ?')) {
          const [suspended_at, suspended_reason, suspended_by, uid] = params;
          const u = store.users.find((x) => x.id === uid);
          if (u) {
            u.suspended_at = suspended_at;
            u.suspended_reason = suspended_reason;
            u.suspended_by = suspended_by;
          }
        } else if (q.startsWith('UPDATE users SET suspended_at = NULL')) {
          const [uid] = params;
          const u = store.users.find((x) => x.id === uid);
          if (u) {
            u.suspended_at = null;
            u.suspended_reason = '';
            u.suspended_by = null;
          }
        } else if (q.startsWith('DELETE FROM sessions WHERE user_id = ?')) {
          store.sessions = store.sessions.filter((s) => s.user_id !== params[0]);
        } else if (q.startsWith('DELETE FROM sessions WHERE token_hash = ?')) {
          store.sessions = store.sessions.filter((s) => s.token_hash !== params[0]);
        } else if (q.startsWith('DELETE FROM users WHERE id = ?')) {
          store.users = store.users.filter((u) => u.id !== params[0]);
          store.sessions = store.sessions.filter((s) => s.user_id !== params[0]);
        } else if (q.startsWith('UPDATE ai_daily_usage SET credits_used = 0, mood_uses = 0')) {
          const [updated_at, uid, udate] = params;
          const a = store.ai_daily_usage.find((x) => x.user_id === uid && x.usage_date === udate);
          if (a) {
            a.credits_used = 0;
            a.mood_uses = 0;
            a.updated_at = updated_at;
          }
        } else if (q.startsWith('DELETE FROM ai_daily_usage WHERE user_id = ?')) {
          store.ai_daily_usage = store.ai_daily_usage.filter((x) => x.user_id !== params[0]);
        } else if (q.startsWith('UPDATE posts SET title = ?, caption = ?, tags_json = ? WHERE id = ?')) {
          const [title, caption, tags_json, id] = params;
          const p = store.posts.find((x) => x.id === id);
          if (p) {
            p.title = title;
            p.caption = caption;
            p.tags_json = tags_json;
          }
        } else if (q.startsWith('UPDATE users SET password_hash = ?, password_salt = ?, preferences_json = ? WHERE id = ?')) {
          const [hash, salt, prefs, uid] = params;
          const u = store.users.find((x) => x.id === uid);
          if (u) {
            u.password_hash = hash;
            u.password_salt = salt;
            u.preferences_json = prefs;
          }
        } else if (q.startsWith('INSERT INTO site_settings') || q.startsWith('INSERT OR REPLACE INTO site_settings')) {
          const [key, value_json, updated_by, updated_at] = params;
          const existing = store.site_settings.find((s) => s.key === key);
          if (existing) {
            if (!q.includes('DO NOTHING')) {
              existing.value_json = value_json;
              existing.updated_by = updated_by;
              existing.updated_at = updated_at;
            }
          } else {
            store.site_settings.push({ key, value_json, updated_by, updated_at });
          }
          return { meta: { changes: 1 }, changes: 1 };
        } else if (q.startsWith('DELETE FROM posts WHERE author_id = ?')) {
          store.posts = store.posts.filter((p) => p.author_id !== params[0]);
        } else if (q.startsWith('DELETE FROM posts WHERE id = ?')) {
          store.posts = store.posts.filter((p) => p.id !== params[0]);
          store.post_likes = store.post_likes.filter((l) => l.post_id !== params[0]);
          store.post_saves = store.post_saves.filter((s) => s.post_id !== params[0]);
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

  test('ensureDeveloperSchema and syncPermanentOwnerAdminRow run idempotently and cache promise', async () => {
    const executedStatements: string[] = [];
    const boundArgs: any[][] = [];
    let usersTableCols = [{ name: 'id' }, { name: 'username' }];
    let userRows: any[] = [];
    let adminUserRows: any[] = [];

    const mockDb: any = {
      prepare(sql: string) {
        const normalized = sql.replace(/\s+/g, ' ').trim();
        executedStatements.push(normalized);
        let currentBinds: any[] = [];
        return {
          bind(...args: any[]) {
            currentBinds = args;
            boundArgs.push(args);
            return this;
          },
          async first() {
            if (normalized.includes('FROM users WHERE LOWER(username)')) {
              const uname = String(currentBinds[0] || '').toLowerCase();
              return userRows.find((u) => u.username.toLowerCase() === uname) || null;
            }
            return null;
          },
          async all() {
            if (normalized === 'PRAGMA table_info(users)') {
              return { results: usersTableCols };
            }
            return { results: [] };
          },
          async run() {
            if (normalized.startsWith('ALTER TABLE users ADD COLUMN')) {
              const colName = normalized.split('ADD COLUMN ')[1].split(' ')[0].trim();
              usersTableCols.push({ name: colName });
            }
            if (normalized.startsWith('INSERT INTO admin_users')) {
              adminUserRows.push({
                user_id: currentBinds[0],
                role: 'owner',
                permissions_json: currentBinds[1],
                granted_by: currentBinds[2],
                notes: 'Permanent Prizm owner',
                created_at: currentBinds[3],
                updated_at: currentBinds[4],
              });
            }
            return { success: true };
          },
        };
      },
    };

    // 1. Initial run when ghostrider279 does NOT exist
    await ensureDeveloperSchema(mockDb, '2026-01-01T00:00:00.000Z');
    // All 3 missing columns should have been added
    assert.ok(usersTableCols.some((c) => c.name === 'suspended_at'));
    assert.ok(usersTableCols.some((c) => c.name === 'suspended_reason'));
    assert.ok(usersTableCols.some((c) => c.name === 'suspended_by'));
    // admin_users should still be empty (ghostrider279 not yet registered)
    assert.equal(adminUserRows.length, 0);

    // 2. WeakMap caching: second call on same mockDb object should return cached promise immediately
    const prevCount = executedStatements.length;
    await ensureDeveloperSchema(mockDb, '2026-01-01T00:00:00.000Z');
    assert.equal(executedStatements.length, prevCount);

    // 3. Register ghostrider279 and call syncPermanentOwnerAdminRow directly
    userRows.push({ id: 'owner-uid-1', username: 'ghostrider279' });
    await syncPermanentOwnerAdminRow(mockDb, '2026-01-01T12:00:00.000Z');
    assert.equal(adminUserRows.length, 1);
    assert.equal(adminUserRows[0].user_id, 'owner-uid-1');
    assert.equal(adminUserRows[0].role, 'owner');
    assert.equal(adminUserRows[0].granted_by, 'owner-uid-1');
    const perms = JSON.parse(adminUserRows[0].permissions_json);
    assert.equal(perms.manage_admins, true);
    assert.equal(perms.daily_color, true);
    assert.equal(perms.announcements, true);

    // 4. Fresh isolate/db instance with existing columns and existing owner user
    const mockDb2: any = {
      prepare(sql: string) {
        const normalized = sql.replace(/\s+/g, ' ').trim();
        return {
          bind(...args: any[]) {
            return this;
          },
          async first() {
            return { id: 'owner-uid-1' };
          },
          async all() {
            if (normalized === 'PRAGMA table_info(users)') {
              return { results: [{ name: 'suspended_at' }, { name: 'suspended_reason' }, { name: 'suspended_by' }] };
            }
            return { results: [] };
          },
          async run() {
            return { success: true };
          },
        };
      },
    };
    await ensureDeveloperSchema(mockDb2, '2026-01-02T00:00:00.000Z');

    // 5. Handling errors clears WeakMap entry
    let failOnce = true;
    const failingDb: any = {
      prepare() {
        if (failOnce) {
          throw new Error('Simulated D1 outage');
        }
        return {
          bind() { return this; },
          async first() { return null; },
          async all() { return { results: [] }; },
          async run() { return { success: true }; },
        };
      },
    };
    let threw = false;
    try {
      await ensureDeveloperSchema(failingDb);
    } catch {
      threw = true;
    }
    assert.ok(threw, 'Expected initial failure to throw');
    failOnce = false;
    // Next attempt on failingDb should retry and succeed now that error cleared from WeakMap
    await ensureDeveloperSchema(failingDb);

    // 6. Null/invalid db safety
    await ensureDeveloperSchema(null as any);
    await ensureDeveloperSchema({} as any);
    await syncPermanentOwnerAdminRow(null as any);
  });

  test('Developer Console: Protected Admin Engine, owner privileges, security gates, table viewer, moderation, daily color, announcements, and audit logging', async () => {
    const db = createMockD1();
    const env: any = {
      DB: db,
      SESSION_SECRET: 'test-admin-secret-key',
      __PRIZM_TEST_NOW_ISO: '2026-11-14T12:00:00.000Z',
    };

    // 1. Owner registration auto-sets planTier='owner', isOwner=true, adminAccess.role='owner', and syncs admin_users
    const ownerRegRes = await handleApiRequest(
      new Request('https://prizm.example/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: 'ghostrider279',
          displayName: 'Ghost Rider',
          email: 'ghostrider279@prizm.test',
          password: 'password123',
        }),
      }),
      env
    );
    assert.equal(ownerRegRes.status, 201);
    const ownerRegBody = await ownerRegRes.json();
    assert.equal(ownerRegBody.user.planTier, 'owner');
    assert.equal(ownerRegBody.user.isOwner, true);
    assert.ok(ownerRegBody.user.adminAccess, 'Owner should receive adminAccess summary');
    assert.equal(ownerRegBody.user.adminAccess.role, 'owner');
    assert.equal(ownerRegBody.user.adminAccess.isPermanentOwner, true);
    assert.equal(ownerRegBody.user.adminAccess.permissions.manage_admins, true);
    assert.equal(ownerRegBody.user.adminAccess.permissions.tables, true);
    assert.equal(ownerRegBody.user.adminAccess.permissions.daily_color, true);
    assert.equal(ownerRegBody.user.adminAccess.permissions.announcements, true);
    assert.equal(db._store.admin_users.length, 1);
    assert.equal(db._store.admin_users[0].role, 'owner');
    const ownerId = ownerRegBody.user.id;

    async function makeUserAuth(userId: string) {
      const rawToken = `token_${userId}`;
      const tokenHash = await sha256Hex(rawToken + env.SESSION_SECRET);
      db._store.sessions.push({
        token_hash: tokenHash,
        user_id: userId,
        expires_at: '2028-01-01T00:00:00.000Z',
        created_at: env.__PRIZM_TEST_NOW_ISO,
      });
      return {
        cookie: `prizm_session=${rawToken}`,
        rawToken,
        authHeader: `Bearer ${rawToken}`,
      };
    }

    const ownerAuth = await makeUserAuth(ownerId);
    const ownerAuthHeader = ownerAuth.authHeader;

    // 2. Security gates: guests (401), non-admin users (403), scoped moderator permissions
    const guestOverviewRes = await handleApiRequest(
      new Request('https://prizm.example/api/admin/overview'),
      env
    );
    assert.equal(guestOverviewRes.status, 401);

    // Register a normal user (@normal_user)
    const normalRegRes = await handleApiRequest(
      new Request('https://prizm.example/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: 'normal_user',
          displayName: 'Normal User',
          email: 'normal@prizm.test',
          password: 'password123',
        }),
      }),
      env
    );
    assert.equal(normalRegRes.status, 201);
    const normalRegBody = await normalRegRes.json();
    const normalUserId = normalRegBody.user.id;
    const normalAuth = await makeUserAuth(normalUserId);
    const normalAuthHeader = normalAuth.authHeader;

    // Normal user trying admin overview -> 403
    const normalOverviewRes = await handleApiRequest(
      new Request('https://prizm.example/api/admin/overview', {
        headers: { Authorization: normalAuthHeader },
      }),
      env
    );
    assert.equal(normalOverviewRes.status, 403);

    // Register a moderator user (@mod_user) and grant moderator role (moderate_posts, moderate_users, analytics)
    const modRegRes = await handleApiRequest(
      new Request('https://prizm.example/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: 'mod_user',
          displayName: 'Moderator Alex',
          email: 'mod@prizm.test',
          password: 'password123',
        }),
      }),
      env
    );
    assert.equal(modRegRes.status, 201);
    const modUserId = (await modRegRes.json()).user.id;
    const modAuth = await makeUserAuth(modUserId);
    const modAuthHeader = modAuth.authHeader;

    // Add admin_users row for moderator with default moderator permissions
    db._store.admin_users.push({
      user_id: modUserId,
      role: 'moderator',
      permissions_json: JSON.stringify({
        analytics: true,
        tables: false,
        moderate_posts: true,
        moderate_users: true,
        daily_color: false,
        announcements: false,
        manage_admins: false,
      }),
      granted_by: ownerId,
      notes: 'Test moderator',
      created_at: env.__PRIZM_TEST_NOW_ISO,
      updated_at: env.__PRIZM_TEST_NOW_ISO,
    });

    // Moderator accessing /api/admin/tables -> 403 (tables: false)
    const modTablesRes = await handleApiRequest(
      new Request('https://prizm.example/api/admin/tables', {
        headers: { Authorization: modAuthHeader },
      }),
      env
    );
    assert.equal(modTablesRes.status, 403);

    // Moderator accessing /api/admin/team -> 403 (manage_admins: false)
    const modTeamRes = await handleApiRequest(
      new Request('https://prizm.example/api/admin/team', {
        headers: { Authorization: modAuthHeader },
      }),
      env
    );
    assert.equal(modTeamRes.status, 403);

    // Moderator accessing /api/admin/overview -> 200 (analytics: true)
    const modOverviewRes = await handleApiRequest(
      new Request('https://prizm.example/api/admin/overview', {
        headers: { Authorization: modAuthHeader },
      }),
      env
    );
    assert.equal(modOverviewRes.status, 200);

    // 3. Table viewer & dynamic exports (as owner)
    const ownerTablesRes = await handleApiRequest(
      new Request('https://prizm.example/api/admin/tables', {
        headers: { Authorization: ownerAuthHeader },
      }),
      env
    );
    assert.equal(ownerTablesRes.status, 200);
    const tablesBody = await ownerTablesRes.json();
    assert.ok(Array.isArray(tablesBody.tables));
    assert.equal(tablesBody.tables.length, 16);
    const usersTableMeta = tablesBody.tables.find((t: any) => t.name === 'users');
    assert.ok(usersTableMeta);
    assert.ok(usersTableMeta.rowCount >= 3);

    // Query users table data with redaction
    const usersDataRes = await handleApiRequest(
      new Request('https://prizm.example/api/admin/tables/users?page=1&limit=10', {
        headers: { Authorization: ownerAuthHeader },
      }),
      env
    );
    assert.equal(usersDataRes.status, 200);
    const usersDataBody = await usersDataRes.json();
    assert.equal(usersDataBody.table, 'users');
    assert.ok(usersDataBody.rows.length >= 3);
    for (const u of usersDataBody.rows) {
      assert.equal(u.password_hash, '[REDACTED]');
      assert.equal(u.password_salt, '[REDACTED]');
    }

    // Sessions table data with masked token_hash
    const sessionsDataRes = await handleApiRequest(
      new Request('https://prizm.example/api/admin/tables/sessions', {
        headers: { Authorization: ownerAuthHeader },
      }),
      env
    );
    assert.equal(sessionsDataRes.status, 200);
    const sessionsDataBody = await sessionsDataRes.json();
    for (const s of sessionsDataBody.rows) {
      assert.ok(s.token_hash.includes('...'), `Expected token_hash to be masked, got ${s.token_hash}`);
    }

    // CSV export
    const csvExportRes = await handleApiRequest(
      new Request('https://prizm.example/api/admin/tables/users/export?format=csv', {
        headers: { Authorization: ownerAuthHeader },
      }),
      env
    );
    assert.equal(csvExportRes.status, 200);
    assert.ok(csvExportRes.headers.get('Content-Type')?.includes('text/csv'));
    const csvText = await csvExportRes.text();
    assert.ok(csvText.includes('username'));
    assert.ok(csvText.includes('[REDACTED]'));

    // JSON export
    const jsonExportRes = await handleApiRequest(
      new Request('https://prizm.example/api/admin/tables/users/export?format=json', {
        headers: { Authorization: ownerAuthHeader },
      }),
      env
    );
    assert.equal(jsonExportRes.status, 200);
    assert.ok(jsonExportRes.headers.get('Content-Type')?.includes('application/json'));

    // 404 on invalid table
    const notFoundTable = await handleApiRequest(
      new Request('https://prizm.example/api/admin/tables/non_existent_table', {
        headers: { Authorization: ownerAuthHeader },
      }),
      env
    );
    assert.equal(notFoundTable.status, 404);

    // 4. Post moderation (as moderator)
    // Create a post as normal user
    const postRes = await handleApiRequest(
      new Request('https://prizm.example/api/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: normalAuthHeader },
        body: JSON.stringify({
          kind: 'palette',
          title: 'Spammy Title',
          caption: 'Spam Caption',
          colors: ['#112233', '#445566'],
          tags: ['spam'],
        }),
      }),
      env
    );
    assert.equal(postRes.status, 201);
    const postBody = await postRes.json();
    const postId = postBody.post.id;

    // Moderator patches post title
    const patchPostRes = await handleApiRequest(
      new Request(`https://prizm.example/api/admin/posts/${postId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: modAuthHeader },
        body: JSON.stringify({ title: 'Cleaned Title', caption: 'Cleaned Caption' }),
      }),
      env
    );
    assert.equal(patchPostRes.status, 200);

    // Moderator deletes post
    const deletePostRes = await handleApiRequest(
      new Request(`https://prizm.example/api/admin/posts/${postId}`, {
        method: 'DELETE',
        headers: { Authorization: modAuthHeader },
      }),
      env
    );
    assert.equal(deletePostRes.status, 200);
    assert.equal(db._store.posts.find((p: any) => p.id === postId), undefined);

    // 5. User moderation & dossier & suspension lifecycle & protections
    const dossierRes = await handleApiRequest(
      new Request(`https://prizm.example/api/admin/users/${normalUserId}`, {
        headers: { Authorization: modAuthHeader },
      }),
      env
    );
    assert.equal(dossierRes.status, 200);
    const dossier = await dossierRes.json();
    assert.equal(dossier.user.username, 'normal_user');

    // Moderator changes user plan tier
    const planChangeRes = await handleApiRequest(
      new Request(`https://prizm.example/api/admin/users/${normalUserId}/plan`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: modAuthHeader },
        body: JSON.stringify({ planTier: 'plus_monthly' }),
      }),
      env
    );
    assert.equal(planChangeRes.status, 200);
    assert.equal(db._store.users.find((u: any) => u.id === normalUserId)?.plan_tier, 'plus_monthly');

    // Moderator force-verifies email
    const verifyEmailRes = await handleApiRequest(
      new Request(`https://prizm.example/api/admin/users/${normalUserId}/verify-email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: modAuthHeader },
        body: JSON.stringify({ verified: true }),
      }),
      env
    );
    assert.equal(verifyEmailRes.status, 200);
    assert.equal(db._store.users.find((u: any) => u.id === normalUserId)?.verified_email, 1);

    // Moderator resets user AI usage
    const resetAiRes = await handleApiRequest(
      new Request(`https://prizm.example/api/admin/users/${normalUserId}/reset-ai-usage`, {
        method: 'POST',
        headers: { Authorization: modAuthHeader },
      }),
      env
    );
    assert.equal(resetAiRes.status, 200);

    // Suspend normal user
    const suspendRes = await handleApiRequest(
      new Request(`https://prizm.example/api/admin/users/${normalUserId}/suspend`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: modAuthHeader },
        body: JSON.stringify({ reason: 'Abuse of platform' }),
      }),
      env
    );
    assert.equal(suspendRes.status, 200);
    assert.ok(db._store.users.find((u: any) => u.id === normalUserId)?.suspended_at);

    // Existing session token for normal user should now be invalidated
    const suspendedMeRes = await handleApiRequest(
      new Request('https://prizm.example/api/auth/me', {
        headers: { Authorization: normalAuthHeader },
      }),
      env
    );
    const suspendedMeBody = await suspendedMeRes.json();
    assert.equal(suspendedMeBody.authenticated, false);

    // Logging in as suspended user should return 403 ACCOUNT_SUSPENDED
    const suspendedLoginRes = await handleApiRequest(
      new Request('https://prizm.example/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: 'normal_user', password: 'password123' }),
      }),
      env
    );
    assert.equal(suspendedLoginRes.status, 403);
    const suspendedLoginBody = await suspendedLoginRes.json();
    assert.equal(suspendedLoginBody.code, 'ACCOUNT_SUSPENDED');

    // Unsuspend normal user
    const unsuspendRes = await handleApiRequest(
      new Request(`https://prizm.example/api/admin/users/${normalUserId}/unsuspend`, {
        method: 'POST',
        headers: { Authorization: modAuthHeader },
      }),
      env
    );
    assert.equal(unsuspendRes.status, 200);

    // Login succeeds after unsuspend
    const unsuspendedLoginRes = await handleApiRequest(
      new Request('https://prizm.example/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: 'normal_user', password: 'password123' }),
      }),
      env
    );
    assert.equal(unsuspendedLoginRes.status, 200);

    // Permanent Owner Protection
    // Trying to suspend @ghostrider279 -> 403
    const suspendOwnerRes = await handleApiRequest(
      new Request(`https://prizm.example/api/admin/users/${ownerId}/suspend`, {
        method: 'POST',
        headers: { Authorization: modAuthHeader },
      }),
      env
    );
    assert.equal(suspendOwnerRes.status, 403);

    // Trying to downgrade @ghostrider279's plan tier away from 'owner' -> 403
    const downgradeOwnerRes = await handleApiRequest(
      new Request(`https://prizm.example/api/admin/users/${ownerId}/plan`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: modAuthHeader },
        body: JSON.stringify({ planTier: 'free' }),
      }),
      env
    );
    assert.equal(downgradeOwnerRes.status, 403);

    // Trying to delete @ghostrider279 -> 403
    const deleteOwnerRes = await handleApiRequest(
      new Request(`https://prizm.example/api/admin/users/${ownerId}`, {
        method: 'DELETE',
        headers: { Authorization: modAuthHeader },
      }),
      env
    );
    assert.equal(deleteOwnerRes.status, 403);

    // Owner self-suspension -> 400
    const selfSuspendRes = await handleApiRequest(
      new Request(`https://prizm.example/api/admin/users/${ownerId}/suspend`, {
        method: 'POST',
        headers: { Authorization: ownerAuthHeader },
      }),
      env
    );
    assert.equal(selfSuspendRes.status, 400);

    // Owner self-deletion -> 400
    const selfDeleteRes = await handleApiRequest(
      new Request(`https://prizm.example/api/admin/users/${ownerId}`, {
        method: 'DELETE',
        headers: { Authorization: ownerAuthHeader },
      }),
      env
    );
    assert.equal(selfDeleteRes.status, 400);

    // Delete normal user -> 200
    const deleteNormalRes = await handleApiRequest(
      new Request(`https://prizm.example/api/admin/users/${normalUserId}`, {
        method: 'DELETE',
        headers: { Authorization: modAuthHeader },
      }),
      env
    );
    assert.equal(deleteNormalRes.status, 200);
    assert.equal(db._store.users.find((u: any) => u.id === normalUserId), undefined);

    // 6. Daily Color Operations & Public Sync
    const publicDailyColorBefore = await handleApiRequest(
      new Request('https://prizm.example/api/daily-color'),
      env
    );
    assert.equal(publicDailyColorBefore.status, 200);
    const beforeColorBody = await publicDailyColorBefore.json();
    const outgoingHex = beforeColorBody.today.hex;

    // Reset daily color via admin endpoint (as owner)
    const resetColorRes = await handleApiRequest(
      new Request('https://prizm.example/api/admin/daily-color/reset', {
        method: 'POST',
        headers: { Authorization: ownerAuthHeader },
      }),
      env
    );
    assert.equal(resetColorRes.status, 200);
    const resetColorBody = await resetColorRes.json();
    assert.notEqual(resetColorBody.today.hex.toLowerCase(), outgoingHex.toLowerCase());
    assert.ok(resetColorBody.resetCount >= 1);

    // Public GET /api/daily-color reflects resetAt and resetCount
    const publicDailyColorAfter = await handleApiRequest(
      new Request('https://prizm.example/api/daily-color'),
      env
    );
    assert.equal(publicDailyColorAfter.status, 200);
    const afterColorBody = await publicDailyColorAfter.json();
    assert.equal(afterColorBody.today.hex.toLowerCase(), resetColorBody.today.hex.toLowerCase());
    assert.ok(afterColorBody.today.resetAt || afterColorBody.resetAt);
    assert.ok((afterColorBody.today.resetCount || afterColorBody.resetCount) >= 1);

    // Manual override with invalid hex -> 400
    const badOverrideRes = await handleApiRequest(
      new Request('https://prizm.example/api/admin/daily-color/override', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: ownerAuthHeader },
        body: JSON.stringify({ hex: 'not-a-color' }),
      }),
      env
    );
    assert.equal(badOverrideRes.status, 400);

    // Manual override with valid hex
    const overrideRes = await handleApiRequest(
      new Request('https://prizm.example/api/admin/daily-color/override', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: ownerAuthHeader },
        body: JSON.stringify({ hex: '#FF5733', name: 'Flame Orange' }),
      }),
      env
    );
    assert.equal(overrideRes.status, 200);

    // Public GET /api/daily-color returns override
    const publicDailyOverride = await handleApiRequest(
      new Request('https://prizm.example/api/daily-color'),
      env
    );
    const publicOverrideBody = await publicDailyOverride.json();
    assert.equal(publicOverrideBody.today.hex.toLowerCase(), '#ff5733');
    assert.equal(publicOverrideBody.today.name, 'Flame Orange');
    assert.equal(Boolean(publicOverrideBody.today.isManualOverride ?? publicOverrideBody.isManualOverride), true);

    // Clear history
    const clearHistoryRes = await handleApiRequest(
      new Request('https://prizm.example/api/admin/daily-color/clear-history', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: ownerAuthHeader },
        body: JSON.stringify({ scope: 'past' }),
      }),
      env
    );
    assert.equal(clearHistoryRes.status, 200);

    // 7. Announcements
    // Reject javascript: CTA URL -> 400
    const jsCtaRes = await handleApiRequest(
      new Request('https://prizm.example/api/admin/announcements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: ownerAuthHeader },
        body: JSON.stringify({ title: 'Malicious', ctaUrl: 'javascript:alert(1)' }),
      }),
      env
    );
    assert.equal(jsCtaRes.status, 400);

    // Reject invalid hex in colors -> 400
    const badHexRes = await handleApiRequest(
      new Request('https://prizm.example/api/admin/announcements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: ownerAuthHeader },
        body: JSON.stringify({ title: 'Bad Hex', colors: ['#invalid_hex'] }),
      }),
      env
    );
    assert.equal(badHexRes.status, 400);

    // Create valid styled announcement
    const createAnnounceRes = await handleApiRequest(
      new Request('https://prizm.example/api/admin/announcements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: ownerAuthHeader },
        body: JSON.stringify({
          title: 'Spring Drop 2026',
          body: 'Check out our 10 new seasonal palettes.',
          badgeLabel: 'FEATURED',
          ctaLabel: 'View Drop',
          ctaUrl: '/feed',
          colors: ['#8B75C9', '#FF5733'],
          style: { layout: 'hero_banner' },
          priority: 500,
          active: true,
        }),
      }),
      env
    );
    assert.equal(createAnnounceRes.status, 201);
    const announceBody = await createAnnounceRes.json();
    const announceId = announceBody.announcement.id;

    // Create inactive announcement
    const inactiveAnnounceRes = await handleApiRequest(
      new Request('https://prizm.example/api/admin/announcements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: ownerAuthHeader },
        body: JSON.stringify({
          title: 'Draft Announcement',
          body: 'Not yet visible',
          active: false,
        }),
      }),
      env
    );
    assert.equal(inactiveAnnounceRes.status, 201);

    // Public feed (as guest) should include active announcement and exclude inactive one
    const guestFeedRes = await handleApiRequest(
      new Request('https://prizm.example/api/posts'),
      env
    );
    assert.equal(guestFeedRes.status, 200);
    const guestFeedBody = await guestFeedRes.json();
    assert.ok(Array.isArray(guestFeedBody.announcements), 'Public feed must contain announcements array');
    assert.ok(guestFeedBody.announcements.some((a: any) => a.id === announceId));
    assert.ok(!guestFeedBody.announcements.some((a: any) => a.title === 'Draft Announcement'));

    // 8. Admin Team & Audit Logging
    // Moderator cannot modify team -> 403
    const modTeamPostRes = await handleApiRequest(
      new Request('https://prizm.example/api/admin/team', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: modAuthHeader },
        body: JSON.stringify({ username: 'mod_user', role: 'admin' }),
      }),
      env
    );
    assert.equal(modTeamPostRes.status, 403);

    // Moderator cannot revoke owner -> 403
    const modRevokeOwnerRes = await handleApiRequest(
      new Request(`https://prizm.example/api/admin/team/${ownerId}`, {
        method: 'DELETE',
        headers: { Authorization: modAuthHeader },
      }),
      env
    );
    assert.equal(modRevokeOwnerRes.status, 403);

    // Owner cannot revoke self -> 400
    const ownerRevokeSelfRes = await handleApiRequest(
      new Request(`https://prizm.example/api/admin/team/${ownerId}`, {
        method: 'DELETE',
        headers: { Authorization: ownerAuthHeader },
      }),
      env
    );
    assert.equal(ownerRevokeSelfRes.status, 400);

    // Owner checks audit logs -> 200, contains logged actions
    const auditLogsRes = await handleApiRequest(
      new Request('https://prizm.example/api/admin/audit-logs', {
        headers: { Authorization: ownerAuthHeader },
      }),
      env
    );
    assert.equal(auditLogsRes.status, 200);
    const auditLogsBody = await auditLogsRes.json();
    assert.ok(Array.isArray(auditLogsBody.logs));
    const actions = auditLogsBody.logs.map((l: any) => l.action);
    assert.ok(actions.includes('user.suspend'), 'Expected audit log for user.suspend');
    assert.ok(actions.includes('daily_color.reset'), 'Expected audit log for daily_color.reset');
    assert.ok(actions.includes('announcement.create'), 'Expected audit log for announcement.create');
  });

  test('Server-Wide Site Controls: site_settings, freeze, under-construction, pause gates, session purge, CSV & orphan cleanup', async () => {
    const d1 = createMockD1();
    const env: any = {
      DB: d1,
      OWNER_USERNAME: 'ghostrider279',
      __PRIZM_TEST_NOW_ISO: '2026-11-14T12:00:00.000Z',
    };
    await ensureDeveloperSchema(env.DB, env.__PRIZM_TEST_NOW_ISO);

    // 1. Verify DEFAULT_SITE_CONTROLS shape and default getSiteControls return
    assert.deepEqual(DEFAULT_SITE_CONTROLS, {
      siteFrozen: false,
      freezeMessage: 'Prizm is currently in read-only maintenance mode.',
      underConstructionAll: false,
      underConstructionPages: [],
      constructionTitle: 'Under Construction',
      constructionMessage: 'We are deploying updates to Prizm. Check back shortly.',
      constructionEta: '',
      allowAdminBypass: true,
      disableRegistrations: false,
      disablePosting: false,
      disableAiStudio: false,
      updatedAt: null,
      updatedBy: null,
    });

    const initControls = await getSiteControls(env.DB);
    assert.deepEqual(initControls, DEFAULT_SITE_CONTROLS);

    // 2. GET /api/site-status (public) returns default siteStatus
    const siteStatusRes = await handleApiRequest(
      new Request('https://prizm.example/api/site-status'),
      env
    );
    assert.equal(siteStatusRes.status, 200);
    const siteStatusBody = await siteStatusRes.json();
    assert.equal(siteStatusBody.ok, true);
    assert.deepEqual(siteStatusBody.siteStatus, DEFAULT_SITE_CONTROLS);

    // 3. GET /api/auth/me as unauthenticated guest includes siteStatus
    const guestMeRes = await handleApiRequest(
      new Request('https://prizm.example/api/auth/me'),
      env
    );
    assert.equal(guestMeRes.status, 200);
    const guestMeBody = await guestMeRes.json();
    assert.equal(guestMeBody.authenticated, false);
    assert.deepEqual(guestMeBody.siteStatus, DEFAULT_SITE_CONTROLS);

    // Helper to generate a valid session and authorization bearer header
    async function makeUserAuth(userId: string) {
      const rawToken = 'tok_' + userId + '_' + Math.random().toString(36).slice(2);
      const tokenHash = await sha256Hex(rawToken + (env.SESSION_SECRET || ''));
      d1._store.sessions.push({
        token_hash: tokenHash,
        user_id: userId,
        expires_at: '2028-01-01T00:00:00.000Z',
        created_at: env.__PRIZM_TEST_NOW_ISO,
      });
      return {
        cookie: `prizm_session=${rawToken}`,
        rawToken,
        authHeader: `Bearer ${rawToken}`,
      };
    }

    // 4. Create accounts: owner (@ghostrider279), regular user (@genai), and moderator (@moduser)
    await handleApiRequest(
      new Request('https://prizm.example/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'ghostrider279', password: 'OwnerPassword123!' }),
      }),
      env
    );
    const ownerRow = d1._store.users.find((u: any) => u.username === 'ghostrider279');
    const ownerAuth = await makeUserAuth(ownerRow.id);
    const ownerAuthHeader = ownerAuth.authHeader;

    await handleApiRequest(
      new Request('https://prizm.example/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'reguser', password: 'RegPassword123!' }),
      }),
      env
    );
    const regUserRow = d1._store.users.find((u: any) => u.username === 'reguser');
    const regUserAuth = await makeUserAuth(regUserRow.id);
    const regUserAuthHeader = regUserAuth.authHeader;

    await handleApiRequest(
      new Request('https://prizm.example/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'moduser', password: 'ModPassword123!' }),
      }),
      env
    );
    const modUserRow = d1._store.users.find((u: any) => u.username === 'moduser');
    const modAuth = await makeUserAuth(modUserRow.id);
    const modAuthHeader = modAuth.authHeader;

    // Appoint moduser as moderator (site_controls defaults to false)
    await handleApiRequest(
      new Request('https://prizm.example/api/admin/team', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: ownerAuthHeader },
        body: JSON.stringify({ userId: modUserRow.id, role: 'moderator' }),
      }),
      env
    );

    // 5. Check permissions on /api/admin/site-controls
    // Regular user -> 403 (ADMIN_ACCESS_REQUIRED)
    const regControlsGetRes = await handleApiRequest(
      new Request('https://prizm.example/api/admin/site-controls', {
        headers: { Authorization: regUserAuthHeader },
      }),
      env
    );
    assert.equal(regControlsGetRes.status, 403);

    // Moderator -> 403 (FORBIDDEN, missing site_controls permission)
    const modControlsGetRes = await handleApiRequest(
      new Request('https://prizm.example/api/admin/site-controls', {
        headers: { Authorization: modAuthHeader },
      }),
      env
    );
    assert.equal(modControlsGetRes.status, 403);
    const modControlsGetBody = await modControlsGetRes.json();
    assert.equal(modControlsGetBody.code, 'FORBIDDEN');

    // Owner -> 200
    const ownerControlsGetRes = await handleApiRequest(
      new Request('https://prizm.example/api/admin/site-controls', {
        headers: { Authorization: ownerAuthHeader },
      }),
      env
    );
    assert.equal(ownerControlsGetRes.status, 200);
    const ownerControlsGetBody = await ownerControlsGetRes.json();
    assert.equal(ownerControlsGetBody.ok, true);
    assert.equal(ownerControlsGetBody.siteControls.siteFrozen, false);

    // 6. Test underConstructionPages stripping 'developer' route safely
    const updateConstructionRes = await handleApiRequest(
      new Request('https://prizm.example/api/admin/site-controls', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: ownerAuthHeader },
        body: JSON.stringify({
          underConstructionAll: true,
          underConstructionPages: ['feed', 'developer', 'nonexistent_route'],
          constructionTitle: 'Maintenance Break',
          constructionMessage: 'Upgrading Prizm servers.',
          constructionEta: '2026-11-14T14:00:00Z',
        }),
      }),
      env
    );
    assert.equal(updateConstructionRes.status, 200);
    const updateConstructionBody = await updateConstructionRes.json();
    assert.equal(updateConstructionBody.ok, true);
    assert.equal(updateConstructionBody.siteControls.underConstructionAll, true);
    assert.deepEqual(updateConstructionBody.siteControls.underConstructionPages, ['feed']);
    assert.equal(updateConstructionBody.siteControls.constructionTitle, 'Maintenance Break');

    // Verify propagation via GET /api/site-status & GET /api/auth/me
    const siteStatusUpdatedRes = await handleApiRequest(
      new Request('https://prizm.example/api/site-status'),
      env
    );
    const siteStatusUpdatedBody = await siteStatusUpdatedRes.json();
    assert.deepEqual(siteStatusUpdatedBody.siteStatus.underConstructionPages, ['feed']);

    const meUpdatedRes = await handleApiRequest(
      new Request('https://prizm.example/api/auth/me', {
        headers: { Authorization: regUserAuthHeader },
      }),
      env
    );
    const meUpdatedBody = await meUpdatedRes.json();
    assert.deepEqual(meUpdatedBody.siteStatus.underConstructionPages, ['feed']);

    // 7. Test siteFrozen: true lockdown
    const freezeRes = await handleApiRequest(
      new Request('https://prizm.example/api/admin/site-controls', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: ownerAuthHeader },
        body: JSON.stringify({
          siteFrozen: true,
          freezeMessage: 'Site is undergoing emergency maintenance.',
          underConstructionAll: false,
          underConstructionPages: [],
        }),
      }),
      env
    );
    assert.equal(freezeRes.status, 200);

    // Regular user @reguser is rejected with 503 on mutating routes:
    // POST /api/saved/colors -> 503 SITE_FROZEN
    const frozenSaveColorRes = await handleApiRequest(
      new Request('https://prizm.example/api/saved/colors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: regUserAuthHeader },
        body: JSON.stringify({ hex: '#4F46E5', name: 'Indigo' }),
      }),
      env
    );
    assert.equal(frozenSaveColorRes.status, 503);
    const frozenSaveColorBody = await frozenSaveColorRes.json();
    assert.equal(frozenSaveColorBody.code, 'SITE_FROZEN');
    assert.equal(frozenSaveColorBody.error, 'Site is undergoing emergency maintenance.');

    // POST /api/posts -> 503 SITE_FROZEN
    const frozenPostRes = await handleApiRequest(
      new Request('https://prizm.example/api/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: regUserAuthHeader },
        body: JSON.stringify({ kind: 'color', title: 'Test Post', colors: ['#4F46E5'] }),
      }),
      env
    );
    assert.equal(frozenPostRes.status, 503);

    // POST /api/auth/register -> 503 SITE_FROZEN
    const frozenRegRes = await handleApiRequest(
      new Request('https://prizm.example/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'newguest', password: 'Password123!' }),
      }),
      env
    );
    assert.equal(frozenRegRes.status, 503);
    const frozenRegBody = await frozenRegRes.json();
    assert.equal(frozenRegBody.code, 'SITE_FROZEN');

    // POST /api/auth/login for regular user -> 503 SITE_FROZEN
    const frozenLoginRes = await handleApiRequest(
      new Request('https://prizm.example/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: 'reguser', password: 'RegPassword123!' }),
      }),
      env
    );
    assert.equal(frozenLoginRes.status, 503);
    const frozenLoginBody = await frozenLoginRes.json();
    assert.equal(frozenLoginBody.code, 'SITE_FROZEN');

    // Owner @ghostrider279 CAN still log in during site freeze!
    const ownerFrozenLoginRes = await handleApiRequest(
      new Request('https://prizm.example/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: 'ghostrider279', password: 'OwnerPassword123!' }),
      }),
      env
    );
    assert.equal(ownerFrozenLoginRes.status, 200);
    const ownerFrozenLoginBody = await ownerFrozenLoginRes.json();
    assert.equal(ownerFrozenLoginBody.authenticated, true);

    // Owner can inspect admin overview & unfreeze!
    const overviewRes = await handleApiRequest(
      new Request('https://prizm.example/api/admin/overview', {
        headers: { Authorization: ownerAuthHeader },
      }),
      env
    );
    assert.equal(overviewRes.status, 200);

    const unfreezeRes = await handleApiRequest(
      new Request('https://prizm.example/api/admin/site-controls', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: ownerAuthHeader },
        body: JSON.stringify({ siteFrozen: false }),
      }),
      env
    );
    assert.equal(unfreezeRes.status, 200);

    // 8. Test disableRegistrations, disablePosting, disableAiStudio pause flags
    await handleApiRequest(
      new Request('https://prizm.example/api/admin/site-controls', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: ownerAuthHeader },
        body: JSON.stringify({
          disableRegistrations: true,
          disablePosting: true,
          disableAiStudio: true,
        }),
      }),
      env
    );

    // Non-admin register -> 503 REGISTRATIONS_PAUSED
    const pausedRegRes = await handleApiRequest(
      new Request('https://prizm.example/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'anotherguest', password: 'Password123!' }),
      }),
      env
    );
    assert.equal(pausedRegRes.status, 503);
    const pausedRegBody = await pausedRegRes.json();
    assert.equal(pausedRegBody.code, 'REGISTRATIONS_PAUSED');

    // Non-admin post -> 503 POSTING_PAUSED
    const pausedPostRes = await handleApiRequest(
      new Request('https://prizm.example/api/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: regUserAuthHeader },
        body: JSON.stringify({ kind: 'color', title: 'Paused Post', colors: ['#4F46E5'] }),
      }),
      env
    );
    assert.equal(pausedPostRes.status, 503);
    const pausedPostBody = await pausedPostRes.json();
    assert.equal(pausedPostBody.code, 'POSTING_PAUSED');

    // Non-admin AI -> 503 AI_PAUSED
    const pausedAiRes = await handleApiRequest(
      new Request('https://prizm.example/api/ai-colors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: regUserAuthHeader },
        body: JSON.stringify({ prompt: 'sunset glow' }),
      }),
      env
    );
    assert.equal(pausedAiRes.status, 503);
    const pausedAiBody = await pausedAiRes.json();
    assert.equal(pausedAiBody.code, 'AI_PAUSED');

    // Owner @ghostrider279 CAN still post and generate AI even when paused!
    const ownerPostRes = await handleApiRequest(
      new Request('https://prizm.example/api/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: ownerAuthHeader },
        body: JSON.stringify({ kind: 'color', title: 'Owner Post During Pause', colors: ['#7C3AED'] }),
      }),
      env
    );
    assert.equal(ownerPostRes.status, 201);

    const ownerAiRes = await handleApiRequest(
      new Request('https://prizm.example/api/ai-colors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: ownerAuthHeader },
        body: JSON.stringify({ prompt: 'cosmic purple' }),
      }),
      env
    );
    assert.equal(ownerAiRes.status, 200);

    // Reset pause flags
    await handleApiRequest(
      new Request('https://prizm.example/api/admin/site-controls', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: ownerAuthHeader },
        body: JSON.stringify({
          disableRegistrations: false,
          disablePosting: false,
          disableAiStudio: false,
        }),
      }),
      env
    );

    // 9. Test POST /api/admin/site-controls/revoke-all-sessions
    // Add a delegated admin account with active session
    await handleApiRequest(
      new Request('https://prizm.example/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'adminuser', password: 'AdminPassword123!' }),
      }),
      env
    );
    const adminUserRow = d1._store.users.find((u: any) => u.username === 'adminuser');
    const adminAuth = await makeUserAuth(adminUserRow.id);
    const adminAuthHeader = adminAuth.authHeader;
    await handleApiRequest(
      new Request('https://prizm.example/api/admin/team', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: ownerAuthHeader },
        body: JSON.stringify({ userId: adminUserRow.id, role: 'admin' }),
      }),
      env
    );

    // Revoke all non-admin sessions
    const revokeRes = await handleApiRequest(
      new Request('https://prizm.example/api/admin/site-controls/revoke-all-sessions', {
        method: 'POST',
        headers: { Authorization: ownerAuthHeader },
      }),
      env
    );
    assert.equal(revokeRes.status, 200);
    const revokeBody = await revokeRes.json();
    assert.equal(revokeBody.ok, true);
    assert.ok(typeof revokeBody.revokedCount === 'number');

    // Regular user @reguser session was purged -> 200 unauthenticated
    const regUserAfterPurge = await handleApiRequest(
      new Request('https://prizm.example/api/auth/me', {
        headers: { Authorization: regUserAuthHeader },
      }),
      env
    );
    const regUserAfterPurgeBody = await regUserAfterPurge.json();
    assert.equal(regUserAfterPurgeBody.authenticated, false);

    // Owner and delegated admin sessions survived!
    const ownerAfterPurge = await handleApiRequest(
      new Request('https://prizm.example/api/auth/me', {
        headers: { Authorization: ownerAuthHeader },
      }),
      env
    );
    const ownerAfterPurgeBody = await ownerAfterPurge.json();
    assert.equal(ownerAfterPurgeBody.authenticated, true);

    const adminAfterPurge = await handleApiRequest(
      new Request('https://prizm.example/api/auth/me', {
        headers: { Authorization: adminAuthHeader },
      }),
      env
    );
    const adminAfterPurgeBody = await adminAfterPurge.json();
    assert.equal(adminAfterPurgeBody.authenticated, true);

    // Audit log was created for site.sessions_purge
    const purgeAuditRes = await handleApiRequest(
      new Request('https://prizm.example/api/admin/audit-logs', {
        headers: { Authorization: ownerAuthHeader },
      }),
      env
    );
    const purgeAuditBody = await purgeAuditRes.json();
    assert.ok(purgeAuditBody.logs.some((l: any) => l.action === 'site.sessions_purge'));

    // 10. Test CSV formula neutralization
    assert.ok(escapeCsvCell('=SUM(1,2)').includes("'=SUM(1,2)"));
    assert.equal(escapeCsvCell('=1+1'), "'=1+1");
    assert.equal(escapeCsvCell('+5'), "'+5");
    assert.equal(escapeCsvCell('-10'), "'-10");
    assert.equal(escapeCsvCell('@echo'), "'@echo");
    assert.equal(escapeCsvCell('normal_text'), 'normal_text');

    // 11. Test orphaned like/save cleanup on user deletion
    // Create victim user and their post
    await handleApiRequest(
      new Request('https://prizm.example/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'victimuser', password: 'VictimPassword123!' }),
      }),
      env
    );
    const victimRow = d1._store.users.find((u: any) => u.username === 'victimuser');
    const victimAuth = await makeUserAuth(victimRow.id);
    const victimAuthHeader = victimAuth.authHeader;

    const victimPostRes = await handleApiRequest(
      new Request('https://prizm.example/api/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: victimAuthHeader },
        body: JSON.stringify({ kind: 'color', title: 'Victim Post', colors: ['#EF4444'] }),
      }),
      env
    );
    assert.equal(victimPostRes.status, 201);
    const victimPostBody = await victimPostRes.json();
    const victimPostId = victimPostBody.post.id;

    // Admin user likes and saves victim's post
    await handleApiRequest(
      new Request(`https://prizm.example/api/posts/${victimPostId}/like`, {
        method: 'POST',
        headers: { Authorization: adminAuthHeader },
      }),
      env
    );
    await handleApiRequest(
      new Request(`https://prizm.example/api/posts/${victimPostId}/save`, {
        method: 'POST',
        headers: { Authorization: adminAuthHeader },
      }),
      env
    );

    // Verify post_likes and post_saves have entries
    assert.ok(d1._store.post_likes.some((l: any) => l.post_id === victimPostId));
    assert.ok(d1._store.post_saves.some((s: any) => s.post_id === victimPostId));

    // Owner deletes victim user
    const deleteVictimRes = await handleApiRequest(
      new Request(`https://prizm.example/api/admin/users/${victimRow.id}`, {
        method: 'DELETE',
        headers: { Authorization: ownerAuthHeader },
      }),
      env
    );
    assert.equal(deleteVictimRes.status, 200);

    // Verify post is deleted, and its likes and saves are completely cleaned up
    assert.ok(!d1._store.posts.some((p: any) => p.author_id === victimRow.id));
    assert.ok(!d1._store.post_likes.some((l: any) => l.post_id === victimPostId));
    assert.ok(!d1._store.post_saves.some((s: any) => s.post_id === victimPostId));
  });

  test('Task 3C: One-time @genai admin auto-seed, empty DB preservation, and public isAdmin exposure on user, friend, and post payloads', async () => {
    const db = createMockD1();
    const env = { DB: db, SESSION_SECRET: 'test-secret' };

    async function makeAuth(userId: string) {
      const rawToken = 'tok_' + userId + '_' + Math.random().toString(36).slice(2);
      const tokenHash = await sha256Hex(rawToken + (env.SESSION_SECRET || ''));
      db._store.sessions.push({
        token_hash: tokenHash,
        user_id: userId,
        expires_at: '2028-01-01T00:00:00.000Z',
        created_at: new Date().toISOString(),
      });
      return {
        authHeader: `Bearer ${rawToken}`,
        cookie: `prizm_session=${rawToken}`,
      };
    }

    // 1. Empty DB invariant: ensureDeveloperSchema does NOT seed admin_users or site_settings
    await ensureDeveloperSchema(db);
    assert.equal(db._store.admin_users.length, 0, 'admin_users must remain 0 rows on fresh empty DB');
    assert.equal(db._store.site_settings.length, 0, 'site_settings must remain 0 rows on fresh empty DB');

    // 2. Register normal user
    const normalRegRes = await handleApiRequest(
      new Request('https://prizm.example/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'alice', password: 'password123', email: 'alice@example.com' }),
      }),
      env
    );
    assert.equal(normalRegRes.status, 201);
    const normalData = await normalRegRes.json();
    assert.equal(normalData.user.isOwner, false);
    assert.equal(normalData.user.isAdmin, false);
    const normalAuth = await makeAuth(normalData.user.id);

    // 3. Register @genai user -> auto-seeded into admin_users and marker recorded in site_settings
    const genaiRegRes = await handleApiRequest(
      new Request('https://prizm.example/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'genai', password: 'password123', email: 'genai@example.com' }),
      }),
      env
    );
    assert.equal(genaiRegRes.status, 201);
    const genaiData = await genaiRegRes.json();
    assert.equal(genaiData.user.username, 'genai');
    assert.equal(genaiData.user.isOwner, false, '@genai is NOT owner');
    assert.equal(genaiData.user.isAdmin, true, '@genai must have isAdmin: true');
    assert.ok(genaiData.user.adminAccess, '@genai must have adminAccess bundle');
    assert.equal(genaiData.user.adminAccess.role, 'admin');

    // Verify admin_users row and marker in site_settings
    assert.equal(db._store.admin_users.length, 1);
    assert.equal(db._store.admin_users[0].role, 'admin');
    assert.equal(db._store.admin_users[0].notes, 'Auto-seeded default Prizm Admin (@genai)');
    const marker = db._store.site_settings.find((s: any) => s.key === 'seeded_default_admin_genai');
    assert.ok(marker, 'site_settings must contain seeded_default_admin_genai marker');

    // 4. Register permanent owner @ghostrider279 -> isOwner: true, isAdmin: false
    const ownerRegRes = await handleApiRequest(
      new Request('https://prizm.example/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'ghostrider279', password: 'password123', email: 'ghostrider279@example.com' }),
      }),
      env
    );
    assert.equal(ownerRegRes.status, 201);
    const ownerData = await ownerRegRes.json();
    assert.equal(ownerData.user.isOwner, true, 'Permanent owner must have isOwner: true');
    assert.equal(ownerData.user.isAdmin, false, 'Permanent owner must have isAdmin: false');

    // 5. Friends list exposure: alice adds genai and ghostrider279
    const genaiAuth = await makeAuth(genaiData.user.id);
    await handleApiRequest(
      new Request('https://prizm.example/api/friends', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: normalAuth.authHeader },
        body: JSON.stringify({ username: 'genai' }),
      }),
      env
    );
    await handleApiRequest(
      new Request('https://prizm.example/api/friends', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: normalAuth.authHeader },
        body: JSON.stringify({ username: 'ghostrider279' }),
      }),
      env
    );

    // Call GET /api/auth/me for alice to inspect friends payload
    const aliceMeRes = await handleApiRequest(
      new Request('https://prizm.example/api/auth/me', {
        method: 'GET',
        headers: { Authorization: normalAuth.authHeader },
      }),
      env
    );
    const aliceMeData = await aliceMeRes.json();
    const genaiFriend = aliceMeData.friends.find((f: any) => f.username === 'genai');
    assert.ok(genaiFriend);
    assert.equal(genaiFriend.isAdmin, true, '@genai in friends list must have isAdmin: true');
    assert.equal(genaiFriend.isOwner, false, '@genai in friends list must have isOwner: false');

    const ownerFriend = aliceMeData.friends.find((f: any) => f.username === 'ghostrider279');
    assert.ok(ownerFriend);
    assert.equal(ownerFriend.isOwner, true, 'ghostrider279 in friends list must have isOwner: true');
    assert.equal(ownerFriend.isAdmin, false, 'ghostrider279 in friends list must have isAdmin: false');

    // 6. Community Feed: @genai creates a post
    const createPostRes = await handleApiRequest(
      new Request('https://prizm.example/api/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: genaiAuth.authHeader },
        body: JSON.stringify({
          kind: 'palette',
          title: 'GenAI Palette',
          caption: 'Created by default admin',
          colors: ['#123456', '#abcdef'],
        }),
      }),
      env
    );
    assert.equal(createPostRes.status, 201);
    const postData = await createPostRes.json();
    assert.equal(postData.post.author.isAdmin, true, 'Newly created post by @genai must have author.isAdmin: true');
    assert.equal(postData.post.author.isOwner, false);

    // GET /api/posts public read
    const feedRes = await handleApiRequest(new Request('https://prizm.example/api/posts'), env);
    const feedData = await feedRes.json();
    const feedPost = feedData.posts.find((p: any) => p.title === 'GenAI Palette');
    assert.ok(feedPost);
    assert.equal(feedPost.author.isAdmin, true, 'GET /api/posts author must have isAdmin: true for @genai');
    assert.equal(feedPost.author.isOwner, false);
  });

  test('Task 3C: Owner revoking @genai admin persists across schema init and subsequent syncDefaultTeamAdminRows', async () => {
    const db = createMockD1();
    const env = { DB: db, SESSION_SECRET: 'test-secret' };

    async function makeAuth(userId: string) {
      const rawToken = 'tok_' + userId + '_' + Math.random().toString(36).slice(2);
      const tokenHash = await sha256Hex(rawToken + (env.SESSION_SECRET || ''));
      db._store.sessions.push({
        token_hash: tokenHash,
        user_id: userId,
        expires_at: '2028-01-01T00:00:00.000Z',
        created_at: new Date().toISOString(),
      });
      return {
        authHeader: `Bearer ${rawToken}`,
      };
    }

    // Register owner and genai
    const ownerRes = await handleApiRequest(
      new Request('https://prizm.example/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'ghostrider279', password: 'password123', email: 'owner@example.com' }),
      }),
      env
    );
    const ownerUser = (await ownerRes.json()).user;
    const ownerAuth = await makeAuth(ownerUser.id);

    const genaiRes = await handleApiRequest(
      new Request('https://prizm.example/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'genai', password: 'password123', email: 'genai@example.com' }),
      }),
      env
    );
    const genaiUser = (await genaiRes.json()).user;

    // Verify genai is in admin_users
    assert.ok(db._store.admin_users.some((a: any) => a.user_id === genaiUser.id));

    // Owner revokes genai via DELETE /api/admin/team/:userId
    const revokeRes = await handleApiRequest(
      new Request(`https://prizm.example/api/admin/team/${genaiUser.id}`, {
        method: 'DELETE',
        headers: { Authorization: ownerAuth.authHeader },
      }),
      env
    );
    assert.equal(revokeRes.status, 200);

    // Verify genai is deleted from admin_users
    assert.ok(!db._store.admin_users.some((a: any) => a.user_id === genaiUser.id));

    // Verify marker still exists in site_settings
    const marker = db._store.site_settings.find((s: any) => s.key === 'seeded_default_admin_genai');
    assert.ok(marker, 'Marker must persist after revocation');

    // Run syncDefaultTeamAdminRows again (e.g. simulated server restart or schema sync)
    await syncDefaultTeamAdminRows(db);

    // Verify genai was NOT re-added to admin_users!
    assert.ok(!db._store.admin_users.some((a: any) => a.user_id === genaiUser.id), 'genai must not be re-added');
  });

  test('Task 3C: Forgot password & reset password full lifecycle, security gates, cooldown, and session invalidation', async () => {
    let mockNowMs = Date.parse('2026-11-14T12:00:00.000Z');
    const db = createMockD1();
    const env: any = {
      DB: db,
      SESSION_SECRET: 'test-secret',
      get __PRIZM_TEST_NOW_ISO() {
        return new Date(mockNowMs).toISOString();
      },
    };

    async function makeAuth(userId: string) {
      const rawToken = 'tok_' + userId + '_' + Math.random().toString(36).slice(2);
      const tokenHash = await sha256Hex(rawToken + (env.SESSION_SECRET || ''));
      db._store.sessions.push({
        token_hash: tokenHash,
        user_id: userId,
        expires_at: '2028-01-01T00:00:00.000Z',
        created_at: new Date(mockNowMs).toISOString(),
      });
      return {
        authHeader: `Bearer ${rawToken}`,
      };
    }

    // Register user bob
    const bobRegRes = await handleApiRequest(
      new Request('https://prizm.example/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'bob', password: 'oldPassword123', email: 'bob@example.com' }),
      }),
      env
    );
    assert.equal(bobRegRes.status, 201);
    const bobUser = (await bobRegRes.json()).user;
    const bobAuth = await makeAuth(bobUser.id);

    // 1. Validation errors
    const emptyForgotRes = await handleApiRequest(
      new Request('https://prizm.example/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      }),
      env
    );
    assert.equal(emptyForgotRes.status, 400);

    // 2. Anti-enumeration for unknown account
    const unknownForgotRes = await handleApiRequest(
      new Request('https://prizm.example/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: 'unknown_person', sandbox: true }),
      }),
      env
    );
    assert.equal(unknownForgotRes.status, 200);
    const unknownData = await unknownForgotRes.json();
    assert.equal(unknownData.ok, true);
    assert.equal(unknownData.delivery, 'sandbox');
    assert.equal(unknownData.simulatedCode, undefined, 'Unknown user must not return simulatedCode');

    // 3. Valid forgot-password request in sandbox mode
    const forgotRes = await handleApiRequest(
      new Request('https://prizm.example/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: 'bob', sandbox: true }),
      }),
      env
    );
    assert.equal(forgotRes.status, 200);
    const forgotData = await forgotRes.json();
    assert.equal(forgotData.ok, true);
    assert.equal(forgotData.delivery, 'sandbox');
    assert.equal(forgotData.maskedEmail, 'b***@example.com');
    assert.ok(/^\d{6}$/.test(forgotData.simulatedCode), 'Should return 6-digit simulatedCode in sandbox');
    const resetOtp = forgotData.simulatedCode;

    // Verify _passwordReset in DB preferences, but NOT pending_code
    const bobRow = db._store.users.find((u: any) => u.username === 'bob');
    assert.equal(bobRow.pending_code, null, 'pending_code must remain untouched');
    const bobPrefs = JSON.parse(bobRow.preferences_json);
    assert.ok(bobPrefs._passwordReset);
    assert.ok(bobPrefs._passwordReset.codeHash);
    assert.equal(bobPrefs._passwordReset.attempts, 0);

    // 4. Redaction check: /api/auth/me does not expose _passwordReset
    const meRes = await handleApiRequest(
      new Request('https://prizm.example/api/auth/me', {
        method: 'GET',
        headers: { Authorization: bobAuth.authHeader },
      }),
      env
    );
    const meData = await meRes.json();
    assert.equal(meData.user.preferences._passwordReset, undefined, '_passwordReset must be stripped from auth/me');

    // 5. Cooldown: immediate second request returns 429 RATE_LIMITED
    const cooldownRes = await handleApiRequest(
      new Request('https://prizm.example/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: 'bob', sandbox: true }),
      }),
      env
    );
    assert.equal(cooldownRes.status, 429);
    const cooldownData = await cooldownRes.json();
    assert.equal(cooldownData.code, 'RATE_LIMITED');
    assert.ok(cooldownData.retryAfterSeconds > 0);

    // 6. Reset password validation errors
    const shortPassRes = await handleApiRequest(
      new Request('https://prizm.example/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: 'bob', code: resetOtp, newPassword: '123' }),
      }),
      env
    );
    assert.equal(shortPassRes.status, 400);

    const badCodeFormatRes = await handleApiRequest(
      new Request('https://prizm.example/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: 'bob', code: 'abc', newPassword: 'newPassword123' }),
      }),
      env
    );
    assert.equal(badCodeFormatRes.status, 400);

    // 7. Incorrect OTP attempts lockout
    for (let i = 1; i <= 4; i++) {
      const wrongOtpRes = await handleApiRequest(
        new Request('https://prizm.example/api/auth/reset-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ identifier: 'bob', code: '000000', newPassword: 'newPassword123' }),
        }),
        env
      );
      assert.equal(wrongOtpRes.status, 400);
      const wrongData = await wrongOtpRes.json();
      assert.ok(wrongData.error.includes(`${5 - i} attempt`));
    }

    // 5th incorrect attempt -> 429 TOO_MANY_ATTEMPTS
    const fifthAttemptRes = await handleApiRequest(
      new Request('https://prizm.example/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: 'bob', code: '000000', newPassword: 'newPassword123' }),
      }),
      env
    );
    assert.equal(fifthAttemptRes.status, 429);
    const fifthData = await fifthAttemptRes.json();
    assert.equal(fifthData.code, 'TOO_MANY_ATTEMPTS');

    // Code is now locked out
    const lockedRes = await handleApiRequest(
      new Request('https://prizm.example/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: 'bob', code: resetOtp, newPassword: 'newPassword123' }),
      }),
      env
    );
    assert.equal(lockedRes.status, 400);

    // 8. Advance time past 60s cooldown to request a fresh OTP
    mockNowMs += 65 * 1000;
    const freshForgotRes = await handleApiRequest(
      new Request('https://prizm.example/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: 'bob', sandbox: true }),
      }),
      env
    );
    assert.equal(freshForgotRes.status, 200);
    const freshOtp = (await freshForgotRes.json()).simulatedCode;

    // 9. Test expiry: advance time past 10 minutes
    mockNowMs += 11 * 60 * 1000;
    const expiredRes = await handleApiRequest(
      new Request('https://prizm.example/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: 'bob', code: freshOtp, newPassword: 'newPassword123' }),
      }),
      env
    );
    assert.equal(expiredRes.status, 400);
    const expiredData = await expiredRes.json();
    assert.ok(expiredData.error.toLowerCase().includes('expired'));

    // 10. Request another OTP and successfully reset password
    mockNowMs += 65 * 1000;
    const workingForgotRes = await handleApiRequest(
      new Request('https://prizm.example/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: 'bob', sandbox: true }),
      }),
      env
    );
    assert.equal(workingForgotRes.status, 200);
    const workingOtp = (await workingForgotRes.json()).simulatedCode;

    // Ensure session exists for bob
    assert.ok(db._store.sessions.some((s: any) => s.user_id === bobRow.id));

    // Reset password successfully
    const resetSuccessRes = await handleApiRequest(
      new Request('https://prizm.example/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: 'bob', code: workingOtp, newPassword: 'BrandNewPassword123!' }),
      }),
      env
    );
    assert.equal(resetSuccessRes.status, 200);

    // Verify sessions revoked
    assert.ok(!db._store.sessions.some((s: any) => s.user_id === bobRow.id), 'Sessions must be revoked on reset');

    // Verify _passwordReset cleared from preferences
    const updatedBobRow = db._store.users.find((u: any) => u.username === 'bob');
    const updatedPrefs = JSON.parse(updatedBobRow.preferences_json);
    assert.equal(updatedPrefs._passwordReset, undefined, '_passwordReset must be removed after reset');

    // Old password login fails
    const oldLoginRes = await handleApiRequest(
      new Request('https://prizm.example/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: 'bob', password: 'oldPassword123' }),
      }),
      env
    );
    assert.equal(oldLoginRes.status, 401);

    // New password login succeeds
    const newLoginRes = await handleApiRequest(
      new Request('https://prizm.example/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: 'bob', password: 'BrandNewPassword123!' }),
      }),
      env
    );
    assert.equal(newLoginRes.status, 200);

    // 11. Suspended account check
    updatedBobRow.suspended_at = new Date().toISOString();
    const suspendedForgotRes = await handleApiRequest(
      new Request('https://prizm.example/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: 'bob', sandbox: true }),
      }),
      env
    );
    assert.equal(suspendedForgotRes.status, 403);
    const suspendedResetRes = await handleApiRequest(
      new Request('https://prizm.example/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: 'bob', code: '123456', newPassword: 'BrandNewPassword123!' }),
      }),
      env
    );
    assert.equal(suspendedResetRes.status, 403);
    updatedBobRow.suspended_at = null;

    // 12. Site frozen gate: non-admin blocked (503), admin allowed
    db._store.site_settings.push({
      key: 'site_controls',
      value_json: JSON.stringify({ ...DEFAULT_SITE_CONTROLS, siteFrozen: true, freezeMessage: 'Maintenance' }),
      updated_by: null,
      updated_at: new Date().toISOString(),
    });

    const frozenBobRes = await handleApiRequest(
      new Request('https://prizm.example/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: 'bob', sandbox: true }),
      }),
      env
    );
    assert.equal(frozenBobRes.status, 503);

    // Register admin user under frozen site (bypass or seeded)
    db._store.users.push({
      id: 'admin_1',
      username: 'adminuser',
      display_name: 'Admin User',
      email: 'admin@example.com',
      password_hash: 'hash',
      password_salt: 'salt',
      auth_provider: 'local',
      plan_tier: 'free',
      preferences_json: '{}',
      created_at: new Date().toISOString(),
    });
    db._store.admin_users.push({
      user_id: 'admin_1',
      role: 'admin',
      permissions_json: '{}',
      granted_by: null,
      notes: '',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });

    const frozenAdminRes = await handleApiRequest(
      new Request('https://prizm.example/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: 'adminuser', sandbox: true }),
      }),
      env
    );
    assert.equal(frozenAdminRes.status, 200, 'Admin can request reset even when site is frozen');
  });

  test('Task 3C: Defense-in-depth tweaks: escapeCsvCell leading whitespace formula neutralization and underConstructionPages deduplication', async () => {
    // 1. escapeCsvCell leading whitespace formula neutralization
    assert.equal(escapeCsvCell(' =1+1'), "' =1+1");
    assert.equal(escapeCsvCell('  +2*3'), "'  +2*3");
    assert.equal(escapeCsvCell('\t@SUM(A1:A10)'), "'\t@SUM(A1:A10)");
    assert.equal(escapeCsvCell('   -5'), "'   -5");
    assert.equal(escapeCsvCell('normal text'), 'normal text');

    // 2. underConstructionPages deduplication
    const db = createMockD1();
    const env = { DB: db, SESSION_SECRET: 'test-secret' };

    async function makeAuth(userId: string) {
      const rawToken = 'tok_' + userId + '_' + Math.random().toString(36).slice(2);
      const tokenHash = await sha256Hex(rawToken + (env.SESSION_SECRET || ''));
      db._store.sessions.push({
        token_hash: tokenHash,
        user_id: userId,
        expires_at: '2028-01-01T00:00:00.000Z',
        created_at: new Date().toISOString(),
      });
      return {
        authHeader: `Bearer ${rawToken}`,
      };
    }

    const ownerRes = await handleApiRequest(
      new Request('https://prizm.example/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'ghostrider279', password: 'password123', email: 'owner@example.com' }),
      }),
      env
    );
    const ownerUser = (await ownerRes.json()).user;
    const ownerAuth = await makeAuth(ownerUser.id);

    const updateControlsRes = await handleApiRequest(
      new Request('https://prizm.example/api/admin/site-controls', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: ownerAuth.authHeader },
        body: JSON.stringify({
          underConstructionPages: ['explorer', 'explorer', 'feed', 'feed', 'harmony'],
        }),
      }),
      env
    );
    assert.equal(updateControlsRes.status, 200);
    const controlsData = await updateControlsRes.json();
    assert.deepEqual(controlsData.siteControls.underConstructionPages, ['explorer', 'feed', 'harmony']);
  });

  test('Task 3D: Admin Unlimited Perks Parity across quotas, storage caps, AI Studio, and exports', async () => {
    const db = createMockD1();
    const env = { DB: db, SESSION_SECRET: 'test-secret' };

    async function makeAuth(userId: string) {
      const rawToken = 'tok_' + userId + '_' + Math.random().toString(36).slice(2);
      const tokenHash = await sha256Hex(rawToken + (env.SESSION_SECRET || ''));
      db._store.sessions.push({
        token_hash: tokenHash,
        user_id: userId,
        expires_at: '2028-01-01T00:00:00.000Z',
        created_at: new Date().toISOString(),
      });
      return {
        authHeader: `Bearer ${rawToken}`,
        cookie: `prizm_session=${rawToken}`,
      };
    }

    // 1. Register @genai (auto-seeded admin, base plan_tier: 'free')
    const genaiRegRes = await handleApiRequest(
      new Request('https://prizm.example/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'genai', password: 'password123', email: 'genai@example.com' }),
      }),
      env
    );
    assert.equal(genaiRegRes.status, 201);
    const genaiData = await genaiRegRes.json();
    const genaiAuth = await makeAuth(genaiData.user.id);

    // Verify @genai returned payload in register & login
    assert.equal(genaiData.user.planTier, 'free', 'Stored tier must remain free');
    assert.equal(genaiData.user.isOwner, false, 'Admin is NOT owner');
    assert.equal(genaiData.user.isAdmin, true, 'Admin has isAdmin: true');
    assert.equal(genaiData.user.entitlements.unlimited, true, 'Admin has unlimited: true');
    assert.equal(genaiData.user.entitlements.allowVault, true, 'Admin has allowVault: true');
    assert.equal(genaiData.user.entitlements.allowProExports, true, 'Admin has allowProExports: true');
    assert.equal(genaiData.user.entitlements.allowFullBundleExports, true, 'Admin has allowFullBundleExports: true');
    assert.equal(genaiData.aiQuota.unlimited, true, 'Admin aiQuota must be unlimited');

    // 2. Call GET /api/auth/me for @genai
    const genaiMeRes = await handleApiRequest(
      new Request('https://prizm.example/api/auth/me', {
        headers: { Authorization: genaiAuth.authHeader },
      }),
      env
    );
    assert.equal(genaiMeRes.status, 200);
    const genaiMe = await genaiMeRes.json();
    assert.equal(genaiMe.user.planTier, 'free');
    assert.equal(genaiMe.user.isOwner, false);
    assert.equal(genaiMe.user.isAdmin, true);
    assert.equal(genaiMe.user.entitlements.unlimited, true);
    assert.equal(genaiMe.user.entitlements.allowVault, true);
    assert.equal(genaiMe.user.entitlements.allowProExports, true);
    assert.equal(genaiMe.user.entitlements.allowFullBundleExports, true);
    assert.equal(genaiMe.aiQuota.unlimited, true);

    // 3. Storage cap test: @genai saves 8 colors (Free cap is 7)
    for (let i = 1; i <= 8; i++) {
      const hex = `#${i.toString().padStart(6, '0')}`;
      const saveColRes = await handleApiRequest(
        new Request('https://prizm.example/api/saved/colors', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: genaiAuth.authHeader },
          body: JSON.stringify({ hex, name: `Color ${i}` }),
        }),
        env
      );
      assert.equal(saveColRes.status, 201, `Saving color ${i} should succeed for admin`);
    }

    // Storage cap test: @genai saves 4 palettes (Free cap is 3)
    for (let i = 1; i <= 4; i++) {
      const savePalRes = await handleApiRequest(
        new Request('https://prizm.example/api/saved/palettes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: genaiAuth.authHeader },
          body: JSON.stringify({ name: `Palette ${i}`, colors: ['#111111', '#222222', '#333333'] }),
        }),
        env
      );
      assert.equal(savePalRes.status, 201, `Saving palette ${i} should succeed for admin`);
    }

    // 4. AI Studio Mood & Chat parity for @genai
    // Generate 4 mood palettes (Free cap is 3 daily)
    for (let i = 1; i <= 4; i++) {
      const moodRes = await handleApiRequest(
        new Request('https://prizm.example/api/ai-colors', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: genaiAuth.authHeader },
          body: JSON.stringify({ mode: 'mood', prompt: `Mood Synth ${i}` }),
        }),
        env
      );
      assert.equal(moodRes.status, 200, `Mood generation ${i} should succeed`);
      const moodData = await moodRes.json();
      assert.equal(moodData.aiQuota.unlimited, true, 'aiQuota must stay unlimited');
    }

    // POST /api/chat with Tailwind v4, W3C JSON, and Bundle requests
    const tailwindChatRes = await handleApiRequest(
      new Request('https://prizm.example/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: genaiAuth.authHeader },
        body: JSON.stringify({ message: 'Generate Tailwind v4 @theme design tokens for #3B82F6' }),
      }),
      env
    );
    assert.equal(tailwindChatRes.status, 200);
    const tailwindData = await tailwindChatRes.json();
    assert.equal(tailwindData.proLockedFormat, null, 'Tailwind format must NOT be pro-locked for admin');
    assert.ok(tailwindData.cssSnippet && tailwindData.cssSnippet.includes('@theme'));

    const jsonChatRes = await handleApiRequest(
      new Request('https://prizm.example/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: genaiAuth.authHeader },
        body: JSON.stringify({ message: 'Export W3C DTCG design tokens JSON for #10B981' }),
      }),
      env
    );
    assert.equal(jsonChatRes.status, 200);
    const jsonData = await jsonChatRes.json();
    assert.equal(jsonData.proLockedFormat, null, 'W3C JSON format must NOT be pro-locked for admin');
    assert.ok(jsonData.cssSnippet && jsonData.cssSnippet.includes('$type'));

    const bundleChatRes = await handleApiRequest(
      new Request('https://prizm.example/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: genaiAuth.authHeader },
        body: JSON.stringify({ message: 'Export full combined design token bundle for #6366F1' }),
      }),
      env
    );
    assert.equal(bundleChatRes.status, 200);
    const bundleData = await bundleChatRes.json();
    assert.equal(bundleData.proLockedFormat, null, 'Full bundle format must NOT be pro-locked for admin');

    // 5. Test delegated moderator added via /api/admin/team
    const ownerRegRes = await handleApiRequest(
      new Request('https://prizm.example/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'ghostrider279', password: 'password123', email: 'owner@example.com' }),
      }),
      env
    );
    const ownerData = await ownerRegRes.json();
    const ownerAuth = await makeAuth(ownerData.user.id);

    const userRegRes = await handleApiRequest(
      new Request('https://prizm.example/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: 'dave_mod', password: 'password123', email: 'dave@example.com' }),
      }),
      env
    );
    const userData = await userRegRes.json();
    const userAuth = await makeAuth(userData.user.id);
    assert.equal(userData.user.entitlements.unlimited, false);
    assert.equal(userData.user.entitlements.maxSavedPalettes, 3);

    // Promote dave_mod to moderator via /api/admin/team
    const promoteRes = await handleApiRequest(
      new Request('https://prizm.example/api/admin/team', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: ownerAuth.authHeader },
        body: JSON.stringify({ userId: userData.user.id, role: 'moderator' }),
      }),
      env
    );
    assert.equal(promoteRes.status, 200);

    // Inspect dave_mod's /api/auth/me: now has unlimited admin perks
    const daveMeRes = await handleApiRequest(
      new Request('https://prizm.example/api/auth/me', {
        headers: { Authorization: userAuth.authHeader },
      }),
      env
    );
    assert.equal(daveMeRes.status, 200);
    const daveMe = await daveMeRes.json();
    assert.equal(daveMe.user.isAdmin, true);
    assert.equal(daveMe.user.isOwner, false);
    assert.equal(daveMe.user.planTier, 'free');
    assert.equal(daveMe.user.entitlements.unlimited, true);
    assert.equal(daveMe.user.entitlements.allowVault, true);
    assert.equal(daveMe.user.entitlements.allowProExports, true);
    assert.equal(daveMe.user.entitlements.allowFullBundleExports, true);
    assert.equal(daveMe.aiQuota.unlimited, true);

    // dave_mod can save 4 palettes
    for (let i = 1; i <= 4; i++) {
      const savePalRes = await handleApiRequest(
        new Request('https://prizm.example/api/saved/palettes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: userAuth.authHeader },
          body: JSON.stringify({ name: `Dave Palette ${i}`, colors: ['#444444', '#555555'] }),
        }),
        env
      );
      assert.equal(savePalRes.status, 201);
    }

    // Owner revokes dave_mod via DELETE /api/admin/team/:id
    const revokeRes = await handleApiRequest(
      new Request(`https://prizm.example/api/admin/team/${userData.user.id}`, {
        method: 'DELETE',
        headers: { Authorization: ownerAuth.authHeader },
      }),
      env
    );
    assert.equal(revokeRes.status, 200);

    // dave_mod reverts back to free tier
    const daveRevokedRes = await handleApiRequest(
      new Request('https://prizm.example/api/auth/me', {
        headers: { Authorization: userAuth.authHeader },
      }),
      env
    );
    const daveRevoked = await daveRevokedRes.json();
    assert.equal(daveRevoked.user.isAdmin, false);
    assert.equal(daveRevoked.user.entitlements.unlimited, false);
    assert.equal(daveRevoked.user.entitlements.maxSavedPalettes, 3);
    assert.equal(daveRevoked.aiQuota.unlimited, false);

    // dave_mod trying to save a 5th palette now gets 403 STORAGE_LIMIT_REACHED
    const blockedPalRes = await handleApiRequest(
      new Request('https://prizm.example/api/saved/palettes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: userAuth.authHeader },
        body: JSON.stringify({ name: 'Blocked Palette', colors: ['#666666', '#777777'] }),
      }),
      env
    );
    assert.equal(blockedPalRes.status, 403);
    const blockedData = await blockedPalRes.json();
    assert.equal(blockedData.code, 'STORAGE_LIMIT_REACHED');
  });
}
