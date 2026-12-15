import PageHeader from '@/components/PageHeader';

export default function SitemapLoading() {
  return (
    <main className="min-h-screen bg-white" aria-busy="true">
      <PageHeader
        title="Grehasoft Site Directory"
        description="Explore the complete hierarchical architecture of our digital services, engineering frameworks, and branding channels."
        breadcrumb={[
          { name: 'Home', href: '/' },
          { name: 'Sitemap', href: '/sitemap' },
        ]}
        titleTag="p"
        breadcrumbSchema={false}
      />
      <section className="section-padding bg-gray-50/50">
        <div className="container-custom">
          <p role="status" className="text-center text-gray-500">
            Loading sitemap links...
          </p>
        </div>
      </section>
    </main>
  );
}
