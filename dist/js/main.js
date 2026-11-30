/* ==========================================================
   PhotoWale Bhaiya — interactions
   ========================================================== */
(() => {
  const CFG = window.SITE_CONFIG || {};
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const { toDirectUrl, youtubeId, classify, fetchRows } = window.SheetHelpers;
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  async function loadContent() {
    const fb = CFG.FALLBACK || {};
    if (!CFG.SHEET_CSV_URL) return fb;
    try {
      // skip rows the checker page would flag (bad link, or video/photo in the wrong section)
      const rows = (await fetchRows(CFG.SHEET_CSV_URL)).filter(r => {
        const isFilm = (r.section || "").toLowerCase() === "film";
        return classify(r.url).ok && isFilm === !!youtubeId(r.url);
      });
      const grouped = {};
      rows.forEach(r => { const s = (r.section || "gallery").toLowerCase(); (grouped[s] ||= []).push(r); });
      return {
        hero: grouped.hero?.length ? grouped.hero : fb.hero,
        story: grouped.story?.length ? grouped.story : fb.story,
        film: grouped.film?.length ? grouped.film : fb.film,
        gallery: grouped.gallery?.length ? grouped.gallery : fb.gallery,
        fromSheet: true
      };
    } catch (e) {
      console.warn("Sheet load failed, using fallback", e);
      return fb;
    }
  }

  /* ---------- Hero slideshow ---------- */
  function initHero(slides) {
    const wrap = $("#heroSlides"), counter = $("#heroCounter"), bar = $("#heroProgress");
    wrap.innerHTML = slides.map((s, i) =>
      `<div class="hero__slide${i ? "" : " is-active"}"><img src="${esc(toDirectUrl(s.url, 2400))}" alt="${esc(s.title)}" ${i ? 'loading="lazy"' : 'fetchpriority="high"'}></div>`
    ).join("");
    let els = $$(".hero__slide", wrap);
    const DURATION = 6000;
    let idx = 0;
    const pad = n => String(n).padStart(2, "0");
    const show = i => {
      els[idx]?.classList.remove("is-active");
      const live = els.filter(e => e.isConnected);   // skip slides whose photo failed
      if (live.length !== els.length) { i = Math.max(0, live.indexOf(els[idx]) + 1); els = live; }
      if (!els.length) return;
      idx = (i + els.length) % els.length;
      els[idx].classList.add("is-active");
      counter.textContent = `${pad(idx + 1)} / ${pad(els.length)}`;
      bar.animate([{ width: "0%" }, { width: "100%" }], { duration: DURATION, easing: "linear" });
    };
    show(0);
    if (els.length > 1 && !reduceMotion) setInterval(() => show(idx + 1), DURATION);
  }

  /* ---------- Stories strip ---------- */
  function initStories(stories) {
    const strip = $("#storyStrip");
    strip.innerHTML = stories.map(s => `
      <article class="story" data-cursor="Story">
        <div class="story__img"><img src="${esc(toDirectUrl(s.url, 1000))}" alt="${esc(s.title)}" loading="lazy"></div>
        <h3>${esc(s.title)}</h3><p>${esc(s.caption)}</p>
      </article>`).join("");

    // drag-to-scroll
    let down = false, startX = 0, startLeft = 0, moved = false;
    strip.addEventListener("pointerdown", e => { if (e.pointerType !== "mouse") return; down = true; moved = false; startX = e.clientX; startLeft = strip.scrollLeft; });
    window.addEventListener("pointermove", e => {
      if (!down) return;
      const dx = e.clientX - startX;
      if (Math.abs(dx) > 4) { moved = true; strip.classList.add("is-dragging"); }
      strip.scrollLeft = startLeft - dx;
    });
    window.addEventListener("pointerup", () => { down = false; strip.classList.remove("is-dragging"); });
    strip.addEventListener("click", e => { if (moved) e.preventDefault(); }, true);
    // vertical wheel → horizontal when hovering the strip
    strip.addEventListener("wheel", e => {
      if (Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
      const atEnd = strip.scrollLeft + strip.clientWidth >= strip.scrollWidth - 2;
      const atStart = strip.scrollLeft <= 0;
      if ((e.deltaY > 0 && !atEnd) || (e.deltaY < 0 && !atStart)) { e.preventDefault(); strip.scrollLeft += e.deltaY; }
    }, { passive: false });
  }

  /* ---------- Films ---------- */
  function initFilms(films) {
    const grid = $("#filmGrid");
    grid.innerHTML = films.map((f, i) => {
      const id = youtubeId(f.url);
      const thumb = id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : toDirectUrl(f.thumb || "", 1200);
      return `<article class="film reveal" data-film="${i}" data-cursor="Play">
        <div class="film__thumb"><img src="${esc(thumb)}" alt="${esc(f.title)}" loading="lazy"><span class="film__play"></span></div>
        <h3>${esc(f.title)}</h3><p>${esc(f.caption)}</p></article>`;
    }).join("");
    grid.addEventListener("click", e => {
      const card = e.target.closest(".film"); if (!card) return;
      const f = films[+card.dataset.film], id = youtubeId(f.url);
      if (id) Lightbox.video(`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`, f.title);
    });
  }

  /* ---------- Gallery + filters ---------- */
  function initGallery(items, fromSheet) {
    const gallery = $("#gallery"), filters = $("#filters");
    const cats = ["All", ...new Set(items.map(i => i.category).filter(Boolean))];
    filters.innerHTML = cats.map((c, i) => `<button role="tab" class="${i ? "" : "is-active"}" data-cat="${esc(c)}">${esc(c)}</button>`).join("");
    gallery.innerHTML = items.map((it, i) => `
      <figure class="tile" data-cat="${esc(it.category)}" data-i="${i}" data-cursor="View">
        <img src="${esc(toDirectUrl(it.url, 1200))}" alt="${esc(it.title || "Photograph")}" loading="lazy">
        ${it.title ? `<figcaption>${esc(it.title)}</figcaption>` : ""}
      </figure>`).join("");
    $("#galleryNote").textContent = fromSheet ? "" : "Demo images · the owner swaps these from a Google Sheet (see js/config.js)";

    const tiles = $$(".tile", gallery);
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); }
    }), { rootMargin: "0px 0px -8% 0px" });
    tiles.forEach((t, i) => { t.style.transitionDelay = `${(i % 3) * 90}ms`; io.observe(t); });

    filters.addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b) return;
      $$("button", filters).forEach(x => x.classList.toggle("is-active", x === b));
      const cat = b.dataset.cat;
      tiles.forEach(t => {
        const show = cat === "All" || t.dataset.cat === cat;
        t.classList.toggle("is-hidden", !show);
        if (show) { t.classList.remove("is-in"); requestAnimationFrame(() => requestAnimationFrame(() => t.classList.add("is-in"))); }
      });
    });

    gallery.addEventListener("click", e => {
      const t = e.target.closest(".tile"); if (!t) return;
      const visible = tiles.filter(x => !x.classList.contains("is-hidden"));
      Lightbox.images(visible.map(x => ({ src: toDirectUrl(items[+x.dataset.i].url, 2400), cap: items[+x.dataset.i].title })), visible.indexOf(t));
    });
  }

  /* ---------- Lightbox ---------- */
  const Lightbox = (() => {
    const lb = $("#lightbox"), img = $("#lbImg"), cap = $("#lbCap"), vid = $("#lbVideo");
    let list = [], i = 0;
    const open = () => { lb.classList.add("is-open"); lb.setAttribute("aria-hidden", "false"); document.body.style.overflow = "hidden"; };
    const close = () => { lb.classList.remove("is-open", "is-video"); lb.setAttribute("aria-hidden", "true"); vid.innerHTML = ""; document.body.style.overflow = ""; };
    const go = n => { i = (n + list.length) % list.length; img.style.opacity = 0; img.onload = () => (img.style.opacity = 1); img.src = list[i].src; cap.textContent = list[i].cap || ""; };
    $("#lbClose").onclick = close;
    $("#lbPrev").onclick = () => go(i - 1);
    $("#lbNext").onclick = () => go(i + 1);
    lb.addEventListener("click", e => { if (e.target === lb) close(); });
    document.addEventListener("keydown", e => {
      if (!lb.classList.contains("is-open")) return;
      if (e.key === "Escape") close();
      if (lb.classList.contains("is-video")) return;
      if (e.key === "ArrowLeft") go(i - 1);
      if (e.key === "ArrowRight") go(i + 1);
    });
    // swipe on touch
    let sx = 0;
    lb.addEventListener("touchstart", e => (sx = e.touches[0].clientX), { passive: true });
    lb.addEventListener("touchend", e => { const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50 && !lb.classList.contains("is-video")) go(i + (dx < 0 ? 1 : -1)); });
    return {
      images(l, start) { list = l; lb.classList.remove("is-video"); go(start); open(); },
      video(src, title) { lb.classList.add("is-video"); vid.innerHTML = `<iframe src="${src}" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen title="${esc(title)}"></iframe>`; cap.textContent = title; open(); }
    };
  })();

  /* ---------- Nav ---------- */
  function initNav() {
    const nav = $("#nav"), toggle = $("#navToggle"), hero = $("#hero");
    let last = 0;
    const onScroll = () => {
      const y = scrollY;
      nav.classList.toggle("is-solid", y > hero.offsetHeight - 90);
      nav.classList.toggle("is-hidden", y > last && y > 400 && !nav.classList.contains("is-open"));
      last = y;
    };
    addEventListener("scroll", onScroll, { passive: true }); onScroll();
    toggle.addEventListener("click", () => {
      const open = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", open);
      document.body.style.overflow = open ? "hidden" : "";
    });
    $$("#navLinks a").forEach(a => a.addEventListener("click", () => {
      nav.classList.remove("is-open"); toggle.setAttribute("aria-expanded", false); document.body.style.overflow = "";
    }));
  }

  /* ---------- Scroll reveal, counters, parallax ---------- */
  function initReveal() {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add("is-in");
      $$("[data-count]", e.target).forEach(countUp);
      io.unobserve(e.target);
    }), { rootMargin: "0px 0px -10% 0px" });
    $$(".reveal").forEach(el => io.observe(el));
  }
  function countUp(el) {
    const end = +el.dataset.count, t0 = performance.now(), dur = 1800;
    const tick = t => {
      const p = Math.min(1, (t - t0) / dur), eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(end * eased) + (p === 1 ? "+" : "");
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  function initParallax() {
    if (reduceMotion) return;
    const els = $$(".parallax");
    const run = () => {
      const vh = innerHeight;
      els.forEach(el => {
        const r = el.parentElement.getBoundingClientRect();
        if (r.bottom < 0 || r.top > vh) return;
        const offset = (r.top + r.height / 2 - vh / 2) * -(+el.dataset.speed || 0.15);
        const target = el.querySelector("img") || el;
        target.style.transform = `translate3d(0, ${offset}px, 0)`;
      });
      requestAnimationFrame(run);
    };
    requestAnimationFrame(run);
  }

  /* ---------- Custom cursor ---------- */
  function initCursor() {
    if (matchMedia("(hover: none)").matches || reduceMotion) return;
    const c = $("#cursor"), label = $("span", c);
    let x = 0, y = 0, cx = 0, cy = 0;
    addEventListener("mousemove", e => { x = e.clientX; y = e.clientY; });
    const loop = () => { cx += (x - cx) * 0.18; cy += (y - cy) * 0.18; c.style.left = cx + "px"; c.style.top = cy + "px"; requestAnimationFrame(loop); };
    loop();
    document.addEventListener("mouseover", e => {
      const t = e.target.closest("[data-cursor]");
      c.classList.toggle("is-on", !!t);
      if (t) label.textContent = t.dataset.cursor;
    });
  }

  /* ---------- Testimonials ---------- */
  function initQuotes() {
    const quotes = $$(".quote"), dots = $("#quoteDots");
    dots.innerHTML = quotes.map((_, i) => `<button aria-label="Testimonial ${i + 1}" class="${i ? "" : "is-active"}"></button>`).join("");
    let i = 0, timer;
    const go = n => {
      i = n % quotes.length;
      quotes.forEach((q, k) => q.classList.toggle("is-active", k === i));
      $$("button", dots).forEach((d, k) => d.classList.toggle("is-active", k === i));
    };
    const auto = () => { clearInterval(timer); timer = setInterval(() => go(i + 1), 6000); };
    dots.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; go($$("button", dots).indexOf(b)); auto(); });
    auto();
  }

  /* ---------- Multi-step enquiry form ---------- */
  function initForm() {
    const form = $("#enquiryForm"), steps = $$(".form__step", form);
    const prev = $("#prevStep"), next = $("#nextStep"), submit = $("#submitBtn");
    const err = $("#formError"), bar = $("#formProgress"), label = $("#stepLabel");
    const names = ["About you", "The celebration", "The details"];
    let step = 0;
    $("#f-date").min = new Date().toISOString().split("T")[0];

    const render = () => {
      steps.forEach((s, i) => s.classList.toggle("is-active", i === step));
      prev.hidden = step === 0;
      next.hidden = step === steps.length - 1;
      submit.hidden = step !== steps.length - 1;
      bar.style.width = `${((step + 1) / steps.length) * 100}%`;
      label.textContent = `Step ${step + 1} of ${steps.length} · ${names[step]}`;
      err.textContent = "";
    };
    const validate = () => {
      let ok = true;
      $$("[required]", steps[step]).forEach(inp => {
        const valid = inp.checkValidity() && inp.value.trim() !== "";
        inp.closest(".field")?.classList.toggle("is-invalid", !valid);
        if (!valid) ok = false;
      });
      if (!ok) err.textContent = "Please fill the highlighted fields.";
      return ok;
    };
    next.addEventListener("click", () => { if (validate()) { step++; render(); } });
    prev.addEventListener("click", () => { step--; render(); });
    form.addEventListener("keydown", e => {
      if (e.key === "Enter" && e.target.tagName !== "TEXTAREA" && step < steps.length - 1) { e.preventDefault(); next.click(); }
    });

    form.addEventListener("submit", async e => {
      e.preventDefault();
      if (!validate()) return;
      const fd = new FormData(form);
      if (fd.get("_hp")) return; // bot honeypot
      const data = new URLSearchParams();
      for (const [k, v] of fd) if (k !== "_hp" && k !== "services") data.append(k, v);
      data.append("services", fd.getAll("services").join(", "));
      data.append("submittedAt", new Date().toISOString());
      data.append("page", location.href);

      submit.disabled = true; submit.textContent = "Sending…";
      try {
        if (CFG.FORM_ENDPOINT) {
          await fetch(CFG.FORM_ENDPOINT, { method: "POST", mode: "no-cors", body: data });
        } else {
          console.info("[demo] Enquiry payload (set FORM_ENDPOINT to store it):", Object.fromEntries(data));
          await new Promise(r => setTimeout(r, 900));
        }
        $("#doneName").textContent = (fd.get("name") || "").split(/[&,]| and /i)[0].trim() || "lovely people";
        form.classList.add("is-sent");
        $("#formDone").hidden = false;
      } catch (ex) {
        err.textContent = "Something went wrong. Please try WhatsApp or email instead.";
      } finally {
        submit.disabled = false; submit.textContent = "Send enquiry";
      }
    });
    render();
  }

  /* ---------- WhatsApp + misc ---------- */
  function initMisc() {
    const wa = `https://wa.me/${CFG.WHATSAPP_NUMBER}?text=${encodeURIComponent(CFG.WHATSAPP_TEXT || "")}`;
    $$(".js-whatsapp").forEach(a => { a.href = wa; a.target = "_blank"; a.rel = "noopener"; });
    $("#year").textContent = new Date().getFullYear();
  }

  /* ---------- Preloader ---------- */
  function finishLoading() {
    const pre = $("#preloader");
    pre.classList.add("is-done");
    document.body.classList.remove("is-loading");
    document.body.classList.add("is-ready");
    setTimeout(() => pre.remove(), 1600);
  }

  /* ---------- Boot ---------- */
  // A photo that fails to load (e.g. Drive file not shared publicly) quietly removes its card.
  document.addEventListener("error", e => {
    if (e.target.tagName !== "IMG") return;
    const box = e.target.closest(".tile, .story, .hero__slide");
    if (box && !box.classList.contains("is-active")) box.remove();
  }, true);

  document.addEventListener("DOMContentLoaded", async () => {
    initNav(); initReveal(); initParallax(); initCursor(); initQuotes(); initForm(); initMisc();
    const t0 = performance.now();
    const content = await loadContent();
    initHero(content.hero); initStories(content.story); initFilms(content.film);
    initGallery(content.gallery, content.fromSheet);
    $$("#filmGrid .reveal").forEach(el => el.classList.add("is-in"));

    // wait for first hero image (max 2.5s) and at least 1.8s for the brand reveal
    const first = $(".hero__slide img");
    await Promise.race([
      new Promise(r => (first.complete ? r() : first.addEventListener("load", r, { once: true }))),
      new Promise(r => setTimeout(r, 2500))
    ]);
    const wait = Math.max(0, 1800 - (performance.now() - t0));
    setTimeout(finishLoading, reduceMotion ? 0 : wait);
  });
})();
