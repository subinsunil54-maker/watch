/* Two pieces of GLSL: the silk light behind the page, and the fluid current in the heart chapter. */

/* Silk light: folds of cloth from warped noise, drawn small and scaled up. Plain WebGL, no library. */
function makeSky(canvas) {
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false }); if (!gl) return null;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; }, pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'));
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, `precision highp float;uniform vec2 res;uniform vec3 a,b;uniform float t,y;
    float h(vec2 p){p=fract(p*vec2(127.31,311.73));p+=dot(p,p+41.17);return fract(p.x*p.y);}
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
    void main(){vec2 u=gl_FragCoord.xy/res.y;vec2 q=u*.9+vec2(0.,-y*.55);
      vec2 w=vec2(n(q+t*.045),n(q+7.3-t*.035));float f=n(q*.8+w*1.5+vec2(t*.03,0.));
      float fold=sin((u.x*.8+u.y*1.5+f*3.1+w.x*1.2-y*.7)*2.7);
      float s=smoothstep(-.7,1.,fold)*.62+f*.42-.1;float crest=exp(-pow((fold-.93)*9.,2.))*.07;
      vec3 c=mix(a,b,clamp(s*s*1.25,0.,1.))+crest*(a*.5+.12);
      gl_FragColor=vec4(c+(h(gl_FragCoord.xy+fract(t))-.5)/170.,1.);}`));
  gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'p'); gl.vertexAttribPointer(gl.getAttribLocation(pr, 'p'), 2, gl.FLOAT, false, 0, 0);
  const U = Object.fromEntries(['res', 'a', 'b', 't', 'y'].map(k => [k, gl.getUniformLocation(pr, k)]));
  return {
    size(w, h) { const k = Math.min(1, 620 / Math.max(w, h)); canvas.width = w * k | 0; canvas.height = h * k | 0; gl.viewport(0, 0, canvas.width, canvas.height); },
    draw(a, b, t, y) { gl.uniform2f(U.res, canvas.width, canvas.height); gl.uniform3f(U.a, ...a.map(v => v / 255)); gl.uniform3f(U.b, ...b.map(v => v / 255)); gl.uniform1f(U.t, t); gl.uniform1f(U.y, y); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  };
}

/* Curl noise, shared with intro.js */
const CURL_GLSL = `
    vec3 h3(vec3 p){p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6)));return -1.+2.*fract(sin(p)*43758.5453);}
    float gn(vec3 p){vec3 i=floor(p),f=fract(p),u=f*f*(3.-2.*f);
      return mix(mix(mix(dot(h3(i),f),dot(h3(i+vec3(1,0,0)),f-vec3(1,0,0)),u.x),mix(dot(h3(i+vec3(0,1,0)),f-vec3(0,1,0)),dot(h3(i+vec3(1,1,0)),f-vec3(1,1,0)),u.x),u.y),
                 mix(mix(dot(h3(i+vec3(0,0,1)),f-vec3(0,0,1)),dot(h3(i+vec3(1,0,1)),f-vec3(1,0,1)),u.x),mix(dot(h3(i+vec3(0,1,1)),f-vec3(0,1,1)),dot(h3(i+vec3(1,1,1)),f-vec3(1,1,1)),u.x),u.y),u.z);}
    vec3 pot(vec3 p){return vec3(gn(p),gn(p+31.4),gn(p-17.7));}
    vec3 curl(vec3 p){const float e=.12;vec3 x=vec3(e,0,0),y=vec3(0,e,0),z=vec3(0,0,e);
      vec3 a=pot(p+x)-pot(p-x),b=pot(p+y)-pot(p-y),c=pot(p+z)-pot(p-z);return vec3(b.z-c.y,c.x-a.z,a.y-b.x)/(2.*e);}`;

/* The current: every particle's position lives in a texture, and a shader moves all of them each frame
   through divergence-free (curl) noise, which is what makes it behave like liquid and not like dust.
   form 0 = a whirlpool around the movement, form 1 = a stream crossing the screen. */
function makeFluid(T, renderer, side) {
  const n = side * side, seed = new Float32Array(n * 4), ref = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { seed.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4); ref.set([(i % side + .5) / side, (Math.floor(i / side) + .5) / side, Math.random()], i * 3); }
  const seedT = new T.DataTexture(seed, side, side, T.RGBAFormat, T.FloatType); seedT.needsUpdate = true;
  const rt = () => new T.WebGLRenderTarget(side, side, { type: T.HalfFloatType, format: T.RGBAFormat, minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: false });
  let A = rt(), B = rt();
  const U = { pos: { value: null }, seed: { value: seedT }, dt: { value: 0 }, t: { value: 0 }, form: { value: 0 }, first: { value: 1 }, beat: { value: 0 }, hand: { value: new T.Vector3(99, 99, 0) }, push: { value: new T.Vector2() } };
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: U, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `
    varying vec2 v;uniform sampler2D pos,seed;uniform float dt,t,form,first,beat;uniform vec3 hand;uniform vec2 push;${CURL_GLSL}
    vec3 born(vec4 s){ // particles are released from a handful of drifting sources, so they trail off as ribbons
      float mist=step(.68,fract(s.x*91.7));float k=floor(s.x*26.),a=k/26.*6.2832+t*.07+(s.y-.5)*mix(.1,1.6,mist);float r=1.75+.95*fract(k*.618)+(s.z-.5)*mix(.05,.7,mist);
      vec3 whirl=vec3(cos(a)*r,sin(a)*r*.86,-.5+sin(a*2.+k)*.6);
      vec3 stream=vec3(-6.2+s.w*.5,(fract(k*.618+t*.004)-.5)*3.4+(s.y-.5)*mix(.09,1.1,mist),-1.2+fract(k*.37)*1.8);
      return mix(whirl,stream,step(s.z*.8+.1,form));}
    void main(){vec4 q=texture2D(pos,v),s=texture2D(seed,v);vec3 p=q.xyz;float age=q.w;
      if(first>.5){p=born(s);age=s.w;}
      float r=length(p.xy)+.001;vec3 flow=curl(p*.42+vec3(0.,0.,t*.06))+.42*curl(p*1.15-vec3(t*.05));
      vec3 whirl=vec3(-p.y,p.x,0.)/r*(1.15+.35*beat)+vec3(p.xy/r*(2.25+.45*sin(atan(p.y,p.x)*3.+t*.3)-r)*.75,-p.z*.35-.1);
      vec3 stream=vec3(2.5,sin(p.x*.75+t*.35)*.7-p.y*.12,cos(p.x*.6)*.35-p.z*.2);
      vec3 vel=flow*1.4+mix(whirl,stream,smoothstep(0.,1.,form));
      vec2 d=p.xy-hand.xy;float near=exp(-dot(d,d)*1.5);vel.xy+=near*(push*9.+vec2(-d.y,d.x)*2.6+normalize(d+.001)*.8);
      p+=vel*dt;age+=dt*(.11+.16*s.z);
      if(age>1.||abs(p.x)>7.5){p=born(fract(s+floor(t*7.)*vec4(.137,.271,.419,0.)));age=0.;}
      gl_FragColor=vec4(p,age);}` }));
  const sc = new T.Scene(), oc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); sc.add(quad); quad.frustumCulled = false;
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(ref, 3));
  const V = { pos: { value: null }, o: { value: 0 }, px: { value: 1 } };
  const points = new T.Points(g, new T.ShaderMaterial({ uniforms: V, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: `uniform sampler2D pos;uniform float px,o;varying float a;varying float w;void main(){vec4 q=texture2D(pos,position.xy);vec4 e=modelViewMatrix*vec4(q.xyz,1.);gl_Position=projectionMatrix*e;
      float f=smoothstep(0.,.1,q.w)*smoothstep(1.,.55,q.w);float big=step(.985,position.z);gl_PointSize=px*(2.1+2.8*pow(position.z,7.)+big*6.)*10./-e.z;w=position.z;a=f*o*mix(1.,.3,big)*(.55+.45*smoothstep(-2.5,1.2,q.z));}`,
    fragmentShader: `varying float a;varying float w;void main(){float d=length(gl_PointCoord-.5);float q=smoothstep(.5,.12,d)*a;gl_FragColor=vec4(mix(vec3(.72,.76,.82),vec3(1.,.93,.86),step(.5,w))*q,q);}` }));
  points.frustumCulled = false;
  function step(dt, t) { U.dt.value = dt; U.t.value = t; U.pos.value = A.texture; const old = renderer.getRenderTarget(); renderer.setRenderTarget(B); renderer.render(sc, oc); renderer.setRenderTarget(old); [A, B] = [B, A]; U.first.value = 0; V.pos.value = A.texture; }
  return { points, step, U, V };
}
