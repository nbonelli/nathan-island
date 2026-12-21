import {
  CircleGeometry,
  Color,
  Mesh,
  MeshStandardMaterial,
  type IUniform,
} from "three";
import { applyRollingWorld, type RollingUniforms } from "./rollingWorld";

export type WaterHandles = {
  mesh: Mesh;
  uniforms: { uTime: IUniform<number> };
};

function createWaterMaterial(
  uniforms: RollingUniforms,
  timeUniform: IUniform<number>,
  shallow: string,
  mid: string,
  deep: string,
  cacheTag: string,
): MeshStandardMaterial {
  const material = new MeshStandardMaterial({
    color: mid,
    roughness: 0.22,
    metalness: 0.08,
    flatShading: false,
    transparent: true,
    opacity: 0.94,
  });

  const shallowC = new Color(shallow);
  const midC = new Color(mid);
  const deepC = new Color(deep);

  applyRollingWorld(material, uniforms, { cacheKey: `water-base-${cacheTag}` });
  const prevCompile = material.onBeforeCompile.bind(material);
  const prevKey = material.customProgramCacheKey?.bind(material);
  material.onBeforeCompile = (shader, renderer) => {
    prevCompile(shader, renderer);
    if (shader.fragmentShader.includes("uShallow")) return;
    shader.uniforms.uTime = timeUniform;
    shader.uniforms.uShallow = { value: shallowC };
    shader.uniforms.uMid = { value: midC };
    shader.uniforms.uDeep = { value: deepC };

    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
uniform float uTime;
varying float vWaterDepth;
varying vec2 vWaterXZ;
varying vec3 vWaterWorld;`,
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
vWaterXZ = position.xz;
float ripple = sin(position.x * 1.55 + uTime * 1.35) * 0.04
  + sin(position.z * 1.95 - uTime * 1.05) * 0.032
  + sin((position.x + position.z) * 0.85 + uTime * 0.75) * 0.022
  + sin(position.x * 3.4 - position.z * 2.1 + uTime * 2.1) * 0.012;
transformed.y += ripple;
vWaterDepth = length(position.xz);
vWaterWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
uniform float uTime;
uniform vec3 uShallow;
uniform vec3 uMid;
uniform vec3 uDeep;
varying float vWaterDepth;
varying vec2 vWaterXZ;
varying vec3 vWaterWorld;

float waterHash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float waterNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  float a = waterHash(i);
  float b = waterHash(i + vec2(1.0, 0.0));
  float c = waterHash(i + vec2(0.0, 1.0));
  float d = waterHash(i + vec2(1.0, 1.0));
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(a, b, u.x) + (c - a) * u.y * (1.0 - u.x) + (d - b) * u.x * u.y;
}`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
float nd = clamp(vWaterDepth / 22.0, 0.0, 1.0);
vec3 waterCol = mix(uShallow, uMid, smoothstep(0.0, 0.32, nd));
waterCol = mix(waterCol, uDeep, smoothstep(0.28, 0.88, nd));

// Animated caustics in shallow band.
vec2 cauUv = vWaterXZ * 1.6 + vec2(uTime * 0.18, -uTime * 0.14);
float cau = waterNoise(cauUv) * 0.55 + waterNoise(cauUv * 2.3 + 4.1) * 0.45;
cau = smoothstep(0.35, 0.85, cau);
float shallowMask = 1.0 - smoothstep(0.05, 0.42, nd);
waterCol += vec3(0.35, 0.55, 0.45) * cau * shallowMask * 0.28;

// Dual breathing foam on wet sand rim.
float foamA = sin(vWaterXZ.x * 3.4 + uTime * 1.7) * 0.5
  + sin(vWaterXZ.y * 2.9 - uTime * 1.35) * 0.5;
float foamB = sin(vWaterXZ.x * 5.1 - uTime * 2.1) * 0.5
  + sin(vWaterXZ.y * 4.4 + uTime * 1.55) * 0.5;
float rim = 1.0 - smoothstep(0.0, 0.48, abs(nd - 0.07));
float foam = (smoothstep(0.28, 0.82, foamA) * 0.55 + smoothstep(0.4, 0.9, foamB) * 0.45)
  * rim * (0.5 + 0.5 * sin(uTime * 1.65));
waterCol = mix(waterCol, vec3(0.96, 0.99, 1.0), foam * 0.72);

// Soft sun sparkle.
vec3 viewDir = normalize(cameraPosition - vWaterWorld);
vec3 lightDir = normalize(vec3(0.45, 0.85, 0.25));
vec3 halfV = normalize(viewDir + lightDir);
float sparkle = pow(max(0.0, dot(vec3(0.0, 1.0, 0.0), halfV)), 48.0);
waterCol += vec3(1.0, 0.96, 0.85) * sparkle * 0.55;

diffuseColor.rgb = waterCol;
`,
      );
  };
  material.customProgramCacheKey = () =>
    `${prevKey?.() ?? ""}|water-v3-${cacheTag}-${shallow}-${mid}-${deep}`;
  material.needsUpdate = true;
  return material;
}

export function createOcean(
  uniforms: RollingUniforms,
  radius: number,
): WaterHandles {
  const uTime = { value: 0 };
  const material = createWaterMaterial(
    uniforms,
    uTime,
    "#6ed8d0",
    "#2f96c4",
    "#145a88",
    "ocean",
  );
  const geo = new CircleGeometry(radius, 96);
  geo.rotateX(-Math.PI / 2);
  const mesh = new Mesh(geo, material);
  mesh.position.y = -0.55;
  mesh.receiveShadow = true;
  mesh.name = "ocean";
  return { mesh, uniforms: { uTime } };
}

export function createPond(
  uniforms: RollingUniforms,
  x: number,
  z: number,
  radius: number,
): WaterHandles {
  const uTime = { value: 0 };
  const material = createWaterMaterial(
    uniforms,
    uTime,
    "#8fd9c8",
    "#4aafb0",
    "#2a7f8a",
    "pond",
  );
  const geo = new CircleGeometry(radius, 48);
  geo.rotateX(-Math.PI / 2);
  const mesh = new Mesh(geo, material);
  mesh.position.set(x, -0.12, z);
  mesh.receiveShadow = true;
  mesh.name = "pond";
  return { mesh, uniforms: { uTime } };
}
