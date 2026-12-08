import { CircleCheck } from 'lucide-react';
import type { LeadGenerationContent } from '@/types/lead-generation';
import { SectionHeading } from '@/components/service-sections/SectionHeader';

interface Props {
  overseas: LeadGenerationContent['overseas'];
}

export default function OverseasSection({ overseas }: Props) {
  return (
    <section aria-labelledby="lead-overseas-title" className="py-10 md:py-14 bg-[#F6F8FD]">
      <div className="container-custom">
        <header className="w-full max-w-none text-left">
          <SectionHeading id="lead-overseas-title" tone="light" className="w-full max-w-none text-left">
            {overseas.title}
          </SectionHeading>
          <p className="mt-4 w-full max-w-none text-left text-[15.5px] leading-[1.72] text-text-gray md:text-base">
            {overseas.body}
          </p>
        </header>

        <div className="mt-6 w-full rounded-[20px] border border-dark/[0.08] bg-white px-6 py-5 shadow-[0_10px_28px_-22px_rgba(5,4,74,0.18)] md:px-7 md:py-6">
          <h3 className="mb-4 text-base font-bold text-dark md:text-lg">{overseas.commitmentsTitle}</h3>
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {overseas.commitments.map((commitment) => (
              <li
                key={commitment}
                className="flex items-center gap-2.5 rounded-xl border border-dark/[0.06] bg-[#F6F8FD] px-4 py-3 text-[15px] font-medium text-dark"
              >
                <CircleCheck
                  aria-hidden="true"
                  className="h-5 w-5 shrink-0 text-[#1AB728]"
                />
                <span>{commitment}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
