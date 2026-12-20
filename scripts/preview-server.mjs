import { promises as fs } from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import yaml from 'js-yaml';
import liquidjs from 'liquidjs';
const { Liquid } = liquidjs;
import { marked } from 'marked';

const root = process.cwd();
const siteDir = path.resolve(root, '_site');
const includesDir = path.join(root, '_includes');
const layoutsDir = path.join(root, '_layouts');

const contentExtensions = new Set(['.md', '.html']);
const ignoredDirs = new Set(['.git', '.bundle', '.jekyll-cache', '.sass-cache', 'node_modules', 'vendor', 'assets', 'scripts', 'admin', '_site', '_includes', '_layouts', '_data']);
const defaultTopLevel = ['poetry', 'prose', 'essays', 'projects', 'visuals', 'video-editing', 'privacy', 'achievements', 'creative', 'certificates', 'about', 'contact', 'resume', 'reading', 'search', 'custom', 'experience'];

const getAllowedTopLevel = async () => {
  try {
    const siteDataRaw = await fs.readFile(path.join(root, '_data', 'site.yml'), 'utf8');
    const siteData = yaml.load(siteDataRaw) || {};
    const dynamicTopLevel = (Array.isArray(siteData.dynamic_sections) ? siteData.dynamic_sections : [])
      .map((section) => String(section?.slug || section?.label || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''))
      .filter(Boolean);
    return new Set([...defaultTopLevel, ...dynamicTopLevel]);
  } catch {
    return new Set(defaultTopLevel);
  }
};

const walk = async (dir, allowedTopLevel) => {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    if (entry.name.startsWith('.') && entry.name !== '.pages.yml') continue;
    if (ignoredDirs.has(entry.name)) continue;

    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      const rel = path.relative(root, fullPath).replace(/\\/g, '/');
      const top = rel.split('/')[0];
      if (top && !allowedTopLevel.has(top)) continue;
      files.push(...(await walk(fullPath, allowedTopLevel)));
      continue;
    }

    const ext = path.extname(entry.name).toLowerCase();
    if (contentExtensions.has(ext)) files.push(fullPath);
  }

  return files;
};

const extractFrontMatter = (text) => {
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!match) return { data: {}, body: text };

  try {
    const parsed = yaml.load(match[1]);
    const data = parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
    return { data, body: text.slice(match[0].length) };
  } catch {
    return { data: {}, body: text.slice(match[0].length) };
  }
};

const toUrl = (relativePath, frontMatterData) => {
  const permalink = typeof frontMatterData.permalink === 'string' ? frontMatterData.permalink.trim() : '';
  if (permalink) {
    if (path.extname(permalink)) return permalink;
    return permalink.endsWith('/') ? permalink : `${permalink}/`;
  }

  const parsed = path.parse(relativePath);
  const ext = parsed.ext.toLowerCase();
  const dirPart = parsed.dir ? `${parsed.dir}/` : '';

  if (ext === '.html') {
    if (parsed.name === 'index') return `/${dirPart}`.replace(/\/+/g, '/');
    return `/${dirPart}${parsed.base}`.replace(/\/+/g, '/');
  }

  if (parsed.name === 'index') return `/${dirPart}`.replace(/\/+/g, '/');
  return `/${dirPart}${parsed.name}/`.replace(/\/+/g, '/');
};

const copyDir = async (src, dest) => {
  await fs.mkdir(dest, { recursive: true });
  const entries = await fs.readdir(src, { withFileTypes: true });

  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);

    if (entry.isDirectory()) {
      await copyDir(srcPath, destPath);
    } else {
      await fs.copyFile(srcPath, destPath);
    }
  }
};

const copyIfExists = async (src, dest) => {
  try {
    await fs.mkdir(path.dirname(dest), { recursive: true });
    await fs.copyFile(src, dest);
  } catch {}
};

// Parse Jekyll-style include args: name='search' size=14 item=page.foo flag=true
const parseJekyllIncludeArgs = (rawArgs) => {
  const pairs = [];
  const regex = /([a-zA-Z0-9_-]+)\s*[=:]\s*("(?:\\.|[^"])*"|'(?:\\.|[^'])*'|[^\s,]+)/g;
  let match;
  while ((match = regex.exec(rawArgs)) !== null) {
    pairs.push({ key: match[1], valueExpr: match[2] });
  }
  return pairs;
};

// Register a Jekyll-compatible {% include file.html k=v %} tag in LiquidJS
const registerJekyllIncludeTag = (liquid) => {
  const templateCache = new Map();

  const loadIncludeTemplate = async (fileName) => {
    const cleaned = fileName.replace(/^['"]|['"]$/g, '').replace(/^\/+/, '');
    if (templateCache.has(cleaned)) return templateCache.get(cleaned);
    const fullPath = path.join(includesDir, cleaned);
    const raw = await fs.readFile(fullPath, 'utf8');
    const { body } = extractFrontMatter(raw);
    const parsed = liquid.parse(body, fullPath);
    templateCache.set(cleaned, parsed);
    return parsed;
  };

  liquid.registerTag('include', {
    parse(tagToken) {
      const args = tagToken.args.trim();
      const firstMatch = args.match(/^((?:"[^"]+"|'[^']+'|[^\s,]+))([\s\S]*)$/);
      if (!firstMatch) {
        this.fileExpr = null;
        this.params = [];
        return;
      }
      this.fileExpr = firstMatch[1].replace(/,$/, '');
      const rest = firstMatch[2].replace(/^\s*,\s*/, '').trim();
      this.params = rest ? parseJekyllIncludeArgs(rest) : [];
    },
    *render(ctx, emitter) {
      if (!this.fileExpr) return;
      let fileName = this.fileExpr;
      if (!/^['"]/.test(fileName) && !/\.(html|svg|md|txt|xml|js|css)$/i.test(fileName)) {
        fileName = yield this.liquid.evalValue(fileName, ctx);
      }
      const includeParams = {};
      for (const { key, valueExpr } of this.params) {
        includeParams[key] = yield this.liquid.evalValue(valueExpr, ctx);
      }
      const tpl = yield loadIncludeTemplate(String(fileName));
      ctx.push({ include: includeParams });
      try {
        yield this.liquid.renderer.renderTemplates(tpl, ctx, emitter);
      } finally {
        ctx.pop();
      }
    },
  });
};

const renderMarkdown = (raw) => {
  const preprocessed = raw.replace(/^( {4,})(<\/?(?:[a-zA-Z1-6]+)\b|<!--)/gm, (_match, _spaces, tag) => `  ${tag}`);
  return marked.parse(preprocessed);
};

const buildSite = async () => {
  console.log('Building preview site...');
  await fs.mkdir(siteDir, { recursive: true });

  const readYml = async (filename) => {
    try {
      const raw = await fs.readFile(path.join(root, '_data', filename), 'utf8');
      return yaml.load(raw) || {};
    } catch {
      return {};
    }
  };

  // Auto-load every YAML file inside _data/ (matching real Jekyll behavior).
  const siteData = {};
  try {
    const dataDir = path.join(root, '_data');
    const dataEntries = await fs.readdir(dataDir, { withFileTypes: true });
    for (const entry of dataEntries) {
      if (!entry.isFile()) continue;
      if (!/\.(yml|yaml)$/i.test(entry.name)) continue;
      const key = path.basename(entry.name, path.extname(entry.name));
      siteData[key] = await readYml(entry.name);
    }
  } catch {}
  const siteYml = siteData.site || {};

  const site = {
    url: siteYml.brand_url || '',
    time: new Date(),
    data: siteData,
    pages: [],
    collections: [],
    static_files: [],
  };

  const allowedTopLevel = await getAllowedTopLevel();
  const allFiles = await walk(root, allowedTopLevel);

  const rootFiles = ['index.md', '404.md', 'robots.txt', 'sitemap.xml', 'sitemap-pages.xml', 'sitemap-collections.xml', 'sitemap-assets.xml'];
  for (const rf of rootFiles) {
    const fullPath = path.join(root, rf);
    try {
      await fs.access(fullPath);
      allFiles.push(fullPath);
    } catch {}
  }

  const loadedPages = [];
  for (const file of [...new Set(allFiles)]) {
    const relPath = path.relative(root, file).replace(/\\/g, '/');
    const raw = await fs.readFile(file, 'utf8');
    const { data: frontMatter, body } = extractFrontMatter(raw);

    const url = toUrl(relPath, frontMatter);
    const name = path.basename(file);
    const isMarkdown = relPath.endsWith('.md');
    loadedPages.push({
      ...frontMatter,
      url,
      path: relPath,
      name,
      rawContent: body,
      // Provide approximate content for listing excerpts/read-time calculations
      content: isMarkdown ? marked.parse(body) : body,
    });
  }

  site.pages = loadedPages;

  const liquid = new Liquid({
    root: [root, layoutsDir, includesDir],
    extname: '.html',
    dynamicPartials: false,
  });

  registerJekyllIncludeTag(liquid);

  liquid.registerFilter('relative_url', (url) => url || '');
  liquid.registerFilter('absolute_url', (url) => {
    if (!url) return '';
    const base = site.url || '';
    return `${base.endsWith('/') ? base.slice(0, -1) : base}${url.startsWith('/') ? url : `/${url}`}`;
  });
  liquid.registerFilter('markdownify', (str) => (str ? marked.parse(String(str)) : ''));
  liquid.registerFilter('strip_html', (str) => (str ? String(str).replace(/<[^>]+>/g, '') : ''));
  liquid.registerFilter('normalize_whitespace', (str) => (str ? String(str).replace(/\s+/g, ' ').trim() : ''));
  liquid.registerFilter('number_of_words', (str) => (str ? String(str).trim().split(/\s+/).filter(Boolean).length : 0));
  liquid.registerFilter('xml_escape', (str) => String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;'));
  liquid.registerFilter('date_to_xmlschema', (value) => {
    const d = value instanceof Date ? value : new Date(value || Date.now());
    return Number.isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
  });
  liquid.registerFilter('jsonify', (value) => JSON.stringify(value));

  liquid.registerFilter('where_exp', (arr, varName, expStr) => {
    if (!arr || !Array.isArray(arr)) return [];
    const evalClause = (item, clause) => {
      const trimmed = clause.trim();
      if (trimmed.includes('contains')) {
        const parts = trimmed.split(/\s+contains\s+/);
        const prop = parts[0].replace(`${varName}.`, '').trim();
        const searchVal = parts[1].replace(/^['"]|['"]$/g, '').trim();
        return String(item[prop] ?? '').includes(searchVal);
      }
      if (trimmed.includes('!=')) {
        const parts = trimmed.split(/\s+!=\s+/);
        const prop = parts[0].replace(`${varName}.`, '').trim();
        const rhsRaw = parts[1].trim();
        const matchVal = rhsRaw === 'true' ? true : rhsRaw === 'false' ? false : rhsRaw === 'nil' || rhsRaw === 'null' ? null : rhsRaw.replace(/^['"]|['"]$/g, '').trim();
        if (matchVal === null) return item[prop] !== null && item[prop] !== undefined;
        return item[prop] !== matchVal;
      }
      if (trimmed.includes('==')) {
        const parts = trimmed.split(/\s+==\s+/);
        const prop = parts[0].replace(`${varName}.`, '').trim();
        const rhsRaw = parts[1].trim();
        const matchVal = rhsRaw === 'true' ? true : rhsRaw === 'false' ? false : rhsRaw === 'nil' || rhsRaw === 'null' ? null : rhsRaw.replace(/^['"]|['"]$/g, '').trim();
        if (matchVal === null) return item[prop] === null || item[prop] === undefined;
        return item[prop] === matchVal;
      }
      const prop = trimmed.replace(`${varName}.`, '').trim();
      return Boolean(item[prop]);
    };

    return arr.filter((item) => {
      const orClauses = expStr.split(/\s+or\s+/);
      return orClauses.some((orClause) => {
        const andClauses = orClause.split(/\s+and\s+/);
        return andClauses.every((andClause) => evalClause(item, andClause));
      });
    });
  });

  // Pre-load all layouts and strip their front matter so parent layout chains work
  const layoutCache = new Map();
  const loadLayout = async (name) => {
    const key = String(name || '').trim();
    if (!key || key === 'none' || key === 'null') return null;
    if (layoutCache.has(key)) return layoutCache.get(key);
    try {
      const raw = await fs.readFile(path.join(layoutsDir, `${key}.html`), 'utf8');
      const { data, body } = extractFrontMatter(raw);
      const entry = { data, body };
      layoutCache.set(key, entry);
      return entry;
    } catch {
      return null;
    }
  };

  for (const page of loadedPages) {
    if (page.path.endsWith('.xml') || page.path.endsWith('.txt')) {
      const rendered = await liquid.parseAndRender(page.rawContent, { site, page });
      const destPath = path.join(siteDir, page.url.replace(/^\/+/, '') || page.path);
      await fs.mkdir(path.dirname(destPath), { recursive: true });
      await fs.writeFile(destPath, rendered);
      continue;
    }

    const isMarkdown = page.path.endsWith('.md');
    let parsedPageContent = '';
    try {
      parsedPageContent = await liquid.parseAndRender(page.rawContent, { site, page });
    } catch (e) {
      console.error(`Liquid rendering failed for ${page.path}:`, e);
      parsedPageContent = page.rawContent;
    }

    let renderedContent = isMarkdown ? renderMarkdown(parsedPageContent) : parsedPageContent;

    // Resolve scoped layout defaults (mirroring _config.yml defaults)
    const pieceSections = ['poetry/', 'prose/', 'essays/', 'projects/', 'visuals/', 'achievements/', 'certificates/', 'custom/'];
    const defaultLayout = pieceSections.some((prefix) => page.path.startsWith(prefix)) ? 'piece' : 'default';

    // Recursively wrap content through parent layouts (e.g., piece -> default, listing -> default)
    let currentLayoutName = page.layout === null ? null : (page.layout || defaultLayout);
    let layoutMeta = {};
    const visitedLayouts = new Set();

    while (currentLayoutName && currentLayoutName !== 'none' && !visitedLayouts.has(currentLayoutName)) {
      visitedLayouts.add(currentLayoutName);
      const layoutEntry = await loadLayout(currentLayoutName);
      if (!layoutEntry) break;
      layoutMeta = { ...layoutEntry.data, ...layoutMeta };
      renderedContent = await liquid.parseAndRender(layoutEntry.body, {
        site,
        page,
        layout: layoutMeta,
        content: renderedContent,
      });
      currentLayoutName = layoutEntry.data.layout === null ? null : (layoutEntry.data.layout || null);
    }

    const destPath = page.url.endsWith('/')
      ? path.join(siteDir, page.url, 'index.html')
      : path.join(siteDir, page.url);

    await fs.mkdir(path.dirname(destPath), { recursive: true });
    await fs.writeFile(destPath, renderedContent);
  }

  try {
    await copyDir(path.join(root, 'assets'), path.join(siteDir, 'assets'));
  } catch (e) {
    console.error('Failed to copy assets:', e);
  }

  try {
    await copyIfExists(path.join(root, 'admin', 'index.html'), path.join(siteDir, 'admin', 'index.html'));
    await copyIfExists(path.join(root, 'admin', 'config.yml'), path.join(siteDir, 'admin', 'config.yml'));
  } catch (e) {
    console.error('Failed to copy admin:', e);
  }

  const staticRootFiles = [
    'favicon-16x16.png',
    'favicon-32x32.png',
    'favicon.ico',
    'apple-touch-icon.png',
    'site.webmanifest',
    'android-chrome-192x192.png',
    'android-chrome-512x512.png',
    'search-index.json',
    'random-read.json',
    'robots.txt',
    'llms.txt',
    'BingSiteAuth.xml',
  ];

  for (const file of staticRootFiles) {
    await copyIfExists(path.join(root, file), path.join(siteDir, file));
  }

  console.log('Preview site built successfully.');
};

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.yml': 'text/yaml; charset=utf-8',
  '.yaml': 'text/yaml; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.svg': 'image/svg+xml',
  '.pdf': 'application/pdf',
};

const isWithinSiteDir = (targetPath) => {
  const resolved = path.resolve(targetPath);
  return resolved === siteDir || resolved.startsWith(`${siteDir}${path.sep}`);
};

const serveSite = (port = 4000) => {
  const server = http.createServer(async (req, res) => {
    let rawUrlPath = '/';
    try {
      rawUrlPath = decodeURIComponent((req.url || '/').split('?')[0]);
    } catch {
      res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('400 Bad Request');
      return;
    }

    const relativeRequest = rawUrlPath.replace(/^\/+/, '');
    let candidate = path.resolve(siteDir, relativeRequest);

    if (!isWithinSiteDir(candidate)) {
      res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('403 Forbidden');
      return;
    }

    let statusCode = 200;
    try {
      const stat = await fs.stat(candidate);
      if (stat.isDirectory()) {
        candidate = path.resolve(candidate, 'index.html');
        if (!isWithinSiteDir(candidate)) throw new Error('Forbidden');
      }
      await fs.access(candidate);
    } catch {
      const htmlCandidate = path.resolve(`${candidate}.html`);
      if (isWithinSiteDir(htmlCandidate)) {
        try {
          await fs.access(htmlCandidate);
          candidate = htmlCandidate;
        } catch {
          statusCode = 404;
          candidate = path.join(siteDir, '404.html');
        }
      } else {
        statusCode = 404;
        candidate = path.join(siteDir, '404.html');
      }
    }

    try {
      const data = await fs.readFile(candidate);
      const ext = path.extname(candidate).toLowerCase();
      res.writeHead(statusCode, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
      res.end(data);
    } catch {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('404 Not Found');
    }
  });

  server.listen(port, () => {
    console.log(`Localhost server running at http://localhost:${port}`);
  });
};

const main = async () => {
  await buildSite();
  if (process.argv.includes('--build-only')) return;
  const requestedPort = process.env.PORT ? parseInt(process.env.PORT, 10) : 4000;
  serveSite(requestedPort);
};

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
