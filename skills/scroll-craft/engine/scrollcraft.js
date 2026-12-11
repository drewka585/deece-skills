/* scrollcraft engine (DeeCe Digital)
 *
 * Drives hand-written HTML from scroll. You write the page; this file reads data-sc-*
 * attributes and moves what they mark. It never creates sections or layout of its own.
 * Copy it into each build next to scrollcraft.css and leave it unedited. Page-specific
 * behavior belongs in the page's own script, reading --sc-p and the events below.
 *
 *   <script src="scrollcraft.js"></script>
 *   <script>ScrollCraft.mount(document.body)</script>
 *
 * ACTS (blocks of scroll time)
 *   data-sc-act="scrub|pin|pan|flow"  scrub, pin and pan are pinned: the first .sc-stage or
 *                                     [data-sc-stage] child sticks while the act scrolls by.
 *                                     flow is an ordinary section. Default flow.
 *   data-sc-span="2.5"                pinned acts: total height in viewport heights (default 1.5).
 *   --sc-p                            act progress 0..1, written on the act for CSS and page JS.
 *                                     pinned: 0 when the act top meets the viewport top, 1 when
 *                                     its bottom meets the viewport bottom. flow: 0 when its top
 *                                     enters from below, 1 when its bottom leaves at the top.
 *
 * DEVICES
 *   <video data-sc-scrub data-sc-src="a.mp4" data-sc-src-mobile="a-m.mp4" poster="a.webp">
 *        scroll scrubs the clip. The file is fetched into a blob so seeking never depends on
 *        the server's range support. By default clip time spans the stage's whole time on
 *        screen (slide in, pin, slide out), so the picture never sits still while the page
 *        moves. data-sc-clip-map="travel" maps it to the pinned travel only.
 *        data-sc-dwell="0.3" slows the clip through the middle of the act and speeds the
 *        edges (0..0.9). data-sc-lerp="0.18" is the playhead smoothing per frame.
 *   <canvas data-sc-sequence="frames/f{i}.webp:120:1">  image sequence: template:count:first.
 *   data-sc-pan="0.1"           a wide rail inside a pan act. Travels its own overflow plus
 *                               this fraction of the viewport width, so the last item settles
 *                               clear of the edge.
 *   data-sc-parallax="-0.15"    vertical drift of rate x viewport across the act. Negative
 *                               moves up faster than the page. Clamped to +-0.5.
 *   data-sc-cue="from [to [in [out]]]"
 *                               opacity and rise keyed to act progress. One value fades in
 *                               and holds to the end. Two values fade in, hold, fade out.
 *                               in/out are ramp lengths as fractions of the window, default
 *                               0.3. in = 0 means already visible when the window opens.
 *   data-sc-rise="1"            rise multiplier for a cue (0 = fade only). Base rise 24px.
 *   data-sc-kinetic="lines|words|chars"
 *                               splits the text into masked units that arrive in sequence.
 *                               On a cue the units follow the cue. Elsewhere they play once
 *                               when the element enters the viewport.
 *   data-sc-reveal="up|down|left|right|iris"  clip-path wipe. data-sc-reveal-at="0 0.6" sets
 *                               the window inside the act. Outside an act it plays on entry.
 *   data-sc-count="0 4200"      number that counts across its cue window, or across
 *                               data-sc-count-at="a b". Outside an act it counts once on
 *                               entry over data-sc-count-ms (default 1400). Real numbers only.
 *   data-sc-in                  one-shot entry reveal (adds .sc-in). data-sc-stagger="60" on a
 *                               parent staggers its children by that many ms.
 *   data-sc-drift="#0b0d10"     on an act: the page ground (--sc-canvas) blends to this color
 *                               while the act holds the middle of the viewport.
 *   data-sc-progress            gets --sc-page-p (0..1 down the whole page) and a scaleX.
 *
 * POINTER (fine pointer only, off under reduced motion)
 *   data-sc-tilt="6"            tilts toward the pointer, max degrees.
 *   data-sc-magnet="0.3"        pulled toward the pointer by this share of the offset.
 *   data-sc-spotlight           writes --sc-mx / --sc-my (0..1) for a light that follows.
 *
 * WORLDFLIGHT (one continuous flight instead of acts)
 *   <div data-sc-mode="worldflight" data-sc-seam="0.15">
 *     <div data-sc-world>
 *       <div data-sc-segment data-sc-waypoint="Gate" data-sc-w="1.6" data-sc-linger="0.2">
 *         <img class="sc-world__poster" src="assets/gate.webp" alt="">
 *         <video muted playsinline data-sc-src="assets/gate.mp4" data-sc-src-mobile="assets/gate-m.mp4"></video>
 *       </div>
 *       (one segment per leg, in travel order)
 *     </div>
 *     <div data-sc-world-copy>
 *       <section data-sc-copy data-sc-window="hero"> opening line </section>
 *       <section data-sc-copy data-sc-window="0.3 0.5"> mid-flight line, fractions of the track </section>
 *       <section data-sc-copy data-sc-window="finale"> arrival line </section>
 *     </div>
 *     <div aria-hidden="true" data-sc-spacer></div>
 *   </div>
 *   One fixed stage for the whole run, so there are no act seams. Segments own data-sc-w
 *   viewport heights each (default 1.3) and cross-fade over data-sc-seam viewport heights.
 *   Every clip stays mounted. The world element carries --sc-seg (index) and --sc-segp, and
 *   fires a bubbling "sc:waypoint" event {index, label} when the leg changes.
 *
 * PROVENANCE AND X-RAY
 *   data-sc-src="video|still|real|code" on any non-video layer says where it came from.
 *   Add ?xray to the URL or press x to tint and label every marked layer. Off by default.
 *
 * REDUCED MOTION
 *   Cues still fade, nothing translates, clips are never fetched (posters hold), pointer
 *   devices stay still, worldflight posters cross-fade through the same seams.
 *
 * FOR THE HARNESS
 *   ScrollCraft.idle()   true when every playhead has reached its target and no clip seeks.
 *   ScrollCraft.state()  acts, clips and world as plain data.
 */
(function (root) {
  'use strict';

  var mq = function (q) { return root.matchMedia ? root.matchMedia(q) : { matches: false }; };
  var REDUCED = mq('(prefers-reduced-motion: reduce)').matches;
  var FINE = mq('(hover: hover) and (pointer: fine)').matches;
  var narrow = function () { return mq('(max-width: 860px)').matches || mq('(hover: none) and (pointer: coarse)').matches; };

  function num(v, d) { var n = parseFloat(v); return isNaN(n) ? d : n; }
  function nums(v) { return String(v || '').trim().split(/[\s,]+/).filter(Boolean).map(parseFloat); }
  function clamp(x, lo, hi) { return Math.min(hi, Math.max(lo, x)); }
  function unit(x) { return clamp(x, 0, 1); }
  function ease(x) { x = unit(x); return 1 - Math.pow(1 - x, 3); }
  function attr(el, n) { return el.getAttribute(n); }
  function all(scope, sel) { return Array.prototype.slice.call(scope.querySelectorAll(sel)); }

  // Slow through the middle, quicker at the edges, endpoints fixed. Derivative 1 + k*cos(2*pi*x)
  // is lowest at x = 0.5, so the frame under the copy is the one that lingers.
  function settle(x, k) {
    if (!k) return x;
    k = clamp(k, 0, 0.9);
    return x - (k * Math.sin(2 * Math.PI * x)) / (2 * Math.PI);
  }

  // ---- color ----------------------------------------------------------------------------
  function rgb(str) {
    str = String(str || '').trim();
    var h = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(str);
    if (h) {
      var s = h[1].length === 3 ? h[1].replace(/./g, '$&$&') : h[1];
      return [0, 2, 4].map(function (i) { return parseInt(s.substr(i, 2), 16); });
    }
    var m = /rgba?\(([^)]+)\)/i.exec(str);
    return m ? m[1].split(/[\s,\/]+/).slice(0, 3).map(parseFloat) : null;
  }
  function mix(a, b, t) {
    return 'rgb(' + [0, 1, 2].map(function (i) { return Math.round(a[i] + (b[i] - a[i]) * t); }).join(',') + ')';
  }

  // ---- text splitting --------------------------------------------------------------------
  function wrapUnit(text, cls) {
    var mask = document.createElement('span');
    mask.className = 'sc-split' + (cls ? ' ' + cls : '');
    var inner = document.createElement('span');
    inner.className = 'sc-split__i';
    inner.textContent = text;
    mask.appendChild(inner);
    return mask;
  }

  function split(el, mode) {
    if (el.__scUnits) return el.__scUnits;
    var label = el.textContent.replace(/\s+/g, ' ').trim();
    if (!el.hasAttribute('aria-label')) el.setAttribute('aria-label', label);
    var words = label.split(' ');
    el.textContent = '';
    var units = [];
    if (mode === 'chars') {
      words.forEach(function (w, wi) {
        var wordBox = document.createElement('span');
        wordBox.className = 'sc-split-word';
        wordBox.setAttribute('aria-hidden', 'true');
        Array.prototype.forEach.call(w, function (ch) { var u = wrapUnit(ch); wordBox.appendChild(u); units.push(u.firstChild); });
        el.appendChild(wordBox);
        if (wi < words.length - 1) el.appendChild(document.createTextNode(' '));
      });
    } else {
      var spans = words.map(function (w, wi) {
        var u = wrapUnit(w);
        u.setAttribute('aria-hidden', 'true');
        el.appendChild(u);
        if (wi < words.length - 1) el.appendChild(document.createTextNode(' '));
        return u;
      });
      if (mode === 'words') {
        units = spans.map(function (s) { return s.firstChild; });
      } else {
        // lines: group words by their rendered top, then rebuild one mask per line
        var rows = [], lastTop = null;
        spans.forEach(function (s) {
          var t = s.offsetTop;
          if (lastTop === null || Math.abs(t - lastTop) > 2) { rows.push([]); lastTop = t; }
          rows[rows.length - 1].push(s.textContent);
        });
        el.textContent = '';
        rows.forEach(function (r, ri) {
          var u = wrapUnit(r.join(' '), 'sc-split--line');
          u.setAttribute('aria-hidden', 'true');
          el.appendChild(u);
          if (ri < rows.length - 1) el.appendChild(document.createTextNode(' '));
          units.push(u.firstChild);
        });
      }
    }
    el.classList.add('sc-is-split');
    el.__scUnits = units;
    units.forEach(function (u, i) { u.style.setProperty('--sc-i', i); });
    return units;
  }

  // ---- the instance ----------------------------------------------------------------------
  function mount(scope, options) {
    scope = scope || document.body;
    options = options || {};
    var reduce = options.reducedMotion != null ? !!options.reducedMotion : REDUCED;
    var doc = document.documentElement;
    var vh = root.innerHeight, vw = root.innerWidth;
    var acts = [], clips = [], sequences = [], pointers = [], counters = [], world = null;
    var drifts = [], progressBars = all(scope, '[data-sc-progress]');
    var baseCanvas = rgb(getComputedStyle(doc).getPropertyValue('--sc-canvas')) || rgb(getComputedStyle(document.body).backgroundColor) || [0, 0, 0];
    var lastY = -1, lastVh = -1, dirty = true, pointer = { x: 0.5, y: 0.5, px: -1, py: -1 };

    // acts
    all(scope, '[data-sc-act]').forEach(function (el) {
      var type = attr(el, 'data-sc-act') || 'flow';
      var pinned = type === 'scrub' || type === 'pin' || type === 'pan';
      var stage = null;
      if (pinned) {
        stage = el.querySelector(':scope > .sc-stage, :scope > [data-sc-stage]') || el.querySelector('.sc-stage, [data-sc-stage]');
        if (stage) stage.classList.add('sc-stage');
        el.classList.add('sc-act--pinned');
      }
      var act = {
        el: el, type: type, pinned: pinned && !!stage, stage: stage,
        span: Math.max(1, num(attr(el, 'data-sc-span'), 1.5)),
        top: 0, h: 0, p: 0, cues: [], reveals: [], parallax: [], pans: [], kinetics: [],
        drift: rgb(attr(el, 'data-sc-drift'))
      };
      all(el, '[data-sc-cue]').forEach(function (c) {
        if (c.closest('[data-sc-act]') !== el) return;
        var v = nums(attr(c, 'data-sc-cue'));
        var cue = {
          el: c, from: unit(isNaN(v[0]) ? 0 : v[0]), to: v.length > 1 ? unit(v[1]) : 1,
          rin: v.length > 2 ? unit(v[2]) : 0.3, rout: v.length > 3 ? unit(v[3]) : (v.length > 1 ? 0.3 : 0),
          rise: num(attr(c, 'data-sc-rise'), 1), units: null, count: null, o: -1
        };
        if (cue.to <= cue.from) cue.to = Math.min(1, cue.from + 0.05);
        var kin = attr(c, 'data-sc-kinetic');
        if (kin) cue.units = split(c, kin);
        act.cues.push(cue);
      });
      all(el, '[data-sc-reveal]').forEach(function (r) {
        if (r.closest('[data-sc-act]') !== el) return;
        var w = nums(attr(r, 'data-sc-reveal-at'));
        act.reveals.push({ el: r, dir: attr(r, 'data-sc-reveal') || 'up', a: isNaN(w[0]) ? 0 : w[0], b: isNaN(w[1]) ? 0.6 : w[1] });
      });
      all(el, '[data-sc-parallax]').forEach(function (x) {
        if (x.closest('[data-sc-act]') === el) act.parallax.push({ el: x, rate: clamp(num(attr(x, 'data-sc-parallax'), 0), -0.5, 0.5) });
      });
      all(el, '[data-sc-pan]').forEach(function (x) {
        if (x.closest('[data-sc-act]') === el) act.pans.push({ el: x, extra: num(attr(x, 'data-sc-pan'), 0) });
      });
      if (act.drift) drifts.push(act);
      acts.push(act);
    });

    function actOf(el) {
      var a = el.closest('[data-sc-act]');
      for (var i = 0; i < acts.length; i++) if (acts[i].el === a) return acts[i];
      return null;
    }

    // clips
    all(scope, 'video[data-sc-scrub]').forEach(function (v) {
      if (v.closest('[data-sc-mode="worldflight"]')) return;
      var act = actOf(v);
      var host = (act && act.stage) || v.parentNode;
      clips.push({
        el: v, act: act, host: host, cur: 0, target: 0, ready: false,
        travel: (attr(v, 'data-sc-clip-map') || (act && attr(act.el, 'data-sc-clip-map'))) === 'travel',
        dwell: clamp(num(attr(v, 'data-sc-dwell'), act ? num(attr(act.el, 'data-sc-dwell'), 0) : 0), 0, 0.9),
        lerp: reduce ? 1 : clamp(num(attr(v, 'data-sc-lerp'), act ? num(attr(act.el, 'data-sc-lerp'), 0.18) : 0.18), 0.02, 1)
      });
    });

    function clipSource(v) {
      return (narrow() && attr(v, 'data-sc-src-mobile')) || attr(v, 'data-sc-src') || v.getAttribute('src');
    }

    function loadClip(c, onReady) {
      var v = c.el, src = clipSource(v);
      v.muted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'auto';
      v.removeAttribute('autoplay'); v.removeAttribute('loop');
      if (reduce || !src) return;   // reduced motion: the poster is the picture
      var go = function (url) {
        v.addEventListener('loadeddata', function () {
          c.ready = true;
          try { v.pause(); } catch (e) {}
          v.classList.add('sc-has-clip');
          if (c.host && c.host.classList) c.host.classList.add('sc-has-clip');
          if (onReady) onReady();
          dirty = true;
        }, { once: true });
        v.src = url;
        v.load();
      };
      if (root.fetch && root.URL && URL.createObjectURL) {
        fetch(src).then(function (r) { if (!r.ok) throw new Error(r.status); return r.blob(); })
          .then(function (b) { go(URL.createObjectURL(b)); })
          .catch(function () { go(src); });
      } else {
        go(src);
      }
    }

    // image sequences
    all(scope, 'canvas[data-sc-sequence]').forEach(function (cv) {
      var parts = String(attr(cv, 'data-sc-sequence')).split(':');
      var count = parseInt(parts[1], 10) || 1, first = parseInt(parts[2], 10) || 0;
      var frames = [];
      if (!reduce) {
        for (var i = 0; i < count; i++) {
          var img = new Image();
          img.decoding = 'async';
          img.src = parts[0].replace('{i}', String(first + i));
          frames.push(img);
        }
      }
      sequences.push({ el: cv, act: actOf(cv), frames: frames, count: count, last: -1, ctx: cv.getContext('2d') });
    });

    // one-shot entry work: data-sc-in, staggers, kinetic and reveals outside acts, counters
    var io = root.IntersectionObserver ? new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        enter(e.target);
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.01 }) : null;

    function enter(el) {
      if (el.__scCount) startCount(el.__scCount);
      el.classList.add('sc-in');
      if (el.hasAttribute('data-sc-stagger')) {
        var step = num(attr(el, 'data-sc-stagger'), 60);
        Array.prototype.forEach.call(el.children, function (k, i) {
          k.style.transitionDelay = (i * step) + 'ms';
          k.classList.add('sc-in');
        });
      }
    }

    all(scope, '[data-sc-kinetic]').forEach(function (k) {
      if (k.hasAttribute('data-sc-cue')) return;
      split(k, attr(k, 'data-sc-kinetic'));
      if (!k.hasAttribute('data-sc-in')) k.setAttribute('data-sc-in', '');
    });
    all(scope, '[data-sc-reveal]').forEach(function (r) {
      if (!actOf(r) && !r.hasAttribute('data-sc-in')) r.setAttribute('data-sc-in', '');
    });
    all(scope, '[data-sc-count]').forEach(function (el) {
      var v = nums(attr(el, 'data-sc-count'));
      var text = el.textContent.trim();
      var dec = ((String(v[1]).split('.')[1]) || '').length;
      var c = { el: el, from: v[0] || 0, to: isNaN(v[1]) ? (v[0] || 0) : v[1], dec: dec,
        prefix: attr(el, 'data-sc-prefix') || '', suffix: attr(el, 'data-sc-suffix') || '',
        win: nums(attr(el, 'data-sc-count-at')), ms: num(attr(el, 'data-sc-count-ms'), 1400), act: actOf(el), done: false, text: text };
      counters.push(c);
      if (reduce) { setCount(c, 1); return; }
      if (!c.act) { el.__scCount = c; setCount(c, 0); if (io) io.observe(el); else setCount(c, 1); }
    });
    all(scope, '[data-sc-in], [data-sc-stagger]').forEach(function (el) {
      if (io && !reduce) io.observe(el); else enter(el);
    });

    function setCount(c, t) {
      var n = c.from + (c.to - c.from) * t;
      c.el.textContent = c.prefix + n.toLocaleString('en-US', { minimumFractionDigits: c.dec, maximumFractionDigits: c.dec }) + c.suffix;
    }
    function startCount(c) {
      if (c.done) return;
      c.done = true;
      var t0 = performance.now();
      (function tick(now) {
        var t = unit((now - t0) / c.ms);
        setCount(c, ease(t));
        if (t < 1) requestAnimationFrame(tick);
      })(t0);
    }

    // pointer devices
    if (FINE && !reduce) {
      all(scope, '[data-sc-tilt], [data-sc-magnet], [data-sc-spotlight]').forEach(function (el) {
        pointers.push({ el: el, tilt: num(attr(el, 'data-sc-tilt'), 0), magnet: num(attr(el, 'data-sc-magnet'), 0),
          spot: el.hasAttribute('data-sc-spotlight'), x: 0, y: 0, tx: 0, ty: 0, mx: 0.5, my: 0.5 });
      });
      if (pointers.length) {
        root.addEventListener('pointermove', function (e) { pointer.px = e.clientX; pointer.py = e.clientY; dirty = true; }, { passive: true });
        document.addEventListener('pointerleave', function () { pointer.px = -1; dirty = true; });
      }
    }

    // worldflight
    var wfEl = scope.querySelector('[data-sc-mode="worldflight"]');
    if (wfEl) {
      var stage = wfEl.querySelector('[data-sc-world]');
      var copyLayer = wfEl.querySelector('[data-sc-world-copy]');
      var spacer = wfEl.querySelector('[data-sc-spacer]');
      if (stage) stage.classList.add('sc-world');
      if (copyLayer) copyLayer.classList.add('sc-world__copy');
      if (spacer) spacer.classList.add('sc-world__spacer');
      world = {
        el: wfEl, stage: stage, copyLayer: copyLayer, spacer: spacer, seam: Math.max(0.02, num(attr(wfEl, 'data-sc-seam'), 0.12)),
        segs: [], copies: [], total: 0, seg: -1, top: 0, h: 0, t: 0,
        lerp: reduce ? 1 : clamp(num(attr(wfEl, 'data-sc-lerp'), 0.18), 0.02, 1)
      };
      var at = 0;
      all(stage || wfEl, '[data-sc-segment]').forEach(function (s, i) {
        var w = Math.max(0.2, num(attr(s, 'data-sc-w'), 1.3));
        s.classList.add('sc-world__seg');
        s.style.zIndex = String(i + 1);
        var v = s.querySelector('video');
        var seg = { el: s, w: w, start: at, end: at + w, linger: clamp(num(attr(s, 'data-sc-linger'), 0), 0, 0.6),
          label: attr(s, 'data-sc-waypoint') || '', clip: v ? { el: v, host: s, cur: 0, target: 0, ready: false, lerp: world.lerp } : null };
        at += w;
        world.segs.push(seg);
        if (seg.clip) loadClip(seg.clip);
      });
      world.total = at;
      all(wfEl, '[data-sc-copy]').forEach(function (c) {
        var w = String(attr(c, 'data-sc-window') || '').trim(), win;
        if (w === 'hero') win = { from: 0, to: 0.08, rin: 0, rout: 0.5 };
        else if (w === 'finale') win = { from: 0.92, to: 1, rin: 0.5, rout: 0 };
        else {
          var v = nums(w);
          win = { from: unit(v[0] || 0), to: unit(isNaN(v[1]) ? 1 : v[1]), rin: isNaN(v[2]) ? 0.3 : unit(v[2]), rout: isNaN(v[3]) ? 0.3 : unit(v[3]) };
        }
        win.el = c;
        world.copies.push(win);
      });
    }

    clips.forEach(function (c) { loadClip(c); });

    // ---- layout ----------------------------------------------------------------------------
    function measure() {
      vh = root.innerHeight; vw = root.innerWidth;
      // vh units, not pixels, so a phone toolbar collapsing mid-scroll does not resize every act
      acts.forEach(function (a) {
        // reduced motion leaves a pan rail as a native horizontal scroller, so it needs no scroll room
        if (a.pinned) a.el.style.height = reduce && a.type === 'pan' ? 'auto' : (a.span * 100) + 'vh';
      });
      if (world && world.spacer) world.spacer.style.height = ((world.total + 1) * 100) + 'vh';
      var sy = root.scrollY;
      acts.forEach(function (a) {
        var r = a.el.getBoundingClientRect();
        a.top = r.top + sy; a.h = r.height;
      });
      if (world) { var r = world.el.getBoundingClientRect(); world.top = r.top + sy; world.h = r.height; }
      dirty = true;
    }

    function warnStages() {
      acts.forEach(function (a) {
        if (!a.pinned) return;
        var held = /sticky/.test(getComputedStyle(a.stage).position);
        if (!held) console.warn('[scrollcraft] a pinned stage is not sticky, so it scrolls away instead of holding. Look for a rule overriding .sc-stage position.', a.stage);
      });
    }

    // ---- per-frame -------------------------------------------------------------------------
    function cueValue(c, p) {
      var len = c.to - c.from;
      var inEnd = c.from + len * c.rin, outStart = c.to - len * c.rout;
      if (p < c.from) return c.rin === 0 && c.from === 0 ? 1 : 0;
      if (p < inEnd) return (p - c.from) / (inEnd - c.from);
      if (p <= outStart || c.rout === 0) return 1;
      if (p < c.to) return 1 - (p - outStart) / (c.to - outStart);
      return 0;
    }

    function paintCue(c, p) {
      var o = unit(cueValue(c, p));
      if (Math.abs(o - c.o) < 0.002) return;
      c.o = o;
      var rise = reduce ? 0 : (1 - ease(o)) * 24 * c.rise;
      if (c.units) {
        c.el.style.opacity = 1;
        var n = c.units.length;
        c.units.forEach(function (u, i) {
          // each unit starts a little later; the last one finishes as the cue reaches full
          var start = n > 1 ? (i / n) * 0.6 : 0;
          var t = unit((o - start) / (1 - start));
          u.style.opacity = t.toFixed(3);
          u.style.transform = reduce ? 'none' : 'translateY(' + ((1 - ease(t)) * 100).toFixed(1) + '%)';
        });
      } else {
        c.el.style.opacity = o.toFixed(3);
        c.el.style.transform = rise ? 'translateY(' + rise.toFixed(1) + 'px)' : 'none';
      }
      c.el.style.visibility = o < 0.002 ? 'hidden' : '';
    }

    function paintReveal(r, p) {
      var t = reduce ? 1 : ease(unit((p - r.a) / Math.max(0.01, r.b - r.a)));
      var k = ((1 - t) * 100).toFixed(2) + '%';
      var clip = r.dir === 'down' ? 'inset(0 0 ' + k + ' 0)'
        : r.dir === 'left' ? 'inset(0 0 0 ' + k + ')'
        : r.dir === 'right' ? 'inset(0 ' + k + ' 0 0)'
        : r.dir === 'iris' ? 'circle(' + (t * 75).toFixed(2) + '% at 50% 50%)'
        : 'inset(' + k + ' 0 0 0)';
      r.el.style.clipPath = clip;
    }

    function clipProgress(c, y) {
      var a = c.act;
      if (!a) return 0;
      if (c.travel || !a.pinned) return a.p;
      // whole visible life: from the act top entering at the bottom to its bottom leaving the top
      return unit((y - (a.top - vh)) / (a.h + vh));
    }

    function stepClip(c) {
      var v = c.el;
      if (!c.ready || !v.duration) return true;
      var max = Math.max(0, v.duration - 0.04);
      var target = clamp(c.target * max, 0, max);
      c.cur += (target - c.cur) * c.lerp;
      if (Math.abs(target - c.cur) < 0.004) c.cur = target;
      if (!v.seeking && Math.abs(v.currentTime - c.cur) > 1 / 90) {
        try { v.currentTime = c.cur; } catch (e) {}
      }
      return c.cur === target && !v.seeking;
    }

    function paintSequence(s) {
      var p = s.act ? s.act.p : 0;
      var i = Math.round(p * (s.count - 1));
      if (i === s.last || !s.frames.length) return;
      var img = s.frames[i];
      if (!img || !img.complete || !img.naturalWidth) return;
      s.last = i;
      var cv = s.el, w = cv.clientWidth, h = cv.clientHeight, dpr = Math.min(2, root.devicePixelRatio || 1);
      if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
      var scale = Math.max(cv.width / img.naturalWidth, cv.height / img.naturalHeight);
      var dw = img.naturalWidth * scale, dh = img.naturalHeight * scale;
      s.ctx.drawImage(img, (cv.width - dw) / 2, (cv.height - dh) / 2, dw, dh);
    }

    function paintDrift(y) {
      if (!drifts.length) return;
      var mid = y + vh / 2, color = baseCanvas, prev = baseCanvas, t = 1;
      for (var i = 0; i < drifts.length; i++) {
        var a = drifts[i];
        if (mid >= a.top) {
          prev = color;
          color = a.drift;
          t = unit((mid - a.top) / (vh * 0.5));
        }
      }
      doc.style.setProperty('--sc-canvas', mix(prev, color, t));
    }

    function paintWorld(y) {
      var W = world, track = Math.max(1, W.h - vh);
      W.t = unit((y - W.top) / track);
      var pos = W.t * W.total, half = W.seam / 2, active = 0;
      var on = y + vh > W.top && y < W.top + W.h;
      if (W.stage) W.stage.style.visibility = on ? '' : 'hidden';
      if (W.copyLayer) W.copyLayer.style.visibility = on ? '' : 'hidden';
      W.segs.forEach(function (s, i) {
        var o = i === 0 ? 1 : unit((pos - (s.start - half)) / W.seam);
        s.el.style.opacity = o.toFixed(3);
        if (pos >= s.start - half) active = i;
        if (s.clip) s.clip.target = settle(unit((pos - s.start) / s.w), s.linger);
      });
      var seg = W.segs[active];
      if (W.stage) {
        W.stage.style.setProperty('--sc-seg', active);
        W.stage.style.setProperty('--sc-segp', seg ? unit((pos - seg.start) / seg.w).toFixed(4) : 0);
      }
      if (active !== W.seg) {
        W.seg = active;
        W.el.dispatchEvent(new CustomEvent('sc:waypoint', { bubbles: true, detail: { index: active, label: seg ? seg.label : '' } }));
      }
      W.copies.forEach(function (c) { paintCue(c, W.t); });
    }

    function paintPointers() {
      var settled = true;
      pointers.forEach(function (d) {
        var r = d.el.getBoundingClientRect();
        var inside = pointer.px >= 0 && pointer.px >= r.left - 40 && pointer.px <= r.right + 40 && pointer.py >= r.top - 40 && pointer.py <= r.bottom + 40;
        var nx = inside ? (pointer.px - r.left) / r.width : 0.5, ny = inside ? (pointer.py - r.top) / r.height : 0.5;
        d.tx = inside ? nx - 0.5 : 0; d.ty = inside ? ny - 0.5 : 0;
        d.x += (d.tx - d.x) * 0.14; d.y += (d.ty - d.y) * 0.14;
        if (Math.abs(d.tx - d.x) > 0.001 || Math.abs(d.ty - d.y) > 0.001) settled = false;
        var tf = '';
        if (d.magnet) tf += 'translate(' + (d.x * r.width * d.magnet).toFixed(2) + 'px,' + (d.y * r.height * d.magnet).toFixed(2) + 'px) ';
        if (d.tilt) tf += 'perspective(900px) rotateX(' + (-d.y * d.tilt * 2).toFixed(2) + 'deg) rotateY(' + (d.x * d.tilt * 2).toFixed(2) + 'deg)';
        if (tf) d.el.style.transform = tf;
        if (d.spot) { d.el.style.setProperty('--sc-mx', (d.x + 0.5).toFixed(4)); d.el.style.setProperty('--sc-my', (d.y + 0.5).toFixed(4)); }
      });
      return settled;
    }

    var settledClips = true;
    function frame() {
      var y = root.scrollY;
      if (root.innerHeight !== lastVh) { lastVh = root.innerHeight; measure(); }
      var moved = y !== lastY || dirty;
      lastY = y; dirty = false;

      if (moved) {
        acts.forEach(function (a) {
          var p = a.pinned ? (y - a.top) / Math.max(1, a.h - vh) : (y + vh - a.top) / (a.h + vh);
          a.p = unit(p);
          a.el.style.setProperty('--sc-p', a.p.toFixed(4));
          var near = y + vh * 2.25 > a.top && y < a.top + a.h + vh * 1.25;
          if (!near) return;
          a.cues.forEach(function (c) { paintCue(c, a.p); });
          a.reveals.forEach(function (r) { paintReveal(r, a.p); });
          if (!reduce) {
            a.parallax.forEach(function (x) { x.el.style.transform = 'translate3d(0,' + (x.rate * (a.p - 0.5) * vh).toFixed(1) + 'px,0)'; });
            a.pans.forEach(function (x) {
              var over = Math.max(0, x.el.scrollWidth - (a.stage || a.el).clientWidth) + x.extra * vw;
              x.el.style.transform = 'translate3d(' + (-a.p * over).toFixed(1) + 'px,0,0)';
            });
          }
        });
        counters.forEach(function (c) {
          if (!c.act || reduce) return;
          var cue = c.el.closest('[data-sc-cue]');
          var a = c.win.length > 1 ? c.win[0] : null, b = c.win.length > 1 ? c.win[1] : null;
          if (a === null && cue) { var v = nums(attr(cue, 'data-sc-cue')); a = v[0] || 0; b = v.length > 1 ? v[1] : Math.min(1, a + 0.4); }
          if (a === null) { a = 0; b = 0.5; }
          setCount(c, ease(unit((c.act.p - a) / Math.max(0.01, b - a))));
        });
        clips.forEach(function (c) { c.target = settle(clipProgress(c, y), c.dwell); });
        sequences.forEach(paintSequence);
        paintDrift(y);
        if (world) paintWorld(y);
        var max = Math.max(1, doc.scrollHeight - vh);
        progressBars.forEach(function (b) {
          var pp = unit(y / max);
          b.style.setProperty('--sc-page-p', pp.toFixed(4));
          b.style.transform = 'scaleX(' + pp.toFixed(4) + ')';
        });
      }

      settledClips = true;
      clips.forEach(function (c) { if (!stepClip(c)) settledClips = false; });
      if (world) world.segs.forEach(function (s) { if (s.clip && !stepClip(s.clip)) settledClips = false; });
      if (pointers.length) paintPointers();
      requestAnimationFrame(frame);
    }

    // ---- x-ray -------------------------------------------------------------------------------
    function xray(on) {
      doc.classList.toggle('sc-xray', on);
      all(scope, '[data-sc-src]').forEach(function (el) {
        var kind = el.tagName === 'VIDEO' ? 'video' : attr(el, 'data-sc-src');
        if (!/^(video|still|real|code)$/.test(kind)) return;
        el.setAttribute('data-sc-xray', on ? kind : '');
        if (!on) el.removeAttribute('data-sc-xray');
      });
    }
    if (/[?&]xray\b/.test(location.search)) xray(true);
    root.addEventListener('keydown', function (e) {
      if (e.key === 'x' && !e.metaKey && !e.ctrlKey && !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && !e.target.isContentEditable) {
        xray(!doc.classList.contains('sc-xray'));
      }
    });

    // ---- start -------------------------------------------------------------------------------
    measure();
    var ro = root.ResizeObserver ? new ResizeObserver(function () { measure(); }) : null;
    if (ro) ro.observe(document.body); else root.addEventListener('resize', measure);
    root.addEventListener('load', measure);
    scope.classList.add('sc-ready');
    doc.classList.add('sc-ready');
    if (reduce) doc.classList.add('sc-reduced');
    requestAnimationFrame(function () { warnStages(); frame(); });

    var api = {
      root: scope,
      reduced: reduce,
      refresh: measure,
      idle: function () {
        var list = clips.concat(world ? world.segs.map(function (s) { return s.clip; }).filter(Boolean) : []);
        return settledClips && list.every(function (c) { return !c.el.seeking; });
      },
      state: function () {
        return {
          acts: acts.map(function (a) {
            return { type: a.type, pinned: a.pinned, top: a.top, height: a.h, p: a.p,
              silence: a.el.hasAttribute('data-sc-silence'), id: a.el.id || '',
              cues: a.cues.map(function (c) { return [c.from, c.to, c.rin, c.rout]; }) };
          }),
          clips: clips.map(function (c) {
            return { ready: c.ready, time: c.el.currentTime, duration: c.el.duration || 0, target: c.target,
              act: c.act ? acts.indexOf(c.act) : -1 };
          }),
          world: world ? { t: world.t, seg: world.seg, top: world.top, height: world.h } : null
        };
      }
    };
    ScrollCraft.instances.push(api);
    return api;
  }

  var ScrollCraft = {
    mount: mount,
    reduce: REDUCED,
    instances: [],
    idle: function () { return ScrollCraft.instances.every(function (i) { return i.idle(); }); },
    state: function () { return ScrollCraft.instances.map(function (i) { return i.state(); }); }
  };
  root.ScrollCraft = ScrollCraft;
})(window);
