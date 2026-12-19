'use client';

import PageHeader from '@/components/PageHeader';
import CTABottomSection from '@/components/CTABottomSection';
import { motion } from 'motion/react';
import Footer from '@/components/Footer';
import h2GradientStyles from '@/components/KochiIntroSection.module.css';

export default function TermsPage() {
  return (
    <main className="min-h-screen">
      <PageHeader
        title="Terms of Service"
        description="Please read these terms carefully before using our services."
        breadcrumb={[
          { name: 'Home', href: '/' },
          { name: 'Terms of Service', href: '/terms' },
        ]}
      />

      <section className="bg-white py-8 sm:py-10 md:py-14">
        <div className="container-custom">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="max-w-4xl mx-auto bg-white rounded-[22px] shadow-[-6px_14px_38px_rgba(7,83,246,0.075),8px_20px_48px_rgba(26,183,40,0.055),0_2px_14px_rgba(5,4,74,0.045)] p-5 sm:p-8 lg:p-12"
          >
            <div className="prose prose-lg max-w-none text-text-gray leading-relaxed break-words">
              <h2 className={`text-2xl sm:text-3xl font-bold mb-4 sm:mb-6 ${h2GradientStyles.h2GradientText}`}>Introduction</h2>
              <p className="mb-8">
                Welcome to Grehasoft. These terms and conditions outline the rules and regulations for the use of Grehasoft's Website, located at www.grehasoft.com. By accessing this website we assume you accept these terms and conditions. Do not continue to use Grehasoft if you do not agree to take all of the terms and conditions stated on this page.
              </p>

              <h2 className={`text-2xl sm:text-3xl font-bold mb-4 sm:mb-6 ${h2GradientStyles.h2GradientText}`}>Intellectual Property Rights</h2>
              <p className="mb-8">
                Other than the content you own, under these Terms, Grehasoft and/or its licensors own all the intellectual property rights and materials contained in this Website. You are granted limited license only for purposes of viewing the material contained on this Website.
              </p>

              <h2 className={`text-2xl sm:text-3xl font-bold mb-4 sm:mb-6 ${h2GradientStyles.h2GradientText}`}>Restrictions</h2>
              <p className="mb-4">You are specifically restricted from all of the following:</p>
              <ul className="list-disc pl-6 mb-8 space-y-2">
                <li>Publishing any Website material in any other media;</li>
                <li>Selling, sublicensing and/or otherwise commercializing any Website material;</li>
                <li>Publicly performing and/or showing any Website material;</li>
                <li>Using this Website in any way that is or may be damaging to this Website;</li>
                <li>Using this Website in any way that impacts user access to this Website;</li>
                <li>Using this Website contrary to applicable laws and regulations, or in any way may cause harm to the Website, or to any person or business entity;</li>
                <li>Engaging in any data mining, data harvesting, data extracting or any other similar activity in relation to this Website;</li>
                <li>Using this Website to engage in any advertising or marketing.</li>
              </ul>

              <h2 className={`text-2xl sm:text-3xl font-bold mb-4 sm:mb-6 ${h2GradientStyles.h2GradientText}`}>Your Content</h2>
              <p className="mb-8">
                In these Website Standard Terms and Conditions, "Your Content" shall mean any audio, video text, images or other material you choose to display on this Website. By displaying Your Content, you grant Grehasoft a non-exclusive, worldwide irrevocable, sub licensable license to use, reproduce, adapt, publish, translate and distribute it in any and all media.
              </p>

              <h2 className={`text-2xl sm:text-3xl font-bold mb-4 sm:mb-6 ${h2GradientStyles.h2GradientText}`}>No Warranties</h2>
              <p className="mb-8">
                This Website is provided "as is," with all faults, and Grehasoft express no representations or warranties, of any kind related to this Website or the materials contained on this Website. Also, nothing contained on this Website shall be interpreted as advising you.
              </p>

              <h2 className={`text-2xl sm:text-3xl font-bold mb-4 sm:mb-6 ${h2GradientStyles.h2GradientText}`}>Limitation of Liability</h2>
              <p className="mb-8">
                In no event shall Grehasoft, nor any of its officers, directors and employees, be held liable for anything arising out of or in any way connected with your use of this Website whether such liability is under contract. Grehasoft, including its officers, directors and employees shall not be held liable for any indirect, consequential or special liability arising out of or in any way related to your use of this Website.
              </p>

              <h2 className={`text-2xl sm:text-3xl font-bold mb-4 sm:mb-6 ${h2GradientStyles.h2GradientText}`}>Contact Us</h2>
              <p className="mb-0">
                If you have any questions about these Terms of Service, please contact us at info@grehasoft.com.
              </p>
            </div>
          </motion.div>
        </div>
      </section>

      <CTABottomSection />
   
    </main>
  );
}
