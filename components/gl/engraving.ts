import { createGrid, createProgram, FULLSCREEN, openContext } from "./core";
import { frameOf, place, reliefs, type MarketId, type Relief } from "./relief";

// Rails: a field of parallel lines. Value makes a line swell; land lifts it.

const MAX_POINTS = 96,
  MAX_MARKS = 12,
  FIELD = 512;

const fieldFragment = `
in vec2 v_uv;
uniform vec2 u_points[${MAX_POINTS}];
uniform vec4 u_marks[${MAX_MARKS}];
uniform int u_count;
uniform int u_marked;
uniform float u_seed;
out vec4 color;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21)+u_seed);p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float ridge(vec2 p){float a=.5,v=0.;for(int i=0;i<4;i++){v+=a*(1.-abs(2.*noise(p)-1.));p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return v;}
void main(){
  vec2 p=vec2(v_uv.x-.5,v_uv.y-.5);
  float d=1e9,s=1.;
  for(int i=0,j=u_count-1;i<u_count;j=i,i++){
    vec2 a=u_points[i],b=u_points[j],e=b-a,w=p-a;
    vec2 q=w-e*clamp(dot(w,e)/dot(e,e),0.,1.);
    d=min(d,dot(q,q));
    bvec3 c=bvec3(p.y>=a.y,p.y<b.y,e.x*w.y>e.y*w.x);
    if(all(c)||all(not(c)))s*=-1.;
  }
  float sd=-s*sqrt(d);
  float shelf=smoothstep(0.,.05,sd);
  float inland=1.-exp(-max(0.,sd)*13.);
  float h=.46*inland+(.40*ridge(p*4.6+u_seed*9.)+.07*ridge(p*13.+4.))*shelf*mix(.55,1.,inland);
  for(int i=0;i<u_marked;i++){
    vec4 m=u_marks[i];
    float r=length(p-m.xy)/m.z;
    h+=m.w*.40*exp(-r*r*1.1)*smoothstep(0.,.045,sd);
  }
  color=vec4(sd*2.,max(0.,h),0.,1.);
}`;

const railFragment = `
in vec2 v_uv;
out vec4 color;
uniform vec2 u_view;
uniform sampler2D u_from;
uniform sampler2D u_to;
uniform float u_turn;     // 0..1, wipes along the rails
uniform vec4 u_place;     // centre x, centre y, size, lift
uniform vec4 u_rail;      // gap, base width, slope, phase
uniform vec4 u_sun;       // direction xyz, night
uniform vec3 u_ink;
uniform vec4 u_fade;      // left, softness, top, softness
uniform vec2 u_sink;      // bottom, softness
uniform float u_time;
uniform float u_ink_amount;
uniform vec4 u_city;      // x, y in px, presence, pulse
uniform vec3 u_pointer;   // x, y, strength
uniform float u_way;      // 1 runs right, -1 runs left
uniform float u_reach;    // 0..1, how far the rails are drawn
// No sine here: how exact it is for large numbers depends on the GPU.
float hash(float n){n=fract(n*.1031);n*=n+33.33;n*=n+n;return fract(n);}
vec2 field(vec2 p,out float w){
  vec2 q=(p-u_place.xy)/u_place.z;
  w=smoothstep(0.,1.,clamp(u_turn*1.7-(q.x+.5)*.7,0.,1.));
  vec2 uv=clamp(q+.5,.002,.998);
  return mix(texture(u_from,uv).rg,texture(u_to,uv).rg,w);
}
void main(){
  vec2 p=vec2(v_uv.x,1.-v_uv.y)*u_view;
  float w;
  vec2 f=field(p,w);
  float e=u_place.z/360.;
  float tmp;
  float hx=field(p+vec2(e,0.),tmp).y-field(p-vec2(e,0.),tmp).y;
  float hy=field(p+vec2(0.,e),tmp).y-field(p-vec2(0.,e),tmp).y;
  vec2 slope=vec2(hx,hy)*180.;
  float swap=4.*w*(1.-w);
  vec2 toPointer=p-u_pointer.xy;
  float touch=u_pointer.z*exp(-dot(toPointer,toPointer)/9000.);
  float lift=u_place.w*(f.y*(1.-.35*swap)+touch*.22);
  float bow=9.*sin(p.x*.0042+u_rail.w)+5.*sin(p.x*.0091-u_rail.w*1.7+p.y*.002);
  float y=p.y+lift+bow*u_rail.z;
  float q=y/u_rail.x;
  float aa=fwidth(q);
  float id=floor(q);
  float d=abs(fract(q)-.5);
  vec3 n=normalize(vec3(-slope*.135,1.));
  float light=clamp(dot(n,u_sun.xyz)*1.12+.05,0.,1.);
  float land=smoothstep(-.004,.010,f.x);
  float shade=mix(1.-light,1.-light*.62,u_sun.w);
  float rail=u_rail.y;
  float inside=min(.86,.10+.84*pow(shade,1.55)+.05*f.y+.14*u_sun.w);
  float width=mix(rail,inside,land);
  // Value running along the rails.
  float lane=hash(id*1.7+3.);
  float along=u_way>0.?p.x:u_view.x-p.x;
  float run=fract(along/u_view.x*.62+lane*3.1-u_time*(.035+.045*hash(id+9.)));
  float pulse=smoothstep(0.,.10,run)*smoothstep(.16,.115,run)*step(.80,lane);
  width+=pulse*(.42*(1.-land)+.12);
  width+=touch*.25+swap*.10*land;
  float start=smoothstep(u_fade.x-u_fade.y,u_fade.x+u_fade.y,p.x+30.*(hash(id*3.1)-.5));
  start*=smoothstep(u_fade.z-u_fade.w,u_fade.z+u_fade.w,p.y+26.*(hash(floor(p.x/90.))-.5));
  start*=1.-smoothstep(u_sink.x-u_sink.y,u_sink.x+u_sink.y,p.y);
  start*=1.-smoothstep(-.03,0.,along/u_view.x-u_reach*1.66+.62*hash(id*5.3+1.));
  width*=mix(start,1.,land*.999);
  float line=(1.-smoothstep(width*.5-aa*.7,width*.5+aa*.7,d))*smoothstep(0.,.03,width);
  // Coastline keeps the silhouette crisp where the land is bright.
  float coast=1.-smoothstep(0.,1.,abs(f.x)/ (fwidth(f.x)*1.1+1e-5));
  line=max(line,coast*.42*(1.-swap));
  color=vec4(u_ink,1.)*line*u_ink_amount;
}`;

export type EngravingFrame = {
  width: number;
  height: number;
  center: [number, number];
  size: number;
  time: number;
  /** Rails outside the land. */
  fade: [number, number, number, number];
  sink?: [number, number];
  sun: { altitude: number; azimuth: number };
  ink?: [number, number, number];
  amount?: number;
  gap?: number;
  lift?: number;
  base?: number;
  pointer?: [number, number, number];
  /** Left, top, right, bottom in CSS pixels. */
  clip?: [number, number, number, number];
  /** Leave what is already printed. */
  keep?: boolean;
  /** Which way value runs along the rails. */
  way?: 1 | -1;
  /** How far the rails are drawn, from 0 to 1. */
  reach?: number;
};

export function sunVector(sun: { altitude: number; azimuth: number }) {
  const rad = Math.PI / 180;
  const night = Math.max(0, Math.min(1, (6 - sun.altitude) / 14));
  // The sun never drops below 18 degrees in the print: the relief stays legible.
  const altitude = Math.max(18, Math.min(62, sun.altitude)) * rad,
    azimuth = sun.azimuth * rad;
  return {
    night,
    vector: [
      Math.sin(azimuth) * Math.cos(altitude),
      -Math.cos(azimuth) * Math.cos(altitude),
      Math.sin(altitude),
    ] as [number, number, number],
  };
}

export function createEngraving(canvas: HTMLCanvasElement) {
  const gl = openContext(canvas, { antialias: false, depth: false });
  if (!gl) return null;
  const float =
    gl.getExtension("EXT_color_buffer_float") ??
    gl.getExtension("EXT_color_buffer_half_float");
  const field = createProgram(gl, FULLSCREEN, fieldFragment);
  const rails = createProgram(gl, FULLSCREEN, railFragment);
  const plane = createGrid(gl, 1, 1);
  const textures = new Map<MarketId, WebGLTexture>();
  // Open water: the field a country rises from.
  const blank = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, blank);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.RGBA32F,
    1,
    1,
    0,
    gl.RGBA,
    gl.FLOAT,
    new Float32Array([-1, 0, 0, 1]),
  );
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);

  const bake = (relief: Relief, seed: number) => {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    if (float) gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, FIELD, FIELD);
    else gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, FIELD, FIELD);
    for (const [key, value] of [
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ])
      gl.texParameteri(gl.TEXTURE_2D, key, value);
    const target = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, target);
    gl.framebufferTexture2D(
      gl.FRAMEBUFFER,
      gl.COLOR_ATTACHMENT0,
      gl.TEXTURE_2D,
      texture,
      0,
    );
    gl.viewport(0, 0, FIELD, FIELD);
    gl.disable(gl.BLEND);
    gl.disable(gl.SCISSOR_TEST);
    const frame = frameOf(relief);
    const points = new Float32Array(MAX_POINTS * 2),
      marks = new Float32Array(MAX_MARKS * 4);
    const count = Math.min(MAX_POINTS, relief.outline.length / 2);
    for (let i = 0; i < count; i++)
      points.set(
        place(frame, relief.outline[i * 2], relief.outline[i * 2 + 1]),
        i * 2,
      );
    relief.marks
      .slice(0, MAX_MARKS)
      .forEach(([lon, lat, r, h], i) =>
        marks.set([...place(frame, lon, lat), r / frame.span, h], i * 4),
      );
    field.use();
    field.vec("u_points", 2, points);
    field.vec("u_marks", 4, marks);
    field.int("u_count", count);
    field.int("u_marked", Math.min(MAX_MARKS, relief.marks.length));
    field.set("u_seed", seed);
    plane.draw();
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.deleteFramebuffer(target);
    return texture;
  };
  // Land is formed when it is first shown.
  const land = (id: MarketId | null) => {
    if (!id) return blank;
    let texture = textures.get(id);
    if (!texture) {
      const order = Object.keys(reliefs).indexOf(id);
      texture = bake(reliefs[id], 0.13 + order * 0.29);
      textures.set(id, texture);
    }
    return texture;
  };
  gl.clearColor(0, 0, 0, 0);
  return {
    gl,
    /** Several panels can share one sheet: clear once, then draw each clip. */
    clear() {
      gl.disable(gl.SCISSOR_TEST);
      gl.clear(gl.COLOR_BUFFER_BIT);
    },
    draw(
      from: MarketId | null,
      to: MarketId | null,
      turn: number,
      frame: EngravingFrame,
    ) {
      const sun = sunVector(frame.sun);
      const [before, after] = [land(from), land(to)];
      gl.viewport(0, 0, canvas.width, canvas.height);
      if (frame.clip) {
        const k = canvas.width / frame.width,
          [left, top, right, bottom] = frame.clip.map((v) => Math.round(v * k));
        gl.enable(gl.SCISSOR_TEST);
        gl.scissor(
          left,
          canvas.height - bottom,
          Math.max(0, right - left),
          Math.max(0, bottom - top),
        );
      } else gl.disable(gl.SCISSOR_TEST);
      if (!frame.keep) gl.clear(gl.COLOR_BUFFER_BIT);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, before);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, after);
      rails.use();
      rails.int("u_from", 0);
      rails.int("u_to", 1);
      rails.set("u_view", frame.width, frame.height);
      rails.set("u_turn", turn);
      rails.set(
        "u_place",
        frame.center[0],
        frame.center[1],
        frame.size,
        frame.lift ?? frame.size * 0.07,
      );
      rails.set(
        "u_rail",
        frame.gap ?? 6,
        frame.base ?? 0.075,
        1,
        frame.time * 0.12,
      );
      rails.set("u_sun", ...sun.vector, sun.night);
      rails.set("u_ink", ...(frame.ink ?? [0.063, 0.09, 0.098]));
      rails.set("u_fade", ...frame.fade);
      rails.set("u_sink", ...(frame.sink ?? [frame.height * 2, 1]));
      rails.set("u_time", frame.time);
      rails.set("u_ink_amount", frame.amount ?? 1);
      rails.set("u_pointer", ...(frame.pointer ?? [0, 0, 0]));
      rails.set("u_way", frame.way ?? 1);
      rails.set("u_reach", frame.reach ?? 1);
      plane.draw();
    },
    dispose() {
      textures.forEach((texture) => gl.deleteTexture(texture));
      gl.deleteTexture(blank);
      plane.dispose();
      field.dispose();
      rails.dispose();
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
