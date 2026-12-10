/**
 * Tripcart static build — no dependencies.
 *
 *   node scripts/build.js
 *
 * - Injects package cards + destination suggestions into index.html (between marker comments)
 * - Generates /packages/, /packages/<slug>/, /privacy-policy/, /terms/, /404.html
 *   reusing the header, footer and icon sprite from index.html
 * - Writes sitemap.xml and robots.txt
 *
 * Edit data/packages.json (and index.html for shared header/footer), then re-run.
 */
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const SITE = "https://flytripcart.com";
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
// The site must work at a domain root (flytripcart.com) and under a sub-path (GitHub Pages /tripkart/).
// Source HTML uses root-absolute links ("/css/…"); on output they become relative to each page's depth.
// 404.html can be served at any depth, so it gets absolute links using SITE_BASE (default "/").
const BASE = (process.env.SITE_BASE || "/").replace(/\/?$/, "/");
const LINK_ATTR = /(\s(?:href|src|action)=")\/(?!\/)/g;
const localize = (p, s) => {
  if (!p.endsWith(".html")) return s;
  if (p === "404.html") return s.replace(LINK_ATTR, `$1${BASE}`);
  const depth = p.split("/").length - 1;
  return s.replace(LINK_ATTR, `$1${depth ? "../".repeat(depth) : "./"}`);
};
// Cache-busting: tag CSS/JS links with a hash of the file, so browsers never mix a new page with old cached assets
const ASSET_VERSION = Object.fromEntries(["css/styles.css", "js/main.js", "js/config.js"].map((f) => [
  f, require("crypto").createHash("sha1").update(fs.readFileSync(path.join(ROOT, f))).digest("hex").slice(0, 8),
]));
const versionAssets = (s) => s.replace(/(css\/styles\.css|js\/main\.js|js\/config\.js)(\?v=\w+)?"/g, (m, f) => `${f}?v=${ASSET_VERSION[f]}"`);
const write = (p, s) => {
  const full = path.join(ROOT, p);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, p.endsWith(".html") ? versionAssets(localize(p, s)) : localize(p, s));
  console.log("  wrote", p);
};
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const img = (id, w, h) => `https://images.unsplash.com/photo-${id}?auto=format&amp;fit=crop&amp;w=${w}${h ? `&amp;h=${h}` : ""}&amp;q=70`;
const icon = (name, cls = "icon") => `<svg class="${cls}" aria-hidden="true"><use href="#i-${name}"/></svg>`;
const CAT_LABEL = { international: "International", domestic: "Domestic", honeymoon: "Honeymoon", family: "Family", adventure: "Adventure" };

const { packages } = JSON.parse(read("data/packages.json"));

/* ---------------- index.html injection ---------------- */
function card(p, headingLevel = 3) {
  const h = `h${headingLevel}`;
  const meta = p.duration ? esc(p.duration) : "Tailored to your dates";
  return `          <article class="package-card reveal" data-categories="${p.categories.join(" ")}" data-cursor="View">
            <div class="package-media">
              <img loading="lazy" decoding="async" src="${img(p.image, 800)}" srcset="${img(p.image, 480)} 480w, ${img(p.image, 800)} 800w" sizes="(max-width: 640px) 100vw, (max-width: 960px) 50vw, 33vw" alt="${esc(p.imageAlt)}" width="800" height="620">
              <span class="package-region">${icon("pin")}${esc(p.region)}</span>
            </div>
            <div class="package-body">
              <div class="package-tags">${p.categories.map((c) => `<span class="tag">${CAT_LABEL[c] || esc(c)}</span>`).join("")}</div>
              <${h}><a href="/packages/${p.slug}/">${esc(p.name)}</a></${h}>
              <p>${esc(p.tagline)}</p>
              <div class="package-foot">
                <span class="package-meta">${meta}${p.price ? ` · ${esc(p.price)}` : ""}</span>
                <a class="link-arrow" href="/packages/${p.slug}/" tabindex="-1" aria-hidden="true">Explore Package ${icon("arrow")}</a>
              </div>
            </div>
          </article>`;
}

function inject(html, name, content) {
  const re = new RegExp(`(<!-- ${name}:start -->)[\\s\\S]*?(<!-- ${name}:end -->)`);
  if (!re.test(html)) throw new Error(`Marker ${name} not found`);
  return html.replace(re, `$1\n${content}\n$2`);
}

// index.html is stored with "./" links (see localize); turn them back into root-absolute ones
let index = read("index.html").replace(/(\s(?:href|src|action)=")\.\//g, "$1/");
index = inject(index, "packages", packages.map((p) => card(p)).join("\n"));
index = inject(index, "destlist", packages.map((p) => `                <option value="${esc(p.region === p.name ? p.name : p.name.replace(/ (Escape|Wonders|Getaway|Experience|Discovery|Exploration|Road Trip|Heritage|Backwaters)$/, ""))}">`).join("\n"));

const intl = packages.filter((p) => p.categories.includes("international"));
const dom = packages.filter((p) => p.categories.includes("domestic"));
const feat = packages.find((p) => p.slug === "greece-exploration") || packages[0];
const megaLink = (p) => `                    <li><a href="/packages/${p.slug}/"><img data-src="${img(p.image, 120, 120)}" alt="" width="44" height="44"><span><strong>${esc(p.name)}</strong><small>${esc(p.region)}</small></span></a></li>`;
const megaHtml = `                  <div class="mega-col">
                    <p class="mega-title">International</p>
                    <ul>
${intl.map(megaLink).join("\n")}
                    </ul>
                  </div>
                  <div class="mega-col">
                    <p class="mega-title">Across India</p>
                    <ul>
${dom.map(megaLink).join("\n")}
                    </ul>
                    <a class="mega-all" href="/packages/">View all packages ${icon("arrow")}</a>
                  </div>
                  <a class="mega-feature" href="/packages/${feat.slug}/">
                    <img data-src="${img(feat.image, 640)}" alt="${esc(feat.imageAlt)}">
                    <span class="mega-feature-body"><span class="bp-label">Featured</span><strong>${esc(feat.name)}</strong><span>${esc(feat.tagline)}</span></span>
                  </a>`;
index = inject(index, "megamenu", megaHtml);
write("index.html", index);

/* ---------------- shared chrome for sub-pages ---------------- */
const pick = (re, label) => {
  const m = index.match(re);
  if (!m) throw new Error(`Could not find ${label} in index.html`);
  return m[0];
};
const toRoot = (s) => s.replace(/href="#(?!i-)([\w-]+)"/g, 'href="/#$1"');
const sprite = pick(/<svg width="0" height="0"[\s\S]*?<\/defs>\s*<\/svg>/, "icon sprite");
const header = toRoot(pick(/<header class="site-header"[\s\S]*?<\/header>/, "header"));
const footer = toRoot(pick(/<footer class="site-footer"[\s\S]*?<\/footer>/, "footer"));
const waFloat = pick(/<a class="wa-float"[\s\S]*?<\/a>/, "WhatsApp button");
const fontsLink = pick(/<link rel="preload" href="\/assets\/fonts\/cormorant-garamond[\s\S]*?<\/script>/, "font preloads");

function page({ title, description, canonical, ogImage, body, jsonld, noindex }) {
  return `<!DOCTYPE html>
<html lang="en-IN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  ${noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${SITE}${canonical}">`}
  <meta name="theme-color" content="#082B3A">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Tripcart">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:url" content="${SITE}${canonical || "/"}">
  ${ogImage ? `<meta property="og:image" content="${ogImage}">` : ""}
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" type="image/svg+xml" href="/assets/img/favicon.svg">
  <link rel="preconnect" href="https://images.unsplash.com">
  ${fontsLink}
  <link rel="stylesheet" href="/css/styles.css">
  ${jsonld ? `<script type="application/ld+json">${JSON.stringify(jsonld)}</script>` : ""}
  <script src="/js/config.js" defer></script>
  <script src="/js/main.js" defer></script>
</head>
<body class="page-sub">
  ${sprite}
  <a class="skip-link" href="#main">Skip to content</a>
  ${header}
  <main id="main">
${body}
  </main>
  ${footer}
  ${waFloat}
</body>
</html>
`;
}

/* ---------------- package detail pages ---------------- */
packages.forEach((p) => {
  const others = packages.filter((o) => o.slug !== p.slug && o.categories.some((c) => p.categories.includes(c))).slice(0, 3);
  const dest = p.name.replace(/ (Escape|Wonders|Getaway|Experience|Discovery|Exploration|Road Trip|Heritage|Backwaters)$/, "");
  const typeGuess = p.categories.includes("honeymoon") && !p.categories.includes("family") ? "Honeymoon" : p.categories.includes("domestic") ? "Domestic Tour" : "International Tour";
  const enquireUrl = `/?destination=${encodeURIComponent(dest)}&amp;travel_type=${encodeURIComponent(typeGuess)}#plan`;
  const waText = `Hi Tripcart, I'm interested in the ${p.name} package. Please share details.`;
  const fact = (label, val) => `<div><dt>${label}</dt><dd>${val ? esc(val) : "Tailored to you"}</dd></div>`;
  const body = `
    <section class="page-hero" aria-labelledby="pkg-title">
      <div class="hero-media">
        <img src="${img(p.image, 1600)}" srcset="${img(p.image, 800)} 800w, ${img(p.image, 1600)} 1600w, ${img(p.image, 2200)} 2200w" sizes="100vw" alt="${esc(p.imageAlt)}" fetchpriority="high">
      </div>
      <div class="container">
        <nav class="breadcrumbs" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">/</span><a href="/packages/">Holiday Packages</a><span aria-hidden="true">/</span><span aria-current="page">${esc(p.name)}</span></nav>
        <p class="eyebrow eyebrow-light">${esc(p.region)}</p>
        <h1 id="pkg-title">${esc(p.name)}</h1>
        <p class="lead">${esc(p.tagline)}</p>
        <div class="package-tags">${p.categories.map((c) => `<span class="tag">${CAT_LABEL[c]}</span>`).join("")}</div>
      </div>
    </section>

    <section class="section">
      <div class="container detail-inner">
        <div class="detail-body">
          <h2>Overview</h2>
          <p>${esc(p.overview)}</p>

          <h2>Experiences to include</h2>
          <ul class="exp-list">
            ${p.experiences.map((x) => `<li>${icon("check")}<span>${esc(x)}</span></li>`).join("\n            ")}
          </ul>

          <h2>Package details</h2>
          <dl class="facts">
            ${fact("Duration", p.duration)}
            ${fact("Price", p.price)}
            ${fact("Inclusions", p.inclusions)}
          </dl>
          <p style="margin-top:1rem;font-size:.92rem">Every Tripcart holiday is planned around your dates, group size and budget. Share a few details and we'll send you a personalised itinerary and quote, including flights from Calicut and visa help where needed.</p>
        </div>

        <aside class="detail-aside" aria-label="Enquire about ${esc(p.name)}">
          <div class="aside-card">
            <p class="eyebrow eyebrow-light">Plan this trip</p>
            <h2>Interested in ${esc(dest)}?</h2>
            <p>Get a free consultation and a custom itinerary from our Calicut travel team.</p>
            <a class="btn btn-accent btn-lg" href="${enquireUrl}">Enquire about this package ${icon("arrow")}</a>
            <a class="btn btn-whatsapp btn-lg" data-wa data-wa-text="${esc(waText)}" href="https://wa.me/919207744114" target="_blank" rel="noopener">${icon("whatsapp")} WhatsApp us</a>
            <a class="btn btn-glass btn-lg" href="tel:+919207744114">${icon("phone")} +91 9207 744114</a>
            <small>Usually the quickest way to get a quote.</small>
          </div>
        </aside>
      </div>
    </section>

    ${others.length ? `<section class="section related" aria-labelledby="rel-title">
      <div class="container">
        <div class="section-head center"><p class="eyebrow">You may also like</p><h2 class="section-title" id="rel-title">More <em>journeys</em> to explore</h2></div>
        <div class="package-grid">
${others.map((o) => card(o)).join("\n")}
        </div>
      </div>
    </section>` : ""}`;

  write(
    `packages/${p.slug}/index.html`,
    page({
      title: `${p.name} Holiday Package | Tripcart, Calicut`,
      description: `${p.tagline} Plan a customised ${dest} holiday with Tripcart, Calicut — flights, hotels, visas and itinerary in one place.`,
      canonical: `/packages/${p.slug}/`,
      ogImage: img(p.image, 1200, 630).replace(/&amp;/g, "&"),
      body,
      jsonld: {
        "@context": "https://schema.org",
        "@type": "TouristTrip",
        name: p.name,
        description: p.overview,
        touristType: p.categories.map((c) => CAT_LABEL[c]),
        image: img(p.image, 1200).replace(/&amp;/g, "&"),
        provider: { "@type": "TravelAgency", name: "Tripcart", url: SITE, telephone: "+91-9207744114" },
      },
    })
  );
});

/* ---------------- packages listing ---------------- */
write(
  "packages/index.html",
  page({
    title: "Holiday Packages from Calicut | Domestic & International Tours – Tripcart",
    description: "Explore customised international and domestic holiday packages from Tripcart, Calicut — honeymoon, family and adventure trips tailored to your dates and budget.",
    canonical: "/packages/",
    ogImage: img(packages[0].image, 1200, 630).replace(/&amp;/g, "&"),
    body: `
    <section class="page-hero" aria-labelledby="list-title" style="min-height:52vh">
      <div class="hero-media"><img src="${img("1476514525535-07fb3b4ae5f1", 1600)}" srcset="${img("1476514525535-07fb3b4ae5f1", 800)} 800w, ${img("1476514525535-07fb3b4ae5f1", 1600)} 1600w" sizes="100vw" alt="Wooden boat on a turquoise alpine lake surrounded by mountains" fetchpriority="high"></div>
      <div class="container">
        <nav class="breadcrumbs" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">/</span><span aria-current="page">Holiday Packages</span></nav>
        <p class="eyebrow eyebrow-light">Holiday packages</p>
        <h1 id="list-title">Find your next journey</h1>
        <p class="lead">International and domestic holidays, each tailored to your dates, budget and pace.</p>
      </div>
    </section>
    <section class="section packages">
      <div class="container">
        <div class="filters" role="group" aria-label="Filter packages">
          <button type="button" class="chip is-active" data-filter="all" aria-pressed="true">All Destinations</button>
          <button type="button" class="chip" data-filter="international" aria-pressed="false">International</button>
          <button type="button" class="chip" data-filter="domestic" aria-pressed="false">Domestic</button>
          <button type="button" class="chip" data-filter="honeymoon" aria-pressed="false">Honeymoon</button>
          <button type="button" class="chip" data-filter="family" aria-pressed="false">Family Holidays</button>
          <button type="button" class="chip" data-filter="adventure" aria-pressed="false">Adventure</button>
        </div>
        <div class="package-grid" data-package-grid aria-live="polite">
${packages.map((p) => card(p, 2)).join("\n")}
        </div>
        <div class="center-cta"><a class="btn btn-primary btn-lg" href="/#plan">Don't see your destination? Ask us ${icon("arrow")}</a></div>
      </div>
    </section>`,
  })
);

/* ---------------- legal pages ---------------- */
write(
  "privacy-policy/index.html",
  page({
    title: "Privacy Policy | Tripcart",
    description: "How Tripcart collects and uses the information you share through our website enquiry forms.",
    canonical: "/privacy-policy/",
    body: `
    <section class="legal"><div class="container legal-inner">
      <h1>Privacy Policy</h1>
      <p class="updated">Last updated: <!-- update on publish -->${new Date().toISOString().slice(0, 10)}</p>
      <h2>What we collect</h2>
      <p>When you send a trip request through this website we collect the details you enter: your name, phone number, email address, destination of interest, travel type, preferred travel date, number of travellers and any additional requirements.</p>
      <h2>How we use it</h2>
      <ul>
        <li>To contact you about your enquiry and prepare itineraries and quotes.</li>
        <li>To arrange bookings, tickets, hotels and visa or passport assistance you ask us for.</li>
      </ul>
      <p>We do not sell your personal information. We share it only with airlines, hotels, visa authorities and other travel suppliers where needed to complete a booking you have requested.</p>
      <h2>WhatsApp, phone and email</h2>
      <p>If you contact us on WhatsApp, by phone or by email, your messages are handled under the terms of those services as well as this policy.</p>
      <h2>Third-party content</h2>
      <p>This website loads a map from Google Maps and photographs from Unsplash. These services may receive technical information such as your IP address when the page loads.</p>
      <h2>Your choices</h2>
      <p>To access, correct or delete the information you've shared with us, email <a href="mailto:info@flytripcart.com">info@flytripcart.com</a> or call <a href="tel:+919207744114">+91 9207 744114</a>.</p>
      <h2>Contact</h2>
      <p>Tripcart, Emerald Mall, Mavoor Road, Ground Floor, Calicut – 673004, Kerala, India.</p>
    </div></section>`,
  })
);

write(
  "terms/index.html",
  page({
    title: "Terms & Conditions | Tripcart",
    description: "Terms for using the Tripcart website.",
    canonical: "/terms/",
    body: `
    <section class="legal"><div class="container legal-inner">
      <h1>Terms &amp; Conditions</h1>
      <p class="updated">Last updated: ${new Date().toISOString().slice(0, 10)}</p>
      <h2>About this website</h2>
      <p>This website is operated by Tripcart, Emerald Mall, Mavoor Road, Ground Floor, Calicut – 673004, Kerala, India. It provides information about our travel services and lets you send us enquiries.</p>
      <h2>Enquiries are not bookings</h2>
      <p>Sending a trip request does not create a booking or reservation. Itineraries, prices and availability are confirmed only in a written quote from our team, and bookings are subject to the terms shared with that quote and the conditions of the airlines, hotels and other suppliers involved.</p>
      <h2>Destination information</h2>
      <p>Destination descriptions and photographs on this website are for inspiration. Experiences, seasons and inclusions vary by date and supplier and are confirmed in your quote.</p>
      <h2>Visas and travel documents</h2>
      <p>We assist with visa and passport applications, but decisions on visas are made solely by the relevant authorities. Travellers are responsible for holding valid documents for their journey.</p>
      <h2>Contact</h2>
      <p>Questions about these terms: <a href="mailto:info@flytripcart.com">info@flytripcart.com</a> · <a href="tel:+919207744114">+91 9207 744114</a>.</p>
    </div></section>`,
  })
);

/* ---------------- 404 ---------------- */
write(
  "404.html",
  page({
    title: "Page not found | Tripcart",
    description: "The page you were looking for could not be found.",
    noindex: true,
    body: `
    <section class="notfound"><div>
      <span class="bp-code">404</span>
      <h1>This route isn't on our map</h1>
      <p>The page may have moved. Let's get you back on course.</p>
      <div class="hero-ctas" style="justify-content:center">
        <a class="btn btn-primary btn-lg" href="/">Back to home</a>
        <a class="btn btn-outline btn-lg" href="/packages/">Browse holiday packages</a>
      </div>
    </div></section>`,
  })
);

/* ---------------- sitemap + robots ---------------- */
const today = new Date().toISOString().slice(0, 10);
const urls = ["/", "/packages/", ...packages.map((p) => `/packages/${p.slug}/`), "/privacy-policy/", "/terms/"];
write(
  "sitemap.xml",
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${SITE}${u}</loc><lastmod>${today}</lastmod><changefreq>${u === "/" ? "weekly" : "monthly"}</changefreq><priority>${u === "/" ? "1.0" : u.startsWith("/packages") ? "0.8" : "0.3"}</priority></url>`).join("\n")}
</urlset>
`
);
write("robots.txt", `User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /data/\n\nSitemap: ${SITE}/sitemap.xml\n`);

console.log("Build complete.");
