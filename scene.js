/* Scroll choreography. Each entry in KEYS pins a pose to a point in a section;
   the scene eases between neighbouring entries as the page scrolls. */
{
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], T = window.THREE, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), smooth = t => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t, TAU = Math.PI * 2;

  /* ---------- page content ---------- */
  const SPECS = [['Diameter', '38 mm'], ['Thickness', '11.2 mm'], ['Bracelet width', '20 mm'], ['Movement', 'Automatic'], ['Power reserve', '62 hours'], ['Water resistance', '100 m']];
  $('#dl').innerHTML = SPECS.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
  const METALS = Object.keys(FINISHES);
  $('#swatches').innerHTML = METALS.map(k => `<button type="button" id="f-${k}" data-f="${k}" aria-pressed="false">${FINISHES[k].name}<i style="background:${FINISHES[k].metal}"></i></button>`).join('');
  const split = (el, by) => { const t = el.textContent, plain = el.matches('[data-fade]'); if (!plain) el.setAttribute('aria-label', t);
    el.innerHTML = (plain ? `<span class="sr">${t}</span>` : '') + t.split(by).map(w => `<i aria-hidden="true">${w}</i>`).join(by); return [...el.querySelectorAll('i')]; };
  const heads = $$('[data-split]').map(el => ({ words: split(el, ' '), sec: el.closest('section') })), endL = split($('#end .word'), '');

  /* ---------- choreography ----------
     x,y position · s size · rx,ry,rz turn · ex layers apart · solo movement alone
     pt fluid · pm fluid shape · lume glow · lit studio light · ring orbiting text
     rip ripples · day sun, shadow and hands follow the day chapter · m what a phone does differently (free: do not fit the watch to the space the text leaves)
     br bracelet laid out as a river · riv river sinks out of view · sc pebbles scattered */
  const C = { pearl: ['#e9e8e4', '#a3a7ab'], dawn: ['#d3d9de', '#97a2ac'], noon: ['#f0efeb', '#c9cbcb'], dusk: ['#ddd3c6', '#a3917e'], mist: ['#d6d8d8', '#7f868c'], smoke: ['#b4b8ba', '#5d646b'], graphite: ['#0c0d0f', '#23272c'], ink: ['#060708', '#121519'],
    steel: ['#c3c9ce', '#59626b'], copper: ['#c99a82', '#5e2f20'], onyx: ['#303338', '#070809'], gold: ['#dcc48c', '#7e5e24'] };
  const BASE = { x: 0, y: 0, s: 1, rx: 0, ry: 0, rz: 0, ex: 0, solo: 0, pt: 0, pm: 0, lume: 0, lit: 1, ring: 0, br: 0, sc: 0, day: 0, rip: 0, riv: 0, free: 0, za: 0, zb: 0, c: C.pearl };
  const KEYS = [
    ['#top', 0, { s: 0.80, rx: -.12, ry: -.38, rz: .1 }],
    ['#top', .55, { s: 1.00, rx: -.3, ry: 1.0, rz: -.18, y: .05 }],
    ['#top', 1, { s: 0.68, rx: .1, ry: 2.7, rz: -.3, y: 0 }],
    ['#day', .1, { x: .24, s: .92, rx: -.1, ry: TAU - .42, rz: .06, day: 1, c: C.dawn }],
    ['#day', .5, { s: .98, rx: -.22, ry: TAU, rz: 0, c: C.noon }],
    ['#day', .92, { x: .34, s: .92, rx: -.08, ry: TAU + .4, rz: -.06, day: 1, c: C.dusk }],
    ['#case', .14, { x: .36, s: 0.73, rx: -.6, ry: TAU + .5, rz: .4, ring: 1, day: 0, c: C.mist }],
    ['#case', .86, { x: .36, s: 0.80, rx: -.85, ry: TAU - .35, rz: -.45, ring: 1 }],
    ['#case', 1, { s: 0.83, rx: -1, ry: TAU, rz: -.1, ring: 0 }],
    ['#parts', .07, { m: { free: 1, s: .86 }, x: .34, s: 0.85, rx: -1.08, rz: .5, ex: 1, c: C.mist }],
    ['#parts', .55, { m: { s: .86 }, rz: -.6, c: C.smoke }],
    ['#parts', 1, { m: { s: .62 }, x: .3, s: 0.77, rz: -1.6, ex: 1 }],
    ['#heart', .12, { x: .3, s: 0.85, rx: -.5, ry: TAU + 1.9, rz: -.3, solo: 1, ex: .22, pt: 1, lit: .7, c: C.graphite }],
    ['#heart', .42, { x: .26, s: 1.00, rx: -.25, ry: TAU + 2.7, rz: -.2, ex: .08, lit: .5 }],
    ['#heart', .72, { x: .22, s: 0.92, rx: .35, ry: TAU + 3.7, rz: .35, ex: .2, pm: .1 }],
    ['#heart', 1, { x: 0, s: 0.83, rx: 0, ry: TAU + 4.9, rz: 0, pm: 1, lit: .7, ex: .3 }],
    ['#night', .14, { m: { free: 0 }, x: .22, s: 0.83, rx: -.12, ry: 2 * TAU - .3, solo: 0, ex: 0, pm: 1, pt: .5, lit: .4, lume: .3, c: C.ink }],
    ['#night', .42, { x: .34, s: 0.89, rx: -.4, ry: 2 * TAU + .25, rz: .25, pt: 0, lit: .035, lume: 1 }],
    ['#night', .85, { x: .3, s: 0.97, rx: -.05, ry: 2 * TAU - .3, rz: -.2 }],
    ['#stone', 0, { m: { y: -4.6 }, x: 0, y: -4, s: .78, rx: -.9, ry: 2 * TAU, rz: 0, lit: 1, lume: 0, rip: 0, c: C.pearl }],
    ['#stone', .2, { m: { y: 0 }, y: -.42, rx: -.38, ry: 2 * TAU - .1, rip: 1 }],
    ['#stone', .6, { m: { y: 0 }, y: -.38, rx: -.32, ry: 2 * TAU + .1, rip: 1 }],
    ['#stone', .86, { m: { y: 0 }, y: -.02, s: .86, rx: -.12, ry: 2 * TAU - .25, rz: .06, rip: 0, c: C.mist }],
    ['#profile', .12, { m: { y: 0 }, y: -.5, s: 1.06, rx: -1.4, ry: 2 * TAU, rz: -1.4 }],
    ['#profile', .9, { m: { y: 0 }, y: -.46, rx: -1.6, rz: -1.74 }],
    ['#bracelet', .1, { m: { y: -7 }, x: 0, y: 7.6, s: 0.92, rx: -1.2, rz: -2.6, br: 1, sc: 1, c: C.pearl }],
    ['#bracelet', .42, { m: { y: -7 }, y: 8, sc: 0 }],
    ['#bracelet', .84, { m: { y: -7 }, y: 8, rz: -.3, br: 1, sc: 0 }],
    ['#story', .07, { m: { y: -7 }, y: 8, br: 1, riv: 1 }],
    ['#story', .45, { br: 0, riv: 1, c: C.mist }],
    ['#story', .88, { m: { y: -7 }, y: 8, riv: 1 }],
    ['#story', .98, { m: { y: -6 }, y: 7, rz: 0, riv: 0 }]
  ];
  // Metals: hold a three-quarter view, then a full turn into the next one.
  METALS.forEach((k, i) => { const r = (2 + i) * TAU; KEYS.push(['#finishes', i / 4 + (i ? .05 : .03), { x: 0, y: .05, s: 0.81, rx: -.1, ry: r - .75, rz: .12, br: 0, c: C[k] }], ['#finishes', i / 4 + .2, { s: 0.85, rx: -.2, ry: r - .2, rz: .05, c: C[k] }]); });
  KEYS.push(['#specs', .05, { x: 0, y: 0, s: .88, rx: -.1, ry: 6 * TAU - .4, rz: .06, c: C.pearl }], ['#specs', 1, { rx: -.14, ry: 6 * TAU + .35, rz: -.05 }]);
  KEYS.push(['#end', 1, { x: 0, s: 0.83, rx: -.15, ry: 7 * TAU - .3, rz: .1, c: C.pearl }]);
  const rgb = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16));
  const chain = own => { let v = BASE; return KEYS.map(([, , { m, ...o }]) => (v = { ...v, ...o, ...own && m }, { ...v, c: v.c.map(rgb) })); }, wide = chain(false), phone = chain(true);
  const frames = KEYS.map(([el, p], i) => ({ el: $(el), p, v: wide[i], at: 0 }));
  const NUM = Object.keys(BASE).filter(k => k !== 'c');

  let renderer; try { renderer = new T.WebGLRenderer({ canvas: $('#gl'), alpha: true, antialias: true, powerPreference: 'high-performance' }); } catch { $('#nogl').hidden = false; document.documentElement.classList.remove('intro'); }
  if (renderer) {
    const sky = makeSky($('#sky'));
    renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.06;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(28, 1, .1, 60); cam.position.z = 10;

    // A small photo studio, baked into reflections: dark room, large soft boxes, thin strips.
    { const room = new T.Scene(), box = (w, h, x, y, z, c, i) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m); };
      room.background = new T.Color('#2b2f34');
      box(9, 5, -3, 7, 5, '#ffffff', 5.2); box(2, 10, -8, 0, 2, '#e9f0f7', 5); box(1.2, 11, 8, 1, 3, '#ffffff', 8); box(12, 1.4, 0, -7, 4, '#dfe6ee', 2.2);
      box(5, 4, 4, 4, 9, '#fff', .8); box(13, 6, 0, 8, -6, '#fff', 2.1); box(1, 9, -3, -1, 9, '#fff', 2.2); box(10, 6, 0, 2, -9, '#dfe6ec', 2.2); box(7, 3, 5, -5, -6, '#fff', 2);
      const pm = new T.PMREMGenerator(renderer); scene.environment = pm.fromScene(room, .02).texture; pm.dispose(); }
    const key = new T.DirectionalLight('#ffffff', 2.3); key.position.set(-3.2, 4.5, 7); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.0006; key.shadow.normalBias = .008; key.shadow.radius = 5;
    Object.assign(key.shadow.camera, { left: -4.4, right: 4.4, top: 4.4, bottom: -4.4, near: 1, far: 22 }); scene.add(key);
    const rim = new T.DirectionalLight('#dfe9f5', 1.1); rim.position.set(5, -2, 2); scene.add(rim);

    const wall = new T.Mesh(new T.PlaneGeometry(40, 30), new T.ShadowMaterial({ opacity: 0, color: '#0b0f14' })); wall.receiveShadow = true; scene.add(wall);
    const COOL = new T.Color('#e4edf7'), WARM = new T.Color('#ffd9ad'), WHITE = new T.Color('#ffffff'), HOME = new T.Vector3(-3.2, 4.5, 7), sun = new T.Vector3();

    const W = buildWatch(T), pivot = new T.Group(), P = W.parts; pivot.add(W.root); scene.add(pivot);
    const ORDER = ['crystal', 'bezel', 'hands', 'dial', 'plate', 'train', 'bridge', 'rotor', 'case'], GAP = 1.02;
    const away = ORDER.map((k, i) => (4 - i) * GAP - (k === 'case' ? .15 : 0)), movement = new Set(['plate', 'train', 'bridge']);

    const small = innerWidth < 760, fluid = makeFluid(T, renderer, small ? 200 : 380); scene.add(fluid.points);

    /* ---------- the ring of text that orbits the case ---------- */
    const ringC = document.createElement('canvas'); ringC.width = 4096; ringC.height = 200; const ringT = new T.CanvasTexture(ringC); ringT.anisotropy = 8;
    function drawRing() { const x = ringC.getContext('2d'), s = 'no corners    no edges    one long curve    '; x.clearRect(0, 0, 4096, 200); x.fillStyle = '#fff'; x.textBaseline = 'middle';
      x.font = '400 150px "Kamerik 105","Outfit",sans-serif'; if ('letterSpacing' in x) { x.letterSpacing = '0px'; x.letterSpacing = (4096 - x.measureText(s).width) / s.length + 'px'; } const k = 4096 / x.measureText(s).width; x.setTransform(k, 0, 0, 1, 0, 0); x.fillText(s, 0, 104); x.setTransform(1, 0, 0, 1, 0, 0); ringT.needsUpdate = true; }
    const ringM = new T.MeshBasicMaterial({ map: ringT, transparent: true, side: T.DoubleSide, depthWrite: false, toneMapped: false });
    const ring = new T.Group(), band = new T.Group(), ringB = ringM.clone(), tube = new T.CylinderGeometry(2.25, 2.25, .68, 160, 1, true); ringM.side = T.FrontSide; ringB.side = T.BackSide; band.add(new T.Mesh(tube, ringM), new T.Mesh(tube, ringB)); ring.add(band); scene.add(ring);

    /* ---------- the bracelet: each pebble travels between its place on the wrist and its place in the river ---------- */
    const links = [0, 1].map(k => { const m = new T.InstancedMesh(W.pebbleGeo[k], W.pebbleMat[k], W.pebbles.filter(p => p.kind === k).length); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; scene.add(m); return m; });
    { const X = new T.Vector3(1, 0, 0), z = new T.Vector3(), y = new T.Vector3(), m = new T.Matrix4();
      for (const p of W.pebbles) { z.set(...p.n); y.crossVectors(z, X); m.makeBasis(X, y, z); p.q = new T.Quaternion().setFromRotationMatrix(m); p.p = new T.Vector3(p.across * p.taper, p.y, p.z); p.axis = new T.Vector3(...p.r).subScalar(.5).normalize(); } }
    const v1 = new T.Vector3(), v2 = new T.Vector3(), vs = new T.Vector3(), q1 = new T.Quaternion(), q2 = new T.Quaternion(), q3 = new T.Quaternion(), bx = new T.Vector3(), by = new T.Vector3(), bz = new T.Vector3(), M = new T.Matrix4(), cp = new T.Vector3(), cq = new T.Quaternion(), cs = new T.Vector3();
    function braid(br, sc, flow, t, seen, sink = 0, river = -.95) {
      links.forEach(l => l.visible = (seen || br > .01) && Math.abs(sink) < 4.5); if (!links[0].visible) return;
      P.case.updateWorldMatrix(true, false); P.case.matrixWorld.decompose(cp, cq, cs); const n = [0, 0], S = narrow ? 1.15 : Math.max(1.5, cam.aspect * .85), pitch = W.pebbles.pitch * S * 1.03;
      for (const p of W.pebbles) {
        const k = smooth(clamp(br * 1.7 - (p.u + .5) * .5 - p.r[0] * .2)); v1.copy(p.p).multiply(cs).applyQuaternion(cq).add(cp); q1.copy(cq).multiply(p.q); let size = cs.x;
        if (k > 0) { // river: a ribbon with a slow bend and a twist, sliding past with the scroll
          const x = p.u * 53 * pitch + flow, w = x * .62 + t * .22, sl = Math.cos(w) * .5 * .62, tw = Math.sin(x * .5 - t * .25 + 1) * .6 - .25;
          bx.set(1, sl, 0).normalize(); by.set(sl, -1, 0).normalize(); bz.set(0, 0, 1); // along, across, toward the viewer
          q3.setFromAxisAngle(bx, tw); by.applyQuaternion(q3); bz.applyQuaternion(q3); M.makeBasis(by, bx, bz); q2.setFromRotationMatrix(M);
          v2.set(x, Math.sin(w) * .5 + river - sink, Math.cos(x * .4) * .5).addScaledVector(by, p.across * S * 1.02);
          const loose = sc * (1 - .25 * p.r[2]), fall = Math.sin(t * .6 + p.r[1] * 9) * .12; v2.x += (p.r[0] - .5) * 4.2 * loose; v2.y += ((p.r[1] - .5) * 3.5 + fall) * loose; v2.z += (p.r[2] - .6) * 5 * loose;
          q2.multiply(q3.setFromAxisAngle(p.axis, loose * (4 + p.r[0] * 3 + t * .35)));
          const arc = Math.sin(k * Math.PI); v1.lerp(v2, k); v1.z += arc * (p.r[2] - .2) * 2.2; v1.y += arc * (p.r[1] - .5) * 2; q1.slerp(q2, k); size = mix(size, S, k); }
        M.compose(v1, q1, vs.set(size * mix(p.taper, 1, k), size, size)); links[p.kind].setMatrixAt(n[p.kind]++, M);
      }
      links.forEach(l => l.instanceMatrix.needsUpdate = true);
    }

    function clock(w = 0, hour = 0) { // hands show the viewer's local time
      const d = new Date(), sec = d.getSeconds() + d.getMilliseconds() / 1000, min = d.getMinutes() + sec / 60, now12 = d.getHours() % 12 + min / 60, hr = mix(now12, hour, w), ang = q => Math.PI / 2 - q * TAU;
      W.hands.s.rotation.z = ang((calm ? Math.floor(sec) : Math.floor(sec * 8) / 8) / 60); W.hands.m.rotation.z = ang(w ? hr : min / 60); W.hands.h.rotation.z = ang(hr / 12);
    }

    /* ---------- entrance ----------
       Seconds: show the logo, let go of it, build the watch, put the real one in place, open the cloudy mask, clear the sparks. */
    const CUE = { mark: [.15, 1], release: [1.7, 3.2], build: [2.6, 4.6], swap: 4.9, open: [5.2, 8.6], clear: [6.5, 8.2], end: 8.7 }, mark = $('#mark');
    let primed = 0, intro = null, introT = 0, introReady = false; const cue = k => clamp((introT - CUE[k][0]) / (CUE[k][1] - CUE[k][0]));
    const root = document.documentElement; if (root.classList.contains('intro')) { scrollTo({ top: 0, behavior: 'instant' }); clock(); intro = makeIntro(T, renderer, W, small ? 210 : 400); scene.add(intro.veil, intro.points); root.classList.add('veil'); }
    const skip = () => { if (intro && introT < CUE.open[0]) { introT = CUE.open[0]; intro.points.visible = false; mark.style.opacity = 0; } };
    $('#skip').addEventListener('click', skip); addEventListener('keydown', e => { if (['Escape', ' ', 'ArrowDown', 'PageDown', 'End'].includes(e.key)) skip(); }); addEventListener('scroll', () => { if (scrollY > 60) skip(); });

    /* ---------- ripples: rings that start with the shape of the case and relax into circles ---------- */
    const ripU = { o: { value: 0 }, t: { value: 0 } }, ripples = new T.Mesh(new T.PlaneGeometry(26, 26), new T.ShaderMaterial({ uniforms: ripU, transparent: true, depthWrite: false, side: T.DoubleSide, vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 p;uniform float o,t;
      void main(){float c=length(p),k=mix(3.1,2.,smoothstep(1.2,5.,c));vec2 q=abs(p)+.0001;float r=pow(pow(q.x,k)+pow(q.y,k),1./k);
      float f=r*1.55-t*.34+.06*sin(atan(p.y,p.x)*3.+t*.4),w=fwidth(f)*1.1+.012,d=abs(fract(f)-.5);float line=1.-smoothstep(w*.4,w*1.5,d),lip=1.-smoothstep(0.,.16,abs(fract(f-.1)-.5));
      float fade=smoothstep(1.12,1.5,r)*(1.-smoothstep(2.4,7.5,r))*o;gl_FragColor=vec4(mix(vec3(1.),vec3(.07,.09,.11),line),max(line*.42,lip*.3)*fade);}` })); ripples.visible = false; scene.add(ripples);
    const hull = W.pebbles.map(p => p.p.clone()); for (let i = 0; i < 12; i++) for (const z of [-.3, .3]) hull.push(new T.Vector3(Math.cos(i * TAU / 12) * 1.12, Math.sin(i * TAU / 12) * 1.12, z));
    let gap = 0; // how far the thickness readout still has to count down

    /* ---------- layout ---------- */
    const clockText = $('#time'), notes = $$('.notes div'), steps = $$('#steps li'), letters = $$('#top h1 span'), low = $('.low'), specRows = $$('#dl div'), fx = $$('.fx'), fname = $('#fname'); let vw, vh, sh, halfW, narrow, stepY = [], box = new Map();
    const ruler = document.createElement('div'); ruler.style.cssText = 'position:fixed;top:0;width:0;visibility:hidden'; document.body.append(ruler);
    // Phones: every chapter's words keep one place on the screen, and the watch gets whatever space they leave.
    function zones() {
      const first = e => [...e.children].find(q => !q.matches('.sr')).offsetTop, last = e => e.lastElementChild.offsetTop + e.lastElementChild.offsetHeight, gap = 18, z = {}, l = letters[0];
      for (const s of $$('section,footer')) { const c = s.querySelector('.copy'); if (c) z[s.id] = c.matches('.center') ? [last(c) + gap, sh * .965] : [sh * .05, first(c) - gap]; }
      z.top = [l.offsetTop + l.offsetHeight * .9, first(low) - gap]; z.parts[1] = Math.min(z.parts[1], $('#steps').firstElementChild.offsetTop - gap);
      z.finishes = [sh * .13 + vw * .2, $('#fdesc').offsetTop - 50 - gap]; z.end = [sh * .15 + vw * .2, sh - $('#end div').offsetHeight - 28 - gap]; z.story = z.finishes; return z;
    }
    function layout() {
      const w0 = vw, h0 = vh; vw = document.documentElement.clientWidth; vh = sh = innerHeight; narrow = vw <= 760 || vw / vh < .9; document.documentElement.classList.toggle('pocket', narrow);
      if (narrow) { ruler.style.height = '100lvh'; vh = ruler.offsetHeight || vh; ruler.style.height = '100svh'; sh = ruler.offsetHeight || vh; } // the browser's address bar may come and go without moving anything
      if (!narrow || vw !== w0 || vh !== h0) renderer.setPixelRatio(Math.min(devicePixelRatio, narrow ? 1.75 : 1.6)); if (!narrow || vw !== w0 || vh !== h0) renderer.setSize(vw, vh, false); fluid.V.px.value = renderer.getPixelRatio() * Math.max(.8, vh / 900); if (!narrow || vw !== w0 || vh !== h0) sky?.size(vw, vh);
      cam.aspect = vw / vh; cam.updateProjectionMatrix(); halfW = 10 * Math.tan(14 * Math.PI / 180) * cam.aspect;
      for (const s of $$('section,footer')) { const q = s.getBoundingClientRect(); box.set(s, { top: q.top + scrollY, h: q.height }); }
      const z = narrow && zones(); frames.forEach((f, i) => { f.v = narrow ? phone[i] : wide[i]; if (z) [f.v.za, f.v.zb] = z[f.el.id].map(q => q / vh); });
      for (const f of frames) { const q = box.get(f.el); f.at = q.top + f.p * Math.max(0, q.h - vh); }
      stepY = narrow ? steps.map((l, i) => box.get($('#parts')).top + vh * (.95 + i * .6)) : steps.map(l => { const q = l.getBoundingClientRect(); return q.top + scrollY + q.height / 2 - vh * .5; });
    }
    const through = (id, y) => { const q = box.get($(id)); return (y - q.top) / Math.max(1, q.h - vh); }; // 0 as a section pins, 1 as it lets go
    function pose(y) {
      let i = frames.findIndex(f => f.at > y); if (i < 0) return frames.at(-1).v; if (!i) return frames[0].v;
      const A = frames[i - 1], B = frames[i], t = smooth((y - A.at) / (B.at - A.at)), o = {};
      for (const k of NUM) o[k] = mix(A.v[k], B.v[k], t); o.c = A.v.c.map((q, n) => q.map((v, j) => mix(v, B.v.c[n][j], t))); return o;
    }
    function focusAt(y) { // which layer the copy is talking about, as a fraction between layers
      if (y <= stepY[0]) return 0; for (let i = 1; i < stepY.length; i++) if (y < stepY[i]) { const t = (y - stepY[i - 1]) / (stepY[i] - stepY[i - 1]); return i - 1 + smooth(narrow ? clamp((t - .16) / .68) : t); } return stepY.length - 1;
    }

    /* ---------- metals and dragging ---------- */
    let spin = 0, spinV = 0, tilt = 0, metal = '', coat = '';
    const wear = (k, now) => { if (k !== coat) W.setFinish(FINISHES[coat = k], now); };
    function choose(k, now) { if (k === metal) return; metal = k; const f = FINISHES[k]; wear(k, now); fname.textContent = f.name; fname.style.setProperty('--n', f.name.length); $('#fdesc').textContent = f.desc;
      $$('#swatches button').forEach(x => x.setAttribute('aria-pressed', x.dataset.f === k)); }
    $('#swatches').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const q = box.get($('#finishes')); scrollTo({ top: q.top + (METALS.indexOf(b.dataset.f) / 4 + .12) * (q.h - vh), behavior: calm ? 'instant' : 'smooth' }); });
    let drag = null; $('#stage').addEventListener('pointerdown', e => drag = [e.clientX, e.clientY]);
    const hand = { x: 0, y: 0, vx: 0, vy: 0, on: false, touch: false }; let mx = 0, my = 0, px = 0, py = 0;
    addEventListener('pointermove', e => { const nx = e.clientX / vw - .5, ny = e.clientY / vh - .5; if (hand.on) { hand.vx += (nx - mx) * 2 * halfW; hand.vy -= (ny - my) * 5; } hand.on = true; hand.touch = e.pointerType === 'touch'; mx = nx; my = ny;
      if (!drag) return; spinV = (e.clientX - drag[0]) * .008; spin += spinV; if (e.pointerType === 'mouse') tilt = clamp(tilt + (e.clientY - drag[1]) * .005, -.8, .8); drag = [e.clientX, e.clientY]; });
    for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { drag = null; if (e.pointerType === 'touch') hand.on = false; });
    choose('steel', true);

    /* ---------- story: fading words, drifting pictures ---------- */
    const words = $$('[data-fade]').flatMap(p => split(p, ' ')), pics = $$('.tale figure');
    let wordAt = [], picAt = [];
    function measureStory() { // offsets are read without the moving transforms
      wordAt = words.map(w => { const q = w.getBoundingClientRect(); return [q.top + scrollY + q.height / 2, q.left / vw]; });
      pics.forEach(f => f.style.transform = ''); picAt = pics.map(f => { const q = f.getBoundingClientRect(); return [q.top + scrollY, q.height]; });
    }
    function story() {
      const q = box.get($('#story')), y = scrollY; if (calm || y < q.top - vh || y > q.top + q.h) return;
      words.forEach((w, i) => { const a = (wordAt[i][0] - y) / vh, x = wordAt[i][1] * .13; // the fade runs along each line, then down to the next
        w.style.opacity = mix(.1, 1, smooth(clamp((.84 - a - x) / .22)) * smooth(clamp((a - .04 + (.13 - x) * .4) / .18))); });
      const drag = clamp((y - cur) / vh, -.6, .6); // how far the eased scroll is behind the real one
      pics.forEach((f, i) => { const [top, h] = picAt[i], c = (top + h / 2 - y) / vh - .5; if (Math.abs(c) > 1.4) return; const I = 1 - (1 - clamp((1.04 - (top - y) / vh) / .62)) ** 3, o = (1 - I) * 100, deep = Math.abs(f.dataset.speed);
        f.style.transform = `translate3d(0,${(c * f.dataset.speed + drag * (.1 + deep)) * 100}vh,0)`; f.style.clipPath = { down: `inset(${o}% 0 0 0)`, left: `inset(0 ${o}% 0 0)`, right: `inset(0 0 0 ${o}%)`, mid: `inset(${o / 2}% ${o / 3}%)` }[f.dataset.from];
        f.firstElementChild.style.transform = `translate3d(${px * -2.5}%,${clamp(c, -1, 1) * -6}%,0) scale(${mix(1.4, 1.06, I)})`; }); // each photo settles from close up, and shifts a little with the cursor
    }

    /* ---------- phones: each chapter's words fade in and out where they stand ---------- */
    const chapters = $$('section .copy:not(.low)').map(c => ({ c, sec: c.closest('section') })), LATE = { night: .22, parts: 0 };
    function pocket(y) {
      for (const { c, sec } of chapters) { const q = box.get(sec), a = (y - q.top) / vh, b = sec.id === 'parts' ? (stepY[0] - y) / vh - .62 : (q.h - vh) / vh - a;
        const I = sec.id === 'specs' && !calm ? 1 : smooth(clamp((a + (sec.id === 'bracelet' ? -.5 : .38)) / .24)), O = smooth(clamp((b + .32 - (LATE[sec.id] || 0)) / .2)); c.style.opacity = I * O; if (!calm) c.style.transform = `translate3d(0,${(1 - I) * 16 - (1 - O) * 16}px,0)`; }
    }

    /* ---------- type that moves with the scroll ---------- */
    function type(y, rise) {
      story();
      const t = clamp(through('#top', y), 0, 1.4), e = smooth(clamp(t));
      letters.forEach((l, i) => { const inY = calm ? 0 : (1 - smooth(clamp(rise * 1.6 - i * .12))) * 110, k = [.9, .35, .7, .2, 1][i]; // each letter leaves at its own pace
        l.style.transform = calm ? '' : `translate3d(${(i - 2) * e * 7}vw,${inY - e * k * 95}vh,0)`; l.style.opacity = clamp(1.5 - t * 1.6); });
      low.style.opacity = clamp(1 - y / (vh * .35));
      for (const h of heads) { const q = box.get(h.sec), a = y - q.top, b = q.h - vh - a, tall = h.sec.id === 'parts';
        if (calm || a < -vh || (b < -vh && !tall)) continue;
        if (narrow) { h.words.forEach((w, i) => { const I = smooth(clamp((a / vh + .4 - i * .025) / .24)); w.style.opacity = I; w.style.transform = `translate3d(0,${(1 - I) * 45}%,0)`; }); continue; }
        h.words.forEach((w, i) => { const I = smooth(clamp((a / vh + .42 - i * .05) / .3)), O = tall ? 1 : smooth(clamp((b / vh + .22 - i * .03) / .3)); w.style.opacity = I * O; w.style.transform = `translate3d(0,${(1 - I) * 85 - (1 - O) * 85}%,0) rotate(${(1 - I) * 5}deg)`; }); }
      if (narrow) pocket(y); else $('#stone .copy').style.opacity = clamp(1 - (through('#stone', y) - .6) * 9);
      const dd = through('#day', y); if (dd > -.5 && dd < 1.5) { const mins = Math.round(mix(390, 1185, clamp(dd)) / 5) * 5; clockText.textContent = `${String(mins / 60 | 0).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;
        const gate = calm || narrow ? 1 : clamp((dd + .14) * 9) * clamp((1.07 - dd) * 9); clockText.style.opacity = gate;
        notes.forEach((q, i) => { const c = dd * 3 - i, I = i ? smooth(clamp((c + (narrow ? 0 : .08)) / .2)) : 1, O = i < 2 ? smooth(clamp((1.0 - c) / .2)) : 1; q.style.opacity = I * O * gate; q.style.transform = calm ? '' : `translate3d(0,${((1 - I) - (1 - O)) * (narrow ? 8 : 36)}px,0)`; }); }
      const p = smooth(clamp((through('#profile', y) - (narrow ? .08 : -.02)) / .42)); gap = calm ? 0 : 1 - p; $('#mm').textContent = (11.2 + 26.8 * gap).toFixed(1);
      const f = through('#finishes', y), idx = clamp(Math.floor(f * 4 + .12), 0, 3); choose(METALS[f < 0 ? 0 : idx]); wear(f > 1.06 ? 'steel' : metal); /* back to steel during the turn after gold */ const loc = clamp(f * 4 - idx, -.12, .88); // the name sweeps across behind the watch
      if (!calm) fname.style.transform = `translate3d(${(idx % 2 ? -1 : 1) * (.4 - loc) * (narrow ? 24 : f < .03 ? 60 : 78)}vw,0,0)`; fname.style.opacity = clamp((loc + .13) * 9) * clamp(idx === 3 ? 1 : (.9 - loc) * 9) * clamp(f < 0 ? 1 + f * 18 : narrow ? 1 - (f - 1) * 18 : 1);
      fx.forEach(q => q.classList.toggle('on', f > -.015 && f < 1.02));
      const st = (y - box.get($('#specs')).top) / vh; if (!calm) specRows.forEach((r, i) => { const I = smooth(clamp((st + .5 - (i % 3) * .1) / .4)); r.style.opacity = I; r.style.transform = `translate3d(0,${(1 - I) * 36}px,0)`; });
      const en = clamp(1 - (box.get($('#end')).top - y) / vh); if (!calm) endL.forEach((l, i) => l.style.transform = `translate3d(${(i - 2) * (1 - en) * 9}vw,${(1 - en) * [60, -40, 80, -60, 50][i]}%,0)`); $('#end .word').style.opacity = narrow ? smooth(clamp((en - .4) / .4)) : 1;
      steps.forEach((l, i) => { const d = (y - stepY[i]) / vh; l.style.opacity = narrow ? smooth(clamp((.29 - Math.abs(d)) / .1)) : clamp(1.7 - Math.abs(d) / .3); if (narrow && !calm) l.style.transform = `translate3d(0,${clamp(-d * 60, -12, 12)}px,0)`; });
    }

    /* ---------- frame ---------- */
    const css = document.documentElement.style, str = q => `rgb(${q.map(Math.round)})`;
    let cur = scrollY, vel = 0, focus = 0, t0 = performance.now(), born = t0, light = null, warm = 0, ft = 0;
    function frame(now) {
      const dt = Math.min(.05, (now - t0) / 1000), t = calm ? 0 : now / 1000; t0 = now;
      const ease = k => calm ? 1 : 1 - Math.exp(-dt * k);
      if (intro && introReady && primed > 1) { introT += dt; if (introT > CUE.end) { intro.dispose(); intro = null; born = -1e9; root.classList.remove('veil'); } }
      const shown = !intro || introT > CUE.swap; if (introT > CUE.open[0]) root.classList.remove('intro');
      const was = cur; cur += (scrollY - cur) * ease(5.5); vel += (clamp((cur - was) / vh / Math.max(dt, .001), -2.5, 2.5) - vel) * ease(6);
      const v = pose(cur), rise = calm ? 1 : 1 - (1 - (intro ? 1 : clamp((now - born) / 2400))) ** 4;
      focus = focusAt(cur);

      css.setProperty('--bg', str(v.c[0])); sky?.draw(v.c[0], v.c[1], t, cur / vh * .16);
      const isLight = (v.c[0][0] * .3 + v.c[0][1] * .59 + v.c[0][2] * .11) > 112; if (isLight !== light) { light = isLight; css.setProperty('--ink', light ? '#111316' : '#f1f1ee'); }
      type(cur, rise);

      // watch pose: the keyframe, plus drag, cursor, a slow float, and a lean into fast scrolling
      const showing = fx[0].classList.contains('on'); if (!drag) { spin += spinV; spinV *= Math.exp(-dt * 3); spin *= Math.exp(-dt * (showing ? .25 : 3)); tilt *= Math.exp(-dt * (showing ? .5 : 3)); }
      px += ((hand.touch ? 0 : mx) - px) * ease(3); py += ((hand.touch ? 0 : my) - py) * ease(3); const par = calm ? 0 : .2, lean = calm ? 0 : narrow ? vel * .5 : vel;
      pivot.rotation.set(v.rx + tilt + py * par + lean * .09, v.ry + spin + px * par - (intro ? (1 - clamp((introT - 2.5) / 5.4)) ** 3 * 2.6 : (1 - rise) * 5) + Math.sin(t * .5) * (calm ? 0 : .03), v.rz + lean * .035, 'XYZ');
      let size = v.s * (narrow ? .78 : clamp(cam.aspect / 1.5, .72, 1)) * (intro ? 1 : mix(.5, 1, rise)), X = v.x * halfW, lift = 0;
      if (narrow) { // measure the turned watch, then scale and centre it inside the free space
        let l = 9, r = -9, d = 9, u = -9; for (const p of hull) { v1.copy(p).multiplyScalar(size).applyQuaternion(pivot.quaternion); const k = 10 / (10 - v1.z); l = Math.min(l, v1.x * k); r = Math.max(r, v1.x * k); d = Math.min(d, v1.y * k); u = Math.max(u, v1.y * k); }
        const own = 1 - v.free, f = mix(1, Math.min(1, halfW * 1.84 / (r - l), (v.zb - v.za) * 4.987 / (u - d)), own); size *= f; X = -(l + r) / 2 * f * own; lift = (.5 - (v.za + v.zb) / 2) * 4.987; v.y -= (u + d) / 2 * f * own; }
      pivot.scale.setScalar(size); pivot.position.set(X, v.y + lift + Math.sin(t * .8) * .035 - lean * .05, 0);

      // layers: the outermost leave first, and the one being described sits at the centre
      const f0 = Math.floor(focus), fz = mix(away[f0], away[Math.min(8, f0 + 1)], focus - f0);
      ORDER.forEach((k, i) => { const g = P[k], late = .5 - Math.abs(i - 4) / 8, e = smooth(clamp((v.ex - late * .5) / (1 - late * .5 || 1))), out = movement.has(k) ? 0 : smooth(v.solo) * (i < 4 ? 11 + i * -.6 : -14);
        g.position.z = mix(away[i] * e, (4.9 - i) * .55 * v.ex, movement.has(k) ? v.solo : 0) + out; g.position.x = g.position.y = 0;
        if (narrow && v.ex > 0) { const d = i - focus, side = (k === 'case' ? 3.4 * clamp(d / .9) ** 2 : 2.6 * clamp(d - 1, 0, 1.3) ** 2) * smooth(v.ex) * (1 - v.solo); if (side) { v1.set(side / size, 0, 0).applyQuaternion(cq.copy(pivot.quaternion).invert()); g.position.x = v1.x; g.position.y = v1.y; g.position.z += v1.z; } } // the next layers wait off to the side
        g.visible = movement.has(k) || v.solo < .93; });
      W.root.position.z = -fz * smooth(v.ex) * (1 - v.solo); pivot.updateMatrixWorld(true);
      const rv = through('#bracelet', cur); braid(v.br, v.sc, mix(1.4, -1.4, clamp(rv, -.2, 1.2)), t, P.case.visible && shown, v.riv * (narrow ? -4.6 : 4.6), narrow ? lift : -.95); W.root.visible = shown;

      ripples.visible = v.rip > .01; if (ripples.visible) { ripples.position.copy(pivot.position); ripples.position.y -= .3 * size; ripples.position.z -= 1.9 * size; ripples.scale.setScalar(size); ripples.rotation.set(-1.22, 0, v.rz); ripU.o.value = v.rip; ripU.t.value = t + cur / vh * 1.5; }
      ring.visible = v.ring > .01; if (ring.visible) { const c = through('#case', cur); ring.position.copy(pivot.position); ring.position.y -= .3; ring.scale.setScalar((narrow ? .46 : .68 * clamp(cam.aspect / 1.6, .7, 1)) * mix(1.7, 1, smooth(v.ring))); ring.rotation.set(.46 + py * .2, 0, mix(-.3, .22, c)); band.rotation.y = -c * 4.2 - t * .16; ringM.opacity = v.ring; ringB.opacity = v.ring * .22; ringM.color.set(light ? '#111316' : '#f1f1ee'); ringB.color.copy(ringM.color); }

      // mechanism
      const dp = clamp(through('#day', cur), 0, 1), hour = mix(6.5, 19.75, dp); clock(v.day, hour); const whirl = smooth(v.solo) * TAU * 2; W.hands.m.rotation.z += whirl; W.hands.h.rotation.z += whirl / 12;
      const beat = calm ? 0 : Math.sin(t * TAU * .8); W.balance.rotation.z = beat * 2.1; W.spring.scale.setScalar(1 + beat * .07); W.spring.rotation.z = beat * .35;
      if (!calm) W.wheels.forEach(([g, s]) => g.rotation.z += s * dt * (1 + Math.max(0, beat))); W.rotor.rotation.z = cur * .0022 + Math.sin(t * .7) * (calm ? 0 : .12);

      W.tint(ease(5)); W.setLume(v.lume); const l = v.lit * mix(.05, 1, rise); W.setLight(l); key.intensity = 2.3 * l; rim.intensity = 1.1 * l;
      // the sun climbs from the left, passes over and sets on the right; its shadow does the opposite
      const a = mix(.9, .1, dp) * Math.PI, high = Math.sin(a), edge = Math.abs(dp - .5) * 2; sun.set(Math.cos(a) * 6.5, high * (narrow ? 1.9 : 4.6) + .4, 5.2 + high * 2.6);
      key.position.lerpVectors(HOME, sun, v.day); key.color.copy(WHITE).lerp(dp < .5 ? COOL : WARM, v.day * smooth(edge)); wall.visible = v.day > .01; wall.material.opacity = v.day * (narrow ? .2 : .34); wall.position.z = -2.75 * size;

      // the current
      fluid.points.visible = v.pt > .005; if (fluid.points.visible) { const k = narrow ? Math.min(.58, (v.zb - v.za) * .84) : .78, cx = X * (1 - v.pm), cy = lift * .9; fluid.points.position.set(cx, cy, 0); fluid.points.scale.setScalar(k);
        fluid.U.form.value = v.pm; fluid.U.beat.value = beat; fluid.V.o.value = v.pt; fluid.U.hand.value.set(hand.on ? (mx * 2 * halfW - cx) / k : 99, (-my * 4.99 - cy) / k, 0); fluid.U.push.value.set(hand.vx, hand.vy);
        if (warm < 90) { const n = calm ? 90 : 12; for (let i = 0; i < n; i++) { ft += .033; fluid.step(.033, ft); } warm += n; } else if (!calm) { ft += dt; fluid.step(dt, ft); } }
      if (intro && introReady) { const u = intro.U; u.release.value = cue('release'); u.build.value = cue('build'); u.loose.value = smooth(cue('clear')); u.pose.value.copy(pivot.matrixWorld);
        u.hand.value.set(hand.on ? mx * 2 * halfW : 99, -my * 4.99, 0); u.push.value.set(hand.vx, hand.vy); const r = cue('release'), m = smooth(cue('mark')), x = (r * 1.75 - .12) * 100; intro.V.o.value = clamp(r * 9) * (1 - smooth(cue('clear')));
        mark.style.opacity = r < .72 ? m : 0; mark.style.scale = mix(.94, 1, m); mark.style.maskImage = mark.style.webkitMaskImage = r ? `linear-gradient(90deg,transparent ${x}%,#000 ${x + 24}%)` : '';
        intro.V.px.value = fluid.V.px.value; const k = cue('open'); intro.V.open.value = mix(k, smooth(k), .6); intro.V.time.value = introT; intro.V.aspect.value = cam.aspect; intro.step(dt, introT); }
      hand.vx *= .86; hand.vy *= .86;
      if (intro && introReady && primed < 2) { // draw everything once behind the dark, so nothing has to be prepared mid-animation
        primed++; const off = []; scene.traverse(o => { off.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; }); renderer.render(scene, cam); off.forEach(([o, a, b]) => { o.visible = a; o.frustumCulled = b; }); }
      renderer.render(scene, cam); requestAnimationFrame(frame);
    }
    const relayout = () => { layout(); measureStory(); }; drawRing(); relayout(); cur = scrollY; addEventListener('resize', relayout); new ResizeObserver(relayout).observe(document.body);
    document.fonts && Promise.allSettled(['Mona Sans', 'Kamerik 105', 'Outfit'].map(f => document.fonts.load(`400 40px "${f}"`))).then(() => document.fonts.ready).then(() => { W.redraw(); drawRing(); relayout(); }).catch(() => {});
    if (intro) { const go = () => { if (introReady || !intro) return; const share = narrow ? .42 : .2; mark.style.width = share * 100 + 'vw'; intro.setLogo(halfW * 2 * share, mark); introReady = true; }; (document.fonts?.load('450 40px "Mona Sans"') || Promise.resolve()).then(go, go); setTimeout(go, 2500); }
    requestAnimationFrame(n => { t0 = born = n; frame(n); });
  }
}
