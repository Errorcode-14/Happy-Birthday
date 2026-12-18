/* js/scenes/card.js · scene 6 `card`: ONE long cue card (Christmas edit).
   The original deck of cards is replaced by a single, continuous, vertically long card that holds the
   whole message. It scrolls inside its frame; "Turn off the lights" appears once the end is reached
   (at once when the message already fits). Kept from the original: the follow spot, her name glowing
   behind, the ducked song, the entry rise, the exit fade, the keyboard actions, the live region.
   Removed: the stack of cards, Next / Back / the counter and the "Read it all at once" button
   (scene 7 still offers the letter, unchanged). */
(function (BDAY) {
  'use strict';
  var C = null, wrap = null, card = null, off = null, ended = false, chased = false, wired = false;
  var ORN = '<svg class="card-orn" viewBox="0 0 48 20" aria-hidden="true" focusable="false"><path d="M2 10h14M32 10h14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><polygon points="24.0,5.2 30.3,1.3 28.6,8.5 34.3,13.3 26.8,13.9 24.0,20.8 21.2,13.9 13.7,13.3 19.4,8.5 17.7,1.3" fill="currentColor"/></svg>';

  function U() { return BDAY.util; }
  function still(el) {
    if (!el || typeof el.getAnimations !== 'function') return;
    try { el.getAnimations().forEach(function (a) { a.cancel(); }); } catch (e) { /* ignore */ }
  }
  function focusTo(el) {
    if (!el) return;
    try { el.focus({ preventScroll: true }); } catch (e) { try { el.focus(); } catch (e2) { /* ignore */ } }
  }
  function atEnd() { return card.scrollTop + card.clientHeight >= card.scrollHeight - 28; }

  /* the end of the card: the soft fade goes, the tape shows (and the sign chases once) */
  function reachEnd() {
    if (ended) return;
    ended = true;
    wrap.classList.add('is-end');
    BDAY.state.card = { n: 1, total: 1, end: true };
    BDAY.ui.show(off, { focus: false });
    if (!C.reduced && !chased && BDAY.sign && typeof BDAY.sign.chaseOnce === 'function') {
      chased = true;
      var p = BDAY.sign.chaseOnce();
      if (p && typeof p.then === 'function') p.then(null, function (err) { U().fault('scene:card', err); });
    }
  }
  function check() { if (!ended && C && C.isCurrent() && (card.scrollHeight <= card.clientHeight + 4 || atEnd())) reachEnd(); }

  function page(d) {
    var by = Math.max(80, card.clientHeight * 0.8) * d;
    try { card.scrollBy({ top: by, behavior: C.reduced ? 'auto' : 'smooth' }); } catch (e) { card.scrollTop += by; }
  }

  function mount(root, ctx) {
    var el = U().el, list = BDAY.cfg.cards || [];
    C = ctx;
    wrap = el('div', { class: 'card-long' });
    var label = BDAY.t('card.cardLabel', { n: 1, total: 1 });
    card = el('div', { class: 'cue-card', role: 'group', tabindex: '0', 'aria-label': label || null });
    list.forEach(function (lines, i) {
      var cls = 'card-stanza' + (i === 0 ? ' card-stanza--first' : '') + (i === list.length - 1 && list.length > 1 ? ' card-stanza--last' : '');
      card.appendChild(el('div', { class: cls }, lines.map(function (l) { return el('p', { text: l }); })));
    });
    card.insertAdjacentHTML('beforeend', ORN);
    wrap.appendChild(card);
    root.appendChild(wrap);

    off = BDAY.ui.tape('card.lightsOff', 'lights-off');
    off.hidden = true;
    ctx.dock.appendChild(off);

    ctx.action('lights-off', function () { ctx.next(); });
    /* the old keys still work: they page down / up the card */
    ctx.action('next-card', function () { page(1); });
    ctx.action('prev-card', function () { page(-1); });
    ctx.listen(card, 'scroll', check);

    var shot = ctx.shot('table'), slot = shot && shot.querySelector('.shot-table__sign');
    if (slot && typeof window.ResizeObserver === 'function') {
      new window.ResizeObserver(function () { check(); }).observe(wrap);
    }
    wrap.style.opacity = '0';
    BDAY.state.card = { n: 0, total: 1 };
  }

  function enter(ctx) {
    ended = false;
    chased = false;
    still(wrap);
    still(ctx.dock);
    ctx.dock.style.opacity = '';
    wrap.classList.remove('is-end');
    wrap.style.opacity = '0';
    card.scrollTop = 0;
    off.hidden = true;
    BDAY.room.cue('spot');
    if (BDAY.sign && typeof BDAY.sign.glow === 'function') BDAY.sign.glow(0.3);   // one static frame behind the card
    BDAY.ui.chrome.mode('on');
    BDAY.audio.duck(0.5, 1000);
    BDAY.state.card = { n: 1, total: 1 };
    ctx.at(400, function () {
      wrap.style.opacity = '';
      U().animate(wrap, ctx.reduced ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, translate: '0 40px' }, { opacity: 1, translate: '0 0' }],
        { ms: ctx.reduced ? 200 : 500, easing: U().EASE.out, fill: 'none', reduced: 'run' });
      ctx.phase('card-1');
      var lines = [].concat.apply([], (BDAY.cfg.cards || []).map(function (g) { return g.concat(['']); }));
      BDAY.ui.say(lines.join('\n'));
      focusTo(card);
    });
    ctx.at(900, function () { check(); });
  }

  function exit(ctx) {
    var o = { ms: ctx.reduced ? 200 : 600, easing: U().EASE.out, fill: 'forwards', reduced: 'run' };
    return Promise.all([
      U().animate(wrap, [{ opacity: 1 }, { opacity: 0 }], o),
      U().animate(ctx.dock, [{ opacity: 1 }, { opacity: 0 }], o)
    ]);
  }

  function reset(ctx) {
    ended = false;
    chased = false;
    still(wrap);
    still(ctx.dock);
    ctx.dock.style.opacity = '';
    wrap.style.opacity = '0';
    wrap.classList.remove('is-end');
    card.scrollTop = 0;
    off.hidden = true;
    BDAY.state.card = { n: 0, total: 1 };
  }

  BDAY.scene('card', {
    phases: ['card-1'],
    entry: { action: 'open-card', label: 'peak.openCard', via: 'recede' },
    keys: { next: 'next-card', prev: 'prev-card', space: 'next-card' },
    available: function (cfg) { return !!(cfg && cfg.cards && cfg.cards.length); },
    mount: mount,
    enter: enter,
    exit: exit,
    reset: reset,
    resize: function () { check(); }
  });
})(window.BDAY = window.BDAY || {});
