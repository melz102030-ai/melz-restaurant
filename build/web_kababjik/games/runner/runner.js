// لعبة مندوب التوصيل ثلاثية الأبعاد، تُركَّب داخل صفحة التطبيق مباشرة (بلا إطار).
// تحتاج three.min.js محمّلاً قبلها.
(() => {
const css = document.createElement('style');
css.textContent = ".mr-stage *{box-sizing:border-box;-webkit-tap-highlight-color:transparent}\n\n.mr-stage{position:absolute;inset:0;direction:rtl;font-family:Tajawal,sans-serif;color:#fff;user-select:none;-webkit-user-select:none;overflow:hidden;touch-action:none}\n.mr-fx{position:absolute;inset:0;pointer-events:none;z-index:40}\n.mr-hud{position:absolute;top:calc(10px + env(safe-area-inset-top,0px));left:max(10px,env(safe-area-inset-left,0px));right:max(10px,env(safe-area-inset-right,0px));display:flex;justify-content:space-between;align-items:flex-start;gap:8px;z-index:70;pointer-events:none}\n.mr-btn{pointer-events:auto;border:0;width:42px;height:42px;border-radius:14px;background:rgba(0,0,0,.35);backdrop-filter:blur(8px);color:#fff;font:700 20px Tajawal,sans-serif;cursor:pointer}\n.mr-col{display:flex;flex-direction:column;gap:6px;align-items:flex-end}\n.mr-status{flex:1;max-width:220px;margin:0 auto;display:flex;flex-direction:column;align-items:center;gap:5px;background:rgba(0,0,0,.35);backdrop-filter:blur(8px);border-radius:16px;padding:6px 12px 8px}\n.mr-status b{font:400 15px Lalezar,sans-serif;letter-spacing:.2px}\n.mr-status span{display:flex;gap:5px}\n.mr-status i{width:18px;height:5px;border-radius:9px;background:rgba(255,255,255,.25)}\n.mr-status i.d{background:#7bd96a}\n.mr-status i.c{background:#ffc94a;animation:mr-blink 1s ease-in-out infinite}\n@keyframes mr-blink{50%{opacity:.4}}\n.mr-status.bump{animation:mr-bump .6s cubic-bezier(.2,1.6,.4,1)}\n@keyframes mr-bump{40%{transform:scale(1.18)}}\n.mr-pill{display:flex;align-items:center;gap:6px;background:rgba(0,0,0,.35);backdrop-filter:blur(8px);border-radius:99px;padding:6px 14px;font-weight:800;font-variant-numeric:tabular-nums}\n.mr-pill i{font-style:normal;color:#ffc94a}\n.mr-float{position:absolute;pointer-events:none;z-index:45;font-family:Lalezar,sans-serif;font-size:26px;color:#fff;text-shadow:0 3px 0 rgba(0,0,0,.35),0 0 18px rgba(255,201,74,.7);animation:mr-flt 1s ease-out forwards;transform:translate(-50%,-50%)}\n@keyframes mr-flt{0%{opacity:0;transform:translate(-50%,-30%) scale(.6)}15%{opacity:1;transform:translate(-50%,-60%) scale(1.15)}100%{opacity:0;transform:translate(-50%,-160%)}}\n.mr-modal{position:absolute;inset:0;z-index:60;display:grid;place-items:center;background:rgba(10,4,20,.55);backdrop-filter:blur(6px);animation:mr-fade .25s}\n@keyframes mr-fade{from{opacity:0}}\n.mr-sheet{width:min(320px,84vw);background:linear-gradient(180deg,#3b2160,#25143d);border-radius:26px;padding:24px 20px 18px;text-align:center;box-shadow:0 30px 80px rgba(0,0,0,.5);animation:mr-pop .45s cubic-bezier(.2,1.4,.4,1)}\n@keyframes mr-pop{from{transform:scale(.6);opacity:0}}\n.mr-sheet h2{font-family:Lalezar,sans-serif;font-weight:400;font-size:32px;margin:0 0 4px}\n.mr-sheet p{color:#c9b8e0;margin:0 0 6px}\n.mr-big{font-family:Lalezar,sans-serif;font-size:52px;color:#ffc94a;line-height:1.1}\n.mr-lbl{color:#c9b8e0;font-size:13px;margin-top:-2px}\n.mr-rec{display:inline-block;margin:2px 0 6px;padding:4px 12px;border-radius:99px;background:rgba(255,201,74,.16);color:#ffd76a;font-weight:800;font-size:13px}\n.mr-stats{display:flex;gap:8px;margin-top:16px}\n.mr-stats div{flex:1;min-width:0;background:rgba(255,255,255,.07);border-radius:14px;padding:10px 4px 8px;display:flex;flex-direction:column;gap:2px}\n.mr-stats b{font-size:19px;font-weight:800;font-variant-numeric:tabular-nums}\n.mr-stats span{color:#c9b8e0;font-size:12px}\n.mr-pill i svg{display:block;width:17px;height:17px}\n.mr-tools{display:flex;flex-direction:column;gap:6px}\n.mr-stage [hidden]{display:none!important}\n.mr-btn{display:grid;place-items:center}\n.mr-sheet button{margin-top:14px;width:100%;height:50px;border:0;border-radius:16px;font:800 18px Tajawal,sans-serif;color:#2a1300;background:linear-gradient(180deg,#ffd76a,#ffab2e);cursor:pointer}\n";
document.head.appendChild(css);
if (!document.querySelector('link[data-mr-font]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Lalezar&family=Tajawal:wght@500;800&display=swap'; l.dataset.mrFont = '1'; document.head.appendChild(l); }
// لعبة مندوب التوصيل: صفحة مستقلة تُفتح داخل التطبيق.
// المدخلات من الرابط: b = اسم المطعم على صندوق التوصيل، i = روابط صور الأصناف مفصولة بـ |
const COLORS = ['#ffc94a', '#ff7a3d', '#7bd96a', '#5cc8ff', '#ff6b6b', '#e8b67a', '#ffd84a', '#d9a066'];
const rnd = (a, b) => a + Math.random() * (b - a), ri = (a, b) => Math.floor(rnd(a, b + 1)), pick = (a) => a[Math.floor(Math.random() * a.length)];
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const store = { get(k, d) { try { const v = localStorage.getItem('runner_' + k); return v == null ? d : JSON.parse(v); } catch { return d; } }, set(k, v) { try { localStorage.setItem('runner_' + k, JSON.stringify(v)); } catch {} } };
const buzz = (ms) => { try { navigator.vibrate && navigator.vibrate(ms); } catch {} };
let BRAND = 'توصيل', URLS = [], LOGO = null, LOGO_URL = '', BURLS = [], BANNERS = [], lastStep = null;
// حالة الطلب داخل اللعبة: التطبيق يضع data-steps (أسماء مفصولة بـ |) وdata-step (رقم الحالية)
function renderStatus(first) {
  if (!stage) return; const box = stage.querySelector('.mr-status'); if (!box) return;
  const steps = (stage.dataset.steps || '').split('|').filter(Boolean), cur = +(stage.dataset.step ?? -1);
  if (!steps.length) { box.hidden = true; return; } box.hidden = false;
  if (cur < 0) { box.innerHTML = '<b>' + steps[0] + '</b>'; return; }
  box.innerHTML = '<b>' + (steps[cur] || '') + '</b><span>' + steps.map((_, i) => '<i class="' + (i < cur ? 'd' : i === cur ? 'c' : '') + '"></i>').join('') + '</span>';
  if (!first && lastStep !== null && cur !== lastStep) { box.classList.remove('bump'); void box.offsetWidth; box.classList.add('bump'); SFX.coin(); buzz([20, 40, 20]); if (/جاهز|تسليم/.test(steps[cur] || '')) api.float(stage.clientWidth / 2, stage.clientHeight * 0.35, 'طلبك ' + steps[cur] + '!', '#7bd96a'); }
  lastStep = cur;
}
addEventListener('melz-runner-status', () => renderStatus(false));
let IMG = {}, DISTINCT = [];
// صورة بديلة إن لم تصل صور الأصناف: كيس طلب مرسوم
function fallbackImg() { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#efe2c8'; g.beginPath(); g.roundRect ? g.roundRect(24, 30, 80, 86, 10) : g.rect(24, 30, 80, 86); g.fill(); g.fillStyle = '#7a3cff'; g.fillRect(24, 86, 80, 30); g.strokeStyle = '#7a3cff'; g.lineWidth = 7; g.beginPath(); g.arc(64, 32, 18, Math.PI, 0); g.stroke(); return c; }
const loadOne = (u) => new Promise((res) => { const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => res(im); im.onerror = () => res(null); im.src = u; setTimeout(() => res(null), 6000); });
function loadImages() {
  IMG = {}; DISTINCT.length = 0; BANNERS = [];
  const extra = Promise.all([LOGO_URL ? loadOne(LOGO_URL) : null, ...BURLS.map(loadOne)]).then(([lg, ...bs]) => { LOGO = lg || null; BANNERS = bs.filter((b) => b && b.width); });
  return Promise.all([extra, ...URLS.map((u, k) => new Promise((res) => { const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => { IMG['p' + k] = im; const fb = DISTINCT.findIndex((d) => d.id === 'fb'); if (fb >= 0) DISTINCT.splice(fb, 1); DISTINCT.push({ id: 'p' + k, c: COLORS[k % COLORS.length] }); res(); }; im.onerror = () => res(); im.src = u; setTimeout(res, 6000); }))]).then(() => { if (!DISTINCT.length) { IMG.fb = fallbackImg(); DISTINCT.push({ id: 'fb', c: '#ffc94a' }); } });
}
const SFX = (() => {
  let ctx = null, master;
  // أصوات من ملفات قصيرة بجانب السكربت، تُحمَّل مبكراً ويُفك ترميزها عند أول تفاعل
  const BASE = (document.currentScript && document.currentScript.src || '').replace(/[^/]*$/, '') || 'games/runner/';
  const raw = {}, clips = {};
  ['drift', 'crash', 'bike'].forEach((n) => { raw[n] = fetch(BASE + n + '.wav').then((r) => r.ok ? r.arrayBuffer() : null).catch(() => null); });
  const decodeClips = () => Object.keys(raw).forEach((n) => raw[n].then((buf) => { if (buf && !clips[n]) ctx.decodeAudioData(buf.slice(0), (b) => { clips[n] = b; if (n === 'bike' && engineWanted) engineOn(); }, () => {}); }));
  let dG = null, dStart = 0, dEnd = 0;
  // الماطور: حلقة متصلة طول الجولة بصوت خافت، ونغمتها ترتفع مع السرعة. تبدأ متى ما جهز الملف
  const ENGINE_VOL = 0.03;
  let eSrc = null, eG = null, engineWanted = false, eRate = 0;
  function engineOn() {
    if (eSrc || !clips.bike) return;
    const t = ctx.currentTime; eSrc = ctx.createBufferSource(); eSrc.buffer = clips.bike; eSrc.loop = true; eSrc.playbackRate.value = eRate = 0.6;
    eG = ctx.createGain(); eG.gain.setValueAtTime(0.0001, t); eG.gain.exponentialRampToValueAtTime(ENGINE_VOL, t + 1.4);
    eSrc.connect(eG); eG.connect(master); eSrc.start(t);
  }
  function engineOff(fade) {
    engineWanted = false; if (!eSrc) return;
    const t = ctx.currentTime; eG.gain.cancelScheduledValues(t); eG.gain.setValueAtTime(ENGINE_VOL, t); eG.gain.exponentialRampToValueAtTime(0.0001, t + fade);
    eSrc.stop(t + fade + 0.02); eSrc = null; eG = null;
  }
  // التطبيق في الخلفية: كل الأصوات تتوقف، وترجع عند العودة
  const applyHold = () => { if (!ctx) return; if (held || document.hidden) ctx.suspend(); else ctx.resume(); };
  document.addEventListener('visibilitychange', applyHold);
  // الكتم يتذكره الجهاز. held: اللعبة متوقفة مؤقتاً، فكل الأصوات معلّقة حتى تكمل
  let muted = store.get('muted', false), held = false;
  const ensure = () => { if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); master = ctx.createGain(); master.gain.value = muted ? 0 : 0.5; master.connect(ctx.destination); decodeClips(); } catch { return null; } } if (ctx.state === 'suspended' && !held && !document.hidden) ctx.resume(); return ctx; };
  const DRIFT_ONE = 0.42, DRIFT_FADE = 0.12, DRIFT_VOL = 0.15;
  const fadeAt = (end) => { dG.gain.setValueAtTime(DRIFT_VOL, end - DRIFT_FADE); dG.gain.exponentialRampToValueAtTime(0.0001, end); };
  // لفّة واحدة = تفحيطة قصيرة. لفّة ثانية أثناءها = نفس الصوت يطول بدل صوتين متداخلين
  const driftPlay = () => {
    const t = ctx.currentTime;
    if (dG && t < dEnd - 0.06) {
      const end = Math.min(dStart + clips.drift.duration - 0.02, t + DRIFT_ONE);
      if (end > dEnd) { dG.gain.cancelScheduledValues(t); dG.gain.setValueAtTime(DRIFT_VOL, t); fadeAt(end); dEnd = end; }
      return;
    }
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = clips.drift; g.gain.setValueAtTime(DRIFT_VOL, t); s.connect(g); g.connect(master);
    dG = g; dStart = t; dEnd = t + DRIFT_ONE; fadeAt(dEnd); s.start(t); s.stop(t + clips.drift.duration);
  };
  // الاصطدام: يقطع التفحيط فوراً ثم يشغّل صوت الضربة كاملاً
  const CRASH_VOL = 0.15;
  const crashPlay = () => {
    const t = ctx.currentTime;
    if (dG && t < dEnd) { dG.gain.cancelScheduledValues(t); dG.gain.setValueAtTime(DRIFT_VOL, t); dG.gain.exponentialRampToValueAtTime(0.0001, t + 0.04); dEnd = t; }
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = clips.crash; g.gain.value = CRASH_VOL; s.connect(g); g.connect(master); s.start(t);
  };
  const tone = (f, d = 0.12, type = 'sine', v = 0.3, t0 = 0, slide = 0) => { if (!ensure()) return; const t = ctx.currentTime + t0, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + d); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); g.connect(master); o.start(t); o.stop(t + d + 0.02); };
  const noise = (d = 0.15, v = 0.2, hp = 800) => { if (!ensure()) return; const n = ctx.sampleRate * d, b = ctx.createBuffer(1, n, ctx.sampleRate), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n); const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = 'highpass'; f.frequency.value = hp; g.gain.value = v; s.buffer = b; s.connect(f); f.connect(g); g.connect(master); s.start(); };
  return { unlock: ensure, get muted() { return muted; },
    setMuted(b) { muted = b; store.set('muted', b); if (master) master.gain.setTargetAtTime(b ? 0 : 0.5, ctx.currentTime, 0.02); },
    hold(b) { held = b; applyHold(); },
    // الأدوات المساعدة وكسر الخوذة
    power() { tone(784, 0.08, 'triangle', 0.15); tone(1175, 0.1, 'triangle', 0.15, 0.07); tone(1568, 0.16, 'triangle', 0.12, 0.14); },
    shield() { noise(0.22, 0.15, 1500); tone(520, 0.25, 'sine', 0.15, 0, -260); },
    pick() { tone(660, 0.06, 'triangle', 0.15); }, bad() { tone(180, 0.2, 'square', 0.12, 0, -60); }, coin() { tone(988, 0.07, 'square', 0.06); tone(1319, 0.18, 'square', 0.06, 0.07); }, screech() { if (!ensure()) return; if (clips.drift) { driftPlay(); return; } const t = ctx.currentTime, d = 0.32, n = ctx.sampleRate * d, b = ctx.createBuffer(1, n, ctx.sampleRate), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1); const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = 'bandpass'; f.Q.value = 9; f.frequency.setValueAtTime(3200, t); f.frequency.exponentialRampToValueAtTime(1900, t + d); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.buffer = b; s.connect(f); f.connect(g); g.connect(master); s.start(t); tone(1500, d, 'sawtooth', 0.025, 0, -500); }, engineStart() { if (!ensure()) return; engineWanted = true; engineOn(); }, engineStop() { if (ctx) engineOff(0.15); }, engineSpeed(k) { if (!eSrc) return; const r = 0.6 + 0.6 * clamp(k, 0, 1); if (Math.abs(r - eRate) < 0.01) return; eRate = r; eSrc.playbackRate.setTargetAtTime(r, ctx.currentTime, 0.25); }, crash() { if (!ensure()) return; engineOff(0.08); if (clips.crash) { crashPlay(); return; } this.thud(); this.bad(); }, whoosh() { noise(0.25, 0.15, 500); }, thud() { tone(110, 0.18, 'sine', 0.25, 0, -50); noise(0.06, 0.1, 200); }, lose() { [392, 330, 262].forEach((f, i) => tone(f, 0.3, 'sawtooth', 0.08, i * 0.16)); }, win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.25, 'triangle', 0.2, i * 0.11)); } };
})();
const FX = (() => {
  let cv, cx; let W = 0, H = 0, dpr = 1, parts = [], raf = 0;
  const fit = () => { if (!cv || !cv.parentElement) return; dpr = Math.min(2, devicePixelRatio || 1); W = cv.parentElement.clientWidth; H = cv.parentElement.clientHeight; cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px'; };
  addEventListener('resize', fit);
  const loop = () => { cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H); parts = parts.filter((p) => (p.life -= 1 / 60) > 0); for (const p of parts) { p.vy += p.g; p.x += p.vx; p.y += p.vy; p.r += p.spin; cx.save(); cx.globalAlpha = Math.min(1, p.life * 1.6); cx.translate(p.x, p.y); cx.rotate(p.r); cx.fillStyle = p.c; cx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); cx.restore(); } raf = parts.length ? requestAnimationFrame(loop) : 0; };
  return { attach(c) { cv = c; cx = c.getContext('2d'); parts = []; fit(); }, burst(x, y, color = '#ffc94a', n = 18, power = 6) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = rnd(power * 0.4, power); parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2, g: 0.22, r: rnd(0, 6), spin: rnd(-0.3, 0.3), s: rnd(5, 11), c: pick([color, '#fff', '#ffc94a']), life: 0.9 }); } if (!raf) raf = requestAnimationFrame(loop); } };
})();
let stage = null;
let score = 0, inst = null;
const svg = (body, fill) => '<svg viewBox="0 0 24 24" width="20" height="20" ' + (fill ? 'fill="currentColor"' : 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"') + '>' + body + '</svg>';
const ICON = {
  pause: svg('<rect x="6" y="5" width="4" height="14" rx="1.5"/><rect x="14" y="5" width="4" height="14" rx="1.5"/>', true),
  play: svg('<path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.4-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/>', true),
  on: svg('<path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" stroke="none"/><path d="M16 9a4 4 0 0 1 0 6"/><path d="M18.5 6.5a8 8 0 0 1 0 11"/>'),
  off: svg('<path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" stroke="none"/><path d="M16 9l5 6M21 9l-5 6"/>'),
  bag: svg('<path d="M5 8h14l-1 12H6L5 8z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/>'),
  magnet: svg('<g transform="rotate(-35 12 12)" stroke-linecap="butt"><path d="M6.5 4v8a5.5 5.5 0 0 0 11 0V4" stroke-width="4.5"/><path d="M6.5 4v3.2M17.5 4v3.2" stroke="#eef1f6" stroke-width="4.5"/></g>'),
  shield: svg('<path d="M12 3l7 3v5c0 5-3 8.5-7 10-4-1.5-7-5-7-10V6l7-3z"/>'),
};
const api = {
  get stage() { return stage; },
  get score() { return score; },
  setScore(v) { score = v; stage.querySelector('.mr-score').textContent = Math.round(v).toLocaleString('en-US'); },
  extra(html) { stage.querySelector('.mr-extra').innerHTML = html; },
  float(x, y, text, color) { const d = document.createElement('div'); d.className = 'mr-float'; d.textContent = text; d.style.left = x + 'px'; d.style.top = y + 'px'; if (color) d.style.color = color; stage.appendChild(d); setTimeout(() => d.remove(), 1000); },
  end({ title, stats = [] }) {
    const prev = store.get('best', 0), sc = Math.round(score), isBest = sc > prev && sc > 0, best = Math.max(prev, sc); store.set('best', best); (isBest ? SFX.win : SFX.lose)();
    const m = document.createElement('div'); m.className = 'mr-modal';
    m.innerHTML = '<div class="mr-sheet"><h2></h2><div class="mr-rec" hidden>رقم قياسي جديد</div><div class="mr-big"></div><div class="mr-lbl">نقاطك</div><div class="mr-stats"></div><button>إعادة</button></div>';
    m.querySelector('h2').textContent = title; m.querySelector('.mr-big').textContent = sc.toLocaleString('en-US'); m.querySelector('.mr-rec').hidden = !isBest;
    const cells = isBest ? stats : stats.concat([['أفضل نتيجة', best.toLocaleString('en-US')]]), box = m.querySelector('.mr-stats');
    cells.forEach(([k, v]) => { const c = document.createElement('div'); c.innerHTML = '<b></b><span></span>'; c.querySelector('b').textContent = v; c.querySelector('span').textContent = k; box.appendChild(c); });
    m.querySelector('button').onclick = () => { m.remove(); start(); };
    stage.appendChild(m);
  },
};
function start() { if (inst && inst.stop) inst.stop(); [...stage.children].forEach((c) => { if (c.tagName === 'CANVAS' && !c.classList.contains('mr-fx')) c.remove(); if (c.classList && (c.classList.contains('mr-float') || c.classList.contains('mr-modal') || c.dataset.g)) c.remove(); }); api.setScore(0); inst = game(api); }
function game(api) {
      const LANE = 2.2;
      const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t; };
      const root = api.stage; const W = () => root.clientWidth, H = () => root.clientHeight;
      const ren = new THREE.WebGLRenderer({ antialias: true }); ren.setPixelRatio(Math.min(2, devicePixelRatio)); ren.setSize(W(), H()); ren.shadowMap.enabled = true; ren.outputEncoding = THREE.sRGBEncoding;
      Object.assign(ren.domElement.style, { position: 'absolute', left: 0, top: 0, touchAction: 'none' }); root.appendChild(ren.domElement);
      const scene = new THREE.Scene(); const sky = '#ffb36b';
      // الجو: غروب في البداية، ويتحول لليل مع المسافة (من 400 إلى 1400 متر)
      const SKY = { dusk: ['#2b1a5a', '#d0567a', '#ffb36b'], night: ['#070512', '#1c1640', '#3a2d5e'] };
      const skyTex = canvasTex(4, 256, () => {}), skyCol = (k, p) => new THREE.Color(SKY.dusk[k]).lerp(new THREE.Color(SKY.night[k]), p);
      const paintSky = (p) => { const c = skyTex.image, g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, c.height); gr.addColorStop(0, '#' + skyCol(0, p).getHexString()); gr.addColorStop(0.55, '#' + skyCol(1, p).getHexString()); gr.addColorStop(1, '#' + skyCol(2, p).getHexString()); g.fillStyle = gr; g.fillRect(0, 0, c.width, c.height); skyTex.needsUpdate = true; };
      paintSky(0); scene.background = skyTex;
      scene.fog = new THREE.Fog(sky, 30, 90);
      const cam = new THREE.PerspectiveCamera(60, W() / H(), 0.1, 200);
      const hemi = new THREE.HemisphereLight('#ffe6c8', '#40305a', 0.8); scene.add(hemi);
      const sun = new THREE.DirectionalLight('#fff0d8', 1); sun.position.set(-6, 12, 6); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 14, bottom: -14, far: 60 }); scene.add(sun); scene.add(sun.target);

      // الشارع: أسفلت بخطوط متقطعة، وأرصفة
      const roadTex = canvasTex(256, 512, (g, w, h) => { g.fillStyle = '#3a3a48'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(255,255,255,${rnd(0, 0.05)})`; g.fillRect(rnd(0, w), rnd(0, h), 2, 2); } g.fillStyle = '#f5f0e0'; [w / 3, w * 2 / 3].forEach((x) => { for (let y = 0; y < h; y += 128) g.fillRect(x - 3, y, 6, 64); }); g.fillStyle = '#ffd14a'; g.fillRect(4, 0, 6, h); g.fillRect(w - 10, 0, 6, h); });
      roadTex.wrapT = THREE.RepeatWrapping; roadTex.repeat.set(1, 8);
      const road = new THREE.Mesh(new THREE.PlaneGeometry(LANE * 3 + 0.6, 200), new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.9 })); road.rotation.x = -Math.PI / 2; road.position.z = -80; road.receiveShadow = true; scene.add(road);
      const walkM = new THREE.MeshStandardMaterial({ color: '#c9b8a6', roughness: 1 });
      [-1, 1].forEach((s) => { const w = new THREE.Mesh(new THREE.BoxGeometry(8, 0.3, 200), walkM); w.position.set(s * (LANE * 1.5 + 4.3), 0.15, -80); w.receiveShadow = true; scene.add(w); });

      // مبانٍ بنوافذ مضيئة
      const winTex = () => canvasTex(64, 128, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); for (let y = 6; y < h; y += 14) for (let x = 6; x < w; x += 14) { g.fillStyle = Math.random() < 0.55 ? `hsl(${rnd(35, 50)},100%,${rnd(60, 75)}%)` : '#1a1a26'; g.fillRect(x, y, 8, 9); } });
      const wins = [winTex(), winTex(), winTex()];
      const blds = [];
      // الشعار مقصوص دائرة، بإطار أبيض
      const roundLogo = (g, cx, cy, r) => { g.fillStyle = '#fff'; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); const ir = r * 0.88; g.save(); g.beginPath(); g.arc(cx, cy, ir, 0, 7); g.clip();
        if (LOGO && LOGO.width) { const k = Math.max(2 * ir / LOGO.width, 2 * ir / LOGO.height); g.drawImage(LOGO, cx - LOGO.width * k / 2, cy - LOGO.height * k / 2, LOGO.width * k, LOGO.height * k); }
        else { g.fillStyle = '#5a2aa8'; g.fillRect(cx - ir, cy - ir, 2 * ir, 2 * ir); g.fillStyle = '#fff'; g.font = Math.round(ir * 0.55) + 'px Lalezar, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(BRAND, cx, cy + ir * 0.06); }
        g.restore(); };
      const purple = (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#6a2fd0'); gr.addColorStop(1, '#3e1785'); g.fillStyle = gr; g.fillRect(0, 0, w, h); };
      const fasciaTex = canvasTex(512, 96, (g, w, h) => { purple(g, w, h); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(0, h - 8, w, 8); [w * 0.2, w * 0.5, w * 0.8].forEach((x) => roundLogo(g, x, h / 2 - 2, 36)); });
      const bladeTex = canvasTex(256, 256, (g, w, h) => { purple(g, w, h); roundLogo(g, w / 2, h / 2, 104); });
      function shopSign(b, s, w, h) {
        const depth = b.geometry.parameters.depth, fascia = new THREE.Mesh(new THREE.PlaneGeometry(depth * 0.9, depth * 0.9 * 96 / 512), new THREE.MeshBasicMaterial({ map: fasciaTex }));
        fascia.rotation.y = -s * Math.PI / 2; fascia.position.set(-s * (w / 2 + 0.02), 2.6 - h / 2, 0); b.add(fascia);
        const blade = new THREE.Group(); const bar = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.07, 0.07), new THREE.MeshBasicMaterial({ color: '#2a2438' })); bar.position.set(s * 0.15, 0.78, 0);
        const plate = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.2), new THREE.MeshBasicMaterial({ map: bladeTex, side: THREE.DoubleSide }));
        blade.add(bar, plate); blade.position.set(-s * (w / 2 + 0.8), Math.min(h - 1, 6.2) - h / 2, depth * 0.3); b.add(blade); }
      const bcols = ['#5b3f8c', '#3f5a8c', '#8c5b3f', '#6b2f5a', '#2f6b6b', '#7a4fa8'];
      for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1, h = rnd(5, 16), w = rnd(3, 5);
        const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, rnd(4, 7)), [0, 0, 0, 0, 0, 0].map((_, k) => new THREE.MeshStandardMaterial({ color: pick(bcols), roughness: 0.8, emissive: k < 2 || k > 3 ? '#ffffff' : '#000', emissiveMap: k < 2 || k > 3 ? pick(wins) : null, emissiveIntensity: 0.55 })));
        b.position.set(s * rnd(11, 13.5), h / 2, -i * 7.5); b.castShadow = true; scene.add(b); blds.push(b);
        // فرع كبابجي: لافتة محل بنفسجية على الواجهة، ولافتة بارزة فوقها
        if (i % 3 === 0 && h >= 8) shopSign(b, s, w, h); }

      // لوحات إعلانية: البنرات المفعّلة في الرئيسية بمقاسها الحقيقي، وإن لم توجد فصور الأصناف.
      // مواد بلا إضاءة فتبقى واضحة ليلاً وخفيفة
      const imgTex = (im) => { const t = new THREE.Texture(im); t.needsUpdate = true; t.encoding = THREE.sRGBEncoding; return t; };
      const foodBoard = (k) => canvasTex(512, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#ffb020'); gr.addColorStop(1, '#ff7a3d'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
        const im = IMG[DISTINCT[k % DISTINCT.length].id]; if (im && im.width) { const r = Math.min(440 / im.width, 220 / im.height); g.drawImage(im, (w - im.width * r) / 2, (h - im.height * r) / 2, im.width * r, im.height * r); } });
      const boards = BANNERS.length ? BANNERS.map((im) => ({ map: imgTex(im), a: im.width / im.height })) : [0, 1, 2].map((k) => ({ map: foodBoard(k), a: 2 }));
      const poleM = new THREE.MeshStandardMaterial({ color: '#2a2438', roughness: 0.7 });
      const props = [];
      for (let i = 0; i < 6; i++) { const sd = i % 2 ? 1 : -1, g = new THREE.Group(), bd = boards[i % boards.length];
        let bw = 4, bh = bw / bd.a; if (bh > 2.4) { bh = 2.4; bw = bh * bd.a; } if (bh < 1.3) bh = 1.3;
        const y0 = 2.1 + bh / 2;
        [-1, 1].forEach((k) => { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, y0, 8), poleM); leg.position.set(k * bw * 0.32, y0 / 2, -0.08); g.add(leg); });
        const frame = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.16, bh + 0.16, 0.1), poleM); frame.position.set(0, y0, -0.07);
        const face = new THREE.Mesh(new THREE.PlaneGeometry(bw, bh), new THREE.MeshBasicMaterial({ map: bd.map })); face.position.y = y0;
        g.add(frame, face); g.position.set(sd * 6, 0, -20 - i * 32); g.rotation.y = -sd * 0.25; scene.add(g); props.push({ o: g, span: 6 * 32 }); }
      // لافتات دائرية بالشعار على أعمدة، بين اللوحات
      const discTex = canvasTex(256, 256, (g) => roundLogo(g, 128, 128, 124));
      const discM = new THREE.MeshBasicMaterial({ map: discTex, transparent: true });
      for (let i = 0; i < 6; i++) { const sd = i % 2 ? -1 : 1, g = new THREE.Group();
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.3, 8), poleM); pole.position.y = 1.15;
        const back = new THREE.Mesh(new THREE.CircleGeometry(0.74, 32), poleM); back.position.set(0, 2.55, -0.03); back.rotation.y = Math.PI;
        const disc = new THREE.Mesh(new THREE.CircleGeometry(0.72, 32), discM); disc.position.y = 2.55;
        g.add(pole, back, disc); g.position.set(sd * 5, 0, -36 - i * 32); g.rotation.y = -sd * 0.3; scene.add(g); props.push({ o: g, span: 6 * 32 }); }
      // أعمدة إنارة: ضوؤها توهّج مرسوم يظهر تدريجياً مع الليل، لا مصابيح حقيقية
      const lampGlowM = new THREE.SpriteMaterial({ map: canvasTex(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 1, 32, 32, 32); r.addColorStop(0, 'rgba(255,236,180,1)'); r.addColorStop(0.35, 'rgba(255,214,140,.55)'); r.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 });
      const lampHeadM = new THREE.MeshBasicMaterial({ color: '#3a3448' });
      for (let i = 0; i < 10; i++) { const sd = i % 2 ? 1 : -1, g = new THREE.Group();
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 4.2, 8), poleM); pole.position.y = 2.1;
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.08, 0.08), poleM); arm.position.set(-sd * 0.42, 4.15, 0);
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.12, 0.25), lampHeadM); head.position.set(-sd * 0.8, 4.1, 0);
        const glow = new THREE.Sprite(lampGlowM); glow.scale.set(2.6, 2.6, 1); glow.position.set(-sd * 0.8, 3.95, 0);
        g.add(pole, arm, head, glow); g.position.set(sd * 3.8, 0, -8 - i * 20); scene.add(g); props.push({ o: g, span: 10 * 20 }); }

      // الدراجة والمندوب
      const bike = new THREE.Group(); const M = (c, r = 0.5, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.5, 1.6), M('#7a3cff', 0.35, 0.2)); body.position.y = 0.65; bike.add(body);
      const face = () => LOGO ? new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, (g) => { g.fillStyle = '#ffb020'; g.fillRect(0, 0, 256, 256); const r = Math.min(232 / LOGO.width, 232 / LOGO.height); const w = LOGO.width * r, h = LOGO.height * r; g.save(); g.beginPath(); g.roundRect ? g.roundRect((256 - w) / 2, (256 - h) / 2, w, h, 28) : g.rect((256 - w) / 2, (256 - h) / 2, w, h); g.clip(); g.drawImage(LOGO, (256 - w) / 2, (256 - h) / 2, w, h); g.restore(); }), roughness: 0.5 })
        : new THREE.MeshStandardMaterial({ map: canvasTex(128, 128, (g) => { g.fillStyle = '#ffb020'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#4b1c8c'; g.textAlign = 'center'; g.textBaseline = 'middle'; let fs = 44; do { g.font = 'bold ' + fs + 'px Lalezar, sans-serif'; fs -= 2; } while (g.measureText(BRAND).width > 116 && fs > 14); g.fillText(BRAND, 64, 66); }) });
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.85, 0.85), [face(), face(), M('#ffc94a'), M('#ffb020'), face(), M('#ffb020')]);
      box.position.set(0, 1.35, 0.45); bike.add(box);
      // المندوب: أصل المجموعة عند المقعد. مفاصل الكتف والكوع والورك والركبة مجموعات تدور
      const suitM = M('#4b1c8c'), pantsM = M('#2c1650'), darkM = M('#1d1d26', 0.6);
      const limb = (r1, r2, len, mat) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, len, 10), mat); m.position.y = -len / 2; return m; };
      const rider = new THREE.Group(); rider.position.set(0, 0.9, -0.25);
      const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.24, 0.36), pantsM); pelvis.position.y = 0.1;
      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.62, 12), suitM); torso.position.set(0, 0.5, -0.06); torso.rotation.x = -0.25;
      const helmet = new THREE.Group(); helmet.position.set(0, 1.0, -0.16);
      const shell = new THREE.Mesh(new THREE.SphereGeometry(0.25, 16, 12), M('#ffffff', 0.2)); const visor = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.12, 0.1), M('#22223a', 0.1, 0.4)); visor.position.set(0, 0.02, -0.21); helmet.add(shell, visor);
      const joints = { arms: [], elbows: [], legs: [], knees: [] };
      [-1, 1].forEach((sd) => {
        const arm = new THREE.Group(); arm.position.set(sd * 0.29, 0.74, -0.12); arm.rotation.set(-1.05, 0, sd * 0.12); arm.add(limb(0.075, 0.065, 0.36, suitM));
        const el = new THREE.Group(); el.position.y = -0.36; el.rotation.x = -0.55; el.add(limb(0.065, 0.055, 0.34, suitM)); const glove = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), darkM); glove.position.y = -0.36; el.add(glove); arm.add(el);
        const leg = new THREE.Group(); leg.position.set(sd * 0.15, 0.04, 0); leg.rotation.set(-1.35, 0, sd * 0.18); leg.add(limb(0.1, 0.085, 0.44, pantsM));
        const kn = new THREE.Group(); kn.position.y = -0.44; kn.rotation.x = 1.55; kn.add(limb(0.08, 0.07, 0.4, pantsM)); const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.24), darkM); shoe.position.set(0, -0.42, -0.06); kn.add(shoe); leg.add(kn);
        rider.add(arm, leg); joints.arms.push(arm); joints.elbows.push(el); joints.legs.push(leg); joints.knees.push(kn);
      });
      rider.add(pelvis, torso, helmet); bike.add(rider);
      // المقود قدام المندوب لتمسكه يداه
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.8, 8), darkM); bar.rotation.z = Math.PI / 2; bar.position.set(0, 1.25, -0.82); const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.5, 8), darkM); stem.position.set(0, 1.0, -0.78); bike.add(bar, stem);
      const wheelG = new THREE.CylinderGeometry(0.33, 0.33, 0.22, 20); const wheels = [];
      [-0.6, 0.6].forEach((z) => { const w = new THREE.Mesh(wheelG, M('#15151c', 0.6)); w.rotation.z = Math.PI / 2; w.position.set(0, 0.33, z); bike.add(w); wheels.push(w); });
      const lamp = new THREE.PointLight('#fff2c0', 0.8, 8); lamp.position.set(0, 1, -1.5); bike.add(lamp);
      const poolM = new THREE.MeshBasicMaterial({ map: canvasTex(128, 256, (g, w, h) => { g.translate(w / 2, h * 0.92); g.scale(1, 2.6); const r = g.createRadialGradient(0, 0, 2, 0, 0, w / 2); r.addColorStop(0, 'rgba(255,240,200,.9)'); r.addColorStop(0.45, 'rgba(255,230,180,.35)'); r.addColorStop(1, 'rgba(255,225,170,0)'); g.fillStyle = r; g.beginPath(); g.arc(0, 0, w / 2, 0, 7); g.fill(); }), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
      const pool = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 7), poolM); pool.rotation.x = -Math.PI / 2; pool.position.set(0, 0.03, -4.4); scene.add(pool);
      const headGlowM = new THREE.SpriteMaterial({ map: canvasTex(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 1, 32, 32, 32); r.addColorStop(0, 'rgba(255,250,230,1)'); r.addColorStop(0.3, 'rgba(255,236,190,.6)'); r.addColorStop(1, 'rgba(255,230,180,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
      const headGlow = new THREE.Sprite(headGlowM); headGlow.scale.set(0.9, 0.9, 1); headGlow.position.set(0, 0.85, -0.85); bike.add(headGlow);
      // خوذة الحماية: فقاعة شفافة حول الدباب ما دامت فعّالة
      const bubble = new THREE.Mesh(new THREE.SphereGeometry(1.45, 20, 14), new THREE.MeshBasicMaterial({ color: '#5cc8ff', transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending })); bubble.position.y = 1.1; bubble.visible = false; bike.add(bubble);
      bike.traverse((o) => { if (o.isMesh && o !== bubble) o.castShadow = true; }); scene.add(bike);

      // العوائق والطلبات
      const whiteM = M('#ffffff', 0.4), carCols = ['#e64a4a', '#3d8bff', '#2ec27e', '#f6c343', '#e8e8f0'];
      function barrier() { const g = new THREE.Group(); const t = canvasTex(128, 32, (x) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#fff' : '#e8312a'; x.beginPath(); x.moveTo(i * 20 - 10, 32); x.lineTo(i * 20 + 6, 0); x.lineTo(i * 20 + 26, 0); x.lineTo(i * 20 + 10, 32); x.fill(); } }); const p = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.4, 0.15), new THREE.MeshStandardMaterial({ map: t })); p.position.y = 0.75; g.add(p); [-0.8, 0.8].forEach((x) => { const l = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.8, 0.1), whiteM); l.position.set(x, 0.4, 0); g.add(l); }); g.userData = { h: 0.95, jump: true }; return g; }
      function car() { const g = new THREE.Group(); const m = M(pick(carCols), 0.3, 0.3); const b = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.7, 3.4), m); b.position.y = 0.6; const top = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.6, 1.8), [m, m, m, m, M('#7fb6ff', 0.05, 0.6), M('#7fb6ff', 0.05, 0.6)]); top.position.set(0, 1.2, 0.2); g.add(b, top); [[-0.85, -1.1], [0.85, -1.1], [-0.85, 1.1], [0.85, 1.1]].forEach(([x, z]) => { const w = new THREE.Mesh(wheelG, M('#111')); w.rotation.z = Math.PI / 2; w.position.set(x, 0.33, z); g.add(w); }); const tl = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.15, 0.05), new THREE.MeshBasicMaterial({ color: '#ff3030' })); tl.position.set(0, 0.75, 1.72); g.add(tl); g.userData = { h: 2, len: 3.4, jump: false }; g.traverse((o) => o.isMesh && (o.castShadow = true)); return g; }
      const foodTex = {}; DISTINCT.forEach((f) => { const t = new THREE.Texture(IMG[f.id]); t.needsUpdate = true; t.encoding = THREE.sRGBEncoding; foodTex[f.id] = t; });
      const glowTex = canvasTex(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 2, 32, 32, 32); r.addColorStop(0, 'rgba(255,220,120,.9)'); r.addColorStop(1, 'rgba(255,200,80,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
      function food() { const f = pick(DISTINCT); const g = new THREE.Group(); const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, depthWrite: false, transparent: true })); glow.scale.set(2.2, 2.2, 1); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: foodTex[f.id], transparent: true })); s.scale.set(1.5, 1.5, 1); g.add(glow, s); g.position.y = 1.1; g.userData = { food: f }; return g; }

      const magnetTex = () => canvasTex(128, 128, (g) => { g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.arc(64, 64, 58, 0, 7); g.fill(); g.strokeStyle = '#e8312a'; g.lineWidth = 5; g.stroke();
        g.translate(64, 64); g.rotate(-0.6); g.lineCap = 'butt';
        const U = (lw, col) => { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.moveTo(-22, -26); g.lineTo(-22, 4); g.arc(0, 4, 22, Math.PI, 0, true); g.lineTo(22, -26); g.stroke(); };
        U(30, '#7a0f0a'); U(22, '#e8312a'); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 5; g.beginPath(); g.arc(0, 4, 22, Math.PI * 0.95, Math.PI * 0.55, true); g.stroke();
        [-22, 22].forEach((x) => { g.fillStyle = '#7a0f0a'; g.fillRect(x - 15, -40, 30, 16); g.fillStyle = '#e3e7ee'; g.fillRect(x - 11, -38, 22, 13); g.fillStyle = '#fff'; g.fillRect(x - 11, -38, 6, 13); }); });
      const powTex = (kind) => kind === 'magnet' ? magnetTex() : canvasTex(128, 128, (g) => { g.fillStyle = '#3d8bff'; g.beginPath(); g.arc(64, 64, 58, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 6; g.stroke(); g.fillStyle = '#fff'; g.strokeStyle = '#fff'; g.lineCap = 'round';
        if (kind === 'magnet') { g.lineWidth = 18; g.beginPath(); g.arc(64, 58, 24, Math.PI, 0, true); g.stroke(); g.beginPath(); g.moveTo(40, 58); g.lineTo(40, 88); g.moveTo(88, 58); g.lineTo(88, 88); g.stroke(); g.fillStyle = '#ffd84a'; g.fillRect(31, 82, 18, 14); g.fillRect(79, 82, 18, 14); }
        else { g.beginPath(); g.arc(64, 70, 34, Math.PI, 0); g.lineTo(98, 78); g.lineTo(30, 78); g.closePath(); g.fill(); g.fillStyle = '#3d8bff'; g.fillRect(52, 60, 34, 10); } });
      const POW = { magnet: powTex('magnet'), shield: powTex('shield') };
      function power(kind) { const g = new THREE.Group(); const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, depthWrite: false, transparent: true })); glow.scale.set(2.4, 2.4, 1); const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: POW[kind], transparent: true })); sp.scale.set(1.3, 1.3, 1); g.add(glow, sp); g.position.y = 1.2; g.userData = { pow: kind }; return g; }
      let magnetUntil = 0, shield = false, safeUntil = 0, nextPowAt = 250, powShown = '';
      const powEl = root.querySelector('.mr-pow');
      const paintPow = () => { const left = Math.ceil(magnetUntil - t), txt = (left > 0 ? '<i style="color:#ff8a7a">' + ICON.magnet + '</i>' + left : '') + (shield ? '<i style="color:#8fd8ff">' + ICON.shield + '</i>' : ''); if (txt === powShown) return; powShown = txt; powEl.innerHTML = txt; powEl.hidden = !txt; };
      let lean = 0, objs = [], lane = 1, x = 0, jumpV = 0, by = 0, speed, dist, nextSpawn, over, raf, combo, foods, roll = 0;
      function reset() { objs.forEach((o) => scene.remove(o)); objs = []; lane = 1; x = 0; by = 0; jumpV = 0; speed = 16; dist = 0; nextSpawn = 30; over = false; pool.visible = true; combo = 0; foods = 0; bike.rotation.set(0, 0, 0); api.setScore(0); api.extra('<i>' + ICON.bag + '</i>0'); magnetUntil = 0; shield = false; safeUntil = 0; nextPowAt = 250; bubble.visible = false; }
      function spawnRow(z) {
        const free = [0, 1, 2]; shuffle(free); const nObs = dist < 200 ? 1 : pick([1, 1, 2, 2]);
        for (let i = 0; i < nObs; i++) { const l = free.pop(); const kind = Math.random(); const o = kind < 0.5 ? barrier() : car(); o.position.set((l - 1) * LANE, 0, z); o.userData.lane = l; if (o.userData.len) o.position.z -= o.userData.len / 2; scene.add(o); objs.push(o); }
        const l = free.pop(); let k0 = 0;
        // أداة مساعدة كل 350 إلى 600 متر، أول خط الأكل
        if (dist >= nextPowAt) { nextPowAt = dist + rnd(350, 600); const kind = shield ? 'magnet' : (t < magnetUntil ? 'shield' : pick(['magnet', 'shield'])); const pw = power(kind); pw.position.set((l - 1) * LANE, 1.2, z); pw.userData.lane = l; scene.add(pw); objs.push(pw); k0 = 1; }
        const n = ri(3, 6); for (let k = k0; k < n; k++) { const f = food(); f.position.set((l - 1) * LANE, 1.1, z - k * 2.2); f.userData.lane = l; scene.add(f); objs.push(f); }
      }
      const clock = new THREE.Clock(); let t = 0, K = null, paused = false;
      // حارس السلاسة: إن نزل الرسم عن 45 إطاراً في الثانية لثانيتين، يخفف خطوة: بلا ظلال، ثم دقة 1، ثم 0.75.
      // الجهاز يبدأ من خطوة أقل مما وصل إليه آخر مرة، فيعيد التجربة دون أن يبقى في الأسوأ للأبد
      const Q = { lv: Math.max(0, store.get('q', 0) - 1), frames: 0, since: 0, last: 0 };
      const applyQ = () => { const sh = Q.lv < 1; ren.shadowMap.enabled = sh; sun.castShadow = sh; scene.traverse((o) => { if (o.material) [].concat(o.material).forEach((m) => (m.needsUpdate = true)); }); ren.setPixelRatio(Q.lv >= 3 ? 0.75 : Q.lv >= 2 ? 1 : Math.min(2, devicePixelRatio)); ren.setSize(W(), H()); };
      const watchQ = (now) => { if (paused || over || t < 3 || Q.lv >= 3) { Q.frames = 0; Q.since = now; return; } Q.frames++; const el = now - Q.since; if (el < 2000) return;
        if (Q.frames / (el / 1000) < 45) { Q.lv++; store.set('q', Q.lv); applyQ(); } Q.frames = 0; Q.since = now; };
      if (Q.lv) applyQ();
      const pauseM = document.createElement('div'); pauseM.className = 'mr-modal'; pauseM.dataset.g = 1; pauseM.hidden = true; pauseM.innerHTML = '<div class="mr-sheet"><h2>استراحة</h2><button>كمّل</button></div>'; root.appendChild(pauseM);
      const pauseBtn = root.querySelector('.mr-pause');
      function setPaused(b) { if (b && (over || paused)) return; if (!b && !paused) return; paused = b; pauseM.hidden = !b; pauseBtn.innerHTML = b ? ICON.play : ICON.pause; pauseBtn.setAttribute('aria-label', b ? 'كمّل' : 'إيقاف مؤقت'); SFX.hold(b);
        if (b) cancelAnimationFrame(raf); else { clock.getDelta(); raf = requestAnimationFrame(loop); } }
      pauseM.querySelector('button').onclick = () => setPaused(false); pauseBtn.onclick = () => setPaused(!paused); pauseBtn.hidden = false;
      // يتوقف وحده إذا خرج العميل من التطبيق أو جاءه اتصال
      const onHide = () => { if (document.hidden) setPaused(true); }; document.addEventListener('visibilitychange', onHide);
      let nightP = -1;
      const night = (p) => { if (Math.abs(p - nightP) < 0.02) return; nightP = p; paintSky(p); scene.fog.color.copy(skyCol(2, p)); hemi.intensity = 0.8 - 0.4 * p; sun.intensity = 1 - 0.7 * p; sun.color.set('#fff0d8').lerp(new THREE.Color('#9fb0ff'), p);
        blds.forEach((b) => [].concat(b.material).forEach((m) => (m.emissiveIntensity = 0.55 + 0.5 * p))); lampGlowM.opacity = p; lampHeadM.color.set('#3a3448').lerp(new THREE.Color('#fff1c4'), p); poolM.opacity = 0.6 * p; headGlowM.opacity = p; lamp.intensity = 0.8 + 1.2 * p; };
      function loop() {
        const dt = Math.min(0.033, clock.getDelta()); t += dt; watchQ(performance.now());
        if (!over) {
          night(clamp((dist - 400) / 1000, 0, 1)); paintPow();
          const go0 = Math.min(1, t / 1.6), launch = go0 * go0 * (3 - 2 * go0); speed = Math.min(42, 16 + dist / 60) * launch; SFX.engineSpeed(speed / 42); const dz = speed * dt; dist += dz; api.setScore(Math.floor(dist) + foods * 25);
          roadTex.offset.y += dz / 25; objs.forEach((o) => (o.position.z += dz)); blds.forEach((b) => { b.position.z += dz; if (b.position.z > 12) { b.position.z -= 26 * 7.5; } }); props.forEach((p) => { p.o.position.z += dz; if (p.o.position.z > 12) p.o.position.z -= p.span; });
          nextSpawn -= dz; if (nextSpawn <= 0) { spawnRow(-70); nextSpawn = rnd(13, 20) - Math.min(5, dist / 400); }
          // الانتقال بين المسارات والقفز
          const tx = (lane - 1) * LANE; const px = x; x += (tx - x) * Math.min(1, dt * 9); bike.position.x = x; pool.position.x = x; const lat = (x - px) / Math.max(dt, 0.001);
          lean += (clamp(-lat * 0.075, -0.6, 0.6) - lean) * Math.min(1, dt * 10); bike.rotation.z = lean; bike.rotation.y = -lean * 0.35; rider.rotation.z = lean * 0.6;
          if (by > 0 || jumpV > 0) { jumpV -= dt * 32; by = Math.max(0, by + jumpV * dt); if (by === 0) { jumpV = 0; SFX.thud(); } } bike.position.y = by; bike.rotation.x = by > 0 ? -0.12 : Math.sin(t * 30) * 0.008;
          wheels.forEach((w) => (w.rotation.x -= dz * 2.5)); bike.visible = t >= safeUntil || Math.floor(t * 14) % 2 === 0; if (shield) bubble.material.opacity = 0.18 + Math.sin(t * 6) * 0.06;
          // الاصطدام والالتقاط
          objs = objs.filter((o) => {
            if (o.position.z > 8) { scene.remove(o); return false; }
            const near = o.userData.lane === lane && Math.abs(x - (lane - 1) * LANE) < 1.1;
            if (o.userData.pow) { o.position.y = 1.2 + Math.sin(t * 4) * 0.15; o.children[1].material.rotation = Math.sin(t * 2.5) * 0.2;
              if (near && Math.abs(o.position.z) < 1.2) { const kind = o.userData.pow; SFX.power(); buzz([10, 30, 10]); if (kind === 'magnet') magnetUntil = t + 8; else { shield = true; bubble.visible = true; }
                api.float(W() / 2, H() * 0.32, kind === 'magnet' ? 'مغناطيس!' : 'خوذة حماية!', kind === 'magnet' ? '#ff8a7a' : '#8fd8ff'); scene.remove(o); return false; }
              return true; }
            if (o.userData.food) { o.children[1].material.rotation = Math.sin(t * 3 + o.position.z) * 0.15;
              // المغناطيس يسحب الأكل القريب من كل المسارات
              const pull = t < magnetUntil && o.position.z > -16 && o.position.z < 3;
              if (pull) { const k = Math.min(1, dt * 7); o.position.x += (x - o.position.x) * k; o.position.y += (by + 1.1 - o.position.y) * k; o.position.z += (0 - o.position.z) * Math.min(1, dt * 5); }
              else o.position.y = 1.1 + Math.sin(t * 4 + o.position.z) * 0.15;
              const got = pull ? Math.hypot(o.position.x - x, o.position.z) < 1.3 : near && Math.abs(o.position.z) < 1.1 && by < 1.8;
              if (got) { foods++; combo++; SFX.coin(); buzz(6); const p = o.position.clone().project(cam); const sx = (p.x + 1) / 2 * W(), sy = (1 - p.y) / 2 * H(); FX.burst(sx, sy, o.userData.food.c, 10, 5); if (combo % 5 === 0) api.float(W() / 2, H() * 0.3, 'سلسلة ' + combo + '!', '#ffc94a'); api.extra('<i>' + ICON.bag + '</i>' + foods); scene.remove(o); return false; }
              return true; }
            const half = (o.userData.len || 0.9) / 2;
            if (near && Math.abs(o.position.z) < half + 0.6 && !(o.userData.jump && by > o.userData.h - 0.2)) {
              if (t < safeUntil) return true;
              // الخوذة تتكسر وتحميه من هذه الضربة، والعائق يتطاير
              if (shield) { shield = false; bubble.visible = false; safeUntil = t + 1.2; SFX.shield(); buzz([30, 20, 30]); const p = o.position.clone().setY(1).project(cam); FX.burst((p.x + 1) / 2 * W(), (1 - p.y) / 2 * H(), '#8fd8ff', 22, 8); api.float(W() / 2, H() * 0.32, 'نجوت!', '#8fd8ff'); scene.remove(o); return false; }
              crash();
            }
            return true;
          });
        } else if (K) {
          // الاصطدام: تصوير بطيء أول 0.45 ثانية ثم يرجع للطبيعي
          K.t += dt; const d = dt * (K.t < 0.45 ? 0.3 : Math.min(1, 0.3 + (K.t - 0.45) * 2));
          // الطريق يتوقف خلال ربع ثانية تقريباً
          K.roll *= Math.exp(-d * 18); const dz = K.roll * d; roadTex.offset.y += dz / 25; objs.forEach((o) => (o.position.z += dz)); blds.forEach((b) => (b.position.z += dz)); props.forEach((p) => (p.o.position.z += dz));
          // الدباب: يرتفع من الضربة وينقلب على جنبه ويرتد ثم ينزلق وهو يلف
          const v = K.bv, bp = bike.position; v.y -= 24 * d; bp.addScaledVector(v, d);
          if (bp.y <= 0) { bp.y = 0; if (v.y < -1.5 && K.bounces < 2) { v.y = -v.y * 0.32; K.bounces++; } else v.y = 0; const fr = Math.exp(-d * 2.6); v.x *= fr; v.z *= fr; K.wy *= Math.exp(-d * 2.2); }
          K.wz += ((-K.side * 1.45 - bike.rotation.z) * 90 - K.wz * 9) * d; bike.rotation.z += K.wz * d; bike.rotation.y += K.wy * d; bike.rotation.x = 0;
          K.spin *= Math.exp(-d * 1.5); wheels.forEach((w) => (w.rotation.x -= K.spin * d));
          // المندوب يطير للأمام بقوس ثم يتدحرج وينبطح
          const fl = K.flyer, fv = K.fv; fv.y -= 24 * d; fl.position.addScaledVector(fv, d);
          const ease = (o, k, v) => { o.x += (v[0] - o.x) * k; o.y += (v[1] - o.y) * k; o.z += (v[2] - o.z) * k; };
          if (fl.position.y <= 0.2) {
            fl.position.y = 0.2; fv.y = fv.y < -2 ? -fv.y * 0.3 : 0; const fr = Math.exp(-d * 3); fv.x *= fr; fv.z *= fr; K.ground = true;
            // ينبطح على ظهره ورأسه للأمام: أقرب زاوية لـ -90 درجة من حيث وصل بالدوران
            const flat = -Math.PI / 2 + Math.round((fl.rotation.x + Math.PI / 2) / (Math.PI * 2)) * Math.PI * 2, k = Math.min(1, d * 7);
            fl.rotation.x += (flat - fl.rotation.x) * k; fl.rotation.z *= 1 - k;
            joints.arms.forEach((a, i) => ease(a.rotation, k, [-0.3, 0, (i ? 1 : -1) * 1.25])); joints.elbows.forEach((e) => ease(e.rotation, k, [-0.2, 0, 0]));
            joints.legs.forEach((l, i) => ease(l.rotation, k, [-0.1, 0, (i ? 1 : -1) * 0.3])); joints.knees.forEach((n) => ease(n.rotation, k, [0.25, 0, 0]));
          } else {
            // في الهواء: يتشقلب، ويداه فوق ورجلاه تتحركان
            fl.rotation.x += K.fw * d; const w = Math.sin(K.t * 14);
            joints.arms.forEach((a, i) => ease(a.rotation, Math.min(1, d * 10), [-2.7 + w * 0.4 * (i ? 1 : -1), 0, (i ? 1 : -1) * 0.5]));
            joints.legs.forEach((l, i) => ease(l.rotation, Math.min(1, d * 10), [-0.6 + w * 0.6 * (i ? -1 : 1), 0, (i ? 1 : -1) * 0.35])); joints.knees.forEach((n) => ease(n.rotation, Math.min(1, d * 10), [0.7, 0, 0]));
          }
          // الأكل المتطاير من الصندوق يرتد على الإسفلت ويستقر
          K.bits.forEach((b) => { if (b.rest) return; b.v.y -= 20 * d; b.o.position.addScaledVector(b.v, d);
            if (b.o.position.y <= 0.35) { b.o.position.y = 0.35; b.v.y = b.v.y < -2 ? -b.v.y * 0.35 : 0; b.v.x *= 0.7; b.v.z *= 0.7; if (!b.v.y && b.v.lengthSq() < 0.05) b.rest = true; } });
          K.shake *= Math.exp(-dt * 6);
        }
        // الكاميرا تتبع الدباب، وعند الاصطدام تقترب قليلاً وتهتز
        const fx = K ? bike.position.x : x, sh = K ? K.shake : 0, zoom = K ? 1.3 * Math.min(1, K.t / 0.6) : 0;
        cam.position.set(fx * 0.6 + rnd(-1, 1) * sh, 4.6 + by * 0.3 + rnd(-1, 1) * sh * 0.6 - zoom * 0.5, 7.2 - zoom); cam.lookAt(fx * 0.8, 1.2, -6); sun.position.set(x - 6, 12, 6); sun.target.position.set(x, 0, -4);
        ren.render(scene, cam); raf = requestAnimationFrame(loop);
      }
      function crash() { if (over) return; over = true; pool.visible = false; bike.visible = true; bubble.visible = false; pauseBtn.hidden = true; magnetUntil = 0; paintPow(); SFX.crash(); buzz([60, 30, 120]);
        // ينقلب الدباب بعيداً عن حافة الطريق، وفي الوسط لأي جهة
        const side = lane === 0 ? 1 : lane === 2 ? -1 : (Math.random() < 0.5 ? -1 : 1);
        const flyer = rider; bike.remove(rider); rider.rotation.set(0, 0, 0); rider.position.set(x, bike.position.y + 0.9, -0.25); scene.add(rider);
        const bits = []; for (let i = 0; i < 5; i++) { const g = food(); g.remove(g.children[0]); g.scale.setScalar(0.4); g.position.set(x, bike.position.y + 1.6, 0.45); scene.add(g); bits.push({ o: g, v: new THREE.Vector3(rnd(-3, 3), rnd(4, 7), rnd(-6, -1.5)), rest: false }); }
        K = { t: 0, roll: speed, side, bounces: 0, shake: 0.55, spin: speed * 2.5, bv: new THREE.Vector3(side * 2.2, 3.4, 1.2), wz: side * -9, wy: side * rnd(2, 4), flyer, fv: new THREE.Vector3(side * 0.8, 7.5, -7.5), fw: -7, bits };
        // شرار ودخان من مقدمة الدباب
        const p = new THREE.Vector3(x, bike.position.y + 0.7, -0.9).project(cam), sx = (p.x + 1) / 2 * W(), sy = (1 - p.y) / 2 * H();
        FX.burst(sx, sy, '#ffb020', 26, 9); FX.burst(sx, sy, '#fff4d0', 14, 7); setTimeout(() => FX.burst(sx, sy + 20, '#bfb6cc', 12, 3), 120);
        setTimeout(() => api.end({ title: 'اصطدام!', stats: [['المسافة', Math.floor(dist).toLocaleString('en-US') + ' م'], ['الأصناف', foods]] }), 2000); }
      const go = (d) => { if (over || paused) return; const n = clamp(lane + d, 0, 2); if (n !== lane) { lane = n; SFX.screech(); buzz(12); } };
      const jump = () => { if (over || paused || by > 0) return; jumpV = 11; SFX.pick(); };
      let sx0 = null, sy0 = null, moved = false;
      const STEP = () => Math.max(28, W() * 0.09);
      const onDown = (e) => { if (e.target.closest?.('.mr-modal, .mr-btn')) return; sx0 = e.clientX; sy0 = e.clientY; moved = false; try { root.setPointerCapture(e.pointerId); } catch {} };
      const onMove = (e) => { if (sx0 == null || over) return; const dx = e.clientX - sx0, dy = e.clientY - sy0;
        if (Math.abs(dx) >= STEP() && Math.abs(dx) > Math.abs(dy) * 0.8) { go(dx > 0 ? 1 : -1); sx0 = e.clientX; sy0 = e.clientY; moved = true; }
        else if (dy <= -STEP() && Math.abs(dy) > Math.abs(dx)) { jump(); sx0 = e.clientX; sy0 = e.clientY; moved = true; } };
      const onUp = (e) => { if (sx0 == null) return; const dx = e.clientX - sx0, dy = e.clientY - sy0; sx0 = null; if (moved || Math.max(Math.abs(dx), Math.abs(dy)) >= 12) return; const r = root.getBoundingClientRect(); go(e.clientX - r.left < r.width / 2 ? -1 : 1); };
      const onKey = (e) => { if (e.key === 'ArrowLeft') go(-1); if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowUp' || e.code === 'Space') { e.preventDefault(); jump(); } };
      root.addEventListener('pointerdown', onDown); root.addEventListener('pointermove', onMove); root.addEventListener('pointerup', onUp); root.addEventListener('pointercancel', onUp); addEventListener('keydown', onKey);
      const onR = () => { ren.setSize(W(), H()); cam.aspect = W() / H(); cam.updateProjectionMatrix(); }; addEventListener('resize', onR);
      const hint = document.createElement('div'); hint.style.cssText = 'position:absolute;inset:auto 0 calc(26px + env(safe-area-inset-bottom,0px));text-align:center;font:400 20px Lalezar,sans-serif;color:#fff;pointer-events:none;text-shadow:0 2px 8px rgba(0,0,0,.5);transition:opacity .6s'; hint.textContent = 'اسحب يميناً ويساراً، وللأعلى للقفز'; hint.dataset.g = 1; root.appendChild(hint); setTimeout(() => (hint.style.opacity = 0), 3500);
      reset(); loop(); SFX.engineStart();
      return { stop() { SFX.engineStop(); SFX.hold(false); document.removeEventListener('visibilitychange', onHide); pauseBtn.hidden = true; pauseBtn.onclick = null; powEl.hidden = true; pauseM.remove(); cancelAnimationFrame(raf); root.removeEventListener('pointerdown', onDown); root.removeEventListener('pointerup', onUp); root.removeEventListener('pointermove', onMove); root.removeEventListener('pointercancel', onUp); removeEventListener('keydown', onKey); removeEventListener('resize', onR); ren.dispose(); ren.forceContextLoss?.(); } };
    }
// التركيب: التطبيق يضع عنصراً فيه data-melz-runner (الاسم) وdata-images (روابط مفصولة بـ |)
// ثم يطلق الحدث melz-runner-mount، والحدث melz-runner-stop عند الخروج.
function mount(el) {
  stop(); stage = el; el.dataset.mounted = '1'; el.classList.add('mr-stage');
  BRAND = (el.dataset.melzRunner || '').trim() || 'توصيل';
  LOGO = null; LOGO_URL = el.dataset.logo || '';
  BURLS = (el.dataset.banners || '').split('|').filter((u) => /^https:\/\//.test(u)).slice(0, 6);
  URLS = (el.dataset.images || '').split('|').filter((u) => /^https:\/\//.test(u)).slice(0, 8);
  el.innerHTML = '<canvas class="mr-fx"></canvas><div class="mr-hud"><div class="mr-tools"><button class="mr-btn mr-back" aria-label="رجوع">→</button><button class="mr-btn mr-pause" aria-label="إيقاف مؤقت" hidden>' + ICON.pause + '</button><button class="mr-btn mr-mute"></button></div><div class="mr-status"></div><div class="mr-col"><div class="mr-pill"><i>★</i><span class="mr-score">0</span></div><div class="mr-pill mr-extra"></div><div class="mr-pill mr-pow" hidden></div></div></div>';
  el.querySelector('.mr-back').onclick = () => dispatchEvent(new CustomEvent('melz-runner-back'));
  const mute = el.querySelector('.mr-mute'), paintMute = () => { mute.innerHTML = SFX.muted ? ICON.off : ICON.on; mute.setAttribute('aria-label', SFX.muted ? 'تشغيل الصوت' : 'كتم الصوت'); };
  mute.onclick = () => { SFX.setMuted(!SFX.muted); paintMute(); }; paintMute();
  renderStatus(true);
  FX.attach(el.querySelector('.mr-fx'));
  const mine = stage;
  // شاشة البداية تظهر فوراً، والصور تُحمَّل في الخلفية وتنتظرها اللعبة عند الضغط فقط
  const ready = loadImages();
  const m = document.createElement('div'); m.className = 'mr-modal';
  m.innerHTML = '<div class="mr-sheet"><h2>وصّل الطلبات</h2><p>اسحب يميناً ويساراً، وللأعلى للقفز</p><button>ابدأ</button></div>';
  m.querySelector('button').onclick = () => { SFX.unlock(); m.querySelector('button').textContent = '...'; ready.then(() => { if (stage !== mine) return; m.remove(); start(); }); };
  stage.appendChild(m);
}
function stop() { if (inst && inst.stop) inst.stop(); inst = null; if (stage) { stage.innerHTML = ''; delete stage.dataset.mounted; } stage = null; }
function tryMount(tries = 0) {
  const el = document.querySelector('[data-melz-runner]:not([data-mounted])');
  if (el && el.isConnected && el.clientWidth > 0) mount(el); else if (tries < 240) requestAnimationFrame(() => tryMount(tries + 1));
}
addEventListener('melz-runner-mount', () => tryMount());
addEventListener('melz-runner-stop', stop);
tryMount();

})();
