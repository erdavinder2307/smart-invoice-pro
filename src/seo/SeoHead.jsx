import React, { useLayoutEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import { SITE_CONFIG, toAbsoluteUrl } from './siteConfig';
import { registerPageSeo } from './pageSeoStore';

const SeoHead = ({
  title,
  description,
  canonicalPath,
  robots = 'index,follow',
  ogType = 'website',
  image,
  keywords,
  jsonLd = [],
  isFallback = false
}) => {
  useLayoutEffect(() => {
    document.head.querySelectorAll('[data-seo-default]').forEach((tag) => tag.remove());
  }, []);
  useLayoutEffect(() => (isFallback ? undefined : registerPageSeo()), [isFallback]);

  const suffix = ` | ${SITE_CONFIG.siteName}`;
  const pageTitle = title?.endsWith(suffix) ? title : `${title}${suffix}`;
  const effectiveTitle = title ? pageTitle : `${SITE_CONFIG.siteName} | ${SITE_CONFIG.brandTitle}`;
  const canonicalUrl = toAbsoluteUrl(canonicalPath || '/');
  const ogImageUrl = toAbsoluteUrl(image || SITE_CONFIG.defaultOgImage);

  return (
    <Helmet>
      <title>{effectiveTitle}</title>
      {description && <meta name="description" content={description} />}
      {keywords && <meta name="keywords" content={keywords} />}
      <meta name="robots" content={robots} />
      <link rel="canonical" href={canonicalUrl} />

      <meta property="og:site_name" content={SITE_CONFIG.siteName} />
      <meta property="og:type" content={ogType} />
      <meta property="og:title" content={effectiveTitle} />
      {description && <meta property="og:description" content={description} />}
      <meta property="og:url" content={canonicalUrl} />
      <meta property="og:image" content={ogImageUrl} />
      {!image && <meta property="og:image:width" content="1200" />}
      {!image && <meta property="og:image:height" content="630" />}
      <meta property="og:locale" content={SITE_CONFIG.defaultLocale} />

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={effectiveTitle} />
      {description && <meta name="twitter:description" content={description} />}
      <meta name="twitter:image" content={ogImageUrl} />
      <meta name="twitter:site" content={SITE_CONFIG.twitterHandle} />

      {jsonLd.filter(Boolean).map((schema, idx) => (
        <script key={`jsonld-${idx}`} type="application/ld+json">
          {JSON.stringify(schema)}
        </script>
      ))}
    </Helmet>
  );
};

export default SeoHead;
