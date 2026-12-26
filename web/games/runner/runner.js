// لعبة مندوب التوصيل ثلاثية الأبعاد، تُركَّب داخل صفحة التطبيق مباشرة (بلا إطار).
// تحتاج three.min.js محمّلاً قبلها.
(() => {
const css = document.createElement('style');
css.textContent = ".mr-stage *{box-sizing:border-box;-webkit-tap-highlight-color:transparent}\n\n.mr-stage{position:absolute;inset:0;direction:rtl;font-family:Tajawal,sans-serif;color:#fff;user-select:none;-webkit-user-select:none;overflow:hidden;touch-action:none}\n.mr-fx{position:absolute;inset:0;pointer-events:none;z-index:40}\n.mr-hud{position:absolute;top:calc(10px + env(safe-area-inset-top,0px));left:max(10px,env(safe-area-inset-left,0px));right:max(10px,env(safe-area-inset-right,0px));display:flex;justify-content:space-between;align-items:flex-start;gap:8px;z-index:70;pointer-events:none}\n.mr-btn{pointer-events:auto;border:0;width:42px;height:42px;border-radius:14px;background:rgba(0,0,0,.35);backdrop-filter:blur(8px);color:#fff;font:700 20px Tajawal,sans-serif;cursor:pointer}\n.mr-col{display:flex;flex-direction:column;gap:6px;align-items:flex-end}\n.mr-status{flex:1;max-width:220px;margin:0 auto;display:flex;flex-direction:column;align-items:center;gap:5px;background:rgba(0,0,0,.35);backdrop-filter:blur(8px);border-radius:16px;padding:6px 12px 8px}\n.mr-status b{font:400 15px Lalezar,sans-serif;letter-spacing:.2px}\n.mr-status span{display:flex;gap:5px}\n.mr-status i{width:18px;height:5px;border-radius:9px;background:rgba(255,255,255,.25)}\n.mr-status i.d{background:#7bd96a}\n.mr-status i.c{background:#ffc94a;animation:mr-blink 1s ease-in-out infinite}\n@keyframes mr-blink{50%{opacity:.4}}\n.mr-status.bump{animation:mr-bump .6s cubic-bezier(.2,1.6,.4,1)}\n@keyframes mr-bump{40%{transform:scale(1.18)}}\n.mr-pill{display:flex;align-items:center;gap:6px;background:rgba(0,0,0,.35);backdrop-filter:blur(8px);border-radius:99px;padding:6px 14px;font-weight:800;font-variant-numeric:tabular-nums}\n.mr-pill i{font-style:normal;color:#ffc94a}\n.mr-float{position:absolute;pointer-events:none;z-index:45;font-family:Lalezar,sans-serif;font-size:26px;color:#fff;text-shadow:0 3px 0 rgba(0,0,0,.35),0 0 18px rgba(255,201,74,.7);animation:mr-flt 1s ease-out forwards;transform:translate(-50%,-50%)}\n@keyframes mr-flt{0%{opacity:0;transform:translate(-50%,-30%) scale(.6)}15%{opacity:1;transform:translate(-50%,-60%) scale(1.15)}100%{opacity:0;transform:translate(-50%,-160%)}}\n.mr-modal{position:absolute;inset:0;z-index:60;display:grid;place-items:center;background:rgba(10,4,20,.55);backdrop-filter:blur(6px);animation:mr-fade .25s}\n@keyframes mr-fade{from{opacity:0}}\n.mr-sheet{width:min(320px,84vw);background:linear-gradient(180deg,#3b2160,#25143d);border-radius:26px;padding:24px 20px 18px;text-align:center;box-shadow:0 30px 80px rgba(0,0,0,.5);animation:mr-pop .45s cubic-bezier(.2,1.4,.4,1)}\n@keyframes mr-pop{from{transform:scale(.6);opacity:0}}\n.mr-sheet h2{font-family:Lalezar,sans-serif;font-weight:400;font-size:32px;margin:0 0 4px}\n.mr-sheet p{color:#c9b8e0;margin:0 0 6px}\n.mr-big{font-family:Lalezar,sans-serif;font-size:52px;color:#ffc94a;line-height:1.1}\n.mr-sheet button{margin-top:14px;width:100%;height:50px;border:0;border-radius:16px;font:800 18px Tajawal,sans-serif;color:#2a1300;background:linear-gradient(180deg,#ffd76a,#ffab2e);cursor:pointer}\n";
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
let BRAND = 'توصيل', URLS = [], LOGO = null, lastStep = null;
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
function loadImages() {
  IMG = {}; DISTINCT.length = 0;
  return Promise.all(URLS.map((u, k) => new Promise((res) => { const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => { IMG['p' + k] = im; const fb = DISTINCT.findIndex((d) => d.id === 'fb'); if (fb >= 0) DISTINCT.splice(fb, 1); DISTINCT.push({ id: 'p' + k, c: COLORS[k % COLORS.length] }); res(); }; im.onerror = () => res(); im.src = u; setTimeout(res, 6000); })))
    .then(() => { if (!DISTINCT.length) { IMG.fb = fallbackImg(); DISTINCT.push({ id: 'fb', c: '#ffc94a' }); } });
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
  const ENGINE_VOL = 0.07;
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
  document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else ctx.resume(); });
  const ensure = () => { if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination); decodeClips(); } catch { return null; } } if (ctx.state === 'suspended') ctx.resume(); return ctx; };
  const DRIFT_ONE = 0.42, DRIFT_FADE = 0.12, DRIFT_VOL = 0.22;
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
  const CRASH_VOL = 0.3;
  const crashPlay = () => {
    const t = ctx.currentTime;
    if (dG && t < dEnd) { dG.gain.cancelScheduledValues(t); dG.gain.setValueAtTime(DRIFT_VOL, t); dG.gain.exponentialRampToValueAtTime(0.0001, t + 0.04); dEnd = t; }
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = clips.crash; g.gain.value = CRASH_VOL; s.connect(g); g.connect(master); s.start(t);
  };
  const tone = (f, d = 0.12, type = 'sine', v = 0.3, t0 = 0, slide = 0) => { if (!ensure()) return; const t = ctx.currentTime + t0, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + d); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); g.connect(master); o.start(t); o.stop(t + d + 0.02); };
  const noise = (d = 0.15, v = 0.2, hp = 800) => { if (!ensure()) return; const n = ctx.sampleRate * d, b = ctx.createBuffer(1, n, ctx.sampleRate), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n); const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = 'highpass'; f.frequency.value = hp; g.gain.value = v; s.buffer = b; s.connect(f); f.connect(g); g.connect(master); s.start(); };
  return { unlock: ensure, pick() { tone(660, 0.06, 'triangle', 0.2); }, bad() { tone(180, 0.2, 'square', 0.12, 0, -60); }, coin() { tone(988, 0.07, 'square', 0.07); tone(1319, 0.18, 'square', 0.07, 0.07); }, screech() { if (!ensure()) return; if (clips.drift) { driftPlay(); return; } const t = ctx.currentTime, d = 0.32, n = ctx.sampleRate * d, b = ctx.createBuffer(1, n, ctx.sampleRate), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1); const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = 'bandpass'; f.Q.value = 9; f.frequency.setValueAtTime(3200, t); f.frequency.exponentialRampToValueAtTime(1900, t + d); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.buffer = b; s.connect(f); f.connect(g); g.connect(master); s.start(t); tone(1500, d, 'sawtooth', 0.025, 0, -500); }, engineStart() { if (!ensure()) return; engineWanted = true; engineOn(); }, engineStop() { if (ctx) engineOff(0.15); }, engineSpeed(k) { if (!eSrc) return; const r = 0.6 + 0.6 * clamp(k, 0, 1); if (Math.abs(r - eRate) < 0.01) return; eRate = r; eSrc.playbackRate.setTargetAtTime(r, ctx.currentTime, 0.25); }, crash() { if (!ensure()) return; engineOff(0.08); if (clips.crash) { crashPlay(); return; } this.thud(); this.bad(); }, whoosh() { noise(0.25, 0.15, 500); }, thud() { tone(110, 0.18, 'sine', 0.4, 0, -50); noise(0.06, 0.1, 200); }, lose() { [392, 330, 262].forEach((f, i) => tone(f, 0.3, 'sawtooth', 0.08, i * 0.16)); }, win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.25, 'triangle', 0.22, i * 0.11)); } };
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
const api = {
  get stage() { return stage; },
  get score() { return score; },
  setScore(v) { score = v; stage.querySelector('.mr-score').textContent = Math.round(v).toLocaleString('en-US'); },
  extra(html) { stage.querySelector('.mr-extra').innerHTML = html; },
  float(x, y, text, color) { const d = document.createElement('div'); d.className = 'mr-float'; d.textContent = text; d.style.left = x + 'px'; d.style.top = y + 'px'; if (color) d.style.color = color; stage.appendChild(d); setTimeout(() => d.remove(), 1000); },
  end({ title, note = '' }) {
    const best = Math.max(store.get('best', 0), Math.round(score)), isBest = Math.round(score) >= best && score > 0; store.set('best', best); (isBest ? SFX.win : SFX.lose)();
    const m = document.createElement('div'); m.className = 'mr-modal';
    m.innerHTML = '<div class="mr-sheet"><h2></h2><div class="mr-big"></div><p></p><button>إعادة</button></div>';
    m.querySelector('h2').textContent = title; m.querySelector('.mr-big').textContent = Math.round(score).toLocaleString('en-US');
    m.querySelector('p').textContent = (isBest ? 'أعلى نتيجة لك!' : 'أعلى نتيجة: ' + best.toLocaleString('en-US')) + (note ? ' · ' + note : '');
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
      const scene = new THREE.Scene(); const sky = '#ffb36b'; scene.background = canvasTex(4, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2b1a5a'); gr.addColorStop(0.55, '#d0567a'); gr.addColorStop(1, sky); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
      scene.fog = new THREE.Fog(sky, 30, 90);
      const cam = new THREE.PerspectiveCamera(60, W() / H(), 0.1, 200);
      scene.add(new THREE.HemisphereLight('#ffe6c8', '#40305a', 0.8));
      const sun = new THREE.DirectionalLight('#fff0d8', 1); sun.position.set(-6, 12, 6); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 14, bottom: -14, far: 60 }); scene.add(sun); scene.add(sun.target);

      // الشارع: أسفلت بخطوط متقطعة، وأرصفة
      const roadTex = canvasTex(256, 512, (g, w, h) => { g.fillStyle = '#3a3a48'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(255,255,255,${rnd(0, 0.05)})`; g.fillRect(rnd(0, w), rnd(0, h), 2, 2); } g.fillStyle = '#f5f0e0'; [w / 3, w * 2 / 3].forEach((x) => { for (let y = 0; y < h; y += 128) g.fillRect(x - 3, y, 6, 64); }); g.fillStyle = '#ffd14a'; g.fillRect(4, 0, 6, h); g.fillRect(w - 10, 0, 6, h); });
      roadTex.wrapT = THREE.RepeatWrapping; roadTex.repeat.set(1, 8);
      const road = new THREE.Mesh(new THREE.PlaneGeometry(LANE * 3 + 0.6, 200), new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.9 })); road.rotation.x = -Math.PI / 2; road.position.z = -80; road.receiveShadow = true; scene.add(road);
      const walkM = new THREE.MeshStandardMaterial({ color: '#c9b8a6', roughness: 1 });
      [-1, 1].forEach((s) => { const w = new THREE.Mesh(new THREE.BoxGeometry(3, 0.3, 200), walkM); w.position.set(s * (LANE * 1.5 + 1.8), 0.15, -80); w.receiveShadow = true; scene.add(w); });

      // مبانٍ بنوافذ مضيئة
      const winTex = () => canvasTex(64, 128, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); for (let y = 6; y < h; y += 14) for (let x = 6; x < w; x += 14) { g.fillStyle = Math.random() < 0.55 ? `hsl(${rnd(35, 50)},100%,${rnd(60, 75)}%)` : '#1a1a26'; g.fillRect(x, y, 8, 9); } });
      const wins = [winTex(), winTex(), winTex()];
      const blds = [];
      const bcols = ['#5b3f8c', '#3f5a8c', '#8c5b3f', '#6b2f5a', '#2f6b6b', '#7a4fa8'];
      for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1, h = rnd(5, 16), w = rnd(3, 5);
        const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, rnd(4, 7)), [0, 0, 0, 0, 0, 0].map((_, k) => new THREE.MeshStandardMaterial({ color: pick(bcols), roughness: 0.8, emissive: k < 2 || k > 3 ? '#ffffff' : '#000', emissiveMap: k < 2 || k > 3 ? pick(wins) : null, emissiveIntensity: 0.55 })));
        b.position.set(s * rnd(8.5, 11), h / 2, -i * 7.5); b.castShadow = true; scene.add(b); blds.push(b); }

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
      bike.traverse((o) => { if (o.isMesh) o.castShadow = true; }); scene.add(bike);

      // العوائق والطلبات
      const whiteM = M('#ffffff', 0.4), carCols = ['#e64a4a', '#3d8bff', '#2ec27e', '#f6c343', '#e8e8f0'];
      function barrier() { const g = new THREE.Group(); const t = canvasTex(128, 32, (x) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#fff' : '#e8312a'; x.beginPath(); x.moveTo(i * 20 - 10, 32); x.lineTo(i * 20 + 6, 0); x.lineTo(i * 20 + 26, 0); x.lineTo(i * 20 + 10, 32); x.fill(); } }); const p = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.4, 0.15), new THREE.MeshStandardMaterial({ map: t })); p.position.y = 0.75; g.add(p); [-0.8, 0.8].forEach((x) => { const l = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.8, 0.1), whiteM); l.position.set(x, 0.4, 0); g.add(l); }); g.userData = { h: 0.95, jump: true }; return g; }
      function car() { const g = new THREE.Group(); const m = M(pick(carCols), 0.3, 0.3); const b = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.7, 3.4), m); b.position.y = 0.6; const top = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.6, 1.8), [m, m, m, m, M('#7fb6ff', 0.05, 0.6), M('#7fb6ff', 0.05, 0.6)]); top.position.set(0, 1.2, 0.2); g.add(b, top); [[-0.85, -1.1], [0.85, -1.1], [-0.85, 1.1], [0.85, 1.1]].forEach(([x, z]) => { const w = new THREE.Mesh(wheelG, M('#111')); w.rotation.z = Math.PI / 2; w.position.set(x, 0.33, z); g.add(w); }); const tl = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.15, 0.05), new THREE.MeshBasicMaterial({ color: '#ff3030' })); tl.position.set(0, 0.75, 1.72); g.add(tl); g.userData = { h: 2, len: 3.4, jump: false }; g.traverse((o) => o.isMesh && (o.castShadow = true)); return g; }
      const foodTex = {}; DISTINCT.forEach((f) => { const t = new THREE.Texture(IMG[f.id]); t.needsUpdate = true; t.encoding = THREE.sRGBEncoding; foodTex[f.id] = t; });
      const glowTex = canvasTex(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 2, 32, 32, 32); r.addColorStop(0, 'rgba(255,220,120,.9)'); r.addColorStop(1, 'rgba(255,200,80,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
      function food() { const f = pick(DISTINCT); const g = new THREE.Group(); const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, depthWrite: false, transparent: true })); glow.scale.set(2.2, 2.2, 1); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: foodTex[f.id], transparent: true })); s.scale.set(1.5, 1.5, 1); g.add(glow, s); g.position.y = 1.1; g.userData = { food: f }; return g; }

      let lean = 0, objs = [], lane = 1, x = 0, jumpV = 0, by = 0, speed, dist, nextSpawn, over, raf, combo, foods, roll = 0;
      function reset() { objs.forEach((o) => scene.remove(o)); objs = []; lane = 1; x = 0; by = 0; jumpV = 0; speed = 16; dist = 0; nextSpawn = 30; over = false; combo = 0; foods = 0; bike.rotation.set(0, 0, 0); api.setScore(0); api.extra('🛍 0'); }
      function spawnRow(z) {
        const free = [0, 1, 2]; shuffle(free); const nObs = dist < 200 ? 1 : pick([1, 1, 2, 2]);
        for (let i = 0; i < nObs; i++) { const l = free.pop(); const kind = Math.random(); const o = kind < 0.5 ? barrier() : car(); o.position.set((l - 1) * LANE, 0, z); o.userData.lane = l; if (o.userData.len) o.position.z -= o.userData.len / 2; scene.add(o); objs.push(o); }
        const l = free.pop(); const n = ri(3, 6); for (let k = 0; k < n; k++) { const f = food(); f.position.set((l - 1) * LANE, 1.1, z - k * 2.2); f.userData.lane = l; scene.add(f); objs.push(f); }
      }
      const clock = new THREE.Clock(); let t = 0, K = null;
      function loop() {
        const dt = Math.min(0.033, clock.getDelta()); t += dt;
        if (!over) {
          const go0 = Math.min(1, t / 1.6), launch = go0 * go0 * (3 - 2 * go0); speed = Math.min(42, 16 + dist / 60) * launch; SFX.engineSpeed(speed / 42); const dz = speed * dt; dist += dz; api.setScore(Math.floor(dist) + foods * 25);
          roadTex.offset.y += dz / 25; objs.forEach((o) => (o.position.z += dz)); blds.forEach((b) => { b.position.z += dz; if (b.position.z > 12) { b.position.z -= 26 * 7.5; } });
          nextSpawn -= dz; if (nextSpawn <= 0) { spawnRow(-70); nextSpawn = rnd(13, 20) - Math.min(5, dist / 400); }
          // الانتقال بين المسارات والقفز
          const tx = (lane - 1) * LANE; const px = x; x += (tx - x) * Math.min(1, dt * 9); bike.position.x = x; const lat = (x - px) / Math.max(dt, 0.001);
          lean += (clamp(-lat * 0.075, -0.6, 0.6) - lean) * Math.min(1, dt * 10); bike.rotation.z = lean; bike.rotation.y = -lean * 0.35; rider.rotation.z = lean * 0.6;
          if (by > 0 || jumpV > 0) { jumpV -= dt * 32; by = Math.max(0, by + jumpV * dt); if (by === 0) { jumpV = 0; SFX.thud(); } } bike.position.y = by; bike.rotation.x = by > 0 ? -0.12 : Math.sin(t * 30) * 0.008;
          wheels.forEach((w) => (w.rotation.x -= dz * 2.5));
          // الاصطدام والالتقاط
          objs = objs.filter((o) => {
            if (o.position.z > 8) { scene.remove(o); return false; }
            const near = o.userData.lane === lane && Math.abs(x - (lane - 1) * LANE) < 1.1;
            if (o.userData.food) { o.children[1].material.rotation = Math.sin(t * 3 + o.position.z) * 0.15; o.position.y = 1.1 + Math.sin(t * 4 + o.position.z) * 0.15;
              if (near && Math.abs(o.position.z) < 1.1 && by < 1.8) { foods++; combo++; SFX.coin(); buzz(6); const p = o.position.clone().project(cam); const sx = (p.x + 1) / 2 * W(), sy = (1 - p.y) / 2 * H(); FX.burst(sx, sy, o.userData.food.c, 10, 5); if (combo % 5 === 0) api.float(W() / 2, H() * 0.3, 'سلسلة ' + combo + '!', '#ffc94a'); api.extra('🛍 ' + foods); scene.remove(o); return false; }
              return true; }
            const half = (o.userData.len || 0.9) / 2;
            if (near && Math.abs(o.position.z) < half + 0.6 && !(o.userData.jump && by > o.userData.h - 0.2)) crash();
            return true;
          });
        } else if (K) {
          // الاصطدام: تصوير بطيء أول 0.45 ثانية ثم يرجع للطبيعي
          K.t += dt; const d = dt * (K.t < 0.45 ? 0.3 : Math.min(1, 0.3 + (K.t - 0.45) * 2));
          // الطريق يتوقف خلال ربع ثانية تقريباً
          K.roll *= Math.exp(-d * 18); const dz = K.roll * d; roadTex.offset.y += dz / 25; objs.forEach((o) => (o.position.z += dz)); blds.forEach((b) => (b.position.z += dz));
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
      function crash() { if (over) return; over = true; SFX.crash(); buzz([60, 30, 120]);
        // ينقلب الدباب بعيداً عن حافة الطريق، وفي الوسط لأي جهة
        const side = lane === 0 ? 1 : lane === 2 ? -1 : (Math.random() < 0.5 ? -1 : 1);
        const flyer = rider; bike.remove(rider); rider.rotation.set(0, 0, 0); rider.position.set(x, bike.position.y + 0.9, -0.25); scene.add(rider);
        const bits = []; for (let i = 0; i < 5; i++) { const g = food(); g.remove(g.children[0]); g.scale.setScalar(0.4); g.position.set(x, bike.position.y + 1.6, 0.45); scene.add(g); bits.push({ o: g, v: new THREE.Vector3(rnd(-3, 3), rnd(4, 7), rnd(-6, -1.5)), rest: false }); }
        K = { t: 0, roll: speed, side, bounces: 0, shake: 0.55, spin: speed * 2.5, bv: new THREE.Vector3(side * 2.2, 3.4, 1.2), wz: side * -9, wy: side * rnd(2, 4), flyer, fv: new THREE.Vector3(side * 0.8, 7.5, -7.5), fw: -7, bits };
        // شرار ودخان من مقدمة الدباب
        const p = new THREE.Vector3(x, bike.position.y + 0.7, -0.9).project(cam), sx = (p.x + 1) / 2 * W(), sy = (1 - p.y) / 2 * H();
        FX.burst(sx, sy, '#ffb020', 26, 9); FX.burst(sx, sy, '#fff4d0', 14, 7); setTimeout(() => FX.burst(sx, sy + 20, '#bfb6cc', 12, 3), 120);
        setTimeout(() => api.end({ title: 'اصطدام!', note: Math.floor(dist) + ' متر · ' + foods + ' طلب' }), 2000); }
      const go = (d) => { if (over) return; const n = clamp(lane + d, 0, 2); if (n !== lane) { lane = n; SFX.screech(); buzz(12); } };
      const jump = () => { if (over || by > 0) return; jumpV = 11; SFX.pick(); };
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
      return { stop() { SFX.engineStop(); cancelAnimationFrame(raf); root.removeEventListener('pointerdown', onDown); root.removeEventListener('pointerup', onUp); root.removeEventListener('pointermove', onMove); root.removeEventListener('pointercancel', onUp); removeEventListener('keydown', onKey); removeEventListener('resize', onR); ren.dispose(); ren.forceContextLoss?.(); } };
    }
// التركيب: التطبيق يضع عنصراً فيه data-melz-runner (الاسم) وdata-images (روابط مفصولة بـ |)
// ثم يطلق الحدث melz-runner-mount، والحدث melz-runner-stop عند الخروج.
function mount(el) {
  stop(); stage = el; el.dataset.mounted = '1'; el.classList.add('mr-stage');
  BRAND = (el.dataset.melzRunner || '').trim() || 'توصيل';
  LOGO = null; const lu = el.dataset.logo || ''; if (lu) { const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => { LOGO = im; }; im.src = lu; }
  URLS = (el.dataset.images || '').split('|').filter((u) => /^https:\/\//.test(u)).slice(0, 8);
  el.innerHTML = '<canvas class="mr-fx"></canvas><div class="mr-hud"><button class="mr-btn mr-back" aria-label="رجوع">→</button><div class="mr-status"></div><div class="mr-col"><div class="mr-pill"><i>★</i><span class="mr-score">0</span></div><div class="mr-pill mr-extra"></div></div></div>';
  el.querySelector('.mr-back').onclick = () => dispatchEvent(new CustomEvent('melz-runner-back'));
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
