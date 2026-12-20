---
title: Creative
seo_title: Video Portfolio & Writing Shelf | Anshuman3kdka
description: Switch between Anshuman's short-form video editing portfolio and published creative writing — poetry, short prose, and essays from Delhi, India.
---

{%- assign current_time = 'now' | date: '%s' | plus: 0 -%}
{%- assign video_items = '' | split: '' -%}
{%- assign writing_items = '' | split: '' -%}
{%- assign poetry_count = 0 -%}
{%- assign prose_count = 0 -%}
{%- assign essay_count = 0 -%}

{%- for p in site.pages -%}
  {%- if p.name == 'index.md' -%}{%- continue -%}{%- endif -%}
  {%- assign p_draft_str = p.draft | append: '' | downcase -%}
  {%- if p.draft == true or p_draft_str == 'true' -%}{%- continue -%}{%- endif -%}
  {%- assign p_pub_str = p.published | append: '' | downcase -%}
  {%- if p.published == false or p_pub_str == 'false' -%}{%- continue -%}{%- endif -%}

  {%- assign p_raw_date = p.publish_date | default: p.date -%}
  {%- assign p_future = false -%}
  {%- if p_raw_date and p_raw_date != '' -%}
    {%- assign p_ts = p_raw_date | date: '%s' | plus: 0 -%}
    {%- if p_ts > current_time -%}{%- assign p_future = true -%}{%- endif -%}
  {%- endif -%}
  {%- if p_future -%}{%- continue -%}{%- endif -%}

  {%- assign head7 = p.path | slice: 0, 7 | downcase -%}
  {%- assign head8 = p.path | slice: 0, 8 | downcase -%}
  {%- assign head6 = p.path | slice: 0, 6 | downcase -%}
  {%- if head8 == 'visuals/' -%}
    {%- assign video_items = video_items | push: p -%}
  {%- elsif head7 == 'poetry/' -%}
    {%- assign poetry_count = poetry_count | plus: 1 -%}
    {%- assign writing_items = writing_items | push: p -%}
  {%- elsif head6 == 'prose/' -%}
    {%- assign prose_count = prose_count | plus: 1 -%}
    {%- assign writing_items = writing_items | push: p -%}
  {%- elsif head7 == 'essays/' -%}
    {%- assign essay_count = essay_count | plus: 1 -%}
    {%- assign writing_items = writing_items | push: p -%}
  {%- endif -%}
{%- endfor -%}

{%- assign writing_total = writing_items.size -%}
{%- assign video_total = video_items.size -%}

<section class="editorial-band" aria-labelledby="creative-title">
  <p class="piece-meta">Creative Shelf</p>
  <h1 class="hero-title" id="creative-title">Video Portfolio &amp; Writing</h1>
  <p class="hero-lead">Short-form editing cuts up front, alongside poetry, short fiction, and essays tucked right behind the toggle.</p>

  <div class="creative-tier-toggle" role="group" aria-label="Switch between Video Portfolio and Writing">
    <button type="button" class="tier-pill is-active" data-creative-tier="video" aria-pressed="true">Video Portfolio</button>
    <button type="button" class="tier-pill" data-creative-tier="writing" aria-pressed="false">Writing</button>
  </div>

  <div class="filter-bar" data-writing-filters data-filter-group hidden>
    <div class="filter-chips" role="group" aria-label="Filter writing by category">
      <button type="button" class="filter-chip is-active" data-filter="all" aria-pressed="true">All ({{ writing_total }})</button>
      <button type="button" class="filter-chip" data-filter="poetry" aria-pressed="false">Poetry ({{ poetry_count }})</button>
      <button type="button" class="filter-chip" data-filter="essays" aria-pressed="false">Essays ({{ essay_count }})</button>
      <button type="button" class="filter-chip" data-filter="prose" aria-pressed="false">Prose ({{ prose_count }})</button>
    </div>
    <p class="filter-count" data-filter-count aria-live="polite">{{ writing_total }} {% if writing_total == 1 %}piece{% else %}pieces{% endif %}</p>
  </div>
</section>

<section class="editorial-band editorial-band--ruled" data-tier-panel="video" aria-label="Video Portfolio">
  {%- if video_total > 0 -%}
  <div class="project-grid">
  {%- for item in video_items -%}
    {%- assign v_thumb = item.video_thumbnail | default: item.featured_image | default: item.image | default: '' -%}
    {%- assign v_summary = item.summary | default: item.description | default: '' | strip -%}
    <article class="bento-tile bento-tile--elevated project-card video-guard" oncontextmenu="return false;">
      {%- if v_thumb != '' -%}
      <img class="project-thumb" src="{{ v_thumb | relative_url | escape }}" alt="{{ item.title | escape }}" loading="lazy" decoding="async">
      {%- endif -%}
      <div class="tile-head">
        <span class="piece-badge piece-badge--brass">{{ item.format_type | default: 'Video' | escape }}</span>
        {%- if item.video_duration and item.video_duration != '' -%}
        <span class="piece-meta">{{ item.video_duration | escape }}</span>
        {%- endif -%}
      </div>
      <h2 class="tile-title"><a href="{{ item.url | relative_url | escape }}">{{ item.title | escape }}</a></h2>
      {%- if v_summary != '' -%}<p class="tile-body">{{ v_summary | escape }}</p>{%- endif -%}
      <div class="tile-foot">
        <a class="btn btn--ghost btn--sm" href="{{ item.url | relative_url | escape }}">Watch &amp; breakdown</a>
      </div>
    </article>
  {%- endfor -%}
  </div>
  {%- else -%}
  <div class="empty-shelf-note">
    <h2 class="tile-title">Video portfolio is migrating into protected streams.</h2>
    <p>Edits, founder videos, and short-form Reels are moving into download-protected embeds (domain-locked hosts such as Bunny Stream, Vimeo, or Cloudflare Stream paired with a subtle burned-in watermark) before going live here. Native embeds on this site also disable right-click downloading and picture-in-picture caching as extra deterrence.</p>
    <div class="hero-actions">
      <a class="btn btn--primary btn--sm" href="{{ '/video-editing/' | relative_url }}">Read video editing scope</a>
      <a class="btn btn--ghost btn--sm" href="{{ '/contact/' | relative_url }}">Request private review links</a>
    </div>
  </div>
  {%- endif -%}
</section>

<section class="editorial-band editorial-band--ruled" data-tier-panel="writing" aria-label="Writing archive" hidden>
  {%- if writing_total > 0 -%}
  <div class="piece-list">
  {%- for item in writing_items -%}
    {%- assign w_cat = 'poetry' -%}
    {%- assign w_head6 = item.path | slice: 0, 6 | downcase -%}
    {%- assign w_head7 = item.path | slice: 0, 7 | downcase -%}
    {%- if w_head6 == 'prose/' -%}
      {%- assign w_cat = 'prose' -%}
    {%- elsif w_head7 == 'essays/' -%}
      {%- assign w_cat = 'essays' -%}
    {%- endif -%}
    {% include piece-card.html item=item category=w_cat style='row' %}
  {%- endfor -%}
  </div>
  {%- else -%}
  <div class="empty-shelf-note">
    <h2 class="tile-title">Writing shelf is currently being curated in private — check back soon.</h2>
    <p>Essays, poetry, and short prose are temporarily offline while individual pieces go through a quiet editorial pass. Meanwhile, explore <a href="{{ '/video-editing/' | relative_url }}">Video Editing</a> or read <a href="{{ '/about/' | relative_url }}">About</a>.</p>
  </div>
  {%- endif -%}
</section>
