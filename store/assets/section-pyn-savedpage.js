/* Pynora store · the saved pieces' page (chunk 28). Hangs PynStore.saved() on the ribbon, as many to a row as fit, draws
   the ribbon's wave for the screen's width and sets each card where the ribbon runs. "Send my list" opens WhatsApp with
   the list and no number, so she picks Mummy or a friend herself; "Try these on in Karnal" is the try-on sheet, which
   already holds the saved pieces. A piece taken off can be pinned again. A piece that has sold stays on the ribbon but out
   of the sum: a jewel offers "Want one made for you?" (made-for-you.html?piece=…) in place of Add to bag, a bag or a box Divi's WhatsApp. */
(function () {
  "use strict";
  var Store = window.PynStore, U = window.PynUtil, sec = document.querySelector("[data-sp]");
  if (!Store || !U || !sec) return;
  var rows = sec.querySelector("[data-sp-rows]"), sum = sec.querySelector("[data-sp-sum]"), send = sec.querySelector("[data-sp-send]"), goneBox = sec.querySelector("[data-sp-gone]");
  var esc = U.esc, known = [], gone = null, cols = 0, NS = "http://www.w3.org/2000/svg", io = null;
  var WORDS = ["", "One piece", "Two pieces", "Three pieces", "Four pieces", "Five pieces", "Six pieces", "Seven pieces", "Eight pieces", "Nine pieces"];
  var FEW = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
  function ico(n) { return '<svg class="pyn-ico" aria-hidden="true"><use href="#i-' + n + '"/></svg>'; }

  function card(p, i) {
    var name = esc(p.name), her = Store.hers(p), size = p.soldOut ? '<span class="pyn-sp__size pyn-sp__sold">Sold</span>' : her ? '<span class="pyn-sp__size">Size ' + esc(her) + "</span>" : "";
    return '<div class="pyn-sp__card' + (known.indexOf(p.id) === -1 ? " is-new" : "") + '" role="listitem" data-id="' + esc(p.id) + '" style="--i:' + (i % 10) + '"><span class="pyn-sp__pin" aria-hidden="true"></span>' +
      '<a class="pyn-sp__pic" href="' + esc(p.url) + '" tabindex="-1" aria-hidden="true"><img class="pyn-sp__img" src="assets/pyn-' + esc(p.img) + '-400.webp" width="400" height="500" alt="" loading="' + (i < 5 ? "eager" : "lazy") + '" decoding="async"></a>' +
      '<button class="pn-heart pyn-sp__heart" type="button" aria-pressed="true" data-save="' + esc(p.id) + '" aria-label="Take ' + name + ' off your list">' + ico("heart") + "</button>" +
      '<a class="pyn-sp__name" href="' + esc(p.url) + '">' + name + '</a><span class="pyn-sp__foot"><span class="pyn-price">' + Store.cost(p) + "</span>" + size + "</span>" +
      (p.soldOut ? '<a class="pyn-btn pyn-btn--ivory pyn-sp__make" ' + (/^(bags|gifts|decor|thing)$/.test(p.kind) ? 'href="' + esc(U.waUrl("Hi Divi, the " + p.name + " is sold. Will there be another?\n" + U.pieceLink(p))) + '" target="_blank" rel="noopener">Ask Divi' : 'href="' + "made-for-you.html?piece=" + esc(p.id) + '">Want one made for you?') + "</a>" : '<button class="pyn-btn pyn-btn--crimson pyn-bagbtn pyn-sp__add" type="button" data-add="' + esc(p.id) + '" aria-label="Add to bag: ' + name + '">' + ico("bag") + "Add to bag</button>") + "</div>";
  }
  function perRow() { var w = sec.clientWidth; return w < 900 ? 2 : w < 1100 ? 3 : w < 1500 ? 4 : 5; }
  /* six pieces hang four and two, never five and one alone */
  function share(n) { var k = perRow(); while (k > 3 && n > k && n % k && n % k < k / 2) k--; return k; }

  /* ---------- The ribbon: one wave per row, drawn at the screen's own width ---------- */
  function ribbon(row, n) {
    var W = sec.clientWidth; if (!W) return;
    var A = W < 900 ? 6 : 11, len = W < 900 ? 420 : 760, ph = n * 1.9 + .5, mid = W < 900 ? 34 : 44, thick = W < 900 ? 24 : 32;
    function y(x) { return mid + A * Math.sin((x / len) * 2 * Math.PI + ph) + A * .35 * Math.sin((x / len) * 4.6 * Math.PI + ph * 2); }
    var d = "", x; for (x = -20; x <= W + 20; x += 14) d += (d ? "L" : "M") + x + " " + y(x).toFixed(1);
    var svg = row.querySelector(".pyn-sp__ribbon"), id = "sp-silk-" + n + (row.closest("[data-empty]") ? "e" : "");
    if (!svg) { svg = document.createElementNS(NS, "svg"); svg.setAttribute("class", "pyn-sp__ribbon"); svg.setAttribute("aria-hidden", "true"); row.insertBefore(svg, row.firstChild); }
    svg.innerHTML = '<defs><linearGradient id="' + id + '" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="' + len / 2 + '" y2="30" spreadMethod="repeat"><stop offset="0" stop-color="#E9CF9E"/><stop offset=".22" stop-color="#FFF3D6"/><stop offset=".45" stop-color="#E3C48D"/><stop offset=".62" stop-color="#C9A265"/><stop offset=".8" stop-color="#F6E0B4"/><stop offset="1" stop-color="#E9CF9E"/></linearGradient></defs>' +
      '<path d="' + d + '" stroke="#1C2618" stroke-opacity=".28" stroke-width="' + thick + '" transform="translate(0 9)"/><path d="' + d + '" stroke="#8C6A35" stroke-width="' + (thick + 1.5) + '"/><path d="' + d + '" stroke="url(#' + id + ')" stroke-width="' + thick + '"/>' +
      '<path d="' + d + '" stroke="#FFF8E4" stroke-opacity=".6" stroke-width="1" stroke-dasharray="5 5" transform="translate(0 ' + (-thick / 2 + 5) + ')"/><path d="' + d + '" stroke="#7A5A2A" stroke-opacity=".5" stroke-width="1" stroke-dasharray="5 5" transform="translate(0 ' + (thick / 2 - 5) + ')"/>';
    var left = row.getBoundingClientRect().left;
    Array.prototype.forEach.call(row.querySelectorAll(".pyn-sp__card"), function (c, i) {
      if (!c.offsetWidth) return;
      var cx = c.offsetLeft + c.parentNode.offsetLeft + c.offsetWidth / 2, dy = y(cx) - mid;
      c.style.setProperty("--dy", dy.toFixed(1) + "px"); c.style.setProperty("--tilt", ([-1.1, .8, -.5, 1.2, -.9][(i + n) % 5] * (W < 900 ? .6 : 1)).toFixed(2) + "deg");
    });
    if (io) io.observe(row);
  }
  function ribbons() { Array.prototype.forEach.call(sec.querySelectorAll("[data-sp-row]"), function (r, i) { if (r.offsetParent !== null || r.getClientRects().length) ribbon(r, i % 9); }); }

  /* three to begin with: one row on a laptop; on a phone two and one, each on its own ribbon, like the saved ones */
  var first = sec.querySelector("[data-sp-first]"), second = null;
  function starters() {
    if (!first) return; /* the shop has none of the three */
    var line = first.querySelector(".pyn-sp__line"), all = Array.prototype.slice.call(first.parentNode.querySelectorAll(".pyn-sp__card")), n = perRow();
    if (n < all.length && !second) {
      second = document.createElement("div"); second.className = "pyn-sp__row"; second.setAttribute("data-sp-row", "");
      second.innerHTML = '<ul class="pyn-wrap pyn-sp__line" role="list"></ul>'; first.parentNode.insertBefore(second, first.nextSibling);
      all.slice(n).forEach(function (c) { second.firstChild.appendChild(c); });
    } else if (n >= all.length && second) { all.forEach(function (c) { line.appendChild(c); }); second.remove(); second = null; }
  }
  function render() {
    var list = Store.saved().map(Store.get).filter(Boolean), here = list.filter(function (p) { return !p.soldOut; }), all = Store.together(here.map(function (p) { return p.id; }));
    sec.setAttribute("data-state", list.length ? "full" : "empty");
    cols = share(list.length); starters();
    var html = "";
    for (var i = 0; i < list.length; i += cols) html += '<div class="pyn-sp__row" role="presentation" data-sp-row><div class="pyn-wrap pyn-sp__line" role="presentation">' + list.slice(i, i + cols).map(function (p, j) { return card(p, i + j); }).join("") + "</div></div>";
    if (io) io.disconnect();
    rows.innerHTML = html;
    known = list.map(function (p) { return p.id; });
    var many = WORDS[list.length] || list.length + " pieces";
    sum.textContent = here.length === list.length ? many + ", " + all.replace("From", "from") + (list.length > 1 ? " together" : "")
      : !here.length ? many + ", sold" : many + ", " + all.replace("From", "from") + " without the " + (FEW[list.length - here.length] || list.length - here.length) + " sold";
    send.href = "https://wa.me/?text=" + encodeURIComponent("My list at Pynora:\n" + list.map(function (p) { return p.name + " · " + (p.soldOut ? "sold" : Store.said(p)) + "\n" + U.pieceLink(p); }).join("\n"));
    goneBox.hidden = !gone;
    if (gone) goneBox.querySelector("span").textContent = sec.getAttribute("data-gone").replace("{name}", Store.get(gone).name);
    ribbons();
  }

  if ("IntersectionObserver" in window) io = new IntersectionObserver(function (es) { es.forEach(function (e) { e.target.classList.toggle("is-live", e.isIntersecting); }); });
  sec.addEventListener("animationend", function (e) { if (e.animationName === "pyn-sp-pin") e.target.classList.remove("is-new"); });
  var before = Store.saved();
  Store.on("saved", function () {
    var now = Store.saved(), off = before.filter(function (id) { return now.indexOf(id) === -1; }), had = document.activeElement && sec.contains(document.activeElement);
    gone = off.length === 1 ? off[0] : null; before = now;
    render();
    if (had && gone) goneBox.querySelector("[data-back]").focus({ preventScroll: true });
  });
  Store.on("size", render);
  goneBox.querySelector("[data-back]").addEventListener("click", function () {
    var id = gone; if (!id || Store.isSaved(id)) return;
    Store.toggleSave(id);
    var a = rows.querySelector('[data-id="' + id + '"] .pyn-sp__name'); if (a) a.focus({ preventScroll: true });
  });
  var t = 0;
  window.addEventListener("resize", function () { clearTimeout(t); t = setTimeout(function () { if (share(rows.querySelectorAll(".pyn-sp__card").length) !== cols) render(); else ribbons(); }, 120); });
  render();
  window.addEventListener("load", ribbons);
})();
