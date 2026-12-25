import { keepsPicture } from "@/lib/gl-picture";
import rig from "./rig.json";
import { rigWeights, type MantaPose } from "./motion";

// One depth-tested volume, with separate cream globes, pupils and eyelid shells.
// The approved image is the body's surface; states never exchange drawings.
const vertexSource = `
precision highp float;
attribute vec3 a_pos;
attribute vec2 a_uv;
attribute vec3 a_normal;
attribute vec3 a_left;
attribute vec3 a_right;
attribute vec3 a_tail;
attribute vec3 a_blink;
attribute float a_kind;
uniform vec3 u_fins;
uniform vec3 u_turn;
uniform vec2 u_move;
uniform float u_blink;
uniform float u_gaze;
uniform vec2 u_gaze_direction;
varying vec2 v_uv;
varying vec3 v_normal;
varying vec3 v_local;
varying float v_kind;
mat2 rotate(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
void main(){
  vec3 p=a_pos+a_left*u_fins.x+a_right*u_fins.y+a_tail*u_fins.z+a_blink*u_blink;
  if(a_kind>2.5&&a_kind<4.5){
    bool small=(a_kind>3.05&&a_kind<3.5)||a_kind>4.05;
    vec2 base=small?vec2(.0648,-.0576):vec2(.1044,-.0972);
    vec2 target=normalize(u_gaze_direction)*(small?.085:.13);
    p.xz+=(target-base)*u_gaze;
  }
  v_local=p;v_uv=a_uv;v_kind=a_kind;
  vec3 n=a_normal;
  p.xz=rotate(1.134464)*p.xz;n.xz=rotate(1.134464)*n.xz;
  p.xy=rotate(u_turn.x)*p.xy;n.xy=rotate(u_turn.x)*n.xy;
  p.yz=rotate(u_turn.y)*p.yz;n.yz=rotate(u_turn.y)*n.yz;
  p.xz=rotate(u_turn.z)*p.xz;n.xz=rotate(u_turn.z)*n.xz;
  p.x+=u_move.x;p.z+=u_move.y;
  v_normal=normalize(n);
  gl_Position=vec4(p.x/2.05,p.z/2.05,p.y/5.,1.);
}`;
const fragmentSource = `
precision highp float;
uniform sampler2D u_image;
uniform float u_blink;
varying vec2 v_uv;
varying vec3 v_normal;
varying vec3 v_local;
varying float v_kind;
float grain(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){
  vec4 color;
  if(v_kind<1.5){
    color=texture2D(u_image,v_uv);
    if(v_kind>.5)color.rgb=vec3(.774,.886,.05);
  }else if(v_kind<2.5){
    vec3 cream=texture2D(u_image,vec2(.59,.47)).rgb;
    float facing=pow(abs(normalize(v_normal).y),.55);
    color=vec4(cream*(.72+.28*facing),1.);
  }else if(v_kind<3.5){
    vec3 n=normalize(v_normal);
    float rim=pow(1.-abs(n.y),4.);
    float spec=pow(max(0.,dot(n,normalize(vec3(-.35,-.87,.35)))),80.);
    color=vec4(vec3(.018)+rim*.045+spec*.30,1.);
  }else if(v_kind<4.5){
    color=vec4(1.,1.,.98,1.);
  }else if(v_kind<8.5){
    vec2 center=vec2(.162,.2412),radius=vec2(.3564,.3996);
    if(v_kind>6.5){center=vec2(1.0404,-.1728);radius=vec2(.2304,.2556);}
    float radial=length((v_local.xz-center)/radius);
    float edge=1.-smoothstep(.99,1.035,radial);
    float noise=(grain(v_local.xz*900.)-.5)*.028;
    color=vec4(vec3(.257,.267,.250)+noise,edge);
  }else{
    color=vec4(.055,.065,.05,pow(u_blink,4.));
  }
  if(color.a<.008)discard;
  gl_FragColor=color;
}`;

type Vec3 = [number, number, number];
export type HandRig = { base: Vec3; left: Vec3; right: Vec3; tail: Vec3 };
export function projectRigHand(hand: HandRig, p: MantaPose, bank = 0): Vec3 {
  let point: Vec3 = hand.base.map(
    (x, i) =>
      x +
      hand.left[i] * p.left +
      hand.right[i] * p.right +
      hand.tail[i] * p.tail,
  ) as Vec3;
  const rotate = (a: number, b: number, r: number): [number, number] => [
    a * Math.cos(r) - b * Math.sin(r),
    a * Math.sin(r) + b * Math.cos(r),
  ];
  [point[0], point[2]] = rotate(point[0], point[2], rig.portraitRadians);
  [point[0], point[1]] = rotate(point[0], point[1], p.yaw);
  [point[1], point[2]] = rotate(point[1], point[2], p.pitch);
  [point[0], point[2]] = rotate(point[0], point[2], p.roll - bank);
  return point;
}
export function solvePaperGrip(
  hand: HandRig,
  p: MantaPose,
  width: number,
  bank = 0,
  mobile = false,
): [number, number] {
  if (p.lift <= 0) return [p.x, p.y];
  const neutral = projectRigHand(
    hand,
    { ...p, left: 0, right: 0, tail: 0, yaw: 0, pitch: 0, roll: 0 },
    bank,
  );
  const current = projectRigHand(hand, p, bank);
  const drag = (p.lift * (mobile ? width / 280 : 1) * rig.orthoScale) / width;
  return [
    neutral[0] - current[0] - (mobile ? 0 : drag),
    neutral[2] - current[2] + (mobile ? drag : 0),
  ];
}
const zero: Vec3 = [0, 0, 0];
const unit = (v: Vec3): Vec3 => {
  const d = Math.hypot(...v) || 1;
  return [v[0] / d, v[1] / d, v[2] / d];
};
function bytes(encoded: string) {
  return Uint8Array.from(atob(encoded), (c) => c.charCodeAt(0));
}

export function createRigGeometry() {
  const vertices: number[] = [],
    indices: number[] = [];
  const depthBytes = bytes(rig.depth),
    mask = bytes(rig.mask);
  const depthView = new DataView(depthBytes.buffer);
  const N = rig.grid,
    stride = N + 1,
    total = stride * stride;
  const depth = (i: number) =>
    depthView.getUint16(i * 2, true) / rig.depthScale;
  const inside = (i: number) => (mask[i >> 3] & (1 << (i & 7))) !== 0;
  const vertex = (
    p: Vec3,
    uv: [number, number],
    normal: Vec3,
    kind: number,
    l: Vec3 = zero,
    r: Vec3 = zero,
    t: Vec3 = zero,
    b: Vec3 = zero,
  ) => {
    const index = vertices.length / 21;
    vertices.push(...p, ...uv, ...normal, ...l, ...r, ...t, ...b, kind);
    return index;
  };
  const bend = (
    p: Vec3,
    hinge: [number, number],
    angle: number,
    weight: number,
  ): Vec3 => {
    const px = (hinge[0] - 0.5) * 3.6,
      pz = (0.5 - hinge[1]) * 3.6;
    const dx = p[0] - px,
      dz = p[2] - pz,
      a = angle * weight;
    return [
      px + Math.cos(a) * dx + Math.sin(a) * dz - p[0],
      -0.12 * weight * weight * Math.sin(angle),
      pz - Math.sin(a) * dx + Math.cos(a) * dz - p[2],
    ];
  };
  for (const side of [-1, 1]) {
    const offset = vertices.length / 21;
    for (let y = 0; y <= N; y++)
      for (let x = 0; x <= N; x++) {
        const u = x / N,
          v = y / N,
          index = y * stride + x;
        const p: Vec3 = [
          (u - 0.5) * 3.6,
          side * depth(index) * (side < 0 ? 1 : 0.7),
          (0.5 - v) * 3.6,
        ];
        const w = rigWeights(u, v);
        vertex(
          p,
          [u, v],
          [0, side, 0],
          side < 0 ? 0 : 1,
          bend(p, [0.35, 0.33], 0.3, w[0]),
          bend(p, [0.76, 0.64], -0.38, w[1]),
          bend(p, [0.32, 0.64], 0.26, w[2]),
        );
      }
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const i = y * stride + x;
        if (![i, i + 1, i + stride, i + stride + 1].some(inside)) continue;
        const a = offset + i,
          b = a + 1,
          c = b + stride,
          d = a + stride;
        indices.push(a, d, b, b, d, c);
      }
  }
  const sphere = (
    center: Vec3,
    scale: Vec3,
    columns: number,
    rows: number,
    kind: number,
  ) => {
    const offset = vertices.length / 21;
    for (let y = 0; y <= rows; y++) {
      const lat = -Math.PI / 2 + (Math.PI * y) / rows;
      for (let x = 0; x <= columns; x++) {
        const lon = -Math.PI + (2 * Math.PI * x) / columns;
        const n: Vec3 = [
          Math.cos(lat) * Math.sin(lon),
          -Math.cos(lat) * Math.cos(lon),
          Math.sin(lat),
        ];
        vertex(
          [
            center[0] + scale[0] * n[0],
            center[1] + scale[1] * n[1],
            center[2] + scale[2] * n[2],
          ],
          [x / columns, y / rows],
          unit([n[0] / scale[0], n[1] / scale[1], n[2] / scale[2]]),
          kind,
        );
      }
    }
    for (let y = 0; y < rows; y++)
      for (let x = 0; x < columns; x++) {
        const a = offset + y * (columns + 1) + x,
          b = a + columns + 1;
        indices.push(a, b, a + 1, a + 1, b, b + 1);
      }
  };
  for (let eyeIndex = 0; eyeIndex < rig.eyes.length; eyeIndex++) {
    const eye = rig.eyes[eyeIndex];
    const center: Vec3 = [
      (eye.u - 0.5) * 3.6,
      -eye.depth - 0.01,
      (0.5 - eye.v) * 3.6,
    ];
    sphere(center, [eye.ru * 3.6, 0.105, eye.rv * 3.6], 24, 12, 2);
    const fraction = Math.sqrt(
      Math.max(0.1, 1 - (eye.du / eye.ru) ** 2 - (eye.dv / eye.rv) ** 2),
    );
    const pupil: Vec3 = [
      center[0] + eye.du * 3.6,
      -eye.depth - 0.01 - 0.105 * fraction + 0.007,
      center[2] - eye.dv * 3.6,
    ];
    sphere(
      pupil,
      [eye.ru * 3.6 * 0.5, 0.026, eye.rv * 3.6 * 0.59],
      16,
      8,
      3 + eyeIndex * 0.1,
    );
    sphere(
      [pupil[0] - 0.042, pupil[1] - 0.027, pupil[2] + 0.062],
      [eye.ru * 0.28, 0.009, eye.rv * 0.34],
      8,
      6,
      4 + eyeIndex * 0.1,
    );
    for (const upper of [true, false]) {
      const columns = 20,
        rows = 6,
        offset = vertices.length / 21;
      for (let j = 0; j <= rows; j++) {
        const t = j / rows;
        const open = upper
          ? 1.49 + (Math.PI / 2 - 1.49) * t
          : -Math.PI / 2 + 0.08 * t;
        const closed = upper
          ? -0.026 + (Math.PI / 2 + 0.026) * t
          : -Math.PI / 2 + (Math.PI / 2 + 0.026) * t;
        for (let k = 0; k <= columns; k++) {
          const lon = -Math.PI / 2 + (Math.PI * k) / columns;
          const point = (lat: number): Vec3 => [
            center[0] + eye.ru * 3.6 * 1.035 * Math.cos(lat) * Math.sin(lon),
            -eye.depth - 0.025 - 0.21 * Math.cos(lat) * Math.cos(lon),
            center[2] + eye.rv * 3.6 * 1.035 * Math.sin(lat),
          ];
          const base = point(open),
            finish = point(closed);
          vertex(
            base,
            [k / columns, t],
            [0, -1, 0],
            5 + eyeIndex * 2 + (upper ? 0 : 1),
            zero,
            zero,
            zero,
            [finish[0] - base[0], finish[1] - base[1], finish[2] - base[2]],
          );
        }
      }
      for (let j = 0; j < rows; j++)
        for (let k = 0; k < columns; k++) {
          const a = offset + j * (columns + 1) + k,
            b = a + columns + 1;
          indices.push(a, b, a + 1, a + 1, b, b + 1);
        }
    }
    const seamStart = vertices.length / 21,
      steps = 16;
    for (let j = 0; j <= steps; j++) {
      const t = j / steps,
        xx = (t * 2 - 1) * eye.ru * 3.6 * 0.82,
        zz = -Math.sin(Math.PI * t) * eye.rv * 3.6 * 0.1;
      for (const edge of [-1, 1])
        vertex(
          [center[0] + xx, -eye.depth - 0.25, center[2] + zz + edge * 0.0045],
          [t, 0],
          [0, -1, 0],
          9 + eyeIndex,
        );
      if (j < steps) {
        const a = seamStart + j * 2;
        indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      }
    }
  }
  const handU = 0.94,
    handV = 0.78,
    handIndex = Math.round(handV * N) * stride + Math.round(handU * N);
  const handBase: Vec3 = [
    (handU - 0.5) * 3.6,
    -depth(handIndex),
    (0.5 - handV) * 3.6,
  ];
  const handWeights = rigWeights(handU, handV);
  const hand: HandRig = {
    base: handBase,
    left: bend(handBase, [0.35, 0.33], 0.3, handWeights[0]),
    right: bend(handBase, [0.76, 0.64], -0.38, handWeights[1]),
    tail: bend(handBase, [0.32, 0.64], 0.26, handWeights[2]),
  };
  return {
    vertices: new Float32Array(vertices),
    indices: new Uint16Array(indices),
    triangles: indices.length / 3,
    bodyVertices: total * 2,
    hand,
  };
}

const posters = new Map<string, Promise<HTMLImageElement>>();
function loadPoster(source: string) {
  let poster = posters.get(source);
  if (!poster) {
    poster = new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => {
        posters.delete(source);
        reject(new Error("Manta texture unavailable"));
      };
      image.src = source;
    });
    posters.set(source, poster);
  }
  return poster;
}
export async function createMantaRenderer(
  canvas: HTMLCanvasElement,
  source = "/brand/manta.webp",
) {
  const image = await loadPoster(source);
  const gl = canvas.getContext("webgl", {
    alpha: true,
    antialias: true,
    premultipliedAlpha: true,
    powerPreference: "low-power",
    preserveDrawingBuffer: keepsPicture(),
  });
  if (!gl) throw new Error("WebGL unavailable");
  const shaders: WebGLShader[] = [];
  const compile = (type: number, source: string) => {
    const shader = gl.createShader(type);
    if (!shader) throw new Error("Manta shader unavailable");
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    shaders.push(shader);
    return shader;
  };
  const program = gl.createProgram();
  if (!program) throw new Error("Manta program unavailable");
  gl.attachShader(program, compile(gl.VERTEX_SHADER, vertexSource));
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fragmentSource));
  gl.linkProgram(program);
  // The page keeps moving while the shaders compile.
  const parallel = gl.getExtension("KHR_parallel_shader_compile");
  while (
    parallel &&
    !gl.isContextLost() &&
    !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)
  )
    await new Promise((next) => setTimeout(next, 12));
  if (!gl.getProgramParameter(program, gl.LINK_STATUS))
    throw new Error(
      [...shaders.map((shader) => gl.getShaderInfoLog(shader))]
        .concat(gl.getProgramInfoLog(program))
        .filter(Boolean)
        .join("\n") || "Manta program link failed",
    );
  const geometry = createRigGeometry();
  const vertexBuffer = gl.createBuffer(),
    indexBuffer = gl.createBuffer(),
    texture = gl.createTexture();
  gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, geometry.vertices, gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, geometry.indices, gl.STATIC_DRAW);
  gl.useProgram(program);
  for (const [name, size, offset] of [
    ["a_pos", 3, 0],
    ["a_uv", 2, 12],
    ["a_normal", 3, 20],
    ["a_left", 3, 32],
    ["a_right", 3, 44],
    ["a_tail", 3, 56],
    ["a_blink", 3, 68],
    ["a_kind", 1, 80],
  ] as const) {
    const location = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, size, gl.FLOAT, false, 84, offset);
  }
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  gl.enable(gl.BLEND);
  gl.blendFuncSeparate(
    gl.SRC_ALPHA,
    gl.ONE_MINUS_SRC_ALPHA,
    gl.ONE,
    gl.ONE_MINUS_SRC_ALPHA,
  );
  const uniforms = Object.fromEntries(
    ["u_fins", "u_turn", "u_move", "u_blink", "u_gaze", "u_gaze_direction"].map(
      (name) => [name, gl.getUniformLocation(program, name)],
    ),
  );
  let disposed = false;
  let frames = 0;
  const host = canvas.closest<HTMLElement>(".manta-v3");
  canvas.dataset.mantaTriangles = String(geometry.triangles);
  return {
    triangles: geometry.triangles,
    /** Where the raised fin is for a pose, as a fraction of the canvas. */
    grip(p: MantaPose, bank = 0): [number, number] {
      const hand = projectRigHand(geometry.hand, p, bank);
      return [0.5 + hand[0] / rig.orthoScale, 0.5 - hand[2] / rig.orthoScale];
    },
    draw(
      p: MantaPose,
      gaze: [number, number] = [0.016, -0.016],
      tilt?: number,
    ) {
      if (disposed || gl.isContextLost()) return;
      const size = Math.max(
        64,
        Math.round(
          canvas.getBoundingClientRect().width * Math.min(devicePixelRatio, 2),
        ),
      );
      if (canvas.width !== size || canvas.height !== size) {
        canvas.width = size;
        canvas.height = size;
      }
      gl.viewport(0, 0, size, size);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform3f(uniforms.u_fins, p.left, p.right, p.tail);
      const compact =
        host && (host.dataset.mantaSlot !== "hero" || innerWidth < 1280);
      const bank = tilt ?? (compact ? Math.PI / 4 : 0);
      gl.uniform3f(uniforms.u_turn, p.yaw, p.pitch, p.roll - bank);
      const move = solvePaperGrip(
        geometry.hand,
        p,
        canvas.getBoundingClientRect().width,
        bank,
        host?.dataset.mantaSlot === "hero" && innerWidth < 600,
      );
      gl.uniform2f(uniforms.u_move, move[0], move[1]);
      gl.uniform1f(uniforms.u_blink, p.blink);
      gl.uniform1f(uniforms.u_gaze, p.gaze);
      gl.uniform2f(uniforms.u_gaze_direction, gaze[0], gaze[1]);
      gl.drawElements(
        gl.TRIANGLES,
        geometry.indices.length,
        gl.UNSIGNED_SHORT,
        0,
      );
      canvas.dataset.mantaFrame = String(++frames);
    },
    dispose() {
      disposed = true;
      gl.deleteBuffer(vertexBuffer);
      gl.deleteBuffer(indexBuffer);
      gl.deleteTexture(texture);
      shaders.forEach((s) => gl.deleteShader(s));
      gl.deleteProgram(program);
    },
  };
}
