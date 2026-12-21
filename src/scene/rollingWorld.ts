import type { Material, WebGLProgramParametersWithUniforms } from "three";

export type RollingUniforms = {
  uCurvature: { value: number };
  uCurvatureEnabled: { value: number };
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

export function createRollingUniforms(): RollingUniforms {
  return {
    uCurvature: { value: 0.00185 },
    uCurvatureEnabled: { value: 1 },
  };
}

export function applyRollingWorld(
  material: Material,
  uniforms: RollingUniforms,
): void {
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms) => {
    shader.uniforms.uCurvature = uniforms.uCurvature;
    shader.uniforms.uCurvatureEnabled = uniforms.uCurvatureEnabled;
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
uniform float uCurvature;
uniform float uCurvatureEnabled;`,
      )
      .replace("#include <project_vertex>", PROJECT_VERTEX);
  };
  material.customProgramCacheKey = () => "rolling-world-v1";
  material.needsUpdate = true;
}

export function setRollingWorldEnabled(
  uniforms: RollingUniforms,
  enabled: boolean,
): void {
  uniforms.uCurvatureEnabled.value = enabled ? 1 : 0;
}
