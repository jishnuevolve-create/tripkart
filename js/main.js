/* Tripcart — site behaviour (no dependencies) */
(function () {
  "use strict";
  document.documentElement.classList.add("js");

  const C = window.TRIPCART || {};
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const waLink = (text) =>
    `https://wa.me/${C.whatsapp || "919207744114"}${text ? `?text=${encodeURIComponent(text)}` : ""}`;

  /* ---------- WhatsApp links with prefilled messages ---------- */
  $$("[data-wa]").forEach((a) => {
    if (!a.hasAttribute("data-wa-from-form")) a.href = waLink(a.dataset.waText || "");
  });

  /* ---------- Year ---------- */
  $$("[data-year]").forEach((el) => (el.textContent = new Date().getFullYear()));

  /* ---------- Header: transparent → solid ---------- */
  const header = $("[data-header]");
  const isSubPage = document.body.classList.contains("page-sub");
  const onScroll = () => {
    if (!header) return;
    header.classList.toggle("is-solid", isSubPage || window.scrollY > 40);
  };
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  /* ---------- Mobile nav ---------- */
  const toggle = $("[data-nav-toggle]");
  const nav = $("#main-nav");
  if (toggle && nav) {
    const backdrop = document.createElement("div");
    backdrop.className = "nav-backdrop";
    document.body.appendChild(backdrop);
    const setOpen = (open) => {
      nav.classList.toggle("is-open", open);
      backdrop.classList.toggle("is-open", open);
      document.body.classList.toggle("nav-open", open);
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      if (open) {
        header.classList.add("is-solid");
        const first = nav.querySelector("a");
        first && first.focus({ preventScroll: true });
      } else onScroll();
    };
    toggle.addEventListener("click", () => setOpen(!nav.classList.contains("is-open")));
    backdrop.addEventListener("click", () => setOpen(false));
    nav.addEventListener("click", (e) => e.target.closest("a") && setOpen(false));
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && nav.classList.contains("is-open")) {
        setOpen(false);
        toggle.focus();
      }
    });
    window.matchMedia("(min-width: 961px)").addEventListener("change", (m) => m.matches && setOpen(false));
  }

  /* ---------- Active nav link on scroll ---------- */
  const navLinks = $$('.main-nav ul a[href^="#"]');
  if ("IntersectionObserver" in window && navLinks.length) {
    const map = new Map();
    navLinks.forEach((a) => {
      const sec = document.getElementById(a.getAttribute("href").slice(1));
      if (sec) map.set(sec, a);
    });
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            navLinks.forEach((l) => l.removeAttribute("aria-current"));
            map.get(en.target).setAttribute("aria-current", "true");
          }
        });
      },
      { rootMargin: "-45% 0px -50% 0px" }
    );
    map.forEach((_, sec) => io.observe(sec));
  }

  /* ---------- Reveal on scroll ---------- */
  const reveals = $$(".reveal");
  if (!reduceMotion && "IntersectionObserver" in window) {
    // stagger siblings
    const groups = new Map();
    reveals.forEach((el) => {
      const p = el.parentElement;
      const i = groups.get(p) || 0;
      el.style.setProperty("--d", `${Math.min(i, 6) * 0.08}s`);
      groups.set(p, i + 1);
    });
    const ro = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            en.target.classList.add("is-visible");
            ro.unobserve(en.target);
          }
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    );
    reveals.forEach((el) => ro.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add("is-visible"));
  }

  /* ---------- Package filters ---------- */
  const grid = $("[data-package-grid]");
  const chips = $$("[data-filter]");
  if (grid && chips.length) {
    const cards = $$(".package-card", grid);
    const apply = (f, animate) => {
      chips.forEach((c) => {
        const on = c.dataset.filter === f;
        c.classList.toggle("is-active", on);
        c.setAttribute("aria-pressed", String(on));
      });
      cards.forEach((card) => {
        const cats = (card.dataset.categories || "").split(" ");
        const show = f === "all" || cats.includes(f);
        card.classList.toggle("is-hidden", !show);
        card.classList.remove("is-entering");
        if (show && animate && !reduceMotion) {
          void card.offsetWidth;
          card.classList.add("is-entering");
        }
        if (show) card.classList.add("is-visible");
      });
    };
    chips.forEach((c) =>
      c.addEventListener("click", () => {
        apply(c.dataset.filter, true);
        if (history.replaceState) {
          const url = new URL(location.href);
          c.dataset.filter === "all" ? url.searchParams.delete("type") : url.searchParams.set("type", c.dataset.filter);
          history.replaceState(null, "", url);
        }
      })
    );
    const initial = new URLSearchParams(location.search).get("type");
    if (initial && chips.some((c) => c.dataset.filter === initial)) apply(initial, false);
  }

  /* ---------- Testimonials (genuine reviews from config) ---------- */
  const tWrap = $("[data-testimonials]");
  const reviews = Array.isArray(C.testimonials) ? C.testimonials.filter((t) => t && t.name && t.quote) : [];
  if (tWrap && reviews.length) {
    const esc = (s) => String(s).replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
    const stars = (n) =>
      n ? `<div class="story-stars" aria-label="Rated ${n} out of 5">${'<svg class="icon" aria-hidden="true"><use href="#i-star"/></svg>'.repeat(Math.max(0, Math.min(5, Math.round(n))))}</div>` : "";
    tWrap.innerHTML = `
      <div class="carousel">
        <div class="carousel-track" tabindex="0" aria-label="Traveller reviews">
          ${reviews
            .map(
              (t) => `<figure class="story-card">
                ${stars(t.rating)}
                <blockquote class="story-quote">“${esc(t.quote)}”</blockquote>
                <figcaption class="story-person">
                  ${t.photo ? `<img class="story-avatar" src="${esc(t.photo)}" alt="" loading="lazy" width="46" height="46">` : `<span class="story-avatar" aria-hidden="true">${esc(t.name.trim()[0])}</span>`}
                  <span><strong>${esc(t.name)}</strong><span>${esc([t.trip, t.source].filter(Boolean).join(" · "))}</span></span>
                </figcaption>
              </figure>`
            )
            .join("")}
        </div>
        <div class="carousel-controls">
          <button class="carousel-btn" type="button" data-prev aria-label="Previous review"><svg class="icon"><use href="#i-chev-l"/></svg></button>
          <button class="carousel-btn" type="button" data-next aria-label="Next review"><svg class="icon"><use href="#i-chev-r"/></svg></button>
        </div>
      </div>`;
    const track = $(".carousel-track", tWrap);
    const prev = $("[data-prev]", tWrap);
    const next = $("[data-next]", tWrap);
    const step = () => (track.firstElementChild ? track.firstElementChild.getBoundingClientRect().width + 24 : 300);
    const update = () => {
      prev.disabled = track.scrollLeft < 8;
      next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 8;
    };
    prev.addEventListener("click", () => track.scrollBy({ left: -step() }));
    next.addEventListener("click", () => track.scrollBy({ left: step() }));
    track.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();
  }

  /* ---------- Enquiry form ---------- */
  const form = $("#enquiry-form");
  const success = $("[data-form-success]");
  const destInput = $("#f-dest");
  const typeSelect = $("#f-type");
  const notes = $("#f-notes");

  // Prefill from "Enquire now" links
  $$("[data-enquire], [data-enquire-dest]").forEach((a) =>
    a.addEventListener("click", () => {
      if (!form) return;
      if (a.dataset.enquireDest && destInput) destInput.value = a.dataset.enquireDest;
      if (a.dataset.enquire && notes && !notes.value) notes.value = `I'm interested in: ${a.dataset.enquire}. `;
    })
  );
  // Prefill from URL (?destination=…) e.g. coming from a package page
  if (form) {
    const qp = new URLSearchParams(location.search);
    if (qp.get("destination") && destInput) destInput.value = qp.get("destination").slice(0, 100);
    if (qp.get("travel_type") && typeSelect) typeSelect.value = qp.get("travel_type");
  }

  if (form) {
    const dateInput = $("#f-date");
    if (dateInput) dateInput.min = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);

    const rules = {
      name: (v) => (v.trim().length >= 2 ? "" : "Please enter your full name."),
      phone: (v) => (v.replace(/\D/g, "").length >= 7 && /^[0-9+()\-\s]+$/.test(v) ? "" : "Please enter a valid phone number."),
      email: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? "" : "Please enter a valid email address."),
      destination: (v) => (v.trim() ? "" : "Tell us where you'd like to go."),
      travel_type: (v) => (v ? "" : "Please choose a travel type."),
      travellers: (v) => (Number(v) >= 1 && Number(v) <= 200 ? "" : "Enter the number of travellers (1 or more)."),
      travel_date: (v) => (!v || v >= (dateInput ? dateInput.min : "") ? "" : "Please choose a date in the future."),
    };

    const setError = (input, msg) => {
      const field = input.closest(".field");
      const err = field && field.querySelector(".field-error");
      field && field.classList.toggle("has-error", !!msg);
      input.setAttribute("aria-invalid", msg ? "true" : "false");
      if (err) {
        err.textContent = msg;
        input.setAttribute("aria-describedby", err.id);
      }
    };
    const validateField = (input) => {
      const rule = rules[input.name];
      if (!rule) return true;
      const msg = rule(input.value);
      setError(input, msg);
      return !msg;
    };
    $$("input, select", form).forEach((el) => {
      el.addEventListener("blur", () => el.value && validateField(el));
      el.addEventListener("input", () => el.closest(".has-error") && validateField(el));
    });

    const status = $("[data-form-status]", form);
    const btn = $("[data-submit]", form);

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      status.className = "form-status";
      status.textContent = "";
      const inputs = $$("input, select", form).filter((el) => rules[el.name]);
      const firstBad = inputs.find((el) => !validateField(el));
      inputs.forEach(validateField);
      if (firstBad) {
        firstBad.focus();
        status.textContent = "Please check the highlighted fields.";
        return;
      }

      const data = new FormData(form);
      data.append("page", location.pathname);
      const endpoint = C.formEndpoint || form.getAttribute("action");
      const isFormSubmit = /formsubmit\.co/.test(endpoint);
      if (isFormSubmit) {
        // Spam trap filled → pretend success without sending
        if (data.get("company_website")) {
          form.hidden = true;
          if (success) success.hidden = false;
          return;
        }
        data.delete("company_website");
        data.append("_subject", `New trip enquiry: ${data.get("destination")} – ${data.get("name")}`);
        data.append("_template", "table");
        data.append("_captcha", "false");
        data.append("_replyto", data.get("email"));
      }
      btn.classList.add("is-loading");
      btn.setAttribute("aria-busy", "true");
      $(".btn-label", btn).textContent = "Sending your request…";

      try {
        const res = await fetch(endpoint, {
          method: "POST",
          headers: { Accept: "application/json" },
          body: new URLSearchParams(data),
        });
        let body = {};
        try { body = await res.json(); } catch (_) {}
        if (!res.ok || body.ok === false || body.success === false || body.success === "false") {
          if (body.errors) {
            Object.entries(body.errors).forEach(([k, v]) => {
              const el = form.elements[k];
              el && setError(el, typeof v === "string" && v !== "Required" ? v : "Please check this field.");
            });
          }
          throw new Error("Request failed");
        }
        // Success → prefilled WhatsApp follow-up
        const summary = `Hi Tripcart, I just sent a trip request.\nName: ${data.get("name")}\nDestination: ${data.get("destination")}\nTravel type: ${data.get("travel_type")}\nTravellers: ${data.get("travellers")}${data.get("travel_date") ? `\nDate: ${data.get("travel_date")}` : ""}`;
        const waBtn = success && $("[data-wa-from-form]", success);
        if (waBtn) waBtn.href = waLink(summary);
        form.hidden = true;
        if (success) {
          success.hidden = false;
          success.focus();
        }
      } catch (err) {
        const text = `Hi Tripcart, I'd like to plan a trip.\nName: ${data.get("name")}\nDestination: ${data.get("destination")}\nTravel type: ${data.get("travel_type")}\nTravellers: ${data.get("travellers")}`;
        status.className = "form-status is-error";
        status.innerHTML = `We couldn't send your request just now. Please try again, or <a href="${waLink(text)}" target="_blank" rel="noopener">send it on WhatsApp</a> / call <a href="tel:${C.phoneHref || "+919207744114"}">${C.phone || "+91 9207 744114"}</a>.`;
      } finally {
        btn.classList.remove("is-loading");
        btn.removeAttribute("aria-busy");
        $(".btn-label", btn).textContent = "Get a Free Travel Consultation";
      }
    });

    const reset = success && $("[data-form-reset]", success);
    reset &&
      reset.addEventListener("click", () => {
        form.reset();
        $$(".has-error", form).forEach((f) => f.classList.remove("has-error"));
        success.hidden = true;
        form.hidden = false;
        $("#f-name").focus();
      });
  }
})();
