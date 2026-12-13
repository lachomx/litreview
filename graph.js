/* Interactive knowledge graph for the Obsidian section.
   Replaces the static illustration with a canvas: studies appear on scroll,
   links draw towards their topic, nodes drift, the pointer pushes them away,
   hovering or tapping a topic highlights its studies. Without JS the <img> stays. */
(() => {
  const fig = document.querySelector(".graph");
  const img = fig && fig.querySelector("img");
  if (!img || !document.createElement("canvas").getContext) return;

  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const BRASS = "201,165,107", PARCH = "236,229,216";

  // ---------- DOM ----------
  const box = document.createElement("div");
  box.className = "graph-box";
  const canvas = document.createElement("canvas");
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", img.alt);
  const tip = document.createElement("div");
  tip.className = "graph-tip";
  tip.setAttribute("aria-hidden", "true");
  box.append(canvas, tip);
  img.replaceWith(box);
  fig.classList.add("ist-interaktiv");
  const ctx = canvas.getContext("2d");

  // ---------- data (fixed seed, same graph on every visit) ----------
  let seed = 7;
  const rnd = () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const TOPICS = [
    { name: "Cingulate structure and cortisol reactivity", x: 291, y: 225 },
    { name: "Structural MRI measures", x: 500, y: 150 },
    { name: "Sex and hormonal status", x: 698, y: 244 },
    { name: "Fear circuit and social anxiety", x: 281, y: 368 },
    { name: "Sample size and reproducibility", x: 468, y: 462 },
    { name: "Brain structure and autonomic stress reactivity", x: 675, y: 389 },
  ];
  const nodes = [], edges = [];
  const node = (o) => {
    const n = Object.assign({ ph: rnd() * 6.28, sp: 0.4 + rnd() * 0.5, px: 0, py: 0 }, o);
    nodes.push(n); return n;
  };
  TOPICS.forEach((t, h) => {
    const hub = (t.hub = node({ x: t.x, y: t.y, r: 8.5, hub: true, topics: [h], delay: h * 0.05 }));
    const count = 24 + Math.floor(rnd() * 8);
    let prev = null;
    for (let i = 0; i < count; i++) {
      const a = rnd() * Math.PI * 2;
      const f = Math.pow(rnd(), 0.75);
      const d = 26 + f * 82;
      const n = node({
        x: t.x + Math.cos(a) * d, y: t.y + Math.sin(a) * d * 0.85,
        r: 3.9 - f * 2.1, topics: [h], delay: hub.delay + 0.08 + f * 0.38, far: f,
      });
      edges.push({ a: hub, b: n, topics: [h] });
      if (prev && rnd() < 0.22) edges.push({ a: prev, b: n, topics: [h] });
      prev = n;
    }
  });
  // studies that belong to two topics sit between them
  [[0, 1], [1, 2], [0, 3], [3, 4], [4, 5], [2, 5], [1, 4]].forEach(([i, j]) => {
    const A = TOPICS[i].hub, B = TOPICS[j].hub;
    const m = 0.4 + rnd() * 0.2;
    const n = node({
      x: A.x + (B.x - A.x) * m + (rnd() - 0.5) * 30, y: A.y + (B.y - A.y) * m + (rnd() - 0.5) * 30,
      r: 2.6, topics: [i, j], delay: 0.55 + rnd() * 0.1, far: 0.5,
    });
    edges.push({ a: A, b: n, topics: [i, j] }, { a: B, b: n, topics: [i, j] });
  });

  // fit the graph's own bounds, not a fixed frame (more graph on phones)
  const PAD = 46;
  const minX = Math.min(...nodes.map((n) => n.x)) - PAD, maxX = Math.max(...nodes.map((n) => n.x)) + PAD;
  const minY = Math.min(...nodes.map((n) => n.y)) - PAD, maxY = Math.max(...nodes.map((n) => n.y)) + PAD;

  // ---------- state ----------
  let W = 0, H = 0, S = 1, OX = 0, OY = 0, RS = 1, dpr = 1;
  let progress = window.ScrollTrigger && !reduce ? 0 : 1;
  let pointer = null, active = -1, shown = -1, focus = 0, visible = false, raf = 0, last = 0, time = 0;
  const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const ease = (v) => 1 - Math.pow(1 - v, 3);

  function resize() {
    W = box.clientWidth; H = box.clientHeight; dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    S = Math.min(W / (maxX - minX), H / (maxY - minY));
    OX = (W - (maxX - minX) * S) / 2 - minX * S; OY = (H - (maxY - minY) * S) / 2 - minY * S;
    RS = Math.max(S * 0.75, 0.6);
    draw();
  }
  const sx = (n) => OX + n.x * S + n.px;
  const sy = (n) => OY + n.y * S + n.py;

  function topicAt(x, y) {
    let best = -1, bd = Infinity;
    for (const n of nodes) {
      const d = Math.hypot(sx(n) - x, sy(n) - y);
      const reach = n.hub ? 34 * RS : 14 * RS;
      if (d < reach && d < bd) { bd = d; best = n.topics[0]; if (n.hub) bd -= 100; }
    }
    return best;
  }

  function step(dt) {
    time += dt;
    const R = 110 * RS;
    for (const n of nodes) {
      let tx = 0, ty = 0;
      if (!reduce) {
        tx = Math.sin(time * n.sp + n.ph) * 2.6 * RS;
        ty = Math.cos(time * n.sp * 0.8 + n.ph) * 2.2 * RS;
        if (pointer && !n.hub) {
          const dx = OX + n.x * S - pointer.x, dy = OY + n.y * S - pointer.y;
          const d = Math.hypot(dx, dy) || 1;
          if (d < R) { const k = Math.pow(1 - d / R, 2) * 30 * RS; tx += (dx / d) * k; ty += (dy / d) * k; }
        }
      }
      n.px += (tx - n.px) * Math.min(1, dt * 7);
      n.py += (ty - n.py) * Math.min(1, dt * 7);
    }
    const want = active >= 0 ? 1 : 0;
    if (active >= 0) shown = active;
    focus += (want - focus) * Math.min(1, dt * 9);
    if (focus < 0.01 && active < 0) shown = -1;
  }

  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const p = progress;
    const inTopic = (o) => shown >= 0 && o.topics.includes(shown);

    // links
    ctx.lineWidth = Math.max(0.6, 0.9 * RS);
    for (const e of edges) {
      const k = ease(clamp((p - e.b.delay) / 0.18));
      if (k <= 0) continue;
      const ax = sx(e.a), ay = sy(e.a), bx = sx(e.b), by = sy(e.b);
      const on = inTopic(e);
      const alpha = on ? 0.13 + 0.42 * focus : 0.13 * (1 - 0.7 * focus);
      ctx.strokeStyle = `rgba(${on && focus > 0.05 ? BRASS : PARCH},${alpha})`;
      ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ax + (bx - ax) * k, ay + (by - ay) * k); ctx.stroke();
    }
    // study nodes
    for (const n of nodes) {
      if (n.hub) continue;
      const k = ease(clamp((p - n.delay) / 0.12));
      if (k <= 0) continue;
      const on = inTopic(n);
      const base = 0.95 - n.far * 0.45;
      const alpha = k * (on ? base + (1 - base) * focus : base * (1 - 0.72 * focus));
      ctx.fillStyle = `rgba(${PARCH},${alpha})`;
      ctx.beginPath(); ctx.arc(sx(n), sy(n), n.r * RS * (on ? 1 + 0.25 * focus : 1) * (0.4 + 0.6 * k), 0, 6.283); ctx.fill();
    }
    // topic hubs with soft glow
    TOPICS.forEach((t, h) => {
      const n = t.hub, k = ease(clamp((p - n.delay) / 0.15));
      if (k <= 0) return;
      const x = sx(n), y = sy(n), on = shown === h;
      const pulse = reduce ? 1 : 0.85 + 0.15 * Math.sin(time * 1.6 + h);
      const dim = shown >= 0 && !on ? 1 - 0.55 * focus : 1;
      const r = n.r * RS * (on ? 1 + 0.25 * focus : 1);
      const g = ctx.createRadialGradient(x, y, 0, x, y, r * 4.5);
      g.addColorStop(0, `rgba(${BRASS},${0.42 * pulse * k * dim})`);
      g.addColorStop(1, `rgba(${BRASS},0)`);
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 4.5, 0, 6.283); ctx.fill();
      ctx.fillStyle = `rgba(${BRASS},${k * dim})`;
      ctx.beginPath(); ctx.arc(x, y, r * k, 0, 6.283); ctx.fill();
    });
    // label
    if (shown >= 0 && focus > 0.02) {
      const n = TOPICS[shown].hub;
      tip.textContent = TOPICS[shown].name;
      tip.style.left = sx(n) + "px"; tip.style.top = sy(n) + "px";
      tip.style.opacity = focus;
    } else tip.style.opacity = 0;
  }

  function frame(now) {
    const dt = Math.min(0.05, (now - (last || now)) / 1000);
    last = now;
    step(dt); draw();
    raf = visible ? requestAnimationFrame(frame) : 0;
  }
  const kick = () => { if (!raf && visible) { last = 0; raf = requestAnimationFrame(frame); } };

  // ---------- events ----------
  new ResizeObserver(resize).observe(box);
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; kick(); }, { rootMargin: "100px" }).observe(box);

  canvas.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    const r = canvas.getBoundingClientRect();
    pointer = { x: e.clientX - r.left, y: e.clientY - r.top };
    active = topicAt(pointer.x, pointer.y);
    canvas.style.cursor = active >= 0 ? "pointer" : "default";
    kick();
  });
  canvas.addEventListener("pointerleave", () => { pointer = null; active = -1; kick(); });
  canvas.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse") return;
    const r = canvas.getBoundingClientRect();
    const t = topicAt(e.clientX - r.left, e.clientY - r.top);
    active = t === active ? -1 : t;
    kick();
  });

  if (window.ScrollTrigger && !reduce) {
    ScrollTrigger.create({
      trigger: box, start: "top 85%", end: "bottom 60%",
      onUpdate: (s) => { progress = s.progress; kick(); },
      onLeave: () => { progress = 1; },
    });
  }
  resize();
})();
