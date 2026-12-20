// Center Line Sports page counts with GoatCounter (centerlinesports.goatcounter.com).
// One image request per page view: the page's path, title, referrer and screen size.
// No cookies, nothing stored about the visitor, no third-party script, and no count from
// test servers (http, localhost), automated test browsers, browsers set to Do Not Track,
// or a device where the visitor turned counts off on the Privacy page
// (localStorage centerlineStats = 'off', which every app on the site also honors).
// Used by the site's own pages; the apps count from their own code.
(function () {
  var CODE = 'centerlinesports';
  try {
    if (location.protocol !== 'https:' || !/(^|\.)centerlinesports\.app$/.test(location.hostname)) return; // the live site only: not previews or test servers
    if (navigator.webdriver || navigator.doNotTrack === '1' || window.doNotTrack === '1') return;
    if (localStorage.getItem('centerlineStats') === 'off') return;
    var q = new URLSearchParams({ p: location.pathname.replace(/index\.html$/, ''), t: document.title, rnd: Math.random().toString(36).slice(2, 8) });
    if (document.referrer && document.referrer.indexOf(location.origin) !== 0) q.set('r', document.referrer);
    q.set('s', screen.width + ',' + screen.height + ',' + (window.devicePixelRatio || 1));
    new Image().src = 'https://' + CODE + '.goatcounter.com/count?' + q;
  } catch (e) {}
})();
