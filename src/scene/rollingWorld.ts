import type { Material, WebGLProgramParametersWithUniforms } from "three";

export type RollingUniforms = {
  uCurvature: { value: number };
  uCurvatureEnabled: { value: number };
  uTime: { value: number };
  uWind: { value: number };
};

const PROJECT_VERTEX = /* glsl */ `
vec4 mvPosition = vec4( transformed, 1.0 );

#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif

#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif

vec4 rollingWorldPosition = modelMatrix * mvPosition;
float rollingDist = length( rollingWorldPosition.xz - cameraPosition.xz );
rollingWorldPosition.y -= uCurvatureEnabled * uCurvature * rollingDist * rollingDist;
mvPosition = viewMatrix * rollingWorldPosition;
gl_Position = projectionMatrix * mvPosition;
`;

const WIND_BEGIN = /* glsl */ `
transformed += vec3(
  sin(uTime * 1.35 + transformed.y * 1.8 + transformed.x * 0.4) * uWind * max(0.0, transformed.y) * 0.55,
  0.0,
  cos(uTime * 1.15 + transformed.y * 1.5 + transformed.z * 0.35) * uWind * max(0.0, transformed.y) * 0.4
);
`;

export function createRollingUniforms(): RollingUniforms {
  return {
    uCurvature: { value: 0.00185 },
    uCurvatureEnabled: { value: 1 },
    uTime: { value: 0 },
    uWind: { value: 0.22 },
  };
}

export function applyRollingWorld(
  material: Material,
  uniforms: RollingUniforms,
  options?: { wind?: boolean; cacheKey?: string },
): void {
  const withWind = options?.wind === true;
  const cacheKey = options?.cacheKey ?? (withWind ? "rolling-wind-v1" : "rolling-world-v1");

  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms) => {
    shader.uniforms.uCurvature = uniforms.uCurvature;
    shader.uniforms.uCurvatureEnabled = uniforms.uCurvatureEnabled;
    if (withWind) {
      shader.uniforms.uTime = uniforms.uTime;
      shader.uniforms.uWind = uniforms.uWind;
    }

    const commonExtras = withWind
      ? `#include <common>
uniform float uCurvature;
uniform float uCurvatureEnabled;
uniform float uTime;
uniform float uWind;`
      : `#include <common>
uniform float uCurvature;
uniform float uCurvatureEnabled;`;

    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", commonExtras)
      .replace("#include <project_vertex>", PROJECT_VERTEX);

    if (withWind) {
      shader.vertexShader = shader.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
${WIND_BEGIN}`,
      );
    }
  };
  material.customProgramCacheKey = () => cacheKey;
  material.needsUpdate = true;
}

export function setRollingWorldEnabled(
  uniforms: RollingUniforms,
  enabled: boolean,
): void {
  uniforms.uCurvatureEnabled.value = enabled ? 1 : 0;
}
