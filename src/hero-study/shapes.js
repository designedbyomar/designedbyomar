// One point per tile. Sample the existing responsive portrait in its CSS
// object-fit: contain, bottom-center frame. All coordinates use a unit square.
const vertex = `#version 300 es
precision highp float;
uniform sampler2D photo;
uniform vec2 extent;
uniform float size, time, pulse, light;
uniform vec3 blue, pink, red, pointer;
out vec4 ink;
flat out float form;
out float angle;
float hash(float p) { return fract(sin(p * 77.29 + 9.0) * 43758.5453); }

void main() {
  float id = float(gl_VertexID);
  vec2 grid = vec2(mod(id, 58.), floor(id / 58.));
  vec2 p = (grid + 0.5) / 58.;
  vec2 uv = (p - vec2(0.5, 1.0)) / extent + vec2(0.5, 1.0);
  vec4 sampleColor = textureLod(photo, uv, 1.);
  if (any(lessThan(uv, vec2(0.))) || any(greaterThan(uv, vec2(1.)))) sampleColor = vec4(0.);
  float r = hash(id), s = hash(id + 4113.), z = hash(id + 8231.);
  float side = sign(p.x - 0.5);
  float contour = p.y + 0.29 * (p.x - 0.5);
  float melt = smoothstep(0.44, 0.76, contour + (s - 0.5) * 0.15);
  float solid = smoothstep(0.0, 0.85, sampleColor.a);
  float trail = 1.0 - solid;
  float rim = abs(p.x - .5);
  float scatter = smoothstep(.24, .76, p.y) * (1. - smoothstep(.78,.99,p.y));
  float weight = mix(scatter * (1. - smoothstep(.26,.44,rim)) * step(.52,r), melt, solid);
  float falloff = (1. - smoothstep(.74, .99, p.y + s * .05));
  float opacity = weight * falloff;
  float unfold = 1. - smoothstep(0., 1., pulse);
  float wave = sin(3.14159 * clamp(pulse * 1.7 - length(p - .5), 0., 1.));
  float drift = sin(time * 1.3 + r * 6.28 + p.x * 4.);
  vec2 offset = vec2(side * s, z - .5);
  p += offset * (trail * .055 + melt * melt * .022 + unfold * .14);
  p.y += (trail + melt * .22) * drift * .014;
  vec2 delta = p - pointer.xy;
  float near = (1. - smoothstep(.0,.24,length(delta))) * pointer.z;
  p += delta * near * (0.42 + z) + offset * wave * .052;
  vec3 pigment = mix(blue, mix(red, pink, r*.4), smoothstep(.4, .68, p.x + .16 * (z - .5)));
  vec3 tone = mix(sampleColor.rgb * 1.65, pigment, mix(.60,.96,light) * (.62 + z * .38));
  vec3 rgb = mix(pigment, tone, solid);
  rgb = mix(rgb, vec3(1.), step(.92,z) * .56 * (1. - light));
  ink = vec4(rgb, opacity * mix(.48 + .52 * s, 1., solid) * (1. - smoothstep(.43,.49,abs(p.x-.5))));
  angle = (s - .5) * (trail + melt * .34 + near + wave) * 2.5 + drift * .13;
  form = floor(hash(id + 555.) * 4.);
  gl_Position = vec4(2. * p.x - 1., 1. - p.y * 2., 0., 1.);
  gl_PointSize = max(1., size / 58. * (1. + .7 * near) *
    mix(.46 + .97*z + step(.935,z)*1.38, 1.28 - .4*r, solid) * sqrt(weight));
  if (opacity < .015) gl_Position.x = 3.;
}`;

const fragment = `#version 300 es
precision highp float;
in vec4 ink;
flat in float form;
in float angle;
out vec4 color;
void main() {
  float c = cos(angle), s = sin(angle);
  vec2 q = mat2(c,-s,s,c) * (gl_PointCoord - .5);
  float d = max(abs(q.x),abs(q.y)) - .395;
  if (form < 1.) d = length(q) - .42;
  else if (form < 2.) d = max(abs(q.x)*.86 - q.y*.5 - .21, q.y - .33);
  else if (form < 3.) {
    float radius = q.x * q.y < 0. ? .38 : .015;
    vec2 a = abs(q) - .395 + radius;
    d = min(max(a.x,a.y),0.) + length(max(a,0.)) - radius;
  }
  float aa = max(fwidth(d), .001);
  color = vec4(ink.rgb, ink.a * (1. - smoothstep(-aa*.5, aa*.5, d)));
}`;

export function createShapes({ canvas, image, palette, theme, still }) {
  const gl = canvas.getContext('webgl2', { antialias: false, depth: false, powerPreference: 'low-power' });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  gl.useProgram(program);
  const uniform = name => gl.getUniformLocation(program, name);
  const clock = uniform('time'), pointer = uniform('pointer'), size = uniform('size'), pulse = uniform('pulse');
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
  gl.generateMipmap(gl.TEXTURE_2D);
  const aspect = image.naturalWidth / image.naturalHeight;
  gl.uniform2f(uniform('extent'), Math.min(.88, .94 * aspect), Math.min(.94, .88 / aspect));
  gl.uniform1f(uniform('light'), theme === 'light' ? 1 : 0);
  ['blue', 'pink', 'red'].forEach(name => {
    const rgb = palette[name].slice(1).match(/../g).map(pair => parseInt(pair, 16) / 255);
    gl.uniform3fv(uniform(name), rgb);
  });
  gl.enable(gl.BLEND);
  gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  let start = performance.now() / 1000;
  return {
    pulse() { start = performance.now() / 1000; },
    draw(t, cursor) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(clock, t);
      gl.uniform1f(pulse, still ? 1 : Math.min(1, (t - start) / .96));
      gl.uniform1f(size, canvas.width);
      gl.uniform3f(pointer, cursor.x, cursor.y, cursor.amount);
      gl.drawArrays(gl.POINTS, 0, 58 * 58);
    },
    dispose() {
      gl.deleteTexture(texture);
      gl.deleteProgram(program);
    },
  };
}
