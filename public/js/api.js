// ─── API Layer ────────────────────────────────────────────────────────────────
const API = {
  base: '/api',

  token() {
    return localStorage.getItem('aeva_token');
  },

  headers() {
    return {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${this.token()}`
    };
  },

  async get(path, params = {}) {
    try {
      const url = new URL(this.base + path, window.location.origin);
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null) url.searchParams.set(k, v);
      });
      const res = await fetch(url, { headers: this.headers() });
      if (res.status === 401) { logout(); return null; }
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || `HTTP ${res.status}`);
      }
      return res.json();
    } catch (e) {
      console.error('API.get error:', path, e.message);
      return null;
    }
  },

  async post(path, body) {
    try {
      const res = await fetch(this.base + path, {
        method: 'POST',
        headers: this.headers(),
        body: JSON.stringify(body)
      });
      if (res.status === 401) { logout(); return null; }
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || `HTTP ${res.status}`);
      }
      return res.json();
    } catch (e) {
      console.error('API.post error:', path, e.message);
      throw e;
    }
  },

  async put(path, body) {
    try {
      const res = await fetch(this.base + path, {
        method: 'PUT',
        headers: this.headers(),
        body: JSON.stringify(body)
      });
      if (res.status === 401) { logout(); return null; }
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || `HTTP ${res.status}`);
      }
      return res.json();
    } catch (e) {
      console.error('API.put error:', path, e.message);
      throw e;
    }
  },

  async del(path) {
    try {
      const res = await fetch(this.base + path, {
        method: 'DELETE',
        headers: this.headers()
      });
      if (res.status === 401) { logout(); return null; }
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || `HTTP ${res.status}`);
      }
      return res.json();
    } catch (e) {
      console.error('API.del error:', path, e.message);
      throw e;
    }
  }
};
