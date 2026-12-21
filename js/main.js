/* Tripcart: site behaviour (no dependencies) */
(function () {
  "use strict";

  const root = document.documentElement;
  root.classList.add("js");
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove("is-loading")));

  const C = window.TRIPCART || {};
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const desktop = window.matchMedia("(min-width: 1041px)");

  /* ---------- Intro curtain: once per visit ---------- */
  const intro = $("[data-intro]");
  if (intro) {
    try { sessionStorage.setItem("tc-intro", "1"); } catch (_) {}
    setTimeout(() => intro.remove(), reduced ? 0 : 2300);
  }

  /* ---------- Business details from config ---------- */
  const waLink = (text) => `https://wa.me/${C.whatsapp || "919207744115"}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
  $$("[data-wa]").forEach((a) => (a.href = waLink(a.dataset.waText || "")));
  if (C.phoneHref) $$("[data-tel]").forEach((a) => (a.href = `tel:${C.phoneHref}`));
  if (C.phone) $$("[data-phone-text]").forEach((s) => (s.textContent = C.phone));
  if (C.googleUrl) $$("[data-google]").forEach((a) => (a.href = C.googleUrl));
  if (C.mapsUrl) $$("[data-maps]").forEach((a) => (a.href = C.mapsUrl));
  $$("[data-year]").forEach((s) => (s.textContent = new Date().getFullYear()));

  /* ---------- Header ---------- */
  const header = $("[data-header]");
  const progress = $("[data-progress]");
  let lastY = window.scrollY;
  const updateHeader = (y) => {
    if (!header) return;
    header.classList.toggle("is-solid", y > 40);
    const goingDown = y > lastY + 4, goingUp = y < lastY - 4;
    if (goingDown && y > 600 && !root.classList.contains("nav-is-open")) header.classList.add("is-hidden");
    if (goingUp || y < 600) header.classList.remove("is-hidden");
    lastY = y;
    const max = document.documentElement.scrollHeight - innerHeight;
    if (progress) progress.style.setProperty("--p", max > 0 ? (y / max).toFixed(4) : 0);
  };

  /* ---------- Mobile navigation ---------- */
  const toggle = $("[data-nav-toggle]");
  const nav = $("#main-nav");
  $$(".nav-list a").forEach((a, i) => a.style.setProperty("--n", i));
  const setNav = (open) => {
    root.classList.toggle("nav-is-open", open);
    toggle && toggle.setAttribute("aria-expanded", String(open));
  };
  toggle && toggle.addEventListener("click", () => setNav(!root.classList.contains("nav-is-open")));
  nav && nav.addEventListener("click", (e) => { if (e.target.closest("a")) setNav(false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") setNav(false); });
  desktop.addEventListener("change", () => setNav(false));

  /* ---------- Active nav link ---------- */
  const navLinks = $$(".nav-list a[href^='#']");
  if ("IntersectionObserver" in window && navLinks.length) {
    const map = new Map(navLinks.map((a) => [a.getAttribute("href").slice(1), a]));
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        navLinks.forEach((a) => a.classList.remove("is-active"));
        const a = map.get(en.target.id);
        a && a.classList.add("is-active");
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    map.forEach((_, id) => { const s = document.getElementById(id); s && io.observe(s); });
  }

  /* ---------- Split headings into words ---------- */
  const splitWords = (el, cls) => {
    let i = 0;
    const walk = (node) => {
      Array.from(node.childNodes).forEach((child) => {
        if (child.nodeType === 3) {
          const frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(" ")); return; }
            const w = document.createElement("span");
            w.className = cls === "w" ? "w" : cls;
            if (cls === "w") {
              const inner = document.createElement("span");
              inner.className = "wi";
              inner.style.setProperty("--wi", i++);
              inner.textContent = part;
              w.appendChild(inner);
            } else {
              w.textContent = part;
              i++;
            }
            frag.appendChild(w);
          });
          child.replaceWith(frag);
        } else if (child.nodeType === 1) {
          walk(child);
        }
      });
    };
    walk(el);
    return i;
  };
  if (!reduced) {
    $$("[data-split], [data-split-hero]").forEach((el) => {
      el.setAttribute("aria-label", el.textContent.replace(/\s+/g, " ").trim());
      splitWords(el, "w");
      $$(".w", el).forEach((w) => w.setAttribute("aria-hidden", "true"));
      el.classList.add("split-ready");
    });
  }

  /* ---------- Reveal on scroll ---------- */
  const revealEls = $$(".reveal, .reveal-mask, [data-split]");
  if ("IntersectionObserver" in window && !reduced) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) { en.target.classList.add("is-visible"); io.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -12% 0px", threshold: 0.05 });
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("is-visible"));
  }

  /* ---------- Statement: words fill in as you scroll ---------- */
  const fill = $("[data-fill]");
  let fillWords = [];
  if (fill && !reduced) {
    splitWords(fill, "fw");
    fillWords = $$(".fw", fill);
  }

  /* ---------- Story: steps drive the pinned image ---------- */
  const steps = $$("[data-story-step]");
  const storyImgs = $$("[data-story-img]");
  const storyNum = $("[data-story-num]");
  if (steps.length && "IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        const idx = steps.indexOf(en.target);
        steps.forEach((s, i) => s.classList.toggle("is-active", i === idx));
        storyImgs.forEach((img, i) => img.classList.toggle("is-active", i === idx));
        if (storyNum) storyNum.textContent = String(idx + 1).padStart(2, "0");
      });
    }, { rootMargin: "-45% 0px -45% 0px" });
    steps.forEach((s) => io.observe(s));
  }

  /* ---------- Destinations reel: vertical scroll drives horizontal track ---------- */
  const reel = $("[data-reel]");
  const reelTrack = $("[data-reel-track]");
  const reelBar = $("[data-reel-bar]");
  let reelDist = 0;
  const sizeReel = () => {
    if (!reel || !reelTrack) return;
    const pinned = desktop.matches && !reduced;
    reel.classList.toggle("is-static", !pinned);
    if (!pinned) { reel.style.height = ""; reelTrack.style.transform = ""; reelDist = 0; return; }
    reelDist = Math.max(0, reelTrack.scrollWidth - innerWidth);
    reel.style.height = `${innerHeight + reelDist}px`;
  };

  /* ---------- Magnetic buttons ---------- */
  if (finePointer && !reduced) {
    $$(".magnetic").forEach((btn) => {
      btn.addEventListener("mousemove", (e) => {
        const r = btn.getBoundingClientRect();
        btn.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.22}px, ${(e.clientY - r.top - r.height / 2) * 0.32}px)`;
      });
      btn.addEventListener("mouseleave", () => (btn.style.transform = ""));
    });
  }

  /* ---------- Rating counter ---------- */
  const counter = $("[data-count]");
  if (counter && "IntersectionObserver" in window && !reduced) {
    const target = parseFloat(counter.dataset.count);
    counter.textContent = "0.0";
    const io = new IntersectionObserver((entries) => {
      if (!entries[0].isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      const tick = (now) => {
        const t = clamp((now - t0) / 1600);
        counter.textContent = (target * (1 - Math.pow(1 - t, 4))).toFixed(1);
        if (t < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }, { threshold: 0.6 });
    io.observe(counter);
  }

  /* ---------- Hero photo slider ---------- */
  const heroEl = $("[data-hero]");
  const slides = $$("[data-hero-slide]");
  const dots = $$("[data-hero-dot]");
  if (heroEl && slides.length > 1) {
    const countEl = $("[data-hero-count]");
    const placeEl = $("[data-hero-place]");
    let current = 0;
    const loadSlide = (s) => {
      const img = $("img", s);
      if (img && img.dataset.src) {
        img.srcset = img.dataset.srcset; img.src = img.dataset.src;
        delete img.dataset.src; delete img.dataset.srcset;
      }
    };
    const show = (n) => {
      n = (n + slides.length) % slides.length;
      if (n === current) return;
      loadSlide(slides[n]);
      slides.forEach((s, i) => {
        if (i !== current) s.classList.remove("is-leaving"); else s.classList.add("is-leaving");
        s.classList.toggle("is-active", i === n);
        s.setAttribute("aria-hidden", i === n ? "false" : "true");
      });
      dots.forEach((d, i) => {
        d.classList.remove("is-active");
        d.classList.toggle("is-done", i < n);
        if (i === n) { void d.offsetWidth; d.classList.add("is-active"); d.setAttribute("aria-current", "true"); }
        else d.removeAttribute("aria-current");
      });
      if (countEl) countEl.textContent = String(n + 1).padStart(2, "0");
      if (placeEl) placeEl.textContent = slides[n].dataset.place || "";
      const left = slides[current];
      clearTimeout(left._t);
      left._t = setTimeout(() => left.classList.remove("is-leaving"), 1700);
      current = n;
      loadSlide(slides[(n + 1) % slides.length]);
    };
    // The progress bar of the active dot is the timer: when it fills, move on.
    dots.forEach((d, i) => {
      d.addEventListener("click", () => show(i));
      d.addEventListener("animationend", () => { if (i === current && !reduced) show(current + 1); });
    });
    if (reduced) heroEl.classList.add("is-paused");
    // Load the second photo once the page has settled, the rest as they come up.
    window.addEventListener("load", () => {
      loadSlide(slides[1]);
      setTimeout(() => slides.forEach(loadSlide), 2500);
    });
    // Pause while the hero is off screen or the tab is hidden.
    let heroVisible = true;
    const setPaused = () => heroEl.classList.toggle("is-paused", reduced || !heroVisible || document.hidden);
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(([e]) => { heroVisible = e.isIntersecting; setPaused(); }, { threshold: 0.2 }).observe(heroEl);
    }
    document.addEventListener("visibilitychange", setPaused);
    // Swipe on touch screens.
    let sx = null, sy = 0;
    heroEl.addEventListener("touchstart", (e) => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
    heroEl.addEventListener("touchend", (e) => {
      if (sx === null) return;
      const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) show(current + (dx < 0 ? 1 : -1));
      sx = null;
    }, { passive: true });
  }

  /* ---------- One scroll loop for all scroll-linked motion ---------- */
  const hero = $("[data-hero]");
  const heroFrame = $("[data-hero-frame]");
  const heroCopy = $("[data-hero-copy]");
  const parallax = $$("[data-parallax]");
  const stackCards = $$(".stack-card");
  const finalSpans = $$("[data-final] > span");
  let ticking = false;

  const frame = () => {
    ticking = false;
    const y = window.scrollY;
    const vh = innerHeight;
    updateHeader(y);
    if (reduced) return;

    // Hero: the full-bleed image draws in to a framed card as you leave it
    if (hero && heroFrame) {
      const p = clamp(y / vh);
      heroFrame.style.setProperty("--hi", `${(p * Math.min(56, innerWidth * 0.04)).toFixed(1)}px`);
      heroFrame.style.setProperty("--hr", `${(p * 18).toFixed(1)}px`);
      heroFrame.style.setProperty("--hs", p.toFixed(3));
      if (heroCopy && desktop.matches) {
        heroCopy.style.transform = `translate3d(0, ${(-p * 90).toFixed(1)}px, 0)`;
        heroCopy.style.opacity = (1 - p * 1.3).toFixed(3);
      }
    }

    // Statement fill
    if (fillWords.length) {
      const r = fill.getBoundingClientRect();
      const t = clamp((vh * 0.85 - r.top) / (r.height + vh * 0.35));
      const n = Math.round(t * fillWords.length);
      fillWords.forEach((w, i) => w.classList.toggle("on", i < n));
    }

    // Parallax images
    parallax.forEach((img) => {
      const r = img.parentElement.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) return;
      const amt = parseFloat(img.dataset.parallax) || 60;
      const t = (r.top + r.height / 2 - vh / 2) / vh;
      img.style.transform = `translate3d(0, ${(t * amt).toFixed(1)}px, 0) scale(1.15)`;
    });

    // Stacked client cards: each one settles back as the next slides over it
    if (stackCards.length && innerWidth > 640) {
      stackCards.forEach((card, i) => {
        const next = stackCards[i + 1];
        if (!next) return;
        const a = card.getBoundingClientRect();
        const b = next.getBoundingClientRect();
        const p = clamp((a.bottom - b.top) / a.height);
        card.style.setProperty("--s", (1 - p * 0.06).toFixed(4));
        const media = card.querySelector(".stack-media");
        media && media.style.setProperty("--dim", (p * 0.55).toFixed(3));
      });
    }

    // Reel
    if (reel && reelDist > 0) {
      const r = reel.getBoundingClientRect();
      const t = clamp(-r.top / (r.height - vh));
      reelTrack.style.transform = `translate3d(${(-t * reelDist).toFixed(1)}px, 0, 0)`;
      reelBar && (reelBar.style.transform = `scaleX(${t.toFixed(4)})`);
    }

    // Final headline: words rise into place
    if (finalSpans.length) {
      const r = finalSpans[0].parentElement.getBoundingClientRect();
      finalSpans.forEach((s, i) => {
        const f = clamp((vh - r.top) / (vh * 0.55) - i * 0.18);
        s.style.setProperty("--f", f.toFixed(3));
      });
    }
  };
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } };
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", () => { sizeReel(); onScroll(); });
  window.addEventListener("load", () => { sizeReel(); onScroll(); });
  sizeReel();
  frame();

  // Send a form, giving up after 20 seconds so a slow or unreachable mail service
  // shows the WhatsApp / call / email fallback instead of "Sending…" forever.
  const postForm = (endpoint, data, ms = 20000) => {
    const ctrl = "AbortController" in window ? new AbortController() : null;
    const timer = ctrl && setTimeout(() => ctrl.abort(), ms);
    return fetch(endpoint, { method: "POST", headers: { Accept: "application/json" }, body: new URLSearchParams(data), signal: ctrl ? ctrl.signal : undefined })
      .finally(() => timer && clearTimeout(timer));
  };

  /* ---------- Enquiry form ---------- */
  const form = $("#enquiry-form");
  const success = $("[data-form-success]");
  const typeSelect = form && form.elements.travel_type;
  const destInput = form && form.elements.destination;
  const dateInput = form && form.elements.travel_date;
  if (dateInput) dateInput.min = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);

  // Prefill from links and from ?destination= / ?service=
  const setType = (v) => {
    if (!typeSelect || !v) return;
    const opt = Array.from(typeSelect.options).find((o) => o.value === v || o.text === v);
    if (opt) typeSelect.value = opt.value;
  };
  document.addEventListener("click", (e) => {
    const a = e.target.closest("[data-enquire-type], [data-enquire-dest]");
    if (!a || !form) return;
    if (a.dataset.enquireType) setType(a.dataset.enquireType);
    if (a.dataset.enquireDest) {
      if (destInput) destInput.value = a.dataset.enquireDest;
      if (typeSelect && !typeSelect.value) setType("Holiday or private trip");
    }
  });
  const params = new URLSearchParams(location.search);
  if (form && params.get("destination") && destInput) destInput.value = params.get("destination").slice(0, 100);
  if (form && params.get("service")) setType(params.get("service"));

  if (form) {
    const rules = {
      name: (v) => (v.trim().length >= 2 ? "" : "Please enter your full name."),
      phone: (v) => (v.replace(/\D/g, "").length >= 7 && /^[0-9+()\-\s]+$/.test(v) ? "" : "Please enter a valid phone number."),
      email: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? "" : "Please enter a valid email address."),
      travel_type: (v) => (v ? "" : "Please choose how we can help."),
      travellers: (v) => (!v || (Number(v) >= 1 && Number(v) <= 500) ? "" : "Enter a number from 1 to 500."),
      destination: (v) => (v.trim().length >= 2 ? "" : "Please tell us where you'd like to go."),
      travel_date: (v) => (!v ? "Please choose your travel date." : v >= (dateInput ? dateInput.min : "") ? "" : "Please choose a date in the future."),
    };
    const setError = (input, msg) => {
      const field = input.closest(".field");
      const err = field && field.querySelector(".field-error");
      field && field.classList.toggle("has-error", !!msg);
      input.setAttribute("aria-invalid", msg ? "true" : "false");
      if (err) { err.textContent = msg; input.setAttribute("aria-describedby", err.id); }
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
      el.addEventListener("change", () => el.closest(".has-error") && validateField(el));
    });

    const status = $("[data-form-status]", form);
    const btn = $("[data-submit]", form);
    const label = $(".btn-label", btn);
    const summaryOf = (d, intro) =>
      [intro, `Name: ${d.get("name")}`, `Request: ${d.get("travel_type")}`,
        d.get("destination") && `Destination: ${d.get("destination")}`,
        d.get("travel_date") && `Date: ${d.get("travel_date")}`,
        d.get("travellers") && `Travellers: ${d.get("travellers")}`].filter(Boolean).join("\n");

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      status.className = "form-status";
      status.textContent = "";
      const inputs = $$("input, select", form).filter((el) => rules[el.name]);
      const firstBad = inputs.find((el) => !validateField(el));
      inputs.forEach(validateField);
      if (firstBad) { firstBad.focus(); status.textContent = "Please check the highlighted fields."; return; }

      const data = new FormData(form);
      data.append("page", location.pathname);
      const endpoint = C.formEndpoint || form.getAttribute("action");
      if (/formsubmit\.co/.test(endpoint)) {
        if (data.get("company_website")) { form.hidden = true; success && (success.hidden = false); return; }
        data.delete("company_website");
        data.append("_subject", `Call-back request: ${data.get("travel_type")} – ${data.get("name")}`);
        data.append("_template", "table");
        data.append("_captcha", "false");
        data.append("_replyto", data.get("email"));
      }
      btn.classList.add("is-loading");
      btn.setAttribute("aria-busy", "true");
      label.textContent = "Sending…";
      try {
        const res = await postForm(endpoint, data);
        let body = {};
        try { body = await res.json(); } catch (_) {}
        if (!res.ok || body.ok === false || body.success === false || body.success === "false") {
          if (body.errors) Object.entries(body.errors).forEach(([k, v]) => {
            const el = form.elements[k];
            el && el.setAttribute && setError(el, typeof v === "string" && v !== "Required" ? v : "Please check this field.");
          });
          throw new Error("Request failed");
        }
        const waBtn = success && $("[data-wa-from-form]", success);
        if (waBtn) waBtn.href = waLink(summaryOf(data, "Hello Tripcart, I just requested a call-back."));
        form.hidden = true;
        if (success) { success.hidden = false; success.focus(); }
      } catch (err) {
        status.className = "form-status is-error";
        status.innerHTML = `We couldn't send your request just now. Please try again, <a href="${waLink(summaryOf(data, "Hello Tripcart, I'd like a call-back."))}" target="_blank" rel="noopener">send it on WhatsApp</a> or call <a href="tel:${C.phoneHref || "+919207744114"}">${C.phone || "+91 92077 44114"}</a>.`;
      } finally {
        btn.classList.remove("is-loading");
        btn.removeAttribute("aria-busy");
        label.textContent = "Request a call-back";
      }
    });

    const reset = success && $("[data-form-reset]", success);
    reset && reset.addEventListener("click", () => {
      form.reset();
      $$(".has-error", form).forEach((f) => f.classList.remove("has-error"));
      success.hidden = true;
      form.hidden = false;
      $("#f-dest").focus();
    });
  }

  /* ---------- Suggestions form (to the founder) ---------- */
  const fb = $("#feedback-form");
  if (fb) {
    const fbSuccess = $("[data-fb-success]");
    const fbStatus = $("[data-fb-status]", fb);
    const fbBtn = $("[data-fb-submit]", fb);
    const fbLabel = $(".btn-label", fbBtn);
    const fbRules = {
      message: (v) => (v.trim().length >= 10 ? "" : "Please write at least a sentence (10 characters)."),
      contact: (v) => {
        const t = v.trim();
        if (!t) return "";
        const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(t);
        const isPhone = /^[0-9+()\-\s]+$/.test(t) && t.replace(/\D/g, "").length >= 7;
        return isEmail || isPhone ? "" : "Enter a valid phone number or email, or leave it blank.";
      },
    };
    const fbSetError = (input, msg) => {
      const field = input.closest(".field");
      const err = field && field.querySelector(".field-error");
      field && field.classList.toggle("has-error", !!msg);
      input.setAttribute("aria-invalid", msg ? "true" : "false");
      if (err) { err.textContent = msg; input.setAttribute("aria-describedby", err.id); }
    };
    const fbValidate = (input) => {
      const rule = fbRules[input.name];
      if (!rule) return true;
      const msg = rule(input.value);
      fbSetError(input, msg);
      return !msg;
    };
    $$("input, textarea", fb).forEach((el) => {
      el.addEventListener("blur", () => el.value && fbValidate(el));
      el.addEventListener("input", () => el.closest(".has-error") && fbValidate(el));
    });

    fb.addEventListener("submit", async (e) => {
      e.preventDefault();
      fbStatus.className = "form-status";
      fbStatus.textContent = "";
      const inputs = $$("input, textarea", fb).filter((el) => fbRules[el.name]);
      const firstBad = inputs.find((el) => !fbValidate(el));
      inputs.forEach(fbValidate);
      if (firstBad) { firstBad.focus(); fbStatus.textContent = "Please check the highlighted fields."; return; }

      const data = new FormData(fb);
      data.append("page", location.pathname);
      const endpoint = C.feedbackEndpoint || fb.getAttribute("action");
      if (/formsubmit\.co/.test(endpoint)) {
        if (data.get("company_website")) { fb.hidden = true; fbSuccess && (fbSuccess.hidden = false); return; }
        data.delete("company_website");
        data.append("_subject", `Website suggestion: ${data.get("topic")}${data.get("name") ? " – " + data.get("name") : ""}`);
        data.append("_template", "table");
        data.append("_captcha", "false");
        const contact = String(data.get("contact") || "").trim();
        if (/@/.test(contact)) data.append("_replyto", contact);
      }
      fbBtn.classList.add("is-loading");
      fbBtn.setAttribute("aria-busy", "true");
      fbLabel.textContent = "Sending…";
      try {
        const res = await postForm(endpoint, data);
        let body = {};
        try { body = await res.json(); } catch (_) {}
        if (!res.ok || body.ok === false || body.success === false || body.success === "false") {
          if (body.errors) Object.entries(body.errors).forEach(([k, v]) => {
            const el = fb.elements[k];
            el && el.setAttribute && fbSetError(el, typeof v === "string" && v !== "Required" ? v : "Please check this field.");
          });
          throw new Error("Request failed");
        }
        fb.hidden = true;
        if (fbSuccess) { fbSuccess.hidden = false; fbSuccess.focus(); }
      } catch (err) {
        const mail = C.feedbackEmail || "ashraf@flytripcart.com";
        const href = `mailto:${mail}?subject=${encodeURIComponent("Suggestion for Tripcart")}&body=${encodeURIComponent(String(data.get("message") || ""))}`;
        fbStatus.className = "form-status is-error";
        fbStatus.innerHTML = `We couldn't send your note just now. Please try again, or <a href="${href}">email it to ${mail}</a>.`;
      } finally {
        fbBtn.classList.remove("is-loading");
        fbBtn.removeAttribute("aria-busy");
        fbLabel.textContent = "Send to Ashraf";
      }
    });

    const fbReset = fbSuccess && $("[data-fb-reset]", fbSuccess);
    fbReset && fbReset.addEventListener("click", () => {
      fb.reset();
      $$(".has-error", fb).forEach((f) => f.classList.remove("has-error"));
      fbSuccess.hidden = true;
      fb.hidden = false;
      $("#fb-message").focus();
    });
  }
})();
