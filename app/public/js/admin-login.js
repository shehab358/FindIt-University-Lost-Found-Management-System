'use strict';

(function () {
  const form = document.getElementById('login-form');
  const errorBox = document.getElementById('login-error');
  const button = document.getElementById('login-button');

  FindItAPI.get('/api/admin/me').then((result) => {
    if (result.data.authenticated && result.data.user?.role === 'admin') window.location.replace('/admin.html');
  }).catch(() => {});

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    errorBox.hidden = true;
    button.disabled = true;
    button.textContent = 'Signing in…';
    const username = form.elements.username.value.trim();
    const password = form.elements.password.value;
    try {
      const result = await FindItAPI.post('/api/admin/login', { username, password });
      if (result.data.user.role !== 'admin') {
        errorBox.textContent = 'This account is not authorized to access the administrator dashboard.';
        errorBox.hidden = false;
        return;
      }
      window.location.assign('/admin.html');
    } catch (error) {
      errorBox.textContent = error.message;
      errorBox.hidden = false;
    } finally {
      button.disabled = false;
      button.innerHTML = 'Sign in <span aria-hidden="true">→</span>';
    }
  });
})();
