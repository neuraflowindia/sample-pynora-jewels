/* Section · her day (Gifts, chunk 28, second fix run). The form is the store's own (pyn-arrives.js): her PIN code and day are
   the ones kept for the whole store. Here it speaks of her, not of the one who gives; it answers for the bag once something is
   in it (the slowest piece decides), else for a piece in stock. The tag swings once as the section arrives. */
(function () {
  "use strict";
  var sec = document.querySelector("[data-gd]"), Store = window.PynStore, M = window.PynMotion || {}, A = window.PynAmbient || {};
  if (!sec || !Store) return;
  var form = sec.querySelector("[data-gd-form]"), title = form.querySelector(".pyn-arr__t"), pin = form.querySelector("[data-pin]"), one = form.getAttribute("data-arrives");
  var SAY = [[/^I live/, "She lives"], [/^I need it by$/, "Her day"], [/^PIN code$/, "Her PIN code"], [/reach you\b/, "reach her"], [/Add your PIN/, "Add her PIN"], [/before your day/, "before her day"]];
  function hers(box) {
    var walk = document.createTreeWalker(box, NodeFilter.SHOW_TEXT), t;
    while ((t = walk.nextNode())) SAY.forEach(function (s) { if (s[0].test(t.data)) t.data = t.data.replace(s[0], s[1]); });
    // nothing chosen yet: the message to Divi asks for a gift, not for the piece the days were counted with
    if (box.getAttribute("data-arrives") !== "bag") box.querySelectorAll('[data-answer] a:not([data-hers])').forEach(function (a) {
      var said = new URL(a.href).searchParams.get("text") || "";
      a.setAttribute("data-hers", ""); a.href = window.PynUtil.waUrl(said.split("\n")[0].replace("this piece", "a gift"));
    });
  }
  if (title && pin) {
    title.lastChild.data = sec.getAttribute("data-title"); hers(form);
    new MutationObserver(function () { hers(form); }).observe(form, { childList: true, subtree: true });
    var what = function (tell) { var w = Store.bag().some(function (l) { return l.id !== "pynora-gift-card"; }) ? "bag" : one; if (form.getAttribute("data-arrives") === w) return; form.setAttribute("data-arrives", w); if (tell !== false) pin.dispatchEvent(new Event("input", { bubbles: true })); };
    Store.on("bag", what); what();
  }
  if (A.register) A.register(sec, {});
  if (M.onArrive) M.onArrive(sec, function (o) { if (!(o && o.instant)) sec.classList.add("is-swing"); });
})();
