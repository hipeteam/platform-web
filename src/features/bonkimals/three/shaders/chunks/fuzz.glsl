#ifndef FUZZ_CHUNK
#define FUZZ_CHUNK

uniform float fuzzDensity;
uniform float fuzzSpeed;
uniform float fuzzScale;
uniform float time;
uniform bool reducedMotion;

vec3 fuzzNormal(vec3 normal, vec3 worldPos) {
  if (reducedMotion) return normal;
  
  float noise = 0.0;
  vec3 p = worldPos * fuzzScale + time * fuzzSpeed;
  
  noise += 0.50 * sin(p.x * 1.0 + p.y * 1.0 + p.z * 1.0);
  noise += 0.25 * sin(p.x * 2.0 + p.y * 2.0 + p.z * 2.0);
  noise += 0.125 * sin(p.x * 4.0 + p.y * 4.0 + p.z * 4.0);
  noise += 0.0625 * sin(p.x * 8.0 + p.y * 8.0 + p.z * 8.0);
  
  vec3 tangent = normalize(cross(normal, vec3(0.0, 1.0, 0.0)));
  if (length(tangent) < 0.1) tangent = normalize(cross(normal, vec3(1.0, 0.0, 0.0)));
  vec3 bitangent = cross(normal, tangent);
  
  return normalize(normal + tangent * noise * fuzzDensity * 0.02 + bitangent * noise * fuzzDensity * 0.02);
}

float fuzzAlpha(vec3 worldPos, vec3 viewDir, vec3 normal) {
  if (reducedMotion) return 1.0;
  
  float fresnel = pow(1.0 - max(dot(viewDir, normal), 0.0), 3.0);
  float noise = sin(worldPos.x * fuzzScale + time * fuzzSpeed) * 0.5 + 0.5;
  
  return 1.0 - fresnel * noise * fuzzDensity * 0.15;
}

#endif