'use client';

import { useState } from 'react';
import ServicesHero from '@/components/services/ServicesHero';
import ServiceExplorer from '@/components/services/ServiceExplorer';
import DeliveryMethodology from '@/components/services/DeliveryMethodology';
import CTABottomSection from '@/components/CTABottomSection';
import {
  Globe,
  Megaphone,
  Palette,
  Smartphone,
  Code,
  Cpu,
  Workflow,
  Server,
  Cloud,
  Award,
  ChevronDown,
  Building2,
  Rocket,
  Shield,
  Layers,
  Heart,
  Target
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import Footer from '@/components/Footer';
import styles from '@/components/KochiIntroSection.module.css';
import EyebrowMark from '@/components/ui/EyebrowMark';

// Sub-services and Categories Metadata definitions
const serviceCategories = [
  {
    id: "web-dev",
    name: "Web Design & Development",
    icon: <Globe className="w-10 h-10 text-primary" />,
    description: "Transform your digital footprint with high-performance responsive websites and custom web solutions. We combine advanced design with seamless code to scale your online audience.",
    accentColor: "from-blue-500/10 to-indigo-500/10 border-blue-500/20",
    textAccent: "text-blue-500",
    bgAccent: "bg-blue-500",
    items: [
      { name: "Website Design", desc: "Breathtaking layouts matching brand goals, designed in Figma with absolute layout precision.", href: "/website-design" },
      { name: "Website Development", desc: "Robust backend API integration, swift load-times, and pixel-precise desktop and mobile experiences.", href: "/website-development" },
      { name: "Static HTML Websites", desc: "Ultra-fast, highly secure static sites built to deliver extreme loading speeds and search optimization.", href: "/static-html-websites" },
      { name: "WordPress Websites", desc: "Customized content-management hubs matching visual brand identity with full administrative independence.", href: "/wordpress-development" },
      { name: "eCommerce Development", desc: "Pristine digital store frameworks designed with robust cart security and seamless transaction steps.", href: "/ecommerce-development" },
      { name: "WooCommerce Stores", desc: "Convert standard WordPress platforms into fully functional online supermarkets with payment logic.", href: "/woocommerce-development" },
      { name: "Shopify Stores", desc: "Establish pre-configured storefronts, optimized templates, and clean product collections with speed.", href: "/shopify-development" },
      { name: "Landing Page Design", desc: "High-level visual triggers and clean sales copy designed to capture immediate sign-ups and leads.", href: "/landing-page-design" },
      { name: "Website Redesign", desc: "Breathe new vigor into legacy websites with updated structural wireframes, clean code, and fast assets.", href: "/website-redesign-services" },
    ]
  },
  {
    id: "marketing",
    name: "Digital Marketing & SEO",
    icon: <Megaphone className="w-10 h-10 text-accent" />,
    description: "Expand your digital audience reach and accelerate leads using our scientific data-driven visibility campaigns. We align rankings, keywords, and creative posts to optimize your business conversions.",
    accentColor: "from-emerald-500/10 to-teal-500/10 border-emerald-500/20",
    textAccent: "text-accent",
    bgAccent: "bg-accent",
    items: [
      { name: "SEO Services", desc: "Climb search rankings sustainably with structured content strategy, on-page optimization, and authoritative backlink architectures.", href: "/seo" },
      { name: "SEM (Google Ads)", desc: "Deploy precision targeting for search ads, shopping, and display networks to drive swift, measurable returns on ad spend.", href: "/search-engine-marketing" },
      { name: "Social Media Marketing", desc: "Nurture brand loyalty with daily creative updates, custom graphics, and customer interaction on major socials.", href: "/social-media-marketing" },
      { name: "Facebook Marketing", desc: "Micro-target user demographics, craft viral video campaigns, and manage organic business groups with ease.", href: "/facebook" },
      { name: "Instagram Marketing", desc: "Eye-catching visual reels, interactive stories, and influencer synergies optimized for high-impact brand retention.", href: "/instagram" },
      { name: "YouTube Marketing", desc: "Construct cinematic brand video content, high-performing video ads, and SEO-optimized channels.", href: "/youtube-marketing" },
      { name: "LinkedIn Marketing", desc: "B2B client acquisition pipelines, enterprise leadership campaigns, and executive recruitment networks.", href: "/linkedin" },
      { name: "Pinterest Marketing", desc: "Aesthetic pin boards that generate consistent referral traffic for design, lifestyle, and commerce brands.", href: "/pinterest" },
      { name: "Twitter (X) Marketing", desc: "Real-time industry comments, viral threads, and interactive brand conversations designed to engage power users.", href: "/twitter" },
      { name: "Lead Generation Services", desc: "Attract and convert qualified prospects with targeted campaigns, optimized landing funnels, and lead nurturing that fills your sales pipeline.", href: "/lead-generation-services" },
      { name: "AI Marketing Services", desc: "Harness AI-driven audience insights, predictive targeting, and automated campaign optimization to scale results with less guesswork.", href: "/ai-marketing-service-agency" },
      { name: "Google Business Profile Optimization", desc: "Keep your business information accurate and useful on Google Search and Maps with profile audits, category and service optimization, review response guidance and performance monitoring.", href: "/google-business-profile" },
    ]
  },
  {
    id: "branding",
    name: "Branding & Visual Design",
    icon: <Palette className="w-10 h-10 text-indigo-500" />,
    description: "Translate your core values into elegant, distinctive corporate elements. We build design systems, logos, presentation sheets, and UI/UX flows that inspire customer belief.",
    accentColor: "from-indigo-500/10 to-purple-500/10 border-indigo-500/20",
    textAccent: "text-indigo-500",
    bgAccent: "bg-indigo-500",
    items: [
      { name: "Graphic Design", desc: "Custom illustrations, print banners, and promotional visual media built with gorgeous editorial typography.", href: "/graphic-design" },
      { name: "Logo Design", desc: "Timeless vector emblems with high-contrast scaling that encapsulate your core brand storytelling.", href: "/logo-design" },
      { name: "Branding Packages", desc: "Complete operational kits containing brand guides, color swatches, font pairings, and design system templates.", href: "/branding-packages" },
      { name: "Brochure & Flyer Design", desc: "Elegant print and digital layouts optimized to introduce products or events with maximum visual balance.", href: "/brochure-flyer-design" },
      { name: "Business Cards & Letterheads", desc: "Premium paper and PDF designs that preserve corporate visual consistency during customer handshakes.", href: "/visiting-card-letter-head" },
      { name: "UI/UX Design", desc: "Human-centric research, responsive wireframes, Figma prototyping, and thorough usability audits.", href: "/ui-ux-design" },
    ]
  },
  {
    id: "mobile",
    name: "Mobile App Development",
    icon: <Smartphone className="w-10 h-10 text-orange-500" />,
    description: "Launch premium mobile applications built to run seamlessly on native iOS, Android, and cross-platform devices. We emphasize responsive gesture design and robust local persistence.",
    accentColor: "from-orange-500/10 to-red-500/10 border-orange-500/20",
    textAccent: "text-orange-500",
    bgAccent: "bg-orange-500",
    items: [
      { name: "Android Apps", desc: "Native Kotlin applications built optimized for the Google Play Store with responsive system interactions.", href: "/android-app-development" },
      { name: "iOS Apps", desc: "Swift applications with beautiful premium layouts designed to leverage advanced Apple hardware ecosystems.", href: "/ios-app-development" },
      { name: "Hybrid Apps (Flutter, React)", desc: "Develop unified codebases that deploy to multiple operating systems with fully native performance platforms.", href: "/hybrid-app-development" },
      { name: "Progressive Web Apps (PWA)", desc: "Offline-first web portals that behave exactly like native apps directly through browser installation.", href: "/progressive-web-app-development" },
      { name: "Business/Service Apps", desc: "Dynamic utility systems featuring calendars, real-time push alerts, and direct payment pathways.", href: "/business-app-development" },
      { name: "Custom Utility Apps", desc: "Solve specific operational challenges with precise task trackers, visual tools, and lightweight applets.", href: "/utility-app-development" },
    ]
  },
  {
    id: "software",
    name: "Software & Web Applications",
    icon: <Code className="w-10 h-10 text-pink-500" />,
    description: "Scale business workflow efficiency with modular, enterprise-grade cloud platforms and internal digital instruments. We design for fluid data density and flawless user control.",
    accentColor: "from-pink-500/10 to-rose-500/10 border-pink-500/20",
    textAccent: "text-pink-500",
    bgAccent: "bg-pink-500",
    items: [
      { name: "Custom Web Applications", desc: "Dynamic, cloud-hosted SaaS applications built with secure user access levels and real-time database feeds.", href: "/custom-web-app-development" },
      { name: "ERP Solutions", desc: "Formulate complete central resource dashboards tracking active projects, payrolls, and operations.", href: "/erp-software-development" },
      { name: "CRM Systems", desc: "Empower sales and customer-success reps with client timeline charts, logs, and automatic lead triggers.", href: "/crm-software-development" },
      { name: "LMS Platforms", desc: "Construct courses, stream video materials, issue digital exams, and track student completion paths smoothly.", href: "/lms-development" },
      { name: "Booking Systems", desc: "Integrate multi-currency calendars, hourly time-slots, therapist routing, and automated SMS reminders.", href: "/booking-system-development" },
      { name: "Inventory Management", desc: "Track physical warehouse assets, automate low-stock notifications, and export barcode scans.", href: "/inventory-management-software" },
      { name: "Custom Business Tools", desc: "Formulate calculators, dynamic report exporters, and digital document signing pathways.", href: "/custom-business-software-development" },
      { name: "API Integrations", desc: "Synergize third-party payment gateways, CRM storage, shipping APIs, and maps services smoothly.", href: "/api-integration" },
    ]
  },
  {
    id: "tech",
    name: "Technology Infrastructure Services",
    icon: <Cpu className="w-10 h-10 text-cyan-500" />,
    description: "Establish solid foundation services utilizing top-tier coding practices, high-efficiency server architectures, and comprehensive workflow automations.",
    accentColor: "from-cyan-500/10 to-sky-500/10 border-cyan-500/20",
    textAccent: "text-cyan-500",
    bgAccent: "bg-cyan-500",
    items: [
      { name: "Backend (Laravel, Node.js)", desc: "Maintain lightning-fast API responses, advanced relational DB query routing, and robust state safety.", href: "/backend-development" },
      { name: "Frontend (React, Vue, Angular)", desc: "Employ component architectures with strict visual alignment, micro-animations, and modular state.", href: "/frontend-development" },
      { name: "Databases (MySQL, MongoDB)", desc: "Optimize collection schemas, indexing, complex query aggregation, and persistent backup snapshots.", href: "/database-development" },
      { name: "Server & Cloud (AWS, Azure)", desc: "Configure safe firewalls, horizontal container auto-scaling, CDN distributions, and continuous deploy pipes.", href: "/server-cloud-solutions" },
      { name: "Workflow Automation", desc: "Reduce employee overhead by automating CSV parsing, email dispatches, and inter-app webhook events.", href: "/workflow-automation" },
    ]
  }
];

// Interactive Goal Recommender data
export default function ServicesPage() {
  const [expandedFaq, setExpandedFaq] = useState<number | null>(0);

  const targetIndustries = [
    { name: "IT & Software Platforms", icon: <Cpu className="w-6 h-6 text-primary" /> },
    { name: "SaaS & technology Startups", icon: <Rocket className="w-6 h-6 text-primary" /> },
    { name: "E-Commerce Corporations", icon: <Globe className="w-6 h-6 text-primary" /> },
    { name: "Healthcare & Patient Portals", icon: <Heart className="w-6 h-6 text-primary" /> },
    { name: "Educational Institutions", icon: <Award className="w-6 h-6 text-primary" /> },
    { name: "Finance & Fintech Systems", icon: <Shield className="w-6 h-6 text-primary" /> },
    { name: "Real Estate Portals", icon: <Building2 className="w-6 h-6 text-primary" /> },
    { name: "Enterprise Organizations", icon: <Layers className="w-6 h-6 text-primary" /> },
  ];

  return (
    <main className="bg-white min-h-screen">
      <ServicesHero
        categories={serviceCategories.map(({ id, name }) => ({ id, name }))}
        serviceCount={serviceCategories.reduce((total, category) => total + category.items.length, 0)}
        directoryId="service-directory"
      />

      {/* Service directory: category explorer and 3D flick-card deck */}
      <ServiceExplorer
        id="service-directory"
        categories={serviceCategories.map(({ id, name, description, items }) => ({ id, name, description, items }))}
      />

      {/* Delivery methodology: radial orbital timeline */}
      <DeliveryMethodology />

      {/* Target Sectors we specialize in */}
      <section className="py-14 sm:py-16 bg-gray-50 border-t border-b border-gray-100">
        <div className="container-custom">
          
          <div className="text-center max-w-3xl mx-auto mb-8 lg:mb-10">
            <span className="text-accent font-bold uppercase tracking-[0.2em] text-xs mb-2.5 block font-sans"><span className="inline-flex items-center gap-2.5"><EyebrowMark />Focused Sectors</span></span>
            <h2 className="text-[1.75rem] font-black mb-3 max-sm:leading-[1.15] md:text-4xl lg:text-[2.5rem]">
              <span className={styles.h2GradientText}>Industries We Drive Innovation In</span>
            </h2>
            <p className="text-gray-600">
              We customize interactive behaviors, server queries, and layout structures according to the distinct habits and regulatory metrics of each industry.
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 max-w-5xl mx-auto">
            {targetIndustries.map((ind, i) => (
              <div
                key={i}
                // White card with a 1px brand-gradient border (navy -> blue -> green, the .gradientText stops): white fill on the
                // padding box, gradient on the border box, transparent border, so the edge follows the rounded corners.
                className="[background:linear-gradient(#fff,#fff)_padding-box,linear-gradient(90deg,#05044A_0%,#0753F6_48%,#1AB728_100%)_border-box] px-4 py-5 min-h-[76px] sm:min-h-[84px] rounded-box-lg border border-transparent shadow-sm flex items-center justify-center text-center hover:shadow-md transition-all group"
              >
                <h3 className="font-extrabold text-accent text-xs sm:text-sm leading-snug text-balance">
                  {ind.name}
                </h3>
              </div>
            ))}
          </div>

        </div>
      </section>

      {/* Frequently Asked Questions Accordion (phones: 56px top, matching the page's other py-14 sections; 96px from 768px) */}
      <section className="py-24 max-md:pt-14 bg-white border-b border-gray-100">
        <div className="container-custom">
          <div className="grid lg:grid-cols-3 gap-16">
            
            <div className="lg:col-span-1 text-center md:text-left">
              <span className="text-accent font-bold uppercase tracking-[0.2em] text-xs mb-4 block font-sans"><span className="inline-flex items-center gap-2.5"><EyebrowMark />Faq Desk</span></span>
              <h2 className="text-[1.75rem] font-black text-dark mb-6 leading-tight md:text-4xl lg:text-[2.5rem]"><span className={styles.h2GradientText}>Frequently Asked Questions</span></h2>
              <p className="text-gray-500 mb-8 text-sm">
                Get answers regarding platform staging, support packages, SEO timelines, and visual asset delivery workflows.
              </p>
              
              <div className="p-8 bg-primary rounded-box-lg text-white shadow-xl">
                <span className="text-[12px] sm:text-[10px] uppercase font-bold tracking-widest opacity-60 block mb-3 font-sans">Consultant Tip</span>
                <p className="text-base italic leading-relaxed font-normal">
                  "Establishing custom design systems inside Figma prior to developers typing any code saves over 50% in development loop delays."
                </p>
              </div>
            </div>

            <div className="lg:col-span-2 space-y-4">
              {[
                {
                  q: "What types of services do you offer exactly?",
                  a: "Grehasoft specializes in 6 major digital areas: Custom Web Design & Development (including WordPress/Shopify stores), High-Converting Digital Marketing & SEO Services, Branding & Design kits, Enterprise-grade Software and Web Applications, Native Android & iOS Mobile Development, and Core Tech Services (backend database tuning, cloud servers)."
                },
                {
                  q: "How do you coordinate design handoffs with engineers?",
                  a: "Our designers construct highly organized visual assets entirely inside Figma utilizing strict modern auto-layout, variable classes, and reusable design elements. This ensures developers can easily inspect coordinates, extract SVG items, and produce pixel-perfect responsive layouts swiftly."
                },
                {
                  q: "Can you provide custom support packages for our servers?",
                  a: "Yes. Post-launch, we provide continuous technical assistance packages which cover container monitoring, regular database state checks, security audits, dependency updates, and responsive load-speed testing."
                },
                {
                  q: "Why should we invest in SEO services regularly?",
                  a: "SEO is a sustainable traffic strategy. Continuous optimization ensures your business ranks on organic searching without paying continuous cost-per-click charges. It boosts authority, expands site credibility, and yields consistent long-term leads."
                },
                {
                  q: "Do you design SaaS products and internal CRM software structures?",
                  a: "Absolutely. We are highly proficient in modular admin dashboards, nested data tables, inventory tracks, booking engines, CRM flows, and LMS portals designed to run lag-free."
                }
              ].map((faq, idx) => {
                const isOpen = expandedFaq === idx;
                // Alternating brand colours on hover and keyboard focus: green for the 1st, 3rd, 5th... question, blue for the
                // 2nd, 4th...; question text and chevron change together, then return to their default styling.
                const hoverTone = idx % 2 === 0
                  ? { text: 'group-hover/faq:text-accent group-focus-visible/faq:text-accent', ring: 'focus-visible:outline-accent' }
                  : { text: 'group-hover/faq:text-primary group-focus-visible/faq:text-primary', ring: 'focus-visible:outline-primary' };
                return (
                  <div key={idx} className="border border-gray-100 rounded-box-lg bg-gray-50/50 overflow-hidden shadow-sm">
                    <button
                      onClick={() => setExpandedFaq(isOpen ? null : idx)}
                      className={`group/faq w-full text-left py-5 px-6 md:px-8 flex items-center justify-between gap-4 font-bold text-dark text-base focus-visible:outline-2 focus-visible:-outline-offset-2 ${hoverTone.ring}`}
                    >
                      <span className={`leading-snug text-dark transition-colors duration-200 ${hoverTone.text}`}>{faq.q}</span>
                      <ChevronDown
                        className={`w-5 h-5 text-gray-400 transition-[transform,color] duration-300 flex-shrink-0 ${hoverTone.text} ${
                          isOpen ? 'rotate-180 text-primary' : ''
                        }`}
                      />
                    </button>

                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.25 }}
                        >
                          <div className="px-6 pb-6 md:px-8 text-sm text-gray-500 border-t border-gray-100 pt-3 leading-relaxed">
                            {faq.a}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>

          </div>
        </div>
      </section>

      <CTABottomSection />
     
    </main>
  );
}
