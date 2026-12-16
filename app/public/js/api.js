'use strict';

window.FindItAPI = Object.freeze({
  async request(url, options = {}) {
    const headers = new Headers(options.headers || {});
    if (options.body !== undefined && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
    headers.set('Accept', 'application/json');
    const response = await fetch(url, { ...options, headers, credentials: 'same-origin' });
    if (response.status === 204) return { success: true, data: null };
    let payload;
    try { payload = await response.json(); }
    catch { throw new Error(`The server returned an unexpected response (${response.status}).`); }
    if (!response.ok || payload.success === false) {
      const error = new Error(payload.error?.message || `Request failed (${response.status}).`);
      error.status = response.status;
      error.details = payload.error?.details || {};
      error.code = payload.error?.code || 'REQUEST_FAILED';
      throw error;
    }
    return payload;
  },

  get(url) { return this.request(url); },
  post(url, body) { return this.request(url, { method: 'POST', body: JSON.stringify(body) }); },
  put(url, body) { return this.request(url, { method: 'PUT', body: JSON.stringify(body) }); },
  delete(url) { return this.request(url, { method: 'DELETE' }); }
});
