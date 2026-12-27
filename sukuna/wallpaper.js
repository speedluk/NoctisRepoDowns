/* Cursed Halo — a rigged 2.5D wallpaper.
   Layers: plate (photo with the halo painted out), halo (its own RGBA piece, hidden part rebuilt),
   hair occluder (so the halo turns behind his hair), and a puppet warp for breathing, head sway,
   burning hair, rippling silhouette and flowing flames.
   Measured (image px): halo centre (1290,414) r 304, inner dot (1297,458), eyes (1237,765) & (1355,765),
   neck pivot (1297,1010). aux: R body weight, G flames, B rim light, A depth. */
const MOODS = {
  crimson: { name: 'Crimson', hue: 0,    sat: 1,    light: [1, 0.12, 0.16] },
  violet:  { name: 'Violet',  hue: -1.0, sat: 1,    light: [0.62, 0.2, 1] },
  abyss:   { name: 'Abyss',   hue: -2.2, sat: 1,    light: [0.15, 0.5, 1] },
  inferno: { name: 'Inferno', hue: 0.7,  sat: 1.05, light: [1, 0.55, 0.12] },
  ink:     { name: 'Ink',     hue: 0,    sat: 0,    light: [0.92, 0.92, 0.95] },
};
const mood = (S) => MOODS[S.mood] || MOODS.crimson;
let kickT = -99, spin = 0, lastT = 0;

Wallpaper({
  key: 'cursedHalo.v1', size: [2576, 1449], glassLift: 0.04,
  defaults: { mood: 'crimson', halo: 1, breath: 1, sway: 1, hair: 1, flames: 1, embers: 1, eyes: 1, parallax: 0.8, clockPos: 'topleft', clockSize: 0.75 },
  ui: [
    ['Mood', [['mood', 'seg', 'Energy', Object.entries(MOODS).map(([k, m]) => [k, m.name])]]],
    ['Rig', [['halo', 'range', 'Halo rotation', 0, 2], ['breath', 'range', 'Breathing', 0, 2], ['sway', 'range', 'Head sway', 0, 2],
      ['hair', 'range', 'Burning hair & aura', 0, 2]]],
    ['Effects', [['flames', 'range', 'Flames', 0, 2], ['embers', 'range', 'Embers', 0, 2], ['eyes', 'range', 'Eye glow', 0, 2],
      ['parallax', 'range', 'Layer depth', 0, 1.5]]],
  ],
  accent: (S) => `rgb(${mood(S).light.map((v) => Math.round(Math.max(.25, v) * 230)).join(',')})`,
  glassTint: (S) => mood(S).light,
  onPress(st) { kickT = st.t; },
  onRelease(st) { st.flash = 0.1; st.flashCol = mood(st.S).light; st.ca = 1.1; st.shake = 0.35; },
  frame(st) {
    const S = st.S, M = mood(S), t = st.t;
    const dt = Math.min(Math.max(t - lastT, 0), 0.1); lastT = t;
    // the halo sways slowly; a click gives it a push that springs back
    const kk = t - kickT; const push = kk >= 0 && kk < 4 ? 0.16 * Math.exp(-kk * 1.3) * Math.sin(kk * 2.6) : 0;
    spin += (push - spin) * Math.min(dt * 8, 1);
    const haloA = S.halo * (0.075 * Math.sin(t * 0.13) + 0.025 * Math.sin(t * 0.37 + 1.3)) + spin * Math.min(S.halo, 1);
    const ph = (t / 5.2) % 1; const breath = Math.sin(ph * Math.PI * 2) * 0.5 + Math.sin(ph * Math.PI * 4 - 1.2) * 0.12;
    const headA = S.sway * (0.009 * Math.sin(t * 0.29) + 0.004 * Math.sin(t * 0.71 + 1) - (st.ms.x - 0.5) * 0.016);
    return { uZoom: 1.045 + Math.sin(t * 0.07) * 0.005, uParAmt: S.parallax, uHue: M.hue, uSat: M.sat, uLight: M.light,
      uHaloA: haloA, uBreath: breath * S.breath, uHeadA: headA, uHeadY: (st.ms.y - 0.5) * S.sway * 4,
      uAmt: [S.halo, S.hair, S.flames, S.embers], uAmt2: [S.eyes, 0, 0, 0] };
  },
  shader: `
uniform sampler2D uL0, uL1;
uniform float uParAmt, uHue, uSat, uHaloA, uBreath, uHeadA, uHeadY; uniform vec3 uLight; uniform vec4 uAmt, uAmt2;
vec2 rot(vec2 v, float a){ float c=cos(a), s=sin(a); return vec2(c*v.x-s*v.y, s*v.x+c*v.y); }
void main(){
  float asp=uRes.x/uRes.y; vec2 sp=vec2(vUv.x*asp,vUv.y); float t=uTime;
  float k=clamp(uClickT/2.2,0.,1.); float on=step(uClickT,2.2); float surge=on*(1.-k)*(1.-k);
  vec2 iuv=toImg(vUv);
  // ---- layered parallax: the figure is nearest, the halo sits in between, the flames behind
  vec2 piuv=iuv+uPar*(.002+texture2D(uAux,iuv).a*.010)*uParAmt;
  vec4 A=texture2D(uAux,piuv);
  vec2 p=vec2(piuv.x,1.-piuv.y)*uImg;
  float bw=A.r;
  // ---- puppet warp (displacement in image px)
  vec2 d=vec2(0.);
  float up=smoothstep(1449.,860.,p.y);
  d.y-=3.4*uBreath*up*bw;                                                   // chest and shoulders rise
  d.x+=2.2*uBreath*(p.x-1297.)/330.*exp(-pow((p.y-1090.)/180.,2.))*bw;      // ribcage widens
  float hw=smoothstep(1120.,880.,p.y)*bw;                                   // head, hair and hands
  vec2 rp=p-vec2(1297.,1010.); d+=(rot(rp,uHeadA*hw)-rp); d.y+=uHeadY*hw;
  float hz=smoothstep(735.,560.,p.y)*smoothstep(1080.,1150.,p.x)*smoothstep(1520.,1450.,p.x);
  vec2 fl=vec2(fbm3(p*.016+vec2(0.,t*1.25))-.5, -fbm3(p*.019+vec2(5.,t*1.6))+.35);
  d+=fl*vec2(8.,7.)*hz*uAmt.y*(1.+surge*1.8);                               // hair burns like flame
  float edge=clamp(bw*(1.-bw)*4.,0.,1.);
  d+=(vec2(fbm3(p*.011+vec2(t*.35,-t*.9)),fbm3(p*.011+vec2(3.,-t*1.1)))-.5)*6.*edge*uAmt.y*(1.+surge);  // outline ripples in the aura
  float fm=A.g;
  d+=vec2(fbm3(p*.006+vec2(0.,t*.55))-.5, fbm3(p*.008+vec2(4.,t*.8))-.45)*vec2(10.,16.)*fm*uAmt.z*(1.+surge*1.5);  // flames flow upward
  vec2 q=p-d;
  vec3 col=texture2D(uPhoto,vec2(q.x/uImg.x,1.-q.y/uImg.y)).rgb;
  // flame light breathes and flickers
  float fk=fbm(q*.0045+vec2(0.,t*.9));
  col*=1.+(fk-.5)*.8*fm*uAmt.z+fm*surge*.6;
  col+=uLight*A.b*(.12+.1*sin(t*1.3)+surge*.5)*uAmt.y;                      // rim light pulses with his energy
  // ---- halo: its own piece, turning behind his hair
  vec2 hiuv=iuv+uPar*.0055*uParAmt;
  vec2 hp=vec2(hiuv.x,1.-hiuv.y)*uImg-vec2(1290.,414.);
  float sc=1.+.006*sin(t*.45)+surge*.025+uBass*.01;
  vec2 hr=rot(hp,-uHaloA)/sc;
  vec4 h=texture2D(uL0,vec2(hr.x/720.+.5,.5-hr.y/720.));
  vec2 ob=(q-vec2(930.,54.))/720.;
  float inb=step(0.,ob.x)*step(ob.x,1.)*step(0.,ob.y)*step(ob.y,1.);
  float o=texture2D(uL1,vec2(ob.x,1.-ob.y)).r*inb;
  float hl=luma(h.rgb);
  vec3 hc=h.rgb*(.93+.07*sin(t*.6)+surge*.25);
  // cursed energy seeps through the ink rings
  float ink=smoothstep(.35,.08,hl)*h.a;
  float seep=smoothstep(.55,.85,fbm(hr*.012+vec2(t*.05,-t*.12)));
  hc+=uLight*ink*seep*(.35+surge*.8)*min(uAmt.x+.3,1.3);
  // a slow light sweep across the disc
  hc+=vec3(1.,.95,.9)*fxBand(hr.x*.7+hr.y*.7,mod(t*45.,1400.)-700.,60.)*smoothstep(.4,.7,hl)*.12;
  col=mix(col,hc,h.a*(1.-o));
  // soft backlight bleeding around the disc edge
  float hd=length(hp);
  col+=uLight*exp(-pow((hd-300.)/38.,2.))*(.07+.05*sin(t*.8)+surge*.35)*(1.-o)*(1.-h.a*.7);
  // ---- eyes (in source space so they follow the head)
  float eg=0., ec=0.;
  for(int i=0;i<2;i++){
    vec2 e=i==0?vec2(1237.,765.):vec2(1355.,765.);
    vec2 v=(q-e)*vec2(1.,1.9);
    float dd=dot(v,v);
    ec+=exp(-dd/90.); eg+=exp(-dd/1800.);
    eg+=exp(-pow(v.y/5.,2.))*exp(-abs(v.x)/(60.+surge*150.))*(.25+surge*1.2);   // anamorphic streak
  }
  float ep=.75+.25*sin(t*1.8)+.15*sin(t*4.7);
  col+=uLight*eg*.35*ep*uAmt2.x+mix(uLight,vec3(1.),.5)*ec*.35*ep*uAmt2.x;
  col+=uLight*(eg+ec)*surge*.9*uAmt2.x;
  // ---- embers rising, dark ash floating
  float em=fxField(sp,22.,vec2(.02,-.32),.86,.03,1.)+fxField(sp,13.,vec2(-.03,-.22),.9,.035,2.)*.8;
  em*=smoothstep(.95,.2,vUv.y)*(.5+fm*1.4);
  col+=mix(uLight,vec3(1.,.8,.5),.35)*em*.55*uAmt.w*(1.+surge*2.);
  col+=uLight*fxBurst(sp,fxP2S(vec2(1297.,800.)),k,7.,.9,-.25)*uAmt.w*.9;
  // ---- click: a dark pulse and a ring of light from the halo
  vec2 hs=fxP2S(vec2(1290.,414.));
  float ring=fxRing(sp,hs,k*1.4,.03+k*.06,1.)*on*(1.-k);
  col+=mix(uLight,vec3(1.),.4)*ring*.5;
  col*=1.-surge*.25*(1.-bw)*(1.-h.a);
  col=hue(col,uHue); col=mix(vec3(luma(col)),col,uSat);
  col*=1.+uBass*.12;
  gl_FragColor=vec4(col,1.);
}`,
});
