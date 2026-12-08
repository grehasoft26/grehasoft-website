import type { LeadGenerationContent } from '@/types/lead-generation';
import { Eyebrow, SectionHeading } from '@/components/service-sections/SectionHeader';
import RichText from './RichText';
import SolutionsAccordion from './SolutionsAccordion';

interface Props {
  solutions: LeadGenerationContent['solutions'];
}

export default function SolutionsSection({ solutions }: Props) {
  return (
    <section
      id={solutions.id}
      aria-labelledby="lead-solutions-title"
      className="py-10 md:py-14 scroll-mt-20 bg-gray-50"
    >
      <div className="container-custom">
        <header className="w-full max-w-none text-left">
          <Eyebrow tone="light" className="uppercase">
            {solutions.eyebrow}
          </Eyebrow>
          <SectionHeading id="lead-solutions-title" tone="light" className="w-full max-w-none text-left">
            {solutions.title}
          </SectionHeading>
          <div className="mt-4 w-full max-w-none space-y-3 text-[15px] leading-[1.7] text-text-gray md:text-base">
            <p>
              <RichText value={solutions.intro} />
            </p>
            <p>
              <RichText value={solutions.closing} />
            </p>
          </div>
        </header>

        <div className="mt-6 w-full md:mt-7">
          <SolutionsAccordion items={solutions.items} />
        </div>
      </div>
    </section>
  );
}
