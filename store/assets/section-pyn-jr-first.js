/* Pynora store · what to buy first (chunk 28 G): the budget ticks the list from the top; the first piece that does not fit
   stops it, and the line under the list says how much more adds it. "Have it" passes a piece over. The list goes to the bag
   in one tap (it asks for a bangle size once) or to her mother on WhatsApp. */
(function () {
  "use strict";
  var s = document.querySelector("[data-jrf]"); if (!s) return;
  var range = s.querySelector("[data-jrf-range]"), out = s.querySelector("[data-jrf-out]"), sum = s.querySelector("[data-jrf-sum]"), add = s.querySelector("[data-jrf-add]"), send = s.querySelector("[data-jrf-send]");
  var rows = [].slice.call(s.querySelectorAll(".pyn-jrf__row")), S = window.PynStore, U = window.PynUtil, picked = [];
  function money(n) { return S ? S.price(n) : "₹" + n.toLocaleString("en-IN"); }
  function fill() {
    var left = +range.value, budget = left, next = null, stop = false; picked = [];
    out.textContent = money(budget); range.setAttribute("aria-valuetext", money(budget)); range.style.setProperty("--p", (budget - range.min) / (range.max - range.min) * 100 + "%");
    rows.forEach(function (r) {
      var p = +r.getAttribute("data-price"), had = r.querySelector("[data-have]").getAttribute("aria-pressed") === "true", fits = !had && !stop && p <= left;
      if (!had && !stop && !fits) { stop = true; next = { gap: p - left, name: r.querySelector(".pyn-jrf__link span").lastChild.textContent.trim() }; }
      if (fits) { left -= p; picked.push(r.getAttribute("data-id")); }
      r.classList.toggle("is-in", fits); r.classList.toggle("is-had", had);
    });
    var tail = next ? s.getAttribute("data-next").replace("{gap}", money(next.gap)).replace("{name}", next.name) : s.getAttribute("data-full");
    sum.innerHTML = "<strong>" + money(budget - left) + "</strong> · " + money(left) + " " + s.getAttribute("data-left") + "<br>" + tail;
    add.disabled = !picked.length; add.setAttribute("aria-disabled", String(!picked.length));
    var lines = picked.map(function (id, i) { var p = S && S.get(id); return (i + 1) + ". " + (p ? p.name + ", " + money(p.price) : id); });
    send.href = "https://wa.me/?text=" + encodeURIComponent([s.getAttribute("data-message")].concat(lines, [money(budget - left), location.href.split("#")[0].split("?")[0]]).join("\n"));
  }
  range.addEventListener("input", fill);
  s.addEventListener("click", function (e) {
    var h = e.target.closest("[data-have]");
    if (h) { h.setAttribute("aria-pressed", String(h.getAttribute("aria-pressed") !== "true")); fill(); }
  });
  add.addEventListener("click", function () { if (!picked.length || !S) return; S.addAll(picked, add).then(function () { if (window.PynSheets) PynSheets.open("bag", add); }, function () {}); });
  fill();
})();
