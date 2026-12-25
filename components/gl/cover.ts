import { createGrid, createProgram, openContext } from "./core";
import { EYE, unitOf, type Cloth, type Curl } from "./curl";

// The cover is one sheet: graphite skin outside, lime lining inside. The lining
// is engraved, so its light and shade are carried by the width of the lines.

const extent = `
uniform vec2 u_view;
uniform vec2 u_dir;
uniform vec4 u_fold; // fold, radius, turn, open
float edgeRight(float t){return (u_view.x-t*u_dir.y)/u_dir.x;}
float edgeBottom(float t){return (u_view.y+t*u_dir.x)/u_dir.y;}
float reach(float t){return max(0.,min(edgeRight(t),edgeBottom(t))-u_fold.x);}
float radiusAt(float t){return u_fold.y*mix(.42,1.,smoothstep(0.,3.*u_fold.y,reach(t)));}
`;

const sheetVertex = `
in vec2 a_grid;
${extent}
uniform vec4 u_range; // tMin, tCorner, tMax, depth
uniform vec4 u_cloth; // ripple height, phase, drag, eye
uniform vec2 u_grip;  // hold strength, unit
out vec2 v_page;
out vec3 v_normal;
out vec3 v_flow; // u, reach, height
vec3 sheet(float t,float u){
  float r=radiusAt(t),turn=u_fold.z;
  float a=min(u/r,turn);
  float e=max(0.,u-r*turn);
  float free=e/(e+160.);
  float s=u_fold.x+r*sin(a)+e*cos(turn);
  float z=r*(1.-cos(a))+e*sin(turn);
  float ripple=sin(t*.0105+e*.006-u_cloth.y)+.45*sin(t*.021-e*.011-u_cloth.y*1.7+1.3);
  z+=free*u_cloth.x*ripple;
  z+=free*free*u_cloth.z;
  // The hand gathers the corner: it narrows and pulls folds towards itself.
  float along=u_range.w-u,across=t-u_range.y;
  float far=length(vec2(along,across))/u_grip.y;
  float fan=atan(across,along+26.*u_grip.y);
  float gathered=u_grip.x*free;
  z+=gathered*u_grip.y*13.*sin(fan*11.+1.1)*(far/(far+70.))*exp(-far/270.);
  z+=gathered*u_grip.y*22.*exp(-far*far/16000.);
  t-=across*gathered*.46*exp(-far*far/15000.);
  t-=across*gathered*.07*smoothstep(0.,260.,far)*exp(-far/420.);
  return vec3(s*u_dir+t*vec2(u_dir.y,-u_dir.x),z);
}
void main(){
  float k=a_grid.x*2.;
  float t=k<1.?mix(u_range.x,u_range.y,k):mix(u_range.y,u_range.z,k-1.);
  float start=max(0.,max(t*u_dir.x/u_dir.y,-t*u_dir.y/u_dir.x)-u_fold.x);
  float end=reach(t);
  float u=mix(start,end,a_grid.y);
  vec3 p=sheet(t,u);
  vec3 du=sheet(t,u+1.)-sheet(t,u-1.);
  vec3 dt=sheet(t+1.,u)-sheet(t-1.,u);
  v_normal=normalize(cross(dt,du));
  v_page=(u_fold.x+u)*u_dir+t*vec2(u_dir.y,-u_dir.x);
  v_flow=vec3(u,end,p.z);
  float zoom=u_cloth.w/(u_cloth.w-p.z);
  vec2 q=u_view*.5+(p.xy-u_view*.5)*zoom;
  gl_Position=vec4(q.x/u_view.x*2.-1.,1.-q.y/u_view.y*2.,-p.z/2400.,1.);
}`;

const sheetFragment = `
${extent}
in vec2 v_page;
in vec3 v_normal;
in vec3 v_flow;
uniform float u_time;
uniform float u_px;
uniform float u_unit;
out vec4 color;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float rule(float q,float width){
  float w=fwidth(q),d=abs(fract(q)-.5);
  return 1.-smoothstep(width*.5-w*.75,width*.5+w*.75,d);
}
void main(){
  vec3 n=normalize(v_normal);
  bool lining=n.z<0.;
  if(lining)n=-n;
  vec3 light=normalize(vec3(-.42,-.62,.78));
  vec3 view=vec3(0.,0.,1.);
  float edge=min(u_view.x-v_page.x,u_view.y-v_page.y);
  float corner=(u_view.x-v_page.x)*u_dir.x+(u_view.y-v_page.y)*u_dir.y;
  float grain=noise(v_page*.9)*.6+noise(v_page*2.3)*.4-.5;
  float diffuse=dot(n,light);
  vec3 h=normalize(light+view);
  if(!lining){
    float lift=max(0.,diffuse-light.z);
    float spec=pow(max(0.,dot(normalize(n+vec3(grain,-grain,0.)*.10),h)),26.);
    float flat_=pow(max(0.,dot(vec3(0.,0.,1.),h)),26.);
    vec3 skin=vec3(.0353,.0471,.0510);
    float worn=noise(v_page*.045)*.5+noise(v_page*.16)*.5;
    skin+=vec3(.105,.11,.115)*lift*(.8+grain*.9);
    skin+=vec3(.20,.208,.214)*max(0.,spec-flat_)*(.62+worn*.5+grain*.55);
    color=vec4(skin,1.);
    return;
  }
  edge/=u_unit;corner/=u_unit;
  float px=u_px/u_unit;
  // Light on the lining: key from the top left, bounce from the paper below.
  float bounce=max(0.,dot(n,vec3(u_dir,0.)));
  float shade=clamp(diffuse*1.16+bounce*.36+.06,0.,1.);
  shade*=mix(.72,1.,smoothstep(0.,30.,v_flow.x+10.));
  vec3 deep=vec3(.150,.190,.0),mid=vec3(.560,.720,.0),lime=vec3(.804,1.,.0),glow=vec3(.925,1.,.52);
  vec3 base=mix(deep,mid,smoothstep(.0,.42,shade));
  base=mix(base,lime,smoothstep(.34,.78,shade));
  float sheen=pow(max(0.,dot(n,h)),38.);
  base=mix(base,glow,sheen*.55);
  // Engraving. Lines run from the fold to the edge and swell in the shade.
  float t=v_page.x*u_dir.y-v_page.y*u_dir.x;
  float s=v_flow.x;
  s/=u_unit;t/=u_unit;
  float q=(t+9.*sin(s*.0115+t*.0045)+4.*sin(s*.027-t*.009))/8.;
  float swell=.10+.62*pow(1.-shade,1.25);
  float pulse=exp(-pow(fract(s*.0016-u_time*.12+floor(q)*.137)*5.-2.5,2.)*1.6)*step(.72,hash(vec2(floor(q),3.)));
  float inner=smoothstep(29.-px,29.+px,edge);
  float line=rule(q,swell+.34*pulse)*inner;
  float hatch=smoothstep(.52,.14,shade);
  float cross_=rule((s+6.*sin(t*.02))/8.,.42*hatch)*smoothstep(0.,.25,hatch)*inner;
  vec3 ink=mix(vec3(.060,.085,.0),vec3(.22,.29,.0),shade);
  base=mix(base,ink,line*.86);
  base=mix(base,ink,cross_*.6);
  base*=1.+grain*.07;
  // The skin turns over the edge as a hem, like the rim of a fin.
  float hem=smoothstep(10.+px,10.-px,edge);
  float bead=exp(-pow((edge-7.5)/1.9,2.));
  vec3 rim=vec3(.075,.085,.09)*(.7+shade*1.3)+vec3(.24)*bead*shade;
  float tab=smoothstep(40.+px,40.-px,corner);
  rim=mix(rim,vec3(1.,.145,.118)*(.42+.72*shade),tab);
  base=mix(base,rim,max(hem,tab));
  // A printed frame inside the hem, as on a note.
  float frame=max(smoothstep(1.2+px,1.2-px,abs(edge-23.)),smoothstep(.45+px,.45-px,abs(edge-29.)));
  base=mix(base,ink,frame*.9*(1.-max(hem,tab)));
  base*=mix(.72,1.,smoothstep(10.,22.,edge)*.6+.4+max(hem,tab)*.6);
  color=vec4(base,1.);
}`;

const shadowFragment = `
${extent}
in vec2 v_uv;
out vec4 color;
void main(){
  vec2 p=vec2(v_uv.x,1.-v_uv.y)*u_view;
  float s=dot(p,u_dir),t=p.x*u_dir.y-p.y*u_dir.x;
  float r=radiusAt(t),m=reach(t);
  float open=smoothstep(0.,r*2.,m);
  float height=r*(1.-cos(min(m/r,u_fold.z)));
  float dark=0.;
  if(s>u_fold.x){
    float d=max(0.,s-u_fold.x-r*1.02);
    dark=.50*exp(-d/(5.+height*.16))+.26*exp(-d/(18.+height*.75));
    dark*=open;
    color=vec4(vec3(.05,.06,.045)*dark,dark);
    return;
  }
  // The flap over the part that is still flat.
  vec2 shift=vec2(10.,16.)*(.4+height/160.);
  vec2 o=p-shift;
  float so=dot(o,u_dir),to=o.x*u_dir.y-o.y*u_dir.x;
  float ro=radiusAt(to);
  float back=ro*u_fold.z+u_fold.x-so;
  float a=(edgeRight(to)-u_fold.x-back)*u_dir.x;
  float b=(edgeBottom(to)-u_fold.x-back)*u_dir.y;
  float out_=length(vec2(max(0.,-a),max(0.,-b)));
  float lifted=smoothstep(0.,60.,reach(u_view.x*u_dir.y-u_view.y*u_dir.x)-u_fold.y*u_fold.z);
  dark=.72*exp(-out_/(14.+height*.32))*lifted;
  color=vec4(0.,0.,0.,dark);
}`;

export type CoverFrame = { curl: Curl; time: number; cloth: Cloth };

export function createCover(canvas: HTMLCanvasElement) {
  const gl = openContext(canvas);
  if (!gl) return null;
  const sheet = createProgram(gl, sheetVertex, sheetFragment);
  const shadow = createProgram(
    gl,
    `in vec2 a_grid;out vec2 v_uv;void main(){v_uv=a_grid;gl_Position=vec4(a_grid*2.-1.,0.,1.);}`,
    shadowFragment,
  );
  const mesh = createGrid(gl, 120, 160);
  const plane = createGrid(gl, 1, 1);
  gl.clearColor(0, 0, 0, 0);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  return {
    gl,
    draw({ curl, time, cloth }: CoverFrame) {
      const { width, height } = curl;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      if (curl.depth <= 1 || curl.tMax - curl.tMin < 1) return;
      gl.enable(gl.BLEND);
      gl.disable(gl.DEPTH_TEST);
      for (const program of [shadow, sheet]) {
        program.use();
        program.set("u_view", width, height);
        program.set("u_dir", curl.n[0], curl.n[1]);
        program.set("u_fold", curl.fold, curl.radius, curl.turn, 1);
      }
      shadow.use();
      plane.draw();
      gl.disable(gl.BLEND);
      gl.enable(gl.DEPTH_TEST);
      sheet.use();
      const unit = unitOf(width, height);
      sheet.set("u_range", curl.tMin, curl.tCorner, curl.tMax, curl.depth);
      sheet.set("u_grip", cloth.grip, unit);
      sheet.set("u_unit", unit);
      sheet.set("u_cloth", cloth.ripple, cloth.phase, cloth.drag, EYE);
      sheet.set("u_time", time);
      sheet.set("u_px", width / canvas.width);
      mesh.draw();
    },
    dispose() {
      mesh.dispose();
      plane.dispose();
      sheet.dispose();
      shadow.dispose();
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
