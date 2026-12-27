// Renders the world small, then plays it back like a worn VHS tape.
import * as THREE from './vendor/three.module.min.js';
export const SIZES = { tiny: [384, 216], low: [480, 270], normal: [640, 360], high: [960, 540] };
// Quality steps, worst to best: size of the 3D picture, width the tape effect is drawn at (the browser stretches it), short version of the effect, torch shadows.
// The tape effect costs the most on a machine without a graphics card, so its width matters more than the 3D size.
export const LEVELS = [{ s: [320, 180], o: 400, lite: 1, sh: 0 }, { s: [384, 216], o: 512, lite: 1, sh: 0 }, { s: [480, 270], o: 640, lite: 0, sh: 0 }, { s: [640, 360], o: 854, lite: 0, sh: 1 }, { s: [640, 360], o: 1280, lite: 0, sh: 1 }, { s: [960, 540], o: 1280, lite: 0, sh: 1 }];
export function makePost(renderer) {
  const u = { t: { value: null }, time: { value: 0 }, fear: { value: 0 }, glitch: { value: 0 }, fade: { value: 0 }, flash: { value: 0 }, night: { value: 0 }, lid: { value: 0 }, red: { value: 0 }, res: { value: new THREE.Vector2(640, 360) }, dawn: { value: 0 }, vhs: { value: 1 }, bright: { value: 1 }, old: { value: 0 } };
  const mk = lite => new THREE.ShaderMaterial({ defines: lite ? { LITE: 1 } : {}, uniforms: u, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `
varying vec2 v;uniform sampler2D t;uniform float time,fear,glitch,fade,flash,night,lid,red,dawn,vhs,bright,old;uniform vec2 res;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec3 tone(vec3 c){c*=1.7*bright;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}
float bayer(vec2 p){vec2 q=mod(floor(p),4.);float a=mod(q.x+q.y*2.,4.);float b=mod(q.x*3.+q.y,4.);return (a*4.+b)/16.-.47;}
void main(){
 vec2 p=v-.5;float r2=dot(p,p);p*=1.+r2*(.1+.1*fear);vec2 u=p+.5;
 float ft=floor(time*24.);
 float line=floor(u.y*res.y);
 float wob=(h(vec2(line*.37,ft))-.5)*.0016*vhs*(1.+fear*4.)+sin(u.y*9.+time*2.)*.0007*vhs;
 float band=smoothstep(.06,.0,abs(fract(u.y+time*.07)-.5))*vhs;wob+=band*(h(vec2(line,ft))-.5)*(.006+.02*fear);
 float g=step(1.-glitch*.55,h(vec2(floor(u.y*17.),ft)));wob+=g*(h(vec2(ft,floor(u.y*17.)))-.5)*.28*glitch;
 u.x+=wob;
 float ca=(.0014+.004*fear+.01*glitch)*vhs+r2*.004;
 vec2 px=(floor(u*res)+.5)/res;
 vec3 c;c.r=texture2D(t,px+vec2(ca,0.)).r;c.g=texture2D(t,px).g;c.b=texture2D(t,px-vec2(ca,0.)).b;
#ifndef LITE
 vec3 sm=(texture2D(t,px+vec2(3./res.x,0.)).rgb+texture2D(t,px+vec2(6./res.x,0.)).rgb+texture2D(t,px-vec2(4./res.x,0.)).rgb)/3.;
 c=mix(c,c*.75+sm*.35,.45*vhs);vec3 bl=(texture2D(t,px+vec2(8./res.x,5./res.y)).rgb+texture2D(t,px-vec2(8./res.x,5./res.y)).rgb+texture2D(t,px+vec2(-8./res.x,5./res.y)).rgb+texture2D(t,px+vec2(8./res.x,-5./res.y)).rgb)*.25;c+=max(bl-.35,0.)*.45;
#endif
 c=tone(c);
 float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,.86-.3*fear);c*=mix(vec3(1.),vec3(1.04,1.,.86),.6);c+=vec3(.006,.012,.012);
 c=mix(c,vec3(l*l*1.4+l*.4,l*.5,l*.45),red);
 if(night>.01){float n=pow(l,.55)*1.25;vec3 nv=vec3(.16,.95,.34)*n+vec3(.0,.03,.01);nv*=.75+.25*sin(u.y*res.y*3.14);c=mix(c,nv,night);}

 if(old>.01){float lo=dot(c,vec3(.3,.59,.11));c=mix(c,vec3(lo*1.12+.03,lo*.94+.015,lo*.68),old*.72);c+=(h(px*res*.2+ft)-.5)*.05*old;c*=1.-.25*old*step(.985,h(vec2(floor(px.x*140.),ft)));}
 c+=dawn*vec3(.10,.10,.11);
 float n=h(px*res*.37+ft*1.7)-.5;c+=n*(.05+.1*fear+.09*night+.25*glitch)*(1.-l*.4);
 c+=band*(.03+.05*h(vec2(line,ft)));if(u.y<.02*vhs)c+=h(vec2(px.x*90.,ft+line))*.35;
 c=floor(c*30.+bayer(px*res)+.5)/30.;
 c*=1.-.09*vhs*step(.5,fract(v.y*res.y));
 c*=1.-smoothstep(.12,.62,r2*(1.25+fear*.9));
 c=mix(c,vec3(1.),flash);
 float L=smoothstep(lid*1.1-.03,lid*1.1,1.-v.y);c*=lid>0.?L:1.;
 c*=1.-fade;if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)c*=0.;
 gl_FragColor=vec4(c,1.);}` });
  const m = mk(0), mLite = mk(1), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m), sc = new THREE.Scene(), cam = new THREE.Camera(); q.frustumCulled = false; sc.add(q); let rt;
  const gx = renderer.getContext(), half = !!(gx.getExtension('EXT_color_buffer_float') || gx.getExtension('EXT_color_buffer_half_float')); let last = 'normal', asp = 16 / 9;
  const P = { u, half, warm() { for (const x of [m, mLite]) { q.material = x; renderer.setRenderTarget(null); renderer.render(sc, cam); } }, lite(v) { q.material = v ? mLite : m; }, setAspect(a) { a = Math.max(.45, Math.min(2.4, a || 1)); if (Math.abs(a - asp) > .02) { asp = a; P.setSize(last); } }, setSize(k) { last = k; const [w0, h0] = Array.isArray(k) ? k : SIZES[k] || SIZES.normal, A = w0 * h0, h = Math.round(Math.sqrt(A / asp) / 2) * 2, w = Math.round(h * asp / 2) * 2; rt && rt.dispose(); rt = new THREE.WebGLRenderTarget(w, h, { type: half ? THREE.HalfFloatType : THREE.UnsignedByteType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); u.res.value.set(w, h); u.t.value = rt.texture; }, render(scene, camera) { renderer.setRenderTarget(rt); renderer.render(scene, camera); renderer.setRenderTarget(null); renderer.render(sc, cam); } };
  P.setSize('normal'); return P;
}
