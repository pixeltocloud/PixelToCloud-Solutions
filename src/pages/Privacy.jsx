import Seo from '../components/seo/Seo'
import { LegalNotice } from '../components/site/blocks'
import { brand } from '../config/brand'

export default function Privacy() {
  return (
    <article className="ag ag-page">
      <Seo title={`Privacy | ${brand.name}`} description="How PixelToCloud collects and uses information on this site." path="/privacy" />
      <section className="ag-hero-light">
        <div className="ag-wrap ag-prose">
          <p className="ag-eye">Legal</p>
          <h1 className="ag-ink">Privacy Policy</h1>
          <LegalNotice />
          <p className="ag-lead">Last updated: December 20, 2026</p>
        </div>
      </section>
      <section className="ag-sheet cream">
        <div className="ag-wrap ag-prose">
          <p>
            PixelToCloud Solutions (“we”, “us”) operates pixeltocloud.com. This policy explains what information we collect
            when you use the site or contact us, and how we use it.
          </p>
          <h2>Information we collect</h2>
          <ul>
            <li>Contact details you submit (name, email, phone) via the project inquiry form</li>
            <li>Account details you save: name, company, country, and the phone or email used to sign in</li>
            <li>Project details you choose to share in the message fields</li>
            <li>Basic technical data such as browser type and pages visited (if analytics is enabled)</li>
          </ul>
          <h2>How we use information</h2>
          <ul>
            <li>To respond to project inquiries and provide proposals</li>
            <li>To keep your account, sign you in, and call registered customers back</li>
            <li>To improve the website and fix technical issues</li>
            <li>To comply with legal obligations when required</li>
          </ul>
          <h2>Accounts</h2>
          <p>
            You can request a quote, consultation or website review without a client account. Our team uses a
            separate account to manage enquiries. We keep follow-up dates, project values and a history of notes.
          </p>
          <h2>Form processing</h2>
          <p>
            We save enquiries in a private Supabase database before emailing the details to our team at
            pixeltocloud@gmail.com through Resend. We may use FormSubmit for notifications when Resend is unconfigured.
            A temporary hash of network information helps limit spam. Do not submit passwords or highly
            sensitive secrets through the public form—we can execute an NDA before detailed technical discussion.
          </p>
          <h2>Cookies & analytics</h2>
          <p>
            We use Google Analytics to understand how many people visit and which pages they read. It sets cookies and
            sends Google your approximate location, device and browser details, and the pages you view; we do not sell
            this data or use it for advertising. Analytics is skipped if your browser sends Do Not Track, and you can
            block it with Google&apos;s opt-out add-on or by blocking cookies. Theme preference may be stored in localStorage on your device.
            When analytics is enabled we may store a broad referral channel in your browser tab and attach it to
            your enquiry. We measure form starts and whether a form was left unfinished without sending form contents
            to Analytics.
          </p>
          <h2>Data retention</h2>
          <p>
            We keep enquiries and related emails while following up or managing a customer relationship and for
            business records as needed. Archiving removes a record from the active list but does not delete it.
            Our daily database snapshots rotate after 14 days. Separate exports may also contain your information.
            To request a copy, correction or deletion of your information, use the address below.
          </p>
          <h2>Contact</h2>
          <p>
            Questions: <a href="mailto:pixeltocloud@gmail.com">pixeltocloud@gmail.com</a>
          </p>
        </div>
      </section>
    </article>
  )
}
