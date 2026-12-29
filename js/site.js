/* v13: native scroll; one rAF loop only while the page moves. start() returns a clean-up for the language swap. */
function start(home) {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches, rtl = document.documentElement.dir === "rtl";
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("seen"); io.unobserve(e.target); } }), { threshold: 0.18 });
  $$(".rise,.bl").forEach((el) => io.observe(el));
  if (!home) return () => io.disconnect();

  /* sticky case cards need their own height to know where to stop */
  const ro = new ResizeObserver((es) => es.forEach((e) => e.target.style.setProperty("--ch", e.target.offsetHeight + "px")));
  $$(".case").forEach((c) => ro.observe(c));

  /* حبر / خبر / خير */
  const word = $(".word"), tabs = $$(".tabs button"); let w = 0, timer;
  const show = (i) => { w = i; word.dataset.w = i; tabs.forEach((b, k) => b.setAttribute("aria-pressed", k === i)); };
  tabs.forEach((b, i) => b.addEventListener("click", () => { show(i); clearInterval(timer); timer = -1; }));
  show(0);
  const wio = new IntersectionObserver(([e]) => { if (timer === -1 || still) return; clearInterval(timer); timer = e.isIntersecting ? setInterval(() => show((w + 1) % 3), 3200) : 0; }, { threshold: 0.45 });
  wio.observe(word);

  /* the career line lights up with the scroll; 3D objects drift slightly */
  const path = $(".path"), li = $$("li", path), objs = $$("[data-py]");
  /* two drawings of the line: the wide one, and the phone one with evenly spaced stops */
  const lines = [".wide", ".slim"].map((k) => { const lit = $$(k + " .lit," + k + " .halo", path), len = lit[0].getTotalLength(); lit.forEach((p) => (p.style.strokeDasharray = len + " " + len)); return { lit, len, tip: $(k + " .tip", path) }; });
  let cur = still ? 1 : 0, busy = false, off = false;
  const draw = (p) => {
    const wide = innerWidth > 1000, { lit, len, tip } = lines[wide ? 0 : 1];
    lit.forEach((e) => (e.style.strokeDashoffset = len * (1 - p)));
    const q = lit[0].getPointAtLength(len * p); tip.setAttribute("cx", q.x); tip.setAttribute("cy", q.y);
    li.forEach((e, i) => e.classList.toggle("on", still || p >= (wide ? +e.dataset.f : i / (li.length - 1)) - 0.005));
  };
  const goal = () => { const r = path.getBoundingClientRect(); return Math.min(1, Math.max(0, (innerHeight * 0.72 - r.top) / (r.height * 0.97))); };
  function frame() {
    if (off) return;
    const g = goal(); cur += (g - cur) * 0.14; if (Math.abs(g - cur) < 0.0006) cur = g; draw(cur);
    objs.forEach((o) => { const r = o.parentElement.getBoundingClientRect(); if (r.bottom > -200 && r.top < innerHeight + 200) o.style.setProperty("--py", (((r.top + r.height / 2) / innerHeight - 0.5) * o.dataset.py).toFixed(1)); });
    if (cur !== g) requestAnimationFrame(frame); else busy = false;
  }
  const wake = () => { if (!busy && !still && !off) { busy = true; requestAnimationFrame(frame); } };
  draw(cur); wake(); addEventListener("scroll", wake, { passive: true }); addEventListener("resize", wake);
  return () => { off = true; clearInterval(timer); timer = -1; io.disconnect(); ro.disconnect(); wio.disconnect(); removeEventListener("scroll", wake); removeEventListener("resize", wake); };
}
/* Arabic is at /, English at /en/. #/name opens an inner page, any other # is a spot on the home page */
{
  const root = document.documentElement, page = document.getElementById("page");
  const title = document.title, base = new URL(".", document.currentScript.src).href.replace(/js\/$/, "");
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let stop, at = null;
  const menu = (on) => { const t = page.querySelector(".top"); t.classList.toggle("open", on); t.querySelector(".mn").setAttribute("aria-expanded", on); };
  /* the tools run in a frame, loaded only when opened */
  const frame = (pg) => {
    if (!pg.dataset.tool || pg.querySelector("iframe")) return;
    const f = document.createElement("iframe");
    f.title = pg.dataset.title; f.src = `${base}tools/${pg.dataset.tool}.html`;
    pg.append(f);
  };
  const show = (hash, first) => {
    const slug = hash.startsWith("#/") ? hash.slice(2) : "", pg = slug && page.querySelector(`.pg[data-pg="${CSS.escape(slug)}"]`), key = pg ? slug : "", moved = key !== at;
    const spot = !pg && /^#[a-z]/.test(hash) && hash !== "#main" && page.querySelector(hash);
    if (moved) {
      if (stop) stop();
      at = key; page.querySelector(".home").hidden = !!pg; page.querySelectorAll(".pg").forEach((p) => (p.hidden = p !== pg));
      root.classList.toggle("at-contact", key === "contact"); root.classList.toggle("at-run", key.startsWith("tools/"));
      page.querySelectorAll(".top nav a").forEach((a) => (a.hash === "#/" + key.split("/")[0] ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
      (pg || page.querySelector(".home")).querySelectorAll("[data-ref]").forEach((i) => { const q = `[data-k="${i.dataset.ref}"]`, o = page.querySelector(q) || document.getElementById("pics").content.querySelector(q); i.src = o.getAttribute("src"); if (!i.getAttribute("width")) { i.width = o.getAttribute("width"); i.height = o.getAttribute("height"); } i.removeAttribute("data-ref"); }); if (pg) frame(pg);
      document.title = pg ? `${pg.dataset.title} | ${title.split("|")[0].trim()}` : title;
      stop = start(!pg);
      if (!first) { const h = (pg || page).querySelector(pg ? ".t1" : "h1"); h.tabIndex = -1; h.focus({ preventScroll: true }); }
    }
    menu(false);
    if (spot) spot.scrollIntoView({ behavior: moved || calm ? "instant" : "smooth" }); else if (!first) scrollTo({ top: 0, behavior: moved || calm ? "instant" : "smooth" });
  };
  document.addEventListener("click", (e) => {
    if (e.target.closest(".mn")) return menu(!page.querySelector(".top").classList.contains("open"));
    const chip = e.target.closest(".chips button");
    if (chip) {
      const pg = chip.closest(".pg"), k = chip.dataset.topic;
      pg.querySelectorAll(".chips button").forEach((b) => b.setAttribute("aria-pressed", b === chip));
      pg.querySelectorAll("article").forEach((x) => (x.hidden = !!k && x.dataset.topic !== k));
      const now = pg.querySelector(".now"); now.textContent = k ? chip.firstChild.data : now.dataset.all;
      return;
    }
    const l = e.target.closest("a.lang"); if (l) { l.hash = location.hash; return; } /* same spot in the other language */
    const a = e.target.closest("a[href^='#']"); if (!a) { if (!e.target.closest(".top")) menu(false); return; }
    if (a.classList.contains("skip")) return; e.preventDefault();
    const h = a.getAttribute("href"); if (h !== location.hash) try { history.pushState(null, "", h); } catch { /* some viewers block it */ }
    show(h);
    if (a.dataset.to) document.getElementById(a.dataset.to).scrollIntoView({ behavior: "instant" });
  });
  document.addEventListener("keydown", (e) => e.key === "Escape" && menu(false));
  addEventListener("popstate", () => show(location.hash));
  show(location.hash, true);
}
