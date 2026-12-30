# Tripcart website

Positioned as a private travel desk for business owners, executives and their families (no fixed packages: every journey is built on request). A static, dependency-free site for flytripcart.com: plain HTML, CSS and JS, a small Node build script, and a PHP enquiry handler.

## Preview locally

```
node server.js
```
Open http://localhost:8080. The local server also handles the enquiry form and saves submissions to `data/enquiries.jsonl`.

## Edit content

| What | Where |
|---|---|
| Phones, WhatsApp, email, Google listing link, socials, form endpoint | `js/config.js` |
| Google rating, review count and quoted reviews | the "STANDARDS + GOOGLE" block in `index.html` (keep them in step with the live Google listing) |
| Homepage sections, header, footer | `index.html` (sub-pages reuse its header and footer, so run the build after editing) |
| Colours, fonts, spacing | design tokens at the top of `css/styles.css` |

`node scripts/build.js` regenerates `/privacy-policy/`, `/terms/`, `404.html`, `sitemap.xml` and `robots.txt`, and adds cache-busting version tags to the CSS/JS links.

**Structure for the planned React move:** each homepage section is a self-contained `<section>` with its own CSS block and JS block in `main.js`, so each maps to one component.

## Deploy (cPanel or any PHP host)

1. Upload everything except `server.js`, `scripts/`, `.claude/` and `README.md`.
2. In `api/enquiry.php`, check `TO_EMAIL` and set `FROM_EMAIL` to a mailbox on the flytripcart.com domain.
3. Every enquiry is also appended to `data/enquiries.csv` (blocked from public access by `.htaccess`), so no lead is lost if email delivery fails.
4. Submit a test enquiry and confirm the email arrives.
5. The suggestions form ("Tell Ashraf directly") posts to `api/feedback.php`, which emails ashraf@flytripcart.com and keeps a copy in `data/feedback.csv`. Send a test suggestion too.

### Automatic upload

`.github/workflows/cpanel.yml` builds the site and uploads it to `public_html` over encrypted FTP. It is started by hand from the Actions tab until the first launch is checked. It needs three repository secrets: `FTP_SERVER` (`svr50.eworld.co.in`, which the server certificate covers), `FTP_USERNAME` and `FTP_PASSWORD`. `data/` on the server is never touched.

## GitHub Pages

Every push to `main` runs `.github/workflows/pages.yml`, which builds the site and publishes it to the `gh-pages` branch (served at https://jishnuevolve-create.github.io/tripkart/). GitHub Pages cannot run PHP, so on github.io the form sends enquiries through FormSubmit to info@flytripcart.com. The first enquiry triggers a one-time activation email to that inbox, and enquiries are only delivered after the link in it is clicked. The suggestions form works the same way but sends to ashraf@flytripcart.com, so that inbox gets its own one-time activation email to click.

## Before launch

- Confirm WhatsApp is +91 92077 44115 (from the Google listing and Instagram; set in `js/config.js`).
- Add Facebook or other social links to `js/config.js` and the footer if they exist.
- The photos are hot-linked from Unsplash (free licence) and served as WebP/AVIF automatically. Replace them with Tripcart's own photos where you have them.
