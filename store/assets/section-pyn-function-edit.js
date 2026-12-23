/* Section 6 · For every function (chunk 23c §5.6, §17 rows 1 and 2): the five days of a wedding on a timer.
   - PynMotion.cycle steps Haldi → Mehndi → Sangeet → Wedding → Reception → Haldi … every 2.5 s; a click, tap or arrow
     key on a day shows it and holds it 5 s, then the next day, then 2.5 s again. It waits (at most 5 s) only while the
     pointer rests on a piece chip's own heart or bag button, or while keyboard focus is inside the section; it runs only
     while the section is at least half in view on a visible tab, and never by itself under reduced motion.
   - The active stop's thin gold ring fills over the current wait (the cycle's progress callback).
   - A day change: the tinted mount crossfades (800 ms, CSS), the giant day word swaps letter by letter (each letter
     fades up 12 px, 24 ms apart), the new picture is drawn across the old one (520 ms, CSS).
   - T3, the hand-over into Decode: as the section scrolls away, its stage rises a little faster than the page (depth);
     Decode's own arrival does the rest (section-pyn-decode.js).
   - The day's motifs (marigold petals, a henna vine, rose petals, small gold lattice flowers, champagne flecks) drift
     near the screen's two edges on one particle canvas, behind the ambient arbiter; nothing in them reads as an eye.
   - Phones: a sideways swipe on the picture changes day (and holds it, like a tap). */
(function () {
  "use strict";
  var DAYS = ["haldi", "mehndi", "sangeet", "wedding", "reception"];
  var NAMES = ["Haldi", "Mehndi", "Sangeet", "Wedding", "Reception"];
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function $$(sel, scope) { return Array.prototype.slice.call((scope || document).querySelectorAll(sel)); }

  /* ---------- The day motifs, drawn once into small soft sprites (for a warm ivory ground) ---------- */
  function sprite(size, draw, blur) {
    var c = document.createElement("canvas"), s = Math.round(size * 1.5);
    c.width = c.height = s; var x = c.getContext("2d");
    if (blur && "filter" in x) x.filter = "blur(" + blur + "px)";
    x.translate(s / 2, s / 2); x.scale(s / 64, s / 64); draw(x);
    return c;
  }
  var ART = {
    haldi: function (x, v) {            // a marigold petal, frilled at its tip
      var g = x.createLinearGradient(0, -26, 0, 24);
      g.addColorStop(0, v ? "#F9C548" : "#F5A631"); g.addColorStop(1, v ? "#E38A1E" : "#D9661A");
      x.fillStyle = g; x.beginPath(); x.moveTo(0, 24);
      x.bezierCurveTo(-15, 12, -15, -14, -10, -22); x.quadraticCurveTo(-6, -27, -3, -22); x.quadraticCurveTo(0, -28, 3, -22);
      x.quadraticCurveTo(6, -27, 10, -22); x.bezierCurveTo(15, -14, 15, 12, 0, 24); x.fill();
      x.strokeStyle = "rgba(150,70,10,.45)"; x.lineWidth = 1.2; x.beginPath(); x.moveTo(0, 20); x.quadraticCurveTo(-2, 0, 0, -18); x.stroke();
    },
    mehndi: function (x, v) {           // a henna vine: one curling tendril with small filled leaves (no dots, no marks inside)
      var ink = v ? "#6C5A26" : "#5E6A2C";
      x.strokeStyle = ink; x.fillStyle = ink; x.lineWidth = 1.8; x.lineCap = "round"; x.lineJoin = "round";
      x.beginPath(); x.moveTo(-26, 26); x.bezierCurveTo(-10, 18, -16, -2, 0, -6); x.bezierCurveTo(14, -10, 10, -26, 22, -26);
      x.bezierCurveTo(30, -26, 31, -15, 24, -15); x.bezierCurveTo(19, -15, 18, -21, 22.5, -21.5); x.stroke();
      x.beginPath(); x.moveTo(-6, 0); x.bezierCurveTo(-13, -8, -8, -18, -2, -16); x.bezierCurveTo(1, -15, 1, -11, -2, -11); x.stroke();
      function leaf(px, py, a, l) {
        x.save(); x.translate(px, py); x.rotate(a); x.globalAlpha = .85; x.beginPath(); x.moveTo(0, 0);
        x.bezierCurveTo(l * .3, -l * .36, l * .75, -l * .3, l, 0); x.bezierCurveTo(l * .7, l * .22, l * .3, l * .26, 0, 0); x.fill(); x.restore();
      }
      leaf(-15, 18.5, -2.5, 13); leaf(-11, 9, .35, 12); leaf(4, -7.5, -2.1, 11); leaf(11, -17, .5, 10);
    },
    sangeet: function (x, v) {          // a rose petal
      var g = x.createRadialGradient(-4, -6, 2, 0, 0, 26);
      g.addColorStop(0, v ? "#F8C7CD" : "#F4B2BA"); g.addColorStop(.7, v ? "#E58C9B" : "#DC7286"); g.addColorStop(1, "#C95A70");
      x.fillStyle = g; x.beginPath(); x.moveTo(0, 22);
      x.bezierCurveTo(-26, 6, -22, -22, -6, -20); x.quadraticCurveTo(0, -14, 6, -20); x.bezierCurveTo(22, -22, 26, 6, 0, 22); x.fill();
      x.strokeStyle = "rgba(255,240,242,.55)"; x.lineWidth = 1.2; x.beginPath(); x.moveTo(-12, -12); x.quadraticCurveTo(-2, -4, 4, 12); x.stroke();
    },
    wedding: function (x, v) {          // a small lattice flower in gold, a crimson heart (on the ivory ground)
      x.strokeStyle = v ? "#A8823F" : "#B48E52"; x.lineWidth = 2;
      for (var k = 0; k < 4; k++) { x.save(); x.rotate(k * Math.PI / 2); x.beginPath(); x.ellipse(0, -13, 6.5, 12, 0, 0, 6.3); x.stroke(); x.restore(); }
      for (k = 0; k < 4; k++) { x.save(); x.rotate(Math.PI / 4 + k * Math.PI / 2); x.beginPath(); x.ellipse(0, -15, 3, 6, 0, 0, 6.3); x.stroke(); x.restore(); }
      x.fillStyle = "#9E1B32"; x.beginPath(); x.arc(0, 0, 3.8, 0, 6.3); x.fill();
    },
    reception: function (x, v) {        // a champagne fleck with a soft glow
      var g = x.createRadialGradient(0, 0, 0, 0, 0, 22);
      g.addColorStop(0, "rgba(255,246,220,1)"); g.addColorStop(.28, "rgba(214,178,112,.95)"); g.addColorStop(.6, "rgba(196,160,96,.3)"); g.addColorStop(1, "rgba(196,160,96,0)");
      x.fillStyle = g; x.beginPath(); x.arc(0, 0, 22, 0, 6.3); x.fill();
      if (v) { x.strokeStyle = "rgba(176,138,72,.9)"; x.lineWidth = 1.4; x.beginPath(); x.moveTo(0, -20); x.lineTo(0, 20); x.moveTo(-20, 0); x.lineTo(20, 0); x.stroke(); }
    }
  };
  var SIZE = { haldi: 30, mehndi: 42, sangeet: 30, wedding: 30, reception: 22 };
  var SPR = null;
  function sprites() {
    if (SPR) return SPR;
    SPR = {};
    DAYS.forEach(function (d) {
      SPR[d] = [0, 1].map(function (v) {
        return { far: sprite(SIZE[d], function (x) { ART[d](x, v); }, .5), near: sprite(SIZE[d] * 1.7, function (x) { ART[d](x, v); }, 2.2) };
      });
    });
    return SPR;
  }

  function setup(sec) {
    var grid = sec.querySelector(".pyn-fe__grid"), days = $$(".pyn-fe__day", sec), tabs = $$('[role="tab"]', sec);
    var tablist = sec.querySelector('[role="tablist"]'), bead = sec.querySelector(".pyn-fe__bead"), mounts = $$(".pyn-fe__m", sec);
    var canvas = sec.querySelector(".pyn-fe__petals"), nav = sec.querySelector(".pyn-fe__nav"), giant = sec.querySelector(".pyn-fe__giant");
    var run = sec.querySelector(".pyn-fe__timer .t-run"), stage = sec.querySelector(".pyn-fe__stage");
    if (!grid || !days.length || !tabs.length) return;
    var shown = 0, api = null;

    /* The other days' pictures come as the section nears, before their turn: one still waiting would be drawn across blank */
    var pics = $$(".pyn-fe__day img[loading]", sec);
    function fetchPics() { pics.forEach(function (i) { i.loading = "eager"; }); }
    if ("IntersectionObserver" in window) {
      var near = new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting; })) { near.disconnect(); fetchPics(); } }, { rootMargin: "700px 0px" });
      near.observe(sec);
    } else fetchPics();

    /* ---------- Showing a day ---------- */
    function placeBead() {
      if (!bead) return;
      var stop = tabs[shown].querySelector(".pyn-fe__stop"), tr = tablist.getBoundingClientRect(), sr = stop.getBoundingClientRect();
      tablist.style.setProperty("--bead-x", (sr.left + sr.width / 2 - tr.left) + "px");
      tablist.classList.add("is-measured");
    }
    function revealTab(smooth) {
      if (!nav || nav.scrollWidth - nav.clientWidth <= 1) return;
      var nr = nav.getBoundingClientRect(), tr = tabs[shown].getBoundingClientRect();
      nav.scrollTo({ left: Math.max(0, nav.scrollLeft + tr.left - nr.left - (nr.width - tr.width) / 2), behavior: smooth && !reduce ? "smooth" : "auto" });
    }
    function word(i) {
      if (!giant) return;
      var old = giant.querySelectorAll(".pyn-fe__w"), w = document.createElement("span");
      w.className = "pyn-fe__w" + (reduce ? "" : " is-new");
      NAMES[i].split("").forEach(function (ch, k) { var s = document.createElement("span"); s.textContent = ch; s.style.setProperty("--i", k); w.appendChild(s); });
      Array.prototype.forEach.call(old, function (o) {
        if (reduce) { o.remove(); return; }
        o.classList.remove("is-new"); o.classList.add("is-leaving");
        setTimeout(function () { o.remove(); }, 220);
      });
      giant.appendChild(w);
    }
    function show(i, dir) {
      if (i === shown) return;
      var prev = days[shown], next = days[i];
      dir = dir || 1;
      /* the incoming day starts on its side without a transition, then slides in */
      next.classList.add("no-t"); next.classList.remove("is-past", "is-next"); next.classList.add(dir > 0 ? "is-next" : "is-past");
      void next.offsetWidth; next.classList.remove("no-t");
      prev.classList.remove("is-on"); prev.classList.remove("is-next", "is-past"); prev.classList.add(dir > 0 ? "is-past" : "is-next"); prev.setAttribute("inert", "");
      next.classList.remove("is-next", "is-past"); next.classList.add("is-on"); next.removeAttribute("inert");
      shown = i;
      tabs.forEach(function (t, k) { t.setAttribute("aria-selected", k === i ? "true" : "false"); t.tabIndex = k === i ? 0 : -1; });
      mounts.forEach(function (m, k) { m.classList.toggle("is-on", k === i); });
      grid.setAttribute("data-day", DAYS[i]);
      word(i);
      placeBead(); revealTab(true);
      if (field && !running) { field.parts().forEach(function (p) { makeP(p, fw(), fh(), true); }); field.paintOnce(); }
    }
    function progress(p) { if (run) run.style.strokeDashoffset = String(100 - 100 * p); }

    if (window.PynMotion && window.PynMotion.cycle) {
      api = window.PynMotion.cycle(sec, {
        count: DAYS.length, step: 2500, hold: 5000, start: 0,
        rest: ".pyn-fe__pill .pn-heart, .pyn-fe__pill .pyn-bagbtn",
        show: function (i, o) { show(i, o && o.user ? userDir : 1); },
        progress: progress
      });
    }
    var userDir = 1;
    function choose(k) {
      k = ((k % DAYS.length) + DAYS.length) % DAYS.length;
      userDir = k > shown || (shown === DAYS.length - 1 && k === 0) ? 1 : -1;
      if (api) api.go(k); else show(k, userDir);
    }

    /* ---------- The day line (a tab list: arrows, Home, End) ---------- */
    tabs.forEach(function (t, k) {
      t.addEventListener("click", function () { choose(k); });
      t.addEventListener("keydown", function (e) {
        var to = null;
        if (e.key === "ArrowRight") to = shown + 1; else if (e.key === "ArrowLeft") to = shown - 1;
        else if (e.key === "Home") to = 0; else if (e.key === "End") to = DAYS.length - 1;
        if (to === null) return;
        e.preventDefault(); to = (to + DAYS.length) % DAYS.length; choose(to); tabs[to].focus({ preventScroll: true });
      });
    });

    /* ---------- Swipe on the picture (touch) ---------- */
    days.forEach(function (d) {
      var look = d.querySelector(".pyn-fe__look"), x0 = null, y0 = 0, dx = 0, lockAx = null, pid = null;
      if (!look) return;
      look.addEventListener("pointerdown", function (e) { if (e.pointerType === "mouse") return; x0 = e.clientX; y0 = e.clientY; dx = 0; lockAx = null; pid = e.pointerId; });
      look.addEventListener("pointermove", function (e) {
        if (x0 === null || e.pointerId !== pid) return;
        var mx = e.clientX - x0, my = e.clientY - y0;
        if (lockAx === null && (Math.abs(mx) > 8 || Math.abs(my) > 8)) lockAx = Math.abs(mx) > Math.abs(my) ? "x" : "y";
        if (lockAx === "x") dx = mx;
      });
      function end(e) {
        if (x0 === null || (e && e.pointerId !== pid)) return;
        var go = lockAx === "x" && Math.abs(dx) > 48 ? (dx < 0 ? 1 : -1) : 0;
        x0 = null; lockAx = null;
        if (go) choose(shown + go);
      }
      look.addEventListener("pointerup", end); look.addEventListener("pointercancel", end);
    });

    /* ---------- T3: the stage rises a little faster than the page as the section leaves (laptops) ---------- */
    if (window.PynMotion && window.PynMotion.scrub && !reduce) {
      window.PynMotion.scrub(sec, function (s) {
        var lift = window.innerWidth >= 900 ? Math.round(s.leave * 150) : 0;
        sec.style.setProperty("--lift", String(lift));
      });
    }

    /* ---------- The petals: the day's motifs drifting in the side space ---------- */
    var field = null, running = false;
    function fw() { return canvas ? canvas.getBoundingClientRect().width : 0; }
    function fh() { return canvas ? canvas.getBoundingClientRect().height : 0; }
    var laneCache = null;
    function sideLanes(w) {
      if (laneCache && laneCache.w === w) return laneCache.l;
      var cr = canvas.getBoundingClientRect(), head = sec.querySelector(".pyn-fe__head").getBoundingClientRect();
      var st = stage.getBoundingClientRect();
      var wordsL = head.left - cr.left;
      var l = [[0, Math.min(wordsL - 24, w * .1)], [Math.max(st.right - cr.left + 72, w * .9), w]].filter(function (r) { return r[1] - r[0] >= 32; })
        .map(function (r) { return [r[0] / w, r[1] / w]; });
      if (!l.length) l = [[0, .1], [.9, 1]];
      laneCache = { w: w, l: l };
      return l;
    }
    function makeP(p, w, h, first) {
      var spr = sprites(), kind = DAYS[shown], phone = window.innerWidth < 900;
      var lanes = phone ? [[0, .08], [.92, 1]] : sideLanes(w);
      var ln = lanes[p.i % lanes.length];
      p.kind = kind; p.v = Math.random() < .5 ? 0 : 1; p.near = Math.random() < .22;
      p.img = spr[kind][p.v][p.near ? "near" : "far"];
      p.s = (p.near ? SIZE[kind] * 1.7 : SIZE[kind]) * (.75 + Math.random() * .4);
      p.x = (ln[0] + Math.random() * (ln[1] - ln[0])) * w;
      p.y = first ? Math.random() * h : -40 - Math.random() * 60;
      p.vy = (kind === "reception" ? 10 : 18) + Math.random() * 16; if (p.near) p.vy *= 1.5;
      p.vx = (Math.random() < .5 ? -1 : 1) * (4 + Math.random() * 8);
      p.r = Math.random() * 6.3; p.vr = (Math.random() - .5) * (kind === "reception" ? .3 : 1.1);
      p.ph = Math.random() * 6.3; p.peak = p.near ? .42 : .78; p.a = first ? p.peak : 0;
    }
    if (canvas && window.PynAmbient && window.PynAmbient.field) {
      field = window.PynAmbient.field(canvas, {
        count: 8, phoneCount: 4,
        make: function (p, w, h, first) { makeP(p, w, h, first); },
        tick: function (p, dt, w, h) {
          if (p.kind !== DAYS[shown]) { p.a -= dt * 1.6; if (p.a <= 0) { makeP(p, w, h, false); p.y = Math.random() * h * .5; p.a = 0; } return true; }
          p.a = Math.min(p.peak, p.a + dt * .7);
          p.ph += dt * .8; p.y += p.vy * dt; p.x += (p.vx + Math.sin(p.ph) * 7) * dt; p.r += p.vr * dt;
          return p.y < h + 50;
        },
        paint: function (ctx, p) {
          ctx.globalAlpha = Math.max(0, p.a); ctx.translate(p.x, p.y); ctx.rotate(p.r);
          ctx.drawImage(p.img, -p.s / 2, -p.s / 2, p.s, p.s);
        }
      });
      field.paintOnce();
      if (window.PynAmbient.register) window.PynAmbient.register(sec, {
        start: function () { running = true; field.start(); },
        stop: function () { running = false; field.stop(); }
      });
    }

    /* ---------- Arrival and wiring ---------- */
    function arrived() { sec.classList.add("is-arrived"); }
    if (window.PynMotion && window.PynMotion.onArrive) window.PynMotion.onArrive(sec, arrived); else arrived();
    function measure() { placeBead(); revealTab(false); laneCache = null; if (field) field.resize(); }
    window.addEventListener("resize", measure);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
    /* the giant word as letters, so the first swap has letters to replace */
    if (giant) { var w0 = giant.querySelector(".pyn-fe__w"); if (w0) { w0.textContent = ""; NAMES[0].split("").forEach(function (ch, k) { var s = document.createElement("span"); s.textContent = ch; s.style.setProperty("--i", k); w0.appendChild(s); }); } }
    placeBead();
  }

  function init() { $$(".pyn-fe").forEach(setup); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
