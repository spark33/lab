/* Where They Fall: the drawing. One heightfield kept on the CPU and patched into a texture; sun shadows and lamp light are ray-marched over it in ground space, so ridges made of bodies throw shadows. */
(function () {
'use strict';
const G = window.WTF, { W, H, N } = G, TAU = Math.PI * 2;
const CX = 16, OX = -10, OZ = -8, SX = 30, SZ = 34, GW = SX * CX, GH = SZ * CX;              // 16 height samples to a cell
const clamp = (x, a, b) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const hash = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return lerp(lerp(hash(i, j), hash(i + 1, j), a), lerp(hash(i, j + 1), hash(i + 1, j + 1), a), b); };
const fbm = (x, y, o) => { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * vn(x, y); x = x * 2.03 + 17.1; y = y * 2.03 + 9.7; a *= .5; } return s; };

/* ---------- shaders ---------- */
const HEAD = `#version 300 es
precision highp float; precision highp sampler2D;
uniform sampler2D uH; const vec2 O=vec2(${OX}.,${OZ}.), S=vec2(${SX}.,${SZ}.); const float TX=1./${CX}.;
float hAt(vec2 p){return textureLod(uH,(p-O)/S,0.).r;}
`;
const LIGHT = `
uniform sampler2D uSh,uLm; uniform vec3 uSunD,uSunC,uSky,uGnd; uniform float uExp,uFlick;
vec3 tone(vec3 c){c*=uExp;c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}
vec3 hemi(vec3 n){return mix(uGnd,uSky,n.y*.5+.5);}
`;
const SH = {
  terrV: HEAD + `layout(location=0) in vec2 a; uniform mat4 uVP; out vec3 vP; void main(){float h=hAt(a);vP=vec3(a.x,h,a.y);gl_Position=uVP*vec4(vP,1.);}`,
  terrF: HEAD + LIGHT + `in vec3 vP; out vec4 o; uniform sampler2D uMat,uNz,uTi; uniform float uTitle,uNight; uniform vec3 uHaze; uniform vec4 uTR;
void main(){ vec2 p=vP.xz,uv=(p-O)/S; float h=texture(uH,uv).r;
 float e=TX*1.1; float hl=hAt(p-vec2(e,0)),hr=hAt(p+vec2(e,0)),hu=hAt(p-vec2(0,e)),hd=hAt(p+vec2(0,e)); vec3 N=normalize(vec3(hl-hr,2.*e,hu-hd));
 vec4 m=texture(uMat,uv); vec4 n1=texture(uNz,p*.045),n2=texture(uNz,mat2(.8,.6,-.6,.8)*p*.19+.3),n3=texture(uNz,mat2(.6,.8,-.8,.6)*p*.41),n4=mix(texture(uNz,mat2(.28,.96,-.96,.28)*p*1.07+.5),texture(uNz,p*1.61),.5);
 float steep=1.-N.y, rag=(n2.r-.5)*.55+(n3.r-.5)*.5;
 float earth=smoothstep(.36,.58,m.r+rag*(1.-m.r*.55)), road=smoothstep(.34,.62,m.g+rag*.75), rock=smoothstep(.4,.6,m.a+rag*.3), ash=m.b;
 vec3 turf=mix(vec3(.034,.060,.020),vec3(.072,.098,.034),smoothstep(.25,.75,n1.r*.65+n2.g*.35)); turf=mix(turf,vec3(.125,.112,.046),smoothstep(.6,.85,n1.g*.6+n3.g*.4)*.6); turf*=.62+.76*n4.r; turf*=.84+.32*n3.b;
 float hb=h*2.7+n2.b*1.3+n1.b*.8+n3.r*.25, b=fract(hb); vec3 clay=mix(vec3(.185,.072,.032),vec3(.285,.125,.056),n2.r); clay=mix(clay,vec3(.105,.045,.026),smoothstep(.5,.7,b)*(1.-smoothstep(.8,.97,b))*.8); clay=mix(clay,vec3(.36,.27,.18),smoothstep(.02,.1,b)*(1.-smoothstep(.13,.25,b))*.5*smoothstep(.15,.5,steep));
 float peb=smoothstep(.66,.76,n4.g*.6+n3.g*.4); clay=mix(clay,vec3(.36,.31,.24),peb*.5); clay*=.75+.5*n4.r;
 float top=smoothstep(.45,.62,h)*(1.-smoothstep(.05,.22,steep)); clay=mix(clay,vec3(.30,.19,.105)*(.7+.6*n4.b),top*.7); clay=mix(clay,vec3(.085,.105,.035),smoothstep(.62,.8,n2.g*.6+n3.b*.4)*N.y*.55);
 vec3 trk=mix(vec3(.25,.195,.125),vec3(.37,.305,.215),n2.g)*(.70+.5*n4.r);
 vec3 rk=mix(vec3(.105,.105,.098),vec3(.23,.225,.20),n3.r)*(.65+.7*n4.g); rk=mix(rk,vec3(.055,.08,.024),smoothstep(.45,.62,n2.b)*N.y*.85);
 {float gy=dot(turf,vec3(.3,.6,.1)); turf=mix(turf,gy*vec3(.82,.95,1.3),uNight*.62);}
 vec3 al=mix(turf,trk,road*(1.-earth*.75)); al=mix(al,clay,earth); al=mix(al,vec3(.40,.365,.285)*(.72+.45*n4.r)*(.8+.3*n3.g),smoothstep(.3,.6,m.g+rag*.35)*earth); al=mix(al,rk,rock); al=mix(al,vec3(.022,.019,.018)*(.6+n4.r),clamp(ash*(.75+n3.r*.7),0.,.93));
 float k=mix(.34,.75,max(earth,rock))*(1.-road*.4); N=normalize(N+vec3(n4.r-n4.g,0.,n4.b-n4.a)*k+vec3(n3.r-n3.g,0.,n3.b-n3.a)*k*.8);
 if(uTitle>.001){vec2 t=(p-uTR.xy)/uTR.zw; if(t.x>0.&&t.y>0.&&t.x<1.&&t.y<1.){vec2 q=1./vec2(textureSize(uTi,0)); float w=(n3.r-.5)*.1+(n4.g-.5)*.1; float T=texture(uTi,t).r,T2=texture(uTi,t+vec2(-3.,-4.)*q).r; float c=smoothstep(.42,.58,T+w)*uTitle; al=mix(al,vec3(.80,.77,.68)*(.82+.3*n4.r),c); al*=1.-.55*smoothstep(.0,.6,T2-T)*uTitle; }}
 vec2 sh=texture(uSh,uv).rg; float nl=max(dot(N,uSunD),0.); vec3 L=uSunC*nl*sh.r; float ao=mix(.42,1.,sh.g);
 L+=hemi(N)*ao; vec3 lm=texture(uLm,uv).rgb; lm=lm*lm*4.2*uFlick; L+=lm*(.55+.45*N.y);
 vec3 c=al*L; float far=smoothstep(-2.5,-8.,p.y); vec3 g=tone(c); g=mix(g,uHaze,far*.9); o=vec4(g,1.); }`,
  /* sun shadow (r) and how sunk a place is (g), one texel per height sample */
  quadV: `#version 300 es
layout(location=0) in vec2 a; out vec2 v; void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}`,
  sunF: HEAD + `in vec2 v; out vec4 o; uniform vec3 uSunD; void main(){ vec2 p=O+v*S; float h=hAt(p); vec2 d=normalize(uSunD.xz); float sl=uSunD.y/length(uSunD.xz), s=1.,t=.05+.03*fract(sin(dot(p,vec2(91.7,47.3)))*4375.5);
 for(int i=0;i<34;i++){float q=hAt(p+d*t); s=min(s,.5+(h+.012+sl*t-q)/(t*.17+.012)); if(s<=0.)break; t+=.055+t*.075;} s=clamp(s,0.,1.); s=s*s*(3.-2.*s);
 float a=0.; for(int i=0;i<8;i++){float g=float(i)*.785398; vec2 u=vec2(cos(g),sin(g)); a+=max(0.,hAt(p+u*.16)-h)*1.4+max(0.,hAt(p+u*.42)-h)*.75;} o=vec4(s,1./(1.+a*.62),0.,1.); }`,
  lampV: `#version 300 es
layout(location=0) in vec2 a; uniform vec4 uL; out vec2 p; const vec2 O=vec2(${OX}.,${OZ}.),S=vec2(${SX}.,${SZ}.); void main(){p=uL.xz+a*uL.w;gl_Position=vec4((p-O)/S*2.-1.,0.,1.);}`,
  lampF: HEAD + `in vec2 p; out vec4 o; uniform vec4 uL; uniform vec3 uC; void main(){vec2 d=p-uL.xz; float r=length(d)/uL.w; if(r>1.)discard; float h=hAt(p)+.03,s=1.; for(int i=1;i<12;i++){float t=float(i)/12.; float q=hAt(p-d*t)-mix(h,uL.y,t); s=min(s,1.-q*7.);} s=clamp(s,.0,1.); float f=(1.-r*r);f*=f; f/=(1.+r*r*3.2); o=vec4(sqrt(uC*f*s*.24),1.);}`,
  meshV: HEAD + `layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec3 aC; layout(location=3) in float aT;
layout(location=4) in vec4 iP; layout(location=5) in vec4 iA; layout(location=6) in vec4 iB; layout(location=7) in vec4 iC; /* iP xyz yaw; iA scale squash phase flash; iB tint fall; iC headYaw recoil fallYaw glow */
uniform mat4 uVP; uniform vec3 uSunD; uniform float uShadow,uT; out vec3 vN,vC,vP; out float vG; flat out float vT; out float vF;
mat2 R(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
void main(){ vec3 p=aP,n=aN; float t=aT,ph=iA.z;
 if(t==1.||t==2.){float a=sin(ph+(t==1.?0.:3.1416))*.62; p.y-=.0; vec2 q=vec2(p.y-.22*step(p.y,.5)-1.*step(.9,p.y)*0.,p.z); float py=iC.w>5.?.98:.22; q=vec2(p.y-py,p.z); q=R(iC.w>5.?a*.55:a)*q; p.y=q.x+py; p.z=q.y; p.y=max(p.y,0.);}
 if(t==8.||t==9.){float a=sin(ph+(t==9.?0.:3.1416))*.34,py=iC.w>5.?1.72:.42; vec2 q=R(a)*vec2(p.y-py,p.z); p.y=q.x+py; p.z=q.y;}
 if(t==3.||t==4.){float a=(sin(ph*2.2)*.75+.25)*(t==3.?-1.:1.); vec2 q=R(-a)*vec2(p.x,p.y-.06); p.x=q.x; p.y=q.y+.06; n=vec3(0.,1.,0.);}
 if(t==30.){vec2 q=R(-iC.y*1.7)*vec2(p.y-.62,p.z); p.y=q.x+.62; p.z=q.y;}
 if(t==31.)p.y-=iC.y*.05;
 if(t==32.)p.z+=sin(uT*5.+p.x*9.+iP.x*2.)*.045*smoothstep(0.,.3,abs(p.x+.27)*1.5);
 if(t==5.||t==30.){mat2 r=R(iC.x); p.z-=t==5.?iC.y*.09:0.; p.xz=r*p.xz; n.xz=r*n.xz;}
 float sq=iA.y; p*=iA.x*vec3(1./sqrt(sq),sq,1./sqrt(sq));
 mat2 y=R(iP.w); if(!((t==5.||t==30.)&&iC.w<0.)) {p.xz=y*p.xz; n.xz=y*n.xz;}
 if(iB.w!=0.){vec2 d=vec2(sin(iC.z),cos(iC.z)); float f=dot(p.xz,d); vec2 q=R(-iB.w)*vec2(f,p.y); /* topple towards d */ q=vec2(f*cos(iB.w)+p.y*sin(iB.w),p.y*cos(iB.w)-f*sin(iB.w)); p.xz+=d*(q.x-f); p.y=q.y; float nf=dot(n.xz,d); vec2 m=vec2(nf*cos(iB.w)+n.y*sin(iB.w),n.y*cos(iB.w)-nf*sin(iB.w)); n.xz+=d*(m.x-nf); n.y=m.y;}
 vec3 w=p+iP.xyz; vF=iA.w; vN=n; vC=(t==6.||t>=7.&&t<8.||t>=20.&&t<30.)?aC:aC*iB.rgb; if(t==32.&&aC.r>.99&&aC.g>.99)vC=iB.rgb; vT=t; vG=iC.w; vP=w;
 if(uShadow>.5){float g=hAt(iP.xz); float k=max(0.,w.y-g); vec2 off=-uSunD.xz/max(uSunD.y,.12)*k; float l=length(off); if(l>3.2)off*=3.2/l; w.xz+=off; w.y=hAt(w.xz)+.015; vP=w;}
 gl_Position=uVP*vec4(w,1.); }`,
  meshF: HEAD + LIGHT + `in vec3 vN,vC,vP; in float vG,vF; flat in float vT; out vec4 o; uniform vec3 uEye; uniform float uNight,uWin[10],uFade; void main(){ vec2 uv=(vP.xz-O)/S; vec3 V=normalize(uEye-vP),N=normalize(vN); if(dot(N,V)<0.)N=-N;
 float up=clamp((vP.y-texture(uH,uv).r)*1.4,0.,1.); float s=mix(texture(uSh,uv).r,1.,up*.6); float nl=dot(N,uSunD); vec3 L=uSunC*max(nl*.82+.18,0.)*s; L+=hemi(N)*1.12; vec3 lm=texture(uLm,uv).rgb; L+=lm*lm*4.2*uFlick*(.62+.38*N.y);
 L+=(uSky*.9+vec3(.05,.07,.1)*uNight)*pow(1.-max(dot(N,V),0.),2.5); vec3 c=vC*L;
 if(vT==6.)c+=vC*(.25+1.7*uNight); if(vT==7.)c=vC*(1.6+.5*uFlick)+c*.2;
 if(vT>=20.&&vT<30.){float l=uWin[int(vT)-20]; c=mix(vec3(.022,.026,.035)*(1.+L),vec3(1.,.56,.17)*(1.1+1.5*uNight)*(.92+.08*uFlick),l);}
 vec3 g=tone(c); g=mix(g,vec3(1.,.96,.88),vF*.8); o=vec4(g,1.); }`,
  shF: HEAD + `in vec3 vN,vC,vP; in float vG,vF; flat in float vT; out vec4 o; uniform sampler2D uSh; uniform float uDark; void main(){float s=texture(uSh,(vP.xz-O)/S).r; o=vec4(vec3(mix(1.,uDark,s*.95)),1.);}`,
  /* flat marks that lie on the ground */
  drapeV: HEAD + `layout(location=0) in vec2 a; layout(location=1) in vec4 c; uniform mat4 uVP; uniform float uFlat; out vec4 v; out vec2 w; void main(){v=c;w=a;float h=hAt(a);gl_Position=uVP*vec4(a.x,uFlat>.5?.14:h+.035,a.y,1.);gl_Position.z-=.0006*gl_Position.w;}`,
  drapeF: `#version 300 es
precision highp float; in vec4 v; in vec2 w; out vec4 o; void main(){o=vec4(v.rgb*v.a,v.a);}`,
  airV: `#version 300 es
layout(location=0) in vec3 a; layout(location=1) in vec4 c; uniform mat4 uVP; out vec4 v; void main(){v=c;gl_Position=uVP*vec4(a,1.);}`,
  dustV: `#version 300 es
layout(location=0) in vec4 a; layout(location=1) in vec4 c; uniform mat4 uVP; uniform float uPx; out vec4 v; void main(){v=c;gl_Position=uVP*vec4(a.xyz,1.);gl_PointSize=max(1.,abs(a.w)*uPx);if(a.w<0.)v.a=-v.a;}`,
  dustF: `#version 300 es
precision highp float; in vec4 v; out vec4 o; void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(r>1.)discard;float a=v.a;vec3 c=v.rgb;if(a<0.){a=-a;c*=.75-.45*q.y;}else{a*=(1.-r)*(1.-r);}o=vec4(c*a,a);}`
};

function View(canvas, opt) {
  const gl = canvas.getContext('webgl2', { antialias: true, stencil: true, alpha: false, powerPreference: 'high-performance' }); if (!gl) return null;
  const V = { gl, canvas, up: 0, dpr: 1, quality: 1, reduced: !!opt.reduced, shake: 0, title: 1, time: 0, sel: 0, lost: false };
  const prog = (vs, fs) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error('shader: ' + gl.getShaderInfoLog(h)); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error('link: ' + gl.getProgramInfoLog(p)); const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i), k = a.name.replace('[0]', ''); u[k] = gl.getUniformLocation(p, a.name); } return { p, u }; };
  let PR, tex, fbo, buf, noise;
  /* ---- the ground, on the CPU ---- */
  const hgt = new Float32Array(GW * GH), base = new Float32Array(GW * GH), lump = new Float32Array(GW * GH), wx = new Float32Array(GW * GH), wz = new Float32Array(GW * GH), rgh = new Float32Array(GW * GH), mat = new Uint8Array(GW * GH * 4), chalk = new Float32Array(GW * GH), ashA = new Float32Array(GW * GH), road = new Float32Array(GW * GH), roadT = new Float32Array(GW * GH), rockA = new Float32Array(GW * GH);
  const cellH = new Float32Array(N), cellV = new Float32Array(N), cellT = new Float32Array(N); let dirty = null, roadMove = 0, sunDirty = true, lampDirty = true;
  const pad = (c, r) => c < 0 || r < 0 || c >= W || r >= H ? 0 : cellH[r * W + c];
  const mark = (x0, z0, x1, z1) => { x0 = clamp(Math.floor((x0 - OX) * CX), 0, GW - 1); x1 = clamp(Math.ceil((x1 - OX) * CX), 0, GW - 1); z0 = clamp(Math.floor((z0 - OZ) * CX), 0, GH - 1); z1 = clamp(Math.ceil((z1 - OZ) * CX), 0, GH - 1); if (!dirty) dirty = [x0, z0, x1, z1]; else { dirty[0] = Math.min(dirty[0], x0); dirty[1] = Math.min(dirty[1], z0); dirty[2] = Math.max(dirty[2], x1); dirty[3] = Math.max(dirty[3], z1); } };
  for (let j = 0, k = 0; j < GH; j++) for (let i = 0; i < GW; i++, k++) {
    const x = OX + (i + .5) / CX, z = OZ + (j + .5) / CX; wx[k] = (fbm(x * 1.7 + 3, z * 1.7, 2) - .375) * .62; wz[k] = (fbm(x * 1.7 + 40, z * 1.7 + 11, 2) - .375) * .62; rgh[k] = fbm(x * 4.3, z * 4.3 + 7, 3) - .44;
    const dx = Math.max(-1.1 - x, x - 11.1, 0), dz = Math.max(-1.2 - z, 0), o = Math.hypot(dx, dz), f = Math.max(0, z - 16.8);
    let h = (fbm(x * .5, z * .5, 3) - .44) * .16; h += ss(0, 5, o) * (.55 + 2.1 * fbm(x * .17 + 5, z * .17, 3)); h += o * .05 - f * .09; h *= 1 - .8 * ss(2.2, 1.2, Math.hypot((x - 5) * .6, z - 16)); base[k] = h;
  }
  const sampleH = (x, z) => { const u = clamp((x - OX) * CX - .5, 0, GW - 1.01), v = clamp((z - OZ) * CX - .5, 0, GH - 1.01), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * GW + i; return lerp(lerp(hgt[k], hgt[k + 1], a), lerp(hgt[k + GW], hgt[k + GW + 1], a), b); };
  const visH = (h, dug) => (h < G.RIDGE ? h * .07 : .78 + (h - G.RIDGE) * .15) * (1 - .5 * dug);
  let map = null;
  function compose(r) {
    for (let j = r[1]; j <= r[3]; j++) for (let i = r[0]; i <= r[2]; i++) {
      const k = j * GW + i, x = OX + (i + .5) / CX, z = OZ + (j + .5) / CX; let h = base[k], c = 0, e = 0;
      if (x > -1.2 && z > -1.2 && x < W + .2 && z < H + .2) {
        const u = x + wx[k], v = z + wz[k], a = Math.floor(u), b = Math.floor(v), fu = ss(.2, .8, u - a), fv = ss(.2, .8, v - b); c = lerp(lerp(pad(a, b), pad(a + 1, b), fu), lerp(pad(a, b + 1), pad(a + 1, b + 1), fu), fv);
        const big = ss(.1, .5, c); c += big * rgh[k] * .22 + lump[k]; e = ss(.02, .13, c);
      }
      hgt[k] = rockA[k] > 0 ? h + Math.max(c, rockA[k] * .42 * (1 + rgh[k] * .5)) : h + c; const q = k * 4;
      mat[q] = clamp(e * 255, 0, 255); mat[q + 1] = clamp(Math.max(road[k] * (1 - e), chalk[k]) * 255, 0, 255); mat[q + 2] = clamp(ashA[k] * 255, 0, 255); mat[q + 3] = clamp(rockA[k] * 255 + knoll[k] * V.up, 0, 255);
    }
  }
  let knoll = new Uint8Array(GW * GH);
  const each = (x0, z0, x1, z1, f) => { const a = clamp(Math.floor((x0 - OX) * CX), 0, GW - 1), b = clamp(Math.ceil((x1 - OX) * CX), 0, GW - 1), c = clamp(Math.floor((z0 - OZ) * CX), 0, GH - 1), d = clamp(Math.ceil((z1 - OZ) * CX), 0, GH - 1); for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) f(j * GW + i, OX + (i + .5) / CX, OZ + (j + .5) / CX); };
  /* a body settles into the ground: a low lump that stays for good */
  function settle(x, z, r, h, burn) { each(x - r * 1.5, z - r * 1.5, x + r * 1.5, z + r * 1.5, (k, a, b) => { const d = Math.hypot(a - x + wx[k] * .3, b - z + wz[k] * .3) / r; if (d < 1.4) { const f = Math.max(0, 1 - d * d * .6); if (burn) ashA[k] = Math.min(1, ashA[k] + f * .7); else { lump[k] = Math.min(.17, lump[k] + h * f * f); ashA[k] *= 1 - f * .5; } } }); mark(x - r * 1.6, z - r * 1.6, x + r * 1.6, z + r * 1.6); }
  /* the giant's own shape, pressed into the three cells it fell across */
  function giantPrint(x, z, dx, dz) { const l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l, S = []; const at = (f, s) => [x + ux * f - uz * s, z + uz * f + ux * s]; const seg = (a, b, r, h) => S.push([at(...a), at(...b), r, h]); seg([-.1, .22], [.95, .19], .19, .2); seg([-.1, -.24], [.95, -.19], .19, .2); seg([1.05, 0], [1.7, 0], .42, .34); seg([2.2, 0], [2.3, 0], .27, .32); seg([1.72, .45], [1.3, .85], .14, .18); seg([1.72, -.45], [2.35, -.75], .14, .18);
    each(x - 3.2, z - 3.2, x + 3.2, z + 3.2, (k, a, b) => { let m = 0; for (const [p, q, r, h] of S) { const vx = q[0] - p[0], vz = q[1] - p[1], t = clamp(((a - p[0]) * vx + (b - p[1]) * vz) / (vx * vx + vz * vz || 1), 0, 1), d = Math.hypot(a - p[0] - vx * t, b - p[1] - vz * t) / r; if (d < 1) m = Math.max(m, h * Math.sqrt(1 - d * d)); } if (m > 0) { lump[k] = Math.max(lump[k], m); chalk[k] = Math.max(chalk[k], ss(0, .1, m) * .9); } }); mark(x - 3.3, z - 3.3, x + 3.3, z + 3.3); }
  function clearCell(c, keep) { const x = G.X(c), z = G.Y(c); each(x - .62, z - .62, x + .62, z + .62, (k, a, b) => { const f = 1 - ss(.35, .62, Math.max(Math.abs(a - x), Math.abs(b - z))); lump[k] *= 1 - f * (1 - keep); chalk[k] *= 1 - f; ashA[k] *= 1 - f; }); mark(x - .7, z - .7, x + .7, z + .7); }

  V.newGround = function (s) {
    map = s.map; lump.fill(0); chalk.fill(0); ashA.fill(0); road.fill(0); roadT.fill(0); rockA.fill(0); knoll.fill(0); bodies.length = 0; parts.length = 0; falls.length = 0; vis.clear(); head.clear();
    for (let c = 0; c < N; c++) { cellT[c] = s.rock[c] === 2 || V.title > .6 ? 0 : visH(s.heft[c], s.dug[c]); cellH[c] = cellT[c]; cellV[c] = 0; }
    /* walls: a low bank under the stones, so they cast a shadow */
    for (let c = 0; c < N; c++) if (s.rock[c] === 2) { const x = G.X(c), z = G.Y(c), l = x > 0 && s.rock[c - 1] === 2 || x === 0, r = x < W - 1 && s.rock[c + 1] === 2 || x === W - 1; each(x - .7, z - .5, x + .7, z + .5, (k, a, b) => { const ex = Math.max((l ? 0 : (x - .36) - a), (r ? 0 : a - (x + .36)), Math.abs(a - x) > .52 ? 9 : 0, 0), d = Math.max(Math.abs(b - z + wz[k] * .25) - .13, 0); rockA[k] = Math.max(rockA[k], (1 - ss(0, .15, d)) * (1 - ss(0, .14, ex))); }); }
    else if (s.rock[c] === 1) { const x = G.X(c), z = G.Y(c); each(x - .8, z - .8, x + .8, z + .8, (k, a, b) => { const d = Math.max(Math.abs(a + wx[k] - x), Math.abs(b + wz[k] - z)); knoll[k] = Math.max(knoll[k], 255 * (1 - ss(.6, .85, d))); }); }
    /* the giant's print and bodies are lost on a reload; put plain lumps back so a saved run still looks lived in */
    for (let c = 0; c < N; c++) if (!s.rock[c] && s.heft[c] > 0) for (let i = 0; i < Math.min(9, s.heft[c]); i++) settle(G.X(c) + (hash(c, i) - .5) * .8, G.Y(c) + (hash(i, c + 50) - .5) * .8, .15, .09);
    stones(s); V.roadVer = s.ver; if (V.title < .5) V.roadTo(s, true); dirty = [0, 0, GW - 1, GH - 1]; sunDirty = lampDirty = true;
  };
  /* where they walk the turf wears to a pale track */
  V.roadTo = function (s, now) {
    roadT.fill(0); const pts = [[5, -9], [5.2, -5], [4.9, -2.5], [5, -1]].concat(G.roadOf(s).map(c => [G.X(c), G.Y(c)]), [[5, 15.4]]);
    const stamp = (P, w, v) => { for (let i = 1; i < P.length; i++) { const [ax, az] = P[i - 1], [bx, bz] = P[i], vx = bx - ax, vz = bz - az, L = vx * vx + vz * vz || 1; each(Math.min(ax, bx) - .7, Math.min(az, bz) - .7, Math.max(ax, bx) + .7, Math.max(az, bz) + .7, (k, x, z) => { x += wx[k] * .55; z += wz[k] * .55; const t = clamp(((x - ax) * vx + (z - az) * vz) / L, 0, 1), d = Math.hypot(x - ax - vx * t, z - az - vz * t); roadT[k] = Math.max(roadT[k], v * (1 - ss(w * .55, w * 1.35, d))); }); } };
    stamp(pts, .33, 1); if (now) road.set(roadT); roadMove = now ? 0 : 1.1; mark(-1, now ? OZ : -1, W, H + 1.5);
  };
  /* dry stone walls and the odd bush, as instances that never move */
  let still = {};
  function stones(s) {
    const st = [], bu = [], tr = []; let q = 77; const r = () => { q = (q * 16807) % 2147483647; return q / 2147483647; };
    for (let c = 0; c < N; c++) if (s.rock[c] === 2) { const x = G.X(c), z = G.Y(c); for (let lay = 0; lay < 3; lay++) for (let i = 0; i < 4; i++) for (let side = 0; side < (lay === 2 ? 1 : 2); side++) { const px = x - .5 + (i + .5 + (lay % 2 ? .4 : 0)) / 4, g = .56 + r() * .5, w = .27 + r() * .07; if (Math.abs(px - x) > .55) continue; st.push([px, .1 + lay * .155 + r() * .02, z + (lay === 2 ? 0 : (side ? 1 : -1) * (.12 - lay * .02)) + (r() - .5) * .04, r() * 6.3, w, lay === 2 ? .62 : .66, 0, 0, 0.21 * g, .205 * g, .185 * g, 0, 0, 0, 0, 0]); } }
    for (let i = 0; i < 190; i++) { const x = OX + 1 + r() * (SX - 2), z = OZ + 1 + r() * (SZ - 3); if (x > -1.7 && x < 11.7 && z > -2 && z < 18.6) continue; if (Math.abs(x - 5) < 1.2) continue; const k = .7 + r() * 1.1, row = [x, base[(((z - OZ) * CX) | 0) * GW + (((x - OX) * CX) | 0)] - .03, z, r() * 6.3, k, 1, 0, 0, .5 + r() * .35, .48 + r() * .22, .5 + r() * .3, 0, 0, 0, 0, 0]; if (Math.abs(x - 5) < 8 && z < -4) continue; if (r() < .42 && (x < -2.5 || x > 12.5 || z < -3)) tr.push(row); else bu.push(row); }
    const tf = []; for (let i = 0; i < 620; i++) { const x = -1.4 + r() * 12.8, z = -1.6 + r() * 20, i0 = clamp(((z - OZ) * CX) | 0, 0, GH - 1) * GW + clamp(((x - OX) * CX) | 0, 0, GW - 1), k = .7 + r() * .9, g = .7 + r() * .7; tf.push([x, base[i0] - .01, z, r() * 6.3, k, 1, 0, 0, .075 * g, .105 * g, .034 * g, 0, 0, 0, 0, 0]); }
    still = { tuft: new Float32Array(tf.flat()), stone: new Float32Array(st.flat()), bush: new Float32Array(bu.flat()), tree: new Float32Array(tr.flat()) };
    for (const k in still) { gl.bindBuffer(gl.ARRAY_BUFFER, buf.still[k]); gl.bufferData(gl.ARRAY_BUFFER, still[k], gl.STATIC_DRAW); }
  }

  /* ---------- GL set-up ---------- */
  const TEX = (int, fmt, type, w, h, data, filt, wrap, mip) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, int, w, h, 0, fmt, type, data); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : filt); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filt); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap); if (mip) gl.generateMipmap(gl.TEXTURE_2D); return t; };
  function vaoMesh(name, instBuf) { const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, buf.mesh[name]); [[0, 3, 0], [1, 3, 12], [2, 3, 24], [3, 1, 36]].forEach(([l, n, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 40, o); }); gl.bindBuffer(gl.ARRAY_BUFFER, instBuf); for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(4 + i); gl.vertexAttribPointer(4 + i, 4, gl.FLOAT, false, 64, i * 16); gl.vertexAttribDivisor(4 + i, 1); } return v; }
  function setup() {
    PR = { terr: prog(SH.terrV, SH.terrF), sun: prog(SH.quadV, SH.sunF), lamp: prog(SH.lampV, SH.lampF), mesh: prog(SH.meshV, SH.meshF), shad: prog(SH.meshV, SH.shF), drape: prog(SH.drapeV, SH.drapeF), air: prog(SH.airV, SH.drapeF), dust: prog(SH.dustV, SH.dustF) };
    if (!noise) { const n = 256; noise = new Uint8Array(n * n * 4); const g = [0, 1, 2, 3].map(c => { const oct = []; for (let o = 0; o < 5; o++) { const m = 8 << o, a = new Float32Array(m * m); for (let i = 0; i < m * m; i++) a[i] = hash(i + c * 7919, o * 131 + 17); oct.push([m, a]); } return oct; }); for (let c = 0; c < 4; c++) { const v = new Float32Array(n * n); let lo = 9, hi = -9; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let s = 0, amp = 1; for (const [m, a] of g[c]) { const u = x / n * m, w = y / n * m, i = u | 0, j = w | 0, p = u - i, q = w - j, e = p * p * (3 - 2 * p), f = q * q * (3 - 2 * q), i1 = (i + 1) % m, j1 = (j + 1) % m; s += amp * lerp(lerp(a[j * m + i], a[j * m + i1], e), lerp(a[j1 * m + i], a[j1 * m + i1], e), f); amp *= .62; } v[y * n + x] = s; lo = Math.min(lo, s); hi = Math.max(hi, s); } for (let i = 0; i < n * n; i++) noise[i * 4 + c] = (v[i] - lo) / (hi - lo) * 255; } }
    tex = { h: TEX(gl.R16F, gl.RED, gl.FLOAT, GW, GH, hgt, gl.LINEAR, gl.CLAMP_TO_EDGE), mat: TEX(gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, GW, GH, mat, gl.LINEAR, gl.CLAMP_TO_EDGE), sun: TEX(gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, GW, GH, null, gl.LINEAR, gl.CLAMP_TO_EDGE), lamp: TEX(gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, GW, GH, null, gl.LINEAR, gl.CLAMP_TO_EDGE), nz: TEX(gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, 256, 256, noise, gl.LINEAR, gl.REPEAT, true) };
    titleTex(); const F = t => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return f; }; fbo = { sun: F(tex.sun), lamp: F(tex.lamp) }; gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    buf = { mesh: {}, still: {}, vao: {}, dyn: gl.createBuffer(), drape: gl.createBuffer(), air: gl.createBuffer(), dust: gl.createBuffer(), quad: gl.createBuffer() };
    for (const k in MODELS) { buf.mesh[k] = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf.mesh[k]); gl.bufferData(gl.ARRAY_BUFFER, MODELS[k], gl.STATIC_DRAW); }
    for (const k of ['stone', 'bush', 'tree', 'tuft']) { buf.still[k] = gl.createBuffer(); buf.vao['still' + k] = vaoMesh(k, buf.still[k]); }
    buf.inst = {}; for (const k in MODELS) { buf.inst[k] = gl.createBuffer(); buf.vao[k] = vaoMesh(k, buf.inst[k]); }
    gl.bindBuffer(gl.ARRAY_BUFFER, buf.quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); buf.vq = gl.createVertexArray(); gl.bindVertexArray(buf.vq); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    /* ground mesh: fine over the field, coarse outside */
    const ax = (a, b, lo, hi, f, c) => { const o = []; let x = a; while (x < b - 1e-6) { o.push(x); x += x >= lo - 1e-6 && x < hi - 1e-6 ? f : c; } o.push(b); return o; }, xs = ax(-34, 44, -1.4, 11.4, .1, .4), zs = ax(-20, 30, -1.4, 17.8, .1, .4), nx = xs.length, nz = zs.length, vb = new Float32Array(nx * nz * 2), ib = new Uint32Array((nx - 1) * (nz - 1) * 6); let k = 0; for (const z of zs) for (const x of xs) { vb[k++] = x; vb[k++] = z; } k = 0; for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i; ib[k++] = a; ib[k++] = a + nx; ib[k++] = a + 1; ib[k++] = a + 1; ib[k++] = a + nx; ib[k++] = a + nx + 1; }
    buf.vt = gl.createVertexArray(); gl.bindVertexArray(buf.vt); const b1 = gl.createBuffer(), b2 = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b1); gl.bufferData(gl.ARRAY_BUFFER, vb, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b2); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ib, gl.STATIC_DRAW); buf.nt = ib.length;
    const dynV = (b, stride, a, c) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, a, gl.FLOAT, false, stride, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, c, gl.FLOAT, false, stride, a * 4); return v; };
    buf.vd = dynV(buf.drape, 24, 2, 4); buf.va = dynV(buf.air, 28, 3, 4); buf.vp = dynV(buf.dust, 32, 4, 4); gl.bindVertexArray(null); dirty = [0, 0, GW - 1, GH - 1]; sunDirty = lampDirty = true;
  }
  /* the name of the game, cut into the turf like a chalk figure */
function titleTex() { const c = document.createElement('canvas'), cw = 1000, ch = 1180; c.width = cw; c.height = ch; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, cw, ch); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; const L = ['Where', 'they', 'fall'], f = 'px "Gill Sans","Gill Sans Nova","Gill Sans MT",Optima,Candara,"Trebuchet MS",sans-serif'; let size = 300; x.font = '700 ' + size + f; while (x.measureText('Where').width > 800 && size > 60) { size -= 6; x.font = '700 ' + size + f; } L.forEach((l, i) => x.fillText(l, cw / 2, 165 + i * 400)); tex.ti = TEX(gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, cw, ch, null, gl.LINEAR, gl.CLAMP_TO_EDGE, false); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, c); }

  /* ---------- camera ---------- */
  let vp = new Float32Array(16), inv = null, eye = [5, 24, 24], right = [1, 0, 0], upv = [0, 1, 0], pxPerCell = 30;
  const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; };
  const invert = m => { const o = new Float32Array(16), a = m, b = []; b[0] = a[0] * a[5] - a[1] * a[4]; b[1] = a[0] * a[6] - a[2] * a[4]; b[2] = a[0] * a[7] - a[3] * a[4]; b[3] = a[1] * a[6] - a[2] * a[5]; b[4] = a[1] * a[7] - a[3] * a[5]; b[5] = a[2] * a[7] - a[3] * a[6]; b[6] = a[8] * a[13] - a[9] * a[12]; b[7] = a[8] * a[14] - a[10] * a[12]; b[8] = a[8] * a[15] - a[11] * a[12]; b[9] = a[9] * a[14] - a[10] * a[13]; b[10] = a[9] * a[15] - a[11] * a[13]; b[11] = a[10] * a[15] - a[11] * a[14]; const d = 1 / (b[0] * b[11] - b[1] * b[10] + b[2] * b[9] + b[3] * b[8] - b[4] * b[7] + b[5] * b[6]);
    o[0] = (a[5] * b[11] - a[6] * b[10] + a[7] * b[9]) * d; o[1] = (a[2] * b[10] - a[1] * b[11] - a[3] * b[9]) * d; o[2] = (a[13] * b[5] - a[14] * b[4] + a[15] * b[3]) * d; o[3] = (a[10] * b[4] - a[9] * b[5] - a[11] * b[3]) * d; o[4] = (a[6] * b[8] - a[4] * b[11] - a[7] * b[7]) * d; o[5] = (a[0] * b[11] - a[2] * b[8] + a[3] * b[7]) * d; o[6] = (a[14] * b[2] - a[12] * b[5] - a[15] * b[1]) * d; o[7] = (a[8] * b[5] - a[10] * b[2] + a[11] * b[1]) * d; o[8] = (a[4] * b[10] - a[5] * b[8] + a[7] * b[6]) * d; o[9] = (a[1] * b[8] - a[0] * b[10] - a[3] * b[6]) * d; o[10] = (a[12] * b[4] - a[13] * b[2] + a[15] * b[0]) * d; o[11] = (a[9] * b[2] - a[8] * b[4] - a[11] * b[0]) * d; o[12] = (a[5] * b[7] - a[4] * b[9] - a[6] * b[6]) * d; o[13] = (a[0] * b[9] - a[1] * b[7] + a[2] * b[6]) * d; o[14] = (a[13] * b[1] - a[12] * b[3] - a[14] * b[0]) * d; o[15] = (a[8] * b[3] - a[9] * b[1] + a[10] * b[0]) * d; return o; };
  const look = (e, t, up) => { const z = [e[0] - t[0], e[1] - t[1], e[2] - t[2]], l = Math.hypot(...z); z.forEach((_, i) => z[i] /= l); const x = [up[1] * z[2] - up[2] * z[1], up[2] * z[0] - up[0] * z[2], up[0] * z[1] - up[1] * z[0]], m = Math.hypot(...x); x.forEach((_, i) => x[i] /= m); const y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]]; right = x; upv = y; return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -(x[0] * e[0] + x[1] * e[1] + x[2] * e[2]), -(y[0] * e[0] + y[1] * e[1] + y[2] * e[2]), -(z[0] * e[0] + z[1] * e[1] + z[2] * e[2]), 1]); };
  let cw = 1, ch = 1, inset = { t: 0, b: 0, l: 0, r: 0 };
  V.inset = ins => { inset = ins; };
  V.resize = function (w, h, ins, dpr) { cw = w; ch = h; inset = ins; V.maxDpr = dpr; const k = clamp(dpr * V.quality, .8, 2); canvas.width = Math.round(w * k); canvas.height = Math.round(h * k); V.dpr = k; camera(0, 0); };
  function camera(ox, oy) {
    const pitch = 59 * Math.PI / 180, D = 31, tz = 7.8, t = [5, 0, tz]; eye = [5, Math.sin(pitch) * D, tz + Math.cos(pitch) * D]; const view = look(eye, t, [0, 1, 0]), n = 6, f = 70, q = 1 / Math.tan(.27), p0 = new Float32Array([q, 0, 0, 0, 0, q, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]); let m = mul(p0, view);
    let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const c of [[-.62, 0, -.8], [10.62, 0, -.8], [5, 1.7, -.6], [-.62, 0, 15], [10.62, 0, 15], [3, 0, 17.2], [7, 0, 17.2]]) { const w = m[3] * c[0] + m[7] * c[1] + m[11] * c[2] + m[15], x = (m[0] * c[0] + m[4] * c[1] + m[8] * c[2] + m[12]) / w, y = (m[1] * c[0] + m[5] * c[1] + m[9] * c[2] + m[13]) / w; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const rw = cw - inset.l - inset.r, rh = ch - inset.t - inset.b, s = Math.min(rw / (x1 - x0), rh / (y1 - y0)); pxPerCell = s * (x1 - x0) / 11.24; const kx = 2 * s / cw, ky = 2 * s / ch, cx = (inset.l + rw / 2) / cw * 2 - 1 + ox / cw * 2, slack = Math.max(0, rh - s * (y1 - y0)), cy = 1 - (inset.t + rh / 2 + slack * .3) / ch * 2 + oy / ch * 2; const tx = cx - kx * (x0 + x1) / 2, ty = cy - ky * (y0 + y1) / 2;
    vp = mul(new Float32Array([kx, 0, 0, 0, 0, ky, 0, 0, 0, 0, 1, 0, tx, ty, 0, 1]), m); inv = invert(vp);
  }
  V.project = (x, z, y) => { const h = y === undefined ? sampleH(x, z) : y, m = vp, w = m[3] * x + m[7] * h + m[11] * z + m[15]; return [((m[0] * x + m[4] * h + m[8] * z + m[12]) / w * .5 + .5) * cw, (.5 - (m[1] * x + m[5] * h + m[9] * z + m[13]) / w * .5) * ch]; };
  V.pick = (px, py) => { const nx = px / cw * 2 - 1, ny = 1 - py / ch * 2, un = z => { const m = inv, w = m[3] * nx + m[7] * ny + m[11] * z + m[15]; return [(m[0] * nx + m[4] * ny + m[8] * z + m[12]) / w, (m[1] * nx + m[5] * ny + m[9] * z + m[13]) / w, (m[2] * nx + m[6] * ny + m[10] * z + m[14]) / w]; }; const a = un(-1), b = un(1), d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; let y = 0, x = 0, z = 0; for (let i = 0; i < 7; i++) { const t = (y - a[1]) / d[1]; x = a[0] + d[0] * t; z = a[2] + d[2] * t; y = lerp(y, sampleH(x, z), .7); } return [x, z]; };
  V.cellPx = () => pxPerCell;

  /* ---------- the sky ---------- */
  const lin = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
  const KEY = [ /* at, azimuth, height of sun, sun colour, sky, ground light, exposure, night, haze */
    [0, .62, 33, [3.3, 2.9, 2.3], [.42, .54, .70], [.15, .13, .09], .95, 0, [.50, .58, .58]],
    [.3, .5, 24, [3.4, 2.7, 1.85], [.39, .48, .64], [.15, .12, .08], .97, 0, [.56, .57, .51]],
    [.52, .36, 15, [3.6, 2.1, 1.0], [.33, .36, .48], [.15, .10, .07], 1.0, .08, [.80, .62, .43]],
    [.68, .24, 8.5, [3.4, 1.35, .45], [.27, .27, .42], [.11, .07, .06], 1.1, .35, [.72, .40, .26]],
    [.78, .22, 5, [.7, .22, .12], [.17, .19, .35], [.05, .045, .06], 1.35, .8, [.26, .20, .29]],
    [.86, 2.45, 38, [.27, .37, .74], [.070, .092, .23], [.022, .022, .045], 1.42, 1, [.05, .07, .14]],
    [1, 2.3, 42, [.29, .40, .80], [.068, .090, .23], [.022, .022, .045], 1.42, 1, [.045, .065, .135]],
    [1.06, 2.75, 5, [.8, .32, .2], [.20, .22, .36], [.06, .05, .06], 1.3, .6, [.45, .33, .36]],
    [1.2, 2.6, 17, [2.9, 1.8, 1.0], [.36, .40, .52], [.15, .11, .08], 1.0, .05, [.84, .66, .5]] ];
  let sky = null, dayAt = -1; V.day = 0;
  function setSky(p) { let i = 0; while (i < KEY.length - 2 && KEY[i + 1][0] < p) i++; const a = KEY[i], b = KEY[i + 1], t = clamp((p - a[0]) / (b[0] - a[0]), 0, 1); let az = lerp(a[1], b[1], t), el = lerp(a[2], b[2], t), k = 1; if (Math.abs(a[1] - b[1]) > 1.5) { az = t < .5 ? a[1] : b[1]; el = t < .5 ? a[2] : b[2]; k = Math.abs(t * 2 - 1); } const e = el * Math.PI / 180;
    const d = [-Math.cos(az) * Math.cos(e), Math.sin(e), Math.sin(az) * Math.cos(e)]; const S = { d, sun: lin(a[3], b[3], t).map(v => v * k), sky: lin(a[4], b[4], t), gnd: lin(a[5], b[5], t), exp: lerp(a[6], b[6], t), night: lerp(a[7], b[7], t), haze: lin(a[8], b[8], t) }; if (!sky || Math.hypot(d[0] - sky.d2[0], d[1] - sky.d2[1], d[2] - sky.d2[2]) > .006) { S.d2 = d; sunDirty = true; } else S.d2 = sky.d2; if (!sky || Math.abs(S.night - (V.lampNight || 0)) > .03) { lampDirty = true; V.lampNight = S.night; } sky = S; V.night = S.night; }

  /* ---------- things that move ---------- */
  const vis = new Map(), head = new Map(), bodies = [], falls = [], parts = [], ropes = []; V.vis = vis; V.falls = falls;
  const dust = (x, y, z, vx, vy, vz, size, col, a, life, clod) => { if (parts.length < 520) parts.push({ x, y, z, vx, vy, vz, s: size, c: col, a, l: life, t: 0, k: clod ? 1 : 0 }); };
  const rr = (a, b) => a + Math.random() * (b - a), CLAY = [.42, .24, .14], PALE = [.66, .58, .46];
  const puff = (x, z, n, sp, col, size, up) => { const y = sampleH(x, z); for (let i = 0; i < n; i++) { const a = rr(0, TAU), v = rr(.2, 1) * sp; dust(x + Math.cos(a) * .12, y + .06, z + Math.sin(a) * .12, Math.cos(a) * v, rr(.1, .6) * (up || 1), Math.sin(a) * v, rr(.25, .55) * size, col, rr(.25, .5), rr(.5, 1.1)); } };
  const clods = (x, z, n, sp, col) => { const y = sampleH(x, z); for (let i = 0; i < n; i++) { const a = rr(0, TAU), v = rr(.3, 1) * sp; dust(x, y + .1, z, Math.cos(a) * v, rr(1.2, 3), Math.sin(a) * v, rr(.05, .12), col, 1, rr(.4, .8), 1); } };
  V.event = function (e, s) {
    const x = G.X(e.c || 0), z = G.Y(e.c || 0);
    if (e.k === 'die') { const o = vis.get(e.id); vis.delete(e.id); if (e.kind === 'giant') return; const y = o ? o.x : e.x, w = o ? o.y : e.y; bodies.push({ kind: e.kind, x: y, z: w, yaw: o ? o.yaw : 0, dir: Math.atan2(e.dx, e.dy) + rr(-.5, .5), t: 0, burn: e.burn, n: e.n, lift: e.kind === 'moth' ? 1.25 : 0, set: 0, to: e.to && Math.hypot(e.to[0] - y, e.to[1] - w) > .3 ? [e.to[0] + rr(-.26, .26), e.to[1] + rr(-.26, .26)] : null, x0: y, z0: w }); if (e.burn) { for (let i = 0; i < 5; i++) dust(y + rr(-.1, .1), sampleH(y, w) + .2, w + rr(-.1, .1), rr(-.2, .2), rr(.5, 1.2), rr(-.2, .2), rr(.2, .4), [.12, .1, .1], .5, rr(.6, 1.2)); } else if (e.n && !e.to) { puff(y, w, e.n > 2 ? 7 : 3, .9, CLAY, e.n > 2 ? .8 : .5); clods(y, w, e.n > 2 ? 7 : 3, 1.2, CLAY); } else puff(y, w, 3, .7, e.kind === 'slime' ? [.4, .45, .08] : [.8, .75, .6], .4); }
    else if (e.k === 'hit') { const o = vis.get(e.id); if (e.more) mixed(e, o, s); if (o) { o.flash = e.sh ? .22 : 1; o.sq = e.sh ? .95 : e.big ? .72 : .86; if (e.sh && Math.random() < .3) dust(o.x, sampleH(o.x, o.y) + .34, o.y, rr(-1, 1), rr(.6, 1.5), rr(-1, 1), .05, [1, .95, .8], 1, .22, 1); } }
    else if (e.k === 'crack') { const o = vis.get(e.id), big = o && o.kind === 'giant' ? 3 : 1, q = o ? o.x : e.x, w = o ? o.y : e.y, g = sampleH(q, w); for (let i = 0; i < 4 * big; i++) { const a = rr(0, TAU), v = rr(.5, 1.5) * (big > 1 ? 1.6 : 1); dust(q, g + .3 * big, w, Math.cos(a) * v, rr(1, 2.4), Math.sin(a) * v, rr(.07, .13) * (big > 1 ? 1.7 : 1), [.93, .88, .74], 1, rr(.5, .9), 1); } if (o) o.sq = 1.16; }
    else if (e.k === 'rise') { cellV[e.c] += 3.2; puff(x, z, 12, 1.5, CLAY, .9, .8); clods(x, z, 10, 1.6, CLAY); lampDirty = true; }
    else if (e.k === 'jolt') { if (e.n) { jolts.push({ x, z, t: 0 }); for (let i = 0; i < 14; i++) { const a = TAU * i / 14, r = .5; dust(x + Math.cos(a) * r, sampleH(x, z) * .5 + .1, z + Math.sin(a) * r, Math.cos(a) * 3, .5, Math.sin(a) * 3, rr(.14, .3), [.8, .55, .32], .7, rr(.35, .6)); } } }
    else if (e.k === 'crumble') { puff(x, z, 14, 1.3, CLAY, 1, 1.2); clods(x, z, 14, 1.8, CLAY); clearCell(e.c, .25); }
    else if (e.k === 'felled') { puff(x, z, 18, 1.6, CLAY, 1, 1.2); clods(x, z, 18, 2.2, CLAY); clearCell(e.c, 0); jolts.push({ x, z, t: 0 }); }
    else if (e.k === 'spade') { puff(x, z, 9, 1, CLAY, .8); clearCell(e.c, 0); }
    else if (e.k === 'dig') { const q = G.X(e.c), w = G.Y(e.c); clods(lerp(e.x, q, .4), lerp(e.y, w, .4), 2, 1, CLAY); }
    else if (e.k === 'boom') { if (e.type === 'kiln') { for (let i = 0; i < 9; i++) { const a = rr(0, TAU), v = rr(.4, 1.5); dust(e.x, sampleH(e.x, e.y) + .2, e.y, Math.cos(a) * v, rr(.4, 1.6), Math.sin(a) * v, rr(.16, .4), [1, rr(.3, .6), .08], .8, rr(.2, .5)); } settle(e.x, e.y, .5, 0, true); V.blast = [e.x, e.y, 1]; } else { puff(e.x, e.y, 6, 1.6, PALE, .6); clods(e.x, e.y, 4, 1.3, PALE); } }
    else if (e.k === 'slam') { puff(e.x, e.y, 5, 1.2, CLAY, .6); clods(e.x, e.y, 5, 1.4, CLAY); }
    else if (e.k === 'shot') { const h = head.get(e.id); if (h) h.kick = 1; }
    else if (e.k === 'built') { puff(x, z, 9, 1.1, PALE, .7); lampDirty = true; const h = { kick: 0, yaw: 0, up: V.reduced ? 1 : 0 }; head.set(e.id, h); }
    else if (e.k === 'fell') { head.delete(e.id); const y = sampleH(x, z); bodies.push({ tower: e.type, x, z, yaw: 0, dir: rr(0, TAU), t: 0, y }); lampDirty = true; clods(x, z, 12, 2, [.23, .13, .06]); }
    else if (e.k === 'upped') { puff(x, z, 7, .8, PALE, .6); const h = head.get(e.id); if (h) h.up = .55; }
    else if (e.k === 'fall') { const o = vis.get(e.id) || {}; const g = [...vis.entries()].find(([, q]) => q.kind === 'giant' && Math.hypot(q.x - e.x, q.y - e.y) < 1); if (g) vis.delete(g[0]); falls.push({ x: e.x, z: e.y, dx: e.ax, dz: e.ay, yaw: Math.atan2(e.ax, e.ay), t: 0, dur: 1.15, down: 0, cells: e.cells }); }
    else if (e.k === 'thud') { const f = falls.find(f => !f.down); if (f) { f.down = .001; giantPrint(f.x, f.z, f.dx, f.dz); } for (const c of e.cells) { puff(G.X(c), G.Y(c), 16, 2.6, PALE, 1.3, .8); clods(G.X(c), G.Y(c), 12, 2.6, CLAY); } if (!V.reduced) V.shake = 1; }
    else if (e.k === 'in') { puff(5, 14.8, 4, .6, PALE, .5); lampDirty = true; }
    else if (e.k === 'lamp' || e.k === 'relight' || e.k === 'clear') lampDirty = true;
  };
  /* a mixed hit: a chalk star in the colours of the towers that have touched the creature. The first at each strength also writes the extra damage beside the creature, underlined once per kind, and walks with it */
  const stars = [], sums = [], told = new Map(), FIG = .46; V.stars = stars; V.sums = sums;
  function mixed(e, o, s) { const x = o ? o.x : e.x, z = o ? o.y : e.y, up = o && o.kind === 'moth' ? 1.25 : o && o.kind === 'giant' ? 1.6 : .3, cols = Object.keys(G.BIT).filter(k => e.hb & G.BIT[k]).map(k => MARK[k]);
    if (stars.length < 14 && !stars.some(q => q.id === e.id && q.t < .25)) stars.push({ id: e.id, x, z, up, cols, t: 0, a: rr(0, TAU) });
    const old = sums.findIndex(q => q.from === e.from); if (!o || (told.get(e.id) || 0) >= e.more || (old >= 0 ? sums[old].mix >= e.more : sums.length >= 3)) return;
    const q = { id: e.id, from: e.from, mix: e.more, x, z, up, cols, t: 0, txt: '+' + Math.round(e.more * 100) + '%' }; if (!clear(s, q, o.kind === 'giant' ? 1.5 : .85)) return; told.set(e.id, e.more); if (old >= 0) sums.splice(old, 1); sums.push(q); }
  const UP = [0, .515, -.857], at = (o, a, b) => [o[0] + a, o[1] + UP[1] * b, o[2] + UP[2] * b], near = (o, d) => { const v = [eye[0] - o[0], eye[1] - o[1], eye[2] - o[2]], l = Math.hypot(...v); return o.map((a, i) => a + v[i] / l * d); }; /* pulled toward the eye, so towers and walls don't cover it */
  const foot = q => near([q.ax, q.ay, q.az], 3), cross = (a, b) => a[0] < b[1] && a[1] > b[0] && a[2] < b[3] && a[3] > b[2];
  /* where a figure lies on the screen: middle, half width, half height, with its underline */
  V.sumAt = q => { const o = foot(q), l = q.txt.length * .37 * FIG + .06, P = (a, b) => { const v = at(o, a, b); return V.project(v[0], v[2], v[1]); }, a = P(q.ox - l, q.oy + FIG / 2 + .06), b = P(q.ox + l, q.oy - FIG / 2 - .2); return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.abs(b[0] - a[0]) / 2, Math.abs(b[1] - a[1]) / 2]; };
  const boxOf = q => { const [x, y, w, h] = V.sumAt(q); return [x - w, x + w, y - h, y + h]; };
  /* what no label may cover, as boxes on the screen (left, right, top, bottom): towers, flags, ridges, a giant's health */
  /* flags on one spot stand side by side, always in the same order, so the hand can take the one it sees */
  V.slip = (s, t) => { const pile = s.towers.filter(q => q.type !== 'drum' && q.mx === t.mx && q.my === t.my); return pile.length > 1 ? (pile.indexOf(t) - (pile.length - 1) / 2) * Math.min(.5, 1 / (pile.length - 1)) : 0; };
  V.solid = s => { const px = V.cellPx(), out = [];
    for (let c = 0; c < G.N; c++) if (!s.rock[c] && s.heft[c] >= G.RIDGE) { const x = G.X(c), z = G.Y(c), p = V.project(x, z); out.push([p[0] - .5 * px, p[0] + .5 * px, V.project(x, z - .45)[1], V.project(x, z + .45)[1]]); }
    for (const t of s.towers) { const x = G.X(t.c), z = G.Y(t.c), h = sampleH(x, z), p = V.project(x, z, h); out.push([p[0] - .6 * px, p[0] + .6 * px, V.project(x, z, h + 1.7)[1], p[1] + .25 * px]); if (t.type !== 'drum') { const g = sampleH(t.mx, t.my), f = V.project(t.mx, t.my, g); out.push([f[0] - .25 * px, f[0] + .55 * px, V.project(t.mx, t.my, g + 1.3)[1], f[1] + .25 * px]); } }
    for (const g of s.cr) if (g.kind === 'giant' && !g.dead) { const v = vis.get(g.id) || g, p = V.project(v.x, v.y, sampleH(v.x, v.y) + 2.5); out.push([p[0] - px, p[0] + px, p[1] - .22 * px, p[1] + .22 * px]); } return out; };
  const words = () => [...document.querySelectorAll('.tag, #say')].filter(e => !e.hidden && e.offsetWidth).map(e => { const b = e.getBoundingClientRect(); return [b.left, b.right, b.top, b.bottom]; });
  /* a figure stays where it is written: over the head, at the shoulder, or further out on a chalk line. With no clear spot only the star is drawn, and the next hit tries again */
  const SPOTS = [[1.15, .2], [-1.15, .2], [1.15, .7], [-1.15, .7]]; for (const d of [1.8, 2.5, 3.3, 4.2]) for (const [a, b] of [[1, 0], [-1, 0], [.8, .6], [-.8, .6], [.8, -.6], [-.8, -.6], [0, 1], [0, -1]]) SPOTS.push([a * d * 1.1, b * d]);
  const tie = s => s.wave > 7 ? 3.2 : 6; /* the longest chalk line, in cells: late, long ones crossed the whole field */
  function clear(s, q, oy) { const px = V.cellPx(), hard = V.solid(s).concat(words()), soft = G.roadOf(s).map(c => V.project(G.X(c), G.Y(c))); let b = 99, bx = 0, by = oy; q.ax = q.x; q.az = q.z + .15; q.ay = sampleH(q.x, q.z) + q.up + .25;
    for (const r of sums) if (r.from !== q.from) hard.push(boxOf(r));
    for (const o of s.cr) if (!o.dead) { const p = V.project(o.x, o.y, sampleH(o.x, o.y) + .3), r = (o.kind === 'giant' ? .6 : .15) * px; if (o.id !== q.id || o.kind !== 'giant') hard.push([p[0] - r, p[0] + r, p[1] - r, p[1] + r]); }
    for (const [ox, y0] of [[0, oy], ...SPOTS]) { if (Math.hypot(ox, y0) > tie(s)) continue; q.ox = ox; q.oy = y0; const k = boxOf(q); if (k[0] < 4 || k[1] > cw - 4 || k[2] < 60 || k[3] > ch - 70 || hard.some(h => cross(k, h))) continue; let v = Math.hypot(ox, y0) * .5; for (const p of soft) if (cross(k, [p[0], p[0], p[1], p[1]])) v += .3; if (v < b) { b = v; bx = ox; by = y0; } } q.ox = bx; q.oy = by; return b < 99; }
  const GLYPH = { '+': [[.04, .5, .52, .5], [.28, .24, .28, .76]], '0': [[.18, 1, .4, 1], [.4, 1, .54, .7], [.54, .7, .54, .3], [.54, .3, .4, 0], [.4, 0, .18, 0], [.18, 0, .04, .3], [.04, .3, .04, .7], [.04, .7, .18, 1]], '1': [[.1, .78, .32, 1], [.32, 1, .3, 0]], '2': [[.05, .78, .2, 1], [.2, 1, .42, .98], [.42, .98, .5, .72], [.5, .72, .04, 0], [.04, 0, .55, .02]], '3': [[.06, .98, .5, 1], [.5, 1, .26, .6], [.26, .6, .52, .36], [.52, .36, .36, .02], [.36, .02, .05, .08]], '6': [[.46, 1, .12, .56], [.12, .56, .06, .22], [.06, .22, .28, 0], [.28, 0, .52, .2], [.52, .2, .42, .5], [.42, .5, .1, .42]], '8': [[.28, .54, .08, .78], [.08, .78, .28, 1], [.28, 1, .48, .78], [.48, .78, .28, .54], [.28, .54, .04, .26], [.04, .26, .28, 0], [.28, 0, .52, .26], [.52, .26, .28, .54]], '5': [[.5, 1, .1, .98], [.1, .98, .07, .56], [.07, .56, .38, .62], [.38, .62, .54, .34], [.54, .34, .38, .02], [.38, .02, .05, .08]], '%': [[.56, 1, .06, 0], [.02, .84, .13, .98], [.13, .98, .24, .84], [.24, .84, .13, .7], [.13, .7, .02, .84], [.4, .16, .51, .3], [.51, .3, .62, .16], [.62, .16, .51, .02], [.51, .02, .4, .16]] };
  function chalkMarks(dt, s) { if (s.phase !== 'wave') { stars.length = sums.length = 0; told.clear(); } const go = V.simDt > 0 ? dt : 0, DARK = [.06, .035, .025], CREAM = [1, .97, .88];
    const hard = sums.length ? V.solid(s).concat(words()) : 0;
    const follow = q => { const v = vis.get(q.id); if (v) { q.x = v.x; q.z = v.y; } q.t += go; };
    for (const q of stars) { follow(q); const u = clamp(q.t / .38, 0, 1), e = V.reduced ? .7 : .35 + .65 * (1 - (1 - u) * (1 - u)), al = 1 - u * u, o = near([q.x, sampleH(q.x, q.z) + q.up + .25, q.z + .15], 1); for (const w of [.075, .042]) for (let i = 0; i < 8; i++) { const a = q.a + TAU * i / 8, c = w > .05 ? DARK : i % 2 ? CREAM : q.cols[(i >> 1) % q.cols.length], r0 = .34 * e, r1 = (i % 2 ? .56 : .74) * e; aline(at(o, Math.cos(a) * r0, Math.sin(a) * r0), at(o, Math.cos(a) * r1, Math.sin(a) * r1), w, [...c, al * (w > .05 ? .6 : 1)]); } }
    for (const q of sums) { if (!vis.has(q.id)) q.t = Math.max(q.t, .7); follow(q); if (q.t < .85 && hard.some(b => cross(b, boxOf(q)))) q.t = .85; const al = 1 - ss(.85, 1.15, q.t), h = FIG * (V.reduced ? 1 : .7 + .3 * Math.min(1, q.t / .12)), st = .74 * h, L = q.txt.length * st, x0 = q.ox - L / 2, o = foot(q), y0 = q.oy - h / 2, e = near([q.x, sampleH(q.x, q.z) + q.up, q.z + .1], 3), ea = e[0] - o[0], eb = (e[1] - o[1]) * UP[1] + (e[2] - o[2]) * UP[2], ta = clamp(ea, x0, x0 + L), tb = clamp(eb, y0 - .22, y0 + h + .06); if (q.t < .85 && Math.hypot(ea - ta, eb - tb) > tie(s)) q.t = .85; /* it walked away from its figure */
      if (Math.hypot(ea - ta, eb - tb) > .45) for (const w of [.05, .02]) aline(at(o, ta, tb), at(o, ea, eb), w, [...(w > .03 ? DARK : CREAM), al * .85]);
      for (const w of [.09, .036]) { const c = [...(w > .05 ? DARK : CREAM), al * (w > .05 ? .75 : 1)]; [...q.txt].forEach((g, i) => { for (const [a, b, m, n] of GLYPH[g] || []) aline(at(o, x0 + i * st + a * h, y0 + b * h), at(o, x0 + i * st + m * h, y0 + n * h), w, c); });
        const n = q.cols.length, l = L / n; q.cols.forEach((k, i) => aline(at(o, x0 + i * l + .03, y0 - .14), at(o, x0 + (i + 1) * l - .07, y0 - .12), w * 1.3, w > .05 ? c : [...k, al])); } }
    /* a giant carries its health over its head */
    for (const g of s.cr) { const v = g.kind === 'giant' && !g.dead && vis.get(g.id); if (!v) continue; const o = near([v.x, sampleH(v.x, v.y) + 2.5, v.y], 2), u = clamp(g.hp / g.max, 0, 1), r = .8; aline(at(o, -r - .07, 0), at(o, r + .07, 0), .17, [...DARK, .92]); aline(at(o, -r, 0), at(o, r, 0), .1, [.3, .25, .2, 1]); if (u > 0) aline(at(o, -r, 0), at(o, -r + 2 * r * u, 0), .1, [...MARK.bow, 1]); V.bars = [v.x, v.y, u]; }
    for (let i = stars.length; i--;) if (stars[i].t >= .38) stars.splice(i, 1); for (let i = sums.length; i--;) if (sums[i].t >= 1.15) sums.splice(i, 1); }
  /* the first ridge a player makes: pale dust off its top and one chalk ring that opens round it */
  let win = null; V.firstRidge = c => { const x = G.X(c), z = G.Y(c); win = { x, z, at: 0 }; puff(x, z, 12, 1.2, PALE, .8, 1.5); };
  const jolts = []; V.dragging = 0; V.ghost = null; V.reach = null; V.sites = null; V.markAt = new Map();

  /* ---------- a frame ---------- */
  const batch = {}; for (const k in MODELS) batch[k] = []; const WHITE = [1, 1, 1];
  const put = (k, x, y, z, yaw, scale, sq, ph, fl, tint, fall, hy, rec, fy, glow) => { batch[k].push(x, y, z, yaw, scale, sq, ph, fl, tint[0], tint[1], tint[2], fall || 0, hy || 0, rec || 0, fy || 0, glow || 0); };
  let drape = [], air = [], flat = [], D = null;
  const dq = (ax, az, bx, bz, cx, cz, dx, dz, c) => { for (const [x, z] of [[ax, az], [bx, bz], [cx, cz], [ax, az], [cx, cz], [dx, dz]]) D.push(x, z, c[0], c[1], c[2], c[3]); };
  const dline = (ax, az, bx, bz, w, c) => { const l = Math.hypot(bx - ax, bz - az) || 1, n = Math.max(1, Math.ceil(l / .22)), ux = (bx - ax) / l, uz = (bz - az) / l; for (let i = 0; i < n; i++) { const a = l * i / n, b = l * (i + 1) / n; dq(ax + ux * a - uz * w, az + uz * a + ux * w, ax + ux * b - uz * w, az + uz * b + ux * w, ax + ux * b + uz * w, az + uz * b - ux * w, ax + ux * a + uz * w, az + uz * a - ux * w, c); } };
  const dring = (x, z, r, w, c, n, dash, turn) => { n = n || 56; for (let i = 0; i < n; i++) { if (dash && i % dash >= dash / 2) continue; const a = TAU * i / n + (turn || 0), b = TAU * (i + 1) / n + (turn || 0), p = r - w, q = r + w; dq(x + Math.cos(a) * p, z + Math.sin(a) * p, x + Math.cos(b) * p, z + Math.sin(b) * p, x + Math.cos(b) * q, z + Math.sin(b) * q, x + Math.cos(a) * q, z + Math.sin(a) * q, c); } };
  const ddisc = (x, z, r, c, edge) => { const n = 40, m = 4; for (let k = 0; k < m; k++) for (let i = 0; i < n; i++) { const a = TAU * i / n, b = TAU * (i + 1) / n, p = r * k / m, q = r * (k + 1) / m, ca = c[3] * (edge ? .35 + .65 * (k + .5) / m : 1); dq(x + Math.cos(a) * p, z + Math.sin(a) * p, x + Math.cos(b) * p, z + Math.sin(b) * p, x + Math.cos(b) * q, z + Math.sin(b) * q, x + Math.cos(a) * q, z + Math.sin(a) * q, [c[0], c[1], c[2], ca]); } };
  const aline = (a, b, w, c, c2) => { const vx = b[0] - a[0], vy = b[1] - a[1], vz = b[2] - a[2], ex = eye[0] - a[0], ey = eye[1] - a[1], ez = eye[2] - a[2]; let nx = vy * ez - vz * ey, ny = vz * ex - vx * ez, nz = vx * ey - vy * ex; const l = Math.hypot(nx, ny, nz) || 1; nx *= w / l; ny *= w / l; nz *= w / l; const P = (p, s, k) => air.push(p[0] + nx * s, p[1] + ny * s, p[2] + nz * s, k[0], k[1], k[2], k[3]); c2 = c2 || c; P(a, 1, c); P(b, 1, c2); P(b, -1, c2); P(a, 1, c); P(b, -1, c2); P(a, -1, c); };
  const srgb = c => c.map(v => Math.pow(clamp(v * 1.25, 0, 1), 1 / 2.2)); const MARK = {}; for (const k in ACCENT) MARK[k] = srgb(ACCENT[k]);
  V.MARK = MARK;

  function build(s, dt, al, next) {
    for (const k in batch) batch[k].length = 0; drape = []; air = []; flat = []; D = drape; const T = V.time, seen = new Set(), still = V.reduced;
    /* creatures */
    for (const o of s.cr) { let v = vis.get(o.id); if (!v) { v = { x: o.x, y: o.y, px: o.x, py: o.y, sx: o.x, sy: o.y, yaw: Math.atan2(o.dx, o.dy), ph: rr(0, 6), flash: 0, sq: 1, kind: o.kind, hid: o.hid }; vis.set(o.id, v); }
      if (v.stamp !== s.t) { v.px = v.sx; v.py = v.sy; v.sx = o.x; v.sy = o.y; v.stamp = s.t; if (Math.hypot(v.sx - v.px, v.sy - v.py) > 1.5) { v.px = v.sx; v.py = v.sy; } } const nx = lerp(v.px, v.sx, al), ny = lerp(v.py, v.sy, al), sp = Math.hypot(nx - v.x, ny - v.y) / Math.max(dt, .001); v.x = nx; v.y = ny; seen.add(o.id);
      const want = Math.atan2(o.dx, o.dy); let d = want - v.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); v.yaw += d * Math.min(1, dt * 9); const K = G.KINDS[o.kind]; v.ph += dt * (K.big ? 5.2 : K.fly ? 13 : 9) * (o.dig ? 1.6 : clamp(sp / K.v, .15, 1.3)); v.flash = Math.max(0, v.flash - dt * 9); v.sq += (1 - v.sq) * Math.min(1, dt * 11);
      const wear = .72 + .28 * clamp(o.hp / o.max, 0, 1), g = sampleH(v.x, v.y), cold = o.slow < .95 ? .5 : 0, lum = 1 + 1.3 * V.night, tint = cold ? [.8 * lum, 1.05 * lum, 1.5 * lum] : [lum, lum, lum]; let y = g, sq = v.sq, sc = (K.big ? 1 : o.kind === 'boulder' ? 1.2 : o.sh ? 1.34 : 1.56) * wear;
      if (K.big) { sc = 1.02; y -= .02; sq = 1; if (!V.lastStep || Math.floor(v.ph / Math.PI) !== v.step) { v.step = Math.floor(v.ph / Math.PI); V.lastStep = 1; if (V.onStep) V.onStep(); puff(v.x, v.y, 3, .8, PALE, .5); } }
      else if (K.fly) y = Math.max(g, .2) + 1.2 + Math.sin(v.ph * .7) * .12; else if (o.pull) y = g + Math.sin(clamp(o.pull.t, 0, 1) * Math.PI) * .8; else y += Math.abs(Math.sin(v.ph)) * (o.kind === 'boulder' ? .05 : .045);
      if (o.kind === 'slime') sq *= 1 + Math.sin(v.ph) * .17; if (o.dig) { sq *= 1 + Math.sin(v.ph * 1.4) * .08; }
      if (o.kind === 'mole') { v.hid = lerp(v.hid, o.hid, Math.min(1, dt * 8)); if (v.hid > .5) { put('hill', v.x, g - .03, v.y, v.ph * .02, .95, 1 + Math.sin(v.ph) * .1, 0, 0, WHITE); if (Math.random() < dt * 5) clods(v.x, v.y, 1, .7, CLAY); continue; } }
      put(o.kind, v.x, y, v.y, v.yaw, sc, sq, v.ph, v.flash * (K.big ? .1 : .6), tint, o.dig && !K.big ? Math.max(0, Math.sin(v.ph * 1.4)) * .35 : 0, 0, 0, v.yaw, K.big ? 9 : 0);
      if (o.sh) { const z = K.big ? 3.05 : o.kind === 'boulder' ? 1.8 : o.kind === 'seed' ? 1.42 : 1.3, up = K.big ? 1.02 : o.kind === 'boulder' ? .12 : o.kind === 'seed' ? .06 : 0; for (let i = 1; i <= Math.min(3, o.sh); i++) put('shell' + i, v.x, y + up, v.y, v.yaw, z, K.big ? 1.25 : sq, 0, v.flash * .5, tint.map(q => 1 + (q - 1) * .55), 0, 0, 0, v.yaw, 0); } }
    for (const k of vis.keys()) if (!seen.has(k)) vis.delete(k);
    /* bodies topple, sink, and leave a lump */
    for (const b of bodies) { b.t += dt; if (b.tower) { const f = Math.min(1.5, b.t * b.t * 5); put(b.tower, b.x, Math.max(sampleH(b.x, b.z), b.y - b.t * 1.2) - Math.max(0, b.t - .5) * .8, b.z, 0, 1, 1, 0, 0, WHITE, f, 0, 0, b.dir, -1); if (b.t > 1.5) b.end = 1; continue; }
      if (b.to) { const u = Math.min(1, b.t / .34); b.x = lerp(b.x0, b.to[0], u); b.z = lerp(b.z0, b.to[1], u); b.lift = still ? 0 : Math.sin(u * Math.PI) * .7; if (u >= 1) { b.to = null; b.t = .2; b.lift = 0; puff(b.x, b.z, b.n > 2 ? 7 : 3, .9, CLAY, b.n > 2 ? .8 : .5); clods(b.x, b.z, b.n > 2 ? 7 : 3, 1.2, CLAY); } else { put(b.kind, b.x, sampleH(b.x, b.z) + b.lift, b.z, b.yaw + b.t * 5, b.kind === 'boulder' ? 1.2 : 1.5, 1, 1.5, Math.max(0, .5 - b.t * 4), WHITE, b.t * 7, 0, 0, b.dir, 0); continue; } }
      const f = Math.min(1, b.t / .22), g = sampleH(b.x, b.z), sink = ss(.28, .75, b.t); let y = g + (b.kind === 'moth' ? 1.25 : 0) * Math.max(0, 1 - b.t * b.t * 7); if (!b.set && b.t > .26) { b.set = 1; if (!b.burn && b.n) settle(b.x, b.z, b.kind === 'boulder' ? .33 : .17, b.kind === 'boulder' ? .15 : .095); } const br = b.burn ? 1 - f * .85 : 1 - sink * .35, tn = b.burn ? [br, br, br] : [lerp(1, 3.2, sink), lerp(1, 1.5, sink), lerp(1, .6, sink)]; put(b.kind, b.x, y - sink * .3, b.z, b.yaw, (b.kind === 'boulder' ? 1.15 : 1.32) * (1 - sink * .25), 1 - sink * .35, 1.5, Math.max(0, .7 - b.t * 5), tn, f * f * 1.45, 0, 0, b.dir, 0); if (b.t > .8) b.end = 1; }
    for (let i = bodies.length; i--;) if (bodies[i].end) bodies.splice(i, 1);
    /* the giant going over */
    for (const f of falls) { if (!f.down) { f.t += V.simDt || 0; const u = clamp(f.t / f.dur, 0, 1), sway = u < .28 ? -Math.sin(u / .28 * Math.PI) * .12 : 0, a = u < .28 ? sway : Math.pow((u - .28) / .72, 2.3) * 1.53; put('giant', f.x, sampleH(f.x, f.z), f.z, f.yaw, 1.02, 1, 1.2, u < .1 ? .5 : 0, WHITE, a, 0, 0, f.yaw, 9); for (const c of f.cells) { const x = G.X(c), z = G.Y(c), k = .18 + u * .4; ddisc(x, z, .3 + u * .3, [.05, .03, .02, k * .5]); } } else { f.down += dt; put('giant', f.x, sampleH(f.x, f.z) - f.down * .75 + .16, f.z, f.yaw, 1.02, 1, 1.2, 0, WHITE, 1.53, 0, 0, f.yaw, 9); if (f.down > .7) f.end = 1; } }
    for (let i = falls.length; i--;) if (falls[i].end) falls.splice(i, 1);
    put('house', 5, .02, 16.02, 0, 1, 1, 0, 0, WHITE);
    /* towers */
    if (V.title < .5) for (const t of s.towers) { let h = head.get(t.id); if (!h) { h = { kick: 0, yaw: 0, up: s.wave ? 1 : 0 }; head.set(t.id, h); } h.kick = Math.max(0, h.kick - dt * (t.type === 'bow' ? 7 : 3)); h.up = Math.min(1, h.up + dt * 3); const x = G.X(t.c), z = G.Y(t.c), m = V.markAt.get(t.id) || [t.mx, t.my], tg = s.phase === 'wave' && t.tgt ? vis.get(t.tgt) : null, a = tg ? Math.atan2(tg.x - x, tg.y - z) : Math.atan2(m[0] - x, m[1] - z); let d = a - h.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); h.yaw += d * Math.min(1, dt * 10); let kick = h.kick; if (t.type === 'drum') kick = s.phase === 'wave' ? Math.pow(Math.max(0, Math.sin(T * 7.5)), 6) : 0; if (t.type === 'sling') kick = Math.pow(h.kick, .6);
      const g = sampleH(x, z), up = G.ups(t), sc = (1.12 + up * .05) * (h.up < 1 ? 1 + Math.sin(h.up * Math.PI) * .14 : 1); put(t.type, x, g - .05 - (1 - h.up) * .5, z, 0, sc, 1, 0, V.sel === t.id && !still ? .1 + .08 * Math.sin(T * 6) : 0, WHITE, 0, h.yaw, kick, 0, -1);
      if (t.type === 'kiln' && Math.random() < dt * 3) dust(x, g + .95, z, rr(-.05, .1), rr(.3, .6), rr(-.1, .05), rr(.15, .3), [.16, .14, .14], .3, 1.4); if (t.type === 'frost' && s.phase === 'wave' && Math.random() < dt * 6) { const q = rr(0, TAU), r = Math.sqrt(Math.random()) * G.radiusOf(t); dust(m[0] + Math.cos(q) * r, sampleH(m[0], m[1]) + .5, m[1] + Math.sin(q) * r, 0, -.25, .1, .09, [.85, .95, 1], .8, 1.3); } }
    /* things in the air */
    for (const h of s.shots) { const t0 = G.X(h.c), z0 = G.Y(h.c), y0 = sampleH(t0, z0) + .9, o = vis.get(h.to), x1 = o ? o.x : h.x, z1 = o ? o.y : h.y, fly = o && o.kind === 'moth', y1 = sampleH(x1, z1) + (fly ? 1.25 : .22), u = clamp((h.t + al * G.DT) / h.dur, 0, 1), L = Math.hypot(x1 - t0, z1 - z0), arc = (h.k === 'bow' ? .1 : h.k === 'hook' ? .12 : .42) * L, P = u => [lerp(t0, x1, u), lerp(y0, y1, u) + arc * 4 * u * (1 - u), lerp(z0, z1, u)], p = P(u), q = P(Math.max(0, u - .12)), yaw = Math.atan2(x1 - t0, z1 - z0);
      if (h.k === 'bow') { put('arrow', p[0], p[1], p[2], yaw, 1.15, 1, 0, 0, WHITE); aline(p, P(Math.max(0, u - .3)), .022, [.95, .9, .78, .5], [.95, .9, .78, 0]); } else if (h.k === 'sling') put('rock', p[0], p[1], p[2], T * 6, 1.15, 1, 0, 0, WHITE); else if (h.k === 'kiln') { put('ember', p[0], p[1], p[2], 0, 1.1, 1, 0, 0, WHITE); aline(p, P(Math.max(0, u - .25)), .07, [1, .45, .08, .7], [1, .2, .02, 0]); } else { put('claw', p[0], p[1], p[2], yaw, 1.2, 1, 0, 0, WHITE); aline([t0, y0, z0], p, .018, [.62, .56, .45, 1]); } }
    for (const o of s.cr) if (o.pull) { const t = s.towers.find(t => t.id === o.pull.by), v = vis.get(o.id); if (t && v) aline([G.X(t.c), sampleH(G.X(t.c), G.Y(t.c)) + .95, G.Y(t.c)], [v.x, sampleH(v.x, v.y) + .3 + Math.sin(clamp(o.pull.t, 0, 1) * Math.PI) * .8, v.y], .02, [.62, .56, .45, 1]); }
    lay(s, next, T, dt); chalkMarks(dt, s);
    /* dust */
    for (const p of parts) { p.t += dt; const dr = p.k ? 1 : Math.exp(-dt * 2.6); p.vx *= dr; p.vz *= dr; p.vy = p.k ? p.vy - dt * 9 : p.vy * dr; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.k) { const g = sampleH(p.x, p.z); if (p.y < g + .02) { p.y = g + .02; p.vx = p.vz = 0; p.vy = 0; } } } for (let i = parts.length; i--;) if (parts[i].t >= parts[i].l) { parts[i] = parts[parts.length - 1]; parts.pop(); }
  }
  /* what lies on the ground: the road's stones, where they will dig, marks, rings, open sites */
  function lay(s, next, T, dt) {
    const wave = s.phase === 'wave', R = G.roadOf(s).map(c => [G.X(c), G.Y(c)]), go = V.reduced ? 0 : (T * (wave ? .7 : .45)) % .5, chalkC = [1, .97, .88], n = V.night;
    const dashes = (P, col, w, len, gap, off, skip) => { let acc = -off; for (let i = 1; i < P.length; i++) { const [ax, az] = P[i - 1], [bx, bz] = P[i], l = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / l, uz = (bz - az) / l; while (acc < l) { const a = Math.max(0, acc), b = Math.min(l, acc + len); if (b > a && !(skip && skip(ax + ux * a, az + uz * a))) dline(ax + ux * a, az + uz * a, ax + ux * b, az + uz * b, w, col); acc += gap; } acc -= l; } };
    if (V.title < .5) { const all = [[5, -1.2]].concat(R, [[5, 15.2]]), need = (wave ? s.wave : s.wave + 1) < 2 ? 1e9 : G.platesOf('pebble', wave ? s.wave : s.wave + 1) * G.T.plate + .2, /* shells are first shown in wave 2 */ hard = [all[0]], soft = []; let run = 0; V.digAt = null;
      for (let i = 1; i < all.length; i++) { const a = all[i - 1], b = all[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (run >= need) soft.push(b); else if (run + l > need) { const u = (need - run) / l, m = [lerp(a[0], b[0], u), lerp(a[1], b[1], u)]; hard.push(m); soft.push(m, b); } else hard.push(b); run += l; }
      dashes(hard, [.13, .075, .04, wave ? .45 : .8], .034, .2, .5, -go + .5); V.softAt = soft.length > 1 ? soft[0] : null; if (soft.length > 1) { dashes(soft, [.05, .09, .3, .5], .085, .3, .5, -go + .53); dashes(soft, [.25, .5, 1, 1], .055, .26, .5, -go + .5); const m = soft[0]; dring(m[0], m[1], .3, .075, [.05, .09, .3, .5], 24); dring(m[0], m[1], .3, .045, [.25, .5, 1, 1], 24); }
      const kinds = new Set(wave ? s.cr.map(o => o.kind).concat(s.queue.map(q => q.kind)) : next.map(g => g[0]));
      if (kinds.has('mole')) { const M = [[5, -1.2]].concat(G.road(s, s.fu).map(c => [G.X(c), G.Y(c)]), [[5, 15.2]]); dashes(M, [.2, .09, .16, .9], .055, .11, .36, -go * .72 + .36); }
      if (kinds.has('moth')) { const a = [s.mothX, -1], b = [5, 14.6], L = 26; for (let i = 0; i < L; i++) { const u = (i + go * 2 % 1) / L, x = lerp(a[0], b[0], u), z = lerp(a[1], b[1], u), y = Math.max(.2, sampleH(x, z)) + 1.2, d = .16 / 15; aline([x, y, z], [lerp(a[0], b[0], u + d), y, lerp(a[1], b[1], u + d)], .03, [1, .92, .7, wave ? .3 : .75]); } }
      if (s.phase !== 'won' && s.phase !== 'lost') for (const c of G.roadOf(s)) if (s.heft[c] >= G.RIDGE && !s.rock[c]) { const x = G.X(c), z = G.Y(c), y = sampleH(x, z) + (s.tw[c] ? 1.35 : .2), p = V.reduced ? 0 : .04 * Math.sin(T * 5), _ = V.digAt = V.digAt && !s.tw[c] ? V.digAt : [x, z, y], tri = (a, b, c, col) => { for (const q of [a, b, c]) air.push(x + q[0], y, z + q[1], ...col); }, bar = (ax, az, bx, bz, w, col) => { const l = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / l * w, nz = (bx - ax) / l * w; tri([ax + nx, az + nz], [bx + nx, bz + nz], [bx - nx, bz - nz], col); tri([ax + nx, az + nz], [bx - nx, bz - nz], [ax - nx, az - nz], col); };
        for (let i = 0; i < 18; i++) { const a = TAU * i / 18, b = TAU * (i + 1) / 18, r = .44 + p; tri([0, 0], [Math.cos(a) * r, Math.sin(a) * r], [Math.cos(b) * r, Math.sin(b) * r], [.045, .03, .025, .92]); }
        for (const q of [1, -1]) { bar(-.24 * q, .27, .17 * q, -.19, .042, [.78, .5, .26, 1]); const hx = .17 * q, hz = -.19; bar(hx, hz, hx - .2 * q, hz - .07, .045, [1, .97, .88, 1]); bar(hx, hz, hx + .09 * q, hz + .2, .045, [1, .97, .88, 1]); } } }
    D = drape; if (V.sites) for (const c of V.sites) { const x = G.X(c), z = G.Y(c), hot = V.nudge !== undefined && T - V.nudge < 1.2, u = V.reduced ? .5 : T * (hot ? 2.4 : 1.1) % 1, p = V.reduced ? .8 : .5 + .5 * Math.cos(u * TAU); if (s.wave > 2 && !hot) { dring(x, z, .43, .022, [1, .95, .8, .6], 32); ddisc(x, z, .42, [1, .93, .7, .1 + .08 * p]); continue; } dring(x, z, .45, .06, [1, .95, .8, 1], 32); ddisc(x, z, .42, [1, .93, .7, .2 + (hot ? .5 : .34) * p]); dring(x, z, .5 + u * (hot ? .6 : .36), .045, [1, .95, .8, V.reduced ? .8 : .95 * (1 - u)], 32); }
    D = flat; const list = s.towers.slice().sort((a, b) => (a.id === V.sel) - (b.id === V.sel)); if (V.title < .5) for (const t of list) { const col = MARK[t.type], x = G.X(t.c), z = G.Y(t.c), sel = t.id === V.sel;
      if (t.type === 'drum') { if (sel) dring(x, z, G.radiusOf(t), .035, [...col, .9], 64, 4); continue; }
      const m = V.markAt.get(t.id) || [t.mx, t.my], r = G.radiusOf(t), idle = wave && (t.idle || 0) > 1.2, a = sel ? 1 : idle ? .3 : .58, ring = sel || s.wave < 2 || !wave && !!V.risks && V.risks.some(q => q.id === t.id); /* only the tower in hand shows its ring, but for the first wave and a warning before Send */ if (sel) { dring(x, z, G.reachOf(s, t), .025, [1, .97, .88, .65], 96, 4, V.reduced ? 0 : T * .06); dline(x, z, m[0], m[1], .02, [...col, .8]); ddisc(m[0], m[1], r, [...col, .13], true); } if (ring && t.type === 'frost') ddisc(m[0], m[1], r, [.8, .93, 1, .24], true);
      if (sel) dring(m[0], m[1], r + .07, .016, [.06, .04, .03, .5], 56); if (ring) dring(m[0], m[1], r, sel ? .055 : .028, [...col, a], 56); const top = sampleH(m[0], m[1]), pile = list.filter(q => q.type !== 'drum' && q.mx === t.mx && q.my === t.my), nth = pile.indexOf(t), slip = V.slip(s, t), late = wave && !sel && (t.idle || 0) > 2 && s.cr.some(o => !o.hid && Math.hypot(o.x - x, o.y - z) < G.reachOf(s, t)), deep = G.buried(s, t), left = !!V.offer && V.offer.some(o => o.lost && o.t === t), call = (deep && s.phase === 'ready' || left) && !V.sites && !V.dragging, beat = (late || deep && wave || call) && !V.reduced ? .5 + .5 * Math.sin(T * 7) : 0;
      if (nth === pile.length - 1) for (const [w, k] of [[.06, [.05, .03, .02, .6]], [.032, [...col, sel ? 1 : .85]]]) for (const [a, b, c, d] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) { const L = Math.hypot(c - a, d - b) * .38, ax = m[0] + a * .38, az = m[1] + b * .38, bx = m[0] + c * .38, bz = m[1] + d * .38, nx = -(bz - az) / L * w, nz = (bx - ax) / L * w, q = [[ax + nx, az + nz], [bx + nx, bz + nz], [bx - nx, bz - nz], [ax - nx, az - nz]]; for (const i of [0, 1, 2, 0, 2, 3]) air.push(q[i][0], top + .07, q[i][1], ...k); }
      /* between waves a buried flag, and at any time one the road has left, stands clear of the earth in its own colour and pulses: it can be picked up */
      if (call) { const u = V.reduced ? .5 : T * 1.1 % 1; ddisc(m[0], m[1], .5, [...col, .35 + .35 * beat]); dring(m[0], m[1], .5, .06, [1, .97, .88, 1], 32); dring(m[0], m[1], .55 + u * .5, .05, [1, .97, .88, V.reduced ? .8 : 1 - u], 32); }
      if (ring && (late || deep)) dring(m[0], m[1], r + .06, .03, [...col, .35 + .6 * beat], 56); put('flag', m[0] + slip, top - (deep && !call ? .42 : .02), m[1], .4, (sel ? 1.75 : 1.4) * (1 + .22 * beat), 1, 0, 0, ACCENT[t.type].map(v => deep && !call ? .16 + v * .3 : v * 1.25)); }
    /* where the Unbury button would put each buried flag: a pale flag on the road, tied to the one it stands for */
    if (V.offer && V.title < .5) for (const o of V.offer) { const t = o.t, col = MARK[t.type], x = o.x, z = o.y, y = sampleH(x, z), chalk = [1, .97, .88, .95], dark = [.05, .03, .02, .55]; D = flat; dashes([[t.mx, t.my], [x, z]], dark, .06, .16, .3, 0); dashes([[t.mx, t.my], [x, z]], chalk, .032, .16, .3, 0); ddisc(x, z, .44, [...col, .4]); dring(x, z, .44, .085, dark, 32); dring(x, z, .44, .045, chalk, 32, 4);
      aline([x, y, z], [x, y + 1.3, z], .035, chalk); for (const [k, c] of [[1.22, chalk], [1, [...col, .8]]]) for (const q of [[-.2, .19, 0], [.34, 0, 0], [-.2, -.19, 0]]) air.push(x + .2 + q[0] * k, y + 1.07 + q[1] * k, z + (k > 1 ? 0 : .02), ...c); }
    /* the tower that would be dug out */
    if (V.risks && V.title < .5 && !wave) for (const q of V.risks) { const t = q.lost && s.towers.find(t => t.id === q.lost); if (t) { const x = G.X(t.c), z = G.Y(t.c), p = V.reduced ? 0 : .05 * Math.sin(T * 5); D = drape; dring(x, z, .62 + p, .1, [.06, .03, .02, .8], 32); dring(x, z, .62 + p, .06, [1, .35, .2, 1], 32); D = flat; } }
    if (V.reach) { const q = V.reach, t = q.t, col = MARK[t.type], x = G.X(q.c), z = G.Y(q.c), dark = [.06, .04, .03, .5]; D = flat;
      if (t.type === 'drum') { ddisc(x, z, q.r, [...col, .16], true); dring(x, z, q.r + .06, .016, dark, 64); dring(x, z, q.r, .05, [...col, 1], 64); }
      else { ddisc(x, z, q.far, [1, .97, .88, .1]); dring(x, z, q.far, .06, dark, 96, 4); dring(x, z, q.far, .038, [1, .97, .88, 1], 96, 4); dline(x, z, t.mx, t.my, .03, [...col, .9]); ddisc(t.mx, t.my, q.r, [...col, .2], true); dring(t.mx, t.my, q.r + .07, .016, dark, 56); dring(t.mx, t.my, q.r, .055, [...col, 1], 56); put('flag', t.mx, sampleH(t.mx, t.my) - .02, t.my, .4, 1.75, 1, 0, 0, ACCENT[t.type].map(v => v * 1.25)); }
      D = drape; dring(x, z, .47, .06, [...col, 1], 32); }
    /* the pile under a flag: four marks, one lit for each body. At three the jolt's reach shows, because the next body sets it off */
    D = flat; { const arc = (x, z, r, w, a, b, c) => { for (let i = 0; i < 6; i++) { const p = a + (b - a) * i / 6, q = a + (b - a) * (i + 1) / 6; dq(x + Math.cos(p) * (r - w), z + Math.sin(p) * (r - w), x + Math.cos(q) * (r - w), z + Math.sin(q) * (r - w), x + Math.cos(q) * (r + w), z + Math.sin(q) * (r + w), x + Math.cos(p) * (r + w), z + Math.sin(p) * (r + w), c); } };
      const pile = (c, dim) => { const h = s.heft[c], x = G.X(c), z = G.Y(c); if (h >= G.RIDGE || s.rock[c] || c === G.GATE || c === G.DOOR) return; for (let i = 0; i < 4; i++) { const a = -Math.PI / 2 + i * TAU / 4 + .16, b = a + TAU / 4 - .32, on = h >= i + 1 - 1e-6; arc(x, z, .66, .085, a - .05, b + .05, [.05, .03, .02, .62 * dim]); arc(x, z, .66, .05, a, b, on ? [1, .8, .32, dim] : [1, .97, .88, .22 * dim]); }
        if (wave && dim === 1 && h >= 3 - 1e-6) dring(x, z, G.T.joltR, .045, [1, .8, .32, V.reduced ? .8 : .55 + .35 * Math.sin(T * 7)], 48, 4); };
      if (V.title < .5 && (wave || s.phase === 'ready')) { const at = new Set(); for (const t of s.towers) if (G.TOWERS[t.type].dmg && t.type !== 'kiln') at.add(G.cellOf(t.mx, t.my)); for (const c of at) pile(c, 1); if (V.dragging) for (let c = 0; c < G.N; c++) if (s.heft[c] >= 1 && !at.has(c)) pile(c, .7); }
      if (win) { win.at = win.at || T; const u = Math.min(1, (T - win.at) / 1.6), e = V.reduced ? .6 : 1 - Math.pow(1 - u, 3); dring(win.x, win.z, .6 + .9 * e, .075, [.06, .035, .025, .5 * (1 - u * u)], 48); dring(win.x, win.z, .6 + .9 * e, .045, [1, .97, .88, 1 - u * u], 48); if (u >= 1) win = null; }
      for (const j of jolts) { j.t += s.phase === 'wave' ? V.simDt || 0 : dt; /* the clock of the wave stops at its end, the last rings must not */ const u = Math.min(1, j.t / .4), e = 1 - (1 - u) * (1 - u); dring(j.x, j.z, .4 + (G.T.joltR - .4) * e, .1 * (1 - u) + .03, [1, .86, .5, 1 - u * u], 48); } for (let i = jolts.length; i--;) if (jolts[i].t >= .4) jolts.splice(i, 1); }
    if (wave && V.fell) { const c = V.fell.c, x = G.X(c), z = G.Y(c); dring(x, z, .62, .11, [.06, .04, .03, .55], 40); dring(x, z, .62, .06, [1, .97, .88, V.fell.set || V.reduced ? 1 : .7 + .3 * Math.sin(T * 5)], 40); if (V.fell.set) dring(x, z, G.T.fellR, .05, [1, .97, .88, .9], 56, 4); }
    D = flat; if (V.ghost) { const g = V.ghost, y = sampleH(g[0], g[1]); dring(g[0], g[1], .3 + g[2] * .5, .03, [1, .97, .88, 1 - g[2]], 40); }
  }

  function patch() {
    if (roadMove > 0) mark(-1, -1, W, H + 1.5);
    if (!dirty) return; compose(dirty); const [x0, z0, x1, z1] = dirty, w = x1 - x0 + 1, h = z1 - z0 + 1; gl.pixelStorei(gl.UNPACK_ROW_LENGTH, GW); gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, x0); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, z0); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex.h); gl.texSubImage2D(gl.TEXTURE_2D, 0, x0, z0, w, h, gl.RED, gl.FLOAT, hgt); gl.bindTexture(gl.TEXTURE_2D, tex.mat); gl.texSubImage2D(gl.TEXTURE_2D, 0, x0, z0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, mat); gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0); gl.pixelStorei(gl.UNPACK_SKIP_PIXELS, 0); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0); if (V.onlyRoad) { V.onlyRoad = 0; } else sunDirty = true; dirty = null;
  }
  const bind = (P, sky) => { gl.useProgram(P.p); const u = P.u, t = (n, i, x) => { if (u[n]) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x); gl.uniform1i(u[n], i); } }; t('uH', 0, tex.h); t('uMat', 1, tex.mat); t('uSh', 2, tex.sun); t('uLm', 3, tex.lamp); t('uNz', 4, tex.nz); t('uTi', 5, tex.ti); if (u.uVP) gl.uniformMatrix4fv(u.uVP, false, vp); if (sky) { u.uSunD && gl.uniform3fv(u.uSunD, sky.d); u.uSunC && gl.uniform3fv(u.uSunC, sky.sun); u.uSky && gl.uniform3fv(u.uSky, sky.sky); u.uGnd && gl.uniform3fv(u.uGnd, sky.gnd); u.uExp && gl.uniform1f(u.uExp, sky.exp); u.uNight && gl.uniform1f(u.uNight, sky.night); u.uHaze && gl.uniform3fv(u.uHaze, sky.haze); u.uFlick && gl.uniform1f(u.uFlick, V.flick); u.uEye && gl.uniform3fv(u.uEye, eye); u.uT && gl.uniform1f(u.uT, V.reduced ? 0 : V.time); u.uWin && gl.uniform1fv(u.uWin, V.win); } return u; };
  V.win = new Float32Array(10).fill(1); V.flick = 1;
  function lights(s) { /* lamps on the ground: the house by its windows, each tower by its lantern */
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo.lamp); gl.viewport(0, 0, GW, GH); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); const n = sky.night; if (n < .02) return; const u = bind(PR.lamp); gl.bindVertexArray(buf.vq); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.blendEquation(gl.MAX); const L = (x, y, z, r, c, k) => { gl.uniform4f(u.uL, x, y, z, r); gl.uniform3f(u.uC, c[0] * k * n, c[1] * k * n, c[2] * k * n); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
    const lit = s.lit / 10; if (lit > 0) { L(5, 1.6, 17.4, 5.2, [1, .46, .17], 1.7 * (.35 + .65 * lit)); L(5, 1.5, 14.7, 3.4, [1, .46, .17], 1.0 * (.3 + .7 * lit)); }
    const C = { kiln: [1, .4, .1], frost: [.45, .7, 1] }; for (const t of s.towers) { const x = G.X(t.c), z = G.Y(t.c); L(x, sampleH(x, z) + 1.1, z, 2.7 + (t.type === 'kiln' ? .7 : 0), C[t.type] || [1, .5, .2], t.type === 'kiln' ? 1.7 : 1.15); if (t.type !== 'drum') L(t.mx, sampleH(t.mx, t.my) + 1.4, t.my, G.radiusOf(t) + .5, [.8, .75, .62], .5); }
    gl.blendEquation(gl.FUNC_ADD); gl.disable(gl.BLEND);
  }
  function meshes(P, u, shadow) { for (const k in batch) { const a = batch[k]; if (!a.length || (shadow && (k === 'flag' || k === 'arrow' || k === 'claw' || k === 'ember'))) continue; if (!shadow) { gl.bindBuffer(gl.ARRAY_BUFFER, buf.inst[k]); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(a), gl.DYNAMIC_DRAW); } gl.bindVertexArray(buf.vao[k]); gl.drawArraysInstanced(gl.TRIANGLES, 0, MODELS[k].length / 10, a.length / 16); } for (const k in still) { if (shadow && (k === 'stone' || k === 'tuft')) continue; gl.bindVertexArray(buf.vao['still' + k]); gl.drawArraysInstanced(gl.TRIANGLES, 0, MODELS[k].length / 10, still[k].length / 16); } }

  V.frame = function (s, dt, al, next) {
    if (gl.isContextLost()) return; V.time += dt; const T = V.time; V.day += clamp(V.dayGoal - V.day, -dt * .5, dt * (s.phase === 'won' ? .14 : .07)); if (V.jump) { V.day = V.dayGoal; V.jump = 0; } setSky(V.day);
    for (let i = 0; i < 10; i++) V.win[i] += ((i < s.lit ? 1 : 0) - V.win[i]) * Math.min(1, dt * (s.phase === 'lost' ? 14 : 5)); V.flick = V.reduced ? 1 : .95 + .05 * Math.sin(T * 9.1) * Math.sin(T * 5.3 + 1);
    /* the ground heaves up on a spring */
    for (let c = 0; c < N; c++) { if (s.rock[c] === 2) continue; const g = visH(s.heft[c], s.dug[c]) * (V.title > .6 ? 0 : 1); if (Math.abs(g - cellH[c]) > .002 || Math.abs(cellV[c]) > .01) { if (V.reduced) { cellH[c] = g; cellV[c] = 0; } else { const st = Math.min(dt, .033); cellV[c] += ((g - cellH[c]) * 130 - cellV[c] * 13) * st; cellH[c] += cellV[c] * st; } const x = G.X(c), z = G.Y(c); mark(x - 1.25, z - 1.25, x + 1.25, z + 1.25); if (Math.abs(g - cellH[c]) < .002 && Math.abs(cellV[c]) < .02) lampDirty = true; } }
    if (V.roadVer !== s.ver) { V.roadVer = s.ver; V.roadTo(s, false); lampDirty = true; }
    if (roadMove > 0) { roadMove -= dt; const k = roadMove <= 0 ? 1 : 1 - Math.exp(-dt * 5); each(-1, -1, W, H + 1.5, i => { road[i] += (roadT[i] - road[i]) * k; }); }
    { const u = clamp(1 - V.title * 1.6, 0, 1); if (Math.abs(u - V.up) > .02 || (u === 1 && V.up !== 1)) { V.up = u; mark(-1, -1, W, H); } }
    build(s, dt, al, next || []); patch(); if (V.noDraw) return; gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    if (sunDirty) { sunDirty = false; gl.bindFramebuffer(gl.FRAMEBUFFER, fbo.sun); gl.viewport(0, 0, GW, GH); const u = bind({ p: PR.sun.p, u: { uH: PR.sun.u.uH, uSunD: PR.sun.u.uSunD } }, sky); gl.bindVertexArray(buf.vq); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    if (lampDirty || (sky.night > .02 && V.sel && s.phase === 'wave')) { lampDirty = false; lights(s); }
    let ox = 0, oy = 0; if (V.shake > 0) { V.shake = Math.max(0, V.shake - dt * 1.9); const k = V.shake * V.shake * 9; ox = Math.sin(T * 71) * k; oy = Math.cos(T * 83) * k; } camera(ox, oy);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(...sky.haze, 1); gl.clearStencil(0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
    let u = bind(PR.terr, sky); gl.uniform1f(u.uTitle, V.title); gl.uniform4f(u.uTR, 0., -.6, 10., 11.8); gl.bindVertexArray(buf.vt); gl.drawElements(gl.TRIANGLES, buf.nt, gl.UNSIGNED_INT, 0);
    if (flat.length) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST); u = bind(PR.drape); gl.uniform1f(u.uFlat, 1); gl.bindBuffer(gl.ARRAY_BUFFER, buf.drape); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(flat), gl.DYNAMIC_DRAW); gl.bindVertexArray(buf.vd); gl.drawArrays(gl.TRIANGLES, 0, flat.length / 6); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); }
    u = bind(PR.mesh, sky); gl.uniform1f(u.uShadow, 0); meshes(PR.mesh, u, false);
    /* their shadows, laid on the ground once each */
    gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.EQUAL, 0, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR); gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFunc(gl.ZERO, gl.SRC_COLOR); u = bind(PR.shad, sky); gl.uniform1f(u.uShadow, 1); const sl = Math.max(...sky.sun), am = sky.sky[1]; gl.uniform1f(u.uDark, clamp(1 - .62 * sl / (sl + am * 2.2), .42, .95)); meshes(PR.shad, u, true); gl.disable(gl.STENCIL_TEST);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    if (drape.length) { u = bind(PR.drape); gl.uniform1f(u.uFlat, 0); gl.bindBuffer(gl.ARRAY_BUFFER, buf.drape); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(drape), gl.DYNAMIC_DRAW); gl.bindVertexArray(buf.vd); gl.drawArrays(gl.TRIANGLES, 0, drape.length / 6); }
    if (air.length) { bind(PR.air); gl.bindBuffer(gl.ARRAY_BUFFER, buf.air); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(air), gl.DYNAMIC_DRAW); gl.bindVertexArray(buf.va); gl.drawArrays(gl.TRIANGLES, 0, air.length / 7); }
    if (parts.length) { const d = [], ex = .35 + .65 * (1 - sky.night); for (const p of parts) { const k = p.t / p.l, hot = p.c[0] > .95 && p.c[2] < .2; const q = hot ? 1 : ex; d.push(p.x, p.y, p.z, p.k ? -p.s : p.s * (1 + k * 1.6), p.c[0] * q, p.c[1] * q, p.c[2] * q, p.k ? Math.min(1, (1 - k) * 4) : p.a * (1 - k)); } u = bind(PR.dust); gl.uniform1f(u.uPx, pxPerCell * V.dpr); gl.bindBuffer(gl.ARRAY_BUFFER, buf.dust); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.DYNAMIC_DRAW); gl.bindVertexArray(buf.vp); gl.drawArrays(gl.POINTS, 0, parts.length); }
    gl.disable(gl.BLEND); gl.depthMask(true); gl.bindVertexArray(null);
  };
  /* small portraits for the cards, taken from the same models */
  V.portrait = function (name, px, turn, size) {
    const save = [vp, eye, sky, V.day]; const c = document.createElement('canvas'); c.width = c.height = px; const f = gl.createFramebuffer(), t = TEX(gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, px * 2, px * 2, null, gl.LINEAR, gl.CLAMP_TO_EDGE), d = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, px * 2, px * 2); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d);
    const M = MODELS[name]; let hi = 0, r = 0; for (let i = 0; i < M.length; i += 10) { hi = Math.max(hi, M[i + 1]); r = Math.max(r, Math.hypot(M[i], M[i + 2])); } const cy = hi * .5, R = Math.max(hi * .56, r * .92) * (size || 1), X0 = 100; eye = [X0 + 6, cy + 5, 100 + 9]; const view = look(eye, [X0, cy, 100], [0, 1, 0]); vp = mul(new Float32Array([1 / R, 0, 0, 0, 0, 1 / R, 0, 0, 0, 0, -.05, 0, 0, 0, 0, 1]), view);
    sky = { d: [-.45, .62, .64], sun: [2.3, 2.1, 1.8], sky: [.5, .56, .62], gnd: [.24, .2, .15], exp: 1, night: .15, haze: [0, 0, 0], d2: [0, 0, 0] }; gl.viewport(0, 0, px * 2, px * 2); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); const u = bind(PR.mesh, sky); gl.uniform1f(u.uShadow, 0); gl.bindBuffer(gl.ARRAY_BUFFER, buf.inst[name]); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([X0, 0, 100, turn === undefined ? .5 : turn, 1, 1, .9, 0, 1, 1, 1, 0, .25, .12, 0, name === 'giant' ? 9 : 0]), gl.DYNAMIC_DRAW); gl.bindVertexArray(buf.vao[name]); gl.drawArraysInstanced(gl.TRIANGLES, 0, M.length / 10, 1);
    const b = new Uint8Array(px * px * 16); gl.readPixels(0, 0, px * 2, px * 2, gl.RGBA, gl.UNSIGNED_BYTE, b); const x = c.getContext('2d'), im = x.createImageData(px, px); for (let j = 0; j < px; j++) for (let i = 0; i < px; i++) { let R = 0, Gg = 0, B = 0, A = 0; for (const [a, e] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const k = ((px * 2 - 1 - (j * 2 + e)) * px * 2 + i * 2 + a) * 4, al = b[k + 3]; R += b[k] * al; Gg += b[k + 1] * al; B += b[k + 2] * al; A += al; } const k = (j * px + i) * 4; if (A) { im.data[k] = R / A; im.data[k + 1] = Gg / A; im.data[k + 2] = B / A; im.data[k + 3] = A / 4; } } x.putImageData(im, 0, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f); gl.deleteTexture(t); gl.deleteRenderbuffer(d); gl.bindVertexArray(null); [vp, eye, sky, V.day] = save; return c.toDataURL();
  };
  V.dayGoal = 0; V.parts = parts; V.bodies = bodies; V.sampleH = sampleH; V.touchLamps = () => { lampDirty = true; };
  setup(); canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); V.lost = true; }); canvas.addEventListener('webglcontextrestored', () => { setup(); if (V.state) stones(V.state()); V.lost = false; });
  return V;
}
window.VIEW = View;
})();
