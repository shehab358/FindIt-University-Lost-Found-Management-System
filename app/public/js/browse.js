'use strict';

(function () {
  const form = document.getElementById('filter-form');
  const grid = document.getElementById('items-grid');
  const count = document.getElementById('result-count');
  const errorBox = document.getElementById('browse-error');
  const clearButton = document.getElementById('clear-filters');

  function makeBadge(text, className) {
    const badge = document.createElement('span');
    badge.className = className;
    badge.textContent = text;
    return badge;
  }

  function renderCard(item) {
    const article = document.createElement('article');
    article.className = 'item-card';

    const top = document.createElement('div');
    top.className = 'item-card-top';
    const icon = document.createElement('span');
    icon.className = 'item-symbol';
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = FindItUI.categoryIcon(item.category);
    top.append(icon, makeBadge(item.type, `report-type ${item.type.toLowerCase()}`));

    const title = document.createElement('h3');
    title.textContent = item.itemName;
    const description = document.createElement('p');
    description.className = 'item-description';
    description.textContent = item.description;

    const meta = document.createElement('div');
    meta.className = 'item-meta';
    const location = document.createElement('span');
    location.textContent = `⌖  ${item.location}`;
    const category = document.createElement('span');
    category.textContent = `◈  ${item.category}`;
    const date = document.createElement('span');
    date.textContent = `◷  ${FindItUI.formatDate(item.itemDate)}`;
    meta.append(location, category, date);

    const bottom = document.createElement('div');
    bottom.className = 'item-card-bottom';
    const link = document.createElement('a');
    link.href = `/item.html?id=${encodeURIComponent(item.id)}`;
    link.textContent = 'View details →';
    const status = makeBadge(item.status, `status-badge ${item.status.toLowerCase()}`);
    bottom.append(link, status);

    article.append(top, title, description, meta, bottom);
    return article;
  }

  async function loadItems() {
    errorBox.hidden = true;
    grid.replaceChildren();
    grid.setAttribute('aria-busy', 'true');
    const loading = document.createElement('div');
    loading.className = 'loading-panel';
    loading.innerHTML = '<span class="spinner" aria-hidden="true"></span><span>Loading reports…</span>';
    grid.append(loading);

    const params = new URLSearchParams();
    for (const [key, value] of new FormData(form).entries()) {
      if (typeof value === 'string' && value.trim()) params.set(key, value.trim());
    }

    try {
      const result = await FindItAPI.get(`/api/items${params.size ? `?${params.toString()}` : ''}`);
      const items = result.data.items;
      grid.replaceChildren();
      count.textContent = `${result.data.count} ${result.data.count === 1 ? 'report' : 'reports'} found`;
      if (items.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'empty-state';
        const heading = document.createElement('strong');
        heading.textContent = 'No matching reports yet';
        const message = document.createElement('span');
        message.textContent = 'Try changing your search or filters, or submit a new report.';
        const link = document.createElement('a');
        link.href = '/report.html';
        link.className = 'text-link';
        link.textContent = 'Report an item →';
        empty.append(heading, message, link);
        grid.append(empty);
      } else {
        for (const item of items) grid.append(renderCard(item));
      }
    } catch (error) {
      grid.replaceChildren();
      count.textContent = 'Reports could not be loaded';
      errorBox.textContent = `${error.message} Please check that the FindIt server is running and refresh the page.`;
      errorBox.hidden = false;
    } finally {
      grid.setAttribute('aria-busy', 'false');
    }
  }

  form.addEventListener('submit', (event) => { event.preventDefault(); loadItems(); });
  clearButton.addEventListener('click', () => { form.reset(); loadItems(); });
  for (const select of form.querySelectorAll('select')) select.addEventListener('change', loadItems);
  loadItems();
})();
