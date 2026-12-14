/* Pynora · Crimson & Sage · the look's behaviour on the sheet.
   1 frames: one SVG drawn over every .pn-pic (outer gold line, inner hairline, milgrain beads, inset line, glint),
     following its real corners (rounded, arched or round), redrawn on resize and whenever a pick re-dresses the sheet;
   2 the three zoom options; 3 the three Decode options; 4 small interactions; 5 motion frames that need script. */
(function () {
  "use strict";
  var root = document.documentElement;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var SVGNS = "http://www.w3.org/2000/svg";
  function $$(sel, scope) { return Array.prototype.slice.call((scope || document).querySelectorAll(sel)); }
  function px(v, w) { v = (v || "").trim(); if (!v) return 0; if (v.indexOf("%") > -1) return parseFloat(v) / 100 * w; return parseFloat(v) || 0; }

  /* ---------------------------------------------------------------- 1. Frames */
  function roundedPath(w, h, i, rt, rb) {
    var x0 = i, y0 = i, x1 = w - i, y1 = h - i, hw = (x1 - x0) / 2;
    rt = Math.max(0, Math.min(rt - i, hw, (y1 - y0) / 2));
    rb = Math.max(0, Math.min(rb - i, hw, (y1 - y0) / 2));
    var d = "M" + x0 + " " + (y0 + rt);
    d += rt ? " A" + rt + " " + rt + " 0 0 1 " + (x0 + rt) + " " + y0 : "";
    d += " L" + (x1 - rt) + " " + y0;
    d += rt ? " A" + rt + " " + rt + " 0 0 1 " + x1 + " " + (y0 + rt) : "";
    d += " L" + x1 + " " + (y1 - rb);
    d += rb ? " A" + rb + " " + rb + " 0 0 1 " + (x1 - rb) + " " + y1 : "";
    d += " L" + (x0 + rb) + " " + y1;
    d += rb ? " A" + rb + " " + rb + " 0 0 1 " + x0 + " " + (y1 - rb) : "";
    return d + " Z";
  }
  function drawFrame(pic) {
    var w = pic.offsetWidth, h = pic.offsetHeight;
    if (!w || !h) return;
    var cs = getComputedStyle(pic);
    var rt = px(cs.borderTopLeftRadius.split(" ")[0], w);
    var rb = px(cs.borderBottomLeftRadius.split(" ")[0], w);
    if (cs.borderTopLeftRadius.indexOf("%") > -1) rt = w / 2;
    if (cs.borderBottomLeftRadius.indexOf("%") > -1) rb = w / 2;
    var mount = parseFloat(cs.getPropertyValue("--fm-mount")) || 0;
    var svg = pic.querySelector(":scope > .pn-fsvg");
    if (!svg) {
      svg = document.createElementNS(SVGNS, "svg");
      svg.setAttribute("class", "pn-fsvg");
      svg.setAttribute("aria-hidden", "true");
      var gid = "pg" + (++gradN);
      svg.innerHTML = "<defs><linearGradient id=\"" + gid + "\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#E2C78E\"/>" +
        "<stop offset=\".45\" stop-color=\"#B48E52\"/><stop offset=\"1\" stop-color=\"#8C6A35\"/></linearGradient></defs>";
      ["fo", "fi", "fb", "fx", "fg"].forEach(function (c) {
        var p = document.createElementNS(SVGNS, "path");
        p.setAttribute("class", c);
        if (c === "fo" || c === "fg") p.setAttribute("pathLength", "100");
        if (c === "fo" || c === "fi" || c === "fb") p.setAttribute("stroke", "url(#" + gid + ")");
        svg.appendChild(p);
      });
      var fc = document.createElementNS(SVGNS, "g"); fc.setAttribute("class", "fc"); fc.setAttribute("stroke", "url(#" + gid + ")");
      svg.appendChild(fc);
      pic.appendChild(svg);
    }
    svg.setAttribute("viewBox", "0 0 " + w + " " + h);
    var outer = roundedPath(w, h, 0.5, rt, rb);
    svg.querySelector(".fo").setAttribute("d", outer);
    svg.querySelector(".fg").setAttribute("d", outer);
    svg.querySelector(".fi").setAttribute("d", roundedPath(w, h, Math.max(mount - 0.5, 0.5), rt, rb));
    svg.querySelector(".fb").setAttribute("d", roundedPath(w, h, mount ? mount / 2 + 0.6 : 2.6, rt, rb));
    svg.querySelector(".fx").setAttribute("d", roundedPath(w, h, 7.5, rt, rb));
    /* Corner sprigs: on feature pictures and pictures at least 170 px wide; never on round medallions */
    var fc = svg.querySelector(".fc"), round = rb >= w / 2 - 1;
    if ((pic.classList.contains("is-feature") || w >= 170 || pic.closest(".pn-zoomcorner")) && !round) {
      var size = pic.classList.contains("is-feature") ? 15 : 12, k = size / 11;
      var inset = (mount ? mount : 8) + 1, rr = Math.max(0, rb - (mount ? mount : 8));
      var o = inset + rr * 0.29 + 0.5, arch = rt >= w / 2 - 1;
      var corners = [[o, o, 1, 1, "t"], [w - o, o, -1, 1, "t"], [w - o, h - o, -1, -1, "b"], [o, h - o, 1, -1, "b"]];
      var html = "";
      corners.forEach(function (c) {
        if (arch && c[4] === "t") return;
        var tr = "translate(" + c[0] + " " + c[1] + ") scale(" + (c[2] * k) + " " + (c[3] * k) + ")";
        html += "<g transform=\"" + tr + "\">" + SPRIG_HALO + SPRIG + "</g>";
      });
      fc.innerHTML = html;
    } else { fc.innerHTML = ""; }
  }
  var gradN = 0;
  var SPRIG_D = "M0 0C4 .6 7.6 1.8 10.6 4.4M0 0C.6 4 1.8 7.6 4.4 10.6M1.4 1.4C4.8 1.9 6.9 3.9 7.4 7.4 3.9 6.9 1.9 4.8 1.4 1.4Z";
  var SPRIG_HALO = "<path d=\"" + SPRIG_D + "\" stroke=\"#FFFBF0\" stroke-opacity=\".55\" stroke-width=\"2.6\" vector-effect=\"non-scaling-stroke\"/>";
  var SPRIG = "<path d=\"" + SPRIG_D + "\" vector-effect=\"non-scaling-stroke\"/><circle class=\"fcb\" cx=\"9.4\" cy=\"9.4\" r=\"1.15\" vector-effect=\"non-scaling-stroke\"/>";
  var pics = $$(".pn-pic");
  function drawAll() { pics.forEach(drawFrame); }
  if ("ResizeObserver" in window) {
    var ro = new ResizeObserver(function (entries) { entries.forEach(function (e) { drawFrame(e.target); }); });
    pics.forEach(function (p) { ro.observe(p); });
  }
  new MutationObserver(function () { requestAnimationFrame(drawAll); }).observe(root, { attributes: true, attributeFilter: ["class"] });
  drawAll();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(drawAll);
  window.addEventListener("load", drawAll);

  /* The glint: a short highlight travels once along the outer gold line */
  function glint(pic) {
    var g = pic && pic.querySelector(".pn-fsvg .fg");
    if (!g || reduce || !g.animate) return;
    if (g._run) return;
    g._run = true;
    var a = g.animate([
      { strokeDashoffset: 11, opacity: 0 }, { strokeDashoffset: -4, opacity: 1, offset: .12 },
      { strokeDashoffset: -78, opacity: 1, offset: .86 }, { strokeDashoffset: -89, opacity: 0 }
    ], { duration: 1100, easing: "cubic-bezier(.45,.05,.55,.95)" });
    a.onfinish = a.oncancel = function () { g._run = false; };
  }
  window.PynoraGlint = glint;
  $$("[data-glint]").forEach(function (el) {
    var pic = el.classList.contains("pn-pic") ? el : el.querySelector(".pn-pic");
    el.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") glint(pic); });
    el.addEventListener("focusin", function () { glint(pic); });
  });
  /* The resting glint: once every few seconds on one feature picture, only while it is in view and the tab is shown */
  $$("[data-rest-glint]").forEach(function (pic) {
    if (reduce) return;
    var visible = false, timer = null;
    function tick() { if (visible && !document.hidden) glint(pic); }
    function start() { if (!timer) { timer = setInterval(tick, 6500); setTimeout(tick, 900); } }
    function stop() { clearInterval(timer); timer = null; }
    new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (visible) start(); else stop(); }, { threshold: .4 }).observe(pic);
    document.addEventListener("visibilitychange", function () { if (document.hidden) stop(); else if (visible) start(); });
  });

  /* ---------------------------------------------------------------- 2. Zoom */
  function imgOf(pic) { return pic.querySelector(".pn-img"); }
  function rel(pic, e) {
    var img = imgOf(pic), r = img.getBoundingClientRect();
    return { x: Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), y: Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)), r: r };
  }
  function setLens(lens, img, fx, fy, zoom) {
    var L = lens.offsetWidth || 150, r = img.getBoundingClientRect();
    lens.style.backgroundImage = "url(\"" + (img.currentSrc || img.src) + "\")";
    lens.style.backgroundSize = (r.width * zoom) + "px " + (r.height * zoom) + "px";
    lens.style.backgroundPosition = (-(fx * r.width * zoom - L / 2)) + "px " + (-(fy * r.height * zoom - L / 2)) + "px";
  }
  /* A: the round loupe follows the pointer; on a phone a tap sets it (above the finger), a tap outside clears it */
  $$("[data-zoom='loupe']").forEach(function (wrap) {
    var pic = wrap.querySelector(".pn-pic"), img = imgOf(pic), Z = 2.4;
    var lens = document.createElement("div"); lens.className = "pn-loupe"; lens.setAttribute("aria-hidden", "true"); wrap.appendChild(lens);
    function place(e, lift) {
      var p = rel(pic, e), wr = wrap.getBoundingClientRect(), L = lens.offsetWidth || 150;
      lens.style.left = (e.clientX - wr.left - L / 2) + "px";
      lens.style.top = (e.clientY - wr.top - L / 2 - (lift ? L * .62 : 0)) + "px";
      setLens(lens, img, p.x, p.y, Z);
      lens.classList.add("is-on");
    }
    pic.addEventListener("pointermove", function (e) { if (e.pointerType === "mouse") place(e, false); });
    pic.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") lens.classList.remove("is-on"); });
    pic.addEventListener("pointerup", function (e) { if (e.pointerType !== "mouse") place(e, true); });
    document.addEventListener("pointerdown", function (e) { if (e.pointerType !== "mouse" && !wrap.contains(e.target)) lens.classList.remove("is-on"); });
  });
  /* B: a framed detail panel beside the picture; a light box marks where it looks */
  $$("[data-zoom='side']").forEach(function (wrap) {
    var pic = wrap.querySelector(".pn-pic"), img = imgOf(pic), Z = 2.6;
    var panel = document.createElement("div"); panel.className = "pn-sidezoom"; panel.setAttribute("aria-hidden", "true"); wrap.appendChild(panel);
    var box = document.createElement("div"); box.className = "pn-sidebox"; box.setAttribute("aria-hidden", "true"); wrap.appendChild(box);
    function show(e) {
      var p = rel(pic, e), wr = wrap.getBoundingClientRect(), P = panel.offsetWidth;
      var bw = P / Z, ir = p.r;
      var bx = Math.max(ir.left, Math.min(ir.right - bw, e.clientX - bw / 2)), by = Math.max(ir.top, Math.min(ir.bottom - bw, e.clientY - bw / 2));
      box.style.width = box.style.height = bw + "px";
      box.style.left = (bx - wr.left) + "px"; box.style.top = (by - wr.top) + "px";
      panel.style.backgroundImage = "url(\"" + (img.currentSrc || img.src) + "\")";
      panel.style.backgroundSize = (ir.width * Z) + "px " + (ir.height * Z) + "px";
      panel.style.backgroundPosition = (-(bx - ir.left) * Z) + "px " + (-(by - ir.top) * Z) + "px";
      panel.classList.add("is-on"); box.classList.add("is-on");
    }
    function hide() { panel.classList.remove("is-on"); box.classList.remove("is-on"); }
    pic.addEventListener("pointermove", function (e) { if (e.pointerType === "mouse") show(e); });
    pic.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") hide(); });
    pic.addEventListener("pointerup", function (e) { if (e.pointerType !== "mouse") show(e); });
    document.addEventListener("pointerdown", function (e) { if (e.pointerType !== "mouse" && !wrap.contains(e.target)) hide(); });
  });
  /* C: the picture itself zooms inside its frame, towards the pointer; a tap toggles it on a phone */
  $$("[data-zoom='inframe']").forEach(function (wrap) {
    var pic = wrap.querySelector(".pn-pic"), img = imgOf(pic);
    pic.classList.add("pn-inzoom");
    var clip = document.createElement("span");
    clip.className = "pn-clip";
    img.parentNode.insertBefore(clip, img); clip.appendChild(img);
    function aim(e) { var p = rel(pic, e); img.style.setProperty("--zx", (p.x * 100) + "%"); img.style.setProperty("--zy", (p.y * 100) + "%"); }
    pic.addEventListener("pointermove", function (e) { if (e.pointerType === "mouse") { aim(e); pic.classList.add("is-on"); } });
    pic.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") pic.classList.remove("is-on"); });
    pic.addEventListener("pointerup", function (e) { if (e.pointerType !== "mouse") { aim(e); pic.classList.toggle("is-on"); } });
  });

  /* ---------------------------------------------------------------- 3. Decode */
  var POINTS = [
    { x: 49, y: 30.5, t: "The centre stone", d: "One large square polki-style stone in a raised kundan-style setting.", s: "Square, polki-style", c: "Centre stone" },
    { x: 75.5, y: 16.5, t: "Set by hand", d: "Every stone is pressed into its gold-tone setting by hand.", s: "Each stone pressed in", c: "Set by hand" },
    { x: 21.5, y: 37.5, t: "Emerald-green drops", d: "Green glass drops, each under a small ruby-red bead.", s: "Under ruby-red beads", c: "Green drops" },
    { x: 25.6, y: 17.5, t: "Shell pearls", d: "Small shell pearls sit between the top stones.", s: "Between the top stones", c: "Shell pearls" },
    { x: 17.5, y: 62, t: "Earrings to match", d: "Two earrings made in the same setting, to wear with the set.", s: "In the same setting", c: "Earrings to match" }
  ];
  function makePins(wrap, onPick) {
    var pic = wrap.querySelector(".pn-pic");
    return POINTS.map(function (pt, i) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "pn-pin"; b.textContent = String(i + 1);
      b.setAttribute("aria-label", (i + 1) + ". " + pt.t); b.setAttribute("aria-pressed", "false");
      b.style.left = "calc(var(--fm-mount) + (100% - 2 * var(--fm-mount)) * " + (pt.x / 100) + ")";
      b.style.top = "calc(var(--fm-mount) + (100% - 2 * var(--fm-mount)) * " + (pt.y / 100) + ")";
      b.addEventListener("click", function () { onPick(i); });
      if (canHover) b.addEventListener("pointerenter", function () { onPick(i); });
      pic.appendChild(b);
      return b;
    });
  }
  /* A: pins and a list; either one lights the other */
  $$("[data-decode='list']").forEach(function (box) {
    var wrap = box.querySelector(".pn-zoomwrap"), list = box.querySelector(".pn-dlist"), items = [];
    var pins = makePins(wrap, pick);
    POINTS.forEach(function (pt, i) {
      var li = document.createElement("li");
      li.innerHTML = "<span class=\"pn-n\">" + (i + 1) + "</span><b></b><span></span>";
      li.children[1].textContent = pt.t; li.children[2].textContent = pt.d;
      li.addEventListener("click", function () { pick(i); });
      if (canHover) li.addEventListener("pointerenter", function () { pick(i); });
      list.appendChild(li); items.push(li);
    });
    function pick(i) {
      pins.forEach(function (p, k) { p.setAttribute("aria-pressed", k === i ? "true" : "false"); });
      items.forEach(function (li, k) { li.classList.toggle("is-on", k === i); });
    }
    pick(0);
  });
  /* B: a loupe rests on the chosen point; the note under the picture tells it */
  $$("[data-decode='loupe']").forEach(function (box) {
    var wrap = box.querySelector(".pn-zoomwrap"), pic = wrap.querySelector(".pn-pic"), img = imgOf(pic);
    var note = box.querySelector(".pn-dnote"), nav = box.querySelector(".pn-dnav"), Z = 2.7, cur = -1;
    var lens = document.createElement("div"); lens.className = "pn-loupe"; lens.style.setProperty("--loupe", "118px"); lens.setAttribute("aria-hidden", "true");
    wrap.appendChild(lens);
    var pins = makePins(wrap, pick), navBtns = [];
    POINTS.forEach(function (pt, i) {
      var b = document.createElement("button"); b.type = "button"; b.textContent = String(i + 1);
      b.setAttribute("aria-label", "Point " + (i + 1) + ": " + pt.t); b.setAttribute("aria-pressed", "false");
      b.addEventListener("click", function () { pick(i); }); nav.appendChild(b); navBtns.push(b);
    });
    function pick(i) {
      if (i === cur) return; cur = i;
      var pt = POINTS[i], ir = img.getBoundingClientRect(), wr = wrap.getBoundingClientRect(), L = 118;
      var cx = ir.left - wr.left + ir.width * pt.x / 100, cy = ir.top - wr.top + ir.height * pt.y / 100;
      var lx = Math.max(-8, Math.min(wr.width - L + 8, cx - L / 2)), ly = Math.max(-8, cy - L - 22);
      if (ly < 0) ly = Math.min(wr.height - L + 8, cy + 22);
      lens.classList.remove("is-on"); void lens.offsetWidth;
      lens.style.left = lx + "px"; lens.style.top = ly + "px";
      setLens(lens, img, pt.x / 100, pt.y / 100, Z);
      lens.classList.add("is-on");
      pins.forEach(function (p, k) {
        p.setAttribute("aria-pressed", k === i ? "true" : "false");
        var px2 = ir.left - wr.left + ir.width * POINTS[k].x / 100, py2 = ir.top - wr.top + ir.height * POINTS[k].y / 100;
        var dx = px2 - (lx + L / 2), dy = py2 - (ly + L / 2);
        p.classList.toggle("is-under", k !== i && Math.sqrt(dx * dx + dy * dy) < L / 2 + 14);
      });
      navBtns.forEach(function (p, k) { p.setAttribute("aria-pressed", k === i ? "true" : "false"); });
      note.innerHTML = "<span class=\"pn-k\"></span><b></b><p></p>";
      note.children[0].textContent = (i + 1) + " of " + POINTS.length; note.children[1].textContent = pt.t; note.children[2].textContent = pt.d;
    }
    function first() { cur = -1; pick(0); }
    if (img.complete) requestAnimationFrame(first); else img.addEventListener("load", first);
    window.addEventListener("resize", function () { var c = cur; cur = -1; pick(c < 0 ? 0 : c); });
    new MutationObserver(function () { var c = cur; cur = -1; requestAnimationFrame(function () { pick(c < 0 ? 0 : c); }); }).observe(root, { attributes: true, attributeFilter: ["class"] });
  });
  /* C: drawn callouts: fine gold leader lines from each point to its words beside the picture */
  $$("[data-decode='callouts']").forEach(function (box) {
    var wrap = box.querySelector(".pn-zoomwrap"), img = imgOf(wrap), leads = box.querySelector(".pn-leads"), labels = [];
    var order = [1, 3, 0, 2, 4];   /* top to bottom on the right */
    order.forEach(function (i) {
      var d = document.createElement("div"); d.className = "pn-cl is-r";
      d.innerHTML = "<b></b>"; d.children[0].textContent = POINTS[i].c;
      box.appendChild(d); labels.push({ el: d, i: i });
    });
    function layout() {
      var br = box.getBoundingClientRect(), ir = img.getBoundingClientRect();
      if (!ir.width) return;
      var colX = ir.right - br.left + 22, slot = ir.height / labels.length;
      leads.setAttribute("viewBox", "0 0 " + br.width + " " + br.height);
      var out = "";
      labels.forEach(function (l, k) {
        var pt = POINTS[l.i], x = ir.left - br.left + ir.width * pt.x / 100, y = ir.top - br.top + ir.height * pt.y / 100;
        var ty = ir.top - br.top + slot * k + slot * .5;
        l.el.style.left = colX + "px"; l.el.style.top = (ty - 11) + "px"; l.el.style.width = Math.max(90, br.width - colX - 2) + "px";
        var ex = colX - 6, ey = ty;
        var mx = ir.right - br.left + 8;
        out += "<path d=\"M" + x + " " + y + " L" + mx + " " + ey + " L" + ex + " " + ey + "\"/><circle cx=\"" + x + "\" cy=\"" + y + "\" r=\"3.2\"/>";
      });
      leads.innerHTML = out;
    }
    if (img.complete) layout(); else img.addEventListener("load", layout);
    window.addEventListener("resize", layout);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
    new MutationObserver(function () { requestAnimationFrame(layout); }).observe(root, { attributes: true, attributeFilter: ["class"] });
  });

  /* ---------------------------------------------------------------- 4. Small interactions */
  $$(".pn-heart").forEach(function (h) {
    h.addEventListener("click", function () {
      var on = h.getAttribute("aria-pressed") !== "true";
      h.setAttribute("aria-pressed", on ? "true" : "false");
      h.setAttribute("aria-label", on ? "Saved to your wishlist" : "Save to your wishlist");
      if (on && !reduce) { h.classList.remove("is-blooming"); void h.offsetWidth; h.classList.add("is-blooming"); }
    });
  });
  $$("[data-add]").forEach(function (btn) {
    var label = btn.querySelector(".pn-blabel"), count = document.getElementById(btn.getAttribute("data-add")), n = 0, t;
    btn.addEventListener("click", function () {
      n += 1; if (count) { count.textContent = String(n); count.parentNode.classList.add("has-items"); }
      clearTimeout(t); label.textContent = "Added to bag"; btn.classList.add("is-added");
      t = setTimeout(function () { label.textContent = "Add to bag"; btn.classList.remove("is-added"); }, 1800);
    });
  });
  $$(".pn-chips").forEach(function (g) {
    var chips = $$(".pn-chip", g);
    chips.forEach(function (c) { c.addEventListener("click", function () { chips.forEach(function (o) { o.setAttribute("aria-pressed", o === c ? "true" : "false"); }); }); });
  });
  $$(".pn-qty").forEach(function (q) {
    var out = q.querySelector("output"), b = q.querySelectorAll("button");
    function set(v) { v = Math.max(1, Math.min(9, v)); out.textContent = String(v); b[0].disabled = v === 1; }
    b[0].addEventListener("click", function () { set(+out.textContent - 1); });
    b[1].addEventListener("click", function () { set(+out.textContent + 1); });
    set(1);
  });
  /* The pincode field: digits only, checked as you type; no error before it is touched */
  var OK = "<svg viewBox=\"0 0 16 16\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M3 8.5l3 3 7-7\"/></svg>";
  var ERR = "<svg viewBox=\"0 0 16 16\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.5\" stroke-linecap=\"round\"><circle cx=\"8\" cy=\"8\" r=\"6.3\"/><path d=\"M8 4.8v3.8M8 11.2v.1\"/></svg>";
  $$("[data-pincode]").forEach(function (f) {
    var input = f.querySelector("input"), msg = f.querySelector(".pn-msg"), touched = false;
    function check() {
      var v = input.value.replace(/\D/g, "").slice(0, 6);
      if (v !== input.value) input.value = v;
      if (v.length === 6) {
        f.dataset.state = "ok";
        msg.innerHTML = OK + "<span></span>"; msg.lastChild.textContent = "We deliver to " + v + " · usually 3–5 days.";
      } else if (touched && v.length) {
        f.dataset.state = "error"; msg.innerHTML = ERR + "<span>Enter a 6-digit pincode.</span>";
      } else { f.dataset.state = ""; msg.textContent = ""; }
    }
    input.addEventListener("input", check);
    input.addEventListener("blur", function () { touched = true; check(); });
  });

  /* The title block's example reply: three picks, as a short real reply would name them (the full line is under "Your picks") */
  var ex = document.getElementById("reply-example"), line = document.getElementById("pick-line");
  if (ex && line) ex.textContent = line.textContent.split(", ").filter(function (c) { return c.indexOf("Palette") !== 0; }).slice(0, 3).join(", ");

  /* ---------------------------------------------------------------- 5. Motion frames that need script */
  /* T2: the lattice bloom fills its screen with cells once, at load */
  $$("[data-bloom]").forEach(function (layer) {
    var cols = 5, rows = 10, html = "";
    for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) {
      html += "<span style=\"--c:" + c + ";--r:" + r + "\"><svg class=\"pn-motif\" viewBox=\"0 0 1 1\"><use class=\"ma\" href=\"#m-lat\"/><use class=\"mb\" href=\"#m-fan\"/><use class=\"mc\" href=\"#m-kairi\"/></svg></span>";
    }
    layer.innerHTML = html;
  });
  /* A4: the Decode pins pop in turn; the first gives one navy ring */
  $$("[data-pins-frame]").forEach(function (fig) {
    var pic = fig.querySelector(".pn-pic");
    POINTS.forEach(function (pt, i) {
      var b = document.createElement("span"); b.className = "pn-pin pn-pin--static"; b.textContent = String(i + 1); b.setAttribute("aria-hidden", "true");
      b.style.left = "calc(var(--fm-mount) + (100% - 2 * var(--fm-mount)) * " + (pt.x / 100) + ")";
      b.style.top = "calc(var(--fm-mount) + (100% - 2 * var(--fm-mount)) * " + (pt.y / 100) + ")";
      b.style.setProperty("--i", i); pic.appendChild(b);
    });
  });
})();
