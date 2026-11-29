/* expensis.live — interaction layer.
 *
 * A same-origin file rather than an inline <script> because vercel.json's CSP
 * (script-src 'self') refuses inline scripts. Everything here is enhancement:
 * with JS off, or with prefers-reduced-motion, the page is complete in its
 * first painted frame. Only transform and opacity are ever animated.
 */
(() => {
  "use strict";

  const d = document;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)");
  const hasIO = "IntersectionObserver" in window;
  const nav = d.querySelector("nav");
  const hero = d.querySelector(".hero");
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

  /* ── 1. Scroll-linked state: progress line, nav weight, active nav item ── */
  const bar = d.createElement("div");
  bar.className = "progress";
  bar.setAttribute("aria-hidden", "true");
  d.body.append(bar);

  const links = [...d.querySelectorAll(".navlinks a[href^='#']")];
  const sections = links.map((a) => d.getElementById(a.hash.slice(1)));

  let queued = false;
  function onFrame() {
    queued = false;
    const vh = innerHeight;
    const max = d.documentElement.scrollHeight - vh;
    bar.style.transform = `scaleX(${max > 0 ? clamp(scrollY / max, 0, 1) : 0})`;

    if (nav && hero) {
      nav.classList.toggle(
        "stuck",
        hero.getBoundingClientRect().bottom <= nav.getBoundingClientRect().bottom
      );
    }

    // The active item is whichever linked section crosses 30% down the viewport —
    // high enough that the short Models band wins when you jump to it.
    const line = vh * 0.3;
    let active = -1;
    sections.forEach((s, i) => {
      if (!s) return;
      const r = s.getBoundingClientRect();
      if (r.top <= line && r.bottom > line) active = i;
    });
    links.forEach((a, i) => {
      const on = i === active;
      a.classList.toggle("on", on);
      if (on) a.setAttribute("aria-current", "true");
      else a.removeAttribute("aria-current");
    });
  }
  const queue = () => {
    if (!queued) {
      queued = true;
      requestAnimationFrame(onFrame);
    }
  };
  addEventListener("scroll", queue, { passive: true });
  addEventListener("resize", queue);
  onFrame();

  /* ── 2. Scroll reveals ──
   * Hidden states are applied here, and only to elements that are below the
   * fold right now — anything visible in the first frame is left alone, so
   * nothing ever blinks out and back in. Elements that enter together are
   * staggered 60ms apart in document order. */
  function setupReveals() {
    if (!hasIO || reduce.matches) return;
    const vh = innerHeight;
    const io = new IntersectionObserver(
      (entries) => {
        entries
          .filter((e) => e.isIntersecting)
          .map((e) => e.target)
          .sort((a, b) =>
            a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1
          )
          .forEach((el, i) => {
            io.unobserve(el);
            const delay = Math.min(i, 8) * 60;
            el.style.setProperty("--d", `${delay}ms`);
            el.classList.add("in");
            // Hand the element back to its own hover transitions once settled.
            setTimeout(() => {
              el.classList.remove("rv", "in");
              el.style.removeProperty("--d");
            }, delay + 1100);
          });
      },
      { rootMargin: "0px 0px -8% 0px" }
    );
    d.querySelectorAll("[data-ri]").forEach((el) => {
      if (el.getBoundingClientRect().top < vh) return;
      el.classList.add("rv");
      io.observe(el);
    });
  }

  /* ── 3. Hero spotlight + magnetic primary button (mouse/pen only) ── */
  function setupPointer() {
    if (!hero || !finePointer.matches || reduce.matches) return;

    const spot = d.createElement("div");
    spot.className = "spot";
    spot.setAttribute("aria-hidden", "true");
    hero.prepend(spot);
    const mag = hero.querySelector("[data-magnet]");

    // Spotlight eases toward the pointer; the button rides a damped spring.
    let sx = 0, sy = 0, tsx = 0, tsy = 0;
    let mx = 0, my = 0, vx = 0, vy = 0, tmx = 0, tmy = 0;
    let raf = 0;

    const paint = () => {
      spot.style.transform = `translate3d(${sx.toFixed(1)}px,${sy.toFixed(1)}px,0)`;
    };
    const tick = () => {
      raf = 0;
      if (!spot.isConnected) return;
      sx += (tsx - sx) * 0.2;
      sy += (tsy - sy) * 0.2;
      paint();
      let moving = Math.abs(tsx - sx) + Math.abs(tsy - sy) > 0.3;
      if (mag) {
        vx = (vx + (tmx - mx) * 0.14) * 0.76;
        vy = (vy + (tmy - my) * 0.14) * 0.76;
        mx += vx;
        my += vy;
        const settled =
          Math.abs(vx) + Math.abs(vy) < 0.01 && Math.abs(tmx - mx) + Math.abs(tmy - my) < 0.02;
        if (settled) {
          mx = tmx;
          my = tmy;
        }
        mag.style.transform =
          mx || my ? `translate3d(${mx.toFixed(2)}px,${my.toFixed(2)}px,0)` : "";
        moving = moving || !settled;
      }
      if (moving) raf = requestAnimationFrame(tick);
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const usable = (e) => e.pointerType !== "touch" && !reduce.matches && spot.isConnected;

    hero.addEventListener("pointerenter", (e) => {
      if (!usable(e)) return;
      const r = hero.getBoundingClientRect();
      sx = tsx = e.clientX - r.left;
      sy = tsy = e.clientY - r.top;
      paint();
      spot.classList.add("on");
    });
    hero.addEventListener("pointermove", (e) => {
      if (!usable(e)) return;
      const r = hero.getBoundingClientRect();
      tsx = e.clientX - r.left;
      tsy = e.clientY - r.top;
      if (mag) {
        const b = mag.getBoundingClientRect();
        const dx = e.clientX - (b.left + b.width / 2 - mx);
        const dy = e.clientY - (b.top + b.height / 2 - my);
        const near = Math.abs(dx) < b.width / 2 + 80 && Math.abs(dy) < b.height / 2 + 80;
        tmx = near ? clamp(dx * 0.2, -12, 12) : 0;
        tmy = near ? clamp(dy * 0.28, -9, 9) : 0;
      }
      kick();
    });
    hero.addEventListener("pointerleave", () => {
      spot.classList.remove("on");
      tmx = tmy = 0;
      kick();
    });
  }

  /* ── 4. Pause the diagram's travelling dashes while it is off screen ── */
  const diagram = d.querySelector(".diagram");
  if (diagram && hasIO) {
    new IntersectionObserver(([e]) => diagram.classList.toggle("paused", !e.isIntersecting)).observe(
      diagram
    );
  }

  /* ── 5. If reduced motion is switched on mid-visit, settle everything now ── */
  const settleAll = () => {
    if (!reduce.matches) return;
    d.querySelectorAll(".rv").forEach((el) => el.classList.remove("rv", "in"));
    d.querySelector(".spot")?.remove();
    const mag = d.querySelector("[data-magnet]");
    if (mag) mag.style.transform = "";
  };
  if (reduce.addEventListener) reduce.addEventListener("change", settleAll);
  else if (reduce.addListener) reduce.addListener(settleAll);

  setupReveals();
  setupPointer();
})();
