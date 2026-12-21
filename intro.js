/* The entrance: the solid logo breaks into particles, which drift and then build the watch.
   Uses the same curl-noise liquid as the heart chapter (CURL_GLSL in fluid.js).
   Every particle owns two addresses, a spot on the logo and a spot on the watch's real surface,
   and the shader decides how tightly it holds on to each. */
/* The dark that covers the page during the entrance. It opens like cloud: layered noise decides which spots
   clear first, and sine waves bend the lookup so every edge comes out wavy. 1 = covered, 0 = open. */
const VEIL_GLSL = `
  uniform float open,time,aspect;
  float vh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(vh(i),vh(i+vec2(1,0)),f.x),mix(vh(i+vec2(0,1)),vh(i+vec2(1,1)),f.x),f.y);}
  float veil(vec2 uv){vec2 p=(uv-.5)*vec2(aspect,1.);float far=length(p)/length(vec2(aspect,1.)*.5);
    p.x+=sin(p.y*5.+time*1.1)*.1+sin(p.y*11.-time*1.6)*.035;p.y+=sin(p.x*4.2-time*.9)*.11+sin(p.x*9.+time*1.3)*.04;far=mix(far,length(p)/length(vec2(aspect,1.)*.5),.8);
    vec2 q=p*1.7+vec2(time*.07,-time*.11);float n=vn(q)*.5+vn(q*2.03+7.3)*.26+vn(q*4.1+2.1)*.14+vn(q*8.3+5.7)*.1;
    return smoothstep(0.,.62,smoothstep(.1,.9,n)*.62+far*.6-mix(-.64,1.24,open));}`;

function makeIntro(T, renderer, W, side) {
  const n = side * side, R = Math.random, tex = a => { const t = new T.DataTexture(a, side, side, T.RGBAFormat, T.FloatType); t.needsUpdate = true; return t; };

  /* ---------- addresses on the watch: random points on its triangles, with more on the fine details ---------- */
  const spots = new Float32Array(n * 4), norms = new Float32Array(n * 4), cols = new Float32Array(n * 4);
  {
    const bags = [], M = new T.Matrix4(), one = new T.Matrix4(), v = [0, 1, 2].map(() => new T.Vector3()), e1 = new T.Vector3(), e2 = new T.Vector3();
    const add = (geo, mats, color, share) => { // share = fraction of all particles this piece receives
      const p = geo.attributes.position, ix = geo.index, m = (ix ? ix.count : p.count) / 3, cdf = new Float32Array(m); let sum = 0;
      for (let i = 0; i < m; i++) { for (let k = 0; k < 3; k++) v[k].fromBufferAttribute(p, ix ? ix.getX(i * 3 + k) : i * 3 + k); sum += e1.subVectors(v[1], v[0]).cross(e2.subVectors(v[2], v[0])).length(); cdf[i] = sum; }
      bags.push({ p, ix, cdf, sum, mats, color, share });
    };
    const SHARE = { bezel: .15, hands: .05, dial: .27, case: .23 };
    for (const [k, share] of Object.entries(SHARE)) {
      const list = []; W.parts[k].updateWorldMatrix(true, true);
      W.parts[k].traverse(o => { if (o.isMesh && !o.material.transparent) list.push(o); });
      const own = list.map(o => { o.geometry.computeBoundingSphere(); return Math.sqrt(o.geometry.boundingSphere.radius) * (o.isInstancedMesh ? 1.3 : 1); }), tot = own.reduce((a, b) => a + b);
      list.forEach((o, i) => { const ms = []; if (o.isInstancedMesh) for (let j = 0; j < o.count; j++) { o.getMatrixAt(j, M); ms.push(M.clone().premultiply(o.matrixWorld)); } else ms.push(o.matrixWorld.clone());
        const c = o.material.map ? new T.Color(FINISHES.steel.dial).multiplyScalar(2.6) : o.material.color.clone(); add(o.geometry, ms, c, share * own[i] / tot); });
    }
    const root = W.root.parent.matrixWorld.clone().invert(); bags.forEach(b => b.mats.forEach(m => m.premultiply(root))); // keep everything relative to the watch
    for (const kind of [0, 1]) add(W.pebbleGeo[kind], W.pebbles.filter(p => p.kind === kind).map(p => new T.Matrix4().compose(p.p, p.q, new T.Vector3(p.taper, 1, 1))), W.pebbleMat[kind].color.clone(), .15);
    const total = bags.reduce((a, b) => a + b.share, 0); let i = 0;
    bags.forEach((b, bi) => { const end = bi === bags.length - 1 ? n : Math.min(n, i + Math.round(n * b.share / total));
      for (; i < end; i++) { const q = R() * b.sum; let lo = 0, hi = b.cdf.length - 1; while (lo < hi) { const mid = lo + hi >> 1; b.cdf[mid] < q ? lo = mid + 1 : hi = mid; }
        for (let k = 0; k < 3; k++) v[k].fromBufferAttribute(b.p, b.ix ? b.ix.getX(lo * 3 + k) : lo * 3 + k); let s = R(), t = R(); if (s + t > 1) { s = 1 - s; t = 1 - t; }
        const m = b.mats[R() * b.mats.length | 0] || one; e1.subVectors(v[1], v[0]); e2.subVectors(v[2], v[0]); const P = v[0].clone().addScaledVector(e1, s).addScaledVector(e2, t).applyMatrix4(m), N = e1.cross(e2).transformDirection(m);
        P.addScaledVector(N, .012); const sh = .8 + R() * .4; spots.set([P.x, P.y, P.z, R()], i * 4); norms.set([N.x, N.y, N.z, 0], i * 4); cols.set([b.color.r * sh, b.color.g * sh, b.color.b * sh, 1], i * 4); } });
    // shuffle, so that neighbours in the logo do not all come from the same part
    for (let a = n - 1; a > 0; a--) { const b = R() * (a + 1) | 0; for (const arr of [spots, norms, cols]) for (let k = 0; k < 4; k++) { const x = arr[a * 4 + k]; arr[a * 4 + k] = arr[b * 4 + k]; arr[b * 4 + k] = x; } }
  }

  /* ---------- addresses on the logo: random inked pixels of the wordmark ---------- */
  function logo(width, mark) {
    const c = document.createElement('canvas'); c.width = 1800; c.height = 620; const x = c.getContext('2d', { willReadFrequently: true }); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#f1f1ee'; if ('letterSpacing' in x) x.letterSpacing = '-20px'; if ('fontStretch' in x) x.fontStretch = 'expanded';
    x.font = '450 400px "Mona Sans","Arial",sans-serif'; const k = Math.min(1, 1700 / x.measureText('Brasa').width); x.setTransform(k, 0, 0, k, 900, 310); x.fillText('Brasa', 0, 0);
    const { d, l, r, t, b } = ink(c, x), w = r - l, h = b - t, dots = []; for (let i = 3, j = 0; i < d.length; i += 4, j++) if (d[i] > 127) dots.push(j);
    mark.width = w; mark.height = h; mark.getContext('2d').drawImage(c, l, t, w, h, 0, 0, w, h);
    const out = new Float32Array(n * 4), s = width / w; for (let i = 0; i < n; i++) { const j = dots[R() * dots.length | 0]; out.set([(j % 1800 + R() - (l + r) / 2) * s, -((j / 1800 | 0) + R() - (t + b) / 2) * s, (R() - .5) * .05, (j % 1800 - l) / w], i * 4); }
    return tex(out);
  }
  function ink(c, x) { // crop the drawing to its letters, so the solid logo and its particles line up exactly
    const d = x.getImageData(0, 0, c.width, c.height).data; let l = c.width, r = 0, t = c.height, b = 0; for (let i = 3, j = 0; i < d.length; i += 4, j++) if (d[i] > 127) { const X = j % c.width, Y = j / c.width | 0; l = Math.min(l, X); r = Math.max(r, X); t = Math.min(t, Y); b = Math.max(b, Y); }
    return { d, l, r: r + 1, t, b: b + 1 };
  }

  const seed = new Float32Array(n * 4).map(R), ref = new Float32Array(n * 3); for (let i = 0; i < n; i++) ref.set([(i % side + .5) / side, (Math.floor(i / side) + .5) / side, R()], i * 3);
  const rt = () => new T.WebGLRenderTarget(side, side, { type: T.HalfFloatType, format: T.RGBAFormat, minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: false }); let A = rt(), B = rt();
  const spotT = tex(spots), normT = tex(norms), colT = tex(cols), seedT = tex(seed), pose = { value: new T.Matrix4() };
  const U = { pos: { value: null }, seed: { value: seedT }, logo: { value: null }, spot: { value: spotT }, pose, dt: { value: 0 }, t: { value: 0 }, first: { value: 1 }, release: { value: 0 }, build: { value: 0 }, loose: { value: 0 }, hand: { value: new T.Vector3(99, 99, 0) }, push: { value: new T.Vector2() } };
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: U, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `
    varying vec2 v;uniform sampler2D pos,seed,logo,spot;uniform mat4 pose;uniform float dt,t,first,release,build,loose;uniform vec3 hand;uniform vec2 push;${CURL_GLSL}
    void main(){vec4 s=texture2D(seed,v),L=texture2D(logo,v),S=texture2D(spot,v);vec3 p=texture2D(pos,v).xyz;
      if(first>.5)p=L.xyz;
      vec3 W=(pose*vec4(S.xyz,1.)).xyz;
      // the logo lets go from left to right; the watch fills in from the bottom up
      float a=1.-smoothstep(L.w*.62,L.w*.62+.38,release+(s.y-.5)*.12*step(.01,release));
      float up=clamp(S.y/3.6+.5,0.,1.)*.45+s.z*.2;float b=smoothstep(up,up+.35,build)*(1.-loose);
      float g=max(a,b),r=length(p.xy)+.001;
      vec3 o=(s.yzw-.5)*.7;vec3 flow=curl(p*.5+o*.5+vec3(0.,0.,t*.1))*1.5+curl(p*1.25+o-vec3(t*.08))*.85;
      vec3 whirl=vec3(-p.y,p.x,0.)/r*1.5+vec3(p.xy/r*(2.1-r)*.7,-p.z*.5);
      vec3 vel=(flow+whirl*(1.-loose))*(1.-g*.985)+loose*vec3(p.xy*.5,.8);
      vec2 d=p.xy-hand.xy;vel.xy+=exp(-dot(d,d)*3.)*push*7.;
      p+=vel*dt;p=mix(p,a>b?L.xyz:W,1.-exp(-dt*g*g*8.5));
      gl_FragColor=vec4(p,b);}` }));
  const sc = new T.Scene(), oc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false; sc.add(quad);
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(ref, 3));
  const M = { open: { value: 0 }, time: { value: 0 }, aspect: { value: 1 } };
  const V = { ...M, pos: { value: null }, norm: { value: normT }, col: { value: colT }, pose, o: { value: 0 }, px: { value: 1 } };
  const points = new T.Points(geo, new T.ShaderMaterial({ uniforms: V, transparent: true, depthWrite: false, depthTest: false, blending: T.AdditiveBlending,
    vertexShader: `${VEIL_GLSL}uniform sampler2D pos,norm,col;uniform mat4 pose;uniform float px,o;varying vec4 c;
      void main(){vec4 q=texture2D(pos,position.xy);vec4 e=modelViewMatrix*vec4(q.xyz,1.);gl_Position=projectionMatrix*e;float k=smoothstep(.3,.95,q.w);
      vec3 N=normalize(mat3(pose)*texture2D(norm,position.xy).xyz);float front=smoothstep(-.05,.3,N.z),key=max(dot(N,normalize(vec3(-.45,.6,.66))),0.);
      vec3 tone=texture2D(col,position.xy).rgb;vec3 watch=vec3(.97,.985,1.)*(.2+.8*sqrt(dot(tone,vec3(.3,.59,.11))))*(.42+1.1*key+2.4*pow(key,12.))*mix(.1,1.,front);
      float big=step(.99,position.z)*(1.-k);c=vec4(mix(mix(vec3(.72,.76,.82),vec3(1.,.95,.9),step(.5,position.z))*.62,watch*1.5,k),o*mix(1.,.3,big));
      c.a*=veil(gl_Position.xy/gl_Position.w*.5+.5);
      gl_PointSize=px*(2.+.5*k+1.6*pow(position.z,6.)*(1.-k)+big*6.)*10./-e.z;}`,
    fragmentShader: 'varying vec4 c;void main(){float q=smoothstep(.5,.12,length(gl_PointCoord-.5))*c.a;gl_FragColor=vec4(c.rgb*q,q);}' }));
  points.frustumCulled = false; points.renderOrder = 91;
  const veil = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: M, transparent: true, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `varying vec2 v;${VEIL_GLSL}void main(){gl_FragColor=vec4(.0392,.0431,.051,veil(v));}` })); veil.frustumCulled = false; veil.renderOrder = 90;

  function step(dt, t) { U.dt.value = dt; U.t.value = t; U.pos.value = A.texture; renderer.setRenderTarget(B); renderer.render(sc, oc); renderer.setRenderTarget(null); [A, B] = [B, A]; U.first.value = 0; V.pos.value = A.texture; }
  return { points, veil, step, U, V, setLogo(w, mark) { U.logo.value?.dispose(); U.logo.value = logo(w, mark); }, dispose() { points.parent?.remove(points, veil); [veil.geometry, veil.material, A, B, spotT, normT, colT, seedT, U.logo.value, geo, points.material, quad.material, quad.geometry].forEach(x => x?.dispose()); } };
}
