/* =========================================================
   nikhilpilli.in — v3
   Motion: GSAP + ScrollTrigger, Lenis smooth scroll, Three.js hero.
   Everything degrades: no JS libs / reduced motion => static, readable page.
   ========================================================= */
(() => {
  window.__siteReady = true;
  const root = document.documentElement;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const hasGsap = !!(window.gsap && window.ScrollTrigger);
  const animate = hasGsap && !reduce;

  if (!animate) root.classList.remove("anim");
  if (hasGsap) gsap.registerPlugin(ScrollTrigger);

  /* ---------- Text splitting ---------- */
  $$("[data-split]").forEach((el) => {
    // Headings carry an aria-label, so the per-letter spans are hidden from screen readers
    const text = el.textContent;
    el.textContent = "";
    el.setAttribute("aria-hidden", "true");
    // Group letters per word so lines can only wrap between words
    text.trim().split(/\s+/).forEach((word, i) => {
      if (i) el.appendChild(document.createTextNode(" "));
      const w = document.createElement("span");
      w.className = "word";
      [...word].forEach((ch) => {
        const s = document.createElement("span");
        s.className = "char";
        s.textContent = ch;
        w.appendChild(s);
      });
      el.appendChild(w);
    });
  });

  $$("[data-words]").forEach((el) => {
    const words = el.textContent.trim().split(/\s+/);
    el.innerHTML = words.map((w) => `<span class="w">${w}</span>`).join(" ");
  });

  // Section headings: one mask per line so each line slides up from behind an edge
  $$(".h2").forEach((h) => {
    h.innerHTML = h.innerHTML
      .split(/<br\s*\/?>/i)
      .map((l) => `<span class="ln"><span class="ln__in">${l.trim()}</span></span>`)
      .join("");
    h.removeAttribute("data-reveal");
  });

  /* ---------- Smooth scroll ---------- */
  let lenis = null;
  if (animate && window.Lenis) {
    lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 1 });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  const scrollToTarget = (target) => {
    if (lenis) lenis.scrollTo(target, { duration: 1.4 });
    else target.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
  };

  $$('a[href^="#"]').forEach((a) => {
    a.addEventListener("click", (e) => {
      const id = a.getAttribute("href");
      const target = id === "#top" ? $("#top") : $(id);
      if (!target) return;
      e.preventDefault();
      closeMenu();
      scrollToTarget(target);
    });
  });

  /* ---------- Menu ---------- */
  const burger = $(".nav__burger");
  const menu = $("#menu");
  function closeMenu() {
    if (!root.classList.contains("menu-open")) return;
    root.classList.remove("menu-open");
    burger.setAttribute("aria-expanded", "false");
    menu.setAttribute("aria-hidden", "true");
    lenis && lenis.start();
  }
  burger.addEventListener("click", () => {
    const open = !root.classList.contains("menu-open");
    if (!open) return closeMenu();
    root.classList.add("menu-open");
    burger.setAttribute("aria-expanded", "true");
    menu.setAttribute("aria-hidden", "false");
    lenis && lenis.stop();
  });

  /* ---------- Nav state ---------- */
  const nav = $(".nav");
  let lastY = 0;
  const onScroll = (y) => {
    nav.classList.toggle("is-solid", y > 40);
    nav.classList.toggle("is-hidden", y > 300 && y > lastY && !root.classList.contains("menu-open"));
    lastY = y;
  };
  if (lenis) lenis.on("scroll", ({ scroll }) => onScroll(scroll));
  else addEventListener("scroll", () => onScroll(scrollY), { passive: true });

  /* ---------- Rotator ---------- */
  const words = $$(".rotator__word");
  let wi = 0;
  if (words.length > 1 && !reduce) {
    setInterval(() => {
      const cur = words[wi];
      wi = (wi + 1) % words.length;
      const next = words[wi];
      if (hasGsap) {
        gsap.to(cur, { yPercent: -100, opacity: 0, duration: 0.6, ease: "expo.in" });
        gsap.fromTo(next, { yPercent: 100, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.8, ease: "expo.out", delay: 0.35 });
      }
      cur.classList.remove("is-active");
      next.classList.add("is-active");
    }, 2600);
  }

  /* ---------- Clock & year ---------- */
  const clock = $(".clock");
  const fmt = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hour12: false });
  const tick = () => (clock.textContent = fmt.format(new Date()));
  tick();
  setInterval(tick, 15000);
  $(".year").textContent = new Date().getFullYear();

  /* ---------- Three.js hero ---------- */
  // Three.js (600 KB) loads after the page is up, so it never holds back the intro or the content
  if (window.THREE) initHero();
  else {
    const sc = document.createElement("script");
    sc.src = "assets/vendor/three.min.js";
    sc.async = true;
    sc.onload = initHero;
    document.head.appendChild(sc);
  }

  /* ---------- Lightbox, design gallery, certificates ---------- */
  const lightbox = initLightbox();
  initDesign();
  initCerts();
  const photos = $$(".ph__item");
  photos.forEach((ph) => $("button", ph).addEventListener("click", () => lightbox.open(photos, ph)));

  /* ---------- About: an AI lens over the portrait ---------- */
  const lens = $(".lens");
  if (lens && finePointer) {
    lens.addEventListener("pointermove", (e) => {
      const r = lens.getBoundingClientRect();
      lens.style.setProperty("--lx", e.clientX - r.left + "px");
      lens.style.setProperty("--ly", e.clientY - r.top + "px");
    });
    lens.addEventListener("pointerenter", () => lens.classList.add("is-on"));
    lens.addEventListener("pointerleave", () => lens.classList.remove("is-on"));
  } else if (lens) {
    lens.addEventListener("click", () => lens.classList.toggle("is-full"));
  }

  /* ---------- YouTube: swap the thumbnail for the player only when asked (no third-party load up front) ---------- */
  $$(".yt__play").forEach((btn) =>
    btn.addEventListener("click", () => {
      const id = btn.dataset.yt;
      // YouTube refuses to play (error 153) without a page origin; a file:// preview has none, so open YouTube instead
      if (location.protocol === "file:") return window.open(`https://www.youtube.com/watch?v=${id}`, "_blank", "noopener");
      const f = document.createElement("iframe");
      f.src = `https://www.youtube.com/embed/${id}?autoplay=1&rel=0&playsinline=1&origin=${encodeURIComponent(location.origin)}`;
      f.title = btn.getAttribute("aria-label").replace("Play video: ", "");
      f.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
      f.referrerPolicy = "strict-origin-when-cross-origin";
      f.allowFullscreen = true;
      const frame = document.createElement("div");
      frame.className = "yt__frame";
      frame.appendChild(f);
      btn.replaceWith(frame);
    })
  );

  /* ---------- BTS videos: load and play only while on screen ---------- */
  $$(".bts-video").forEach((v) => {
    if (reduce) {
      v.controls = true;
      return;
    }
    new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return v.pause();
        v.preload = "auto";
        v.play().catch(() => (v.controls = true));
      },
      { threshold: 0.3 }
    ).observe(v);
  });

  /* ---------- Copy email ---------- */
  const toast = $(".toast");
  const showToast = (msg) => {
    toast.textContent = msg;
    toast.classList.add("is-on");
    clearTimeout(showToast.t);
    showToast.t = setTimeout(() => toast.classList.remove("is-on"), 2200);
  };
  $$("[data-copy]").forEach((b) =>
    b.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(b.dataset.copy);
        showToast("Email copied — talk soon!");
      } catch {
        location.href = "mailto:" + b.dataset.copy;
      }
    })
  );

  /* ---------- Designer mode: layout grid overlay ---------- */
  const gridBtn = $(".gridtoggle");
  const toggleGrid = () => {
    const on = root.classList.toggle("show-grid");
    gridBtn.setAttribute("aria-pressed", on);
    showToast(on ? "Layout grid on — press G to hide" : "Layout grid off");
  };
  gridBtn.addEventListener("click", toggleGrid);
  addEventListener("keydown", (e) => {
    if (e.key.toLowerCase() !== "g" || e.metaKey || e.ctrlKey || e.altKey || /input|textarea/i.test(e.target.tagName)) return;
    toggleGrid();
  });

  if (!animate) {
    // No count-up without motion: show the final figures straight away
    $$("[data-count]").forEach((el) => {
      const dec = +el.dataset.dec || 0;
      el.textContent = dec ? (+el.dataset.count).toFixed(dec) : (+el.dataset.count).toLocaleString("en-IN");
    });
    return;
  }

  /* =========================================================
     Everything below is motion-only
     ========================================================= */

  /* ---------- Intro / loader ---------- */
  const loader = $(".loader");
  lenis && lenis.stop();
  history.scrollRestoration = "manual";
  scrollTo(0, 0);

  gsap.set(".hero__title .char", { yPercent: 115, rotate: 6 });
  gsap.set("[data-hero-fade]", { y: 30, opacity: 0 });

  const heroIn = () =>
    gsap
      .timeline()
      .to(".hero__title .char", { yPercent: 0, rotate: 0, duration: 1.3, stagger: 0.035, ease: "expo.out" }, 0)
      .to("[data-hero-fade]", { y: 0, opacity: 1, duration: 1, stagger: 0.08, ease: "expo.out" }, 0.3);
  const finish = () => {
    loader && loader.remove();
    lenis && lenis.start();
  };

  if (!loader || root.classList.contains("loader-skip")) {
    // Loader already gave up on a slow connection: play the hero straight away
    finish();
    heroIn();
  } else {
    // Let the inline counter finish to 100, then wipe the loader away
    window.__loaderTarget = 100;
    let wiped = false;
    const wipe = () => {
      if (wiped) return;
      wiped = true;
      gsap
        .timeline()
        .to(loader, { clipPath: "inset(0 0 100% 0)", duration: 0.9, ease: "expo.inOut" })
        .add(heroIn(), "-=0.45")
        .add(finish);
    };
    const waitForCount = () => ((window.__loaderValue || 0) >= 100 ? wipe() : requestAnimationFrame(waitForCount));
    waitForCount();
    setTimeout(wipe, 1800); // never wait on the counter longer than this
  }

  /* ---------- Scroll progress ---------- */
  gsap.to(".progress", { scaleX: 1, ease: "none", scrollTrigger: { start: 0, end: "max", scrub: 0.3 } });

  /* ---------- Hero parallax out ---------- */
  gsap.to(".hero__inner", {
    yPercent: -18,
    opacity: 0,
    ease: "none",
    scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true },
  });

  /* ---------- Generic reveals ---------- */
  gsap.set("[data-reveal]", { y: 40, opacity: 0 });
  ScrollTrigger.batch("[data-reveal]", {
    start: "top 88%",
    once: true,
    onEnter: (els) => gsap.to(els, { y: 0, opacity: 1, duration: 1, stagger: 0.08, ease: "expo.out", overwrite: true }),
  });

  /* ---------- About ---------- */
  gsap.fromTo(
    ".reveal-img",
    { clipPath: "inset(100% 0 0 0)" },
    { clipPath: "inset(0% 0 0 0)", duration: 1.4, ease: "expo.inOut", scrollTrigger: { trigger: ".about", start: "top 75%" } }
  );
  gsap.fromTo(".reveal-img img", { scale: 1.35 }, { scale: 1, duration: 1.8, ease: "expo.out", scrollTrigger: { trigger: ".about", start: "top 75%" } });

  gsap.to(".about__text .w", {
    opacity: 1,
    stagger: 0.1,
    ease: "none",
    scrollTrigger: { trigger: ".about__text", start: "top 80%", end: "bottom 50%", scrub: true },
  });

  $$("[data-count]").forEach((el) => {
    const end = +el.dataset.count;
    const dec = +el.dataset.dec || 0;
    const o = { v: 0 };
    ScrollTrigger.create({
      trigger: el,
      start: "top 90%",
      once: true,
      onEnter: () =>
        gsap.to(o, { v: end, duration: 2, ease: "power3.out", onUpdate: () => (el.textContent = dec ? o.v.toFixed(dec) : Math.round(o.v).toLocaleString("en-IN")) }),
    });
  });

  /* ---------- Statement: zoom-out frame ---------- */
  gsap
    .timeline({ scrollTrigger: { trigger: ".statement", start: "top top", end: "+=120%", pin: true, scrub: 1 } })
    .fromTo(".statement__frame", { clipPath: "inset(22% 26% 22% 26% round 16px)" }, { clipPath: "inset(0% 0% 0% 0% round 0px)", ease: "none" }, 0)
    .fromTo(".statement__frame img", { scale: 1.4 }, { scale: 1, ease: "none" }, 0)
    .fromTo(".statement__text span:first-child", { xPercent: -60, opacity: 0 }, { xPercent: 0, opacity: 1, ease: "none" }, 0)
    .fromTo(".statement__text span:last-child", { xPercent: 60, opacity: 0 }, { xPercent: 0, opacity: 1, ease: "none" }, 0)
    .fromTo(".statement__text em", { scale: 0, rotate: -180 }, { scale: 1, rotate: 0, ease: "none" }, 0);

  /* ---------- Services hover preview ---------- */
  if (finePointer) {
    const prev = $(".svc-preview");
    const img = $("img", prev);
    const px = gsap.quickTo(prev, "x", { duration: 0.6, ease: "power3" });
    const py = gsap.quickTo(prev, "y", { duration: 0.6, ease: "power3" });
    const list = $(".svc");
    list.addEventListener("mousemove", (e) => {
      px(e.clientX - 150);
      py(e.clientY - 100);
    });
    $$(".svc__item").forEach((item) => {
      item.addEventListener("mouseenter", () => {
        img.src = item.dataset.img;
        gsap.to(prev, { opacity: 1, scale: 1, rotate: gsap.utils.random(-6, 6), duration: 0.5, ease: "expo.out" });
      });
    });
    const hidePrev = () => gsap.to(prev, { opacity: 0, scale: 0.6, duration: 0.4, ease: "expo.out" });
    list.addEventListener("mouseleave", hidePrev);
    // Scrolling moves the list out from under a still pointer without firing mouseleave
    if (lenis) lenis.on("scroll", () => !list.matches(":hover") && gsap.getProperty(prev, "opacity") > 0 && hidePrev());
  }

  /* ---------- Selected work: cards stack and recede ---------- */
  const mm = gsap.matchMedia();
  mm.add("(min-width: 900px)", () => {
    const cards = $$(".proj");
    cards.forEach((card, i) => {
      const next = cards[i + 1];
      if (!next) return;
      gsap.to(card, {
        scale: 0.9,
        opacity: 0,
        ease: "none",
        scrollTrigger: { trigger: next, start: "top bottom", end: "top 96px", scrub: true },
      });
    });
  });
  $$(".proj__shot").forEach((shot) =>
    gsap.fromTo(shot, { y: 60, rotate: 2 }, { y: 0, rotate: 0, ease: "none", scrollTrigger: { trigger: shot, start: "top bottom", end: "center center", scrub: true } })
  );

  /* ---------- Case study: horizontal scroll ---------- */
  mm.add("(min-width: 900px)", () => {
    const track = $(".case__track");
    const dist = () => track.scrollWidth - innerWidth;
    const tween = gsap.to(track, {
      x: () => -dist(),
      ease: "none",
      scrollTrigger: { trigger: ".case", start: "top top", end: () => "+=" + dist(), pin: true, scrub: 1, invalidateOnRefresh: true },
    });
    $$(".case__panel").forEach((p) => {
      gsap.fromTo(
        $("img", p),
        { scale: 1.15, filter: "grayscale(1)" },
        {
          scale: 1,
          filter: "grayscale(0)",
          ease: "none",
          scrollTrigger: { trigger: p, containerAnimation: tween, start: "left right", end: "center center", scrub: true },
        }
      );
    });
  });
  mm.add("(max-width: 899px)", () => {
    $$(".case__panel img").forEach((img) =>
      gsap.fromTo(img, { clipPath: "inset(15% 0 15% 0)" }, { clipPath: "inset(0% 0 0% 0)", ease: "none", scrollTrigger: { trigger: img, start: "top 95%", end: "top 45%", scrub: true } })
    );
  });

  /* ---------- Timeline draw ---------- */
  gsap.to(".tl__fill", { scaleY: 1, ease: "none", scrollTrigger: { trigger: ".tl", start: "top 70%", end: "bottom 70%", scrub: true } });

  /* ---------- Contact title ---------- */
  gsap.from(".contact__title .char", {
    yPercent: 115,
    duration: 1.2,
    stagger: 0.025,
    ease: "expo.out",
    scrollTrigger: { trigger: ".contact__title", start: "top 85%" },
  });
  // Re-colour the accent word after splitting
  const lastLine = $$(".contact__title .line")[1];
  if (lastLine) $$(".char", lastLine).slice(-5).forEach((c) => c.classList.add("accent"));

  /* ---------- Active nav link ---------- */
  $$(".nav__links a").forEach((a) => {
    const sec = $(a.getAttribute("href"));
    if (!sec) return;
    ScrollTrigger.create({ trigger: sec, start: "top 50%", end: "bottom 50%", onToggle: (s) => a.classList.toggle("is-active", s.isActive) });
  });

  /* ---------- Marquee reacts to scroll speed ---------- */
  const mq = $(".marquee__track");
  const mqAnim = mq.getAnimations ? mq.getAnimations()[0] : null;
  if (mqAnim && lenis) {
    let rate = 1;
    lenis.on("scroll", ({ velocity }) => (rate = Math.min(1 + Math.abs(velocity) * 0.25, 7)));
    gsap.ticker.add(() => {
      mqAnim.playbackRate += (rate - mqAnim.playbackRate) * 0.1;
      rate += (1 - rate) * 0.05;
    });
  }

  /* ---------- Cursor + magnetic ---------- */
  if (finePointer) {
    root.classList.add("has-cursor");
    const cur = $(".cursor");
    const label = $(".cursor__label");
    const cx = gsap.quickTo(cur, "x", { duration: 0.18, ease: "power3" });
    const cy = gsap.quickTo(cur, "y", { duration: 0.18, ease: "power3" });
    addEventListener("mousemove", (e) => {
      cur.classList.add("is-live");
      cx(e.clientX);
      cy(e.clientY);
    });
    document.addEventListener("mouseover", (e) => {
      const t = e.target.closest("a, button, [data-cursor]");
      const lbl = t && (t.dataset.cursor || (t.closest(".cert, .dz, .ph__item") && "View"));
      cur.classList.toggle("is-hover", !!t && !lbl);
      cur.classList.toggle("is-label", !!lbl);
      label.textContent = lbl || "";
    });

    $$(".magnetic").forEach((el) => {
      const mx = gsap.quickTo(el, "x", { duration: 0.5, ease: "power3" });
      const my = gsap.quickTo(el, "y", { duration: 0.5, ease: "power3" });
      el.addEventListener("mousemove", (e) => {
        const r = el.getBoundingClientRect();
        mx((e.clientX - r.left - r.width / 2) * 0.3);
        my((e.clientY - r.top - r.height / 2) * 0.35);
      });
      el.addEventListener("mouseleave", () => {
        mx(0);
        my(0);
      });
    });

    // 3D tilt on certificates
    $$(".cert button").forEach((b) => {
      b.addEventListener("mousemove", (e) => {
        const r = b.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        gsap.to(b, { rotateY: x * 14, rotateX: -y * 14, duration: 0.5, ease: "power3" });
      });
      b.addEventListener("mouseleave", () => gsap.to(b, { rotateY: 0, rotateX: 0, duration: 0.8, ease: "elastic.out(1, 0.5)" }));
    });
  }

  /* ---------- Headings: lines slide up ---------- */
  $$(".h2").forEach((h) =>
    gsap.from($$(".ln__in", h), { yPercent: 110, rotate: 2, duration: 1.2, stagger: 0.1, ease: "expo.out", scrollTrigger: { trigger: h, start: "top 88%" } })
  );

  /* ---------- Text scramble (eyebrows on reveal, nav on hover) ---------- */
  const glyphs = "!<>-_/[]{}=+*^?#ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  function scramble(el) {
    if (el._scr) return;
    const final = el.dataset.text || (el.dataset.text = el.textContent);
    const total = Math.min(final.length * 2, 36);
    let f = 0;
    el._scr = true;
    const step = () => {
      f++;
      el.textContent = [...final].map((c, i) => (c === " " || i < (f / total) * final.length ? c : glyphs[(Math.random() * glyphs.length) | 0])).join("");
      if (f < total) requestAnimationFrame(step);
      else {
        el.textContent = final;
        el._scr = false;
      }
    };
    step();
  }
  $$(".eyebrow").forEach((el) => {
    if (el.children.length) return;
    ScrollTrigger.create({ trigger: el, start: "top 90%", once: true, onEnter: () => scramble(el) });
  });

  /* ---------- Photography panels rise in; BTS + journey imagery settles as it scrolls ---------- */
  gsap.from(".ph__item", { yPercent: 25, opacity: 0, duration: 1.2, stagger: 0.08, ease: "expo.out", scrollTrigger: { trigger: ".ph", start: "top 85%" } });
  $$(".bento__item img, .bento__item video, .journey__media img, .win-photo img, .offclock img").forEach((m) =>
    gsap.fromTo(m, { scale: 1.18 }, { scale: 1, ease: "none", scrollTrigger: { trigger: m.parentElement, start: "top bottom", end: "bottom top", scrub: true } })
  );

  /* ---------- Design strip drifts with scroll ---------- */
  gsap.fromTo(".design__strip", { xPercent: 0 }, { xPercent: -35, ease: "none", scrollTrigger: { trigger: ".design", start: "top bottom", end: "bottom top", scrub: true } });

  /* ---------- Hero: multiplayer cursors wander like a shared design file ---------- */
  const heroEl = $(".hero");
  $$(".mc").forEach((mc, i) => {
    const wander = () =>
      gsap.to(mc, {
        x: gsap.utils.random(0.08, 0.88) * heroEl.clientWidth,
        y: gsap.utils.random(0.18, 0.78) * heroEl.clientHeight,
        duration: gsap.utils.random(2.2, 4),
        ease: "power2.inOut",
        onComplete: () => {
          gsap.fromTo($("svg", mc), { scale: 1 }, { scale: 0.78, duration: 0.12, yoyo: true, repeat: 1 });
          gsap.delayedCall(gsap.utils.random(0.3, 1.4), wander);
        },
      });
    gsap.set(mc, { x: [0.62, 0.8, 0.45][i] * heroEl.clientWidth, y: [0.3, 0.62, 0.72][i] * heroEl.clientHeight });
    gsap.to(mc, { opacity: 1, duration: 0.6, delay: 2.6 + i * 0.4, onComplete: wander });
  });

  /* ---------- Scroll velocity skews imagery ---------- */
  if (lenis) {
    const setSkew = gsap.quickSetter($$(".dz, .proj__shot"), "skewY", "deg");
    let target = 0;
    let cur = 0;
    lenis.on("scroll", ({ velocity }) => (target = gsap.utils.clamp(-4, 4, velocity * -0.3)));
    gsap.ticker.add(() => {
      target *= 0.9;
      cur += (target - cur) * 0.12;
      if (Math.abs(cur) > 0.01 || Math.abs(target) > 0.01) setSkew(cur);
    });
  }

  if (finePointer) {
    /* ---------- Hero letters spring when touched ---------- */
    $$(".hero__title .char").forEach((c) => {
      const base = getComputedStyle(c).color;
      c.addEventListener("mouseenter", () =>
        gsap
          .timeline({ overwrite: true })
          .to(c, { yPercent: -12, scaleY: 1.1, color: "#e87a00", duration: 0.22, ease: "power2.out" })
          .to(c, { yPercent: 0, scaleY: 1, color: base, duration: 1, ease: "elastic.out(1, 0.35)" })
      );
    });

    $$(".nav__links a").forEach((a) => a.addEventListener("mouseenter", () => scramble(a)));

    /* ---------- Selection frame: headings measure themselves like layers in a design tool ---------- */
    const sel = $(".sel");
    const tag = $(".sel__tag");
    let picked = null;
    const place = () => {
      if (!picked) return;
      const r = picked.getBoundingClientRect();
      gsap.set(sel, { x: r.left - 6, y: r.top - 6, width: r.width + 12, height: r.height + 12 });
      tag.textContent = `${picked.tagName} · ${Math.round(r.width)} × ${Math.round(r.height)}`;
    };
    $$(".h2, .hero__title, .case__title, .contact__title, .statement__text, .proj__title").forEach((el) => {
      el.addEventListener("mouseenter", () => {
        picked = el;
        place();
        sel.classList.add("is-on");
      });
      el.addEventListener("mouseleave", () => {
        picked = null;
        sel.classList.remove("is-on");
      });
    });
    if (lenis) lenis.on("scroll", place);

    /* ---------- Spotlight follows the pointer across cards ---------- */
    document.addEventListener("pointermove", (e) => {
      const c = e.target.closest && e.target.closest(".step, .proj, .wins li");
      if (!c) return;
      const r = c.getBoundingClientRect();
      c.style.setProperty("--mx", e.clientX - r.left + "px");
      c.style.setProperty("--my", e.clientY - r.top + "px");
    });
  }

  addEventListener("load", () => ScrollTrigger.refresh());

  /* =========================================================
     Hero: noise-displaced particle sphere
     ========================================================= */
  function initHero() {
    const canvas = $(".hero__canvas");
    if (!window.THREE || !canvas) return;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: "high-performance" });
    } catch {
      return;
    }
    const dpr = Math.min(devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);

    const small = innerWidth < 900;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
    camera.position.z = 8;

    const N = small ? 7000 : 18000;
    const pos = new Float32Array(N * 3);
    const rnd = new Float32Array(N);
    const golden = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < N; i++) {
      const y = 1 - (i / (N - 1)) * 2;
      const r = Math.sqrt(1 - y * y);
      const th = golden * i;
      pos.set([Math.cos(th) * r, y, Math.sin(th) * r], i * 3);
      rnd[i] = Math.random();
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("aRnd", new THREE.BufferAttribute(rnd, 1));

    const uniforms = {
      uTime: { value: 0 },
      uScroll: { value: 0 },
      uEnergy: { value: 0 },
      uSize: { value: (small ? 2.2 : 2.6) * dpr },
      uColA: { value: new THREE.Color("#f2efe9") },
      uColB: { value: new THREE.Color("#e87a00") },
    };

    const mat = new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        uniform float uTime, uScroll, uEnergy, uSize;
        attribute float aRnd;
        varying float vMix;
        varying float vAlpha;
        vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
        vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
        vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
        vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
        float snoise(vec3 v){
          const vec2 C=vec2(1.0/6.0,1.0/3.0);
          const vec4 D=vec4(0.0,0.5,1.0,2.0);
          vec3 i=floor(v+dot(v,C.yyy));
          vec3 x0=v-i+dot(i,C.xxx);
          vec3 g=step(x0.yzx,x0.xyz);
          vec3 l=1.0-g;
          vec3 i1=min(g.xyz,l.zxy);
          vec3 i2=max(g.xyz,l.zxy);
          vec3 x1=x0-i1+C.xxx;
          vec3 x2=x0-i2+C.yyy;
          vec3 x3=x0-D.yyy;
          i=mod289(i);
          vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
          float n_=0.142857142857;
          vec3 ns=n_*D.wyz-D.xzx;
          vec4 j=p-49.0*floor(p*ns.z*ns.z);
          vec4 x_=floor(j*ns.z);
          vec4 y_=floor(j-7.0*x_);
          vec4 x=x_*ns.x+ns.yyyy;
          vec4 y=y_*ns.x+ns.yyyy;
          vec4 h=1.0-abs(x)-abs(y);
          vec4 b0=vec4(x.xy,y.xy);
          vec4 b1=vec4(x.zw,y.zw);
          vec4 s0=floor(b0)*2.0+1.0;
          vec4 s1=floor(b1)*2.0+1.0;
          vec4 sh=-step(h,vec4(0.0));
          vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;
          vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
          vec3 p0=vec3(a0.xy,h.x);
          vec3 p1=vec3(a0.zw,h.y);
          vec3 p2=vec3(a1.xy,h.z);
          vec3 p3=vec3(a1.zw,h.w);
          vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
          p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
          vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0);
          m=m*m;
          return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
        }
        void main(){
          vec3 n = normalize(position);
          float d = snoise(position * 1.25 + vec3(uTime * 0.22)) * (0.34 + uEnergy * 0.35)
                  + snoise(position * 3.2 - vec3(uTime * 0.14)) * 0.07;
          vec3 p = n * (1.65 + d);
          p += n * uScroll * (1.2 + aRnd * 5.0);
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = uSize * (0.5 + aRnd) * (6.0 / -mv.z);
          vMix = smoothstep(-0.05, 0.35, d);
          vAlpha = (0.25 + aRnd * 0.6) * (1.0 - uScroll * 0.85);
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uColA, uColB;
        varying float vMix;
        varying float vAlpha;
        void main(){
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          float a = smoothstep(0.5, 0.05, d);
          gl_FragColor = vec4(mix(uColA, uColB, vMix), a * vAlpha);
        }`,
    });

    const points = new THREE.Points(geo, mat);
    scene.add(points);

    const hero = $(".hero");
    const resize = () => {
      const w = hero.clientWidth;
      const h = hero.clientHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      const wide = w >= 900;
      points.position.set(wide ? 1.9 : 0, wide ? 0.25 : 0.9, 0);
      points.scale.setScalar(wide ? 1 : 0.85);
    };
    resize();
    addEventListener("resize", resize);
    requestAnimationFrame(() => canvas.classList.add("is-on"));

    const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
    let energy = 0;
    addEventListener("pointermove", (e) => {
      const nx = (e.clientX / innerWidth) * 2 - 1;
      const ny = (e.clientY / innerHeight) * 2 - 1;
      energy = Math.min(energy + Math.hypot(nx - mouse.tx, ny - mouse.ty) * 2, 1);
      mouse.tx = nx;
      mouse.ty = ny;
    });

    if (reduce) {
      renderer.render(scene, camera);
      return;
    }

    let visible = true;
    new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(hero);

    const clockT = new THREE.Clock();
    let rotY = 0;
    const loop = () => {
      requestAnimationFrame(loop);
      if (!visible || document.hidden) return;
      const t = clockT.getElapsedTime();
      mouse.x += (mouse.tx - mouse.x) * 0.05;
      mouse.y += (mouse.ty - mouse.y) * 0.05;
      energy *= 0.96;
      uniforms.uEnergy.value += (energy - uniforms.uEnergy.value) * 0.08;
      uniforms.uTime.value = t;
      uniforms.uScroll.value = Math.min(Math.max(scrollY / hero.clientHeight, 0), 1);
      rotY += 0.0018;
      points.rotation.y = rotY + mouse.x * 0.5;
      points.rotation.x = mouse.y * 0.35;
      renderer.render(scene, camera);
    };
    loop();
  }

  /* =========================================================
     Lightbox (shared by design gallery and certificates)
     ========================================================= */
  function initLightbox() {
    const lb = $(".lightbox");
    const img = $("img", lb);
    const cap = $(".lightbox__cap", lb);
    const link = $(".lightbox__link", lb);
    let list = [];
    let idx = 0;
    let lastFocus = null;

    const show = (i) => {
      idx = (i + list.length) % list.length;
      const b = $("button", list[idx]);
      const title = $("b", b).textContent;
      img.src = b.dataset.full;
      img.alt = title;
      cap.textContent = title + " — " + $("i", b).textContent;
      link.hidden = !b.dataset.link;
      if (b.dataset.link) {
        link.href = b.dataset.link;
        link.textContent = "View on " + b.dataset.source + " ↗";
      }
    };
    const close = () => {
      lb.hidden = true;
      lenis && lenis.start();
      lastFocus && lastFocus.focus();
    };

    $(".lightbox__close").addEventListener("click", close);
    $(".lightbox__prev").addEventListener("click", () => show(idx - 1));
    $(".lightbox__next").addEventListener("click", () => show(idx + 1));
    lb.addEventListener("click", (e) => e.target === lb && close());
    addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if (!lb.hidden) close();
        closeMenu();
      }
      if (lb.hidden) return;
      if (e.key === "ArrowLeft") show(idx - 1);
      if (e.key === "ArrowRight") show(idx + 1);
    });

    return {
      open(items, item) {
        list = items;
        lastFocus = document.activeElement;
        show(list.indexOf(item));
        lb.hidden = false;
        lenis && lenis.stop();
        $(".lightbox__close").focus();
        if (hasGsap && !reduce) gsap.fromTo(lb, { opacity: 0 }, { opacity: 1, duration: 0.3 });
      },
    };
  }

  /* =========================================================
     Design gallery: JS masonry whose columns drift at different speeds
     ========================================================= */
  function initDesign() {
    const grid = $(".dgrid");
    if (!grid) return;
    const items = $$(".dz", grid);
    const tabs = $$(".filters--design button");
    let filter = "all";
    let n = 0;
    let fx = [];
    const count = () => (innerWidth >= 1100 ? 4 : innerWidth >= 700 ? 3 : 2);
    const shown = () => items.filter((it) => filter === "all" || it.dataset.cat === filter);

    function layout() {
      n = count();
      fx.forEach((t) => {
        t.scrollTrigger && t.scrollTrigger.kill();
        t.kill();
      });
      fx = [];
      const cols = Array.from({ length: n }, () => {
        const li = document.createElement("li");
        const ul = document.createElement("ul");
        li.className = "dcol";
        li.appendChild(ul);
        return { li, ul, h: 0 };
      });
      // Shortest-column placement using each image's known aspect ratio
      shown().forEach((it) => {
        const im = $("img", it);
        const c = cols.reduce((a, b) => (b.h < a.h ? b : a));
        c.ul.appendChild(it);
        c.h += im.getAttribute("height") / im.getAttribute("width") + 0.08;
      });
      grid.replaceChildren(...cols.map((c) => c.li));
      grid.classList.add("is-js");
      if (!animate) return;
      const speeds = [0, 7, -5, 10];
      cols.forEach((c, i) => {
        const sp = speeds[i] * (n === 2 ? 0.5 : 1);
        if (!sp) return;
        fx.push(gsap.fromTo(c.li, { yPercent: sp }, { yPercent: -sp, ease: "none", scrollTrigger: { trigger: grid, start: "top bottom", end: "bottom top", scrub: true } }));
      });
    }
    layout();

    tabs.forEach((tab) =>
      tab.addEventListener("click", () => {
        tabs.forEach((t) => t.setAttribute("aria-selected", t === tab));
        filter = tab.dataset.filter;
        if (!animate) return layout();
        gsap.to(grid, {
          opacity: 0,
          y: 20,
          duration: 0.25,
          ease: "power2.in",
          onComplete: () => {
            layout();
            ScrollTrigger.refresh();
            gsap.to(grid, { opacity: 1, y: 0, duration: 0.3 });
            gsap.fromTo($$(".dz", grid), { opacity: 0, y: 40, scale: 0.96 }, { opacity: 1, y: 0, scale: 1, duration: 0.8, stagger: 0.03, ease: "expo.out" });
          },
        });
      })
    );

    grid.addEventListener("click", (e) => {
      const it = e.target.closest(".dz");
      if (it) lightbox.open(shown(), it);
    });

    let rt;
    addEventListener("resize", () => {
      clearTimeout(rt);
      rt = setTimeout(() => {
        if (count() === n) return;
        layout();
        hasGsap && ScrollTrigger.refresh();
      }, 200);
    });
  }

  /* =========================================================
     Certificates
     ========================================================= */
  function initCerts() {
    const certs = $$(".cert");
    const tabs = $$(".awards .filters button");
    tabs.forEach((tab) =>
      tab.addEventListener("click", () => {
        tabs.forEach((t) => t.setAttribute("aria-selected", t === tab));
        const f = tab.dataset.filter;
        const shown = [];
        certs.forEach((c) => {
          const on = f === "all" || c.dataset.cat === f;
          c.classList.toggle("is-out", !on);
          if (on) shown.push(c);
        });
        if (hasGsap) {
          if (!reduce) gsap.fromTo(shown, { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, stagger: 0.05, ease: "expo.out" });
          ScrollTrigger.refresh();
        }
      })
    );
    certs.forEach((c) =>
      $("button", c).addEventListener("click", () => lightbox.open(certs.filter((x) => !x.classList.contains("is-out")), c))
    );
  }
})();
