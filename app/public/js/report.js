'use strict';

(function () {
  const form = document.getElementById('report-form');
  const button = document.getElementById('submit-report');
  const successBox = document.getElementById('form-success');
  const errorBox = document.getElementById('form-error');
  const fieldNames = ['itemName', 'type', 'category', 'description', 'location', 'itemDate', 'contactInfo'];

  function clearErrors() {
    for (const name of fieldNames) {
      const input = form.elements[name];
      const message = document.getElementById(`error-${name}`);
      input.removeAttribute('aria-invalid');
      message.textContent = '';
    }
    errorBox.hidden = true;
  }

  function showFieldErrors(errors) {
    let firstInvalid = null;
    for (const [name, message] of Object.entries(errors)) {
      const input = form.elements[name];
      const error = document.getElementById(`error-${name}`);
      if (!input || !error) continue;
      input.setAttribute('aria-invalid', 'true');
      error.textContent = message;
      if (!firstInvalid) firstInvalid = input;
    }
    if (firstInvalid) firstInvalid.focus();
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearErrors();
    successBox.hidden = true;

    const payload = Object.fromEntries(new FormData(form).entries());
    if (!form.reportValidity()) {
      errorBox.textContent = 'Please complete the required fields before submitting.';
      errorBox.hidden = false;
      return;
    }

    button.disabled = true;
    button.textContent = 'Submitting…';
    try {
      const result = await FindItAPI.post('/api/items', payload);
      const item = result.data.item;
      successBox.replaceChildren();
      const message = document.createElement('strong');
      message.textContent = `Your report #${item.id} was submitted successfully.`;
      const detail = document.createElement('p');
      detail.textContent = 'Its status is Open. You can view the public report using the link below.';
      const link = document.createElement('a');
      link.className = 'text-link';
      link.href = `/item.html?id=${encodeURIComponent(item.id)}`;
      link.textContent = 'View your report →';
      successBox.append(message, detail, link);
      successBox.hidden = false;
      form.reset();
      successBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
      FindItUI.showToast('Report submitted. Thank you for helping the community.');
    } catch (error) {
      if (Object.keys(error.details || {}).length) showFieldErrors(error.details);
      errorBox.textContent = error.message;
      errorBox.hidden = false;
    } finally {
      button.disabled = false;
      button.innerHTML = 'Submit report <span aria-hidden="true">→</span>';
    }
  });

  for (const name of fieldNames) {
    form.elements[name].addEventListener('input', () => {
      form.elements[name].removeAttribute('aria-invalid');
      document.getElementById(`error-${name}`).textContent = '';
    });
  }
})();
