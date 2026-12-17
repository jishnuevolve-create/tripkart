/**
 * Tripcart site configuration: edit business details here.
 * Sources: Tripcart brochure and Google Business Profile (checked December 2026).
 */
window.TRIPCART = {
  // Main mobile (brochure + Google listing)
  phone: "+91 92077 44114",
  phoneHref: "+919207744114",
  // WhatsApp, international format, digits only (Instagram + Google: "Call/WhatsApp +91 92077 44115")
  whatsapp: "919207744115",
  email: "info@flytripcart.com",
  googleUrl: "https://share.google/wooS5B8pvxaRQ2YwZ",
  mapsUrl: "https://www.google.com/maps/search/?api=1&query=Tripcart+Emerald+Mall+Mavoor+Road+Kozhikode+673004",

  // Enquiry form endpoint.
  // Empty = use the form's own action (api/enquiry.php), for PHP hosting and `node server.js`.
  // GitHub Pages and Vercel (static hosting) cannot run PHP, so there the form posts to FormSubmit, which emails the
  // enquiry to the address below. The first submission sends a one-time activation email
  // to that inbox: click the link in it, or enquiries will not be delivered.
  formEndpoint: /\.(github\.io|vercel\.app)$/.test(location.hostname) ? "https://formsubmit.co/ajax/info@flytripcart.com" : "",

  // Suggestions form: goes to the founder. Same rule as above: FormSubmit on static hosts
  // (its first submission sends a one-time activation email to ashraf@flytripcart.com),
  // otherwise the form's own action (api/feedback.php).
  feedbackEmail: "ashraf@flytripcart.com",
  feedbackEndpoint: /\.(github\.io|vercel\.app)$/.test(location.hostname) ? "https://formsubmit.co/ajax/ashraf@flytripcart.com" : "",

  social: {
    instagram: "https://instagram.com/flytripcart",
  },
};
