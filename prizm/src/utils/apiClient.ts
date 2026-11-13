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

export const apiClient = {
  health: () => requestJson('/api/health', { method: 'GET' }),
  getDailyColor: () => requestJson('/api/daily-color', { method: 'GET' }),
  getMe: () => requestJson('/api/auth/me', { method: 'GET' }),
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
  deletePaymentMethod: (id: string) =>
    requestJson(`/api/billing/payment-methods/${encodeURIComponent(id)}`, { method: 'DELETE' }),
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
  getPosts: (filter: string = 'all', q: string = '') =>
    requestJson(`/api/posts?filter=${encodeURIComponent(filter)}&q=${encodeURIComponent(q)}`, { method: 'GET' }),
  createPost: (payload: any) => requestJson('/api/posts', { method: 'POST', body: JSON.stringify(payload) }),
  toggleLikePost: (id: string) => requestJson(`/api/posts/${encodeURIComponent(id)}/like`, { method: 'POST' }),
  toggleSavePost: (id: string) => requestJson(`/api/posts/${encodeURIComponent(id)}/save`, { method: 'POST' }),
  deletePost: (id: string) => requestJson(`/api/posts/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  aiColors: (payload: any) => requestJson('/api/ai-colors', { method: 'POST', body: JSON.stringify(payload) }),
  aiChat: (payload: any) => requestJson('/api/chat', { method: 'POST', body: JSON.stringify(payload) }),
};
