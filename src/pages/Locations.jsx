import { Link } from 'react-router-dom'
import Seo, { breadcrumb } from '../components/seo/Seo'
import { ContactBand } from '../components/site/px'
import { countries, indianStates, rajasthanDistricts } from '../data/places'

function PlaceList({ items }) {
  return (
    <ul className="px-occasions px-near">
      {items.map((place) => (
        <li key={place.slug}><Link to={`/locations/${place.slug}`}>{place.name}</Link></li>
      ))}
    </ul>
  )
}

export default function Locations() {
  return (
    <>
      <Seo
        title="Web design service areas | Alwar, Rajasthan and beyond | PixelToCloud"
        description="Based in Alwar, Rajasthan, PixelToCloud offers website design, local SEO and software development across India and online for international clients."
        path="/locations"
        schema={breadcrumb([{ name: 'Home', path: '/' }, { name: 'Locations', path: '/locations' }])}
      />
      <section className="px-detail-hero">
        <div className="px-wrap">
          <h1>Where we work</h1>
          <p className="px-hero-lede">
            Meet us in <Link to="/locations/alwar">Alwar, Rajasthan</Link> or work with us online.
            Choose your area for service ideas, prices and contact options.
          </p>
          <nav aria-label="Service area directory" className="px-actions">
            <a className="px-link" href="#districts">Rajasthan districts</a>
            <a className="px-link" href="#states">States and territories</a>
            <a className="px-link" href="#international">Outside India</a>
            <Link className="px-link" to="/about">Meet the team</Link>
          </nav>
        </div>
      </section>
      <section className="px-section">
        <div className="px-wrap">
          <div className="px-head">
            <h2 id="districts">All {rajasthanDistricts.length} districts of Rajasthan</h2>
            <p>From Alwar and Jaipur to Jaisalmer and Banswara.</p>
          </div>
          <PlaceList items={rajasthanDistricts} />
        </div>
      </section>
      <section className="px-section is-mist">
        <div className="px-wrap">
          <div className="px-head">
            <h2 id="states">Every Indian state and union territory</h2>
            <p>The same prices and the same team, wherever you are in India.</p>
          </div>
          <PlaceList items={indianStates} />
        </div>
      </section>
      <section className="px-section">
        <div className="px-wrap">
          <div className="px-head">
            <h2 id="international">Outside India</h2>
            <p>See local call times and request a written quote.</p>
          </div>
          <PlaceList items={countries} />
        </div>
      </section>
      <ContactBand />
    </>
  )
}
