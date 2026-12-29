// Rounded slabs: the phone's body, the parcel that rides the rail and the bar
// that comes down in front of it.
import { createProgram, type GL } from "../gl/core";
import { rotation } from "./manta-gl";
import { flatten, type Flat } from "./rail-gl";
import { CAMERA, STUDIO } from "./studio";

export type SlabPlace = {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  roll: number;
};

/** A rounded rectangle with rolled edges, centred on its own origin. */
export function slabMesh(
  width: number,
  height: number,
  depth: number,
  corner: number,
  bevel: number,
) {
  const outline: { x: number; y: number; nx: number; ny: number }[] = [];
  const turns = 14;
  for (let quarter = 0; quarter < 4; quarter++) {
    const cx = (quarter === 0 || quarter === 3 ? 1 : -1) * (width / 2 - corner),
      cy = (quarter < 2 ? 1 : -1) * (height / 2 - corner);
    for (let i = 0; i <= turns; i++) {
      const a = ((quarter + i / turns) * Math.PI) / 2;
      // Slightly squarer than a circle, as on real devices.
      const c = Math.cos(a),
        s = Math.sin(a);
      const k = Math.pow(
        Math.pow(Math.abs(c), 2.35) + Math.pow(Math.abs(s), 2.35),
        -1 / 2.35,
      );
      outline.push({
        x: cx + corner * c * k,
        y: cy + corner * s * k,
        nx: c,
        ny: s,
      });
    }
  }
  const rings: { inset: number; z: number; out: number; up: number }[] = [];
  const steps = 5;
  for (let i = 0; i <= steps; i++) {
    const a = ((i / steps) * Math.PI) / 2;
    rings.push({
      inset: bevel * (1 - Math.sin(a)),
      z: -depth / 2 + bevel * (1 - Math.cos(a)),
      out: Math.sin(a),
      up: -Math.cos(a),
    });
  }
  for (let i = steps; i >= 0; i--) {
    const a = ((i / steps) * Math.PI) / 2;
    rings.push({
      inset: bevel * (1 - Math.sin(a)),
      z: depth / 2 - bevel * (1 - Math.cos(a)),
      out: Math.sin(a),
      up: Math.cos(a),
    });
  }
  const data: number[] = [],
    index: number[] = [];
  const n = outline.length;
  const put = (
    x: number,
    y: number,
    z: number,
    a: number,
    b: number,
    c: number,
  ) => data.push(x, y, z, a, b, c);
  for (const ring of rings)
    for (const p of outline)
      put(
        p.x - p.nx * ring.inset,
        p.y - p.ny * ring.inset,
        ring.z,
        p.nx * ring.out,
        p.ny * ring.out,
        ring.up,
      );
  for (let r = 0; r < rings.length - 1; r++)
    for (let i = 0; i < n; i++) {
      const a = r * n + i,
        b = r * n + ((i + 1) % n);
      index.push(a, b, a + n, b, b + n, a + n);
    }
  for (const [z, up] of [
    [-depth / 2, -1],
    [depth / 2, 1],
  ]) {
    const centre = data.length / 6;
    put(0, 0, z, 0, 0, up);
    for (const p of outline)
      put(p.x - p.nx * bevel, p.y - p.ny * bevel, z, 0, 0, up);
    for (let i = 0; i < n; i++)
      index.push(centre, centre + 1 + i, centre + 1 + ((i + 1) % n));
  }
  return { data: new Float32Array(data), index: new Uint16Array(index) };
}

const VERTEX = `
${CAMERA}
layout(location=0) in vec3 a_at;
layout(location=1) in vec3 a_normal;
uniform mat3 u_turn;
uniform vec4 u_place;
uniform vec4 u_flat;
out vec3 v_at,v_normal,v_own,v_flatness;
void main(){
  vec3 at=u_turn*(a_at*u_place.w)+u_place.xyz;
  v_normal=u_turn*a_normal;v_own=a_at;v_flatness=a_normal;
  if(u_flat.w>0.)at=at-u_flat.xyz*((at.z-u_flat.w+1000.)/u_flat.z);
  v_at=at;gl_Position=project(at);
}`;

const FRAGMENT = `
${CAMERA}
${STUDIO}
uniform int u_kind; // 0 phone, 1 parcel, 2 bar
uniform vec4 u_size; // width, height, depth, corner
uniform sampler2D u_label;
uniform float u_tone;
uniform vec4 u_lamp; // colour, strength
in vec3 v_at,v_normal,v_own,v_flatness;
out vec4 color;
float box(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
void main(){
  ground=groundAt(u_tone);
  vec3 v=toEye(v_at),n=normalize(v_normal);
  vec3 c;
  if(u_kind==0){
    // Brushed platinum frame, black glass, a thin dark seam between them.
    float glass=step(.92,v_flatness.z);
    c=metal(STEEL*.94,n,v,.2,1.);
    float d=box(v_own.xy,u_size.xy*.5-u_size.w*.13,u_size.w*.9);
    float seam=smoothstep(1.2,0.,abs(d));
    vec3 dark=vec3(.0035)+room(reflect(-v,n),.03)*fresnel(dot(n,v),.04)*.55;
    c=mix(c,dark,glass*smoothstep(.7,-.7,d));
    c*=1.-seam*.6*glass;
    // Antenna lines.
    float line=step(abs(abs(v_own.y)-u_size.y*.36),1.1)*(1.-glass);
    c*=1.-line*.35;
  }else if(u_kind==2){
    c=satin(RED,n,v,.26,1.,.07);
  }else{
    vec4 label=texture(u_label,v_own.xy/u_size.xy+.5);
    float top=smoothstep(.75,.95,v_flatness.z);
    // Polished platinum: bright on its own, brighter towards the lamps.
    c=metal(vec3(.80,.83,.85),n,v,.34,1.)*.86+vec3(.80,.83,.85)*ambient(n,.4)*.34;
    c=mix(c,satin(vec3(.012,.014,.016),n,v,.4,1.,0.),label.a*top*(1.-label.r));
    c=mix(c,satin(LIME,n,v,.4,1.,.1),label.a*top*label.r);
    // A lamp at the front end tells how the payment is doing.
    vec2 q=v_own.xy-vec2(u_size.x*.5-u_size.y*.27,0.);
    float r=length(q),R=u_size.y*.105;
    float well=smoothstep(R*1.45+.6,R*1.45-.6,r)*top;
    c=mix(c,vec3(.01),well*.85);
    float bulb=smoothstep(R+.5,R-.5,r)*top;
    c=mix(c,u_lamp.rgb*(.25+u_lamp.a*1.1)+room(reflect(-v,n),.1)*.05,bulb);
    c+=u_lamp.rgb*u_lamp.a*.35*exp(-pow(max(r-R,0.)/(R*1.6),1.3))*top;
  }
  color=vec4(develop(c),1.);
}`;
const MASK = `
out vec4 color;
void main(){color=vec4(1.);}`;

export function createSlabs(gl: GL) {
  const program = createProgram(gl, VERTEX, FRAGMENT),
    mask = createProgram(gl, VERTEX, MASK);
  const turn = new Float32Array(9);
  const label = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, label);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.RGBA,
    1,
    1,
    0,
    gl.RGBA,
    gl.UNSIGNED_BYTE,
    new Uint8Array(4),
  );

  const build = (
    size: [number, number, number, number],
    bevel: number,
    kind: number,
  ) => {
    const mesh = slabMesh(size[0], size[1], size[2], size[3], bevel);
    const array = gl.createVertexArray(),
      vertices = gl.createBuffer(),
      indices = gl.createBuffer();
    gl.bindVertexArray(array);
    gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
    gl.bufferData(gl.ARRAY_BUFFER, mesh.data, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indices);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.index, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    return {
      size,
      draw(frame: {
        view: Float32Array;
        focus: Float32Array;
        tone: number;
        place: SlabPlace;
        lamp?: [number, number, number, number];
        turn?: Float32Array;
        scale?: number;
        flat?: Flat;
      }) {
        const p = frame.flat ? mask : program;
        const { place, flat } = frame;
        if (frame.turn) turn.set(frame.turn);
        else rotation(turn, place);
        p.use();
        p.vec("u_view", 4, frame.view);
        p.vec("u_focus", 2, frame.focus);
        p.mat("u_turn", turn);
        p.set("u_place", place.x, place.y, place.z, frame.scale ?? 1);
        p.set("u_flat", ...flatten(flat));
        if (!flat) {
          p.set("u_size", ...size);
          p.set("u_tone", frame.tone);
          p.set("u_lamp", ...(frame.lamp ?? [0, 0, 0, 0]));
          p.int("u_kind", kind);
          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, label);
          p.int("u_label", 0);
        }
        gl.bindVertexArray(array);
        gl.drawElements(gl.TRIANGLES, mesh.index.length, gl.UNSIGNED_SHORT, 0);
        gl.bindVertexArray(null);
      },
      dispose() {
        gl.deleteVertexArray(array);
        gl.deleteBuffer(vertices);
        gl.deleteBuffer(indices);
      },
    };
  };

  return {
    build,
    /** What is pressed into the parcel. Red channel marks lime ink. */
    print(picture: HTMLCanvasElement) {
      gl.bindTexture(gl.TEXTURE_2D, label);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        picture,
      );
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(
        gl.TEXTURE_2D,
        gl.TEXTURE_MIN_FILTER,
        gl.LINEAR_MIPMAP_LINEAR,
      );
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    },
    dispose() {
      program.dispose();
      mask.dispose();
      gl.deleteTexture(label);
    },
  };
}
