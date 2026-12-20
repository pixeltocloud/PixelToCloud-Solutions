import { portfolioStudies } from './portfolioStudies.js'

const legacyStudies = [
  {
    slug: 'pixeltocloud-agency',
    title: 'PixelToCloud.com — This website, built as our live agency proof',
    shortTitle: 'PixelToCloud.com',
    tag: 'Website Development Agency',
    client: 'PixelToCloud Solutions',
    organization: 'PixelToCloud',
    industry: 'Digital Agency & Custom Software',
    systemType: 'Marketing site, case studies, inquiry system & connect card',
    timeline: 'In production',
    liveUrl: 'https://pixeltocloud.com',
    featured: true,
    techStack: ['React', 'Vite', 'Motion design', 'FormSubmit', 'Edge hosting'],
    features: [
      'Agency homepage with conversion funnel',
      'Case studies and service architecture',
      'Inquiry form + WhatsApp connect',
      'Smart digital card at /connect',
    ],
    challenge:
      'A website agency needs its own site to prove craft—speed, clarity, motion, and conversion—not a generic template that undercuts the pitch.',
    built:
      'A production React SPA with animated agency storytelling, portfolio proof, multi-path contact (form, WhatsApp, QR connect card), and full source ownership of the stack we sell.',
    outcome:
      'pixeltocloud.com is the primary proof of work: the same team that designs and ships client websites built and runs this one.',
    accent: '#0284c7',
    coverImage: '/image/hero-workspace.jpg',
    visual: { type: 'portal', primary: '#0284c7', secondary: '#ff5722' },
    mockup: {
      url: 'pixeltocloud.com',
      kpis: [
        { value: 'Live', label: 'Agency site in production', color: '#0284c7' },
        { value: 'Owned', label: '100% source & hosting control', color: '#ff5722' },
      ],
      footer: 'Hero · Work · Services · Connect · /connect card',
    },
    quote: {
      text: 'We treat our own site as client zero. If it does not feel like a website development agency—fast, clear, and intentional—we have no business shipping yours.',
      author: 'Pankaj Gupta & Rusmeen',
      role: 'Founders, PixelToCloud',
    },
  },
  {
    slug: 'harish-renova',
    title: 'Harish Renova & Revital — Clinical Scheduling & Patient Guidance Platforms',
    shortTitle: 'Harish Renova',
    tag: 'Healthcare & Clinical Services',
    client: 'Dr. Neeraj Kumar Rathee & Dr. Archit Joshi',
    organization: 'Harish Renova Cancer Center & Revital Physiocare Lab',
    industry: 'Healthcare',
    systemType: 'Clinical Scheduling & Patient Guidance Platforms',
    timeline: '2–4 weeks',
    liveUrl: null,
    techStack: ['React', 'Calendar sync', 'WhatsApp API', 'Cloudflare', 'Responsive CSS'],
    features: [
      'One-tap appointment booking',
      'WhatsApp confirmation dispatch',
      'Emergency contact routing',
      'Patient guidance libraries',
    ],
    challenge:
      'Patients seeking oncology consultations or rehabilitation needed a clear, fast route to an appointment—not hold times and complicated forms.',
    built:
      'Fast, accessible clinical platforms with clear guidance, calendar booking, WhatsApp confirmations, and recovery resources.',
    outcome:
      'Patients can request an appointment, receive a WhatsApp confirmation and find emergency contact details.',
    accent: '#047857',
    coverImage: '/image/work/harish-renova.svg',
    visual: { type: 'clinical', primary: '#047857', secondary: '#15803d' },
    mockup: {
      url: 'Clinic site',
      kpis: [
        { value: 'Booking', label: 'Real-Time Calendar Sync', color: '#047857' },
        { value: 'WhatsApp', label: 'WhatsApp Confirmation Dispatch', color: '#15803d' },
      ],
      footer: 'Emergency contact routing',
    },
    quote: null,
  },
  {
    slug: 'saini-handicrafts',
    title: 'Saini Handicrafts — Bespoke Artisanal Boutique & Multi-Currency Store',
    shortTitle: 'Saini Handicrafts',
    tag: 'Artisanal Retail & Commerce',
    client: 'Jyoti Saini (Founder)',
    organization: 'Saini Handicrafts',
    industry: 'Artisanal Retail',
    systemType: 'Bespoke Multi-Currency Storefront',
    timeline: '3–5 weeks',
    liveUrl: null,
    techStack: ['Custom storefront', 'Multi-currency', 'High-res media', 'Inquiry workflows'],
    features: [
      'Editorial product storytelling',
      'High-resolution zoom inspection',
      'USD · INR · EUR · GBP pricing',
      'Custom commission inquiries',
    ],
    challenge:
      'Luxury handmade goods need their finish, texture, and provenance to come through online. A generic store template could not carry that experience.',
    built:
      'A bespoke storefront combining editorial storytelling, high-resolution zoom, multi-currency conversion, and commission inquiries.',
    outcome:
      'Visitors can inspect materials, compare prices in four currencies and enquire about a custom piece.',
    accent: '#b45309',
    coverImage: '/image/work/saini-handicrafts.svg',
    visual: { type: 'commerce', primary: '#b45309', secondary: '#0369a1' },
    mockup: {
      url: 'Shop site',
      kpis: [
        { value: 'Zoom', label: 'High-Res Canvas Inspector', color: '#b45309' },
        { value: 'Multi-Currency', label: 'USD · INR · EUR · GBP Localized', color: '#0369a1' },
      ],
      footer: 'Custom Commission Studio & Artisan Sourcing',
    },
    quote: null,
  },
  {
    slug: 'nebula-3d',
    title: 'Nebula3D — Hardware-Accelerated 2D/3D WebGL Configurator',
    shortTitle: 'Nebula3D',
    tag: '2D/3D & Graphics Software',
    client: 'Industrial & Spatial Design Initiative',
    organization: 'PixelToCloud Graphics Lab',
    industry: '3D Spatial Software & WebGL Engineering',
    systemType: 'Interactive Browser 3D CAD & Model Visualizer',
    timeline: '4–8 weeks',
    liveUrl: null,
    techStack: ['Three.js', 'WebGL', 'Custom shaders', 'PBR materials'],
    features: [
      'Interactive browser rendering',
      'PBR material controls',
      'Orbit, pan, and zoom',
      'Zero-plugin compatibility',
    ],
    challenge:
      'Traditional web-based product configurators and 3D visualizers often struggle with sluggish frame rates, heavy asset download sizes, and clunky mobile touch interaction.',
    built:
      'A WebGL and Three.js engine with interactive rendering, PBR materials, studio lighting, and CAD-like orbit, pan, and zoom—zero plugins required.',
    outcome:
      'Viewers can rotate a model, zoom in and adjust its materials in the browser.',
    accent: '#4338ca',
    coverImage: '/image/work/nebula-3d.svg',
    visual: { type: 'webgl', primary: '#4338ca', secondary: '#0369a1' },
    mockup: {
      url: 'Lab demo',
      kpis: [
        { value: 'Interactive', label: 'Hardware-Accelerated WebGL', color: '#4338ca' },
        { value: 'PBR', label: 'Real-Time Material Shaders', color: '#0369a1' },
      ],
      footer: 'Orbit · Pan · Zoom · Wireframe Toggle',
    },
    quote: null,
  },
]

export const caseStudies = [
  ...portfolioStudies,
  ...legacyStudies,
]

export const trustClients = [
  'Shridaa Arts',
  'Dr. Archit Joshi',
  'Dr. Janki Choudhary',
  'Dr. Neeraj Rathee',
  'Dr. Geetanand Rao',
  'RegisterBizTax',
  'AKNS CCTV Hub',
  'Makhan Carpenter',
]

export function getCaseStudy(slug) {
  return caseStudies.find((study) => study.slug === slug && study.listed !== false)
}

export const publicProjects = caseStudies.filter(
  (study) => study.listed !== false && study.liveUrl && study.slug !== 'pixeltocloud-agency',
)
