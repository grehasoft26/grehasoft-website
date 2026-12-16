// import type { Metadata } from 'next';
// import { Poppins } from 'next/font/google';
// import '../styles/globals.css';
// import Navbar from '@/components/Navbar';
// import Footer from '@/components/Footer';
// import CustomCursor from '@/components/CustomCursor';
// import ScrollToTop from '@/components/ScrollToTop';
// import WhatsAppButton from '@/components/WhatsAppButton';

// const poppins = Poppins({
//   subsets: ['latin'],
//   weight: ['300', '400', '500', '600', '700'],
//   variable: '--font-sans',
// });

// export const metadata: Metadata = {
//   icons: {
//     icon: "/images/icon.png",
//   },

//   robots: {
//     index: true,
//     follow: true,
//   },
// };

// export default function RootLayout({
//   children,
// }: {
//   children: React.ReactNode;
// }) {
//   return (
//     <html lang="en" className={`${poppins.variable} scroll-smooth`} suppressHydrationWarning>
//       <body className="antialiased font-sans overflow-x-hidden" suppressHydrationWarning>
//         <CustomCursor />
//         <Navbar />
//         {children}
       
//        <ScrollToTop />
//       <WhatsAppButton />
      
//       </body>
//     </html>
//   );
// }
import type { Metadata } from 'next';
import { Poppins } from 'next/font/google';
import '../styles/globals.css';
import FooterWrapper from '@/components/FooterWrapper';
import Navbar from '@/components/Navbar';
import { getMenu } from '@/lib/backend-api';
import { getCtaData } from '@/lib/cta-data';
import { CtaDataProvider } from '@/components/CtaDataProvider';
import { getRobotsMetadata, SITE_URL } from '@/lib/seo';
import { sitewideJsonLd } from '@/lib/schema';
import JsonLd from '@/components/seo/JsonLd';
import GoogleAnalytics from '@/components/analytics/GoogleAnalytics';

import CustomCursor from '@/components/CustomCursor';
import ScrollToTop from '@/components/ScrollToTop';
import WhatsAppButton from '@/components/WhatsAppButton';

const poppins = Poppins({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-sans',
});

export const metadata: Metadata = {
  // Resolves relative metadata URLs; canonicals are set per page, never here,
  // so 404 pages and unknown URLs never inherit one.
  metadataBase: new URL(SITE_URL),

  icons: {
    icon: '/images/icon.png',
  },

  robots: getRobotsMetadata(),
};


export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [menu, cta] = await Promise.all([getMenu(), getCtaData()]);

  return (
    <html
      lang="en"
      className={`${poppins.variable} scroll-smooth`}
      suppressHydrationWarning
    >
      <body
        className="antialiased font-sans overflow-x-hidden"
        suppressHydrationWarning
      >
        {/* Sitewide Organization, LocalBusiness and WebSite: defined once here, referenced by page schemas. */}
        <JsonLd data={sitewideJsonLd()} />
        <GoogleAnalytics measurementId={process.env.NEXT_PUBLIC_GA_ID} />

        {/* <CustomCursor /> */}

        <Navbar initialMenu={menu} />

        <CtaDataProvider value={cta}>{children}</CtaDataProvider>
        <FooterWrapper />
        <ScrollToTop />
        <WhatsAppButton />
      </body>
    </html>
  );
}