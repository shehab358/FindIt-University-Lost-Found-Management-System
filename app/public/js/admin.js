'use strict';

(function () {
  const tableWrap = document.getElementById('admin-table-wrap');
  const errorBox = document.getElementById('admin-error');
  const refreshButton = document.getElementById('refresh-button');
  const logoutButton = document.getElementById('logout-button');

  function updateStats(items) {
    document.getElementById('stat-total').textContent = String(items.length);
    document.getElementById('stat-open').textContent = String(items.filter((item) => item.status === 'Open').length);
    document.getElementById('stat-claimed').textContent = String(items.filter((item) => item.status === 'Claimed').length);
    document.getElementById('stat-returned').textContent = String(items.filter((item) => item.status === 'Returned').length);
  }

  function renderTable(items) {
    tableWrap.replaceChildren();
    if (!items.length) {
      const empty = document.createElement('div');
      empty.className = 'empty-state';
      const heading = document.createElement('strong');
      heading.textContent = 'No reports have been submitted';
      const message = document.createElement('span');
      message.textContent = 'New student submissions will appear here.';
      empty.append(heading, message);
      tableWrap.append(empty);
      return;
    }

    const table = document.createElement('table');
    table.className = 'admin-table';
    const thead = document.createElement('thead');
    const headRow = document.createElement('tr');
    for (const label of ['Item', 'Report', 'Location / Date', 'Contact information', 'Status', 'Actions']) {
      const th = document.createElement('th');
      th.scope = 'col';
      th.textContent = label;
      headRow.append(th);
    }
    thead.append(headRow);
    const tbody = document.createElement('tbody');

    for (const item of items) {
      const row = document.createElement('tr');
      const itemCell = document.createElement('td');
      const name = document.createElement('strong');
      name.textContent = item.itemName;
      const category = document.createElement('small');
      category.textContent = item.category;
      const id = document.createElement('small');
      id.textContent = `Report #${item.id}`;
      itemCell.append(name, category, id);

      const typeCell = document.createElement('td');
      const typeBadge = document.createElement('span');
      typeBadge.className = `report-type ${item.type.toLowerCase()}`;
      typeBadge.textContent = item.type;
      typeCell.append(typeBadge);

      const locationCell = document.createElement('td');
      const location = document.createElement('strong');
      location.textContent = item.location;
      const date = document.createElement('small');
      date.textContent = FindItUI.formatDate(item.itemDate);
      locationCell.append(location, date);

      const contactCell = document.createElement('td');
      const contact = document.createElement('span');
      contact.className = 'contact-text';
      contact.textContent = item.contactInfo;
      contactCell.append(contact);

      const statusCell = document.createElement('td');
      const select = document.createElement('select');
      select.setAttribute('aria-label', `Status for ${item.itemName}`);
      for (const value of ['Open', 'Claimed', 'Returned']) {
        const option = document.createElement('option');
        option.value = value;
        option.textContent = value;
        option.selected = value === item.status;
        select.append(option);
      }
      statusCell.append(select);

      const actionsCell = document.createElement('td');
      const actions = document.createElement('div');
      actions.className = 'table-actions';
      const save = document.createElement('button');
      save.type = 'button';
      save.className = 'table-action';
      save.textContent = 'Save status';
      save.addEventListener('click', async () => {
        save.disabled = true;
        try {
          await FindItAPI.put(`/api/items/${item.id}`, { status: select.value });
          FindItUI.showToast(`Report #${item.id} status updated.`);
          await loadItems();
        } catch (error) {
          FindItUI.showToast(error.message, 'error');
        } finally { save.disabled = false; }
      });
      const view = document.createElement('a');
      view.className = 'table-action';
      view.href = `/item.html?id=${encodeURIComponent(item.id)}`;
      view.textContent = 'View';
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'table-action danger';
      remove.textContent = 'Delete';
      remove.addEventListener('click', async () => {
        if (!window.confirm(`Delete report #${item.id} (${item.itemName})? This cannot be undone.`)) return;
        remove.disabled = true;
        try {
          await FindItAPI.delete(`/api/items/${item.id}`);
          FindItUI.showToast(`Report #${item.id} deleted.`);
          await loadItems();
        } catch (error) {
          FindItUI.showToast(error.message, 'error');
        } finally { remove.disabled = false; }
      });
      actions.append(save, view, remove);
      actionsCell.append(actions);
      row.append(itemCell, typeCell, locationCell, contactCell, statusCell, actionsCell);
      tbody.append(row);
    }

    table.append(thead, tbody);
    tableWrap.append(table);
  }

  async function loadItems() {
    errorBox.hidden = true;
    tableWrap.setAttribute('aria-busy', 'true');
    try {
      const result = await FindItAPI.get('/api/admin/items');
      updateStats(result.data.items);
      renderTable(result.data.items);
    } catch (error) {
      if (error.status === 401 || error.status === 403) {
        window.location.replace('/admin-login.html');
        return;
      }
      errorBox.textContent = error.message;
      errorBox.hidden = false;
      tableWrap.replaceChildren();
    } finally { tableWrap.setAttribute('aria-busy', 'false'); }
  }

  FindItAPI.get('/api/admin/me').then((result) => {
    if (!result.data.authenticated || result.data.user?.role !== 'admin') {
      window.location.replace('/admin-login.html');
      return;
    }
    loadItems();
  }).catch(() => window.location.replace('/admin-login.html'));

  refreshButton.addEventListener('click', loadItems);
  logoutButton.addEventListener('click', async () => {
    logoutButton.disabled = true;
    try {
      await FindItAPI.post('/api/admin/logout', {});
      window.location.assign('/admin-login.html');
    } catch (error) {
      FindItUI.showToast(error.message, 'error');
      logoutButton.disabled = false;
    }
  });
})();
