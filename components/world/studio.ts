// The studio every object stands in: soft boxes, the materials of the brand
// and the camera. Shared by the rail, the parcel, the phone and Manta.

/** Distance from the reader to the page, in CSS pixels. */
export const EYE = 1500;
/** Nearest and furthest heights over the page that can be drawn. */
export const NEAR = 620;
export const FAR = -620;

/** Turns page space into clip space. `u_view`: left, top, width, height. */
export const CAMERA = `
uniform vec4 u_view;
uniform vec2 u_focus;
const float EYE=${EYE}.;
vec4 project(vec3 p){
  float w=1.-p.z/EYE;
  vec2 at=u_focus+(p.xy-u_focus)/w;
  vec2 clip=((at-u_view.xy)/u_view.zw*2.-1.)*vec2(1.,-1.);
  float a=1.+${(FAR / EYE).toFixed(6)}*-1.,b=1.-${(NEAR / EYE).toFixed(6)};
  float B=2./(1./a-1./b),A=1.-B/a;
  return vec4(clip*w,(A+B/w)*w,w);
}
vec3 toEye(vec3 p){return normalize(vec3(u_focus,EYE)-p);}
`;

export const NOISE = `
uint mixed(uvec3 q){q=q*uvec3(1597334677u,3812015801u,2798796415u);uint n=q.x^q.y^q.z;n^=n>>15;n*=2246822519u;n^=n>>13;return n;}
float cell(ivec3 q){return float(mixed(uvec3(q+32768))>>8)/16777215.;}
float grain(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);ivec3 q=ivec3(i);
  return mix(mix(mix(cell(q),cell(q+ivec3(1,0,0)),f.x),mix(cell(q+ivec3(0,1,0)),cell(q+ivec3(1,1,0)),f.x),f.y),
             mix(mix(cell(q+ivec3(0,0,1)),cell(q+ivec3(1,0,1)),f.x),mix(cell(q+ivec3(0,1,1)),cell(q+ivec3(1,1,1)),f.x),f.y),f.z);}
`;

/**
 * Directions are in page space: y points down, z points at the reader.
 * `ground` is the light the page throws back; every shader sets it first.
 */
export const STUDIO = `
vec3 ground=vec3(.02,.024,.026);
vec3 groundAt(float tone){return mix(vec3(.02,.024,.026),vec3(.5,.5,.46),clamp(tone,0.,1.));}
float softbox(vec3 r,vec3 d,vec3 up,vec2 size,float blur){
  float f=dot(r,d);
  vec3 s=normalize(cross(up,d)),t=cross(d,s);
  vec2 p=abs(vec2(dot(r,s),dot(r,t)))/max(f,.02);
  vec2 q=smoothstep(size+blur,size-blur*.7,p);
  return q.x*q.y*smoothstep(0.,.12,f);
}
const vec3 KEY=vec3(-.4794,-.7043,.5235);
const vec3 SIDE=vec3(.9058,-.1510,.3956);
const vec3 BACK=vec3(.1789,-.8944,-.4099);
const vec3 FACE=vec3(-.2169,-.3796,.8994);
vec3 room(vec3 r,float rough){
  float b=.05+rough*1.15;
  float power=1./(1.+rough*1.9);
  float key=softbox(r,KEY,vec3(0.,0.,1.),vec2(.62,.42),b)*2.6;
  float side=softbox(r,SIDE,vec3(0.,1.,0.),vec2(.13,.95),b)*1.75;
  float back=softbox(r,BACK,vec3(1.,0.,0.),vec2(.2,1.3),b)*2.7;
  float face=softbox(r,FACE,vec3(0.,1.,0.),vec2(.72,.5),b)*.62;
  float sky=.055+.13*smoothstep(.55,-1.,r.y);
  vec3 bounce=ground*smoothstep(.25,-.9,r.z)*.5;
  return vec3(key*vec3(1.,.985,.96)+side*vec3(.93,.98,1.)+back+face)*power+sky+bounce;
}
float wrapped(vec3 n,vec3 l,float w){return max(0.,(dot(n,l)+w)/(1.+w));}
vec3 ambient(vec3 n,float w){
  return vec3(1.02,1.,.97)*wrapped(n,KEY,w)*1.02+vec3(.93,.98,1.)*wrapped(n,SIDE,w)*.3
    +wrapped(n,BACK,w)*.42+vec3(.10)+ground*wrapped(n,vec3(0.,0.,-1.),.2)*.35;
}
float fresnel(float c,float f0){float k=1.-clamp(c,0.,1.);float k2=k*k;return f0+(1.-f0)*k2*k2*k;}
const vec3 LIME=vec3(.610,1.,.0);
const vec3 COAL=vec3(.0162,.0171,.0190);
const vec3 STEEL=vec3(.60,.63,.65);
const vec3 RED=vec3(1.,.019,.013);
// Satin plastic: colour from inside, a soft sheen on top.
vec3 satin(vec3 base,vec3 n,vec3 v,float rough,float ao,float glow){
  vec3 body=base*(ambient(n,.35)*ao+glow);
  float f=fresnel(dot(n,v),.045);
  return body+room(reflect(-v,n),rough)*f*mix(.35,1.,ao);
}
vec3 metal(vec3 base,vec3 n,vec3 v,float rough,float ao){
  vec3 f=base+(1.-base)*pow(1.-clamp(dot(n,v),0.,1.),5.);
  return (room(reflect(-v,n),rough)*f*1.02+base*ambient(n,.2)*.16)*mix(.4,1.,ao);
}
// Keeps the brand's lime at full strength: only the light above white is held.
vec3 develop(vec3 c){
  c=max(c,0.);
  vec3 over=max(c-.82,0.);
  c=min(c,.82)+over/(1.+over*2.6)*.47;
  return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));
}
`;
