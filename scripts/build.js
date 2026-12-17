/**
 * Tripcart static build: no dependencies.
 *
 *   node scripts/build.js
 *
 * - Generates /privacy-policy/, /terms/ and /404.html, reusing the header, footer
 *   and icon sprite from index.html (edit those there, then re-run)
 * - Rewrites links so the site works at a domain root and under a sub-path
 * - Tags CSS/JS links with a content hash so browsers never mix old and new files
 * - Writes sitemap.xml and robots.txt
 */
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const ROOT = path.join(__dirname, "..");
const SITE = "https://flytripcart.com";
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");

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
const ASSETS = ["css/styles.css", "js/main.js", "js/config.js"];
const VERSION = Object.fromEntries(ASSETS.map((f) => [f, crypto.createHash("sha1").update(fs.readFileSync(path.join(ROOT, f))).digest("hex").slice(0, 8)]));
const versionAssets = (s) => s.replace(/(css\/styles\.css|js\/main\.js|js\/config\.js)(\?v=\w+)?"/g, (m, f) => `${f}?v=${VERSION[f]}"`);
const write = (p, s) => {
  const full = path.join(ROOT, p);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, p.endsWith(".html") ? versionAssets(localize(p, s)) : s);
  console.log("  wrote", p);
};
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/* ---------------- index.html: normalise and version ---------------- */
// index.html is stored with "./" links (see localize); turn them back into root-absolute ones first
let index = read("index.html").replace(/(\s(?:href|src|action)=")\.\//g, "$1/");

/* ---------------- Google reviews (data/reviews.json) ---------------- */
const inject = (html, name, content) => {
  const re = new RegExp(`(<!-- ${name}:start -->)[\\s\\S]*?(<!-- ${name}:end -->)`);
  if (!re.test(html)) throw new Error(`Missing ${name} markers in index.html`);
  return html.replace(re, `$1\n${content}\n$2`);
};
const { rating, count, reviews } = JSON.parse(read("data/reviews.json"));
const starRow = (n) => `<span class="stars" aria-label="${n} out of 5 stars">${Array.from({ length: 5 }, (_, i) => `<svg class="${i < n ? "" : "off"}" aria-hidden="true"><use href="#i-star"/></svg>`).join("")}</span>`;
const initials = (name) => name.replace(/[^A-Za-z .]/g, "").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("");
const reviewCard = (r, hidden) => `          <figure class="review-card"${hidden ? ' aria-hidden="true"' : ""}>
            ${starRow(r.stars)}
            <blockquote>“${esc(r.quote)}”</blockquote>
            <figcaption><span class="review-avatar" aria-hidden="true">${initials(r.name)}</span><span><strong>${esc(r.name)}</strong><small>${esc(r.trip)} · Google review</small></span></figcaption>
          </figure>`;
const [featured, ...rest] = reviews;
const half = Math.ceil(rest.length / 2);
const row = (list, dir) => `      <div class="reviews-row" data-dir="${dir}">
        <div class="reviews-track">
${list.map((r) => reviewCard(r)).join("\n")}
${list.map((r) => reviewCard(r, true)).join("\n")}
        </div>
      </div>`;
index = inject(index, "reviews", `      <div class="container">
        <figure class="review-feature reveal">
          ${starRow(featured.stars)}
          <blockquote>“${esc(featured.quote)}”</blockquote>
          <figcaption><strong>${esc(featured.name)}</strong> · ${esc(featured.trip)} · Google review</figcaption>
        </figure>
      </div>
      <div class="reviews-rows">
${row(rest.slice(0, half), "left")}
${row(rest.slice(half), "right")}
      </div>
      <div class="container reviews-foot"><a class="btn btn-ghost" data-google href="https://share.google/wooS5B8pvxaRQ2YwZ" target="_blank" rel="noopener"><span>Read all ${count} reviews on Google</span><svg class="icon" aria-hidden="true"><use href="#i-arrow"/></svg></a></div>`);
index = index.replace(/Google rating · \d+ reviews/, `Google rating · ${count} reviews`).replace(/data-count="[\d.]+">[\d.]+</, `data-count="${rating}">${rating}<`);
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
const headAssets = pick(/<link rel="preload" href="\/assets\/fonts\/cormorant-garamond[\s\S]*?<\/script>/, "font preloads");

function page({ title, description, canonical, body, noindex }) {
  return `<!DOCTYPE html>
<html lang="en-IN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  ${noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${SITE}${canonical}">`}
  <meta name="theme-color" content="#131416">
  <link rel="icon" href="/assets/img/favicon.svg" type="image/svg+xml">
  ${headAssets}
  <link rel="stylesheet" href="/css/styles.css">
  <script src="/js/config.js" defer></script>
  <script src="/js/main.js" defer></script>
</head>
<body class="subpage">
  ${sprite}
  <a class="skip-link" href="#main">Skip to content</a>
  ${header}
  <main id="main">${body}
  </main>
  ${footer}
  ${waFloat}
</body>
</html>
`;
}

const today = new Date().toISOString().slice(0, 10);

/* ---------------- legal pages ---------------- */
write(
  "privacy-policy/index.html",
  page({
    title: "Privacy Policy | Tripcart",
    description: "How Tripcart collects and uses the information you share through our website.",
    canonical: "/privacy-policy/",
    body: `
    <section class="legal"><div class="container legal-inner">
      <h1>Privacy Policy</h1>
      <p class="updated">Last updated: ${today}</p>
      <h2>What we collect</h2>
      <p>When you request a call-back through this website we collect the details you enter: your name, phone number, email address, the service you need, and, if you choose to share them, your destination, travel date, number of travellers, preferred way to be contacted and any other notes.</p>
      <p>When you send a suggestion through the "Tell Ashraf directly" form, we receive what you write and, only if you add them, your name and a phone number or email address. Suggestions go to our founder at <a href="mailto:ashraf@flytripcart.com">ashraf@flytripcart.com</a> and are used only to improve our service and, if you ask, to reply to you.</p>
      <h2>How we use it</h2>
      <ul>
        <li>To contact you about your request and prepare travel plans and quotes.</li>
        <li>To arrange the tickets, hotels, visas, transfers and other services you ask us for.</li>
      </ul>
      <p>We do not sell your personal information. We share it only with airlines, hotels, visa authorities and other travel suppliers where needed to complete arrangements you have requested.</p>
      <h2>WhatsApp, phone and email</h2>
      <p>If you contact us on WhatsApp, by phone or by email, your messages are handled under the terms of those services as well as this policy.</p>
      <h2>Third-party content</h2>
      <p>This website loads a map from Google Maps and photographs from Unsplash. These services may receive technical information such as your IP address when the page loads.</p>
      <h2>Your choices</h2>
      <p>To access, correct or delete the information you've shared with us, email <a href="mailto:info@flytripcart.com">info@flytripcart.com</a> or call <a href="tel:+919207744114">+91 92077 44114</a>.</p>
      <h2>Contact</h2>
      <p>Tripcart, 63/2907, Ground Floor, Emerald Mall, Mavoor Road, Calicut 673004, Kerala, India.</p>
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
      <p class="updated">Last updated: ${today}</p>
      <h2>About this website</h2>
      <p>This website is operated by Tripcart, 63/2907, Ground Floor, Emerald Mall, Mavoor Road, Calicut 673004, Kerala, India. It describes our travel services and lets you request a call-back.</p>
      <h2>Requests are not bookings</h2>
      <p>Requesting a call-back does not create a booking or reservation. Itineraries, prices and availability are confirmed only in writing by our team, and bookings are subject to the terms shared at that time and the conditions of the airlines, hotels and other suppliers involved.</p>
      <h2>Destination information</h2>
      <p>Destination descriptions and photographs on this website are for inspiration. Experiences, seasons and inclusions vary by date and supplier and are confirmed when you book.</p>
      <h2>Visas and travel documents</h2>
      <p>We assist with visa, passport and attestation applications, but decisions are made solely by the relevant authorities. Travellers are responsible for holding valid documents for their journey.</p>
      <h2>Contact</h2>
      <p>Questions about these terms: <a href="mailto:info@flytripcart.com">info@flytripcart.com</a> · <a href="tel:+919207744114">+91 92077 44114</a>.</p>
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
      <span class="notfound-code">404</span>
      <h1>This route isn't on our map</h1>
      <p>The page may have moved. Let's get you back on course.</p>
      <div class="final-actions">
        <a class="btn btn-primary btn-lg" href="/">Back to home</a>
        <a class="btn btn-ghost btn-lg" href="/#contact">Request a call</a>
      </div>
    </div></section>`,
  })
);

/* ---------------- sitemap + robots ---------------- */
const urls = ["/", "/privacy-policy/", "/terms/"];
write(
  "sitemap.xml",
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${SITE}${u}</loc><lastmod>${today}</lastmod><changefreq>${u === "/" ? "weekly" : "yearly"}</changefreq><priority>${u === "/" ? "1.0" : "0.3"}</priority></url>`).join("\n")}
</urlset>
`
);
write("robots.txt", `User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /data/\n\nSitemap: ${SITE}/sitemap.xml\n`);

console.log("Build complete.");
