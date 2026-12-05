import EyebrowMark from '@/components/ui/EyebrowMark';

interface Props {
  service: any;
}

export default function MobileAppTemplate({
  service,
}: Props) {

  const acf = service?.acf || {};

  return (
    <main className="min-h-screen bg-black text-white">

      <section className="py-32">

        <div className="container-custom">

          <span className="text-[#1AB728] uppercase tracking-[0.2em] font-bold text-sm mb-6 block">
            <span className="inline-flex items-center gap-2.5">
              <EyebrowMark />
            {acf.hero_tag}
            </span>
          </span>

          <h1 className="text-6xl font-black mb-6">
            {acf.page_title}
          </h1>

          <p className="text-lg text-white/70 max-w-3xl">
            {acf.page_desc}
          </p>

        </div>

      </section>

    </main>
  );
}