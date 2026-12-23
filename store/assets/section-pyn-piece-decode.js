/* Pynora store · the product page, P2 "Decode, front and back" (chunk 25 §9 P2, §21), the landing of T3 and H2.
   - Choosing: every pin and every list line is a button; pointing at one (a fine pointer) or pressing it chooses it: the
     pin fills gold, its line's note opens and the guided lens (1.6×, from the sharpest copy of that side's picture,
     data-zoom) moves beside the pin, showing that spot close up. Up / Down move along the list.
   - Arrival: once P2's top passes 80 % of the view (PynMotion.onArrive), .is-arriving plays the CSS timeline; the first
     point is chosen at 900 ms; then the points step on their own every 2.5 s, once round (back to the first), only while
     P2 is in view and the tab is visible, until the visitor touches anything. Under reduced motion or after a fast flick
     everything shows settled and nothing steps.
   - The turn: the picture squashes across its width to nothing (260 ms), swaps side and opens again (260 ms); the old
     pins leave and the new ones arrive 80 ms apart; the list changes. Reduced motion: a 200 ms crossfade.
   - T3's hand-off (laptops at least 1024 × 700, not under reduced motion, P1's [data-stage-run] longer than its stage):
     the front picture carries data-t3-target. While the page is within T3's run and #decode lacks .is-t3-landed, the
     mount's own picture, pins, lens and button are hidden (.is-t3-wait); P2's arrival waits for the landing (or the end
     of the run), then plays with the mount's gold line tracing round the landed picture.
   - H2 "It comes apart" (same laptops, front showing, #looks with [data-part] elements): the four cut-outs (data-h2)
     move in one fixed layer from their places on the mount's picture to P3's tray, tied to the scroll: from the picture's
     centre at 45 % of the view to the tray's centre at 70 %, down and then across, lifting with a soft shadow, the
     picture dimming to 40 %. While 0 < progress < 1, #looks has .is-h2 (its own part pictures wait hidden); at 1 the layer
     hides and "pyn:h2done" is dispatched on #looks. window.PynH2 = { active(), done(), progress() }. The parts head for
     the gap between P3's columns, go down it and enter the tray from the side at its own height, so they never cross
     P3's words; when scrolling stops inside the run, the page glides on to its end (or back to its start).
   - The leader (laptops): a thin gold line from the chosen line's number to its pin, redrawn as the choice changes.
   - Every note keeps its room on laptops (the ones not chosen rest dim), so the lines never move as the points step. */
(function () {
  "use strict";
  var sec = document.getElementById("decode");
  if (!sec || !sec.classList.contains("pyn-ppd")) return;
  var M = window.PynMotion || {}, doc = document, root = doc.documentElement;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = window.matchMedia("(hover: hover) and (pointer: fine)");
  var big = window.matchMedia("(min-width: 1024px) and (min-height: 700px)");
  var ZOOM = 1.6, STEP = 2500, TURN = 260, EASE = "cubic-bezier(.65, 0, .35, 1)";
  function $(s, c) { return (c || sec).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || sec).querySelectorAll(s)); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  var pic = $("[data-pic]"), box = $("[data-turnbox]"), over = $("[data-pins]"), lens = $("[data-lens]"), lensImg = $("[data-lens-img]");
  var turnBtn = $("[data-turn]"), turnLabel = $("[data-turn-label]"), caption = $("[data-face-caption]");
  var imgs = { front: $(".pyn-ppd__img--front"), back: $(".pyn-ppd__img--back") };
  var alts = { front: imgs.front ? imgs.front.alt : "", back: imgs.back ? imgs.back.alt : "" };
  if (!pic || !box || !over || !imgs.front) return;

  /* ---------- The points, by number ---------- */
  var pts = {}, faces = { front: [], back: [] };
  $$(".pyn-ppd__pin").forEach(function (b) {
    var i = +b.getAttribute("data-i"), f = b.getAttribute("data-face");
    pts[i] = { i: i, face: f, pin: b, li: null, btn: null };
    faces[f].push(i);
  });
  $$(".pyn-ppd__pt").forEach(function (li) {
    var i = +li.getAttribute("data-i"); if (!pts[i]) return;
    pts[i].li = li; pts[i].btn = li.querySelector(".pyn-ppd__ptb");
  });
  faces.front.sort(function (a, b) { return a - b; }); faces.back.sort(function (a, b) { return a - b; });
  var face = "front", cur = -1, ready = false, turning = false, touched = false, arrived = false;

  faces.front.forEach(function (i) { pts[i].pin.classList.add("is-shown"); });

  /* ---------- The lens, beside the chosen pin ---------- */
  function lensSrc() { var im = imgs[face]; return im ? im.getAttribute("data-zoom") || im.currentSrc || im.src : ""; }
  function loadLens() { var s = lensSrc(); if (lensImg && s && lensImg.getAttribute("src") !== s) lensImg.setAttribute("src", s); }
  function place() {
    if (!lens || cur < 0 || !pts[cur]) return;
    var W = over.offsetWidth, H = over.offsetHeight; if (!W) return;
    var pin = pts[cur].pin, px = parseFloat(pin.style.left) / 100 * W, py = parseFloat(pin.style.top) / 100 * H;
    var R = lens.offsetWidth / 2, gap = 20, edge = 6, foot = turnBtn ? 70 : edge;
    // beside the pin: try eight places round it (the side towards the middle first) and keep the one that stays clear of
    // the chosen pin and covers the fewest of the other pins on this side
    var others = faces[face].filter(function (k) { return k !== cur; }).map(function (k) {
      var b = pts[k].pin; return [parseFloat(b.style.left) / 100 * W, parseFloat(b.style.top) / 100 * H];
    });
    var toMid = px < W / 2 ? 0 : 180, best = null;
    [0, 180, 90, 270, 45, 315, 135, 225].forEach(function (a, n) {
      var t = (toMid + a) * Math.PI / 180, d = R + gap;
      var x = clamp(px + Math.cos(t) * d, R + edge, W - R - edge), y = clamp(py + Math.sin(t) * d, R + edge, H - R - foot);
      var clear = Math.sqrt((x - px) * (x - px) + (y - py) * (y - py)) - R - 16;
      var covered = others.filter(function (o) { return Math.sqrt((x - o[0]) * (x - o[0]) + (y - o[1]) * (y - o[1])) < R + 16; }).length;
      var score = (clear < 0 ? 100 - clear : 0) + covered * 10 + n;
      if (!best || score < best.s) best = { x: x, y: y, s: score };
    });
    var cx = best.x, cy = best.y;
    // a number whose middle lies under the glass steps aside, so the glass shows the stone (its line beside the picture stays)
    Object.keys(pts).forEach(function (k) {
      var b = pts[k].pin, dx = parseFloat(b.style.left) / 100 * W - cx, dy = parseFloat(b.style.top) / 100 * H - cy;
      b.classList.toggle("is-under", +k !== cur && pts[k].face === face && Math.sqrt(dx * dx + dy * dy) < R + 8);
    });
    lens.style.setProperty("--lx", (cx - R).toFixed(1) + "px"); lens.style.setProperty("--ly", (cy - R).toFixed(1) + "px");
    lens.style.setProperty("--liw", (W * ZOOM).toFixed(1) + "px");
    // the spot shown: the pin's, kept far enough inside the picture that the lens never shows past its edge
    var vx = clamp(px, R / ZOOM, W - R / ZOOM), vy = clamp(py, R / ZOOM, H - R / ZOOM);
    lens.style.setProperty("--lix", (R - vx * ZOOM).toFixed(1) + "px"); lens.style.setProperty("--liy", (R - vy * ZOOM).toFixed(1) + "px");
    loadLens();
  }

  /* ---------- The leader: a thin gold line from the chosen line's number to its pin (laptops) ---------- */
  var NS = "http://www.w3.org/2000/svg", stageEl = $("[data-stage]"), leader = null, laptopMq = window.matchMedia("(min-width: 900px)");
  if (stageEl && doc.createElementNS) {
    leader = doc.createElementNS(NS, "svg"); leader.setAttribute("class", "pyn-ppd__leader"); leader.setAttribute("aria-hidden", "true");
    leader.innerHTML = '<path pathLength="100" d=""/><circle r="2.6" cx="0" cy="0"/>';
    stageEl.appendChild(leader);
  }
  function lead(animate) {
    if (!leader) return;
    var path = leader.firstChild, dot = leader.lastChild, p = pts[cur];
    if (!laptopMq.matches || !p || !p.li || !p.btn) { path.setAttribute("d", ""); dot.setAttribute("r", "0"); return; }
    var st = stageEl.getBoundingClientRect(), o = over.getBoundingClientRect(), n = (p.btn.querySelector(".pyn-ppd__n") || p.btn).getBoundingClientRect();
    if (!st.width || !o.width || !n.width) return;
    var left = p.li.closest(".pyn-ppd__col--l") !== null;
    var px = o.left - st.left + parseFloat(p.pin.style.left) / 100 * o.width, py = o.top - st.top + parseFloat(p.pin.style.top) / 100 * o.height;
    var sx = left ? n.right - st.left + 8 : n.left - st.left - 8, sy = n.top - st.top + n.height / 2;
    var m = pic.getBoundingClientRect(), kx = left ? m.left - st.left + 18 : m.right - st.left - 18;
    // to the pin's edge, not its middle (the pin is 32 px across)
    var dx = px - kx, dy = py - sy, len = Math.sqrt(dx * dx + dy * dy) || 1, ex = px - dx / len * 18, ey = py - dy / len * 18;
    leader.setAttribute("viewBox", "0 0 " + st.width.toFixed(1) + " " + st.height.toFixed(1));
    path.setAttribute("d", "M" + sx.toFixed(1) + " " + sy.toFixed(1) + "H" + kx.toFixed(1) + "L" + ex.toFixed(1) + " " + ey.toFixed(1));
    dot.setAttribute("cx", ex.toFixed(1)); dot.setAttribute("cy", ey.toFixed(1)); dot.setAttribute("r", "2.6");
    if (animate && !reduce) { leader.classList.remove("is-draw"); void leader.getBoundingClientRect(); leader.classList.add("is-draw"); }
  }
  var leadRaf = 0;
  function leadLater() { cancelAnimationFrame(leadRaf); leadRaf = requestAnimationFrame(function () { lead(false); }); }

  function pick(i) {
    if (!pts[i]) return;
    var was = cur;
    cur = i;
    Object.keys(pts).forEach(function (k) {
      var p = pts[k], on = +k === i;
      p.pin.setAttribute("aria-pressed", on ? "true" : "false");
      if (p.li) p.li.classList.toggle("is-on", on);
      if (p.btn) p.btn.setAttribute("aria-expanded", on ? "true" : "false");
    });
    place();
    lead(was !== i);
  }

  /* ---------- Touching anything stops the steps ---------- */
  var stepTimer = 0, stepRan = 0, stepped = 0, inView = false;
  function touch() { touched = true; if (stepTimer) { clearInterval(stepTimer); stepTimer = 0; } }
  function startSteps() {
    if (reduce || touched || stepTimer) return;
    stepTimer = setInterval(function () {
      if (!inView || doc.hidden || turning || touched) return;
      stepRan += 250;
      if (stepRan < STEP) return;
      stepRan = 0;
      var list = faces[face], k = list.indexOf(cur), next = list[(k + 1) % list.length];
      pick(next); stepped++;
      if (stepped >= list.length) { clearInterval(stepTimer); stepTimer = 0; }
    }, 250);
  }
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var vh = window.innerHeight, r = e.boundingClientRect, vis = Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, 0));
        inView = e.isIntersecting && (e.intersectionRatio >= .5 || vis >= vh * .6);
      });
    }, { threshold: [0, .25, .5, .75, 1] }).observe(sec);
  } else inView = true;
  sec.addEventListener("pointerdown", touch);
  sec.addEventListener("keydown", function (e) { if (e.key !== "Tab" && e.key !== "Shift") touch(); });

  Object.keys(pts).forEach(function (k) {
    var p = pts[k], i = +k;
    p.pin.addEventListener("click", function () { touch(); pick(i); });
    p.pin.addEventListener("pointerenter", function (e) { if (ready && e.pointerType === "mouse" && fine.matches && cur !== i) { touch(); pick(i); } });
    if (!p.btn) return;
    p.btn.addEventListener("click", function () { touch(); pick(i); });
    p.btn.addEventListener("pointerenter", function (e) { if (ready && e.pointerType === "mouse" && fine.matches && cur !== i) { touch(); pick(i); } });
    p.btn.addEventListener("keydown", function (e) {
      var list = faces[face], k2 = list.indexOf(i), to = e.key === "ArrowDown" ? k2 + 1 : e.key === "ArrowUp" ? k2 - 1 : null;
      if (to === null || to < 0 || to >= list.length) return;
      e.preventDefault(); var n = pts[list[to]]; if (n.btn) n.btn.focus(); pick(n.i);
    });
  });

  /* ---------- The turn ---------- */
  function setFace(f) {
    face = f;
    sec.classList.toggle("is-back", f === "back");
    if (turnBtn) {
      turnBtn.setAttribute("aria-pressed", f === "back" ? "true" : "false");
      if (turnLabel) turnLabel.textContent = turnBtn.getAttribute(f === "back" ? "data-back-label" : "data-front-label");
    }
    if (caption) caption.textContent = alts[f];
    loadLens();
    h2Refresh();
  }
  function showPins(f, on, cls) { faces[f].forEach(function (i) { var b = pts[i].pin; b.classList.toggle("is-shown", on); b.classList.remove("is-in", "is-out"); if (cls) b.classList.add(cls); }); }
  function turn() {
    if (turning || !imgs.back) return;
    touch();
    var from = face, to = face === "front" ? "back" : "front";
    if (reduce || !box.animate) {
      setFace(to); showPins(from, false); showPins(to, true);
      if (imgs[to].animate) { imgs[to].animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200 }); imgs[from].animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200 }); }
      pick(faces[to][0]);
      return;
    }
    turning = true;
    sec.classList.add("is-turning"); sec.classList.remove("has-lens");
    faces[from].forEach(function (i) { pts[i].pin.classList.add("is-out"); });
    var a = box.animate([{ transform: "scaleX(1)" }, { transform: "scaleX(0)" }], { duration: TURN, easing: EASE, fill: "forwards" });
    a.onfinish = function () {
      setFace(to);
      sec.classList.remove("is-swap"); void sec.offsetWidth; sec.classList.add("is-swap");
      showPins(to, true, "is-in");
      var b = box.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { duration: TURN, easing: EASE, fill: "forwards" });
      b.onfinish = function () {
        a.cancel(); b.cancel();
        turning = false; sec.classList.remove("is-turning");
        pick(faces[to][0]); sec.classList.add("has-lens");
      };
      setTimeout(function () { showPins(from, false); }, Math.max(0, (faces[from].length - 1) * 80 + 160 - TURN));
      setTimeout(function () { sec.classList.remove("is-swap"); faces[to].forEach(function (i) { pts[i].pin.classList.remove("is-in"); }); }, 1100);
    };
  }
  if (turnBtn) turnBtn.addEventListener("click", turn);

  /* ---------- T3's hand-off ---------- */
  var run = doc.querySelector("[data-stage-run]"), stage = run && run.querySelector("[data-stage]");
  function t3On() { return !reduce && big.matches && !!run && !!stage && run.offsetHeight > stage.offsetHeight + 40; }
  function landed() { return sec.classList.contains("is-t3-landed"); }
  function inRun() { return t3On() && run.getBoundingClientRect().bottom > window.innerHeight + 1; }
  function waiting() { return inRun() && !landed(); }

  /* ---------- Arrival ---------- */
  var wanted = false;
  function arrive(instant) {
    if (arrived) return;
    arrived = true;
    loadLens();
    if (instant || reduce) {
      sec.classList.add("is-arrived"); ready = true;
      if (cur < 0) pick(faces[face][0]);
      sec.classList.add("has-lens"); startSteps();
      return;
    }
    if (t3On() && landed()) sec.classList.add("via-t3");
    sec.classList.add("is-arriving");
    setTimeout(function () { ready = true; if (cur < 0) pick(faces[face][0]); sec.classList.add("has-lens"); startSteps(); }, 900);
    setTimeout(function () { sec.classList.remove("is-arriving"); sec.classList.add("is-arrived"); }, 1700);
  }
  function check() {
    sec.classList.toggle("is-t3-wait", waiting());
    if (wanted && !arrived && !waiting()) arrive((M.fast && M.fast()) || sec.getBoundingClientRect().bottom < 0);
  }
  if (reduce) arrive(true);
  else if (M.onArrive) M.onArrive(sec, function (o) { wanted = true; if (o && o.instant && !waiting()) arrive(true); else check(); });
  else arrive(true);
  if ("MutationObserver" in window) new MutationObserver(check).observe(sec, { attributes: true, attributeFilter: ["class"] });
  window.addEventListener("scroll", check, { passive: true });
  check();

  /* ---------- The velvet's slow light: only while P2 is the one living ground ---------- */
  if (window.PynAmbient && window.PynAmbient.register) window.PynAmbient.register(sec, { start: function () {}, stop: function () {} });

  /* ---------- H2 · it comes apart ---------- */
  var parts = []; try { parts = JSON.parse(sec.getAttribute("data-h2") || "[]"); } catch (e) { parts = []; }
  var looks = doc.getElementById("looks"), layer = null, els = [], shown = -1, want = 0, raf = 0, isDone = false, baseW = 0;
  function h2Can() { return !reduce && big.matches && parts.length > 0 && !!looks && !!looks.querySelector("[data-part]"); }
  function h2Active() { return h2Can() && face === "front"; }
  function done() {
    if (!looks) return;
    isDone = true;
    try { looks.dispatchEvent(new CustomEvent("pyn:h2done", { bubbles: true })); } catch (e) { /* very old browsers */ }
  }
  window.PynH2 = { active: h2Active, done: function () { return isDone; }, progress: function () { return shown < 0 ? 0 : shown; } };
  function build() {
    if (layer) return;
    layer = doc.createElement("div"); layer.className = "pyn-ppd-h2"; layer.setAttribute("aria-hidden", "true"); layer.hidden = true;
    parts.forEach(function (pt) {
      var el = doc.createElement("div"); el.className = "pyn-ppd-h2__part";
      el.innerHTML = '<img class="pyn-ppd-h2__sh" alt="" decoding="async"><img alt="" decoding="async">';
      el.querySelectorAll("img").forEach(function (im) { im.src = pt.src; });
      layer.appendChild(el); els.push({ el: el, sh: el.firstChild, pt: pt, target: looks.querySelector('[data-part="' + pt.name + '"]') });
    });
    doc.body.appendChild(layer);
  }
  function target() {
    var r = imgs.front.getBoundingClientRect(), tray = looks.querySelector("[data-tray]") || looks.querySelector("[data-part]").parentNode;
    var t = tray.getBoundingClientRect(), vh = window.innerHeight;
    // in the view's terms: 0 when the picture's centre is at 45 % of the view, 1 when the tray's centre is at 70 %
    var a = r.top + r.height / 2 - vh * .45, b = t.top + t.height / 2 - vh * .70;
    var span = b - a; // the scroll between the start and the end
    if (span <= 1) return b <= 0 ? 1 : 0;
    return clamp(-a / span, 0, 1);
  }
  function ease(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function rest() {
    if (layer) layer.hidden = true;
    if (looks) looks.classList.remove("is-h2");
    imgs.front.style.opacity = "";
    sec.classList.remove("is-h2-on"); sec.style.removeProperty("--h2-ui");
  }
  function draw(p) {
    if (p <= 0 || p >= 1) { rest(); return; }
    build();
    layer.hidden = false; looks.classList.add("is-h2"); sec.classList.add("is-h2-on");
    var r = imgs.front.getBoundingClientRect();
    imgs.front.style.opacity = String(1 - .6 * ease(clamp(p / .3, 0, 1)));
    sec.style.setProperty("--h2-ui", String(1 - clamp(p / .15, 0, 1)));
    if (Math.abs(r.width - baseW) > .5) baseW = r.width;
    // the gap between P3's words and its arch
    var sideEl = looks.querySelector(".pyn-ppl__side"), archEl = looks.querySelector("[data-look-arch]"), gx = window.innerWidth / 2;
    if (sideEl && archEl) { var sr = sideEl.getBoundingClientRect(), ar = archEl.getBoundingClientRect(); if (ar.left > sr.right) gx = (sr.right + ar.left) / 2; }
    els.forEach(function (o, k) {
      var pt = o.pt;
      var s = { x: r.left + pt.x / 100 * r.width, y: r.top + pt.y / 100 * r.height, w: pt.w / 100 * r.width, h: pt.h / 100 * r.height };
      var w0 = pt.w / 100 * baseW, h0 = pt.h / 100 * baseW * 1.25;
      if (o.w0 !== w0) { o.w0 = w0; o.el.style.width = w0 + "px"; o.el.style.height = h0 + "px"; }
      var e = s;
      if (o.target) {
        var ti = o.target.querySelector("img") || o.target, tr = ti.getBoundingClientRect(), asp = s.w / s.h;
        if (tr.width > 0 && tr.height > 0) {
          var w = tr.width, h = w / asp; if (h > tr.height) { h = tr.height; w = h * asp; }
          e = { x: tr.left + (tr.width - w) / 2, y: tr.top + (tr.height - h) / 2, w: w, h: h };
        }
      }
      // ease-out: the part leaves its place at once (the picture scrolls away under it) and settles gently in the tray
      var t = clamp((p - k * .06) / .82, 0, 1), q = 1 - (1 - t) * (1 - t), u = 1 - q;
      var sx = s.x + s.w / 2, sy = s.y + s.h / 2, ex = e.x + e.w / 2, ey = e.y + e.h / 2;
      // towards the gap between P3's columns and down it, then, once level with the tray, across into it (so a part
      // never passes over P3's words, going down or coming back up); it shrinks early, while still in the gap
      var v = ease(clamp(q / .72, 0, 1)), h1 = ease(clamp(q / .38, 0, 1)), h2 = ease(clamp((q - .62) / .38, 0, 1));
      var cx = sx + (gx - sx) * h1 + (ex - gx) * h2, cy = sy + (ey - sy) * v;
      var lift = Math.sin(Math.PI * q), qs = 1 - u * u * u, ww = s.w + (e.w - s.w) * qs, k2 = ww / o.w0 * (1 + .04 * lift), hh = o.w0 && h0 ? h0 * k2 : 0;
      o.el.style.transform = "translate(" + (cx - ww * (1 + .04 * lift) / 2).toFixed(1) + "px," + (cy - hh / 2).toFixed(1) + "px) scale(" + k2.toFixed(4) + ")";
      o.sh.style.opacity = (.42 * lift).toFixed(3);
    });
  }
  function frame() {
    raf = 0;
    if (!h2Active()) { if (shown > 0 && shown < 1) done(); shown = -1; rest(); return; }
    var fast = M.fast && M.fast();
    var next = shown < 0 || fast ? want : shown + (want - shown) * .3;
    if (Math.abs(want - next) < .002) next = want;
    var was = shown; shown = next;
    draw(shown);
    if (shown >= 1 && (was < 1 || !isDone)) done();
    if (shown !== want) raf = requestAnimationFrame(frame);
  }
  function h2Refresh() {
    if (!h2Can() || face !== "front") { if (layer || shown >= 0) { if (shown > 0 && shown < 1) done(); shown = -1; rest(); } return; }
    want = target();
    if (!raf) raf = requestAnimationFrame(frame);
  }
  /* when scrolling stops inside H2's run, the page glides on to its end (or back to its start), in the direction the
     visitor was scrolling (the nearer end when unsure), so the parts never rest half-way over Decode */
  var h2LastY = window.scrollY, h2Dir = 0, h2Quiet = 0, h2Snapping = false;
  function h2Ends() {
    var r = imgs.front.getBoundingClientRect(), tray = looks.querySelector("[data-tray]"), vh = window.innerHeight;
    if (!tray) return null;
    var t = tray.getBoundingClientRect();
    return { a: r.top + r.height / 2 - vh * .45, b: t.top + t.height / 2 - vh * .70 };
  }
  function h2Snap() {
    h2Quiet = 0;
    if (h2Snapping || !h2Active()) return;
    var p = target(); if (!(p > .02 && p < .98)) return;
    var e = h2Ends(); if (!e) return;
    var dir = h2Dir || (p >= .5 ? 1 : -1);
    h2Snapping = true;
    window.scrollTo({ top: window.scrollY + (dir > 0 ? Math.ceil(e.b) + 1 : Math.floor(e.a) - 1), behavior: "smooth" });
    setTimeout(function () { h2Snapping = false; }, 900);
  }
  function h2Watch() {
    var y = window.scrollY;
    if (!h2Snapping && y !== h2LastY) h2Dir = y > h2LastY ? 1 : -1;
    h2LastY = y;
    clearTimeout(h2Quiet); h2Quiet = setTimeout(h2Snap, 180);
  }
  if (parts.length && looks) {
    window.addEventListener("scroll", h2Watch, { passive: true });
    window.addEventListener("scroll", h2Refresh, { passive: true });
    window.addEventListener("resize", h2Refresh);
    if (big.addEventListener) big.addEventListener("change", h2Refresh);
    h2Refresh();
  }

  /* ---------- Keep the lens and the leader in place ---------- */
  window.addEventListener("resize", place);
  window.addEventListener("resize", leadLater);
  if (window.ResizeObserver && stageEl) new ResizeObserver(leadLater).observe(stageEl);
  if (imgs.front.complete) place(); else imgs.front.addEventListener("load", place);
  if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(function () { place(); leadLater(); });
})();
