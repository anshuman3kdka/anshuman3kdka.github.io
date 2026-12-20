---
title: About
seo_title: About Anshuman Pandey | Video Editor & Writer
description: Meet Anshuman Pandey — freelance short-form video editor, writer of essays and poetry, and B.Com Hons student at Sri Venkateswara College, Delhi.
---

{%- assign about = site.data.about -%}

<section class="editorial-band" aria-labelledby="about-title">
  <div class="profile-grid">
    <figure>
      {%- if about.portrait_image and about.portrait_image != '' -%}
      <img
        class="profile-avatar"
        src="{{ about.portrait_image | relative_url | escape }}"
        alt="{{ about.portrait_alt | default: 'Portrait' | escape }}"
        width="2941"
        height="2942"
        loading="eager"
        fetchpriority="high"
      >
      {%- endif -%}
      <figcaption class="piece-meta">{{ about.portrait_caption | default: 'Anshuman Pandey' | escape }} · {{ site.data.site.location | default: 'Delhi, India' | escape }}</figcaption>
    </figure>

    <article class="about-prose">
      <h1 class="hero-title" id="about-title">{{ about.hero_title | escape }}</h1>
      {%- if about.bio and about.bio != '' -%}
      {{ about.bio | markdownify }}
      {%- endif -%}

      {%- if about.actions and about.actions.size > 0 -%}
      <div class="hero-actions">
      {%- for act in about.actions -%}
        {%- assign a_style = act.style | default: 'ghost' -%}
        {%- assign a_url = act.url | default: '/' | strip -%}
        {%- assign a_ext = false -%}
        {%- if a_url contains '://' -%}{%- assign a_ext = true -%}{%- endif -%}
        <a class="btn btn--{{ a_style | escape }}" href="{% if a_ext %}{{ a_url | escape }}{% else %}{{ a_url | relative_url | escape }}{% endif %}"{% if a_ext %} target="_blank" rel="noopener noreferrer"{% endif %}>{{ act.label | escape }}</a>
      {%- endfor -%}
      </div>
      {%- endif -%}
    </article>
  </div>
</section>

{%- if about.desk_section.enabled != false and about.desk_section.items.size > 0 -%}
<section class="editorial-band editorial-band--ruled reveal-on-scroll" aria-labelledby="desk-now-title">
  <div class="section-head">
    <div>
      <h2 class="section-title" id="desk-now-title">{{ about.desk_section.title | default: 'Currently on the desk' | escape }}</h2>
      <p class="section-lead">{{ about.desk_section.lead | escape }}</p>
    </div>
  </div>

  <div class="room-index">
  {%- for item in about.desk_section.items -%}
    {%- assign d_url = item.url | default: '' | strip -%}
    {%- if d_url != '' -%}
      {%- assign d_ext = false -%}
      {%- if d_url contains '://' -%}{%- assign d_ext = true -%}{%- endif -%}
    <a class="room-row" href="{% if d_ext %}{{ d_url | escape }}{% else %}{{ d_url | relative_url | escape }}{% endif %}"{% if d_ext %} target="_blank" rel="noopener noreferrer"{% endif %}>
    <div>
    <h3 class="room-title">{{ item.title | escape }}</h3>
    <p class="room-desc">{{ item.description | escape }}</p>
    </div>
    {%- if item.tag and item.tag != '' -%}<span class="room-count">{{ item.tag | escape }}</span>{%- endif -%}
    </a>
    {%- else -%}
    <div class="room-row">
    <div>
    <h3 class="room-title">{{ item.title | escape }}</h3>
    <p class="room-desc">{{ item.description | escape }}</p>
    </div>
    {%- if item.tag and item.tag != '' -%}<span class="room-count">{{ item.tag | escape }}</span>{%- endif -%}
    </div>
    {%- endif -%}
  {%- endfor -%}
  </div>
</section>
{%- endif -%}

{% include blocks.html items=about.extra_blocks %}
