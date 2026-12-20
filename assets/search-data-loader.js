import { tokenize, normalizeText } from './search-ranker.js';

class SearchDataError extends Error {
  constructor(message, { code, cause } = {}) {
    super(message);
    this.name = 'SearchDataError';
    this.code = code;
    this.cause = cause;
  }
}

const DEFAULT_INDEX_URL = '/search-index.json';
const cachedByUrl = new Map();
const pendingByUrl = new Map();

const dedupeTokens = (tokens) => [...new Set(tokens)];

const buildPrefixBuckets = (tokens) => {
  const prefixes3 = new Map();
  const prefixes4 = new Map();

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    if (token.length >= 3) {
      const key3 = token.slice(0, 3);
      const bucket3 = prefixes3.get(key3);
      if (bucket3) bucket3.push(token);
      else prefixes3.set(key3, [token]);
    }

    if (token.length >= 4) {
      const key4 = token.slice(0, 4);
      const bucket4 = prefixes4.get(key4);
      if (bucket4) bucket4.push(token);
      else prefixes4.set(key4, [token]);
    }
  }

  return { prefixes3, prefixes4 };
};

const processIndexItems = (items) => items
  .filter((item) => item && typeof item === 'object')
  .map((item) => {
    const title = String(item.title || '');
    const category = String(item.category || '');
    const tags = Array.isArray(item.tags) ? item.tags.map((t) => String(t || '').trim()).filter(Boolean) : [];
    const excerpt = String(item.excerpt || '');
    const rawDate = item.publish_date ?? item.date ?? null;
    const cleanDate = rawDate && String(rawDate).trim().toLowerCase() !== 'null' ? String(rawDate).trim() : '';

    const titleTokens = dedupeTokens(tokenize(title));
    const categoryTokens = dedupeTokens(tokenize(category));
    const tagTokens = dedupeTokens(tokenize(tags.join(' ')));
    const excerptTokens = dedupeTokens(tokenize(excerpt));

    return {
      ...item,
      title,
      category,
      categoryNormalized: normalizeText(category),
      tags,
      excerpt,
      date: cleanDate,
      publish_date: cleanDate,
      titleTokens,
      categoryTokens,
      tagTokens,
      excerptTokens,
      titleTokenSet: new Set(titleTokens),
      categoryTokenSet: new Set(categoryTokens),
      tagTokenSet: new Set(tagTokens),
      excerptTokenSet: new Set(excerptTokens),
      titlePrefixBuckets: buildPrefixBuckets(titleTokens),
      categoryPrefixBuckets: buildPrefixBuckets(categoryTokens),
      tagPrefixBuckets: buildPrefixBuckets(tagTokens),
      excerptPrefixBuckets: buildPrefixBuckets(excerptTokens),
      titleNormalized: normalizeText(title),
    };
  });

export const resolveSearchIndexUrl = (indexUrl) => {
  const candidate = (indexUrl ?? '').trim() || DEFAULT_INDEX_URL;
  try {
    return new URL(candidate, window.location.origin).toString();
  } catch (error) {
    throw new Error(`Search setup error: invalid index URL "${candidate}".`);
  }
};

export const createSearchDataLoader = ({ indexUrl } = {}) => {
  const resolvedIndexUrl = resolveSearchIndexUrl(indexUrl);

  const load = async () => {
    if (cachedByUrl.has(resolvedIndexUrl)) return cachedByUrl.get(resolvedIndexUrl);
    if (pendingByUrl.has(resolvedIndexUrl)) return pendingByUrl.get(resolvedIndexUrl);

    const pendingRequest = fetch(resolvedIndexUrl)
      .then((response) => {
        if (!response.ok) {
          throw new SearchDataError(`Unable to load search index: ${response.status}`, {
            code: 'index_fetch_failed',
          });
        }

        return response.json().catch((error) => {
          throw new SearchDataError('Unable to parse search index JSON.', {
            code: 'index_parse_failed',
            cause: error,
          });
        });
      })
      .then((items) => {
        const rawItems = Array.isArray(items) ? items : [];
        const processedItems = processIndexItems(rawItems);
        cachedByUrl.set(resolvedIndexUrl, processedItems);
        return processedItems;
      })
      .finally(() => {
        pendingByUrl.delete(resolvedIndexUrl);
      });

    pendingByUrl.set(resolvedIndexUrl, pendingRequest);

    return pendingRequest;
  };

  return { load };
};
