'use client';

import PageHeader from '@/components/PageHeader';
import CTABottomSection from '@/components/CTABottomSection';
import { motion } from 'motion/react';
import Footer from '@/components/Footer';
import h2GradientStyles from '@/components/KochiIntroSection.module.css';

export default function PrivacyPage() {
  return (
    <main className="min-h-screen">
      <PageHeader
        title="Privacy Policy"
        description="Your privacy is important to us. Learn how we handle your data."
        breadcrumb={[
          { name: 'Home', href: '/' },
          { name: 'Privacy Policy', href: '/privacy' },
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
                At Grehasoft, we are committed to protecting your privacy and ensuring that your personal information is handled in a safe and responsible manner. This Privacy Policy outlines how we collect, use, and safeguard your data when you visit our website or use our services.
              </p>

              <h2 className={`text-2xl sm:text-3xl font-bold mb-4 sm:mb-6 ${h2GradientStyles.h2GradientText}`}>Information We Collect</h2>
              <p className="mb-4">We may collect the following types of information:</p>
              <ul className="list-disc pl-6 mb-8 space-y-2">
                <li>Personal Identification Information (Name, email address, phone number, etc.)</li>
                <li>Usage Data (IP address, browser type, pages visited, etc.)</li>
                <li>Cookies and Tracking Technologies</li>
              </ul>

              <h2 className={`text-2xl sm:text-3xl font-bold mb-4 sm:mb-6 ${h2GradientStyles.h2GradientText}`}>How We Use Your Information</h2>
              <p className="mb-4">We use the collected information for various purposes, including:</p>
              <ul className="list-disc pl-6 mb-8 space-y-2">
                <li>To provide and maintain our services</li>
                <li>To notify you about changes to our services</li>
                <li>To provide customer support</li>
                <li>To gather analysis or valuable information so that we can improve our services</li>
                <li>To monitor the usage of our services</li>
                <li>To detect, prevent and address technical issues</li>
              </ul>

              <h2 className={`text-2xl sm:text-3xl font-bold mb-4 sm:mb-6 ${h2GradientStyles.h2GradientText}`}>Data Security</h2>
              <p className="mb-8">
                The security of your data is important to us, but remember that no method of transmission over the Internet, or method of electronic storage is 100% secure. While we strive to use commercially acceptable means to protect your personal data, we cannot guarantee its absolute security.
              </p>

              <h2 className={`text-2xl sm:text-3xl font-bold mb-4 sm:mb-6 ${h2GradientStyles.h2GradientText}`}>Changes to This Privacy Policy</h2>
              <p className="mb-8">
                We may update our Privacy Policy from time to time. We will notify you of any changes by posting the new Privacy Policy on this page. You are advised to review this Privacy Policy periodically for any changes.
              </p>

              <h2 className={`text-2xl sm:text-3xl font-bold mb-4 sm:mb-6 ${h2GradientStyles.h2GradientText}`}>Contact Us</h2>
              <p className="mb-0">
                If you have any questions about this Privacy Policy, please contact us at info@grehasoft.com.
              </p>
            </div>
          </motion.div>
        </div>
      </section>

      <CTABottomSection />
    
    </main>
  );
}
