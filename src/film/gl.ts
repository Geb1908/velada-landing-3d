/**
 * Render de la película en WebGL2.
 *
 * - Mezcla entre el frame actual y el siguiente según la posición fraccionaria del scroll:
 *   el movimiento queda continuo aunque haya ~100 frames por video.
 * - El giro de la botella usa recortes (solo la columna de la botella) en una textura array,
 *   todos residentes en la GPU: girar nunca espera a que se decodifique un frame.
 * - Distorsión líquida con el cursor: un campo de velocidad a baja resolución (ping-pong)
 *   que el mouse "pinta" y se disipa; la imagen se refracta con él.
 * - Aberración cromática leve según la velocidad del scroll y la estela del cursor.
 */

const VERT = `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`

const FILM_FRAG = `#version 300 es
precision highp float;
precision highp sampler2DArray;
in vec2 vUv;
out vec4 outColor;
uniform sampler2D uA;
uniform sampler2D uB;
uniform float uMix;
uniform vec4 uRect;      // rectángulo de la imagen en uv de pantalla (x, y, w, h), y hacia abajo
uniform sampler2D uTrail;
uniform float uTrailOn;
uniform float uTrailAmt;
uniform vec3 uLight;      // luz del cursor: posición (uv, y hacia arriba) e intensidad // intensidad de la estela (0 en el hero: la botella no se deforma)
uniform float uVel;      // velocidad de scroll normalizada (-1..1)
uniform vec2 uRes;
uniform float uTime;
uniform sampler2DArray uSpin;
uniform float uSpinOn;
uniform float uSpinA;
uniform float uSpinB;
uniform float uSpinMix;
uniform vec4 uSpinCrop;  // recorte del giro en uv de imagen (x, y, w, h)
uniform sampler2D uD;     // frame que se va (pase vertical)
uniform float uDrop;      // 0–1: cuánto bajó la cámara
uniform float uDropOn;
uniform float uDropBlur;  // desenfoque vertical (velocidad del pase)
uniform float uDropDx;    // corrimiento horizontal del frame que se va (otro encuadre en pantallas angostas)

vec3 film(vec2 uv) {
  uv = clamp(uv, vec2(0.0005), vec2(0.9995));
  vec3 c = mix(texture(uA, uv).rgb, texture(uB, uv).rgb, uMix);
  if (uSpinOn > 0.5) {
    vec2 s = (uv - uSpinCrop.xy) / uSpinCrop.zw;
    if (s.x > 0.0 && s.x < 1.0 && s.y > 0.0 && s.y < 1.0) {
      vec2 e = min(s, 1.0 - s) * uSpinCrop.zw * vec2(1280.0, 720.0);
      float w = smoothstep(0.0, 10.0, min(e.x, e.y));
      vec3 a = texture(uSpin, vec3(s, uSpinA)).rgb;
      vec3 b = texture(uSpin, vec3(s, uSpinB)).rgb;
      c = mix(c, mix(a, b, uSpinMix), w);
    }
  }
  return c;
}

// Barrido vertical (whip tilt): la imagen que se va sube y se borronea, la que llega entra desde abajo
// todavía movida; se cruzan en el punto de máximo desenfoque, así nunca se ven dos imágenes nítidas.
vec3 whip(vec2 uv, float off) {
  float t = uDrop;
  float yOut = t * t * 0.42;
  float yIn = (1.0 - t) * (1.0 - t) * 0.42;
  float m = smoothstep(0.38, 0.62, t);
  vec2 a = clamp(vec2(uv.x + uDropDx, uv.y + yOut + off), vec2(0.0005), vec2(0.9995));
  vec3 c = texture(uD, a).rgb * (1.0 - m);
  if (m > 0.001) c += film(vec2(uv.x, uv.y - yIn + off)) * m;
  return c;
}
vec3 scene(vec2 uv) {
  if (uDropOn < 0.5) return film(uv);
  vec3 c = vec3(0.0);
  for (int i = -6; i <= 6; i++) c += whip(uv, float(i) * uDropBlur);
  return c / 13.0;
}

float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

void main() {
  vec2 suv = vec2(vUv.x, 1.0 - vUv.y);
  vec2 v = uTrailOn > 0.5 ? texture(uTrail, vUv).xy * uTrailAmt : vec2(0.0);
  v.y = -v.y;
  float flow = length(v);
  // Refracción: desplaza la muestra con el campo y lo curva un poco (lente de vino).
  vec2 disp = v * 0.045 + v * flow * 0.02;
  vec2 p = suv - disp;
  vec2 uv = (p - uRect.xy) / uRect.zw;
  // Estiramiento vertical leve con la velocidad del scroll.
  float sv = clamp(uVel, -1.0, 1.0);
  uv.y = 0.5 + (uv.y - 0.5) * (1.0 - abs(sv) * 0.012);
  // Aberración cromática: radial desde el centro, crece con la velocidad y la estela.
  vec2 dir = (suv - 0.5);
  float ca = abs(sv) * 0.006 + min(flow, 1.0) * 0.006;
  vec2 o = dir * ca + vec2(0.0, sv * 0.0025);
  vec3 col;
  col.r = scene(uv + o / uRect.zw).r;
  col.g = scene(uv).g;
  col.b = scene(uv - o / uRect.zw).b;
  // Brillo especular sobre la estela (superficie líquida que atrapa la luz).
  col += vec3(1.0, 0.82, 0.66) * smoothstep(0.15, 1.2, flow) * 0.06;
  // Luz del cursor (línea): un haz cálido y suave, como una linterna en el estudio oscuro.
  // Realza sobre todo los brillos del vidrio y el vino; alrededor, la sala baja apenas.
  if (uLight.z > 0.001) {
    vec2 ld = (vUv - uLight.xy) * vec2(uRes.x / uRes.y, 1.0);
    float r2 = dot(ld, ld);
    float beam = exp(-r2 / 0.05);
    float lum = dot(col, vec3(0.299, 0.587, 0.114));
    col *= mix(1.0, 0.84 + 0.16 * exp(-r2 / 0.3), uLight.z);
    col += col * beam * 0.45 * uLight.z;
    col += vec3(1.0, 0.84, 0.66) * beam * smoothstep(0.18, 0.7, lum) * 0.22 * uLight.z;
  }
  // Grano fino animado (más visible en las sombras).
  float g = hash(gl_FragCoord.xy + fract(uTime * 7.31) * 100.0) - 0.5;
  col += g * 0.035 * (1.0 - dot(col, vec3(0.333)));
  outColor = vec4(col, 1.0);
}`

const TRAIL_FRAG = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;
uniform sampler2D uPrev;
uniform vec2 uTexel;
uniform vec2 uMouse;     // uv (y hacia arriba)
uniform vec2 uMouseVel;  // uv por segundo
uniform float uAspect;
uniform float uDt;
uniform float uRadius;
void main() {
  vec2 v0 = texture(uPrev, vUv).xy;
  // Advección (el campo se transporta a sí mismo) + difusión leve.
  vec2 back = vUv - v0 * uDt * 0.35;
  vec2 v = texture(uPrev, back).xy * 0.6;
  v += (texture(uPrev, back + vec2(uTexel.x, 0.0)).xy + texture(uPrev, back - vec2(uTexel.x, 0.0)).xy +
        texture(uPrev, back + vec2(0.0, uTexel.y)).xy + texture(uPrev, back - vec2(0.0, uTexel.y)).xy) * 0.1;
  v *= exp(-uDt * 1.6);
  // Inyección del mouse: un pincel gaussiano con su velocidad.
  vec2 d = vUv - uMouse;
  d.x *= uAspect;
  float g = exp(-dot(d, d) / (uRadius * uRadius));
  v += uMouseVel * g * 0.9;
  float m = length(v);
  if (m > 1.5) v *= 1.5 / m;
  outColor = vec4(v, 0.0, 1.0);
}`

function compile(gl: WebGL2RenderingContext, type: number, src: string) {
  const s = gl.createShader(type)!
  gl.shaderSource(s, src)
  gl.compileShader(s)
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader')
  return s
}

function program(gl: WebGL2RenderingContext, frag: string) {
  const p = gl.createProgram()!
  gl.attachShader(p, compile(gl, gl.VERTEX_SHADER, VERT))
  gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, frag))
  gl.bindAttribLocation(p, 0, 'aPos')
  gl.linkProgram(p)
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'link')
  const loc = new Map<string, WebGLUniformLocation | null>()
  return {
    p,
    u(name: string) {
      if (!loc.has(name)) loc.set(name, gl.getUniformLocation(p, name))
      return loc.get(name)!
    },
  }
}

interface Slot {
  key: string
  tex: WebGLTexture
  used: number
}

export interface FilmFrame {
  key: string
  bmp: ImageBitmap
}

export interface DrawParams {
  a: FilmFrame
  b: FilmFrame
  mix: number
  /** Rectángulo de la imagen en px de canvas. */
  rect: { x: number; y: number; w: number; h: number }
  vel: number
  time: number
  dt: number
  spin?: { a: number; b: number; mix: number } | null
  mouse: { x: number; y: number; vx: number; vy: number; on: boolean }
  /** Intensidad de la estela del cursor (0–1). */
  trail: number
  /** Luz que sigue al cursor (uv con y hacia arriba, intensidad 0–1). */
  light?: { x: number; y: number; amt: number }
  /** Pase vertical desde otro frame (t 0–1, blur en uv de imagen). */
  drop?: { from: FilmFrame; t: number; blur: number; dx: number } | null
}

export class GLFilm {
  private gl: WebGL2RenderingContext
  private film: ReturnType<typeof program>
  private trail: ReturnType<typeof program> | null = null
  private slots: Slot[] = []
  private clock = 0
  private spinTex: WebGLTexture | null = null
  private spinCrop: number[] = [0, 0, 1, 1]
  private spinLayers = 0
  private spinReady = 0
  private fbo: { tex: WebGLTexture; fb: WebGLFramebuffer }[] = []
  private tw = 0
  private th = 0
  private ping = 0
  private w = 1
  private h = 1

  static create(canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl2', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: false,
      powerPreference: 'high-performance',
    })
    if (!gl) return null
    try {
      return new GLFilm(gl)
    } catch (e) {
      console.warn('[film] WebGL2 no disponible, uso 2D', e)
      return null
    }
  }

  private constructor(gl: WebGL2RenderingContext) {
    this.gl = gl
    this.film = program(gl, FILM_FRAG)
    const buf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
    for (let i = 0; i < 4; i++) this.slots.push({ key: '', tex: this.newTex(), used: 0 })
    if (gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')) {
      try {
        this.trail = program(gl, TRAIL_FRAG)
      } catch {
        this.trail = null
      }
    }
  }

  private newTex() {
    const gl = this.gl
    const t = gl.createTexture()!
    gl.bindTexture(gl.TEXTURE_2D, t)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    return t
  }

  /** Textura del frame (sube el bitmap solo si no está ya en un slot). */
  private texFor(f: FilmFrame, keep: string[]) {
    const gl = this.gl
    this.clock++
    let s = this.slots.find((x) => x.key === f.key)
    if (!s) {
      s = this.slots.filter((x) => !x.key || !keep.includes(x.key)).sort((p, q) => p.used - q.used)[0]
      gl.bindTexture(gl.TEXTURE_2D, s.tex)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, f.bmp)
      s.key = f.key
    }
    s.used = this.clock
    return s.tex
  }

  resize(w: number, h: number) {
    this.w = w
    this.h = h
    this.gl.viewport(0, 0, w, h)
    if (!this.trail) return
    const tw = Math.max(32, Math.round(w / 10))
    const th = Math.max(32, Math.round(h / 10))
    if (tw === this.tw && th === this.th) return
    this.tw = tw
    this.th = th
    const gl = this.gl
    for (const f of this.fbo) {
      gl.deleteTexture(f.tex)
      gl.deleteFramebuffer(f.fb)
    }
    this.fbo = []
    for (let i = 0; i < 2; i++) {
      const tex = this.newTex()
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, tw, th, 0, gl.RGBA, gl.HALF_FLOAT, null)
      const fb = gl.createFramebuffer()!
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb)
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0)
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, null)
        this.trail = null
        return
      }
      gl.clearColor(0, 0, 0, 1)
      gl.clear(gl.COLOR_BUFFER_BIT)
      this.fbo.push({ tex, fb })
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  }

  /** Prepara la textura array del giro (capas de w×h). crop = recorte en uv de imagen. */
  initSpin(layers: number, w: number, h: number, crop: number[]) {
    const gl = this.gl
    this.spinTex = gl.createTexture()!
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.spinTex)
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA8, w, h, layers)
    this.spinCrop = crop
    this.spinLayers = layers
  }

  spinLayer(i: number, bmp: ImageBitmap) {
    const gl = this.gl
    if (!this.spinTex) return
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.spinTex)
    gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, bmp.width, bmp.height, 1, gl.RGBA, gl.UNSIGNED_BYTE, bmp)
    this.spinReady++
  }

  get spinComplete() {
    return this.spinLayers > 0 && this.spinReady >= this.spinLayers
  }

  draw(d: DrawParams) {
    const gl = this.gl
    // 1. Campo de la estela del cursor.
    let trailTex: WebGLTexture | null = null
    if (this.trail && this.fbo.length === 2 && d.trail > 0.001) {
      const src = this.fbo[this.ping]
      const dst = this.fbo[1 - this.ping]
      gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fb)
      gl.viewport(0, 0, this.tw, this.th)
      gl.useProgram(this.trail.p)
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, src.tex)
      gl.uniform1i(this.trail.u('uPrev'), 0)
      gl.uniform2f(this.trail.u('uTexel'), 1 / this.tw, 1 / this.th)
      gl.uniform2f(this.trail.u('uMouse'), d.mouse.x, d.mouse.y)
      gl.uniform2f(this.trail.u('uMouseVel'), d.mouse.on ? d.mouse.vx : 0, d.mouse.on ? d.mouse.vy : 0)
      gl.uniform1f(this.trail.u('uAspect'), this.w / this.h)
      gl.uniform1f(this.trail.u('uDt'), d.dt)
      gl.uniform1f(this.trail.u('uRadius'), 0.06)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      gl.viewport(0, 0, this.w, this.h)
      this.ping = 1 - this.ping
      trailTex = dst.tex
    }

    // 2. Película.
    const dk = d.drop ? d.drop.from.key : ''
    const ta = this.texFor(d.a, [d.b.key, dk])
    const tb = d.b.key === d.a.key ? ta : this.texFor(d.b, [d.a.key, dk])
    const td = d.drop ? this.texFor(d.drop.from, [d.a.key, d.b.key]) : null
    const f = this.film
    gl.useProgram(f.p)
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, ta)
    gl.uniform1i(f.u('uA'), 0)
    gl.activeTexture(gl.TEXTURE1)
    gl.bindTexture(gl.TEXTURE_2D, tb)
    gl.uniform1i(f.u('uB'), 1)
    gl.uniform1f(f.u('uMix'), d.b.key === d.a.key ? 0 : d.mix)
    gl.activeTexture(gl.TEXTURE2)
    gl.bindTexture(gl.TEXTURE_2D, trailTex)
    gl.uniform1i(f.u('uTrail'), 2)
    gl.uniform1f(f.u('uTrailOn'), trailTex && d.trail > 0.001 ? 1 : 0)
    gl.uniform1f(f.u('uTrailAmt'), d.trail)
    gl.uniform3f(f.u('uLight'), d.light?.x ?? 0.5, d.light?.y ?? 0.5, d.light?.amt ?? 0)
    gl.activeTexture(gl.TEXTURE3)
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.spinTex)
    gl.uniform1i(f.u('uSpin'), 3)
    const spinOn = !!d.spin && this.spinComplete
    gl.uniform1f(f.u('uSpinOn'), spinOn ? 1 : 0)
    if (spinOn && d.spin) {
      gl.uniform1f(f.u('uSpinA'), d.spin.a)
      gl.uniform1f(f.u('uSpinB'), d.spin.b)
      gl.uniform1f(f.u('uSpinMix'), d.spin.mix)
      gl.uniform4fv(f.u('uSpinCrop'), this.spinCrop)
    }
    gl.activeTexture(gl.TEXTURE4)
    gl.bindTexture(gl.TEXTURE_2D, td)
    gl.uniform1i(f.u('uD'), 4)
    gl.uniform1f(f.u('uDropOn'), td ? 1 : 0)
    if (d.drop) {
      gl.uniform1f(f.u('uDrop'), d.drop.t)
      gl.uniform1f(f.u('uDropBlur'), d.drop.blur)
      gl.uniform1f(f.u('uDropDx'), d.drop.dx)
    }
    gl.uniform4f(f.u('uRect'), d.rect.x / this.w, d.rect.y / this.h, d.rect.w / this.w, d.rect.h / this.h)
    gl.uniform1f(f.u('uVel'), d.vel)
    gl.uniform2f(f.u('uRes'), this.w, this.h)
    gl.uniform1f(f.u('uTime'), d.time)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }

  /** Libera texturas (no se pierde el contexto: en desarrollo React monta el efecto dos veces). */
  dispose() {
    const gl = this.gl
    for (const s of this.slots) gl.deleteTexture(s.tex)
    if (this.spinTex) gl.deleteTexture(this.spinTex)
    for (const f of this.fbo) {
      gl.deleteTexture(f.tex)
      gl.deleteFramebuffer(f.fb)
    }
  }
}
