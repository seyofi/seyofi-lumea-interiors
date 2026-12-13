/* Seyofi launch kit: tiny WebGL scenes written from scratch (no libraries).
   <canvas data-scene="bottle|ring|petals" data-colors="#hex,#hex,#hex,#hex"> inside a wrapper that also holds
   an SVG <svg class="scene-fallback">. If WebGL is missing, or the context is lost, the wrapper gets .no-gl
   and only the SVG shows. With reduced motion one still frame is drawn and nothing animates. */
(function () {
  'use strict';
  var reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var pointer = { x: 0, y: 0 };
  addEventListener('pointermove', function (e) {
    pointer.x = (e.clientX / innerWidth) * 2 - 1;
    pointer.y = (e.clientY / innerHeight) * 2 - 1;
  }, { passive: true });

  function hex(h) {
    h = h.replace('#', '').trim();
    if (h.length === 3) h = h.replace(/./g, '$&$&');
    var n = parseInt(h, 16);
    return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255];
  }

  var VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  var HEAD = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n' +
    'uniform vec2 R;uniform vec2 M;uniform float T;uniform float ROT;uniform vec3 A;uniform vec3 B;uniform vec3 C;uniform vec3 D;\n' +
    'mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}\n' +
    'float sdBox(vec3 p,vec3 b,float r){vec3 q=abs(p)-b;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}\n' +
    'float sdCyl(vec3 p,float h,float r){vec2 d=abs(vec2(length(p.xz),p.y))-vec2(r,h);return min(max(d.x,d.y),0.)+length(max(d,0.));}\n' +
    'float sdTorus(vec3 p,vec2 t){vec2 q=vec2(length(p.xz)-t.x,p.y);return length(q)-t.y;}\n' +
    'float sdOcta(vec3 p,float s){p=abs(p);return (p.x+p.y+p.z-s)*.57735027;}\n' +
    'float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}\n' +
    /* studio light: a vertical gradient (A above, B below) with two soft boxes and a thin strip */
    'vec3 env(vec3 d){float y=d.y*.5+.5;vec3 c=mix(B,A,smoothstep(.0,1.,y));' +
    'c+=vec3(1.)*.9*pow(max(0.,dot(d,normalize(vec3(.5,.7,.5)))),22.);' +
    'c+=D*.7*pow(max(0.,dot(d,normalize(vec3(-.8,.25,.45)))),14.);' +
    'c+=vec3(1.)*.5*smoothstep(.93,.99,sin(d.x*2.4+d.y*3.1+1.)) ;return c;}\n';

  var MARCH = 'vec3 nor(vec3 p){vec2 e=vec2(.002,0.);return normalize(vec3(map(p+e.xyy).x-map(p-e.xyy).x,map(p+e.yxy).x-map(p-e.yxy).x,map(p+e.yyx).x-map(p-e.yyx).x));}\n' +
    'void main(){vec2 uv=(gl_FragCoord.xy-.5*R)/R.y;vec3 ro=vec3(0.,.12,4.5);vec3 rd=normalize(vec3(uv,-2.1));' +
    'float t=2.6;float id=0.;bool hit=false;for(int i=0;i<72;i++){vec3 q=ro+rd*t;vec2 h=map(q);if(h.x<.0015){hit=true;id=h.y;break;}t+=h.x*.9;if(t>8.)break;}' +
    'if(!hit){gl_FragColor=vec4(0.);return;}vec3 p=ro+rd*t;vec3 n=nor(p);vec3 col=shade(p,n,rd,id);' +
    'col=pow(col,vec3(.92));gl_FragColor=vec4(col,1.);}\n';

  var SCENES = {
    bottle: HEAD +
      'vec3 tw(vec3 p){p.xz*=rot(ROT);p.yz*=rot(M.y*.05);return p;}\n' +
      'vec2 map(vec3 p){p=tw(p);float body=sdBox(p-vec3(0.,-.16,0.),vec3(.34,.44,.16),.08);float neck=sdCyl(p-vec3(0.,.34,0.),.07,.1);' +
      'float d=smin(body,neck,.06);float cap=sdCyl(p-vec3(0.,.62,0.),.16,.12)-.02;float ring=sdCyl(p-vec3(0.,.46,0.),.025,.13);' +
      'vec2 g=vec2(d,1.);vec2 c=vec2(min(cap,ring),2.);return g.x<c.x?g:c;}\n' +
      'vec3 shade(vec3 p,vec3 n,vec3 rd,float id){vec3 po=tw(p);vec3 r=reflect(rd,n);float fr=pow(1.-max(dot(n,-rd),0.),3.);' +
      'if(id>1.5){vec3 m=mix(D*.55,vec3(1.),.25);return m*(.35+.75*env(r))+pow(max(dot(r,normalize(vec3(.5,.7,.5))),0.),30.)*.7;}' +
      'vec3 liq=mix(C,D,smoothstep(-.6,.28,po.y));float lit=.5+.5*dot(n,normalize(vec3(-.4,.6,.7)));vec3 col=liq*(.5+.6*lit);' +
      'float lab=step(abs(po.x),.22)*step(abs(po.y+.16),.26)*step(.1,po.z);' +
      'vec3 paper=mix(A,vec3(1.),.55)*(.78+.25*lit);float edge=step(abs(po.x),.22)*step(abs(po.y+.16),.26)*(1.-step(abs(po.x),.205)*step(abs(po.y+.16),.245));' +
      'col=mix(col,paper,lab*.94);col=mix(col,D*.8,lab*edge*.7);' +
      'col=mix(col,env(r),.18+.5*fr);col+=pow(max(dot(r,normalize(vec3(.5,.7,.5))),0.),50.)*.9;return col;}\n' + MARCH,
    ring: HEAD +
      'vec3 tw(vec3 p){p.xz*=rot(ROT);p.yz*=rot(.26+M.y*.06);p.y+=.12;return p;}\n' +
      'vec2 map(vec3 p){p=tw(p);float band=sdTorus(vec3(p.x,p.z,p.y)*vec3(1.,1.55,1.),vec2(.54,.088))*.8;' +
      'vec3 q=p-vec3(0.,.64,0.);float g1=sdOcta(q*vec3(1.,1.15,1.),.36);vec3 q2=q;q2.xz*=rot(.7854);float g2=sdOcta(q2*vec3(1.,1.15,1.),.39);float gem=max(g1,g2);' +
      'float claws=1e5;for(int i=0;i<4;i++){float a=1.5708*float(i)+.7854;vec3 c=q-vec3(cos(a)*.22,-.12,sin(a)*.22);claws=min(claws,length(c)-.035);}' +
      'float metal=smin(band,claws,.05);vec2 m=vec2(metal,1.);vec2 g=vec2(gem,2.);return m.x<g.x?m:g;}\n' +
      'vec3 shade(vec3 p,vec3 n,vec3 rd,float id){vec3 r=reflect(rd,n);' +
      'if(id>1.5){float f=dot(n,normalize(vec3(.4,.8,.5)));vec3 fn=floor(n*4.+.5);float k=fract(sin(dot(fn,vec3(12.9,78.2,37.7)))*43758.5);vec3 irid=.5+.5*cos(6.2831*(k+f*.6+vec3(0.,.33,.67)));vec3 col=mix(C*.55,vec3(1.),k*.8)*(.45+.7*max(f,0.)+.25*k);col=mix(col,irid,.28);col+=env(r)*.3+pow(max(f,0.),12.)*.55;return col;}' +
      'float fr=pow(1.-max(dot(n,-rd),0.),4.);vec3 e=env(r);vec3 tint=mix(vec3(.82,.84,.9),D,.35);vec3 col=tint*(.18+.95*e);col+=fr*.25;' +
      'col+=pow(max(dot(r,normalize(vec3(.5,.7,.5))),0.),60.)*.8;return col;}\n' + MARCH,
    jet: HEAD +
      'vec3 tw(vec3 p){p.xz*=rot(ROT);p.yz*=rot(.1+M.y*.05);return p;}\n' +
      'vec2 map(vec3 p){p=tw(p);vec3 b=p.zxy;float body=sdCyl(b,.5,.1);' +
      'float nose=length(p-vec3(.58,0.,0.))-.1;float fuse=smin(body,nose,.07);' +
      'float tail=length(p-vec3(-.6,0.,0.))-.06;fuse=smin(fuse,tail,.05);' +
      'vec3 wp=p;wp.z=abs(wp.z);float wing=sdBox(wp-vec3(-.02,-.015,.26),vec3(.2,.016,.32),.02);' +
      'float fin=sdBox(p-vec3(-.44,.13,0.),vec3(.045,.13,.014),.008);' +
      'float d=min(fuse,min(wing,fin));return vec2(d,1.);}\n' +
      'vec3 shade(vec3 p,vec3 n,vec3 rd,float id){vec3 po=tw(p);vec3 r=reflect(rd,n);float fr=pow(1.-max(dot(n,-rd),0.),3.);' +
      'vec3 body=mix(vec3(1.),A,.12);float stripe=step(abs(po.y+.02),.035)*step(-.55,po.x)*step(po.x,.5);' +
      'vec3 col=mix(body,D,stripe*.92);float lit=.55+.5*dot(n,normalize(vec3(-.4,.6,.7)));col*=.55+.6*lit;' +
      'col=mix(col,env(r),.22+.55*fr);col+=pow(max(dot(r,normalize(vec3(.5,.7,.5))),0.),45.)*.85;return col;}\n' + MARCH,
    chair: HEAD +
      'vec3 tw(vec3 p){p.xz*=rot(ROT);p.yz*=rot(.12+M.y*.05);return p;}\n' +
      'vec2 map(vec3 p){p=tw(p);float seat=sdBox(p-vec3(0.,-.18,.02),vec3(.34,.07,.32),.07);' +
      'vec3 bp=p-vec3(0.,.14,-.27);bp.yz*=rot(-.12);float back=sdBox(bp,vec3(.33,.32,.06),.08);' +
      'float body=smin(seat,back,.1);' +
      'vec3 ap=vec3(abs(p.x),p.y,p.z)-vec3(.36,-.04,.06);float arm=sdBox(ap,vec3(.035,.16,.27),.04);' +
      'body=smin(body,arm,.05);' +
      'float legs=1e5;for(int i=0;i<4;i++){float sx=i<2?1.:-1.;float sz=(i==0||i==2)?1.:-1.;' +
      'vec3 lp=p-vec3(sx*.26,-.46,sz*.24);legs=min(legs,sdCyl(lp,.16,.022));}' +
      'vec2 g=vec2(min(body,legs),1.);return g;}\n' +
      'vec3 shade(vec3 p,vec3 n,vec3 rd,float id){vec3 r=reflect(rd,n);float fr=pow(1.-max(dot(n,-rd),0.),3.);' +
      'float lit=.5+.55*dot(n,normalize(vec3(-.35,.7,.6)));vec3 fabric=mix(A,vec3(1.),.08)*(.42+.72*lit);' +
      'vec3 col=mix(fabric,D,fr*.22);col=mix(col,env(r),.14+.3*fr);' +
      'col+=pow(max(dot(r,normalize(vec3(.5,.7,.5))),0.),24.)*.22*D;return col;}\n' + MARCH
  };

  var PETAL_V = 'attribute vec4 a;uniform float T;uniform vec2 R;uniform float S;varying float vr;varying float va;varying vec3 vc;uniform vec3 A;uniform vec3 B;uniform vec3 C;\n' +
    'void main(){float asp=R.x/R.y;float sp=.018+.034*a.y;float f=fract(a.w+T*sp);float y=1.25-f*2.7+S*.25;' +
    'float x=(a.x*2.-1.)*asp*1.05+sin(T*.35*(.5+a.z)+a.w*9.)*.14;gl_Position=vec4(x/asp,y,0.,1.);' +
    'gl_PointSize=(8.+a.z*a.z*44.)*(R.y/760.);vr=T*(.25+a.y*.6)*(a.x>.5?1.:-1.)+a.w*6.283;va=(.2+.4*a.z)*smoothstep(0.,.08,f)*smoothstep(1.,.9,f);' +
    'vc=a.z<.33?A:(a.z<.66?B:C);}';
  var PETAL_F = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n' +
    'varying float vr;varying float va;varying vec3 vc;' +
    'void main(){vec2 u=gl_PointCoord*2.-1.;float c=cos(vr),s=sin(vr);u=mat2(c,-s,s,c)*u;float w=mix(.5,1.,u.y*.5+.5);' +
    'float e=length(vec2(u.x/w,u.y*.82));float al=smoothstep(1.,.86,e);if(al<.01)discard;' +
    'vec3 col=vc*(.88+.16*u.y)+.05*sin(u.x*18.);gl_FragColor=vec4(col*al*va,al*va);}';

  function compile(gl, type, src) {
    var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }
  function program(gl, vs, fs) {
    var p = gl.createProgram();
    gl.attachShader(p, compile(gl, gl.VERTEX_SHADER, vs)); gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    return p;
  }

  function mount(canvas) {
    var kind = canvas.dataset.scene, box = canvas.parentElement;
    var cols = (canvas.dataset.colors || '#ffffff,#222222,#cccccc,#aaaaaa').split(',').map(hex);
    var gl;
    try { gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' }); } catch (e) { gl = null; }
    if (!gl) { box.classList.add('no-gl'); return; }
    var prog;
    try {
      prog = kind === 'petals' ? program(gl, PETAL_V, PETAL_F) : program(gl, VERT, SCENES[kind]);
    } catch (e) { console.warn('scene', kind, e.message); box.classList.add('no-gl'); return; }
    gl.useProgram(prog);
    var U = function (n) { return gl.getUniformLocation(prog, n); };
    var u = { R: U('R'), M: U('M'), T: U('T'), ROT: U('ROT'), S: U('S'), A: U('A'), B: U('B'), C: U('C'), D: U('D') };
    var count = 0;
    if (kind === 'petals') {
      count = clamp(Math.round(canvas.clientWidth / 26), 16, 46);
      var data = new Float32Array(count * 4);
      for (var i = 0; i < data.length; i++) data[i] = Math.random();
      var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      var loc = gl.getAttribLocation(prog, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 4, gl.FLOAT, false, 0, 0);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    } else {
      var quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      var pl = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(pl); gl.vertexAttribPointer(pl, 2, gl.FLOAT, false, 0, 0);
    }
    var quality = 1, w = 0, h = 0;
    function size() {
      var cw = canvas.clientWidth, ch = canvas.clientHeight; if (!cw || !ch) return;
      var s = Math.min(devicePixelRatio || 1, 1.5) * quality;
      w = Math.round(cw * s); h = Math.round(ch * s);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      gl.viewport(0, 0, w, h);
    }
    var t0 = performance.now(), last = t0, rot = 0, visible = false, frames = 0, slow = 0, raf = 0, lost = false;
    function draw(now, still) {
      var dt = Math.min(now - last, 64); last = now;
      var rect = box.getBoundingClientRect(), vh = innerHeight || 800;
      var prog01 = clamp((vh - rect.top) / (vh + rect.height), 0, 1);
      var target = prog01 * Math.PI * 1.7 + pointer.x * .5;
      rot += (target - rot) * (1 - Math.exp(-dt / 130));
      var time = still ? 2.4 : (now - t0) / 1000;
      var angle = still ? 0.55 + prog01 * 1.2 : rot + time * .26;
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(u.R, w, h); gl.uniform2f(u.M, pointer.x, pointer.y); gl.uniform1f(u.T, time);
      gl.uniform1f(u.ROT, angle); gl.uniform1f(u.S, prog01);
      gl.uniform3fv(u.A, cols[0]); gl.uniform3fv(u.B, cols[1]); gl.uniform3fv(u.C, cols[2]); gl.uniform3fv(u.D, cols[3] || cols[2]);
      if (kind === 'petals') gl.drawArrays(gl.POINTS, 0, count); else gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!still && ++frames > 24 && frames < 90) {
        slow += dt;
        if (frames === 89 && slow / 65 > 27 && quality > .55) { quality = Math.max(.55, quality * .72); size(); }
      }
    }
    function loop(now) { raf = 0; if (!visible || lost || document.hidden) return; draw(now, false); raf = requestAnimationFrame(loop); }
    function wake() { if (!raf && visible && !reduced && !lost) { last = performance.now(); raf = requestAnimationFrame(loop); } }
    size();
    new ResizeObserver(function () { size(); if (reduced || !raf) draw(performance.now(), reduced); }).observe(canvas);
    new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (visible) { if (reduced) draw(performance.now(), true); else wake(); } }, { rootMargin: '120px' }).observe(box);
    document.addEventListener('visibilitychange', wake);
    canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); lost = true; box.classList.add('no-gl'); });
    box.classList.add('has-gl');
    if (reduced) draw(performance.now(), true);
  }

  window.Scene = { mountAll: function () { document.querySelectorAll('canvas[data-scene]').forEach(mount); } };
  if (document.readyState !== 'loading') window.Scene.mountAll(); else document.addEventListener('DOMContentLoaded', window.Scene.mountAll);
})();
