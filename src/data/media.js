export const serviceMedia = {
  'web-development': {
    image: '/image/services/websites.jpg',
    alt: 'A laptop open to a business website with a photo, short copy, and a button',
  },
  'web-applications': {
    image: '/image/services/software.jpg',
    alt: 'A laptop showing an operations dashboard with charts on a dark desk',
  },
  'ai-automation': {
    image: '/image/services/whatsapp.jpg',
    alt: 'Hands holding a phone with a messaging conversation on the screen',
  },
  'cloud-devops': {
    image: '/image/services/cloud.jpg',
    alt: 'A quiet server aisle with blue status lights',
  },
  ecommerce: {
    image: '/image/services/storefront.jpg',
    alt: 'A phone showing a product photo beside a shopping bag and folded linen',
  },
  'ai-marketing-automation': {
    image: '/image/services/growthos-calendar.jpg',
    alt: 'The GrowthOS calendar showing a post ready to publish and destinations for Instagram and Google Business Profile',
  },
  'digital-marketing': {
    image: '/image/services/marketing.jpg',
    alt: 'A laptop and phone showing the same landing page beside a printed chart',
  },
  'mobile-app-development': {
    image: '/image/services/mobile.jpg',
    alt: 'A hand holding a phone with a mobile app on the screen',
  },
}

const studyPhotos = {
  'shridaa-arts': {
    src: '/image/work/shridaa-arts.jpg?v=3',
    alt: 'Homepage of Shridaa Arts',
  },
  'dr-archit-joshi': {
    src: '/image/work/dr-archit-joshi.jpg?v=3',
    alt: 'Homepage of Dr. Archit Joshi',
  },
  'dr-janki-choudhary': {
    src: '/image/work/dr-janki-choudhary.jpg?v=3',
    alt: 'Homepage of Dr. Janki Choudhary',
  },
  'dr-neeraj-rathee': {
    src: '/image/work/dr-neeraj-rathee.jpg?v=3',
    alt: 'Homepage of Dr. Neeraj Rathee',
  },
  'harish-renova': {
    src: '/image/work/dr-neeraj-rathee.jpg?v=3',
    alt: 'Homepage of Dr. Neeraj Rathee, Harish Renova Cancer Center',
  },
  'akns-cctv': {
    src: '/image/work/akns-cctv.jpg?v=3',
    alt: 'Homepage of AKNS CCTV Hub',
  },
  'pharmaos': { src: '/image/work/pharmaos.jpg', alt: 'PharmaOS today screen with sales, money to collect and expiry watch' },
  'accreditos': { src: '/image/work/accreditos.jpg', alt: 'AccreditOS overview for a sample college with evidence readiness and tasks' },
  'growthos': { src: '/image/work/growthos.jpg', alt: 'GrowthOS calendar with an approved post ready to publish' },
  'registerbiztax': { src: '/image/work/registerbiztax.jpg', alt: 'Home page of the RegisterBizTax chartered accountancy practice' },
  'sj-entertainment-choreography': { src: '/image/work/sj-entertainment.jpg', alt: 'Home page of SJ Entertainment Choreography' },
  'sugamseva': { src: '/image/work/sugamseva.jpg', alt: 'Home page of the Sugam Seva eMitra Kendra portal' },
  'ajay-choudhary-chemistry': { src: '/image/work/ajay-choudhary-chemistry.jpg', alt: 'Home page of Ajay Choudhary chemistry classes' },
  'dr-geetanand-rao': {
    src: '/image/work/dr-geetanand-rao.jpg?v=3',
    alt: 'Homepage of Dr. Geetanand Rao',
  },
}

export function studyPhoto(slug) {
  return studyPhotos[slug] || null
}
