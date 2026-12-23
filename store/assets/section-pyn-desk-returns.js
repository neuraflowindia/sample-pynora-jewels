/* Section · help-returns.html (chunk 28): two taps, one answer. The words are in the card's data (src/words/help.json).
   Days are Karnal's (PynHours). The first day counts as the day it came, so it can be exchanged until day 7. "Not here
   yet" has one answer whatever is wrong, so the second question rests until another day is tapped. A reason tapped before
   the day: one line under the reasons says the day is missing. */
(function () {
  "use strict";
  var card = document.querySelector("[data-dk-returns]"), U = window.PynUtil; if (!card || !U) return;
  var W = JSON.parse(card.getAttribute("data-dk-returns")), box = card.querySelector("[data-dkr-box]"), say = card.querySelector("[data-dkr-answer]"), string = card.querySelector(".dkr-string"), need = card.querySelector("[data-dkr-need]");
  var agos = Array.prototype.slice.call(card.querySelectorAll("[data-ago]")), whys = Array.prototype.slice.call(card.querySelectorAll("[data-why]"));
  var ago = null, why = null, last = "";
  function dayAt(n) {
    var k = window.PynHours ? window.PynHours.now().key.split("-") : new Date().toISOString().slice(0, 10).split("-");
    return new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short" }).format(new Date(Date.UTC(+k[0], k[1] - 1, +k[2] + n))).replace(",", "").replace("Sept", "Sep");
  }
  function p(cls, t) { return t ? '<p class="' + cls + '">' + U.esc(t) + "</p>" : ""; }
  function which() {
    if (ago === "x") return "late";
    if (ago === null || !why) return null;
    if (why === "loose") return "loose";
    var fault = why !== "mind" && why !== "size";
    if (why === "notas") return +ago > 7 ? "pastlook" : "look";   // "not as shown" has a last day; a hidden fault has none
    return +ago > 7 ? (why === "wrong" ? "pastwrong" : fault ? "pastfault" : "past") : (fault ? "fault" : "swap");
  }
  function draw() {
    agos.forEach(function (b) { var v = b.getAttribute("data-ago"); b.setAttribute("aria-pressed", String(v === ago)); b.classList.toggle("is-past", /^\d$/.test(ago || "") && +ago < 8 && +v < +ago); });
    whys.forEach(function (b) { b.disabled = ago === "x"; b.setAttribute("aria-pressed", String(ago !== "x" && b.getAttribute("data-why") === why)); });
    string.style.setProperty("--fill", /^[0-7]$/.test(ago || "") ? (ago / 7 * 100) + "%" : "0%");
    var ask = ago === null && why ? need.getAttribute("data-dkr-need") : ""; if (need.textContent !== ask) need.textContent = ask;
    var key = which(), left = "", html = "";
    card.setAttribute("data-step", key ? "done" : ago === null && !why ? "1" : "2");
    if (key === "swap") { var n = 7 - ago; left = (n > 1 ? W.left : n ? W.left1 : W.left0).replace("{n}", n).replace("{day}", dayAt(n)); }
    if (key) {
      var a = W.answers[key], sage = /^(swap|fault|look|pastfault|pastwrong|loose)$/.test(key);
      html = p("dkr-a__t", a.t) + p("dkr-a__left", left) + (key === "swap" ? p("dkr-a__n is-first", a.note) : "") + p("dkr-a__p", a.p) + (key === "swap" ? "" : p("dkr-a__n", a.note));
      if (a.btn) html += '<a class="pyn-btn ' + (sage ? "pyn-btn--ivory" : "pyn-btn--crimson") + '" target="_blank" rel="noopener" href="' +
        U.esc(U.waUrl(a.wa.replace("{date}", (/^\d$/.test(ago) ? dayAt(-ago) : "")).replace("{why}", W.says[why] || ""))) + '"><svg class="pyn-ico pyn-ico--fill" aria-hidden="true"><use href="#i-wa"/></svg>' + U.esc(a.btn) + "</a>";
      if (a.link) html += '<a class="pyn-btn pyn-btn--line-dark" href="' + a.link[1] + '">' + U.esc(a.link[0]) + "</a>";
      box.setAttribute("data-tone", sage ? "yes" : /^past/.test(key) ? "no" : "late");
    } else box.setAttribute("data-tone", "rest");
    if (last === html) return;
    last = html; say.innerHTML = html; say.classList.remove("is-new"); void say.offsetWidth; say.classList.add("is-new");
    if (key && window.matchMedia("(max-width: 899px)").matches && box.getBoundingClientRect().bottom > window.innerHeight)
      window.scrollTo({ top: window.scrollY + box.getBoundingClientRect().bottom - window.innerHeight + 16, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }
  agos.forEach(function (b) { b.addEventListener("click", function () { ago = b.getAttribute("data-ago"); draw(); }); });
  whys.forEach(function (b) { b.addEventListener("click", function () { why = b.getAttribute("data-why"); draw(); }); });
  draw();
})();
