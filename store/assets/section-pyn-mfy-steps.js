/* Pynora store · Made for you, how it goes: the stone chosen above throws its light on the table too. */
document.addEventListener("pyn:mfy", function (e) {
  var sec = document.querySelector('[data-section="pyn-mfy-steps"]');
  if (sec && e.detail) { sec.style.setProperty("--mfs-c", e.detail.light); sec.style.setProperty("--mfs-s", e.detail.spark); }
});
