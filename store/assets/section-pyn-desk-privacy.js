/* Section · help-privacy.html (chunk 28): reads what this browser keeps for her (every key of the store begins with "pyn")
   and lets her forget it row by row or all at once. "Undo" gives back the last thing forgotten while she stays here. */
(function () {
  "use strict";
  var box = document.querySelector("[data-dk-device]"); if (!box) return;
  var W = JSON.parse(box.getAttribute("data-dk-device")), list = box.querySelector("[data-dkp-list]"), none = box.querySelector("[data-dkp-none]"), all = box.querySelector("[data-dkp-all]"), gone = box.querySelector("[data-dkp-gone]");
  var KEY = { "pyn.bag.v1": "bag", "pyn.saved.v1": "saved", "pyn.note.v1": "note", "pyn.sizes.v1": "sizes", "pyn.arrives.v1": "arrives", "pyn.fivedays.v1": "days", "pyn.scale.v1": "scale" }, kept = null;
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function keys() { var a = []; try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (/^pyn/.test(k)) a.push(k); } } catch (e) {} return a; }
  function count(id, n) { return n === 1 ? W.rows[id][2] : W.rows[id][1].replace("{n}", n); }
  function text(id, raw) {
    var v; try { v = JSON.parse(raw); } catch (e) { v = raw; }
    if (id === "bag") { var n = (Array.isArray(v) ? v : []).reduce(function (s, x) { return s + (x.qty || x.q || 1); }, 0); return n ? count("bag", n) : ""; }
    if (id === "saved") return Array.isArray(v) && v.length ? count("saved", v.length) : "";
    if (id === "note") { var t = typeof v === "string" ? v : v && (v.text || v.note) || ""; return t ? "“" + (t.length > 60 ? t.slice(0, 57).trim() + "…" : t) + "”" : ""; }
    if (id === "sizes") return [v && v.ring ? W.ring.replace("{s}", v.ring) : "", v && v.bangle ? W.bangle.replace("{s}", v.bangle) : ""].filter(Boolean).join(", ");
    if (id === "arrives") return [v && v.pin ? W.pin.replace("{s}", v.pin) : "", v && v.date ? new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" }).format(new Date(v.date + "T00:00:00Z")) : ""].filter(Boolean).join(", ");
    return raw && raw !== "{}" && raw !== "[]" && raw !== "null" ? W.rows[id][1] : "";
  }
  function rows() {
    var out = {}, order = Object.keys(W.rows);
    keys().forEach(function (k) { var id = KEY[k] || "other", t = text(id, get(k)); if (!t) return; out[id] = out[id] || { id: id, keys: [], t: t }; out[id].keys.push(k); });
    return order.filter(function (id) { return out[id]; }).map(function (id) { return out[id]; });
  }
  function el(tag, t, cls) { var x = document.createElement(tag); x.textContent = t; if (cls) x.className = cls; return x; }
  function tell(ks) { ks.forEach(function (k) { window.dispatchEvent(new StorageEvent("storage", { key: k })); }); }
  function forget(ks) {
    kept = {}; ks.forEach(function (k) { kept[k] = get(k); try { localStorage.removeItem(k); } catch (e) {} }); tell(ks); draw();
    gone.textContent = W.gone + " ";
    var u = el("button", W.undo); u.type = "button"; gone.appendChild(u); u.focus({ preventScroll: true });
    u.addEventListener("click", function () { var back = Object.keys(kept); back.forEach(function (k) { try { localStorage.setItem(k, kept[k]); } catch (e) {} }); tell(back); gone.textContent = ""; draw(); (list.querySelector("button") || all).focus({ preventScroll: true }); });
  }
  function draw() {
    var r = rows(); list.textContent = "";
    r.forEach(function (x) {
      var li = document.createElement("li"), d = document.createElement("div"), b = el("button", W.forget);
      d.appendChild(el("b", W.rows[x.id][0])); if (x.t) d.appendChild(el("span", x.t));
      b.type = "button"; b.setAttribute("aria-label", W.forget + ": " + W.rows[x.id][0]); b.addEventListener("click", function () { forget(x.keys); });
      li.appendChild(d); li.appendChild(b); list.appendChild(li);
    });
    none.hidden = r.length > 0; all.hidden = r.length < 2; list.hidden = !r.length;
  }
  all.addEventListener("click", function () { forget(keys()); });
  if (window.PynStore) ["bag", "saved", "size", "note"].forEach(function (t) { window.PynStore.on(t, draw); });
  window.addEventListener("storage", function (e) { if (e.isTrusted) draw(); });
  window.addEventListener("pageshow", draw); draw();
})();
