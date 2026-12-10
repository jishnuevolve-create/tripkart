/**
 * Tripcart site configuration — edit business details here.
 * Anything you cannot verify should stay empty: the site hides it automatically.
 */
window.TRIPCART = {
  phone: "+91 9207 744114",
  phoneHref: "+919207744114",
  // WhatsApp number in international format, digits only.
  // NOTE: please confirm this number is on WhatsApp Business before launch.
  whatsapp: "919207744114",
  email: "info@flytripcart.com",
  mapsUrl: "https://www.google.com/maps/search/?api=1&query=Emerald+Mall+Mavoor+Road+Kozhikode+Kerala+673004",

  // Enquiry form endpoint.
  // Empty = use the form's own action (api/enquiry.php), for PHP hosting and `node server.js`.
  // GitHub Pages cannot run PHP, so there the form posts to FormSubmit, which emails the
  // enquiry to the address below. The first submission sends a one-time activation email
  // to that inbox: click the link in it, or enquiries will not be delivered.
  formEndpoint: /\.github\.io$/.test(location.hostname) ? "https://formsubmit.co/ajax/info@flytripcart.com" : "",

  social: {
    instagram: "https://instagram.com/flytripcart",
    facebook: "",
    youtube: "",
    linkedin: "",
  },

  /**
   * Genuine customer reviews only. Add one object per review, e.g.
   * { name: "Customer Name", trip: "Dubai family holiday", quote: "Their words…",
   *   rating: 5, photo: "/assets/img/reviews/name.webp", source: "Google review" }
   * rating, photo and source are optional. While this list is empty the section
   * invites recent travellers to share their story instead.
   */
  testimonials: [],
};
