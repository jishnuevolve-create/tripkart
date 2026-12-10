# Tripcart website redesign

A static, dependency-free site for flytripcart.com: plain HTML, CSS and JS, a small Node build script, and a PHP enquiry handler.

## Preview locally

```
node server.js
```
Open http://localhost:8080. The local server also handles the enquiry form and saves submissions to `data/enquiries.jsonl`.

## Edit content

| What | Where |
|---|---|
| Phone, WhatsApp, email, socials, form endpoint, testimonials | `js/config.js` |
| Holiday packages (name, image, tagline, categories, optional duration/price/inclusions) | `data/packages.json`, then run `node scripts/build.js` |
| Homepage sections, header, footer | `index.html` (sub-pages reuse its header and footer, so run the build after editing) |
| Colours, fonts, spacing | design tokens at the top of `css/styles.css` |

`node scripts/build.js` regenerates the package cards on the homepage, `/packages/`, each `/packages/<slug>/` page, `/privacy-policy/`, `/terms/`, `404.html`, `sitemap.xml` and `robots.txt`.

**Testimonials:** add only genuine reviews to `testimonials` in `js/config.js`. The carousel appears automatically. While the list is empty, the section invites travellers to share feedback instead.

**Package details:** leave `duration`, `price` and `inclusions` as `null` until verified. The site then shows "Tailored to your dates".

## Deploy (cPanel or any PHP host)

1. Upload everything except `server.js`, `scripts/`, `.claude/` and `README.md`.
2. In `api/enquiry.php`, check `TO_EMAIL` and set `FROM_EMAIL` to a mailbox on the flytripcart.com domain.
3. Every enquiry is also appended to `data/enquiries.csv` (blocked from public access by `.htaccess`), so no lead is lost if email delivery fails.
4. Submit a test enquiry and confirm the email arrives.

## GitHub Pages

Every push to `main` runs `.github/workflows/pages.yml`, which builds the site and publishes it to the `gh-pages` branch (served at https://jishnuevolve-create.github.io/tripkart/). GitHub Pages cannot run PHP, so on github.io the form sends enquiries through FormSubmit to info@flytripcart.com. The first enquiry triggers a one-time activation email to that inbox, and enquiries are only delivered after the link in it is clicked.

## Before launch

- Confirm that +91 9207 744114 is on WhatsApp (set in `js/config.js`).
- Add Facebook or other social links to `js/config.js` and the footer if they exist.
- The photos are hot-linked from Unsplash (free licence) and served as WebP/AVIF automatically. Replace them with Tripcart's own photos where you have them.
