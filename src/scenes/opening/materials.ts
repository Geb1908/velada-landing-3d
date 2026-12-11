import { AdditiveBlending, Color, DoubleSide, ShaderMaterial, Vector3, Vector4 } from 'three'

const DEEP = 'vec3(0.05, 0.004, 0.011)'
const RUBY = 'vec3(0.27, 0.018, 0.042)'

/**
 * Vino dentro de la copa: el interior completo del cáliz, recortado en el shader por un
 * plano (nivel + oleaje). Las caras de atrás que quedan a la vista hacen de superficie:
 * se calcula el punto real sobre el plano para dibujar ondas, reflejos y el borde ladrillo.
 */
export function makeWineMaterial() {
  return new ShaderMaterial({
    side: DoubleSide,
    uniforms: {
      uC: { value: new Vector3(0, -99, 0) },
      uN: { value: new Vector3(0, 1, 0) },
      uR: { value: 0.4 },
      uTime: { value: 0 },
      uImpact: { value: new Vector3() },
      uFlow: { value: 0 },
      uClick: { value: new Vector4(0, 0, 0, 99) },
      uDrop: { value: new Vector4(0, 0, 0, 99) },
      uKey: { value: new Vector3(-6, 0.6, 2.2).normalize() },
      uTop: { value: new Vector3(-0.16, 1, 0.04).normalize() },
      uCursor: { value: new Vector3(0, 0, 3) },
      uCursorOn: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vW;
      varying vec3 vNw;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vW = w.xyz;
        vNw = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * w;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uC; uniform vec3 uN; uniform float uR; uniform float uTime;
      uniform vec3 uImpact; uniform float uFlow; uniform vec4 uClick; uniform vec4 uDrop;
      uniform vec3 uKey; uniform vec3 uTop; uniform vec3 uCursor; uniform float uCursorOn;
      uniform mat4 projectionMatrix;
      varying vec3 vW; varying vec3 vNw;

      void main() {
        float side = dot(vW - uC, uN);
        if (side > 0.0) discard;
        vec3 V = normalize(cameraPosition - vW);
        // ¿El rayo de vista entra al vino por la superficie? (cámara arriba del nivel y
        // cruce del plano dentro del radio de la copa a esa altura)
        vec3 dir = normalize(vW - cameraPosition);
        float dn = dot(dir, uN);
        float tp = dot(uC - cameraPosition, uN) / (abs(dn) < 1e-4 ? 1e-4 : dn);
        vec3 P = cameraPosition + dir * tp;
        vec2 q = (P - uC).xz;
        float d = length(q) / max(uR, 1e-3);
        bool surface = dot(cameraPosition - uC, uN) > 0.0 && d < 1.0;
        vec3 col;
        if (!surface) {
          // Cuerpo del vino visto a través del vidrio.
          vec3 N = normalize(vNw);
          float ndv = abs(dot(N, V));
          float edge = pow(1.0 - ndv, 1.6);
          col = mix(${DEEP}, ${RUBY}, edge * 0.85);
          float depth = clamp(-side / 0.55, 0.0, 1.0);
          col *= mix(1.1, 0.45, depth);
          // Menisco: línea brillante justo bajo la superficie.
          col += vec3(0.55, 0.11, 0.09) * smoothstep(0.035, 0.0, -side) * 0.6;
          // Luz que atraviesa el vino desde atrás.
          col += vec3(0.42, 0.03, 0.05) * pow(max(dot(-V, uKey), 0.0), 3.0) * 0.5;
          float spec = pow(max(dot(reflect(-V, N), uKey), 0.0), 90.0);
          col += vec3(1.0, 0.86, 0.7) * spec * 0.5;
        } else {
          // Superficie: P es el punto real sobre el plano del nivel.

          // Ondas del chorro (radiales desde el impacto).
          vec2 qi = (P - uImpact).xz;
          float di = length(qi) + 1e-4;
          float k = 72.0;
          float env1 = exp(-di * 6.0) * uFlow;
          float g1 = 0.0042 * k * cos(k * di - uTime * 15.0) * env1;
          vec2 grad = (qi / di) * g1;
          // Onda del brindis (anillo que viaja desde el centro).
          float tc = uClick.w;
          vec2 qc = (P - uClick.xyz).xz;
          float dc = length(qc) + 1e-4;
          float ring = dc - tc * 0.55;
          float g2 = 0.0035 * 60.0 * cos(ring * 60.0) * exp(-ring * ring * 90.0) * exp(-tc * 1.6) * step(tc, 4.0);
          grad += (qc / dc) * g2;
          // Última gota: anillos concéntricos guiados por el scroll (reproducibles en el fotograma clave).
          float td = uDrop.w;
          vec2 qd = (P - uDrop.xyz).xz;
          float dd = length(qd) + 1e-4;
          float front = td * 0.22;
          float env3 = smoothstep(front, front - 0.06, dd) * exp(-dd * 3.5) * step(td, 6.0) * exp(-td * 0.3);
          grad += (qd / dd) * (0.0028 * 85.0 * cos(85.0 * (dd - front)) * env3);
          // Rizado fino permanente.
          grad += 0.012 * vec2(sin(P.x * 83.0 + uTime * 1.3) * cos(P.z * 71.0 - uTime), cos(P.x * 67.0 - uTime * 0.8) * sin(P.z * 89.0 + uTime * 1.1));

          vec3 N = normalize(uN - vec3(grad.x, 0.0, grad.y));
          float ndv = max(dot(N, V), 0.0);
          float fres = 0.03 + 0.97 * pow(1.0 - ndv, 5.0);
          vec3 R = reflect(-V, N);

          // Base: centro casi negro, borde ladrillo donde el vino es fino.
          vec3 base = mix(vec3(0.018, 0.0015, 0.005), vec3(0.085, 0.006, 0.015), smoothstep(0.7, 0.98, d));
          base = mix(base, vec3(0.36, 0.08, 0.06), smoothstep(0.95, 1.0, d) * 0.8);
          vec3 envc = vec3(0.025, 0.02, 0.018) + vec3(0.35, 0.27, 0.18) * pow(max(R.y, 0.0), 6.0) * 0.25;
          col = mix(base, envc, fres);
          float rt = max(dot(R, uTop), 0.0);
          // Reflejo amplio de la fuente de luz (como una ventana): las ondas lo deforman.
          envc += vec3(0.62, 0.45, 0.3) * smoothstep(0.88, 0.978, rt) * 0.15;
          float s1 = pow(rt, 900.0) * 2.2 + pow(rt, 160.0) * 0.25;
          float s2 = pow(max(dot(R, uKey), 0.0), 60.0);
          float s3 = pow(max(dot(R, normalize(uCursor - P)), 0.0), 220.0) * uCursorOn;
          col += vec3(1.0, 0.9, 0.75) * (s1 * 1.4 + s2 * 0.8 + s3 * 1.6);
        }
        // Profundidad real: la superficie tapa lo que está debajo (fondo de la copa, tallo).
        if (surface) {
          vec4 clip = projectionMatrix * viewMatrix * vec4(P, 1.0);
          gl_FragDepth = clamp(clip.z / clip.w * 0.5 + 0.5, 0.0, 1.0);
        } else {
          gl_FragDepth = gl_FragCoord.z;
        }
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
}

/** Chorro: tubo que sigue una Bézier cuadrática; visible entre la cola y la cabeza. */
export function makeStreamMaterial() {
  return new ShaderMaterial({
    uniforms: {
      uP0: { value: new Vector3() },
      uP1: { value: new Vector3() },
      uP2: { value: new Vector3() },
      uR: { value: 0.034 },
      uTime: { value: 0 },
      uHead: { value: 0 },
      uTail: { value: 0 },
      uKey: { value: new Vector3(-6, 0.6, 2.2).normalize() },
      uTop: { value: new Vector3(-0.16, 1, 0.04).normalize() },
    },
    vertexShader: /* glsl */ `
      uniform vec3 uP0; uniform vec3 uP1; uniform vec3 uP2;
      uniform float uR; uniform float uTime; uniform float uHead; uniform float uTail;
      varying vec3 vW; varying vec3 vN; varying float vT; varying float vTh;
      vec3 bez(float t) { float s = 1.0 - t; return s * s * uP0 + 2.0 * s * t * uP1 + t * t * uP2; }
      vec3 dbez(float t) { return 2.0 * (1.0 - t) * (uP1 - uP0) + 2.0 * t * (uP2 - uP1); }
      void main() {
        float t = 0.5 - position.y;
        float th = atan(position.x, position.z);
        vec3 c = bez(t);
        vec3 T = normalize(dbez(t));
        vec3 sd = normalize(cross(T, vec3(0.0, 0.0, 1.0)));
        vec3 B = cross(sd, T);
        // Se afina al caer (acelera) y ondula.
        float r = uR * mix(1.0, 0.55, t);
        r *= 1.0 + 0.13 * sin(t * 38.0 - uTime * 19.0) + 0.05 * sin(th * 3.0 + uTime * 7.0 + t * 20.0);
        r *= mix(0.55, 1.0, smoothstep(0.0, 0.05, uHead - t));
        r *= mix(0.15, 1.0, smoothstep(0.0, 0.22, t - uTail));
        vec3 n = sd * cos(th) + B * sin(th);
        vec3 p = c + n * r;
        vW = p; vN = n; vT = t; vTh = th;
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime; uniform float uHead; uniform float uTail;
      uniform vec3 uKey; uniform vec3 uTop;
      varying vec3 vW; varying vec3 vN; varying float vT; varying float vTh;
      void main() {
        if (vT > uHead || vT < uTail) discard;
        vec3 V = normalize(cameraPosition - vW);
        vec3 N = normalize(vN);
        float ndv = max(dot(N, V), 0.0);
        vec3 col = mix(vec3(0.4, 0.03, 0.06), vec3(0.08, 0.005, 0.014), pow(ndv, 0.6));
        vec3 R = reflect(-V, N);
        float spec = pow(max(dot(R, uKey), 0.0), 40.0) + pow(max(dot(R, uTop), 0.0), 60.0) * 0.8;
        float streak = pow(max(0.0, sin(vT * 70.0 - uTime * 28.0 + vTh * 1.5)), 10.0);
        col += vec3(1.0, 0.86, 0.72) * spec * 1.1;
        col += vec3(0.9, 0.35, 0.3) * streak * 0.25 * (1.0 - ndv);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
}

/** Haz de luz: lámina aditiva con caída gaussiana y polvo de luz. */
export function makeShaftMaterial(color = '#f3d6a6') {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    side: DoubleSide,
    uniforms: { uTime: { value: 0 }, uOpacity: { value: 0.22 }, uColor: { value: new Color(color) } },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime; uniform float uOpacity; uniform vec3 uColor;
      varying vec2 vUv;
      void main() {
        float x = (vUv.x - 0.5) * 2.0;
        float width = mix(0.35, 1.0, vUv.y);
        float core = exp(-pow(x / width, 2.0) * 3.0);
        float along = smoothstep(0.0, 0.35, vUv.y) * smoothstep(1.0, 0.75, vUv.y);
        float flicker = 0.85 + 0.15 * sin(uTime * 0.7 + vUv.y * 6.0) * sin(uTime * 0.43 + x * 3.0);
        float a = core * along * flicker * uOpacity;
        gl_FragColor = vec4(uColor * a, a);
      }
    `,
  })
}
