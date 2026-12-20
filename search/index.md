---
title: Search
description: Search essays, poetry, prose, projects, achievements, and certificates.
noindex: true
---

<section class="search-page bento-section" aria-labelledby="search-title">
  <div class="bento-tile bento-tile--elevated">
    <h1 class="hero-title" id="search-title">Search the archive</h1>
    <p class="hero-lead">{{ site.data.site.search_placeholder | default: 'Find writing, projects, achievements, and certificates quickly.' | escape }}</p>

    <form role="search" class="search-input-wrap" data-search-form>
      <label class="sr-only" for="site-search-input">Search the site</label>
      <input
        id="site-search-input"
        class="search-input"
        type="search"
        name="q"
        autocomplete="off"
        placeholder="Try: horror, poetry, Delhi, or Google AI..."
        data-search-input
        data-search-index-url="{{ '/search-index.json' | relative_url }}"
        aria-describedby="search-live-region"
        maxlength="100"
      >
    </form>

    <div class="filter-bar" role="group" aria-label="Filter search results by section" data-search-filters>
      <button class="filter-chip is-active" type="button" data-search-filter="all" aria-pressed="true">All</button>
      <button class="filter-chip" type="button" data-search-filter="essays" aria-pressed="false">Essays</button>
      <button class="filter-chip" type="button" data-search-filter="poetry" aria-pressed="false">Poetry</button>
      <button class="filter-chip" type="button" data-search-filter="prose" aria-pressed="false">Prose</button>
      <button class="filter-chip" type="button" data-search-filter="projects" aria-pressed="false">Projects</button>
      <button class="filter-chip" type="button" data-search-filter="achievements" aria-pressed="false">Achievements</button>
      <button class="filter-chip" type="button" data-search-filter="certificates" aria-pressed="false">Certificates</button>
    </div>

    <p class="search-status" id="search-live-region" data-search-live data-search-status aria-live="polite">Type at least 2 characters to search, or press ⌘K from any page.</p>
  </div>

  <ul class="search-results" data-search-results></ul>
</section>
