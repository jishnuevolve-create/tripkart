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

  // Enquiry form endpoint. Works with the included api/enquiry.php on PHP hosting,
  // and with `node server.js` locally. Point it at any service that accepts a form POST.
  formEndpoint: "/api/enquiry.php",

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
