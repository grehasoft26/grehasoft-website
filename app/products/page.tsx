import Link from 'next/link';
import PageHeader from '@/components/PageHeader';
import ProductsSection from '@/components/Products';
import CTABottomSection from '@/components/CTABottomSection';
import Footer from '@/components/Footer';

import {
  Smartphone, Globe, Cpu, Settings,
  Users, Briefcase, GraduationCap,
  FileText, Receipt, ShoppingBag, Calendar,
  CheckCircle2, Zap, BarChart3, ShieldCheck, MousePointer2,
  Building2, Stethoscope, GraduationCap as EduIcon,
  ShoppingCart, Truck, Factory
} from 'lucide-react';

import { getPage, getHome } from '@/lib/backend-api';
import EyebrowMark from '@/components/ui/EyebrowMark';
import JsonLd from '@/components/seo/JsonLd';
import { prepareAcfJsonLd } from '@/lib/schema';
import { absoluteUrl } from '@/lib/seo';

export const revalidate = 60;

// Grehasoft brand gradient text (navy -> blue -> green), used by the Product Philosophy H2.
const BRAND_GRADIENT_TEXT = {
  backgroundImage: 'linear-gradient(90deg, #05044A 0%, #0753F6 50%, #1AB728 100%)',
  backgroundClip: 'text',
  WebkitBackgroundClip: 'text',
  color: 'transparent',
  WebkitTextFillColor: 'transparent',
} as const;

export default async function ProductsPage() {
  const page = await getPage('products');
  const data = page?.acf || null;
  
  // Fetch PMS details from home page to pass to ProductsSection
  let productsData = null;
  const homeData = await getHome();
  if (homeData?.products) {
    productsData = homeData.products;
  }

  if (!data) {
    console.warn("[ProductsPage] No products data returned from API. Running fallback path.");
    console.log("[ProductsPage] Fallback execution path hit because data is null.");
    return (
      <main>
        <JsonLd data={prepareAcfJsonLd(page?.acf?.schema_json, 'products', absoluteUrl('/products'))} />
        <PageHeader
          title="Our Products"
          description="From enterprise-grade ERPs to custom AI solutions, we build powerful tools that drive digital transformation."
          breadcrumb={[{ name: 'Products', href: '/products' }]}
          titleSize="hub"
        />
        <div className="section-padding text-center bg-white border-b border-gray-100">
          <div className="container-custom">
            <p className="text-lg text-gray-500 mb-4">We are currently experiencing technical difficulties loading our products catalog.</p>
            <p className="text-sm text-gray-400">Please try refreshing the page or check back in a few moments.</p>
          </div>
        </div>
        {productsData && <ProductsSection data={productsData} />}
        <CTABottomSection />
      
      </main>
    );
  }

  const core = data.core_section;
  const software = data.software_section;
  const adv = data.advantage_section;
  const industry = data.industry_section;

  console.log("[ProductsPage] adv bg_image ID:", adv?.bg_image);
  const imageUrl = adv?.bgImageUrl || null;
  console.log("[ProductsPage] Resolved image URL:", imageUrl);

  return (
    <main>
      <JsonLd data={prepareAcfJsonLd(page?.acf?.schema_json, 'products', absoluteUrl('/products'))} />

      {/* HERO */}
      <PageHeader
        title={data.hero_section.title}
        description={data.hero_section.description}
        breadcrumb={[{ name: 'Products', href: '/products' }]}
        titleSize="hub"
      />

      {/* Core Solutions Section */}
{/* <section className="section-padding bg-white">
  <div className="container-custom">
    <div className="flex flex-col lg:flex-row items-center gap-16 mb-20"> */}

      {/* LEFT */}
      {/* <div className="lg:w-1/2">

        <span className="text-accent font-bold uppercase tracking-[0.2em] text-xs mb-4 block">
          <span className="inline-flex items-center gap-2.5">
            <EyebrowMark />
          {core?.small_title}
          </span>
        </span>

        <h2 className="text-4xl md:text-5xl font-black text-dark mb-6 leading-tight">
          {core?.title}{" "}
          <span className="text-primary">{core?.highlight_text}</span>
        </h2>

        <p className="text-lg text-gray-600 mb-8 max-w-xl">
          {core?.description}
        </p>

        <div className="space-y-4">
          {[core?.point1, core?.point2, core?.point3].map((item, i) => (
            <div key={i} className="flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 text-primary" />
              <span className="font-bold text-dark">{item}</span>
            </div>
          ))}
        </div>

      </div> */}

      {/* RIGHT */}
      {/* <div className="lg:w-1/2 grid grid-cols-1 sm:grid-cols-2 gap-6">

        {[
          {
            title: core?.card1_title,
            desc: core?.card1_desc,
            icon: Smartphone,
            color: 'bg-blue-500'
          },
          {
            title: core?.card2_title,
            desc: core?.card2_desc,
            icon: Globe,
            color: 'bg-emerald-500'
          },
          {
            title: core?.card3_title,
            desc: core?.card3_desc,
            icon: Cpu,
            color: 'bg-purple-500'
          },
          {
            title: core?.card4_title,
            desc: core?.card4_desc,
            icon: Settings,
            color: 'bg-orange-500'
          }
        ].map((solution, index) => (
          <div key={index} className="p-8 rounded-3xl bg-gray-50 border border-gray-100 group hover:bg-primary transition-all duration-500">

            <div className={`w-14 h-14 rounded-2xl ${solution.color} flex items-center justify-center text-white mb-6 group-hover:bg-white group-hover:text-primary transition-colors`}>
              <solution.icon className="w-7 h-7" />
            </div>

            <h3 className="text-xl font-black text-dark mb-3 group-hover:text-white transition-colors">
              {solution.title}
            </h3>

            <p className="text-gray-600 text-sm leading-relaxed group-hover:text-white/80 transition-colors">
              {solution.desc}
            </p>

          </div>
        ))}

      </div>

    </div> 
  </div>
</section>*/}



{/* Business Software Grid */}
{/* Section-specific spacing (48 / 56px instead of section-padding). Uses the shared container-custom (max 1280px,
    16/24/32px side padding) so the cards align with the Navbar and the other Products page sections. */}
<section className="py-12 md:py-14 bg-gray-50">
  <div className="container-custom">

    {/* TOP CONTENT: no max-width on the wrapper so the heading can sit on one line on desktop; only the
        description keeps a comfortable reading width. */}
    <div className="text-center mx-auto mb-10 md:mb-12">

      <span className="text-accent font-bold uppercase tracking-[0.2em] text-xs mb-4 block">
        <span className="inline-flex items-center gap-2.5">
          <EyebrowMark />
        {software?.small_title}
        </span>
      </span>

      {/* Brand gradient (navy -> blue -> green) across the whole heading. w-fit + mx-auto sizes the gradient to the
          text itself so all three colours show while centred; it wraps naturally on narrow screens. */}
      <h2
        className="w-fit max-w-full mx-auto text-[1.75rem] md:text-4xl lg:text-[2.5rem] font-black mb-5 leading-[1.12] tracking-[-0.02em] text-balance bg-clip-text text-transparent"
        style={{
          backgroundImage: 'linear-gradient(90deg, #05044A 0%, #0753F6 50%, #1AB728 100%)',
          backgroundClip: 'text',
          WebkitBackgroundClip: 'text',
          color: 'transparent',
          WebkitTextFillColor: 'transparent',
        }}
      >
        {software?.title}{" "}{software?.highlight_text}
      </h2>

      <p className="text-gray-600 max-w-3xl mx-auto">
        {software?.description}
      </p>

    </div>

    {/* GRID */}
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 lg:gap-6">

      {[
        { title: software?.product1_title, desc: software?.product1_desc, icon: Briefcase },
        { title: software?.product2_title, desc: software?.product2_desc, icon: Users },
        { title: software?.product3_title, desc: software?.product3_desc, icon: GraduationCap },
        { title: software?.product4_title, desc: software?.product4_desc, icon: Receipt },
        { title: software?.product5_title, desc: software?.product5_desc, icon: FileText },
        { title: software?.product6_title, desc: software?.product6_desc, icon: ShoppingBag },
        { title: software?.product7_title, desc: software?.product7_desc, icon: Calendar },
      ].map((product, index) => (
        <div key={index} className="bg-white p-8 rounded-box-lg border border-gray-100 shadow-sm hover:shadow-xl transition-all duration-500 overflow-hidden relative group">

          <div className="absolute top-0 right-0 w-24 h-24 bg-primary/5 -mr-12 -mt-12 rounded-full group-hover:scale-150 transition-transform duration-700" />

          <div className="w-12 h-12 rounded-box-sm bg-primary/10 flex items-center justify-center text-primary mb-6">
            <product.icon className="w-6 h-6" />
          </div>

          <h3 className="text-xl font-bold mb-4 text-dark">
            {product.title}
          </h3>

          <p className="text-gray-500 text-sm leading-relaxed">
            {product.desc}
          </p>

        </div>
      ))}

      {/* CTA CARD */}
      <div className="bg-dark p-8 rounded-box-lg overflow-hidden relative flex flex-col justify-center text-white">

        <div className="relative z-10">

          <h3 className="text-2xl font-black mb-4">
            {software?.cta_title}
          </h3>

          <p className="text-white/60 mb-6 text-sm">
            {software?.cta_text}
          </p>

          <div className="h-px bg-white/20 mb-6 w-12" />

          <Link href="/contact-us" className="text-accent font-bold hover:gap-3 transition-all flex items-center gap-2 text-sm uppercase tracking-widest">
            {software?.cta_button_text}
          </Link>

        </div>

        <div className="absolute top-0 right-0 p-4 opacity-10">
          <Settings className="w-32 h-32 rotate-12" />
        </div>

      </div>

    </div>
  </div>
</section>
<ProductsSection data={productsData} />
     {/* Product Philosophy + Industry Expertise (WP advantage_section + industry_section) in one shared section.
         From 1280px: Product Philosophy (left, about 63%, so each feature description fits on two lines) beside a solid
         navy Industry Expertise panel (right, about 37%), both starting at the same top. Below 1280px they stack,
         Product Philosophy first. No eyebrows. */}
<section className="py-10 md:py-12 bg-white border-t border-gray-100">
  <div className="container-custom">
    <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] gap-6 xl:gap-8">

      {/* LEFT: PRODUCT PHILOSOPHY (xl:pt-7 matches the navy panel padding so both headings sit on the same line) */}
      <div className="flex flex-col xl:pt-7">
        {/* Brand gradient; box-decoration-clone repeats it on each wrapped line. */}
        <h2 className="mb-5 text-[1.75rem] md:text-4xl lg:text-[2.5rem] font-black leading-[1.12] tracking-[-0.02em] text-balance">
          <span className="box-decoration-clone bg-clip-text text-transparent" style={BRAND_GRADIENT_TEXT}>
            {adv?.title}{" "}{adv?.highlight_text}
          </span>
        </h2>

        {/* Four equal compact cards: 2 x 2 from 640px, single column on phones. */}
        <div className="grid flex-1 grid-cols-1 sm:grid-cols-2 sm:auto-rows-fr gap-3">
          {[
            { title: adv?.feature1_title, desc: adv?.feature1_desc, icon: Zap },
            { title: adv?.feature2_title, desc: adv?.feature2_desc, icon: ShieldCheck },
            { title: adv?.feature3_title, desc: adv?.feature3_desc, icon: BarChart3 },
            { title: adv?.feature4_title, desc: adv?.feature4_desc, icon: MousePointer2 },
          ].map((reason, index) => (
            <div key={index} className="flex flex-col justify-center rounded-box-sm border border-gray-100 bg-[#F8FAFF] px-4 py-3.5 shadow-[0_8px_24px_-18px_rgba(5,4,74,0.3)]">
              <div className="flex items-center gap-3 mb-1.5">
                <div className="w-9 h-9 shrink-0 rounded-box-sm bg-primary/5 ring-1 ring-primary/10 flex items-center justify-center text-primary">
                  <reason.icon aria-hidden="true" className="w-[18px] h-[18px]" />
                </div>
                <h3 className="text-base sm:text-[17px] font-bold text-dark leading-snug">
                  {reason.title}
                </h3>
              </div>
              <p className="text-gray-500 text-[13px] leading-normal">
                {reason.desc}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* RIGHT: INDUSTRY EXPERTISE: one continuous navy panel; icon + name items in a 2 x 3 grid, no item cards. */}
      <div className="flex flex-col rounded-box-lg bg-[#05044A] p-6 sm:p-7">
        <h2 className="mb-5 text-[1.75rem] md:text-4xl lg:text-[2.5rem] font-black leading-[1.12] tracking-[-0.02em] text-white text-balance">
          {industry?.title}{" "}{industry?.highlight_text}
        </h2>

        <ul className="grid flex-1 grid-cols-2 content-center gap-x-4 gap-y-5">
          {[
            { name: industry?.industry1_name, icon: Building2 },
            { name: industry?.industry2_name, icon: Stethoscope },
            { name: industry?.industry3_name, icon: EduIcon },
            { name: industry?.industry4_name, icon: ShoppingCart },
            { name: industry?.industry5_name, icon: Truck },
            { name: industry?.industry6_name, icon: Factory },
          ].map((item, i) => (
            <li key={i} className="flex flex-col items-center gap-2 text-center">
              <span className="w-10 h-10 rounded-full bg-white/10 ring-1 ring-white/15 flex items-center justify-center text-[#9DBBFF]">
                <item.icon aria-hidden="true" className="w-5 h-5" />
              </span>
              <span className="font-semibold text-white text-sm sm:text-[15px] leading-snug">
                {item.name}
              </span>
            </li>
          ))}
        </ul>
      </div>

    </div>
  </div>
</section>

      <CTABottomSection />
      

    </main>
  );
}