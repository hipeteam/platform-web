#ifndef SUBSURFACE_CHUNK
#define SUBSURFACE_CHUNK

uniform float subsurfaceStrength;
uniform float subsurfaceScale;
uniform float subsurfaceColor;
uniform float time;
uniform bool reducedMotion;

vec3 subsurfaceScattering(vec3 normal, vec3 viewDir, vec3 lightDir, vec3 worldPos, vec3 baseColor) {
  if (reducedMotion || subsurfaceStrength <= 0.0) return vec3(0.0);
  
  float ndl = max(dot(normal, lightDir), 0.0);
  float ndv = max(dot(normal, viewDir), 0.0);
  
  float wrap = (ndl + subsurfaceScale) / (1.0 + subsurfaceScale);
  
  float curvature = length(fwidth(worldPos));
  float thickness = 1.0 / (1.0 + curvature * 100.0);
  
  vec3 sssColor = baseColor * vec3(1.0, 0.95, 0.9) + vec3(0.1, 0.05, 0.02);
  
  float transmission = pow(1.0 - ndv, 2.0) * thickness * subsurfaceStrength;
  
  return sssColor * wrap * transmission * 0.3;
}

float subsurfaceThickness(vec3 worldPos, vec3 normal) {
  if (reducedMotion) return 1.0;
  
  float curvature = length(fwidth(worldPos));
  return 1.0 / (1.0 + curvature * 50.0);
}

#endif