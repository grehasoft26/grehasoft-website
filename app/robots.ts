import type { MetadataRoute } from 'next';
import { headers } from 'next/headers';
import { getRobotsPolicy } from '@/lib/robots';

export const dynamic = 'force-dynamic';

export default async function robots(): Promise<MetadataRoute.Robots> {
  const requestHeaders = await headers();
  return getRobotsPolicy(requestHeaders.get('host'));
}
