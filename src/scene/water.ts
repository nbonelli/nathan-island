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
): MeshStandardMaterial {
  const material = new MeshStandardMaterial({
    color: mid,
    roughness: 0.28,
    metalness: 0.04,
    flatShading: false,
    transparent: true,
    opacity: 0.92,
  });

  const shallowC = new Color(shallow);
  const midC = new Color(mid);
  const deepC = new Color(deep);

  applyRollingWorld(material, uniforms);
  const prevCompile = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    prevCompile?.(shader, renderer);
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
varying vec2 vWaterXZ;`,
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
vWaterXZ = position.xz;
float ripple = sin(position.x * 1.7 + uTime * 1.4) * 0.035
  + sin(position.z * 2.1 - uTime * 1.1) * 0.028
  + sin((position.x + position.z) * 0.9 + uTime * 0.7) * 0.02;
transformed.y += ripple;
vWaterDepth = length(position.xz);`,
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
varying vec2 vWaterXZ;`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
float nd = clamp(vWaterDepth / 18.0, 0.0, 1.0);
vec3 waterCol = mix(uShallow, uMid, smoothstep(0.0, 0.35, nd));
waterCol = mix(waterCol, uDeep, smoothstep(0.35, 0.9, nd));
float foam = sin(vWaterXZ.x * 3.2 + uTime * 1.6) * 0.5
  + sin(vWaterXZ.y * 2.7 - uTime * 1.3) * 0.5;
float rim = 1.0 - smoothstep(0.0, 0.55, abs(nd - 0.08));
foam = smoothstep(0.35, 0.85, foam) * rim * (0.55 + 0.45 * sin(uTime * 1.8));
diffuseColor.rgb = mix(waterCol, vec3(0.95, 0.98, 1.0), foam * 0.65);
`,
      );
  };
  material.customProgramCacheKey = () =>
    `rolling-water-v1-${shallow}-${mid}-${deep}`;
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
    "#7fd0d8",
    "#3f9fc0",
    "#1f6f98",
  );
  const geo = new CircleGeometry(radius, 72);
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
  );
  const geo = new CircleGeometry(radius, 40);
  geo.rotateX(-Math.PI / 2);
  const mesh = new Mesh(geo, material);
  mesh.position.set(x, -0.12, z);
  mesh.receiveShadow = true;
  mesh.name = "pond";
  return { mesh, uniforms: { uTime } };
}
