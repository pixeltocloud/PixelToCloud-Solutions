import { websiteGuarantee } from '../data/guarantee.js'
import { Link } from 'react-router-dom'
import { publicProjects } from '../data/caseStudies'
import Seo, { breadcrumb } from '../components/seo/Seo'
import { CtaBand } from '../components/site/blocks'
import StageLine from '../components/site/StageLine'
import WorkPortfolio from '../components/work/WorkPortfolio'
import SoftwareList from '../components/site/SoftwareList'
import { brand } from '../config/brand'
import { deliveryStages } from '../data/catalog'
import './WorkPage.css'

export default function Work() {
  return (
    <div className="ag ag-page work-page">
      <Seo title={`Our work: websites and software we have built | ${brand.name}`} description="Live websites for doctors, CA firms, shops and teachers, plus software products like PharmaOS pharmacy billing, AccreditOS for colleges and GrowthOS marketing." path="/work"
        schema={[
          breadcrumb([{ name: 'Home', path: '/' }, { name: 'Work', path: '/work' }]),
          {
            '@type': 'ItemList',
            name: 'Client website case studies',
            itemListElement: publicProjects.map((study, index) => ({
              '@type': 'ListItem', position: index + 1, name: study.shortTitle,
              url: `https://pixeltocloud.com/work/${study.slug}/`,
            })),
          },
        ]}
      />
      <section className="ag-hero">
        <div className="ag-wrap">
          <p className="ag-eye">Work</p>
          <h1>Websites and software we have built.</h1>
          <p className="ag-lead">
            Visit the client sites below or read how each project works, from a clinic appointment request to a custom art enquiry.
          </p>
          <div className="ag-actions">
            <Link className="ag-btn ag-btn-light" to={brand.primaryHref}>Discuss a similar project</Link>
            <Link className="ag-btn ag-btn-ghost" to="/work#work-studies-title">Browse case studies</Link>
          </div>
        </div>
      </section>

      <section className="ag-sheet cream">
        <div className="ag-wrap-wide">
          <h2>Client websites</h2>
          <WorkPortfolio />
        </div>
      </section>

      <section className="px-section" aria-labelledby="software-title">
        <div className="px-wrap">
          <div className="px-head">
            <h2 id="software-title">Software we have built</h2>
            <p>PharmaOS is a private build. AccreditOS uses a fictional college and sample data. We use GrowthOS for social media work.</p>
          </div>
          <SoftwareList />
        </div>
      </section>

      <StageLine
        id="engagement"
        kicker="How an engagement runs"
        title="The path from brief to handover"
        titleId="journey-title"
        lead="You approve the scope before the build. You review staging before launch. You receive the code at the end."
        steps={deliveryStages.map((stage) => ({
          title: stage.id,
          text: stage.summary,
          detail: stage.deliverable,
        }))}
        note={`${websiteGuarantee} Applications, mobile products, and infrastructure use their own milestone schedule.`}
      />

      <section className="ag-sheet" aria-labelledby="work-studies-title">
        <div className="ag-wrap">
          <header className="ag-section-head">
            <p className="ag-kicker">Project notes</p>
            <h2 id="work-studies-title">Client website case studies</h2>
            <p>Each study includes a link to the public website.</p>
          </header>
          <ul className="work-studies">
            {publicProjects.map((study) => (
              <li key={study.slug}>
                <h3>{study.shortTitle}</h3>
                <p>{study.features[0]}</p>
                <Link className="ag-btn ag-btn-line" to={`/work/${study.slug}`}>Read study<span className="sr-only"> for {study.shortTitle}</span></Link>
              </li>
            ))}
          </ul>
          <p className="studio-flow-more"><Link to="/services">Explore services</Link> · <Link to="/locations/alwar">Alwar studio</Link> · <a href="/service-brochure.html">Service brochure (English / <span lang="hi">हिन्दी</span>)</a></p>
        </div>
      </section>
      <CtaBand />
    </div>
  )
}
