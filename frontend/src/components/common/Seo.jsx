import { useEffect } from 'react';
import { APP_NAME, APP_TAGLINE } from '@/utils/api';

const DEFAULT_TITLE = `${APP_NAME} — ${APP_TAGLINE}`;
const DEFAULT_DESCRIPTION =
  'Community Event — Sistem Informasi Event Berbasis Komunitas. Temukan, ajukan, dan ikuti event komunitas terbaik.';

function sanitizeDescription(text) {
  if (!text) return DEFAULT_DESCRIPTION;
  const normalized = String(text).replace(/\s+/g, ' ').trim();
  if (normalized.length <= 160) return normalized;
  return `${normalized.slice(0, 157).trimEnd()}...`;
}

function upsertMeta(selector, attributes, content) {
  let tag = document.head.querySelector(selector);
  if (!content) {
    tag?.remove();
    return;
  }
  if (!tag) {
    tag = document.createElement('meta');
    Object.entries(attributes).forEach(([key, value]) => tag.setAttribute(key, value));
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', content);
}

function upsertCanonical(href) {
  let link = document.head.querySelector('link[rel="canonical"]');
  if (!href) {
    link?.remove();
    return;
  }
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

function upsertJsonLd(serializedJson) {
  const existing = document.head.querySelector('script[data-seo-jsonld="true"]');
  if (!serializedJson) {
    existing?.remove();
    return;
  }
  const script = existing ?? document.createElement('script');
  script.setAttribute('type', 'application/ld+json');
  script.setAttribute('data-seo-jsonld', 'true');
  script.textContent = serializedJson;
  if (!existing) {
    document.head.appendChild(script);
  }
}

export function Seo({
  title,
  description,
  canonicalPath,
  image,
  type = 'website',
  noIndex = false,
  jsonLd = null,
}) {
  const jsonLdString = jsonLd ? JSON.stringify(jsonLd) : '';

  useEffect(() => {
    const fullTitle = title ? `${title} | ${APP_NAME}` : DEFAULT_TITLE;
    const cleanDescription = sanitizeDescription(description);
    const origin = window.location.origin;
    const canonicalUrl = canonicalPath
      ? `${origin}${canonicalPath.startsWith('/') ? canonicalPath : `/${canonicalPath}`}`
      : `${origin}${window.location.pathname}`;
    const robotsValue = noIndex ? 'noindex, nofollow' : 'index, follow';

    document.title = fullTitle;

    upsertMeta('meta[name="description"]', { name: 'description' }, cleanDescription);
    upsertMeta('meta[name="robots"]', { name: 'robots' }, robotsValue);

    upsertMeta('meta[property="og:site_name"]', { property: 'og:site_name' }, APP_NAME);
    upsertMeta('meta[property="og:locale"]', { property: 'og:locale' }, 'id_ID');
    upsertMeta('meta[property="og:type"]', { property: 'og:type' }, type);
    upsertMeta('meta[property="og:title"]', { property: 'og:title' }, fullTitle);
    upsertMeta('meta[property="og:description"]', { property: 'og:description' }, cleanDescription);
    upsertMeta('meta[property="og:url"]', { property: 'og:url' }, canonicalUrl);
    upsertMeta('meta[property="og:image"]', { property: 'og:image' }, image || '');

    upsertMeta(
      'meta[name="twitter:card"]',
      { name: 'twitter:card' },
      image ? 'summary_large_image' : 'summary',
    );
    upsertMeta('meta[name="twitter:title"]', { name: 'twitter:title' }, fullTitle);
    upsertMeta(
      'meta[name="twitter:description"]',
      { name: 'twitter:description' },
      cleanDescription,
    );
    upsertMeta('meta[name="twitter:image"]', { name: 'twitter:image' }, image || '');

    upsertCanonical(noIndex ? '' : canonicalUrl);
    upsertJsonLd(jsonLdString);

    return () => {
      document.head.querySelector('script[data-seo-jsonld="true"]')?.remove();
    };
  }, [title, description, canonicalPath, image, type, noIndex, jsonLdString]);

  return null;
}
