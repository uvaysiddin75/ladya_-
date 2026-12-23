/* Самоцветье: 3D-мир из кубиков. Показ на WebGL 2, управление, существа, рюкзак и сохранение.
   Мир и блоки — в gems-core.js, рисунок — в gems-art.js, тексты — в gems-text.js. */
Ladya.register('gems', function (root, api) {
  const G = window.GemCore, { B, I, D, CS, H, SEA } = G, A = Ladya.gemsArt, L = Ladya.gemsText, t = L.t, nm = L.name;
  const KEY = { adv: 'ladya-gems-adv', work: 'ladya-gems-work' }, OPT = 'ladya-gems-opt';
  const TOUCH = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 1 && !matchMedia('(pointer: fine)').matches;
  const DEF = { dist: TOUCH ? 4 : 6, sens: 1, step: TOUCH, sound: true, vol: 1, peace: false, inv: false, tapdig: false, size: 1, left: false, vib: true, fov: 1, bob: true, fps: false, nohint: false, day: false, map: null };
  const opt = Object.assign({}, DEF, api.load(OPT) || {}), saveOpt = () => api.store(OPT, opt);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k, sst = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  const rgb = h => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
  const SPEED = [1, 2, 3.2, 4.8, 7], DAY = 660, SLOTS = 6;

  /* ================= стартовый экран ================= */
  root.setAttribute('translate', 'no'); root.classList.add('gmroot');
  let armed = null;
  const GEAR = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 4v8M24 36v8M4 24h8M36 24h8M9.9 9.9l5.6 5.6M32.5 32.5l5.6 5.6M9.9 38.1l5.6-5.6M32.5 15.5l5.6-5.6" stroke="currentColor" stroke-width="7" stroke-linecap="round"/><circle cx="24" cy="24" r="10.5" fill="none" stroke="currentColor" stroke-width="7"/></svg>';
  // действия и клавиши: их можно менять в настройках. Клавиша определяется по месту на клавиатуре, поэтому раскладка не важна
  const MAP = { fwd: 'KeyW', left: 'KeyA', back: 'KeyS', right: 'KeyD', jump: 'Space', run: 'ShiftLeft', down: 'KeyC', bag: 'KeyE', fly: 'KeyF', set: 'KeyO', hide: 'KeyH' };
  const MORE = { ArrowUp: 'fwd', ArrowDown: 'back', ArrowLeft: 'left', ArrowRight: 'right', ShiftRight: 'run', Tab: 'bag', Slash: 'bag', KeyI: 'bag' };
  const RU = 'йцукенгшщзфывапролдячсмить', EN = 'qwertyuiopasdfghjklzxcvbnm', codeOf = e => {
    if (e.key === '/' || e.key === '\\' || /^(Slash|Backslash|IntlBackslash|NumpadDivide)$/.test(e.code)) return 'Slash'; if (/^Numpad[1-6]$/.test(e.code)) return 'Digit' + e.code[6];
    if (e.code) return e.code; const k = (e.key || '').toLowerCase(), i = RU.indexOf(k), c = i >= 0 ? EN[i] : k; return /^[a-z]$/.test(c) ? 'Key' + c.toUpperCase() : /^\d$/.test(c) ? 'Digit' + c : c === ' ' ? 'Space' : e.key;
  };
  const code = a => (opt.map && opt.map[a]) || MAP[a], act = c => Object.keys(MAP).find(a => code(a) === c) || MORE[c];
  // на русском показываем и русскую букву с той же кнопки
  const K = (a, ru) => `<kbd>${a}</kbd>` + (ru && Ladya.i18n && Ladya.i18n.lang === 'ru' ? ` <kbd>${ru}</kbd>` : '');
  const cap = c => ({ Space: t('space'), ShiftLeft: 'Shift', ShiftRight: 'Shift', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Slash: '/' })[c] || c.replace(/^Key|^Digit/, '').replace('Numpad', 'Num ');
  const ruOf = c => { const m = /^Key([A-Z])$/.exec(c); return m ? RU[EN.indexOf(m[1].toLowerCase())].toUpperCase() : ''; }, KA = a => K(cap(code(a)), ruOf(code(a)));
  const keyList = () => { const w = ['fwd', 'left', 'back', 'right'].map(code); return `<dl class="gmkeys">${[[K('1') + '–' + K('6') + ' ' + K(t('wheel')), 'kPick'], [KA('bag') + ' ' + K('/'), 'kBag'], [KA('set'), 'set'], [K('Esc'), 'kMenu'], [K('Esc') + ' → ' + K('Q', 'Й'), 'kExit'], [K(t('mouse')), 'kLook'], [K(w.map(cap).join(' '), w.every(ruOf) && w.map(ruOf).join(' ')), 'kMove'], [KA('jump'), 'kJump'], [KA('run'), 'kRun'], [K(t('lmb')), 'kDig'], [K(t('rmb')), 'kPut'], [KA('fly'), 'kFly'], [KA('hide'), 'kHide']].map(([k, l]) => `<div><dt>${k}</dt><dd>${t(l)}</dd></div>`).join('')}</dl>`; };
  const has = m => { try { return !!localStorage.getItem(KEY[m]); } catch (e) { return false; } };
  function menu() {
    armed = null;
    const card = (m, a, d) => `<div class="gmcard ${m}"><h3>${t(a)}</h3><p>${t(d)}</p>${m === 'adv' ? `<label class="gmchk"><input type="checkbox" id="gmpeace" ${opt.peace ? 'checked' : ''}><span>${t('peace')}</span></label>` : ''}
      <button class="btn main" data-go="${m}">${has(m) ? t('cont') : t('play')}</button>${has(m) ? `<button class="btn gmghost" data-new="${m}">${t('fresh')}</button>` : ''}</div>`;
    root.innerHTML = `<div class="gmstart"><div class="gmhero"><canvas id="gmart" width="900" height="300" aria-hidden="true"></canvas><p>${t('lead')}</p></div>
      <div class="gmcards">${card('adv', 'adv', 'advD')}${card('work', 'work', 'workD')}</div>
      <button class="btn gmghost gmopen" id="gmopen">${GEAR}${t('set')}</button>
      <div class="gmhelp"><details ${TOUCH ? '' : 'open'}><summary>${t('keys')}</summary>${keyList()}</details><details ${TOUCH ? 'open' : ''}><summary>${t('touch')}</summary><p>${t('touchT')}</p></details><p class="note">${t('saved')}</p></div></div>`;
    art(root.querySelector('#gmart'));
    const pc = root.querySelector('#gmpeace'); if (pc) pc.onchange = () => { opt.peace = pc.checked; saveOpt(); };
    root.querySelector('#gmopen').onclick = () => settings('menu');
    root.querySelectorAll('[data-go]').forEach(b => b.onclick = () => begin(b.dataset.go, false));
    root.querySelectorAll('[data-new]').forEach(b => b.onclick = () => { if (armed === b) begin(b.dataset.new, true); else { armed = b; b.textContent = t('sure'); b.classList.add('warn'); } });
  }
  // картинка: остров из кубиков в изометрии
  function art(c) {
    const g = c.getContext('2d'), X = A.textures(), W = c.width, Hh = c.height;
    const s = g.createLinearGradient(0, 0, 0, Hh); s.addColorStop(0, '#59b7f0'); s.addColorStop(1, '#ffe3c4'); g.fillStyle = s; g.fillRect(0, 0, W, Hh);
    g.fillStyle = '#fff3c4'; g.beginPath(); g.arc(730, 70, 34, 0, 7); g.fill();
    const q = 14, face = (a, b, cc, d, e, f, im, k) => { g.setTransform(a / 64, b / 64, cc / 64, d / 64, e, f); g.drawImage(im, 0, 0); if (k) { g.fillStyle = `rgba(26,18,56,${k})`; g.globalCompositeOperation = 'source-atop'; g.fillRect(0, 0, 64, 64); g.globalCompositeOperation = 'source-over'; } g.setTransform(1, 0, 0, 1, 0, 0); };
    const cube = (x, y, z, id) => { const d = D[id], T = d.t.map(n => X[G.TX[n]]), sx = 450 + (x - z) * q, sy = 172 + (x + z) * q * .5 - y * q; if (d.cross) { g.drawImage(T[0], sx - q * .8, sy - q * .6, q * 1.6, q * 1.6); return; } face(q, q * .5, 0, q, sx - q, sy, T[1], .1); face(q, -q * .5, 0, q, sx, sy + q * .5, T[1], .28); face(q, q * .5, -q, q * .5, sx, sy - q * .5, T[0], 0); };
    const n = new G.World(7).n, m = new Map(), put = (x, y, z, id) => m.set([x, y, z].join(), [x, y, z, id]);
    for (let x = -12; x <= 12; x++) for (let z = -12; z <= 12; z++) { const r = Math.hypot(x, z); if (r > 12.4) continue; const h = Math.max(0, Math.round(3 + n.n2(x / 7 + 3, z / 7) * 5 - r * .22)); for (let y = Math.max(0, h - 2); y <= h; y++) put(x, y, z, h < 1 ? B.SAND : y === h ? (x > 5 && z < 0 ? B.STEPPE : B.MEADOW) : y < 2 ? B.SLATE : B.SOIL); m['h' + x + ',' + z] = h; }
    const top = (x, z) => m['h' + x + ',' + z] || 0, r = G.rng(5);
    [[-7, 1, 2], [-2, -8, 0], [7, -4, 3], [-9, -4, 2], [5, 6, 1]].forEach(([x, z, k]) => { const y = top(x, z) + 1; G.tree(k, r, (a, b, c2, id) => put(x + a, y + b, z + c2, id)); });
    [[0, 5], [1, 7], [-3, 6], [3, 3]].forEach(([x, z]) => put(x, top(x, z) + 1, z, B.TULIP)); const y = top(0, 0) + 1;
    for (const [a, b] of [[-1, -1], [2, -1], [-1, 2], [2, 2]]) for (let k = 0; k < 3; k++) put(a, y + k, b, B.BRICK); for (let a = -1; a < 3; a++) for (let b = -1; b < 3; b++) put(a, y + 3, b, (a + b) & 1 ? B.T_BLUE : B.T_STAR); put(0, y, 0, B.LAMP); put(1, y + 4, 1, B.LAMP);
    [...m.values()].sort((a, b) => (a[0] + a[2] - b[0] - b[2]) || a[1] - b[1]).forEach(v => cube(...v));
  }

  /* ================= WebGL ================= */
  let layer = null, gl = null, cv = null, P1, P2, P3, ibo, iboN = 0, cubeV, texA, skyV;
  const VS = `#version 300 es
  layout(location=0) in vec4 p; layout(location=1) in vec4 a; layout(location=2) in vec2 l;
  uniform mat4 m; uniform vec3 o; uniform float time; out vec3 uv; out vec4 li; out float ds; flat out int fl;
  void main(){ vec3 P=p.xyz*.5; vec3 q=P/16.+o; int f=int(p.w+.5); vec2 wv=vec2(time*1.6+P.x*.05,time*1.3+P.z*.06);
    if((f&1)==1&&a.y<.5) q.xz+=vec2(sin(wv.x+P.z*.03),cos(wv.y))*.07;
    if((f&8)==8) q.y+=sin(time*1.4+P.x*.19635)*.025+sin(time*1.1+P.z*.3927)*.025-.03;
    uv=vec3(a.xy/32.,a.z); if((f&8)==8) uv.xy+=vec2(time*.03,time*.02); li=vec4(l/250.,a.w/255.,0.); ds=length(q); fl=f; gl_Position=m*vec4(q,1.); }`;
  const FS = `#version 300 es
  precision mediump float; precision mediump sampler2DArray; in vec3 uv; in vec4 li; in float ds; flat in int fl;
  uniform sampler2DArray tx; uniform vec3 sky, fog; uniform float far, alpha, dark, held; out vec4 c;
  void main(){ vec4 t=texture(tx,uv); if(alpha>.99){ if(t.a<.45) discard; t.rgb/=t.a; }
    float bl=max(li.y,held*clamp(1.-ds/9.,0.,1.)); float s=li.x*li.x*.75+li.x*.25, b=bl*bl*.6+bl*.4; vec3 lt=max(sky*s,vec3(1.08,.84,.56)*b)+min(sky*s,vec3(1.,.8,.6)*b)*.25+vec3(dark);
    if((fl&2)==2) lt=vec3(1.05); vec3 r=t.rgb*min(lt,1.12)*li.z; float f=smoothstep(far*.55,far,ds); c=vec4(mix(r,fog,f),alpha); }`;
  const VB = `#version 300 es
  layout(location=0) in vec3 p; layout(location=1) in vec3 n; uniform mat4 m; out float s; out float y; void main(){ s=.8+n.y*.2+n.x*.07-n.z*.05; y=p.y; gl_Position=m*vec4(p,1.); }`;
  const FB = `#version 300 es
  precision mediump float; in float s; in float y; uniform vec4 col; uniform vec4 fog; out vec4 c; void main(){ c=vec4(mix(col.rgb*s,fog.rgb,fog.a),col.a); }`;
  const VK = `#version 300 es
  layout(location=0) in vec2 p; uniform vec3 f,r,u; out vec3 d; void main(){ d=f+r*p.x+u*p.y; gl_Position=vec4(p,.9999,1.); }`;
  const FK = `#version 300 es
  precision highp float; in vec3 d; uniform vec3 zen,hor,sun; uniform float night,time; uniform vec2 mv; out vec4 c;
  float h(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*7.13); }
  float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
  void main(){ vec3 v=normalize(d); float y=v.y; vec3 k=mix(hor,zen,smoothstep(-.02,.55,y));
    vec3 a=normalize(cross(sun,vec3(0,0,1))); vec3 b=cross(a,sun); float s=dot(v,sun);
    k+=vec3(1.,.55,.3)*pow(max(s,0.),14.)*.28*(1.-night);
    if(s>.9){ vec2 q=vec2(dot(v,a),dot(v,b)); float r=length(q)*(1.+.12*cos(atan(q.y,q.x)*8.)); k=mix(k,vec3(1.,.96,.78),smoothstep(.075,.065,r)); }
    if(s<-.9){ vec2 q=vec2(dot(v,a),dot(v,b)); float r=smoothstep(.06,.054,length(q))*smoothstep(.05,.058,length(q-vec2(.024,.012))); k=mix(k,vec3(.95,.93,1.),r); }
    if(y>.02){ vec2 q=v.xz/(y+.12); if(night>.01){ vec2 g=q*26.; vec2 i=floor(g); float z=h(i); if(z>.94){ float r=length(fract(g)-.5); k+=vec3(.9,.9,1.)*smoothstep(.16,.02,r)*night*(.6+.4*sin(time*2.+z*400.))*smoothstep(.02,.2,y); } }
      vec2 w=q*1.5+mv+time*.008; float e=n(w)*.55+n(w*2.3)*.3+n(w*5.)*.15; e=smoothstep(.54,.74,e)*smoothstep(.03,.25,y); k=mix(k,mix(vec3(1.,.98,.95),hor*1.15+.05,night*.85),e*.75); }
    c=vec4(k,1.); }`;
  function prog(vs, fs) {
    const p = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); }
    gl.linkProgram(p); const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0; for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i).name; u[a] = gl.getUniformLocation(p, a); } return { p, u };
  }
  function initGL() {
    P1 = prog(VS, FS); P2 = prog(VB, FB); P3 = prog(VK, FK); iboN = 0; ibo = gl.createBuffer();
    const X = A.textures(); texA = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, texA); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 5, gl.RGBA8, A.S, A.S, G.TX.length); G.TX.forEach((n, i) => gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, A.S, A.S, 1, gl.RGBA, gl.UNSIGNED_BYTE, X[n]));
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D_ARRAY, an.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    const v = [], quad = (n, o, a, b) => { const c = [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]; for (const [p, q] of c) v.push(o[0] + a[0] * p + b[0] * q, o[1] + a[1] * p + b[1] * q, o[2] + a[2] * p + b[2] * q, ...n); };
    const h = .5; quad([1, 0, 0], [h, -h, h], [0, 0, -1], [0, 1, 0]); quad([-1, 0, 0], [-h, -h, -h], [0, 0, 1], [0, 1, 0]); quad([0, 0, 1], [-h, -h, h], [1, 0, 0], [0, 1, 0]); quad([0, 0, -1], [h, -h, -h], [-1, 0, 0], [0, 1, 0]); quad([0, 1, 0], [-h, h, h], [1, 0, 0], [0, 0, -1]); quad([0, -1, 0], [-h, -h, -h], [1, 0, 0], [0, 0, 1]);
    for (const a of [-h, h]) for (const b of [-h, h]) v.push(-h, a, b, 0, 1, 0, h, a, b, 0, 1, 0, a, -h, b, 0, 1, 0, a, h, b, 0, 1, 0, a, b, -h, 0, 1, 0, a, b, h, 0, 1, 0);
    cubeV = gl.createVertexArray(); gl.bindVertexArray(cubeV); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
    skyV = gl.createVertexArray(); gl.bindVertexArray(skyV); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null); growIbo(12000);
  }
  function growIbo(q) {
    if (q <= iboN) return; iboN = Math.max(q, iboN * 2); const a = new Uint32Array(iboN * 6);
    for (let i = 0, k = 0; i < iboN; i++) { const v = i * 4; a[k++] = v; a[k++] = v + 1; a[k++] = v + 2; a[k++] = v; a[k++] = v + 2; a[k++] = v + 3; }
    gl.bindVertexArray(null); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, a, gl.STATIC_DRAW);
  }
  function upload(o, data) {
    if (!data.length) { if (o) { gl.deleteBuffer(o.b); gl.deleteVertexArray(o.v); } return null; }
    const q = data.length / 64; growIbo(q);
    if (!o) {
      o = { b: gl.createBuffer(), v: gl.createVertexArray() }; gl.bindVertexArray(o.v); gl.bindBuffer(gl.ARRAY_BUFFER, o.b);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.SHORT, false, 16, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.UNSIGNED_BYTE, false, 16, 8); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.UNSIGNED_BYTE, false, 16, 12);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
    } else { gl.bindVertexArray(null); gl.bindBuffer(gl.ARRAY_BUFFER, o.b); }
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); gl.bindVertexArray(null); o.n = q * 6; return o;
  }
  const mul = (a, b, o) => { o = o || new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
  const trs = (x, y, z, ry, rx, rz) => { const a = Math.cos(ry), b = Math.sin(ry), c = Math.cos(rx || 0), d = Math.sin(rx || 0), e = Math.cos(rz || 0), f = Math.sin(rz || 0); return new Float32Array([a * e + b * d * f, c * f, -b * e + a * d * f, 0, -a * f + b * d * e, c * e, b * f + a * d * e, 0, b * c, -d, a * c, 0, x, y, z, 1]); };

  /* ================= состояние ================= */
  let kitSay = false, W = null, S = null, pl = null, mobs = [], parts = [], state = 'off', mode = 'adv', raf = 0, last = 0, clock = 0, scale = 1, dist = 4, queue = [], urgent = new Set();
  let keys = {}, joy = null, look = null, digging = false, hold = false, dig = null, digCd = 0, target = null, aim = null, dirty = false, saveT = 0, hudT = 0, nightSaid = false, fps = { n: 0, t: 0 }, swing = 0, eyeOff = 0, tapJump = 0, digNew = false, digOff = false, bob = 0, msgT = 0, ambT = 5, shown = {}, ready = false, VP, day = 1, tab = 'bag', placeCd = 0, chip = 'all', boxKey = null, moveN = 0;
  const creative = () => mode === 'work', cnt = id => S.inv[id] || 0;
  const cells = (id, n) => { S.inv[id] = cnt(id) + n; if (S.inv[id] <= 0) delete S.inv[id]; dirty = true; shown.bar = ''; };

  function newState(seed) { return { v: 1, seed, inv: {}, bar: Array(SLOTS).fill(0), sel: 0, tool: 0, time: .08, hp: 10, en: 10, home: null, q: 0, st: { got: {}, made: {}, placed: 0 }, sapl: [], beacon: null, edits: {} }; }
  function begin(m, fresh) {
    mode = m; let s = fresh ? null : api.load(KEY[m]); const isNew = !s || s.v !== 1;
    if (isNew) { s = newState(Math.random() * 2147483647 | 0); if (m === 'work') { s.bar = [B.BRICK, B.PLANK, B.DOORW, B.WINDOW, B.TORCH, B.S_ROOF]; s.time = .2; } }
    S = s; S.eq = S.eq || {}; S.box = S.box || {}; const kit = m === 'adv' && !S.kit; // старым мирам набор тоже достаётся один раз
    if (kit) { S.kit = 1; for (const [i, n] of [[B.DOORW, 1], [B.TORCH, 6], [B.WINDOW, 2], [B.PLANK, 16], [I.BREAD, 3], [I.HAT, 1]]) S.inv[i] = (S.inv[i] || 0) + n; [B.TORCH, B.DOORW, B.PLANK, I.BREAD].forEach(i => { const k = S.bar.findIndex(b => !b); if (k >= 0 && !S.bar.includes(i)) S.bar[k] = i; }); kitSay = true; }
    W = new G.World(S.seed, S.edits); W.onEdit = edited;
    const sp = W.spawn(); if (!S.home) S.home = [sp.x, sp.y, sp.z]; const p = S.p || [sp.x, sp.y, sp.z, .6, -.05];
    pl = { x: p[0], y: p[1], z: p[2], yaw: p[3], pitch: p[4], vx: 0, vy: 0, vz: 0, w: .3, h: 1.7, ground: false, fly: !!S.fly && creative(), air: 10, fall: p[1], hurt: 0, kx: 0, kz: 0 };
    mobs = []; parts = []; urgent.clear(); queue = []; keys = {}; joy = look = null; digging = hold = digOff = false; tapJump = 0; dig = null; ready = false; nightSaid = false; shown = {}; scale = 1; dist = opt.dist; eyeOff = 0; msgT = 0; fps = { n: 0, t: 0, bad: 0 };
    if (!openLayer()) return;
    state = 'load'; last = performance.now(); raf = requestAnimationFrame(frame);
  }
  function save() {
    if (!S || !W || state === 'off') return; S.p = [pl.x, pl.y, pl.z, pl.yaw, pl.pitch].map(v => Math.round(v * 1000) / 1000); S.fly = pl.fly; S.edits = W.packEdits();
    try { localStorage.setItem(KEY[mode], JSON.stringify(S)); dirty = false; } catch (e) { say(t('nosave'), true); } saveT = 0;
  }

  /* ================= экран игры ================= */
  const $ = id => layer.querySelector('#' + id);
  const ICO = {
    dig: '<svg viewBox="0 0 48 48"><path d="M10 40 30 16" stroke="currentColor" stroke-width="6" stroke-linecap="round"/><path d="M21 7c14 0 22 8 22 22l-8 1c0-9-5-14-14-15z" fill="currentColor"/></svg>',
    put: '<svg viewBox="0 0 48 48"><path d="M24 5 42 14v20L24 43 6 34V14z" fill="none" stroke="currentColor" stroke-width="4" stroke-linejoin="round"/><path d="M6 14l18 9 18-9M24 23v20" fill="none" stroke="currentColor" stroke-width="4"/></svg>',
    jump: '<svg viewBox="0 0 48 48"><path d="M24 40V12M11 24 24 10l13 14" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    bag: '<svg viewBox="0 0 48 48"><path d="M19 9a5 5 0 0 1 10 0" fill="none" stroke="currentColor" stroke-width="3.5"/><path d="M12 20a12 12 0 0 1 24 0v21a3 3 0 0 1-3 3H15a3 3 0 0 1-3-3z" fill="currentColor"/><rect x="5" y="25" width="5" height="14" rx="2.5" fill="currentColor"/><rect x="38" y="25" width="5" height="14" rx="2.5" fill="currentColor"/><path d="M17 20h14M17 29h14v9H17zM24 29v4" fill="none" stroke="#1a1238" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    fly: '<svg viewBox="0 0 48 48"><path d="M4 26c10-2 14-12 20-12s10 10 20 12c-8 4-14 2-20 8-6-6-12-4-20-8z" fill="currentColor"/></svg>'
  };
  function openLayer() {
    layer = document.createElement('div'); layer.id = 'gems'; layer.setAttribute('translate', 'no'); layer.className = (TOUCH ? 'touch ' : '') + mode;
    layer.innerHTML = `<canvas id="gmc" aria-label="${t('title')}"></canvas><div class="gmwater" id="gmwater"></div><div class="gmhurt" id="gmhurt"></div>
      <div class="gmaim" id="gmaim"><svg viewBox="0 0 60 60"><circle cx="30" cy="30" r="22" pathLength="100"/></svg><i></i></div>
      <div class="gmtop"><div class="gmbars" id="gmbars"></div><div class="gmbtns"><button id="gmfly" aria-label="${t('fly')}">${ICO.fly}<kbd></kbd></button><button id="gmbag" aria-label="${t('bag')}">${ICO.bag}<kbd></kbd></button><button id="gmset" aria-label="${t('set')}">${GEAR}<kbd></kbd></button><button id="gmpause" aria-label="${t('pause')}"><svg viewBox="0 0 48 48"><path d="M16 11v26M32 11v26" stroke="currentColor" stroke-width="7" stroke-linecap="round"/></svg><kbd>Esc</kbd></button></div></div>
      <button class="gmquest" id="gmquest"></button><div class="gmhome" id="gmhome"><i>▲</i><span></span></div><div class="gmmsg" id="gmmsg" role="status"></div><div class="gmgot" id="gmgot"></div><div class="gmfps" id="gmfps" hidden></div>
      <div class="gmjoy" id="gmjoy"><i></i></div>
      <div class="gmpad" id="gmpad"><button data-k="jump">${ICO.jump}<span>${t('jump')}</span></button><button data-k="put">${ICO.put}<span id="gmputl">${t('put')}</span></button><button data-k="down">${ICO.jump}<span>${t('down')}</span></button><button data-k="dig" class="big">${ICO.dig}<span>${t('dig')}</span></button></div>
      ${TOUCH ? '' : `<div class="gmhints" id="gmhints"></div><div class="gmclick" id="gmclick">${t('click')}</div>`}<div class="gmbar" id="gmbar"></div><div class="gmdlg" id="gmdlg"><div class="gmload"><b>${t('title')}</b><p>${t('load')}</p><div><i id="gmlp"></i></div></div></div>`;
    document.body.appendChild(layer); document.documentElement.classList.add('in3d'); cv = $('gmc');
    try { gl = cv.getContext('webgl2', { antialias: devicePixelRatio < 2, alpha: false, powerPreference: 'high-performance' }); } catch (e) { gl = null; }
    if (!gl) { closeLayer(); root.innerHTML = `<p class="note">${t('nogl')}</p>`; return false; }
    initGL(); cv.addEventListener('webglcontextlost', e => { e.preventDefault(); cancelAnimationFrame(raf); raf = 0; });
    cv.addEventListener('webglcontextrestored', () => { if (state === 'off') return; initGL(); for (const c of W.chunks.values()) { c.gs = c.gw = null; c.ok = false; } last = performance.now(); raf = requestAnimationFrame(frame); });
    if (TOUCH && layer.requestFullscreen) layer.requestFullscreen().catch(() => { });
    bind(); look2(); resize(); return true;
  }
  // подписи клавиш, размер и сторона кнопок по настройкам
  function look2() {
    if (!layer) return; for (const [id, a] of [['gmfly', 'fly'], ['gmbag', 'bag'], ['gmset', 'set']]) $(id).querySelector('kbd').textContent = cap(code(a));
    if (!TOUCH) $('gmhints').innerHTML = [[K('1') + '–' + K('6'), 'pick'], [KA('bag'), 'bag'], [KA('set'), 'set'], [K('Esc'), 'menu'], [K(t('lmb')), 'dig'], [K(t('rmb')), 'put'], [KA('hide'), 'kHide']].map(([k, l]) => `<div>${k}<span>${t(l)}</span></div>`).join('');
    layer.style.setProperty('--bs', opt.size); layer.classList.toggle('lefty', !!opt.left); $('gmfps').hidden = !opt.fps; dist = opt.dist; if (mg) mg.gain.value = opt.vol;
  }
  function closeLayer() { cancelAnimationFrame(raf); raf = 0; if (document.pointerLockElement) document.exitPointerLock(); if (document.fullscreenElement) document.exitFullscreen().catch(() => { }); if (gl) { const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } if (layer) layer.remove(); layer = gl = null; document.documentElement.classList.remove('in3d'); dispatchEvent(new Event('in3d')); }
  function leave() { if (state === 'off') return; save(); state = 'off'; closeLayer(); W = S = null; menu(); }
  function resize() { if (!layer) return; const w = layer.clientWidth, h = layer.clientHeight, r = Math.min(devicePixelRatio || 1, TOUCH ? 1.6 : 2) * scale; cv.width = Math.max(2, w * r | 0); cv.height = Math.max(2, h * r | 0); }
  const say = (m, long) => { const e = layer && $('gmmsg'); if (!e) return; e.textContent = m; e.classList.add('on'); msgT = long ? 5 : 2.4; };
  const got = (id, n) => { if (!layer) return; const e = document.createElement('div'); e.innerHTML = `<img alt="" src="${A.icon(id)}">+${n} ${nm(id)}`; $('gmgot').appendChild(e); setTimeout(() => e.remove(), 1700); while ($('gmgot').children.length > 4) $('gmgot').firstChild.remove(); };

  /* ---------- звук ---------- */
  let ac = null, nb = null, mg = null;
  const sndOn = () => opt.sound && !(Ladya.voice && Ladya.voice.isMuted());
  function audio() { if (!sndOn()) return null; try { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); mg = ac.createGain(); mg.gain.value = opt.vol; mg.connect(ac.destination); } if (ac.state === 'suspended') ac.resume(); if (!nb) { nb = ac.createBuffer(1, ac.sampleRate * .5, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } } catch (e) { return null; } return ac; }
  function noise(f, q, d, v) { const a = audio(); if (!a) return; const s = a.createBufferSource(), b = a.createBiquadFilter(), g = a.createGain(), n = a.currentTime; s.buffer = nb; b.type = 'bandpass'; b.frequency.value = f * (.9 + Math.random() * .2); b.Q.value = q; g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(.001, n + d); s.connect(b); b.connect(g); g.connect(mg); s.start(n, Math.random() * .2, d); }
  function tone(f, d, type, v, f2, at) { const a = audio(); if (!a) return; const n = a.currentTime + (at || 0), o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.setValueAtTime(f, n); if (f2) o.frequency.exponentialRampToValueAtTime(f2, n + d); g.gain.setValueAtTime(.0001, n); g.gain.exponentialRampToValueAtTime(v, n + .012); g.gain.exponentialRampToValueAtTime(.0001, n + d); o.connect(g); g.connect(mg); o.start(n); o.stop(n + d + .02); }
  const SND = { stone: v => { noise(1500, 1.5, .09, .5 * v); tone(260, .06, 'triangle', .1 * v, 150); }, wood: v => { noise(600, 2, .1, .6 * v); tone(190, .08, 'triangle', .16 * v, 120); }, soil: v => noise(380, .8, .13, .8 * v), leaf: v => noise(3200, .7, .12, .3 * v), glass: v => { tone(1900, .16, 'sine', .08 * v, 1400); tone(2600, .1, 'sine', .05 * v); } };
  const snd = (id, v) => { const f = SND[D[id] && D[id].s]; if (f) f(v || 1); };
  const chime = () => [523, 659, 784].forEach((f, i) => tone(f, .35, 'triangle', .1, 0, i * .09));

  /* ================= столкновения ================= */
  const AX = ['x', 'y', 'z'];
  function hits(e, x, y, z) {
    let best = 0; const x0 = x - e.w, x1 = x + e.w, z0 = z - e.w, z1 = z + e.w;
    // забор выше своего блока, поэтому смотрим и на блок ниже
    for (let a = Math.floor(x0); a <= Math.floor(x1 - 1e-6); a++) for (let c = Math.floor(z0); c <= Math.floor(z1 - 1e-6); c++) for (let b = Math.floor(y) - 1; b <= Math.floor(y + e.h - 1e-6); b++) {
      const id = W.get(a, b, c), d = D[id]; if (!d || !d.solid || (b + 1.5 < y)) continue;
      if (d.op) { if (y < b + 1 - 1e-6) best = Math.max(best, b + 1); continue; }
      for (const q of G.colBoxes(id, (u, v, w) => W.get(a + u, b + v, c + w))) if (y < b + q[4] / 16 - 1e-6 && y + e.h > b + q[1] / 16 + 1e-6 && x1 > a + q[0] / 16 + 1e-6 && x0 < a + q[3] / 16 - 1e-6 && z1 > c + q[2] / 16 + 1e-6 && z0 < c + q[5] / 16 - 1e-6) best = Math.max(best, b + q[4] / 16);
    }
    return best;
  }
  function slide(e, ax, d) {
    if (!d) return false; const n = Math.ceil(Math.abs(d) / .2), q = d / n;
    for (let i = 0; i < n; i++) {
      const p = [e.x, e.y, e.z]; p[ax] += q; const h = hits(e, ...p);
      if (h) {
        if (ax === 1) { if (q < 0) e.y = Math.max(h, Math.min(e.y, h + .2)); e.vy = 0; }
        else { // подойти вплотную
          let lo = 0, hi = 1; for (let k = 0; k < 6; k++) { const m = (lo + hi) / 2, r = [e.x, e.y, e.z]; r[ax] += q * m; hits(e, ...r) ? hi = m : lo = m; } e[AX[ax]] += q * lo;
        }
        return true;
      }
      e[AX[ax]] = p[ax];
    }
    return false;
  }
  function walk(e, dx, dz, climb) {
    let hit = false;
    for (const [ax, d] of [[0, dx], [2, dz]]) {
      const y0 = e.y, p0 = e[AX[ax]]; if (!slide(e, ax, d)) continue;
      const rest = d - (e[AX[ax]] - p0); let ok = false;
      if (e.ground && climb) {
        for (const up of climb > .6 ? [.5, 1] : [.5]) if (!hits(e, e.x, y0 + up + .01, e.z)) { const p = [e.x, y0 + up + .01, e.z]; p[ax] += Math.sign(d) * Math.max(Math.abs(rest), .06); if (!hits(e, ...p)) { e.x = p[0]; e.y = y0 + up + .001; e.z = p[2]; ok = true; if (e === pl) eyeOff -= up; break; } }
      }
      if (!ok) hit = true;
    }
    return hit;
  }

  /* ================= взгляд и действия ================= */
  const eyeY = () => pl.y + 1.52 + eyeOff;
  const dir = () => { const c = Math.cos(pl.pitch); return [-Math.sin(pl.yaw) * c, Math.sin(pl.pitch), -Math.cos(pl.yaw) * c]; };
  function ray(max) {
    const o = [pl.x, eyeY(), pl.z], d = dir(), c = o.map(Math.floor), st = d.map(v => v > 0 ? 1 : -1), td = d.map(v => Math.abs(1 / (v || 1e-9))), tm = o.map((v, i) => (d[i] > 0 ? c[i] + 1 - v : v - c[i]) * td[i]); let tt = 0, n = [0, 0, 0];
    while (tt <= max) {
      const id = W.get(...c), ex = Math.min(...tm);
      if (id && id !== B.WATER) {
        if (D[id].op || D[id].cross || D[id].leaf) return { c, n, id, d: tt };
        const pad = D[id].solid ? 0 : 1; let hit = null, hd = max; // по мелочи вроде фонарика попасть чуть легче
        for (const q of G.boxes(id, (u, v, w) => W.get(c[0] + u, c[1] + v, c[2] + w))) {
          let a = 0, b = hd, m = null, ok = true;
          for (let i = 0; i < 3 && ok; i++) { const k = 1 / (d[i] || 1e-9), u = (c[i] + (q[i] - pad) / 16 - o[i]) * k, v = (c[i] + (q[i + 3] + pad) / 16 - o[i]) * k, lo = Math.min(u, v); if (lo > a) { a = lo; m = [0, 0, 0]; m[i] = -st[i]; } b = Math.min(b, Math.max(u, v)); if (a > b) ok = false; }
          if (ok) { hit = { c, n: m || n, id, d: a }; hd = a; }
        }
        if (hit) return hit;
      }
      const i = tm[0] < tm[1] ? (tm[0] < tm[2] ? 0 : 2) : tm[1] < tm[2] ? 1 : 2; tt = tm[i]; tm[i] += td[i]; c[i] += st[i]; n = [0, 0, 0]; n[i] = -st[i];
    }
    return null;
  }
  function aimMob(max) {
    const o = [pl.x, eyeY(), pl.z], d = dir(); let best = null, bd = max;
    for (const m of mobs) {
      const r = m.w + .18, lo = [m.x - r, m.y - .1, m.z - r], hi = [m.x + r, m.y + m.h + .15, m.z + r]; let a = 0, b = bd, ok = true;
      for (let i = 0; i < 3; i++) { const q = 1 / (d[i] || 1e-9), u = (lo[i] - o[i]) * q, v = (hi[i] - o[i]) * q; a = Math.max(a, Math.min(u, v)); b = Math.min(b, Math.max(u, v)); if (a > b) { ok = false; break; } }
      if (ok) { best = m; bd = a; }
    }
    return best;
  }
  const facing = () => ((Math.round(pl.yaw / (Math.PI / 2)) % 4) + 4) % 4, SIDE = [[0, 0, -1], [-1, 0, 0], [0, 0, 1], [1, 0, 0]], worn = k => S.eq[k] && (creative() || cnt(S.eq[k])) ? S.eq[k] : 0;
  const near = (x, z) => [[x >> 4, z >> 4], [(x - 1) >> 4, z >> 4], [(x + 1) >> 4, z >> 4], [x >> 4, (z - 1) >> 4], [x >> 4, (z + 1) >> 4]];
  function edited(x, y, z) { // сразу перестроить свой участок, остальные, куда доходит свет, чуть позже
    for (const [a, b] of near(x, z)) urgent.add(G.key(a, b));
    for (let a = (x - 10) >> 4; a <= (x + 10) >> 4; a++) for (let b = (z - 10) >> 4; b <= (z + 10) >> 4; b++) { const c = W.chunk(a, b); if (c) c.ok = false; } dirty = true;
  }
  const COL = { soil: '#8d6049', stone: '#8b86a6', wood: '#c98f58', leaf: '#46b78f', glass: '#c9f2f7' };
  function burst(x, y, z, col, n, sp) { for (let i = 0; i < n && parts.length < 90; i++) parts.push({ x: x + Math.random() * .7 - .35, y: y + Math.random() * .7 - .35, z: z + Math.random() * .7 - .35, vx: (Math.random() - .5) * sp, vy: Math.random() * sp * .9, vz: (Math.random() - .5) * sp, s: .05 + Math.random() * .08, t: .5 + Math.random() * .4, c: col }); }
  function give(id, n) { if (creative()) return; cells(id, n); S.st.got[id] = (S.st.got[id] || 0) + n; got(id, n); autoBar(id); quests(); }
  function autoBar(id) { if ((D[id] || G.FOOD[id]) && !S.bar.includes(id)) { const i = S.bar.findIndex(b => !b || !cnt(b)); if (i >= 0) S.bar[i] = id; shown.bar = ''; } }
  function breakAt(q) {
    const [x, y, z] = q.c, id = q.id, d = D[id]; if (id === B.BASE) return;
    W.set(x, y, z, 0); snd(id, 1); burst(x + .5, y + .5, z + .5, d.gem ? '#ffd84a' : id === B.RED ? '#d9694a' : id === B.SAND ? '#f4d9ae' : COL[d.s], 9, 3.4);
    if (d.d) give(d.d, d.n || 1);
    if (d.leaf && !creative()) { if (id === B.APRI && Math.random() < .55) give(I.APRICOT, 1); if (Math.random() < .14) give(B.SAPL, 1); }
    if (id === B.CHEST && !creative()) { say(t('loot'), true); chime(); [[I.BREAD, 2], [I.WOOL, 2], [[I.TURQ, I.AMBER, I.LAPIS, I.GARNET][Math.random() * 4 | 0], 2], [I.SPARK, 1]].forEach(v => give(...v)); }
    if (d.fam === 'door') for (const k of [1, -1]) { const o = W.get(x, y + k, z); if (D[o].fam === 'door' && D[o].base === d.base) { W.set(x, y + k, z, 0); break; } }
    if (id === B.BOX) { const k = q.c.join(), c = S.box[k]; if (c) { for (const i in c) cells(i, c[i]); delete S.box[k]; } }
    const pop = (a, b, c) => { const o = W.get(a, b, c); W.set(a, b, c, 0); if (D[o].d) give(D[o].d, 1); }; // то, что держалось за этот блок, падает в рюкзак
    const up = D[W.get(x, y + 1, z)]; if (up.cross || up.floor || (up.fam === 'lamp' && up.r === 4)) pop(x, y + 1, z);
    const dn = D[W.get(x, y - 1, z)]; if (dn.hang || (dn.fam === 'lamp' && dn.r === 5)) pop(x, y - 1, z);
    SIDE.forEach((v, r) => { const o = D[W.get(x - v[0], y, z - v[2])]; if ((o.fam === 'lamp' || o.fam === 'ladder') && o.r === r) pop(x - v[0], y, z - v[2]); });
    if (S.beacon && S.beacon.join() === q.c.join()) S.beacon = null;
    W.flow(x, y, z); if (!creative()) S.en = Math.max(0, S.en - .012);
  }
  const context = () => { // что сделает кнопка «Поставить»
    if (aim && aim.k === 'saiga') return 'comb'; const id = target && target.id;
    if (id === B.DOOR || id === B.DOOR_O || (id && D[id].fam === 'door') || (id === B.BOX && !creative())) return 'use'; if (id === B.BED) return 'sleep'; const h = S.bar[S.sel]; return G.FOOD[h] && (creative() || cnt(h)) ? 'eat' : 'put';
  };
  function use() {
    if (state !== 'play' || placeCd > 0) return; placeCd = .24; const c = context();
    if (c === 'comb') { if (aim.wool > 0) { say(t('wool')); return; } aim.wool = 90; give(I.WOOL, 2); snd(B.LEAF, 1); tone(430, .2, 'triangle', .08, 560); burst(aim.x, aim.y + .9, aim.z, '#f7e9d0', 8, 2); return; }
    if (c === 'use' && target.id === B.BOX) { boxKey = target.c.join(); tone(260, .12, 'triangle', .1, 340); bag('box'); return; }
    if (c === 'use' && D[target.id].fam === 'door') { // обе половины вместе; закрыть нельзя, пока кто-то стоит в проёме
      const [x, y, z] = target.c, d = D[target.id], to = d.base + (d.r ^ 2), pt = [0]; for (const k of [1, -1]) { const o = D[W.get(x, y + k, z)]; if (pt.length < 2 && o.fam === 'door' && o.base === d.base) pt.push(k); }
      if (pt.some(k => blocked(to, x, y + k, z))) return; for (const k of pt) W.set(x, y + k, z, to); noise(500, 3, .16, .4); tone(d.r < 2 ? 210 : 170, .14, 'triangle', .08, d.r < 2 ? 260 : 120); return;
    }
    if (c === 'use') { const [x, y, z] = target.c, to = target.id === B.DOOR ? B.DOOR_O : B.DOOR; if (to === B.DOOR && inside(x, y, z)) return; for (const k of [0, 1, -1]) if (W.get(x, y + k, z) === target.id && !(to === B.DOOR && inside(x, y + k, z))) W.set(x, y + k, z, to); noise(500, 3, .16, .4); return; }
    if (c === 'sleep') { S.home = [target.c[0] + .5, target.c[1] + .51, target.c[2] + .5]; dirty = true; if (night()) { S.time = .04; S.hp = 10; mobs = mobs.filter(m => !m.foe); nightSaid = false; say(t('slept'), true); chime(); layer.classList.add('sleep'); setTimeout(() => layer && layer.classList.remove('sleep'), 700); } else say(t('day'), true); return; }
    const h = S.bar[S.sel];
    if (c === 'eat') { if (creative()) return; if (S.en >= 10 && S.hp >= 10) { say(t('full')); return; } cells(h, -1); S.en = Math.min(10, S.en + G.FOOD[h]); S.hp = Math.min(10, S.hp + (h === I.TEA ? 5 : .5)); noise(900, 2, .1, .4); setTimeout(() => noise(800, 2, .1, .4), 130); return; }
    if (!h || (!creative() && !cnt(h))) { say(t('noitem')); return; } if (!target || !D[h]) return;
    let [x, y, z] = target.c; const full = { [B.H_PLANK]: B.PLANK, [B.H_POLISH]: B.POLISH, [B.H_BRICK]: B.BRICK }[h]; let id = h;
    if (full && target.id === h && target.n[1] === 1) id = full; else if (!D[target.id].cross) { x += target.n[0]; y += target.n[1]; z += target.n[2]; }
    const was = W.get(x, y, z); if (was && was !== B.WATER && !D[was].cross && id !== full) return; const n = D[target.id].cross ? [0, 1, 0] : target.n, fam = D[h].fam; id = id === h ? G.oriented(h, facing(), n) : id;
    if (!id) { say(t('wall')); return; } if (D[id].hang && n[1] !== -1) { say(t('roof')); return; } if (D[id].solid && blocked(id, x, y, z)) return;
    if (D[id].floor && !D[W.get(x, y - 1, z)].solid) return;
    if (fam === 'door') { const o = W.get(x, y + 1, z); if (o && !D[o].cross || y > H - 4) { say(t('high')); return; } if (blocked(id, x, y + 1, z)) return; if (o && D[o].d) give(D[o].d, 1); W.set(x, y + 1, z, id); }
    if (D[id].cross && !D[W.get(x, y - 1, z)].op) return; if (was && D[was].cross && D[was].d) give(D[was].d, 1);
    if (!W.set(x, y, z, id)) return; if (!creative()) cells(h, -1); S.st.placed++; snd(id, .8); swing = 1;
    if (id === B.SAPL) S.sapl.push([x, y, z, 50 + Math.random() * 60]);
    if (id === B.BEACON) { S.beacon = [x, y, z]; if (!creative()) win(); else chime(); } quests();
  }
  // мешает ли кто-нибудь поставить сюда блок (с учётом его формы)
  const blocked = (id, x, y, z) => { const b = G.colBoxes(id, (u, v, w) => W.get(x + u, y + v, z + w)); return !!b && [pl, ...mobs].some(e => b.some(q => e.x + e.w > x + q[0] / 16 + .001 && e.x - e.w < x + q[3] / 16 - .001 && e.z + e.w > z + q[2] / 16 + .001 && e.z - e.w < z + q[5] / 16 - .001 && e.y + e.h > y + q[1] / 16 + .001 && e.y < y + q[4] / 16 - .001)); };
  const inside = (x, y, z) => [pl, ...mobs].some(e => e.x + e.w > x && e.x - e.w < x + 1 && e.z + e.w > z && e.z - e.w < z + 1 && e.y + e.h > y && e.y < y + 1);
  function digStep(dt) {
    digCd -= dt; const on = digging && state === 'play'; if (on) swing = Math.max(swing, .35);
    if (!on) { dig = null; return; }
    if (aim && aim.foe) { if (digCd <= 0) { digCd = .42; swing = 1; hitMob(aim); } dig = null; return; }
    if (aim && !target) return; if (!target || target.id === B.BASE) { dig = null; return; }
    if (creative()) { if (digCd <= 0) { digCd = .22; breakAt(target); } return; }
    const d = D[target.id], k = target.c.join(); if (!dig || dig.k !== k) dig = { k, p: 0, s: 0 };
    if (S.tool < d.l) { if (digCd <= 0) { digCd = 1.2; say(t('need') + ' ' + nm('t' + d.l)); tone(150, .1, 'square', .04, 110); } dig.p = 0; return; }
    dig.p += dt * SPEED[S.tool] / d.h * (S.en <= 0 ? .5 : 1); dig.s -= dt; if (dig.s <= 0) { dig.s = .2; snd(target.id, .35); burst(target.c[0] + .5 + target.n[0] * .55, target.c[1] + .5 + target.n[1] * .55, target.c[2] + .5 + target.n[2] * .55, COL[d.s], 2, 1.6); }
    if (dig.p >= 1) { breakAt(target); dig = null; }
  }

  /* ================= существа ================= */
  const KIND = { saiga: { w: .4, h: 1.15, sp: 1.3 }, jerboa: { w: .2, h: .5, sp: 2.6 }, keklik: { w: .2, h: .5, sp: 1.5 }, dust: { w: .35, h: 1.3, sp: 2.5, foe: 1, hp: 3 }, geode: { w: .4, h: .7, sp: 1.3, foe: 1, hp: 5 } };
  const night = () => S.time > .66 && S.time < .97;
  function spawnMob() {
    const a = Math.random() * 6.28, r = 14 + Math.random() * 20, x = Math.floor(pl.x + Math.cos(a) * r), z = Math.floor(pl.z + Math.sin(a) * r); if (!W.has(x, z)) return;
    const foes = mobs.filter(m => m.foe).length, calm = mobs.length - foes, hostile = !creative() && !opt.peace, put = (k, y) => mobs.push(Object.assign({ k, x: x + .5, y, z: z + .5, vx: 0, vy: 0, vz: 0, yaw: a, turn: a, t: 0, go: 0, wool: 0, ph: Math.random() * 9, hurt: 0, ground: false }, KIND[k]));
    let y = H - 2; while (y > 1 && !G.solidH(W.get(x, y, z))) { if (W.get(x, y, z) === B.WATER) { y = 0; break; } y--; }
    if (y > 1) {
      const id = W.get(x, y, z), lt = W.light(x, y + 1, z);
      if (hostile && night() && foes < 3 && lt[1] < 3 && lt[0] > 5) { put('dust', y + 1); return; }
      if (calm < 7 && !night()) { if (id === B.STEPPE) put(Math.random() < .55 ? 'saiga' : 'jerboa', y + 1); else if (id === B.MEADOW) put(Math.random() < .4 ? 'saiga' : 'keklik', y + 1); else if (id === B.SAND || id === B.RED) put('jerboa', y + 1); }
    }
    if (hostile && foes < 3 && pl.y < 30 && W.light(Math.floor(pl.x), Math.floor(pl.y + 1), Math.floor(pl.z))[0] < 4) { const y0 = Math.floor(pl.y) + (Math.random() * 7 | 0) - 3; if (y0 > 1 && !W.get(x, y0, z) && !W.get(x, y0 + 1, z) && D[W.get(x, y0 - 1, z)].op) { const l = W.light(x, y0, z); if (l[0] < 3 && l[1] < 4) put('geode', y0); } }
  }
  function hitMob(m) { m.hp -= Math.max(1 + S.tool * .5, worn('arm') ? G.GEAR[worn('arm')].dmg : 0); m.hurt = .3; const dx = m.x - pl.x, dz = m.z - pl.z, q = Math.hypot(dx, dz) || 1; m.vx = dx / q * 7; m.vz = dz / q * 7; m.vy = 4; noise(700, 1, .12, .6); burst(m.x, m.y + .7, m.z, m.k === 'dust' ? '#b98cff' : '#8ff0e2', 5, 3); if (m.hp <= 0) { mobs.splice(mobs.indexOf(m), 1); burst(m.x, m.y + .7, m.z, m.k === 'dust' ? '#e6b8ff' : '#8b86a6', 16, 5); tone(500, .3, 'sine', .1, 1200); if (m.k === 'dust') give(I.SPARK, 1 + (Math.random() < .3 ? 1 : 0)); else give([I.TURQ, I.COPPER, I.SMOL, I.LAPIS][Math.random() * 4 | 0], 2); } }
  const armor = () => ['head', 'body', 'feet'].reduce((a, k) => a + (worn(k) ? G.GEAR[worn(k)].def : 0), 0);
  function hurt(n, dx, dz, raw) { if (creative() || pl.hurt > 0 || state !== 'play') return; S.hp -= raw ? n : n * (1 - armor()); pl.hurt = .7; if (dx !== undefined) { pl.kx = dx * 6; pl.kz = dz * 6; pl.vy = Math.max(pl.vy, 4); } tone(200, .2, 'sawtooth', .08, 110); $('gmhurt').classList.remove('on'); void $('gmhurt').offsetWidth; $('gmhurt').classList.add('on'); if (S.hp <= 0) die(); }
  function mobStep(m, dt) {
    m.t += dt; m.ph += dt * Math.hypot(m.vx, m.vz) * 3.2; m.hurt = Math.max(0, m.hurt - dt); m.wool = Math.max(0, m.wool - dt); const dx = pl.x - m.x, dz = pl.z - m.z, q = Math.hypot(dx, dz), bx = Math.floor(m.x), by = Math.floor(m.y + .3), bz = Math.floor(m.z);
    if (q > 52 || !W.has(bx, bz) || m.y < 0) return false; const lt = W.light(bx, by, bz);
    let sp = 0;
    if (m.foe) {
      if (m.k === 'dust' && !night()) { m.hp -= dt * 2; if (Math.random() < dt * 8) burst(m.x, m.y + .6, m.z, '#b98cff', 1, 1); if (m.hp <= 0) return false; }
      const scared = m.k === 'dust' && lt[1] >= 5; if (q < 18 && Math.abs(pl.y - m.y) < 7) { m.turn = Math.atan2(-dx, -dz) + (scared ? Math.PI : 0); sp = m.sp; } else { m.go -= dt; if (m.go < 0) { m.go = 2; m.turn = Math.random() * 6.28; } sp = m.sp * .4; }
      if (!scared && q < m.w + .85 && Math.abs(pl.y - m.y) < 1.5 && m.hurt <= 0) hurt(m.k === 'dust' ? 1.5 : 2, dx / (q || 1), dz / (q || 1));
    } else {
      m.go -= dt; if (m.go < 0) { m.go = 1.5 + Math.random() * 4; m.turn = Math.random() * 6.28; m.run = Math.random() < .55; }
      if (q < 4.5 && m.k !== 'saiga') { m.turn = Math.atan2(dx, dz); m.run = true; m.go = 1.2; } sp = m.run ? m.sp * (q < 5 && m.k !== 'saiga' ? 1.7 : 1) : 0; if (m.k === 'saiga' && q < 2.4) { sp = 0; m.turn = Math.atan2(-dx, -dz); }
    }
    let da = ((m.turn - m.yaw + Math.PI) % 6.2832 + 6.2832) % 6.2832 - Math.PI; m.yaw += clamp(da, -dt * 5, dt * 5);
    if (m.hurt <= 0) { const k = 1 - Math.exp(-dt * 8); m.vx = lerp(m.vx, -Math.sin(m.yaw) * sp, k); m.vz = lerp(m.vz, -Math.cos(m.yaw) * sp, k); }
    const wet = W.get(bx, by, bz) === B.WATER; m.vy = wet ? Math.min(m.vy + dt * 14, 1.6) : Math.max(m.vy - dt * (m.k === 'dust' ? 12 : 24), -22);
    if (m.k === 'jerboa' && m.ground && sp && !wet) m.vy = 4.4;
    if (walk(m, m.vx * dt, m.vz * dt, 0) && m.ground) { if (sp) m.vy = 7.6; if (!m.foe && Math.random() < dt * 2) m.turn += 2; }
    const down = m.vy < 0; m.ground = slide(m, 1, m.vy * dt) && down; return true;
  }

  /* ================= шаг игры ================= */
  function step(dt) {
    clock += dt; S.time = creative() && opt.day ? .3 : (S.time + dt / DAY) % 1; if (night()) { if (!nightSaid) { nightSaid = true; if (!creative() && !opt.peace) say(t('night'), true); } } else nightSaid = false;
    placeCd -= dt; pl.hurt = Math.max(0, pl.hurt - dt); swing = Math.max(0, swing - dt * 4); eyeOff *= Math.exp(-dt * 14); if (hold && placeCd <= 0 && context() === 'put') use();
    const bx = Math.floor(pl.x), bz = Math.floor(pl.z), feet = W.get(bx, Math.floor(pl.y + .35), bz) === B.WATER, head = W.get(bx, Math.floor(eyeY()), bz) === B.WATER;
    let mx = (keys.right ? 1 : 0) - (keys.left ? 1 : 0), mz = (keys.fwd ? 1 : 0) - (keys.back ? 1 : 0); if (joy) { mx = joy.x; mz = -joy.y; }
    const len = Math.hypot(mx, mz); if (len > 1) { mx /= len; mz /= len; }
    tapJump -= dt; const run = keys.run || (joy && len > .92), jump = keys.jump || tapJump > 0, fast = run && mz > .3 && S.en > 0;
    let sp = pl.fly ? (run ? 15 : 9) : feet ? 2.6 : (fast ? 5.8 : 4.1) * (worn('feet') ? 1.18 : 1); const s = Math.sin(pl.yaw), c = Math.cos(pl.yaw), tx = (mx * c - mz * s) * sp, tz = (-mx * s - mz * c) * sp, k = 1 - Math.exp(-dt * (pl.ground || pl.fly ? 14 : 5));
    pl.vx = lerp(pl.vx, tx, k); pl.vz = lerp(pl.vz, tz, k); pl.kx *= Math.exp(-dt * 6); pl.kz *= Math.exp(-dt * 6);
    if (pl.fly) { const v = (jump ? 1 : 0) - (keys.down ? 1 : 0); pl.vy = lerp(pl.vy, v * 8, 1 - Math.exp(-dt * 10)); }
    else if (feet) { pl.vy = lerp(pl.vy, jump ? 3.4 : -1.4, 1 - Math.exp(-dt * 5)); if (jump && !head && (Math.abs(pl.vx) + Math.abs(pl.vz) > .2)) pl.vy = Math.max(pl.vy, 5.2); }
    else if (D[W.get(bx, Math.floor(pl.y + .1), bz)].climb || D[W.get(bx, Math.floor(pl.y + .9), bz)].climb) { pl.vy = lerp(pl.vy, jump || mz > .3 && pl.pitch > -.9 ? 3.2 : mz < -.3 || mz > .3 ? -2.6 : 0, 1 - Math.exp(-dt * 14)); pl.fall = pl.y; }
    else { pl.vy = Math.max(pl.vy - 25 * dt, -38); if (jump && !pl.ground && pl.vy < -1.6 && worn('back')) { pl.vy = -1.6; pl.fall = pl.y; pl.vx += -Math.sin(pl.yaw) * dt * 26; pl.vz += -Math.cos(pl.yaw) * dt * 26; } if (jump && pl.ground) { pl.vy = 8.3; pl.ground = false; tapJump = 0; S.en = Math.max(0, S.en - .01); } }
    if (W.has(bx, bz)) {
      walk(pl, (pl.vx + pl.kx) * dt, (pl.vz + pl.kz) * dt, pl.fly ? 0 : opt.step ? 1 : .5);
      const v = pl.vy, g0 = pl.ground; pl.ground = slide(pl, 1, v * dt) && v < 0; if (!pl.ground) pl.fall = Math.max(pl.fall, pl.y); if (feet || pl.fly) pl.fall = pl.y;
      if (pl.ground) { const f = pl.fall - pl.y; if (f > (worn('feet') ? 6.2 : 4.2)) hurt(Math.floor((f - 3.2) * (worn('feet') ? .5 : .8))); if (!g0 && f > .8) snd(W.get(bx, Math.floor(pl.y - .1), bz), .5); pl.fall = pl.y; if (pl.fly && keys.down) pl.fly = false; }
      if (pl.y < -4) { pl.y = H; pl.vy = 0; }
    }
    if (state !== 'play') return;
    const hv = Math.hypot(pl.vx, pl.vz), b0 = Math.floor(bob / Math.PI); if (pl.ground && hv > .5) { bob += dt * hv * 1.9; if (Math.floor(bob / Math.PI) !== b0) snd(W.get(bx, Math.floor(pl.y - .1), bz), .16); }
    if (!creative()) {
      S.en = Math.max(0, S.en - dt * (hv > 5 ? .035 : hv > .5 ? .014 : .006) * (worn('head') === I.HAT ? .6 : 1)); if (S.en > 4) S.hp = Math.min(10, S.hp + dt * (worn('charm') ? .4 : .16)); else if (S.en <= 0) S.hp = Math.max(2, S.hp - dt * .1); if (S.en < 2 && !shown.tired) { shown.tired = true; say(t('tired'), true); } if (S.en > 4) shown.tired = false;
      pl.air = head ? pl.air - dt : Math.min(10, pl.air + dt * 5); if (pl.air < 0) { pl.air = 1.2; hurt(1.5, undefined, undefined, true); }
    }
    aim = aimMob(4); target = ray(5.2); if (aim && target && target.d < Math.hypot(aim.x - pl.x, aim.y + .5 - eyeY(), aim.z - pl.z) - aim.w - .3) aim = null; digStep(dt); digNew = false; if (digOff) digging = digOff = false; if (state !== 'play') return;
    if (Math.random() < dt * .9) spawnMob(); mobs = mobs.filter(m => mobStep(m, dt)); if (state !== 'play') return;
    parts = parts.filter(p => { p.t -= dt; p.vy -= dt * 12; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; return p.t > 0; });
    for (const q of S.sapl) { q[3] -= dt; if (q[3] < 0 && W.has(q[0], q[2])) { q[3] = NaN; if (W.get(q[0], q[1], q[2]) === B.SAPL && !inside(q[0], q[1], q[2])) { W.set(q[0], q[1], q[2], 0); G.tree(Math.random() * 4 | 0, Math.random, (x, y, z, id) => { const c2 = W.get(q[0] + x, q[1] + y, q[2] + z); if (!c2 || D[c2].leaf || D[c2].cross) if (!inside(q[0] + x, q[1] + y, q[2] + z)) W.set(q[0] + x, q[1] + y, q[2] + z, id); }); say(t('grow')); chime(); } } } S.sapl = S.sapl.filter(q => q[3] === q[3]);
    ambT -= dt; if (ambT < 0) { ambT = 5 + Math.random() * 9; const sc = night() ? [220, 261.6, 293.7, 349.2] : [293.7, 349.2, 392, 440, 523.3]; const n = 2 + Math.random() * 3 | 0; for (let i = 0; i < n; i++) tone(sc[Math.random() * sc.length | 0], 1.6, 'sine', .03, 0, i * .38); }
    if (msgT > 0 && (msgT -= dt) <= 0) $('gmmsg').classList.remove('on');
    saveT += dt; if (saveT > 12 && dirty || saveT > 45) save();
  }
  function die() { S.hp = 0; state = 'dead'; stopInput(); dialog(`<h2>${t('dead')}</h2><p>${t('deadT')}</p><button class="btn main" data-a="again">${t('again')}</button>`); }
  function goHome() { const [x, y, z] = S.home; Object.assign(pl, { x, y, z, vx: 0, vy: 0, vz: 0, kx: 0, kz: 0, air: 10, fall: y, hurt: 1 }); S.hp = 10; S.en = Math.max(S.en, 6); mobs = []; state = 'load'; ready = false; $('gmdlg').innerHTML = `<div class="gmload"><b>${t('title')}</b><p>${t('load')}</p><div><i id="gmlp"></i></div></div>`; $('gmdlg').hidden = false; }

  /* ---------- задания ---------- */
  const g = (id) => S.st.got[id] || 0, QS = [['trunk', () => [g(B.TRUNK), 4]], ['plank', () => [S.st.made[B.PLANK] ? 1 : 0, 1]], ['t1', () => [S.tool, 1]], ['slate', () => [g(B.SLATE), 12]], ['t2', () => [S.tool, 2]], ['lamp', () => [S.st.made[B.LAMP] || S.st.made[B.TORCH] ? 1 : 0, 1]], ['build', () => [S.st.placed, 40]], ['bed', () => [S.st.made[B.BED] ? 1 : 0, 1]], ['t3', () => [S.tool, 3]], ['t4', () => [S.tool, 4]], ['gems', () => [[I.TURQ, I.AMBER, I.LAPIS, I.GARNET, I.MOON].filter(g).length, 5]], ['spark', () => [g(I.SPARK), 5]], ['beacon', () => [S.st.win ? 1 : 0, 1]]];
  function quests() { if (creative()) return; while (S.q < QS.length) { const [a, b] = QS[S.q][1](); if (a < b) break; say('✓ ' + t('done') + ' ' + L.quest(QS[S.q][0]), true); chime(); S.q++; } shown.q = ''; }
  function win() { S.st.win = 1; quests(); for (let i = 0; i < 5; i++) setTimeout(() => { if (layer && S) { burst(S.beacon ? S.beacon[0] + .5 : pl.x, pl.y + 3, S.beacon ? S.beacon[2] + .5 : pl.z, ['#ffd84a', '#ff8fb1', '#8ff0e2'][i % 3], 24, 9); chime(); } }, i * 400); const cheer = () => { if (state !== 'play') { if (layer) setTimeout(cheer, 1000); return; } state = 'pause'; stopInput(); dialog(`<h2>${t('win')}</h2><p>${t('winT')}</p><button class="btn main" data-a="resume">${t('resume')}</button>`); }; setTimeout(cheer, 2600); save(); }

  /* ================= показ ================= */
  const SKYC = { d: ['#4aa8e6', '#ffe6cc'], s: ['#6a5bb0', '#ff9270'], n: ['#120c2b', '#3a2a68'] };
  const mix3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
  let cur = null;
  function box(M, x, y, z, sx, sy, sz, col, rx, ry, rz) { const m = trs(x, y, z, ry || 0, rx || 0, rz || 0); for (let i = 0; i < 3; i++) { m[i] *= sx; m[4 + i] *= sy; m[8 + i] *= sz; } gl.uniformMatrix4fv(P2.u.m, false, mul(M, m)); const l = cur.l; gl.uniform4f(P2.u.col, col[0] * l[0], col[1] * l[1], col[2] * l[2], col[3] === undefined ? 1 : col[3]); gl.drawArrays(gl.TRIANGLES, 0, 36); }
  const C = {}; const hex = h => C[h] || (C[h] = rgb(h));
  function drawMob(m, cam) {
    const bx = Math.floor(m.x), by = Math.floor(m.y + .5), bz = Math.floor(m.z), lt = W.light(bx, by, bz), s = lt[0] / 10 * day, b = Math.max(lt[1] / 10, cur0.held * clamp(1 - Math.hypot(m.x - cam[0], m.z - cam[2]) / 9, 0, 1)); cur = { l: [Math.max(s, b * 1.05) + .07, Math.max(s, b * .85) + .07, Math.max(s, b * .6) + .09] }; if (m.hurt > 0) cur.l = [1.5, .6, .6];
    const d = Math.hypot(m.x - cam[0], m.z - cam[2]); gl.uniform4f(P2.u.fog, ...cur0.fog, sst(cur0.far * .55, cur0.far, d));
    const M = mul(VP, trs(m.x - cam[0], m.y - cam[1], m.z - cam[2], m.yaw)), sw = Math.sin(m.ph), mv = Math.min(1, Math.hypot(m.vx, m.vz)), q = (x, y, z, a, b2, c, col, rx, ry, rz) => box(M, x, y, z, a, b2, c, hex(col), rx, ry, rz);
    if (m.k === 'saiga') {
      const f = m.wool > 0 ? .78 : 1; q(0, .68, .05, .42 * f, .4 * f, .82, m.wool > 0 ? '#c98f58' : '#e8c491'); q(0, .55, .05, .34 * f, .2, .72, '#fbeedb'); q(0, .9, -.45, .2, .42, .2, '#dcb07a', -.5); q(0, 1.1, -.58, .24, .24, .3, '#e8c491'); q(0, 1.03, -.77, .2, .22, .16, '#c98f6b'); q(0, .95, -.83, .14, .1, .1, '#8a5a48');
      for (const k of [-1, 1]) { q(k * .07, 1.34, -.52, .05, .3, .05, '#ffcf7a', .3, 0, k * -.12); q(k * .17, 1.17, -.5, .12, .05, .08, '#dcb07a'); q(k * .121, 1.14, -.64, .02, .06, .06, '#1a1238'); for (const j of [-1, 1]) q(k * .14, .25, .05 + j * .3, .09, .5, .09, '#b98556', sw * .6 * mv * k * j); } q(0, .75, .5, .08, .14, .06, '#fbeedb');
    } else if (m.k === 'jerboa') {
      q(0, .24, 0, .24, .24, .3, '#e2b07c'); q(0, .2, -.02, .2, .14, .28, '#fff2df'); q(0, .36, -.17, .2, .19, .19, '#ecc08f'); q(0, .32, -.28, .06, .06, .06, '#ff8fa0');
      for (const k of [-1, 1]) { q(k * .09, .54, -.12, .11, .2, .04, '#d39c64', .3, 0, k * -.35); q(k * .09, .54, -.143, .06, .13, .02, '#ffb7a8', .3, 0, k * -.35); q(k * .101, .4, -.2, .02, .06, .06, '#1a1238'); q(k * .09, .1, .06, .06, .2, .16, '#c98f58', m.ground ? 0 : .7); } q(0, .32, .32, .035, .035, .46, '#c98f58', -.5); q(0, .46, .56, .09, .09, .14, '#1a1238', -.5); q(0, .5, .65, .07, .07, .07, '#ffffff', -.5);
    } else if (m.k === 'keklik') {
      q(0, .26, 0, .26, .24, .36, '#9aa3b5'); q(0, .24, -.12, .22, .2, .14, '#e6d3b4'); q(0, .45, -.16, .15, .17, .15, '#8b93a8'); q(0, .43, -.26, .05, .05, .09, '#e0392b'); q(0, .3, .22, .16, .06, .14, '#b5563c', -.3);
      for (const k of [-1, 1]) { q(k * .08, .48, -.18, .012, .05, .12, '#1a1238'); for (let j = 0; j < 3; j++) q(k * .135, .26, -.02 + j * .07, .01, .16, .03, j % 2 ? '#fff2df' : '#4a2c3a'); q(k * .06, .07, .02, .035, .14, .035, '#e0392b', sw * .7 * mv * k); }
    } else if (m.k === 'dust') {
      const u = clock * 2.6 + m.ph * .1, y = .75 + Math.sin(u) * .08; const o = cur.l; q(0, y, 0, .46, .5, .46, '#4b2f86', 0, u * .4); q(0, y - .36, 0, .26, .26, .26, '#6a45b5', 0, -u); cur.l = [1, 1, 1]; for (const k of [-1, 1]) q(k * .1, y + .06, -.31, .09, .14, .03, '#ffd84a', 0, 0, k * .3); cur.l = o.map(v => Math.max(v, .5));
      for (let i = 0; i < 9; i++) { const a = u * (1 + i % 3 * .3) + i * .7, r = .4 + (i % 3) * .1; q(Math.cos(a) * r, y - .5 + i * .12, Math.sin(a) * r, .11, .07, .11, i % 2 ? '#b98cff' : '#7d5bd0', a, a); }
    } else {
      const w = sw * .06; q(0, .3, 0, .7, .46, .8, '#79749a', 0, 0, w); q(0, .27, -.42, .4, .28, .16, '#5d5880'); const o = cur.l; cur.l = o.map(v => Math.max(v, .75)); [[-.18, .62, -.12, .3, '#8ff0e2'], [.14, .66, .02, .38, '#33c2b4'], [-.06, .6, .24, .28, '#b8fff4'], [.24, .55, .26, .2, '#33c2b4']].forEach(([x, y, z, h, c], i) => q(x, y, z, .13, h, .13, c, .3 * (z > 0 ? 1 : -1), i, -x)); for (const k of [-1, 1]) q(k * .1, .32, -.51, .07, .07, .02, '#ff8fb1'); cur.l = o; for (const k of [-1, 1]) for (const j of [-1, 1]) q(k * .27, .07, j * .27, .16, .14, .16, '#5d5880', sw * .5 * k * j);
    }
  }
  let cur0 = null;
  function draw() {
    const w = cv.width, h = cv.height, as = w / h, cam = [pl.x, eyeY() + (pl.ground && opt.bob ? Math.sin(bob) * .025 : 0), pl.z], d = dir(), r = [Math.cos(pl.yaw), 0, -Math.sin(pl.yaw)], u = [r[1] * d[2] - r[2] * d[1], r[2] * d[0] - r[0] * d[2], r[0] * d[1] - r[1] * d[0]];
    const ty = Math.min(1.05, Math.max(.66, .52 / as)) * opt.fov, far = dist * CS, n = .05, f = far * 2.2, V = new Float32Array([r[0], u[0], -d[0], 0, r[1], u[1], -d[1], 0, r[2], u[2], -d[2], 0, 0, 0, 0, 1]), PR = new Float32Array([1 / (ty * as), 0, 0, 0, 0, 1 / ty, 0, 0, 0, 0, -(f + n) / (f - n), -1, 0, 0, -2 * f * n / (f - n), 0]); VP = mul(PR, V);
    const T = S.time, an = T < .65 ? T / .65 * Math.PI : Math.PI + (T - .65) / .35 * Math.PI, sy = Math.sin(an), sun = [Math.cos(an) * .96, sy * .96, .28]; const sl = Math.hypot(...sun); sun.forEach((v, i) => sun[i] = v / sl);
    const dl = sst(-.12, .3, sy), dusk = Math.max(0, 1 - Math.abs(sy - .06) / .28); day = lerp(.2, 1, dl);
    let zen = mix3(mix3(hex(SKYC.n[0]), hex(SKYC.d[0]), dl), hex(SKYC.s[0]), dusk * .6), hor = mix3(mix3(hex(SKYC.n[1]), hex(SKYC.d[1]), dl), hex(SKYC.s[1]), dusk * .8);
    const bx = Math.floor(cam[0]), by = Math.floor(cam[1]), bz = Math.floor(cam[2]), under = W.get(bx, by, bz) === B.WATER, deep = W.light(bx, by, bz)[0] / 10; let fog = mix3(hor, zen, .22), fr = far - 4;
    const cave = by < 40 ? clamp(1 - deep * 2.5, 0, 1) : 0; draw.cv = lerp(draw.cv || 0, cave, .06); fog = mix3(fog, [.05, .035, .1], draw.cv); if (under) { fog = mix3([.03, .12, .25], [.1, .45, .6], dl * deep); fr = 18; }
    cur0 = { fog, far: fr };
    gl.viewport(0, 0, w, h); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clearColor(...fog, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.CULL_FACE);
    if (!under && draw.cv < .98) { gl.depthMask(false); gl.useProgram(P3.p); const U = P3.u; gl.uniform3f(U.f, ...d); gl.uniform3f(U.r, ...r.map(v => v * ty * as)); gl.uniform3f(U.u, ...u.map(v => v * ty)); gl.uniform3f(U.zen, ...mix3(zen, fog, draw.cv)); gl.uniform3f(U.hor, ...fog); gl.uniform3f(U.sun, ...sun); gl.uniform1f(U.night, 1 - dl); gl.uniform1f(U.time, clock % 4000); gl.uniform2f(U.mv, (cam[0] % 6000) * .0015, (cam[2] % 6000) * .0015); gl.bindVertexArray(skyV); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthMask(true); }
    // видимые участки
    const pn = []; for (let i = 0; i < 3; i++) for (const s of [1, -1]) { if (i === 2 && s < 0) continue; pn.push([VP[3] + s * VP[i], VP[7] + s * VP[4 + i], VP[11] + s * VP[8 + i], VP[15] + s * VP[12 + i]]); }
    const vis = []; for (const c of W.chunks.values()) { if (!c.gs && !c.gw) continue; const x = c.cx * CS - cam[0], y = -cam[1], z = c.cz * CS - cam[2], x1 = x + CS, y1 = y + c.top + 2, z1 = z + CS; const q = Math.hypot(x + 8, z + 8); if (q > far + 12) continue; if (pn.every(p => p[0] * (p[0] > 0 ? x1 : x) + p[1] * (p[1] > 0 ? y1 : y) + p[2] * (p[2] > 0 ? z1 : z) + p[3] > 0)) vis.push([q, c, x, y, z]); } vis.sort((a, b) => a[0] - b[0]);
    gl.useProgram(P1.p); let U = P1.u; const sk = mix3([.24, .22, .42], mix3([1.02, 1, .97], [1.05, .78, .66], dusk * .5), dl), lit = mix3(sk, sk, 0); gl.uniformMatrix4fv(U.m, false, VP); gl.uniform1f(U.time, clock % 2000); gl.uniform3f(U.sky, ...lit); gl.uniform3f(U.fog, ...fog); gl.uniform1f(U.far, fr); gl.uniform1f(U.alpha, 1); gl.uniform1f(U.dark, .1); const hs = S.bar[S.sel], held = (hs === B.TORCH || hs === B.LAMP) && (creative() || cnt(hs)) ? .85 : 0; cur0.held = held; gl.uniform1f(U.held, held); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, texA); gl.uniform1i(U.tx, 0);
    for (const [, c, x, y, z] of vis) if (c.gs) { gl.uniform3f(U.o, x, y, z); gl.bindVertexArray(c.gs.v); gl.drawElements(gl.TRIANGLES, c.gs.n, gl.UNSIGNED_INT, 0); }
    gl.useProgram(P2.p); gl.bindVertexArray(cubeV); for (const m of mobs) drawMob(m, cam);
    const li = W.light(bx, by, bz), lv = Math.max(li[0] / 10 * day, li[1] / 10) * .95 + .08; cur = { l: [lv, lv, lv] }; for (const p of parts) { gl.uniform4f(P2.u.fog, ...fog, 0); box(VP, p.x - cam[0], p.y - cam[1], p.z - cam[2], p.s, p.s, p.s, hex(p.c), p.t * 5, p.t * 7); }
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    if (target && state === 'play' && !aim) { const q = target.c, bs = G.boxes(target.id, (a, b, c) => W.get(q[0] + a, q[1] + b, q[2] + c)), lo = [0, 1, 2].map(i => Math.min(...bs.map(b => b[i])) / 16), hi = [3, 4, 5].map(i => Math.max(...bs.map(b => b[i])) / 16), e = dig ? dig.p : 0, m = trs(q[0] + (lo[0] + hi[0]) / 2 - cam[0], q[1] + (lo[1] + hi[1]) / 2 - cam[1], q[2] + (lo[2] + hi[2]) / 2 - cam[2], 0); m[0] = hi[0] - lo[0] + .008; m[5] = hi[1] - lo[1] + .008; m[10] = hi[2] - lo[2] + .008; gl.uniformMatrix4fv(P2.u.m, false, mul(VP, m)); gl.uniform4f(P2.u.fog, 0, 0, 0, 0); if (e) { gl.uniform4f(P2.u.col, 1, .85, .3, e * .4); gl.drawArrays(gl.TRIANGLES, 0, 36); } gl.uniform4f(P2.u.col, ...(e ? [1.2, 1, .4, 1] : [.1, .07, .22, .65])); gl.drawArrays(gl.LINES, 36, 24); }
    gl.useProgram(P1.p); U = P1.u; gl.uniform1f(U.alpha, .72); gl.disable(gl.CULL_FACE); for (let i = vis.length - 1; i >= 0; i--) { const [, c, x, y, z] = vis[i]; if (c.gw) { gl.uniform3f(U.o, x, y, z); gl.bindVertexArray(c.gw.v); gl.drawElements(gl.TRIANGLES, c.gw.n, gl.UNSIGNED_INT, 0); } } gl.enable(gl.CULL_FACE);
    gl.useProgram(P2.p); gl.bindVertexArray(cubeV); gl.uniform4f(P2.u.fog, 0, 0, 0, 0); cur = { l: [1, 1, 1] };
    if (S.beacon) { const [x, y, z] = S.beacon; gl.depthMask(false); gl.blendFunc(gl.SRC_ALPHA, gl.ONE); for (const [a, b] of [[.9, .14], [.45, .3]]) box(VP, x + .5 - cam[0], y + 41 - cam[1], z + .5 - cam[2], a, 80, a, [.6, .95, .95, b], 0, clock * .5); gl.depthMask(true); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); }
    // кетмень в руке
    if (state === 'play' || state === 'pause') {
      gl.clear(gl.DEPTH_BUFFER_BIT); cur = { l: [Math.max(li[0] / 10 * day, li[1] / 10 * 1.05) + .1, Math.max(li[0] / 10 * day, li[1] / 10 * .85) + .1, Math.max(li[0] / 10 * day, li[1] / 10 * .6) + .12] };
      const a = Math.sin(swing * Math.PI) * .8 + (digging ? Math.sin(clock * 16) * .28 : 0), M = mul(PR, trs(Math.min(.62, .62 * as * ty / .9) + Math.cos(bob * .5) * .012, -.5 - a * .06 + Math.sin(bob) * .012, -.95, .35, -.5 - a, .12));
      if (cur0.held) { const o = cur.l, Q = mul(PR, trs(-Math.min(.5, .5 * as * ty / .9), -.44 + Math.sin(bob) * .012, -.95, .3)); box(Q, 0, -.32, .06, .1, .3, .1, hex('#2bb8a4'), -.3); box(Q, 0, -.15, 0, .11, .1, .11, hex('#ff5a36')); cur.l = [1, 1, 1]; box(Q, 0, .07, -.02, .15, .2, .15, hex('#ffe07a')); box(Q, 0, .07, .057, .07, .13, .01, hex('#fffbe6')); for (const y of [-.05, .185]) box(Q, 0, y, -.02, .19, .035, .19, hex('#3b3350')); box(Q, 0, .23, -.02, .07, .06, .07, hex('#3b3350')); cur.l = o; }
      const arm = aim && aim.foe && worn('arm');
      if (arm === I.CLUB) { box(M, 0, .1, 0, .06, .7, .06, hex('#a8693a')); box(M, 0, .48, 0, .17, .24, .17, hex('#c98f58')); box(M, 0, .48, 0, .2, .06, .2, hex('#8b86a6')); }
      else if (arm) { const c = hex(arm === I.SABER ? '#ea8a4c' : '#4a6cf0'); box(M, 0, -.1, 0, .05, .24, .06, hex('#5a2c3e')); box(M, 0, .03, 0, .05, .04, .2, hex('#ffd84a')); box(M, 0, .24, -.01, .03, .4, .1, c); box(M, 0, .52, -.07, .03, .24, .09, c, -.4); }
      else if (S.tool || creative()) { box(M, 0, .1, 0, .05, .8, .05, hex('#a8693a')); const c = hex([0, '#d9a066', '#a29dbf', '#ea8a4c', '#4a6cf0'][creative() ? 4 : S.tool]); box(M, 0, .48, -.02, .09, .1, .12, hex('#2b2344')); box(M, 0, .455, -.14, .17, .05, .2, c, -.25); box(M, 0, .4, -.29, .24, .04, .16, c, -.5); }
      else { box(M, .03, -.1, 0, .13, .34, .13, hex('#2bb8a4')); box(M, .03, .09, 0, .17, .06, .17, hex('#ffd84a')); box(M, .03, .2, 0, .15, .18, .13, hex('#ff5a36')); box(M, -.06, .16, -.02, .06, .11, .07, hex('#ff5a36'), 0, 0, .5); }
    }
    gl.disable(gl.BLEND); gl.bindVertexArray(null);
  }

  /* ---------- участки мира вокруг игрока ---------- */
  function drop(c) { for (const k of ['gs', 'gw']) if (c[k]) { gl.deleteBuffer(c[k].b); gl.deleteVertexArray(c[k].v); c[k] = null; } }
  function build(c) { const m = W.mesh(c.cx, c.cz); c.gs = upload(c.gs, m.solid); c.gw = upload(c.gw, m.water); c.ok = true; c.once = true; }
  function stream(ms) {
    const px = Math.floor(pl.x) >> 4, pz = Math.floor(pl.z) >> 4, t0 = performance.now();
    for (const k of urgent) { const c = W.chunks.get(k); if (c && W.canMesh(c.cx, c.cz)) build(c); } urgent.clear();
    if (stream.k !== px + ',' + pz + ',' + dist || stream.w !== W) { stream.k = px + ',' + pz + ',' + dist; stream.w = W; queue = []; for (let a = -dist; a <= dist; a++) for (let b = -dist; b <= dist; b++) { const q = a * a + b * b; if (q <= (dist + .5) ** 2) queue.push([q, px + a, pz + b]); } queue.sort((a, b) => a[0] - b[0]); for (const [k, c] of W.chunks) if (Math.max(Math.abs(c.cx - px), Math.abs(c.cz - pz)) > dist + 3) { drop(c); W.chunks.delete(k); } }
    let todo = 0; for (const [q, x, z] of queue) { let c = W.chunk(x, z); if (c && c.ok) continue; todo++; if (performance.now() - t0 > ms) continue; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) W.load(x + a, z + b); build(W.chunk(x, z)); todo--; }
    return todo;
  }
  function frame(now) {
    raf = 0; if (state === 'off') return; const dt = Math.min(.05, (now - last) / 1000 || .016), real = now - last; last = now;
    try {
      const todo = stream(state === 'load' ? 24 : 6);
      if (state === 'load') { const n = queue.length, p = 1 - todo / n; const e = $('gmlp'); if (e) e.style.width = p * 100 + '%'; if (queue.slice(0, Math.min(n, 30)).every(([, x, z]) => { const c = W.chunk(x, z); return c && c.ok; })) start(); }
      else { if (state === 'play') { let left = dt; while (left > 0 && state === 'play') { step(Math.min(left, .025)); left -= .025; } } draw(); hud(dt); perf(real); }
    } catch (e) { if (window.console) console.error(e); }
    raf = requestAnimationFrame(frame);
  }
  function perf(ms) { if (opt.fps) { fps.c = (fps.c || 0) + 1; fps.s = (fps.s || 0) + ms; if (fps.s > 500) { $('gmfps').textContent = Math.round(fps.c * 1000 / fps.s) + ' ' + t('fpsU'); fps.c = fps.s = 0; } } if (state !== 'play' || ms > 400) return; fps.t += ms; if (++fps.n < 90) return; const a = fps.t / fps.n; fps.n = fps.t = 0; if (a > 34) { if (++fps.bad < 2) return; fps.bad = 0; if (scale > .6) { scale -= .15; resize(); } else if (dist > 3) dist--; } else fps.bad = 0; }
  function start() { // не застрять в блоке
    for (let i = 0; i < 40 && hits(pl, pl.x, pl.y, pl.z); i++) pl.y = Math.floor(pl.y) + 1; pl.fall = pl.y; $('gmdlg').hidden = true; $('gmdlg').innerHTML = ''; state = 'play'; shown = {}; quests(); if (kitSay) { kitSay = false; dirty = true; say(t('kit'), true); } hud(9); if (!TOUCH && !opt.known) help(); else lock();
  }

  /* ================= панели ================= */
  function hud(dt) {
    hudT += dt; const ring = $('gmaim'); ring.style.setProperty('--p', dig ? Math.min(100, dig.p * 100) : 0); ring.classList.toggle('mob', !!aim); if (hudT < .12) return; hudT = 0;
    const bars = creative() ? '' : [['hp', S.hp], ['en', S.en]].concat(armor() ? [['def', armor() / .6 * 10]] : []).concat(pl.air < 9.8 ? [['air', pl.air]] : []).map(([k, v]) => `<div class="gmb ${k}" role="img" aria-label="${t(k)}: ${Math.ceil(v)}"><span>${t(k)}</span><i style="--v:${Math.round(clamp(v, 0, 10) * 5) * 2}%"></i></div>`).join(''); if (bars !== shown.bars) $('gmbars').innerHTML = shown.bars = bars;
    const bk = JSON.stringify([S.bar, S.sel, S.bar.map(i => cnt(i)), Ladya.i18n && Ladya.i18n.lang]); if (bk !== shown.bar) { shown.bar = bk; $('gmbar').innerHTML = slots(); }
    const c = context(), l = t(c); if (l !== shown.put) $('gmputl').textContent = shown.put = l; const wet = W.get(Math.floor(pl.x), Math.floor(eyeY()), Math.floor(pl.z)) === B.WATER; $('gmwater').classList.toggle('on', wet);
    if (!TOUCH) { $('gmclick').hidden = document.pointerLockElement === cv || state !== 'play'; $('gmhints').hidden = !!opt.nohint; } layer.classList.toggle('flying', pl.fly); layer.classList.toggle('digs', opt.tapdig && digging); layer.classList.toggle('low', !creative() && S.hp < 3);
    if (!creative()) { const q = QS[S.q], s = q ? (() => { const [a, b] = q[1](); return `<b>${t('next')} ${S.q + 1}/${QS.length}</b><span>${L.quest(q[0])}${b > 1 ? ` · ${Math.min(a, b)}/${b}` : ''}</span>`; })() : ''; if (s !== shown.q) { $('gmquest').innerHTML = shown.q = s; $('gmquest').hidden = !s; } } else $('gmquest').hidden = true;
    const dx = S.home[0] - pl.x, dz = S.home[2] - pl.z, q = Math.hypot(dx, dz), hm = $('gmhome'); hm.hidden = q < 18; if (q >= 18) { hm.firstElementChild.style.transform = `rotate(${pl.yaw - Math.atan2(-dx, -dz)}rad)`; hm.lastElementChild.textContent = `${t('home')} ${Math.round(q)}`; }
  }
  const slots = () => S.bar.map((id, i) => { const n = cnt(id), ok = id && (creative() || n); return `<button data-s="${i}" class="${i === S.sel ? 'on' : ''}" aria-label="${ok ? nm(id) : i + 1}">${ok ? `<img alt="" src="${A.icon(id)}">${creative() ? '' : `<b>${n > 999 ? '999+' : n}</b>`}` : ''}${TOUCH ? '' : `<kbd>${i + 1}</kbd>`}</button>`; }).join('');
  function help() { state = 'pause'; stopInput(); dialog(`<h2>${t('how')}</h2>${keyList()}<button class="btn main" data-a="known">${t('ok')}</button>`); }
  function pickSlot(i) { S.sel = (i + SLOTS) % SLOTS; const id = S.bar[S.sel]; if (id && (creative() || cnt(id))) say(nm(id)); shown.bar = ''; tone(500, .04, 'triangle', .05); }
  function dialog(html) { const d = $('gmdlg'); d.innerHTML = `<div class="gmbox">${html}</div>`; d.hidden = false; if (document.pointerLockElement) document.exitPointerLock(); }
  function stopInput() { keys = {}; joy = look = null; tapJump = 0; digging = hold = digNew = digOff = false; dig = null; const j = layer && $('gmjoy'); if (j) { j.classList.remove('on'); j.style.left = j.style.top = ''; j.firstElementChild.style.transform = ''; } if (layer) layer.querySelectorAll('.gmpad .dn').forEach(b => b.classList.remove('dn')); }
  function pause() {
    if (state !== 'play' && state !== 'pause') return; state = 'pause'; stopInput(); save();
    dialog(`<h2>${t('pause')}</h2><button class="btn main" data-a="resume">${t('resume')}${TOUCH ? '' : ' <kbd>Esc</kbd>'}</button><button class="btn gmghost gmopen" data-a="set">${GEAR}${t('set')}${TOUCH ? '' : ' ' + KA('set')}</button><button class="btn gmghost" data-a="exit">${t('exit')}${TOUCH ? '' : ' ' + K('Q', 'Й')}</button><p class="gmhint">${t('saved')}</p><details><summary>${t(TOUCH ? 'touch' : 'keys')}</summary>${TOUCH ? `<p>${t('touchT')}</p>` : keyList()}</details>`);
  }

  /* ---------- настройки: открываются из игры, из паузы и со стартового экрана ---------- */
  let setTab = 'ctl', setFrom = 'play', pop = null, wait = null;
  const pct = v => Math.round(v * 100) + '%';
  function settings(from, note) {
    if (from) setFrom = from; if (setFrom !== 'menu') { if (state !== 'play' && state !== 'pause') return; state = 'pause'; stopInput(); }
    const seg = (k, l, a) => `<p>${t(l)}</p><div class="gmseg">${a.map(([v, n]) => `<button data-o="${k}" data-v="${v}" aria-pressed="${opt[k] === v}">${t(n)}</button>`).join('')}</div>`;
    const tg = (k, l, not) => `<label class="gmchk"><input type="checkbox" data-t="${k}" ${not ? 'data-not="1"' : ''} ${!!opt[k] !== !!not ? 'checked' : ''}><span>${t(l)}</span></label>`;
    const rg = (k, l, a, b, s) => `<label class="gmrange"><span>${t(l)} <output>${pct(opt[k])}</output></span><input type="range" min="${a}" max="${b}" step="${s}" value="${opt[k]}" data-r="${k}"></label>`;
    const row = (a, l) => `<div class="gmkey"><span>${t(l)}</span><button data-key="${a}" class="${wait === a ? 'on' : ''}">${wait === a ? t('press') : KA(a)}</button></div>`;
    const body = {
      ctl: () => rg('sens', 'sens', .3, 2.5, .1) + tg('inv', 'inv') + tg('tapdig', 'tapdig') + tg('step', 'step') + (TOUCH ? seg('size', 'size', [[.85, 'sS'], [1, 'mid'], [1.2, 'sL']]) + tg('left', 'left') + (navigator.vibrate ? tg('vib', 'vib') : '')
        : `<h3>${t('keysH')}</h3><p class="gmhint" role="status">${note || t('keysT')}</p><div class="gmkeyl">${[['fwd', 'kFwd'], ['back', 'kBack'], ['left', 'kLeft'], ['right', 'kRight'], ['jump', 'kJump'], ['run', 'kRun'], ['bag', 'bag'], ['fly', 'kFly'], ['down', 'kDown'], ['set', 'set'], ['hide', 'kHide']].map(x => row(...x)).join('')}</div>`),
      scr: () => seg('dist', 'dist', [[4, 'near'], [6, 'mid'], [9, 'far']]) + `<p class="gmhint">${t('distT')}</p>` + rg('fov', 'fov', .8, 1.35, .05) + tg('bob', 'bob') + tg('fps', 'fps') + (TOUCH ? '' : tg('nohint', 'hints', true)) + (setFrom !== 'menu' && document.fullscreenEnabled ? `<button class="btn gmghost" data-a="full">${t(document.fullscreenElement ? 'fscrOff' : 'fscr')}</button>` : ''),
      snd: () => tg('sound', 'sound') + rg('vol', 'vol', 0, 2, .1) + `<button class="btn gmghost" data-a="ding">${t('ding')}</button>` + (Ladya.voice && Ladya.voice.isMuted() ? `<p class="gmhint">${t('muted')}</p>` : ''),
      gam: () => tg('peace', 'peace') + tg('day', 'noon') + `<button class="btn gmghost" data-a="reset">${t('reset')}</button><p class="gmhint">${t('resetT')}</p>`
    };
    const old = document.querySelector('.gmset .gmscroll'), top = old && old.dataset.tab === setTab ? old.scrollTop : 0;
    const html = `<div class="gmhead"><h2>${t('set')}</h2><button class="gmx" data-a="back" aria-label="${t('close')}">✕</button></div><div class="gmtabs">${[['ctl', 'tCtl'], ['scr', 'tScr'], ['snd', 'sound'], ['gam', 'tGam']].map(([k, l]) => `<button data-st="${k}" aria-pressed="${k === setTab}">${t(l)}</button>`).join('')}</div><div class="gmscroll" data-tab="${setTab}">${body[setTab]()}</div><button class="btn main" data-a="back">${t(setFrom === 'pause' ? 'backTo' : setFrom === 'menu' ? 'okay' : 'resume')}</button>`;
    if (setFrom === 'menu') {
      if (!pop) { pop = document.createElement('div'); pop.className = 'gmroot gmpop gmdlg'; pop.setAttribute('translate', 'no'); pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-modal', 'true'); pop.setAttribute('aria-label', t('set')); document.body.appendChild(pop); pop.addEventListener('click', e => { if (e.target === pop) setBack(); else setClick(e.target.closest('button')); }); pop.addEventListener('change', setChange); pop.addEventListener('input', setInput); }
      pop.innerHTML = `<div class="gmbox">${html}</div>`;
    } else dialog(html);
    const box = (pop || layer).querySelector('.gmbox'); box.classList.add('gmset'); box.querySelector('.gmscroll').scrollTop = top;
  }
  function setBack() { wait = null; if (setFrom === 'menu') { if (pop) pop.remove(); pop = null; if (state === 'off') menu(); } else if (setFrom === 'pause') pause(); else resume(); }
  function setClick(b) { // true — кнопка из настроек
    if (!b) return false; const d = b.dataset; if (wait && !d.key) wait = null;
    if (d.st) { setTab = d.st; settings(); } else if (d.o) { opt[d.o] = +d.v; saveOpt(); look2(); settings(); } else if (d.key) { wait = wait === d.key ? null : d.key; settings(); }
    else if (d.a === 'back') setBack(); else if (d.a === 'ding') { chime(); } else if (d.a === 'full') { const f = document.fullscreenElement ? document.exitFullscreen() : layer.requestFullscreen(); if (f && f.then) f.then(() => settings(), () => { }); }
    else if (d.a === 'reset') { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = t('resetS'); return true; } const known = opt.known; Object.assign(opt, DEF, { known }); saveOpt(); look2(); settings(); say2(t('resetD')); } else return false;
    return true;
  }
  const say2 = m => { if (Ladya.net && Ladya.net.toast) Ladya.net.toast(m); };
  function setInput(e) { const x = e.target; if (!x.dataset.r) return; opt[x.dataset.r] = +x.value; const o = x.parentNode.querySelector('output'); if (o) o.textContent = pct(+x.value); if (mg) mg.gain.value = opt.vol; }
  function setChange(e) { const x = e.target; if (x.dataset.t) opt[x.dataset.t] = x.dataset.not ? !x.checked : x.checked; if (x.dataset.r) { opt[x.dataset.r] = +x.value; if (x.dataset.r === 'vol') chime(); } if (opt.peace) mobs = mobs.filter(m => !m.foe); saveOpt(); look2(); }
  // новая клавиша для действия: если она занята, действия меняются клавишами
  addEventListener('keydown', e => {
    if (!pop && !layer) return; const c = codeOf(e);
    if (wait) {
      e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return; const a = wait; wait = null; if (c === 'Escape') return settings();
      if (!/^(Key[A-Z]|Space|Shift(Left|Right)|Arrow(Up|Down|Left|Right)|Digit[7-90]|Numpad\w+|Comma|Period|Semicolon|Quote|Bracket(Left|Right)|Minus|Equal|Enter|Backspace)$/.test(c)) { wait = a; return settings(null, t('keyNo')); }
      const m = Object.assign({}, MAP, opt.map), o = Object.keys(m).find(k => m[k] === c && k !== a); if (o) m[o] = m[a]; m[a] = c; opt.map = m; saveOpt(); look2(); settings(null, t(o ? 'keySwap' : 'keyOk')); return;
    }
    if (pop && c === 'Escape') { e.preventDefault(); setBack(); }
  }, true);
  function resume() { if (state !== 'pause') return; if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); $('gmdlg').hidden = true; $('gmdlg').innerHTML = ''; state = 'play'; last = performance.now(); shown = {}; lock(); }
  const SLOT = ['head', 'body', 'feet', 'arm', 'back', 'charm'];
  const about = id => { const g = G.GEAR[id], a = []; if (!g) return ''; if (g.dmg) a.push(`${t('dmg')} ${g.dmg}`); if (g.def) a.push(`${t('def')} ${Math.round(g.def * 100)}%`); if (L.effect(id)) a.push(L.effect(id)); return a.join('. '); };
  const chips = (list, has) => `<div class="gmchips">${list.map(k => `<button data-chip="${k}" aria-pressed="${k === chip}" ${has(k) ? '' : 'class="none"'}>${t(k === 'home' ? 'home2' : k)}</button>`).join('')}</div>`;
  const cell = (id, n, a) => `<button class="gmit ${G.GEAR[id] && S.eq[G.GEAR[id].s] === id ? 'worn' : ''}" ${a}="${id}"><img alt="" src="${A.icon(id)}">${n ? `<b>${n}</b>` : ''}<span>${nm(id)}</span></button>`;
  function bag(tb) {
    if (state !== 'play' && state !== 'pause') return; state = 'pause'; stopInput(); tab = tb || tab; if (creative() || (tab === 'box' && !boxKey)) tab = 'bag'; let body = '', cls = '';
    const old = layer.querySelector('.gmscroll'), oc = layer.querySelector('.gmchips'), same = shown.tab === tab + chip, top0 = old ? old.scrollTop : 0, left0 = oc ? oc.scrollLeft : 0, order = id => G.CATS.indexOf(G.cat(id)) * 1000 + id;
    const inv = (creative() ? G.BUILD : Object.keys(S.inv).map(Number)).slice().sort((a, b) => creative() ? 0 : order(a) - order(b)), list = inv.filter(id => chip === 'all' || G.cat(id) === chip), num = id => creative() ? 0 : cnt(id);
    if (tab === 'bag') {
      const eq = {}; SLOT.forEach(k => eq[k] = worn(k)); eq.tool = S.tool; cls = 'gmtwo';
      const slot = k => { const id = k === 'tool' ? (S.tool ? 't' + S.tool : 0) : eq[k]; return `<button class="gmeq ${id ? 'on' : ''}" data-eq="${k}" ${k === 'tool' || !id ? 'data-find="1"' : ''} aria-label="${t(k)}: ${id ? nm(id) : '—'}">${id ? `<img alt="" src="${A.icon(id)}">` : ''}<span>${t(k)}</span></button>`; };
      const hero = creative() ? '' : `<div class="gmman"><div class="gmdoll"><div>${['head', 'body', 'feet'].map(slot).join('')}</div><figure>${A.hero(eq)}</figure><div>${['arm', 'tool', 'back', 'charm'].map(slot).join('')}</div></div><p>${t('def')} <b>${Math.round(armor() * 100)}%</b> · ${t('dmg')} <b>${Math.max(1 + S.tool * .5, eq.arm ? G.GEAR[eq.arm].dmg : 0)}</b></p></div>`;
      body = `${hero}<div class="gmstuff">${chips(G.CATS.filter(k => !creative() || !['gear', 'food', 'mat'].includes(k)), k => k === 'all' || inv.some(i => G.cat(i) === k))}<p class="gmhint">${inv.length ? (list.length ? t(chip === 'gear' ? 'gearH' : TOUCH ? 'bagH' : 'bagK') : t('nocat')) : t('empty')}</p><div class="gmgrid">${list.map(id => cell(id, num(id), 'data-i')).join('')}</div></div>`;
    } else if (tab === 'box') {
      const c = S.box[boxKey] || {}, ks = Object.keys(c).map(Number).sort((a, b) => order(a) - order(b)); cls = 'gmtwo half';
      body = `<div class="gmstuff"><p class="gmhint">${t('boxH')}</p><div class="gmgrid">${ks.map(id => cell(id, c[id], 'data-take')).join('') || `<p class="gmhint">${t('boxE')}</p>`}</div></div><div class="gmstuff"><h3>${t('bag')}</h3><div class="gmgrid">${inv.map(id => cell(id, num(id), 'data-give')).join('') || `<p class="gmhint">${t('nocat')}</p>`}</div></div>`;
    } else if (tab === 'craft') {
      const row = (id, n, need, a) => { const ok = Object.keys(need).every(k => cnt(k) >= need[k]); return [ok, `<div class="gmrec ${ok ? 'ok' : ''}"><img alt="" src="${A.icon(id)}"><div><b>${nm(id)}${n > 1 ? ' ×' + n : ''}</b>${about(id) ? `<small>${about(id)}</small>` : ''}<p>${Object.keys(need).map(k => `<span class="${cnt(k) >= need[k] ? 'y' : ''}"><img alt="" src="${A.icon(+k)}">${nm(k)} ${Math.min(cnt(k), need[k])}/${need[k]}</span>`).join('')}</p></div><button class="btn main" data-m="${a}" ${ok ? '' : 'disabled'}>${t('make')}</button></div>`, id]; };
      const all = G.RECIPES.map((r, i) => row(r[0], r[1], r[2], i)); if (S.tool < 4) all.unshift(row('t' + (S.tool + 1), 1, G.TOOLS[S.tool + 1], 'tool'));
      const rows = all.filter(r => chip === 'all' || G.cat(r[2]) === chip).sort((a, b) => b[0] - a[0]); body = chips(G.CATS.filter(k => k !== 'mat'), k => k === 'all' || all.some(r => r[0] && G.cat(r[2]) === k)) + (rows.map(r => r[1]).join('') || `<p class="gmhint">${t('nocat')}</p>`);
    } else body = QS.map(([k, f], i) => { const [a, b] = f(); return `<div class="gmq ${i < S.q ? 'ok' : i === S.q ? 'now' : ''}"><i>${i < S.q ? '✓' : i + 1}</i><span>${L.quest(k)}</span>${b > 1 ? `<b>${Math.min(a, b)}/${b}</b>` : ''}</div>`; }).join('');
    const foot = tab === 'bag' ? `<div class="gmbar in">${slots()}</div>` : tab === 'box' ? `<div class="gmseg">${[[1, 'one'], [10, 'ten'], [0, 'every']].map(([v, l]) => `<button data-n="${v}" aria-pressed="${moveN === v}">${t(l)}</button>`).join('')}</div>` : '';
    dialog(`<div class="gmtabs">${(creative() ? ['bag'] : tab === 'box' ? ['box'] : ['bag', 'craft', 'tasks']).map(k => `<button data-tab="${k}" aria-pressed="${k === tab}">${t(k === 'box' ? 'store' : k)}</button>`).join('')}<button class="gmx" data-a="resume" aria-label="${t('close')}">✕${TOUCH ? '' : `<kbd>${cap(code('bag'))}</kbd>`}</button></div><div class="gmscroll ${cls}">${body}</div>${foot}`);
    layer.querySelector('.gmbox').classList.add('wide'); const nc = layer.querySelector('.gmchips'); if (nc) { nc.scrollLeft = left0; const on = nc.querySelector('[aria-pressed=true]'); if (on) { const a = on.offsetLeft - nc.offsetLeft; if (a < nc.scrollLeft || a + on.offsetWidth > nc.scrollLeft + nc.clientWidth) nc.scrollLeft = a - 20; } } if (same) layer.querySelector('.gmscroll').scrollTop = top0; shown.tab = tab + chip;
  }
  function equip(id) { const k = G.GEAR[id].s; S.eq[k] = S.eq[k] === id ? 0 : id; dirty = true; tone(S.eq[k] ? 620 : 380, .08, 'triangle', .08); bag(); }
  function move(id, out) { // сундук и рюкзак: id предмета, out — забрать
    const c = S.box[boxKey] = S.box[boxKey] || {}, h = out ? c[id] || 0 : cnt(id), n = Math.min(h, moveN || h); if (!n) return;
    if (out) { c[id] -= n; if (!c[id]) delete c[id]; cells(id, n); autoBar(id); } else { cells(id, -n); c[id] = (c[id] || 0) + n; } tone(520, .05, 'triangle', .06); bag('box');
  }
  function make(a) {
    const r = a === 'tool' ? ['t' + (S.tool + 1), 1, G.TOOLS[S.tool + 1]] : G.RECIPES[+a]; if (!Object.keys(r[2]).every(k => cnt(k) >= r[2][k])) return;
    for (const k in r[2]) cells(k, -r[2][k]); if (a === 'tool') S.tool++; else { cells(r[0], r[1]); S.st.made[r[0]] = (S.st.made[r[0]] || 0) + r[1]; autoBar(r[0]); got(r[0], r[1]); } chime(); quests(); hudT = 9; hud(0); bag('craft');
  }

  /* ================= управление ================= */
  // после Esc браузер примерно секунду не отдаёт мышь, поэтому пробуем ещё
  let lockT = 0;
  const lock = n => { clearTimeout(lockT); if (TOUCH || !cv || state !== 'play' || !cv.requestPointerLock || document.pointerLockElement === cv) return; const again = () => { if ((n || 0) < 7) { clearTimeout(lockT); lockT = setTimeout(() => lock((n || 0) + 1), 250); } }; try { const p = cv.requestPointerLock(); if (p && p.catch) p.catch(again); } catch (e) { again(); } };
  const turn = (dx, dy, k) => { pl.yaw -= dx * k * opt.sens; pl.pitch = clamp(pl.pitch - dy * k * opt.sens * (opt.inv ? -1 : 1), -1.55, 1.55); };
  // короткое нажатие не теряется, даже если кадр ещё не успел его увидеть
  const digDown = () => { if (opt.tapdig) { digging = !digging; digOff = false; } else { digging = digNew = true; digOff = false; } }, digUp = () => { if (opt.tapdig) return; if (digNew) digOff = true; else digging = false; };
  const buzz = () => { if (opt.vib && navigator.vibrate) navigator.vibrate(8); };
  let bound = false, hadLock = false;
  function bind() {
    const pads = new Map(); hadLock = false;
    layer.addEventListener('contextmenu', e => e.preventDefault());
    layer.addEventListener('touchmove', e => { if (!e.target.closest('.gmbox')) e.preventDefault(); }, { passive: false });
    cv.addEventListener('pointerdown', e => {
      if (state !== 'play') return; e.preventDefault(); audio();
      if (e.pointerType === 'mouse') { if (!document.pointerLockElement) { lock(); try { cv.setPointerCapture(e.pointerId); } catch (x) { } if (!hadLock) look = { id: e.pointerId, x: e.clientX, y: e.clientY }; if (hadLock) return; } if (e.button === 0) digDown(); if (e.button === 2) { hold = true; use(); } return; }
      try { cv.setPointerCapture(e.pointerId); } catch (x) { }
      const box = layer.getBoundingClientRect(); if ((opt.left ? box.right - e.clientX : e.clientX - box.left) < box.width * .45 && !joy) { joy = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: 0, y: 0 }; const j = $('gmjoy'); j.classList.add('on'); j.style.left = e.clientX - box.left + 'px'; j.style.top = e.clientY - box.top + 'px'; } else if (!look) look = { id: e.pointerId, x: e.clientX, y: e.clientY };
    });
    const move = e => {
      if (state !== 'play') return; if (document.pointerLockElement === cv) { if (Math.abs(e.movementX) < 300 && Math.abs(e.movementY) < 300) turn(e.movementX, e.movementY, .0023); return; }
      if (joy && e.pointerId === joy.id) { let x = (e.clientX - joy.x0) / 52 / opt.size, y = (e.clientY - joy.y0) / 52 / opt.size; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } joy.x = l < .16 ? 0 : x; joy.y = l < .16 ? 0 : y; $('gmjoy').firstElementChild.style.transform = `translate(${x * 46}px,${y * 46}px)`; }
      const q = look && e.pointerId === look.id ? look : pads.get(e.pointerId); if (q) { turn(e.clientX - q.x, e.clientY - q.y, e.pointerType === 'mouse' ? .004 : .0062); q.x = e.clientX; q.y = e.clientY; }
    };
    const up = e => { if (!layer) return; if (e.pointerType === 'mouse') { if (e.button === 0) digUp(); if (e.button === 2) hold = false; } if (joy && e.pointerId === joy.id) { joy = null; const j = $('gmjoy'); j.classList.remove('on'); j.style.left = j.style.top = ''; j.firstElementChild.style.transform = ''; } if (look && e.pointerId === look.id) look = null; };
    layer.addEventListener('pointermove', move); layer.addEventListener('pointerup', up); layer.addEventListener('pointercancel', up);
    $('gmpad').querySelectorAll('button').forEach(b => {
      const k = b.dataset.k, off = e => { if (!pads.delete(e.pointerId)) return; b.classList.remove('dn'); if (k === 'dig') digUp(); else if (k === 'put') hold = false; else keys[k] = false; };
      b.addEventListener('pointerdown', e => { e.preventDefault(); if (state !== 'play') return; audio(); try { b.setPointerCapture(e.pointerId); } catch (x) { } pads.set(e.pointerId, { x: e.clientX, y: e.clientY }); b.classList.add('dn'); buzz(); if (k === 'dig') digDown(); else if (k === 'put') { hold = true; use(); } else { keys[k] = true; if (k === 'jump') tapJump = .15; } });
      b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('lostpointercapture', off);
    });
    // касание срабатывает сразу и тогда, когда другой палец уже держит джойстик или «Копать»
    const tap = (id, f) => { const b = $(id); b.onclick = f; b.addEventListener('touchstart', e => { e.preventDefault(); if (state !== 'play') return; audio(); buzz(); f(); }, { passive: false }); };
    tap('gmpause', pause); tap('gmbag', () => { chip = 'all'; bag('bag'); }); tap('gmset', () => settings('play')); tap('gmquest', () => bag('tasks')); tap('gmfly', toggleFly);
    $('gmbar').addEventListener('pointerdown', e => { const b = e.target.closest('[data-s]'); if (b) { e.preventDefault(); pickSlot(+b.dataset.s); } });
    $('gmdlg').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if (layer.querySelector('.gmset') ? setClick(b) : d.a === 'set') { if (d.a === 'set') settings('pause'); return; }
      if (d.a === 'resume') resume(); else if (d.a === 'known') { opt.known = true; saveOpt(); resume(); } else if (d.a === 'exit') leave(); else if (d.a === 'again') goHome(); else if (d.tab) bag(d.tab); else if (d.m) make(d.m); else if (d.chip) { chip = d.chip; bag(); } else if (d.take) move(+d.take, true); else if (d.give) move(+d.give, false); else if (d.n) { moveN = +d.n; bag('box'); } else if (d.eq) { if (d.find) { chip = 'gear'; bag(d.eq === 'tool' ? 'craft' : 'bag'); } else equip(S.eq[d.eq]); } else if (d.i && G.GEAR[d.i]) equip(+d.i); else if (d.s) { S.sel = +d.s; bag(); } else if (d.i) { S.bar[S.sel] = +d.i; dirty = true; tone(600, .05, 'triangle', .06); bag(); }
    });
    $('gmdlg').addEventListener('change', setChange); $('gmdlg').addEventListener('input', setInput);
    if (bound) return; bound = true;
    addEventListener('resize', () => resize()); document.addEventListener('fullscreenchange', () => setTimeout(resize, 60));
    document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement) hadLock = true; else if (hadLock && state === 'play') pause(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden && state !== 'off') { if (state === 'play') pause(); else save(); } }); addEventListener('pagehide', () => { if (state !== 'off') save(); }); addEventListener('blur', () => { if (state === 'play') stopInput(); });
    addEventListener('wheel', e => { if (state === 'play') pickSlot(S.sel + Math.sign(e.deltaY)); }, { passive: true });
    addEventListener('keyup', e => { const a = act(codeOf(e)); if (a) keys[a] = false; });
    addEventListener('keydown', e => {
      const c = codeOf(e), a = act(c), bagKey = a === 'bag'; if (state === 'off' || state === 'load' || e.altKey || e.metaKey) return;
      if (state === 'dead') { if (c === 'Enter' && !e.repeat) { e.preventDefault(); goHome(); } return; }
      if (state === 'pause') {
        if (e.ctrlKey) return; if (layer.querySelector('.gmset')) { if (!e.repeat && (c === 'Escape' || a === 'set')) { e.preventDefault(); setBack(); } return; } const wide = !!layer.querySelector('.gmbox.wide'), known = layer.querySelector('[data-a=known]'), n = /^Digit([1-6])$/.exec(c);
        if (bagKey && c !== 'Tab') e.preventDefault(); if (e.repeat) return;
        if (c === 'Escape' || (wide && bagKey)) { e.preventDefault(); if (known) known.click(); else resume(); } else if (wide && n) { S.sel = n[1] - 1; shown.bar = ''; bag(); } else if (!wide && c === 'KeyQ' && layer.querySelector('[data-a=exit]')) { e.preventDefault(); leave(); } else if (!wide && !known && a === 'set') { e.preventDefault(); settings('pause'); }
        return;
      }
      if (a || /^(Space|Arrow|Tab|Slash|Quote)/.test(c) || e.ctrlKey) e.preventDefault(); if (e.repeat || e.ctrlKey) return; if (a) keys[a] = true; if (a === 'jump') tapJump = .15;
      if (bagKey) { chip = 'all'; bag('bag'); } else if (a === 'set') settings('play'); else if (c === 'Escape' || (c === 'KeyP' && !a)) pause(); else if (/^Digit[1-6]$/.test(c)) pickSlot(+c[5] - 1); else if (a === 'fly') toggleFly(); else if (a === 'hide') { opt.nohint = !opt.nohint; saveOpt(); hudT = 9; }
    });
  }
  function toggleFly() { if (!creative() || state !== 'play') return; pl.fly = !pl.fly; pl.vy = pl.fly ? 3 : 0; say(t('fly') + (pl.fly ? ' ✓' : ' ✕')); }

  menu(); if (Ladya.i18n && Ladya.i18n.onChange) Ladya.i18n.onChange(() => { if (state === 'off') menu(); });
  const inst = { hide() { if (pop) pop.remove(); pop = wait = null; leave(); }, show() { if (state === 'off') menu(); } };
  // для автоматических проверок: ?gemtest в адресе
  if (/[?&]gemtest\b/.test(location.search)) window.__gems = { get S() { return S; }, get W() { return W; }, get pl() { return pl; }, get mobs() { return mobs; }, set mobs(v) { mobs = v; }, get state() { return state; }, get target() { return target; }, get aim() { return aim; }, KIND, opt, settings, begin, step, draw, stream, hud, use, give, bag, pause, resume, make, save, breakAt, move, equip, armor, freeze() { cancelAnimationFrame(raf); raf = 1; }, digging(v) { digging = v; }, keys: k => keys = k, stop() { state === 'play' && cancelAnimationFrame(raf); }, set time(v) { S.time = v; }, set dist(v) { dist = v; } };
  return inst;
});
