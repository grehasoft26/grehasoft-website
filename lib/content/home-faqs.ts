/**
 * Homepage FAQ content (14 questions), in display order. Categories are the filter ids of components/FAQ.tsx.
 * The homepage FAQPage schema is generated from this same list, so the schema always matches the visible FAQs.
 */
export interface HomeFaq {
  id: number;
  category: 'company' | 'services' | 'support';
  question: string;
  answer: string;
}

export const HOME_FAQS: HomeFaq[] = [
  {
    id: 1,
    category: 'company',
    question: "What does Grehasoft do?",
    answer: "Grehasoft provides IT and digital services for businesses, including website development, e-commerce development, custom software, mobile applications, SEO, digital marketing, social media marketing, Google Ads, branding and graphic design. These services can be used individually or combined around a broader digital requirement.",
  },
  {
    id: 2,
    category: 'company',
    question: "Is Grehasoft an IT company in Kochi?",
    answer: "Yes. Grehasoft is an IT and digital services company based in Infopark, Kakkanad, Kochi, Kerala. The company provides website, software, mobile, e-commerce, SEO and digital marketing solutions for businesses.",
  },
  {
    id: 3,
    category: 'services',
    question: "What types of digital solutions does Grehasoft provide?",
    answer: "Grehasoft develops and supports business websites, e-commerce platforms, custom software, mobile applications, SEO strategies, digital marketing campaigns and creative brand assets. Its services cover technology, digital growth and creative requirements within one service ecosystem.",
  },
  {
    id: 4,
    category: 'services',
    question: "Does Grehasoft provide end-to-end IT and digital solutions?",
    answer: "Yes. Grehasoft can support different stages of a digital project, including strategy, UI/UX and product design, engineering and development, SEO, digital marketing, optimisation and ongoing technical support. The exact scope depends on the project's requirements.",
  },
  {
    id: 5,
    category: 'services',
    question: "Can I hire Grehasoft for only one service?",
    answer: "Yes. Businesses can engage Grehasoft for individual requirements such as website development, SEO, Google Ads, social media marketing, mobile app development, custom software or graphic design. Multiple services can also be combined when a project requires an integrated approach.",
  },
  {
    id: 6,
    category: 'services',
    question: "Does Grehasoft develop websites and e-commerce platforms?",
    answer: "Yes. Grehasoft develops business websites, WordPress websites, e-commerce platforms and custom web applications based on the project's requirements, customer journey, functionality and business objectives.",
  },
  {
    id: 7,
    category: 'services',
    question: "Does Grehasoft develop custom software and mobile applications?",
    answer: "Yes. Grehasoft develops custom software and mobile applications around business processes, workflows, customer requirements and specific functional needs. Projects can be planned around the required features, integrations and operational use cases.",
  },
  {
    id: 8,
    category: 'services',
    question: "Does Grehasoft provide SEO and digital marketing services?",
    answer: "Yes. Grehasoft provides SEO, social media marketing, Google Ads, Meta advertising, content marketing and related digital marketing services. SEO work can include technical optimisation, on-page optimisation, content strategy and local search optimisation.",
  },
  {
    id: 9,
    category: 'support',
    question: "How does Grehasoft approach a digital project?",
    answer: "Projects typically begin by understanding the business requirement, audience, existing digital presence and intended outcome. Depending on the scope, the process can move through strategy and architecture, UI/UX and product design, development, marketing, optimisation and ongoing support.",
  },
  {
    id: 10,
    category: 'company',
    question: "Does Grehasoft work with businesses outside Kochi?",
    answer: "Yes. Grehasoft is based in Kochi, Kerala and works with businesses across India and international markets. The type of support can vary by project, from website and software development to SEO, digital marketing and other digital services.",
  },
  {
    id: 11,
    category: 'company',
    question: "Does Grehasoft have its own software product?",
    answer: "Yes. Grehasoft has a flagship business management product, Grehasoft PMS. The platform is designed to help organisations manage operations, information and day-to-day workflows through connected digital tools.",
  },
  {
    id: 12,
    category: 'company',
    question: "What experience does Grehasoft have in IT and digital services?",
    answer: "Grehasoft has more than 10 years of IT and digital experience and has worked across website development, software, mobile applications, e-commerce, SEO, digital marketing and creative services. The website also presents selected client projects, case studies, testimonials and recognitions.",
  },
  {
    id: 13,
    category: 'company',
    question: "Where is Grehasoft located?",
    answer: "Grehasoft is based at Infopark Phase 1, Kakkanad, Kochi, Kerala, India. Its Kochi location supports businesses in Kerala while the company also works with businesses in other markets.",
  },
  {
    id: 14,
    category: 'company',
    question: "How can a business start a project with Grehasoft?",
    answer: "A business can contact Grehasoft with its project requirement, business objective and preferred service. The team can then understand the scope, discuss the required solution and determine the appropriate next steps for the project.",
  },
];
