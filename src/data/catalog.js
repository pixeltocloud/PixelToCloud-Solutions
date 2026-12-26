import { websiteGuarantee } from './guarantee.js'
export const servicePages = [
  {
    slug: 'web-development',
    title: 'Website design and development',
    lede: 'Business sites, corporate sites, and redesigns that load quickly on a phone and make the next step obvious.',
    problems: [
      'The current site is slow, hard to update, or unclear about what the business sells.',
      'Campaign pages do not match the offer in the ad.',
      'Search and accessibility were left for later.',
    ],
    deliverables: [
      'A custom layout, not a theme with the logo swapped.',
      'SEO-friendly structure and a fast phone experience.',
      'Inquiry, booking, or store paths where the business needs them.',
      'CMS or content editing when the team will publish after launch.',
      'Handover of the code, plus a 30-day warranty on a focused build.',
    ],
    engagement: `${websiteGuarantee} Larger redesigns are scheduled in milestones.`,
    example: {
      slug: 'dr-archit-joshi',
      text: 'At Dr. Archit Joshi’s physiotherapy clinic in Alwar, patients can check clinic hours, explore treatments and request a visit online.',
    },
    related: ['pixeltocloud-agency', 'saini-handicrafts', 'harish-renova'],
  },
  {
    slug: 'web-applications',
    title: 'Web applications and SaaS',
    lede: 'Portals, dashboards, and products shaped around the way a team already works. You keep the code.',
    problems: [
      'The work lives in spreadsheets and email.',
      'Off-the-shelf software charges per seat and still does not fit.',
      'Customers need a login, not another brochure.',
    ],
    deliverables: [
      'Authenticated portals and role-based access.',
      'Internal dashboards and operational workflows.',
      'API integrations with the tools you already pay for.',
      'A staging environment you can review before launch.',
      'Maintenance after launch, scoped separately from the build.',
    ],
    engagement: 'Applications are quoted as milestones. They are not covered by the 7-day website promise.',
    related: ['registerbiztax'],
  },
  {
    slug: 'mobile-app-development',
    title: 'Mobile application development',
    lede: 'iOS and Android products, including cross-platform builds, when a phone app is the right surface.',
    problems: [
      'Customers expect to book, pay, or check status from a phone.',
      'A responsive site is not enough for the workflow.',
      'An MVP needs a backend, not only screens.',
    ],
    deliverables: [
      'Product discovery before engineering spend.',
      'iOS, Android, or a cross-platform app, chosen for the product.',
      'API and backend integration.',
      'A release plan and a maintenance option after the store listing.',
    ],
    engagement: 'We have not published a client mobile app as a case study. This page describes the engagement, not a shipped app store product.',
    related: [],
  },
  {
    slug: 'ai-automation',
    title: 'AI and automation',
    lede: 'Workflows that answer the common question first, then hand the rest to a person. No claim that a model replaces your team.',
    problems: [
      'The same questions arrive all day on WhatsApp or email.',
      'Invoices and forms are retyped into another system.',
      'A feature needs a language model, with a person still accountable for the answer.',
    ],
    deliverables: [
      'WhatsApp or support flows with a human handoff.',
      'Document and invoice extraction with a review step.',
      'API connections into the system of record.',
      'A written limit on what the automation is allowed to do.',
    ],
    engagement: 'We describe the workflow and the handoff. We do not promise accuracy rates we have not measured on your documents.',
    related: ['harish-renova'],
  },
  {
    slug: 'ecommerce',
    title: 'E-commerce',
    lede: 'A catalog, a checkout, and a clear way to inquire or pay. Built so the store is yours after launch.',
    problems: [
      'Products are hard to understand on a phone.',
      'Checkout or inquiry drops off.',
      'Payments, shipping, or analytics are bolted on later.',
    ],
    deliverables: [
      'Store design and a product catalog.',
      'Checkout or a structured inquiry, depending on how you sell.',
      'Payment integration when you are ready to take money on the site.',
      'Analytics that show which pages lead to an order or an inquiry.',
    ],
    engagement: 'A full shopping cart is scoped as its own project.',
    example: {
      slug: 'shridaa-arts',
      text: 'Shridaa Arts lets collectors preview artwork against different wall colours, shortlist pieces and enquire on WhatsApp.',
    },
    related: ['saini-handicrafts'],
  },
  {
    slug: 'cloud-devops',
    title: 'Cloud, DevOps, and performance',
    lede: 'Deployment, monitoring, and a path to undo a bad release. Hosting you can explain to someone else.',
    problems: [
      'Deploys are manual and hard to reverse.',
      'The site slows down, and nobody can see why.',
      'Certificates, backups, or access are held by a previous vendor.',
    ],
    deliverables: [
      'Cloud or VPS deployment with CI.',
      'Monitoring and a rollback path.',
      'Caching and CDN setup where it helps.',
      'Credentials handed to you, not kept as leverage.',
    ],
    engagement: 'Infrastructure work is scoped from an audit. It is separate from the 7-day website launch.',
    related: ['pixeltocloud-agency'],
  },
  {
    slug: 'ai-marketing-automation',
    title: 'AI marketing automation (GrowthOS)',
    lede: 'Our own platform plans a month of posts from your goal, writes captions with AI, and puts every approved post on a calendar so nothing goes out late or unapproved.',
    problems: [
      'Posting happens when someone remembers, not on a plan.',
      'Captions take longer to write than the photo took to shoot.',
      'Posts go live before the owner has seen them, or not at all.',
    ],
    deliverables: [
      'A dated content plan from your goal: what to post, when, and what photo or video to use.',
      'AI-written captions in English or Hindi that your team edits before use.',
      'An approval step for you or your team on every post before it can be scheduled.',
      'A calendar for Instagram, Facebook, LinkedIn and Google Business Profile, with an on-time post pack ready to publish.',
    ],
    engagement: 'Early access: we run GrowthOS for you as a managed service while direct platform posting is being approved. AI costs are capped by a budget you agree in advance.',
    related: [],
  },
  {
    slug: 'digital-marketing',
    title: 'Digital marketing',
    lede: 'Landing pages, search and social campaigns, and clear attribution so ad spend has a place to go.',
    problems: [
      'Ads send traffic to a slow or unclear page.',
      'Leads arrive, but nobody can tell which campaign produced them.',
      'WhatsApp and form inquiries are not tracked as conversions.',
    ],
    deliverables: [
      'Campaign landing pages that load on a phone and state the offer clearly.',
      'Google Ads or Meta campaign structure with high-intent keywords and audiences.',
      'GA4, Tag Manager, and conversion tracking for forms, calls, and WhatsApp.',
      'A short CRO loop on headlines, CTAs, and offer framing after launch.',
    ],
    engagement: 'Marketing work is scoped separately from a website build. We measure inquiry volume, not vanity traffic.',
    related: ['saini-handicrafts', 'harish-renova'],
  },
  {
    slug: 'google-business-profile',
    title: 'Google Business Profile and reviews',
    lede: 'When someone nearby searches for what you sell, your listing should show up with the right hours, photos, phone number and good reviews.',
    problems: [
      'The listing has old hours, a wrong number or no photos.',
      'Competitors with more reviews show up above you on Google Maps.',
      'There are two listings for the same business, or none at all.',
    ],
    deliverables: [
      'A complete listing: categories, services, hours, photos, description and booking link.',
      'Duplicate or wrong listings cleaned up.',
      'A review-request QR card for your counter and a WhatsApp message to send after a visit.',
      'Weekly Google posts and a short monthly report on calls, direction requests and views (on the monthly plan).',
    ],
    engagement: 'Setup is a one-time job. The Google growth plan keeps the listing active every month. We do not buy or write fake reviews.',
    related: [],
  },
  {
    slug: 'seo',
    title: 'Search engine optimisation',
    lede: 'We research what your customers search for and build pages that answer their questions about your services.',
    problems: [
      'The site appears for your name but not for what you sell.',
      'Every service is crammed onto one page.',
      'Listings on Justdial, IndiaMART or Practo show different details.',
    ],
    deliverables: [
      'A list of the searches that matter for your area and business.',
      'Clear service and area pages with answers to common questions.',
      'Technical fixes: speed, titles, structured data and Search Console.',
      'Matching business details across directories, and a monthly progress report.',
    ],
    engagement: 'SEO is monthly work and results build over months, not days. We never promise a fixed ranking.',
    related: [],
  },
  {
    slug: 'social-media-management',
    title: 'Social media management',
    lede: 'Regular, good-looking posts and reels for Instagram and Facebook, planned a month ahead and approved by you.',
    problems: [
      'The page was last updated months ago.',
      'Posts happen only when someone remembers.',
      'Designs look different every time.',
    ],
    deliverables: [
      'A monthly plan of posts, reels and festival greetings.',
      'Designs in your brand colours and captions in English or Hindi.',
      'Your approval on every post before it goes live.',
      'Scheduling, replies to simple comments, and a monthly report.',
    ],
    engagement: 'Plans start at 12 posts and 4 reels a month. Shoots at your location are quoted separately.',
    related: [],
  },
  {
    slug: 'whatsapp-automation',
    title: 'WhatsApp automation',
    lede: 'Your customers already message you on WhatsApp. Let it reply instantly, take bookings and send reminders, and pass real questions to your team.',
    problems: [
      'The same questions about price, timing and location arrive all day.',
      'Messages after hours wait until morning, and some customers go elsewhere.',
      'Reminders and payment follow-ups are sent one by one by hand.',
    ],
    deliverables: [
      'WhatsApp Business setup with catalogue, quick replies and labels.',
      'An assistant that answers common questions and collects details.',
      'Bookings, reminders, "report ready" or "order dispatched" messages sent automatically.',
      'A clear handover to a person whenever the customer needs one.',
    ],
    engagement: 'Basic WhatsApp Business setup is a small one-time job. Automated assistants on the official WhatsApp API have a setup fee and a monthly running cost, plus Meta’s message charges.',
    related: [],
  },
  {
    slug: 'branding',
    title: 'Logo and brand design',
    lede: 'A logo and a small set of designs so your shop board, visiting card, website and WhatsApp all look like the same business.',
    problems: [
      'The logo was made in a hurry and looks blurry when printed.',
      'Every banner and menu uses a different style.',
      'There is no file to give the printer.',
    ],
    deliverables: [
      'Logo options, then one final logo in colour, black and white.',
      'Colours and fonts written down so anyone can follow them.',
      'Visiting card, letterhead and WhatsApp profile picture.',
      'Menus, brochures, price lists and signboards on request.',
    ],
    engagement: 'Printing is arranged through local partners and charged at cost.',
    related: [],
  },
  {
    slug: 'video-production',
    title: 'Business videos and reels',
    lede: 'Short videos that explain what you do, show your products or welcome customers, made for Instagram, YouTube and WhatsApp.',
    problems: [
      'Customers do not understand the service from photos alone.',
      'Reels get more reach than posts, but nobody has time to edit them.',
      'The business has good footage on phones but no finished video.',
    ],
    deliverables: [
      'Script and storyboard in plain language.',
      'Editing with music, titles and subtitles in English or Hindi.',
      'Voice-over, human or AI, as you prefer.',
      'Versions sized for reels, YouTube and WhatsApp status.',
    ],
    engagement: 'Edits from your footage start lowest. Filming at your location is quoted by city and time.',
    related: [],
  },
  {
    slug: 'festival-designs',
    title: 'Festival and offer posters',
    lede: 'Ready-to-share designs with your logo for every festival and sale, so you never post a last-minute forward.',
    problems: [
      'Festival greetings are downloaded from the internet and look like everyone else’s.',
      'Sale posters are made at the last minute.',
    ],
    deliverables: [
      'A pack of 10 designs per festival or season.',
      'Sizes for posts, stories and WhatsApp status.',
      'Your logo, phone number and offer on every design.',
    ],
    engagement: 'Yearly festival calendars are available at a lower price per design.',
    related: [],
  },
]

export const industries = [
  {
    slug: 'healthcare',
    title: 'Healthcare',
    image: '/image/industries/healthcare.jpg',
    lede: 'Clinic sites where a person can request a visit and get a confirmation without a phone tag.',
    experience: 'Live doctor sites include Dr. Archit Joshi (physiotherapy), Dr. Janki Choudhary, Dr. Neeraj Rathee and Dr. Geetanand Rao (oncology). Clinic packages are on the clinics page.',
    challenges: ['Patients need a clear way to book.', 'Emergency and routine paths should not look the same.', 'The site has to stay fast on a phone.'],
    solutions: ['Appointment and WhatsApp confirmation flows.', 'A page structure a clinic manager can explain.', 'Hosting with a rollback if a release looks wrong.'],
    related: ['dr-neeraj-rathee', 'dr-geetanand-rao', 'dr-archit-joshi'],
  },
  {
    slug: 'professional-services',
    title: 'Professional services',
    image: '/image/industries/professional-services.jpg',
    lede: 'Practices that handle client files, billing, and a public site. The sensitive work does not stay in an inbox.',
    experience: 'RegisterBizTax is a published client portal for a chartered accountancy practice.',
    challenges: ['Client documents move through email.', 'Staff and clients need different access.', 'Deadlines pile up when the system is a spreadsheet.'],
    solutions: ['A portal with roles.', 'Calculations and tracking where the practice needs them.', 'Ownership of the repository and the server.'],
    related: ['registerbiztax'],
  },
  {
    slug: 'retail-and-makers',
    title: 'Retail and makers',
    image: '/image/industries/retail-and-makers.jpg',
    lede: 'A catalog that shows the work clearly and gives a buyer a way to inquire or check out.',
    experience: 'Saini Handicrafts is a published project.',
    challenges: ['Products look better in person than on the old site.', 'Overseas buyers need a clear next step.', 'The brand and the page disagree.'],
    solutions: ['Product storytelling and a consistent layout.', 'Inquiry or checkout, matched to how you sell.', 'A site the maker can keep after handover.'],
    related: ['saini-handicrafts'],
  },
  {
    slug: 'saas',
    title: 'SaaS and startups',
    image: '/image/industries/saas.jpg',
    lede: 'An application with accounts, a dashboard, and a release you can undo.',
    experience: 'We have not published a venture-backed SaaS case study. The application service is how this work is scoped.',
    challenges: ['The product needs auth before it needs a marketing site.', 'The first version has to be small enough to ship.', 'Investors ask who owns the code.'],
    solutions: ['A fixed first milestone.', 'Authentication, roles, and an API boundary.', 'Repository handover. No seat license on our framework.'],
    related: ['registerbiztax'],
  },
  {
    slug: 'real-estate',
    title: 'Real estate',
    image: '/image/industries/real-estate.jpg',
    lede: 'Listing and inquiry sites. We have not published a real-estate case study.',
    experience: 'No published project in this industry. The notes below are typical problems, not a claim of specialization.',
    challenges: ['Listings go stale.', 'Inquiries land in a personal inbox.', 'The site is slow on the photos that matter.'],
    solutions: ['A catalog with a clear inquiry.', 'WhatsApp or email notification to the person on duty.', 'Image delivery that does not block the page.'],
    related: [],
  },
  {
    slug: 'education',
    title: 'Education',
    image: '/image/industries/education.jpg',
    lede: 'Course, clinic, and enrollment sites. We have not published an education case study.',
    experience: 'No published project in this industry.',
    challenges: ['Enrollment is a form that nobody checks.', 'Schedules live in a PDF.', 'Parents and students see the same screen.'],
    solutions: ['A structured application or booking flow.', 'A schedule the staff can update.', 'Separate views only when the workflow needs them.'],
    related: [],
  },
  {
    slug: 'hospitality',
    title: 'Hospitality',
    image: '/image/industries/hospitality.jpg',
    lede: 'Property and booking sites. We have not published a hospitality case study.',
    experience: 'No published project in this industry.',
    challenges: ['The booking path and the photos disagree.', 'Questions repeat on WhatsApp.', 'The site was built by a vendor who still holds the login.'],
    solutions: ['A booking or inquiry path that matches the offer.', 'A first reply on WhatsApp, then a person.', 'Handover of the domain, host, and repository.'],
    related: [],
  },
]

export const workMeta = {
  'pixeltocloud-agency': { category: 'website', badge: 'Our own site', line: 'This site, designed and run by the same team.' },
  'registerbiztax': { category: 'application', badge: 'Client project', line: 'Clients file and share documents without an email chain.' },
  'harish-renova': { category: 'website', badge: 'Client project', line: 'Patients request a visit and get a WhatsApp confirmation.' },
  'saini-handicrafts': { category: 'ecommerce', badge: 'Client project', line: 'Handmade work, shown clearly, with a way to inquire.' },
  'nebula-3d': { category: 'application', badge: 'Lab project, not a client engagement', line: 'A browser tool from the lab. Not a client engagement.' },
}

export const lessons = {
  'pixeltocloud-agency': 'The agency site has to be something we can hand to a client as proof, including the code.',
  'registerbiztax': 'Client files for a practice should not live in an email thread.',
  'harish-renova': 'A clinic page is doing its job when a visit request ends in a confirmation.',
  'saini-handicrafts': 'The product and the inquiry path have to look like the same brand.',
  'nebula-3d': 'A browser tool is a lab exercise until a client project uses it. This one is not a client engagement.',
}

export const deliveryStages = [
  { id: 'Discover', summary: 'We write down the offer, the users, and what is out of scope.', deliverable: 'A short brief you can correct.' },
  { id: 'Define', summary: 'Pages or screens, data, and the milestone dates.', deliverable: 'A scope you approve before build.' },
  { id: 'Design', summary: 'A layout you can click, before the full build.', deliverable: 'A prototype or a page system.' },
  { id: 'Develop', summary: 'Working software on a private staging link.', deliverable: 'A review at each milestone.' },
  { id: 'Launch', summary: 'Production, then the repository and credentials.', deliverable: 'Handover and a 30-day warranty.' },
  { id: 'Improve', summary: 'Fixes and optional maintenance after launch.', deliverable: 'A separate support agreement, if you want one.' },
]

export const faqGroups = [
  {
    id: 'services',
    title: 'Services',
    items: [
      {
        q: 'What do you take on?',
        a: 'Websites and online stores, custom software, mobile apps, WhatsApp automation and AI chatbots, SEO, Google Business Profile, social media, Google and Meta ads, logo and brand design, business videos, and digital invitations for weddings and events. We work with businesses across Rajasthan, all of India and abroad, fully online.',
      },
    ],
  },
  {
    id: 'pricing',
    title: 'Pricing',
    items: [
      {
        q: 'How much does a project cost?',
        a: 'Website packages start at ₹9,999 in India and $299 for international clients. Monthly plans start at ₹1,499, custom software at ₹49,999 and mobile apps at ₹79,999. Every price is on the Pricing page, and you get a fixed written quote before work starts.',
      },
    ],
  },
  {
    id: 'timelines',
    title: 'Timelines',
    items: [
      {
        q: 'Is every project delivered in 7 days?',
        a: `${websiteGuarantee} Applications, larger builds and infrastructure work follow separate schedules.`,
      },
    ],
  },
  {
    id: 'communication',
    title: 'Communication',
    items: [
      {
        q: 'Who do we talk to?',
        a: 'Pankaj Gupta and Rusmeen. A reply usually comes the same business day, India time. Clients in the United States and the United Arab Emirates work with us across that time difference.',
      },
    ],
  },
  {
    id: 'revisions',
    title: 'Revisions',
    items: [
      {
        q: 'How do reviews work?',
        a: 'You review staging before launch. The number of revision rounds is written into the scope. A new feature after approval is a change, not a revision.',
      },
    ],
  },
  {
    id: 'payments',
    title: 'Payments',
    items: [
      {
        q: 'How are payments structured?',
        a: 'Milestones. A typical split is 30% to start, 40% at the staging review, and 30% at handover. You see working software before the next payment.',
      },
    ],
  },
  {
    id: 'ownership',
    title: 'Ownership',
    items: [
      {
        q: 'Who owns the code?',
        a: 'You do, at handover: repository, domain, and server access. We can sign a mutual NDA before a detailed discussion.',
      },
    ],
  },
  {
    id: 'maintenance',
    title: 'Maintenance',
    items: [
      {
        q: 'What happens after launch?',
        a: 'A focused launch includes 30 days of warranty. Ongoing hosting, backups, and fixes are optional and quoted separately.',
      },
    ],
  },
  {
    id: 'international',
    title: 'International collaboration',
    items: [
      {
        q: 'Do you work outside India?',
        a: 'Yes. The studio is in Gurugram and Alwar, and we take work from the United States, the United Arab Emirates, India, and other countries. Calls are scheduled against India time.',
      },
    ],
  },
]

export function getService(slug) {
  return servicePages.find((item) => item.slug === slug)
}

export function getIndustry(slug) {
  return industries.find((item) => item.slug === slug)
}
