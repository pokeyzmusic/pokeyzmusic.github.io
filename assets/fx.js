/* Background shader adapted from « Wrap » by ittybitty (MIT licence). */
(()=>{const M={"wrap":function(module,exports,require){var D=Object.defineProperty;var O=Object.getOwnPropertyDescriptor;var W=Object.getOwnPropertyNames;var q=Object.prototype.hasOwnProperty;var H=(t,e)=>{for(var n in e)D(t,n,{get:e[n],enumerable:!0})},K=(t,e,n,f)=>{if(e&&typeof e=="object"||typeof e=="function")for(let c of W(e))!q.call(t,c)&&c!==n&&D(t,c,{get:()=>e[c],enumerable:!(f=O(e,c))||f.enumerable});return t};var V=t=>K(D({},"__esModule",{value:!0}),t);var ee={};H(ee,{defaults:()=>P,fragment:()=>L,spec:()=>B,wrap:()=>Z});module.exports=V(ee);var w=require("./runtime.js");const P={look:"arcs",palette:"violet",colors:[[0,"#1c1c1c"],[.3,"#4d44c4"],[.5,"#6aa0b0"],[.7,"#557a1c"],[1,"#c2efe4"]],speed:1,heat:1,scale:1,turn:0,warp:0,grain:1,mirror:!0},I=64,U={violet:"1c1c1c1e1d1f1f1e23211e28221f2d2420332621382823402b24482e275231295c342b67372d713a2f7b3d328641359244399f493dac4d41ba5148c75552ce595dd15c67d55f70d66177cd627fc46687c9698dd96d99e170a6d76fa6c16b9ead699a9b6698886495756190625e8a515a8542588035557b2655781c597b1f5d8128618632668b3a6a90436e964c739b5678a1607ca66c81ac7686b2818ab78b8fbd9694c3a298c9ac9dceb6a1d2c0a4d7c8a8dbd1abdfd9afe3e0c5ebebfffeff",lime:"1c1c1c1e1f1e20221e22271f232b1f25301f2735202a3b212d4322314b22355324395a253d6026406626416c26417026407426417926447d28487e294c792a51742a58722b63702d706f2f7e6c328c69349b6539aa6140b85d42cb5841dc5447d85655ca5b64bf5e74b86287b0659ba66ab09d6fc29574d38e78e2897dee8885f68b8efa8f97fb92a1fc96acfd9bb5fea0bffea4c8fea9d1feafdcfeb1e6fdaae7fa9ee0f693dcf289daee80d9ea76d7e66bd4e15fd0dc51cad741c4d030bcc9",prism:"1c1c1c1d1d1d1f1f1f221f1f251f1f291f202d2021312523342a263b2928452828502a2b5a2d2d6432307038337e3d368d41389d4539ae4a39bc5339c05f38ba6a38ad73389e7b3a8f7a3e8173447376496684505a93544ba5553bb4582dba6425b77424ae832ba4922f9ca42996b42591c0298ccd2c86d92d81e4317fed3682f13a87f23e8bf3428ef34492f44794f44a97f54d9bf653a1f65ca8f565b0f570b7f879c1fa84c8fc8fc7fd98c7fe9ccffe9bd9fe9be1fe9ee9fea2f2fea7f9ff"},N={pokeyz:{form:1,angle:-24,intensity:1.05,density:8.2,focus:.62,bend:2.4,depth:1,spread:.2,taper:1.3,shape:1.5,offset:.08,glow:[.16,.32,.34],reach:0,warp:.42,softness:.1,mirror:[.78,.12,6,.22],streak:[.26,.24,.16,.06]},arcs:{form:0,angle:0,intensity:.946,density:9.26,focus:.57,bend:2.88,depth:1,spread:.181,taper:1.46,shape:1.27,offset:0,glow:[.62,.122,.46],reach:0,warp:0,softness:0,mirror:[.95,.01,0,.17],streak:[.35,.2,.12,.07]},ribbons:{form:1,angle:28,intensity:1.1,density:9.26,focus:.57,bend:2.88,depth:1,spread:.181,taper:1.46,shape:1.27,offset:0,glow:[.12,.3,.3],reach:0,warp:.3,softness:0,mirror:[.8,.1,0,.17],streak:[.22,.22,.14,.055]},rainbow:{form:0,angle:192,intensity:.97,density:11.05,focus:1.137,bend:-.74,depth:.7,spread:.136,taper:.33,shape:3,offset:.22,glow:[0,.122,.46],reach:0,warp:0,softness:0,mirror:[.91,.204,20.3,0],streak:[.35,.2,.12,.07]}},J=330,Y=`#version 300 es
void main() {
  vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4.0 - 1.0;
  gl_Position = vec4(p, 0.0, 1.0);
}`,$=`#version 300 es
precision highp float;
uniform vec2 uResolution;  // the canvas, in pixels
uniform float uFieldStep;  // canvas pixels between texels
uniform float uTime;
uniform float uIntensity;
uniform float uDensity;
uniform float uFocus;
uniform float uBend;
uniform float uDepth;
uniform float uSpread;
uniform float uTaper;
uniform float uShape;
uniform float uOffset;
uniform vec3 uGlow;     // strength, spread, taper
uniform vec2 uDir;      // unit vector from the centre towards the source
uniform float uReach;
uniform float uWarp;
uniform float uSoftness;
uniform vec4 uMirror;   // on, strength, extra reach, phase in rings
uniform vec2 uDir2;     // the second source's direction
uniform float uForm;    // 0 rings, 1 streaks
uniform vec4 uStreak;   // length, lane, scatter, thickness
uniform float uScale;   // larger draws everything bigger

float hash12(vec2 p) {
  vec3 q = fract(p.xyx * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

float hash11(float p) {
  p = fract(p * 0.1031);
  p *= p + 33.33;
  p *= p + p;
  return fract(p);
}

float noise(vec2 x) {
  vec2 i = floor(x);
  vec2 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), f.x),
             mix(hash12(i + vec2(0.0, 1.0)), hash12(i + 1.0), f.x), f.y);
}

// Heat from one source on the edge that dir points at. p is in canvas
// heights with y down; edge is the distance from the centre to that edge.
float heat(vec2 p, vec2 mid, vec2 dir, float reach, float t) {
  float aspect = 2.0 * mid.x;
  float edge = min(0.5 / max(abs(dir.y), 1e-3), 0.5 * aspect / max(abs(dir.x), 1e-3));
  vec2 v = p - mid;
  // Source frame: u across the edge, e the distance in from it.
  float u = dot(v, vec2(-dir.y, dir.x));
  float e = edge + reach - dot(v, dir);
  // Scale works in the source frame, so the rings stay anchored to their edge.
  u /= uScale;
  e /= uScale;
  // Slow, large bends, so rings fold without breaking up. Skipped when off.
  if (uWarp > 0.0) {
    vec2 w = vec2(noise(vec2(u, e) * 2.3 + vec2(t * 0.35, 1.7)), noise(vec2(u, e) * 2.3 + vec2(4.1, -t * 0.3))) - 0.5;
    u += uWarp * w.x;
    e += uWarp * w.y;
  }
  if (uForm > 0.5) {
    // Streaks: one soft, stretched blob per cell along the edge, each with its
    // own length, line, thickness and heat, all sliding slowly along it.
    float cell = uStreak.x;
    float x = u / cell + t * 0.09;
    float id = floor(x);
    float h = 0.0;
    // Four cells each way: a streak further than that adds under 1e-3, so no seam shows.
    for (int i = -4; i <= 4; i++) {
      float c = id + float(i);
      float dx = (x - c - hash11(c * 1.37 + 0.5)) * cell;
      // Long and thin, so streaks read as smears rather than round blobs.
      float len = cell * mix(0.6, 1.4, hash11(c * 2.11 + 3.1));
      // Each streak sways across the edge on its own slow cycle.
      float lane = uStreak.y + uStreak.z * (hash11(c * 3.07 + 7.3) - 0.5) * 2.0 + 0.025 * sin(t * 0.9 + 6.2831853 * hash11(c * 9.1 + 2.3));
      float th = uStreak.w * mix(0.6, 1.3, hash11(c * 5.03 + 1.9));
      float de = e - lane - 0.15 * dx * (hash11(c * 7.7 + 4.4) - 0.5);
      h += mix(0.55, 1.05, hash11(c * 4.21 + 9.7)) * exp(-dx * dx / (len * len) - de * de / (th * th));
    }
    float ein0 = max(e, 0.0);
    float haze = uGlow.x * exp(-(ein0 * ein0 + u * u * uGlow.z * uGlow.z) / (uGlow.y * uGlow.y));
    return haze + (1.0 - haze) * (1.0 - exp(-2.4 * h));
  }
  // Out of reach of both the rings and the haze (each under 1e-4): no heat,
  // so the log, cosine and powers below are skipped across most of the canvas.
  float ein = max(e, 0.0);
  float eo = ein - uOffset;
  float reachEnv = (eo * eo + u * u * uTaper * uTaper) / (uSpread * uSpread);
  float reachGlow = (ein * ein + u * u * uGlow.z * uGlow.z) / (uGlow.y * uGlow.y);
  if (reachEnv > 5.0 && pow(reachEnv, uShape) > 9.3 && (uGlow.x == 0.0 || reachGlow > 9.3)) return 0.0;
  // Rings sit at even steps of log distance from a point past the edge, so
  // they crowd together towards it and all drift there at one pace. k is the
  // local ring frequency: where rings crowd closer than the blur, they melt.
  float d = max(uFocus + e - uBend * u * u, 1e-3);
  float k = uDensity / d;
  float ring = 0.5 + 0.5 * cos(6.2831853 * (uDensity * log(d) + t * 0.18)) * exp(-19.739 * uSoftness * uSoftness * k * k);
  ring = 1.0 - uDepth * (1.0 - ring);
  float env = exp(-pow(reachEnv, uShape));
  float glow = uGlow.x * exp(-reachGlow);
  return glow + (1.0 - glow) * env * ring;
}

out vec4 fragColor;

void main() {
  vec2 fc = (gl_FragCoord.xy - 0.5) * uFieldStep;
  float aspect = uResolution.x / uResolution.y;
  vec2 p = vec2(fc.x / uResolution.y, 1.0 - fc.y / uResolution.y);
  vec2 mid = vec2(0.5 * aspect, 0.5);
  float f = heat(p, mid, uDir, uReach, uTime);
  // The second source runs out of step, so the two never pulse together.
  if (uMirror.x > 0.5) f = max(f, uMirror.y * heat(p, mid, uDir2, uReach + uMirror.z, uTime + uMirror.w / 0.18));
  fragColor = vec4(f * uIntensity, 0.0, 0.0, 1.0);
}`,L=`#version 300 es
precision highp float;

uniform vec2 uResolution;
uniform float uPixelRatio;
uniform float uGrain;
uniform sampler2D uField;   // heat, from the low-resolution pass
uniform vec2 uFieldSize;    // its size in texels
uniform float uFieldStep;   // canvas pixels between its texels
uniform sampler2D uNoise;   // 256 x 256: grain in red; the palette along the first row in green, blue, alpha
uniform vec2 uJump;         // this frame's offset into the grain, in texels
uniform float uCustom;      // 1 to read heat through the custom stops instead
uniform vec4 uStop0, uStop1, uStop2, uStop3, uStop4, uStop5; // OKLab colour, position
uniform float uStopCount;
uniform vec4 uB[12];   // pointer blobs: x, y (canvas px), age (s), strength
uniform vec2 uV[12];   // their drag: pointer velocity, canvas px per second
uniform float uRipPx;  // canvas pixels per CSS pixel
out vec4 fragColor;

// The custom palette: piecewise-linear through up to six OKLab stops, unrolled.
vec3 stops(float x) {
  vec3 c = uStop0.rgb;
  c = mix(c, uStop1.rgb, clamp((x - uStop0.a) / max(uStop1.a - uStop0.a, 1e-4), 0.0, 1.0));
  c = mix(c, uStop2.rgb, clamp((x - uStop1.a) / max(uStop2.a - uStop1.a, 1e-4), 0.0, 1.0));
  c = mix(c, uStop3.rgb, clamp((x - uStop2.a) / max(uStop3.a - uStop2.a, 1e-4), 0.0, 1.0));
  c = mix(c, uStop4.rgb, clamp((x - uStop3.a) / max(uStop4.a - uStop3.a, 1e-4), 0.0, 1.0));
  c = mix(c, uStop5.rgb, clamp((x - uStop4.a) / max(uStop5.a - uStop4.a, 1e-4), 0.0, 1.0));
  return c;
}



vec3 oklabToSrgb(vec3 lab) {
  vec3 lms = mat3(1.0, 1.0, 1.0, 0.3963377774, -0.1055613458, -0.0894841775, 0.2158037573, -0.0638541728, -1.2914855480) * lab;
  vec3 c = max(mat3(4.0767416621, -1.2684380046, -0.0041960863, -3.3077115913, 2.6097574011, -0.7034186147, 0.2309699292, -0.3413193965, 1.7076147010) * (lms * lms * lms), 0.0);
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}

void main() {
  // Thick oil: the pointer drags the colours along with it; the smear spreads slowly and settles.
  vec2 push = vec2(0.0); float lift = 0.0;
  for (int k = 0; k < 12; k++) {
    vec4 b = uB[k];
    if (b.w <= 0.0) continue;
    bool tap = b.w > 1.5;  // a click: a slow bulge pushing the colours outwards
    float rad = ((tap ? 150.0 : 130.0) + b.z * 70.0) * uRipPx;
    vec2 d = gl_FragCoord.xy - b.xy;
    float fall = exp(-dot(d, d) / (rad * rad));
    float life = min(b.w, 1.0) * (1.0 - exp(-b.z * 5.0)) * exp(-b.z * 1.3);
    push -= (tap ? d * 2.2 : uV[k]) * fall * life;
    lift += fall * life * (tap ? 2.0 : 0.5 + min(length(uV[k]) / (700.0 * uRipPx), 1.0) * 0.9);
  }
  vec2 q = gl_FragCoord.xy + push * 0.6;
  float f = texture(uField, (q / uFieldStep + 0.5) / uFieldSize).r;
  f += lift * 0.16;
  vec3 colour = uCustom > 0.5
    ? oklabToSrgb(stops(clamp(f, 0.0, 1.0)))
    : texture(uNoise, vec2((clamp(f, 0.0, 1.0) * ${I-1}.0 + 0.5) / 256.0, 0.5 / 256.0)).gba;
  // Film grain: grey, two thirds of a CSS pixel across, new every frame. The
  // texture's bilinear filter does the smoothing between grains.
  colour *= 0.78;  // a little darker, so the text on top reads easily
  float g = texture(uNoise, (gl_FragCoord.xy / max(1.0, 0.67 * uPixelRatio) + uJump) / 256.0).r - 0.5;
  // It sits like a soft-light layer: faint in the shadows, strongest in mid-tones.
  float l = dot(colour, vec3(0.2126, 0.7152, 0.0722));
  colour += g * uGrain * (6.4 + 78.0 * l * (1.0 - l)) / 255.0;
  fragColor = vec4(colour, 1.0);
}
`;function X(t){return t.palette==="custom"?"violet":t.palette}function j(t){const e=N[t.look]??N.arcs,n=(e.angle+t.turn)*Math.PI/180,f=(e.angle+t.turn+180+e.mirror[2])*Math.PI/180;return{uIntensity:e.intensity*t.heat,uDensity:e.density,uFocus:e.focus,uBend:e.bend,uDepth:e.depth,uSpread:e.spread,uTaper:e.taper,uShape:e.shape,uOffset:e.offset,uGlow:e.glow,uDir:[Math.sin(n),Math.cos(n)],uReach:e.reach,uWarp:e.warp+t.warp,uSoftness:e.softness,uMirror:[t.mirror?1:0,e.mirror[0],e.mirror[1],e.mirror[3]],uDir2:[Math.sin(f),Math.cos(f)],uForm:e.form,uStreak:e.streak,uScale:t.scale}}function Q(t){const{gl:e,canvas:n}=t,f={field:t.textureUnit(0),noise:t.textureUnit(1)},c=!!e.getExtension("EXT_color_buffer_float")||!!e.getExtension("EXT_color_buffer_half_float");let s=null,l=null,u=null,h=null,g={},R={},b=!0,v=0,F=0,x="";const _=[0,0],y=[0,0],A=[0,0],E=new Uint8Array(256*256*4);let d=2654435769;for(let a=0;a<256*256;a++)d^=d<<13,d^=d>>>17,d^=d<<5,E[a*4]=d&255;const G=(a,i,o)=>{const r=e.createTexture();return e.activeTexture(e.TEXTURE0+a),e.bindTexture(e.TEXTURE_2D,r),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,i),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,i),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,o),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,o),r},M=a=>{const i=a.palette==="custom"?U.violet:U[a.palette]??U.violet;for(let o=0;o<I;o++)for(let r=0;r<3;r++)E[o*4+1+r]=parseInt(i.slice(o*6+r*2,o*6+r*2+2),16);e.activeTexture(e.TEXTURE0+f.noise),e.bindTexture(e.TEXTURE_2D,h),e.pixelStorei(e.UNPACK_ALIGNMENT,4),e.texSubImage2D(e.TEXTURE_2D,0,0,0,256,1,e.RGBA,e.UNSIGNED_BYTE,E,0),x=X(a)},k=()=>{h=G(f.noise,e.LINEAR,e.REPEAT),e.pixelStorei(e.UNPACK_ALIGNMENT,4),e.texImage2D(e.TEXTURE_2D,0,e.RGBA8,256,256,0,e.RGBA,e.UNSIGNED_BYTE,E),x="",t.sampler("uNoise",f.noise),t.sampler("uField",f.field);const a=e.createShader(e.VERTEX_SHADER),i=e.createShader(e.FRAGMENT_SHADER);if(s=e.createProgram(),!a||!i||!s)return void(s=null);if(e.shaderSource(a,Y),e.compileShader(a),e.shaderSource(i,$),e.compileShader(i),e.attachShader(s,a),e.attachShader(s,i),e.linkProgram(s),e.deleteShader(a),e.deleteShader(i),!e.getProgramParameter(s,e.LINK_STATUS)&&!e.isContextLost())throw new Error(`ittybitty: heat pass failed to link
${e.getProgramInfoLog(s)}`);g={},v=F=0,b=!0},T=(a,i,o)=>{const r=i in g?g[i]:g[i]=e.getUniformLocation(a,i);r&&(typeof o=="number"?e.uniform1f(r,o):o.length===2?e.uniform2f(r,o[0],o[1]):o.length===3?e.uniform3f(r,o[0],o[1],o[2]):e.uniform4f(r,o[0],o[1],o[2],o[3]))};return k(),{update(a){R=j(a),b=!0,X(a)!==x&&h&&M(a)},frame(a,i){const o=Math.floor(i*60);if(_[0]=Math.imul(o,2654435761)>>>24,_[1]=Math.imul(o^1540483477,2246822507)>>>24,t.uniform("uJump",_),!s)return;const r=Math.max(1,n.height/J),p=Math.ceil(n.width/r)+1,m=Math.ceil(n.height/r)+1;if(p!==v||m!==F){v=p,F=m,l&&e.deleteTexture(l),u&&e.deleteFramebuffer(u),l=G(f.field,e.LINEAR,e.CLAMP_TO_EDGE),c?e.texImage2D(e.TEXTURE_2D,0,e.R16F,p,m,0,e.RED,e.HALF_FLOAT,null):e.texImage2D(e.TEXTURE_2D,0,e.RGBA8,p,m,0,e.RGBA,e.UNSIGNED_BYTE,null),u=e.createFramebuffer(),e.bindFramebuffer(e.FRAMEBUFFER,u),e.framebufferTexture2D(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,l,0);const S=e.checkFramebufferStatus(e.FRAMEBUFFER)===e.FRAMEBUFFER_COMPLETE;if(e.bindFramebuffer(e.FRAMEBUFFER,null),!S)return}const C=e.getParameter(e.CURRENT_PROGRAM),z=e.getParameter(e.FRAMEBUFFER_BINDING);if(e.useProgram(s),b){for(const S in R)T(s,S,R[S]);b=!1}y[0]=n.width,y[1]=n.height,A[0]=p,A[1]=m,T(s,"uResolution",y),T(s,"uFieldStep",r),T(s,"uTime",i),e.bindFramebuffer(e.FRAMEBUFFER,u),e.viewport(0,0,p,m),e.drawArrays(e.TRIANGLES,0,3),e.bindFramebuffer(e.FRAMEBUFFER,z),e.viewport(0,0,n.width,n.height),e.useProgram(C),e.activeTexture(e.TEXTURE0+f.field),e.bindTexture(e.TEXTURE_2D,l),e.activeTexture(e.TEXTURE0+f.noise),e.bindTexture(e.TEXTURE_2D,h),t.uniform("uFieldSize",A),t.uniform("uFieldStep",r);const Q=window.__fxRip;if(Q){const T0=performance.now()/1e3;t.uniform("uRipPx",n.width/Math.max(1,n.clientWidth));for(let k=0;k<12;k++){const q=Q[k],a=q?T0-q[2]:9;t.uniform("uB["+k+"]",[q?q[0]:0,q?q[1]:0,a,a<3.2&&q?q[3]:0]);t.uniform("uV["+k+"]",[q?q[4]:0,q?q[5]:0])}}},restore(){s=l=u=h=null,k(),x="",b=!0;const a=t.options?.();a&&M(a)},destroy(){s&&e.deleteProgram(s);for(const a of[l,h])a&&e.deleteTexture(a);u&&e.deleteFramebuffer(u)}}}const B={defaults:P,fragment:L,time:2.71,dpr:2,speed:t=>t.speed,attach:Q,update(t){return{uGrain:t.grain,uCustom:t.palette==="custom",...(0,w.gradient)(t.colors)}}};function Z(t,e={}){return(0,w.mount)(t,B,{...P,...e})}

},"runtime":function(module,exports,require){var X=Object.defineProperty;var pe=Object.getOwnPropertyDescriptor;var ge=Object.getOwnPropertyNames;var xe=Object.prototype.hasOwnProperty;var Me=(t,o)=>{for(var a in o)X(t,a,{get:o[a],enumerable:!0})},ye=(t,o,a,s)=>{if(o&&typeof o=="object"||typeof o=="function")for(let f of ge(o))!xe.call(t,f)&&f!==a&&X(t,f,{get:()=>o[f],enumerable:!(s=pe(o,f))||s.enumerable});return t};var be=t=>ye(X({},"__esModule",{value:!0}),t);var Ae={};Me(Ae,{MAX_STOPS:()=>G,gradient:()=>Le,linear:()=>de,mount:()=>Se,oklab:()=>me,uniformData:()=>Ee,uniformType:()=>ue});module.exports=be(Ae);const we=`#version 300 es
void main() {
  vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4.0 - 1.0;
  gl_Position = vec4(p, 0.0, 1.0);
}`;function Se(t,o,a){let s={...a};const f=o.alpha??!1,i=t.getContext("webgl2",{alpha:f,premultipliedAlpha:!0,antialias:!1,depth:!1,stencil:!1,preserveDrawingBuffer:!1,powerPreference:"low-power"});let c=null,W=i?.getExtension("KHR_parallel_shader_compile")??null,x=!1,b=[];const H=new Map,U=new Map,P=new Map;let w=o.time??0,T=1,k=0,_=0,M=-1/0,d=0,S=0,B=0,O=!0,m=1,E=0,q=1/0,C=0,N=0,V=t.clientWidth,Q=t.clientHeight;const $=matchMedia("(prefers-reduced-motion: reduce)");let R=!(s.reducedMotion??$.matches),I=!1,v=!0,L=!1,p=!1;const y=(e,n)=>{if(!i)return;if(!x){H.set(e,n);return}let r=P.get(e);if(r===void 0&&P.set(e,r=i.getUniformLocation(c,e)),r===null)return;const l=ue(n);if(l==="float")i.uniform1f(r,Number(n));else{const u=n;l==="vec2"?i.uniform2f(r,u[0],u[1]):l==="vec3"?i.uniform3f(r,u[0],u[1],u[2]):l==="vec4"?i.uniform4f(r,u[0],u[1],u[2],u[3]):i.uniform4fv(r,n)}};let h={};const j=()=>{const e=o.update(s,t);for(const u in e)y(u,e[u]);T=o.speed?o.speed(s):1;const n=o.fps?o.fps(s):0,r=s.fps??0,l=n>0&&r>0?Math.min(n,r):n||r;k=l>0?1e3/l:0,h.update?.(s)},J=(e,n)=>{const r=i,l=r.createShader(e);return r.shaderSource(l,n),r.compileShader(l),l},Y=()=>{const e=i,n=c;if(!e.getProgramParameter(n,e.LINK_STATUS)&&!e.isContextLost()){const r=b.find(l=>!e.getShaderParameter(l,e.COMPILE_STATUS));throw new Error(r?`ittybitty: shader failed to compile
${e.getShaderInfoLog(r)}`:`ittybitty: program failed to link
${e.getProgramInfoLog(n)}`)}for(const r of b)e.deleteShader(r);b=[],e.useProgram(n),P.clear(),x=!0;for(const[r,l]of H)y(r,l);for(const[r,l]of U){const u=e.getUniformLocation(n,r);u&&e.uniform1i(u,l)}H.clear(),U.clear(),t.width=t.height=0,j()},Z=()=>{const e=i;x=!1,b=[J(e.VERTEX_SHADER,we),J(e.FRAGMENT_SHADER,o.fragment)],c=e.createProgram();for(const l of b)e.attachShader(c,l);e.linkProgram(c);const n=W;if(!n)return Y();const r=()=>{p||L||!c||(e.getProgramParameter(c,n.COMPLETION_STATUS_KHR)?(Y(),g()):requestAnimationFrame(r))};requestAnimationFrame(r)},ee=()=>{const e=i,n=Math.min(devicePixelRatio||1,s.dpr??o.dpr??1.5)*m,r=Math.max(1,Math.round(V*n)),l=Math.max(1,Math.round(Q*n));return t.width===r&&t.height===l?!1:(t.width=r,t.height=l,e.viewport(0,0,r,l),y("uResolution",[r,l]),y("uPixelRatio",r/Math.max(1,V)),!0)};let te=0;const F=()=>{const e=i;if(O=!1,ee(),y("uTime",w),h.frame){const n=performance.now();h.frame(Math.min(Math.max(n-(te||n),0),100)/1e3,w),te=n}e.drawArrays(e.TRIANGLES,0,3),B++},he=()=>R&&!I&&T!==0,K=()=>!p&&!L&&x&&v&&!document.hidden,ne=(e,n)=>{if(!s.adaptive||e<=0||e>250)return;q=Math.min(q*1.0005,e),E=E?E*.9+e*.1:e;const r=Math.max(q,n,1e3/60);E>r*1.3?(N=0,(C+=e)>1e3&&m>.4&&(m=Math.max(.4,m*.85),C=0)):E<r*1.08&&(C=0,(N+=e)>3e3&&m<1&&(m=Math.min(1,m*1.1),N=0))},re=()=>{const e=h.fps?.()??0;return e>0?Math.max(k,1e3/e):k},z=e=>{if(d=0,!!K())if(he()){w+=Math.min(Math.max(e-_,0),100)/1e3*T;const n=re();if(n===0?ne(e-_,n):M>0&&e-M>=n-1&&ne(e-M,n),_=e,e-M<n-1)return oe(e);M=e,oe(e),F()}else O&&F()},oe=e=>{const n=re(),r=n>0?M+n-e-6:0;r>4?S=window.setTimeout(()=>{S=0,d=requestAnimationFrame(z)},r):d=requestAnimationFrame(z)},A=()=>{d||S||!K()||(_=performance.now(),d=requestAnimationFrame(z))},D=()=>{d&&cancelAnimationFrame(d),d=0,clearTimeout(S),S=0},g=()=>{O=!0,A()},ie=()=>document.hidden?D():A(),se=e=>{s.reducedMotion===void 0&&(R=!e.matches,g())},le=e=>{e.preventDefault(),L=!0,c=null,D()},ae=()=>{L=!1,W=i?.getExtension("KHR_parallel_shader_compile")??null,Z(),h.restore?.(),g()},fe=new IntersectionObserver(e=>{v=e[e.length-1].isIntersecting,v?A():D()},{rootMargin:"64px"}),ce=new ResizeObserver(e=>{const n=e[e.length-1].contentRect;V=n.width,Q=n.height,K()&&ee()?F():g()});return i&&(Z(),o.attach&&(h=o.attach({gl:i,canvas:t,uniform:y,sampler:(e,n)=>{if(!x)return void U.set(e,n);const r=c&&i.getUniformLocation(c,e);r&&i.uniform1i(r,n)},invalidate:()=>g(),textureUnit:e=>e,options:()=>s}),h.update?.(s)),fe.observe(t),ce.observe(t),document.addEventListener("visibilitychange",ie),$.addEventListener("change",se),t.addEventListener("webglcontextlost",le),t.addEventListener("webglcontextrestored",ae),A()),{set(e){!i||p||(s={...s,...e},c&&j(),g())},pause(){I=!0},resume(){I=!1,R=!0,A()},seek(e){w=e,i&&c&&x&&!p?F():g()},destroy(){p||(p=!0,D(),fe.disconnect(),ce.disconnect(),document.removeEventListener("visibilitychange",ie),$.removeEventListener("change",se),t.removeEventListener("webglcontextlost",le),t.removeEventListener("webglcontextrestored",ae),h.destroy?.(),i&&c&&i.deleteProgram(c),c=null,P.clear())},get status(){return p?"destroyed":i?L?"lost":I?"paused":!R||T===0?"still":document.hidden?"hidden":v?"running":"offscreen":"unsupported"},get frames(){return B},get time(){return w},get scale(){return m}}}function ue(t){return typeof t=="number"||typeof t=="boolean"?"float":t.length===2?"vec2":t.length===3?"vec3":t.length===4?"vec4":"vec4[]"}function Ee(t){return typeof t=="boolean"?t?1:0:typeof t=="number"?t:Array.from(t)}function de(t){const o=parseInt(t.slice(1),16),a=s=>(s/=255)<=.04045?s/12.92:((s+.055)/1.055)**2.4;return[a(o>>16&255),a(o>>8&255),a(o&255)]}function me([t,o,a]){const s=Math.cbrt(.4122214708*t+.5363325363*o+.0514459929*a),f=Math.cbrt(.2119034982*t+.6806995451*o+.1073969566*a),i=Math.cbrt(.0883024619*t+.2817188376*o+.6299787005*a);return[.2104542553*s+.793617785*f-.0040720468*i,1.9779984951*s-2.428592205*f+.4505937099*i,.0259040371*s+.7827717662*f-.808675766*i]}const G=6;function Le(t){const o=[...t].sort((f,i)=>f[0]-i[0]).slice(0,G),a={uStopCount:o.length};o.forEach(([f,i],c)=>{a[`uStop${c}`]=[...me(de(i)),f]});const s=a[`uStop${o.length-1}`];for(let f=o.length;f<G;f++)a[`uStop${f}`]=[s[0],s[1],s[2],2];return a}

}},C={};function R(n){n=n.replace(/^\.\/|\.js$/g,'');if(C[n])return C[n].exports;const m=C[n]={exports:{}};M[n](m,m.exports,R);return m.exports}
// Film grain over the whole site (CSS layer, works without WebGL too).
(()=>{const g=document.createElement('div');g.className='fx-grain';g.setAttribute('aria-hidden','true');const k=document.createElement('canvas');k.width=k.height=160;const x=k.getContext('2d'),d=x.createImageData(160,160);for(let j=0;j<d.data.length;j+=4){const v=Math.random()*255|0;d.data[j]=d.data[j+1]=d.data[j+2]=v;d.data[j+3]=255;}x.putImageData(d,0,0);g.style.backgroundImage='url('+k.toDataURL()+')';document.body.append(g);})();
// Site background: one fixed canvas behind the page, slow warm waves in the site's reds and oranges.
if(!window.WebGL2RenderingContext)return;const c=document.createElement('canvas');c.className='fx-bg';c.setAttribute('aria-hidden','true');document.body.prepend(c);document.documentElement.classList.add('has-fx');requestAnimationFrame(()=>requestAnimationFrame(()=>c.classList.add('on')));
const small=matchMedia('(max-width:760px)').matches;
const fx=R('wrap').wrap(c,{look:'pokeyz',palette:'custom',colors:[[0,'#0c0605'],[0.26,'#3a0a04'],[0.46,'#a81c0a'],[0.62,'#ec3a18'],[0.79,'#ff6d1c'],[1,'#ffa245']],speed:0.45,heat:0.56,scale:1.15,turn:0,warp:0.35,grain:0,mirror:true,dpr:small?.6:.75,adaptive:true});
// Oil: moving the pointer drags the colours like a finger through thick oil.
if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
const rip=window.__fxRip=[];let n=0,lx=0,ly=0,lt=0,vx=0,vy=0;
addEventListener('pointermove',e=>{const t=performance.now(),dt=t-lt;if(dt<55)return;const k=c.width/Math.max(1,c.clientWidth),dx=e.clientX-lx,dy=e.clientY-ly;lx=e.clientX;ly=e.clientY;lt=t;if(dt>400||Math.hypot(dx,dy)<6)return;
vx=vx*.5+dx/dt*1e3*k*.5;vy=vy*.5+(-dy)/dt*1e3*k*.5;const m=Math.hypot(vx,vy),cap=900*k;if(m>cap){vx*=cap/m;vy*=cap/m;}
rip[n]=[e.clientX*k,(c.clientHeight-e.clientY)*k,t/1e3,1,vx,vy];n=(n+1)%12;},{passive:true});
addEventListener('pointerdown',e=>{const k=c.width/Math.max(1,c.clientWidth);rip[n]=[e.clientX*k,(c.clientHeight-e.clientY)*k,performance.now()/1e3,2,0,0];n=(n+1)%12;},{passive:true});
})();