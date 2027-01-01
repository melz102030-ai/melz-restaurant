'use strict';

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(function () {});
}

// ─── إعداد فايربيس (نفس بيانات تطبيق Meals الرئيسي) ─────────────────────────
firebase.initializeApp({
  apiKey: 'AIzaSyC6DBWYEkTNv7QE0P7MAbtJSlSc6YiJnw0',
  appId: '1:576056016616:web:54675719dc0de0da22535d',
  messagingSenderId: '576056016616',
  projectId: window.__E2E__ ? 'demo-melz' : 'melz-restaurant',
  authDomain: 'melz-restaurant.firebaseapp.com',
  storageBucket: 'melz-restaurant.firebasestorage.app',
});
var auth = firebase.auth();
var db = firebase.firestore();
var WORKER_URL = 'https://melz-lean-payments.melz102030.workers.dev';
// تضبطه اختبارات الرحلة (e2e/) فقط، فتعمل الصفحة على المحاكي المحلي
if (window.__E2E__) {
  db.useEmulator('127.0.0.1', 8080);
  auth.useEmulator('http://127.0.0.1:9099');
  WORKER_URL = window.__E2E__.workerUrl;
}

// ─── حالة عامة ───────────────────────────────────────────────────────────────
var state = {
  orders: [],
  settings: { restaurantName: 'Meals', estimatedPrepTime: 30 },
  settingsLoaded: false, // قبل وصول الإعداد لا يُعرض «تعيين مندوب» (وضع الشركة يخفيه)
  deliverySeen: null, // حالات الشركة التي رنّ لها الصوت لكل طلب (null = أول تحميل بلا صوت)
  isOffline: false,
  waitingIds: {}, // طلبات بانتظار رد العميل على أصناف غير متوفرة
  answeredHere: {}, // ما سُجّل رده من هذا الجهاز، فلا يرن له المنبه
  knownPendingIds: null, // null = لم يُحمَّل بعد (لا تنبيه عند أول تحميل)
  alarmPlaying: false,
  expanded: {},
  openOrderId: null, // الطلب الوحيد المفتوح في الشاشة، والباقي مطوي
  unsubOrders: null,
  unsubRecent: null,
  recentRefreshTimer: null,
  activeOrders: [],
  recentOrders: [],
  activeFromCache: false,
  recentFromCache: false,
  unsubSettings: null,
};

// ─── أدوات عامة ──────────────────────────────────────────────────────────────
function $(sel, root) { return (root || document).querySelector(sel); }
function el(tag, attrs, children) {
  var e = document.createElement(tag);
  attrs = attrs || {};
  for (var k in attrs) {
    if (k === 'class') e.className = attrs[k];
    else if (k === 'html') e.innerHTML = attrs[k];
    else if (k.indexOf('on') === 0) e.addEventListener(k.slice(2), attrs[k]);
    else e.setAttribute(k, attrs[k]);
  }
  (children || []).forEach(function (c) {
    if (c == null) return;
    e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
  });
  return e;
}
function pad4(n) { return String(n).padStart(4, '0'); }

// ─── حالة الفتح/الإغلاق (مطابقة لمنطق RestaurantSettings.effectivelyOpen
// في lib/core/models/settings_model.dart — نفس القواعد بالضبط بما فيها
// الفترات الليلية الممتدة لما بعد منتصف الليل) ─────────────────────────────
var DAY_KEYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']; // يطابق Date.getDay()
function parseHHMM(hhmm, date) {
  if (!hhmm) return null;
  var parts = String(hhmm).split(':');
  if (parts.length !== 2) return null;
  var h = parseInt(parts[0], 10), m = parseInt(parts[1], 10);
  if (isNaN(h) || isNaN(m)) return null;
  var d = new Date(date.getFullYear(), date.getMonth(), date.getDate(), h, m);
  return d;
}
function fmtHHMM(hhmm) {
  var parts = String(hhmm || '').split(':');
  if (parts.length !== 2) return hhmm || '';
  var h = parseInt(parts[0], 10) || 0, m = parseInt(parts[1], 10) || 0;
  var isPm = h >= 12;
  var h12 = h === 0 ? 12 : (h > 12 ? h - 12 : h);
  return h12 + ':' + String(m).padStart(2, '0') + ' ' + (isPm ? 'م' : 'ص');
}
function hasDetailedHours(s) { return s.workingHours && Object.keys(s.workingHours).length > 0; }
function dayShifts(s, date) { return (s.workingHours && s.workingHours[DAY_KEYS[date.getDay()]]) || []; }
// «مشغول» من المطبخ حتى وقت محدد، ثم يعود وحده (D-033)
function busyUntil(s) {
  var t = s.busyUntil && s.busyUntil.toDate ? s.busyUntil.toDate() : null;
  return t && t > new Date() ? t : null;
}
function clockLabel(d) {
  var h = d.getHours();
  return (h % 12 || 12) + ':' + String(d.getMinutes()).padStart(2, '0') + ' ' + (h < 12 ? 'ص' : 'م');
}
function effectivelyOpen(s) {
  if (s.isOpen === false || s.allowOrders === false || busyUntil(s)) return false;
  var now = new Date();
  // يشمل فترة بدأت أمس وتمتد لبعد منتصف الليل حتى لو كان اليوم عطلة
  if (hasDetailedHours(s)) return !!currentOpenShift(s);
  if (!s.openTime || !s.closeTime) return true;
  var open2 = parseHHMM(s.openTime, now), close2 = parseHHMM(s.closeTime, now);
  if (!open2 || !close2) return true;
  if (close2 <= open2) return now > open2 || now < close2;
  return now > open2 && now < close2;
}
function currentOpenShift(s) {
  if (!hasDetailedHours(s)) return null;
  var now = new Date();
  var today = dayShifts(s, now);
  for (var i = 0; i < today.length; i++) {
    var open = parseHHMM(today[i].open, now), close = parseHHMM(today[i].close, now);
    if (!open || !close) continue;
    if (close <= open) { if (now > open) return today[i]; }
    else if (now > open && now < close) return today[i];
  }
  var yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  var yShifts = dayShifts(s, yesterday);
  for (var j = 0; j < yShifts.length; j++) {
    var yOpen = parseHHMM(yShifts[j].open, yesterday), yClose = parseHHMM(yShifts[j].close, yesterday);
    if (!yOpen || !yClose) continue;
    if (yClose <= yOpen) {
      var closeToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), yClose.getHours(), yClose.getMinutes());
      if (now < closeToday) return yShifts[j];
    }
  }
  return null;
}
function nextOpeningShift(s) {
  if (!hasDetailedHours(s)) return null;
  var now = new Date();
  for (var dayOffset = 0; dayOffset < 8; dayOffset++) {
    var day = new Date(now.getTime() + dayOffset * 24 * 60 * 60 * 1000);
    var shifts = dayShifts(s, day);
    var best = null, bestOpen = null;
    for (var i = 0; i < shifts.length; i++) {
      var open = parseHHMM(shifts[i].open, day);
      if (!open) continue;
      if (dayOffset === 0 && open <= now) continue;
      if (!bestOpen || open < bestOpen) { bestOpen = open; best = shifts[i]; }
    }
    if (best) return best;
  }
  return null;
}
function scheduleLabel(s) {
  var openLabel, closeLabel;
  if (hasDetailedHours(s)) {
    // الفترة الحالية إن كان مفتوحاً، وإلا الفترة القادمة كاملة من جدول
    // «ساعات العمل»، لا وقت الإغلاق العام القديم
    var shift = currentOpenShift(s) || nextOpeningShift(s);
    openLabel = fmtHHMM(shift ? shift.open : s.openTime);
    closeLabel = fmtHHMM(shift ? shift.close : s.closeTime);
  } else {
    openLabel = fmtHHMM(s.openTime);
    closeLabel = fmtHHMM(s.closeTime);
  }
  return openLabel + ' - ' + closeLabel;
}
function renderOpenStatus() {
  var elStatus = $('#openStatus');
  if (!elStatus) return;
  var s = state.settings;
  if (s.maintenanceMode === true) {
    elStatus.textContent = 'وضع الصيانة';
    elStatus.className = 'open-status closed';
    return;
  }
  var open = effectivelyOpen(s);
  var busy = busyUntil(s);
  elStatus.textContent = busy ? 'مشغول حتى ' + clockLabel(busy) : (open ? 'مفتوح الآن' : 'مغلق الآن') + ' · ' + scheduleLabel(s);
  elStatus.className = 'open-status ' + (open ? 'open' : 'closed');
}
// المدة تنتهي بلا تغيير في الإعدادات، فتُحدَّث العبارة وحدها
setInterval(renderOpenStatus, 30000);

// ─── حالة المطعم من المطبخ: مفتوح، أو مشغول مدة، أو مغلق (D-033) ─────────────
// عبر الخادم، فيُسجَّل التغيير باسم الحساب ويصل تنبيهه في البوت
function staffPost(path, body) {
  return auth.currentUser.getIdToken().then(function (token) {
    return fetch(WORKER_URL + path, {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  }).then(function (res) {
    return res.json().catch(function () { return {}; }).then(function (data) {
      if (!res.ok) throw new Error(data.message || 'تعذّر الحفظ، حاول مجدداً');
      return data;
    });
  }, function () { throw new Error('تعذّر الاتصال، تحقق من الإنترنت وحاول مجدداً'); });
}

var BUSY_MINUTES = [15, 30, 45, 60];
function openStatusModal() {
  var s = state.settings;
  var current = s.isOpen === false ? 'closed' : busyUntil(s) ? 'busy' : 'open';
  function send(body, label) {
    closeModal();
    staffPost('/staff/restaurant-status', body)
      .then(function () { toast(label); })
      .catch(function (e) { toast(e.message); });
  }
  function choice(label, value, onclick) {
    return el('button', {
      class: 'status-choice' + (current === value ? ' current' : ''), type: 'button', onclick: onclick,
    }, [label]);
  }
  var durations = el('div', { class: 'busy-durations hidden' }, BUSY_MINUTES.map(function (m) {
    return el('button', { type: 'button', onclick: function () { send({ state: 'busy', minutes: m }, 'المطعم مشغول ' + m + ' دقيقة'); } }, [m + ' د']);
  }));
  var body = el('div', { class: 'modal-body status-choices' }, [
    choice('مفتوح', 'open', function () { send({ state: 'open' }, 'المطعم مفتوح'); }),
    choice('مشغول', 'busy', function () { durations.classList.toggle('hidden'); }),
    durations,
    choice('مغلق', 'closed', function () { send({ state: 'closed' }, 'المطعم مغلق'); }),
  ]);
  openModal('حالة المطعم', body, [el('div', { class: 'modal-actions' }, [
    el('button', { class: 'btn-ghost', onclick: closeModal }, ['تراجع']),
  ])]);
}
$('#openStatus').addEventListener('click', function () {
  if (state.settings.maintenanceMode === true) { toast('وضع الصيانة يُدار من الإدارة'); return; }
  openStatusModal();
});
// أيقونة خطّية أحادية اللون (currentColor) بدل الإيموجي الملوّن — الإيموجي
// يحمل ألوانه الثابتة الخاصة (مثلاً 📞 وردي/أخضر) فيكسر أي نظام ألوان مهما
// كانت الخلفية، وهذا كان سبب رئيسي في مظهر "العفاشة" اللي اشتكى منه المستخدم
var ICONS = {
  phone: 'M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z',
  x: 'M18 6 6 18M6 6l12 12',
  copy: 'M9 9h11v11H9zM5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1',
};
function svgIcon(name, size) {
  size = size || 15;
  var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('width', size);
  svg.setAttribute('height', size);
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  var path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', ICONS[name] || '');
  svg.appendChild(path);
  return svg;
}
function toast(msg) {
  var t = el('div', { class: 'toast' }, [msg]);
  $('#toastRoot').appendChild(t);
  setTimeout(function () { t.remove(); }, 3000);
}

// ─── تسجيل الدخول ────────────────────────────────────────────────────────────
$('#loginForm').addEventListener('submit', function (e) {
  e.preventDefault();
  var phone = $('#phoneInput').value.trim();
  var password = $('#passwordInput').value.trim();
  var btn = $('#loginBtn');
  var errBox = $('#loginError');
  errBox.style.display = 'none';
  btn.disabled = true;
  btn.textContent = 'جارٍ الدخول...';

  auth.signInWithEmailAndPassword(phone + '@meals.local', password)
    .then(function (cred) {
      return db.collection('users').doc(cred.user.uid).get();
    })
    .then(function (doc) {
      var role = doc.exists ? doc.data().role : null;
      if (role !== 'kitchen' && role !== 'admin') {
        auth.signOut();
        throw new Error('هذا الحساب غير مخوَّل للدخول لشاشة المطبخ');
      }
      // نجاح — onAuthStateChanged سيتولى عرض الواجهة
    })
    .catch(function (err) {
      errBox.textContent = authErrorMessage(err);
      errBox.style.display = 'block';
    })
    .finally(function () {
      btn.disabled = false;
      btn.textContent = 'دخول';
    });
});

// ─── «حمّل التطبيق» في شاشة الدخول: يظهر إن أمكن التثبيت من هذا المتصفح ───────
var installPrompt = null;
function isStandalone() {
  return window.navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches;
}
function isIos() {
  return /iP(hone|od|ad)/.test(navigator.platform) || (navigator.userAgent.indexOf('Mac') >= 0 && 'ontouchend' in document);
}
function refreshInstallBtn() {
  $('#installBtn').classList.toggle('hidden', isStandalone() || !(installPrompt || isIos()));
}
window.addEventListener('beforeinstallprompt', function (e) {
  e.preventDefault();
  installPrompt = e;
  refreshInstallBtn();
});
window.addEventListener('appinstalled', function () { installPrompt = null; refreshInstallBtn(); });
$('#installBtn').addEventListener('click', function () {
  if (installPrompt) {
    installPrompt.prompt();
    installPrompt.userChoice.then(function () { installPrompt = null; refreshInstallBtn(); });
    return;
  }
  openConfirmModal('تثبيت التطبيق', '1. اضغط زر المشاركة في شريط المتصفح\n2. اختر «إضافة إلى الشاشة الرئيسية»\n3. اضغط «إضافة»', 'حسناً', function () {});
});
refreshInstallBtn();

$('#forgotBtn').addEventListener('click', function () { forgotPassword($('#phoneInput').value); });

function authErrorMessage(err) {
  var code = err && err.code;
  switch (code) {
    case 'auth/user-not-found':
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
      return 'رقم الجوال أو كلمة المرور غير صحيحة';
    case 'auth/too-many-requests':
      return 'طلبات كثيرة، حاول لاحقاً';
    case 'auth/network-request-failed':
      return 'تحقق من اتصال الإنترنت';
    default:
      return err && err.message ? err.message : 'خطأ غير متوقع';
  }
}

$('#logoutBtn').addEventListener('click', function () {
  stopAlarm();
  auth.signOut();
});

$('#adminBackBtn').addEventListener('click', function () {
  // بعناوين مستقلة: الإدارة على عنوان الموظفين (يدخل المدير هناك مرة واحدة)
  var H = window.__HOSTS__ || {};
  window.location.href = (H.site && H.staff ? H.staff : '') + '/#/admin';
});

// ─── مراقبة حالة الدخول ──────────────────────────────────────────────────────
auth.onAuthStateChanged(function (user) {
  $('#initView').style.display = 'none';
  if (!user) {
    teardownListeners();
    $('#loginView').style.display = 'flex';
    $('#appView').style.display = 'none';
    $('#availView').style.display = 'none';
    return;
  }
  db.collection('users').doc(user.uid).get().then(function (doc) {
    var role = doc.exists ? doc.data().role : null;
    if (role !== 'kitchen' && role !== 'admin') {
      auth.signOut();
      return;
    }
    $('#loginView').style.display = 'none';
    $('#appView').style.display = 'block';
    if (role === 'admin') {
      $('#adminBackBtn').classList.remove('hidden');
    }
    // كل موظف باسم، لأن أعماله تُسجَّل به (D-032). الطلبات تصل والنافذة مفتوحة
    if (!isRealName(doc.data().name)) waitForName(user);
    primeAudio();
    // المتصفح يمنع الصوت بعد كل فتح أو إعادة تحميل حتى يلمس أحد الشاشة، ولو سبق
    // تفعيله، فتظهر شاشة التفعيل كلما كان الصوت موقوفاً حتى لا يصمت المنبه
    setTimeout(showAudioActivationIfSuspended, 600);
    setupListeners();
  });
});

// ─── تنبيه بوجود نسخة جديدة ──────────────────────────────────────────────────
// الجهاز يبقى مفتوحاً أياماً على نسخته القديمة. لا نعيد التحميل تلقائياً لأن المتصفح
// يوقف الصوت بعدها حتى يلمس أحد الشاشة، فقد يصمت منبه الطلبات والجهاز بلا موظف.
var VERSION_CHECK_MS = 5 * 60 * 1000;
var loadedVersion = null;

function checkForNewVersion() {
  fetch('version.txt', { cache: 'no-store' })
    .then(function (res) { return res.ok ? res.text() : ''; })
    .then(function (text) {
      var version = text.trim();
      if (!/^[0-9a-f]{64}$/.test(version)) return;
      if (loadedVersion === null) loadedVersion = version;
      $('#updateBanner').classList.toggle('hidden', version === loadedVersion);
    })
    .catch(function () {});
}
$('#updateBanner').addEventListener('click', function () { window.location.reload(); });
checkForNewVersion();
setInterval(checkForNewVersion, VERSION_CHECK_MS);

// ─── إعداد/إيقاف مستمعي Firestore ────────────────────────────────────────────
var DELIVERED_WINDOW_MS = 4 * 60 * 60 * 1000;
var RECENT_REFRESH_MS = 60 * 60 * 1000;

// نبض للخادم كل دقيقة: إن انقطع اتصال المطعم 3 دقائق يظهر للعملاء «مشغول» ويُنبَّه البوت (D-033)
var heartbeatTimer = null;
function beat() {
  if (!auth.currentUser) return;
  staffPost('/kitchen/heartbeat', {}).catch(function () {});
}

function setupListeners() {
  if (state.unsubSettings) return; // مُفعَّل مسبقاً
  beat();
  heartbeatTimer = setInterval(beat, 60 * 1000);
  state.unsubSettings = db.doc('settings/restaurant').onSnapshot(function (snap) {
    if (snap.exists) state.settings = Object.assign({ restaurantName: 'Meals', estimatedPrepTime: 30 }, snap.data());
    state.settingsLoaded = true;
    renderOpenStatus();
    // وضع المناديب يغيّر لوحة المندوب والأزرار في البطاقات
    render();
  });

  // مستمعان بدل استعلام واحد يحمّل كل ما سُلِّم منذ أول يوم: الطلبات النشطة
  // (عددها محدود بطبيعتها)، وما تغيّر مؤخراً لعرض المسلَّم آخر ٤ ساعات
  state.unsubOrders = db.collection('orders')
    .where('status', 'in', ['pending', 'confirmed', 'preparing', 'ready', 'outForDelivery'])
    .onSnapshot({ includeMetadataChanges: true }, function (snap) {
      // الدفع الإلكتروني غير المؤكد لا يصل المطبخ (D-023): يظهر حين يتأكد، فيرن كطلب جديد
      state.activeOrders = snap.docs
        .map(function (d) { return orderFromDoc(d); })
        .filter(function (o) { return !(isOnlinePayment(o) && o.paymentStatus === 'pending'); });
      state.activeFromCache = snap.metadata.fromCache;
      applyOrders(true);
    }, function (err) {
      console.warn('orders listener error', err);
    });

  subscribeRecentOrders();
  // الجهاز قد يبقى مفتوحاً أياماً، فيُحدَّث النطاق حتى لا يكبر المستمع مع الوقت
  state.recentRefreshTimer = setInterval(subscribeRecentOrders, RECENT_REFRESH_MS);
}

// ─── يوم العمل: يبدأ عند آخر إغلاق يمتد بعد منتصف الليل، كما في الإدارة ────────
// (RestaurantSettings.businessDayStartMinutes). طلب الساعة 1 ليلاً تابع لوردية الأمس
function businessDayStart(s, now) {
  function minutesOf(hhmm) {
    var p = String(hhmm || '').split(':');
    var h = parseInt(p[0], 10), m = parseInt(p[1], 10);
    return p.length === 2 && !isNaN(h) && !isNaN(m) ? h * 60 + m : -1;
  }
  var shifts = [];
  if (hasDetailedHours(s)) {
    Object.keys(s.workingHours).forEach(function (k) { shifts = shifts.concat(s.workingHours[k] || []); });
  } else {
    shifts.push({ open: s.openTime, close: s.closeTime });
  }
  var startMin = 0;
  shifts.forEach(function (sh) {
    var o = minutesOf(sh.open), c = minutesOf(sh.close);
    if (o >= 0 && c >= 0 && c < o && c > startMin) startMin = c;
  });
  var start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, startMin);
  if (now < start) start = new Date(start.getTime() - 24 * 60 * 60 * 1000);
  return start;
}

function subscribeRecentOrders() {
  if (state.unsubRecent) state.unsubRecent();
  var since = firebase.firestore.Timestamp.fromMillis(Date.now() - DELIVERED_WINDOW_MS);
  state.unsubRecent = db.collection('orders')
    .where('updatedAt', '>=', since)
    .onSnapshot({ includeMetadataChanges: true }, function (snap) {
      state.recentOrders = snap.docs
        .map(function (d) { return orderFromDoc(d); })
        .filter(function (o) { return o.status === 'delivered'; });
      state.recentFromCache = snap.metadata.fromCache;
      applyOrders(false);
    }, function (err) {
      console.warn('recent orders listener error', err);
    });
}

function applyOrders(activeChanged) {
  state.isOffline = state.activeFromCache || state.recentFromCache;
  var cutoff = Date.now() - DELIVERED_WINDOW_MS;
  var byId = {};
  state.recentOrders.forEach(function (o) {
    if (o.updatedAt.getTime() > cutoff) byId[o.id] = o;
  });
  state.activeOrders.forEach(function (o) { byId[o.id] = o; });
  var orders = Object.keys(byId).map(function (id) { return byId[id]; });
  orders.sort(function (a, b) { return a.createdAt - b.createdAt; });
  state.orders = orders;

  // كشف الطلبات الجديدة (pending) وتشغيل المنبه — من الطلبات النشطة فقط
  if (activeChanged) {
    var pendingIds = {};
    state.activeOrders.forEach(function (o) {
      if (o.status === 'pending') pendingIds[o.id] = true;
    });
    var firstLoad = state.knownPendingIds === null;
    var newId = null;
    for (var id in pendingIds) {
      if (firstLoad || !state.knownPendingIds[id]) { newId = id; break; }
    }
    if (!firstLoad && newId) playAlarm();
    // الطلب الجديد يُفتح وحده ويُطوى الباقي (وعند فتح الشاشة: أول طلب جديد)
    if (newId) state.openOrderId = newId;
    state.knownPendingIds = pendingIds;
    trackCustomerAnswers(byId);
  }

  checkDeliveryAlerts(false);
  render();
}

function teardownListeners() {
  if (heartbeatTimer) { clearInterval(heartbeatTimer); heartbeatTimer = null; }
  if (state.unsubOrders) { state.unsubOrders(); state.unsubOrders = null; }
  if (state.unsubRecent) { state.unsubRecent(); state.unsubRecent = null; }

  if (state.recentRefreshTimer) { clearInterval(state.recentRefreshTimer); state.recentRefreshTimer = null; }
  state.activeOrders = [];
  state.recentOrders = [];
  state.activeFromCache = false;
  state.recentFromCache = false;
  if (state.unsubSettings) { state.unsubSettings(); state.unsubSettings = null; }
  state.orders = [];
  state.knownPendingIds = null;
  state.deliverySeen = null;
  state.settingsLoaded = false;
  timerAlerts = {};
  stopTimerSound();
}

function tsToDate(ts) { return ts && ts.toDate ? ts.toDate() : new Date(); }

function orderFromDoc(doc) {
  var m = doc.data();
  return {
    id: doc.id,
    orderNumber: m.orderNumber || 0,
    customerName: m.customerName || '',
    customerPhone: m.customerPhone || '',
    unavailableItemIds: m.unavailableItemIds || [],
    items: m.items || [],
    subtotal: m.subtotal || 0,
    deliveryFee: m.deliveryFee || 0,
    total: m.total || 0,
    status: m.status || 'pending',
    notes: m.notes || null,
    createdAt: tsToDate(m.createdAt),
    updatedAt: tsToDate(m.updatedAt),
    estimatedMinutes: m.estimatedMinutes || null,
    estimatedSetAt: m.estimatedSetAt ? tsToDate(m.estimatedSetAt) : null,
    kitchenNotes: m.kitchenNotes || null,
    orderType: m.orderType || 'delivery',
    paymentMethod: m.paymentMethod || 'cash',
    paymentStatus: m.paymentStatus || 'pending',
    deliveryAddress: m.deliveryAddress || null,
    driverId: m.driverId || null,
    driverName: m.driverName || null,
    driverPhone: m.driverPhone || null,
    driverAcceptedAt: m.driverAcceptedAt ? tsToDate(m.driverAcceptedAt) : null,
    // حالة شركة التوصيل يكتبها الخادم (D-050)، وبدونها لا تظهر على البطاقة
    delivery: m.delivery && typeof m.delivery === 'object' ? m.delivery : null,
  };
}

// ─── الصوت: منبه الطلب الجديد (نفس منطق التطبيق الرئيسي) ─────────────────────
var kCtx = null, kScheduled = [];
function getCtx() {
  if (!kCtx) kCtx = new (window.AudioContext || window.webkitAudioContext)();
  return kCtx;
}
function primeAudio() {
  try {
    var ctx = getCtx();
    if (ctx.state === 'suspended') {
      ctx.resume().then(function () {
        // تم التفعيل — أخفِ شاشة الـoverlay إن كانت ظاهرة
        $('#audioActivation').classList.add('hidden');
      }).catch(function () {});
    }
  } catch (e) {}
}
function showAudioActivationIfSuspended() {
  if (kCtx && kCtx.state === 'suspended') {
    $('#audioActivation').classList.remove('hidden');
  }
}
$('#audioActivation').addEventListener('click', function () {
  primeAudio();
  localStorage.setItem('kitchen_audio_ok', '1');
  setTimeout(function () { $('#audioActivation').classList.add('hidden'); }, 150);
});
// صوت الطلب الجديد: ثلاث نغمات صاعدة، ثم الكلام المسجل، ثم ثانيتان، ويتكرر (اختيار المالك
// 2026-12-18). يُشغَّل بسياق الصوت نفسه الذي فعّله الموظف، فلا يمنعه المتصفح. وقبل تحميل
// الملف، أو إن تعذّر، يعمل الصوت القديم حتى لا يصمت المنبه
var alertVoice = null;
// تنبيها مؤقت الطلب (اختيار المالك 2026-12-20): قبل 3 دقائق من التسليم، وعند موعده
var timerVoices = { soon: null, due: null };
// يستمر حتى «إيقاف» أو أي لمسة: يُرتَّب 20 ثانية مقدماً، ويُضاف غيرها قبل انتهائها
var ALARM_CHUNK_S = 20;
var alarmNextAt = 0, alarmRefill = null;
function loadVoice(file, done) {
  if (!window.fetch) return;
  fetch(file).then(function (r) { return r.arrayBuffer(); }).then(function (data) {
    getCtx().decodeAudioData(data, done, function () {});
  }).catch(function () {});
}
loadVoice('new-order.mp3', function (buffer) { alertVoice = buffer; });
loadVoice('order-soon.mp3', function (buffer) { timerVoices.soon = buffer; });
loadVoice('order-due.mp3', function (buffer) { timerVoices.due = buffer; });

// مخرج التنبيهات الثلاثة بأعلى مستوى: الإشارة كما هي حتى 0.7، وما فوقها يُضغط بنعومة
// تحت الحد الأقصى، فيعلو الكلام المسجل ولا يُقصّ
var LOUD_RANGE = 4, VOICE_DRIVE = 2.5;
function loudOut(ctx) {
  if (ctx.loudOut) return ctx.loudOut;
  var curve = new Float32Array(4097);
  for (var i = 0; i < curve.length; i++) {
    var x = (i / 2048 - 1) * LOUD_RANGE, a = Math.abs(x);
    curve[i] = (a < 0.7 ? a : 0.7 + 0.29 * Math.tanh((a - 0.7) / 0.29)) * (x < 0 ? -1 : 1);
  }
  var input = ctx.createGain(), limiter = ctx.createWaveShaper();
  input.gain.value = 1 / LOUD_RANGE;
  limiter.curve = curve;
  input.connect(limiter);
  limiter.connect(ctx.destination);
  ctx.loudOut = input;
  return input;
}
// كل التسجيلات بمستوى واحد مهما اختلف مستوى تسجيلها
function voiceGain(buffer) {
  if (!buffer.loudGain) {
    var data = buffer.getChannelData(0), peak = 0.05;
    for (var i = 0; i < data.length; i++) peak = Math.max(peak, Math.abs(data[i]));
    buffer.loudGain = VOICE_DRIVE / peak;
  }
  return buffer.loudGain;
}
function playVoice(ctx, buffer, at, list) {
  var voice = ctx.createBufferSource(), gain = ctx.createGain();
  voice.buffer = buffer;
  gain.gain.value = voiceGain(buffer);
  voice.connect(gain);
  gain.connect(loudOut(ctx));
  voice.start(at);
  list.push(voice);
}

function scheduleChimeAndVoice(ctx) {
  function chimeTone(freq, at, dur) {
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(0.95, at + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    osc.connect(gain);
    gain.connect(loudOut(ctx));
    osc.start(at);
    osc.stop(at + dur + 0.05);
    kScheduled.push(osc);
  }
  var t = Math.max(ctx.currentTime + 0.05, alarmNextAt);
  var end = t + ALARM_CHUNK_S;
  while (t < end) {
    chimeTone(784, t, 0.5);
    chimeTone(988, t + 0.13, 0.5);
    chimeTone(1319, t + 0.26, 0.9);
    playVoice(ctx, alertVoice, t + 1.1, kScheduled);
    t += 1.1 + alertVoice.duration + 2;
  }
  alarmNextAt = t;
}

// الصوت القديم احتياطاً: نغمتان مربعتان متبادلتان
function scheduleFallbackTones(ctx) {
  function tone(freq, at, dur) {
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.type = 'square';
    osc.frequency.setValueAtTime(freq, at);
    gain.gain.setValueAtTime(1.0, at);
    gain.gain.setValueAtTime(1.0, at + dur - 0.02);
    gain.gain.linearRampToValueAtTime(0, at + dur);
    osc.start(at);
    osc.stop(at + dur + 0.01);
    kScheduled.push(osc);
  }
  var t = Math.max(ctx.currentTime + 0.05, alarmNextAt);
  var end = t + ALARM_CHUNK_S;
  for (; t < end; t += 0.5) {
    tone(1400, t, 0.25);
    tone(750, t + 0.25, 0.23);
  }
  alarmNextAt = t;
}

function playAlarm() {
  // يعمل أصلاً: طلب ثانٍ لا يضاعف الصوت
  if (state.alarmPlaying) return;
  state.alarmPlaying = true;
  // قاطع تنبيه مؤقت لم يكتمل: يُعاد بعد إيقاف المنبه
  if (Date.now() < timerBusyUntil) timerRinging.forEach(function (r) { r.seen[r.kind] = false; });
  stopTimerSound();
  try {
    var ctx = getCtx();
    function scheduleChunk() {
      if (alertVoice) scheduleChimeAndVoice(ctx);
      else scheduleFallbackTones(ctx);
    }
    function scheduleTones() {
      if (!state.alarmPlaying) return;
      alarmNextAt = 0;
      scheduleChunk();
      alarmRefill = setInterval(function () {
        if (ctx.currentTime > alarmNextAt - 8) scheduleChunk();
      }, 3000);
    }
    if (ctx.state === 'suspended') {
      showAudioActivationIfSuspended();
      ctx.resume().then(scheduleTones);
    } else {
      scheduleTones();
    }
  } catch (e) { console.warn('alarm error', e); }
  $('#stopAlarmBtn').classList.remove('hidden');
  $('#alarmBanner').classList.remove('hidden');
}
function stopAlarm() {
  clearInterval(alarmRefill);
  alarmRefill = null;
  alarmNextAt = 0;
  kScheduled.forEach(function (o) { try { o.stop(); } catch (e) {} });
  kScheduled = [];
  // لا نوقف kCtx.suspend() — إبقاء السياق "running" يضمن عمل التنبيه
  // التالي بدون الحاجة لتفاعل مستخدم جديد لإعادة resume
  state.alarmPlaying = false;
  $('#stopAlarmBtn').classList.add('hidden');
  $('#alarmBanner').classList.add('hidden');
}
// ─── تنبيها مؤقت الطلب ───────────────────────────────────────────────────────
// كل تنبيه مرة واحدة لكل طلب بلا تكرار: «اقترب» قبل 3 دقائق، وهي اللحظة التي يصفرّ فيها
// العداد، و«حان» عند انتهاء الوقت. الصوت واحد ولو حان أكثر من طلب معاً، وإن كان منبه الطلب
// الجديد يرن انتظر حتى يتوقف. وما فات موعده بأكثر من 5 دقائق لا يُنبَّه عليه
var SOON_MS = 3 * 60 * 1000, DUE_FOR_MS = 5 * 60 * 1000;
var timerAlerts = {}; // لكل طلب: وقت تسليمه، وأي التنبيهين تم
var timerScheduled = [], timerBusyUntil = 0, timerRinging = [];

function hasCountdown(order) {
  return order.estimatedMinutes != null && !!order.estimatedSetAt && !isWaitingCustomer(order) &&
    ['pending', 'confirmed', 'preparing'].indexOf(order.status) >= 0;
}
function orderEndTime(order) {
  return order.estimatedSetAt.getTime() + order.estimatedMinutes * 60000;
}
function checkOrderTimers(now) {
  var live = {}, soon = [], due = [];
  state.orders.filter(hasCountdown).forEach(function (o) {
    var end = orderEndTime(o), left = end - now;
    var seen = timerAlerts[o.id];
    // وقت جديد للطلب نفسه يبدأ تنبيهه من جديد. وما فات موعده قبل فتح الشاشة لا يرن
    if (!seen || seen.end !== end) {
      seen = { end: end, soon: o.estimatedMinutes * 60000 <= SOON_MS, due: left <= 0 };
    }
    live[o.id] = seen;
    if (left > 0 && left <= SOON_MS && !seen.soon) soon.push(seen);
    if (left <= 0 && left > -DUE_FOR_MS && !seen.due) due.push(seen);
  });
  timerAlerts = live;
  if (state.alarmPlaying || now < timerBusyUntil || !(due.length || soon.length)) return;
  var kind = due.length ? 'due' : 'soon';
  if (!playTimerSound(kind, now)) return;
  timerRinging = (due.length ? due : soon).map(function (seen) {
    seen[kind] = true;
    return { seen: seen, kind: kind };
  });
}
// يعيد false إن تعذّر التشغيل الآن (الصوت موقوف أو الملف لم يُحمَّل)، فيُعاد في الثانية التالية
function playTimerSound(kind, now) {
  var ctx = getCtx(), voice = timerVoices[kind];
  timerScheduled = [];
  if (ctx.state !== 'running') { showAudioActivationIfSuspended(); return false; }
  if (!voice) return false;
  var length = scheduleTimerSound(ctx, kind, voice, ctx.currentTime + 0.05, timerScheduled);
  timerBusyUntil = now + (length + 1) * 1000;
  return true;
}
function scheduleTimerSound(ctx, kind, voice, at, list) {
  function tone(type, freq, start, dur, peak, hold) {
    var osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(peak, start + 0.01);
    if (hold) {
      gain.gain.setValueAtTime(peak, start + dur - 0.02);
      gain.gain.linearRampToValueAtTime(0, start + dur);
    } else {
      gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    }
    osc.connect(gain);
    gain.connect(loudOut(ctx));
    osc.start(start);
    osc.stop(start + dur + 0.05);
    list.push(osc);
  }
  var lead;
  if (kind === 'soon') {
    // نغمتان نازلتان دافئتان
    [[587.33, 0, 1.1], [440, 0.5, 1.3]].forEach(function (n) {
      tone('triangle', n[0], at + n[1], n[2], 0.85);
      tone('triangle', n[0] * 2, at + n[1], n[2], 0.15);
    });
    lead = 1.65;
  } else {
    // ثلاث نبضات بطبقة واحدة، كمؤقت الفرن
    [0, 0.25, 0.5].forEach(function (d) { tone('square', 784, at + d, 0.15, 0.95, true); });
    lead = 0.95;
  }
  playVoice(ctx, voice, at + lead, list);
  return lead + voice.duration;
}
function stopTimerSound() {
  timerScheduled.forEach(function (s) { try { s.stop(); } catch (e) {} });
  timerScheduled = [];
  timerBusyUntil = 0;
}

$('#stopAlarmBtn').addEventListener('click', stopAlarm);
$('#alarmBanner').addEventListener('click', stopAlarm);
document.addEventListener('pointerdown', primeAudio);
// أي لمسة في أي مكان من الشاشة توقف المنبه فوراً، قبل أن يصل الضغط لأي زر
document.addEventListener('pointerdown', function () {
  if (state.alarmPlaying) stopAlarm();
}, true);

// ─── تسميات/ألوان الحالة ─────────────────────────────────────────────────────
var STATUS_LABEL = {
  pending: 'قيد الانتظار', confirmed: 'تم التأكيد', preparing: 'قيد التحضير',
  ready: 'جاهز', outForDelivery: 'خرج للتوصيل', delivered: 'تم التسليم', cancelled: 'ملغى',
};
var PAYMENT_LABEL = {
  cash: 'نقداً عند الاستلام', card: 'بطاقة بنكية', applePay: 'Apple Pay', mada: 'مدى',
  manualBankTransfer: 'تحويل بنكي',
};
// شارة رأس البطاقة لغير الدفع الإلكتروني
var UNPAID_BADGE = { cash: 'نقداً', manualBankTransfer: 'تحويل بنكي' };
// الصيغ 05 و5 و9665 للرقم نفسه
function isSamePhone(name, phone) {
  var a = String(name).trim();
  if (!/^\+?[\d\s]+$/.test(a)) return false;
  var last9 = function (v) { return String(v).replace(/\D/g, '').slice(-9); };
  return last9(a).length === 9 && last9(a) === last9(phone);
}

function isOnlinePayment(order) {
  return order.paymentMethod === 'mada' || order.paymentMethod === 'applePay';
}
function isPaidOnline(order) {
  return isOnlinePayment(order) && order.paymentStatus === 'paid';
}
function paidLabel(order) {
  return order.paymentMethod === 'mada' ? 'مدفوع بمدى' : 'مدفوع بـ Apple Pay';
}
// سطر الدفع في الفاتورة ونص المندوب، حتى لا يُطلب مبلغ ممن دفع
function paymentLine(order) {
  if (isOnlinePayment(order) && order.paymentStatus === 'refunded') return 'استُرد المبلغ';
  if (isOnlinePayment(order)) return isPaidOnline(order) ? paidLabel(order) : 'بانتظار تأكيد الدفع';
  if (order.paymentMethod === 'cash') return 'كاش عند الاستلام';
  return 'الدفع: ' + (PAYMENT_LABEL[order.paymentMethod] || order.paymentMethod);
}
var STATUS_COLOR = {
  pending: 'var(--st-pending)', confirmed: 'var(--st-confirmed)', preparing: 'var(--st-preparing)',
  ready: 'var(--st-ready)', outForDelivery: 'var(--st-delivery)', delivered: 'var(--st-delivered)', cancelled: 'var(--error)',
};

// ─── بانتظار رد العميل (ORD-013) ─────────────────────────────────────────────
// أُبلغ العميل بنفاد أصناف: يقف الطلب في قسمه ورقم العميل ظاهر، حتى يرد من صفحته أو
// يتصل به الموظف ويسجل رده. لا يُؤكَّد ولا يُسلَّم قبل الرد (والقواعد ترفضه أيضاً)
var CAN_WAIT = ['pending', 'confirmed', 'preparing', 'ready'];
function isWaitingCustomer(o) {
  return (o.unavailableItemIds || []).length > 0 && CAN_WAIT.indexOf(o.status) >= 0;
}

// رد العميل من صفحته أو سُجّل من جهاز آخر: يرن المنبه ويُفتح الطلب ليُكمَل
function trackCustomerAnswers(byId) {
  var waiting = {};
  state.activeOrders.forEach(function (o) {
    if (isWaitingCustomer(o)) waiting[o.id] = o.orderNumber;
  });
  Object.keys(state.waitingIds).forEach(function (id) {
    if (waiting[id] !== undefined) return;
    // نسخة الجهاز وقت الانقطاع قد تنقصها طلبات، فلا يُحكم منها
    if (state.isOffline && !byId[id]) { waiting[id] = state.waitingIds[id]; return; }
    var here = state.answeredHere[id];
    delete state.answeredHere[id];
    if (here) return;
    var label = '#' + pad4(state.waitingIds[id]);
    if (!byId[id]) { toast('أُلغي الطلب ' + label); return; }
    state.openOrderId = id;
    playAlarm();
    toast('وصل رد العميل، أكملوا الطلب ' + label);
  });
  state.waitingIds = waiting;
}

function namesOf(order, ids) {
  var seen = {};
  return order.items.filter(function (i) {
    if (ids.indexOf(i.menuItemId) < 0 || seen[i.menuItemId]) return false;
    return (seen[i.menuItemId] = true);
  }).map(function (i) { return String(i.name).replace(/^↳\s*/, ''); });
}

// الموظف اتصل بالعميل فوافق. الخادم يحذف الأصناف ويعيد الحساب، ويرفض إن تغيّرت القائمة
function acceptWithout(order) {
  return auth.currentUser.getIdToken().then(function (token) {
    return fetch(WORKER_URL + '/orders/acknowledge-unavailable', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId: order.id, itemIds: order.unavailableItemIds }),
    });
  }).then(function (res) {
    return res.json().catch(function () { return {}; }).then(function (data) {
      if (!res.ok) throw new Error(data.message || 'تعذّر تسجيل الرد، حاول مجدداً');
      return data;
    });
  }, function () { throw new Error('تعذّر الاتصال، تحقق من الإنترنت وحاول مجدداً'); });
}

function waitingActions(order, doUpdate) {
  var ids = order.unavailableItemIds;
  var itemsLeft = order.items.some(function (i) {
    return String(i.menuItemId).indexOf('combo_') !== 0 && ids.indexOf(i.menuItemId) < 0;
  });
  var mainBtns = el('div', { class: 'action-group' }, [
    itemsLeft ? actionBtn('وافق بدون الصنف', 'primary', function (btnEl) {
      openConfirmModal('رد العميل', 'وافق العميل على الطلب بدون:\n' + namesOf(order, ids).join('\n'), 'نعم، وافق', function () {
        btnEl.classList.add('loading');
        state.answeredHere[order.id] = true;
        acceptWithout(order).then(function (data) {
          if (data.alreadyDone) { toast('سبق تسجيل رد العميل'); return; }
          // المطبوعة السابقة فيها الصنف المحذوف
          toast(order.status === 'pending' ? 'سُجّل الرد، أكّدوا الطلب' : 'سُجّل الرد، اطبعوا الفاتورة الجديدة');
        }).catch(function (e) {
          delete state.answeredHere[order.id];
          toast(e.message);
        }).finally(function () { btnEl.classList.remove('loading'); });
      });
    }) : null,
  ]);
  var awayBtns = el('div', { class: 'action-group away' }, [
    actionBtn('الأصناف متوفرة', 'ghost', function (btnEl) {
      openConfirmModal('الأصناف متوفرة', 'يكمل الطلب بكل أصنافه كما طلبه العميل', 'نعم', function () {
        btnEl.classList.add('loading');
        state.answeredHere[order.id] = true;
        updateOrderIf(order, function (d) { return (d.unavailableItemIds || []).length > 0; },
          { unavailableItemIds: [], unavailableAt: null, updatedAt: firebase.firestore.Timestamp.now() })
          .catch(function (e) {
            delete state.answeredHere[order.id];
            toast(e.message);
          }).finally(function () { btnEl.classList.remove('loading'); });
      });
    }),
    actionBtn('ألغى الطلب', 'danger', function (btnEl) {
      openConfirmModal('رد العميل',
        isPaidOnline(order)
          ? 'يُلغى الطلب، وتعيد الإدارة للعميل ' + order.total.toFixed(2) + ' ر.س. لا يمكن التراجع عن هذا.'
          : 'يُلغى الطلب، ولا يمكن التراجع عن هذا.',
        'إلغاء الطلب', function () { doUpdate('cancelled', btnEl); }, true);
    }),
  ]);
  return el('div', { class: 'order-actions' }, [mainBtns, awayBtns]);
}

// كتابة بشرط أن الطلب لم يتغير منذ عرضه، فلا يكتب جهازان في اللحظة نفسها
// الإلغاء يُسجَّل باسم من ألغاه كما في ملفه، والقواعد ترفضه بدونه (المراجعة المستقلة 2026-12-19، البند 1)
function updateOrderIf(order, allowed, update) {
  var ref = db.collection('orders').doc(order.id);
  var uid = auth.currentUser.uid;
  var cancelling = update.status === 'cancelled';
  return db.runTransaction(function (tx) {
    return Promise.all([tx.get(ref), cancelling ? tx.get(db.collection('users').doc(uid)) : null]).then(function (r) {
      var snap = r[0];
      if (!snap.exists || snap.data().status !== order.status || !allowed(snap.data())) {
        throw new Error(ORDER_CHANGED_ELSEWHERE);
      }
      var fields = Object.assign({}, update);
      if (cancelling) {
        var name = r[1].exists ? r[1].data().name : undefined;
        fields.cancelledBy = uid;
        fields.cancelledByName = name === undefined ? '' : name;
        fields.cancelledAt = firebase.firestore.FieldValue.serverTimestamp();
      }
      tx.update(ref, fields);
    });
  });
}

// ─── العرض الرئيسي ───────────────────────────────────────────────────────────

function render() {
  var total = state.orders.filter(function (o) {
    return o.status !== 'delivered';
  }).length;
  $('#activeCount').textContent = 'مجموع النشط: ' + total + ' طلب';
  $('#offlineBanner').classList.toggle('hidden', !state.isOffline);

  var groups = {
    pending: [], waiting: [], inProgress: [], ready: [], outForDelivery: [], delivered: [],
  };
  state.orders.forEach(function (o) {
    if (isWaitingCustomer(o)) groups.waiting.push(o);
    else if (o.status === 'pending') groups.pending.push(o);
    else if (o.status === 'confirmed' || o.status === 'preparing') groups.inProgress.push(o);
    else if (o.status === 'ready') groups.ready.push(o);
    else if (o.status === 'outForDelivery') groups.outForDelivery.push(o);
    else if (o.status === 'delivered') groups.delivered.push(o);
  });

  var root = $('#ordersRoot');
  // البطاقات تُبنى من جديد مع كل تحديث، فيُعاد المؤشر إلى الحقل الذي كان الموظف يكتب فيه
  var focused = document.activeElement;
  var focusedDraft = focused && root.contains(focused) ? focused.getAttribute('data-draft') : null;
  var caret = null;
  if (focusedDraft) {
    try { caret = focused.selectionStart; } catch (e) {}
  }
  root.innerHTML = '';
  root.appendChild(buildSection('طلبات جديدة', groups.pending, 'var(--st-pending)', 'لا توجد طلبات جديدة'));
  if (groups.waiting.length) {
    root.appendChild(buildSection('بانتظار رد العميل', groups.waiting, 'var(--error)', ''));
  }
  root.appendChild(buildSection('قيد التحضير', groups.inProgress, 'var(--st-preparing)', 'لا توجد طلبات قيد التحضير'));
  root.appendChild(buildSection('جاهزة', groups.ready, 'var(--st-ready)', 'لا توجد طلبات جاهزة'));
  root.appendChild(buildSection('التوصيل', groups.outForDelivery, 'var(--st-delivery)', 'لا توجد طلبات في الطريق حالياً'));

  if (focusedDraft) {
    var field = root.querySelector('[data-draft="' + focusedDraft + '"]');
    if (field) {
      field.focus();
      // حقل الأرقام لا يدعم تحديد موضع المؤشر
      try { if (caret != null) field.setSelectionRange(caret, caret); } catch (e) {}
    }
  }
}

function buildSection(label, orders, color, emptyMsg, collapsible, hideCount) {
  var wrap = el('div', { class: 'section' });
  var expanded = collapsible ? !!state.expanded[collapsible] : true;
  var head = el('div', { class: 'section-head' }, [
    el('div', { class: 'dot', style: 'background:' + color }),
    el('h2', {}, [label]),
    (!hideCount && orders.length) ? el('span', { class: 'count-pill' }, [String(orders.length)]) : null,
    collapsible ? el('span', { class: 'chev' }, [expanded ? '▲' : '▼']) : null,
  ]);
  if (collapsible) {
    head.addEventListener('click', function () {
      state.expanded[collapsible] = !state.expanded[collapsible];
      render();
    });
  }
  wrap.appendChild(head);
  if (expanded) {
    if (!orders.length) {
      wrap.appendChild(el('div', { class: 'empty-msg' }, [emptyMsg]));
    } else {
      orders.forEach(function (o, i) { wrap.appendChild(buildOrderCard(o, i)); });
    }
  }
  return wrap;
}

function openUnavailableItemsModal(order) {
  var selected = {};
  var uniqueItems = [];
  var seen = {};
  order.items.forEach(function (item) {
    // اسم الوجبة المجمّعة ليس صنفاً في المنيو: يُحدَّد ما نفد من أصنافها
    if (String(item.menuItemId).indexOf('combo_') === 0) return;
    if (!seen[item.menuItemId]) {
      seen[item.menuItemId] = true;
      uniqueItems.push(item);
    }
  });

  var checkboxRows = uniqueItems.map(function (item) {
    var cb = el('input', { type: 'checkbox', style: 'width:18px;height:18px;cursor:pointer;accent-color:var(--error)' });
    cb.addEventListener('change', function () {
      selected[item.menuItemId] = cb.checked ? item.name : null;
    });
    return el('label', { style: 'display:flex;align-items:center;gap:10px;padding:10px 0;cursor:pointer;font-size:14px;border-bottom:1px solid var(--border)' }, [cb, item.name]);
  });

  var body = el('div', { class: 'modal-body' }, [
    el('p', { style: 'font-size:13px;color:var(--text-secondary);margin-bottom:8px' }, ['اختر الأصناف غير المتوفرة في هذا الطلب:']),
    el('div', { style: 'max-height:260px;overflow-y:auto' }, checkboxRows),
    isPaidOnline(order) ? el('p', { class: 'paid-refund-note' }, [
      'الطلب مدفوع: بعد رد العميل تعيد الإدارة له قيمة ما لم يتوفر.',
    ]) : null,
    el('p', { style: 'font-size:11.5px;color:var(--text-hint);margin-top:10px' }, ['يُبلَّغ العميل ليختار بديلاً بدل إلغاء طلبه كاملاً']),
  ]);

  var actions = el('div', { class: 'modal-actions' }, [
    el('button', { class: 'btn-ghost', onclick: closeModal }, ['تراجع']),
    el('button', {
      style: 'background:var(--error);color:#fff;border:none;padding:10px 18px;border-radius:10px;font-size:14px;cursor:pointer',
      onclick: function () {
        var ids = Object.keys(selected).filter(function (k) { return !!selected[k]; });
        if (!ids.length) { toast('اختر صنفاً واحداً على الأقل'); return; }
        closeModal();
        delete state.answeredHere[order.id];
        updateOrderIf(order, function (d) { return !(d.unavailableItemIds || []).length; }, {
          unavailableItemIds: ids,
          // بساعة الخادم: ينبه بوت تيليجرام الإدارة إن لم يُسجَّل الرد خلال 5 دقائق
          unavailableAt: firebase.firestore.FieldValue.serverTimestamp(),
          updatedAt: firebase.firestore.Timestamp.now(),
        })
          .then(function () {
            toast('أُبلغ العميل، اتصلوا به وسجّلوا رده');
            askStopInMenu(ids, ids.map(function (id) { return selected[id]; }));
          })
          .catch(function (e) { toast(e.message === ORDER_CHANGED_ELSEWHERE ? e.message : 'خطأ: ' + e.message); });
      },
    }, ['تأكيد وإبلاغ العميل']),
  ]);

  openModal('أصناف غير متوفرة', body, [actions]);
}

// إبلاغ العميل لا يوقف الصنف في المنيو وحده: يُسأل الموظف، والإيقاف برقمه السري
function askStopInMenu(ids, names) {
  openConfirmModal(
    'إيقاف التوفر في المنيو',
    (ids.length === 1 ? 'هل تريد إيقاف توفر هذا الصنف في المنيو؟' : 'هل تريد إيقاف توفر هذه الأصناف في المنيو؟') +
      '\n' + names.map(function (n) { return String(n).replace(/^↳\s*/, ''); }).join('\n'),
    'نعم',
    function () {
      requirePin(function () {
        staffPost('/menu/availability', { items: ids.map(function (id) { return { id: id, isAvailable: false }; }) })
          .then(function () { toast('أُوقف التوفر في المنيو'); })
          .catch(function (e) { toast('لم يتوقف التوفر: ' + e.message); });
      });
    },
    false,
    'لا'
  );
}

// الوجبة المختارة على الصنف: سطر واحد باسمها وما اختاره العميل منها
function mealLine(o) {
  var names = o.selectedNames || [];
  return names.length ? o.groupName + ' (' + names.join(' / ') + ')' : o.groupName;
}

// طلب واحد فقط مفتوح في أي وقت: فتح طلب يطوي الباقي، ويمكن طيّه فتصبح كلها
// مطوية. وصول طلب جديد يطوي الكل ويفتحه هو، لأنه ينتظر إجراءً
function isCardOpen(order) {
  return state.openOrderId === order.id;
}

function toggleCard(order) {
  state.openOrderId = isCardOpen(order) ? null : order.id;
  render();
}

function buildOrderCard(order, index) {
  var isTerminal = order.status === 'delivered' || order.status === 'cancelled';
  var elapsedMin = Math.floor((Date.now() - order.createdAt.getTime()) / 60000);
  // الحافة الحمراء للطلب الذي لم يجهز بعد فقط
  var isUrgent = elapsedMin > 15 && ['pending', 'confirmed', 'preparing'].indexOf(order.status) >= 0;
  var color = STATUS_COLOR[order.status] || 'var(--text-hint)';

  // الطلب الجديد مميز بلونه حتى يُتخذ فيه إجراء، ولا يشبه باقي الطلبات
  var isWaiting = isWaitingCustomer(order);
  var isNewOrder = order.status === 'pending' && !isWaiting;
  if (isWaiting) color = 'var(--error)';
  var card = el('div', {
    class: 'order-card' + (isUrgent ? ' urgent' : '') + (isNewOrder ? ' is-new' : ''), 'data-id': order.id,
  });
  card.style.animationDelay = (index * 40) + 'ms';
  card.style.setProperty('--card-accent', color);
  card.style.setProperty('--card-accent-soft', 'var(--purple-soft)');

  // Header — لون الحالة يظهر فقط على حافة البطاقة + رقم الطلب، الباقي محايد
  var badges = [
    el('span', { class: 'badge' }, [order.orderType === 'delivery' ? 'توصيل' : 'استلام من المطعم']),
  ];
  if (order.status === 'confirmed' || order.status === 'preparing') {
    badges.push(el('span', { class: 'badge accent' }, [STATUS_LABEL[order.status]]));
  }
  var callBtn = el('button', { class: 'call-btn', title: 'اتصل بالعميل' });
  callBtn.appendChild(svgIcon('phone'));
  callBtn.addEventListener('click', function () { window.location.href = 'tel:' + order.customerPhone; });

  // الرأس: رقم الطلب والعد التنازلي والإجمالي فقط، والضغط عليه يفتح الطلب أو
  // يطويه. المطوي رأس فقط، فيأخذ مساحة صغيرة
  var cardOpen = isCardOpen(order);
  // العداد قبل الجاهزية فقط، كصفحة العميل والمندوب. الجاهز وفي الطريق بلا عداد
  var prepDone = order.status === 'ready' || order.status === 'outForDelivery';
  var elapsedPill = el('div', {
    class: 'pill elapsed-pill' + (isUrgent ? ' loud' : ''), 'data-created': order.createdAt.getTime(),
  }, [elapsedMin + ' د']);
  card.appendChild(el('div', {
    class: 'order-top', onclick: function () { toggleCard(order); },
  }, [
    el('div', { class: 'order-id' }, ['#' + pad4(order.orderNumber)]),
    isNewOrder ? el('span', { class: 'new-badge' }, ['جديد']) : null,
    hasCountdown(order) ? countdownPill(order) : prepDone ? null : elapsedPill,
    // الدفع الإلكتروني ظاهر حتى والطلب مطوي. لا يُسلَّم قبل تأكيد ميسر (والقواعد ترفضه أيضاً)
    // استُرد المبلغ (من لوحة ميسر مثلاً): لا يُسلَّم، فيُوقف تحضيره
    isOnlinePayment(order) && order.paymentStatus === 'refunded' ? el('span', { class: 'pay-badge refunded' }, ['استُرد المبلغ']) :
    isOnlinePayment(order) ? el('span', { class: 'pay-badge' + (isPaidOnline(order) ? ' paid' : ' waiting') }, [
      isPaidOnline(order) ? paidLabel(order) : 'بانتظار الدفع',
    ]) : UNPAID_BADGE[order.paymentMethod] ? el('span', { class: 'pay-badge unpaid' }, [UNPAID_BADGE[order.paymentMethod]]) : null,
    el('div', { class: 'order-total' }, [order.total.toFixed(2) + ' ر.س']),
    el('span', { class: 'fold-icon' }, [cardOpen ? '▲' : '▼']),
  ]));
  // الرقم وزر الاتصال ظاهران حتى والطلب مطوي
  if (isWaiting) {
    var dial = function () { window.location.href = 'tel:' + order.customerPhone; };
    card.appendChild(el('div', { class: 'waiting-call' }, [
      el('div', { class: 'order-phone', onclick: dial }, [order.customerPhone]),
      actionBtn('اتصال', 'primary', dial),
    ]));
  }
  if (!cardOpen) return card;

  var side = el('div', { class: 'order-side' }, isWaiting ? [] : [callBtn]);
  if (hasCountdown) side.appendChild(elapsedPill);

  var head = el('div', { class: 'order-head' }, [
    el('div', { class: 'order-info' }, [
      // بلا اسم يُحفظ الجوال مكانه، فلا يُعرض مرتين
      isSamePhone(order.customerName, order.customerPhone)
        ? null : el('div', { class: 'order-name' }, [order.customerName]),
      isWaiting ? null : el('div', { class: 'order-phone-row' }, [
        el('div', {
          class: 'order-phone', onclick: function () { window.location.href = 'tel:' + order.customerPhone; },
        }, [order.customerPhone]),
      ]),
      el('div', { class: 'badges' }, badges),
    ]),
    side,
  ]);
  card.appendChild(head);

  // Items
  var unavailSet = new Set(order.unavailableItemIds || []);
  var itemsWrap = el('div', { class: 'order-items' });
  order.items.forEach(function (item) {
    var isUnavail = unavailSet.has(item.menuItemId);
    var optGroups = (item.selectedOptions || [])
      .filter(function (o) { return o.isMeal || (o.selectedNames || []).length; });
    var itemChildren = [
      el('div', { class: 'item-name' + (isUnavail ? ' unavail-name' : '') }, [item.name + sizeTag(item)]),
    ];
    // كل خيار في سطر مستقل وبخط واضح، بلا عناوين المجموعات (مثل الفاتورة)،
    // والوجبة سطر واحد "اسمها (اختياره)"
    optGroups.forEach(function (o) {
      if (o.isMeal) {
        itemChildren.push(el('div', { class: 'item-opt-group' }, [mealLine(o)]));
        return;
      }
      if (o.kind === 'size') return;
      o.selectedNames.forEach(function (name) {
        itemChildren.push(el('div', { class: 'item-opts item-opt-line' }, ['• ' + name]));
      });
    });
    if (isUnavail) {
      itemChildren.push(el('div', { class: 'item-unavail-badge' }, ['نفد • ينتظر رد العميل']));
    }
    if (item.note && item.note.trim()) {
      itemChildren.push(el('div', { class: 'item-note' }, ['📝 ' + item.note]));
    }
    itemsWrap.appendChild(el('div', { class: 'order-item-row' + (isUnavail ? ' unavail-row' : '') }, [
      // الصوصات أعدادها في أسطر خياراتها، فلا رقم مجمّع للصنف
      isUnitsItem(item)
        ? el('div', { class: 'qty-box', style: 'visibility:hidden' }, ['×1'])
        : el('div', { class: 'qty-box' }, ['×' + (item.displayQuantity || item.quantity)]),
      el('div', {}, itemChildren),
    ]));
  });
  card.appendChild(itemsWrap);
  if (order.notes) {
    card.appendChild(el('div', { class: 'order-notes' }, [order.notes]));
  }
  // Driver panel (delivery only, not terminal)
  if (order.orderType === 'delivery' && !isTerminal && !isWaiting) {
    card.appendChild(buildDriverPanel(order));
  }

  // جهتان: الخطوة التالية والطباعة معاً في جهة البداية، و«غير متوفر» و«إلغاء» في
  // الطرف المقابل، فلا يُضغط الإلغاء خطأً مكان التأكيد
  var mainBtns = el('div', { class: 'action-group' });
  var awayBtns = el('div', { class: 'action-group away' });
  mainBtns.appendChild(actionBtn('طباعة', 'ghost', function () { printOrder(order); }));

  // بعد إرساله للشركة ومعه مندوب منها لا تُحذف أصنافه
  if (CAN_WAIT.indexOf(order.status) >= 0 && !companyJobActive(order)) {
    var unavailBtn = actionBtn('غير متوفر', 'ghost', function () {
      openUnavailableItemsModal(order);
    });
    unavailBtn.style.color = 'var(--error)';
    awayBtns.appendChild(unavailBtn);
  }

  function doUpdate(newStatus, btnEl, minutesOverride) {
    btnEl.classList.add('loading');
    // وقت التحضير يُحدد عند القبول فقط (نافذة الوقت)، ويبقى كما هو في باقي المراحل
    var mins = minutesOverride != null ? minutesOverride
      : order.estimatedMinutes == null ? (state.settings.estimatedPrepTime || 30) : null;
    var update = { status: newStatus, updatedAt: firebase.firestore.Timestamp.now() };
    if (mins != null) {
      update.estimatedMinutes = mins;
      update.estimatedTime = mins + ' دقيقة';
      // لا نُعيد ضبط estimatedSetAt إلا إذا تغير الوقت فعلاً أو لم يُضبط قط
      // — بخلاف ذلك يعيد المؤقت الحساب من الصفر عند كل انتقال حالة
      if (mins !== order.estimatedMinutes || order.estimatedSetAt == null) {
        update.estimatedSetAt = firebase.firestore.Timestamp.now();
      }
    }
    if (isWaiting) state.answeredHere[order.id] = true;
    // بمعاملة تتأكد أن الحالة لم تتغير، حتى لا يؤكد جهازان نفس الطلب ويطبعاه مرتين،
    // وأن العميل لا يُنتظر رده على أصناف حُدّدت من جهاز آخر. والطلب الذي مع المندوب يُسلَّم
    updateOrderIf(order, function (d) {
      return newStatus === 'cancelled' || order.status === 'outForDelivery' || !(d.unavailableItemIds || []).length;
    }, update)
      .then(function () {
        var accepted = order.status === 'pending' && newStatus === 'preparing';
        if (accepted) printOrder(order);
        // إخبار الخادم ليرسل الطلب لشركة التوصيل أو يلغيه عندهم. لا يوقف شيئاً إن فشل
        if (order.orderType === 'delivery' && (newStatus === 'preparing' || newStatus === 'cancelled')) {
          syncDelivery(order.id).catch(function () {});
        }
        // الجاهزية تُسجَّل في الخادم، وينبه فوراً إن لم يقبله مندوب بعد
        if (order.orderType === 'delivery' && newStatus === 'ready' && isCompanyMode() && isCompanyOrder(order)) {
          syncDelivery(order.id, false, 'ready').catch(function () {});
        }
        // بعد قبول الطلب يُطوى، ويُفتح الطلب الجديد التالي إن وُجد
        if (accepted && state.openOrderId === order.id) {
          var next = state.orders.filter(function (o) {
            return o.id !== order.id && o.status === 'pending' && !isWaitingCustomer(o);
          })[0];
          state.openOrderId = next ? next.id : null;
          render();
        }
      })
      .catch(function (e) {
        delete state.answeredHere[order.id];
        toast(e.message === ORDER_CHANGED_ELSEWHERE ? e.message : 'خطأ: ' + e.message);
      })
      .finally(function () { btnEl.classList.remove('loading'); });
  }

  if (isWaiting) {
    card.appendChild(waitingActions(order, doUpdate));
    return card;
  }

  if (order.status === 'pending') {
    mainBtns.prepend(actionBtn('تأكيد', 'primary', function (btnEl) {
      openWaitTimeModal(function (minutes) {
        if (order.driverId && !order.driverAcceptedAt) {
          openConfirmModal(
            'المندوب لم يوافق بعد',
            'المندوب "' + order.driverName + '" لم يوافق بعد على استلام هذا الطلب. يمكنك تأكيد الطلب الآن على أي حال، أو الانتظار حتى يوافق.',
            'تأكيد الآن', function () { doUpdate('preparing', btnEl, minutes); }
          );
        } else {
          doUpdate('preparing', btnEl, minutes);
        }
      });
    }));
  }
  if (order.status === 'confirmed') {
    mainBtns.prepend(actionBtn('بدء التحضير', 'primary', function (btnEl) { doUpdate('preparing', btnEl); }));
  }
  if (order.status === 'preparing') {
    mainBtns.prepend(actionBtn('جاهز', 'primary', function (btnEl) { doUpdate('ready', btnEl); }));
  }
  var handoffBlocked = isOnlinePayment(order) && order.paymentStatus !== 'paid';
  if (order.status === 'ready' && order.orderType === 'pickup' && !handoffBlocked) {
    mainBtns.prepend(actionBtn('تم التسليم', 'primary', function (btnEl) { doUpdate('delivered', btnEl); }));
  }
  // لا مندوب يحمل الطلب (واتساب، أو بلا مندوب معيَّن): يُخرج يدوياً فلا يبقى «جاهز» دائماً
  if (needsManualOut(order) && !handoffBlocked) {
    mainBtns.prepend(actionBtn('خرج للتوصيل', 'primary', function (btnEl) { doUpdate('outForDelivery', btnEl); }));
  }
  if (order.status === 'outForDelivery') {
    mainBtns.prepend(actionBtn('تم التسليم', 'primary', function (btnEl) {
      // مع الشركة يسلّمه مندوبها ويصلنا تأكيده: الزر احتياط بعد تأكيد
      if (isCompanyMode() && order.delivery && order.delivery.ref) {
        openConfirmModal('تأكيد التسليم', 'المندوب لم يؤكد التسليم بعد، تأكيد التسليم؟', 'تأكيد التسليم',
          function () { doUpdate('delivered', btnEl); });
      } else {
        doUpdate('delivered', btnEl);
      }
    }));
  }
  var stuckReady = order.status === 'ready' && companyStuck(order);
  if ((order.status !== 'ready' || stuckReady) && order.status !== 'outForDelivery' && !isTerminal) {
    awayBtns.appendChild(actionBtn('إلغاء', 'danger', function (btnEl) {
      var cancelText = 'هل تريد إلغاء طلب "' + order.customerName + '"؟ لا يمكن التراجع عن هذا.';
      if (isPaidOnline(order)) {
        cancelText = 'هذا الطلب ' + paidLabel(order) + ' (' + order.total.toFixed(2) + ' ر.س). ألغِه في الحالات الاضطرارية فقط، وتعيد الإدارة المبلغ للعميل.';
      }
      openConfirmModal('إلغاء الطلب', cancelText,
        'إلغاء الطلب', function () { doUpdate('cancelled', btnEl); }, true);
    }));
  }

  var actionsWrap = el('div', { class: 'order-actions' }, [mainBtns, awayBtns]);
  card.appendChild(actionsWrap);

  return card;
}

var ORDER_CHANGED_ELSEWHERE = 'هذا الطلب تغيّرت حالته من جهاز آخر';

function actionBtn(label, variant, onclick) {
  var btn = el('button', { class: 'action-btn ' + variant }, [label]);
  btn.addEventListener('click', function () { onclick(btn); });
  return btn;
}

function countdownPill(order) {
  var endTime = orderEndTime(order);
  var remainingMs = endTime - Date.now();
  var isLate = remainingMs < 0;
  var absMs = Math.abs(remainingMs);
  var mm = Math.floor(absMs / 60000);
  var ss = Math.floor((absMs % 60000) / 1000);
  var txt = (isLate ? '-' : '') + mm + ':' + (ss < 10 ? '0' : '') + ss;
  var isNear = !isLate && mm < 3;
  var cls = isLate ? 'loud' : isNear ? 'warn' : 'ok';
  return el('div', { class: 'pill countdown-pill ' + cls, 'data-end': endTime }, [txt]);
}

// نظام مناديب واتساب: لا تعيين/تتبع داخل الصفحة إطلاقاً — زر نسخ بيانات
// الطلب فقط ليُرسله الموظف يدوياً لمندوب خارج التطبيق
function buildDriverCopyText(order) {
  var lines = ['طلب توصيل جديد'];
  lines.push('العميل: ' + order.customerName);
  lines.push('الجوال: ' + order.customerPhone);
  if (order.deliveryAddress) lines.push('العنوان: ' + order.deliveryAddress);
  lines.push(order.paymentMethod === 'cash' ? 'كاش: ' + order.total.toFixed(2) + ' ر.س' : paymentLine(order));
  lines.push('---');
  order.items.forEach(function (item) {
    lines.push(qtyLabel(item) + item.name + sizeTag(item));
    var optGroups = (item.selectedOptions || []).filter(function (o) {
      return o.kind !== 'size' && (o.isMeal || (o.selectedNames || []).length);
    });
    if (item.displayQuantity) {
      optGroups.forEach(function (o) {
        o.selectedNames.forEach(function (name) { lines.push('   ' + name); });
      });
    } else {
      optGroups.forEach(function (o) {
        if (o.isMeal) { lines.push('   ' + mealLine(o)); return; }
        var extra = (o.extra || 0) > 0 ? ' (+' + o.extra.toFixed(2) + ')' : '';
        lines.push('   ' + o.groupName + ':' + extra);
        o.selectedNames.forEach(function (name) { lines.push('   - ' + name); });
      });
    }
    if (item.note && item.note.trim()) lines.push('   📝 ' + item.note);
  });
  lines.push('---');
  lines.push('الإجمالي: ' + order.total.toFixed(2) + ' ر.س');
  if (order.notes) lines.push('ملاحظات: ' + order.notes);
  return lines.join('\n');
}

function copyToClipboard(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    return navigator.clipboard.writeText(text);
  }
  // دعم المتصفحات القديمة (مثل WebView أندرويد 7 القديم) بلا Clipboard API
  var ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.focus();
  ta.select();
  try { document.execCommand('copy'); } catch (e) {}
  document.body.removeChild(ta);
  return Promise.resolve();
}

// ─── ربط التوصيل مع شركة المناديب (D-050) ────────────────────────────────────
// الخادم يرسل طلب التوصيل عند قبوله، ويحدّث حالته من إشعاراتهم. الصفحة تخبره فوراً بعد
// القبول والإلغاء، والفحص الدوري في الخادم احتياط إن لم يصله الإخبار
function syncDelivery(orderId, manual, event) {
  var body = { orderId: orderId, manual: manual === true };
  if (event) body.event = event;
  return staffPost('/delivery/sync', body);
}

// الوقت من Firestore (Timestamp)، أو نصاً بعد كتابة الخادم
function tsMs(v) {
  if (!v) return NaN;
  if (v.toMillis) return v.toMillis();
  if (v instanceof Date) return v.getTime();
  return typeof v === 'string' ? Date.parse(v) : NaN;
}
function isCompanyMode() { return state.settings.driverSystemMode === 'company'; }
// طلب للشركة: أُرسل لها، أو قُبل بعد تشغيلها وليس معه مندوب من مناديبنا. الأقدم يبقى مع نظامه
function isCompanyOrder(order) {
  if (order.orderType !== 'delivery') return false;
  if (order.delivery && order.delivery.state) return true;
  if (order.driverId) return false;
  var since = tsMs(state.settings.companySince);
  var at = order.estimatedSetAt ? order.estimatedSetAt.getTime() : Infinity;
  return isNaN(since) || at >= since;
}
function companyJobActive(order) {
  var d = order.delivery;
  return !!(d && d.ref && d.active === true);
}
// علق عند الشركة: لم يُرسل، أو ألغته، أو يحتاج مراجعة لوحتهم
function companyStuck(order) {
  var d = order.delivery;
  return !!(d && isCompanyMode() && (d.state === 'failed' || d.state === 'cancelled' || d.state === 'unknown') && d.cancelRequested !== true);
}
var NO_DRIVER_MS = 5 * 60 * 1000;
function noDriverYet(d) {
  if (!d || d.active !== true || !d.ref || Number(d.rank || 0) >= 2) return false;
  var sent = tsMs(d.sentAt);
  return !isNaN(sent) && Date.now() - sent >= NO_DRIVER_MS;
}
function needsManualOut(order) {
  if (order.orderType !== 'delivery' || order.status !== 'ready' || !state.settingsLoaded) return false;
  var mode = state.settings.driverSystemMode;
  if (mode === 'whatsapp') return true;
  if (order.driverId) return false;
  return mode === 'company' ? !isCompanyOrder(order) : true;
}

var DELIVERY_TONE = { failed: 'bad', unknown: 'bad', cancelled: 'bad', pickedUp: 'good', delivered: 'good', 'waiting-payment': 'warn' };
function deliveryKey(d) {
  if (!d || !d.state) return null;
  return noDriverYet(d) ? 'noDriver' : d.state;
}
function deliveryLabel(order) {
  var d = order.delivery;
  if (d.state === 'failed') return 'فشل الإرسال';
  if (d.state === 'unknown') return 'راجع لوحة شركة التوصيل';
  if (d.state === 'waiting-payment') return order.paymentMethod === 'manualBankTransfer' ? 'بانتظار تأكيد التحويل' : 'بانتظار تأكيد الدفع';
  if (noDriverYet(d)) return 'لم يقبله مندوب بعد';
  return d.statusLabel || 'أُرسل للمندوب';
}

function buildDeliveryChip(order) {
  var d = order.delivery;
  if (!d || typeof d !== 'object' || !d.state) return null;
  var tone = noDriverYet(d) ? 'warn' : DELIVERY_TONE[d.state] || '';
  var row = el('div', { class: 'delivery-chip ' + tone }, [
    el('span', { class: 'delivery-dot' }),
    el('span', { class: 'delivery-label' }, [deliveryLabel(order)]),
  ]);
  if (d.driverName && d.state !== 'failed') row.appendChild(el('span', { class: 'delivery-driver' }, [String(d.driverName)]));
  // «موجود عندهم مسبقاً» يُراجع في لوحتهم، فلا إعادة إرسال له
  if ((d.state === 'failed' || d.state === 'cancelled') && companyStuck(order) && order.status !== 'outForDelivery') {
    var retry = el('button', { class: 'delivery-retry' }, ['إعادة الإرسال']);
    retry.addEventListener('click', function () {
      retry.classList.add('loading');
      syncDelivery(order.id, true).then(function (r) {
        toast(r && r.sent ? 'أُرسل الطلب لشركة التوصيل' : 'لم يُرسل: ' + ((r && r.message) || 'حاول مجدداً بعد قليل'));
      }, function (e) { toast(e.message); }).finally(function () { retry.classList.remove('loading'); });
    });
    row.appendChild(retry);
  }
  return row;
}

// صوت قصير عند تعثر طلب عند الشركة (ألغته، فشل الإرسال، مراجعة لوحتهم، لم يقبله مندوب)،
// مرة لكل طلب ولكل حالة، ولا صوت عند فتح الشاشة. tick: من مؤقت الثانية (لتغير «لم يقبله» بالوقت)
var DELIVERY_SOUND = { cancelled: true, failed: true, unknown: true, noDriver: true };
function checkDeliveryAlerts(tick) {
  var first = state.deliverySeen === null;
  var seen = first ? {} : state.deliverySeen;
  var next = {}, ring = false, changed = false;
  state.activeOrders.forEach(function (o) {
    var key = o.orderType === 'delivery' && o.status !== 'cancelled' ? deliveryKey(o.delivery) : null;
    var prev = seen[o.id] || { keys: {}, last: null };
    var entry = { keys: Object.assign({}, prev.keys), last: key };
    if (key !== prev.last) changed = true;
    if (key && DELIVERY_SOUND[key] && !entry.keys[key]) {
      entry.keys[key] = true;
      if (!first) ring = true;
    }
    next[o.id] = entry;
  });
  state.deliverySeen = next;
  if (ring) playDeliveryTone();
  if (tick && changed && !first) render();
}
function playDeliveryTone() {
  if (state.alarmPlaying) return;
  try {
    var ctx = getCtx();
    if (ctx.state !== 'running') { showAudioActivationIfSuspended(); return; }
    var at = ctx.currentTime + 0.05;
    [[659.25, 0], [523.25, 0.22], [659.25, 0.44]].forEach(function (n) {
      var osc = ctx.createOscillator(), gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = n[0];
      gain.gain.setValueAtTime(0, at + n[1]);
      gain.gain.linearRampToValueAtTime(0.9, at + n[1] + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + n[1] + 0.35);
      osc.connect(gain);
      gain.connect(loudOut(ctx));
      osc.start(at + n[1]);
      osc.stop(at + n[1] + 0.4);
    });
  } catch (e) {}
}

function buildDriverPanel(order) {
  var wrap = el('div', { class: 'driver-panel' });
  var chip = buildDeliveryChip(order);
  if (chip) wrap.appendChild(chip);
  // قبل وصول الإعداد لا يُعرف النظام، فلا يظهر «تعيين مندوب» ثم يختفي
  if (!state.settingsLoaded) return wrap;
  // مناديب الشركة (قرار المالك: نظام واحد فقط): حالة الشركة وإعادة الإرسال وحدهما، بلا «تعيين مندوب».
  // والطلب الأقدم من تشغيلها ومعه مندوبنا تبقى حالة مندوبه ظاهرة
  if (isCompanyMode() && (isCompanyOrder(order) || !order.driverId)) return wrap;
  if (state.settings.driverSystemMode === 'whatsapp') {
    var copyBtn = el('button', { class: 'driver-assign-btn' }, ['نسخ بيانات الطلب']);
    copyBtn.addEventListener('click', function () {
      copyToClipboard(buildDriverCopyText(order)).then(function () {
        toast('تم نسخ بيانات الطلب، الصقها لمندوب واتساب');
      });
    });
    wrap.appendChild(copyBtn);
    wrap.appendChild(el('div', { style: 'clear:both' }));
    return wrap;
  }
  if (!order.driverId && !isCompanyMode()) {
    var btn = el('button', { class: 'driver-assign-btn' }, ['تعيين مندوب']);
    btn.addEventListener('click', function () { openAssignDriverModal(order); });
    wrap.appendChild(btn);
    wrap.appendChild(el('div', { style: 'clear:both' }));
    return wrap;
  }
  var accepted = !!order.driverAcceptedAt;
  var color = accepted ? 'var(--success)' : 'var(--warning)';
  var canUnassign = order.status !== 'outForDelivery';
  var row = el('div', { class: 'driver-status', style: 'background:' + color + '1a;color:' + color + ';border:1px solid ' + color + '55' }, [
    el('span', {}, [accepted ? '✓' : '⏳']),
    el('span', { style: 'flex:1' }, [accepted ? 'المندوب ' + order.driverName + ' وافق' : 'بانتظار موافقة المندوب: ' + order.driverName]),
  ]);
  if (canUnassign) {
    var closeBtn = el('button', { style: 'border:none;background:transparent;color:var(--error);cursor:pointer;font-size:14px' }, ['✕']);
    closeBtn.addEventListener('click', function () {
      db.collection('orders').doc(order.id).update({
        driverId: null, driverName: null, driverPhone: null, assignedAt: null, driverAcceptedAt: null,
        updatedAt: firebase.firestore.Timestamp.now(),
      }).catch(function (e) { toast('خطأ: ' + e.message); });
    });
    row.appendChild(closeBtn);
  }
  wrap.appendChild(row);
  return wrap;
}

// ─── مودال: تعيين مندوب ──────────────────────────────────────────────────────
function openAssignDriverModal(order) {
  var activeCounts = {};
  state.orders.forEach(function (o) {
    if (o.driverId && o.status !== 'delivered' && o.status !== 'cancelled') {
      activeCounts[o.driverId] = (activeCounts[o.driverId] || 0) + 1;
    }
  });

  var body = el('div', { class: 'modal-body' }, [el('div', { class: 'empty-msg' }, ['جارٍ التحميل...'])]);
  var modal = openModal('تعيين مندوب للطلب', body, []);

  db.collection('users').where('role', '==', 'driver').get().then(function (snap) {
    var drivers = snap.docs.map(function (d) { return Object.assign({ id: d.id }, d.data()); });
    if (!drivers.length) {
      body.innerHTML = '';
      body.appendChild(el('div', { class: 'empty-msg', style: 'padding:24px 0;text-align:center' }, ['لا يوجد مناديب مسجّلين بعد، أضفهم من لوحة الإدارة']));
      return;
    }
    drivers.sort(function (a, b) { return (activeCounts[a.id] || 0) - (activeCounts[b.id] || 0); });
    body.innerHTML = '';
    drivers.forEach(function (d) {
      var count = activeCounts[d.id] || 0;
      var isBusy = count > 0;
      var statusColor = d.isAvailable === false ? 'var(--text-hint)' : isBusy ? 'var(--warning)' : 'var(--success)';
      var statusText = d.isAvailable === false ? 'غير متصل' : isBusy ? 'مشغول، ' + count + ' طلب حالي' : 'متاح الآن';
      var row = el('div', { class: 'driver-row' }, [
        el('div', { class: 'driver-avatar' }, ['🛵']),
        el('div', { style: 'flex:1' }, [
          el('div', { class: 'driver-row-name' }, [d.name || '']),
          el('div', { class: 'driver-row-status', style: 'color:' + statusColor }, [statusText]),
        ]),
      ]);
      row.addEventListener('click', function () {
        db.collection('orders').doc(order.id).update({
          driverId: d.id, driverName: d.name || '', driverPhone: d.phone || null,
          assignedAt: firebase.firestore.Timestamp.now(), driverAcceptedAt: null,
          updatedAt: firebase.firestore.Timestamp.now(),
        }).then(closeModal).catch(function (e) { toast('خطأ: ' + e.message); });
      });
      body.appendChild(row);
    });
  });
}

// ─── مودال تأكيد عام ──────────────────────────────────────────────────────────
function openConfirmModal(title, text, confirmLabel, onConfirm, danger, cancelLabel) {
  var body = el('div', { class: 'modal-body' }, [el('div', { class: 'confirm-text' }, [text])]);
  var actions = el('div', { class: 'modal-actions' }, [
    el('button', { class: 'btn-ghost', onclick: closeModal }, [cancelLabel || 'تراجع']),
    el('button', { class: danger ? 'btn-danger' : 'btn-ghost', style: danger ? '' : 'background:var(--purple);color:#fff', onclick: function () { closeModal(); onConfirm(); } }, [confirmLabel]),
  ]);
  openModal(title, body, [actions]);
}

// ─── مودال وقت الانتظار الإجباري عند تأكيد الطلب ──────────────────────────────
var WAIT_TIME_OPTIONS = [10, 15, 20, 25, 30, 40];
function openWaitTimeModal(onPick) {
  var body = el('div', { class: 'modal-body' }, [
    el('div', { class: 'confirm-text', style: 'padding-bottom:4px' }, ['حدّد وقت تجهيز الطلب المتوقع قبل التأكيد:']),
    el('div', { style: 'display:flex;flex-wrap:wrap;gap:8px;padding:6px 4px 10px' },
      WAIT_TIME_OPTIONS.map(function (mins) {
        var btn = el('button', {
          style: 'flex:1;min-width:70px;padding:14px 8px;border-radius:10px;border:1.5px solid var(--purple);' +
            'background:transparent;color:var(--purple);font-weight:bold;font-size:14px;cursor:pointer',
        }, [mins + ' د']);
        btn.addEventListener('click', function () {
          closeModal();
          onPick(mins);
        });
        return btn;
      })),
  ]);
  var actions = el('div', { class: 'modal-actions' }, [
    el('button', { class: 'btn-ghost', onclick: closeModal }, ['تراجع']),
  ]);
  openModal('وقت الانتظار المتوقع', body, [actions]);
}

function openModal(title, bodyEl, extra) {
  closeModal();
  var backdrop = el('div', { class: 'modal-backdrop', id: 'activeModal' });
  var card = el('div', { class: 'modal-card' }, [
    el('div', { class: 'modal-head' }, [title]),
    bodyEl,
  ].concat(extra || []));
  backdrop.appendChild(card);
  backdrop.addEventListener('click', function (e) { if (e.target === backdrop) closeModal(); });
  $('#modalRoot').appendChild(backdrop);
  return backdrop;
}
function closeModal() {
  var m = $('#activeModal');
  if (m) m.remove();
}

// ─── الطباعة ──────────────────────────────────────────────────────────────────
// نسخة نصية بسيطة بلا HTML — تُرسَل لتطبيق الجسر المرافق المثبَّت على جهاز
// Sunmi (sunmi_print_bridge/) عبر رابط sunmiprint://، لأن طابعة Sunmi
// الداخلية غير مرئية لنافذة طباعة أندرويد القياسية (window.print)
// "+5" بجوار الخيار المدفوع، ولا شيء للمجاني
// نوع مجموعة الخيار من الخادم: "size" حجم (سنجل ودبل) بين قوسين بجانب الصنف
// وعدده عدد الصنف، و"units" أصناف (الصوصات) كل خيار بعدده وسعره بلا رقم للصنف.
// الطلبات الأقدم بلا نوع تُعرض كما كانت
function isUnitsItem(item) {
  return (item.selectedOptions || []).some(function (o) { return o.kind === 'units'; });
}
function qtyLabel(item) {
  return isUnitsItem(item) ? '' : '×' + (item.displayQuantity || item.quantity) + ' ';
}
function sizeTag(item) {
  var names = [];
  (item.selectedOptions || []).forEach(function (o) {
    if (o.kind === 'size') names = names.concat(o.selectedNames || []);
  });
  return names.length ? ' (' + names.join('، ') + ')' : '';
}

function priceTag(n) {
  n = Number(n || 0);
  if (n <= 0) return '';
  return ' +' + (Number.isInteger(n) ? n : n.toFixed(2));
}

// سعر الخيار رقم i في مجموعته. الطلبات الأقدم بلا أسعار لكل خيار: يُعرف السعر
// فقط إن كان في المجموعة خيار واحد
function optionExtra(o, i) {
  if (Array.isArray(o.selectedExtras)) return o.selectedExtras[i] || 0;
  return (o.selectedNames || []).length === 1 ? o.extra : 0;
}

function buildReceiptPlainText(order) {
  var df = new Intl.DateTimeFormat('ar', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' });
  // أقصر من قبل (كان 32) — لأن الطباعة عبر تطبيق الجسر تستخدم خطاً أكبر
  // بالبولد، فيتّسع عدد أحرف أقل بكل سطر قبل أن يلتف تلقائياً بشكل عشوائي
  var sep = '--------------------';
  var lines = [];
  // تطبيق الطباعة يكبّر السطر الأول وحده ويوسّطه، فرقم الطلب أولاً ليُرى من بعيد
  lines.push('طلب رقم ' + pad4(order.orderNumber));
  lines.push(state.settings.restaurantName);
  lines.push(df.format(order.createdAt));
  lines.push(sep);
  // من لم يسجّل اسماً يُحفظ جواله مكان الاسم، فلا يُكرَّر
  if (!isSamePhone(order.customerName, order.customerPhone)) lines.push('العميل: ' + order.customerName);
  lines.push('الجوال: ' + order.customerPhone);
  lines.push('النوع: ' + (order.orderType === 'delivery' ? 'توصيل' : 'استلام من المطعم'));
  if (order.orderType === 'delivery' && order.deliveryAddress) lines.push('العنوان: ' + order.deliveryAddress);
  lines.push(sep);
  order.items.forEach(function (item, index) {
    // خط نحيف بين الأصناف، حتى يتضح أين تنتهي خيارات كل صنف
    if (index > 0) lines.push('__________');
    // جرَّبنا printColumnsText (عمودين بسطر واحد) مرتين وبعرضين مختلفين —
    // في الحالتين اختفى اسم الصنف بالكامل من الطباعة الفعلية (يبدو أن
    // الدالة لا تحسب عرض النص العربي بشكل صحيح على هذه الطابعة). رجعنا
    // لسطرين منفصلين لأنها الطريقة الوحيدة المؤكَّد عملها فعلياً
    // الخيارات الأحادية (راديو) تُدمج بين قوسين بعد اسم الصنف
    var singleParts = [];
    (item.selectedOptions || []).forEach(function (o) {
      if (o.isMeal || !o.isSingle) return;
      (o.selectedNames || []).forEach(function (name, i) {
        // الحجم سعره سعر الصنف نفسه، فلا "+7" بجانبه
        singleParts.push(o.kind === 'size' ? name : name + priceTag(optionExtra(o, i)));
      });
    });
    var nameLabel = qtyLabel(item) + item.name;
    if (singleParts.length) nameLabel += ' (' + singleParts.join('، ') + ')';
    lines.push(nameLabel);
    lines.push((item.price * item.quantity).toFixed(2) + ' ر.س');
    // الخيارات المتعددة (checkbox) والوجبات — كل واحد سطر مستقل
    (item.selectedOptions || []).filter(function (o) { return o.isMeal || (!o.isSingle && (o.selectedNames || []).length); })
      .forEach(function (o) {
        if (o.isMeal) { lines.push('- ' + mealLine(o) + priceTag(o.extra)); return; }
        o.selectedNames.forEach(function (name, i) {
          // كل صوص سطر بعدده وسعره كأنه صنف
          if (o.kind === 'units') { lines.push(name + '  ' + Number(optionExtra(o, i) || 0).toFixed(2)); return; }
          lines.push('- ' + name + priceTag(optionExtra(o, i)));
        });
      });
    if (item.note && item.note.trim()) lines.push('ملاحظة: ' + item.note);
  });
  // مع الأصناف وقبل الحساب، حتى يراها من يجهّز الطلب
  if (order.notes && order.notes.trim()) { lines.push(sep); lines.push('ملاحظات العميل: ' + order.notes.trim()); }
  lines.push(sep);
  if (order.deliveryFee > 0) lines.push('التوصيل: ' + order.deliveryFee.toFixed(2));
  lines.push('الإجمالي: ' + order.total.toFixed(2));
  lines.push(paymentLine(order));
  lines.push(sep);
  lines.push('شكراً لطلبك من ' + state.settings.restaurantName);
  return lines.join('\n');
}

// تُرسَل عبر fetch عادي لخادم محلي صغير (127.0.0.1:9898) يديره تطبيق
// الجسر (راجع sunmi_print_bridge/PrintBridgeService.kt) — بلا أي تنقّل أو
// فتح تطبيق آخر، فلا يغادر كروم المقدّمة إطلاقاً ولا تُعاد صفحة المطبخ من
// جديد بعد الطباعة (كانت هذه المشكلة الجذرية مع كل الطرق السابقة التي
// تعتمد على فتح تطبيق منفصل عبر رابط sunmiprint://)
var BRIDGE_SEEN_KEY = 'kitchen_print_bridge_seen';
var BRIDGE_TIMEOUT_MS = 10000;

// يرجع نص رد تطبيق الجسر، أو يرفض إن لم يرد خلال المهلة أو لم يكن موجوداً
function sendToPrintBridge(text) {
  var timeout = new Promise(function (_, reject) {
    setTimeout(function () { reject(new Error('print-bridge-timeout')); }, BRIDGE_TIMEOUT_MS);
  });
  var request = fetch('http://127.0.0.1:9898/print', { method: 'POST', body: text })
    .then(function (res) { return res.text(); });
  return Promise.race([request, timeout]);
}

function bridgeSeenOnThisDevice() {
  try { return localStorage.getItem(BRIDGE_SEEN_KEY) === '1'; } catch (e) { return false; }
}

function openPrintFailedModal(order, reason) {
  var body = el('div', { class: 'modal-body' }, [
    el('div', { class: 'confirm-text' }, [
      'لم تُطبع فاتورة الطلب رقم ' + pad4(order.orderNumber) + '. ' + reason,
    ]),
  ]);
  var actions = el('div', { class: 'modal-actions' }, [
    el('button', { class: 'btn-ghost', onclick: closeModal }, ['إغلاق']),
    el('button', {
      class: 'btn-ghost',
      style: 'background:var(--purple);color:#fff',
      onclick: function () { closeModal(); printOrder(order, true); },
    }, ['إعادة الطباعة']),
  ]);
  openModal('تعذّرت الطباعة', body, [actions]);
}

// النسخة التجريبية وحدها: جهاز بلا تطبيق الطباعة يعرض نص الفاتورة نفسه على الشاشة
function openReceiptPreview(text) {
  openModal('معاينة الفاتورة', el('div', { class: 'modal-body' }, [
    el('div', { style: 'white-space:pre-wrap;width:240px;margin:0 auto;padding:14px 12px;' +
      'background:#fff;color:#000;font-weight:bold;font-size:15px;line-height:1.7;border-radius:6px' }, [text]),
  ]), [el('div', { class: 'modal-actions' }, [
    el('button', { class: 'btn-ghost', onclick: closeModal }, ['إغلاق']),
  ])]);
}

// هذه الصفحة مخصَّصة لأجهزة Sunmi التي عليها تطبيق الجسر (راجع
// sunmi_print_bridge/). الفشل يظهر للموظف حتى لا يضيع طلب مؤكد بلا تذكرة، وجهاز
// لم يتصل به الجسر قط (مثل كمبيوتر المدير) يكتفي بتنبيه صغير بدل نافذة مع كل طلب.
function printOrder(order, isRetry) {
  var text;
  try {
    text = buildReceiptPlainText(order);
  } catch (e) {
    console.warn('Receipt build failed', e);
    openPrintFailedModal(order, 'حدث خطأ أثناء تجهيز الفاتورة.');
    return;
  }
  sendToPrintBridge(text).then(function (reply) {
    try { localStorage.setItem(BRIDGE_SEEN_KEY, '1'); } catch (e) {}
    if (reply.indexOf('تمت الطباعة') === 0) return;
    if (reply.indexOf('طُبعت هذه الفاتورة') === 0) {
      // الجسر يتجاهل تكرار نفس الفاتورة خلال ٥ ثوانٍ، حتى لو فشلت المحاولة السابقة
      if (isRetry) openPrintFailedModal(order, 'انتظر ٥ ثوانٍ ثم أعد المحاولة.');
      return;
    }
    openPrintFailedModal(order, reply);
  }).catch(function (e) {
    console.warn('Sunmi bridge print failed', e);
    if (bridgeSeenOnThisDevice()) {
      openPrintFailedModal(order, 'تطبيق الطباعة لا يستجيب. تأكد أنه يعمل على الجهاز.');
    } else if (/-staging$/.test(firebase.app().options.projectId)) {
      openReceiptPreview(text);
    } else {
      toast('لم تُطبع الفاتورة: لا يوجد تطبيق طباعة على هذا الجهاز');
    }
  });
}

// ─── تقرير إغلاق اليوم ────────────────────────────────────────────────────────
// نفس تقرير الإدارة (ClosingReport في lib/core/models/closing_report.dart): كل طلب غير ملغى
// في بند دفع واحد، فيطابق المجموع ما حُصِّل فعلاً
function closingReport(orders) {
  var r = { total: orders.length, delivered: [0, 0], cash: [0, 0], transferOk: [0, 0], transferPending: [0, 0],
    electronic: [0, 0], cancelled: [0, 0], open: [0, 0], refundDue: [0, 0], refunded: [0, 0] };
  function add(k, o) { r[k][0]++; r[k][1] += o.total; }
  orders.forEach(function (o) {
    if (o.status === 'cancelled') {
      add('cancelled', o);
      if (o.paymentStatus === 'paid') add('refundDue', o);
      else if (o.paymentStatus === 'refunded') add('refunded', o);
      return;
    }
    var delivered = o.status === 'delivered';
    add(delivered ? 'delivered' : 'open', o);
    if (o.paymentMethod === 'cash') { if (delivered) add('cash', o); }
    else if (o.paymentMethod === 'manualBankTransfer') add(o.paymentStatus === 'paid' ? 'transferOk' : 'transferPending', o);
    else if (o.paymentStatus === 'paid') add('electronic', o);
  });
  return r;
}

function closingReportText(r, dayStart, manual) {
  var sep = '--------------------';
  var lines = ['تقرير إغلاق اليوم', state.settings.restaurantName,
    new Intl.DateTimeFormat('ar', { weekday: 'long', day: 'numeric', month: 'long' }).format(dayStart), sep];
  function row(label, v, always) {
    if (!always && !v[0]) return;
    lines.push(label);
    lines.push(v[0] + ' طلب · ' + v[1].toFixed(2) + ' ر.س');
  }
  if (!r.total) {
    lines.push('لا توجد طلبات في هذا اليوم');
  } else {
    row('النقد المفترض في الدرج', r.cash, true);
    row('تحويلات بنكية مؤكدة', r.transferOk, true);
    row('تحويلات تنتظر المراجعة', r.transferPending);
    row('مدفوع إلكترونياً', r.electronic);
    lines.push(sep);
    row('طلبات مكتملة', r.delivered, true);
    row('طلبات ملغاة', r.cancelled, true);
    row('مبالغ يجب استرجاعها', r.refundDue);
    row('مبالغ مسترجعة', r.refunded);
    if (r.open[0]) {
      row('طلبات لم تكتمل بعد', r.open);
      lines.push('الأرقام ليست نهائية حتى تكتمل');
    }
  }
  lines.push(sep);
  // وقت الطباعة وطريقتها: بعد انتهاء آخر شفت، أو من زر «طباعة تقرير الإغلاق»
  lines.push((manual ? 'طُبع يدوياً ' : 'طُبع تلقائياً ') +
    new Intl.DateTimeFormat('ar', { hour: 'numeric', minute: '2-digit' }).format(new Date()));
  return lines.join('\n');
}

// manual: من زر، فيظهر الفشل. التلقائي على جهاز الطباعة وحده، وبصمت إن فشل
function printClosingReport(dayStart, manual) {
  var end = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);
  return db.collection('orders')
    .where('createdAt', '>=', firebase.firestore.Timestamp.fromMillis(dayStart.getTime()))
    .where('createdAt', '<', firebase.firestore.Timestamp.fromMillis(end.getTime()))
    .get()
    .then(function (snap) {
      var text = closingReportText(closingReport(snap.docs.map(function (d) { return orderFromDoc(d); })), dayStart, manual);
      return sendToPrintBridge(text).then(function (reply) {
        if (reply.indexOf('تمت الطباعة') !== 0 && reply.indexOf('طُبعت هذه') !== 0) throw new Error(reply);
        if (manual) toast('طُبع تقرير الإغلاق');
      }, function (e) {
        if (manual && /-staging$/.test(firebase.app().options.projectId) && !bridgeSeenOnThisDevice()) { openReceiptPreview(text); return; }
        throw e;
      });
    })
    .catch(function (e) {
      if (manual) toast('لم يُطبع التقرير: ' + (e.message === 'print-bridge-timeout' ? 'تطبيق الطباعة لا يستجيب' : e.message));
      else throw e;
    });
}

// نهاية آخر شفت ليوم عمل يبدأ في dayStart: أبعد إغلاق بين شفتات ذلك اليوم، والإغلاق بعد
// منتصف الليل في اليوم التالي. null: يوم عطلة
function lastShiftEnd(s, dayStart) {
  var shifts = hasDetailedHours(s) ? dayShifts(s, dayStart) : [{ open: s.openTime, close: s.closeTime }];
  var last = null;
  shifts.forEach(function (sh) {
    var open = parseHHMM(sh.open, dayStart), close = parseHHMM(sh.close, dayStart);
    if (!open || !close) return;
    if (close <= open) close = new Date(close.getTime() + 24 * 60 * 60 * 1000);
    if (!last || close > last) last = close;
  });
  return last;
}

// كل دقيقة: إن انتهى آخر شفت ولم يُطبع تقريره، يُطبع مرة واحدة على هذا الجهاز. والجهاز
// المطفأ وقتها يطبعه أول ما يُفتح خلال 20 ساعة. لا يُطبع ما انتهى قبل أول تشغيل لهذه الميزة
var CLOSING_SINCE_KEY = 'closingReportSince';
var closingBusy = false;
function checkClosingReport() {
  if (closingBusy || !auth.currentUser || !bridgeSeenOnThisDevice()) return;
  var since;
  try {
    since = Number(localStorage.getItem(CLOSING_SINCE_KEY));
    if (!since) { since = Date.now(); localStorage.setItem(CLOSING_SINCE_KEY, String(since)); }
  } catch (e) { return; }
  var now = new Date();
  var current = businessDayStart(state.settings, now);
  var days = [new Date(current.getTime() - 24 * 60 * 60 * 1000), current];
  days.forEach(function (dayStart) {
    var end = lastShiftEnd(state.settings, dayStart);
    var key = 'closingPrinted_' + dayStart.toDateString();
    var printed = false;
    try { printed = localStorage.getItem(key) === '1'; } catch (e) {}
    if (!end || printed || end > now || end.getTime() < since || now - end > 20 * 60 * 60 * 1000) return;
    closingBusy = true;
    printClosingReport(dayStart, false)
      .then(function () { try { localStorage.setItem(key, '1'); } catch (e) {} })
      .catch(function (e) { console.warn('closing report print failed', e); })
      .finally(function () { closingBusy = false; });
  });
}
setInterval(checkClosingReport, 60 * 1000);

// ─── الرقم السري لتوفر الأصناف ────────────────────────────────────────────────
// رقم من 4 خانات لكل حساب، يختاره صاحبه أول مرة ويُطلب بعدها في كل مرة. يُحفظ في
// ملف الحساب بصمةً لا رقماً، ولا يقرأ الملف إلا صاحبه والإدارة. يمنع الموظف من
// التعديل على جهاز مفتوح بحساب غيره، وليس بديلاً عن صلاحيات الحساب في القواعد.
var PIN_ITERATIONS = 100000;
var PIN_MAX_TRIES = 5;
var PIN_LOCK_MS = 60 * 1000;

function toHex(bytes) {
  return Array.prototype.map.call(bytes, function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
}
function hashPin(pin, saltHex, iterations) {
  var enc = new TextEncoder();
  return crypto.subtle.importKey('raw', enc.encode(pin), 'PBKDF2', false, ['deriveBits'])
    .then(function (key) {
      return crypto.subtle.deriveBits(
        { name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(saltHex), iterations: iterations }, key, 256);
    })
    .then(function (bits) { return toHex(new Uint8Array(bits)); });
}
// لوحة المفاتيح العربية قد تكتب ٠-٩
function pinDigits(text) {
  return text.replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }).replace(/\D/g, '').slice(0, 4);
}

// عدّاد المحاولات في الجهاز حتى لا يصفّره تحديث الصفحة
function pinTries(uid, value) {
  var key = 'availPinTries_' + uid;
  try {
    if (value === undefined) return JSON.parse(localStorage.getItem(key)) || { count: 0, until: 0 };
    if (value) localStorage.setItem(key, JSON.stringify(value));
    else localStorage.removeItem(key);
  } catch (e) {}
  return { count: 0, until: 0 };
}

var pinLoading = false;
function requirePin(onOk) {
  var user = auth.currentUser;
  if (!user || pinLoading) return;
  pinLoading = true;
  // من الخادم لا من نسخة الجهاز، حتى لا يُطلب إنشاء رقم لمن أنشأه على جهاز آخر
  db.collection('users').doc(user.uid).get({ source: 'server' })
    .then(function (doc) {
      var saved = doc.exists ? doc.data().availabilityPin : null;
      if (saved && saved.hash) askPin(user, saved, onOk);
      else createPin(user, onOk);
    })
    .catch(function () { toast('تعذّر الاتصال، تحقق من الإنترنت وحاول مجدداً'); })
    .finally(function () { pinLoading = false; });
}

// خانة من 4 أرقام: للرقم السري (مخفي) أو لرمز التحقق (ظاهر)
function digitsField(label, visible) {
  var input = el('input', {
    type: visible ? 'text' : 'password', inputmode: 'numeric', autocomplete: 'one-time-code', maxlength: '4', class: 'pin-input',
  });
  input.addEventListener('input', function () { input.value = pinDigits(input.value); });
  return { input: input, node: el('div', { class: 'field' }, [el('label', {}, [label]), input]) };
}

// نافذة بحقول سرية. submit يرجع وعداً، ورسالة رفضه تظهر داخل النافذة
function openSecretModal(title, fields, confirmLabel, submit, footer) {
  var errBox = el('div', { class: 'login-error' });
  var okBtn = el('button', { type: 'submit', class: 'btn-ghost', style: 'background:var(--purple);color:#fff' }, [confirmLabel]);
  var form = el('form', { class: 'modal-form' }, [
    el('div', { class: 'modal-body' }, [errBox].concat(fields.map(function (f) { return f.node; }))),
    el('div', { class: 'modal-actions' }, [
      el('button', { type: 'button', class: 'btn-ghost', onclick: closeModal }, ['تراجع']),
      okBtn,
    ]),
  ]);
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (okBtn.disabled) return;
    errBox.style.display = 'none';
    okBtn.disabled = true;
    submit().catch(function (err) {
      errBox.textContent = err.message;
      errBox.style.display = 'block';
      fields.forEach(function (f) { if (!f.keep) f.input.value = ''; });
      fields[0].input.focus();
    }).finally(function () { okBtn.disabled = false; });
  });
  var backdrop = openModal(title, form, footer ? [footer] : []);
  fields[0].input.focus();
  // أُغلقت النافذة أو تبدّل الحساب أثناء التحقق: لا يُكمَل
  return function (user) {
    var current = auth.currentUser;
    return backdrop.isConnected && (current ? current.uid : null) === (user ? user.uid : null);
  };
}

function createPin(user, onOk) {
  var first = digitsField('رقم سري من 4 أرقام');
  var second = digitsField('تأكيد الرقم السري');
  var isLive = openSecretModal('اختر رقمك السري', [first, second], 'حفظ', function () {
    var pin = first.input.value;
    if (pin.length !== 4) return Promise.reject(new Error('الرقم السري 4 أرقام'));
    if (pin !== second.input.value) return Promise.reject(new Error('الرقمان غير متطابقين'));
    var salt = toHex(crypto.getRandomValues(new Uint8Array(16)));
    return hashPin(pin, salt, PIN_ITERATIONS)
      .then(function (hash) {
        if (!isLive(user)) return false;
        return db.collection('users').doc(user.uid)
          .update({ availabilityPin: { hash: hash, salt: salt, iterations: PIN_ITERATIONS } })
          .then(function () { return true; });
      })
      .catch(function () { throw new Error('تعذّر حفظ الرقم السري، حاول مجدداً'); })
      .then(function (saved) {
        if (!saved) return;
        pinTries(user.uid, null);
        if (!isLive(user)) return;
        closeModal();
        onOk();
      });
  });
}

function askPin(user, saved, onOk) {
  var field = digitsField('الرقم السري');
  var forgot = el('div', { class: 'modal-foot' }, [
    el('button', { type: 'button', onclick: function (e) { resetPin(user, onOk, e.currentTarget); } }, ['نسيت الرقم السري']),
  ]);
  var isLive = openSecretModal('الرقم السري', [field], 'دخول', function () {
    var tries = pinTries(user.uid);
    var waitMs = tries.until - Date.now();
    if (waitMs > 0) return Promise.reject(new Error('محاولات كثيرة، انتظر ' + Math.ceil(waitMs / 1000) + ' ثانية'));
    if (field.input.value.length !== 4) return Promise.reject(new Error('الرقم السري 4 أرقام'));
    return hashPin(field.input.value, saved.salt, saved.iterations).then(function (hash) {
      if (!isLive(user)) return;
      if (hash !== saved.hash) {
        var count = tries.count + 1;
        pinTries(user.uid, count >= PIN_MAX_TRIES ? { count: 0, until: Date.now() + PIN_LOCK_MS } : { count: count, until: 0 });
        throw new Error('الرقم السري غير صحيح');
      }
      pinTries(user.uid, null);
      closeModal();
      onOk();
    });
  }, forgot);
}

// ─── اسم الموظف إلزامي ───────────────────────────────────────────────────────
// الشرط نفسه في الخادم (staffName) وفي لوحة الإدارة (UserModel.isRealName)
function isRealName(name) {
  var n = String(name || '').trim();
  return n.length >= 2 && !/^[\d+\s()\-٠-٩]+$/.test(n);
}

// الاسم تكتبه الإدارة وتعدّله، والموظف لا يكتبه ولا يعدّله (D-039). نافذة مستقلة عن نوافذ
// الطلبات فلا تغلقها، وتُغلق وحدها حين تضيف الإدارة الاسم
function waitForName(user) {
  if (document.getElementById('nameModal')) return;
  var logout = el('button', { type: 'button', class: 'btn-ghost' }, ['تسجيل الخروج']);
  var backdrop = el('div', { class: 'modal-backdrop', id: 'nameModal', style: 'z-index:200' }, [
    el('div', { class: 'modal-card' }, [
      el('div', { class: 'modal-head' }, ['اسمك غير مسجل']),
      el('div', { class: 'modal-body' }, ['اطلب من المدير إضافته']),
      el('div', { class: 'modal-actions' }, [logout]),
    ]),
  ]);
  var stop = db.collection('users').doc(user.uid).onSnapshot(function (snap) {
    var name = snap.exists ? snap.data().name : '';
    if (!isRealName(name)) return;
    stop();
    backdrop.remove();
  }, function () {});
  logout.addEventListener('click', function () {
    stop();
    backdrop.remove();
    auth.signOut();
  });
  $('#modalRoot').appendChild(backdrop);
}

// ─── نسيان كلمة المرور من شاشة الدخول ────────────────────────────────────────
// خطوات صفحة دخول الموظفين نفسها: الجوال، ثم الرمز، ثم كلمة مرور جديدة. الخادم يتحقق
// من الرمز ويعطي تصريحاً لمرة واحدة، ولا يقول إن كان الرقم لموظف أم لا (SEC-008)
function textField(label, type, autocomplete) {
  var input = el('input', { type: type, autocomplete: autocomplete });
  return { input: input, node: el('div', { class: 'field' }, [el('label', {}, [label]), input]) };
}

function forgotPassword(typed) {
  var field = textField('رقم الجوال', 'tel', 'username');
  field.input.value = typed.trim();
  field.keep = true;
  var isLive = openSecretModal('تعيين كلمة المرور', [field], 'إرسال الرمز', function () {
    var login = field.input.value.replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }).replace(/[\s-]/g, '');
    if (!/^\+?\d{9,15}$/.test(login)) return Promise.reject(new Error('أدخل رقم الجوال'));
    var phone = accountPhone({ email: login });
    return sendPinOtp(phone).then(function (result) {
      if (!isLive(null)) return;
      askOtp('تعيين كلمة المرور', null, phone, result, function (otp) {
        return postOtp('/staff/verify-reset-otp', { phone: phone, otp: otp }).then(function (r) {
          if (r.status === 401) throw new Error('رمز التحقق غير صحيح');
          if (r.status !== 200 || !r.data.resetToken) throw new Error(r.data.message || 'تعذّر التحقق من الرمز، حاول مجدداً');
          return r.data.resetToken;
        });
      }, function (token) { askNewPassword(login, phone, token); });
    });
  });
}

function askNewPassword(login, phone, token) {
  var first = textField('كلمة المرور الجديدة', 'password', 'new-password');
  var second = textField('تأكيد كلمة المرور', 'password', 'new-password');
  var isLive = openSecretModal('كلمة مرور جديدة', [first, second], 'حفظ', function () {
    // بلا مسافات في الطرفين، كما تُقرأ عند الدخول
    var password = first.input.value.trim();
    if (password.length < 6) return Promise.reject(new Error('كلمة المرور يجب أن تكون 6 أحرف على الأقل'));
    if (password !== second.input.value.trim()) return Promise.reject(new Error('كلمتا المرور غير متطابقتين'));
    return postOtp('/staff/reset-password-otp', { phone: phone, resetToken: token, newPassword: password }).then(function (r) {
      // التصريح لمرة واحدة و10 دقائق: يبدأ من جديد برمز جديد
      if (r.status === 401) {
        toast(r.data.message || 'انتهت صلاحية التحقق، اطلب رمزاً جديداً');
        if (isLive(null)) forgotPassword(login);
        return;
      }
      if (r.status !== 200 || r.data.ok !== true) throw new Error(r.data.message || 'تعذّر تغيير كلمة المرور، حاول مجدداً');
      toast('تم تعيين كلمة المرور الجديدة، سجّل دخولك الآن');
      if (!isLive(null)) return;
      closeModal();
      $('#loginError').style.display = 'none';
      $('#phoneInput').value = login;
      $('#passwordInput').value = '';
      $('#passwordInput').focus();
    });
  });
}

// ─── نسيان الرقم السري: رمز تحقق لجوال الحساب، ثم رقم جديد ───────────────────
// جوال الموظف هو اسم دخوله. نفس صيغة normalizePhone في الخادم، لأن التحقق يحتاج الرقم الذي أُرسل له
function accountPhone(user) {
  var p = String(user.email || '').split('@')[0];
  if (/^05\d{8}$/.test(p)) return '+966' + p.slice(1);
  if (/^5\d{8}$/.test(p)) return '+966' + p;
  if (p.indexOf('00966') === 0) return '+' + p.slice(2);
  if (p.indexOf('966') === 0) return '+' + p;
  return p;
}

function postOtp(path, body) {
  return fetch(WORKER_URL + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }).then(function (res) {
    return res.json().catch(function () { return {}; }).then(function (data) { return { status: res.status, data: data }; });
  }, function () { throw new Error('تعذّر الاتصال، تحقق من الإنترنت وحاول مجدداً'); });
}

// يرجع ثواني الانتظار قبل إرسال جديد. من طلب رمزاً قبل قليل يكتب الرمز الذي وصله
function sendPinOtp(phone) {
  return postOtp('/staff/otp/send', { phone: phone }).then(function (r) {
    if (r.status === 429 && r.data.error === 'rate-limited') return { sent: false, wait: r.data.retryAfter || 60 };
    if (r.status !== 200 || r.data.ok !== true) throw new Error('تعذّر إرسال رمز التحقق، حاول مجدداً');
    return { sent: true, wait: r.data.retryAfter || 60 };
  });
}

function waitLabel(seconds) {
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
}

function resetPin(user, onOk, btn) {
  var phone = accountPhone(user);
  btn.disabled = true;
  sendPinOtp(phone)
    .then(function (result) {
      // أُغلقت نافذة الرقم السري أثناء الإرسال
      if (btn.isConnected) askPinOtp(user, phone, result, onOk);
    })
    .catch(function (e) { toast(e.message); })
    .finally(function () { btn.disabled = false; });
}

function askPinOtp(user, phone, firstSend, onOk) {
  askOtp('نسيت الرقم السري', user, phone, firstSend, function (otp) {
    return postOtp('/otp/verify', { phone: phone, otp: otp }).then(function (r) {
      if (r.status === 429) throw new Error(r.data.message || 'محاولات خاطئة كثيرة، حاول لاحقاً');
      if (r.status !== 200) throw new Error('تعذّر التحقق من الرمز، حاول مجدداً');
      if (r.data.verified !== true) throw new Error('رمز التحقق غير صحيح');
    });
  }, function () { createPin(user, onOk); });
}

// نافذة الرمز مع إعادة الإرسال. verify ترمي برسالة الخطأ، وonOk تستلم ما أرجعته
function askOtp(title, user, phone, firstSend, verify, onOk) {
  var field = digitsField('الرمز المرسل إلى الجوال المنتهي بـ ' + phone.slice(-4), true);
  var resend = el('button', { type: 'button' }, []);
  var nextAt = 0;
  function tick() {
    var left = Math.ceil((nextAt - Date.now()) / 1000);
    resend.disabled = left > 0;
    resend.textContent = left > 0 ? 'إعادة الإرسال بعد ' + waitLabel(left) : 'إعادة إرسال الرمز';
  }
  function applySend(result) {
    nextAt = Date.now() + result.wait * 1000;
    tick();
    if (result.sent) toast('أُرسل رمز التحقق');
  }
  resend.addEventListener('click', function () {
    resend.disabled = true;
    sendPinOtp(phone).then(applySend).catch(function (e) { tick(); toast(e.message); });
  });

  var isLive = openSecretModal(title, [field], 'تحقق', function () {
    if (field.input.value.length !== 4) return Promise.reject(new Error('رمز التحقق 4 أرقام'));
    return verify(field.input.value).then(function (result) { if (isLive(user)) onOk(result); });
  }, el('div', { class: 'modal-foot' }, [resend]));
  applySend(firstSend);
  var timer = setInterval(function () {
    if (!resend.isConnected) { clearInterval(timer); return; }
    if (Date.now() < nextAt + 1000) tick();
  }, 1000);
}

// ─── سجل اليوم والأمس: كل طلبات يوم العمل، للاطلاع فقط ─────────────────────────
$('#todayBtn').addEventListener('click', function () { openHistory(0); });
$('#historyBtn').addEventListener('click', function () { openHistory(1); });
$('#historyBackBtn').addEventListener('click', function () {
  $('#historyView').style.display = 'none';
  $('#appView').style.display = 'block';
});

// daysAgo: 0 اليوم، 1 الأمس
function openHistory(daysAgo) {
  $('#appView').style.display = 'none';
  $('#historyView').style.display = 'block';
  $('#historyTitle').textContent = daysAgo ? 'طلبات الأمس' : 'طلبات اليوم';
  var root = $('#historyRoot');
  root.innerHTML = '';
  root.appendChild(el('div', { class: 'empty-msg', style: 'padding:16px' }, ['جاري التحميل...']));
  var DAY = 24 * 60 * 60 * 1000;
  var from = new Date(businessDayStart(state.settings, new Date()).getTime() - daysAgo * DAY);
  db.collection('orders')
    .where('createdAt', '>=', firebase.firestore.Timestamp.fromMillis(from.getTime()))
    .where('createdAt', '<', firebase.firestore.Timestamp.fromMillis(from.getTime() + DAY))
    .get()
    .then(function (snap) {
      var orders = snap.docs.map(function (d) { return orderFromDoc(d); })
        .sort(function (a, b) { return b.createdAt - a.createdAt; });
      renderHistory(orders, from, daysAgo);
    })
    .catch(function (e) {
      root.innerHTML = '';
      root.appendChild(el('div', { class: 'empty-msg', style: 'padding:16px' }, ['تعذّر التحميل: ' + e.message]));
    });
}

function renderHistory(orders, day, daysAgo) {
  var root = $('#historyRoot');
  root.innerHTML = '';
  var delivered = orders.filter(function (o) { return o.status === 'delivered'; });
  var cancelled = orders.filter(function (o) { return o.status === 'cancelled'; });
  var sales = delivered.reduce(function (s, o) { return s + o.total; }, 0);
  root.appendChild(el('div', { class: 'history-summary' }, [
    el('div', { class: 'history-day-row' }, [
      el('div', { class: 'history-day' }, [new Intl.DateTimeFormat('ar', { weekday: 'long', day: 'numeric', month: 'long' }).format(day)]),
      actionBtn('طباعة تقرير الإغلاق', 'ghost', function () { printClosingReport(day, true); }),
    ]),
    el('div', { class: 'history-stats' }, [
      orders.length + ' طلب · ' + delivered.length + ' مُسلَّم · ' + cancelled.length + ' ملغى · ' + sales.toFixed(2) + ' ر.س',
    ]),
  ]));
  if (!orders.length) {
    root.appendChild(el('div', { class: 'empty-msg', style: 'padding:16px' }, [daysAgo ? 'لا توجد طلبات أمس' : 'لا توجد طلبات اليوم']));
    return;
  }
  orders.forEach(function (o) { root.appendChild(historyRow(o)); });
}

function historyRow(o) {
  var details = el('div', { class: 'history-details hidden' }, o.items.map(function (i) {
    return el('div', { class: 'history-item' }, [qtyLabel(i) + i.name + sizeTag(i)]);
  }).concat([
    el('div', { class: 'history-item muted' }, [paymentLine(o)]),
    el('div', { class: 'action-group', style: 'margin-top:8px' }, [actionBtn('طباعة', 'ghost', function () { printOrder(o, true); })]),
  ]));
  var time = new Intl.DateTimeFormat('ar', { hour: 'numeric', minute: '2-digit' }).format(o.createdAt);
  var row = el('div', { class: 'history-row' + (o.status === 'cancelled' ? ' is-cancelled' : '') }, [
    el('div', { class: 'history-head', onclick: function () { details.classList.toggle('hidden'); } }, [
      el('div', { class: 'order-id' }, ['#' + pad4(o.orderNumber)]),
      el('span', { class: 'history-time' }, [time]),
      el('span', { class: 'history-status' }, [STATUS_LABEL[o.status] || o.status]),
      el('div', { class: 'order-total' }, [o.total.toFixed(2) + ' ر.س']),
    ]),
    details,
  ]);
  return row;
}

// ─── إدارة توفر الأصناف ───────────────────────────────────────────────────────
var availData = { categories: [], items: [] };
$('#availBtn').addEventListener('click', function () { requirePin(openAvailability); });
$('#availBackBtn').addEventListener('click', function () {
  $('#availView').style.display = 'none';
  $('#appView').style.display = 'block';
});
$('#availSearch').addEventListener('input', renderAvailability);

function openAvailability() {
  $('#appView').style.display = 'none';
  $('#availView').style.display = 'block';
  $('#availRoot').innerHTML = '<div class="empty-msg" style="padding:16px">جاري تحميل الأصناف...</div>';

  Promise.all([
    db.collection('categories').orderBy('sortOrder').get(),
    db.collection('menu_items').orderBy('sortOrder').get(),
  ]).then(function (res) {
    availData.categories = res[0].docs.map(function (d) { return Object.assign({ id: d.id }, d.data()); });
    availData.items = res[1].docs.map(function (d) { return Object.assign({ id: d.id }, d.data()); });
    renderAvailability();
  }).catch(function (e) {
    $('#availRoot').innerHTML = '';
    $('#availRoot').appendChild(el('div', { class: 'empty-msg', style: 'padding:16px' }, ['خطأ: ' + e.message]));
  });
}

function renderAvailability() {
  var q = $('#availSearch').value.trim().toLowerCase();
  var items = q ? availData.items.filter(function (i) { return (i.name || '').toLowerCase().indexOf(q) !== -1; }) : availData.items;

  var root = $('#availRoot');
  root.innerHTML = '';
  var sections = [];
  availData.categories.forEach(function (cat) {
    var catItems = items.filter(function (i) { return i.categoryId === cat.id; });
    if (catItems.length) sections.push({ title: cat.name, items: catItems });
  });
  var catIds = availData.categories.map(function (c) { return c.id; });
  var uncat = items.filter(function (i) { return catIds.indexOf(i.categoryId) === -1; });
  if (uncat.length) sections.push({ title: 'أخرى', items: uncat });

  if (!sections.length) {
    root.appendChild(el('div', { class: 'empty-msg', style: 'padding:16px' }, [q ? 'لا توجد نتائج بحث' : 'لا توجد أصناف']));
    return;
  }

  sections.forEach(function (sec) {
    root.appendChild(el('div', { class: 'avail-cat' }, [el('div', { class: 'bar' }), sec.title + ' (' + sec.items.length + ')']));
    sec.items.forEach(function (item) { root.appendChild(buildAvailItem(item)); });
  });
}

var availExpanded = {}; // itemId -> bool (هل لوحة خيارات الصنف مفتوحة)

function buildAvailItem(item) {
  var available = item.isAvailable !== false;
  var iconEl = item.imageUrl
    ? el('img', { class: 'avail-icon', src: item.imageUrl, style: available ? '' : 'filter:grayscale(1)' })
    : el('div', { class: 'avail-icon' }, ['🍽️']);

  var toggle = el('input', { type: 'checkbox' });
  toggle.checked = available;
  var switchWrap = el('label', {
    class: 'switch',
    onclick: function (e) { e.stopPropagation(); },
  }, [toggle, el('span', { class: 'slider' })]);

  toggle.addEventListener('change', function () {
    var val = toggle.checked;
    toggle.disabled = true;
    staffPost('/menu/availability', { items: [{ id: item.id, isAvailable: val }] })
      .then(function () {
        item.isAvailable = val;
        renderAvailability();
      })
      .catch(function (e) {
        toggle.checked = !val;
        toast('خطأ: ' + e.message);
      })
      .finally(function () { toggle.disabled = false; });
  });

  var hasOptions = kitchenGroups(item).length > 0;
  var isOpen = !!availExpanded[item.id];

  var row = el('div', {
    class: 'avail-item' + (available ? '' : ' off'),
    onclick: function () { availExpanded[item.id] = !availExpanded[item.id]; renderAvailability(); },
  }, [
    iconEl,
    el('div', { class: 'avail-info' }, [
      el('div', { class: 'avail-name' }, [item.name]),
      el('div', { class: 'avail-price' }, [(item.price || 0).toFixed(2) + ' ر.س']),
    ]),
    switchWrap,
    hasOptions ? el('span', { class: 'avail-expand-arrow' + (isOpen ? ' open' : '') }, ['▾']) : null,
  ]);

  var wrap = el('div', {}, [row]);
  if (isOpen) {
    wrap.appendChild(hasOptions ? buildAvailOptions(item) : el('div', { class: 'avail-options' }, [
      el('div', { class: 'avail-no-opts' }, ['لا توجد خيارات يتحكم بها المطبخ في هذا الصنف']),
    ]));
  }
  return wrap;
}

// عبر الخادم لا Firestore مباشرة: القواعد لا تسمح للمطبخ بتعديل حقل الخيارات
// كاملاً حتى لا يستطيع تغيير أسعارها، والخادم يغيّر توفر هذا الخيار وحده
function setOptionAvailable(itemId, groupId, optionId, isAvailable) {
  return auth.currentUser.getIdToken().then(function (token) {
    return fetch(WORKER_URL + '/menu/option-availability', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: JSON.stringify({ itemId: itemId, groupId: groupId, optionId: optionId, isAvailable: isAvailable }),
    });
  }).then(function (res) {
    if (res.ok) return;
    return res.json().catch(function () { return {}; }).then(function (data) {
      throw new Error(data.message || 'تعذّر تحديث الخيار، حاول مجدداً');
    });
  });
}

// لوحة خيارات الصنف — كل مجموعة وخياراتها مع مفتاح تفعيل/إيقاف لكل خيار
// على حِدة (مثال: إيقاف "جبنة إضافية" مؤقتاً لنفادها دون إيقاف الصنف كله)
// أقسام الخيارات التي سمحت الإدارة للمطبخ بالتحكم بتوفرها، وكل قسم مرة واحدة
// حتى لو كان محفوظاً مكرراً في بيانات قديمة
function kitchenGroups(item) {
  var seen = {};
  return (item.optionGroups || []).filter(function (g) {
    if (g.kitchenControl !== true || !(g.options || []).length || seen[g.id]) return false;
    seen[g.id] = true;
    return true;
  });
}

function buildAvailOptions(item) {
  var panel = el('div', { class: 'avail-options' });
  kitchenGroups(item).forEach(function (group) {
    var rows = group.options.map(function (opt) {
      var optAvailable = opt.isAvailable !== false;
      var optToggle = el('input', { type: 'checkbox' });
      optToggle.checked = optAvailable;
      var optSwitch = el('label', { class: 'switch small' }, [optToggle, el('span', { class: 'slider' })]);

      optToggle.addEventListener('change', function () {
        var val = optToggle.checked;
        optToggle.disabled = true;
        var updatedGroups = (item.optionGroups || []).map(function (g) {
          if (g.id !== group.id) return g;
          return Object.assign({}, g, {
            options: g.options.map(function (o) {
              return o.id === opt.id ? Object.assign({}, o, { isAvailable: val }) : o;
            }),
          });
        });
        setOptionAvailable(item.id, group.id, opt.id, val)
          .then(function () {
            item.optionGroups = updatedGroups;
            opt.isAvailable = val;
            renderAvailability();
          })
          .catch(function (e) {
            optToggle.checked = !val;
            toast('خطأ: ' + e.message);
          })
          .finally(function () { optToggle.disabled = false; });
      });

      return el('div', { class: 'avail-opt-row' + (optAvailable ? '' : ' off') }, [
        el('span', { class: 'avail-opt-name' }, [opt.name]),
        optSwitch,
      ]);
    });
    panel.appendChild(el('div', { class: 'avail-opt-group' }, [
      el('div', { class: 'avail-opt-group-title' }, [group.name]),
    ].concat(rows)));
  });
  return panel;
}

// ─── تحديث العدّادات كل ثانية (المنقضي + الوقت المتبقي) بدون إعادة رسم كاملة ──
// (تحديث موضعي فقط لنصوص العدّادات — إعادة رسم الصفحة كاملة كل ثانية كانت
// تمسح ما يكتبه الطباخ في حقول "تفاصيل" المفتوحة وتفقد تركيز لوحة المفاتيح)
setInterval(function () {
  if ($('#appView').style.display !== 'block') return;
  checkOrderTimers(Date.now());
  checkDeliveryAlerts(true);
  document.querySelectorAll('.elapsed-pill').forEach(function (p) {
    var created = parseInt(p.getAttribute('data-created'), 10);
    var mins = Math.floor((Date.now() - created) / 60000);
    p.textContent = mins + ' د';
    p.classList.toggle('loud', mins > 15);
  });
  document.querySelectorAll('.countdown-pill').forEach(function (p) {
    var end = parseInt(p.getAttribute('data-end'), 10);
    var remainingMs = end - Date.now();
    var isLate = remainingMs < 0;
    var absMs = Math.abs(remainingMs);
    var mm = Math.floor(absMs / 60000);
    var ss = Math.floor((absMs % 60000) / 1000);
    p.textContent = (isLate ? '-' : '') + mm + ':' + (ss < 10 ? '0' : '') + ss;
    p.classList.remove('loud', 'warn', 'ok');
    p.classList.add(isLate ? 'loud' : (!isLate && mm < 3) ? 'warn' : 'ok');
  });
}, 1000);
