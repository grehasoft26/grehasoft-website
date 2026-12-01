/**
 * Website Design service page: local section data for the Phase B preview (/website-design-new).
 *
 * Source: the approved Website Design content document. Copy is kept as written, except the approved edits:
 * brief-style phrases rewritten as natural page copy, no founding year (neutral wording until verified), and one FAQ
 * question normalised to sentence case. Rows use the planned ACF Flexible Content shape (`acf_fc_layout`,
 * `section_settings`, repeaters, ACF link objects) so Phase C can load the same structure from WordPress.
 * Icons are Lucide names chosen for presentation only.
 */
export const websiteDesignSections: unknown[] = [
  // 1. HERO BANNER
  {
    acf_fc_layout: 'service_hero',
    section_settings: { background: 'navy', variant: 'split-visual', cta: { title: 'Discuss Your Website Project', url: '/contact-us' } },
    h1: 'Website Design Company in Kochi, Kerala',
    subtitle: 'Responsive, SEO-ready websites designed around your brand, customers and business goals',
    visual: { illustration: 'website-design-hero', label: 'Illustration of a responsive website layout on desktop and mobile screens' },
    breadcrumb: [
      { title: 'Home', url: '/' },
      { title: 'Services', url: '/services' },
      { title: 'Website Design', url: '/website-design' },
    ],
  },

  // 2. WEB DESIGN STRATEGY
  {
    acf_fc_layout: 'intro_split',
    section_settings: {
      section_id: 'website-design-strategy', eyebrow: 'Web Design Strategy', heading: 'Website Design Built Around Your Business and Your Customers',
      background: 'white', variant: 'visual-right', cta: { title: 'Discuss Your Website Project', url: '/contact-us' },
    },
    visual: { illustration: 'website-workspace', label: 'Illustration of a website design workspace: a laptop and a phone showing the same business website, surrounded by strategy and planning, UI/UX design, development, SEO optimisation and responsive design' },
    body: [
      'A website design company in Kochi should do more than create an attractive interface. A business website needs to explain what the company offers, make important information easy to find, work smoothly across devices and guide visitors towards a relevant next step. Grehasoft combines website strategy, UI/UX design, responsive layouts and SEO-ready content structure to create websites built around real business objectives.',
      'From business and corporate websites to eCommerce stores, landing pages and redesign projects, each website is planned around the business model, target audience, content requirements and customer journey. The aim is to create a clear digital experience for visitors while giving the business a practical foundation for future growth.',
    ],
  },

  // 3. WEB DESIGN SOLUTIONS
  {
    acf_fc_layout: 'card_grid',
    section_settings: {
      section_id: 'custom-website-design', eyebrow: 'Web Design Solutions', heading: 'Custom Website Design for Different Business Goals', background: 'tint', variant: 'showcase',
      intro: 'A website should reflect how a business operates and how its customers look for information. Page structure, navigation, content hierarchy and calls to action need to support the purpose of the website rather than follow the same template for every business. Grehasoft provides custom website design services for startups, small and medium businesses, established companies and organisations with different website requirements.',
    },
    visual: { illustration: 'website-showcase', label: 'Illustration of a business website shown on a laptop and adapted for a smartphone, with floating interface elements' },
    items: [
      { icon: 'Building2', title: 'Business Website Design', text: 'A business website should make it easy for visitors to understand the company, its services, locations and ways to make an enquiry. We create clear page structures, intuitive navigation and responsive layouts that help visitors find relevant information.' },
      { icon: 'Landmark', title: 'Corporate Website Design', text: 'Corporate websites often need to present multiple services, business areas, industries, capabilities and company information. A structured information architecture helps organise these areas while maintaining consistent navigation.' },
      { icon: 'Rocket', title: 'Startup Website Design', text: 'Startups need to communicate their offering clearly while allowing room for future expansion. Flexible website structures can accommodate additional services, resources, case studies and business information as the company develops.' },
      { icon: 'Handshake', title: 'Service Business Website Design', text: 'Service businesses need to answer practical customer questions before an enquiry is made. Service pages can bring together the offering, relevant information, process and next step in a clear user journey.' },
      { icon: 'MousePointerClick', title: 'Landing Page Design', text: 'Landing pages can be structured around a specific goal such as lead generation, advertising campaigns, registrations, launches or enquiries. The layout keeps attention on the message and action relevant to the campaign.' },
    ],
  },

  // 4. WHAT YOU GET
  {
    acf_fc_layout: 'card_grid',
    section_settings: {
      section_id: 'website-design-deliverables', eyebrow: 'What You Get', heading: 'What Your Website Design Project Can Include', background: 'white', variant: 'checklist',
      intro: 'A website design project can cover more than the visual appearance of individual pages. Depending on the project scope, the work can include the structure, user experience, responsive behaviour and design elements needed to create a consistent website.',
    },
    items: [
      { title: 'Website Sitemap and Structure', text: 'A planned page hierarchy helps organise the main website sections, services and supporting information.' },
      { title: 'UI/UX Design', text: 'Layouts, navigation, content hierarchy and interface elements are considered around usability and the intended visitor journey.' },
      { title: 'Responsive Design', text: 'Pages are planned to adapt across smartphones, tablets, laptops and desktop screens.' },
      { title: 'Content Presentation', text: 'Services, products, company information and supporting resources can be structured so important information is easier to scan and understand.' },
      { title: 'SEO-Ready Structure', text: 'Website design can account for heading hierarchy, page relationships, internal linking, descriptive URLs and other foundational search requirements.' },
      { title: 'Design-to-Development Handoff', text: "Design assets and specifications can be prepared for implementation according to the project's development workflow." },
    ],
  },

  // 5. RESPONSIVE EXPERIENCES
  {
    acf_fc_layout: 'media_features',
    section_settings: { section_id: 'responsive-website-design', eyebrow: 'Responsive Experiences', heading: 'Responsive Website Design for Mobile, Tablet and Desktop', background: 'tint', variant: 'annotated' },
    body: [
      "Responsive website design allows a website's layout and interface to adapt to different screen sizes while maintaining usability and consistency. Visitors may access a business through smartphones, tablets, laptops or desktop computers, so important content and actions need to remain practical across devices.",
      'Grehasoft considers responsive behaviour during the design process, including navigation, typography, images, spacing, buttons, forms and content hierarchy.',
    ],
    visual: { illustration: 'responsive-devices', label: 'Illustration of the same website adapting across desktop, tablet and mobile screens' },
    items: [
      { icon: 'Smartphone', title: 'Mobile-Friendly Website Design', text: 'Mobile visitors need readable content, accessible navigation and controls that are comfortable to use on smaller screens.' },
      { icon: 'Monitor', title: 'Tablet and Desktop Experience', text: 'Larger screens provide more space for information and visual elements, but that space still needs to be organised to maintain readability and balance.' },
      { icon: 'Menu', title: 'Responsive Navigation', text: 'Menus, page relationships and internal links are structured so visitors can move through the website without unnecessary friction.' },
      { icon: 'Layers', title: 'Consistent Experience Across Devices', text: 'Brand elements, typography, content hierarchy and important actions remain consistent while the layout adapts to the device.' },
    ],
  },

  // 6. SEARCH-READY DESIGN
  {
    acf_fc_layout: 'media_features',
    section_settings: {
      section_id: 'seo-friendly-website-design', eyebrow: 'Search-Ready Design', heading: 'SEO-Friendly Website Design That Creates a Strong Search Foundation', background: 'white', variant: 'visual-right',
      cta: { title: 'Explore SEO Services', url: '/seo' },
    },
    body: [
      'SEO-friendly website design brings search considerations into the website planning process instead of treating SEO as something added only after development.',
      'Grehasoft considers information architecture, page hierarchy, content organisation, internal linking, mobile usability and search intent while planning website structures. This provides a stronger foundation for future organic search optimisation and content growth.',
    ],
    visual: { illustration: 'seo-structure', label: 'Diagram of a website page hierarchy with internal links between pages' },
    items: [
      { icon: 'Network', title: 'SEO-Ready Website Architecture', text: 'Pages should have logical relationships so visitors and search engines can understand how services, information and supporting resources connect.' },
      { icon: 'Heading', title: 'Search-Focused Content Structure', text: 'Each page should have a clear purpose. Headings and content are organised around user needs instead of repeated keyword variations.' },
      { icon: 'Link2', title: 'Internal Linking', text: 'Relevant internal links help visitors discover related information and establish useful relationships between services and supporting topics.' },
      { icon: 'Tag', title: 'Descriptive Page Elements', text: 'Titles, headings, URLs, image descriptions and supporting content should accurately communicate what each page contains.' },
      { icon: 'Gauge', title: 'Mobile and Performance Considerations', text: 'The design should take account of how pages behave in real-world browsing conditions, including responsiveness, visual complexity and usability.' },
    ],
  },

  // 7. USER EXPERIENCE
  {
    acf_fc_layout: 'media_features',
    section_settings: { section_id: 'ui-ux-website-design', eyebrow: 'User Experience', heading: 'UI/UX Website Design Focused on How People Use a Website', background: 'tint', variant: 'panel' },
    body: [
      'A website can look visually appealing and still be difficult to use. UI/UX design connects the interface with navigation, information architecture and the way visitors move through the website. Grehasoft combines user experience planning with interface design so content, navigation and visual elements work together.',
    ],
    visual: { illustration: 'uiux-wireframe', label: 'Illustration of website wireframes and a user journey' },
    items: [
      { icon: 'FolderTree', title: 'Information Architecture', text: 'Information architecture determines how pages, services and supporting content are organised so users can find important information more easily.' },
      { icon: 'Target', title: 'Conversion-Focused Design', text: 'Calls to action are placed at relevant points in the user journey, whether the desired action is an enquiry, call, booking, registration or purchase.' },
      { icon: 'Type', title: 'Visual Hierarchy', text: 'Typography, spacing, headings, images and calls to action are arranged to make important information easier to scan and understand.' },
      { icon: 'Route', title: 'User Journey Planning', text: 'The design considers how visitors may enter the website, explore services, evaluate information and take the next action.' },
      { icon: 'LayoutTemplate', title: 'Wireframes and Page Layouts', text: 'Wireframes establish the structure of important pages before detailed visual design begins.' },
    ],
  },

  // 8. DESIGN & DEVELOPMENT
  {
    acf_fc_layout: 'text_band',
    section_settings: {
      section_id: 'website-design-and-development', eyebrow: 'Design & Development', heading: 'Website Design and Web Development Working Together', background: 'navy', variant: 'split',
      intro: 'Website design and web development address different parts of the same digital project.',
      cta: { title: 'Explore Web Development', url: '/website-development' },
    },
    visual: { illustration: 'design-development', label: 'Diagram of a design system handed over to development as code and built into a working website' },
    body: [
      'Design establishes the visual system, information hierarchy, user experience and interaction structure. Development turns that approved experience into a functioning website using the selected platform, framework or technical architecture.',
      'Grehasoft can align design requirements with development requirements so the final implementation reflects the planned user experience.',
      "For custom functionality, integrations, web applications and deeper technical requirements, this service can connect with Grehasoft's dedicated web development services.",
    ],
  },

  // 9. WEBSITE TRANSFORMATION
  {
    acf_fc_layout: 'media_features',
    section_settings: {
      section_id: 'website-redesign', eyebrow: 'Website Transformation', heading: 'Website Redesign Services in Kochi', background: 'white', variant: 'compare',
    },
    body: [
      "An existing website may no longer reflect a company's brand, services, audience or business objectives. It may also have outdated layouts, poor mobile usability, complicated navigation or a content structure that no longer fits the business.",
      'Grehasoft provides website redesign services for businesses looking to modernise their websites while improving usability, responsiveness, visual consistency and content organisation.',
    ],
    visual: { illustration: 'redesign-before-after', label: 'Before and after illustration of an outdated website layout redesigned as a modern layout' },
    items: [
      { icon: 'Palette', title: 'UI and Visual Redesign', text: 'Update layouts, typography, navigation, imagery and interface elements while retaining important brand characteristics.' },
      { icon: 'Smartphone', title: 'Mobile Responsive Redesign', text: 'Restructure older desktop-oriented layouts to provide a more practical experience across current mobile devices.' },
      { icon: 'ListTree', title: 'Content and Structure Improvement', text: 'Review how services, products, company information and supporting resources are organised.' },
      { icon: 'SearchCheck', title: 'SEO-Aware Website Redesign', text: 'Existing URLs, valuable content, internal links and search visibility should be reviewed before structural changes are introduced.' },
      { icon: 'ArrowRightLeft', title: 'Website Migration Planning', text: 'Platform or technology changes should account for URLs, content, metadata, redirects, structured data and indexability.' },
    ],
  },

  // 10. INDUSTRY-FOCUSED DESIGN
  {
    acf_fc_layout: 'icon_grid',
    section_settings: {
      section_id: 'industry-website-design', eyebrow: 'Industry-Focused Design', heading: 'Website Design for Different Business Needs', background: 'tint', variant: 'index',
      intro: 'Different industries have different audiences, information priorities and customer journeys. Website structure should reflect those differences rather than applying the same layout to every business.',
    },
    items: [
      { icon: 'Code2', title: 'IT and Software Websites', text: 'Present software products, technology solutions, features, integrations, industries and technical capabilities clearly.' },
      { icon: 'Stethoscope', title: 'Healthcare Websites', text: 'Organise services, specialists, departments, procedures, locations and appointment-related information.' },
      { icon: 'GraduationCap', title: 'Education Websites', text: 'Structure courses, programmes, admissions, institutions, facilities and learning resources.' },
      { icon: 'ShoppingCart', title: 'eCommerce Websites', text: 'Support product discovery, category navigation, product information and the online shopping journey.' },
      { icon: 'Home', title: 'Real Estate Websites', text: 'Present property listings, locations, images, features and enquiry opportunities in a clear structure.' },
      { icon: 'Factory', title: 'Manufacturing Websites', text: 'Communicate products, capabilities, industries served, facilities, certifications and business enquiries.' },
      { icon: 'Banknote', title: 'Financial Services Websites', text: 'Structure financial services, business information, product or service categories and relevant enquiry paths with clear, accessible information.' },
      { icon: 'Plane', title: 'Tourism and Hospitality Websites', text: 'Combine visual presentation with destinations, accommodation, experiences, facilities and booking or enquiry journeys.' },
      { icon: 'Sprout', title: 'Startups and SMEs', text: 'Provide clear communication while allowing room for future services, resources and business growth.' },
      { icon: 'Building', title: 'Corporate and Enterprise Websites', text: 'Support larger information architectures involving services, divisions, industries, locations and resources.' },
    ],
  },

  // 11. OUR APPROACH
  {
    acf_fc_layout: 'process_steps',
    section_settings: {
      section_id: 'website-design-process', eyebrow: 'Our Approach', heading: 'Our Website Design Process', background: 'white', variant: 'stepper',
      intro: 'A structured process helps connect business objectives, user needs and the final website experience.',
    },
    steps: [
      { title: 'Discovery and Planning', text: 'We understand the business, services, audience, existing website where relevant, competitors and project objectives.' },
      { title: 'Website Strategy', text: 'The sitemap, page hierarchy, navigation and content structure are planned around the purpose of the website.' },
      { title: 'UX Planning and Wireframing', text: 'Important page layouts and user journeys are mapped before detailed visual design.' },
      { title: 'UI and Visual Design', text: 'The interface is developed around brand identity, content hierarchy, usability and responsive requirements.' },
      { title: 'Development and Implementation', text: 'The approved design is implemented using the platform, framework or technology selected for the project.' },
      { title: 'Testing and Optimisation', text: 'The website is reviewed for responsiveness, functionality, usability and implementation issues.' },
      { title: 'Launch and Deployment', text: 'After final approval, the website is deployed following the required technical checks.' },
      { title: 'Ongoing Support', text: 'Depending on scope, ongoing support may include updates, maintenance, technical improvements and future enhancements.' },
    ],
  },

  // 12. WEB TECHNOLOGY
  {
    acf_fc_layout: 'tech_groups',
    section_settings: {
      section_id: 'website-design-technologies', eyebrow: 'Web Technology', heading: 'Website Design Technologies and Platforms', background: 'tint',
      intro: 'Technology should follow the requirements of the website rather than determine them. Platform and framework selection depends on functionality, content requirements, integrations, scalability and maintenance needs. Grehasoft works with different website technologies and platforms according to project requirements.',
    },
    groups: [
      { icon: 'Code2', title: 'Front-End Technologies', text: 'HTML5, CSS3, JavaScript, React, Next.js and responsive front-end technologies can be used according to project requirements.', chips: 'HTML5, CSS3, JavaScript, React, Next.js' },
      { icon: 'LayoutDashboard', title: 'CMS and eCommerce Platforms', text: 'WordPress, WooCommerce, Shopify, headless CMS architectures and custom CMS solutions may suit different website requirements.', chips: 'WordPress, WooCommerce, Shopify, Headless CMS, Custom CMS' },
      { icon: 'PenTool', title: 'Design and Prototyping', text: 'UI design, UX planning, wireframing, interactive prototypes and design systems can help establish the website structure before implementation.', chips: 'UI design, UX planning, Wireframing, Prototypes, Design systems' },
      { icon: 'Accessibility', title: 'Performance and Accessibility', text: 'Responsive implementation, semantic structure, performance considerations and accessibility principles can be incorporated according to project requirements.', chips: 'Responsive, Semantic HTML, Performance, Accessibility' },
    ],
  },

  // 13. THE GREHASOFT DIFFERENCE
  {
    acf_fc_layout: 'card_grid',
    section_settings: {
      section_id: 'why-grehasoft-website-design', eyebrow: 'The Grehasoft Difference', heading: 'Why Businesses Work With Grehasoft for Website Design', background: 'navy', variant: 'dark',
      intro: 'Choosing a website design partner involves more than comparing visual styles. Businesses also need to consider process, implementation, usability, scalability and how the website supports their objectives. Grehasoft brings website design together with related digital capabilities including web development, SEO and digital marketing, allowing website requirements to be considered within the wider digital presence.',
    },
    items: [
      { icon: 'Briefcase', title: 'Business-Focused Planning', text: 'The website is planned around the purpose of the business, its audience and the actions visitors need to take.' },
      { icon: 'Wrench', title: 'Design and Development Understanding', text: 'Design decisions are considered alongside implementation requirements so the final website remains practical to build and maintain.' },
      { icon: 'SearchCheck', title: 'SEO-Aware Structure', text: 'Search considerations can be incorporated into information architecture, page hierarchy, content structure and internal linking.' },
      { icon: 'MonitorSmartphone', title: 'Responsive User Experience', text: 'The interface is planned for different screen sizes so users can interact with the website across commonly used devices.' },
      { icon: 'Sparkles', title: 'Broader Digital Expertise', text: 'Website design can connect with related digital capabilities such as web development, SEO and digital marketing where the project requires them.' },
    ],
  },

  // 14. EXPERIENCE & PROOF (no founding year; brief-style sentences rewritten)
  {
    acf_fc_layout: 'proof',
    section_settings: {
      section_id: 'website-design-experience', eyebrow: 'Experience & Proof', heading: '10+ Years of Website Design Experience', background: 'white',
      cta: { title: 'View Our Portfolio', url: '/portfolio' },
    },
    stat_value: '10+',
    stat_label: 'Years of website design and digital technology experience',
    body: [
      'With 10+ years of experience in website design and digital technology, Grehasoft brings together website strategy, UI/UX, responsive design, web development and related digital expertise to plan websites around real business requirements.',
      'Headquartered in Kochi, Kerala, Grehasoft works across website development, website design, eCommerce, Shopify, WooCommerce, SEO and digital marketing.',
      'Our experience across different types of digital projects helps us approach website design from more than a visual perspective. We consider information architecture, user journeys, responsive behaviour, content presentation and the technical requirements that influence how a website is implemented and maintained.',
      'Our portfolio shows practical examples of project work across different business requirements. Where measurable results are available, our case studies set out the challenge, the work completed and the verified outcome.',
    ],
    points: [
      { icon: 'LayoutGrid', title: 'Experience Across Different Website Requirements', text: 'Business websites, corporate platforms, eCommerce websites and industry-specific projects can require different approaches to structure, content and user experience.' },
      { icon: 'Layers', title: 'Design and Digital Expertise', text: 'Website design can be planned alongside development, SEO and digital marketing requirements when those services are relevant to the project.' },
      { icon: 'BadgeCheck', title: 'Real Project Evidence', text: 'Portfolio projects, project scope and verified outcomes provide practical evidence of the work completed.' },
    ],
  },

  // 15. KOCHI TO KERALA (brief-style phrase rewritten)
  {
    acf_fc_layout: 'location_band',
    section_settings: { section_id: 'website-design-kochi-kerala', eyebrow: 'Kochi to Kerala', heading: 'Website Design Company in Kochi Serving Businesses Across Kerala', background: 'tint' },
    body: [
      'Based in Kochi, Kerala, Grehasoft provides website design services for businesses across the state. Our office is located at Infopark Phase 1, Kakkanad, Kochi.',
      'The team can work with businesses in Kochi, Kakkanad, Ernakulam and other parts of Kerala, while website projects can also support organisations serving customers across India and international markets.',
      'The approach remains focused on the requirements of each business, its target audience and the market it serves. Geographic relevance is treated as part of the wider website strategy rather than through repeated location-based keywords.',
    ],
    address: 'Infopark Phase 1, Kakkanad, Kochi, Kerala',
    areas: 'Kochi, Kakkanad, Ernakulam, Kerala, India, International markets',
  },

  // 16. COMMON QUESTIONS
  {
    acf_fc_layout: 'faq',
    section_settings: { section_id: 'website-design-faq', eyebrow: 'Common Questions', heading: 'Frequently Asked Questions About Website Design', background: 'white', variant: 'split' },
    include_in_schema: true,
    items: [
      { question: 'What does a website design company do?', answer: 'A website design company plans the visual structure, user experience, navigation and interface of a website. Depending on the project, the work may also include information architecture, responsive design, wireframing and prototyping.' },
      { question: 'What is the difference between website design and web development?', answer: 'Website design focuses on the interface, page structure, navigation and user experience. Web development focuses on implementing the functioning website using the required platform, framework, technologies and integrations.' },
      { question: 'How much does website design cost in Kerala?', answer: 'The cost depends on the number of pages, design complexity, functionality, content requirements, integrations, eCommerce requirements and development platform. Different website projects can therefore have very different scopes.' },
      { question: 'How long does website design take?', answer: 'The timeline depends on the number of pages, design complexity, content readiness, functionality, review cycles and development requirements. A project schedule can be established after the scope is defined.' },
      { question: 'Does Grehasoft create responsive websites?', answer: 'Yes. Responsive design is planned across smartphones, tablets, laptops and desktop screens so layouts, navigation and interactive elements remain usable across devices.' },
      { question: 'Does Grehasoft provide SEO-friendly website design?', answer: 'Yes. SEO considerations can be incorporated into website planning through information architecture, content hierarchy, internal linking, descriptive page structures, mobile usability and other foundational requirements.' },
      { question: 'Can Grehasoft redesign an existing website?', answer: 'Yes. Website redesign can include UI improvements, responsive changes, navigation updates, content restructuring, information architecture and SEO-aware migration planning.' },
      { question: 'Does Grehasoft create WordPress websites?', answer: 'Yes. WordPress can be used when a flexible content-management system suits the requirements of the project.' },
      { question: 'Does Grehasoft design eCommerce websites?', answer: 'Yes. eCommerce design can cover product discovery, category navigation, product presentation, shopping journeys and responsive customer experiences.' },
      { question: 'Does Grehasoft work with businesses outside Kochi?', answer: 'Yes. Grehasoft is based in Kochi and can work with businesses across Kerala, India and other markets according to project requirements.' },
      { question: 'Can a website redesign affect existing SEO?', answer: 'Yes. Changes to URLs, content, internal links or page structures can affect organic search visibility. Existing SEO assets should therefore be reviewed before a redesign, and redirects should be implemented where necessary.' },
      { question: 'What does low-cost website design in Kerala include?', answer: 'Businesses looking for low-cost website design in Kerala often want a practical website that covers essential pages and features without unnecessary complexity. The overall cost depends on factors such as the number of pages, design requirements, functionality, content, integrations and development platform. Grehasoft can recommend an appropriate website scope based on the business requirements rather than adding features that are not needed.' },
      { question: 'Which platform is suitable for a business website?', answer: 'The right platform depends on content requirements, functionality, integrations, editing needs, scalability and maintenance preferences. WordPress, Shopify, WooCommerce and custom development can all be suitable in different situations.' },
    ],
  },

  // 17. FINAL CTA
  {
    acf_fc_layout: 'final_cta',
    section_settings: {
      section_id: 'website-consultation', heading: 'Ready to Build a Website for Your Business?', background: 'navy',
      intro: 'A successful website begins with a clear understanding of the business, its customers and the role the website needs to play.',
      cta: { title: 'Get a Website Consultation', url: '/contact-us' },
      cta_secondary: { title: 'Contact Grehasoft', url: '/contact-us' },
    },
    body: 'Whether you are launching a new business website, redesigning an existing website, building an eCommerce experience or planning a larger corporate platform, Grehasoft can help define the website structure, design approach and implementation requirements.',
  },
];
