(function () {
  document.querySelectorAll('.compare').forEach(function (box) {
    var range = box.querySelector('input[type="range"]');
    function setPos(pct) {
      pct = Math.min(100, Math.max(0, pct));
      box.style.setProperty('--pos', pct + '%');
      if (range) range.value = pct;
    }
    if (range) range.addEventListener('input', function () { setPos(parseFloat(range.value)); });
    var dragging = false;
    function posFromEvent(e) {
      var r = box.getBoundingClientRect();
      return (e.clientX - r.left) / r.width * 100;
    }
    box.addEventListener('pointerdown', function (e) {
      if (e.target === range) return;
      dragging = true; box.setPointerCapture(e.pointerId); setPos(posFromEvent(e));
    });
    box.addEventListener('pointermove', function (e) { if (dragging) setPos(posFromEvent(e)); });
    ['pointerup', 'pointercancel'].forEach(function (ev) {
      box.addEventListener(ev, function () { dragging = false; });
    });
  });
})();
