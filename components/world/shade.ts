// Soft shadows on the page: what floats over it is pressed flat into a small
// picture, blurred there and laid under the objects.
import { createGrid, createProgram, FULLSCREEN, type GL } from "../gl/core";

const BLUR = `
uniform sampler2D u_from;
uniform vec2 u_move;
in vec2 v_uv;
out vec4 color;
void main(){
  float a=texture(u_from,v_uv).r*.1964;
  a+=(texture(u_from,v_uv+u_move*1.4118).r+texture(u_from,v_uv-u_move*1.4118).r)*.2969;
  a+=(texture(u_from,v_uv+u_move*3.2941).r+texture(u_from,v_uv-u_move*3.2941).r)*.0945;
  a+=(texture(u_from,v_uv+u_move*5.1765).r+texture(u_from,v_uv-u_move*5.1765).r)*.0104;
  color=vec4(a);
}`;
/** How many stretches of page, each with its own shadow colour, fit a view. */
export const BANDS = 8;
const LAY = `
uniform sampler2D u_near,u_far;
uniform float u_from[${BANDS}];
uniform vec4 u_tint[${BANDS}];
in vec2 v_uv;
out vec4 color;
void main(){
  vec4 tint=u_tint[0];
  float down=1.-v_uv.y;
  for(int i=1;i<${BANDS};i++)if(down>=u_from[i])tint=u_tint[i];
  float a=texture(u_near,v_uv).r*.42+texture(u_far,v_uv).r*.58;
  a=smoothstep(0.,1.,a)*tint.a;
  color=vec4(tint.rgb*a,a);
}`;

export type Bands = {
  /** Where each stretch begins, 0 at the top of the view and 1 at its foot. */
  from: Float32Array;
  /** Shadow colour and strength of each stretch. */
  tint: Float32Array;
};

export function createShade(gl: GL) {
  const blur = createProgram(gl, FULLSCREEN, BLUR),
    lay = createProgram(gl, FULLSCREEN, LAY),
    quad = createGrid(gl, 1, 1);
  const make = () => ({
    texture: gl.createTexture(),
    buffer: gl.createFramebuffer(),
  });
  const targets = [make(), make(), make()];
  let width = 0,
    height = 0;
  const size = (w: number, h: number) => {
    if (w === width && h === height) return;
    width = w;
    height = h;
    for (const target of targets) {
      gl.bindTexture(gl.TEXTURE_2D, target.texture);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.R8,
        w,
        h,
        0,
        gl.RED,
        gl.UNSIGNED_BYTE,
        null,
      );
      for (const [key, value] of [
        [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
        [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
        [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
        [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
      ])
        gl.texParameteri(gl.TEXTURE_2D, key, value);
      gl.bindFramebuffer(gl.FRAMEBUFFER, target.buffer);
      gl.framebufferTexture2D(
        gl.FRAMEBUFFER,
        gl.COLOR_ATTACHMENT0,
        gl.TEXTURE_2D,
        target.texture,
        0,
      );
    }
  };
  const pass = (from: number, to: number, x: number, y: number) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, targets[to].buffer);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, targets[from].texture);
    blur.use();
    blur.int("u_from", 0);
    blur.set("u_move", x / width, y / height);
    quad.draw();
  };
  return {
    /**
     * Runs `press` into the small picture, then lays the result down. `scale`
     * is how many canvas pixels one pixel of the small picture covers.
     */
    cast(
      canvas: { width: number; height: number },
      scale: number,
      bands: Bands,
      press: () => void,
    ) {
      size(
        Math.max(8, Math.round(canvas.width / scale)),
        Math.max(8, Math.round(canvas.height / scale)),
      );
      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND);
      gl.bindFramebuffer(gl.FRAMEBUFFER, targets[0].buffer);
      gl.viewport(0, 0, width, height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      press();
      pass(0, 1, 1, 0);
      pass(1, 0, 0, 1);
      pass(0, 1, 2.4, 0);
      pass(1, 2, 0, 2.4);
      pass(2, 1, 4.2, 0);
      pass(1, 2, 0, 4.2);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      lay.use();
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, targets[0].texture);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, targets[2].texture);
      lay.int("u_near", 0);
      lay.int("u_far", 1);
      lay.vec("u_from", 1, bands.from);
      lay.vec("u_tint", 4, bands.tint);
      quad.draw();
      gl.activeTexture(gl.TEXTURE0);
      gl.disable(gl.BLEND);
    },
    dispose() {
      blur.dispose();
      lay.dispose();
      quad.dispose();
      for (const target of targets) {
        gl.deleteTexture(target.texture);
        gl.deleteFramebuffer(target.buffer);
      }
    },
  };
}
