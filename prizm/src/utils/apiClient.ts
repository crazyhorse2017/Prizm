import type {
  DatabaseExport,
  LiveSheetSyncStatus,
  PortalAllowance,
  PortalCatalogResponse,
  PortalCheckoutResponse,
  PortalDraftResponse,
  PortalIdeDraftMode,
  PortalItemSourceResponse,
  PortalVerifySessionResponse,
} from '../types/prizm.ts';

export class ApiError extends Error {
  status: number;
  code: string | null;
  data: any;

  constructor(message?: string, status: number = 500, data: any = null) {
    super(message || data?.error || `Request failed (${status})`);
    this.name = 'ApiError';
    this.status = status;
    this.code = data?.code || null;
    this.data = data;
  }
}

export function createApiError(status: number, payload?: any): ApiError {
  const message = payload?.error || `Request failed (${status})`;
  return new ApiError(message, status, payload);
}

export interface ApiResponse<T = any> {
  ok: boolean;
  status: number;
  data: T;
  error: ApiError | null;
  code: string | null;
}

async function requestJson<T = any>(url: string, options: RequestInit = {}): Promise<ApiResponse<T>> {
  let res: Response;
  try {
    res = await fetch(url, {
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...((options.headers as Record<string, string>) || {}),
      },
      ...options,
    });
  } catch (networkErr: any) {
    const data: any = { ok: false, error: networkErr?.message || 'Network error' };
    const err = createApiError(0, data);
    return { ok: false, status: 0, data, error: err, code: null };
  }

  let data: any = null;
  try {
    data = await res.json();
  } catch {
    data = { ok: false, error: `Unexpected server response (${res.status})` };
  }

  const ok = res.ok && data?.ok !== false;
  let error: ApiError | null = null;
  if (!ok) {
    error = createApiError(res.status, data);
  }

  return {
    ok,
    status: res.status,
    data,
    error,
    code: data?.code || null,
  };
}

function buildQueryString(params: Record<string, string | number | undefined | null> = {}): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      search.set(key, String(value));
    }
  }
  return search.toString();
}

export const apiClient = {
  health: () => requestJson('/api/health', { method: 'GET' }),
  getDailyColor: () => requestJson('/api/daily-color', { method: 'GET' }),
  getDailyPalette: () => requestJson('/api/daily-palette', { method: 'GET' }),
  getMe: () => requestJson('/api/auth/me', { method: 'GET' }),
  getAnnouncements: () => requestJson('/api/announcements', { method: 'GET' }),
  register: (payload: any) => requestJson('/api/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload: any) => requestJson('/api/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  logout: () => requestJson('/api/auth/logout', { method: 'POST' }),
  requestVerificationCode: (
    channel: string = 'email',
    options: { email?: string; sandbox?: boolean } = {}
  ) =>
    requestJson('/api/auth/request-code', {
      method: 'POST',
      body: JSON.stringify({ channel, ...options }),
    }),
  verifyCode: (code: string) =>
    requestJson('/api/auth/verify-code', { method: 'POST', body: JSON.stringify({ code }) }),
  updateProfile: (payload: any) => requestJson('/api/profile', { method: 'PUT', body: JSON.stringify(payload) }),
  updatePreferences: (preferences: any) =>
    requestJson('/api/preferences', { method: 'PUT', body: JSON.stringify(preferences) }),
  getBillingStatus: () => requestJson('/api/billing/status', { method: 'GET' }),
  checkoutBilling: (payload: any) =>
    requestJson('/api/billing/checkout', { method: 'POST', body: JSON.stringify(payload) }),
  verifyCheckoutSession: (sessionId: string) =>
    requestJson('/api/billing/verify-session', {
      method: 'POST',
      body: JSON.stringify({ sessionId }),
    }),
  cancelBilling: () => requestJson('/api/billing/cancel', { method: 'POST' }),
  refundBilling: () => requestJson('/api/billing/refund', { method: 'POST' }),
  deletePaymentMethod: (id: string) =>
    requestJson(`/api/billing/payment-methods/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  sendFriendRequest: (username: string) =>
    requestJson('/api/friends', { method: 'POST', body: JSON.stringify({ username }) }),
  acceptFriendRequest: (requestId: string) =>
    requestJson(`/api/friends/requests/${encodeURIComponent(requestId)}/accept`, { method: 'POST' }),
  denyFriendRequest: (requestId: string) =>
    requestJson(`/api/friends/requests/${encodeURIComponent(requestId)}/deny`, { method: 'POST' }),
  cancelFriendRequest: (requestId: string) =>
    requestJson(`/api/friends/requests/${encodeURIComponent(requestId)}`, { method: 'DELETE' }),
  addFriend: (username: string) => requestJson('/api/friends', { method: 'POST', body: JSON.stringify({ username }) }),
  removeFriend: (id: string) => requestJson(`/api/friends/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  saveColor: (payload: any) => requestJson('/api/saved/colors', { method: 'POST', body: JSON.stringify(payload) }),
  deleteSavedColor: (idOrAll: string) =>
    requestJson(`/api/saved/colors/${encodeURIComponent(idOrAll)}`, { method: 'DELETE' }),
  savePalette: (payload: any) => requestJson('/api/saved/palettes', { method: 'POST', body: JSON.stringify(payload) }),
  updateSavedPalette: (id: string, payload: any) =>
    requestJson(`/api/saved/palettes/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteSavedPalette: (idOrAll: string) =>
    requestJson(`/api/saved/palettes/${encodeURIComponent(idOrAll)}`, { method: 'DELETE' }),
  /** Community posts. Pass `limit` (max 50) and the previous response's `nextCursor` to page. */
  getPosts: (
    filter: string = 'all',
    q: string = '',
    opts: { limit?: number; cursor?: string | null; author?: string } = {}
  ) => {
    let url = `/api/posts?filter=${encodeURIComponent(filter)}&q=${encodeURIComponent(q)}`;
    if (opts.limit) url += `&limit=${encodeURIComponent(String(opts.limit))}`;
    if (opts.cursor) url += `&cursor=${encodeURIComponent(opts.cursor)}`;
    if (opts.author) url += `&author=${encodeURIComponent(opts.author)}`;
    return requestJson(url, { method: 'GET' });
  },
  createPost: (payload: any) => requestJson('/api/posts', { method: 'POST', body: JSON.stringify(payload) }),
  toggleLikePost: (id: string) => requestJson(`/api/posts/${encodeURIComponent(id)}/like`, { method: 'POST' }),
  toggleSavePost: (id: string) => requestJson(`/api/posts/${encodeURIComponent(id)}/save`, { method: 'POST' }),
  deletePost: (id: string) => requestJson(`/api/posts/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  getPostComments: (postId: string) =>
    requestJson(`/api/posts/${encodeURIComponent(postId)}/comments`, { method: 'GET' }),
  createComment: (postId: string, bodyText: string, parentId?: string | null) =>
    requestJson(`/api/posts/${encodeURIComponent(postId)}/comments`, {
      method: 'POST',
      body: JSON.stringify(parentId ? { body: bodyText, parentId } : { body: bodyText }),
    }),
  updateComment: (commentId: string, bodyText: string) =>
    requestJson(`/api/comments/${encodeURIComponent(commentId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ body: bodyText }),
    }),
  deleteComment: (commentId: string) =>
    requestJson(`/api/comments/${encodeURIComponent(commentId)}`, { method: 'DELETE' }),
  toggleLikeComment: (commentId: string) =>
    requestJson(`/api/comments/${encodeURIComponent(commentId)}/like`, { method: 'POST' }),
  getUpdates: () => requestJson('/api/updates', { method: 'GET' }),
  searchUsersForDm: (q: string = '') =>
    requestJson(`/api/users/search?q=${encodeURIComponent(q)}`, { method: 'GET' }),
  getPublicProfile: (username: string) =>
    requestJson(`/api/profile/${encodeURIComponent(username.replace(/^@/, ''))}`, {
      method: 'GET',
    }),
  followUser: (targetUsernameOrId: string) =>
    requestJson(`/api/users/${encodeURIComponent(targetUsernameOrId.replace(/^@/, ''))}/follow`, {
      method: 'POST',
      body: JSON.stringify({}),
    }),
  unfollowUser: (targetUsernameOrId: string) =>
    requestJson(`/api/users/${encodeURIComponent(targetUsernameOrId.replace(/^@/, ''))}/follow`, {
      method: 'DELETE',
    }),
  resolveMentions: (handles: string[]) =>
    requestJson('/api/users/resolve-mentions', {
      method: 'POST',
      body: JSON.stringify({ handles }),
    }),
  updateE2EEKey: (e2eePublicKey: JsonWebKey, e2eeKeyBackup?: any) =>
    requestJson('/api/messages/keys', {
      method: 'PUT',
      body: JSON.stringify(
        e2eeKeyBackup ? { e2eePublicKey, e2eeKeyBackup } : { e2eePublicKey }
      ),
    }),
  getMessageRecipient: (username: string) =>
    requestJson(`/api/messages/recipient/${encodeURIComponent(username.replace(/^@/, ''))}`, {
      method: 'GET',
    }),
  getMessageThreads: () => requestJson('/api/messages/threads', { method: 'GET' }),
  /** Unread DM + request counts and the newest unread sender (polled on every page). */
  getUnreadMessages: () => requestJson('/api/messages/unread', { method: 'GET' }),
  getNotifications: () => requestJson('/api/notifications', { method: 'GET' }),
  markNotificationsSeen: () => requestJson('/api/notifications/seen', { method: 'POST' }),
  getMessageThread: (username: string) =>
    requestJson(`/api/messages/thread/${encodeURIComponent(username.replace(/^@/, ''))}`, {
      method: 'GET',
    }),
  sendDirectMessage: (payload: {
    recipientUsername: string;
    encryptedPayloadJson?: string;
    encryptedPayload?: { ciphertextB64?: string; ciphertext?: string; saltB64?: string };
    senderPubJwk: JsonWebKey | string;
    recipientPubJwk?: JsonWebKey | string | null;
    iv: string;
    sharedProfileIds?: string[];
  }) =>
    requestJson('/api/messages/send', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  editDirectMessage: (
    messageId: string,
    payload: {
      encryptedPayloadJson?: string;
      encryptedPayload?: { ciphertextB64?: string; ciphertext?: string; saltB64?: string };
      senderPubJwk: JsonWebKey | string;
      recipientPubJwk?: JsonWebKey | string | null;
      iv: string;
      sharedProfileIds?: string[];
    }
  ) =>
    requestJson(`/api/messages/${encodeURIComponent(messageId)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteDirectMessage: (messageId: string) =>
    requestJson(`/api/messages/${encodeURIComponent(messageId)}`, { method: 'DELETE' }),
  addDmReaction: (messageId: string, emoji: string) =>
    requestJson(`/api/messages/${encodeURIComponent(messageId)}/reactions`, {
      method: 'PUT',
      body: JSON.stringify({ emoji }),
    }),
  removeDmReaction: (messageId: string, emoji: string) =>
    requestJson(
      `/api/messages/${encodeURIComponent(messageId)}/reactions?emoji=${encodeURIComponent(emoji)}`,
      { method: 'DELETE' }
    ),
  changePassword: (payload: { currentPassword: string; newPassword: string; e2eeKeyBackup?: any }) =>
    requestJson('/api/auth/change-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  clearDmThread: (username: string) =>
    requestJson(`/api/messages/thread/${encodeURIComponent(username.replace(/^@/, ''))}/clear`, {
      method: 'POST',
      body: JSON.stringify({}),
    }),
  deleteDmThread: (username: string) =>
    requestJson(`/api/messages/thread/${encodeURIComponent(username.replace(/^@/, ''))}`, {
      method: 'DELETE',
    }),
  setDmThreadRetention: (username: string, retentionMode: 'never' | '24h' | 'after_viewing') =>
    requestJson(
      `/api/messages/thread/${encodeURIComponent(username.replace(/^@/, ''))}/retention`,
      {
        method: 'PATCH',
        body: JSON.stringify({ retentionMode }),
      }
    ),
  ackDmThreadView: (username: string) =>
    requestJson(`/api/messages/thread/${encodeURIComponent(username.replace(/^@/, ''))}/ack-view`, {
      method: 'POST',
      body: JSON.stringify({}),
    }),
  acceptMessageRequest: (peerId: string) =>
    requestJson(`/api/messages/requests/${encodeURIComponent(peerId)}/accept`, {
      method: 'POST',
      body: JSON.stringify({}),
    }),
  declineMessageRequest: (peerId: string) =>
    requestJson(`/api/messages/requests/${encodeURIComponent(peerId)}/decline`, {
      method: 'POST',
      body: JSON.stringify({}),
    }),
  aiColors: (payload: any) => requestJson('/api/ai-colors', { method: 'POST', body: JSON.stringify(payload) }),
  aiChat: (payload: any) => requestJson('/api/chat', { method: 'POST', body: JSON.stringify(payload) }),
  getSiteStatus: () => requestJson('/api/site-status', { method: 'GET' }),
  getBadgeRevision: () => requestJson('/api/badges/revision', { method: 'GET' }),
  forgotPassword: (email: string) =>
    requestJson('/api/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) }),
  verifyResetCode: (payload: { email: string; code: string }) =>
    requestJson('/api/auth/verify-reset-code', { method: 'POST', body: JSON.stringify(payload) }),
  resetPassword: (payload: { email: string; code: string; newPassword: string }) =>
    requestJson('/api/auth/reset-password', { method: 'POST', body: JSON.stringify(payload) }),
  exitSupportSession: () =>
    requestJson('/api/auth/exit-support-session', { method: 'POST', body: '{}' }),
  getSupportTakeoverStatus: () =>
    requestJson('/api/support-takeover/status', { method: 'GET' }),
  respondSupportTakeover: (payload: { takeoverId?: string; decision: 'approve' | 'decline' }) =>
    requestJson('/api/support-takeover/respond', { method: 'POST', body: JSON.stringify(payload) }),
  sendSupportTakeoverTelemetry: (payload: {
    xPct: number;
    yPct: number;
    page: string;
    path: string;
    lastClick?: { id: string; xPct: number; yPct: number; label: string; at: string } | null;
    typing?: { active: boolean; label: string; preview: string; updatedAt: string } | null;
  }) =>
    requestJson('/api/support-takeover/telemetry', { method: 'POST', body: JSON.stringify(payload) }),
  endSupportTakeover: () =>
    requestJson('/api/support-takeover/end', { method: 'POST', body: '{}' }),
  adminOverview: () => requestJson('/api/admin/overview', { method: 'GET' }),
  adminTables: () => requestJson('/api/admin/tables', { method: 'GET' }),
  /** Owner only: redacted snapshot of every table (for the Excel download). */
  adminExportDatabase: () => requestJson<DatabaseExport & { ok: boolean }>('/api/admin/export/database', { method: 'GET' }),
  /** Owner only: live Google Sheet token status / create (shown once) / revoke. */
  adminLiveSheetStatus: () =>
    requestJson<{ ok: boolean; status: LiveSheetSyncStatus }>('/api/admin/live-sheet', { method: 'GET' }),
  adminCreateLiveSheetToken: () =>
    requestJson<{ ok: boolean; token: string; status: LiveSheetSyncStatus }>('/api/admin/live-sheet/token', {
      method: 'POST',
      body: '{}',
    }),
  adminRevokeLiveSheetToken: () =>
    requestJson<{ ok: boolean; status: LiveSheetSyncStatus }>('/api/admin/live-sheet/token', { method: 'DELETE' }),
  adminQueryTable: (
    table: string,
    params: { page?: number; limit?: number; sort?: string; dir?: 'asc' | 'desc'; q?: string } = {}
  ) => {
    const qs = buildQueryString({
      page: params.page,
      limit: params.limit,
      sort: params.sort,
      dir: params.dir,
      q: params.q,
    });
    return requestJson(`/api/admin/tables/${encodeURIComponent(table)}${qs ? `?${qs}` : ''}`, {
      method: 'GET',
    });
  },
  adminExportTable: async (
    table: string,
    params: { format?: 'csv' | 'json'; sort?: string; dir?: 'asc' | 'desc'; q?: string; limit?: number } = {}
  ): Promise<{ ok: boolean; status: number; text: string; contentType: string; error: ApiError | null }> => {
    const qs = buildQueryString({
      format: params.format || 'csv',
      sort: params.sort,
      dir: params.dir,
      q: params.q,
      limit: params.limit,
    });
    const url = `/api/admin/tables/${encodeURIComponent(table)}/export${qs ? `?${qs}` : ''}`;
    try {
      const res = await fetch(url, { method: 'GET', credentials: 'include' });
      const text = await res.text();
      const contentType = res.headers.get('Content-Type') || '';
      if (!res.ok) {
        let payload: any = { error: `Export failed (${res.status})` };
        try {
          payload = JSON.parse(text);
        } catch {
          // Keep text fallback error payload
        }
        return {
          ok: false,
          status: res.status,
          text: '',
          contentType,
          error: createApiError(res.status, payload),
        };
      }
      return { ok: true, status: res.status, text, contentType, error: null };
    } catch (err: any) {
      return {
        ok: false,
        status: 0,
        text: '',
        contentType: '',
        error: createApiError(0, { error: err?.message || 'Network error during export' }),
      };
    }
  },
  adminPosts: (params: { page?: number; limit?: number } = {}) => {
    const qs = buildQueryString({ page: params.page, limit: params.limit });
    return requestJson(`/api/admin/posts${qs ? `?${qs}` : ''}`, { method: 'GET' });
  },
  adminUpdatePost: (id: string, payload: { title?: string; caption?: string; tags?: string[] }) =>
    requestJson(`/api/admin/posts/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  adminDeletePost: (id: string) =>
    requestJson(`/api/admin/posts/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  adminUsers: (params: { page?: number; limit?: number } = {}) => {
    const qs = buildQueryString({ page: params.page, limit: params.limit });
    return requestJson(`/api/admin/users${qs ? `?${qs}` : ''}`, { method: 'GET' });
  },
  adminUserDetail: (id: string) =>
    requestJson(`/api/admin/users/${encodeURIComponent(id)}`, { method: 'GET' }),
  adminSuspendUser: (id: string, reason: string = '') =>
    requestJson(`/api/admin/users/${encodeURIComponent(id)}/suspend`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    }),
  adminUnsuspendUser: (id: string) =>
    requestJson(`/api/admin/users/${encodeURIComponent(id)}/unsuspend`, {
      method: 'POST',
      body: JSON.stringify({}),
    }),
  adminRevokeUserSessions: (id: string, sessionId?: string) =>
    requestJson(`/api/admin/users/${encodeURIComponent(id)}/revoke-sessions`, {
      method: 'POST',
      body: JSON.stringify(sessionId ? { sessionId } : {}),
    }),
  adminUpdateUserPlan: (id: string, payload: { planTier: string; expiresAt?: string | null }) =>
    requestJson(`/api/admin/users/${encodeURIComponent(id)}/plan`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  adminVerifyUserEmail: (id: string, verified: boolean) =>
    requestJson(`/api/admin/users/${encodeURIComponent(id)}/verify-email`, {
      method: 'POST',
      body: JSON.stringify({ verified }),
    }),
  adminResetUserAiUsage: (id: string) =>
    requestJson(`/api/admin/users/${encodeURIComponent(id)}/reset-ai-usage`, {
      method: 'POST',
      body: JSON.stringify({}),
    }),
  adminRequestStepUpCode: () =>
    requestJson('/api/admin/step-up/request', {
      method: 'POST',
      body: JSON.stringify({}),
    }),
  adminForcePasswordReset: (id: string, payload: { code: string; reason?: string }) =>
    requestJson(`/api/admin/users/${encodeURIComponent(id)}/force-password-reset`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  adminStartSupportSession: (id: string, payload: { code: string; reason?: string }) =>
    requestJson(`/api/admin/users/${encodeURIComponent(id)}/support-session`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  adminDeleteUser: (id: string) =>
    requestJson(`/api/admin/users/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  adminDailyColor: () => requestJson('/api/admin/daily-color', { method: 'GET' }),
  adminResetDailyColor: () =>
    requestJson('/api/admin/daily-color/reset', { method: 'POST', body: JSON.stringify({}) }),
  adminOverrideDailyColor: (payload: { hex: string; name?: string }) =>
    requestJson('/api/admin/daily-color/override', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  adminClearDailyColorHistory: (scope: 'past' | 'all' = 'past') =>
    requestJson('/api/admin/daily-color/clear-history', {
      method: 'POST',
      body: JSON.stringify({ scope }),
    }),
  adminDailyPalette: () => requestJson('/api/admin/daily-palette', { method: 'GET' }),
  adminResetDailyPalette: () =>
    requestJson('/api/admin/daily-palette/reset', { method: 'POST', body: JSON.stringify({}) }),
  adminOverrideDailyPalette: (payload: { title?: string; colors: string[] }) =>
    requestJson('/api/admin/daily-palette/override', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  adminClearDailyPaletteHistory: (scope: 'past' | 'all' = 'past') =>
    requestJson('/api/admin/daily-palette/clear-history', {
      method: 'POST',
      body: JSON.stringify({ scope }),
    }),
  adminAnnouncements: () => requestJson('/api/admin/announcements', { method: 'GET' }),
  adminCreateAnnouncement: (payload: any) =>
    requestJson('/api/admin/announcements', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  adminUpdateAnnouncement: (id: string, payload: any) =>
    requestJson(`/api/admin/announcements/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  adminDeleteAnnouncement: (id: string) =>
    requestJson(`/api/admin/announcements/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  adminTeam: () => requestJson('/api/admin/team', { method: 'GET' }),
  adminUpsertTeamMember: (payload: {
    userId?: string;
    username?: string;
    role?: string;
    permissions?: Record<string, boolean>;
    notes?: string;
    customBadge?: string | null;
    customBadgeLabel?: string | null;
  }) =>
    requestJson('/api/admin/team', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  adminRemoveTeamMember: (userId: string) =>
    requestJson(`/api/admin/team/${encodeURIComponent(userId)}`, { method: 'DELETE' }),
  adminAuditLogs: (
    params: { page?: number; limit?: number; date?: string | null; tzOffset?: number } = {}
  ) => {
    const qs = buildQueryString({
      page: params.page,
      limit: params.limit,
      date: params.date || undefined,
      tzOffset: params.date ? params.tzOffset : undefined,
    });
    return requestJson(`/api/admin/audit-logs${qs ? `?${qs}` : ''}`, { method: 'GET' });
  },
  adminAuditLogDays: (params: { from: string; to: string; tzOffset: number }) => {
    const qs = buildQueryString({ from: params.from, to: params.to, tzOffset: params.tzOffset });
    return requestJson(`/api/admin/audit-logs/days?${qs}`, { method: 'GET' });
  },
  adminGetSiteControls: () => requestJson('/api/admin/site-controls', { method: 'GET' }),
  adminUpdateSiteControls: (payload: any) =>
    requestJson('/api/admin/site-controls', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  adminRevokeAllSessions: () =>
    requestJson('/api/admin/site-controls/revoke-all-sessions', {
      method: 'POST',
      body: JSON.stringify({}),
    }),
  adminFreezeUser: (userId: string, reason: string = '') =>
    requestJson(`/api/admin/users/${encodeURIComponent(userId)}/freeze`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    }),
  adminUnfreezeUser: (userId: string) =>
    requestJson(`/api/admin/users/${encodeURIComponent(userId)}/unfreeze`, {
      method: 'POST',
      body: JSON.stringify({}),
    }),
  adminBanUser: (userId: string, reason: string = '') =>
    requestJson(`/api/admin/users/${encodeURIComponent(userId)}/ban`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    }),
  adminSetUserWatchlist: (userId: string, watchlisted: boolean, reason: string = '') =>
    requestJson(`/api/admin/users/${encodeURIComponent(userId)}/watchlist`, {
      method: 'POST',
      body: JSON.stringify({ watchlisted, reason }),
    }),
  adminGetUserBadges: (userId: string) =>
    requestJson(`/api/admin/users/${encodeURIComponent(userId)}/badges`, { method: 'GET' }),
  adminSetUserBadges: (userId: string, badgeIds: string[], customLabels?: Record<string, string>) =>
    requestJson(`/api/admin/users/${encodeURIComponent(userId)}/badges`, {
      method: 'PUT',
      body: JSON.stringify({ badgeIds, customLabels }),
    }),
  adminGetBadges: (includeUsers: boolean = false) =>
    requestJson(`/api/admin/badges${includeUsers ? '?includeUsers=1' : ''}`, { method: 'GET' }),
  adminCreateBadge: (payload: {
    name: string;
    slug?: string;
    description?: string;
    svgMarkup?: string;
    iconName?: string;
    colorHex?: string;
    bgHex?: string;
    rank?: number;
  }) =>
    requestJson('/api/admin/badges', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  adminUpdateBadge: (
    badgeId: string,
    payload: {
      name?: string;
      description?: string;
      svgMarkup?: string;
      iconName?: string;
      colorHex?: string;
      bgHex?: string;
      rank?: number;
    }
  ) =>
    requestJson(`/api/admin/badges/${encodeURIComponent(badgeId)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  adminDeleteBadge: (badgeId: string) =>
    requestJson(`/api/admin/badges/${encodeURIComponent(badgeId)}`, { method: 'DELETE' }),
  adminReorderBadges: (payload: { badgeIds?: string[]; ranks?: Array<{ id: string; rank: number }> }) =>
    requestJson('/api/admin/badges/reorder', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  adminGetNotifications: () => requestJson('/api/admin/notifications', { method: 'GET' }),
  adminGetSafetyReview: () => requestJson('/api/admin/safety-review', { method: 'GET' }),
  adminDismissSafetyFlag: (flagId: string) =>
    requestJson(`/api/admin/safety-flags/${encodeURIComponent(flagId)}`, { method: 'DELETE' }),
  adminGetMarketplaceActivity: (userId: string) =>
    requestJson(`/api/admin/users/${encodeURIComponent(userId)}/marketplace-activity`, { method: 'GET' }),
  adminMarkNotificationsRead: (payload: { notificationIds?: string[]; markAll?: boolean } = { markAll: true }) =>
    requestJson('/api/admin/notifications/read', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  adminGetFlaggedKeywords: () => requestJson('/api/admin/flagged-keywords', { method: 'GET' }),
  adminDeleteFlaggedKeyword: (id: string) =>
    requestJson(`/api/admin/flagged-keywords/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  adminGetBannedIdentifiers: () => requestJson('/api/admin/banned-identifiers', { method: 'GET' }),
  adminCreateUpdate: (payload: {
    title: string;
    summaryWhat: string;
    version?: string;
    category?: string;
    happenedAt?: string;
  }) =>
    requestJson('/api/admin/updates', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  adminUpdateUpdate: (
    updateId: string,
    payload: {
      title?: string;
      summaryWhat?: string;
      version?: string;
      category?: string;
      happenedAt?: string;
    }
  ) =>
    requestJson(`/api/admin/updates/${encodeURIComponent(updateId)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  adminDeleteUpdate: (updateId: string) =>
    requestJson(`/api/admin/updates/${encodeURIComponent(updateId)}`, { method: 'DELETE' }),
  getPortalCatalog: (): Promise<ApiResponse<PortalCatalogResponse>> =>
    requestJson<PortalCatalogResponse>('/api/portal/catalog', { method: 'GET' }),
  getPortalItemSource: (itemId: string, intent: 'view' | 'ide' = 'view'): Promise<ApiResponse<PortalItemSourceResponse>> =>
    requestJson<PortalItemSourceResponse>(
      `/api/portal/items/${encodeURIComponent(itemId)}/source${intent === 'ide' ? '?intent=ide' : ''}`,
      { method: 'GET' }
    ),
  /** A template's live preview page (HTML), shown before buying. */
  getPortalItemPreview: (itemId: string) =>
    requestJson<{ ok: boolean; html: string }>(`/api/portal/items/${encodeURIComponent(itemId)}/preview`, { method: 'GET' }),
  /** Reports an IDE load, download or copy done in the browser (marketplace bulk-access detection). */
  logPortalActivity: (itemId: string, action: 'ide' | 'download' | 'copy') =>
    requestJson(`/api/portal/items/${encodeURIComponent(itemId)}/activity`, {
      method: 'POST',
      body: JSON.stringify({ action }),
    }),
  /** Adds an item to a Pro member's library from the monthly allowance, for a named project. */
  claimPortalItem: (itemId: string, projectName: string) =>
    requestJson<{ ok: boolean; licenceId?: string; alreadyUnlocked?: boolean; allowance?: PortalAllowance | null }>(
      `/api/portal/items/${encodeURIComponent(itemId)}/claim`,
      { method: 'POST', body: JSON.stringify({ projectName }) }
    ),
  createPortalCheckout: (
    itemId: string,
    options: { sandbox?: boolean } = {}
  ): Promise<ApiResponse<PortalCheckoutResponse>> =>
    requestJson<PortalCheckoutResponse>('/api/portal/checkout', {
      method: 'POST',
      body: JSON.stringify({ itemId, ...options }),
    }),
  verifyPortalSession: (sessionId: string): Promise<ApiResponse<PortalVerifySessionResponse>> =>
    requestJson<PortalVerifySessionResponse>('/api/portal/verify-session', {
      method: 'POST',
      body: JSON.stringify({ sessionId }),
    }),
  getPortalDraft: (itemId?: string): Promise<ApiResponse<PortalDraftResponse>> => {
    const qs = itemId ? buildQueryString({ itemId }) : '';
    return requestJson<PortalDraftResponse>(`/api/portal/draft${qs ? `?${qs}` : ''}`, {
      method: 'GET',
    });
  },
  savePortalDraft: (payload: {
    itemId?: string;
    mode: PortalIdeDraftMode;
    files: Record<string, string>;
  }): Promise<ApiResponse<PortalDraftResponse>> =>
    requestJson<PortalDraftResponse>('/api/portal/draft', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
};
