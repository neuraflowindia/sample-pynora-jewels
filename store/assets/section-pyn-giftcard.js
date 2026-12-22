/* Section · the gift card (Gifts, chunk 28 B8): an amount, a line for her, one button (PynStore.add(id, { amount, note })). */
(function () {
  "use strict";
  var sec = document.querySelector("[data-giftcard]"), Store = window.PynStore; if (!sec || !Store) return;
  var chips = Array.prototype.slice.call(sec.querySelectorAll("[data-amount]")), big = sec.querySelector("[data-card-big]"), line = sec.querySelector("[data-card-line]"), on = sec.querySelector("[data-card-on]"), add = sec.querySelector("[data-card-add]"), said = sec.querySelector("[data-card-said]");
  var amount = Number(sec.getAttribute("data-first"));
  line.maxLength = Store.noteMax;
  sec.addEventListener("click", function (e) {
    var c = e.target.closest("[data-amount]");
    if (c) { amount = Number(c.getAttribute("data-amount")); chips.forEach(function (x) { x.setAttribute("aria-pressed", x === c ? "true" : "false"); }); big.textContent = Store.price(amount); big.classList.remove("is-new"); void big.offsetWidth; big.classList.add("is-new"); said.textContent = ""; return; }
    if (e.target.closest("[data-card-add]")) Promise.resolve(Store.add("pynora-gift-card", { amount: amount, note: line.value, opener: add })).then(function () {
      var u = add.querySelector("use"); u.setAttribute("href", "#i-check"); setTimeout(function () { u.setAttribute("href", "#i-bag"); }, 1800); said.textContent = said.getAttribute("data-t");
    }, function () {});
  });
  line.addEventListener("input", function () { on.textContent = line.value; on.classList.toggle("is-long", line.value.length > 44); });
})();
