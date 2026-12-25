// Small WebGL2 layer shared by every scene. No scene graph, no dependencies.
import { keepsPicture } from "@/lib/gl-picture";

export type GL = WebGL2RenderingContext;

export function openContext(
  canvas: HTMLCanvasElement,
  options: WebGLContextAttributes = {},
): GL | null {
  return canvas.getContext("webgl2", {
    alpha: true,
    antialias: true,
    premultipliedAlpha: true,
    powerPreference: "high-performance",
    preserveDrawingBuffer: keepsPicture(),
    ...options,
  });
}

export type Program = {
  use: () => void;
  set: (name: string, ...values: number[]) => void;
  vec: (name: string, size: 1 | 2 | 3 | 4, values: Float32Array) => void;
  mat: (name: string, values: Float32Array) => void;
  int: (name: string, value: number) => void;
  dispose: () => void;
};

// Shaders compile beside the page, not in its way: a program is requested,
// and the stage waits for `compiled` before the first drawing.
type Request = { done: () => boolean; verify: () => void };
let requests: Request[] = [];

/** Settles when every program requested since the last call can be used. */
export function compiled() {
  const mine = requests;
  requests = [];
  return new Promise<void>((resolve, reject) => {
    const check = () => {
      if (!mine.every((request) => request.done()))
        return void setTimeout(check, 12);
      try {
        mine.forEach((request) => request.verify());
        resolve();
      } catch (error) {
        reject(error);
      }
    };
    check();
  });
}

export function createProgram(
  gl: GL,
  vertex: string,
  fragment: string,
): Program {
  const handle = gl.createProgram();
  if (!handle) throw new Error("Program unavailable");
  const shaders = [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ].map(([type, source]) => {
    const shader = gl.createShader(type as number);
    if (!shader) throw new Error("Shader unavailable");
    gl.shaderSource(
      shader,
      `#version 300 es\nprecision highp float;\nprecision highp int;\n${source}`,
    );
    gl.compileShader(shader);
    gl.attachShader(handle, shader);
    return shader;
  });
  gl.bindAttribLocation(handle, 0, "a_grid");
  gl.linkProgram(handle);
  const parallel = gl.getExtension("KHR_parallel_shader_compile");
  requests.push({
    done: () =>
      !parallel ||
      gl.isContextLost() ||
      gl.getProgramParameter(handle, parallel.COMPLETION_STATUS_KHR),
    verify: () => {
      if (gl.getProgramParameter(handle, gl.LINK_STATUS)) return;
      const log = [
        ...shaders.map((shader) => gl.getShaderInfoLog(shader)),
        gl.getProgramInfoLog(handle),
      ]
        .filter(Boolean)
        .join("\n");
      throw new Error(log || "Program link failed");
    },
  });
  const locations = new Map<string, WebGLUniformLocation | null>();
  const at = (name: string) => {
    if (!locations.has(name))
      locations.set(name, gl.getUniformLocation(handle, name));
    return locations.get(name) ?? null;
  };
  return {
    use: () => gl.useProgram(handle),
    set: (name, ...v) => {
      const location = at(name);
      if (v.length === 1) gl.uniform1f(location, v[0]);
      else if (v.length === 2) gl.uniform2f(location, v[0], v[1]);
      else if (v.length === 3) gl.uniform3f(location, v[0], v[1], v[2]);
      else gl.uniform4f(location, v[0], v[1], v[2], v[3]);
    },
    vec: (name, size, values) => {
      const location = at(name);
      if (size === 1) gl.uniform1fv(location, values);
      else if (size === 2) gl.uniform2fv(location, values);
      else if (size === 3) gl.uniform3fv(location, values);
      else gl.uniform4fv(location, values);
    },
    mat: (name, values) => gl.uniformMatrix3fv(at(name), false, values),
    int: (name, value) => gl.uniform1i(at(name), value),
    dispose: () => {
      shaders.forEach((shader) => gl.deleteShader(shader));
      gl.deleteProgram(handle);
    },
  };
}

/**
 * Frees a scene. When its page has just been left, Safari goes on showing that
 * page until the change begins, so the drawing has to outlive its canvas.
 */
export function release(canvas: Element | null, dispose: () => void) {
  if (!canvas || canvas.isConnected) dispose();
  else setTimeout(dispose, 2400);
}

/** A unit grid as an indexed mesh with one vec2 attribute, `a_grid`. */
export function createGrid(gl: GL, columns: number, rows: number) {
  const points = new Float32Array((columns + 1) * (rows + 1) * 2);
  let k = 0;
  for (let y = 0; y <= rows; y++)
    for (let x = 0; x <= columns; x++) {
      points[k++] = x / columns;
      points[k++] = y / rows;
    }
  const indices = new Uint16Array(columns * rows * 6);
  k = 0;
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < columns; x++) {
      const a = y * (columns + 1) + x,
        b = a + columns + 1;
      indices.set([a, b, a + 1, a + 1, b, b + 1], k);
      k += 6;
    }
  const array = gl.createVertexArray(),
    vertexBuffer = gl.createBuffer(),
    indexBuffer = gl.createBuffer();
  gl.bindVertexArray(array);
  gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, points, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
  gl.bindVertexArray(null);
  return {
    draw: (instances = 0) => {
      gl.bindVertexArray(array);
      if (instances)
        gl.drawElementsInstanced(
          gl.TRIANGLES,
          indices.length,
          gl.UNSIGNED_SHORT,
          0,
          instances,
        );
      else gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
      gl.bindVertexArray(null);
    },
    dispose: () => {
      gl.deleteVertexArray(array);
      gl.deleteBuffer(vertexBuffer);
      gl.deleteBuffer(indexBuffer);
    },
  };
}

/** Matches the drawing buffer to the element. Returns the pixel ratio in use. */
export function fitCanvas(canvas: HTMLCanvasElement, cap = 2) {
  const ratio = Math.min(window.devicePixelRatio || 1, cap);
  const width = Math.max(1, Math.round(canvas.clientWidth * ratio)),
    height = Math.max(1, Math.round(canvas.clientHeight * ratio));
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  return width / Math.max(1, canvas.clientWidth);
}

export const FULLSCREEN = `
in vec2 a_grid;
out vec2 v_uv;
void main(){v_uv=a_grid;gl_Position=vec4(a_grid*2.-1.,0.,1.);}`;
