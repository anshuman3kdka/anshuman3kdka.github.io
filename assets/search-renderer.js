const HTML_ESCAPE_MAP = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => HTML_ESCAPE_MAP[ch]);

const sanitizeResultUrl = (url) => {
  const raw = String(url || '').trim();
  if (!raw || raw.startsWith('//')) return '#';
  try {
    const parsed = new URL(raw, window.location.origin);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return '#';
    if (parsed.origin !== window.location.origin) return '#';
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch (_error) {
    return '#';
  }
};

export const formatSearchDate = (rawValue) => {
  if (rawValue === null || rawValue === undefined) return '';
  const trimmed = String(rawValue).trim();
  if (!trimmed || trimmed.toLowerCase() === 'null' || trimmed.toLowerCase() === 'undefined') {
    return '';
  }

  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) {
    return '';
  }

  try {
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(parsed);
  } catch (_error) {
    return trimmed;
  }
};

export const createResultItem = (item) => {
  const li = document.createElement('li');
  li.className = 'search-result-item';
  li.dataset.category = String(item.category || '').trim().toLowerCase();

  const link = document.createElement('a');
  link.className = 'search-result-link';
  link.href = sanitizeResultUrl(item.url);
  link.textContent = item.title || 'Untitled';

  const meta = document.createElement('p');
  meta.className = 'search-result-meta';
  const metaParts = [item.category || 'General'];
  const formattedDate = formatSearchDate(item.publish_date || item.date);
  if (formattedDate) metaParts.push(formattedDate);
  if (Array.isArray(item.tags) && item.tags.length) {
    metaParts.push(item.tags.filter(Boolean).join(', '));
  }
  meta.textContent = metaParts.join(' · ');

  const excerpt = document.createElement('p');
  excerpt.className = 'search-result-excerpt';
  excerpt.textContent = item.excerpt || 'No preview available.';

  li.append(link, meta, excerpt);
  return li;
};

export const renderSearchState = ({
  listElement,
  liveRegion,
  message = '',
  liveRegionMessage = '',
  debugCode = '',
  results = [],
}) => {
  if (!listElement) return;

  listElement.innerHTML = '';
  listElement.dataset.searchDebugCode = debugCode || '';
  if (liveRegion) {
    liveRegion.dataset.searchDebugCode = debugCode || '';
  }

  if (message) {
    const empty = document.createElement('li');
    empty.className = 'search-empty-state';
    empty.textContent = message;
    listElement.append(empty);
    if (liveRegion) {
      const isHint = message.toLowerCase().includes('type at least 2 letters');
      const announcement = liveRegionMessage || message;
      liveRegion.textContent = isHint ? '' : announcement;
    }
    return;
  }

  const fragment = document.createDocumentFragment();
  results.forEach((item) => {
    fragment.append(createResultItem(item));
  });
  listElement.append(fragment);

  if (liveRegion) {
    liveRegion.textContent = `${results.length} result${results.length === 1 ? '' : 's'} found.`;
  }
};
