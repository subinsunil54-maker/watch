/* Brasa 38: the watch itself. Every part is generated here; there are no model files.
   The watch faces +Z. 1 unit is about 19 mm. buildWatch() returns the parts as separate
   groups so scene.js can lift them apart. */
const FINISHES = {
  steel:  { name: 'Steel',  desc: 'Brushed and polished steel with a smoked slate dial.',    metal: '#d9dbdd', dial: '#34424d', mark: '#f2f1ec', hand: '#ff6a2c' },
  copper: { name: 'Copper', desc: 'Solid copper that darkens with wear, over an oxblood dial.', metal: '#d98f6c', dial: '#4a121c', mark: '#f7e2d4', hand: '#ffc7a0' },
  onyx:   { name: 'Onyx',   desc: 'Carbon-blackened steel and a dial with almost no colour.', metal: '#3c3e42', dial: '#0f1012', mark: '#d9dadb', hand: '#ff6a2c' },
  gold:   { name: 'Gold',   desc: 'Yellow gold throughout, with a pale champagne dial.',      metal: '#e6bd68', dial: '#e6d5ae', mark: '#4a3410', hand: '#7a2a12' }
};

function buildWatch(T) {
  const TAU = Math.PI * 2, mats = [];
  const mat = (o, phys) => { const m = new T[phys ? 'MeshPhysicalMaterial' : 'MeshStandardMaterial'](o); m.userData.env = o.envMapIntensity ?? 1; mats.push(m); return m; };
  const mesh = (g, m, cast = true) => { const o = new T.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; return o; };

  /* ---------- geometry helpers ---------- */
  // Sweep a profile of [radius, z] around Z. `fn(r, angle)` bends the radius, which makes
  // cushions, flutes and gear teeth out of the same code. Each inner array is one smooth run.
  function loft(runs, seg = 160, fn = r => r) {
    const p = [], idx = [], uv = [];
    for (const run of runs) {
      const base = p.length / 3;
      for (const [r, z] of run) for (let i = 0; i < seg; i++) {
        const a = i / seg * TAU, R = fn(r, a), x = Math.cos(a) * R, y = Math.sin(a) * R;
        p.push(x, y, z); uv.push(x / 2 + .5, y / 2 + .5);
      }
      for (let k = 0; k < run.length - 1; k++) for (let i = 0; i < seg; i++) {
        const j = (i + 1) % seg, a = base + k * seg + i, b = base + k * seg + j, c = a + seg, d = b + seg;
        idx.push(a, b, d, a, d, c);
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  // Flat facets with crisp edges: every segment of the polyline becomes its own run.
  const crisp = pts => pts.slice(1).map((q, i) => [pts[i], q]);
  function plate(shape, depth, bevel = .008, curve = 40) {
    const g = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: curve });
    const P = g.attributes.position, U = g.attributes.uv;
    for (let i = 0; i < P.count; i++) U.setXY(i, P.getX(i) / 2 + .5, P.getY(i) / 2 + .5);
    return g;
  }
  const circle = (r, x = 0, y = 0) => { const s = new T.Path(); s.absarc(x, y, r, 0, TAU, true); return s; };
  const disc = r => { const s = new T.Shape(); s.absarc(0, 0, r, 0, TAU); return s; };
  const poly = pts => new T.Shape(pts.map(p => new T.Vector2(...p)));
  // The case outline: a superellipse, between a circle and a square.
  const N = 3.1, cushion = (r, a) => r / Math.pow(Math.abs(Math.cos(a)) ** N + Math.abs(Math.sin(a)) ** N, 1 / N);

  /* ---------- textures ---------- */
  function tex(size, draw, srgb) {
    const c = document.createElement('canvas'); c.width = c.height = size;
    const x = c.getContext('2d'); draw(x, size);
    const t = new T.CanvasTexture(c); t.anisotropy = 8; if (srgb) t.colorSpace = T.SRGBColorSpace;
    t.userData = { x, size }; return t;
  }
  const grey = (v, a = 1) => `rgba(${v},${v},${v},${a})`, rnd = (a, b) => a + Math.random() * (b - a);
  const brushed = tex(512, (x, s) => { x.fillStyle = grey(150); x.fillRect(0, 0, s, s); for (let i = 0; i < 2600; i++) { x.fillStyle = grey(rnd(60, 240) | 0, .16); x.fillRect(rnd(-s / 3, s), rnd(0, s), rnd(s / 4, s), 1); } });
  const grain = tex(1024, (x, s) => { // overlapping swirls, as on a real mainplate
    x.fillStyle = grey(128); x.fillRect(0, 0, s, s);
    for (let j = 0; j < 27; j++) for (let i = 0; i < 27; i++) { const X = i * 40 + (j % 2) * 20, Y = j * 40;
      for (let r = 2; r < 27; r += 3) { x.strokeStyle = grey(r % 2 ? 200 : 60, .5); x.beginPath(); x.arc(X, Y, r, 0, TAU); x.stroke(); } } });
  const stripes = tex(1024, (x, s) => { for (let i = 0; i < s; i++) { const t = (i % 74) / 74, u = t < .86 ? t / .86 : (1 - t) / .14; x.fillStyle = grey(90 + 110 * u | 0); x.fillRect(i, 0, 1, s); } });
  const rays = tex(1024, (x, s) => { x.fillStyle = grey(128); x.fillRect(0, 0, s, s); x.translate(s / 2, s / 2);
    for (let i = 0; i < 120; i++) { const a = i / 120 * TAU, g = x.createLinearGradient(0, -s * .017, 0, s * .017); g.addColorStop(0, grey(40)); g.addColorStop(.5, grey(230)); g.addColorStop(1, grey(40));
      x.save(); x.rotate(a); x.fillStyle = g; x.beginPath(); x.moveTo(40, 0); x.lineTo(s * .41, -s * .0205); x.lineTo(s * .41, s * .0205); x.fill(); x.restore(); } });

  const lumeC = new T.Color('#ff6a2c');
  const steel = mat({ color: '#dcd8d5', metalness: 1, roughness: .34, bumpMap: brushed, bumpScale: .25, envMapIntensity: 1.15 });
  const shine = mat({ color: '#e6e2df', metalness: 1, roughness: .15, envMapIntensity: 1.25 });
  const plateM = mat({ color: '#b9b4ae', metalness: 1, roughness: .4, bumpMap: grain, bumpScale: 1.1 });
  const bridgeM = mat({ color: '#cfc2bc', metalness: 1, roughness: .33, bumpMap: stripes, bumpScale: 1.6 });
  const brass = mat({ color: '#dca766', metalness: 1, roughness: .24 });
  const dark = mat({ color: '#54575b', metalness: 1, roughness: .3 });
  const ruby = mat({ color: '#e0103f', roughness: .08, metalness: 0, emissive: '#5a0016', clearcoat: 1 }, true);
  const screw = mat({ color: '#8f3a6a', metalness: 1, roughness: .18 });
  const handM = mat({ color: '#f6efe9', metalness: 1, roughness: .16 });
  const needle = mat({ color: '#ff5a24', roughness: .4, metalness: .1, emissive: '#ff5a24', emissiveIntensity: .12 });
  const lume = mat({ color: '#fff1e4', roughness: .6, emissive: lumeC, emissiveIntensity: 0 });
  const glass = mat({ color: '#ffffff', roughness: .02, metalness: 0, transparent: true, opacity: .2, clearcoat: 1, envMapIntensity: 2.6, depthWrite: false }, true);

  /* ---------- parts ---------- */
  const P = {}; for (const k of ['crystal', 'bezel', 'hands', 'dial', 'plate', 'train', 'bridge', 'rotor', 'case']) P[k] = new T.Group();
  const instances = (geo, m, list) => { const I = new T.InstancedMesh(geo, m, list.length), o = new T.Object3D();
    list.forEach(([x, y, z = 0, rot = 0, sx = 1, sy = 1], i) => { o.position.set(x, y, z); o.rotation.z = rot; o.scale.set(sx, sy, 1); o.updateMatrix(); I.setMatrixAt(i, o.matrix); });
    I.castShadow = I.receiveShadow = true; return I; };

  // Crystal: a shallow dome with a chamfered rim.
  { const dome = []; for (let i = 0; i <= 18; i++) { const t = i / 18; dome.push([.8 * (1 - t) + .0005, .255 + .075 * Math.sqrt(1 - (1 - t) ** 2)]); }
    P.crystal.add(mesh(loft([[[.8, .2], [.8, .255]], dome], 96), glass, false));
    P.crystal.add(mesh(loft(crisp([[.805, .2], [.812, .25], [.797, .257]]), 96), shine, false)); }

  // Fluted ring and the sloped wall inside it.
  { const flutes = (r, a) => r * (1 + .0085 * Math.abs(Math.sin(a * 60)));
    P.bezel.add(mesh(loft([[[.955, .165], [.955, .215]], [[.955, .215], [.91, .262]]], 960, flutes), shine));
    P.bezel.add(mesh(loft(crisp([[.912, .258], [.89, .272], [.83, .272], [.815, .255], [.815, .2]]), 200), shine));
    P.bezel.add(mesh(loft(crisp([[.815, .2], [.77, .128]]), 200), dark));
    const t = []; for (let i = 0; i < 60; i++) { const a = i / 60 * TAU; t.push([Math.cos(a) * .792, Math.sin(a) * .792, .168, a, 1, i % 5 ? 1 : 2.6]); }
    P.bezel.add(instances(new T.BoxGeometry(.034, .006, .012), handM, t)); }

  // Dial, with the balance window at nine.
  const dialTex = tex(2048, () => {}, true);
  const dialM = mat({ map: dialTex, bumpMap: rays, bumpScale: 1.1, metalness: .62, roughness: .36 });
  const MARKS = [...Array(12).keys()].filter(h => h !== 9);
  const hourAngle = h => Math.PI / 2 - h / 12 * TAU, markLen = h => h % 3 ? .15 : .21;
  { const s = disc(.8); s.holes.push(circle(.225, -.4, 0));
    const d = mesh(plate(s, .022, .003, 90), dialM); d.position.z = .096; P.dial.add(d);
    P.dial.add(Object.assign(mesh(loft(crisp([[.222, 0], [.222, .02], [.232, .028], [.248, .02], [.25, 0]]), 90), shine), {}));
    P.dial.children[1].position.set(-.4, 0, .112);
    const ember = w => poly([[-.5, 0], [-.38, -w], [.5, -w * .45], [.5, w * .45], [-.38, w]]); // a tapered coal
    const at = h => { const a = hourAngle(h), L = markLen(h), r = .735 - L / 2; return [Math.cos(a) * r, Math.sin(a) * r, .122, a, L, 1]; };
    P.dial.add(instances(plate(ember(.03), .02, .004), handM, MARKS.map(at)));
    const inner = instances(plate(ember(.017), .004, 0), lume, MARKS.map(h => { const q = at(h); q[2] = .147; q[4] *= .86; return q; })); inner.castShadow = false; P.dial.add(inner); }

  // Hands. Each sits in its own pivot so scene.js can set the time.
  const hands = {};
  { const blade = (len, w) => poly([[-.0, -w * .5], [len * .62, -w], [len, 0], [len * .62, w], [0, w * .5]]);
    const add = (k, len, w, z) => { const g = new T.Group(); g.add(mesh(plate(blade(len, w), .01, .004), handM));
      const l = mesh(plate(poly([[len * .3, -w * .34], [len * .62, -w * .6], [len * .9, 0], [len * .62, w * .6], [len * .3, w * .34]]), .003, 0), lume, false); l.position.z = .015; g.add(l); g.position.z = z; hands[k] = g; P.hands.add(g); };
    add('h', .44, .04, .152); add('m', .67, .032, .172);
    const s = new T.Group(); s.add(mesh(plate(poly([[-.2, -.011], [.7, -.003], [.7, .003], [-.2, .011]]), .005, .001), needle));
    const tail = mesh(plate(disc(.026), .006, .002), needle); tail.position.x = -.2; s.add(tail); s.position.z = .192; hands.s = s; P.hands.add(s);
    P.hands.add(mesh(loft([[[.036, .15], [.036, .2]], [[.036, .2], [.026, .21], [.0005, .212]]], 48), needle)); }

  // Mainplate.
  { const s = disc(.83); [[.232, -.4, 0], [.05, .25, -.35], [.035, .3, .3], [.03, -.15, .42], [.06, .0, -.68], [.045, .62, .05]].forEach(([r, x, y]) => s.holes.push(circle(r, x, y)));
    const p = mesh(plate(s, .04, .006, 90), plateM); p.position.z = .028; P.plate.add(p);
    const ring = mesh(loft(crisp([[.835, .02], [.835, .08], [.8, .08], [.8, .072]]), 160), shine); P.plate.add(ring);
    P.plate.add(instances(loft([[[.03, 0], [.03, .012], [.0005, .014]]], 24), ruby, [[.14, .1, .076], [.45, .42, .076], [-.3, .6, .076], [.5, -.1, .076], [-.2, -.52, .076]])); }

  // Wheels. loft's radius function cuts the teeth; a spoked disc fills the middle.
  const wheels = [];
  function wheel(r, teeth, x, y, z, speed, m = brass, spokes = 5) {
    const g = new T.Group(), s = disc(r * .97); s.holes.push(circle(.0001));
    s.holes.length = 0;
    for (let i = 0; i < spokes; i++) { const a = i / spokes * TAU, b = a + TAU / spokes, pad = .2, h = new T.Path(), r1 = r * .8, r0 = r * .26;
      h.absarc(0, 0, r1, a + pad * .5, b - pad * .5, false); h.absarc(0, 0, r0, b - pad * 1.3, a + pad * 1.3, true); s.holes.push(h); }
    g.add(mesh(plate(s, .014, .002, 60), m));
    const tooth = (q, a) => q < r * .95 ? q : q + r * .035 + Math.max(-.011, Math.min(.011, Math.sin(a * teeth) * .02));
    g.add(mesh(loft(crisp([[r * .9, .015], [r * .97, .015], [r * .97, 0], [r * .9, 0]]), teeth * 8, tooth), m));
    g.add(mesh(loft(crisp([[.0005, .035], [r * .12, .035], [r * .16, .015], [r * .16, -.02], [.0005, -.02]]), 32), shine));
    g.position.set(x, y, z); P.train.add(g); wheels.push([g, speed]); return g;
  }
  const barrel = wheel(.3, 64, .27, -.36, -.03, .12, brass, 6);
  barrel.add(mesh(loft(crisp([[.0005, -.012], [.2, -.012], [.2, .03], [.0005, .03]]), 80), steel));
  wheel(.25, 56, .02, .08, -.05, -.3); wheel(.2, 48, .33, .32, -.035, .5); wheel(.15, 30, -.12, .46, -.05, -1.2, brass, 4);

  // Balance wheel and hairspring, centred behind the dial window.
  const balance = new T.Group(); balance.position.set(-.4, 0, -.005); P.train.add(balance);
  balance.add(mesh(loft(crisp([[.205, -.018], [.205, .018], [.175, .018], [.175, -.018], [.205, -.018]]), 120), brass));
  for (const a of [0, TAU / 3, TAU * 2 / 3]) { const b = mesh(new T.BoxGeometry(.19, .018, .012), brass); b.position.set(Math.cos(a) * .095, Math.sin(a) * .095, 0); b.rotation.z = a; balance.add(b); }
  balance.add(instances(new T.CylinderGeometry(.012, .012, .022, 12), shine, [...Array(12)].map((_, i) => { const a = (i + .5) / 12 * TAU; return [Math.cos(a) * .214, Math.sin(a) * .214, 0, a + Math.PI / 2]; })));
  balance.add(mesh(loft([[[.024, -.03], [.024, .022]], [[.024, .022], [.0005, .026]]], 24), ruby));
  const spring = new T.Group(); spring.position.set(-.4, 0, -.032); P.train.add(spring);
  { const pts = []; for (let i = 0; i <= 420; i++) { const t = i / 420, a = t * 7.5 * TAU, r = .03 + .125 * t; pts.push(new T.Vector3(Math.cos(a) * r, Math.sin(a) * r, 0)); }
    spring.add(mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 900, .0028, 5), screw, false)); }

  // Bridges, seen from the back.
  const jewels = [], screws = [];
  { const s = new T.Shape(); s.absarc(0, 0, .8, -1.95, 1.75, false); s.absarc(-.4, 0, .36, 1.15, -1.15, true);
    s.holes.push(circle(.19, .33, .32), circle(.215, .27, -.36));
    const b = mesh(plate(s, .035, .009, 80), bridgeM); b.position.z = -.118; P.bridge.add(b);
    const c = poly([[-.8, -.1], [-.46, -.055], [-.36, -.05], [-.335, 0], [-.36, .05], [-.46, .055], [-.8, .1]]);
    const k = mesh(plate(c, .03, .008), bridgeM); k.position.z = -.118; P.bridge.add(k);
    const arms = mesh(plate(poly([[.12, .3], [.54, .3], [.54, .34], [.12, .34]]), .02, .004), bridgeM); arms.position.z = -.108; P.bridge.add(arms);
    const arm2 = mesh(plate(poly([[.04, -.385], [.5, -.385], [.5, -.335], [.04, -.335]]), .02, .004), bridgeM); arm2.position.z = -.108; P.bridge.add(arm2);
    jewels.push([.33, .32], [.27, -.36], [.02, .08], [-.4, 0], [.58, .02]); screws.push([.12, .68], [.68, .28], [.68, -.3], [-.02, -.68], [-.69, 0], [.1, -.12]);
    const flip = (geo, m, l, z) => { const g = new T.Group(); g.rotation.y = Math.PI; g.add(instances(geo, m, l.map(([x, y]) => [-x, y, 0]))); g.position.z = z; P.bridge.add(g); };
    flip(loft([[[.034, 0], [.034, .014]], [[.034, .014], [.026, .018], [.012, .01], [.0005, .01]]], 32), ruby, jewels, -.126);
    flip(loft(crisp([[.044, 0], [.044, .012], [.034, .016], [.034, .013]]), 32), brass, jewels, -.126);
    flip(loft([[[.036, 0], [.036, .016]], [[.036, .016], [.03, .022], [.0005, .022]]], 32), screw, screws, -.126);
    flip(new T.BoxGeometry(.06, .009, .004), dark, screws, -.149); }

  // Rotor.
  const rotor = new T.Group(); P.rotor.add(rotor);
  { const s = new T.Shape(); s.absarc(0, 0, .79, Math.PI, TAU, false); s.absarc(0, 0, .12, 0, Math.PI, false);
    for (let i = 0; i < 3; i++) { const a = Math.PI + .22 + i * .93, b = a + .84, h = new T.Path(); h.absarc(0, 0, .55, a, b, false); h.absarc(0, 0, .22, b - .12, a + .12, true); s.holes.push(h); }
    const r = mesh(plate(s, .02, .006, 80), bridgeM); r.position.z = -.185; rotor.add(r);
    const w = new T.Shape(); w.absarc(0, 0, .8, Math.PI + .03, TAU - .03, false); w.absarc(0, 0, .62, TAU - .03, Math.PI + .03, true);
    const e = mesh(plate(w, .03, .008, 80), brass); e.position.z = -.198; rotor.add(e);
    const hub = mesh(loft(crisp([[.0005, .03], [.1, .03], [.12, .015], [.12, -.02], [.0005, -.02]]), 48), shine); hub.position.z = -.185; rotor.add(hub); }

  // Case: cushion body, open middle, glazed back, four lugs, crown.
  P.case.add(mesh(loft([[[.955, .168], [.985, .16]], [[.985, .16], [1.0, .15], [1.012, .13]], [[1.012, .13], [1.02, 0], [1.005, -.13]], [[1.005, -.13], [.97, -.185]], [[.97, -.185], [.9, -.22]]], 260, cushion), steel));
  P.case.add(mesh(loft([[[1.0135, .134], [1.0225, .112]]], 260, cushion), shine, false));
  { const shelf = new T.Shape(); for (let i = 0; i <= 200; i++) { const a = i / 200 * TAU, r = cushion(.957, a); shelf[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
    shelf.holes.push(circle(.845)); const m = mesh(plate(shelf, .002, 0, 120), steel); m.position.z = .165; P.case.add(m);
    P.case.add(mesh(loft([[[.845, -.2], [.845, .167]]], 160), dark)); // inner wall
    const back = new T.Shape(); for (let i = 0; i <= 200; i++) { const a = i / 200 * TAU, r = cushion(.9, a); back[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
    back.holes.push(circle(.74)); const b = mesh(plate(back, .012, .004, 120), steel); b.position.z = -.232; P.case.add(b);
    const g = mesh(new T.CircleGeometry(.75, 80), glass, false); g.rotation.y = Math.PI; g.position.z = -.226; P.case.add(g); }
  dark.side = steel.side = shine.side = T.DoubleSide;
  { const p = new T.Shape(); p.moveTo(.6, .1); p.bezierCurveTo(.9, .13, 1.12, .02, 1.24, -.3); p.bezierCurveTo(1.26, -.37, 1.2, -.42, 1.13, -.39); p.bezierCurveTo(1.0, -.3, .9, -.2, .6, -.19);
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) { const l = mesh(plate(p, .15, .02, 24), steel), g = new T.Group();
      l.rotation.set(Math.PI / 2, Math.PI / 2, 0); l.position.x = -.075; g.add(l); g.position.x = sx * .655; g.rotation.z = sy < 0 ? Math.PI : 0; P.case.add(g); } }
  { const a = -TAU / 12, R = cushion(1.0, a), g = new T.Group(), knurl = (r, t) => r < .1 ? r : r * (1 + .035 * Math.abs(Math.sin(t * 14)));
    const c = mesh(loft([[[.06, -.05], [.06, .03]], [[.06, .03], [.115, .035]], [[.115, .035], [.12, .05], [.12, .13]], [[.12, .13], [.105, .15]], [[.105, .15], [.0005, .156]]], 224, knurl), shine);
    c.rotation.y = Math.PI / 2; g.add(c); const dot = mesh(loft([[[.05, .155], [.045, .163], [.0005, .165]]], 40), needle); dot.rotation.y = Math.PI / 2; g.add(dot);
    g.rotation.z = a; g.position.set(Math.cos(a) * R, Math.sin(a) * R, -.02); P.case.add(g); }

  // Bracelet: rows of three brushed pebbles alternating with rows of two polished ones, like brickwork.
  // Only the resting places are worked out here; scene.js moves every pebble itself.
  const CY = 1.74, CZ = 1.5, ROWS = 53, pebbles = [];
  function pebble(w, h, d) { const s = new T.Shape(), n = 5, q = 40; for (let i = 0; i <= q; i++) { const a = i / q * TAU, c = Math.cos(a), t = Math.sin(a); s[i ? 'lineTo' : 'moveTo'](Math.sign(c) * Math.abs(c) ** (2 / n) * (w / 2 - .022), Math.sign(t) * Math.abs(t) ** (2 / n) * (h / 2 - .022)); }
    const g = new T.ExtrudeGeometry(s, { depth: d - .05, bevelEnabled: true, bevelSize: .022, bevelThickness: .025, bevelSegments: 4, curveSegments: 4 }); g.translate(0, 0, -(d - .05) / 2); return g; }
  { const at = t => [Math.sin(t) * CY, -CZ - .02 + Math.cos(t) * CZ], S = 4000, t0 = .7, t1 = TAU - .7, len = [0]; let p = at(t0);
    for (let i = 1; i <= S; i++) { const q = at(t0 + (t1 - t0) * i / S); len.push(len[i - 1] + Math.hypot(q[0] - p[0], q[1] - p[1])); p = q; }
    let k = 0; for (let row = 0; row < ROWS; row++) { const want = len[S] * (row + .5) / ROWS; while (len[k] < want) k++;
      const t = t0 + (t1 - t0) * k / S, [y, z] = at(t), l = Math.hypot(Math.sin(t) / CY, Math.cos(t) / CZ), n = [0, Math.sin(t) / CY / l, Math.cos(t) / CZ / l], back = Math.abs(row - (ROWS - 1) / 2) / (ROWS / 2), taper = .8 + .2 * Math.min(1, back * 1.25);
      const three = row % 2 === 0, w = three ? .372 : .558;
      for (let c = 0; c < (three ? 3 : 2); c++) pebbles.push({ row, u: (row + .5) / ROWS - .5, across: (c - (three ? 1 : .5)) * w, kind: three ? 0 : 1, y, z, n, taper, r: [Math.random(), Math.random(), Math.random()] }); }
    pebbles.pitch = len[S] / ROWS; }
  const clasp = mesh(plate(poly([[-.4, -.3], [.4, -.3], [.4, .3], [-.4, .3]]), .012, .02), shine); clasp.position.z = -2 * CZ - .115; P.case.add(clasp);
  const pebbleGeo = [pebble(.358, pebbles.pitch * .95, .12), pebble(.544, pebbles.pitch * .95, .12)];

  /* ---------- glow, for the lights-out chapter ---------- */
  const halo = (size, draw) => { const t = tex(1024, (x, s) => { x.translate(s / 2, s / 2); x.scale(s / 2, -s / 2); x.filter = 'blur(13px)'; x.fillStyle = '#ff7a38'; x.lineWidth = .05; x.strokeStyle = '#ff7a38'; draw(x); }, true);
    const m = new T.MeshBasicMaterial({ map: t, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false }); const o = new T.Mesh(new T.PlaneGeometry(size, size), m); o.userData.glow = m; return o; };
  const glows = [];
  { const d = halo(2, x => MARKS.forEach(h => { const a = hourAngle(h), L = markLen(h); x.beginPath(); x.moveTo(Math.cos(a) * .735, Math.sin(a) * .735); x.lineTo(Math.cos(a) * (.735 - L), Math.sin(a) * (.735 - L)); x.stroke(); })); d.position.z = .15; P.dial.add(d); glows.push(d);
    for (const [k, len] of [['h', .44], ['m', .67]]) { const g = halo(2, x => { x.beginPath(); x.moveTo(len * .3, 0); x.lineTo(len * .88, 0); x.stroke(); }); g.position.z = .02; hands[k].add(g); glows.push(g); } }

  /* ---------- finishes ---------- */
  function drawDial(f) {
    const { x, size: s } = dialTex.userData; x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = f.dial; x.fillRect(0, 0, s, s);
    const g = x.createRadialGradient(s / 2, s / 2, s * .05, s / 2, s / 2, s * .41); g.addColorStop(0, 'rgba(225,235,245,.34)'); g.addColorStop(.6, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.42)'); x.fillStyle = g; x.fillRect(0, 0, s, s);
    x.translate(s / 2, s / 2); x.strokeStyle = x.fillStyle = f.mark;
    for (let i = 0; i < 240; i++) { const a = i / 240 * TAU, big = i % 20 === 0, r1 = s * .3865, r0 = r1 - s * (i % 4 ? .006 : .012); if (big) continue; x.lineWidth = i % 4 ? 1.5 : 4; x.beginPath(); x.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); x.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); x.stroke(); }
    x.textAlign = 'center'; x.font = '600 84px "Mona Sans", sans-serif'; if ('fontStretch' in x) x.fontStretch = 'ultra-expanded'; x.fillText('Brasa', 0, -s * .165);
    x.font = '500 38px "Mona Sans", sans-serif'; x.fillText('automatic 38', 0, s * .19); dialTex.needsUpdate = true;
  }
  const goal = { metal: new T.Color(), hand: new T.Color() }; let last;
  function setFinish(f, now) { last = f; drawDial(f); goal.metal.set(f.metal); goal.hand.set(f.hand); if (now) tint(1);
    const lightDial = f === FINISHES.gold; handM.color.set(lightDial ? '#6b4a16' : '#f4f3f0'); lume.color.set(lightDial ? '#fff0c8' : '#fbf6ee'); dialM.metalness = lightDial ? .25 : .62; }
  const white = new T.Color('#fff'), tmp = new T.Color();
  function tint(k) { steel.color.lerp(goal.metal, k); shine.color.lerp(tmp.copy(goal.metal).lerp(white, .22), k); needle.color.lerp(goal.hand, k); needle.emissive.copy(needle.color); }
  function setLume(v) { lume.emissiveIntensity = v * 1.5; needle.emissiveIntensity = .12 + v * .25; glows.forEach(g => { g.visible = v > .01; g.userData.glow.opacity = v * .85; }); }
  function setLight(v) { mats.forEach(m => m.envMapIntensity = m.userData.env * v); }

  const root = new T.Group(); Object.values(P).forEach(g => root.add(g));
  return { root, parts: P, hands, wheels, balance, spring, rotor, pebbles, pebbleGeo, pebbleMat: [steel, shine], setFinish, tint, setLume, setLight, redraw: () => drawDial(last) };
}
