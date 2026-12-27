/* Real loading percentage for the capitals tour and the Raynham world.
   Appears immediately, tracks resource + world-ready signals, and always
   leaves the screen if load succeeds, fails, or times out. */
(function () {
  'use strict';
  if (window.JF_LOADMETER) return;
  var script = document.currentScript;
  var world = (script && script.getAttribute('data-world')) || 'capitals';
  var started = Date.now();
  var timeoutMs = world === 'raynham' ? 180000 : 90000;
  var done = false;
  var pct = 1;

  var css = document.createElement('style');
  css.textContent = [
    '#jf-loadmeter{position:fixed;left:50%;top:42%;transform:translate(-50%,-50%);z-index:2147482500;',
    'width:min(86vw,320px);box-sizing:border-box;padding:14px 16px 12px;border-radius:14px;',
    'background:rgba(19,41,75,.92);border:1.5px solid #C59B27;color:#fff;text-align:center;',
    'font:600 14px/1.35 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.28);pointer-events:none}',
    '#jf-loadmeter b{display:block;font:700 28px/1 Georgia,serif;color:#C59B27;margin:0 0 6px}',
    '#jf-loadmeter .bar{height:8px;border-radius:99px;background:rgba(255,255,255,.16);overflow:hidden;margin-top:8px}',
    '#jf-loadmeter .bar i{display:block;height:100%;width:1%;background:linear-gradient(90deg,#9E1B32,#C59B27);transition:width .2s}',
    '#jf-loadmeter small{display:block;margin-top:6px;font-weight:500;color:#f4e3a8}',
    'body.in-xr #jf-loadmeter{display:none}',
    'body.jf-loading #fpsplash,body.jf-loading #load:not(.fail),body.jf-loading #status{display:none!important}'
  ].join('');
  (document.head || document.documentElement).appendChild(css);

  function mount() {
    if (document.getElementById('jf-loadmeter') || !document.body) return;
    var el = document.createElement('div');
    el.id = 'jf-loadmeter';
    el.setAttribute('role', 'progressbar');
    el.setAttribute('aria-valuemin', '0');
    el.setAttribute('aria-valuemax', '100');
    el.innerHTML = '<b>1%</b><span>Loading</span><div class="bar"><i></i></div><small></small>';
    document.body.appendChild(el);
    document.body.classList.add('jf-loading');
    paint(1, 'Starting');
  }
  if (document.body) mount();
  else document.addEventListener('DOMContentLoaded', mount);

  function paint(n, label) {
    pct = Math.max(pct, Math.min(100, Math.round(n)));
    var el = document.getElementById('jf-loadmeter');
    if (!el) return;
    el.setAttribute('aria-valuenow', String(pct));
    el.querySelector('b').textContent = pct + '%';
    el.querySelector('.bar i').style.width = pct + '%';
    if (label) el.querySelector('small').textContent = label;
  }

  function hide() {
    if (done) return;
    done = true;
    paint(100, 'Ready');
    var el = document.getElementById('jf-loadmeter');
    if (el) {
      el.style.transition = 'opacity .35s';
      el.style.opacity = '0';
      setTimeout(function () { if (el && el.parentNode) el.parentNode.removeChild(el); }, 400);
    }
    if (document.body) document.body.classList.remove('jf-loading');
  }

  function resourceScore() {
    var entries = performance.getEntriesByType('resource') || [];
    var scripts = document.querySelectorAll('script[src]').length || 1;
    var loadedScripts = 0;
    for (var i = 0; i < entries.length; i++) {
      if (entries[i].initiatorType === 'script' || entries[i].initiatorType === 'link') loadedScripts++;
    }
    var images = 0, imageDone = 0;
    for (var j = 0; j < entries.length; j++) {
      if (entries[j].initiatorType === 'img' || /\.(jpg|jpeg|png|webp|gif)(\?|$)/i.test(entries[j].name)) {
        images++;
        if (entries[j].responseEnd > 0) imageDone++;
      }
    }
    var fetches = 0, fetchDone = 0;
    for (var k = 0; k < entries.length; k++) {
      if (entries[k].initiatorType === 'fetch' || entries[k].initiatorType === 'xmlhttprequest') {
        fetches++;
        if (entries[k].responseEnd > 0) fetchDone++;
      }
    }
    var scriptPart = Math.min(1, loadedScripts / Math.max(scripts, 1));
    var imagePart = images ? imageDone / images : 0;
    var fetchPart = fetches ? fetchDone / fetches : 0;
    return { scriptPart: scriptPart, imagePart: imagePart, fetchPart: fetchPart, entries: entries.length };
  }

  function capitalsReady() {
    return !!(window.__fp && window.__fp.ready);
  }
  function raynhamReady() {
    return !!(window.W3D_READY || window.JFVR_failed);
  }

  function tick() {
    if (done) return;
    mount();
    var s = resourceScore();
    var n;
    var label = 'Loading files';
    if (world === 'raynham') {
      n = 4 + s.scriptPart * 46 + s.fetchPart * 18 + s.imagePart * 16;
      if (window.FP_CORE || window.FP_CORE_SHOWN) { n = Math.max(n, 72); label = 'Building terrain'; }
      if (window.FP_SPAWN_SHOWN) { n = Math.max(n, 84); label = 'Opening the pond'; }
      var loadEl = document.getElementById('load');
      if (loadEl && loadEl.textContent) {
        var m = loadEl.textContent.match(/(\d+)\s*\/\s*(\d+)/);
        if (m) {
          var a = +m[1], b = +m[2] || 1;
          n = Math.max(n, 50 + 40 * (a / b));
          label = loadEl.textContent.replace(/\s+/g, ' ').slice(0, 48);
        }
      }
      if (raynhamReady()) { hide(); return; }
    } else {
      n = 6 + s.scriptPart * 40 + s.fetchPart * 24 + s.imagePart * 18;
      var st = document.getElementById('status');
      if (st && st.textContent) label = st.textContent.slice(0, 48);
      if (capitalsReady()) { hide(); return; }
    }
    if (Date.now() - started > timeoutMs) {
      paint(Math.max(pct, 99), 'Load timed out');
      hide();
      return;
    }
    paint(Math.min(97, n), label);
  }

  try {
    var po = new PerformanceObserver(function () { tick(); });
    po.observe({ entryTypes: ['resource'] });
  } catch (e) {}
  setInterval(tick, 200);
  window.addEventListener('load', tick);
  window.JF_LOADMETER = { hide: hide, tick: tick };
})();
