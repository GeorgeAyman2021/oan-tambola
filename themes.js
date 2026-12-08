/*
 * Colour themes for the Tambola draw: Christmas (default), Classic Dark, Light,
 * Candy Cane and Aurora.
 *
 * Loaded in <head>, before app.js, so that:
 *  - the page's colours (CSS variables keyed on <html data-theme>) are right on first paint;
 *  - app.js can call OANThemes.paintScene() when it builds the 3D scene background.
 *
 * Switch themes with the buttons on the start screen, the floating theme button
 * during the show (move the mouse to see it), or the T key. The choice is saved
 * in this browser.
 */
(function () {
  'use strict';

  var STORE_KEY = 'oan-tambola-theme';
  var W = 1920, H = 1080, GROUND = 760;

  var THEMES = {
    christmas: {
      label: 'Christmas', icon: '🎄',
      bg: ['#24654b', '#0d3527', '#03100b'],
      glow: 'rgba(200,30,50,0.28)',               // red glow in the lower corners
      ray: 'rgba(255,215,130,0.12)', rayMode: 'lighter',
      stars: 70, starColor: '255,236,190',
      line: 'rgba(240,200,110,0.55)', fill: 'rgba(240,200,110,0.07)',
      snowFill: 'rgba(255,255,255,0.10)',
      ornaments: ['#ff4d5e', '#ffd46b', '#ffffff', '#6fd3ff'],
      tree: 'rgba(40,150,90,0.30)', bow: '#ff4d5e',
      vignette: 'rgba(0,0,0,0.55)',
      motes: '255,240,210', motesOn: true,
      fall: { count: 190, kind: 'snow', color: '255,255,255' }
    },
    dark: {
      label: 'Classic Dark', icon: '🌙',
      bg: ['#22397a', '#0f1d48', '#040915'],
      ray: 'rgba(255,205,120,0.13)', rayMode: 'lighter',
      stars: 60, starColor: '255,226,170',
      line: 'rgba(230,185,100,0.42)', fill: 'rgba(230,185,100,0.05)',
      snowFill: 'rgba(230,185,100,0.05)',
      ornaments: ['#e8bd62', '#fff0c2', '#c98f3a'],
      tree: 'rgba(230,185,100,0.06)', bow: '#e8bd62',
      vignette: 'rgba(0,0,0,0.55)',
      motes: '255,214,140', motesOn: true,
      fall: { count: 0 }
    },
    light: {
      label: 'Light', icon: '☀️',
      bg: ['#ffffff', '#eaf2fb', '#b9cde4'],
      ray: 'rgba(255,255,255,0.55)', rayMode: 'source-over',
      stars: 0,
      line: 'rgba(28,92,62,0.70)', fill: 'rgba(28,92,62,0.07)',
      snowFill: 'rgba(255,255,255,0.85)',
      ornaments: ['#d7263d', '#e0a526', '#1d6fd1'],
      starFill: '#e3a52c', starGlow: '230,160,40',
      tree: 'rgba(40,140,85,0.22)', bow: '#d7263d',
      vignette: 'rgba(70,100,140,0.30)',
      motesOn: false,
      fall: { count: 150, kind: 'snow', color: '255,255,255', edge: '120,150,190' }
    },
    candy: {
      label: 'Candy Cane', icon: '🍭',
      bg: ['#ff7fa3', '#c8193f', '#3d0412'],
      ray: 'rgba(255,255,255,0.16)', rayMode: 'lighter', rayWidth: 1.6,
      stars: 40, starColor: '255,255,255',
      line: 'rgba(255,255,255,0.60)', fill: 'rgba(255,255,255,0.08)',
      snowFill: 'rgba(255,255,255,0.14)',
      ornaments: ['#ffffff', '#7af0b0', '#ffd46b'],
      tree: 'rgba(60,200,120,0.25)', bow: '#ffffff',
      vignette: 'rgba(40,0,10,0.55)',
      motes: '255,255,255', motesOn: true,
      fall: { count: 140, kind: 'candy' }
    },
    aurora: {
      label: 'Aurora', icon: '🌌',
      bg: ['#14405e', '#081d35', '#01040c'],
      aurora: true,
      ray: 'rgba(150,255,220,0.05)', rayMode: 'lighter',
      stars: 140, starColor: '220,240,255',
      line: 'rgba(190,235,255,0.50)', fill: 'rgba(190,235,255,0.06)',
      snowFill: 'rgba(220,240,255,0.10)',
      ornaments: ['#7cf5c8', '#c49bff', '#ffffff'],
      tree: 'rgba(90,200,170,0.16)', bow: '#c49bff',
      vignette: 'rgba(0,0,0,0.6)',
      motes: '170,255,225', motesOn: true,
      fall: { count: 110, kind: 'snow', color: '230,245,255' }
    }
  };
  var ORDER = ['christmas', 'dark', 'light', 'candy', 'aurora'];
  var DEFAULT = 'christmas';

  function readSaved() {
    try {
      var t = localStorage.getItem(STORE_KEY);
      return THEMES[t] ? t : DEFAULT;
    } catch (e) { return DEFAULT; }
  }

  var current = readSaved();
  document.documentElement.setAttribute('data-theme', current);

  // Same picture every time for a theme: a tiny seeded random generator.
  function rng(seed) {
    return function () {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  /* ---------------------------------------------------------------- scene background */

  function star5(c, x, y, R, r) {
    c.beginPath();
    for (var k = 0; k < 10; k++) {
      var a = -Math.PI / 2 + k * Math.PI / 5, rad = k % 2 ? r : R;
      c.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
    }
    c.closePath();
  }

  function glowDot(c, x, y, rad, rgb, a) {
    var g = c.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, 'rgba(' + rgb + ',' + a + ')');
    g.addColorStop(1, 'rgba(' + rgb + ',0)');
    c.fillStyle = g;
    c.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }

  function hexRgb(h) {
    var n = parseInt(h.slice(1), 16);
    return (n >> 16 & 255) + ',' + (n >> 8 & 255) + ',' + (n & 255);
  }

  // A layered Christmas tree, base centred on (x, GROUND).
  function tree(c, t, x, h, rand, opts) {
    var w = h * 0.62, trunkH = h * 0.09, top = GROUND - h, tiers = h > 220 ? 4 : 3;
    c.fillStyle = t.fill; c.strokeStyle = t.line;
    c.fillRect(x - w * 0.06, GROUND - trunkH, w * 0.12, trunkH);
    c.strokeRect(x - w * 0.06, GROUND - trunkH, w * 0.12, trunkH);
    var bodyH = h - trunkH;
    for (var i = 0; i < tiers; i++) {
      var ty = top + (bodyH / tiers) * i * 0.85;
      var by = top + (bodyH / tiers) * (i + 1) + (i === tiers - 1 ? 0 : bodyH * 0.05);
      var hw = (w / 2) * (0.45 + 0.55 * (i + 1) / tiers);
      c.beginPath();
      c.moveTo(x, ty);
      c.quadraticCurveTo(x + hw * 0.35, ty + (by - ty) * 0.6, x + hw, by);
      c.quadraticCurveTo(x, by - 14, x - hw, by);
      c.quadraticCurveTo(x - hw * 0.35, ty + (by - ty) * 0.6, x, ty);
      c.fillStyle = t.tree; c.fill();
      c.stroke();
      if (opts.ornaments) {
        var n = 2 + i * 2;
        for (var k = 0; k < n; k++) {
          var f = (k + 0.5) / n, ox = x - hw * 0.8 + hw * 1.6 * f, oy = by - 10 - rand() * (by - ty) * 0.35;
          var col = t.ornaments[(i + k) % t.ornaments.length];
          glowDot(c, ox, oy, 16, hexRgb(col), 0.35);
          c.beginPath(); c.arc(ox, oy, 5.5, 0, Math.PI * 2);
          c.fillStyle = col; c.fill();
        }
        // garland
        c.save(); c.setLineDash([2, 7]); c.lineWidth = 3; c.lineCap = 'round';
        c.beginPath();
        c.moveTo(x - hw * 0.85, by - (by - ty) * 0.25);
        c.quadraticCurveTo(x, by - (by - ty) * 0.02, x + hw * 0.85, by - (by - ty) * 0.45);
        c.stroke(); c.restore();
      }
    }
    if (opts.star) {
      glowDot(c, x, top - 4, 46, t.starGlow || '255,220,120', 0.55);
      star5(c, x, top - 4, 17, 7);
      c.fillStyle = t.starFill || '#ffd86b'; c.fill();
      c.strokeStyle = 'rgba(255,245,200,0.9)'; c.stroke();
    }
  }

  function gift(c, t, x, w, h) {
    var y = GROUND - h;
    c.fillStyle = t.fill; c.strokeStyle = t.line;
    c.fillRect(x, y, w, h); c.strokeRect(x, y, w, h);
    c.strokeRect(x - 4, y - 10, w + 8, 10);
    c.save(); c.strokeStyle = t.bow; c.globalAlpha = 0.85; c.lineWidth = 3;
    c.beginPath(); c.moveTo(x + w / 2, y - 10); c.lineTo(x + w / 2, GROUND);
    c.moveTo(x + w / 2, y - 10);
    c.bezierCurveTo(x + w / 2 - 26, y - 34, x + w / 2 - 30, y - 6, x + w / 2, y - 10);
    c.moveTo(x + w / 2, y - 10);
    c.bezierCurveTo(x + w / 2 + 26, y - 34, x + w / 2 + 30, y - 6, x + w / 2, y - 10);
    c.stroke(); c.restore();
  }

  function snowman(c, t, x) {
    var parts = [[GROUND - 40, 40], [GROUND - 105, 29], [GROUND - 150, 20]];
    c.strokeStyle = t.line;
    parts.forEach(function (p) {
      c.beginPath(); c.arc(x, p[0], p[1], 0, Math.PI * 2);
      c.fillStyle = t.snowFill; c.fill(); c.stroke();
    });
    // hat
    c.fillStyle = t.fill;
    c.fillRect(x - 22, GROUND - 172, 44, 5); c.strokeRect(x - 22, GROUND - 172, 44, 5);
    c.fillRect(x - 14, GROUND - 198, 28, 26); c.strokeRect(x - 14, GROUND - 198, 28, 26);
    // eyes, nose, buttons
    c.fillStyle = t.line;
    [[-7, -154], [7, -154], [0, -110], [0, -95], [0, -50], [0, -30]].forEach(function (p) {
      c.beginPath(); c.arc(x + p[0], GROUND + p[1], 2.6, 0, Math.PI * 2); c.fill();
    });
    c.save(); c.fillStyle = '#ff8c2a';
    c.beginPath(); c.moveTo(x, GROUND - 149); c.lineTo(x + 18, GROUND - 146); c.lineTo(x, GROUND - 143); c.fill(); c.restore();
    // scarf + arms
    c.save(); c.strokeStyle = t.bow; c.lineWidth = 5; c.globalAlpha = 0.85;
    c.beginPath(); c.moveTo(x - 20, GROUND - 130); c.quadraticCurveTo(x, GROUND - 122, x + 20, GROUND - 130);
    c.moveTo(x + 12, GROUND - 127); c.lineTo(x + 20, GROUND - 100); c.stroke(); c.restore();
    c.beginPath();
    c.moveTo(x - 27, GROUND - 110); c.lineTo(x - 66, GROUND - 140); c.moveTo(x - 55, GROUND - 131); c.lineTo(x - 62, GROUND - 146);
    c.moveTo(x + 27, GROUND - 110); c.lineTo(x + 64, GROUND - 136);
    c.stroke();
  }

  // Nativity stable with the star of Bethlehem above it.
  function stable(c, t, x, w) {
    var h = 150, roofY = GROUND - h, l = x - w / 2, r = x + w / 2;
    c.fillStyle = t.fill; c.strokeStyle = t.line;
    c.beginPath();
    c.moveTo(l - 26, roofY + 8); c.lineTo(x, roofY - 78); c.lineTo(r + 26, roofY + 8);
    c.closePath(); c.fill(); c.stroke();
    c.beginPath();
    c.moveTo(l, roofY + 3); c.lineTo(l, GROUND); c.moveTo(r, roofY + 3); c.lineTo(r, GROUND);
    c.moveTo(l + 14, roofY + 3); c.lineTo(l + 14, GROUND); c.moveTo(r - 14, roofY + 3); c.lineTo(r - 14, GROUND);
    c.stroke();
    // snow on the roof
    c.beginPath();
    c.moveTo(l - 26, roofY + 8); c.lineTo(x, roofY - 78); c.lineTo(r + 26, roofY + 8);
    c.lineTo(r + 14, roofY + 14); c.quadraticCurveTo(x + w * 0.2, roofY - 40, x, roofY - 62);
    c.quadraticCurveTo(x - w * 0.2, roofY - 40, l - 14, roofY + 14); c.closePath();
    c.fillStyle = t.snowFill; c.fill();
    // manger with a warm glow
    glowDot(c, x, GROUND - 44, 90, t.starGlow || '255,215,130', 0.45);
    c.fillStyle = t.fill;
    c.beginPath(); c.moveTo(x - 46, GROUND - 52); c.lineTo(x + 46, GROUND - 52); c.lineTo(x + 30, GROUND - 22); c.lineTo(x - 30, GROUND - 22); c.closePath();
    c.fill(); c.stroke();
    c.beginPath(); c.moveTo(x - 30, GROUND - 22); c.lineTo(x - 40, GROUND); c.moveTo(x + 30, GROUND - 22); c.lineTo(x + 40, GROUND);
    c.moveTo(x - 30, GROUND - 22); c.lineTo(x + 40, GROUND); c.moveTo(x + 30, GROUND - 22); c.lineTo(x - 40, GROUND);
    c.stroke();
    c.beginPath(); c.ellipse(x, GROUND - 58, 22, 9, 0, 0, Math.PI * 2); c.fillStyle = 'rgba(255,240,210,0.35)'; c.fill(); c.stroke();
    // star of Bethlehem and its beam
    var sx = x, sy = roofY - 190;
    var beam = c.createLinearGradient(sx, sy, sx, roofY - 70);
    var sg = t.starGlow || '255,225,150';
    beam.addColorStop(0, 'rgba(' + sg + ',0.35)'); beam.addColorStop(1, 'rgba(' + sg + ',0)');
    c.fillStyle = beam;
    c.beginPath(); c.moveTo(sx - 4, sy); c.lineTo(sx + 4, sy); c.lineTo(sx + 60, roofY - 70); c.lineTo(sx - 60, roofY - 70); c.closePath(); c.fill();
    glowDot(c, sx, sy, 90, sg, 0.55);
    c.save(); c.translate(sx, sy);
    c.beginPath();
    for (var k = 0; k < 8; k++) {
      var a = -Math.PI / 2 + k * Math.PI / 4, R = k % 2 ? 16 : (k === 4 ? 60 : 34);
      c.lineTo(Math.cos(a) * R, Math.sin(a) * R);
      var b = a + Math.PI / 8; c.lineTo(Math.cos(b) * 5, Math.sin(b) * 5);
    }
    c.closePath(); c.fillStyle = t.starFill || '#fff1c4'; c.fill(); c.restore();
  }

  function hills(c, t) {
    c.save();
    c.fillStyle = t.snowFill; c.strokeStyle = t.line;
    c.beginPath(); c.moveTo(0, GROUND);
    c.lineTo(0, GROUND - 26); c.quadraticCurveTo(260, GROUND - 70, 620, GROUND - 6); c.lineTo(620, GROUND); c.closePath();
    c.fill();
    c.beginPath(); c.moveTo(1300, GROUND);
    c.quadraticCurveTo(1640, GROUND - 64, 1920, GROUND - 30); c.lineTo(1920, GROUND); c.closePath();
    c.fill();
    c.restore();
  }

  function aurora(c) {
    var bands = [
      { y: 300, amp: 60, col: '90,255,190', a: 0.22, h: 210 },
      { y: 250, amp: 45, col: '170,120,255', a: 0.16, h: 170 },
      { y: 340, amp: 30, col: '80,220,255', a: 0.12, h: 150 }
    ];
    c.save(); c.globalCompositeOperation = 'lighter';
    bands.forEach(function (b, i) {
      for (var x = 0; x <= W; x += 6) {
        var y = b.y + Math.sin(x / 260 + i * 1.7) * b.amp + Math.sin(x / 97 + i) * b.amp * 0.25;
        var g = c.createLinearGradient(0, y - b.h, 0, y);
        var flick = 0.6 + 0.4 * Math.sin(x / 41 + i * 3);
        g.addColorStop(0, 'rgba(' + b.col + ',0)');
        g.addColorStop(0.75, 'rgba(' + b.col + ',' + (b.a * flick).toFixed(3) + ')');
        g.addColorStop(1, 'rgba(' + b.col + ',0)');
        c.fillStyle = g;
        c.fillRect(x, y - b.h, 6, b.h);
      }
    });
    c.restore();
  }

  function paintScene(c, w, h, name) {
    var t = THEMES[name || current] || THEMES[DEFAULT];
    W = w || W; H = h || H;
    var rand = rng(7);
    c.save();
    c.clearRect(0, 0, W, H);
    var g = c.createRadialGradient(960, 430, 60, 960, 520, 1150);
    g.addColorStop(0, t.bg[0]); g.addColorStop(0.45, t.bg[1]); g.addColorStop(1, t.bg[2]);
    c.fillStyle = g; c.fillRect(0, 0, W, H);

    if (t.glow) {
      [[0, H], [W, H]].forEach(function (p) {
        var rg = c.createRadialGradient(p[0], p[1], 0, p[0], p[1], 760);
        rg.addColorStop(0, t.glow); rg.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = rg; c.fillRect(0, 0, W, H);
      });
    }
    if (t.aurora) aurora(c);

    // rays from behind the bowl
    c.save(); c.translate(960, 430); c.globalCompositeOperation = t.rayMode;
    for (var r = 0; r < 26; r++) {
      var a = r / 26 * Math.PI * 2, o = (0.05 + r % 3 * 0.02) * (t.rayWidth || 1);
      var lg = c.createLinearGradient(0, 0, Math.cos(a) * 1100, Math.sin(a) * 1100);
      lg.addColorStop(0, t.ray); lg.addColorStop(1, t.ray.replace(/[\d.]+\)$/, '0)'));
      c.fillStyle = lg; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 1200, a - o, a + o); c.closePath(); c.fill();
    }
    c.restore();

    // stars
    for (var s = 0; s < t.stars; s++) {
      var sx = rand() * W, sy = 60 + rand() * 640, big = rand() < 0.12;
      if (sx > 640 && sx < 1280 && sy > 280) continue;  // keep the bowl area clean
      glowDot(c, sx, sy, big ? 9 : 4, t.starColor, big ? 0.9 : 0.7);
      if (big) {
        c.save(); c.strokeStyle = 'rgba(' + t.starColor + ',0.6)'; c.lineWidth = 1;
        c.beginPath(); c.moveTo(sx - 11, sy); c.lineTo(sx + 11, sy); c.moveTo(sx, sy - 11); c.lineTo(sx, sy + 11); c.stroke(); c.restore();
      }
    }

    // Christmas scenery, drawn as line art like the original skyline
    c.save(); c.lineWidth = 2; c.lineJoin = 'round';
    hills(c, t);
    tree(c, t, 205, 340, rand, { star: true, ornaments: true });
    tree(c, t, 420, 190, rand, { star: false, ornaments: true });
    gift(c, t, 56, 70, 56); gift(c, t, 300, 52, 40); gift(c, t, 120, 46, 34);
    snowman(c, t, 560);
    stable(c, t, 1610, 230);
    tree(c, t, 1400, 160, rand, { star: false, ornaments: true });
    tree(c, t, 1810, 270, rand, { star: true, ornaments: true });
    gift(c, t, 1880, 34, 30);
    c.strokeStyle = t.line; c.globalAlpha = 0.6;
    c.beginPath(); c.moveTo(0, GROUND); c.lineTo(W, GROUND); c.stroke();
    c.restore();

    var v = c.createRadialGradient(960, 540, 500, 960, 540, 1200);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, t.vignette);
    c.fillStyle = v; c.fillRect(0, 0, W, H);
    c.restore();
  }

  /* ---------------------------------------------------------------- falling snow / candy */

  var fall = { canvas: null, ctx: null, flakes: [], running: false, last: 0, cfg: null };

  function makeFlake(cfg, anywhere) {
    var f = {
      x: Math.random() * W,
      y: anywhere ? Math.random() * H : -20 - Math.random() * 80,
      r: 1.6 + Math.random() * 3.6,
      vy: 30 + Math.random() * 70,
      vx: -12 + Math.random() * 24,
      ph: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 4,
      rot: Math.random() * Math.PI
    };
    f.vy *= 0.6 + f.r / 6;  // bigger (nearer) flakes fall faster
    if (cfg.kind === 'candy') {
      f.col = ['#ffffff', '#ff3355', '#ff9ab8', '#7af0b0'][Math.floor(Math.random() * 4)];
      f.r += 1.5;
    }
    return f;
  }

  function setFall(cfg) {
    fall.cfg = cfg;
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var n = Math.round((cfg.count || 0) * (reduce ? 0.35 : 1));
    fall.flakes = [];
    for (var i = 0; i < n; i++) fall.flakes.push(makeFlake(cfg, true));
    if (fall.ctx) fall.ctx.clearRect(0, 0, W, H);
    if (n && !fall.running) { fall.running = true; fall.last = performance.now(); requestAnimationFrame(stepFall); }
  }

  function stepFall(now) {
    if (!fall.flakes.length) { fall.running = false; if (fall.ctx) fall.ctx.clearRect(0, 0, W, H); return; }
    var dt = Math.min(0.05, (now - fall.last) / 1000), c = fall.ctx, cfg = fall.cfg, time = now / 1000;
    fall.last = now;
    c.clearRect(0, 0, W, H);
    for (var i = 0; i < fall.flakes.length; i++) {
      var f = fall.flakes[i];
      f.y += f.vy * dt;
      f.x += (f.vx + Math.sin(time * 1.3 + f.ph) * 22) * dt;
      f.rot += f.spin * dt;
      if (f.y > H + 20 || f.x < -30 || f.x > W + 30) { fall.flakes[i] = makeFlake(cfg, false); continue; }
      if (cfg.kind === 'candy') {
        c.save(); c.translate(f.x, f.y); c.rotate(f.rot);
        c.fillStyle = f.col; c.globalAlpha = 0.85;
        c.fillRect(-f.r, -f.r * 0.45, f.r * 2, f.r * 0.9);
        c.restore();
      } else {
        if (cfg.edge) {
          c.beginPath(); c.arc(f.x, f.y, f.r + 1, 0, Math.PI * 2);
          c.fillStyle = 'rgba(' + cfg.edge + ',0.35)'; c.fill();
        }
        c.beginPath(); c.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        c.fillStyle = 'rgba(' + cfg.color + ',' + (0.45 + f.r / 12).toFixed(2) + ')'; c.fill();
      }
    }
    requestAnimationFrame(stepFall);
  }

  /* ---------------------------------------------------------------- applying a theme */

  function sceneBits() {
    var tb = window.__tambola;
    return tb && tb.world && tb.world.scene ? tb.world.scene : null;
  }

  function recolorMotes(scene, t) {
    scene.traverse(function (o) {
      if (!o.isPoints || !o.material) return;
      o.visible = t.motesOn !== false;
      var map = o.material.map, img = map && map.image;
      if (!t.motes || !img || !img.getContext) return;
      var c = img.getContext('2d'), s = img.width;
      c.clearRect(0, 0, s, s);
      var g = c.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
      g.addColorStop(0, 'rgba(' + t.motes + ',0.9)'); g.addColorStop(1, 'rgba(' + t.motes + ',0)');
      c.fillStyle = g; c.fillRect(0, 0, s, s);
      map.needsUpdate = true;
    });
  }

  function repaintScene() {
    var scene = sceneBits();
    if (!scene) return false;
    var tex = scene.background, img = tex && tex.image;
    if (img && img.getContext) {
      paintScene(img.getContext('2d'), img.width, img.height, current);
      tex.needsUpdate = true;
    }
    recolorMotes(scene, THEMES[current]);
    return true;
  }

  var listeners = [];

  function setTheme(name, opts) {
    if (!THEMES[name]) return;
    current = name;
    document.documentElement.setAttribute('data-theme', name);
    try { localStorage.setItem(STORE_KEY, name); } catch (e) { /* private mode: just don't save */ }
    repaintScene();
    setFall(THEMES[name].fall);
    syncButtons();
    if (opts && opts.announce) announce();
    listeners.forEach(function (fn) { fn(name); });
  }

  function cycle(step) {
    var i = ORDER.indexOf(current);
    setTheme(ORDER[(i + (step || 1) + ORDER.length) % ORDER.length], { announce: true });
  }

  /* ---------------------------------------------------------------- controls */

  var toastTimer = 0;
  function announce() {
    var t = THEMES[current];
    flash(t.icon + '  ' + t.label + ' theme');
  }

  // Small banner under the title, shared with speed.js.
  function flash(text, ms) {
    var el = document.getElementById('themeToast');
    if (!el) return;
    el.textContent = text;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, ms || 1600);
  }

  function syncButtons() {
    var t = THEMES[current];
    document.querySelectorAll('[data-theme-pick]').forEach(function (b) {
      var on = b.getAttribute('data-theme-pick') === current;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    var btn = document.getElementById('themeBtn');
    if (btn) {
      btn.querySelector('.tb-icon').textContent = t.icon;
      btn.querySelector('.tb-name').textContent = t.label;
    }
  }

  function buildControls() {
    var stage = document.getElementById('stage');
    if (stage && !document.getElementById('snow')) {
      var cv = document.createElement('canvas');
      cv.id = 'snow'; cv.width = W; cv.height = H;
      var fx = document.getElementById('fx');
      stage.insertBefore(cv, fx ? fx.nextSibling : stage.firstChild);
      fall.canvas = cv; fall.ctx = cv.getContext('2d');
    }

    var row = document.getElementById('startThemes');
    if (row && !row.childElementCount) {
      var label = document.createElement('span');
      label.className = 'st-themes-label'; label.textContent = 'Theme';
      row.appendChild(label);
      ORDER.forEach(function (k) {
        var b = document.createElement('button');
        b.type = 'button'; b.setAttribute('data-theme-pick', k);
        b.textContent = THEMES[k].icon + ' ' + THEMES[k].label;
        b.addEventListener('click', function (e) { e.currentTarget.blur(); setTheme(k); });
        row.appendChild(b);
      });
    }

    if (!document.getElementById('themeBtn')) {
      var tb = document.createElement('button');
      tb.id = 'themeBtn'; tb.type = 'button';
      tb.title = 'Change theme (T)';
      tb.innerHTML = '<span class="tb-icon"></span><span class="tb-name"></span><span class="tb-key">T</span>';
      tb.addEventListener('click', function (e) { e.currentTarget.blur(); cycle(1); });
      document.body.appendChild(tb);
    }
    if (!document.getElementById('themeToast') && stage) {
      var toast = document.createElement('div');
      toast.id = 'themeToast';
      stage.appendChild(toast);
    }
    syncButtons();
  }

  function onKey(e) {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code !== 'KeyT') return;
    var tgt = e.target;
    if (tgt && tgt.closest && tgt.closest('input, textarea, select, [contenteditable]')) return;
    var settings = document.getElementById('settings');
    if (settings && settings.classList.contains('show')) return;
    var tb = window.__tambola;
    if (tb && tb.phase === 'naming') return;
    cycle(e.shiftKey ? -1 : 1);
  }

  function init() {
    buildControls();
    repaintScene();
    setFall(THEMES[current].fall);
    window.addEventListener('keydown', onKey);
  }

  window.OANThemes = {
    themes: THEMES,
    order: ORDER.slice(),
    get current() { return current; },
    paintScene: function (ctx, w, h) { paintScene(ctx, w, h, current); },
    set: function (name) { setTheme(name, { announce: true }); },
    next: function () { cycle(1); },
    prev: function () { cycle(-1); },
    onChange: function (fn) { listeners.push(fn); },
    flash: flash
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
