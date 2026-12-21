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

/** Luminous ACNH daylight dome — no polar-UV streaks at the horizon. */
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

  vec3 col = mix(uHorizon, uZenith, smoothstep(0.12, 0.88, h));
  col = mix(col, vec3(0.78, 0.93, 1.0), (1.0 - smoothstep(0.0, 0.28, h)) * 0.28);

  vec3 sunDir = normalize(uSunDir);
  float sun = pow(max(0.0, dot(dir, sunDir)), 18.0);
  float glow = pow(max(0.0, dot(dir, sunDir)), 4.0);
  col += uSunHalo * (sun * 0.85 + glow * 0.18);

  // Spherical cloud UVs — no 1/y polar stretch → no vertical white bands.
  float lon = atan(dir.z, dir.x);
  float lat = asin(clamp(dir.y, -1.0, 1.0));
  vec2 uv = vec2(lon * 1.1 + uTime * 0.012, lat * 2.2 + uTime * 0.003);
  float clouds = smoothstep(0.52, 0.82, fbm(uv * 1.8) * 0.65 + fbm(uv * 3.6 + 2.7) * 0.35);
  // Fade clouds near horizon and zenith so the rim stays clean azure.
  clouds *= smoothstep(0.12, 0.38, h) * (1.0 - smoothstep(0.72, 0.95, h));
  col = mix(col, vec3(1.0, 0.99, 0.98), clouds * 0.5);

  gl_FragColor = vec4(col, 1.0);
}
`,
  });

  const mesh = new Mesh(new SphereGeometry(140, 48, 28), material);
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.name = "sky-dome";
  return { mesh, uniforms: { uTime: uniforms.uTime } };
}
