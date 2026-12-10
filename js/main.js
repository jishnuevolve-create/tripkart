/* Tripcart — site behaviour (no dependencies) */
(function () {
  "use strict";
  document.documentElement.classList.add("js");
  // Transitions are off during first paint (see .is-loading) so nothing animates from its initial state
  requestAnimationFrame(() => requestAnimationFrame(() => document.documentElement.classList.remove("is-loading")));

  // Images that should not compete with the first screen: load them on demand or once the page is idle
  const loadDeferred = (imgs) => imgs.forEach((img) => {
    if (img.dataset.srcset) { img.srcset = img.dataset.srcset; img.removeAttribute("data-srcset"); }
    if (img.dataset.src) { img.src = img.dataset.src; img.removeAttribute("data-src"); }
  });
  const whenIdle = (fn) => {
    const run = () => ("requestIdleCallback" in window ? requestIdleCallback(fn, { timeout: 2500 }) : setTimeout(fn, 1200));
    document.readyState === "complete" ? run() : window.addEventListener("load", run, { once: true });
  };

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

  /* ---------- Header: solid on scroll, hide on scroll-down, progress ---------- */
  const header = $("[data-header]");
  const progress = $("[data-progress]");
  const isSubPage = document.body.classList.contains("page-sub");
  let lastY = window.scrollY;
  const updateHeader = () => {
    if (!header) return;
    const y = window.scrollY;
    const menuOpen = document.body.classList.contains("nav-open") || $(".has-mega.is-open");
    header.classList.toggle("is-solid", isSubPage || y > 40);
    if (!menuOpen) header.classList.toggle("is-hidden", y > 420 && y > lastY + 2);
    if (y < lastY - 2) header.classList.remove("is-hidden");
    lastY = y;
    if (progress) {
      const max = document.documentElement.scrollHeight - innerHeight;
      progress.style.setProperty("--p", max > 0 ? (y / max).toFixed(4) : 0);
    }
  };

  /* ---------- Mega menu (hover with intent, click/keyboard toggle) ---------- */
  const mega = $(".has-mega");
  const desktopNav = window.matchMedia("(min-width: 1041px)");
  if (mega) {
    const trigger = $(".mega-trigger", mega);
    const megaImgs = $$("img[data-src]", mega);
    const loadMega = () => loadDeferred(megaImgs);
    ["pointerenter", "focusin", "touchstart"].forEach((ev) => mega.addEventListener(ev, loadMega, { once: true, passive: true }));
    whenIdle(loadMega);
    let closeT;
    const setMega = (open) => {
      clearTimeout(closeT);
      mega.classList.toggle("is-open", open);
      trigger.setAttribute("aria-expanded", String(open));
    };
    mega.addEventListener("mouseenter", () => desktopNav.matches && setMega(true));
    mega.addEventListener("mouseleave", () => { closeT = setTimeout(() => setMega(false), 180); });
    mega.addEventListener("focusin", () => desktopNav.matches && setMega(true));
    mega.addEventListener("focusout", (e) => { if (!mega.contains(e.relatedTarget)) setMega(false); });
    trigger.addEventListener("click", (e) => {
      if (!desktopNav.matches) return;
      if (!mega.classList.contains("is-open")) { e.preventDefault(); setMega(true); }
      else setMega(false);
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && mega.classList.contains("is-open")) { setMega(false); trigger.focus(); }
    });
    mega.addEventListener("click", (e) => { if (e.target.closest(".mega a")) setMega(false); });
  }

  /* ---------- Mobile nav ---------- */
  const toggle = $("[data-nav-toggle]");
  const nav = $("#main-nav");
  if (toggle && nav) {
    $$(".nav-list > li", nav).forEach((li, i) => li.style.setProperty("--n", i));
    const backdrop = document.createElement("div");
    backdrop.className = "nav-backdrop";
    document.body.appendChild(backdrop);
    const setOpen = (open) => {
      nav.classList.toggle("is-open", open);
      backdrop.classList.toggle("is-open", open);
      document.body.classList.toggle("nav-open", open);
      header.classList.toggle("nav-is-open", open);
      header.classList.remove("is-hidden");
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      if (open) {
        const first = nav.querySelector("a");
        first && first.focus({ preventScroll: true });
      }
    };
    toggle.addEventListener("click", () => setOpen(!nav.classList.contains("is-open")));
    backdrop.addEventListener("click", () => setOpen(false));
    nav.addEventListener("click", (e) => e.target.closest("a") && !desktopNav.matches && setOpen(false));
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && nav.classList.contains("is-open")) { setOpen(false); toggle.focus(); }
    });
    desktopNav.addEventListener("change", (m) => m.matches && setOpen(false));
  }

  /* ---------- Active nav link on scroll ---------- */
  const navLinks = $$('.nav-list > li > a[href^="#"]');
  if ("IntersectionObserver" in window && navLinks.length) {
    const map = new Map();
    navLinks.forEach((a) => {
      const sec = document.getElementById(a.getAttribute("href").slice(1));
      if (sec) map.set(sec, a);
    });
    const io = new IntersectionObserver(
      (entries) => entries.forEach((en) => {
        if (en.isIntersecting) {
          navLinks.forEach((l) => l.removeAttribute("aria-current"));
          map.get(en.target).setAttribute("aria-current", "true");
        }
      }),
      { rootMargin: "-45% 0px -50% 0px" }
    );
    map.forEach((_, sec) => io.observe(sec));
  }

  /* ---------- Split headings into words ---------- */
  const splitWords = (el) => {
    let n = 0;
    const walk = (node) => {
      Array.from(node.childNodes).forEach((child) => {
        if (child.nodeType === 3) {
          const frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) return frag.appendChild(document.createTextNode(" "));
            const w = document.createElement("span");
            w.className = "w";
            const wi = document.createElement("span");
            wi.className = "wi";
            wi.style.setProperty("--wi", n++);
            wi.textContent = part;
            w.appendChild(wi);
            frag.appendChild(w);
          });
          node.replaceChild(frag, child);
        } else if (child.nodeType === 1) walk(child);
      });
    };
    el.setAttribute("aria-label", el.textContent.replace(/\s+/g, " ").trim());
    walk(el);
    $$(".w", el).forEach((w) => w.setAttribute("aria-hidden", "true"));
    el.classList.add("split-ready");
  };
  if (!reduceMotion) $$("[data-split], [data-split-hero]").forEach(splitWords);

  /* ---------- Reveal on scroll (fade/slide, image masks, split titles) ---------- */
  const reveals = $$(".reveal, .reveal-mask, [data-split]");
  if (!reduceMotion && "IntersectionObserver" in window) {
    const groups = new Map();
    $$(".reveal").forEach((el) => {
      const p = el.parentElement;
      const i = groups.get(p) || 0;
      el.style.setProperty("--d", `${Math.min(i, 6) * 0.08}s`);
      groups.set(p, i + 1);
    });
    const ro = new IntersectionObserver(
      (entries) => entries.forEach((en) => {
        if (en.isIntersecting) {
          en.target.classList.add("is-visible");
          ro.unobserve(en.target);
        }
      }),
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    );
    reveals.forEach((el) => ro.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add("is-visible"));
  }

  /* ---------- Hero slideshow + live boarding pass ---------- */
  const slides = $$("[data-slide]");
  const dotsWrap = $("[data-hero-dots]");
  const bp = $("[data-bp]");
  if (slides.length > 1 && dotsWrap && bp) {
    const siteRoot = new URL($(".brand").getAttribute("href"), location.href);
    const DUR = 6500;
    let idx = 0, start = performance.now(), paused = false, pausedAt = 0;
    const dots = slides.map((s, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "hero-dot";
      b.setAttribute("role", "tab");
      b.setAttribute("aria-selected", i === 0 ? "true" : "false");
      b.setAttribute("aria-label", `Show ${s.dataset.name}`);
      b.textContent = s.dataset.name;
      b.addEventListener("click", () => go(i));
      dotsWrap.appendChild(b);
      return b;
    });
    const setBp = (s) => {
      bp.href = new URL(s.dataset.href, siteRoot).href;
      bp.setAttribute("aria-label", `Featured: ${s.dataset.name}. View package`);
      const code = $("[data-bp-code]", bp);
      bp.classList.add("is-swapping");
      code.classList.remove("is-flipping");
      void code.offsetWidth;
      code.classList.add("is-flipping");
      setTimeout(() => {
        code.textContent = s.dataset.code;
        $("[data-bp-city]", bp).textContent = s.dataset.city;
        $("[data-bp-season]", bp).textContent = s.dataset.season;
        $("[data-bp-ideal]", bp).textContent = s.dataset.ideal;
        $("[data-bp-stay]", bp).textContent = s.dataset.stay;
        bp.classList.remove("is-swapping");
      }, 320);
    };
    const slideImg = (s) => $("img", s);
    const ready = (s) => { const im = slideImg(s); return !im.dataset.src && im.complete && im.naturalWidth > 0; };
    whenIdle(() => loadDeferred(slides.slice(1).map(slideImg)));
    const go = (i) => {
      if (i === idx) return;
      const target = slides[(i + slides.length) % slides.length];
      if (!ready(target)) {
        loadDeferred([slideImg(target)]);
        slideImg(target).addEventListener("load", () => go(i), { once: true });
        return;
      }
      slides[idx].classList.remove("is-active");
      dots[idx].setAttribute("aria-selected", "false");
      dots[idx].style.setProperty("--fill", "0%");
      idx = (i + slides.length) % slides.length;
      slides[idx].classList.add("is-active");
      dots[idx].setAttribute("aria-selected", "true");
      setBp(slides[idx]);
      start = performance.now();
    };
    bp.setAttribute("aria-label", `Featured: ${slides[0].dataset.name}. View package`);
    const hero = $(".hero");
    const pause = (v) => {
      if (v && !paused) pausedAt = performance.now();
      if (!v && paused) start += performance.now() - pausedAt;
      paused = v;
    };
    hero.addEventListener("mouseenter", () => pause(true));
    hero.addEventListener("mouseleave", () => pause(false));
    hero.addEventListener("focusin", () => pause(true));
    hero.addEventListener("focusout", () => pause(false));
    document.addEventListener("visibilitychange", () => pause(document.hidden));
    if (!reduceMotion) {
      const tick = (now) => {
        if (!paused && window.scrollY < innerHeight) {
          const t = (now - start) / DUR;
          dots[idx].style.setProperty("--fill", `${Math.min(t, 1) * 100}%`);
          if (t >= 1) {
            const next = slides[(idx + 1) % slides.length];
            if (ready(next)) go(idx + 1);
            else { loadDeferred([slideImg(next)]); start = now - DUR * 0.85; }
          }
        }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }
  }

  /* ---------- Manifesto: wrap words for scroll fill ---------- */
  const fillEl = $("[data-fill]");
  let fillWords = [];
  if (fillEl && !reduceMotion) {
    const wrap = (node) => {
      Array.from(node.childNodes).forEach((child) => {
        if (child.nodeType === 3) {
          const frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) return frag.appendChild(document.createTextNode(part));
            const s = document.createElement("span");
            s.className = "fw";
            s.textContent = part;
            frag.appendChild(s);
          });
          node.replaceChild(frag, child);
        } else if (child.nodeType === 1) wrap(child);
      });
    };
    wrap(fillEl);
    fillWords = $$(".fw", fillEl);
  }

  /* ---------- Process: active step follows scroll ---------- */
  const steps = $$("[data-step]");
  const stepImgs = $$("[data-step-img]");
  const stepLabel = $("[data-step-label]");
  const stepBar = $("[data-step-bar]");
  if (steps.length && "IntersectionObserver" in window) {
    const names = steps.map((s) => $("h3", s).textContent);
    const so = new IntersectionObserver(
      (entries) => entries.forEach((en) => {
        if (!en.isIntersecting) return;
        const i = Number(en.target.dataset.step);
        steps.forEach((s, k) => s.classList.toggle("is-active", k === i));
        stepImgs.forEach((im, k) => im.classList.toggle("is-active", k === i));
        if (stepLabel) stepLabel.textContent = names[i];
        if (stepBar) stepBar.style.setProperty("--p", (i + 1) / steps.length);
      }),
      { rootMargin: "-48% 0px -48% 0px" }
    );
    steps.forEach((s) => so.observe(s));
  }

  /* ---------- Destinations reel: pinned horizontal scroll ---------- */
  const reel = $("[data-reel]");
  const reelTrack = $("[data-reel-track]");
  const reelBar = $("[data-reel-bar]");
  const reelDesktop = window.matchMedia("(min-width: 1041px)");
  let reelDist = 0;
  const sizeReel = () => {
    if (!reel || !reelTrack) return;
    const pinned = reelDesktop.matches && !reduceMotion;
    reel.classList.toggle("is-static", !pinned);
    reelTrack.style.transform = "";
    if (!pinned) { reel.style.height = ""; reelDist = 0; return; }
    reelDist = Math.max(0, reelTrack.scrollWidth - innerWidth);
    reel.style.height = `${innerHeight + reelDist}px`;
  };
  sizeReel();
  window.addEventListener("resize", sizeReel);
  window.addEventListener("load", sizeReel);
  reelDesktop.addEventListener("change", sizeReel);

  /* ---------- One rAF loop for all scroll-linked effects ---------- */
  const heroMedia = $("[data-parallax-hero]");
  const heroCopy = $("[data-hero-copy]");
  const parallaxEls = $$("[data-parallax]");
  const reelImgs = reel ? $$(".reel-img img", reel) : [];
  let ticking = false;
  const frame = () => {
    ticking = false;
    updateHeader();
    if (reduceMotion) return;
    const vh = innerHeight;
    const y = window.scrollY;

    if (heroMedia && y < vh * 1.2) {
      heroMedia.style.transform = `translate3d(0, ${y * 0.35}px, 0)`;
      if (heroCopy && reelDesktop.matches) {
        heroCopy.style.transform = `translate3d(0, ${y * 0.18}px, 0)`;
        heroCopy.style.opacity = String(Math.max(0, 1 - y / (vh * 0.75)));
      }
    }

    parallaxEls.forEach((el) => {
      const r = el.parentElement.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) return;
      const p = (r.top + r.height / 2 - vh / 2) / vh;
      el.style.translate = `0 ${(p * -(Number(el.dataset.parallax) || 60)).toFixed(1)}px`;
    });

    if (fillWords.length) {
      const r = fillEl.getBoundingClientRect();
      const t = Math.min(1, Math.max(0, (vh * 0.85 - r.top) / (r.height + vh * 0.45)));
      const on = Math.round(t * fillWords.length);
      fillWords.forEach((w, i) => w.classList.toggle("on", i < on));
    }

    if (reelDist && reel) {
      const r = reel.getBoundingClientRect();
      const t = Math.min(1, Math.max(0, -r.top / reelDist));
      reelTrack.style.transform = `translate3d(${-t * reelDist}px, 0, 0)`;
      if (reelBar) reelBar.style.setProperty("--p", t.toFixed(4));
      reelImgs.forEach((im, i) => im.style.setProperty("--px", `${((t - i / reelImgs.length) * 40).toFixed(1)}px`));
    }
  };
  const requestFrame = () => {
    if (!ticking) { ticking = true; requestAnimationFrame(frame); }
  };
  window.addEventListener("scroll", requestFrame, { passive: true });
  window.addEventListener("resize", requestFrame);
  frame();

  /* ---------- Custom cursor on cards (mouse users only) ---------- */
  if (!reduceMotion && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    const cur = document.createElement("div");
    cur.className = "cursor";
    cur.setAttribute("aria-hidden", "true");
    document.body.appendChild(cur);
    document.documentElement.classList.add("has-cursor");
    let tx = -200, ty = -200, cx = -200, cy = -200, raf = 0;
    const loop = () => {
      cx += (tx - cx) * 0.2;
      cy += (ty - cy) * 0.2;
      cur.style.setProperty("--x", `${cx}px`);
      cur.style.setProperty("--y", `${cy}px`);
      raf = Math.abs(tx - cx) + Math.abs(ty - cy) > 0.5 ? requestAnimationFrame(loop) : 0;
    };
    document.addEventListener("pointermove", (e) => {
      tx = e.clientX; ty = e.clientY;
      const target = e.target.closest("[data-cursor]");
      if (target) cur.textContent = target.dataset.cursor;
      cur.classList.toggle("is-on", !!target);
      if (!raf) raf = requestAnimationFrame(loop);
    }, { passive: true });
    document.addEventListener("pointerleave", () => cur.classList.remove("is-on"));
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
