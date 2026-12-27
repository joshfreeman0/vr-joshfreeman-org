/* Host bridge for the Raynham world on vr.joshfreeman.org.
   API calls go to the shared Worker at fowlingpond.com. Spot URLs from the API are rewritten
   from /vr/... to /raynham/vr/.... Private destinations are dropped. */
(function () {
  'use strict';
  var API = 'https://fowlingpond.com/api';
  var WORLD = '/raynham/vr/';
  var BLOCK = /(?:^|[/?#])(turtle|hunt\/se-ma|hunt\/sw-ma|vesta|vestals|atrium-vestae)(?:$|[/?#=&])/i;

  function rewriteUrl(url) {
    if (!url || typeof url !== 'string') return url;
    if (url.indexOf('/?spot=') === 0) return '/raynham/' + url;
    if (url.indexOf('/vr/') === 0) return '/raynham' + url;
    if (url.indexOf('/vr?') === 0) return '/raynham/vr/' + url.slice(3);
    if (url === '/vr' || url === '/vr/') return WORLD;
    return url;
  }

  function blocked(item) {
    var blob = [item && item.id, item && item.title, item && item.url, item && item.venue_url, item && item.venue].join(' ');
    return BLOCK.test(blob);
  }

  function api(path, opts) {
    return fetch(API + path, opts).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (data) {
        if (!r.ok) {
          var err = new Error((data && data.error) || ('http_' + r.status));
          err.status = r.status;
          throw err;
        }
        return data;
      });
    });
  }

  function rewriteList(list) {
    if (!Array.isArray(list)) return list;
    return list.filter(function (item) { return !blocked(item); }).map(function (item) {
      var copy = Object.assign({}, item);
      if (copy.url) copy.url = rewriteUrl(copy.url);
      if (copy.venue_url) copy.venue_url = rewriteUrl(copy.venue_url);
      return copy;
    });
  }

  window.JF_API = {
    base: API,
    rewriteUrl: rewriteUrl,
    spots: function () { return api('/spots').then(rewriteList); },
    events: function () { return api('/events').then(rewriteList); },
    guestbook: function () { return api('/guestbook'); },
    postGuestbook: function (body) {
      return api('/guestbook', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    },
    rsvp: function (body) {
      return api('/rsvp', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    },
    cotillion: function (body) {
      return api('/cotillion', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    }
  };

  // Keep in-world navigations inside the moved world.
  document.addEventListener('click', function (ev) {
    var a = ev.target && ev.target.closest && ev.target.closest('a[href]');
    if (!a) return;
    var href = a.getAttribute('href') || '';
    if (href.indexOf('/?spot=') === 0 || href.indexOf('/vr/') === 0 || href === '/vr' || href === '/vr/') {
      a.setAttribute('href', rewriteUrl(href));
    }
  }, true);
})();
