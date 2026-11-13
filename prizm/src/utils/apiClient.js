async function requestJson(url, options = {}) {
  const res = await fetch(url, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  let data = null;
  try {
    data = await res.json();
  } catch {
    data = { ok: false, error: `Unexpected server response (${res.status})` };
  }

  return { ok: res.ok && data?.ok !== false, status: res.status, data };
}

export const apiClient = {
  health: () => requestJson('/api/health', { method: 'GET' }),
  getMe: () => requestJson('/api/auth/me', { method: 'GET' }),
  register: (payload) => requestJson('/api/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload) => requestJson('/api/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  logout: () => requestJson('/api/auth/logout', { method: 'POST' }),
  requestVerificationCode: (channel) =>
    requestJson('/api/auth/request-code', { method: 'POST', body: JSON.stringify({ channel }) }),
  verifyCode: (code) =>
    requestJson('/api/auth/verify-code', { method: 'POST', body: JSON.stringify({ code }) }),
  updateProfile: (payload) => requestJson('/api/profile', { method: 'PUT', body: JSON.stringify(payload) }),
  addFriend: (username) => requestJson('/api/friends', { method: 'POST', body: JSON.stringify({ username }) }),
  removeFriend: (id) => requestJson(`/api/friends/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  saveColor: (payload) => requestJson('/api/saved/colors', { method: 'POST', body: JSON.stringify(payload) }),
  deleteSavedColor: (idOrAll) =>
    requestJson(`/api/saved/colors/${encodeURIComponent(idOrAll)}`, { method: 'DELETE' }),
  savePalette: (payload) => requestJson('/api/saved/palettes', { method: 'POST', body: JSON.stringify(payload) }),
  updateSavedPalette: (id, payload) =>
    requestJson(`/api/saved/palettes/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteSavedPalette: (idOrAll) =>
    requestJson(`/api/saved/palettes/${encodeURIComponent(idOrAll)}`, { method: 'DELETE' }),
  getPosts: (filter = 'all', q = '') =>
    requestJson(`/api/posts?filter=${encodeURIComponent(filter)}&q=${encodeURIComponent(q)}`, { method: 'GET' }),
  createPost: (payload) => requestJson('/api/posts', { method: 'POST', body: JSON.stringify(payload) }),
  toggleLikePost: (id) => requestJson(`/api/posts/${encodeURIComponent(id)}/like`, { method: 'POST' }),
  toggleSavePost: (id) => requestJson(`/api/posts/${encodeURIComponent(id)}/save`, { method: 'POST' }),
  deletePost: (id) => requestJson(`/api/posts/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  aiColors: (payload) => requestJson('/api/ai-colors', { method: 'POST', body: JSON.stringify(payload) }),
  aiChat: (payload) => requestJson('/api/chat', { method: 'POST', body: JSON.stringify(payload) }),
};
