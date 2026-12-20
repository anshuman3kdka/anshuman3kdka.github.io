import { promises as fs } from 'node:fs';
import path from 'node:path';
import yaml from 'js-yaml';

const root = process.cwd();
const errors = [];
const warnings = [];
const passes = [];

const readText = async (rel) => {
  try {
    return await fs.readFile(path.join(root, rel), 'utf8');
  } catch {
    return null;
  }
};

const exists = async (rel) => {
  try {
    await fs.access(path.join(root, rel));
    return true;
  } catch {
    return false;
  }
};

const extractFrontMatter = (text) => {
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!match) return { data: {}, body: text };
  try {
    const parsed = yaml.load(match[1]);
    return {
      data: parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {},
      body: text.slice(match[0].length),
    };
  } catch (err) {
    errors.push(`Invalid YAML front matter: ${err.message}`);
    return { data: {}, body: text.slice(match[0].length) };
  }
};

const checkApexAndConfig = async () => {
  const cname = (await readText('CNAME') || '').trim();
  const configRaw = await readText('_config.yml');
  const robotsRaw = await readText('robots.txt');
  const siteYmlRaw = await readText('_data/site.yml');
  const adminCfgRaw = await readText('admin/config.yml');

  if (!cname) {
    warnings.push('CNAME is missing or empty.');
  } else {
    passes.push(`CNAME set to "${cname}"`);
  }

  const config = configRaw ? (yaml.load(configRaw) || {}) : {};
  const expectedOrigin = `https://${cname || 'anshuman3kdka.in'}`;
  if (config.url !== expectedOrigin) {
    errors.push(`_config.yml url "${config.url}" does not match canonical "${expectedOrigin}"`);
  } else {
    passes.push(`_config.yml url matches canonical "${expectedOrigin}"`);
  }

  const filesToCheckWww = [
    ['_config.yml', configRaw],
    ['robots.txt', robotsRaw],
    ['_data/site.yml', siteYmlRaw],
    ['admin/config.yml', adminCfgRaw],
  ];
  for (const [name, content] of filesToCheckWww) {
    if (content && content.includes('www.anshuman3kdka.in')) {
      errors.push(`${name} still contains "www.anshuman3kdka.in"`);
    }
  }

  if (robotsRaw) {
    if (!robotsRaw.includes(`Sitemap: ${expectedOrigin}/sitemap.xml`)) {
      errors.push(`robots.txt missing "Sitemap: ${expectedOrigin}/sitemap.xml"`);
    } else {
      passes.push('robots.txt references apex sitemap.xml');
    }
    const groups = robotsRaw.split(/\n(?=User-agent:)/i).filter((g) => g.trim().startsWith('User-agent:'));
    const leakyGroups = [];
    for (const g of groups) {
      const ua = (g.match(/User-agent:\s*(\S+)/i) || [])[1] || 'unknown';
      if (!g.includes('Disallow: /admin/') || !g.includes('Disallow: /search/')) {
        leakyGroups.push(ua);
      }
    }
    if (leakyGroups.length > 0) {
      errors.push(`robots.txt groups missing Disallow /admin/ or /search/: ${leakyGroups.join(', ')}`);
    } else {
      passes.push(`All ${groups.length} robots.txt User-agent groups enforce Disallow rules`);
    }
  } else {
    errors.push('robots.txt missing');
  }

  for (const f of ['llms.txt', 'sitemap.xml', 'sitemap-pages.xml', 'sitemap-assets.xml', 'video-editing/index.md', 'privacy/index.md']) {
    if (await exists(f)) {
      passes.push(`${f} exists`);
    } else {
      warnings.push(`${f} is missing`);
    }
  }
};

const checkSitemaps = async () => {
  for (const file of ['sitemap-pages.xml', 'sitemap-assets.xml']) {
    const raw = await readText(file);
    if (!raw) continue;
    if (/<changefreq>|<priority>/i.test(raw)) {
      warnings.push(`${file} contains deprecated <changefreq> or <priority> tags`);
    } else {
      passes.push(`${file} omits deprecated <changefreq>/<priority>`);
    }
  }
};

const checkPiecesAndMetadata = async () => {
  const dirs = ['poetry', 'prose', 'essays', 'projects', 'achievements', 'certificates', 'visuals', 'custom'];
  let totalPieces = 0;
  let publishedCount = 0;
  let unpublishedCount = 0;
  let missingDesc = 0;
  let missingDate = 0;

  for (const dir of dirs) {
    if (!(await exists(dir))) continue;
    const entries = await fs.readdir(path.join(root, dir), { withFileTypes: true });
    for (const entry of entries) {
      if (!entry.isFile() || !entry.name.endsWith('.md') || entry.name === 'index.md') continue;
      totalPieces += 1;
      const raw = await fs.readFile(path.join(root, dir, entry.name), 'utf8');
      const { data } = extractFrontMatter(raw);
      const isPub = data.published !== false && data.draft !== true;
      if (isPub) {
        publishedCount += 1;
        if (!data.description && !data.summary) missingDesc += 1;
        if (!data.publish_date && !data.date) missingDate += 1;
      } else {
        unpublishedCount += 1;
      }
    }
  }

  passes.push(`Scanned ${totalPieces} pieces (${publishedCount} live, ${unpublishedCount} unpublished/draft)`);
  if (publishedCount > 0 && missingDesc > 0) {
    warnings.push(`${missingDesc}/${publishedCount} live pieces missing description/summary`);
  }
  if (publishedCount > 0 && missingDate > 0) {
    warnings.push(`${missingDate}/${publishedCount} live pieces missing publish_date/date`);
  }
};

const checkIndexes = async () => {
  for (const file of ['search-index.json', 'random-read.json']) {
    const raw = await readText(file);
    if (!raw) {
      warnings.push(`${file} is missing`);
      continue;
    }
    try {
      const items = JSON.parse(raw);
      if (!Array.isArray(items)) {
        errors.push(`${file} is not a JSON array`);
      } else {
        passes.push(`${file} valid JSON (${items.length} records)`);
      }
    } catch (err) {
      errors.push(`${file} invalid JSON: ${err.message}`);
    }
  }
};

const checkBannedPatterns = async () => {
  const schemaHtml = await readText('_includes/schema.html');
  if (schemaHtml) {
    if (/FAQPage|HowTo/i.test(schemaHtml)) {
      errors.push('_includes/schema.html contains banned FAQPage or HowTo schema');
    } else {
      passes.push('_includes/schema.html clean (no FAQPage / HowTo)');
    }
  } else {
    warnings.push('_includes/schema.html not found yet');
  }
};

const main = async () => {
  await checkApexAndConfig();
  await checkSitemaps();
  await checkPiecesAndMetadata();
  await checkIndexes();
  await checkBannedPatterns();

  console.log('\n=== Local SEO Audit Summary ===');
  console.log(`Passes:   ${passes.length}`);
  console.log(`Warnings: ${warnings.length}`);
  console.log(`Errors:   ${errors.length}`);

  if (warnings.length) {
    console.log('\nWarnings:');
    for (const w of warnings) console.log(`  - [WARN] ${w}`);
  }
  if (errors.length) {
    console.log('\nErrors:');
    for (const e of errors) console.log(`  - [ERR]  ${e}`);
    process.exit(1);
  }
  console.log('\nAll critical local SEO checks passed.');
};

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
