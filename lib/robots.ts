import type { MetadataRoute } from 'next';

const PRODUCTION_HOSTS = new Set(['grehasoft.com', 'www.grehasoft.com']);
const PRODUCTION_SITEMAP = 'https://grehasoft.com/sitemap.xml';

function getHostname(hostHeader: string | null): string | null {
  if (!hostHeader) return null;

  try {
    const url = new URL(`http://${hostHeader.trim()}`);
    if (url.username || url.password || url.pathname !== '/' || url.search || url.hash) {
      return null;
    }

    return url.hostname.toLowerCase().replace(/\.$/, '');
  } catch {
    return null;
  }
}

export function getRobotsPolicy(hostHeader: string | null): MetadataRoute.Robots {
  const hostname = getHostname(hostHeader);
  if (!hostname || !PRODUCTION_HOSTS.has(hostname)) {
    return {
      rules: {
        userAgent: '*',
        disallow: '/',
      },
    };
  }

  return {
    rules: {
      userAgent: '*',
      allow: '/',
    },
    sitemap: PRODUCTION_SITEMAP,
  };
}
