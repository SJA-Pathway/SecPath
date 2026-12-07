// Page chrome: theme toggle, scroll reveals, nav state, the vault-dial hero, challenge counter and copy buttons.
(() => {
  const root = document.documentElement;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  root.classList.add("js");

  // Theme: system by default, toggle saves a choice.
  const isDark = () => root.dataset.theme ? root.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
  const themeBtn = document.getElementById("theme");
  const label = () => themeBtn.setAttribute("aria-label", isDark() ? "Switch to light mode" : "Switch to dark mode");
  label();
  themeBtn.addEventListener("click", () => {
    root.dataset.theme = isDark() ? "light" : "dark";
    try { localStorage.setItem("sja-theme", root.dataset.theme); } catch (e) { /* storage blocked: still works this visit */ }
    label();
  });

  // Nav gets a surface once you scroll.
  const nav = document.getElementById("nav");
  const onScroll = () => nav.classList.toggle("scrolled", scrollY > 12);
  onScroll(); addEventListener("scroll", onScroll, { passive: true });

  // Reveal on scroll, with a small stagger for siblings.
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const sibs = [...e.target.parentElement.children].filter((c) => c.classList.contains("reveal"));
      e.target.style.transitionDelay = `${Math.min(sibs.indexOf(e.target), 6) * 70}ms`;
      e.target.classList.add("in"); io.unobserve(e.target);
    });
  }, { rootMargin: "0px 0px -8% 0px" });
  document.querySelectorAll(".reveal").forEach((el) => io.observe(el));

  // Challenge counter counts up to 50 when it comes into view.
  const count = document.getElementById("count");
  if (count) new IntersectionObserver(([e], o) => {
    if (!e.isIntersecting) return; o.disconnect();
    if (reduce) { count.textContent = "50"; return; }
    const t0 = performance.now();
    const step = (t) => { const p = Math.min(1, (t - t0) / 1600); count.textContent = Math.round(50 * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }, { threshold: .5 }).observe(count);

  // Copy buttons.
  document.querySelectorAll(".copy").forEach((b) => b.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(document.querySelector(b.dataset.copy).innerText); b.textContent = "Copied"; setTimeout(() => (b.textContent = "Copy"), 1600); } catch (e) { /* clipboard blocked: text stays selectable */ }
  }));


  // Hero: a vault dial. Rings of cipher glyphs turn at different speeds and
  // lock into alignment one by one while a scan sweep passes over them.
  const cv = document.getElementById("vault");
  if (!cv) return;
  const ctx = cv.getContext("2d");
  let W = 0, H = 0;
  const resize = () => { const dpr = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); if (reduce) draw(0); };
  let seed = 7; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  const GLYPHS = "0123456789abcdef";
  const rings = [0.44, 0.36, 0.28, 0.2].map((r, i) => {
    const n = [40, 32, 24, 16][i];
    return { r, n, dir: i % 2 ? -1 : 1, speed: 0.12 + i * 0.05, chars: Array.from({ length: n }, () => GLYPHS[Math.floor(rnd() * 16)]), lockAt: 2.4 + i * 1.3 };
  });
  const css = (v) => getComputedStyle(root).getPropertyValue(v).trim();
  let mx = 0, my = 0;
  cv.parentElement.addEventListener("pointermove", (e) => { const r = cv.getBoundingClientRect(); mx = (e.clientX - r.left) / r.width - .5; my = (e.clientY - r.top) / r.height - .5; });
  const t0 = performance.now();
  const CYCLE = 12;
  function draw(now) {
    const t = reduce ? 9.5 : ((now - t0) / 1000) % CYCLE;
    const acc = css("--node"), edge = css("--edge"), ink = css("--ink-3");
    const S = Math.min(W, H), cx = W / 2 + mx * 10, cy = H / 2 + my * 10;
    ctx.clearRect(0, 0, W, H);
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    const sweep = t * 0.9 - Math.PI / 2;
    rings.forEach((g, ri) => {
      const R = g.r * S;
      const locked = Math.min(1, Math.max(0, (t - g.lockAt) / 0.8));
      const ease = 1 - Math.pow(1 - locked, 3);
      const spin = (1 - ease) * (t * g.speed * g.dir * 2.2 + ri);
      // ring track and ticks
      ctx.strokeStyle = edge; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(cx, cy, R + S * 0.03, 0, 7); ctx.stroke();
      ctx.font = `500 ${Math.max(9, S * 0.028)}px "JetBrains Mono", monospace`;
      g.chars.forEach((ch, k) => {
        const a = (k / g.n) * Math.PI * 2 + spin;
        const x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R;
        let d = ((a - sweep) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
        const lit = d > Math.PI * 1.75 ? 1 - (Math.PI * 2 - d) / (Math.PI * .25) : 0;
        ctx.globalAlpha = Math.min(1, .35 + ease * .4 + lit * .6);
        ctx.fillStyle = ease > .99 || lit > .3 ? acc : ink;
        ctx.save(); ctx.translate(x, y); ctx.rotate(a + Math.PI / 2); ctx.fillText(ch, 0, 0); ctx.restore();
      });
      ctx.globalAlpha = 1;
      // the notch each ring aligns to, at 12 o'clock
      ctx.fillStyle = acc; ctx.globalAlpha = .25 + ease * .75;
      ctx.beginPath(); ctx.arc(cx, cy - R - S * 0.03, 2.5 + ease * 1.5, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
    });
    // scan sweep
    const grad = ctx.createConicGradient ? ctx.createConicGradient(sweep - Math.PI * .25, cx, cy) : null;
    if (grad) { grad.addColorStop(0, "transparent"); grad.addColorStop(.12, edge); grad.addColorStop(.125, "transparent"); grad.addColorStop(1, "transparent"); ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(cx, cy, S * .48, 0, 7); ctx.fill(); }
    // padlock at the centre: the shackle closes once every ring is locked
    const all = Math.min(1, Math.max(0, (t - rings[3].lockAt - .8) / .6));
    const L = S * 0.07;
    ctx.fillStyle = css("--card"); ctx.strokeStyle = acc; ctx.lineWidth = Math.max(2, S * .008);
    ctx.beginPath(); ctx.arc(cx, cy, S * .13, 0, 7); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy - L * .35 - (1 - all) * L * .45, L * .6, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = acc; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(cx - L, cy - L * .35, L * 2, L * 1.5, L * .25) : ctx.rect(cx - L, cy - L * .35, L * 2, L * 1.5); ctx.fill();
    ctx.fillStyle = css("--card"); ctx.beginPath(); ctx.arc(cx, cy + L * .3, L * .2, 0, 7); ctx.fill();
    if (all > 0) { ctx.globalAlpha = all * (.25 + .15 * Math.sin(t * 3)); ctx.fillStyle = acc; ctx.beginPath(); ctx.arc(cx, cy, S * .17, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
    if (!reduce) requestAnimationFrame(draw);
  }
  new ResizeObserver(resize).observe(cv);
  if (reduce) { new MutationObserver(() => draw(0)).observe(root, { attributes: true, attributeFilter: ["data-theme"] }); matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => draw(0)); }
  else requestAnimationFrame(draw);
})();
