---
title: Resume
seo_title: Resume & CV — Anshuman Pandey | Video Editor & Writer
description: Resume of Anshuman Pandey covering freelance short-form video editing, writing, leadership societies at Sri Venkateswara College DU, and skills.
---

{%- assign res = site.data.resume -%}
{%- assign contact_email = site.data.site.contact_email -%}
{%- assign site_location = site.data.site.location | default: 'Delhi, India' -%}
{%- assign linkedin = site.data.site.social_links | where: 'label', 'LinkedIn' | first -%}

<section class="editorial-band" aria-labelledby="resume-name">
  <div class="tile-head">
  <span class="piece-badge piece-badge--brass">{{ res.eyebrow | default: 'Curriculum Vitae' | escape }}</span>
  <button class="btn btn--brass btn--sm" type="button" onclick="window.print()" aria-label="Print or save resume as PDF">{{ res.print_label | default: 'Print / PDF' | escape }}</button>
  </div>
  <h1 class="hero-title" id="resume-name">{{ res.name | default: 'Anshuman Pandey' | escape }}</h1>
  <p class="hero-lead">{{ site_location | escape }}{% if contact_email %} · <a href="mailto:{{ contact_email | escape }}">{{ contact_email | escape }}</a>{% endif %}{% if linkedin and linkedin.url %} · <a href="{{ linkedin.url | escape }}" target="_blank" rel="noopener noreferrer">LinkedIn</a>{% endif %}</p>
</section>

<div class="resume-layout reveal-on-scroll">
  <div class="bento-tile">
  {%- if res.summary and res.summary != '' -%}
    <section class="resume-section" aria-labelledby="res-summary">
      <h2 class="tile-title" id="res-summary">{{ res.summary_title | default: 'Professional Summary' | escape }}</h2>
      <p class="tile-body">{{ res.summary | escape }}</p>
    </section>
  {%- endif -%}

  {%- for sec in res.main_sections -%}
    <section class="resume-section">
      <h2 class="tile-title">{{ sec.title | escape }}</h2>
      {%- for entry in sec.items -%}
      <article class="resume-item">
        <div class="resume-item-head">
          <h3>{{ entry.heading | escape }}</h3>
          {%- if entry.date and entry.date != '' -%}<span class="resume-item-meta">{{ entry.date | escape }}</span>{%- endif -%}
        </div>
        {%- if entry.meta and entry.meta != '' -%}
          {%- if entry.url and entry.url != '' -%}
            <p class="resume-item-meta"><a href="{{ entry.url | relative_url | escape }}">{{ entry.meta | escape }}</a></p>
          {%- else -%}
            <p class="resume-item-meta">{{ entry.meta | escape }}</p>
          {%- endif -%}
        {%- endif -%}
        {%- if entry.bullets and entry.bullets.size > 0 -%}
        <ul>
          {%- for b in entry.bullets -%}
          <li>{{ b | escape }}</li>
          {%- endfor -%}
        </ul>
        {%- endif -%}
      </article>
      {%- endfor -%}
    </section>
  {%- endfor -%}
  </div>

  <aside class="bento-tile">
  {%- if res.education and res.education.size > 0 -%}
    <section class="resume-section" aria-labelledby="res-education">
      <h2 class="tile-title" id="res-education">{{ res.education_title | default: 'Education' | escape }}</h2>
      {%- for edu in res.education -%}
      <article class="resume-item">
        <h3>{{ edu.school | escape }}</h3>
        {%- if edu.meta and edu.meta != '' -%}<p class="resume-item-meta">{{ edu.meta | escape }}</p>{%- endif -%}
        {%- if edu.note and edu.note != '' -%}<p class="tile-body">{{ edu.note | escape }}</p>{%- endif -%}
      </article>
      {%- endfor -%}
    </section>
  {%- endif -%}

  {%- if res.skill_groups and res.skill_groups.size > 0 -%}
    <section class="resume-section" aria-labelledby="res-skills">
      <h2 class="tile-title" id="res-skills">{{ res.skills_title | default: 'Skills' | escape }}</h2>
      {%- for grp in res.skill_groups -%}
      <p class="resume-item-meta">{{ grp.label | escape }}</p>
      <ul class="tag-list">
        {%- for tag in grp.tags -%}
        <li class="tag-pill">{{ tag | escape }}</li>
        {%- endfor -%}
      </ul>
      {%- endfor -%}
    </section>
  {%- endif -%}

  {%- if res.quick_links and res.quick_links.size > 0 -%}
    <section class="resume-section" aria-labelledby="res-links">
      <h2 class="tile-title" id="res-links">{{ res.links_title | default: 'Links' | escape }}</h2>
      <div class="hero-actions">
        {%- for qlink in res.quick_links -%}
        <a class="btn btn--ghost btn--sm" href="{{ qlink.url | relative_url | escape }}">{{ qlink.label | escape }}</a>
        {%- endfor -%}
      </div>
    </section>
  {%- endif -%}
  </aside>
</div>

{% include blocks.html items=res.extra_blocks %}
