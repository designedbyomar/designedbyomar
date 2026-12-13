import { PERSON_SCHEMA, SITE_ORIGIN } from './identity.mjs';

export const SERVICES_META = {
  title: 'Product design and consulting services — Omar Tavarez',
  description: 'Work directly with Omar Tavarez on product design, UX audits, websites, automation and fractional design leadership in Connecticut, New York and across the US.',
  url: `${SITE_ORIGIN}/services/`,
};
export const SERVICES_INTRO = {
  title: 'Let’s build something that works.',
  description: 'I help founders decide what to build first, product teams untangle complex software, and small businesses spend less time on manual work.',
  home: 'I take on select consulting projects, from reviewing a single workflow to designing a product alongside your team.',
};

// Keep service fragments stable. Case-study links in both directions use these IDs.
export const SERVICE_GROUPS = [
  {
    id: 'product-design', label: 'Product design', title: 'Design a new product.',
    example: 'posting-asst', outcome: 'About 40% less manual posting time with a review step for uncertain payments.',
    items: [
      { id: 'mvp-design', name: 'Product strategy and MVP design', studies: ['page-builder', 'connect-api'],
        detail: 'Bring me the idea and the people it needs to serve. I’ll map the first release and prototype the core flow with your engineers. We can include usability testing in the scope.' },
      { id: 'ai-product-design', name: 'AI product design', studies: ['posting-asst'],
        detail: 'When software reads a document or suggests a decision, people need to know what to trust. I design the review, correction and approval steps around the model.' },
    ],
  },
  {
    id: 'product-improvement', label: 'Product improvement', title: 'Make existing software easier to use.',
    example: 'athena-ds', outcome: 'Plastiq brought three products onto a shared design system.',
    items: [
      { id: 'ux-audits', name: 'UX audits', studies: ['page-builder'],
        detail: 'If customers drop out halfway through a task, I’ll review the flow, mark up the screens and prioritize fixes by impact and effort.' },
      { id: 'enterprise-ux', name: 'Enterprise UX', studies: ['mgmt-portal', 'disney-uap', 'connect-api'],
        detail: 'I redesign busy dashboards and multi-step approvals around who can see, change and sign off on each decision.' },
      { id: 'design-systems', name: 'Design systems', studies: ['athena-ds'],
        detail: 'I turn repeated interface patterns into shared Figma and code components, with guidance for the people who maintain them.' },
    ],
  },
  {
    id: 'business-solutions', label: 'Business solutions', title: 'Make your business easier to run.',
    example: 'mgmt-portal', outcome: 'I designed a single workspace for dental billing teams juggling spreadsheets.',
    items: [
      { id: 'web-design', name: 'Web design and development', studies: ['plastiq-mktg'],
        detail: 'I plan, design and launch responsive sites with a clear path from a customer’s first question to a booking or inquiry.' },
      { id: 'internal-tools', name: 'Internal tools', studies: ['mgmt-portal', 'disney-cct'],
        detail: 'I build dashboards, portals and approval queues that connect to your existing data. I test them with the people who use them before launch.' },
      { id: 'automation', name: 'AI and workflow automation', studies: ['posting-asst'],
        detail: 'I connect your forms, inbox and CRM to handle repetitive tasks like routing leads. I test exceptions and set up handoffs for decisions that need a person.' },
      { id: 'notion', name: 'Notion consulting', studies: [],
        detail: 'I set up and launch connected Notion workspaces for projects, client records and team guides, then walk your team through a real task.' },
    ],
  },
  {
    id: 'leadership', label: 'Design leadership', title: 'Bring senior design direction to your team.',
    example: 'disney-uap', outcome: 'Seven brands joined the ad sales platform ESPN already used.',
    items: [
      { id: 'fractional-leadership', name: 'Fractional design leadership', studies: ['disney-uap', 'athena-ds'],
        detail: 'If a roadmap is full and priorities keep shifting, I’ll work with your leads to decide what ships next. I stay hands-on with design reviews, mentoring and the work itself.' },
    ],
  },
];

export const servicesForStudy = id => SERVICE_GROUPS.flatMap(group => group.items.filter(item => item.studies.includes(id)));

export const SERVICE_FAQ = [
  ['Where do you work?', 'I’m based in Torrington, Connecticut. I work with clients in Connecticut and Greater New York, and remotely across the United States.'],
  ['What if I’m unsure where to start?', 'Send me one example of a task that takes too long or a decision you’re stuck on. I’ll help you decide whether a focused audit, a prototype or a larger project makes sense.'],
  ['Can you work with my existing team?', 'Yes. You work directly with me. I can join your team for a design sprint, take on a defined build or provide ongoing fractional support.'],
  ['How do we agree on scope and cost?', 'We’ll discuss the outcome, timing and constraints first. I’ll share scope, deliverables and pricing privately so you can review them before work begins.'],
];

export const servicesStructuredData = () => {
  const provider = { '@id': `${SITE_ORIGIN}/#omar` };
  return {
    '@context': 'https://schema.org',
    '@graph': [
      { ...PERSON_SCHEMA, ...provider },
      { '@type': 'WebPage', url: SERVICES_META.url, name: SERVICES_META.title, description: SERVICES_META.description,
        author: provider, mainEntity: {
          '@type': 'OfferCatalog', name: 'Consulting services',
          itemListElement: SERVICE_GROUPS.flatMap(group => group.items.map(item => ({
            '@type': 'Offer', itemOffered: {
              '@type': 'Service', name: item.name, description: item.detail, provider,
              url: `${SERVICES_META.url}#${item.id}`, areaServed: 'United States',
            },
          }))),
        },
      },
    ],
  };
};
