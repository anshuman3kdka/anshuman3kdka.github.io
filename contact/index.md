---
title: Contact
seo_title: Hire for Video Editing or Say Hello | Anshuman3kdka
description: Send raw footage briefs for founder videos, talking heads, Reels, and Shorts — or reach out about writing collaborations from Delhi, India.
---

{%- assign contact = site.data.contact -%}
{%- assign contact_email = site.data.site.contact_email -%}
{%- assign site_location = site.data.site.location | default: 'Delhi, India' -%}
{%- assign review_url = site.data.site.footer_review_url -%}
{%- assign linkedin = site.data.site.social_links | where: 'label', 'LinkedIn' | first -%}

<section class="editorial-band" aria-labelledby="contact-title">
  <div class="tile-head">
  <span class="piece-badge piece-badge--brass">{{ contact.eyebrow | default: 'Contact' | escape }}</span>
  {%- if site.data.site.availability_status -%}
  <span class="piece-badge piece-badge--sage">{{ site.data.site.availability_status | escape }}</span>
  {%- endif -%}
  </div>
  <h1 class="hero-title" id="contact-title">{{ contact.title | escape }}</h1>
  <p class="hero-lead">{{ contact.lead | escape }}</p>
</section>

<section class="editorial-band editorial-band--ruled reveal-on-scroll" aria-label="Contact channels">
  <div class="contact-grid">
  {%- for card in contact.cards -%}
    {%- assign card_title = card.title | default: '' | strip -%}
    {%- assign card_href = card.url | default: '' | strip -%}
    {%- assign card_ext = false -%}
    {%- case card.auto_source -%}
      {%- when 'email' -%}
        {%- if card_title == '' -%}{%- assign card_title = contact_email -%}{%- endif -%}
        {%- if card_href == '' and contact_email -%}{%- assign card_href = 'mailto:' | append: contact_email -%}{%- endif -%}
      {%- when 'linkedin' -%}
        {%- if card_title == '' -%}{%- assign card_title = 'LinkedIn' -%}{%- endif -%}
        {%- if card_href == '' and linkedin and linkedin.url -%}{%- assign card_href = linkedin.url -%}{%- endif -%}
        {%- assign card_ext = true -%}
      {%- when 'review' -%}
        {%- if card_title == '' -%}{%- assign card_title = site.data.site.footer_heading | default: 'Leave a review :)' -%}{%- endif -%}
        {%- if card_href == '' and review_url -%}{%- assign card_href = review_url -%}{%- endif -%}
        {%- assign card_ext = true -%}
      {%- when 'location' -%}
        {%- if card_title == '' -%}{%- assign card_title = site_location -%}{%- endif -%}
    {%- endcase -%}
    {%- if card_href contains '://' -%}{%- assign card_ext = true -%}{%- endif -%}
    {%- if card_href != '' -%}
    <a class="contact-card bento-tile bento-tile--link" href="{% if card_ext or card_href contains 'mailto:' %}{{ card_href | escape }}{% else %}{{ card_href | relative_url | escape }}{% endif %}"{% if card_ext %} target="_blank" rel="noopener noreferrer"{% endif %}>
    <span class="piece-badge piece-badge--{{ card.badge_style | default: 'muted' | escape }}">{{ card.badge | escape }}</span>
    <h2 class="tile-title">{{ card_title | escape }}</h2>
    <p class="tile-body">{{ card.body | escape }}</p>
    {%- if card.link_text and card.link_text != '' -%}<span class="tile-foot">{{ card.link_text | escape }}</span>{%- endif -%}
    </a>
    {%- else -%}
    <div class="contact-card bento-tile">
    <span class="piece-badge piece-badge--{{ card.badge_style | default: 'muted' | escape }}">{{ card.badge | escape }}</span>
    <h2 class="tile-title">{{ card_title | escape }}</h2>
    <p class="tile-body">{{ card.body | escape }}</p>
    </div>
    {%- endif -%}
  {%- endfor -%}
  </div>
</section>

{% include blocks.html items=contact.extra_blocks %}
