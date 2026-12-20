import { createSearchDataLoader } from './search-data-loader.js?v=20261220';
import { rankSearchResults, normalizeText } from './search-ranker.js?v=20261220';
import { renderSearchState, formatSearchDate, escapeHtml } from './search-renderer.js?v=20261220';

const MIN_QUERY_LENGTH = 2;
const MAX_RESULTS = 20;
const DEBOUNCE_MS = 120;
const DEFAULT_INDEX_URL = '/search-index.json';
const SEARCH_ERROR_MESSAGE = 'Search is temporarily unavailable.';

const sharedLoader = createSearchDataLoader({ indexUrl: DEFAULT_INDEX_URL });

const isValidQuery = (query) => String(query || '').trim().length >= MIN_QUERY_LENGTH;

const matchesCategoryFilter = (record, categoryFilter) => {
  const filter = normalizeText(categoryFilter);
  if (!filter || filter === 'all') return true;
  const recordCategory = normalizeText(record.categoryNormalized || record.category || '');
  if (!recordCategory) return false;
  return recordCategory === filter || recordCategory.includes(filter) || filter.includes(recordCategory);
};

// Expose reusable search API for both /search/ and the command palette.
const AnshumanSearch = {
  load: (indexUrl) => {
    if (indexUrl && indexUrl.trim() && indexUrl.trim() !== DEFAULT_INDEX_URL) {
      return createSearchDataLoader({ indexUrl }).load();
    }
    return sharedLoader.load();
  },
  query: async (rawQuery, { category = 'all', limit = MAX_RESULTS, indexUrl } = {}) => {
    const trimmed = String(rawQuery || '').trim();
    if (!isValidQuery(trimmed)) return [];
    const records = await AnshumanSearch.load(indexUrl);
    const ranked = rankSearchResults(records, trimmed);
    const filtered = category && normalizeText(category) !== 'all'
      ? ranked.filter((item) => matchesCategoryFilter(item, category))
      : ranked;
    return filtered.slice(0, limit);
  },
  render: renderSearchState,
  formatDate: formatSearchDate,
  escapeHtml,
};

window.AnshumanSearch = AnshumanSearch;

const readParamsFromUrl = () => {
  const params = new URLSearchParams(window.location.search);
  return {
    q: (params.get('q') || '').trim(),
    category: (params.get('category') || 'all').trim().toLowerCase() || 'all',
  };
};

const writeParamsToUrl = (query, category) => {
  const params = new URLSearchParams(window.location.search);
  const trimmedQuery = String(query || '').trim();
  const normalizedCategory = String(category || 'all').trim().toLowerCase();

  if (trimmedQuery) params.set('q', trimmedQuery);
  else params.delete('q');

  if (normalizedCategory && normalizedCategory !== 'all') params.set('category', normalizedCategory);
  else params.delete('category');

  const queryString = params.toString();
  const nextUrl = `${window.location.pathname}${queryString ? `?${queryString}` : ''}${window.location.hash}`;
  window.history.replaceState({}, '', nextUrl);
};

const buildSearchFailureState = (error) => {
  const code = error?.code || 'search_unknown_failure';
  const liveRegionMessageByCode = {
    index_fetch_failed: 'Search is temporarily unavailable. Please try again in a little while.',
    index_parse_failed: 'Search is temporarily unavailable right now. Please try again shortly.',
    search_unknown_failure: 'Search is temporarily unavailable.',
  };

  return {
    message: SEARCH_ERROR_MESSAGE,
    liveRegionMessage: liveRegionMessageByCode[code] || liveRegionMessageByCode.search_unknown_failure,
    debugCode: code,
  };
};

const debounce = (fn, delay) => {
  let timer = null;

  const debounced = (...args) => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => fn(...args), delay);
  };

  debounced.cancel = () => {
    window.clearTimeout(timer);
    timer = null;
  };

  return debounced;
};

const initResultKeyboardNavigation = (input, list, { wrapAround = false } = {}) => {
  input.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;

    const links = list.querySelectorAll('.search-result-link');
    if (!links.length) return;

    event.preventDefault();
    if (event.key === 'ArrowDown') {
      links[0].focus();
      return;
    }

    links[links.length - 1].focus();
  });

  list.addEventListener('keydown', (event) => {
    const links = Array.from(list.querySelectorAll('.search-result-link'));
    if (!links.length) return;

    const currentIndex = links.indexOf(document.activeElement);
    if (currentIndex === -1) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      const nextIndex = wrapAround
        ? (currentIndex + 1) % links.length
        : Math.min(currentIndex + 1, links.length - 1);
      links[nextIndex].focus();
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (currentIndex === 0) {
        if (wrapAround) {
          links[links.length - 1].focus();
        } else {
          input.focus();
        }
      } else {
        links[currentIndex - 1].focus();
      }
    }

    if (event.key === 'Escape') {
      event.preventDefault();
      input.focus();
    }
  });
};

const initSearchPage = () => {
  const input = document.querySelector('[data-search-input]');
  const list = document.querySelector('[data-search-results]');
  const liveRegion = document.querySelector('[data-search-live]');
  const form = document.querySelector('[data-search-form]');
  const wrapResultNavigation = form?.dataset.searchWrapAround === 'true';

  if (!input || !list || !liveRegion) return;

  const indexUrl = input.dataset.searchIndexUrl || DEFAULT_INDEX_URL;
  const filterGroup = document.querySelector('[data-search-filters], [data-filter-group]');
  const filterButtons = filterGroup
    ? Array.from(filterGroup.querySelectorAll('[data-search-filter], [data-filter]'))
    : [];
  const filterCountEl = document.querySelector('[data-search-count], [data-filter-count]');

  const initialParams = readParamsFromUrl();
  let activeCategory = initialParams.category || 'all';

  const updateFilterButtons = () => {
    filterButtons.forEach((btn) => {
      const value = (btn.dataset.searchFilter || btn.dataset.filter || 'all').trim().toLowerCase();
      const isActive = value === activeCategory;
      btn.classList.toggle('is-active', isActive);
      btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    });
  };

  const updateCount = (count) => {
    if (!filterCountEl) return;
    filterCountEl.textContent = String(count);
  };

  const runSearch = async () => {
    const query = input.value.trim();
    writeParamsToUrl(query, activeCategory);

    if (!isValidQuery(query)) {
      if (activeCategory !== 'all') {
        const records = await AnshumanSearch.load(indexUrl);
        const filtered = records
          .filter((item) => matchesCategoryFilter(item, activeCategory))
          .slice(0, MAX_RESULTS);
        updateCount(filtered.length);
        if (!filtered.length) {
          renderSearchState({
            listElement: list,
            liveRegion,
            message: 'No matches found in this category.',
          });
          return;
        }
        renderSearchState({
          listElement: list,
          liveRegion,
          results: filtered,
        });
        return;
      }

      updateCount(0);
      renderSearchState({
        listElement: list,
        liveRegion,
        message: 'Type at least 2 letters to search.',
      });
      return;
    }

    const ranked = await AnshumanSearch.query(query, {
      category: activeCategory,
      limit: MAX_RESULTS,
      indexUrl,
    });

    updateCount(ranked.length);

    if (!ranked.length) {
      renderSearchState({
        listElement: list,
        liveRegion,
        message: 'No matches found. Try a shorter or different keyword.',
      });
      return;
    }

    renderSearchState({
      listElement: list,
      liveRegion,
      results: ranked,
    });
  };

  const performSearch = () => {
    runSearch().catch((error) => {
      console.error('Search failed', error);
      renderSearchState({
        listElement: list,
        liveRegion,
        ...buildSearchFailureState(error),
      });
    });
  };

  const debouncedSearch = debounce(performSearch, DEBOUNCE_MS);

  filterButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeCategory = (btn.dataset.searchFilter || btn.dataset.filter || 'all').trim().toLowerCase() || 'all';
      updateFilterButtons();
      debouncedSearch.cancel();
      performSearch();
    });
  });

  updateFilterButtons();

  input.addEventListener('focus', () => {
    AnshumanSearch.load(indexUrl).catch((error) => {
      console.error('Search failed', error);
    });
  }, { once: true });

  input.addEventListener('input', debouncedSearch);
  initResultKeyboardNavigation(input, list, { wrapAround: wrapResultNavigation });

  if (form) {
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      debouncedSearch.cancel();
      await runSearch().catch((error) => {
        console.error('Search failed', error);
        renderSearchState({
          listElement: list,
          liveRegion,
          ...buildSearchFailureState(error),
        });
      });
      input.blur();
    });
  }

  input.value = initialParams.q;

  if (isValidQuery(initialParams.q) || activeCategory !== 'all') {
    runSearch().catch((error) => {
      console.error('Search failed', error);
      renderSearchState({
        listElement: list,
        liveRegion,
        ...buildSearchFailureState(error),
      });
    });
    return;
  }

  renderSearchState({
    listElement: list,
    liveRegion,
    message: 'Type at least 2 letters to search.',
  });
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initSearchPage);
} else {
  initSearchPage();
}
