import {
  CircleGeometry,
  Color,
  Mesh,
  MeshStandardMaterial,
  type IUniform,
} from "three";
import { BEACH_RADIUS } from "./constants";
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
  shoreRadius: number,
  isOcean: boolean,
  cacheTag: string,
): MeshStandardMaterial {
  const material = new MeshStandardMaterial({
    color: "#ffffff",
    roughness: 0.55,
    metalness: 0.0,
    flatShading: false,
    transparent: true,
    opacity: 0.96,
  });

  const shallowC = new Color(shallow);
  const midC = new Color(mid);
  const deepC = new Color(deep);

  applyRollingWorld(material, uniforms, { cacheKey: `water-base-${cacheTag}` });
  const prevCompile = material.onBeforeCompile.bind(material);
  const prevKey = material.customProgramCacheKey?.bind(material);
  material.onBeforeCompile = (shader, renderer) => {
    prevCompile(shader, renderer);
    if (shader.fragmentShader.includes("uShoreRadius")) return;
    shader.uniforms.uTime = timeUniform;
    shader.uniforms.uShallow = { value: shallowC };
    shader.uniforms.uMid = { value: midC };
    shader.uniforms.uDeep = { value: deepC };
    shader.uniforms.uShoreRadius = { value: shoreRadius };
    shader.uniforms.uIsOcean = { value: isOcean ? 1.0 : 0.0 };

    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
uniform float uTime;
varying float vWaterRadial;
varying vec2 vWaterXZ;
varying vec3 vWaterWorld;`,
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
vWaterXZ = position.xz;
float ripple = sin(position.x * 1.15 + uTime * 1.45) * 0.045
  + sin(position.z * 1.45 - uTime * 1.15) * 0.038
  + sin((position.x + position.z) * 0.72 + uTime * 0.85) * 0.028
  + sin(position.x * 2.8 - position.z * 2.2 + uTime * 2.1) * 0.014;
transformed.y += ripple;
vWaterRadial = length(position.xz);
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
uniform float uShoreRadius;
uniform float uIsOcean;
varying float vWaterRadial;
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
// Distance from shoreline: outward from BEACH_RADIUS for ocean, inward from pond rim for pond
float distFromShore = uIsOcean > 0.5
  ? max(0.0, vWaterRadial - (uShoreRadius - 1.2))
  : max(0.0, uShoreRadius - vWaterRadial);
float depthT = uIsOcean > 0.5
  ? clamp(distFromShore / 22.0, 0.0, 1.0)
  : clamp(distFromShore / max(0.1, uShoreRadius), 0.0, 1.0);

// Vibrant ACNH turquoise -> sunlit cerulean -> deep cobalt gradient
vec3 waterCol = mix(uShallow, uMid, smoothstep(0.0, 0.30, depthT));
waterCol = mix(waterCol, uDeep, smoothstep(0.28, 0.86, depthT));

// Animated sunlit underwater caustics in turquoise shallows
vec2 cauUv = vWaterXZ * 0.65 + vec2(uTime * 0.22, -uTime * 0.16);
float cauA = waterNoise(cauUv * 2.2);
float cauB = waterNoise(cauUv * 3.8 + vec2(3.7, -2.1) - uTime * 0.25);
float caustics = smoothstep(0.52, 0.86, cauA * 0.55 + cauB * 0.45);
float shallowMask = 1.0 - smoothstep(0.04, 0.42, depthT);
waterCol += vec3(0.32, 0.58, 0.54) * caustics * shallowMask * 0.36;

// Stylized ACNH rolling wave-crest bands across open water
float waveNoise = waterNoise(vWaterXZ * 0.45 + vec2(uTime * 0.15, -uTime * 0.12));
float waveCrest = smoothstep(0.68, 0.92, sin(vWaterXZ.y * 0.95 + vWaterXZ.x * 0.35 - uTime * 1.45 + waveNoise * 2.6) * 0.5 + 0.5);
waterCol = mix(waterCol, vec3(0.76, 0.95, 1.0), waveCrest * 0.16);

// Crisp animated white seafoam ring gently lapping along the beach & pier!
float lapPhase = sin(distFromShore * 2.4 - uTime * 2.3 + waveNoise * 2.2);
float foamBand1 = smoothstep(0.52, 0.88, lapPhase) * (1.0 - smoothstep(0.0, 3.6, distFromShore));
float foamEdge = (1.0 - smoothstep(0.0, 1.45, distFromShore)) * (0.68 + 0.32 * sin(vWaterRadial * 4.0 - uTime * 2.8 + waveNoise * 4.0));
float foam = clamp(foamBand1 * 0.65 + foamEdge * 0.88, 0.0, 1.0);
waterCol = mix(waterCol, vec3(0.97, 0.995, 1.0), foam * 0.86);

// Sunlit ACNH specular wave shimmer sparkles
vec3 viewDir = normalize(cameraPosition - vWaterWorld);
vec3 lightDir = normalize(vec3(0.45, 0.82, 0.32));
vec3 halfV = normalize(viewDir + lightDir);
float sparkle = pow(max(0.0, dot(vec3(0.0, 1.0, 0.0), halfV)), 42.0);
float glintNoise = smoothstep(0.62, 0.92, waterNoise(vWaterXZ * 1.8 + vec2(uTime * 0.7, -uTime * 0.5)));
waterCol += vec3(1.0, 0.98, 0.88) * (sparkle * 0.52 + glintNoise * 0.14);

diffuseColor.rgb = waterCol * 1.85;
`,
      );
  };
  material.customProgramCacheKey = () =>
    `${prevKey?.() ?? ""}|water-v4-${cacheTag}-${shallow}-${mid}-${deep}`;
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
    "#7df2e6",
    "#36c2ee",
    "#1f9ae0",
    BEACH_RADIUS,
    true,
    "ocean",
  );
  const geo = new CircleGeometry(radius, 96);
  geo.rotateX(-Math.PI / 2);
  const mesh = new Mesh(geo, material);
  mesh.position.y = -0.52;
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
    "#6be0d4",
    "#2ca6bc",
    "#1d7490",
    radius,
    false,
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
