// Draws the rail. The curve lives in a small texture, so growing, looping and
// re-laying it costs nothing on the graphics side.
import { createProgram, type GL } from "../gl/core";
import type { RailPath } from "./path";
import { CAMERA, NOISE, STUDIO } from "./studio";

/** Half of the section: b across (1 is the edge), n up from the bed. */
const HALF: [number, number][] = [
  [0, 0],
  [0.26, 0],
  [0.48, 0.012],
  [0.64, 0.062],
  [0.745, 0.155],
  [0.8, 0.265],
  [0.822, 0.35],
  [0.85, 0.415],
  [0.9, 0.445],
  [0.955, 0.42],
  [0.99, 0.345],
  [1, 0.23],
  [0.965, 0.05],
  [0.855, -0.095],
  [0.66, -0.175],
  [0.36, -0.205],
  [0, -0.212],
];
/** Where lime ends and the dark skin begins, just inside the lip. */
const EDGE = 6;
export const RING = (HALF.length - 1) * 2;

function section() {
  const run = [0];
  for (let i = 1; i < HALF.length; i++)
    run.push(
      run[i - 1] +
        Math.hypot(HALF[i][0] - HALF[i - 1][0], HALF[i][1] - HALF[i - 1][1]),
    );
  const loop = HALF.map(([b, n], i) => [b, n, run[i] / run[EDGE]]);
  for (let i = HALF.length - 2; i > 0; i--)
    loop.push([-HALF[i][0], HALF[i][1], run[i] / run[EDGE]]);
  const shape = new Float32Array(RING * 4),
    skin = new Float32Array(RING * 4);
  for (let i = 0; i < RING; i++) {
    const a = loop[(i + RING - 1) % RING],
      b = loop[(i + 1) % RING];
    const x = b[1] - a[1],
      y = a[0] - b[0],
      l = Math.hypot(x, y) || 1;
    // The loop runs from the bed to the right, so its left hand is outside.
    shape.set([loop[i][0], loop[i][1], -x / l, -y / l], i * 4);
    const angle = Math.PI / 2 - (i / RING) * Math.PI * 2;
    skin.set([loop[i][2], Math.cos(angle), Math.sin(angle), 0], i * 4);
  }
  return { shape, skin };
}

const ROW = 256;

const VERTEX = `
${CAMERA}
uniform highp sampler2D u_curve;
uniform vec4 u_shape[${RING}];
uniform vec4 u_skin[${RING}];
uniform int u_first;
uniform float u_step,u_head,u_tail,u_last;
uniform vec4 u_flat;
uniform vec2 u_pages;
out vec3 v_at,v_normal,v_side,v_up;
out vec4 v_skin;
out float v_tone,v_front;
vec4 curve(int i,int k){return texelFetch(u_curve,ivec2((i%${ROW})*3+k,i/${ROW}),0);}
void main(){
  int k=(gl_VertexID>>1)%${RING};
  float s=clamp(float(u_first+gl_InstanceID+(gl_VertexID&1))*u_step,u_tail,u_head);
  float u=min(s/u_step,u_last-.0001);int i=int(u);float f=u-float(i);
  vec4 cw=mix(curve(i,0),curve(i+1,0),f);
  vec3 c=cw.xyz;v_tone=cw.w;
  vec4 nw=mix(curve(i,1),curve(i+1,1),f);
  vec4 tw=mix(curve(i,2),curve(i+1,2),f);
  vec3 t=normalize(tw.xyz);v_front=tw.w;
  vec3 n=normalize(nw.xyz-t*dot(nw.xyz,t)),b=cross(n,t);
  float half_=nw.w*.5;
  // The leading end: it narrows like Manta's tail and carries the red tip.
  float d=u_head-s,cap=half_*1.55,neck=cap+half_*6.5;
  float slim=mix(.2,1.,smoothstep(cap*.7,neck,d));
  float bulb=d<cap?.34*sqrt(max(0.,1.-pow(d/cap*2.-1.,2.)))+.0:0.;
  float round_=1.-smoothstep(cap*1.05,cap+half_*2.6,d);
  float back=s-u_tail,open=smoothstep(0.,half_*.5,back);
  vec4 p=u_shape[k],q=u_skin[k];
  float size=max(slim*(1.-step(d,cap)),0.);
  vec2 ring=mix(p.xy*size,vec2(q.y,q.z)*max(bulb,.2*step(cap*.86,d)),round_);
  vec2 out_=mix(p.zw,vec2(q.y,q.z),round_);
  vec3 at=c+(b*ring.x+n*ring.y)*half_*mix(.0,1.,max(open,.001));
  float slope=d<cap?-(d/cap*2.-1.)*.9:0.;
  v_normal=normalize(b*out_.x+n*out_.y-t*slope*round_);
  v_side=b;v_up=n;
  v_skin=vec4(q.x,ring.x,s,d-cap);
  // Its shadow falls on a deeper wall where the rail runs behind the text. The
  // depth follows the slope between the layers, so the shadow never breaks.
  if(u_flat.w>0.)at=at-u_flat.xyz*((at.z-mix(u_pages.x,u_pages.y,v_front))/u_flat.z);
  v_at=at;
  gl_Position=project(at);
}`;

const FRAGMENT = `
${CAMERA}
${NOISE}
${STUDIO}
uniform float u_width;
uniform vec2 u_load[4]; // place along the rail, half length
uniform vec3 u_run; // how far the light has run, place and strength of a pulse
uniform float u_over; // 1 in the layer above the text
uniform vec4 u_words[4]; // boxes of large words that hang over the rail
in vec3 v_at,v_normal,v_side,v_up;
in vec4 v_skin;
in float v_tone,v_front;
out vec4 color;
void main(){
  ground=groundAt(v_tone);
  vec3 v=toEye(v_at),n=normalize(v_normal);
  float edge=fwidth(v_skin.x)*.75+.002;
  float lime=1.-smoothstep(1.-edge,1.+edge,v_skin.x);
  float red=1.-smoothstep(-1.5,1.5,v_skin.w);
  // Fine fabric on the dark skin, as on Manta.
  float soft=1.-lime;
  if(soft>.01){
    vec3 g=v_at*.55;float e=.45;
    float h=grain(g)+.5*grain(g*2.3);
    vec3 d=vec3(grain(g+vec3(e,0.,0.))+.5*grain((g+vec3(e,0.,0.))*2.3),
                grain(g+vec3(0.,e,0.))+.5*grain((g+vec3(0.,e,0.))*2.3),
                grain(g+vec3(0.,0.,e))+.5*grain((g+vec3(0.,0.,e))*2.3))-h;
    n=normalize(n-(d-n*dot(d,n))*.34*soft);
  }
  float b=v_skin.y;
  // The wall of the channel keeps light out of its foot.
  float foot=1.-.42*exp(-pow((v_skin.x-.76)/.2,2.));
  vec3 up=normalize(v_up);
  float across=dot(KEY,normalize(v_side)),above=max(dot(KEY,up),.16);
  float reach=min(.44*abs(across)/above,1.5);
  float lit=smoothstep(reach*.55-.12,reach*1.25+.22,.84-b*sign(across));
  // What rides the rail shades the bed under it.
  float under=1.;
  for(int i=0;i<4;i++){if(u_load[i].y<=0.)break;
    float d=abs(v_skin.z-u_load[i].x)-u_load[i].y;under*=1.-.62*(1.-smoothstep(-6.,u_width*.34,d));}
  // So do the large words in front of it, or they would drown in its light.
  vec2 seen=u_focus+(v_at.xy-u_focus)/(1.-v_at.z/EYE);
  float words=0.;
  for(int i=0;i<4;i++){vec4 w=u_words[i];if(w.z<=w.x)break;
    vec2 d=max(w.xy-seen,seen-w.zw)/u_width;
    words=max(words,(1.-smoothstep(.1,.85,d.x))*(1.-smoothstep(.1,.6,d.y)));}
  under*=1.-.7*words*(1.-u_over);
  float ao=mix(1.,foot*mix(.56,1.,lit)*under,lime);
  // Lime turns towards green where it is in shade, as inside Manta's wings.
  float day=clamp(dot(ambient(n,.35),vec3(.33))*ao,0.,1.2);
  vec3 body=mix(vec3(.235,.43,.0),LIME,smoothstep(.18,.92,day));
  // Marks pressed into the bed, one for every length of rail.
  float mark=(fract(v_skin.z/(u_width*3.1))-.5)*u_width*3.1+abs(b)*u_width*.32;
  float groove=(1.-smoothstep(1.3,1.3+fwidth(v_skin.z)*1.3,abs(mark)))*(1.-smoothstep(.40,.40+fwidth(b)*1.5,abs(b)));
  vec3 inside=body*(1.-groove*.36)*(ambient(n,.35)*ao*.9+.12)+room(reflect(-v,n),.3)*fresnel(dot(n,v),.028)*.6*mix(.3,1.,ao);
  // A clear coat over the plastic: it draws the lamps as thin streaks.
  inside+=room(reflect(-v,n),.02)*fresnel(dot(n,v),.035)*.7*mix(.2,1.,ao);
  // Light runs along the bed in the direction of travel.
  float beat=fract((u_run.x-v_skin.z)/(u_width*11.));
  float wave=smoothstep(.0,.16,beat)*exp(-beat*7.);
  float pulse=u_run.y-v_skin.z;
  float flash=smoothstep(0.,u_width*.7,pulse)*exp(-max(pulse,0.)/(u_width*2.1))*smoothstep(0.,.3,u_run.z);
  inside+=(vec3(.62,.8,.18)*wave*groove*1.1+LIME*wave*.07+vec3(1.25,1.2,.62)*flash*(1.+.8*groove))*mix(ao,1.,min(flash,1.)*.7);
  vec3 outside=satin(COAL,n,v,.4,1.,0.);
  vec3 tip=satin(RED,n,v,.22,1.,.06);
  vec3 c=mix(outside,inside,lime);
  c=mix(c,tip,red);
  // Where the rail changes its layer both draw it and the upper one fades in,
  // so the shade of the words does not end in a cut.
  float a=mix(1.,smoothstep(.5,.95,v_front),u_over);
  color=vec4(develop(c)*a,a);
}`;

// Over the text a shadow fades out where the rail dives under it.
const MASK = `
uniform float u_fade;
in float v_front;
out vec4 color;
void main(){color=vec4(mix(1.,smoothstep(.5,.95,v_front),u_fade));}`;

export type Curve = {
  path: RailPath | null;
  texture: WebGLTexture | null;
  step: number;
  lay: (next: RailPath) => void;
  dispose: () => void;
};
export type RailFrame = {
  view: Float32Array;
  focus: Float32Array;
  head: number;
  tail: number;
  /** Which layer to draw: above the page's text or behind it. */
  front: boolean;
  /** Band of the page worth drawing. */
  from: number;
  to: number;
  /** Up to four pairs: place along the rail, half length. */
  loads?: Float32Array;
  /** How far the light has run, then place and strength of a pulse. */
  run?: Float32Array;
  /** Up to four boxes of large words in front of the rail: they shade it. */
  words?: Float32Array;
  /** Presses the rail onto the page, for its shadow. */
  flat?: Flat;
  /** The shadow gives way where the rail changes its layer. */
  fade?: boolean;
};
export type Flat = {
  light: [number, number, number];
  /** Height of the wall the shadow falls on. */
  page: number;
  /** For the rail: that height behind the text, and in front of it. */
  pages?: [number, number];
};

export const flatten = (flat?: Flat): [number, number, number, number] =>
  flat ? [...flat.light, flat.page + 1000] : [0, 0, 1, 0];

const NO_LOADS = new Float32Array(8),
  NO_RUN = new Float32Array(3),
  NO_WORDS = new Float32Array(16);

export function createRails(gl: GL) {
  const program = createProgram(gl, VERTEX, FRAGMENT),
    mask = createProgram(gl, VERTEX, MASK);
  const { shape, skin } = section();
  const empty = gl.createVertexArray();

  return {
    curve(): Curve {
      const texture = gl.createTexture();
      return {
        texture,
        step: 9,
        path: null,
        lay(next) {
          this.path = next;
          this.step = next.length / (next.count - 1);
          const rows = Math.ceil(next.count / ROW);
          const data = new Float32Array(ROW * 3 * rows * 4);
          for (let i = 0; i < next.count; i++) {
            data.set(next.point.subarray(i * 4, i * 4 + 4), i * 12);
            data.set(next.normal.subarray(i * 4, i * 4 + 4), i * 12 + 4);
            data.set(next.tangent.subarray(i * 4, i * 4 + 4), i * 12 + 8);
          }
          gl.bindTexture(gl.TEXTURE_2D, texture);
          gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
          gl.texImage2D(
            gl.TEXTURE_2D,
            0,
            gl.RGBA32F,
            ROW * 3,
            rows,
            0,
            gl.RGBA,
            gl.FLOAT,
            data,
          );
          for (const [key, value] of [
            [gl.TEXTURE_MIN_FILTER, gl.NEAREST],
            [gl.TEXTURE_MAG_FILTER, gl.NEAREST],
            [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
            [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
          ])
            gl.texParameteri(gl.TEXTURE_2D, key, value);
        },
        dispose: () => gl.deleteTexture(texture),
      };
    },
    draw(curve: Curve, frame: RailFrame) {
      const { path, step } = curve;
      if (!path || frame.head <= frame.tail) return;
      const p = frame.flat ? mask : program;
      p.use();
      p.vec("u_view", 4, frame.view);
      p.vec("u_focus", 2, frame.focus);
      p.vec("u_shape", 4, shape);
      p.vec("u_skin", 4, skin);
      p.set("u_step", step);
      p.set("u_last", path.count - 1);
      p.set("u_head", frame.head);
      p.set("u_tail", frame.tail);
      p.set("u_flat", ...flatten(frame.flat));
      if (frame.flat) {
        const { page, pages = [page, page] } = frame.flat;
        p.set("u_pages", ...pages);
        p.set("u_fade", frame.fade ? 1 : 0);
      } else {
        p.set("u_width", path.normal[3]);
        p.set("u_over", frame.front ? 1 : 0);
        p.vec("u_load", 2, frame.loads ?? NO_LOADS);
        p.vec("u_run", 3, frame.run ?? NO_RUN);
        p.vec("u_words", 4, frame.words ?? NO_WORDS);
      }
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, curve.texture);
      p.int("u_curve", 0);
      gl.bindVertexArray(empty);
      const first = Math.max(0, Math.floor(frame.tail / step)),
        last = Math.min(path.count - 1, Math.ceil(frame.head / step));
      // The lower layer goes on under the upper one until that is opaque.
      const mine = (side: number) =>
        frame.front ? side > 0.5 : side <= (frame.flat ? 0.5 : 0.97);
      let start = -1;
      for (let i = first; i <= last; i++) {
        const y = path.point[i * 4 + 1];
        const inside =
          i < last &&
          y > frame.from &&
          y < frame.to &&
          mine(path.tangent[i * 4 + 3]);
        if (inside && start < 0) start = i;
        if (!inside && start >= 0) {
          p.int("u_first", start);
          gl.drawArraysInstanced(
            gl.TRIANGLE_STRIP,
            0,
            (RING + 1) * 2,
            i - start,
          );
          start = -1;
        }
      }
      gl.bindVertexArray(null);
    },
    dispose() {
      program.dispose();
      mask.dispose();
      gl.deleteVertexArray(empty);
    },
  };
}
