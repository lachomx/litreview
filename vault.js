/* The real test vault of the Obsidian pack (11 Dec 2026): 6 study notes, 6 topic pages, 19 links.
   Every .vault element shows it. States: liste (Zotero) -> karten (notes) -> graph -> streit (one claim in focus). */
(() => {
  const NS = "http://www.w3.org/2000/svg", ruhig = matchMedia("(prefers-reduced-motion:reduce)").matches;
  // x/y in the graph, 0..1
  const STUDIEN = [
    { id: "Serin2026", wer: "Serin et al. 2026", titel: "Cingulate surface area and cortisol", ordner: "Core studies", design: "cross-sectional", n: "291", basis: "open full text", x: .47, y: .45 },
    { id: "Carnevali2018", wer: "Carnevali et al. 2018", titel: "Predictors of stress resilience", ordner: "Closely related", design: "narrative review", n: "not reported", basis: "open full text", x: .30, y: .60 },
    { id: "Fridman2021", wer: "Fridman et al. 2021", titel: "Parasympathetic function in women", ordner: "Closely related", design: "cross-sectional", n: "127", basis: "abstract", x: .47, y: .76 },
    { id: "Brühl2014", wer: "Brühl et al. 2014", titel: "Neuroimaging in social anxiety", ordner: "Reviews", design: "meta-analysis", n: "not reported", basis: "my reading notes", x: .16, y: .13 },
    { id: "Marek2022", wer: "Marek et al. 2022", titel: "Brain-wide association studies", ordner: "Methods", design: "resampling", n: "50,000", basis: "open full text", x: .70, y: .33 },
    { id: "Winkler2010", wer: "Winkler et al. 2010", titel: "Thickness or grey matter volume?", ordner: "Methods", design: "imaging genetics", n: "486", basis: "abstract", x: .85, y: .50 },
  ];
  const THEMEN = [
    { id: "cing", name: ["Cingulate and", "cortisol"], x: .54, y: .17, s: [0, 1, 2, 4] },
    { id: "auto", name: ["Autonomic stress", "reactivity"], x: .19, y: .83, s: [1, 2] },
    { id: "fear", name: ["Fear circuit and", "social anxiety"], x: .27, y: .30, s: [0, 3] },
    { id: "zahl", name: ["Sample size"], x: .84, y: .18, s: [0, 2, 4] },
    { id: "sex", name: ["Sex and", "hormones"], x: .13, y: .52, s: [0, 1, 2] },
    { id: "mri", name: ["MRI measures"], x: .77, y: .70, s: [0, 1, 2, 4, 5] },
  ];
  const el = (t, a, p, text) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); if (text != null) e.textContent = text; p && p.append(e); return e; };
  const weich = (v) => (v < .5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2);

  function Vault(box) {
    const svg = el("svg", { role: "img", "aria-label": box.dataset.alt || "" }, box);
    const gl = el("g", {}, svg), gt = el("g", {}, svg), gs = el("g", {}, svg);
    const teile = STUDIEN.map((s) => {
      const g = el("g", { class: "studie" }, gs), r = el("rect", {}, g);
      const kopf = el("text", { class: "kopf" }, g, s.wer), titel = el("text", { class: "nur-liste leise" }, g, s.titel), ordner = el("text", { class: "nur-liste ordner", "text-anchor": "end" }, g, s.ordner);
      const zeilen = [["design", s.design], ["n", s.n], ["basis", s.basis]].map(([k, v]) => { const t = el("text", { class: "nur-karte" }, g); el("tspan", { class: "leise" }, t, k + "  "); el("tspan", {}, t, v); return t; });
      return { s, g, r, kopf, titel, ordner, zeilen, von: null, ist: null };
    });
    const themen = THEMEN.map((t, i) => { const g = el("g", { class: "thema" }, gt); el("circle", { r: 1 }, g); const x = el("text", { "text-anchor": "middle" }, g); t.name.forEach((n, k) => el("tspan", { x: 0, dy: k ? "1.15em" : 0 }, x, n)); return { t, g, c: g.firstChild, x, ph: i * 1.3 }; });
    const linien = THEMEN.flatMap((t, i) => t.s.map((k, m) => ({ t: i, s: k, l: el("line", {}, gl), spaet: i * .07 + m * .05 })));
    let W = 0, H = 0, hg = 1, stand = box.dataset.stand || "graph", seit = -9, zeit = 0, letzte = 0, sichtbar = false, raf = 0, netz = stand === "graph" && !ruhig ? 0 : stand === "graph" ? 1 : 0;
    // Ziel je Studie: Mitte x/y, Breite, Höhe, Eckenradius
    const ziel = (i) => {
      const s = STUDIEN[i], eng = W < 520, p = eng ? 12 : 24;
      if (stand === "liste") { const h = (H - 2 * p) / 6; return { x: W / 2, y: p + h * (i + .5), b: W - 2 * p, h: h - 6, e: 4 }; }
      if (stand === "karten") { const sp = eng || W < 620 ? 2 : 3, ze = 6 / sp, b = (W - 2 * p - (sp - 1) * 12) / sp, h = Math.min((H - 2 * p - (ze - 1) * 12) / ze, eng ? 132 : 158), o = (H - ze * h - (ze - 1) * 12) / 2; return { x: p + b / 2 + (i % sp) * (b + 12), y: o + h / 2 + Math.floor(i / sp) * (h + 12), b, h, e: 6 }; }
      const d = eng ? 11 : 15; return { x: s.x * W, y: (.05 + s.y * .88) * H * (stand === "streit" && innerWidth < 900 ? .7 : 1), b: d, h: d, e: d / 2 };
    };
    const malen = () => {
      const f = ruhig ? 1 : Math.min(1, (zeit - seit) / .95), eng = W < 520, g = stand === "graph" || stand === "streit";
      const pos = [], hz = stand === "streit" && innerWidth < 900 ? .7 : 1; hg += (hz - hg) * (ruhig ? 1 : .09);
      teile.forEach((t, i) => {
        const z = ziel(i), v = t.von || z, k = weich(Math.max(0, Math.min(1, f * 1.35 - i * .06))), m = {};
        for (const q in z) m[q] = v[q] + (z[q] - v[q]) * k;
        t.ist = m; const dx = g && !ruhig ? Math.sin(zeit * .6 + i * 2) * 3 * k : 0, dy = g && !ruhig ? Math.cos(zeit * .5 + i * 1.7) * 3 * k : 0;
        pos[i] = [m.x + dx, m.y + dy]; t.g.setAttribute("transform", `translate(${pos[i][0]},${pos[i][1]})`);
        t.r.setAttribute("x", -m.b / 2); t.r.setAttribute("y", -m.h / 2); t.r.setAttribute("width", m.b); t.r.setAttribute("height", m.h); t.r.setAttribute("rx", m.e);
        const l = -m.b / 2 + (eng ? 10 : 16);
        t.kopf.setAttribute("text-anchor", g ? "middle" : "start"); t.kopf.setAttribute("x", g ? 0 : l);
        t.kopf.setAttribute("y", g ? (eng ? 22 : 27) : stand === "liste" ? (W > 560 ? 5 : -3) : -m.h / 2 + 26);
        t.titel.setAttribute("x", W > 560 ? l + 185 : l); t.titel.setAttribute("y", W > 560 ? 5 : 14); t.ordner.setAttribute("x", m.b / 2 - (eng ? 10 : 16)); t.ordner.setAttribute("y", W > 560 ? 5 : -3);
        t.zeilen.forEach((q, n) => { q.setAttribute("x", l); q.setAttribute("y", -m.h / 2 + (eng ? 50 : 60) + n * (eng ? 21 : 28)); });
      });
      const tp = themen.map((t) => {
        const x = t.t.x * W + (ruhig ? 0 : Math.sin(zeit * .45 + t.ph) * 2.5), y = (.05 + t.t.y * .88) * H * hg + (ruhig ? 0 : Math.cos(zeit * .4 + t.ph) * 2.5), k = weich(Math.max(0, Math.min(1, netz * 2.2 - t.ph * .1)));
        t.g.setAttribute("transform", `translate(${x},${y})`); t.c.setAttribute("r", (eng ? 11 : 17) * k); t.x.setAttribute("y", eng ? 26 : 37); t.x.style.opacity = k; return [x, y];
      });
      linien.forEach((q) => { const k = weich(Math.max(0, Math.min(1, netz * 2 - .5 - q.spaet))), a = tp[q.t], b = pos[q.s]; q.l.setAttribute("x1", a[0]); q.l.setAttribute("y1", a[1]); q.l.setAttribute("x2", a[0] + (b[0] - a[0]) * k); q.l.setAttribute("y2", a[1] + (b[1] - a[1]) * k); });
    };
    const lauf = (jetzt) => {
      const dt = Math.min(.05, (jetzt - (letzte || jetzt)) / 1000); letzte = jetzt; zeit += dt;
      const g = stand === "graph" || stand === "streit"; netz = Math.max(0, Math.min(1, netz + (g ? dt / 1.9 : -dt / .4)));
      malen(); raf = sichtbar ? requestAnimationFrame(lauf) : 0;
    };
    const groesse = () => { W = box.clientWidth; H = box.clientHeight; if (!W) return; svg.setAttribute("viewBox", `0 0 ${W} ${H}`); malen(); };
    const setzen = (neu) => { if (neu === stand) return; teile.forEach((t) => (t.von = t.ist && { ...t.ist })); stand = neu; seit = zeit; box.dataset.stand = neu; if (ruhig) netz = neu === "graph" || neu === "streit" ? 1 : 0; fokus(neu === "streit" ? { s: ["Carnevali2018", "Fridman2021"], t: ["auto"] } : null); malen(); };
    // f: {s:[Studien], t:[Themen]} hebt hervor, null hebt auf
    const fokus = (f) => {
      box.classList.toggle("hat-fokus", !!f);
      teile.forEach((t) => t.g.classList.toggle("an", !!f && f.s.includes(t.s.id))); themen.forEach((t) => t.g.classList.toggle("an", !!f && f.t.includes(t.t.id)));
      linien.forEach((q) => q.l.classList.toggle("an", !!f && f.t.includes(THEMEN[q.t].id) && f.s.includes(STUDIEN[q.s].id)));
    };
    themen.forEach((t) => { const an = () => { if (stand === "graph") fokus({ s: t.t.s.map((k) => STUDIEN[k].id), t: [t.t.id] }); }; t.g.addEventListener("pointerenter", an); t.g.addEventListener("click", an); t.g.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse" && stand === "graph") fokus(null); }); });
    new ResizeObserver(groesse).observe(box);
    new IntersectionObserver(([e]) => { sichtbar = e.isIntersecting; if (sichtbar && !raf) { letzte = 0; raf = requestAnimationFrame(lauf); } }, { threshold: .05 }).observe(box);
    groesse(); return { setzen, fokus };
  }
  const alle = new Map(); document.querySelectorAll(".vault").forEach((b) => alle.set(b, Vault(b)));

  // ---------- Bühne: der Abschnitt in der Bildschirmmitte bestimmt den Zustand
  const buehne = document.querySelector(".aufbau");
  if (buehne) {
    const v = alle.get(buehne.querySelector(".vault")), kopf = buehne.querySelector(".fensterkopf span"), schritte = [...buehne.querySelectorAll(".schritt")];
    const an = (s) => { schritte.forEach((x) => x.classList.toggle("an", x === s)); v.setzen(s.dataset.stand); kopf.textContent = s.dataset.kopf; buehne.querySelector(".behauptung").classList.toggle("da", s.dataset.stand === "streit"); };
    const hoehe = () => (innerWidth < 900 ? "-74% 0px -25% 0px" : "-50% 0px -49% 0px"); let io;
    const start = () => { io && io.disconnect(); io = new IntersectionObserver((e) => e.forEach((x) => x.isIntersecting && an(x.target)), { rootMargin: hoehe() }); schritte.forEach((s) => io.observe(s)); };
    start(); let b = innerWidth < 900; addEventListener("resize", () => { if (b !== innerWidth < 900) { b = !b; start(); } });
  }

  // ---------- Fragen: Antwort tippt sich, genannte Studien leuchten im Graphen
  const frage = document.querySelector(".fragen-an");
  if (frage) {
    const v = alle.get(frage.querySelector(".vault")), knoepfe = [...frage.querySelectorAll("[data-antwort]")], antworten = [...frage.querySelectorAll(".antwort")]; let lauf = 0;
    const zeigen = async (i, tippen) => {
      const n = ++lauf, a = antworten[i]; knoepfe.forEach((k, m) => k.setAttribute("aria-pressed", m === i)); antworten.forEach((x) => (x.hidden = x !== a));
      const woerter = [...a.querySelectorAll(".w")], s = a.dataset.studien ? a.dataset.studien.split(",") : [], t = a.dataset.themen ? a.dataset.themen.split(",") : [];
      v.fokus(null); if (!tippen || ruhig) { woerter.forEach((w) => w.classList.add("da")); v.fokus({ s, t }); return; }
      woerter.forEach((w) => w.classList.remove("da")); const genannt = []; if (!s.length) v.fokus({ s: [], t: [] });
      for (const w of woerter) { await new Promise((k) => setTimeout(k, 26)); if (n !== lauf) return; w.classList.add("da"); const c = w.closest("[data-id]"); if (c && !genannt.includes(c.dataset.id)) { genannt.push(c.dataset.id); v.fokus({ s: genannt, t }); } }
    };
    // Text in Wörter zerlegen, Inhalt bleibt derselbe
    antworten.forEach((a) => { const w = document.createTreeWalker(a, NodeFilter.SHOW_TEXT), k = []; while (w.nextNode()) k.push(w.currentNode); k.forEach((x) => { const f = document.createDocumentFragment(); x.textContent.split(/(\s+)/).forEach((y) => { if (!y.trim()) f.append(y); else { const e = document.createElement("span"); e.className = "w"; e.textContent = y; f.append(e); } }); x.replaceWith(f); }); });
    knoepfe.forEach((k, i) => k.addEventListener("click", () => zeigen(i, true)));
    new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); zeigen(0, true); } }, { threshold: .35 }).observe(frage.querySelector(".gespraech"));
  }

  // ---------- Notiz: Eigenschaften füllen sich beim Hineinscrollen
  const notiz = document.querySelector(".blattnotiz");
  if (notiz && !ruhig) { notiz.classList.add("wartet"); new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); notiz.classList.remove("wartet"); } }, { threshold: .3 }).observe(notiz); }
})();
