/**
 * Tripcart local preview server (no dependencies).
 *
 *   node server.js            → http://localhost:8080
 *   PORT=3000 node server.js
 *
 * Serves the static site and handles POST /api/enquiry.php the same way the
 * production PHP handler does (validates, then appends to data/enquiries.jsonl),
 * so the enquiry form can be tested end-to-end locally. POST /api/feedback.php does the same
 * for the suggestions form (appends to data/feedback.jsonl).
 * In production, deploy the static files plus api/enquiry.php to PHP hosting.
 */
const http = require("http");
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(process.argv[2] || __dirname);
const PORT = Number(process.env.PORT) || 8080;
const DATA_DIR = path.join(__dirname, "data");

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".xml": "application/xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".webmanifest": "application/manifest+json",
};

const REQUIRED = ["destination", "travel_date", "travel_type", "name", "phone", "email"];
const TRAVEL_TYPES = ["Flights & tickets", "Holiday or private trip", "Hotels & resorts", "Visa, passport & attestation", "Corporate travel & conferences", "Hajj & Umrah", "Medical tourism", "Something else"];

function json(res, status, body) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(body));
}

function handleEnquiry(req, res) {
  let raw = "";
  req.on("data", (c) => {
    raw += c;
    if (raw.length > 20000) req.destroy();
  });
  req.on("end", () => {
    const params = new URLSearchParams(raw);
    const f = Object.fromEntries(params.entries());
    if (f.company_website) return json(res, 200, { ok: true }); // honeypot
    const errors = {};
    for (const k of REQUIRED) if (!f[k] || !String(f[k]).trim()) errors[k] = "Required";
    if (f.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) errors.email = "Invalid email";
    if (f.phone && f.phone.replace(/\D/g, "").length < 7) errors.phone = "Invalid phone";
    if (f.travel_type && !TRAVEL_TYPES.includes(f.travel_type)) errors.travel_type = "Invalid option";
    if (f.travellers && !(Number(f.travellers) >= 1)) errors.travellers = "Invalid number";
    if (Object.keys(errors).length) return json(res, 422, { ok: false, errors });
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const record = { received_at: new Date().toISOString(), ...f };
    fs.appendFileSync(path.join(DATA_DIR, "enquiries.jsonl"), JSON.stringify(record) + "\n");
    json(res, 200, { ok: true });
  });
}

const TOPICS = ["Suggestion", "Compliment", "Something to improve", "Other"];

function handleFeedback(req, res) {
  let raw = "";
  req.on("data", (c) => {
    raw += c;
    if (raw.length > 20000) req.destroy();
  });
  req.on("end", () => {
    const f = Object.fromEntries(new URLSearchParams(raw).entries());
    if (f.company_website) return json(res, 200, { ok: true }); // honeypot
    const errors = {};
    if (!f.message || f.message.trim().length < 10) errors.message = "Please write at least a sentence (10 characters).";
    const c = (f.contact || "").trim();
    const okContact = !c || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c) || (/^[0-9+()\-\s]+$/.test(c) && c.replace(/\D/g, "").length >= 7);
    if (!okContact) errors.contact = "Enter a valid phone number or email, or leave it blank.";
    if (Object.keys(errors).length) return json(res, 422, { ok: false, errors });
    if (!TOPICS.includes(f.topic)) f.topic = "Suggestion";
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.appendFileSync(path.join(DATA_DIR, "feedback.jsonl"), JSON.stringify({ received_at: new Date().toISOString(), ...f }) + "\n");
    json(res, 200, { ok: true });
  });
}

http
  .createServer((req, res) => {
    const url = new URL(req.url, "http://localhost");
    if (url.pathname === "/api/enquiry.php") {
      if (req.method !== "POST") return json(res, 405, { ok: false });
      return handleEnquiry(req, res);
    }
    if (url.pathname === "/api/feedback.php") {
      if (req.method !== "POST") return json(res, 405, { ok: false });
      return handleFeedback(req, res);
    }
    let p = path.normalize(path.join(ROOT, decodeURIComponent(url.pathname)));
    if (!p.startsWith(ROOT)) {
      res.writeHead(403);
      return res.end();
    }
    if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, "index.html");
    fs.readFile(p, (err, buf) => {
      if (err) {
        const nf = path.join(ROOT, "404.html");
        res.writeHead(404, { "Content-Type": TYPES[".html"] });
        return res.end(fs.existsSync(nf) ? fs.readFileSync(nf) : "Not found");
      }
      res.writeHead(200, { "Content-Type": TYPES[path.extname(p).toLowerCase()] || "application/octet-stream" });
      res.end(buf);
    });
  })
  .listen(PORT, () => console.log(`Tripcart preview → http://localhost:${PORT}`));
