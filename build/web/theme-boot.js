// ألوان المطعم قبل أول رسم لأي صفحة (التطبيق، المطبخ /k، المنيو /m، الإدارة /a).
// كل الصفحات على نفس النطاق فتتشارك ألوان المطعم المحفوظة محلياً. بلا ألوان محفوظة
// (أول زيارة) تُطبَّق ألوان محايدة، لا ألوان مطعم آخر، ثم تُجلب من settings/theme.
(function () {
  var KEY = 'mlz_theme';
  var NEUTRAL = { primaryColor: 0xFF9E9E9E, secondaryColor: 0xFFBDBDBD, backgroundColor: 0xFFFAFAFA, cardColor: 0xFFFFFFFF, textColor: 0xFF212121 };

  function hex(n) { return '#' + ('000000' + (n & 0xFFFFFF).toString(16)).slice(-6); }
  function lerp(a, b, t) {
    var r = (a >> 16 & 255) + (((b >> 16 & 255) - (a >> 16 & 255)) * t);
    var g = (a >> 8 & 255) + (((b >> 8 & 255) - (a >> 8 & 255)) * t);
    var bl = (a & 255) + (((b & 255) - (a & 255)) * t);
    return (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(bl);
  }
  function rgba(n, a) { return 'rgba(' + (n >> 16 & 255) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a + ')'; }

  // نفس اشتقاق AppColors.applyTheme في التطبيق، بأسماء المتغيرات المستعملة في كل صفحة
  function apply(t) {
    var p = t.primaryColor & 0xFFFFFF, s = t.secondaryColor & 0xFFFFFF;
    var bg = t.backgroundColor & 0xFFFFFF, card = t.cardColor & 0xFFFFFF, tx = t.textColor & 0xFFFFFF;
    var v = {
      '--primary': hex(p), '--primary-dark': hex(lerp(p, 0, 0.28)), '--primary-light': hex(lerp(p, 0xFFFFFF, 0.28)),
      '--secondary': hex(s), '--secondary-dark': hex(lerp(s, 0, 0.28)), '--accent': hex(s),
      '--bg': hex(bg), '--card': hex(card), '--surface': hex(card), '--surface-light': hex(lerp(bg, 0xFFFFFF, 0.55)),
      '--text': hex(tx), '--text2': hex(lerp(tx, bg, 0.4)), '--text3': hex(lerp(tx, bg, 0.62)),
      '--text-primary': hex(tx), '--text-secondary': hex(lerp(tx, bg, 0.4)), '--text-hint': hex(lerp(tx, bg, 0.62)),
      '--border': rgba(p, 0.15), '--shadow-p': '0 6px 24px ' + rgba(p, 0.25),
      '--p10': rgba(p, 0.1), '--p20': rgba(p, 0.2),
      // صفحة المطبخ
      '--purple': hex(p), '--purple-light': hex(lerp(p, 0xFFFFFF, 0.28)), '--purple-soft': rgba(p, 0.12),
    };
    var root = document.documentElement.style;
    for (var k in v) root.setProperty(k, v[k]);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', hex(p));
  }

  var cached = null;
  try { cached = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  apply(cached && cached.primaryColor != null ? cached : NEUTRAL);
  window.__applyRestaurantTheme = apply;

  fetch('https://firestore.googleapis.com/v1/projects/melz-restaurant/databases/(default)/documents/settings/theme?key=AIzaSyC6DBWYEkTNv7QE0P7MAbtJSlSc6YiJnw0')
    .then(function (r) { return r.json(); })
    .then(function (data) {
      var f = data && data.fields;
      if (!f) return;
      var t = {};
      ['primaryColor', 'secondaryColor', 'backgroundColor', 'cardColor', 'textColor'].forEach(function (k) {
        if (f[k] && f[k].integerValue != null) t[k] = Number(f[k].integerValue);
      });
      if (t.primaryColor == null) return;
      try { localStorage.setItem(KEY, JSON.stringify(t)); } catch (e) {}
      apply(t);
    })
    .catch(function () {});
})();
