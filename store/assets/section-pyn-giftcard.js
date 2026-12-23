/* Section · the gift card (Gifts, chunk 28 B8): an amount, a line for her, the address it goes to, one button
   (PynStore.add(id, { amount, note })). An address is asked for before the card goes in, and told wrong only once she has
   left the field or pressed the button; Shopify's own "no" to it is told in the same place. */
(function () {
  "use strict";
  var sec = document.querySelector("[data-giftcard]"), Store = window.PynStore; if (!sec || !Store) return;
  var $ = function (s) { return sec.querySelector(s); }, chips = Array.prototype.slice.call(sec.querySelectorAll("[data-amount]")), big = $("[data-card-big]"), line = $("[data-card-line]"), on = $("[data-card-on]"), mail = $("[data-card-mail]"), says = $("[data-card-mail-says]"), add = $("[data-card-add]"), said = $("[data-card-said]");
  var amount = Number(sec.getAttribute("data-first")), left = false;
  function tell(text) { says.textContent = text; if (text) mail.setAttribute("aria-invalid", "true"); else mail.removeAttribute("aria-invalid"); }
  function check() {
    var typed = !!mail.value.trim(), ok = Store.isMail(mail.value); if (!typed) left = false;
    tell(typed && !ok && left ? "Check the email address" : ""); add.setAttribute("aria-disabled", String(typed && !ok)); said.textContent = "";
  }
  sec.addEventListener("click", function (e) {
    var c = e.target.closest("[data-amount]");
    if (c) { amount = Number(c.getAttribute("data-amount")); chips.forEach(function (x) { x.setAttribute("aria-pressed", x === c ? "true" : "false"); }); big.textContent = Store.price(amount); big.classList.remove("is-new"); void big.offsetWidth; big.classList.add("is-new"); said.textContent = ""; return; }
    if (!e.target.closest("[data-card-add]")) return;
    if (!Store.isMail(mail.value)) { left = !!mail.value.trim(); check(); if (!left) tell("Where should it go?"); mail.focus(); return; }
    Promise.resolve(Store.add("pynora-gift-card", { amount: amount, note: Store.giftLine({ mail: mail.value.trim(), say: line.value.trim().replace(/\s+/g, " ") }), opener: add })).then(function () {
      var u = add.querySelector("use"); u.setAttribute("href", "#i-check"); setTimeout(function () { u.setAttribute("href", "#i-bag"); }, 1800); said.textContent = said.getAttribute("data-t");
    }, function (err) { if (err && err.fields && err.fields.email) { tell("Check the email address"); mail.focus(); } });
  });
  mail.addEventListener("input", check);
  mail.addEventListener("blur", function () { if (mail.value.trim()) { left = true; check(); } });
  line.addEventListener("input", function () { on.textContent = line.value; on.classList.toggle("is-long", line.value.length > 44); said.textContent = ""; });
})();
