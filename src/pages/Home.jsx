import { websiteGuarantee } from '../data/guarantee.js'
import { Link } from 'react-router-dom'
import Seo from '../components/seo/Seo'
import { brand } from '../config/brand'
import { clientSites } from '../data/clientSites'
import { testimonials } from '../data/testimonials'
import { packages } from '../data/pricing'
import GoogleCheckForm from '../components/forms/GoogleCheckForm'
import { Estimate } from '../components/forms/ConversionTools'
import SoftwareList from '../components/site/SoftwareList'
import { findPlace } from '../data/places'
import { ContactBand, CurrencyToggle, Price, WhatsAppIcon, whatsappHref } from '../components/site/px'

const featuredWork = ['sj-entertainment-choreography', 'shridaa-arts', 'dr-archit-joshi']
  .map((id) => clientSites.find((site) => site.id === id))
  .filter(Boolean)

const paths = [
  ['Get found on Google', '/services/google-business-profile'],
  ['Build a website or online store', '/services/web-development'],
  ['Automate WhatsApp replies', '/services/whatsapp-automation'],
  ['Replace spreadsheets with software', '/services/web-applications'],
  ['Explore recent projects', '/work'],
]

const steps = [
  { title: 'Tell us what you need', text: 'A WhatsApp message or a 15-minute call. We ask about your business, not about technology.' },
  { title: 'Get a fixed quote', text: 'You get the scope, price and delivery date in writing before any work starts.' },
  { title: 'Review before launch', text: 'You see the work on a preview link and ask for changes. Nothing goes live until you approve.' },
  { title: 'Launch and support', text: 'We put it live, hand over the logins and stay on call for help and monthly care.' },
]

export default function Home() {
  const quote = testimonials[0]
  return (
    <>
      <Seo
        title={`${brand.name}: websites, software, WhatsApp automation and marketing`}
        description="PixelToCloud builds websites from ₹9,999, WhatsApp automation and custom software in Alwar, Rajasthan. Explore client projects and request a free Google check."
        path="/"
      />

      <section className="px-hero">
        <div className="px-wrap px-hero-grid">
          <div>
            <h1>Websites and software for growing businesses.</h1>
            <p className="px-hero-lede">
              From our studio in Alwar, we help customers find you on Google, reach you on WhatsApp and book your services. We also build software for orders, billing and stock.
            </p>
            <div className="px-actions">
              <a className="px-btn px-btn-primary" href="#google-check">Get a free Google check</a>
              <a className="px-btn px-btn-whatsapp" href={whatsappHref('Hi PixelToCloud, I would like a quote for my business.')} target="_blank" rel="noopener noreferrer">
                <WhatsAppIcon /> Get a quote on WhatsApp
              </a>
            </div>
          </div>

          <ul className="px-facts">
            <li><Link className="px-link" to="/pricing">Websites from ₹9,999</Link></li>
            <li><span>{websiteGuarantee}</span> <Link className="px-link" to="/faq" aria-label="See details of the website guarantee">See details</Link></li>
            <li>You own the website and the domain</li>
          </ul>

          <nav className="px-needs" aria-labelledby="needs-title">
            <h2 id="needs-title">What do you need help with?</h2>
            <ul>
              {paths.map(([label, to]) => (
                <li key={label}>
                  <Link to={to}><span>{label}</span><span aria-hidden="true">→</span></Link>
                </li>
              ))}
            </ul>
            <p className="px-needs-foot">Something else? <Link className="px-link" to="/contact">Ask us</Link></p>
          </nav>
        </div>
      </section>

      <section className="px-section is-mist" aria-labelledby="work-title">
        <div className="px-wrap">
          <div className="px-head-row">
            <div className="px-head">
              <h2 id="work-title">Recent websites</h2>
              <p>Live sites we built for wedding choreographers, makers and doctors. Open any of them on your phone.</p>
            </div>
            <Link className="px-link" to="/work">All our work</Link>
          </div>
          <div className="px-work px-client-work">
            {featuredWork.map((site) => (
              <figure key={site.id}>
                <a href={site.url} target="_blank" rel="noopener noreferrer">
                  <div className="px-work-shot">
                    <img src={`/image/work/thumbs/${site.id}.webp`} alt={`Home page of ${site.name}`} loading="lazy" width="800" height="500" />
                  </div>
                </a>
                <figcaption>
                  <strong>{site.name}</strong>
                  <span>{site.host}</span>
                  <p>{site.description}</p>
                  <div className="px-project-actions">
                    <Link className="px-link" aria-label={`Read case study for ${site.name}`} to={`/work/${site.id}`}>Read case study</Link>
                    <a className="px-link" aria-label={`Request a similar site to ${site.name} on WhatsApp`} target="_blank" rel="noopener noreferrer" href={whatsappHref(`Hi PixelToCloud, I would like a website similar to ${site.name}. Can we discuss a quote?`)}>Request a similar site</a>
                  </div>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      <section className="px-section" aria-labelledby="software-title">
        <div className="px-wrap">
          <div className="px-head-row">
            <div className="px-head">
              <h2 id="software-title">Software we have built</h2>
              <p>Beyond websites: billing, records and marketing software that runs real work.</p>
            </div>
            <Link className="px-link" to="/work">See all our work</Link>
          </div>
          <SoftwareList />
        </div>
      </section>

      <section id="google-check" tabIndex={-1} className="px-section is-mist" aria-labelledby="check-title">
        <div className="px-wrap px-hero-grid">
          <div className="px-head">
            <h2 id="check-title">Can customers find you on Google?</h2>
            <p>Get a free one-page review of your local search presence, nearby competitors and the steps customers take to contact you. We’ll send it within one working day.</p>
            <p>Prefer to chat? <a className="px-link" href={whatsappHref('Hi PixelToCloud, I would like the free Google check for my business.')} target="_blank" rel="noopener noreferrer">Ask on WhatsApp</a></p>
          </div>
          <GoogleCheckForm />
        </div>
      </section>
      <section className="px-section is-tight" aria-labelledby="services-title">
        <div className="px-wrap">
          <div className="px-head-row">
            <h2 id="services-title">Explore your industry</h2>
            <Link className="px-link" to="/services">All services</Link>
          </div>
          <ul className="px-occasions px-near">
            <li><Link to="/clinics">Clinic appointments</Link></li>
            <li><Link to="/manufacturers">Manufacturing enquiries</Link></li>
            <li><Link to="/ca-firms">CA client onboarding</Link></li>
            <li><Link to="/schools">School admissions</Link></li>
            <li><Link to="/shops">Retail sales</Link></li>
            <li><Link to="/restaurants">Restaurant menus</Link></li>
          </ul>
        </div>
      </section>

      <section className="px-section" aria-labelledby="plans-title">
        <div className="px-wrap">
          <div className="px-head-row">
            <div className="px-head">
              <h2 id="plans-title">Website packages</h2>
              <p>One-time starting prices exclude GST and third-party costs. Ongoing hosting is optional and quoted separately. Custom software has its own quote and schedule.</p>
            </div>
            <Link className="px-link" to="/pricing">Prices and package terms</Link><CurrencyToggle />
          </div>
          <div className="px-plans">
            {packages.map((plan) => (
              <div key={plan.id} className={`px-plan${plan.badge ? ' is-featured' : ''}`}>
                <div className="px-plan-top">
                  <h3>{plan.name}</h3>
                  {plan.badge ? <span className="px-tag">{plan.badge}</span> : null}
                </div>
                <p className="px-plan-price"><Price amount={plan.price} prefix="" /></p>
                <p>{plan.summary.replace('{business}', 'Business')}</p>
                <ul>
                  {plan.features.map((feature) => <li key={feature}>{feature.replace('{business}', 'Business')}</li>)}
                </ul>
                <a className={`px-btn ${plan.badge ? 'px-btn-primary' : 'px-btn-line'}`} href={whatsappHref(`Hi PixelToCloud, I am interested in the ${plan.name} website package.`)} target="_blank" rel="noopener noreferrer">
                  Ask about {plan.name}
                </a>
              </div>
            ))}
          </div>
        </div>
      </section>

      <Estimate />

      <section className="px-section is-mist" aria-labelledby="steps-title">
        <div className="px-wrap">
          <div className="px-head">
            <h2 id="steps-title">How we work with you</h2>
            <p>No technical knowledge needed on your side. You always know the price and the date.</p>
          </div>
          <ol className="px-steps">
            {steps.map((step) => (
              <li key={step.title}>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="px-section is-tight">
        <div className="px-wrap px-head">
          <h2>Support after launch</h2>
          <p>Keep your site updated with hosting, backups and small edits. Compare monthly care, social media and Google profile services.</p>
          <Link className="px-link" to="/pricing">Compare monthly plans</Link>
        </div>
      </section>

      <section className="px-section is-tight" aria-labelledby="where-title">
        <div className="px-wrap">
          <div className="px-head">
            <h2 id="where-title">Where we work</h2>
            <p>From our studio in Alwar we work with businesses in all 41 districts of Rajasthan, every Indian state, and abroad.</p>
          </div>
          <ul className="px-occasions px-near">
            {['jaipur', 'jodhpur', 'udaipur', 'kota', 'ajmer', 'bikaner', 'alwar', 'bhilwara', 'sikar', 'delhi', 'haryana', 'maharashtra', 'gujarat', 'uae', 'usa', 'uk'].map((slug) => {
              const place = findPlace(slug)
              return <li key={slug}><Link to={`/locations/${slug}`}>{place.name}</Link></li>
            })}
            <li><Link to="/locations">All locations</Link></li>
          </ul>
        </div>
      </section>

      {quote ? (
        <section className="px-section" aria-label="What a client says">
          <div className="px-wrap">
            <figure className="px-quote">
              <blockquote><p>{quote.text}</p></blockquote>
              <figcaption><strong>{quote.name}</strong>, {quote.role}</figcaption>
            </figure>
          </div>
        </section>
      ) : null}

      <ContactBand />
    </>
  )
}
