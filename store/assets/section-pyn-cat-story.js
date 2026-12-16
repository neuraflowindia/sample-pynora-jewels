/* Section · a collection's entry and its story (chunk 24b S1, H1, S2). See section-pyn-cat-story.css for the design.
   - The arrival plays once per visit (session storage); the inline script set html.cs-play before the first paint.
   - Labels: placed on her pieces wherever the picture's crop puts them (the picture fills the screen, so the crop
     changes with the window); a label that would sit on the words turns to the other side.
   - H1 (laptops at least 1024 x 700, not under reduced motion): the picture's box follows the scroll from the full
     stage to the arch on the left (over the first 75 % of a stage of scrolling), both ways; a jump lands at once.
   - S2: once the picture has settled, the arch turns to chapter I's own picture, and as each chapter crosses the middle
     of the screen the arch's picture changes (600 ms crossfade; queued at 250 ms a step, so a fast flick still shows
     every chapter's picture on the way). The story's words fade in only as the picture settles (--sp).
   - "Add all four" / "Add both" (any [data-add-set] on the page): the pieces not yet in the bag go in, then the bag opens.
   - Living state (.is-live: drift, glints, the cue's nudge) only while the stage is in view and the tab is shown. */
(function () {
  "use strict";
  var sec = document.querySelector(".pyn-cstory");
  if (!sec) return;
  var root = document.documentElement;
  var reduceQ = window.matchMedia("(prefers-reduced-motion: reduce)");
  var $ = function (s) { return sec.querySelector(s); };
  var all = function (s) { return Array.prototype.slice.call(sec.querySelectorAll(s)); };
  var stage = $("[data-stage]"), media = $("[data-media]"), entry = $("[data-entry]"), words = $(".pyn-cstory__words");
  var set = $("[data-set]"), labelBox = $("[data-labels]"), labels = all("[data-label]"), veil = $(".pyn-cstory__veil");
  var cue = $("[data-cue]"), arch = $("[data-arch]"), archPath = arch && arch.querySelector("path");
  var caps = $("[data-caps]"), capEls = caps ? Array.prototype.slice.call(caps.children) : [];
  var chapters = all(".pyn-cch"), chapImgs = all(".pyn-cstory__chap");
  var endActs = chapters.length ? chapters[chapters.length - 1].querySelector(".pyn-cch__acts") : null, lastLp = 0;
  var ms = media.style;
  var fx0 = parseFloat(ms.getPropertyValue("--fx")) || 50, fy0 = parseFloat(ms.getPropertyValue("--fy")) || 40;
  var ax = parseFloat(media.getAttribute("data-ax")) || fx0, az = parseFloat(media.getAttribute("data-az")) || 1;
  var handle = (sec.querySelector("script") || {}).textContent || "";
  handle = (handle.match(/pyn-entry-[\w-]+/) || ["pyn-entry"])[0];

  /* ---------- the arrival: once per visit ---------- */
  /* the drawing and the colour wait until both pictures are in (or 1.2 s at most), so no half-loaded edge ever shows;
     the words never wait */
  if (root.classList.contains("cs-play")) {
    try { sessionStorage.setItem(handle, "1"); } catch (e) {}
    var went = false, pics = all(".pyn-cstory__line, img.pyn-cstory__photo");
    var go = function () {
      if (went) return; went = true; root.classList.add("cs-go");
      setTimeout(function () { root.classList.remove("cs-play"); root.classList.remove("cs-go"); }, 3400);
    };
    var check = function () { if (pics.every(function (im) { return im.complete && im.naturalWidth; })) go(); };
    pics.forEach(function (im) { im.addEventListener("load", check); im.addEventListener("error", go); });
    check();
    setTimeout(go, 1200);
  }

  /* ---------- labels on her pieces ---------- */
  var NAT = 1.5; /* the photograph's shape (1536 x 1024) */
  function mapPoint(x, y, w, h) {
    /* where (x %, y %) of the photograph lands in a w x h box under object-fit: cover at (fx0 %, fy0 %) */
    var sw, sh;
    if (w / h > NAT) { sw = w; sh = w / NAT; } else { sh = h; sw = h * NAT; }
    return { x: (w - sw) * fx0 / 100 + sw * x / 100, y: (h - sh) * fy0 / 100 + sh * y / 100 };
  }
  function placeLabels() {
    if (window.innerWidth < 900 || !labels.length) return;
    var w = stage.clientWidth, h = stage.clientHeight;
    var wordsRight = words.offsetLeft + words.offsetWidth;
    labels.forEach(function (li) {
      var p = mapPoint(parseFloat(li.getAttribute("data-x")), parseFloat(li.getAttribute("data-y")), w, h);
      li.style.left = p.x + "px"; li.style.top = p.y + "px";
      var want = li.getAttribute("data-side-0") || li.getAttribute("data-side");
      li.setAttribute("data-side-0", want);
      var side = want, card = li.querySelector(".pyn-clabel__card"), cw = card.offsetWidth;
      if (want === "l" && p.x - 44 - cw < wordsRight + 24) side = "r";
      if (side === "r" && p.x + 44 + cw > w - 24) side = "l";
      li.setAttribute("data-side", side);
      li.style.visibility = (p.y > h - 40 || p.y < 24 || p.x < wordsRight) ? "hidden" : "";
    });
  }

  /* ---------- H1: the picture settles into the arch ---------- */
  var morph = false, stageH = 0, stageW = 0, end = null, last = -1;
  function canMorph() { return window.innerWidth >= 1024 && window.innerHeight >= 700 && !reduceQ.matches; }
  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function ease(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function measure() {
    morph = canMorph();
    var archW = Math.max(380, Math.min(520, window.innerWidth * 0.29));
    sec.style.setProperty("--arch-w", archW + "px");
    sec.classList.toggle("is-morph", morph);
    stageH = stage.clientHeight; stageW = stage.clientWidth;
    end = { l: words.offsetLeft, t: 48, w: archW, h: Math.min(640, stageH - 48 - 96) };
    if (arch && archPath) {
      var g = 11, W = end.w + g * 2, H = end.h + g * 2, rx = W / 2, ry = Math.min(W * 0.42, H * 0.45), rb = 16 + g;
      arch.setAttribute("viewBox", "0 0 " + W + " " + H);
      arch.style.left = (end.l - g) + "px"; arch.style.top = (end.t - g) + "px";
      arch.style.width = W + "px"; arch.style.height = H + "px";
      archPath.setAttribute("d", "M0 " + ry + "A" + rx + " " + ry + " 0 0 1 " + W + " " + ry + "V" + (H - rb) +
        "Q" + W + " " + H + " " + (W - rb) + " " + H + "H" + rb + "Q0 " + H + " 0 " + (H - rb) + "Z");
    }
    if (caps) { caps.style.left = end.l + "px"; caps.style.top = (end.t + end.h + 30) + "px"; caps.style.width = end.w + "px"; }
    last = -1;
    if (!morph) reset();
    placeLabels();
    frame();
  }
  function setFade(f) {
    var o = String(1 - f);
    entry.style.opacity = o; entry.style.translate = "0 " + (-24 * f) + "px";
    entry.style.visibility = f >= 1 ? "hidden" : "";
    var pe = f > 0.5 ? "none" : "";
    entry.style.pointerEvents = pe; words.style.pointerEvents = pe;
    if (set) set.style.pointerEvents = pe;
    if (labelBox) { labelBox.style.opacity = o; labelBox.style.visibility = f >= 1 ? "hidden" : ""; }
    if (veil) veil.style.opacity = o;
  }
  function reset() {
    ["left", "top", "width", "height", "borderRadius"].forEach(function (k) { ms[k] = ""; });
    ms.setProperty("--fx", fx0 + "%"); ms.setProperty("--z", "1");
    setFade(0);
    entry.style.translate = ""; entry.style.opacity = ""; entry.style.pointerEvents = ""; words.style.pointerEvents = "";
    if (set) set.style.pointerEvents = "";
    if (labelBox) labelBox.style.opacity = "";
    if (veil) veil.style.opacity = "";
    if (cue) cue.style.opacity = "";
    if (arch) arch.style.opacity = "";
    if (caps) caps.style.opacity = "";
    sec.classList.remove("is-past"); sec.classList.remove("is-settled");
    sec.style.removeProperty("--sp"); sec.style.removeProperty("--lp");
    show(-1, true);
  }
  function frame() {
    if (!morph) return;
    var p = clamp(window.scrollY / (0.75 * stageH));
    if (Math.abs(p - last) > 0.0005) {
      last = p;
      var e = ease(p);
      var w = stageW + (end.w - stageW) * e, h = stageH + (end.h - stageH) * e;
      var rx = (end.w / 2) * e, ry = Math.min(end.w * 0.42, end.h * 0.45) * e, rb = 16 * e;
      ms.left = (end.l * e) + "px"; ms.top = (end.t * e) + "px"; ms.width = w + "px"; ms.height = h + "px";
      ms.borderRadius = rx + "px " + rx + "px " + rb + "px " + rb + "px / " + ry + "px " + ry + "px " + rb + "px " + rb + "px";
      ms.setProperty("--fx", (fx0 + (ax - fx0) * e) + "%");
      ms.setProperty("--z", (1 + (az - 1) * e).toFixed(4));
      setFade(clamp(p / 0.35));
      if (cue) cue.style.opacity = String(1 - clamp(p / 0.08));
      var q = clamp((p - 0.8) / 0.2);
      if (arch) { arch.style.opacity = q > 0 ? "1" : "0"; archPath.style.strokeDashoffset = String(100 * (1 - q)); }
      if (caps) caps.style.opacity = String(clamp((p - 0.9) / 0.1));
      sec.classList.toggle("is-past", p > 0.35);
      /* the story's words come in only as the picture settles into the arch, so the picture never passes over them */
      var sp = clamp((p - 0.6) / 0.32);
      sec.style.setProperty("--sp", sp.toFixed(3));
      sec.classList.toggle("is-settled", sp > 0.5);
    }
    /* leaving: once chapter III's buttons rise past the middle of the screen the arch comes apart (--lp 0 → 1 over a
       third of a screen): its gold line draws back first, then the picture lifts, narrows and fades (CSS) */
    if (endActs && p >= 1) {
      var vh = window.innerHeight, ab = endActs.getBoundingClientRect().bottom;
      var lp = clamp((vh * 0.55 - ab) / (vh * 0.34));
      if (Math.abs(lp - lastLp) > 0.001) {
        lastLp = lp; sec.style.setProperty("--lp", lp.toFixed(3));
        if (archPath) archPath.style.strokeDashoffset = String(100 * clamp(lp * 2.2));
      }
    } else if (lastLp !== 0) { lastLp = 0; sec.style.setProperty("--lp", "0"); }
    /* which chapter is at the middle of the screen */
    if (p >= 0.98) {
      var mid = window.innerHeight / 2, at = 0;
      chapters.forEach(function (c, i) { if (c.getBoundingClientRect().top <= mid) at = i; });
      show(at);
    } else show(-1);
  }
  var ticking = false;
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(function () { ticking = false; frame(); }); } }

  /* ---------- S2: the arch's picture per chapter ---------- */
  /* -1: the bride herself (while the picture moves); 0, 1, 2: each chapter's own picture once it has settled */
  var cur = -1, target = -1, timer = 0;
  function paint(i) {
    chapImgs.forEach(function (img) { img.classList.toggle("is-on", parseInt(img.getAttribute("data-chap"), 10) <= i); });
    capEls.forEach(function (c, k) { c.classList.toggle("is-on", k === Math.max(i, 0)); });
  }
  function show(i, now) {
    if (now) { if (cur === i && target === i && !timer) return; clearTimeout(timer); timer = 0; cur = target = i; paint(i); return; }
    target = i;
    if (!timer && cur !== target) step();
  }
  function step() {
    timer = 0;
    if (cur === target) return;
    cur += target > cur ? 1 : -1;
    var dur = reduceQ.matches ? 0 : (cur !== target ? 250 : 600);
    chapImgs.forEach(function (img) { img.style.transitionDuration = dur + "ms"; });
    paint(cur);
    timer = setTimeout(step, dur);
  }

  /* chapter arrivals: their words rise, their small drawings draw themselves */
  var M = window.PynMotion;
  chapters.forEach(function (c) {
    if (M && M.onArrive) M.onArrive(c, function (o) { c.classList.add(o && o.instant ? "is-done" : "is-in"); });
    else c.classList.add("is-done");
  });

  /* ---------- living state ---------- */
  var inView = true;
  var video = $("[data-video]"), videoReady = !root.classList.contains("cs-play");
  function playVideo() {
    /* the film slot (when a collection has a film): plays once the colour is in, only in view, never under reduced motion */
    if (!video || !videoReady) return;
    if (inView && !document.hidden && !reduceQ.matches) { var pr = video.play(); if (pr && pr.catch) pr.catch(function () {}); }
    else video.pause();
  }
  function live() { sec.classList.toggle("is-live", inView && !document.hidden && !reduceQ.matches); playVideo(); }
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (es) { inView = es[es.length - 1].isIntersecting; live(); }, { threshold: 0 }).observe(media);
  }
  document.addEventListener("visibilitychange", live);
  if (video && !videoReady) setTimeout(function () { videoReady = true; playVideo(); }, 2200);
  live();

  /* ---------- sets: "Add all four", "Add both" ---------- */
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-add-set]");
    if (!b || !window.PynStore) return;
    e.preventDefault();
    var S = window.PynStore, inBag = (S.bag() || []).map(function (l) { return l.id; });
    var jobs = b.getAttribute("data-add-set").split(",").filter(function (id) { return inBag.indexOf(id) === -1; })
      .map(function (id) { return S.add(id); });
    Promise.all(jobs).then(function () { if (window.PynSheets) window.PynSheets.open("bag", b); });
  });

  /* ---------- Ask Divi: on phones kept away while the entry is on screen (its words and "What she wears" sit low on
     the screen there) and round from the start; below 1600 px wide it tucks away while the visitor scrolls down
     (fit review 2: it covered words and card names while reading) and comes back as soon as she scrolls up, or near
     the top or the foot of the page. At 1920 the grid ends well clear of it, so it stays as on the other pages. ---------- */
  var adBtn = document.querySelector("[data-askdivi]");
  if (window.innerWidth < 900) {
    stage.setAttribute("data-hide-askdivi", "");
    if (adBtn) adBtn.classList.add("is-folded");
  }
  if (adBtn) {
    var lastY = window.scrollY, acc = 0;
    window.addEventListener("scroll", function () {
      var y = window.scrollY, d = y - lastY; lastY = y;
      if (window.innerWidth >= 1600) { adBtn.classList.remove("is-tucked"); return; }
      if ((d > 0) !== (acc > 0)) acc = 0;
      acc += d;
      var nearEnd = y + window.innerHeight > document.documentElement.scrollHeight - 240;
      if (y < 40 || nearEnd || acc < -24) adBtn.classList.remove("is-tucked");
      else if (acc > 24) adBtn.classList.add("is-tucked");
    }, { passive: true });
  }

  /* ---------- start ---------- */
  measure();
  window.addEventListener("scroll", onScroll, { passive: true });
  var rt = 0;
  window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(measure, 120); });
  if (reduceQ.addEventListener) reduceQ.addEventListener("change", measure);
  window.addEventListener("load", placeLabels);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(placeLabels);
})();
