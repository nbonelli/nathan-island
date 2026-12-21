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

export function createSkyDome(): SkyHandles {
  const uniforms = {
    uTime: { value: 0 },
    uZenith: { value: new Color("#7eb7e8") },
    uHorizon: { value: new Color("#f3d7a8") },
    uWarmBand: { value: new Color("#ffd9a0") },
  };

  const material = new ShaderMaterial({
    uniforms,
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
uniform vec3 uWarmBand;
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

void main() {
  float h = clamp(vWorldDir.y * 0.5 + 0.5, 0.0, 1.0);
  vec3 col = mix(uHorizon, uZenith, smoothstep(0.15, 0.92, h));
  col = mix(col, uWarmBand, (1.0 - smoothstep(0.0, 0.35, h)) * 0.55);

  // Soft drifting cloud puffs (stylized, not photo).
  vec2 uv = normalize(vWorldDir.xz) * (1.2 / max(0.12, vWorldDir.y + 0.35));
  uv.x += uTime * 0.012;
  float clouds = smoothstep(0.55, 0.78, noise(uv * 2.4) * 0.65 + noise(uv * 5.1 + 3.1) * 0.35);
  clouds *= smoothstep(0.08, 0.45, h) * (1.0 - smoothstep(0.7, 0.95, h));
  col = mix(col, vec3(1.0, 0.97, 0.92), clouds * 0.55);

  gl_FragColor = vec4(col, 1.0);
}
`,
  });

  const mesh = new Mesh(new SphereGeometry(118, 32, 20), material);
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.name = "sky-dome";
  return { mesh, uniforms: { uTime: uniforms.uTime } };
}
