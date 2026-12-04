/* Shared helpers: data binding, twinkle lights, snow, clipboard, toast */
window.XM = (function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (s) =>
    String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const get = (obj, path) => path.split(".").reduce((o, k) => (o == null ? undefined : o[k]), obj);

  function bind(root = document) {
    $$("[data-bind]", root).forEach((el) => {
      const v = get(window.PARTY || {}, el.dataset.bind);
      if (v != null && v !== "") el.textContent = v;
    });
  }

  function lights() {
    $$(".lights").forEach((el) => {
      el.innerHTML = Array.from({ length: 28 }, (_, i) => `<i style="--d:${((i * 7) % 5) * 0.4}s"></i>`).join("");
    });
  }

  function snow() {
    const c = $("#snow");
    if (!c || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = c.getContext("2d");
    let w, h, dpr, flakes;
    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = innerWidth; h = innerHeight;
      c.width = w * dpr; c.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.round(Math.min(110, (w * h) / 14000));
      flakes = Array.from({ length: count }, () => ({
        x: Math.random() * w, y: Math.random() * h,
        r: 0.8 + Math.random() * 2.4, s: 0.3 + Math.random() * 0.9,
        drift: Math.random() * Math.PI * 2, a: 0.35 + Math.random() * 0.5
      }));
    }
    function tick() {
      ctx.clearRect(0, 0, w, h);
      for (const f of flakes) {
        f.y += f.s; f.drift += 0.01; f.x += Math.sin(f.drift) * 0.35;
        if (f.y > h + 5) { f.y = -5; f.x = Math.random() * w; }
        ctx.beginPath();
        ctx.fillStyle = `rgba(255,255,255,${f.a})`;
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
      requestAnimationFrame(tick);
    }
    addEventListener("resize", resize);
    resize(); tick();
  }

  async function copy(text) {
    try { await navigator.clipboard.writeText(text); return true; }
    catch {
      const t = document.createElement("textarea");
      t.value = text; t.style.position = "fixed"; t.style.opacity = "0";
      document.body.appendChild(t); t.select();
      const ok = document.execCommand("copy"); t.remove(); return ok;
    }
  }

  let toastTimer;
  function toast(msg) {
    let el = $("#toast");
    if (!el) { el = document.createElement("div"); el.id = "toast"; el.setAttribute("role", "status"); document.body.appendChild(el); }
    el.textContent = msg; el.classList.add("show");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove("show"), 2200);
  }

  const P = window.PARTY || {};
  if (P.title && !document.title.includes(P.title)) document.title = document.title ? `${document.title} · ${P.title}` : P.title;
  bind(); lights(); snow();

  return { $, $$, esc, get, bind, copy, toast };
})();
