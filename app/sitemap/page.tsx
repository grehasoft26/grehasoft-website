import PageHeader from '@/components/PageHeader';
import CTABottomSection from '@/components/CTABottomSection';
import SitemapSectionCard from '@/components/sitemap/SitemapSectionCard';
import EyebrowMark from '@/components/ui/EyebrowMark';
import h2GradientStyles from '@/components/KochiIntroSection.module.css';
import {
  createPublishedBlogLinks,
  createPublishedPortfolioLinks,
  createPublishedServiceLinks,
  deduplicateSitemapSections,
  type SitemapSection,
} from '@/lib/sitemap-directory';
import {
  getAllPostsStrict,
  getPortfolioStrict,
  getServicesListStrict,
} from '@/lib/backend-api';

const sitemapData: SitemapSection[] = [
  {
    title: 'Core Corporate Pages',
    icon: 'building',
    iconClassName: 'w-5 h-5 text-[#1ab728]',
    description: 'Our primary corporate pages detailing who we are, our professional crew, case histories, and active roles.',
    links: [
      { name: 'Home Screen', href: '/' },
      { name: 'About Grehasoft', href: '/about-us' },
      { name: 'Our Brand Story', href: '/brand-story' },
      { name: 'Awards & Recognitions', href: '/awards-and-recognitions' },
      { name: 'Case Studies & Portfolio', href: '/portfolio' },
      { name: 'Product Catalog', href: '/products' },
      { name: 'Grehasoft PMS', href: '/products/pms' },
      { name: 'Careers & Active Openings', href: '/careers' },
      { name: 'Blog & Technical Insights', href: '/blogs' },
      { name: 'Contact Our Consultants', href: '/contact-us' },
    ],
  },
  {
    title: 'Web Design & Creative Media',
    icon: 'browser',
    iconClassName: 'w-5 h-5 text-[#1ab728]',
    description: 'High-fidelity interface wireframes, content hubs, and dynamic loading portals built to gain audience traffic.',
    links: [
      { name: 'Services Directory Hub', href: '/services' },
      { name: 'Website Design', href: '/website-design' },
      { name: 'Website Development', href: '/website-development' },
      { name: 'Static Website Development', href: '/static-html-websites' },
      { name: 'WordPress Website Development', href: '/wordpress-development' },
      { name: 'Landing Page Design', href: '/landing-page-design' },
      { name: 'Website Redesign', href: '/website-redesign-services' },
    ],
  },
  {
    title: 'eCommerce Solution Engines',
    icon: 'shopping',
    iconClassName: 'w-5 h-5 text-[#1ab728]',
    description: 'Scale physical product delivery systems using hardened payment pathways, shopping cart triggers, and clean inventory.',
    links: [
      { name: 'eCommerce Development', href: '/ecommerce-development' },
      { name: 'Shopify Store Development', href: '/shopify-development' },
      { name: 'WooCommerce Store Development', href: '/woocommerce-development' },
    ],
  },
  {
    title: 'Branding & Visual Artistry',
    icon: 'palette',
    iconClassName: 'w-5 h-5 text-[#1ab728]',
    description: 'Establish distinctive, timeless corporate signatures and high-fidelity screen templates that drive customer engagement.',
    links: [
      { name: 'Branding and Graphic Design', href: '/branding-and-graphic-design' },
      { name: 'Logo Design', href: '/logo-design' },
      { name: 'Branding Packages', href: '/branding-packages' },
      { name: 'Graphic Design', href: '/graphic-design' },
      { name: 'Brochure & Flyer Design', href: '/brochure-flyer-design' },
      { name: 'Business Card Design', href: '/visiting-card-letter-head' },
      { name: 'UI/UX Design', href: '/ui-ux-design' },
    ],
  },
  {
    title: 'Enterprise Software Solutions',
    icon: 'code',
    iconClassName: 'w-5 h-5 text-[#1ab728]',
    description: 'Custom cloud modules, interactive admin panels, calendar booking systems, and workflow automation databases.',
    links: [
      { name: 'Software and Web App', href: '/software-programming' },
      { name: 'Custom Web Application', href: '/custom-web-app-development' },
      { name: 'ERP Solutions', href: '/erp-software-development' },
      { name: 'CRM Systems', href: '/crm-software-development' },
      { name: 'LMS Platforms', href: '/lms-development' },
      { name: 'Booking System Development', href: '/booking-system-development' },
      { name: 'Inventory Management Software', href: '/inventory-management-software' },
      { name: 'Business Tools', href: '/custom-business-software-development' },
      { name: 'API Integration Services', href: '/api-integration' },
    ],
  },
  {
    title: 'Mobile App Development',
    icon: 'smartphone',
    iconClassName: 'w-5 h-5 text-[#1ab728]',
    description: 'High-performance applications built specifically for Android, iOS, and hybrid operating layers with clean offline storage.',
    links: [
      { name: 'Mobile App Development', href: '/mobile-app-development' },
      { name: 'Android App Development', href: '/android-app-development' },
      { name: 'iOS App Development', href: '/ios-app-development' },
      { name: 'Hybrid App Development', href: '/hybrid-app-development' },
      { name: 'PWA Development', href: '/progressive-web-app-development' },
      { name: 'Business and Service App', href: '/business-app-development' },
      { name: 'Utility App Development', href: '/utility-app-development' },
    ],
  },
  {
    title: 'Search Ranking & Marketing',
    icon: 'growth',
    iconClassName: 'w-5 h-5 text-[#1ab728]',
    description: 'Increase corporate lead generation and organically scale keyword presence across major lookup indexes.',
    links: [
      { name: 'SEO', href: '/seo' },
      { name: 'Lead Generation Services', href: '/lead-generation-services' },
      { name: 'AI Marketing Services', href: '/ai-marketing-service-agency' },
      { name: 'Google Business Profile', href: '/google-business-profile' },
      { name: 'search-engine-marketing', href: '/search-engine-marketing' },
      { name: 'Digital Marketing', href: '/digital-marketing' },
      { name: 'Social Media Marketing', href: '/social-media-marketing' },
      { name: 'facebook', href: '/facebook' },
      { name: 'instagram', href: '/instagram' },
      { name: 'YouTube Marketing', href: '/youtube-marketing' },
      { name: 'LinkedIn Marketing', href: '/linkedin' },
      { name: 'Pinterest Marketing', href: '/pinterest' },
      { name: 'Twitter Marketing', href: '/twitter' },
    ],
  },
  {
    title: 'Technology & Cloud Staging',
    icon: 'cloud',
    iconClassName: 'w-5 h-5 text-[#1ab728]',
    description: 'Robust server parameters, relational schemas, high-efficiency container deployments, and front-of-house UI components.',
    links: [
      { name: 'Technology Services', href: '/technology-services' },
      { name: 'Backend Development', href: '/backend-development' },
      { name: 'Frontend Development', href: '/frontend-development' },
      { name: 'Database Development', href: '/database-development' },
      { name: 'Server & Cloud Solutions', href: '/server-cloud-solutions' },
      { name: 'Workflow Automation', href: '/workflow-automation' },
    ],
  },
  {
    title: 'Operational Support & Legal',
    icon: 'shield',
    iconClassName: 'w-5 h-5 text-[#1ab728]',
    description: 'Verify our active user privacy terms, general service parameters, and complete platform location layout guides.',
    links: [
      { name: 'Privacy Policy', href: '/privacy' },
      { name: 'Terms of Service', href: '/terms' },
      { name: 'Interactive Site Map', href: '/sitemap' },
    ],
  },
];

function resolveData<T>(
  source: string,
  result: PromiseSettledResult<T>,
  fallback: T,
): { value: T; failed: boolean } {
  if (result.status === 'fulfilled') {
    return { value: result.value, failed: false };
  }

  console.error(`[Sitemap] Failed to load ${source}`, result.reason);
  return { value: fallback, failed: true };
}

export default async function SitemapPage() {
  const [servicesResult, postsResult, portfolioResult] = await Promise.allSettled([
    getServicesListStrict().then(createPublishedServiceLinks),
    getAllPostsStrict().then(createPublishedBlogLinks),
    getPortfolioStrict().then(createPublishedPortfolioLinks),
  ]);

  const services = resolveData('published services', servicesResult, []);
  const posts = resolveData('published blog posts', postsResult, []);
  const portfolio = resolveData('published portfolio projects', portfolioResult, []);
  const serviceNameByHref = new Map(services.value.map((service) => [service.href, service.name]));

  const sections: SitemapSection[] = sitemapData.map((section) => ({
    ...section,
    links: section.links.map((link) => ({
      ...link,
      name: serviceNameByHref.get(link.href) ?? link.name,
    })),
  }));

  const existingHrefs = new Set(sections.flatMap((section) => section.links.map((link) => link.href)));
  const additionalServices = services.value.filter((service) => !existingHrefs.has(service.href));
  if (additionalServices.length > 0) {
    sections.push({
      title: 'Additional Services',
      icon: 'layers',
      iconClassName: 'w-5 h-5 text-[#1ab728]',
      description: 'Other currently published services from the WordPress service directory.',
      links: additionalServices,
    });
  }

  sections.push(
    {
      title: 'Blog Posts',
      icon: 'articles',
      iconClassName: 'w-5 h-5 text-[#1ab728]',
      description: 'Published articles and insights.',
      links: posts.value,
      linkColumns: 3,
      fullWidth: true,
      errorMessage: posts.failed ? 'Blog posts are temporarily unavailable. Please try again later.' : undefined,
      emptyMessage: 'No published blog posts are currently available.',
    },
    {
      title: 'Portfolio Projects',
      icon: 'portfolio',
      iconClassName: 'w-5 h-5 text-[#1ab728]',
      description: 'Published case studies and portfolio projects.',
      links: portfolio.value,
      linkColumns: 3,
      fullWidth: true,
      errorMessage: portfolio.failed ? 'Portfolio projects are temporarily unavailable. Please try again later.' : undefined,
      emptyMessage: 'No published portfolio projects are currently available.',
    },
  );

  const directory = deduplicateSitemapSections(sections);
  if (directory.duplicateHrefs.length > 0) {
    console.error('[Sitemap] Duplicate URLs omitted from the HTML directory', directory.duplicateHrefs);
  }

  return (
    <main className="min-h-screen bg-white">
      <PageHeader
        title="Grehasoft Site Directory"
        description="Explore the complete hierarchical architecture of our digital services, engineering frameworks, and branding channels."
        breadcrumb={[
          { name: 'Home', href: '/' },
          { name: 'Sitemap', href: '/sitemap' },
        ]}
      />

      <section className="py-12 md:py-14 bg-gray-50/50">
        <div className="container-custom">
          <div className="max-w-3xl mx-auto text-center mb-10 md:mb-12">
            <span className="text-[#1AB728] font-black uppercase tracking-[0.2em] text-xs px-3.5 py-1.5 bg-primary/10 border border-primary/5 rounded-full inline-flex items-center gap-2 font-mono">
              <EyebrowMark />
              Dynamic Map Router
            </span>
            <h2 className="text-3xl md:text-5xl font-black mt-6 mb-6 leading-tight pb-1">
              <span className={h2GradientStyles.h2GradientText}>
                Platform Directory Index
              </span>
            </h2>
            <p className="text-gray-500 text-sm md:text-base leading-relaxed">
              Navigate seamlessly across our complete service landscape. Our logical hierarchy matches search-engine parsing layouts to maximize overall indexing potential.
            </p>
          </div>

          {services.failed && (
            <p role="status" className="max-w-3xl mx-auto mb-8 text-center text-sm text-gray-500">
              Live service titles are temporarily unavailable; the saved service directory is shown.
            </p>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-4">
            {directory.sections.map((section, index) => (
              <SitemapSectionCard key={section.title} section={section} index={index} />
            ))}
          </div>
        </div>
      </section>

      <CTABottomSection />
    </main>
  );
}
