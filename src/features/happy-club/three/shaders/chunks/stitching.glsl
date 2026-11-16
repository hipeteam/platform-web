#ifndef STITCHING_CHUNK
#define STITCHING_CHUNK

uniform float stitchScale;
uniform float stitchDepth;
uniform float stitchColor;
uniform bool reducedMotion;

float stitchPattern(vec2 uv) {
  vec2 grid = uv * stitchScale;
  vec2 cell = fract(grid);
  
  float line1 = smoothstep(0.45, 0.5, abs(cell.x - cell.y));
  float line2 = smoothstep(0.45, 0.5, abs(cell.x + cell.y - 1.0));
  
  float stitch = max(line1, line2);
  
  vec2 cellId = floor(grid);
  float hash = fract(sin(dot(cellId, vec2(127.1, 311.7))) * 43758.5453);
  stitch *= 0.7 + hash * 0.3;
  
  return stitch;
}

vec3 stitchNormal(vec3 normal, vec2 uv) {
  if (reducedMotion) return normal;
  
  float stitch = stitchPattern(uv);
  float bump = stitch * stitchDepth * 0.01;
  
  vec2 deriv = vec2(
    stitchPattern(uv + vec2(0.001, 0.0)) - stitchPattern(uv - vec2(0.001, 0.0)),
    stitchPattern(uv + vec2(0.0, 0.001)) - stitchPattern(uv - vec2(0.0, 0.001))
  );
  
  return normalize(normal + vec3(deriv, 0.0) * bump);
}

vec3 stitchColor(vec3 baseColor, vec2 uv) {
  float stitch = stitchPattern(uv);
  vec3 threadColor = mix(baseColor * 0.6, baseColor * 1.3, stitchColor);
  return mix(baseColor, threadColor, stitch * 0.4);
}

#endif