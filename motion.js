// litreviewcoach.com – scroll scenes (storyboard: Literaturrecherche/Webseite-Alternativdesign/storyboard.md)
// Without JS or with reduced motion every scene shows its end state.
(function () {
  const kopf = document.querySelector(".kopfzeile");
  const onScroll = () => kopf && kopf.classList.toggle("gescrollt", window.scrollY > 8);
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  if (!window.gsap || !window.ScrollTrigger) return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  gsap.registerPlugin(ScrollTrigger);
  if (window.SplitText) gsap.registerPlugin(SplitText);
  document.documentElement.classList.add("js-motion");

  // Smooth scrolling only for mouse/trackpad
  if (window.Lenis && matchMedia("(pointer: fine)").matches) {
    const lenis = new Lenis({ lerp: 0.12, anchors: { offset: -64 } });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  const mm = gsap.matchMedia();

  // ---------- Scene 1: hero reference list ----------
  mm.add({ desktop: "(min-width: 861px)", phone: "(max-width: 860px)" }, (ctx) => {
    const { desktop } = ctx.conditions;
    const refs = gsap.utils.toArray(".hero .ref");
    const statuses = refs.map((r) => r.querySelector(".status"));
    const streich = document.querySelector(".hero .streich");
    const offen = document.querySelector(".hero .ref.offen");

    gsap.set(statuses, { autoAlpha: 0, y: 6 });
    gsap.set(streich, { scaleX: 0 });

    const zeige = () => ({ autoAlpha: 1, y: 0, duration: 0.45 });
    const checked = refs.filter((r) => !r.classList.contains("offen"));

    if (desktop) {
      // 1) while the list scrolls into place, each source gets its identifier checked
      const tl = gsap.timeline({
        defaults: { ease: "power2.out" },
        scrollTrigger: { trigger: ".hero .liste", start: "top 80%", end: "bottom bottom", scrub: 0.5 },
      });
      checked.forEach((r, i) => tl.to(r.querySelector(".status"), zeige(), i * 0.5));
      // 2) short hold: the source without identifier is struck and flagged
      gsap.timeline({
        defaults: { ease: "power1.inOut" },
        scrollTrigger: { trigger: ".hero .liste", start: "bottom bottom", end: "+=45%", pin: true, scrub: 0.5, anticipatePin: 1 },
      })
        .to(streich, { scaleX: 1, duration: 0.5 }, 0)
        .to(offen.querySelector(".status"), { autoAlpha: 1, y: 0, duration: 0.35, ease: "power2.out" }, 0.35)
        .to(offen.querySelector("p"), { opacity: 0.5, duration: 0.35 }, 0.6)
        .to({}, { duration: 0.3 });
    } else {
      // Phone: no pin, every row plays once when it comes into view
      checked.forEach((r) => gsap.to(r.querySelector(".status"), { ...zeige(), delay: 0.15, scrollTrigger: { trigger: r, start: "top 75%" } }));
      gsap.timeline({ scrollTrigger: { trigger: offen, start: "top 75%" } })
        .to(streich, { scaleX: 1, duration: 0.5, ease: "power1.inOut" })
        .to(offen.querySelector(".status"), { autoAlpha: 1, y: 0, duration: 0.35 }, "-=0.1")
        .to(offen.querySelector("p"), { opacity: 0.5, duration: 0.35 }, "<");
    }

    // Underline state follows the status chips, also when scrolling back
    const sync = () => checked.forEach((r) => r.classList.toggle("geprueft", gsap.getProperty(r.querySelector(".status"), "opacity") > 0.5));
    gsap.ticker.add(sync);
    return () => gsap.ticker.remove(sync);
  });

  // ---------- Scene 2: seven phases ----------
  mm.add("(min-width: 861px)", () => {
    const nummer = document.querySelector(".phasen-zeiger .nummer");
    const items = gsap.utils.toArray(".phasen li");
    items.forEach((li, i) => {
      ScrollTrigger.create({
        trigger: li,
        start: "top 55%",
        end: "bottom 55%",
        onToggle: (self) => {
          if (!self.isActive) return;
          items.forEach((x) => x.classList.remove("aktiv"));
          li.classList.add("aktiv");
          if (nummer.textContent !== String(i)) {
            gsap.fromTo(nummer, { yPercent: self.direction > 0 ? 12 : -12, autoAlpha: 0.2 }, { yPercent: 0, autoAlpha: 1, duration: 0.42, ease: "power2.out" });
            nummer.textContent = String(i);
          }
        },
      });
    });
    gsap.fromTo(".fortschritt i", { scaleX: 1 / 7 }, {
      scaleX: 1, ease: "none",
      scrollTrigger: { trigger: ".phasen", start: "top 55%", end: "bottom 55%", scrub: true },
    });
    return () => items.forEach((x) => x.classList.remove("aktiv"));
  });
  mm.add("(max-width: 860px)", () => {
    gsap.utils.toArray(".phasen .klein").forEach((n) => {
      gsap.from(n, { autoAlpha: 0, y: 12, duration: 0.5, ease: "power2.out", scrollTrigger: { trigger: n, start: "top 85%" } });
    });
  });

  // ---------- Scene 3: the search string builds itself ----------
  const zahl = document.querySelector(".zaehler .zahl");
  const ziel = zahl ? parseInt(zahl.textContent, 10) : 0;
  mm.add({ desktop: "(min-width: 861px)", phone: "(max-width: 860px)" }, (ctx) => {
    const { desktop } = ctx.conditions;
    const bloecke = gsap.utils.toArray("#pubmed .block");
    const zaehler = { n: 0 };
    const render = () => { zahl.textContent = Math.round(zaehler.n); };
    gsap.set(bloecke, { opacity: 0.15 });
    const tl = gsap.timeline({
      scrollTrigger: desktop
        ? { trigger: ".suche-buehne", start: "top 88px", end: "+=120%", pin: true, scrub: 0.5 }
        : { trigger: ".suche", start: "top 70%", toggleActions: "play none none none" },
    });
    tl.to(bloecke, { opacity: 1, duration: 0.4, stagger: 0.35, ease: "none" }, 0)
      .fromTo(zaehler, { n: 0 }, { n: ziel, duration: bloecke.length * 0.35, ease: "power1.in", onUpdate: render }, 0);
    if (!desktop) tl.duration(1.6);
    return () => { zahl.textContent = ziel; };
  });

  // ---------- Scene 4: comparison, right column row by row ----------
  gsap.utils.toArray(".vergleich tbody tr").forEach((tr) => {
    gsap.fromTo(tr.cells[2], { opacity: 0.12, x: -8 }, {
      opacity: 1, x: 0, ease: "none",
      scrollTrigger: { trigger: tr, start: "top 82%", end: "top 55%", scrub: true },
    });
  });

  // ---------- Scene 4b: knowledge graph settles in ----------
  gsap.fromTo(".graph img", { scale: 1.08, opacity: 0.6 }, {
    scale: 1, opacity: 1, ease: "none",
    scrollTrigger: { trigger: ".graph", start: "top 90%", end: "center 55%", scrub: true },
  });

  // ---------- Scene 5: section headings rise once ----------
  if (window.SplitText) {
    document.fonts.ready.then(() => {
      gsap.utils.toArray("[data-zeilen]").forEach((h) => {
        SplitText.create(h, {
          type: "lines", mask: "lines", autoSplit: true,
          onSplit: (self) => gsap.from(self.lines, {
            yPercent: 105, duration: 0.7, stagger: 0.08, ease: "power3.out",
            scrollTrigger: { trigger: h, start: "top 85%", once: true },
          }),
        });
      });
      ScrollTrigger.refresh();
    });
  }
})();
