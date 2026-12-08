/*
 * Draw speed and skip.
 *
 *  - Draw speed (Normal / Fast / Turbo) makes the whole draw run faster: the glove,
 *    the mixing, the capsule and the number roll. Set it on the start screen, in
 *    Settings, with the floating button (move the mouse) or the D key. Saved in
 *    this browser.
 *  - SPACE while a number is being drawn skips the rest of the animation: the draw
 *    sounds are muted and the ticket number appears straight away. The countdown
 *    and everything after it work as usual.
 *
 * Loaded in <head>, before app.js. app.js asks this file for its time scale every
 * frame (window.__tambolaSpeed) and for the number roll (window.__tambolaRollScale).
 */
(function () {
  'use strict';

  var STORE_KEY = 'oan-tambola-speed';
  var SPEEDS = {
    normal: { label: 'Normal', icon: '🐢', scale: 1 },
    fast:   { label: 'Fast',   icon: '🐇', scale: 1.6 },
    turbo:  { label: 'Turbo',  icon: '⚡', scale: 2.5 }
  };
  var ORDER = ['normal', 'fast', 'turbo'];
  var SKIP_SCALE = 30;

  var current = 'normal';
  try { var saved = localStorage.getItem(STORE_KEY); if (SPEEDS[saved]) current = saved; } catch (e) { /* ignore */ }

  var skipping = false;

  function phase() { return window.__tambola ? window.__tambola.phase : 'boot'; }

  function setSfxMute(on) {
    window.__tambolaSfxMute = on;
    if (window.__tambolaSfx) window.__tambolaSfx();
  }

  function stopSkip() {
    if (!skipping) return;
    skipping = false;
    setSfxMute(false);
    document.body.classList.remove('skipping');
  }

  // Called by app.js every frame: how fast the draw animation clock runs.
  window.__tambolaSpeed = function () {
    if (skipping && phase() !== 'drawing') stopSkip();
    return skipping ? SKIP_SCALE : SPEEDS[current].scale;
  };
  window.__tambolaRollScale = function () {
    return skipping ? SKIP_SCALE : SPEEDS[current].scale;
  };

  function skip() {
    if (phase() !== 'drawing') return false;
    if (!skipping) {
      skipping = true;
      setSfxMute(true);
      document.body.classList.add('skipping');
      if (window.OANThemes) window.OANThemes.flash('⏩  Skipping to the number', 1200);
    }
    if (window.__tambolaFinishRoll) window.__tambolaFinishRoll();  // number already rolling: land it now
    return true;
  }

  function setSpeed(name, announce) {
    if (!SPEEDS[name]) return;
    current = name;
    try { localStorage.setItem(STORE_KEY, name); } catch (e) { /* ignore */ }
    sync();
    if (announce && window.OANThemes) {
      var s = SPEEDS[name];
      window.OANThemes.flash(s.icon + '  Draw speed: ' + s.label);
    }
  }

  function cycle() { setSpeed(ORDER[(ORDER.indexOf(current) + 1) % ORDER.length], true); }

  function sync() {
    document.querySelectorAll('[data-speed-pick]').forEach(function (b) {
      var on = b.getAttribute('data-speed-pick') === current;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    var sel = document.getElementById('setSpeed');
    if (sel) sel.value = current;
    var btn = document.getElementById('speedBtn');
    if (btn) {
      btn.querySelector('.tb-icon').textContent = SPEEDS[current].icon;
      btn.querySelector('.tb-name').textContent = SPEEDS[current].label;
    }
  }

  function build() {
    // start screen: a row of speed buttons next to the theme buttons
    var row = document.getElementById('startSpeed');
    if (row && !row.childElementCount) {
      var label = document.createElement('span');
      label.className = 'st-themes-label'; label.textContent = 'Draw speed';
      row.appendChild(label);
      ORDER.forEach(function (k) {
        var b = document.createElement('button');
        b.type = 'button'; b.setAttribute('data-speed-pick', k);
        b.textContent = SPEEDS[k].icon + ' ' + SPEEDS[k].label;
        b.addEventListener('click', function (e) { e.currentTarget.blur(); setSpeed(k); });
        row.appendChild(b);
      });
    }

    // Settings panel: a select that applies right away
    var grid = document.querySelector('#settings .grid');
    var countdown = document.getElementById('setCountdown');
    if (grid && countdown && !document.getElementById('setSpeed')) {
      var lab = document.createElement('label');
      lab.appendChild(document.createTextNode('Draw speed (applies right away)'));
      var sel = document.createElement('select');
      sel.id = 'setSpeed';
      ORDER.forEach(function (k) {
        var o = document.createElement('option');
        o.value = k; o.textContent = SPEEDS[k].icon + ' ' + SPEEDS[k].label + (k === 'normal' ? '' : ' (×' + SPEEDS[k].scale + ')');
        sel.appendChild(o);
      });
      sel.addEventListener('change', function () { setSpeed(sel.value); });
      lab.appendChild(sel);
      countdown.closest('label').insertAdjacentElement('afterend', lab);
    }

    // floating button during the show
    if (!document.getElementById('speedBtn')) {
      var fb = document.createElement('button');
      fb.id = 'speedBtn'; fb.type = 'button';
      fb.title = 'Draw speed (D). SPACE during a draw skips to the number.';
      fb.innerHTML = '<span class="tb-icon"></span><span class="tb-name"></span><span class="tb-key">D</span>';
      fb.addEventListener('click', function (e) { e.currentTarget.blur(); cycle(); });
      document.body.appendChild(fb);
    }
    sync();
  }

  function onKey(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var tgt = e.target;
    if (tgt && tgt.closest && tgt.closest('input, textarea, select, [contenteditable]')) return;
    var settings = document.getElementById('settings');
    if (settings && settings.classList.contains('show')) return;
    if (e.code === 'Space' && !e.repeat) skip();
    else if (e.code === 'KeyD' && !e.repeat && phase() !== 'naming') cycle();
  }

  window.OANSpeed = {
    speeds: SPEEDS,
    get current() { return current; },
    get skipping() { return skipping; },
    set: function (name) { setSpeed(name, true); },
    skip: skip
  };

  // Capture phase, registered before app.js: we must see the phase as it was
  // *before* this key press (the SPACE that starts a draw must not also skip it).
  window.addEventListener('keydown', onKey, true);

  function init() { build(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
