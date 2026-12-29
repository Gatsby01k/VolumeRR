// Draws Manta: the body, the eyes, the brows and the smile, in the light of
// the same studio as the rail.
import { createProgram, type GL } from "../gl/core";
import {
  bodyIndices,
  STRIDE,
  type MantaBody,
  type MantaPose,
} from "./manta-body";
import { flatten, type Flat } from "./rail-gl";
import { CAMERA, NOISE, STUDIO } from "./studio";

export type MantaPlace = {
  x: number;
  y: number;
  z: number;
  /** Height of the body in pixels. */
  size: number;
  /** Degrees: turn left/right, nod, bank. */
  yaw: number;
  pitch: number;
  roll: number;
};

const EYES = [
  { k: -0.196, j: 0.43, w: 0.186, h: 0.208 },
  { k: 0.196, j: 0.43, w: 0.186, h: 0.208 },
];

const BODY = `
${CAMERA}
layout(location=0) in vec3 a_at;
layout(location=1) in vec3 a_normal;
layout(location=2) in vec4 a_skin;
uniform mat3 u_turn;
uniform vec4 u_place;
uniform vec4 u_flat;
out vec3 v_at,v_normal,v_own;
out vec4 v_skin;
void main(){
  vec3 at=u_turn*a_at*u_place.w+u_place.xyz;
  v_normal=u_turn*a_normal;v_own=a_at;v_skin=a_skin;
  if(u_flat.w>0.)at=at-u_flat.xyz*((at.z-u_flat.w+1000.)/u_flat.z);
  v_at=at;gl_Position=project(at);
}`;

const SKIN = `
${CAMERA}
${NOISE}
${STUDIO}
uniform vec4 u_eye[2];
uniform float u_rim,u_tone;
in vec3 v_at,v_normal,v_own;
in vec4 v_skin;
out vec4 color;
void main(){
  ground=groundAt(u_tone);
  vec3 v=toEye(v_at),n=normalize(v_normal);
  float edge=fwidth(v_skin.x)*.8;
  float lime=smoothstep(.5-max(edge,.02),.5+max(edge,.02),v_skin.x);
  float soft=smoothstep(.02,.98,v_skin.x);
  lime=mix(lime,soft,step(edge,.09)*1.);
  float red=smoothstep(.826,.832,v_skin.z);
  float tail=step(0.,v_skin.z);
  // Fabric.
  vec3 g=v_own*88.;float e=.5;
  float h=grain(g)+.55*grain(g*2.2);
  vec3 d=vec3(grain(g+vec3(e,0.,0.))+.55*grain((g+vec3(e,0.,0.))*2.2),
              grain(g+vec3(0.,e,0.))+.55*grain((g+vec3(0.,e,0.))*2.2),
              grain(g+vec3(0.,0.,e))+.55*grain((g+vec3(0.,0.,e))*2.2))-h;
  n=normalize(n-(d-n*dot(d,n))*mix(.22,.09,lime)*(1.-red));
  // Sockets: the skin darkens around each eye.
  float socket=1.;
  for(int i=0;i<2;i++){float r=length(v_own-u_eye[i].xyz)/u_eye[i].w;socket*=1.-.62*(1.-smoothstep(.86,1.5,r));}
  float nv=clamp(dot(n,v),0.,1.);
  vec3 lights=ambient(n,.3);
  vec3 coal=vec3(.030,.0288,.0305);
  // A soft rim, the way light sits on short velvet.
  vec3 dark=coal*lights*socket+room(reflect(-v,n),.62)*fresnel(nv,.03)*.8*socket
    +(lights+wrapped(n,BACK,.1)*1.5)*pow(1.-nv,2.6)*u_rim*socket;
  float day=clamp(dot(lights,vec3(.33))*v_skin.y,0.,1.2);
  vec3 body=mix(vec3(.16,.33,.0),LIME,smoothstep(.06,.86,day));
  vec3 inside=body*(lights*v_skin.y*.86+.2)+room(reflect(-v,n),.5)*fresnel(nv,.03)*.5;
  vec3 c=mix(dark,inside,lime);
  c=mix(c,satin(RED,n,v,.24,1.,.07),red);
  color=vec4(develop(c),1.);
}`;

const MASK = `
out vec4 color;
void main(){color=vec4(1.);}`;

const EYE_VERTEX = `
${CAMERA}
layout(location=0) in vec3 a_at;
uniform mat3 u_turn;
uniform vec4 u_place;
uniform mat3 u_socket;
uniform vec3 u_centre;
uniform vec3 u_size;
out vec3 v_at,v_normal,v_eye;
void main(){
  vec3 own=u_centre+u_socket*(a_at*u_size);
  vec3 at=u_turn*own*u_place.w+u_place.xyz;
  v_normal=u_turn*(u_socket*normalize(a_at/u_size));
  v_eye=a_at;v_at=at;gl_Position=project(at);
  // The skin around an eye never cuts into it: for the depth test alone the
  // ball stands a little nearer, so its outline stays a clean oval.
  vec4 near=project(at+vec3(0.,0.,.05*u_place.w));
  gl_Position.z=near.z/near.w*gl_Position.w;
}`;

const EYE = `
${CAMERA}
${STUDIO}
uniform vec2 u_look;
uniform vec3 u_lid; // height, slope, side
uniform float u_tone;
in vec3 v_at,v_normal,v_eye;
out vec4 color;
void main(){
  ground=groundAt(u_tone);
  vec3 v=toEye(v_at),n=normalize(v_normal),e=normalize(v_eye);
  vec3 gaze=normalize(vec3(u_look.x*.62,u_look.y*.56,1.));
  float a=acos(clamp(dot(e,gaze),-1.,1.));
  float w=fwidth(a);
  float pupil=1.-smoothstep(.60-w,.60+w,a);
  vec3 spark=normalize(gaze+vec3(-.20,.27,0.));
  float glint=1.-smoothstep(.115,.115+w*1.5,acos(clamp(dot(e,spark),-1.,1.)));
  vec3 lights=ambient(n,.55);
  float under=smoothstep(-1.1,.9,e.y);
  vec3 white=vec3(1.,.90,.72)*(lights*.6+.26)*mix(1.06,.84,under);
  float ring=smoothstep(.35,.86,length(e.xy));
  white*=1.-.34*pow(ring,3.);
  vec3 black=vec3(.0035)+vec3(.012)*smoothstep(.2,.6,a);
  vec3 c=mix(white,black,pupil);
  c+=room(reflect(-v,n),.05)*fresnel(dot(n,v),.03)*mix(.6,.3,pupil);
  c=mix(c,vec3(1.),glint);
  // The lid is skin: it comes down over the eye.
  float line=u_lid.x+u_lid.y*e.x*u_lid.z;
  float lw=fwidth(e.y)*1.2;
  float lid=smoothstep(line-lw,line+lw,e.y);
  float crease=1.-smoothstep(0.,.10,abs(e.y-line));
  vec3 skin=vec3(.030,.0288,.0305)*ambient(n,.3)+room(reflect(-v,n),.6)*fresnel(dot(n,v),.03)*.7+pow(1.-clamp(dot(n,v),0.,1.),2.6)*.09;
  c*=1.-.4*(1.-lid)*smoothstep(.26,.0,line-e.y);
  c=mix(c,skin*(1.-.25*crease),lid);
  // A thin dark line where the ball meets the skin.
  float rw=fwidth(e.z);
  c=mix(COAL*.35,c,smoothstep(.30-rw,.30+rw,e.z));
  color=vec4(develop(c),1.);
}`;

const LINE_VERTEX = `
${CAMERA}
layout(location=0) in vec3 a_at;
layout(location=1) in vec3 a_normal;
uniform mat3 u_turn;
uniform vec4 u_place;
out vec3 v_at,v_normal;
void main(){vec3 at=u_turn*a_at*u_place.w+u_place.xyz;v_at=at;v_normal=u_turn*a_normal;gl_Position=project(at);}`;
const LINE = `
${CAMERA}
${STUDIO}
uniform float u_gloss;
in vec3 v_at,v_normal;
out vec4 color;
void main(){
  vec3 v=toEye(v_at),n=normalize(v_normal);
  vec3 c=vec3(.0045)+room(reflect(-v,n),.22)*fresnel(dot(n,v),.05)*u_gloss;
  color=vec4(develop(c),1.);
}`;

const LINE_STEPS = 16,
  LINE_RING = 8;

/**
 * Draws a body that its owner bends: `body.shape(pose)`, then `pose(pose)` of
 * every drawing of it. `outline` leaves out all but the shape, for a shadow.
 */
export function createManta(gl: GL, body: MantaBody, outline = false) {
  const mask = createProgram(gl, BODY, MASK),
    skin = outline ? mask : createProgram(gl, BODY, SKIN),
    eye = outline ? mask : createProgram(gl, EYE_VERTEX, EYE),
    line = outline ? mask : createProgram(gl, LINE_VERTEX, LINE);

  const bodyArray = gl.createVertexArray(),
    bodyBuffer = gl.createBuffer(),
    bodyIndex = gl.createBuffer();
  const order = bodyIndices();
  gl.bindVertexArray(bodyArray);
  gl.bindBuffer(gl.ARRAY_BUFFER, bodyBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, body.data.byteLength, gl.DYNAMIC_DRAW);
  for (const [at, size, offset] of [
    [0, 3, 0],
    [1, 3, 3],
    [2, 4, 6],
  ]) {
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, size, gl.FLOAT, false, STRIDE * 4, offset * 4);
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bodyIndex);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, order, gl.STATIC_DRAW);

  // A ball for the eyes.
  const ballArray = gl.createVertexArray(),
    ballBuffer = gl.createBuffer(),
    ballIndex = gl.createBuffer();
  const ball: number[] = [],
    ballOrder: number[] = [];
  const LAT = 22,
    LON = 48;
  for (let i = 0; i <= LAT; i++)
    for (let j = 0; j <= LON; j++) {
      const a = (i / LAT) * Math.PI,
        b = (j / LON) * Math.PI * 2;
      ball.push(
        Math.sin(a) * Math.cos(b),
        Math.sin(a) * Math.sin(b),
        Math.cos(a),
      );
      if (i < LAT && j < LON) {
        const v = i * (LON + 1) + j;
        ballOrder.push(v, v + 1, v + LON + 1, v + 1, v + LON + 2, v + LON + 1);
      }
    }
  gl.bindVertexArray(ballArray);
  gl.bindBuffer(gl.ARRAY_BUFFER, ballBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(ball), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ballIndex);
  gl.bufferData(
    gl.ELEMENT_ARRAY_BUFFER,
    new Uint16Array(ballOrder),
    gl.STATIC_DRAW,
  );

  // Two brows and a smile, drawn on the skin and re-laid with it.
  const lineArray = gl.createVertexArray(),
    lineBuffer = gl.createBuffer(),
    lineIndex = gl.createBuffer();
  const lines = new Float32Array(3 * (LINE_STEPS + 1) * LINE_RING * 6);
  const lineOrder: number[] = [];
  for (let n = 0; n < 3; n++)
    for (let i = 0; i < LINE_STEPS; i++)
      for (let j = 0; j < LINE_RING; j++) {
        const from = n * (LINE_STEPS + 1) * LINE_RING;
        const a = from + i * LINE_RING + j,
          b = from + i * LINE_RING + ((j + 1) % LINE_RING);
        lineOrder.push(a, b, a + LINE_RING, b, b + LINE_RING, a + LINE_RING);
      }
  gl.bindVertexArray(lineArray);
  gl.bindBuffer(gl.ARRAY_BUFFER, lineBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, lines.byteLength, gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, lineIndex);
  gl.bufferData(
    gl.ELEMENT_ARRAY_BUFFER,
    new Uint16Array(lineOrder),
    gl.STATIC_DRAW,
  );
  gl.bindVertexArray(null);

  const turn = new Float32Array(9);
  const eyes = new Float32Array(8);
  const sockets: { centre: number[]; frame: Float32Array }[] = [];
  let current: MantaPose | null = null;

  function layLine(
    index: number,
    curve: (t: number) => { k: number; j: number; r: number },
  ) {
    const middle: { at: number[]; normal: number[]; r: number }[] = [];
    for (let i = 0; i <= LINE_STEPS; i++) {
      const { k, j, r } = curve(i / LINE_STEPS);
      middle.push({ ...body.spot(k, j, r * 0.12), r });
    }
    let w = index * (LINE_STEPS + 1) * LINE_RING * 6;
    for (let i = 0; i <= LINE_STEPS; i++) {
      const a = middle[Math.max(0, i - 1)].at,
        b = middle[Math.min(LINE_STEPS, i + 1)].at;
      const { at, normal: n, r } = middle[i];
      const t = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
      const s = norm(cross(n, t));
      for (let j = 0; j < LINE_RING; j++) {
        const g = (j / LINE_RING) * Math.PI * 2,
          c = Math.cos(g),
          h = Math.sin(g) * 0.7;
        for (let q = 0; q < 3; q++)
          lines[w + q] = at[q] + (s[q] * c + n[q] * h) * r;
        for (let q = 0; q < 3; q++) lines[w + 3 + q] = s[q] * c + n[q] * h;
        w += 6;
      }
    }
  }

  return {
    /** Takes over the body as it is bent now and lays the face on it. */
    pose(pose: MantaPose) {
      current = pose;
      gl.bindBuffer(gl.ARRAY_BUFFER, bodyBuffer);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, body.data);
      if (outline) return;
      sockets.length = 0;
      EYES.forEach((spec, i) => {
        const { at, normal } = body.spot(spec.k, spec.j, -0.05);
        // Eyes look ahead rather than along the skin.
        const n = norm([normal[0] * 0.86, normal[1] * 0.8, normal[2] + 0.12]);
        const r = norm(cross([0, 1, 0], n)),
          u = cross(n, r);
        sockets.push({
          centre: at,
          frame: new Float32Array([...r, ...u, ...n]),
        });
        eyes.set([...at, spec.h], i * 4);
      });
      const lift = pose.brow * 0.012;
      [-1, 1].forEach((side, n) =>
        layLine(n, (t) => ({
          k: side * (0.128 + 0.122 * t),
          j:
            0.358 -
            0.036 * Math.sin(Math.PI * (0.1 + t * 0.72)) +
            0.004 * t -
            lift,
          r:
            0.029 *
            Math.pow(Math.sin(Math.PI * Math.min(1, 0.05 + t * 0.92)), 0.8),
        })),
      );
      layLine(2, (t) => ({
        k: (t - 0.5) * 0.152,
        j: 0.51 + 0.026 * pose.smile * Math.sin(Math.PI * t),
        r: 0.0155 * Math.pow(Math.sin(Math.PI * (0.04 + t * 0.92)), 0.4),
      }));
      gl.bindBuffer(gl.ARRAY_BUFFER, lineBuffer);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, lines);
    },
    draw(frame: {
      view: Float32Array;
      focus: Float32Array;
      /** Brightness of the page underneath. */
      tone: number;
      place: MantaPlace;
      /** Strength of the light along the outline. */
      rim?: number;
      flat?: Flat;
    }) {
      if (!current) return;
      const { place } = frame;
      rotation(turn, place);
      const common = (p: typeof skin) => {
        p.use();
        p.vec("u_view", 4, frame.view);
        p.vec("u_focus", 2, frame.focus);
        if (!frame.flat) p.set("u_tone", frame.tone);
        p.mat("u_turn", turn);
        p.set("u_place", place.x, place.y, place.z, place.size);
      };
      const flat = frame.flat;
      const shell = flat ? mask : skin;
      common(shell);
      shell.set("u_flat", ...flatten(flat));
      if (!flat) {
        shell.vec("u_eye", 4, eyes);
        shell.set("u_rim", frame.rim ?? 0.14);
      }
      gl.bindVertexArray(bodyArray);
      gl.drawElements(gl.TRIANGLES, order.length, gl.UNSIGNED_SHORT, 0);
      if (!flat) {
        common(eye);
        gl.bindVertexArray(ballArray);
        sockets.forEach((socket, i) => {
          const spec = EYES[i];
          eye.mat("u_socket", socket.frame);
          eye.set(
            "u_centre",
            socket.centre[0],
            socket.centre[1],
            socket.centre[2],
          );
          eye.set("u_look", current!.lookX, current!.lookY);
          eye.set("u_size", spec.w, spec.h, 0.088);
          eye.set(
            "u_lid",
            1.12 - current!.lid * 2.2,
            0.34 - current!.brow * 0.2,
            i ? 1 : -1,
          );
          gl.drawElements(gl.TRIANGLES, ballOrder.length, gl.UNSIGNED_SHORT, 0);
        });
        common(line);
        gl.bindVertexArray(lineArray);
        const each = LINE_STEPS * LINE_RING * 6;
        line.set("u_gloss", 0.85);
        gl.drawElements(gl.TRIANGLES, each * 2, gl.UNSIGNED_SHORT, 0);
        line.set("u_gloss", 0.12);
        gl.drawElements(gl.TRIANGLES, each, gl.UNSIGNED_SHORT, each * 4);
      }
      gl.bindVertexArray(null);
    },
    dispose() {
      new Set([skin, mask, eye, line]).forEach((program) => program.dispose());
      [bodyArray, ballArray, lineArray].forEach((a) => gl.deleteVertexArray(a));
      [
        bodyBuffer,
        bodyIndex,
        ballBuffer,
        ballIndex,
        lineBuffer,
        lineIndex,
      ].forEach((b) => gl.deleteBuffer(b));
    },
  };
}

function norm(v: number[]) {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
}
function cross(a: number[], b: number[]) {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

/** Own space (y up) to page space (y down), turned by yaw, pitch and roll. */
export function rotation(
  out: Float32Array,
  place: { yaw: number; pitch: number; roll: number },
) {
  const [y, p, r] = [place.yaw, place.pitch, place.roll].map(
    (degrees) => (degrees * Math.PI) / 180,
  );
  const cy = Math.cos(y),
    sy = Math.sin(y),
    cp = Math.cos(p),
    sp = Math.sin(p),
    cr = Math.cos(r),
    sr = Math.sin(r);
  const spin = (x: number, yy: number, z: number) => {
    let a = x * cy + z * sy,
      c = -x * sy + z * cy,
      b = yy;
    const b2 = b * cp - c * sp;
    c = b * sp + c * cp;
    b = b2;
    const a2 = a * cr - b * sr;
    b = a * sr + b * cr;
    a = a2;
    return [a, -b, c];
  };
  out.set([...spin(1, 0, 0), ...spin(0, 1, 0), ...spin(0, 0, 1)]);
}
