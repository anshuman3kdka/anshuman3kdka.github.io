# Weekly SEO Ritual (15 Minutes)

A lightweight, repeatable loop to keep `https://anshuman3kdka.in` growing without drowning in dashboards.

## Automated Weekly Checks
GitHub Actions runs `.github/workflows/weekly-seo-check.yml` every **Monday at 09:30 IST** (and on manual trigger). It executes:
1. `node scripts/seo-audit-local.mjs` — verifies apex canonical consistency, `robots.txt` crawler rules, sitemaps, `llms.txt`, unpublished-piece gating, and JSON indexes.
2. `bash scripts/seo-health-check.sh https://anshuman3kdka.in` — checks live HTTP status across key routes and sitemap URLs.

## Optional: Free Google Search Console Export
1. Open **Google Search Console → Performance → Search results** (Last 7 or 28 days).
2. Export as CSV (Queries & Pages).
3. Save the file inside `docs/gsc/` (e.g., `docs/gsc/2026-12-21-queries.csv`) — gitignored or kept private as you prefer.

## Copy-Paste Weekly Prompt ("Bump Me Every Week")
> Run my weekly SEO check on this repo:
> 1. Run `node scripts/seo-audit-local.mjs` and inspect `_data/seo_backlog.yml`.
> 2. If I dropped a new CSV in `docs/gsc/`, find the top 3 quick-win queries (positions 5–20 with impressions).
> 3. Give me **only 3 concrete, high-impact actions** for this week (e.g., one title/description tweak, one internal link, or one video-editing case study to publish in Sveltia CMS) — no busywork, no fabricated stats.
