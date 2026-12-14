'use client';

import PageHeader from '@/components/PageHeader';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Activity,
  Layers,
  Clock,
  Users,
  FileText,
  TrendingUp,
  Server,
  BarChart3,
  Check,
  Zap,
  Building2,
  Globe,
  Briefcase,
  Rocket,
} from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import EyebrowMark from '@/components/ui/EyebrowMark';
import { SECTION_H2_CLASS } from '@/components/service-sections/SectionHeader';
import { HOME_BUTTON_GRADIENT } from '@/components/home/buttonStyles';
import introStyles from '@/components/KochiIntroSection.module.css';

const features = [
  {
    title: 'Real-Time Workforce Monitoring',
    description: 'Monitor employee activities live with intelligent workforce tracking and operational visibility. Managers can view active users, idle staff, tracking status, and ongoing work sessions in real time.',
    icon: Activity,
  },
  {
    title: 'Project Management System',
    description: 'Manage projects efficiently with task assignment, progress tracking, deadlines, milestones, and team collaboration features designed for modern workflows.',
    icon: Layers,
  },
  {
    title: 'Employee Activity Tracking',
    description: 'Track employee productivity, application usage, work duration, and active sessions to improve operational efficiency and accountability.',
    icon: Clock,
  },
  {
    title: 'CRM Management',
    description: 'Handle client management, lead tracking, communication workflows, and customer relationship operations from a centralized CRM module.',
    icon: Users,
  },
  {
    title: 'HR & Document Management',
    description: 'Store and manage employee records, HR documents, attendance workflows, onboarding files, and organizational resources securely.',
    icon: FileText,
  },
  {
    title: 'Finance & Operations',
    description: 'Simplify finance management, operational activities, approvals, and internal business workflows through an integrated management system.',
    icon: TrendingUp,
  },
  {
    title: 'Infrastructure Monitoring',
    description: 'Monitor organizational infrastructure and internal systems with centralized operational visibility and reporting tools.',
    icon: Server,
  },
  {
    title: 'Live Analytics Dashboard',
    description: 'Access real-time reports, workforce statistics, productivity insights, employee status monitoring, and operational analytics through an intuitive dashboard.',
    icon: BarChart3,
  },
];

const benefits = [
  'Centralized business management platform',
  'Real-time employee tracking & monitoring',
  'Improved workforce productivity',
  'Smart operational visibility',
  'Efficient project coordination',
  'Scalable for growing organizations',
  'Secure and user-friendly interface',
  'Designed for modern business workflows',
];

const useCases = [
  { name: 'IT Companies', icon: Server },
  { name: 'Software Development Firms', icon: Rocket },
  { name: 'Digital Agencies', icon: Globe },
  { name: 'Remote Teams', icon: Users },
  { name: 'Corporate Offices', icon: Building2 },
  { name: 'Startup Companies', icon: Zap },
  { name: 'Project-Based Organizations', icon: Briefcase },
  { name: 'Service Businesses', icon: TrendingUp },
];

/* Shared treatments, matching the homepage and the service pages. */

/** The homepage eyebrow pill: blue tint, thin border, the brand mark and a green uppercase label. */
function Eyebrow({ children, className = '' }: { children: string; className?: string }) {
  return (
    <p className={`inline-flex items-center gap-2 px-3 py-1 bg-primary/10 border border-primary/20 rounded-full mb-3 ${className}`}>
      <EyebrowMark />
      <span className="text-xs font-bold text-accent uppercase tracking-widest">{children}</span>
    </p>
  );
}

/** Body copy: 16px, 18px from md, in the site's readable grey. */
const BODY = 'text-base md:text-lg text-text-gray leading-relaxed';
/** Light card: 18px radius, one border, soft shadow that deepens on hover (no lift, no extra ring). */
const CARD = 'bg-white rounded-box-lg border border-gray-100 shadow-sm hover:shadow-md transition-shadow duration-300';
/** Icon tiles alternate the brand blue and green, on their light tints. */
const tileTone = (index: number) => (index % 2 === 0 ? 'bg-primary/10 text-primary' : 'bg-accent/10 text-accent');
/** The homepage PMS section's buttons: blue-to-green primary and, on navy, the outlined navy-to-blue secondary. */
const BLUE_GREEN_BUTTON =
  'btn-accent w-full sm:w-auto whitespace-nowrap gap-2 bg-[linear-gradient(90deg,#0753f6_0%,#0753f6_52%,#1ab728_88%,#1ab728_100%)] text-white shadow-[0_10px_24px_-10px_rgb(7_83_246/0.65)] transition-all duration-300 hover:-translate-y-0.5 hover:brightness-125 hover:shadow-[0_16px_30px_-12px_rgb(7_83_246/0.85)]';
const NAVY_SECONDARY_BUTTON = `group inline-flex w-full sm:w-auto whitespace-nowrap items-center justify-center gap-2 rounded-full border border-white bg-clip-padding px-8 py-[11px] font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${HOME_BUTTON_GRADIENT}`;

export default function PMSPage() {
  return (
    <main className="min-h-screen bg-[#fafafa]">
      <PageHeader
        title="Smart Project & Workforce Management Software"
        titleSize="product"
        compact
        description="Grehasoft PMS is an advanced Project Management and Workforce Monitoring System designed to help businesses manage projects, teams, employee productivity, and operational workflows from a single platform. "
        breadcrumb={[
          { name: 'Products', href: '/products' },
          { name: 'Grehasoft PMS', href: '/products/pms' },
        ]}
      />

      {/* Short Introduction Section */}
      <section className="section-padding bg-white relative overflow-hidden">
        <div className="container-custom">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <motion.div
              initial={{ opacity: 0, y: 25 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              className="lg:col-span-7"
            >
              <Eyebrow>Intelligent Business Hub</Eyebrow>
              <h2 className={`${SECTION_H2_CLASS} mb-4`}>
                <span className={introStyles.h2GradientText}>Empower Your Business with Next-Gen PMS</span>
              </h2>
              <p className={`${BODY} mb-7`}>
                Grehasoft PMS empowers businesses with intelligent project management, employee activity tracking, live workforce monitoring, CRM operations, HR documentation, financial workflows, and operational control tools. The platform helps organizations improve productivity, transparency, accountability, and team collaboration through real-time monitoring and automation.
              </p>

              <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
                {/* The homepage's two button gradients: navy-to-blue (its primary) and blue-to-green (the PMS CTA). */}
                <Link href="/contact-us" className={`btn-primary gap-2 ${HOME_BUTTON_GRADIENT}`}>
                  Schedule demo <ArrowRight aria-hidden="true" className="w-5 h-5" />
                </Link>
                <a href="#features" className={BLUE_GREEN_BUTTON}>
                  Explore Features
                </a>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.7 }}
              className="lg:col-span-5 relative pb-6 sm:pb-0"
            >
              {/* Shown whole at its own proportions (no crop); loads eagerly as the largest image near the top. */}
              <div className="rounded-box-lg overflow-hidden shadow-2xl border border-gray-100">
                <Image
                  src="/images/pms7.png"
                  alt="Grehasoft PMS Smart Team Board"
                  width={1508}
                  height={1043}
                  sizes="(max-width: 1023px) 100vw, 480px"
                  loading="eager"
                  className="block h-auto w-full"
                />
              </div>
              {/* Floating stat card: inside the frame on phones, overhanging it from sm (by less while it is full width). */}
              <div className="absolute bottom-0 left-3 sm:-bottom-6 sm:-left-3 lg:-left-6 bg-white p-4 sm:p-5 rounded-box-lg shadow-xl flex items-center gap-3 sm:gap-4 border border-gray-100 max-w-[calc(100%-1.5rem)] sm:max-w-sm">
                <div className="w-11 h-11 sm:w-12 sm:h-12 bg-accent rounded-box-sm flex items-center justify-center text-white shadow-md flex-shrink-0">
                  <Activity aria-hidden="true" className="w-6 h-6 animate-pulse" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-dark">Live Work Session</h4>
                  <p className="text-xs text-text-gray mt-0.5">Real-time activity active</p>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Key Features Section */}
      <section id="features" className="section-padding bg-gray-50/50">
        <div className="container-custom">
          <div className="text-center max-w-4xl mx-auto mb-8 md:mb-10">
            <Eyebrow>Platform Features</Eyebrow>
            <h2 className={`${SECTION_H2_CLASS} mb-3`}>
              <span className={introStyles.h2GradientText}>Comprehensive Enterprise Key Features</span>
            </h2>
            <p className={`${BODY} max-w-[55rem] mx-auto`}>
              Achieve absolute visibility over projects and operational activities through powerful integrated features.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            {features.map((feature, index) => {
              const IconComponent = feature.icon;
              return (
                <motion.div
                  key={feature.title}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: index * 0.05 }}
                  className={`${CARD} p-[18px] md:p-5 group`}
                >
                  {/* Icon and heading side by side (heading centred on the icon), description below. */}
                  <div className="flex items-center gap-4 mb-2">
                    <div className="w-11 h-11 shrink-0 rounded-box-sm bg-primary/10 text-primary flex items-center justify-center group-hover:bg-primary group-hover:text-white transition-colors duration-300">
                      <IconComponent aria-hidden="true" className="w-[18px] h-[18px]" />
                    </div>
                    {/* 16px in the narrow four-column cards (xl) so every title fits in two lines beside its icon. */}
                    <h3 className="text-lg xl:text-base font-bold text-accent leading-snug group-hover:text-primary transition-colors">
                      {feature.title}
                    </h3>
                  </div>
                  <p className="text-text-gray text-sm leading-relaxed">
                    {feature.description}
                  </p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Why Choose Section */}
      <section className="section-padding bg-white relative overflow-hidden">
        <div className="container-custom">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <motion.div
              initial={{ opacity: 0, x: -25 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              className="lg:col-span-5 relative lg:self-stretch"
            >
              {/* Portrait screenshot shown whole (object-contain, never cropped). Stacked: its own proportions, up to
                  448px wide. From lg the frame takes its height from the text column (it is out of flow, so the text sets
                  the row height) and its width from the screenshot's ratio, capped at the column; any leftover is the
                  screenshot's own navy. */}
              <div className="relative mx-auto w-full max-w-md aspect-[1054/1492] rounded-box-lg overflow-hidden shadow-xl bg-dark lg:absolute lg:inset-y-0 lg:left-0 lg:mx-0 lg:w-auto lg:max-w-full">
                <Image
                  src="/images/pms5.png"
                  alt="Modern workplace productivity"
                  fill
                  sizes="(max-width: 1023px) 448px, 400px"
                  className="object-contain"
                />
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 25 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              className="lg:col-span-7"
            >
              <Eyebrow>Why Grehasoft PMS</Eyebrow>
              <h2 className={`${SECTION_H2_CLASS} mb-4`}>
                <span className={introStyles.h2GradientText}>Why Businesses Choose Grehasoft PMS</span>
              </h2>
              <p className={`${BODY} mb-6`}>
                Empower your operational control, eliminate modern workplace inefficiencies, and build an accountable culture built on pure clarity and intelligent automation.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {benefits.map((benefit, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 10 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: i * 0.05 }}
                    className="flex items-start gap-3 bg-gray-50/50 p-4 rounded-box-sm border border-gray-100 hover:bg-gray-50 hover:border-gray-200 transition-colors"
                  >
                    <div className="w-6 h-6 rounded-full bg-accent/10 text-accent flex items-center justify-center flex-shrink-0 mt-0.5">
                      <Check aria-hidden="true" className="w-3.5 h-3.5" />
                    </div>
                    <span className="font-semibold text-dark text-sm leading-tight">{benefit}</span>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Customized CTA Section */}
      <section className="section-padding bg-white overflow-hidden">
        <div className="container-custom">
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
            className="relative rounded-box-lg bg-dark p-6 sm:p-8 lg:p-10 overflow-hidden shadow-2xl border border-white/10"
          >
            {/* Ambient Background Glows using brand colors */}
            <div className="absolute top-0 right-0 w-[450px] h-[450px] bg-primary/15 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3 pointer-events-none" />
            <div className="absolute bottom-0 left-0 w-[350px] h-[350px] bg-accent/10 rounded-full blur-3xl translate-y-1/3 -translate-x-1/4 pointer-events-none" />

            {/* Split layout */}
            <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">

              {/* Left Column: Premium Simulated PMS Dashboard Panel using brand colors */}
              <div className="lg:col-span-12 xl:col-span-5 order-2 lg:order-1 lg:mx-auto xl:mx-0 w-full max-w-lg xl:max-w-none">
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: 15 }}
                  whileInView={{ opacity: 1, scale: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.6, delay: 0.2 }}
                  className="bg-white/[0.03] border border-white/10 rounded-box-lg p-5 sm:p-6 shadow-xl backdrop-blur-md relative"
                >
                  {/* Top Panel Actions */}
                  {/* Each label stays on one line; on the narrowest phones the status pill moves under the title. */}
                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-white/5 pb-4 mb-4">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-accent animate-pulse" />
                      <span className="text-xs font-bold text-slate-300 uppercase tracking-widest whitespace-nowrap">Workforce Monitor</span>
                    </div>
                    <div className="px-2.5 py-0.5 rounded-full bg-accent/10 text-accent text-[12px] sm:text-[10px] font-black tracking-wider uppercase whitespace-nowrap">
                      LIVE ACTIVE
                    </div>
                  </div>

                  {/* Operational Stats list */}
                  <div className="space-y-3.5">
                    {/* Stat Item 1 */}
                    <div className="flex items-center justify-between p-3 bg-white/[0.02] border border-white/5 rounded-box-sm">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-box-xs bg-primary/10 flex items-center justify-center text-primary">
                          <Users aria-hidden="true" className="w-4.5 h-4.5" />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-white">Active Staff Sessions</p>
                          <p className="text-[12px] sm:text-[10px] text-slate-400">Automatic activity polling</p>
                        </div>
                      </div>
                      <span className="shrink-0 whitespace-nowrap text-sm font-black text-white">24 / 24</span>
                    </div>

                    {/* Stat Item 2 */}
                    <div className="flex items-center justify-between p-3 bg-white/[0.02] border border-white/5 rounded-box-sm">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-box-xs bg-accent/10 flex items-center justify-center text-accent">
                          <Activity aria-hidden="true" className="w-4.5 h-4.5" />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-white">Workplace Productivity</p>
                          <p className="text-[12px] sm:text-[10px] text-slate-400">Average team efficiency</p>
                        </div>
                      </div>
                      <span className="shrink-0 whitespace-nowrap text-sm font-black text-accent">98.4%</span>
                    </div>

                    {/* Stat Item 3 */}
                    <div className="flex items-center justify-between p-3 bg-white/[0.02] border border-white/5 rounded-box-sm">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-box-xs bg-primary/10 flex items-center justify-center text-primary">
                          <Layers aria-hidden="true" className="w-4.5 h-4.5" />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-white">Sprint Roadmap Velocity</p>
                          <p className="text-[12px] sm:text-[10px] text-slate-400">Project tasks completed</p>
                        </div>
                      </div>
                      <span className="shrink-0 whitespace-nowrap text-sm font-black text-white">94%</span>
                    </div>
                  </div>

                  {/* Small floating activity radar snippet */}
                  <div className="absolute -bottom-4 right-3 sm:-right-4 bg-dark border border-white/10 p-3 rounded-box-sm shadow-lg flex items-center gap-2 text-[12px] sm:text-[10px] text-slate-300">
                    <Clock aria-hidden="true" className="w-3.5 h-3.5 text-accent animate-spin" style={{ animationDuration: '4s' }} />
                    <span>Real-time Syncing Now</span>
                  </div>
                </motion.div>
              </div>

              {/* Right Column: Key Content Messaging & Button */}
              <div className="lg:col-span-12 xl:col-span-7 order-1 lg:order-2 text-center xl:text-left">
                <Eyebrow>Grow Productive Today</Eyebrow>

                <h2 className={`${SECTION_H2_CLASS} text-white mb-4`}>
                  Transform Your Business Operations with Grehasoft PMS
                </h2>

                <p className="text-base md:text-lg text-white/70 leading-relaxed mb-7 max-w-2xl mx-auto xl:mx-0">
                  Streamline projects, monitor workforce productivity, manage clients, and optimize operations using one powerful business management platform.
                </p>

                <div className="flex flex-col sm:flex-row items-center justify-center xl:justify-start gap-3 sm:gap-4">
                  <Link href="/contact-us" className={BLUE_GREEN_BUTTON}>
                    Get Started Today
                    <ArrowRight aria-hidden="true" className="w-5 h-5" />
                  </Link>
                  <a href="#features" className={NAVY_SECONDARY_BUTTON}>
                    Explore Features
                    <ArrowRight aria-hidden="true" className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-0.5" />
                  </a>
                </div>
              </div>

            </div>
          </motion.div>
        </div>
      </section>

      {/* Use Cases Section */}
      <section className="section-padding bg-gray-50/50">
        <div className="container-custom">
          <div className="text-center max-w-4xl mx-auto mb-8 md:mb-10">
            <Eyebrow>Use Cases</Eyebrow>
            <h2 className={`${SECTION_H2_CLASS} mb-3`}>
              <span className={introStyles.h2GradientText}>Designed For Every Growing Industry</span>
            </h2>
            <p className={`${BODY} max-w-[55rem] mx-auto`}>
              Grehasoft PMS features flexible workflows configurable to support a wide range of specialized use cases.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5">
            {useCases.map((useCase, index) => {
              const IconComponent = useCase.icon;
              return (
                <motion.div
                  key={useCase.name}
                  initial={{ opacity: 0, scale: 0.95 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.4, delay: index * 0.05 }}
                  className={`${CARD} p-5 flex items-center gap-4`}
                >
                  <div className={`w-12 h-12 rounded-box-sm ${tileTone(index)} flex items-center justify-center flex-shrink-0`}>
                    <IconComponent aria-hidden="true" className="w-6 h-6" />
                  </div>
                  <span className="font-bold text-dark text-sm tracking-tight leading-snug">
                    {useCase.name}
                  </span>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>
    </main>
  );
}
