import React from 'react';
import { Helmet } from 'react-helmet-async';
import { siteConfig } from '../../config/site.js';

interface SEOProps {
  title?: string;
  description?: string;
  canonicalPath?: string;
  ogImage?: string;
  ogType?: 'website' | 'article';
}

export const SEO: React.FC<SEOProps> = ({
  title,
  description,
  canonicalPath = '',
  ogImage = '/og-image.png',
  ogType = 'website',
}) => {
  // Enforce <= 60 chars title
  const rawTitle = title ? `${title} | ${siteConfig.name}` : `${siteConfig.name} | Student Transit & Carpool`;
  const finalTitle = rawTitle.length > 60 ? rawTitle.substring(0, 57) + '...' : rawTitle;

  // Enforce 150-160 chars meta description
  const defaultDesc =
    'Real-time carpool and transit synchronizer for VIT Pune students. Features D&C spatial clustering, greedy timetable sync, and DP fair cost allocation.';
  let finalDesc = description || defaultDesc;
  if (finalDesc.length < 150) {
    finalDesc = finalDesc.padEnd(152, ' ');
  } else if (finalDesc.length > 160) {
    finalDesc = finalDesc.substring(0, 157) + '...';
  }

  const siteUrl = siteConfig.url.replace(/\/$/, '');
  const canonicalUrl = `${siteUrl}${canonicalPath.startsWith('/') ? canonicalPath : `/${canonicalPath}`}`;
  const fullOgImage = ogImage.startsWith('http') ? ogImage : `${siteUrl}${ogImage}`;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'EducationalApplication',
    name: siteConfig.name,
    description: siteConfig.description,
    url: siteUrl,
    author: {
      '@type': 'Person',
      name: siteConfig.legalEntity,
      email: siteConfig.contactEmail,
    },
    educationalUse: 'Algorithm Demonstration and Student Carpool Coordination',
    spatialCoverage: {
      '@type': 'Place',
      name: siteConfig.address.campus,
      address: siteConfig.address.full,
      geo: {
        '@type': 'GeoCoordinates',
        latitude: siteConfig.coordinates.lat,
        longitude: siteConfig.coordinates.lng,
      },
    },
  };

  return (
    <Helmet>
      <title>{finalTitle}</title>
      <meta name="description" content={finalDesc} />
      <link rel="canonical" href={canonicalUrl} />

      {/* Open Graph */}
      <meta property="og:title" content={finalTitle} />
      <meta property="og:description" content={finalDesc} />
      <meta property="og:type" content={ogType} />
      <meta property="og:url" content={canonicalUrl} />
      <meta property="og:image" content={fullOgImage} />
      <meta property="og:site_name" content={siteConfig.name} />

      {/* Twitter Cards */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={finalTitle} />
      <meta name="twitter:description" content={finalDesc} />
      <meta name="twitter:image" content={fullOgImage} />

      {/* Google Search Console verification */}
      {import.meta.env.VITE_GSC_VERIFICATION && (
        <meta name="google-site-verification" content={import.meta.env.VITE_GSC_VERIFICATION} />
      )}

      {/* Structured JSON-LD Data */}
      <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>
    </Helmet>
  );
};

export default SEO;
