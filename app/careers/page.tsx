import Navbar from '@/components/Navbar';
import PageHeader from '@/components/PageHeader';
import Footer from '@/components/Footer';
import CTABottomSection from '@/components/CTABottomSection';
import { getPage } from '@/lib/backend-api';
import EyebrowMark from '@/components/ui/EyebrowMark';
import { DEFAULT_CAREERS_BREADCRUMB, resolveCareersBreadcrumbLabel } from '@/lib/careers-breadcrumb';
import h2GradientStyles from '@/components/KochiIntroSection.module.css';
import { FILL_ON_DARK } from '@/components/service-sections/CtaLink';

const DEFAULT_CAREERS = {
  career_title: "Careers",
  career_desc: "Join our team of passionate professionals and build the future of software.",
  breadcrumb: DEFAULT_CAREERS_BREADCRUMB,
  why_tag: "WHY JOIN US",
  why_title: "We offer a work environment that inspires",
  why_highlight: "growth and innovation",
  feature1_title: "Flexible Hours",
  feature1_desc: "Work at your own pace and schedule to maintain work-life balance.",
  feature2_title: "Professional Growth",
  feature2_desc: "Get access to mentoring, training, and resources to build your career.",
  feature3_title: "Great Culture",
  feature3_desc: "Collaborate with talented, friendly people who support each other.",
  jobs_tag: "OPEN POSITIONS",
  jobs_title: "Explore our latest",
  jobs_highlight: "job opportunities",
  job1_title: "Frontend Developer",
  job1_type: "Full-time",
  job1_location: "Remote / Bangalore",
  job1_link: "mailto:hr@grehasoft.com",
  job2_title: "Fullstack Developer",
  job2_type: "Full-time",
  job2_location: "Remote / Bangalore",
  job2_link: "mailto:hr@grehasoft.com",
};

// Apply links come from WordPress (jobN_apply_link). Until one is set, send
// applicants to the contact form flagged for Careers (routed to hr@grehasoft.com).
const applyLinkProps = (link?: string) => {
  const href = link?.trim() || '/contact-us?type=careers';
  return /^https?:\/\//.test(href)
    ? { href, target: '_blank', rel: 'noopener noreferrer' }
    : { href };
};

export default async function CareersPage() {
  const page = await getPage('careers');
  const data = page?.acf || DEFAULT_CAREERS;

  return (
    <main className="min-h-screen">
      {/* <Navbar /> */}

      {/* HEADER (DYNAMIC) */}
      <PageHeader
        title={data.career_title}
        description={data.career_desc}
        breadcrumb={[{ name: resolveCareersBreadcrumbLabel(data.breadcrumb), href: '/careers' }]}
        titleSize="hub"
      />

      {/* Why Join Us Section */}
      {/* Compact spacing for this page (48 / 56px instead of section-padding). */}
      <section className="py-12 md:py-14 bg-white">
        <div className="container-custom">
          <div className="text-center max-w-3xl mx-auto mb-10 md:mb-12">
            <span className="text-accent font-semibold uppercase tracking-wider text-sm mb-3 block">
              <span className="inline-flex items-center gap-2.5">
                <EyebrowMark />
              {data.why_tag}
              </span>
            </span>

            <h2 className="text-[1.75rem] md:text-4xl lg:text-[2.5rem] font-black leading-[1.12] tracking-[-0.02em] text-balance">
              <span className={h2GradientStyles.h2GradientText}>
                {data.why_title}{' '}{data.why_highlight}
              </span>
            </h2>
          </div>

          {/* SAME DESIGN */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                title: data.feature1_title,
                desc: data.feature1_desc,
              },
              {
                title: data.feature2_title,
                desc: data.feature2_desc,
              },
              {
                title: data.feature3_title,
                desc: data.feature3_desc,
              },
            ].map((value, index) => (
              <div
                key={index}
                className="p-8 bg-gray-50 rounded-box-lg shadow-sm border border-gray-100 hover:shadow-xl transition-all duration-500"
              >
                <h3 className="text-2xl font-bold mb-3 text-[#1AB728]">
                  {value.title}
                </h3>
                <p className="text-text-gray leading-relaxed">
                  {value.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Open Positions Section */}
      <section className="py-12 md:py-14 bg-gray-50">
        <div className="container-custom">
          <div className="text-center max-w-3xl mx-auto mb-10 md:mb-12">
            <span className="text-accent font-semibold uppercase tracking-wider text-sm mb-3 block">
              <span className="inline-flex items-center gap-2.5">
                <EyebrowMark />
              {data.jobs_tag}
              </span>
            </span>

            <h2 className="text-[1.75rem] md:text-4xl lg:text-[2.5rem] font-black leading-[1.12] tracking-[-0.02em] text-balance">
              <span className={h2GradientStyles.h2GradientText}>
                {data.jobs_title}{' '}{data.jobs_highlight}
              </span>
            </h2>
          </div>

          {/* SAME CARD DESIGN */}
          <div className="grid grid-cols-1 gap-5">
            {[
              {
                title: data.job1_title,
                type: data.job1_type,
                location: data.job1_location,
                link: data.job1_apply_link || data.job1_link,
              },
              {
                title: data.job2_title,
                type: data.job2_type,
                location: data.job2_location,
                link: data.job2_apply_link || data.job2_link,
              },
              {
                title: data.job3_title,
                type: data.job3_type,
                location: data.job3_location,
                link: data.job3_apply_link || data.job3_link,
              },
              {
                title: data.job4_title,
                type: data.job4_type,
                location: data.job4_location,
                link: data.job4_apply_link || data.job4_link,
              },
            ]
              .filter(job => job.title) // remove empty jobs
              .map((position, index) => (
                <div
                  key={index}
                  className="p-6 md:p-8 bg-white rounded-box-lg shadow-sm border border-gray-100 flex flex-col md:flex-row items-center justify-between gap-5 hover:shadow-xl transition-all duration-500"
                >
                  <div>
                    <h3 className="text-2xl font-bold mb-2 text-dark">
                      {position.title}
                    </h3>
                    <p className="text-text-gray font-medium">
                      {position.type} • {position.location}
                    </p>
                  </div>

                  {/* APPLY BUTTON (DYNAMIC LINK) */}
                  <a
                    {...applyLinkProps(position.link)}
                    aria-label={`Apply for ${position.title}`}
                    className={`btn-primary ${FILL_ON_DARK} text-white shadow-[0_10px_24px_-10px_rgb(7_83_246/0.65)] transition-all duration-300 hover:-translate-y-0.5 hover:brightness-125 hover:shadow-[0_16px_30px_-12px_rgb(7_83_246/0.85)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none motion-reduce:hover:translate-y-0`}
                  >
                    Apply Now
                  </a>
                </div>
              ))}
          </div>
        </div>
      </section>

      <CTABottomSection />
     
    </main>
  );
}