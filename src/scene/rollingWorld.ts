import type { Material, WebGLProgramParametersWithUniforms } from "three";

export type RollingUniforms = {
  uCurvature: { value: number };
  uCurvatureEnabled: { value: number };
  uTime: { value: number };
  uWind: { value: number };
};

/** Same cylindrical drop for every mesh — world XZ distance from camera. */
export const ROLLING_PROJECT_VERTEX = /* glsl */ `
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

export const ROLLING_WIND_BEGIN = /* glsl */ `
#ifdef USE_INSTANCING
float windOX = instanceMatrix[3][0];
float windOZ = instanceMatrix[3][2];
float windOY = instanceMatrix[3][1];
#else
float windOX = modelMatrix[3][0];
float windOZ = modelMatrix[3][2];
float windOY = modelMatrix[3][1];
#endif
// Height above the object's own base keeps whole canopies swaying together.
float windH = max(0.0, transformed.y + windOY);
float windPhase = windOX * 0.38 + windOZ * 0.27;
float gust = 0.75 + 0.25 * sin(uTime * 0.45 + windOX * 0.07 - windOZ * 0.05);
transformed += vec3(
  (sin(uTime * 1.35 + windPhase) * 0.7 + sin(uTime * 2.6 + windPhase * 1.7 + transformed.y * 1.2) * 0.3) * uWind * windH * 0.7 * gust + sin(uTime * 0.6 + windOX * 0.15) * uWind * windH * 0.22,
  0.0,
  (cos(uTime * 1.1 + windPhase * 1.2) * 0.75 + sin(uTime * 2.3 + windPhase) * 0.25) * uWind * windH * 0.42 * gust
);
`;

let rollingId = 0;

export function createRollingUniforms(): RollingUniforms {
  return {
    uCurvature: { value: 0.0054 },
    uCurvatureEnabled: { value: 1 },
    uTime: { value: 0 },
    uWind: { value: 0.22 },
  };
}

export type RollingOpts = {
  wind?: boolean;
  /** Extra cache-key salt (features, color, etc.). */
  cacheKey?: string;
};

/**
 * Bind shared rolling uniforms (+ optional wind) onto a material.
 * Unique program id per call so Three.js never reuses a mismatched program.
 */
export function applyRollingWorld(
  material: Material,
  uniforms: RollingUniforms,
  options?: RollingOpts,
): void {
  const withWind = options?.wind === true;
  const id = ++rollingId;
  const salt = options?.cacheKey ?? "std";

  const prevCompile =
    material.onBeforeCompile?.bind(material) ??
    ((_shader: WebGLProgramParametersWithUniforms, _renderer: unknown) => {});

  material.onBeforeCompile = (shader, renderer) => {
    prevCompile(shader, renderer);

    shader.uniforms.uCurvature = uniforms.uCurvature;
    shader.uniforms.uCurvatureEnabled = uniforms.uCurvatureEnabled;
    if (withWind) {
      shader.uniforms.uTime = uniforms.uTime;
      shader.uniforms.uWind = uniforms.uWind;
    }

    if (!shader.vertexShader.includes("uniform float uCurvature;")) {
      const extras = withWind
        ? `#include <common>
uniform float uCurvature;
uniform float uCurvatureEnabled;
uniform float uTime;
uniform float uWind;`
        : `#include <common>
uniform float uCurvature;
uniform float uCurvatureEnabled;`;
      shader.vertexShader = shader.vertexShader.replace(
        "#include <common>",
        extras,
      );
    }

    if (shader.vertexShader.includes("#include <project_vertex>")) {
      shader.vertexShader = shader.vertexShader.replace(
        "#include <project_vertex>",
        ROLLING_PROJECT_VERTEX,
      );
    }

    if (
      withWind &&
      !shader.vertexShader.includes("uWind * max(0.0, transformed.y)")
    ) {
      shader.vertexShader = shader.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
${ROLLING_WIND_BEGIN}`,
      );
    }
  };

  // Unique key — never share programs across materials / feature sets.
  material.customProgramCacheKey = () =>
    `rolling-v6-${id}-${salt}${withWind ? "-wind" : ""}`;
  material.needsUpdate = true;
}

export function setRollingWorldEnabled(
  uniforms: RollingUniforms,
  enabled: boolean,
): void {
  uniforms.uCurvatureEnabled.value = enabled ? 1 : 0;
}
