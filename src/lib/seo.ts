import type { Metadata } from 'next';

import { SITE } from '@/lib/site';

const DESCRIPTION_LIMIT = 160;

export const OPEN_GRAPH_BASE = {
  siteName: SITE.name,
  locale: 'en_US',
} as const;

export const TWITTER_BASE = {
  card: 'summary_large_image',
  site: '@pyramidtech05',
  creator: '@pyramidtech05',
} as const;

const DEFAULT_IMAGE = {
  url: '/opengraph-image',
  width: 1200,
  height: 630,
  alt: `${SITE.name} - ${SITE.tagline}`,
};

export function clampDescription(text: string, limit = DESCRIPTION_LIMIT): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= limit) return clean;

  const cut = clean.slice(0, limit - 1);
  const lastSpace = cut.lastIndexOf(' ');
  const base = lastSpace > limit * 0.6 ? cut.slice(0, lastSpace) : cut;
  return `${base.replace(/[\s.,;:!?\-–—]+$/, '')}…`;
}

interface PageMetadataInput {
  title: string;
  description: string;
  path: string;
  type?: 'website' | 'article';
  image?: { url: string; alt: string };
}

export function pageMetadata({
  title,
  description,
  path,
  type = 'website',
  image,
}: PageMetadataInput): Metadata {
  const socialTitle = `${title} | ${SITE.name}`;
  const summary = clampDescription(description);
  const socialImage = image ?? DEFAULT_IMAGE;

  return {
    title,
    description: summary,
    alternates: { canonical: path },
    openGraph: {
      ...OPEN_GRAPH_BASE,
      type,
      title: socialTitle,
      description: summary,
      url: path,
      images: [socialImage],
    },
    twitter: {
      ...TWITTER_BASE,
      title: socialTitle,
      description: summary,
      images: [socialImage],
    },
  };
}
