import {
  BackSide,
  Color,
  Mesh,
  ShaderMaterial,
  SphereGeometry,
  type IUniform,
} from "three";

export type SkyHandles = {
  mesh: Mesh;
  uniforms: {
    uTime: IUniform<number>;
  };
};

/** True luminous ACNH daylight dome — azure zenith, soft horizon, drifting clouds. */
export function createSkyDome(): SkyHandles {
  const uniforms = {
    uTime: { value: 0 },
    uZenith: { value: new Color("#4fa8f5") },
    uHorizon: { value: new Color("#c6ecff") },
    uSunHalo: { value: new Color("#ffe8b8") },
  };

  const material = new ShaderMaterial({
    uniforms: {
      uTime: uniforms.uTime,
      uZenith: uniforms.uZenith,
      uHorizon: uniforms.uHorizon,
      uSunHalo: uniforms.uSunHalo,
      uSunDir: { value: { x: 0.55, y: 0.72, z: 0.38 } },
    },
    side: BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: /* glsl */ `
varying vec3 vWorldDir;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorldDir = normalize(world.xyz);
  gl_Position = projectionMatrix * viewMatrix * world;
}
`,
    fragmentShader: /* glsl */ `
uniform float uTime;
uniform vec3 uZenith;
uniform vec3 uHorizon;
uniform vec3 uSunHalo;
uniform vec3 uSunDir;
varying vec3 vWorldDir;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(a, b, u.x) + (c - a) * u.y * (1.0 - u.x) + (d - b) * u.x * u.y;
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p *= 2.05;
    a *= 0.5;
  }
  return v;
}

void main() {
  vec3 dir = normalize(vWorldDir);
  float h = clamp(dir.y * 0.5 + 0.5, 0.0, 1.0);

  // Azure zenith → soft cyan horizon (no beige wash).
  vec3 col = mix(uHorizon, uZenith, smoothstep(0.12, 0.88, h));
  col = mix(col, vec3(0.78, 0.93, 1.0), (1.0 - smoothstep(0.0, 0.28, h)) * 0.35);

  // Warm sun halo (subtle, ACNH daylight).
  vec3 sunDir = normalize(uSunDir);
  float sun = pow(max(0.0, dot(dir, sunDir)), 18.0);
  float glow = pow(max(0.0, dot(dir, sunDir)), 4.0);
  col += uSunHalo * (sun * 0.85 + glow * 0.18);

  // Soft white drifting clouds.
  vec2 uv = normalize(dir.xz) * (1.35 / max(0.1, dir.y + 0.32));
  uv.x += uTime * 0.011;
  uv.y += uTime * 0.004;
  float clouds = smoothstep(0.48, 0.78, fbm(uv * 2.1) * 0.7 + fbm(uv * 4.6 + 2.7) * 0.35);
  clouds *= smoothstep(0.06, 0.42, h) * (1.0 - smoothstep(0.68, 0.96, h));
  col = mix(col, vec3(1.0, 0.99, 0.98), clouds * 0.62);

  gl_FragColor = vec4(col, 1.0);
}
`,
  });

  const mesh = new Mesh(new SphereGeometry(118, 40, 24), material);
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.name = "sky-dome";
  return { mesh, uniforms: { uTime: uniforms.uTime } };
}
