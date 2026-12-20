const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Time-aware ambient tuning
function setTimeAmbience() {
  const hour = new Date().getHours();
  let ambience = 'night';
  if (hour >= 6 && hour < 10) ambience = 'dawn';
  else if (hour >= 10 && hour < 17) ambience = 'day';
  else if (hour >= 17 && hour < 20) ambience = 'dusk';

  document.documentElement.setAttribute('data-time', ambience);
}
setTimeAmbience();

const THEME_STORAGE_KEY = 'theme';
const THEME_DEFAULT = 'nocturne';
const THEME_ALT = 'vellum';
const THEME_COLOR_MAP = {
  nocturne: '#1D0814',
  vellum: '#F6F1EA',
};

const readStorage = (key) => {
  try {
    return window.localStorage.getItem(key);
  } catch (_error) {
    return null;
  }
};

const writeStorage = (key, value) => {
  try {
    window.localStorage.setItem(key, value);
  } catch (_error) {
    // Storage may fail in private/restricted contexts.
  }
};

const normalizeTheme = (rawTheme) => {
  const value = String(rawTheme || '').trim().toLowerCase();
  if (value === THEME_ALT) return THEME_ALT;
  // Map legacy 'plum' / 'obsidian' (and anything else) cleanly to 'nocturne'.
  return THEME_DEFAULT;
};

const applyTheme = (theme) => {
  const resolved = normalizeTheme(theme);
  document.documentElement.dataset.theme = resolved;

  const themeMeta = document.querySelector('meta[name="theme-color"]');
  if (themeMeta && THEME_COLOR_MAP[resolved]) {
    themeMeta.setAttribute('content', THEME_COLOR_MAP[resolved]);
  }

  const isVellum = resolved === THEME_ALT;
  document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
    btn.setAttribute('aria-pressed', isVellum ? 'true' : 'false');
    btn.setAttribute(
      'aria-label',
      isVellum ? 'Switch to Nocturne' : 'Switch to Daylight Vellum'
    );
    const labelEl = btn.querySelector('[data-theme-label]');
    if (labelEl) {
      labelEl.textContent = isVellum ? 'Vellum' : 'Nocturne';
    }
  });
};

// Apply saved theme immediately to minimize flash.
applyTheme(readStorage(THEME_STORAGE_KEY) || document.documentElement.dataset.theme || THEME_DEFAULT);

const initThemeToggle = () => {
  applyTheme(readStorage(THEME_STORAGE_KEY) || document.documentElement.dataset.theme || THEME_DEFAULT);

  document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
    if (btn.dataset.themeToggleBound === 'true') return;
    btn.dataset.themeToggleBound = 'true';
    btn.addEventListener('click', () => {
      const current = normalizeTheme(document.documentElement.dataset.theme);
      const next = current === THEME_ALT ? THEME_DEFAULT : THEME_ALT;
      applyTheme(next);
      writeStorage(THEME_STORAGE_KEY, next);
    });
  });
};

let pageTransitionListenerAttached = false;
let scrollProgressHandlersBound = false;
let quoteRotatorTimeoutId = null;
let commandPaletteBound = false;
let audioPopoverBound = false;

const NAV_TRANSITION_CLASS_PREFIX = 'is-transition-';
const NAV_TRANSITION_STORAGE_KEY = 'nav-transition-preset';

const TRANSITION_PRESETS = {
  SOFT_ZOOM_IN: 'soft-zoom-in',
  PAGE_TURN: 'page-turn',
  DISSOLVE_LIFT: 'dissolve-lift',
};

const normalizePathname = (value) => {
  if (!value) return '/';

  const rawPath = String(value).split('#')[0].split('?')[0] || '/';
  const pathWithLeadingSlash = rawPath.startsWith('/') ? rawPath : `/${rawPath}`;

  if (pathWithLeadingSlash !== '/' && pathWithLeadingSlash.endsWith('/')) {
    return pathWithLeadingSlash.slice(0, -1);
  }

  return pathWithLeadingSlash;
};

const highlightCurrentNavLink = () => {
  const navLinks = Array.from(document.querySelectorAll('.site-nav a, .bento-dock a'));
  if (!navLinks.length) return;

  navLinks.forEach((link) => {
    link.classList.remove('is-active');
    link.removeAttribute('aria-current');
  });

  const currentPath = normalizePathname(window.location.pathname);
  let bestMatch = null;

  navLinks.forEach((link) => {
    const href = link.getAttribute('href');
    if (!href) return;

    const linkPath = normalizePathname(new URL(href, window.location.origin).pathname);
    const isHomeLink = linkPath === '/';
    const isExactMatch = currentPath === linkPath;
    const isSectionMatch = !isHomeLink && currentPath.startsWith(`${linkPath}/`);

    if (!isExactMatch && !isSectionMatch) return;

    if (!bestMatch || linkPath.length > bestMatch.path.length) {
      bestMatch = { element: link, path: linkPath };
    }
  });

  if (bestMatch) {
    bestMatch.element.classList.add('is-active');
    bestMatch.element.setAttribute('aria-current', 'page');
  }
};

const resetNavigationState = () => {
  document.body.classList.remove('is-loading', 'is-leaving');
  document.body.classList.add('is-loaded');
};

const clearTransitionPresetClasses = () => {
  Object.values(TRANSITION_PRESETS).forEach((preset) => {
    document.body.classList.remove(`${NAV_TRANSITION_CLASS_PREFIX}${preset}`);
  });
};

const classifyRoute = (pathname) => {
  const normalizedPath = normalizePathname(pathname);
  if (normalizedPath === '/') return 'home';

  const routePatterns = [
    ['poetry', /^\/poetry(?:\/|$)/],
    ['prose', /^\/prose(?:\/|$)/],
    ['essays', /^\/essays(?:\/|$)/],
    ['projects', /^\/projects(?:\/|$)/],
    ['contact', /^\/contact(?:\/|$)/],
  ];

  const matchedCategory = routePatterns.find(([, pattern]) => pattern.test(normalizedPath));
  return matchedCategory ? matchedCategory[0] : 'unknown';
};

const isPieceCategory = (category) => {
  return category === 'poetry' || category === 'prose' || category === 'essays';
};

const resolveTransitionPreset = (fromPathname, toPathname) => {
  const fromCategory = classifyRoute(fromPathname);
  const toCategory = classifyRoute(toPathname);

  if (fromCategory === 'home' && isPieceCategory(toCategory)) {
    return TRANSITION_PRESETS.SOFT_ZOOM_IN;
  }

  if (isPieceCategory(fromCategory) && isPieceCategory(toCategory)) {
    return TRANSITION_PRESETS.PAGE_TURN;
  }

  if (isPieceCategory(fromCategory) && toCategory === 'home') {
    return TRANSITION_PRESETS.DISSOLVE_LIFT;
  }

  return null;
};

const applyTransitionPreset = (preset) => {
  clearTransitionPresetClasses();
  if (!preset) return;
  document.body.classList.add(`${NAV_TRANSITION_CLASS_PREFIX}${preset}`);
};

const runNavigableTransition = (href) => {
  const fallbackDurationMs = 240;

  try {
    const targetPathname = new URL(href, window.location.origin).pathname;
    const transitionPreset = resolveTransitionPreset(window.location.pathname, targetPathname);
    const transitionDurationMs = prefersReducedMotion() ? 0 : (transitionPreset ? 320 : fallbackDurationMs);

    applyTransitionPreset(transitionPreset);
    window.AudioEngine?.playPageTransition(transitionPreset);

    try {
      if (transitionPreset) {
        sessionStorage.setItem(NAV_TRANSITION_STORAGE_KEY, transitionPreset);
      } else {
        sessionStorage.removeItem(NAV_TRANSITION_STORAGE_KEY);
      }
    } catch (_storageError) {
      // No-op in restricted contexts.
    }

    if (transitionDurationMs === 0) {
      window.location.href = href;
      return;
    }

    document.body.classList.add('is-leaving');
    window.setTimeout(() => {
      window.location.href = href;
    }, transitionDurationMs);
  } catch (_error) {
    clearTransitionPresetClasses();
    window.AudioEngine?.playPageTransition(null);
    window.location.href = href;
  }
};

const hydrateTransitionPresetFromStorage = () => {
  try {
    const savedPreset = sessionStorage.getItem(NAV_TRANSITION_STORAGE_KEY);
    if (!savedPreset) return;

    const isKnownPreset = Object.values(TRANSITION_PRESETS).includes(savedPreset);
    if (isKnownPreset) {
      applyTransitionPreset(savedPreset);
    }

    sessionStorage.removeItem(NAV_TRANSITION_STORAGE_KEY);
  } catch (_error) {
    clearTransitionPresetClasses();
  }
};

/**
 * Hardened URL validation ensuring a link is safe and same-origin.
 * Blocks javascript:, data:, and vbscript: URLs.
 */
const isSafeInternalUrl = (url) => {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed || trimmed.startsWith('#') || trimmed.startsWith('//')) return false;

  try {
    const parsed = new URL(trimmed, window.location.origin);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
    return parsed.origin === window.location.origin;
  } catch (_error) {
    return false;
  }
};

const isNavigableDocumentLink = (link, href) => {
  if (!isSafeInternalUrl(href)) return false;

  if (link.target === '_blank' || link.hasAttribute('download') || link.getAttribute('rel')?.includes('external')) {
    return false;
  }

  const linkUrl = new URL(href, window.location.origin);
  const currentUrl = new URL(window.location.href);

  const isSameDocumentHashNavigation =
    Boolean(linkUrl.hash) &&
    linkUrl.pathname === currentUrl.pathname &&
    linkUrl.search === currentUrl.search;

  if (isSameDocumentHashNavigation) return false;

  const path = linkUrl.pathname;
  const extensionMatch = path.match(/\.([a-z0-9]+)$/i);
  if (!extensionMatch) return true;

  return extensionMatch[1].toLowerCase() === 'html';
};

const handlePageTransitionClick = (event) => {
  if (document.body.classList.contains('is-leaving')) return;
  if (event.defaultPrevented) return;
  if (event.button !== 0) return;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

  const link = event.target.closest('a');
  if (!link) return;

  const href = link.getAttribute('href');
  if (!href) return;

  const lowered = href.trim().toLowerCase();
  if (lowered.startsWith('javascript:') || lowered.startsWith('data:') || lowered.startsWith('vbscript:')) {
    event.preventDefault();
    return;
  }

  if (!isNavigableDocumentLink(link, href)) return;

  event.preventDefault();
  runNavigableTransition(href);
};

const handlePageTransitions = () => {
  if (prefersReducedMotion()) {
    resetNavigationState();
  } else {
    window.requestAnimationFrame(resetNavigationState);
  }

  if (!pageTransitionListenerAttached) {
    document.addEventListener('click', handlePageTransitionClick);
    pageTransitionListenerAttached = true;
  }
};

// ─── Scroll & Reading Progress Bar ───────────────────────────────────────────

const initScrollProgress = () => {
  const readingProgress = document.querySelector('[data-reading-progress]');
  const legacyBar = document.querySelector('[data-scroll-progress]');
  const legacyFill = document.querySelector('[data-scroll-progress-fill]');

  if (!readingProgress && (!legacyBar || !legacyFill)) return;

  const updateProgress = () => {
    const readingBody = document.querySelector('.reading-body');
    let progress = 0;

    if (readingBody && readingProgress) {
      const rect = readingBody.getBoundingClientRect();
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      const bodyTop = rect.top + scrollTop;
      const bodyHeight = readingBody.offsetHeight;
      const viewportHeight = window.innerHeight || document.documentElement.clientHeight;
      const maxDistance = Math.max(bodyHeight - viewportHeight * 0.65, 1);
      progress = Math.min(Math.max((scrollTop - bodyTop + viewportHeight * 0.25) / maxDistance, 0), 1);
      readingProgress.style.transform = `scaleX(${progress})`;
    }

    if (legacyBar && legacyFill) {
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      const maxScrollableDistance = document.documentElement.scrollHeight - document.documentElement.clientHeight;

      if (maxScrollableDistance <= 120) {
        legacyBar.hidden = true;
        legacyFill.style.transform = 'scaleX(0)';
      } else {
        legacyBar.hidden = false;
        const docProgress = Math.min(Math.max(scrollTop / maxScrollableDistance, 0), 1);
        legacyFill.style.transform = `scaleX(${docProgress})`;
        if (readingProgress && !readingBody) {
          readingProgress.style.transform = `scaleX(${docProgress})`;
        }
      }
    } else if (readingProgress && !readingBody) {
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      const maxScrollableDistance = Math.max(
        document.documentElement.scrollHeight - document.documentElement.clientHeight,
        1
      );
      const docProgress = Math.min(Math.max(scrollTop / maxScrollableDistance, 0), 1);
      readingProgress.style.transform = `scaleX(${docProgress})`;
    }
  };

  updateProgress();

  if (!scrollProgressHandlersBound) {
    let ticking = false;
    const onScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          updateProgress();
          ticking = false;
        });
        ticking = true;
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    scrollProgressHandlersBound = true;
  }
};

// ─── Random Read Dataset & Triggers ──────────────────────────────────────────

let randomReadDataCache = null;
let randomReadDataPromise = null;

const isValidContentUrl = (value) => {
  if (!isSafeInternalUrl(value)) return false;

  try {
    const parsed = new URL(value, window.location.origin);
    const extensionMatch = parsed.pathname.match(/\.([a-z0-9]+)$/i);
    if (!extensionMatch) return true;
    return extensionMatch[1].toLowerCase() === 'html';
  } catch (_error) {
    return false;
  }
};

const prepareRandomReadData = (items) => items
  .filter((item) => item && typeof item === 'object')
  .map((item) => ({
    title: String(item.title || '').trim(),
    category: String(item.category || '').trim(),
    eyebrow: String(item.eyebrow || '').trim(),
    excerpt: String(item.excerpt || item.description || item.summary || '').trim(),
    date: String(item.date || item.publish_date || '').trim(),
    url: String(item.url || '').trim(),
  }));

const loadRandomReadData = async () => {
  if (randomReadDataCache) return randomReadDataCache;
  if (randomReadDataPromise) return randomReadDataPromise;

  randomReadDataPromise = fetch('/random-read.json')
    .then((response) => {
      if (!response.ok) {
        throw new Error(`Failed to load /random-read.json (${response.status})`);
      }
      return response.json();
    })
    .then((data) => {
      const records = Array.isArray(data)
        ? data
        : Array.isArray(data?.items)
          ? data.items
          : Array.isArray(data?.reads)
            ? data.reads
            : [];
      randomReadDataCache = prepareRandomReadData(records);
      return randomReadDataCache;
    })
    .finally(() => {
      randomReadDataPromise = null;
    });

  return randomReadDataPromise;
};

const resolveRandomReadUrl = (value) => {
  const raw = String(value || '').trim();
  if (!isValidContentUrl(raw)) return null;

  try {
    const parsed = new URL(raw, window.location.origin);
    if (parsed.origin !== window.location.origin) return null;
    const normalized = `${parsed.pathname}${parsed.search}${parsed.hash}`;
    return normalized || null;
  } catch (_error) {
    return null;
  }
};

const getReadableRandomItems = async () => {
  const allowedCategories = new Set(['poetry', 'prose', 'essay', 'essays']);
  const allowedPathKeywords = ['/poetry/', '/prose/', '/essay/', '/essays/'];
  const disallowedIndexPaths = new Set(['/poetry/', '/prose/', '/essay/', '/essays/', '/poetry', '/prose', '/essay', '/essays']);

  const isAllowedReadCategory = (item) => {
    const category = String(item.category || '').trim().toLowerCase();
    if (allowedCategories.has(category)) return true;

    const path = String(item.url || '').toLowerCase();
    return allowedPathKeywords.some((keyword) => path.includes(keyword));
  };

  const isSinglePiece = (item) => {
    const path = String(item.url || '').trim().toLowerCase();
    return Boolean(path) && !disallowedIndexPaths.has(path);
  };

  const items = await loadRandomReadData();
  return items.filter(
    (item) => isValidContentUrl(item.url) && isAllowedReadCategory(item) && isSinglePiece(item)
  );
};

const fetchRandomReadItem = async ({ excludeUrl = '' } = {}) => {
  try {
    const readableItems = await getReadableRandomItems();
    if (!readableItems.length) return null;

    const pool = readableItems.length > 1 && excludeUrl
      ? readableItems.filter((item) => resolveRandomReadUrl(item.url) !== excludeUrl)
      : readableItems;
    const candidates = pool.length ? pool : readableItems;

    const pickedItem = candidates[Math.floor(Math.random() * candidates.length)];
    const resolvedUrl = resolveRandomReadUrl(pickedItem.url);
    if (!resolvedUrl) return null;

    return {
      ...pickedItem,
      url: resolvedUrl,
    };
  } catch (error) {
    console.error('Random read error:', error);
    return null;
  }
};

const formatRouletteDate = (rawDate) => {
  const trimmed = String(rawDate || '').trim();
  if (!trimmed || trimmed.toLowerCase() === 'null') return '';
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return '';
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

const initArchiveRoulette = () => {
  const triggers = Array.from(document.querySelectorAll('[data-roulette-trigger]'));
  if (!triggers.length) return;

  triggers.forEach((trigger) => {
    if (trigger.dataset.rouletteBound === 'true') return;
    trigger.dataset.rouletteBound = 'true';

    const stage = trigger.closest('.roulette-stage') || document;
    const card = stage.querySelector('[data-roulette-card]');
    const metaEl = stage.querySelector('[data-roulette-meta]');
    const titleEl = stage.querySelector('[data-roulette-title]');
    const excerptEl = stage.querySelector('[data-roulette-excerpt]');
    const linkEl = stage.querySelector('[data-roulette-link]');
    const statusEl = stage.querySelector('[data-roulette-status]');

    let lastUrl = '';
    let isRolling = false;

    const setTriggerLabel = (label) => {
      const innerSpan = trigger.querySelector('span');
      if (innerSpan) {
        innerSpan.textContent = label;
      } else {
        trigger.textContent = label;
      }
    };

    trigger.addEventListener('click', async (event) => {
      event.preventDefault();
      if (isRolling) return;
      isRolling = true;

      if ('disabled' in trigger) trigger.disabled = true;
      if (statusEl) statusEl.textContent = 'Picking a piece…';

      const item = await fetchRandomReadItem({ excludeUrl: lastUrl });

      if (!item?.url) {
        if (statusEl) statusEl.textContent = 'Could not load a piece right now.';
        if ('disabled' in trigger) trigger.disabled = false;
        isRolling = false;
        return;
      }

      lastUrl = item.url;

      if (metaEl) {
        const parts = [];
        if (item.category || item.eyebrow) parts.push(item.category || item.eyebrow);
        const formattedDate = formatRouletteDate(item.date);
        if (formattedDate) parts.push(formattedDate);
        metaEl.textContent = parts.join(' · ');
      }

      if (titleEl) {
        titleEl.textContent = item.title || 'Untitled piece';
      }

      if (excerptEl) {
        excerptEl.textContent = item.excerpt || '';
        excerptEl.hidden = !item.excerpt;
      }

      if (linkEl) {
        linkEl.setAttribute('href', item.url);
      }

      if (card) {
        card.hidden = false;
        card.classList.remove('is-revealed');
        window.requestAnimationFrame(() => {
          card.classList.add('is-revealed');
        });
      }

      setTriggerLabel(trigger.dataset.againLabel || 'Roll again');
      if (statusEl) statusEl.textContent = `Picked ${item.title || 'a piece'}.`;
      if ('disabled' in trigger) trigger.disabled = false;
      isRolling = false;
    });
  });
};

const bindRandomReadTrigger = ({ trigger, statusElement, disableWhileLoading = false, idleStatus = '' }) => {
  if (!trigger) return;

  let isFetching = false;

  trigger.addEventListener('click', async (event) => {
    event.preventDefault();
    if (trigger.getAttribute('aria-disabled') === 'true') return;
    if (isFetching) return;

    isFetching = true;

    if (disableWhileLoading && 'disabled' in trigger) {
      trigger.disabled = true;
    }

    if (statusElement) {
      statusElement.textContent = 'Picking a piece…';
    }

    const item = await fetchRandomReadItem();

    if (item?.url) {
      if (statusElement) {
        statusElement.textContent = `Opening ${item.title || 'piece'}…`;
      }
      runNavigableTransition(item.url);
      return;
    }

    if (statusElement) {
      statusElement.textContent = 'No pieces found.';
      window.setTimeout(() => {
        statusElement.textContent = idleStatus;
      }, 3000);
    }

    if (disableWhileLoading && 'disabled' in trigger) {
      trigger.disabled = false;
    }

    isFetching = false;
  });
};

const resolveRandomReadStatus = (trigger) => {
  const describedBy = trigger.getAttribute('aria-describedby');
  if (describedBy) {
    const statusById = document.getElementById(describedBy);
    if (statusById) return statusById;
  }

  const globalStatus = document.getElementById('random-read-status-global');
  if (globalStatus) return globalStatus;

  const localScope = trigger.closest('.site-header, .home-random, .bento-tile, .error-stage, .piece-footer, main');
  const localStatus = localScope?.querySelector('[data-random-read-status]');
  if (localStatus) return localStatus;

  return document.querySelector('[data-random-read-status]') || null;
};

const initRandomReadButton = () => {
  const buttons = Array.from(document.querySelectorAll('[data-random-read]'));
  if (!buttons.length) return;

  buttons.forEach((button) => {
    if (button.dataset.randomReadBound === 'true') return;
    const status = resolveRandomReadStatus(button);

    button.dataset.randomReadBound = 'true';
    bindRandomReadTrigger({
      trigger: button,
      statusElement: status,
      disableWhileLoading: button.tagName === 'BUTTON',
      idleStatus: status?.textContent || '',
    });
  });
};

const initRandomReadCard = () => {
  const card = document.querySelector('[data-random-read-card]');
  if (!card) return;

  const eyebrow = card.querySelector('[data-random-read-eyebrow]');
  const title = card.querySelector('[data-random-read-title]');
  const message = card.querySelector('[data-random-read-message]');
  const link = card.querySelector('[data-random-read-link]');
  const refresh = card.querySelector('[data-random-read-refresh]');

  if (!eyebrow || !title || !message || !link || !refresh) return;

  const setCardState = ({
    eyebrowText = 'Random Read',
    titleText = 'Unable to load a random read right now.',
    messageText = 'Please try again in a moment.',
    href = '#',
    linkLabel = 'Open random piece',
    disabled = false,
  } = {}) => {
    eyebrow.textContent = eyebrowText;
    title.textContent = titleText;
    message.textContent = messageText;
    link.textContent = linkLabel;

    if (disabled) {
      link.removeAttribute('href');
      link.setAttribute('aria-disabled', 'true');
      link.classList.add('is-disabled');
    } else {
      link.setAttribute('href', href);
      link.removeAttribute('aria-disabled');
      link.classList.remove('is-disabled');
    }
  };

  const renderRandomItem = async () => {
    setCardState({
      eyebrowText: 'Random Read',
      titleText: 'Picking a random piece…',
      messageText: 'One sec while I grab poetry/prose/essay content.',
      disabled: true,
    });

    const item = await fetchRandomReadItem();

    if (!item) {
      setCardState({
        titleText: 'No poetry, prose, or essay items were found.',
        messageText: 'Try again after updating site content.',
        disabled: true,
      });
      return;
    }

    setCardState({
      eyebrowText: item.eyebrow || item.category || 'Random Read',
      titleText: item.title || 'Untitled piece',
      messageText: 'A random pick from the archive.',
      href: item.url,
      linkLabel: 'Read this piece →',
    });
  };

  if (refresh.dataset.randomRefreshBound !== 'true') {
    refresh.dataset.randomRefreshBound = 'true';
    refresh.addEventListener('click', renderRandomItem);
  }
  renderRandomItem();
};

// ─── Shared Search Engine Access (for Command Palette) ───────────────────────

let searchModulesPromise = null;

const getSharedSearchEngine = async () => {
  if (window.AnshumanSearch) {
    return window.AnshumanSearch;
  }

  if (!searchModulesPromise) {
    searchModulesPromise = Promise.all([
      import('/assets/search-data-loader.js'),
      import('/assets/search-ranker.js'),
      import('/assets/search-renderer.js'),
    ]).then(([loaderMod, rankerMod, rendererMod]) => {
      const loader = loaderMod.createSearchDataLoader({ indexUrl: '/search-index.json' });
      const api = {
        load: () => loader.load(),
        query: async (rawQuery, { limit = 10 } = {}) => {
          const trimmed = String(rawQuery || '').trim();
          if (trimmed.length < 2) return [];
          const records = await loader.load();
          return rankerMod.rankSearchResults(records, trimmed).slice(0, limit);
        },
        render: rendererMod.renderSearchState,
        formatDate: rendererMod.formatSearchDate,
        escapeHtml: rendererMod.escapeHtml,
      };
      window.AnshumanSearch = api;
      return api;
    });
  }

  return searchModulesPromise;
};

// ─── Command Palette (⌘K / Ctrl+K / /) ──────────────────────────────────────

const initCommandPalette = () => {
  const backdrop = document.querySelector('[data-palette-backdrop]');
  if (!backdrop) return;

  const dialog = backdrop.querySelector('[data-palette]') || backdrop.querySelector('[role="dialog"]') || backdrop;
  const input = backdrop.querySelector('[data-palette-input]');
  const resultsEl = backdrop.querySelector('[data-palette-results]');
  const statusEl = backdrop.querySelector('[data-palette-status]');
  const defaultResultsHTML = resultsEl ? resultsEl.innerHTML : '';

  let lastFocusedEl = null;
  let searchDebounceId = null;

  const getFocusableElements = () => Array.from(
    dialog.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])')
  ).filter((el) => !el.hidden && el.offsetParent !== null);

  const getNavigableItems = () => {
    if (!resultsEl) return [];
    return Array.from(resultsEl.querySelectorAll('a[href], button:not([disabled])'))
      .filter((el) => !el.hidden && el.offsetParent !== null);
  };

  const isPaletteOpen = () => !backdrop.hidden && backdrop.classList.contains('is-open');

  const openPalette = (triggerEl = null) => {
    if (isPaletteOpen()) return;
    lastFocusedEl = triggerEl || document.activeElement;
    backdrop.hidden = false;
    backdrop.classList.add('is-open');
    document.body.classList.add('is-palette-open');

    if (input) {
      input.value = '';
      window.requestAnimationFrame(() => input.focus());
    }

    if (resultsEl) {
      resultsEl.innerHTML = defaultResultsHTML;
    }
    if (statusEl) {
      statusEl.textContent = '';
    }

    // Warm the shared search index cache lazily.
    getSharedSearchEngine().then((engine) => engine.load()).catch(() => {});
  };

  const closePalette = ({ restoreFocus = true } = {}) => {
    if (!isPaletteOpen()) return;
    backdrop.classList.remove('is-open');
    backdrop.hidden = true;
    document.body.classList.remove('is-palette-open');

    if (searchDebounceId) {
      window.clearTimeout(searchDebounceId);
      searchDebounceId = null;
    }

    if (restoreFocus && lastFocusedEl && typeof lastFocusedEl.focus === 'function') {
      lastFocusedEl.focus();
      lastFocusedEl = null;
    }
  };

  const renderPaletteResults = (items, query) => {
    if (!resultsEl) return;

    if (!query || query.length < 2) {
      resultsEl.innerHTML = defaultResultsHTML;
      if (statusEl) statusEl.textContent = '';
      return;
    }

    resultsEl.innerHTML = '';

    if (!items.length) {
      const empty = document.createElement('li');
      empty.className = 'palette-empty';
      empty.textContent = `No matches for "${query}".`;
      resultsEl.appendChild(empty);
      if (statusEl) statusEl.textContent = 'No matches found.';
      return;
    }

    const fragment = document.createDocumentFragment();
    items.forEach((item) => {
      const li = document.createElement('li');
      li.className = 'palette-result-item';

      const link = document.createElement('a');
      link.className = 'palette-result-link';
      link.href = isSafeInternalUrl(item.url) ? item.url : '#';

      const titleSpan = document.createElement('span');
      titleSpan.className = 'palette-result-title';
      titleSpan.textContent = item.title || 'Untitled';

      const metaSpan = document.createElement('span');
      metaSpan.className = 'palette-result-meta';
      metaSpan.textContent = item.category || 'Entry';

      link.append(titleSpan, metaSpan);
      li.appendChild(link);
      fragment.appendChild(li);
    });

    resultsEl.appendChild(fragment);
    if (statusEl) {
      statusEl.textContent = `${items.length} result${items.length === 1 ? '' : 's'} found.`;
    }
  };

  // Bind open/close buttons
  document.querySelectorAll('[data-open-palette]').forEach((btn) => {
    if (btn.dataset.paletteOpenBound === 'true') return;
    btn.dataset.paletteOpenBound = 'true';
    btn.addEventListener('click', (event) => {
      event.preventDefault();
      openPalette(btn);
    });
  });

  backdrop.querySelectorAll('[data-close-palette]').forEach((btn) => {
    if (btn.dataset.paletteCloseBound === 'true') return;
    btn.dataset.paletteCloseBound = 'true';
    btn.addEventListener('click', (event) => {
      event.preventDefault();
      closePalette();
    });
  });

  if (commandPaletteBound) return;
  commandPaletteBound = true;

  backdrop.addEventListener('click', (event) => {
    if (event.target === backdrop) {
      closePalette();
    }
  });

  if (input) {
    input.addEventListener('input', () => {
      const query = input.value.trim();
      if (searchDebounceId) window.clearTimeout(searchDebounceId);

      if (query.length < 2) {
        renderPaletteResults([], query);
        return;
      }

      searchDebounceId = window.setTimeout(async () => {
        try {
          const engine = await getSharedSearchEngine();
          const results = await engine.query(query, { limit: 10 });
          if (input.value.trim() === query) {
            renderPaletteResults(results, query);
          }
        } catch (_error) {
          if (statusEl) statusEl.textContent = 'Search is temporarily unavailable.';
        }
      }, 100);
    });
  }

  document.addEventListener('keydown', (event) => {
    const key = event.key;
    const isMetaK = (event.metaKey || event.ctrlKey) && key.toLowerCase() === 'k';

    if (isMetaK) {
      event.preventDefault();
      if (isPaletteOpen()) closePalette();
      else openPalette(document.activeElement);
      return;
    }

    if (key === '/' && !isPaletteOpen() && !event.metaKey && !event.ctrlKey && !event.altKey) {
      const target = event.target;
      const isEditable = target && (
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' ||
        target.isContentEditable
      );
      if (!isEditable) {
        event.preventDefault();
        openPalette(target);
      }
      return;
    }

    if (!isPaletteOpen()) return;

    if (key === 'Escape') {
      event.preventDefault();
      closePalette();
      return;
    }

    // Focus trap inside modal
    if (key === 'Tab') {
      const focusable = getFocusableElements();
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
      return;
    }

    // Arrow-key navigation across palette items
    if (key === 'ArrowDown' || key === 'ArrowUp') {
      const items = getNavigableItems();
      if (!items.length) return;

      const currentIndex = items.indexOf(document.activeElement);
      event.preventDefault();

      if (key === 'ArrowDown') {
        const nextIndex = currentIndex === -1 ? 0 : (currentIndex + 1) % items.length;
        items[nextIndex].focus();
      } else if (currentIndex <= 0) {
        if (input && document.activeElement !== input) {
          input.focus();
        } else {
          items[items.length - 1].focus();
        }
      } else {
        items[currentIndex - 1].focus();
      }
    }
  });
};

// ─── Creative Two-Tier Toggle (Video Portfolio ↔ Writing) ───────────────────

const initCreativeTierToggle = () => {
  const buttons = Array.from(document.querySelectorAll('[data-creative-tier]'));
  if (!buttons.length) return;

  const panels = Array.from(document.querySelectorAll('[data-tier-panel]'));
  const writingFilters = Array.from(document.querySelectorAll('[data-writing-filters]'));
  const validTiers = new Set(['video', 'writing']);

  const readInitialTier = () => {
    try {
      const params = new URLSearchParams(window.location.search);
      const tab = String(params.get('tab') || '').trim().toLowerCase();
      if (validTiers.has(tab)) return tab;
    } catch (_error) {
      // Ignore URL parsing errors.
    }
    const activeBtn = buttons.find((btn) => btn.getAttribute('aria-pressed') === 'true' || btn.classList.contains('is-active'));
    const btnTier = String(activeBtn?.dataset.creativeTier || '').trim().toLowerCase();
    return validTiers.has(btnTier) ? btnTier : 'video';
  };

  const writeTierToUrl = (tier) => {
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('tab', tier);
      window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
    } catch (_error) {
      // Ignore history API errors in restricted contexts.
    }
  };

  const setActiveTier = (rawTier, { syncUrl = false } = {}) => {
    const tier = validTiers.has(rawTier) ? rawTier : 'video';

    buttons.forEach((btn) => {
      const btnTier = String(btn.dataset.creativeTier || '').trim().toLowerCase();
      const isActive = btnTier === tier;
      btn.classList.toggle('is-active', isActive);
      btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    });

    panels.forEach((panel) => {
      const panelTier = String(panel.dataset.tierPanel || '').trim().toLowerCase();
      panel.hidden = panelTier !== tier;
    });

    writingFilters.forEach((el) => {
      el.hidden = tier !== 'writing';
    });

    if (syncUrl) {
      writeTierToUrl(tier);
    }
  };

  buttons.forEach((btn, index) => {
    if (btn.dataset.creativeTierBound === 'true') return;
    btn.dataset.creativeTierBound = 'true';

    btn.addEventListener('click', () => {
      setActiveTier(btn.dataset.creativeTier, { syncUrl: true });
    });

    btn.addEventListener('keydown', (event) => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      const nextIndex = event.key === 'ArrowRight'
        ? (index + 1) % buttons.length
        : (index - 1 + buttons.length) % buttons.length;
      const nextBtn = buttons[nextIndex];
      setActiveTier(nextBtn.dataset.creativeTier, { syncUrl: true });
      nextBtn.focus();
    });
  });

  setActiveTier(readInitialTier(), { syncUrl: false });
};

// ─── Listing Category Filter Pills ───────────────────────────────────────────

const initCategoryFilters = () => {
  const groups = Array.from(document.querySelectorAll('[data-filter-group]'));
  if (!groups.length) return;

  groups.forEach((group) => {
    // Skip search page filter groups; search.js handles live search filtering.
    if (group.hasAttribute('data-search-filters')) return;
    if (group.dataset.filterGroupBound === 'true') return;
    group.dataset.filterGroupBound = 'true';

    const buttons = Array.from(group.querySelectorAll('[data-filter]'));
    if (!buttons.length) return;

    const scope = group.closest('[data-filter-scope], main, .site-main') || document;
    const items = Array.from(scope.querySelectorAll('[data-filter-item]'));
    if (!items.length) return;

    const countEl = scope.querySelector('[data-filter-count]') || document.querySelector('[data-filter-count]');

    const applyFilter = (rawFilter) => {
      const filter = String(rawFilter || 'all').trim().toLowerCase();
      let visibleCount = 0;

      buttons.forEach((btn) => {
        const btnFilter = String(btn.dataset.filter || 'all').trim().toLowerCase();
        const isActive = btnFilter === filter;
        btn.classList.toggle('is-active', isActive);
        btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
      });

      items.forEach((item) => {
        const category = String(item.dataset.category || item.dataset.filterCategory || '').trim().toLowerCase();
        const matches = filter === 'all' || category === filter;
        item.hidden = !matches;
        if (matches) visibleCount += 1;
      });

      if (countEl) {
        const existingText = countEl.dataset.filterCountUnit || countEl.textContent.trim();
        const unitMatch = existingText.match(/^\s*\d+\s+(.+)$/);
        if (unitMatch) {
          if (!countEl.dataset.filterCountUnit) {
            countEl.dataset.filterCountUnit = unitMatch[1].trim();
          }
          const rawUnit = countEl.dataset.filterCountUnit;
          const singularUnit = rawUnit.endsWith('s') ? rawUnit.slice(0, -1) : rawUnit;
          const pluralUnit = rawUnit.endsWith('s') ? rawUnit : `${rawUnit}s`;
          const unit = visibleCount === 1 ? singularUnit : pluralUnit;
          countEl.textContent = `${visibleCount} ${unit}`;
        } else {
          countEl.textContent = String(visibleCount);
        }
      }
    };

    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        applyFilter(btn.dataset.filter || 'all');
      });
    });

    const initialActive = buttons.find((btn) => btn.classList.contains('is-active'));
    applyFilter(initialActive?.dataset.filter || 'all');
  });
};

// ─── Copy Link Button ────────────────────────────────────────────────────────

const copyTextToClipboard = async (text) => {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    await navigator.clipboard.writeText(text);
    return;
  }

  const temp = document.createElement('textarea');
  temp.value = text;
  temp.setAttribute('readonly', '');
  temp.style.position = 'fixed';
  temp.style.opacity = '0';
  document.body.appendChild(temp);
  temp.select();
  document.execCommand('copy');
  document.body.removeChild(temp);
};

const initCopyLinkButtons = () => {
  document.querySelectorAll('[data-copy-link]').forEach((btn) => {
    if (btn.dataset.copyLinkBound === 'true') return;
    btn.dataset.copyLinkBound = 'true';

    const labelEl = btn.querySelector('span');
    const targetEl = labelEl || btn;
    const originalText = targetEl.textContent;
    let resetTimer = null;

    btn.addEventListener('click', async () => {
      try {
        await copyTextToClipboard(window.location.href);
        targetEl.textContent = 'Copied link';
        btn.classList.add('is-copied');

        if (resetTimer) window.clearTimeout(resetTimer);
        resetTimer = window.setTimeout(() => {
          targetEl.textContent = originalText;
          btn.classList.remove('is-copied');
          resetTimer = null;
        }, 2000);
      } catch (_error) {
        targetEl.textContent = 'Copy failed';
        if (resetTimer) window.clearTimeout(resetTimer);
        resetTimer = window.setTimeout(() => {
          targetEl.textContent = originalText;
          resetTimer = null;
        }, 2000);
      }
    });
  });
};

// ─── Audio Popover Toggle ────────────────────────────────────────────────────

const initAudioPopover = () => {
  const toggle = document.querySelector('[data-audio-toggle]');
  const panel = document.querySelector('[data-audio-panel]');
  if (!toggle || !panel) return;

  const isOpen = () => !panel.hidden && panel.classList.contains('is-open');

  const setOpen = (open, { restoreFocus = false } = {}) => {
    panel.hidden = !open;
    panel.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (!open && restoreFocus) {
      toggle.focus();
    }
  };

  setOpen(false);

  if (toggle.dataset.audioToggleBound !== 'true') {
    toggle.dataset.audioToggleBound = 'true';
    toggle.addEventListener('click', (event) => {
      event.stopPropagation();
      setOpen(!isOpen());
    });
  }

  panel.querySelectorAll('[data-audio-close]').forEach((closeBtn) => {
    if (closeBtn.dataset.audioCloseBound === 'true') return;
    closeBtn.dataset.audioCloseBound = 'true';
    closeBtn.addEventListener('click', (event) => {
      event.stopPropagation();
      setOpen(false, { restoreFocus: true });
    });
  });

  if (audioPopoverBound) return;
  audioPopoverBound = true;

  document.addEventListener('click', (event) => {
    if (!isOpen()) return;
    if (panel.contains(event.target) || toggle.contains(event.target)) return;
    setOpen(false);
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && isOpen()) {
      event.preventDefault();
      setOpen(false, { restoreFocus: true });
    }
  });
};

// ─── Quote Rotator ───────────────────────────────────────────────────────────

const initQuoteRotator = () => {
  const rotator = document.querySelector('[data-quote-rotator]');
  if (!rotator) return;

  const quoteElements = Array.from(rotator.querySelectorAll('[data-quote-item]'));
  if (!quoteElements.length) return;

  const clearTimer = () => {
    if (quoteRotatorTimeoutId) {
      window.clearTimeout(quoteRotatorTimeoutId);
      quoteRotatorTimeoutId = null;
    }
  };

  clearTimer();

  let currentIndex = Math.max(
    quoteElements.findIndex((el) => el.classList.contains('is-active')),
    0
  );
  let isPaused = false;

  const counterEl = rotator.querySelector('[data-quote-counter]');

  const showQuote = (nextIndex) => {
    currentIndex = (nextIndex + quoteElements.length) % quoteElements.length;
    quoteElements.forEach((el, index) => {
      const isCurrent = index === currentIndex;
      el.hidden = !isCurrent;
      el.classList.toggle('is-active', isCurrent);
      el.classList.remove('is-fading-out');
    });
    if (counterEl) {
      counterEl.textContent = `${currentIndex + 1} / ${quoteElements.length}`;
    }
  };

  const scheduleNext = () => {
    clearTimer();
    if (isPaused || prefersReducedMotion() || quoteElements.length < 2) return;

    quoteRotatorTimeoutId = window.setTimeout(() => {
      const currentElement = quoteElements[currentIndex];
      currentElement.classList.remove('is-active');
      currentElement.classList.add('is-fading-out');

      quoteRotatorTimeoutId = window.setTimeout(() => {
        currentElement.classList.remove('is-fading-out');
        showQuote(currentIndex + 1);
        scheduleNext();
      }, 900);
    }, 5200);
  };

  showQuote(currentIndex);

  if (rotator.dataset.quoteRotatorBound !== 'true') {
    rotator.dataset.quoteRotatorBound = 'true';

    rotator.addEventListener('mouseenter', () => {
      isPaused = true;
      clearTimer();
    });
    rotator.addEventListener('mouseleave', () => {
      isPaused = false;
      scheduleNext();
    });
    rotator.addEventListener('focusin', () => {
      isPaused = true;
      clearTimer();
    });
    rotator.addEventListener('focusout', () => {
      isPaused = false;
      scheduleNext();
    });

    const prevBtn = rotator.querySelector('[data-quote-prev]');
    const nextBtn = rotator.querySelector('[data-quote-next]');

    prevBtn?.addEventListener('click', () => {
      showQuote(currentIndex - 1);
      scheduleNext();
    });

    nextBtn?.addEventListener('click', () => {
      showQuote(currentIndex + 1);
      scheduleNext();
    });
  }

  if (!prefersReducedMotion()) {
    scheduleNext();
  }
};

// ─── Reading Room Reveal ─────────────────────────────────────────────────────

const initReadingRoom = () => {
  const readingRoom = document.querySelector('[data-reading-room]');
  const header = document.querySelector('[data-reading-room-header]');
  if (!readingRoom) return;
  if (readingRoom.dataset.readingRoomInitialized === 'true') return;
  readingRoom.dataset.readingRoomInitialized = 'true';

  const blocks = Array.from(readingRoom.querySelectorAll('p, ul, ol, blockquote, h2, h3, h4'));
  blocks.forEach((block) => {
    block.classList.add('reading-room-block');
  });

  const updateHeaderState = () => {
    if (!header) return;
    const scrollY = window.scrollY || document.documentElement.scrollTop;
    if (scrollY > 120) {
      document.body.classList.add('is-reading-room-scrolled');
    } else if (scrollY < 60) {
      document.body.classList.remove('is-reading-room-scrolled');
    }
  };

  updateHeaderState();
  window.addEventListener('scroll', updateHeaderState, { passive: true });

  if (prefersReducedMotion() || !('IntersectionObserver' in window)) {
    blocks.forEach((block) => block.classList.add('is-visible'));
    return;
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      observer.unobserve(entry.target);
    });
  }, {
    root: null,
    rootMargin: '0px 0px -20% 0px',
    threshold: 0.12,
  });

  blocks.forEach((block) => observer.observe(block));
};

// ─── Silk Scroll Reveals ─────────────────────────────────────────────────────

const initScrollReveals = () => {
  const targets = Array.from(document.querySelectorAll('.reveal-on-scroll'));
  if (!targets.length) return;

  if (prefersReducedMotion() || !('IntersectionObserver' in window)) {
    targets.forEach((el) => el.classList.add('is-visible'));
    return;
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      observer.unobserve(entry.target);
    });
  }, {
    root: null,
    rootMargin: '0px 0px -40px 0px',
    threshold: 0.12,
  });

  targets.forEach((el) => {
    if (el.dataset.revealObserved === 'true') return;
    el.dataset.revealObserved = 'true';
    observer.observe(el);
  });
};

// ─── Page Lifecycle ──────────────────────────────────────────────────────────

const initPage = () => {
  setTimeAmbience();
  initThemeToggle();
  hydrateTransitionPresetFromStorage();
  resetNavigationState();
  highlightCurrentNavLink();
  handlePageTransitions();
  initScrollProgress();
  initArchiveRoulette();
  initRandomReadCard();
  initRandomReadButton();
  initCommandPalette();
  initCreativeTierToggle();
  initCategoryFilters();
  initCopyLinkButtons();
  initAudioPopover();
  initQuoteRotator();
  initReadingRoom();
  initScrollReveals();
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initPage);
} else {
  initPage();
}

window.addEventListener('pageshow', (event) => {
  if (event.persisted) {
    document.body.classList.remove('is-loaded', 'is-leaving');
    document.body.classList.add('is-loading');
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        resetNavigationState();
        initThemeToggle();
        highlightCurrentNavLink();
        initScrollProgress();
        initReadingRoom();
        initScrollReveals();
      });
    });
  } else {
    resetNavigationState();
    initThemeToggle();
    highlightCurrentNavLink();
    initScrollProgress();
    initReadingRoom();
    initScrollReveals();
  }
});

window.addEventListener('pagehide', () => {
  clearTransitionPresetClasses();
  document.body.classList.remove('is-leaving', 'is-loading');
});
