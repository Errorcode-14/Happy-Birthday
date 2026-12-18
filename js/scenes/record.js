/* js/scenes/record.js · scene 2 `record`: the record (SPEC 2.2, 7.2 · WP1 gate-and-record).
   A record player on a stool, seen from above at three-quarters. The deck is drawn in top view and
   squashed by CSS; the record and the tonearm are their own layers inside it, so the 33 1/3 rpm spin
   and the 600 ms arm swing run on the compositor. t = 0 is the "Put the record on" tap:
   0.6 s arm + spin-up, 1.2 s crackle, 2.0 s the song from 0:00, 2.4 s the line, 4.6 s the tape. */
(function (BDAY) {
  'use strict';
  var R = {}, S = { result: null, due: false, key: null, started: false, seq: [], land: false };
  /* geometry, in pixels of the artwork (assets/images/turntable-base.webp was cropped from a 1249 x 968 picture):
     the record face is an ellipse (centre FACE, radius R across, squashed by K); the tonearm is a separate
     cut-out hinged at its elbow (PIVOT), shown \"down\" as drawn and swung REST degrees away before the needle drop;
     KNOB is the gold button that glows as the power light. */
  var IW = 1249, IH = 968, FACE = { x: 553, y: 176, r: 205 }, K = 0.4686;
  var ARM = { x: 683, y: 102, w: 184, h: 139 }, PIVOT = { x: 859, y: 129 }, REST = -35, KNOB = { x: 406, y: 280 };

  function grooves() {
    var s = '';
    for (var r = 108; r > 45; r -= 2.2) s += '<circle r="' + r.toFixed(1) + '"/>';
    return s;
  }
  var DISC_SVG = '<svg viewBox="-114 -114 228 228" aria-hidden="true" focusable="false"><defs>' +
    '<radialGradient id="record-vinyl"><stop offset="0" stop-color="#1B1B20"/><stop offset=".45" stop-color="#0F0F13"/><stop offset="1" stop-color="#08080B"/></radialGradient>' +
    '<radialGradient id="record-label-shade" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="#FFF" stop-opacity=".18"/><stop offset="1" stop-color="#000" stop-opacity=".2"/></radialGradient></defs>' +
    '<circle r="114" fill="url(#record-vinyl)"/><circle r="112.6" fill="none" stroke="#2D2C33" stroke-width="1.4"/>' +
    '<g fill="none" stroke="#26252C" stroke-width=".5">' + grooves() + '</g>' +
    '<g fill="none" stroke="#050507" stroke-width="1.8"><circle r="93"/><circle r="79"/><circle r="64"/></g>' +
    '<circle r="44" fill="none" stroke="#1C1B21"/>' +
    '<circle r="40" style="fill:var(--c-surprise)"/><circle r="40" fill="url(#record-label-shade)"/>' +
    '<g style="stroke:var(--c-wick);fill:none" stroke-linecap="round"><circle r="36.4" stroke-opacity=".5" stroke-width=".8"/>' +
    '<path d="M-17-22H17" stroke-width="3.2" opacity=".9"/><path d="M-10-15H10" stroke-width="1.8" opacity=".6"/>' +
    '<path d="M-22 15A26 26 0 0 0 22 15" stroke-width="1.3" opacity=".55"/></g>' +
    '<g style="fill:var(--c-wick)"><circle cy="24" r="2.4" opacity=".85"/><circle cx="25" cy="5" r="1.6" opacity=".7"/></g>' +
    '<circle r="3.4" fill="#D9D2C4"/><circle r="1.3" fill="#8F897F"/></svg>';
  var SHEEN_SVG = '<svg viewBox="-114 -114 228 228" aria-hidden="true" focusable="false"><defs>' +
    '<radialGradient id="record-sheen-g" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="114"><stop offset="0" stop-color="#FFD9A6" stop-opacity="0"/>' +
    '<stop offset=".38" stop-color="#FFD9A6" stop-opacity="0"/><stop offset=".62" stop-color="#FFD9A6" stop-opacity=".2"/>' +
    '<stop offset=".86" stop-color="#FFD9A6" stop-opacity=".07"/><stop offset="1" stop-color="#FFD9A6" stop-opacity="0"/></radialGradient></defs>' +
    '<path d="M0 0L-42-106A114 114 0 0 1 42-106Z" fill="url(#record-sheen-g)"/>' +
    '<path d="M0 0L-36 108A114 114 0 0 0 36 108Z" fill="url(#record-sheen-g)" opacity=".55"/>' +
    '<path d="M-80-81A114 114 0 0 1 80-81" stroke="#FFD9A6" stroke-opacity=".25" stroke-width="1.2" fill="none"/></svg>';
  function art(cls, svg, style) {
    var n = BDAY.util.el('div', { class: cls, style: style || null });
    n.innerHTML = svg;
    return n;
  }

  /* ---- the line under the record: playing, blocked (the toggle offers "Play music") or missing ---- */
  function currentKey() {
    var st = BDAY.audio.state();
    if (st === 'missing') return 'record.missing';
    if (st === 'playing' || st === 'hushed' || st === 'ended') return 'record.playing';
    return S.result ? 'record.playing' : 'record.blocked';
  }
  function setNote(key) {
    if (key === S.key) return;
    S.key = key;
    if (!BDAY.ui.text(R.note, key, null, { say: true })) return;
    if (R.note.hidden) BDAY.ui.show(R.note);
  }
  function note(ctx) { if (S.due && S.result !== null && ctx.isCurrent()) setNote(currentKey()); }
  function start(ctx) {
    if (S.started) return;
    S.started = true;
    BDAY.audio.start(0).then(function (ok) {
      if (!ctx.isCurrent()) return;
      S.result = !!ok;
      note(ctx);
    });
  }
  function tape(ctx) {
    S.seq.forEach(function (id) { ctx.cancel(id); });
    S.seq = [];
    var f = ctx.forward();
    if (f) { R.tape.setAttribute('data-action', f.action); BDAY.ui.label(R.tape, f.label); }
    ctx.phase('ready');
    BDAY.ui.show(R.tape, { focus: true });
  }
  function landscape() { return window.innerWidth > window.innerHeight; }

  BDAY.scene('record', {
    phases: ['spinning', 'ready'],
    entry: { action: 'play-record', label: 'dark.playRecord', via: 'dip' },
    mount: function (root, ctx) {
      var el = BDAY.util.el;
      var P = function (v, of) { return (v / of * 100).toFixed(3) + '%'; };
      var pic = function (cls, src, style) { return el('img', { class: cls, src: src, alt: '', draggable: 'false', style: style || null }); };
      R.base = pic('record-base', 'assets/images/turntable-base.webp');
      R.disc = art('record-disc', DISC_SVG);
      R.spin = el('div', { class: 'record-spin', style: { left: P(FACE.x, IW), top: P(FACE.y, IH), width: P(2 * FACE.r, IW), paddingTop: P(2 * FACE.r, IW) } },
        R.disc, art('record-sheen', SHEEN_SVG));
      R.pilot = el('i', { class: 'record-pilot', style: { left: P(KNOB.x, IW), top: P(KNOB.y, IH), width: P(78, IW), height: P(46, IH) } });
      R.arm = pic('record-arm', 'assets/images/turntable-arm.webp');
      R.arm.style.left = P(ARM.x, IW); R.arm.style.top = P(ARM.y, IH); R.arm.style.width = P(ARM.w, IW);
      R.arm.style.transformOrigin = ((PIVOT.x - ARM.x) / ARM.w * 100).toFixed(2) + '% ' + ((PIVOT.y - ARM.y) / ARM.h * 100).toFixed(2) + '%';
      R.arm.style.setProperty('--record-rest', REST + 'deg');
      R.rig = el('div', { class: 'record-rig', 'aria-hidden': 'true' }, R.base, R.spin, R.pilot, R.arm);
      root.appendChild(R.rig);
      R.note = el('p', { class: 'direction', hidden: true });
      R.tape = BDAY.ui.tape('record.projectorOn', 'projector-on');   // re-labelled from ctx.forward() when it appears
      ctx.dock.appendChild(R.note);
      ctx.dock.appendChild(R.tape);
      var go = function () { ctx.next(); };
      ctx.action('projector-on', go);
      ctx.action('bring-cake', go);
    },
    enter: function (ctx) {
      S = { result: null, due: false, key: null, started: false, seq: [], land: landscape() };
      R.note.hidden = true;
      R.tape.hidden = true;
      R.rig.classList.remove('is-down', 'is-spinning');
      BDAY.room.cue('warm');
      if (ctx.reduced) R.rig.classList.add('is-down');   // the arm is already down; the platter never turns
      var at = function (ms, fn) { S.seq.push(ctx.at(ms, fn)); };
      at(600, function () { R.rig.classList.add('is-down', 'is-spinning'); });
      at(1200, function () { BDAY.sfx.play('crackle'); });
      at(2000, function () { start(ctx); });
      at(2400, function () { S.due = true; note(ctx); });
      at(4600, function () { tape(ctx); });
      /* "Play music" up top after a refusal, or a song that fails late: the line follows */
      ctx.on(BDAY, 'audio', function () { if (S.key) setNote(currentKey()); });
    },
    /* rotation mid-sequence: jump to the end state (SPEC 2.0); the layout itself is all CSS */
    resize: function (ctx) {
      var land = landscape();
      if (land === S.land) return;
      S.land = land;
      if (ctx.phase() !== 'spinning') return;
      R.rig.classList.add('is-down', 'is-spinning');
      start(ctx);
      S.due = true;
      note(ctx);
      tape(ctx);
    },
    reset: function () {
      S = { result: null, due: false, key: null, started: false, seq: [], land: landscape() };
      R.rig.classList.remove('is-down', 'is-spinning');
      R.note.hidden = true;
      R.tape.hidden = true;
    },
    /* deep links: the record left playing, so the chrome shows the music toggle */
    prepare: function () {
      R.rig.classList.add('is-down', 'is-spinning');
      BDAY.audio.start(0);
    }
  });
})(window.BDAY = window.BDAY || {});
