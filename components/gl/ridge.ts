import { createProgram, openContext } from "./core";

// One payment, drawn as a field of ridgelines. The payment is the lime line;
// everything around it is evidence, and evidence can be noisy.

const COLUMNS = 320;

const vertex = `
in vec2 a_grid;
uniform vec2 u_view;
uniform vec4 u_field;   // top, bottom, centre x, spread
uniform vec4 u_shape;   // swell, noise, clean, merge
uniform vec4 u_signal;  // head x, head strength, lime, lime width
uniform vec3 u_floor;   // merge y, line index of the payment, lines
uniform vec3 u_pointer; // x, y, strength
uniform float u_time;
out float v_curve;
out float v_y;
out float v_slope;
flat out float v_index;
out float v_x;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float base(float i){
  float k=i/(u_floor.z-1.);
  return mix(u_field.x,u_field.y,k*(.72+.28*k));
}
float height(float x,float i){
  float own=i-u_floor.y;
  float c=(x-u_field.z)/u_field.w;
  float wander=(noise(vec2(i*.37,u_time*.07))-.5)*.34;
  float window=exp(-pow(c-wander,2.)*1.35);
  float depth=mix(.55,1.,i/(u_floor.z-1.));
  float soft=noise(vec2(x*.0065+i*.11-u_time*.16,i*.23+u_time*.05));
  float sharp=noise(vec2(x*.021+i*3.1,u_time*.42+i*1.7));
  float spike=noise(vec2(x*.055+i*7.3,u_time*.75+i*2.3));
  float swell=u_shape.x*soft*soft*window*92.;
  float rough=u_shape.y*window*(pow(sharp,1.7)*150.+pow(spike,3.)*92.);
  float peak=exp(-pow(c*2.6,2.));
  float clean=u_shape.z*peak*mix(26.,170.,exp(-own*own*.09))*(own<.5?1.:.55);
  float head=u_signal.y*exp(-pow((x-u_signal.x)/46.,2.))*46.*exp(-own*own*1.6);
  float d=length(vec2((x-u_pointer.x)/120.,(base(i)-u_pointer.y)/90.));
  float touch=u_pointer.z*exp(-d*d)*34.*(.6+.8*sharp);
  return (swell+rough)*depth+clean+head+touch+1.5*soft;
}
float curve(float x,float i){
  float flat_=base(i);
  float y=flat_-height(x,i)*(1.-u_shape.w);
  float late=smoothstep(0.,1.,clamp(u_shape.w*1.5-.5*abs(i-u_floor.y)/u_floor.z,0.,1.));
  return mix(y,u_floor.x,late);
}
void main(){
  float i=float(gl_InstanceID);
  float x=mix(-8.,u_view.x+8.,a_grid.x);
  float y=curve(x,i);
  float slope=(curve(x+1.5,i)-curve(x-1.5,i))/3.;
  float own=1.-step(.5,abs(i-u_floor.y));
  float half_=(.6+own*u_signal.w*.5)*sqrt(1.+slope*slope)+2.;
  float bottom=base(i)+mix(26.,0.,u_shape.w);
  float py=mix(y-half_,max(y+half_,bottom),a_grid.y);
  v_curve=y;v_y=py;v_slope=slope;v_index=i;v_x=x;
  gl_Position=vec4(x/u_view.x*2.-1.,1.-py/u_view.y*2.,0.,1.);
}`;

const fragment = `
in float v_curve;
in float v_y;
in float v_slope;
flat in float v_index;
in float v_x;
uniform vec2 u_view;
uniform vec4 u_field;
uniform vec4 u_shape;
uniform vec4 u_signal;
uniform vec3 u_floor;
uniform vec3 u_ground;
uniform float u_px;
uniform float u_show;
uniform vec2 u_open; // left edge of the field, softness
uniform vec3 u_accent;
out vec4 color;
void main(){
  float d=(v_y-v_curve)/sqrt(1.+v_slope*v_slope);
  float own=1.-step(.5,abs(v_index-u_floor.y));
  float k=v_index/(u_floor.z-1.);
  float run=own*smoothstep(260.,0.,abs(v_x-u_signal.x))*u_signal.y;
  float width=mix(1.05,mix(1.4,u_signal.w,max(u_signal.z,run)),own);
  float line=1.-smoothstep(width*.5-u_px*.5,width*.5+u_px*.6,abs(d));
  float rise=clamp((u_field.y-v_curve)/260.,0.,1.);
  vec3 silver=mix(vec3(.30,.34,.355),vec3(.80,.82,.825),clamp(.25+rise*.4+k*.4,0.,1.));
  vec3 tone=mix(silver,u_accent,own*max(u_signal.z,run));
  float sides=smoothstep(u_view.x,u_view.x*.94,v_x);
  float open=smoothstep(u_open.x,u_open.x+u_open.y,v_x);
  float alive=mix(mix(.22,1.,sides),1.,own*u_signal.z)*open;
  float reveal=smoothstep(k*.7,k*.7+.3,u_show);
  float gone=mix(1.,own,smoothstep(.55,1.,u_shape.w));
  float fill=step(0.,d);
  float a=max(line*alive*reveal*gone,0.);
  float cover=max(fill*(1.-u_shape.w),a);
  vec3 c=mix(u_ground,tone,line*alive*reveal*gone);
  color=vec4(c*cover,cover);
}`;

export type RidgeFrame = {
  width: number;
  height: number;
  time: number;
  top: number;
  bottom: number;
  centre: number;
  spread: number;
  floor: number;
  swell: number;
  noise: number;
  clean: number;
  merge: number;
  head: number;
  headStrength: number;
  lime: number;
  limeWidth: number;
  show: number;
  lines?: number;
  own?: number;
  /** Where the field begins on the left, and how softly. */
  open?: [number, number];
  ground?: [number, number, number];
  accent?: [number, number, number];
  pointer?: [number, number, number];
};

export function createRidge(canvas: HTMLCanvasElement) {
  const gl = openContext(canvas, { antialias: false, depth: false });
  if (!gl) return null;
  const program = createProgram(gl, vertex, fragment);
  const array = gl.createVertexArray(),
    buffer = gl.createBuffer();
  const strip = new Float32Array((COLUMNS + 1) * 4);
  for (let i = 0; i <= COLUMNS; i++)
    strip.set([i / COLUMNS, 0, i / COLUMNS, 1], i * 4);
  gl.bindVertexArray(array);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, strip, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.clearColor(0, 0, 0, 0);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  return {
    gl,
    draw(frame: RidgeFrame) {
      const lines = frame.lines ?? 34;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT);
      program.use();
      program.set("u_view", frame.width, frame.height);
      program.set(
        "u_field",
        frame.top,
        frame.bottom,
        frame.centre,
        frame.spread,
      );
      program.set(
        "u_shape",
        frame.swell,
        frame.noise,
        frame.clean,
        frame.merge,
      );
      program.set(
        "u_signal",
        frame.head,
        frame.headStrength,
        frame.lime,
        frame.limeWidth,
      );
      program.set(
        "u_floor",
        frame.floor,
        frame.own ?? Math.round(lines * 0.72),
        lines,
      );
      program.set("u_pointer", ...(frame.pointer ?? [0, 0, 0]));
      program.set("u_ground", ...(frame.ground ?? [0.0353, 0.0471, 0.051]));
      program.set("u_accent", ...(frame.accent ?? [0.804, 1, 0]));
      program.set("u_time", frame.time);
      program.set("u_open", ...(frame.open ?? [0, frame.width * 0.1]));
      program.set("u_show", frame.show);
      program.set("u_px", frame.width / canvas.width);
      gl.bindVertexArray(array);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (COLUMNS + 1) * 2, lines);
      gl.bindVertexArray(null);
    },
    dispose() {
      gl.deleteVertexArray(array);
      gl.deleteBuffer(buffer);
      program.dispose();
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
