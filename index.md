---
title: Home
seo_title: Freelance Video Editor & Writer | Anshuman3kdka
description: Freelance video editor for founder videos, talking heads, Reels, and Shorts — plus essays, poetry, and vibe-coded side builds from Delhi, India.
---

{%- assign home = site.data.home -%}
{%- assign current_time = 'now' | date: '%s' | plus: 0 -%}

{%- assign home_essay_count = 0 -%}
{%- assign home_poetry_count = 0 -%}
{%- assign home_prose_count = 0 -%}
{%- assign home_project_count = 0 -%}
{%- assign home_visual_count = 0 -%}
{%- assign home_achievement_count = 0 -%}
{%- assign home_certificate_count = 0 -%}
{%- assign reading_list = site.data.reading.items | default: site.data.reading -%}
{%- assign home_reading_count = reading_list | size | default: 0 -%}

{%- assign recent_entries = "" | split: "" -%}

{%- for item in site.pages -%}
  {%- if item.name == 'index.md' -%}{%- continue -%}{%- endif -%}
  {%- assign item_draft_str = item.draft | append: '' | downcase -%}
  {%- if item.draft == true or item_draft_str == 'true' -%}{%- continue -%}{%- endif -%}
  {%- assign item_pub_str = item.published | append: '' | downcase -%}
  {%- if item.published == false or item_pub_str == 'false' -%}{%- continue -%}{%- endif -%}

  {%- assign item_date_raw = item.publish_date | default: item.date -%}
  {%- assign item_ts = 0 -%}
  {%- assign item_future = false -%}
  {%- if item_date_raw and item_date_raw != '' -%}
    {%- assign item_ts = item_date_raw | date: '%s' | plus: 0 -%}
    {%- if item_ts > current_time -%}
      {%- assign item_future = true -%}
    {%- endif -%}
  {%- endif -%}

  {%- unless item_future -%}
    {%- assign is_writing = false -%}
    {%- if item.path contains 'essays/' -%}
      {%- assign home_essay_count = home_essay_count | plus: 1 -%}
      {%- assign is_writing = true -%}
    {%- elsif item.path contains 'poetry/' -%}
      {%- assign home_poetry_count = home_poetry_count | plus: 1 -%}
      {%- assign is_writing = true -%}
    {%- elsif item.path contains 'prose/' -%}
      {%- assign home_prose_count = home_prose_count | plus: 1 -%}
      {%- assign is_writing = true -%}
    {%- elsif item.path contains 'projects/' -%}
      {%- assign home_project_count = home_project_count | plus: 1 -%}
    {%- elsif item.path contains 'visuals/' -%}
      {%- assign home_visual_count = home_visual_count | plus: 1 -%}
    {%- elsif item.path contains 'achievements/' -%}
      {%- assign home_achievement_count = home_achievement_count | plus: 1 -%}
    {%- elsif item.path contains 'certificates/' -%}
      {%- assign home_certificate_count = home_certificate_count | plus: 1 -%}
    {%- endif -%}

    {%- if is_writing -%}
      {%- assign padded_ts = item_ts | prepend: '000000000000' | slice: -12, 12 -%}
      {%- assign sort_key = padded_ts | append: '||' | append: item.url -%}
      {%- assign recent_entries = recent_entries | push: sort_key -%}
    {%- endif -%}
  {%- endunless -%}
{%- endfor -%}

{%- assign home_creative_count = home_essay_count | plus: home_poetry_count | plus: home_prose_count -%}
{%- assign recent_entries_sorted = recent_entries | sort | reverse -%}
{%- assign max_recent = home.selected_writing.max_items | default: 5 -%}
{%- assign hero_lead = home.hero.lead | default: '' | strip -%}
{%- if hero_lead == '' -%}{%- assign hero_lead = site.data.site.site_tagline -%}{%- endif -%}

<section class="hero-quiet" aria-labelledby="hero-title">
  <h1 class="hero-title" id="hero-title">{{ home.hero.manifesto | default: 'I edit videos for founders and creators, write to understand things, and vibe-code on the side.' | escape }}</h1>
  <p class="hero-lead">{{ hero_lead | escape }}</p>
  <div class="hero-actions">
    <a class="btn btn--primary" href="{{ home.hero.primary_cta_url | default: '/video-editing/' | relative_url | escape }}">{{ home.hero.primary_cta_label | default: 'Video editing & scope' | escape }}</a>
    <a class="btn btn--ghost" href="{{ '/creative/' | relative_url }}">Creative shelf</a>
    <button class="btn btn--ghost" type="button" data-open-palette>
      <span>{{ home.hero.secondary_cta_label | default: 'Search' | escape }}</span>
      <kbd class="palette-kbd" aria-hidden="true">⌘K</kbd>
    </button>
  </div>
</section>

{%- if home.selected_writing.enabled != false -%}
<section class="editorial-band editorial-band--ruled reveal-on-scroll" aria-labelledby="selected-writing-title">
  <div class="section-head">
    <div>
      <h2 class="section-title" id="selected-writing-title">{{ home.selected_writing.title | default: 'Selected writing' | escape }}</h2>
      <p class="section-lead">{{ home.selected_writing.lead | default: 'Latest published essays, prose, and poetry from the desk.' | escape }}</p>
    </div>
    <a class="btn btn--ghost btn--sm" href="{{ home.selected_writing.cta_url | default: '/creative/?tab=writing' | relative_url | escape }}">{{ home.selected_writing.cta_label | default: 'Open creative shelf' | escape }}</a>
  </div>

  {%- if recent_entries_sorted.size > 0 -%}
  <div class="piece-list">
  {%- assign rendered_recent = 0 -%}
  {%- for entry in recent_entries_sorted -%}
    {%- if rendered_recent >= max_recent -%}{%- break -%}{%- endif -%}
    {%- assign entry_parts = entry | split: '||' -%}
    {%- assign entry_url = entry_parts[1] -%}
    {%- assign entry_page = site.pages | where: 'url', entry_url | first -%}
    {%- if entry_page -%}
      {%- assign rendered_recent = rendered_recent | plus: 1 -%}
      {%- assign entry_words = entry_page.content | strip_html | number_of_words -%}
      {%- assign entry_minutes = entry_words | divided_by: 180.0 | ceil -%}
      {%- if entry_minutes < 1 -%}{%- assign entry_minutes = 1 -%}{%- endif -%}
      {%- assign entry_section = 'Writing' -%}
      {%- if entry_page.path contains 'essays/' -%}
        {%- assign entry_section = 'Essay' -%}
      {%- elsif entry_page.path contains 'poetry/' -%}
        {%- assign entry_section = 'Poetry' -%}
      {%- elsif entry_page.path contains 'prose/' -%}
        {%- assign entry_section = 'Prose' -%}
      {%- endif -%}
  <a class="piece-row" href="{{ entry_page.url | relative_url | escape }}">
  <div class="piece-row-main">
  <h3 class="piece-row-title">{{ entry_page.title | escape }}</h3>
  <p class="piece-row-summary">{% if entry_page.description %}{{ entry_page.description | escape }}{% elsif entry_page.summary %}{{ entry_page.summary | escape }}{% else %}{{ entry_page.content | strip_html | normalize_whitespace | truncate: 150 }}{% endif %}</p>
  </div>
  <div class="piece-meta">
  <span>{{ entry_page.eyebrow | default: entry_section | escape }}</span>
  <span>{{ entry_minutes }} min</span>
  </div>
  </a>
    {%- endif -%}
  {%- endfor -%}
  </div>
  {%- else -%}
  <div class="empty-shelf-note">
    <p>Writing shelf is currently being curated in private — check back soon. In the meantime, explore <a href="{{ '/video-editing/' | relative_url }}">Video Editing</a> or read <a href="{{ '/about/' | relative_url }}">About</a>.</p>
  </div>
  {%- endif -%}
</section>
{%- endif -%}

{%- assign quote_rotator = site.data.home_quote_rotator -%}
{%- if home.quote_stage.enabled != false and quote_rotator.enabled and quote_rotator.quotes.size > 0 -%}
<section class="editorial-band editorial-band--ruled quote-stage reveal-on-scroll" aria-label="Desk fragment">
  <div class="quote-rotator" data-quote-rotator>
  {%- for quote in quote_rotator.quotes -%}
  <blockquote class="quote-text" data-quote-item{% unless forloop.first %} hidden{% endunless %}>“{{ quote | escape }}”</blockquote>
  {%- endfor -%}
  {%- if quote_rotator.quotes.size > 1 -%}
  <div class="quote-controls">
  <button class="btn btn--ghost btn--sm" type="button" data-quote-prev aria-label="Previous fragment">{{ home.quote_stage.prev_label | default: 'Prev' | escape }}</button>
  <span class="piece-meta" data-quote-counter aria-live="polite">1 / {{ quote_rotator.quotes.size }}</span>
  <button class="btn btn--ghost btn--sm" type="button" data-quote-next aria-label="Next fragment">{{ home.quote_stage.next_label | default: 'Next' | escape }}</button>
  </div>
  {%- endif -%}
  </div>
</section>
{%- endif -%}

{%- if home.rooms_section.enabled != false -%}
<section class="editorial-band editorial-band--ruled reveal-on-scroll" aria-labelledby="rooms-title">
  <div class="section-head">
    <div>
      <h2 class="section-title" id="rooms-title">{{ home.rooms_section.title | default: 'Index of rooms' | escape }}</h2>
      <p class="section-lead">{{ home.rooms_section.lead | default: 'Video editing up front, writing at the core, hobby builds on the side.' | escape }}</p>
    </div>
  </div>

  <nav class="room-index" aria-label="Site rooms">
  {%- for card in site.data.home_cards.cards -%}
    {%- if card.enabled == false -%}{%- continue -%}{%- endif -%}
    {%- assign c_label = card.custom_count_label | default: '' | strip -%}
    {%- if c_label == '' -%}
      {%- case card.count_key -%}
        {%- when 'creative' -%}
          {%- assign c_label = home_creative_count | append: ' ' -%}
          {%- if home_creative_count == 1 -%}{%- assign c_label = c_label | append: 'piece' -%}{%- else -%}{%- assign c_label = c_label | append: 'pieces' -%}{%- endif -%}
        {%- when 'poetry' -%}
          {%- assign c_label = home_poetry_count | append: ' ' -%}
          {%- if home_poetry_count == 1 -%}{%- assign c_label = c_label | append: 'poem' -%}{%- else -%}{%- assign c_label = c_label | append: 'poems' -%}{%- endif -%}
        {%- when 'prose' -%}
          {%- assign c_label = home_prose_count | append: ' prose' -%}
        {%- when 'essays' -%}
          {%- assign c_label = home_essay_count | append: ' ' -%}
          {%- if home_essay_count == 1 -%}{%- assign c_label = c_label | append: 'essay' -%}{%- else -%}{%- assign c_label = c_label | append: 'essays' -%}{%- endif -%}
        {%- when 'projects' -%}
          {%- assign c_label = home_project_count | append: ' ' -%}
          {%- if home_project_count == 1 -%}{%- assign c_label = c_label | append: 'build' -%}{%- else -%}{%- assign c_label = c_label | append: 'builds' -%}{%- endif -%}
        {%- when 'visuals' -%}
          {%- assign c_label = home_visual_count | append: ' ' -%}
          {%- if home_visual_count == 1 -%}{%- assign c_label = c_label | append: 'piece' -%}{%- else -%}{%- assign c_label = c_label | append: 'pieces' -%}{%- endif -%}
        {%- when 'achievements' -%}
          {%- assign c_label = home_achievement_count | append: ' ' -%}
          {%- if home_achievement_count == 1 -%}{%- assign c_label = c_label | append: 'milestone' -%}{%- else -%}{%- assign c_label = c_label | append: 'milestones' -%}{%- endif -%}
        {%- when 'certificates' -%}
          {%- assign c_label = home_certificate_count | append: ' ' -%}
          {%- if home_certificate_count == 1 -%}{%- assign c_label = c_label | append: 'record' -%}{%- else -%}{%- assign c_label = c_label | append: 'records' -%}{%- endif -%}
        {%- when 'reading' -%}
          {%- assign c_label = home_reading_count | append: ' ' -%}
          {%- if home_reading_count == 1 -%}{%- assign c_label = c_label | append: 'book' -%}{%- else -%}{%- assign c_label = c_label | append: 'books' -%}{%- endif -%}
      {%- endcase -%}
    {%- endif -%}
    {%- assign c_url = card.link_url | default: '/' | strip -%}
    {%- assign c_ext = false -%}
    {%- if c_url contains '://' -%}{%- assign c_ext = true -%}{%- endif -%}
  <a class="room-row" href="{% if c_ext %}{{ c_url | escape }}{% else %}{{ c_url | relative_url | escape }}{% endif %}"{% if c_ext %} target="_blank" rel="noopener noreferrer"{% endif %}>
  <div>
  <h3 class="room-title">{{ card.title | escape }}</h3>
  <p class="room-desc">{{ card.description | escape }}</p>
  </div>
  {%- if c_label != '' -%}<span class="room-count">{{ c_label | escape }}</span>{%- endif -%}
  </a>
  {%- endfor -%}
  </nav>
</section>
{%- endif -%}

{%- if home.roulette.enabled != false and recent_entries_sorted.size > 0 -%}
<section class="editorial-band reveal-on-scroll" aria-labelledby="roulette-title">
  <div class="roulette-stage">
    <div>
      <h2 class="section-title" id="roulette-title">{{ home.roulette.title | default: 'Let the archive choose.' | escape }}</h2>
      <p class="section-lead">{{ home.roulette.lead | default: 'Draw a single published poem, story, or essay right here without leaving the page.' | escape }}</p>
    </div>

    <div class="hero-actions">
      <button class="btn btn--brass" type="button" data-roulette-trigger data-again-label="{{ home.roulette.button_again_label | default: 'Roll again' | escape }}" aria-controls="roulette-card" aria-describedby="roulette-status">{{ home.roulette.button_label | default: 'Roll the Dice' | escape }}</button>
      <p class="piece-meta" id="roulette-status" data-roulette-status aria-live="polite">{{ home.roulette.ready_status | default: 'Ready to draw from the archive.' | escape }}</p>
    </div>

    <article class="roulette-card" id="roulette-card" data-roulette-card hidden>
      <p class="piece-meta" data-roulette-meta></p>
      <h3 class="tile-title" data-roulette-title></h3>
      <p class="tile-body" data-roulette-excerpt></p>
      <div class="hero-actions">
        <a class="btn btn--primary btn--sm" href="#" data-roulette-link>{{ home.roulette.open_label | default: 'Open piece' | escape }}</a>
      </div>
    </article>
  </div>
</section>
{%- endif -%}

{% include blocks.html items=home.extra_blocks %}
