---
title: Reading List
seo_title: Reading List & Craft Influences | Anshuman3kdka
description: Books, essays, and craft influences shaping Anshuman's approach to storytelling, structure, pacing, and voice — editable in Sveltia CMS.
---

{%- assign reading_cfg = site.data.reading -%}
{%- assign books = reading_cfg.items | default: reading_cfg -%}
{%- assign reading_count = books | where: "status", "Reading" | size -%}
{%- assign read_count = books | where: "status", "Read" | size -%}
{%- assign queue_count = books | where: "status", "Queue" | size -%}
{%- assign total_count = books | size -%}

<section class="editorial-band" aria-labelledby="reading-title">
  <h1 class="hero-title" id="reading-title">{{ reading_cfg.page_title | default: 'Reading List & Influences' | escape }}</h1>
  <p class="hero-lead">{{ reading_cfg.page_lead | default: 'Books, essays, and craft influences on the shelf.' | escape }}</p>
</section>

<section class="editorial-band editorial-band--ruled reveal-on-scroll" aria-label="Reading list filter and books">
  <div class="section-head">
    <div class="filter-bar" role="group" aria-label="Filter by reading status" data-filter-group>
      <button class="filter-chip is-active" type="button" data-filter="all" aria-pressed="true">
        All <span class="filter-count">{{ total_count }}</span>
      </button>
      <button class="filter-chip" type="button" data-filter="reading" aria-pressed="false">
        Reading <span class="filter-count">{{ reading_count }}</span>
      </button>
      <button class="filter-chip" type="button" data-filter="read" aria-pressed="false">
        Read <span class="filter-count">{{ read_count }}</span>
      </button>
      <button class="filter-chip" type="button" data-filter="queue" aria-pressed="false">
        Queue <span class="filter-count">{{ queue_count }}</span>
      </button>
    </div>

    <span class="piece-meta" data-filter-count aria-live="polite">{{ total_count }} {% if total_count == 1 %}book{% else %}books{% endif %}</span>
  </div>

  {%- if total_count > 0 -%}
  <div class="reading-grid">
  {%- for book in books -%}
    {%- assign status_key = book.status | default: 'Queue' | downcase -%}
  <article class="book-card" data-filter-item data-category="{{ status_key | escape }}">
  {%- if book.cover_image and book.cover_image != '' -%}
  <img class="book-cover" src="{{ book.cover_image | relative_url | escape }}" alt="{{ book.title | escape }}" loading="lazy">
  {%- endif -%}
  <div class="tile-head">
  <span class="piece-meta">{{ book.category | default: 'Book' | escape }}</span>
  <span class="piece-meta book-status">{{ book.status | default: 'Queue' | escape }}</span>
  </div>
  <div>
  <h2 class="tile-title">{{ book.title | escape }}</h2>
  <p class="book-author">{{ book.author | escape }}</p>
  {%- if book.note and book.note != '' -%}
  <p class="book-note">{{ book.note | escape }}</p>
  {%- endif -%}
  </div>
  {%- if book.url and book.url != '' -%}
  <div class="tile-foot">
  <a href="{{ book.url | escape }}" target="_blank" rel="noopener noreferrer">Open reference</a>
  </div>
  {%- endif -%}
  </article>
  {%- endfor -%}
  </div>
  {%- else -%}
  <div class="empty-state">
    <p>{{ reading_cfg.empty_message | default: 'The shelf is empty right now.' | escape }}</p>
  </div>
  {%- endif -%}

  {%- if site.data.site.footer_review_url -%}
  <div class="hero-actions">
  <a class="btn btn--ghost btn--sm" href="{{ site.data.site.footer_review_url | escape }}" target="_blank" rel="noopener noreferrer">{{ reading_cfg.recommend_cta_label | default: 'Recommend a book' | escape }}</a>
  </div>
  {%- endif -%}
</section>

{% include blocks.html items=reading_cfg.extra_blocks %}
