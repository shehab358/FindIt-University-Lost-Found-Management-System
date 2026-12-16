'use strict';

(function () {
  const detailRoot = document.getElementById('item-detail');
  const errorBox = document.getElementById('item-error');
  const id = new URLSearchParams(window.location.search).get('id');

  function addField(parent, label, value, className = '') {
    const wrapper = document.createElement('div');
    wrapper.className = `detail-field${className ? ` ${className}` : ''}`;
    const labelNode = document.createElement('span');
    labelNode.textContent = label;
    const valueNode = document.createElement('strong');
    valueNode.textContent = value || '—';
    wrapper.append(labelNode, valueNode);
    parent.append(wrapper);
  }

  async function loadItem() {
    if (!id || !/^\d+$/.test(id)) {
      detailRoot.hidden = true;
      errorBox.textContent = 'A valid report ID was not provided. Return to Browse Items and choose a report.';
      errorBox.hidden = false;
      return;
    }

    try {
      const result = await FindItAPI.get(`/api/items/${encodeURIComponent(id)}`);
      const item = result.data.item;
      detailRoot.replaceChildren();

      const header = document.createElement('div');
      header.className = 'detail-header';
      const titleRow = document.createElement('div');
      titleRow.className = 'detail-title-row';
      const symbol = document.createElement('span');
      symbol.className = 'item-symbol';
      symbol.setAttribute('aria-hidden', 'true');
      symbol.textContent = FindItUI.categoryIcon(item.category);
      const titleWrap = document.createElement('div');
      const title = document.createElement('h2');
      title.textContent = item.itemName;
      const subtitle = document.createElement('p');
      subtitle.textContent = `Report #${item.id} · ${item.type}`;
      titleWrap.append(title, subtitle);
      titleRow.append(symbol, titleWrap);
      const status = document.createElement('span');
      status.className = `status-badge ${item.status.toLowerCase()}`;
      status.textContent = item.status;
      header.append(titleRow, status);

      const fields = document.createElement('div');
      fields.className = 'detail-grid';
      addField(fields, 'Category', item.category);
      addField(fields, 'Report type', item.type);
      addField(fields, 'Location', item.location);
      addField(fields, 'Lost / found date', FindItUI.formatDate(item.itemDate));
      addField(fields, 'Current status', item.status);
      addField(fields, 'Last updated', item.updatedAt);
      addField(fields, 'Description', item.description, 'detail-description');

      const privacy = document.createElement('div');
      privacy.className = 'privacy-inline';
      privacy.textContent = 'For privacy, full contact details are not displayed on public report pages. An authorized FindIt administrator can access the submitted contact information to review this report.';
      detailRoot.append(header, fields, privacy);
      detailRoot.hidden = false;
    } catch (error) {
      detailRoot.hidden = true;
      errorBox.textContent = error.message;
      errorBox.hidden = false;
    }
  }

  loadItem();
})();
