#ifndef RIM_CHUNK
#define RIM_CHUNK

uniform float rimPower;
uniform float rimIntensity;
uniform vec3 rimColor;
uniform bool reducedMotion;

vec3 rimLighting(vec3 normal, vec3 viewDir, vec3 baseColor) {
  if (reducedMotion) return vec3(0.0);
  
  float rim = 1.0 - max(dot(normal, viewDir), 0.0);
  rim = pow(rim, rimPower);
  
  vec3 rimContribution = rimColor * rim * rimIntensity;
  rimContribution += baseColor * rim * rimIntensity * 0.2;
  
  return rimContribution;
}

float rimFactor(vec3 normal, vec3 viewDir) {
  if (reducedMotion) return 0.0;
  float rim = 1.0 - max(dot(normal, viewDir), 0.0);
  return pow(rim, rimPower);
}

#endif