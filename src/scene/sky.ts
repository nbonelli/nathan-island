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

/** Luminous ACNH daylight dome — vibrant azure zenith and soft cumulus clouds. */
export function createSkyDome(): SkyHandles {
  const uniforms = {
    uTime: { value: 0 },
    uZenith: { value: new Color("#2e92f2") },
    uHorizon: { value: new Color("#a8e2ff") },
    uSunHalo: { value: new Color("#fff2cc") },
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

  vec3 col = mix(uHorizon, uZenith, smoothstep(0.10, 0.85, h));

  vec3 sunDir = normalize(uSunDir);
  float sun = pow(max(0.0, dot(dir, sunDir)), 20.0);
  float glow = pow(max(0.0, dot(dir, sunDir)), 4.0);
  col += uSunHalo * (sun * 0.75 + glow * 0.14);

  float lon = atan(dir.z, dir.x);
  float lat = asin(clamp(dir.y, -1.0, 1.0));
  vec2 uv = vec2(lon * 1.1 + uTime * 0.012, lat * 2.2 + uTime * 0.003);
  float clouds = smoothstep(0.50, 0.80, fbm(uv * 1.8) * 0.65 + fbm(uv * 3.6 + 2.7) * 0.35);
  clouds *= smoothstep(0.14, 0.40, h) * (1.0 - smoothstep(0.74, 0.96, h));
  col = mix(col, vec3(1.0, 0.995, 0.985), clouds * 0.55);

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
