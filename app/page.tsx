import Navbar from '@/components/Navbar';
import Hero from '@/components/Hero';
import ClientsCarouselSection from '@/components/ClientsCarouselSection';
import StickyScrollServices from '@/components/StickyScrollServices';
import Awards from '@/components/Awards';
import About from '@/components/About';
import Portfolio from '@/components/Portfolio';
import Products from '@/components/Products';
import Testimonials from '@/components/Testimonials';
import CTABottomSection from '@/components/CTABottomSection';
import Contact from '@/components/Contact';
import Footer from '@/components/Footer';
import FAQ from '@/components/FAQ';
import TrustedITSection from '@/components/TrustedITSection';
import WhyChooseUs from '@/components/WhyChooseUs';
import SectionDivider from '@/components/SectionDivider';

import { getHome } from '@/lib/backend-api';
import {
  trimAwards,
  trimClients,
  trimCta,
  trimOurServices,
  trimPortfolioCategories,
  trimPortfolioProjects,
  trimProducts,
} from '@/lib/wp-props';
import KochiIntroSection from '@/components/KochiIntroSection';
import EndToEndServicesIntro from '@/components/EndToEndServicesIntro';
import type { Metadata } from "next";
import { absoluteUrl, buildPageMetadata } from '@/lib/seo';
import { prepareAcfJsonLd, withVisibleFaqs } from '@/lib/schema';
import { JsonLdList } from '@/components/seo/JsonLd';
import { HOME_FAQS } from '@/lib/content/home-faqs';

export const revalidate = 60;
export async function generateMetadata(): Promise<Metadata> {
  try {
    const homeData = await getHome();
    const yoast = homeData?.yoastMeta;

    return {
      ...buildPageMetadata({ path: "/", yoast, fallbackTitle: "Grehasoft" }),

      // Homepage robots still follow Yoast (see the Phase 4 go-live robots plan).
      robots: {
        index: yoast?.robots?.index === 'noindex' ? false : true,
        follow: yoast?.robots?.follow === 'nofollow' ? false : true,
      },
    };
  } catch (error) {
    console.error("Home metadata error:", error);
    return {};
  }
}
export default async function Home() {
  const homeData = await getHome();

  return (
    <main className="min-h-screen">
      {/* ACF schema (checked, reconciled with the sitewide LocalBusiness) and a FAQPage built from the visible FAQs. */}
      <JsonLdList documents={withVisibleFaqs(prepareAcfJsonLd(homeData.schemaJson, 'home', absoluteUrl('/')), HOME_FAQS, absoluteUrl('/'), 'home')} />
      {/* <Navbar /> */}
      <Hero slides={homeData.hero} />
      <div className="relative"><KochiIntroSection />
      <SectionDivider
    type="diagonalReverse"
    color="#0753f6"
    height={30}
  />
      </div>
      
     <div className="relative">
      <Awards data={trimAwards(homeData.awards)} />
  {/* <EndToEndServicesIntro /> */}

  <SectionDivider
    type="curve"
    color="#0753f6"
    height={30}
  />
</div>
<div className="relative">
  {/* <Awards data={homeData.awards} /> */}
<EndToEndServicesIntro />
  {/* Divider 6: Awards → Portfolio */}
  <SectionDivider
    type="diagonalReverse"
    color="#0753f6"
    height={30}
  />
</div>
     <div className="relative">
      <ClientsCarouselSection
    initialClients={trimClients(homeData.clients)}/>
    <SectionDivider
    type="curve"
    color="#0753f6"
    height={30}
  />
  
</div>
      <StickyScrollServices initialServices={trimOurServices(homeData.services)} />
      
      <div className="relative"> 
  <TrustedITSection />

   
 <SectionDivider
  type="diagonal"
  color="#eef4ff"
  height={35}
/>
</div> 
      {/* <div className="relative"> */}
 

  {/* Divider 4: Clients → Why Choose Us
  <SectionDivider
    type="diagonal"
    color="#f7f9fc"
    height={50}
  />
</div> */}
      <div className="relative">
  <WhyChooseUs />

  {/* Divider 5: Why Choose Us → Awards */}
  <SectionDivider
    type="curve"
    color="#0753f6"
    height={30}
  />
</div>
    
      {/* <About data={homeData.about} /> */}
     <div className="relative">
  <Portfolio
    showFilters={false}
    headingSize="home"
    initialProjects={trimPortfolioProjects(homeData.portfolioProjects)}
    initialCategories={trimPortfolioCategories(homeData.portfolioCategories)}
  />

  {/* Divider 7: Portfolio → Products / PMS */}
  <SectionDivider
  type="diagonal"
  color="#eef4ff"
  height={30}
/>
</div>
      <div className="relative">
  <Products data={trimProducts(homeData.products)} headingSize="home" />

  {/* Divider 8: Products / PMS → FAQ */}
  <SectionDivider
    type="curve"
    color="#eef4ff"
    height={30}
  />
</div>
   <div className="relative">
  <FAQ />

  {/* Divider: FAQ → Testimonials */}
  <SectionDivider
    type="diagonalReverse"
    color="#0753f6"
    height={30}
  />
</div>
     <div className="relative">
  <Testimonials />
</div>
      <CTABottomSection data={trimCta(homeData.cta)} variant="home" />
      <Contact initialData={homeData.contact} headingSize="home" />
      {/* <Footer is provided by RootLayout */}
    </main>
  );
}
