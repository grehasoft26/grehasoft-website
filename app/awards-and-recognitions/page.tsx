import PageHeader from '@/components/PageHeader';
import Awards from '@/components/Awards';
import CTABottomSection from '@/components/CTABottomSection';
import Footer from '@/components/Footer';
import { getHome, getPage } from '@/lib/backend-api';
import { Shield, Zap, Heart, Globe } from 'lucide-react';

// Section H2s: brand gradient (navy -> blue -> green) with the /services H2 typography (28 / 36 / 40px, weight 900,
// line height 1.12, letter spacing -0.02em).
const BRAND_GRADIENT_TEXT = {
  backgroundImage: 'linear-gradient(90deg, #05044A 0%, #0753F6 50%, #1AB728 100%)',
  backgroundClip: 'text',
  WebkitBackgroundClip: 'text',
  color: 'transparent',
  WebkitTextFillColor: 'transparent',
} as const;

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  shield: Shield,
  zap: Zap,
  heart: Heart,
  globe: Globe,
};

export default async function AwardsPage() {
  const [page, homeData] = await Promise.all([
    getPage('awards'),
    getHome(),
  ]);

  const data = page?.acf || null;

  if (!data) return null;

  return (
    <main className="min-h-screen">

      {/* HEADER */}
      <PageHeader
        title={data.title}
        description={data.description}
        breadcrumb={[
          { name: 'About', href: '/about-us' },
          { name: data.breadcrumb, href: '/awards-and-recognitions' },
        ]}
        titleSize="hub"
        compact
      />

      {/* MAIN AWARDS SECTION */}
      <Awards
  data={homeData?.awards}
  variant="page"
/>

      {/* OTHER RECOGNITIONS */}
      <section className="py-12 md:py-14 bg-white">
        <div className="container-custom">
          <div className="text-center max-w-3xl mx-auto mb-8 md:mb-10">
            <h2 className="text-[1.75rem] md:text-4xl lg:text-[2.5rem] font-black leading-[1.12] tracking-[-0.02em] text-balance mb-3">
              <span className="box-decoration-clone bg-clip-text text-transparent" style={BRAND_GRADIENT_TEXT}>
                {data.other_title}{' '}{data.other_highlight}
              </span>
            </h2>

            <p className="text-text-gray text-lg">
              {data.other_description}
            </p>
          </div>

          {/* SAME DESIGN */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 md:gap-6">
            {[
              {
                title: data.feature1_title,
                desc: data.feature1_desc,
                icon: 'shield',
              },
              {
                title: data.feature2_title,
                desc: data.feature2_desc,
                icon: 'zap',
              },
              {
                title: data.feature3_title,
                desc: data.feature3_desc,
                icon: 'heart',
              },
              {
                title: data.feature4_title,
                desc: data.feature4_desc,
                icon: 'globe',
              },
            ].map((item, index) => {
              const Icon = iconMap[item.icon] || Shield;

              return (
                <div
                  key={index}
                  className="p-6 md:p-7 rounded-box-lg border border-gray-100 bg-gray-50 hover:bg-white hover:shadow-xl transition-all duration-500"
                >
                  <div className="w-12 h-12 bg-primary/10 rounded-box-sm flex items-center justify-center text-primary mb-4">
                    <Icon className="w-6 h-6" />
                  </div>

                  <h3 className="text-xl font-bold text-dark mb-3">
                    {item.title}
                  </h3>

                  <p className="text-text-gray text-sm leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <CTABottomSection />
     
    </main>
  );
}