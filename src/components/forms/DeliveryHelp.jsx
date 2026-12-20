import { contact } from '../../data/founders'

export default function DeliveryHelp() {
  return (
    <span>
      Delivery could not be confirmed. Your answers are still here. Try again or contact us directly.
      {' '}<a className="px-link" href={`mailto:${contact.email}`}>{contact.email}</a>
      {' · '}<a className="px-link" href={contact.whatsappLink} target="_blank" rel="noopener noreferrer">WhatsApp</a>
    </span>
  )
}
