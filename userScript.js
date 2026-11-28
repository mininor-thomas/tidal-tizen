/*
 * Tidal for Tizen — TizenBrew site-modification module
 * Adds remote-control navigation to TIDAL's official web player.
 *
 * Arrows      : move focus between buttons/links
 * OK/Enter    : activate the focused item
 * Back        : leave a text field / go back a page
 * Play/Pause  : toggle playback
 * Next/Prev   : skip track (also FF/Rewind)
 * Red (A)     : jump to the search field
 * Green (B)   : jump focus to the player bar
 */
(function () {
  'use strict';
  if (window.__tidalTizenLoaded) return;
  window.__tidalTizenLoaded = true;

  var KEY = {
    LEFT: 37, UP: 38, RIGHT: 39, DOWN: 40, ENTER: 13,
    BACK: 10009, ESC: 27,
    PLAYPAUSE: 10252, PLAY: 415, PAUSE: 19, STOP: 413,
    NEXT: 10233, PREV: 10232, FF: 417, RW: 412,
    RED: 403, GREEN: 404
  };

  var FOCUSABLE = [
    'a[href]', 'button', 'input', 'textarea', 'select',
    '[role="button"]', '[role="link"]', '[role="tab"]', '[role="menuitem"]',
    '[role="option"]', '[role="slider"]', '[tabindex]:not([tabindex="-1"])'
  ].join(',');

  var current = null;

  /* ---------- styling ---------- */
  var style = document.createElement('style');
  style.textContent =
    '.tt-focus{outline:4px solid #33ffee !important;outline-offset:2px !important;' +
    'border-radius:6px !important;box-shadow:0 0 18px rgba(51,255,238,.6) !important;}' +
    'html{cursor:none !important;}';
  (document.head || document.documentElement).appendChild(style);

  /* ---------- helpers ---------- */
  function isVisible(el) {
    if (!el || el.disabled) return false;
    var r = el.getBoundingClientRect();
    if (r.width < 4 || r.height < 4) return false;
    if (r.bottom < 0 || r.right < 0 ||
        r.top > window.innerHeight || r.left > window.innerWidth) return false;
    var cs = window.getComputedStyle(el);
    return cs.visibility !== 'hidden' && cs.display !== 'none' && cs.opacity !== '0';
  }

  function candidates() {
    var all = document.querySelectorAll(FOCUSABLE);
    var out = [];
    for (var i = 0; i < all.length; i++) {
      var el = all[i];
      // skip elements nested inside another focusable (avoid double stops)
      var p = el.parentElement ? el.parentElement.closest(FOCUSABLE) : null;
      if (p && isVisible(p)) continue;
      if (isVisible(el)) out.push(el);
    }
    return out;
  }

  function center(r) { return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }

  function setFocus(el) {
    if (!el) return;
    if (current) current.classList.remove('tt-focus');
    current = el;
    el.classList.add('tt-focus');
    try { el.focus({ preventScroll: true }); } catch (e) { try { el.focus(); } catch (e2) {} }
    var r = el.getBoundingClientRect();
    if (r.top < 80 || r.bottom > window.innerHeight - 120) {
      el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
  }

  function firstFocus() {
    var list = candidates();
    if (!list.length) return null;
    // prefer something in the main content area
    var main = document.querySelector('main');
    if (main) {
      for (var i = 0; i < list.length; i++) if (main.contains(list[i])) return list[i];
    }
    return list[0];
  }

  /* ---------- spatial navigation ---------- */
  function move(dir) {
    if (!current || !document.contains(current) || !isVisible(current)) {
      setFocus(firstFocus());
      return;
    }
    var from = current.getBoundingClientRect();
    var c0 = center(from);
    var best = null, bestScore = Infinity;
    var list = candidates();

    for (var i = 0; i < list.length; i++) {
      var el = list[i];
      if (el === current) continue;
      var r = el.getBoundingClientRect();
      var c = center(r);
      var dx = c.x - c0.x, dy = c.y - c0.y;
      var primary, secondary;

      if (dir === 'left')       { if (r.right > from.left + 2)  continue; primary = -dx; secondary = Math.abs(dy); }
      else if (dir === 'right') { if (r.left < from.right - 2)  continue; primary = dx;  secondary = Math.abs(dy); }
      else if (dir === 'up')    { if (r.bottom > from.top + 2)  continue; primary = -dy; secondary = Math.abs(dx); }
      else                      { if (r.top < from.bottom - 2)  continue; primary = dy;  secondary = Math.abs(dx); }

      var score = primary + secondary * 2.5;
      if (score < bestScore) { bestScore = score; best = el; }
    }

    if (best) {
      setFocus(best);
    } else {
      // nothing visible in that direction: scroll the page, then retry once
      var step = window.innerHeight * 0.6;
      var scroller = findScroller(current);
      if (dir === 'down') scroller.scrollBy(0, step);
      else if (dir === 'up') scroller.scrollBy(0, -step);
      setTimeout(function () {
        var again = null, d = Infinity, list2 = candidates();
        for (var j = 0; j < list2.length; j++) {
          var rr = list2[j].getBoundingClientRect();
          var ok = dir === 'down' ? rr.top >= from.bottom - 2 - step :
                   dir === 'up' ? rr.bottom <= from.top + 2 + step : false;
          if (!ok || list2[j] === current) continue;
          var dist = Math.abs(center(rr).x - c0.x);
          if (dist < d) { d = dist; again = list2[j]; }
        }
        if (again) setFocus(again);
      }, 350);
    }
  }

  function findScroller(el) {
    var n = el;
    while (n && n !== document.body) {
      var cs = window.getComputedStyle(n);
      if (/(auto|scroll)/.test(cs.overflowY) && n.scrollHeight > n.clientHeight + 10) return n;
      n = n.parentElement;
    }
    return document.scrollingElement || document.documentElement;
  }

  /* ---------- player controls ---------- */
  function clickFirst(selectors) {
    for (var i = 0; i < selectors.length; i++) {
      var el = document.querySelector(selectors[i]);
      if (el && !el.disabled) { el.click(); return true; }
    }
    return false;
  }

  function togglePlay() {
    if (clickFirst(['[data-test="play"]', '[data-test="pause"]',
                    'button[aria-label="Play"]', 'button[aria-label="Pause"]',
                    'button[title="Play"]', 'button[title="Pause"]'])) return;
    var media = document.querySelector('audio, video');
    if (media) { if (media.paused) media.play(); else media.pause(); }
  }

  function next() {
    clickFirst(['[data-test="next"]', 'button[aria-label="Next"]', 'button[title="Next"]']);
  }

  function prev() {
    clickFirst(['[data-test="previous"]', 'button[aria-label="Previous"]', 'button[title="Previous"]']);
  }

  function focusSearch() {
    var s = document.querySelector('input[type="search"], [data-test="search-input"], input[placeholder*="earch"]');
    if (!s) {
      clickFirst(['[data-test="search"]', 'a[href*="/search"]', 'button[aria-label*="earch"]']);
      setTimeout(function () {
        var s2 = document.querySelector('input[type="search"], [data-test="search-input"], input[placeholder*="earch"]');
        if (s2) { setFocus(s2); s2.focus(); }
      }, 500);
      return;
    }
    setFocus(s);
    s.focus();
  }

  function focusPlayer() {
    var p = document.querySelector('[data-test="play"], [data-test="pause"], button[aria-label="Play"], button[aria-label="Pause"]');
    if (p) setFocus(p);
  }

  function isTextInput(el) {
    return el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable);
  }

  /* ---------- key handling ---------- */
  document.addEventListener('keydown', function (e) {
    var k = e.keyCode;
    var active = document.activeElement;
    var typing = isTextInput(active);

    // while typing, let the on-screen keyboard handle arrows/enter
    if (typing && k !== KEY.BACK && k !== KEY.ESC &&
        k !== KEY.UP && k !== KEY.DOWN) return;

    var handled = true;
    switch (k) {
      case KEY.LEFT:  move('left'); break;
      case KEY.RIGHT: move('right'); break;
      case KEY.UP:    if (typing) active.blur(); move('up'); break;
      case KEY.DOWN:  if (typing) active.blur(); move('down'); break;
      case KEY.ENTER:
        if (current && document.contains(current)) {
          if (isTextInput(current)) current.focus();
          else current.click();
        } else {
          setFocus(firstFocus());
        }
        break;
      case KEY.BACK:
      case KEY.ESC:
        if (typing) { active.blur(); }
        else if (history.length > 1) { history.back(); }
        else {
          try { tizen.application.getCurrentApplication().hide(); } catch (err) {}
        }
        break;
      case KEY.PLAYPAUSE: case KEY.PLAY: case KEY.PAUSE: case KEY.STOP:
        togglePlay(); break;
      case KEY.NEXT: case KEY.FF: next(); break;
      case KEY.PREV: case KEY.RW: prev(); break;
      case KEY.RED:   focusSearch(); break;
      case KEY.GREEN: focusPlayer(); break;
      default: handled = false;
    }
    if (handled) { e.preventDefault(); e.stopPropagation(); }
  }, true);

  // after page changes inside the web app, re-place focus if it got lost
  var lastUrl = location.href;
  setInterval(function () {
    if (location.href !== lastUrl) {
      lastUrl = location.href;
      setTimeout(function () {
        if (!current || !document.contains(current) || !isVisible(current)) setFocus(firstFocus());
      }, 800);
    }
  }, 500);

  // initial focus once the app has rendered
  setTimeout(function () { if (!current) setFocus(firstFocus()); }, 2500);
})();
