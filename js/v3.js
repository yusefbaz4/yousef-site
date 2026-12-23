/* v3 Work journey: one station on screen, timeline bar, wheel / swipe / keys / dots */
(function () {
  "use strict";
  var doc = document.documentElement, $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var rtl = doc.dir === "rtl";
  var sts = $$(".st"), dots = $$(".track button"), fill = document.querySelector(".track .fill");
  var prevB = document.querySelector(".arrow.prev"), nextB = document.querySelector(".arrow.next");
  var cnt = document.querySelector(".j-count b"), live = document.getElementById("j-live");
  var year = document.querySelector(".amb .year"), glow = document.querySelector(".amb .glow"), hint = document.querySelector(".jhint");
  if (!sts.length) return;
  /* Phones and small tablets: a normal scrolling page, not one station per screen */
  var small = window.matchMedia("(max-width:899px), (max-height:500px)");
  if (small.addEventListener) small.addEventListener("change", function () { location.reload(); });
  if (small.matches) return;
  doc.classList.add("jmode");

  sts.forEach(function (s) { $$("[data-a]", s).forEach(function (el, k) { el.style.setProperty("--k", k); }); });

  var cur = -1, busy = false;
  function idxFromHash() {
    var h = decodeURIComponent(location.hash.slice(1)); if (!h) return 0;
    for (var i = 0; i < sts.length; i++) if (sts[i].id === h) return i;
    var el = document.getElementById(h);
    return el && el.closest(".st") ? sts.indexOf(el.closest(".st")) : 0;
  }
  function go(i, fromHash) {
    i = Math.max(0, Math.min(sts.length - 1, i));
    if (i === cur) return;
    var dir = cur < 0 || i > cur ? 1 : -1, old = sts[cur];
    doc.style.setProperty("--dir", dir);
    if (old) {
      old.classList.remove("on"); old.classList.add("leaving"); old.setAttribute("inert", ""); old.setAttribute("aria-hidden", "true");
      setTimeout(function () { old.classList.remove("leaving"); }, reduce ? 0 : 450);
    }
    var s = sts[i];
    s.removeAttribute("inert"); s.removeAttribute("aria-hidden"); s.scrollTop = 0;
    setTimeout(function () { s.classList.add("on"); }, old && !reduce ? 160 : 0);
    cur = i;
    dots.forEach(function (d, k) { d.classList.toggle("done", k < i); if (k === i) d.setAttribute("aria-current", "step"); else d.removeAttribute("aria-current"); });
    if (fill) fill.style.setProperty("--p", (i / (sts.length - 1)).toFixed(4));
    if (prevB) prevB.disabled = i === 0;
    if (nextB) nextB.disabled = i === sts.length - 1;
    if (cnt) cnt.textContent = String(i + 1).padStart(2, "0");
    if (year) year.textContent = s.dataset.year || "";
    if (glow) glow.style.setProperty("--gx", (15 + (i / (sts.length - 1)) * 70).toFixed(1) + "%");
    if (live) live.textContent = s.getAttribute("aria-label") || "";
    if (!fromHash && history.replaceState) history.replaceState(null, "", "#" + s.id);
    $$("[data-count]", s).forEach(countUp);
    if (i > 0 && hint) hint.classList.add("gone");
    busy = true; setTimeout(function () { busy = false; }, reduce ? 200 : 750);
  }
  function step(d) { if (!busy) go(cur + d); }

  function countUp(el) {
    if (el.dataset.final) el.textContent = el.dataset.final; else el.dataset.final = el.textContent;
    var target = el.dataset.final, m = target.match(/^([^\d]*)([\d,]*\.?\d+)(.*)$/);
    if (!m || reduce) return;
    var num = parseFloat(m[2].replace(/,/g, "")), dec = (m[2].split(".")[1] || "").length, comma = m[2].indexOf(",") > -1, t0 = null;
    function fmt(v) { var x = v.toFixed(dec); if (comma) { var p = x.split("."); p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ","); x = p.join("."); } return m[1] + x + m[3]; }
    setTimeout(function () {
      requestAnimationFrame(function tick(t) { if (t0 === null) t0 = t; var k = Math.min((t - t0) / 1300, 1); el.textContent = k < 1 ? fmt(num * (1 - Math.pow(1 - k, 4))) : target; if (k < 1) requestAnimationFrame(tick); });
    }, 250);
  }

  dots.forEach(function (d, k) { d.addEventListener("click", function () { go(k); }); });
  if (prevB) prevB.addEventListener("click", function () { step(-1); });
  if (nextB) nextB.addEventListener("click", function () { step(1); });
  $$("[data-go]").forEach(function (a) {
    a.addEventListener("click", function (e) { var t = document.getElementById(a.getAttribute("data-go")); if (t) { e.preventDefault(); go(sts.indexOf(t.closest(".st") || t)); } });
  });
  window.addEventListener("hashchange", function () { go(idxFromHash(), true); });

  var acc = 0, accT = 0;
  window.addEventListener("wheel", function (e) {
    var s = sts[cur], d = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : (rtl ? -e.deltaX : e.deltaX);
    if (s && s.scrollHeight > s.clientHeight + 4) {
      var atTop = s.scrollTop <= 0, atEnd = s.scrollTop + s.clientHeight >= s.scrollHeight - 2;
      if ((d > 0 && !atEnd) || (d < 0 && !atTop)) return;
    }
    e.preventDefault();
    var now = Date.now(); if (now - accT > 220) acc = 0; accT = now; acc += d;
    if (Math.abs(acc) > 40) { step(acc > 0 ? 1 : -1); acc = 0; }
  }, { passive: false });

  var sx = 0, sy = 0, sTop = 0;
  window.addEventListener("touchstart", function (e) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; sTop = sts[cur] ? sts[cur].scrollTop : 0; }, { passive: true });
  window.addEventListener("touchend", function (e) {
    var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy, s = sts[cur];
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.3) { step((dx < 0) !== rtl ? 1 : -1); return; }
    if (Math.abs(dy) > 70 && s) {
      var scrollable = s.scrollHeight > s.clientHeight + 4;
      var atEnd = s.scrollTop + s.clientHeight >= s.scrollHeight - 2, atTop = s.scrollTop <= 0;
      if (dy < 0 && (!scrollable || (atEnd && sTop === s.scrollTop))) step(1);
      if (dy > 0 && (!scrollable || (atTop && sTop === 0))) step(-1);
    }
  }, { passive: true });

  document.addEventListener("keydown", function (e) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    var tag = (e.target.tagName || "").toLowerCase(); if (tag === "input" || tag === "textarea" || tag === "button" && e.key === " ") return;
    var fwd = rtl ? "ArrowLeft" : "ArrowRight", back = rtl ? "ArrowRight" : "ArrowLeft";
    if (e.key === fwd || e.key === "PageDown") { e.preventDefault(); step(1); }
    else if (e.key === back || e.key === "PageUp") { e.preventDefault(); step(-1); }
    else if (e.key === "Home") { e.preventDefault(); go(0); }
    else if (e.key === "End") { e.preventDefault(); go(sts.length - 1); }
  });

  try {
    $$("a.lang").forEach(function (a) { a.addEventListener("click", function () { localStorage.setItem("yb-lang", a.getAttribute("hreflang")); a.href = a.getAttribute("href").split("#")[0] + "#" + sts[cur].id; }); });
    var pref = localStorage.getItem("yb-lang");
    if (pref && pref !== doc.lang) $$("a.lang").forEach(function (a) { a.classList.add("is-suggested"); });
  } catch (e) {}

  sts.forEach(function (s) { s.setAttribute("inert", ""); s.setAttribute("aria-hidden", "true"); });
  go(idxFromHash(), true);
})();
