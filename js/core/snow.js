/* js/core/snow.js · a light snowfall: 26 CSS-animated flakes, built once, no per-frame JS. */
(function () {
  'use strict';
  var box = document.querySelector('.snow');
  if (!box) return;
  var seed = 7, rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  var n = (window.innerWidth || 390) < 760 ? 20 : 34, html = '';
  for (var i = 0; i < n; i++) {
    var s = 2 + rnd() * 3;
    html += '<i style="left:' + (rnd() * 100).toFixed(1) + '%;width:' + s.toFixed(1) + 'px;height:' + s.toFixed(1) + 'px;' +
      '--dur:' + (11 + rnd() * 10).toFixed(1) + 's;--delay:' + (-rnd() * 20).toFixed(1) + 's;--dx:' + ((rnd() - .5) * 60).toFixed(0) + 'px;--o:' + (.35 + rnd() * .4).toFixed(2) + '"></i>';
  }
  box.innerHTML = html;
})();
