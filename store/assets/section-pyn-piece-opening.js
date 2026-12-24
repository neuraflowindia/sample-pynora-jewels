/* Pynora store · the product page, P1 "the piece in the light" (chunk 25 §9 P1, as §21 sets it) and T3 "Through the
   frame".
   - The mirror arch: its gold line (two halves from the keystone down, so the arrival traces it) and its tiles (a
     canvas: two rows of 6 px lozenges of pale gold and warm silver along the arch). On arrival the tiles light as a
     120 px band sweeping from the keystone down both sides in 750 ms, one soft flash per side; at rest one tile glints
     every 9 s (I5), only while P1 is on screen and the tab is visible.
   - The gallery: the thumbnails (buttons) and Left / Right on the focused gallery change the picture; on phones the
     pictures are a swipe strip with dots on the frame's foot. The picture itself is a button on every size: it opens the
     full-screen viewer (<dialog>): the whole picture, fitted and centred; a click, a tap or Enter brings it closer round
     that spot, the wheel round the pointer, two fingers round the point between them; a drag moves it (the page's own
     pinch is off inside, so the cross stays put); a swipe, the arrows or Left / Right show the next; the cross, Escape
     and Back close it and focus returns to the picture.
   - Zoom A (laptops, a fine pointer): a 150 px loupe follows the pointer, magnifying min(2.4, source width / shown
     width) from each picture's own sharpest copy (data-zoom, data-zw: the main picture's sharpened 2,048 px master).
   - The ground: a pool of light follows the pointer and brightens the lattice's tiles (laptops), never under the buy
     box (its rectangle is cut out of the light's mask); on phones a slow light drifts across every 12 s (CSS) while
     this is the one living ground (PynAmbient). Never under reduced motion.
   - The buy box: Add to bag adds the piece and opens the bag; then every Add to bag reads "In your bag · View bag"
     (it opens the bag) and the tile "Add a gift note" takes the video's place (the bag opens with its envelope open,
     PynGiftNote.open()).
     Ask Divi's WhatsApp message carries the page's full address. The breadcrumb ends at the list: its link follows
     ?from=<list handle>, and when the list's own page saved its full address (filters included, sessionStorage
     "pyn-list", assets/pyn-cards.js) for that same handle, it leads back there.
   - The bars: on laptops a pearl bar slides down under the header once the buy box's button has left the view, or
     from 15 % into T3, and hides over the footer; on phones a bottom bar shows whenever the page's own buttons are off
     screen, and hides while the crimson footer is in view.
   - T3 (laptops at least 1024 × 700, not under reduced motion): after the first 110 px the stage pins for 50 vh. The
     buy box, thumbs and heart lift 24 px and fade (0–30 %); the photograph keeps its size and travels to P2's mount
     (#decode [data-t3-target], read every frame; until it exists, the middle of the view at 560 × 700 or 420 × 525);
     an arch-shaped clip-path opening on a full-screen sage layer grows from the frame's arch past the view's edges,
     its mirror-tile rim drawn in SVG at a constant thickness, fading at the end. At 100 % the copy hides, #decode
     gets .is-t3-landed and P2 carries on in the normal flow. Reversible; a fast flick that stops inside the run
     lands at its end (or its start, going up).
   - The arrival plays once per visit (sessionStorage "pyn-pp-<id>"; html.pp-play is set before the first paint). */
(function () {
  "use strict";
  var sec = document.querySelector('[data-section="pyn-piece-opening"]');
  if (!sec) return;
  var doc = document, root = doc.documentElement, Store = window.PynStore, M = window.PynMotion || {};
  var id = sec.getAttribute("data-piece"), piece = Store && Store.get(id);
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var laptop = window.matchMedia("(min-width: 900px)");
  function $(s, c) { return (c || sec).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || sec).querySelectorAll(s)); }
  function clamp(v, a, b) { return v < (a || 0) ? (a || 0) : v > (b === undefined ? 1 : b) ? (b === undefined ? 1 : b) : v; }
  var playing = root.classList.contains("pp-play");
  try { sessionStorage.setItem("pyn-pp-" + id, "1"); } catch (e) { /* private mode: plays each time */ }
  if (playing) setTimeout(function () { root.classList.remove("pp-play"); }, 1600);

  /* ---------- The arch: geometry shared by the line and the tiles ---------- */
  var arch = $("[data-arch]"), win = $("[data-window]"), canvas = $("[data-tiles]"), svg = $("[data-archline]");
  var geo = null, tiles = [], maxD = 1, ctx = canvas && canvas.getContext ? canvas.getContext("2d") : null;
  function px(v) { return parseFloat(v) || 0; }
  function shape(W, H, ins, rx, ry) {
    // a round-topped arch inside W × H, inset by ins: an elliptical top (rx, ry), straight sides, a flat foot
    var l = ins, r = W - ins, t = ins, b = H - ins, cx = W / 2;
    return { l: l, r: r, t: t, b: b, cx: cx, rx: rx, ry: ry, cy: t + ry };
  }
  // the half outline from the keystone down one side to the middle of the foot, as SVG path data
  function half(s, dir) {
    var x = s.cx + dir * s.rx;
    return "M" + s.cx + " " + s.t + " A" + s.rx + " " + s.ry + " 0 0 " + (dir > 0 ? 1 : 0) + " " + x + " " + s.cy +
      " L" + x + " " + s.b + " L" + s.cx + " " + s.b;
  }
  // points along a half outline, every `step` px: { x, y, a (direction), d (distance from the keystone) }
  function walk(s, dir, step) {
    var pts = [], d = 0, prev = null, n = 90;
    function add(x, y) {
      if (prev) { var dx = x - prev.x, dy = y - prev.y; d += Math.sqrt(dx * dx + dy * dy); }
      prev = { x: x, y: y, d: d };
      pts.push(prev);
    }
    for (var i = 0; i <= n; i++) { var th = -Math.PI / 2 + dir * (Math.PI / 2) * (i / n); add(s.cx + s.rx * Math.cos(th), s.cy + s.ry * Math.sin(th)); }
    for (var y = s.cy + 4; y <= s.b; y += 4) add(s.cx + dir * s.rx, y);
    for (var x = s.cx + dir * s.rx; dir > 0 ? x >= s.cx : x <= s.cx; x -= dir * 4) add(x, s.b);
    var out = [], want = step / 2, j = 1;
    while (j < pts.length) {
      var a = pts[j - 1], c = pts[j];
      if (c.d >= want) {
        var f = (want - a.d) / Math.max(.001, c.d - a.d);
        out.push({ x: a.x + (c.x - a.x) * f, y: a.y + (c.y - a.y) * f, a: Math.atan2(c.y - a.y, c.x - a.x), d: want });
        want += step;
      } else j++;
    }
    return out;
  }
  function winRy() { return px((getComputedStyle(win).borderTopLeftRadius.split(" ")[1]) || 0) || win.offsetWidth * .36; }
  function layout() {
    if (!arch || !win) return;
    var W = arch.offsetWidth, H = arch.offsetHeight; if (!W || !H) return;
    var bw = px(getComputedStyle(sec).getPropertyValue("--bw")) || 24, ry = winRy();
    if (geo && geo.W === W && geo.H === H) return;
    geo = { W: W, H: H, bw: bw, ry: ry, outer: shape(W, H, .75, W / 2 - .75, ry + bw - .75), inner: shape(W, H, bw, W / 2 - bw, ry) };
    if (svg) {
      svg.setAttribute("viewBox", "0 0 " + W + " " + H);
      var o = geo.outer, i = geo.inner;
      svg.innerHTML = ["pyn-pp__lo", "pyn-pp__lo", "pyn-pp__li", "pyn-pp__li"].map(function (cls, k) {
        return '<path class="' + cls + '" pathLength="100" d="' + half(k < 2 ? o : i, k % 2 ? 1 : -1) + '"/>';
      }).join("");
      arch.classList.add("has-lines");
    }
    // the tiles: two rows between the lines, along the arch
    tiles = []; maxD = 1;
    var rows = [bw * .34, bw * .68], size = Math.max(4, Math.min(6, bw * .26));
    rows.forEach(function (off, row) {
      var s = shape(W, H, off, W / 2 - off, ry + bw - off);
      [-1, 1].forEach(function (dir) {
        walk(s, dir, size + 2.2).forEach(function (p, k) {
          tiles.push({ x: p.x, y: p.y, a: p.a, d: p.d, s: size, kind: (k + row) % 2, row: row });
          if (p.d > maxD) maxD = p.d;
        });
      });
    });
    if (canvas && ctx) {
      var dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      arch.classList.add("has-tiles");
      paint(arriving ? performance.now() - arriveStart : 1e9);
    }
    lightBox();
  }

  /* ---------- The tiles: drawn, lit on arrival by a sweeping band, a glint at rest ---------- */
  var arriving = playing && !reduce, arriveStart = performance.now(), glint = null;
  var GOLD = ["#F3E3B8", "#D9BC80"], SILVER = ["#E9E4D8", "#CFC6B4"], BAND = 120, SWEEP = 750, FROM = 150;
  function tile(t, alpha, flash) {
    var h = t.s / 2, c = t.kind ? GOLD : SILVER;
    ctx.save(); ctx.translate(t.x, t.y); ctx.rotate(t.a);
    ctx.globalAlpha = alpha;
    var g = ctx.createLinearGradient(-h, -h, h, h); g.addColorStop(0, c[0]); g.addColorStop(1, c[1]);
    ctx.beginPath(); ctx.moveTo(0, -h); ctx.lineTo(h, 0); ctx.lineTo(0, h); ctx.lineTo(-h, 0); ctx.closePath();
    ctx.fillStyle = g; ctx.fill();
    ctx.lineWidth = .6; ctx.strokeStyle = "rgba(140,106,53,.85)"; ctx.stroke();
    if (flash > 0) { ctx.globalAlpha = flash * alpha; ctx.fillStyle = "#FFFDF2"; ctx.fill(); }
    ctx.restore();
  }
  function paint(ms) {
    if (!ctx || !geo) return;
    ctx.clearRect(0, 0, geo.W, geo.H);
    // the band's head runs from the keystone (d 0) past the foot's middle (maxD + BAND) in SWEEP ms
    var head = ms >= FROM + SWEEP ? Infinity : (ms - FROM) / SWEEP * (maxD + BAND);
    tiles.forEach(function (t) {
      var a = 1, flash = 0;
      if (head !== Infinity) {
        var k = (head - t.d) / BAND;                   // 0 at the band's leading edge, 1 at its tail
        if (k <= 0) return;
        a = Math.min(1, k * 2.2);
        flash = k < 1 ? Math.sin(Math.PI * k) * .7 : 0;
      }
      if (glint && glint.t === t) flash = Math.max(flash, glint.v);
      tile(t, a, flash);
    });
  }
  function arrive() {
    var ms = performance.now() - arriveStart;
    paint(ms);
    if (ms < FROM + SWEEP + 40) requestAnimationFrame(arrive); else arriving = false;
  }
  if (arriving) requestAnimationFrame(arrive);

  // I5: every 9 s one tile on the frame glints, only while P1 is on screen and the tab is visible
  var onScreen = true, glintTimer = 0;
  function glintOnce() {
    if (reduce || !onScreen || doc.hidden || !tiles.length || t3p > 0) return;
    var t = tiles[Math.floor(Math.random() * tiles.length)], t0 = performance.now();
    (function step() {
      var k = (performance.now() - t0) / 700;
      glint = { t: t, v: k < .4 ? k / .4 * .85 : Math.max(0, 1 - (k - .4) / .6) * .85 };
      paint(1e9);
      if (k < 1) requestAnimationFrame(step); else { glint = null; paint(1e9); }
    })();
  }
  function glints(on) {
    clearInterval(glintTimer); glintTimer = 0;
    if (on && !reduce) glintTimer = setInterval(glintOnce, 9000);
  }
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (es) { es.forEach(function (e) { onScreen = e.isIntersecting; glints(onScreen && !doc.hidden); }); }).observe(sec);
  }
  doc.addEventListener("visibilitychange", function () { glints(onScreen && !doc.hidden); });

  /* ---------- The gallery ---------- */
  var gallery = $("[data-gallery]"), slides = $$("[data-slide]"), thumbs = $$("[data-thumb]"), dots = $$("[data-dots] i");
  var strip = $("[data-slides]"), live = $("[data-gallery-live]"), now = 0;
  function film(i, on) {
    var v = slides[i] && slides[i].querySelector("video");
    if (!v) return;
    if (on && !reduce) { v.preload = "auto"; var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); } else v.pause();
  }
  function show(i, opts) {
    opts = opts || {};
    i = (i + slides.length) % slides.length;
    if (i === now && !opts.force) return;
    film(now, false);
    now = i;
    slides.forEach(function (s, k) {
      s.classList.toggle("is-on", k === i);
      if (laptop.matches) s.setAttribute("aria-hidden", k === i ? "false" : "true"); else s.removeAttribute("aria-hidden");
      var b = s.querySelector("[data-open-viewer]"); if (b) b.tabIndex = k === i ? 0 : -1;
    });
    thumbs.forEach(function (b, k) { b.setAttribute("aria-pressed", k === i ? "true" : "false"); });
    var row = thumbs[i] && thumbs[i].closest("ul"); // many photographs: the small one follows in its column
    if (row && row.scrollHeight > row.clientHeight + 1) row.scrollBy({ top: thumbs[i].getBoundingClientRect().top - row.getBoundingClientRect().top - (row.clientHeight - thumbs[i].offsetHeight) / 2, behavior: reduce ? "auto" : "smooth" });
    dots.forEach(function (d, k) { d.classList.toggle("is-on", k === i); });
    var img = slides[i].querySelector("img"); if (img && img.loading === "lazy") img.loading = "eager";
    film(i, true);
    if (live && opts.announce) live.textContent = (i + 1) + " / " + slides.length;
    if (!laptop.matches && strip && opts.scroll) strip.scrollTo({ left: i * strip.clientWidth, behavior: reduce ? "auto" : "smooth" });
    hideLoupe();
  }
  /* a colour she picks may have a picture of its own (section-pyn-piece-part.js) */
  sec.addEventListener("pyn-show", function (e) { if (slides[e.detail]) show(e.detail, { scroll: true }); });
  thumbs.forEach(function (b) { b.addEventListener("click", function () { show(+b.getAttribute("data-thumb"), { announce: true }); }); });
  if (gallery) gallery.addEventListener("keydown", function (e) {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    if (e.target.closest && e.target.closest(".pn-heart")) return;
    e.preventDefault();
    var wasPic = doc.activeElement && doc.activeElement.hasAttribute && doc.activeElement.hasAttribute("data-open-viewer");
    show(now + (e.key === "ArrowRight" ? 1 : -1), { announce: true, scroll: true });
    var a = doc.activeElement;
    if (a && a.hasAttribute && a.hasAttribute("data-thumb") && thumbs[now]) thumbs[now].focus();
    else if (wasPic) { var b = slides[now].querySelector("[data-open-viewer]"); if (b) b.focus({ preventScroll: true }); }
  });
  // phones: the swipe strip tells which picture is in the middle
  var stripTick = false;
  if (strip) strip.addEventListener("scroll", function () {
    if (stripTick || laptop.matches) return; stripTick = true;
    requestAnimationFrame(function () {
      stripTick = false;
      var i = Math.round(strip.scrollLeft / Math.max(1, strip.clientWidth));
      if (i !== now) show(i);
    });
  }, { passive: true });
  film(0, true);

  /* ---------- Zoom A: the loupe ---------- */
  var loupe = $("[data-loupe]"), LOUPE = 150;
  function hideLoupe() { if (loupe) loupe.classList.remove("is-on"); }
  function inArch(x, y, w) {
    var ry = geo ? geo.ry : w * .36, rx = w / 2;
    if (y >= ry) return true;
    var dx = (x - rx) / rx, dy = (y - ry) / ry;
    return dx * dx + dy * dy <= 1;
  }
  if (win && loupe) {
    win.addEventListener("pointermove", function (e) {
      if (e.pointerType !== "mouse" || !laptop.matches || t3p > 0) { hideLoupe(); return; }
      var img = slides[now] && slides[now].querySelector("img"); if (!img) { hideLoupe(); return; }
      var r = win.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, edge = 14;
      if (x < edge || y < edge || x > r.width - edge || y > r.height - edge || !inArch(x, y, r.width)) { hideLoupe(); return; }
      var zw = +img.getAttribute("data-zw") || img.naturalWidth || 1024;
      var k = Math.min(2.4, zw / r.width);              // each picture's own strength, from its own source width
      if (k <= 1.05) { hideLoupe(); return; }
      var src = img.getAttribute("data-zoom") || img.currentSrc;
      if (loupe._src !== src) { loupe.style.backgroundImage = 'url("' + src + '")'; loupe._src = src; }
      loupe.style.backgroundSize = (r.width * k) + "px " + (r.height * k) + "px";
      loupe.style.backgroundPosition = (LOUPE / 2 - x * k) + "px " + (LOUPE / 2 - y * k) + "px";
      loupe.style.setProperty("--lx", (x - LOUPE / 2) + "px");
      loupe.style.setProperty("--ly", (y - LOUPE / 2) + "px");
      loupe.setAttribute("data-k", k.toFixed(3));
      loupe.classList.add("is-on");
    });
    win.addEventListener("pointerleave", hideLoupe);
  }

  /* ---------- The full-screen viewer (every size) ---------- */
  var viewer = doc.querySelector("[data-viewer]"), vStrip = viewer && viewer.querySelector("[data-viewer-strip]");
  var vItems = viewer ? Array.prototype.slice.call(viewer.querySelectorAll("[data-vi]")) : [];
  var vDots = viewer ? Array.prototype.slice.call(viewer.querySelectorAll("[data-viewer-dots] i")) : [];
  var vGo = viewer ? Array.prototype.slice.call(viewer.querySelectorAll("[data-viewer-go]")) : [];
  var vPushed = false, vNow = 0, vAim = -1, vWait = 0, vRun = 0, opener = null;
  function vIndex() { return Math.round(vStrip.scrollLeft / Math.max(1, vStrip.clientWidth)); }
  function vMark(i) {
    vNow = i;
    vDots.forEach(function (d, k) { d.classList.toggle("is-on", k === i); });
    vGo.forEach(function (b) { var to = i + +b.getAttribute("data-viewer-go"); b.disabled = to < 0 || to >= vItems.length; });
    vItems.forEach(function (it, k) {
      var v = it.querySelector("video"); if (v && k !== i) v.pause();
      var z = it.querySelector("[data-vzoom]"); if (z) z.tabIndex = k === i ? 0 : -1;
    });
  }
  /* closer: k times the fitted size, moved by x, y (px); the picture never leaves the window it can fill */
  var Z = { k: 1, x: 0, y: 0 }, NEAR = 1.02;
  function frame() {
    var it = vItems[vNow], btn = it && it.querySelector("[data-vzoom]"), img = btn && btn.querySelector("img"); if (!img) return null;
    var W = it.clientWidth, H = it.clientHeight, h = btn.offsetHeight, nw = img.naturalWidth || +img.getAttribute("width"), nh = img.naturalHeight || +img.getAttribute("height");
    var fit = Math.min(W / nw, h / nh), dpr = window.devicePixelRatio || 1;
    // as close as the file's own pixels allow, at least 2 times, at most 4
    return { it: it, btn: btn, img: img, W: W, H: H, h: h, w: nw * fit, ht: nh * fit, max: Math.min(4, Math.max(2, 1 / fit / Math.min(dpr, 1.5))) };
  }
  function vSet(k, x, y, held) {
    var f = frame(); if (!f) return;
    k = Math.min(f.max, Math.max(1, k));
    var near = k > NEAR, mx = Math.max(0, (f.w * k - f.W) / 2), up = f.ht * k > f.H;
    Z = near ? { k: k, x: clamp(x, -mx, mx), y: up ? clamp(y, f.H - f.h / 2 - f.ht * k / 2, f.ht * k / 2 - f.h / 2) : (f.H - f.h) / 2 * (f.ht * k > f.h ? 1 : 0) } : { k: 1, x: 0, y: 0 };
    f.it.style.setProperty("--k", Z.k.toFixed(4)); f.it.style.setProperty("--x", Z.x.toFixed(1) + "px"); f.it.style.setProperty("--y", Z.y.toFixed(1) + "px");
    f.it.classList.toggle("is-full", near); f.it.classList.toggle("is-held", !!held); viewer.classList.toggle("is-full", near);
    f.btn.setAttribute("aria-pressed", String(near));
  }
  // k times the fitted size, with the spot under (cx, cy) staying where it is
  function vAt(k, cx, cy, held, from) {
    var f = frame(); if (!f) return;
    var r = f.it.getBoundingClientRect(), o = from || Z, px_ = cx - r.left - f.W / 2, py_ = cy - r.top - f.h / 2;
    k = Math.min(f.max, Math.max(1, k));
    vSet(k, px_ - (px_ - o.x) * k / o.k, py_ - (py_ - o.y) * k / o.k, held);
  }
  function unzoom() { if (Z.k > 1) vSet(1, 0, 0); }
  // a browser can drop a slide when presses come very quickly: if the strip has come to rest short of the picture she asked
  // for (twice the same place, read when a frame is drawn, so a slide under way on a slow computer is left alone), it goes on
  function vArrive(was) {
    clearTimeout(vWait); var run = ++vRun; if (vAim < 0) return;
    vWait = setTimeout(function () { requestAnimationFrame(function () { requestAnimationFrame(function () {
      if (run !== vRun || vAim < 0 || !viewer.open) return;
      var x = vStrip.scrollLeft, to = vAim * vStrip.clientWidth;
      if (Math.abs(x - to) < 2) { vAim = -1; return; }
      if (x === was) vStrip.scrollTo({ left: to, behavior: "smooth" });
      vArrive(x);
    }); }); }, 400);
  }
  function vGoTo(i, smooth) {
    i = clamp(i, 0, vItems.length - 1);
    unzoom();
    // while the strip slides to this picture it counts as the one she is on, so a second quick press goes one further
    vAim = smooth && !reduce ? i : -1;
    vStrip.scrollTo({ left: i * vStrip.clientWidth, behavior: smooth && !reduce ? "smooth" : "auto" });
    vMark(i);
    vArrive(-1);
    // the keys stay with the picture: an arrow button that has nowhere further to go is switched off and would lose them
    var z = vItems[i].querySelector("[data-vzoom]"), a = doc.activeElement; if (z && a !== z && (!viewer.contains(a) || a.disabled || a.hasAttribute("data-vzoom"))) z.focus({ preventScroll: true });
  }
  function openViewer(i, from) {
    if (!viewer || !viewer.showModal || viewer.open) return;
    opener = from || null;
    hideLoupe();
    viewer.showModal();
    vAim = -1;
    vStrip.scrollLeft = i * vStrip.clientWidth;
    vMark(i);
    var z = vItems[i] && (vItems[i].querySelector("[data-vzoom]") || vItems[i].querySelector("video"));
    if (z) z.focus({ preventScroll: true });
    try { history.pushState({ pynViewer: 1 }, ""); vPushed = true; } catch (e) { vPushed = false; }
  }
  function closeViewer(fromPop) {
    if (!viewer || !viewer.open) return;
    var i = vNow;
    unzoom();
    vItems.forEach(function (it) { var v = it.querySelector("video"); if (v) v.pause(); });
    viewer.close();
    if (vPushed && !fromPop) { vPushed = false; history.back(); }
    vPushed = false;
    // the gallery follows the picture she ended on, and focus returns to the picture
    if (i !== now) show(i, { scroll: true });
    var back = slides[now] && slides[now].querySelector("[data-open-viewer]");
    var to = opener && opener.isConnected && !opener.hasAttribute("data-open-viewer") ? opener : back;
    if (to) to.focus({ preventScroll: true });
  }
  // a click, a tap or Enter: closer round that spot (Enter: round the middle); again: back to the whole picture
  function zoomToggle(btn, e) {
    if (Z.k > 1) { unzoom(); return; }
    var f = frame(); if (!f) return;
    var r = f.it.getBoundingClientRect();
    vAt(Math.min(f.max, Math.max(2, f.max * .8)), e ? e.clientX : r.left + r.width / 2, e ? e.clientY : r.top + f.h / 2);
  }
  if (viewer && vStrip) {
    viewer.querySelector("[data-viewer-close]").addEventListener("click", function () { closeViewer(false); });
    viewer.addEventListener("cancel", function (e) { e.preventDefault(); closeViewer(false); });
    window.addEventListener("popstate", function () { if (viewer.open) closeViewer(true); });
    viewer.addEventListener("click", function (e) {
      if (dragged) { dragged = false; return; }
      var z = e.target.closest("[data-vzoom]"); if (z) { zoomToggle(z, e.detail ? e : null); return; }
      var g = e.target.closest("[data-viewer-go]"); if (g) vGoTo(vNow + +g.getAttribute("data-viewer-go"), true);
    });
    viewer.addEventListener("keydown", function (e) {
      var d = { ArrowRight: [-1, 0], ArrowLeft: [1, 0], ArrowDown: [0, -1], ArrowUp: [0, 1] }[e.key]; if (!d) return;
      if (Z.k > 1) { e.preventDefault(); vSet(Z.k, Z.x + d[0] * 80, Z.y + d[1] * 80); }
      else if (d[0]) { e.preventDefault(); vGoTo(vNow - d[0], true); }
    });
    var dragged = false, hold = null;
    // the mouse: the wheel round the pointer, a drag moves the close picture
    viewer.addEventListener("wheel", function (e) {
      if (!e.target.closest("[data-vzoom]") || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      e.preventDefault(); vAt(Z.k * Math.exp(-e.deltaY * (e.deltaMode ? .05 : .0022)), e.clientX, e.clientY, true);
      clearTimeout(hold); hold = setTimeout(function () { var f = frame(); if (f) f.it.classList.remove("is-held"); }, 160);
    }, { passive: false });
    viewer.addEventListener("pointerdown", function (e) {
      if (e.pointerType !== "mouse" || e.button || Z.k <= 1 || !e.target.closest("[data-vzoom]")) return;
      var sx = e.clientX, sy = e.clientY, zx = Z.x, zy = Z.y, moved = false;
      dragged = false;
      function move(m) {
        if (!moved && Math.hypot(m.clientX - sx, m.clientY - sy) < 5) return;
        moved = true; vSet(Z.k, zx + m.clientX - sx, zy + m.clientY - sy, true);
      }
      function up() {
        doc.removeEventListener("pointermove", move); doc.removeEventListener("pointerup", up); doc.removeEventListener("pointercancel", up);
        dragged = moved; var f = frame(); if (f) f.it.classList.remove("is-held");
        setTimeout(function () { dragged = false; }, 60);
      }
      doc.addEventListener("pointermove", move); doc.addEventListener("pointerup", up); doc.addEventListener("pointercancel", up);
    });
    // fingers: two bring it closer round the point between them, one moves it once it is close
    var touch = null;
    function mid(t) { return { x: (t[0].clientX + t[1].clientX) / 2, y: (t[0].clientY + t[1].clientY) / 2, d: Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY) || 1 }; }
    function start(e) {
      var t = e.touches;
      if (!t.length || !e.target.closest("[data-vzoom]")) { touch = null; return; }
      if (t.length >= 2) { var m = mid(t); touch = { two: true, d: m.d, x: m.x, y: m.y, z: { k: Z.k, x: Z.x, y: Z.y } }; e.preventDefault(); }
      else touch = Z.k > 1 ? { two: false, x: t[0].clientX, y: t[0].clientY, z: { k: Z.k, x: Z.x, y: Z.y } } : null;
    }
    viewer.addEventListener("touchstart", start, { passive: false });
    viewer.addEventListener("touchmove", function (e) {
      if (!touch) return;
      var t = e.touches; e.preventDefault();
      if (touch.two && t.length >= 2) {
        var m = mid(t), o = touch.z;
        vAt(o.k * m.d / touch.d, touch.x, touch.y, true, o); vSet(Z.k, Z.x + m.x - touch.x, Z.y + m.y - touch.y, true); dragged = true;
      } else if (!touch.two && t.length === 1) {
        var dx = t[0].clientX - touch.x, dy = t[0].clientY - touch.y;
        if (!dragged && Math.hypot(dx, dy) < 6) return;
        dragged = true; vSet(Z.k, touch.z.x + dx, touch.z.y + dy, true);
      }
    }, { passive: false });
    function end(e) {
      var f = frame(); if (f) f.it.classList.remove("is-held");
      if (e.touches.length) { start(e); return; }
      touch = null;
      if (Z.k > 1 && Z.k < 1.12) unzoom();
      setTimeout(function () { dragged = false; }, 350);
    }
    viewer.addEventListener("touchend", end); viewer.addEventListener("touchcancel", end);
    window.addEventListener("resize", function () { if (viewer.open) { unzoom(); vStrip.scrollLeft = vNow * vStrip.clientWidth; } });
    var vt = false;
    vStrip.addEventListener("scroll", function () {
      if (vt || viewer.classList.contains("is-full")) return; vt = true;
      requestAnimationFrame(function () { vt = false; var i = vIndex(); if (vAim >= 0) { if (Math.abs(vStrip.scrollLeft - vAim * vStrip.clientWidth) < 2) vAim = -1; return; } if (i !== vNow) vMark(i); });
    }, { passive: true });
    // her own finger or wheel takes over from a slide under way
    ["touchstart", "wheel"].forEach(function (n) { vStrip.addEventListener(n, function () { vAim = -1; }, { passive: true }); });
  }
  $$("[data-open-viewer]").forEach(function (b) {
    b.addEventListener("click", function () { if (t3p > 0 && t3p < 1) return; openViewer(+b.getAttribute("data-open-viewer"), b); });
  });

  /* ---------- The ground: the pointer's pool of light (laptops), the drift (phones) ---------- */
  var stage = $("[data-stage]"), buy = $("[data-buy]"), living = false;
  // the buy box's rectangle (with a little air) is cut out of the light, so the words never sit in it
  function lightBox() {
    if (!stage || !buy) return;
    var s = stage.getBoundingClientRect(), b = buy.getBoundingClientRect(), m = 24;
    if (!laptop.matches || !b.width) { stage.style.setProperty("--bxw", "0px"); return; }
    stage.style.setProperty("--bx", (b.left - s.left - m) + "px");
    stage.style.setProperty("--by", (b.top - s.top - m) + "px");
    stage.style.setProperty("--bxw", (b.width + 2 * m) + "px");
    stage.style.setProperty("--bxh", (b.height + 2 * m) + "px");
  }
  if (!reduce && window.PynAmbient && window.PynAmbient.register) {
    window.PynAmbient.register(sec, { start: function () { living = true; }, stop: function () { living = false; sec.classList.remove("is-lit"); } });
  } else living = !reduce;
  if (stage && !reduce) {
    var lt = false, lx = 0, ly = 0;
    stage.addEventListener("pointermove", function (e) {
      if (e.pointerType !== "mouse" || !living || t3p > 0) return;
      lx = e.clientX; ly = e.clientY;
      if (lt) return; lt = true;
      requestAnimationFrame(function () {
        lt = false;
        var r = stage.getBoundingClientRect();
        stage.style.setProperty("--mx", ((lx - r.left) / r.width * 100).toFixed(2) + "%");
        stage.style.setProperty("--my", ((ly - r.top) / r.height * 100).toFixed(2) + "%");
        sec.classList.add("is-lit");
      });
    });
    stage.addEventListener("pointerleave", function () { sec.classList.remove("is-lit"); });
  }

  /* ---------- The buy box: the bag, the gift note, Ask Divi, the breadcrumb ---------- */
  var IN = "In your bag · View bag";
  // her size, or the gift card's amount and words (section-pyn-piece-part.js): "in your bag" means this very choice
  function choice() { return window.PynPiece ? window.PynPiece.choice() : {}; }
  function inBag() {
    var c = choice();
    return !!(Store && Store.bag().some(function (l) { return l.id === id && (!c.size || l.size === c.size) && (!c.amount || (l.amount === c.amount && l.note === (c.note || ""))); }));
  }
  var giftRow = $("[data-pp-giftrow]"), videoRow = $("[data-pp-videorow]");
  function syncBag() {
    var on = inBag(), change = !on && !!(window.PynPiece && window.PynPiece.changes && window.PynPiece.changes()); // her gift card, in other words
    $$("[data-pp-add]", doc).forEach(function (b) {
      b.classList.toggle("is-in", on);
      var l = b.querySelector("[data-pp-label]"); if (l) l.textContent = on ? IN : change ? "Save the change" : "Add to bag";
    });
    if (giftRow) { giftRow.hidden = !on; if (videoRow) videoRow.hidden = on; }
  }
  doc.addEventListener("click", function (e) {
    var add = e.target.closest && e.target.closest("[data-pp-add]");
    if (add && Store && window.PynSheets) {
      e.preventDefault();
      if (inBag()) { window.PynSheets.open("bag", add); return; }
      if (window.PynPiece && window.PynPiece.ready && !window.PynPiece.ready()) return; // the gift card's address
      if (window.PynPiece && window.PynPiece.changes && window.PynPiece.changes()) { window.PynPiece.save(); window.PynSheets.open("bag", add); return; }
      if (add._busy) return; add._busy = true;
      var c = choice(); c.opener = add;
      Promise.resolve(Store.add(id, c)).then(function () { window.PynSheets.open("bag", add); }, function () {}).then(function () { add._busy = false; });
      return;
    }
    var gift = e.target.closest && e.target.closest("[data-pp-gift]");
    if (gift && window.PynSheets) {
      e.preventDefault();
      window.PynSheets.open("bag", gift);
      if (window.PynGiftNote) requestAnimationFrame(function () { window.PynGiftNote.open(); });
    }
  });
  if (Store) Store.on("bag", syncBag);
  sec.addEventListener("pyn-choice", syncBag);
  syncBag();

  // WhatsApp: the message ends with the page's full address (the build wrote the page's file name in its place)
  if (piece) {
    var full = new URL(piece.url, location.href).href.split("#")[0].split("?")[0], file = piece.url.split("?")[0];
    $$("[data-pp-ask], [data-pp-make], [data-pp-share]", doc).forEach(function (a) {
      try {
        var u = new URL(a.href), t = u.searchParams.get("text");
        if (t && t.indexOf(file) !== -1 && !/https?:\/\/\S/.test(t)) { /* the theme writes the full address itself */ u.searchParams.set("text", t.replace(file, full)); a.href = u.toString(); }
      } catch (e) { /* keeps the build's message */ }
    });
  }

  // the breadcrumb ends at the list she came from (?from=); when that list saved its full address (its filters
  // included) as she opened the piece, the link leads back to exactly that
  var crumbs = $("[data-crumbs]"), crumb = $("[data-crumb]");
  if (crumbs && crumb) {
    var map = {}; try { map = JSON.parse(crumbs.getAttribute("data-crumbs")); } catch (e) { map = {}; }
    var from = new URLSearchParams(location.search).get("from"), entry = from && map[from];
    if (entry) {
      crumb.textContent = entry.title;
      var href = entry.href;
      try {
        var saved = JSON.parse(sessionStorage.getItem("pyn-list") || "null");
        var want = new URL(entry.href, location.href), got = saved && saved.href ? new URL(saved.href, location.href) : null;
        if (saved && saved.from === from && got && got.origin === location.origin && got.pathname === want.pathname) href = saved.href;
      } catch (e) { /* the list's own page */ }
      crumb.setAttribute("href", href);
    }
  }

  /* ---------- The bars ---------- */
  var bar = doc.querySelector("[data-pp-bar]"), own = $("[data-pp-acts]"), footer = doc.querySelector("footer");
  var ownSeen = true, ownAbove = false, footSeen = false, hdrBar = doc.querySelector(".pyn-hdr__bar");
  // the bar sits just under the header's bar, which shrinks as she scrolls: follow it until its change has settled
  var followUntil = 0, following = false;
  function place() { if (laptop.matches && hdrBar) bar.style.setProperty("--pp-bar-top", Math.round(hdrBar.getBoundingClientRect().bottom) + "px"); }
  function follow() {
    followUntil = performance.now() + 700; place();
    if (following) return; following = true;
    requestAnimationFrame(function step(t) { place(); if (t < followUntil) requestAnimationFrame(step); else following = false; });
  }
  function updateBar() {
    if (!bar) return;
    var show = laptop.matches ? ((t3on && t3p >= .15) || (!ownSeen && ownAbove)) && !footSeen : (!ownSeen && !footSeen);
    if (show) follow();
    if (show === bar.classList.contains("is-shown")) return;
    bar.classList.toggle("is-shown", show);
    bar.setAttribute("aria-hidden", show ? "false" : "true");
    if (show) bar.removeAttribute("inert"); else bar.setAttribute("inert", "");
  }
  if ("IntersectionObserver" in window && own) {
    new IntersectionObserver(function (es) {
      es.forEach(function (e) { ownSeen = e.isIntersecting; ownAbove = e.boundingClientRect.top < window.innerHeight * .3; });
      updateBar();
    }, { threshold: 0, rootMargin: "-70px 0px 0px 0px" }).observe(own);
    // the footer counts once it truly shows (a footer only touching the view's foot does not hide the bar)
    if (footer) new IntersectionObserver(function (es) { es.forEach(function (e) { footSeen = e.isIntersecting; }); updateBar(); }, { threshold: 0, rootMargin: "0px 0px -24px 0px" }).observe(footer);
  }
  window.addEventListener("scroll", function () { if (bar && bar.classList.contains("is-shown")) follow(); }, { passive: true });

  /* ---------- T3 "Through the frame" ---------- */
  var t3mq = window.matchMedia("(min-width: 1024px) and (min-height: 700px)");
  var run = $("[data-stage-run]"), layer = $("[data-t3]");
  var sage = layer && layer.querySelector("[data-t3-sage]"), rim = layer && layer.querySelector("[data-t3-rim]");
  var copy = layer && layer.querySelector("[data-t3-pic]"), copyMain = copy && copy.querySelector("[data-t3-main]"), copyNow = copy && copy.querySelector("[data-t3-now]");
  var rimPaths = rim ? Array.prototype.slice.call(rim.querySelectorAll("path")) : [];
  var decodeSec = doc.getElementById("decode");
  var t3on = false, t3p = -1, t3tick = false, t3from = null;
  function ease(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }      // close to --ease-travel
  function smooth(t) { return t * t * (3 - 2 * t); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  // an arch: width w, height h, top edge at `top`, centred on cx, an elliptical top of height ry; grown outward by e
  function archD(cx, top, w, h, ry, e) {
    var l = cx - w / 2 - e, r = cx + w / 2 + e, t = top - e, b = top + h + e, rr = Math.max(1, ry + e), rx = (r - l) / 2;
    var f = function (v) { return v.toFixed(1); };
    return "M" + f(l) + " " + f(b) + " L" + f(l) + " " + f(t + rr) + " A" + f(rx) + " " + f(rr) + " 0 0 1 " + f(r) + " " + f(t + rr) + " L" + f(r) + " " + f(b) + " Z";
  }
  // does the arch (centred on cx, cy) cover the whole view with its rim (bw) beyond the edges?
  function covers(cx, cy, w, h, ry, bw, W, H) {
    var l = cx - w / 2, r = cx + w / 2, t = cy - h / 2, b = cy + h / 2;
    if (l > -bw || r < W + bw || b < H + bw) return false;
    var ey = t + ry, pts = [[-bw, -bw], [W + bw, -bw]];
    return pts.every(function (p) {
      if (p[1] >= ey) return t <= p[1];
      var dx = (p[0] - cx) / (w / 2), dy = (p[1] - ey) / ry;
      return dx * dx + dy * dy <= 1;
    });
  }
  function coverScale(cx, cy, w, h, ry, bw, W, H) {
    var lo = 1, hi = 2;
    while (!covers(cx, cy, w * hi, h * hi, ry * hi, bw, W, H) && hi < 64) hi *= 2;
    for (var k = 0; k < 18; k++) { var m = (lo + hi) / 2; if (covers(cx, cy, w * m, h * m, ry * m, bw, W, H)) hi = m; else lo = m; }
    return hi;
  }
  function target(W, H) {
    var el = decodeSec && decodeSec.querySelector("[data-t3-target]"), r = el && el.getBoundingClientRect();
    if (r && r.width > 40 && r.height > 40) {
      var cs = getComputedStyle(el), rad = cs.borderTopLeftRadius || "0", v = parseFloat(rad) || 0;
      if (rad.indexOf("%") !== -1) v = v / 100 * r.width;
      return { x: r.left, y: r.top, w: r.width, h: r.height, rad: Math.min(v, r.width / 2) };
    }
    // until P2's mount exists: the middle of the view below the scrolled header
    var big = W >= 1500 && H >= 980, w = big ? 560 : 420, h = big ? 700 : 525, top = 64 + (H - 64 - h) / 2;
    return { x: (W - w) / 2, y: top, w: w, h: h, rad: 6 };
  }
  function t3reset() {
    t3p = -1;
    sec.classList.remove("is-t3-run", "is-t3-landed");
    sec.style.removeProperty("--t3-ui"); sec.style.removeProperty("--t3-pe");
    if (layer) layer.hidden = true;
    if (decodeSec) decodeSec.classList.remove("is-t3-landed");
  }
  function t3frame() {
    t3tick = false;
    if (!t3on || !run || !stage || !layer || !copy) return;
    var W = window.innerWidth, H = window.innerHeight;
    var span = run.offsetHeight - stage.offsetHeight;
    var p = span > 0 ? clamp(-run.getBoundingClientRect().top / span) : 0;
    if (p === t3p) return;
    var was = t3p; t3p = p;
    // 0–30 %: the buy box, the thumbs and the heart lift 24 px and fade
    var ui = smooth(clamp(p / .3));
    sec.style.setProperty("--t3-ui", ui.toFixed(4));
    sec.style.setProperty("--t3-pe", ui > .5 ? "none" : "auto");
    var landed = p >= 1, running = p > 0 && !landed;
    sec.classList.toggle("is-t3-landed", landed);
    sec.classList.toggle("is-t3-run", running);
    if (decodeSec) decodeSec.classList.toggle("is-t3-landed", landed);
    if ((was >= .15) !== (p >= .15) || was < 0) updateBar();
    if (!running) { layer.hidden = true; t3from = null; return; }
    // where the photograph starts: the arch's window as it rests in the pinned stage
    var wr = win.getBoundingClientRect(), ry0 = geo ? geo.ry : wr.width * .36, bw = geo ? geo.bw : 24;
    if (!t3from || was <= 0) {
      t3from = { x: wr.left, y: wr.top, w: wr.width, h: wr.height };
      var cur = slides[now] && slides[now].querySelector("img");
      if (copyNow) { copyNow.src = cur && now !== 0 ? (cur.currentSrc || cur.src) : (copyMain ? copyMain.src : ""); }
      if (copyMain) { var m0 = slides[0] && slides[0].querySelector("img"); if (m0 && m0.currentSrc && copyMain.src !== m0.currentSrc) copyMain.src = m0.currentSrc; }
    }
    layer.hidden = false;
    var A = t3from, B = target(W, H);
    // the photograph keeps its size and travels to P2's mount (4–100 %)
    var t = ease(clamp((p - .04) / .96));
    var x = lerp(A.x, B.x, t), y = lerp(A.y, B.y, t), w = lerp(A.w, B.w, t), h = lerp(A.h, B.h, t);
    var rTop = lerp(ry0, B.rad, t), rX = lerp(A.w / 2, B.rad, t), rB = lerp(4, B.rad, t);
    copy.style.width = w + "px"; copy.style.height = h + "px";
    copy.style.transform = "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px)";
    copy.style.borderRadius = rX.toFixed(1) + "px " + rX.toFixed(1) + "px " + rB.toFixed(1) + "px " + rB.toFixed(1) + "px / " + rTop.toFixed(1) + "px " + rTop.toFixed(1) + "px " + rB.toFixed(1) + "px " + rB.toFixed(1) + "px";
    if (copyNow) copyNow.style.opacity = now === 0 ? 0 : (1 - smooth(clamp(p / .18))).toFixed(3);
    // the opening: the frame's arch, centred on the photograph, grows past the view's edges (12–82 %)
    var cx = x + w / 2, cy = y + h / 2, ow = A.w * (w / A.w), oh = A.h * (h / A.h), ory = ry0 * (w / A.w);
    var F = coverScale(cx, cy, ow, oh, ory, bw, W, H), g = smooth(clamp((p - .12) / .7));
    var f = Math.exp(Math.log(F) * g);
    var OW = ow * f, OH = oh * f, ORY = ory * f, OT = cy - OH / 2;
    if (sage) sage.style.setProperty("--t3-clip", 'path("' + archD(cx, OT, OW, OH, ORY, 0) + '")');
    // its rim: the mirror tiles between two gold lines, a constant bw wide whatever the size; it fades at the end
    if (rim && rimPaths.length === 7) {
      var tile = Math.max(4, Math.min(6, bw * .26)), per = 2 * (tile + 2.2);
      var dO = archD(cx, OT, OW, OH, ORY, bw - .75), dI = archD(cx, OT, OW, OH, ORY, 0);
      var d1 = archD(cx, OT, OW, OH, ORY, bw * .66), d2 = archD(cx, OT, OW, OH, ORY, bw * .32), dm = archD(cx, OT, OW, OH, ORY, bw / 2);
      var set = function (pth, d, sw, dash, off) {
        pth.setAttribute("d", d); pth.style.strokeWidth = sw;
        if (dash) { pth.style.strokeDasharray = dash; pth.style.strokeDashoffset = off; }
      };
      set(rimPaths[0], dm, bw, "", 0);
      set(rimPaths[1], d1, tile, tile + " " + (per - tile), 0);
      set(rimPaths[2], d1, tile, tile + " " + (per - tile), -(per / 2));
      set(rimPaths[3], d2, tile, tile + " " + (per - tile), -(per / 2));
      set(rimPaths[4], d2, tile, tile + " " + (per - tile), 0);
      rimPaths[5].setAttribute("d", dO); rimPaths[6].setAttribute("d", dI);
      rim.setAttribute("viewBox", "0 0 " + W + " " + H);
      layer.style.setProperty("--t3-rim", (1 - smooth(clamp((p - .8) / .2))).toFixed(3));
      layer.classList.toggle("is-wide", g > .12);
    }
  }
  function t3req() { if (t3on && !t3tick) { t3tick = true; requestAnimationFrame(t3frame); } }
  // when scrolling stops inside the run, the page glides on to its end or back to its start (in the direction the
  // visitor was scrolling; a quick flick, over 1.5 views a second, decides it), so no one rests on a half-open frame
  var flick = 0, lastY = window.scrollY, lastT = performance.now(), settle = 0, lastDir = 0, gliding = false;
  function onScroll() {
    t3req();
    if (!t3on) return;
    var nowT = performance.now(), dy = window.scrollY - lastY, dt = Math.max(1, nowT - lastT);
    if (dy && !gliding) lastDir = dy > 0 ? 1 : -1;
    if (dt > 12) {
      var views = Math.abs(dy) / window.innerHeight / (dt / 1000);
      if (views > 1.5 || (M.fast && M.fast())) flick = dy > 0 ? 1 : -1;
      lastY = window.scrollY; lastT = nowT;
    }
    clearTimeout(settle);
    settle = setTimeout(function () {
      var dir = flick || lastDir || (t3p >= .5 ? 1 : -1); flick = 0;
      if (gliding || !(t3p > .01 && t3p < .99)) return;
      var top = run.getBoundingClientRect().top + window.scrollY, span = run.offsetHeight - stage.offsetHeight;
      gliding = true;
      window.scrollTo({ top: dir > 0 ? top + span : top, behavior: "smooth" });
      setTimeout(function () { gliding = false; }, 900);
    }, 180);
  }
  /* "Will it reach me in time?" makes the buy box taller than the pinned stage: while its form is open the page scrolls as
     an ordinary page, and the hand-over is back once the form is closed and she is at the top again */
  var formFoot = $("[data-pp-foot]"), held = false;
  function t3set() {
    if (formFoot && formFoot.classList.contains("is-open")) held = true;
    else if (window.scrollY < 60) held = false;
    var on = !!(run && layer && t3mq.matches && !reduce && !held);
    if (on !== t3on) {
      var was = formFoot ? formFoot.getBoundingClientRect().top : 0;
      t3on = on;
      sec.classList.toggle("is-t3", on);
      if (!on) t3reset();
      if (formFoot && window.scrollY > 0) window.scrollBy({ top: formFoot.getBoundingClientRect().top - was, behavior: "instant" });
    }
    t3p = -2; t3from = null;
    if (t3on) t3frame();
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  sec.addEventListener("pyn:form", t3set);
  window.addEventListener("scroll", function () { if (held && window.scrollY < 60) t3set(); }, { passive: true });

  /* ---------- Start ---------- */
  // a name of two lines on a phone: the picture gives that line back, so the whole name stands above the bottom bar
  var name = $("#pp-name");
  function twoLines() {
    if (laptop.matches || !name) return;
    var cs = getComputedStyle(name), one = parseFloat(cs.lineHeight) || 34, more = Math.max(0, Math.round(name.offsetHeight / one) - 1) * Math.round(one) + "px";
    if (sec.style.getPropertyValue("--more") !== more) sec.style.setProperty("--more", more);
  }
  function relayout() { twoLines(); geo = null; layout(); t3set(); updateBar(); }
  laptop.addEventListener && laptop.addEventListener("change", function () { show(now, { force: true }); relayout(); });
  t3mq.addEventListener && t3mq.addEventListener("change", relayout);
  twoLines();
  t3set();
  layout();
  window.addEventListener("resize", relayout, { passive: true });
  if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(relayout);
  window.addEventListener("load", relayout);
})();
