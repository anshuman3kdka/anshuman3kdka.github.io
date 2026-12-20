import { promises as fs } from 'node:fs';
import path from 'node:path';
import yaml from 'js-yaml';

const root = process.cwd();

const contentExtensions = new Set(['.md', '.html']);
const ignoredDirs = new Set([
  '.git',
  '.bundle',
  '.jekyll-cache',
  '.sass-cache',
  'node_modules',
  'vendor',
  '_site',
  'assets',
  'scripts',
  'admin',
]);

const defaultTopLevel = ['poetry', 'prose', 'essays', 'projects', 'visuals', 'achievements', 'creative', 'certificates', 'custom'];
const meaningfulPageFiles = new Set([
  'video-editing/index.md',
  'about/index.md',
  'contact/index.md',
  'resume/index.md',
  'reading/index.md',
  'privacy/index.md',
]);

const siteDataRaw = await fs.readFile(path.join(root, '_data', 'site.yml'), 'utf8');
const siteData = yaml.load(siteDataRaw) || {};
const dynamicTopLevel = (Array.isArray(siteData.dynamic_sections) ? siteData.dynamic_sections : [])
  .map((section) => String(section?.slug || section?.label || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''))
  .filter(Boolean);
const allowedTopLevel = new Set([...defaultTopLevel, ...dynamicTopLevel]);

const walk = async (dir) => {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    if (entry.name.startsWith('.') && entry.name !== '.pages.yml') continue;
    if (ignoredDirs.has(entry.name)) continue;

    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await walk(fullPath)));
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

const toIsoDate = (value) => {
  if (!value) return null;
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return null;
    return value.toISOString().slice(0, 10);
  }
  const raw = String(value).trim();
  if (!raw) return null;
  const ymd = raw.match(/^(\d{4}-\d{2}-\d{2})/);
  if (ymd) return ymd[1];
  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString().slice(0, 10);
};

const categoryFromPath = (relativePath) => relativePath.split('/')[0];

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

const stripMarkdown = (value) => String(value || '')
  .replace(/```[\s\S]*?```/g, ' ')
  .replace(/`([^`]+)`/g, '$1')
  .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
  .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
  .replace(/^#{1,6}\s+/gm, '')
  .replace(/^\s{0,3}>\s?/gm, '')
  .replace(/^\s{0,3}[-*+]\s+/gm, '')
  .replace(/^\s{0,3}(?:---|\*\*\*|___)\s*$/gm, ' ')
  .replace(/\s+[-–—]{1,3}\s+/g, ' ')
  .replace(/[*_~]+/g, ' ')
  .replace(/<[^>]+>/g, ' ')
  .replace(/\s+/g, ' ')
  .trim();

const extractTitle = (body, frontMatterData, fallback) => {
  if (typeof frontMatterData.title === 'string' && frontMatterData.title.trim()) return frontMatterData.title.trim();
  const headingMatch = body.match(/^#\s+(.+)$/m);
  return headingMatch ? headingMatch[1].trim() : fallback;
};

const extractTags = (frontMatterData) => {
  if (Array.isArray(frontMatterData.tags)) return frontMatterData.tags.map((tag) => String(tag).trim()).filter(Boolean);
  if (typeof frontMatterData.tags === 'string') return frontMatterData.tags.split(',').map((tag) => tag.trim()).filter(Boolean);
  return [];
};

const isDraftedOff = (frontMatterData) => String(frontMatterData.draft ?? '').trim().toLowerCase() === 'true';

const isUnpublished = (frontMatterData) => frontMatterData.published === false || String(frontMatterData.published ?? '').trim().toLowerCase() === 'false';

const isScheduledForFuture = (frontMatterData) => {
  const rawDate = frontMatterData.publish_date || frontMatterData.date;
  if (!rawDate) return false;

  const publishDate = new Date(rawDate instanceof Date ? rawDate : String(rawDate));
  if (Number.isNaN(publishDate.getTime())) return false;

  return publishDate.getTime() > Date.now();
};

const main = async () => {
  const allFiles = await walk(root);

  const processFile = async (file) => {
    const rel = path.relative(root, file).replace(/\\/g, '/');
    const baseName = path.basename(rel).toLowerCase();
    const top = rel.split('/')[0];

    if (rel === '404.md' || rel === '404.html' || rel.startsWith('admin/')) return null;

    const isMeaningfulPage = meaningfulPageFiles.has(rel);
    if (!isMeaningfulPage) {
      if (!allowedTopLevel.has(top)) return null;
      if (baseName === 'index.md' || baseName === 'index.html') return null;
    }

    const raw = await fs.readFile(file, 'utf8');
    const { data: frontMatterData, body } = extractFrontMatter(raw);
    if (frontMatterData.search === false || String(frontMatterData.search).toLowerCase() === 'false') return null;
    if (isUnpublished(frontMatterData) || isDraftedOff(frontMatterData) || isScheduledForFuture(frontMatterData)) return null;

    const title = extractTitle(body, frontMatterData, rel);
    const category = String(frontMatterData.category || (isMeaningfulPage ? 'pages' : categoryFromPath(rel))).trim();
    const tags = extractTags(frontMatterData);
    const excerptSource = frontMatterData.summary || frontMatterData.description || frontMatterData.excerpt || body;
    const excerpt = stripMarkdown(excerptSource).slice(0, 220).trim();
    const date = toIsoDate(frontMatterData.publish_date || frontMatterData.date);

    return {
      id: rel,
      title,
      url: toUrl(rel, frontMatterData),
      category,
      tags,
      date,
      excerpt,
    };
  };

  const results = await Promise.all(allFiles.map(processFile));
  const records = results.filter(Boolean);

  records.sort((a, b) => a.title.localeCompare(b.title));
  await fs.writeFile(path.join(root, 'search-index.json'), `${JSON.stringify(records)}\n`);
  console.log(`Indexed ${records.length} search records.`);
};

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
