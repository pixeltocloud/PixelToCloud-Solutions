import { websiteGuarantee } from './guarantee.js'
export const openingOffer = {
  line: (price) => `Websites from ${price}`,
  note: websiteGuarantee,
}

export const coupons = [
  {
    id: 'extra10',
    title: 'Get 10% extra off',
    detail: 'Taken off any website package.',
  },
  {
    id: 'week5',
    title: 'Get 5% extra off',
    detail: 'When your pages, copy, and logo are ready to start this week.',
  },
  {
    id: 'refer10',
    title: 'Get 10% off a referral',
    detail: 'When a business you introduce starts a project with us.',
  },
]
