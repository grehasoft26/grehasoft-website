import { use } from 'react';
import CategoryArchive from '@/components/blog/CategoryArchive';

export default function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  return <CategoryArchive slug={slug} />;
}
