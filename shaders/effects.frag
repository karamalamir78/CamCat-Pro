#version 460 core
#include <flutter/runtime_effect.glsl>

// Procedural effects on top of the base filter:
// uMode: 0 = vignette, 1 = film grain, 2 = pixelate, 3 = duotone, 4 = glow

precision mediump float;

uniform vec2 uSize;
uniform float uIntensity;
uniform float uMode;
uniform float uTime;
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform sampler2D uImage;

out vec4 fragColor;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

void main() {
  vec2 uv = FlutterFragCoord().xy / uSize;
  vec4 src = texture(uImage, uv);
  vec3 outRgb = src.rgb;
  int mode = int(uMode + 0.5);

  if (mode == 0) {
    // Vignette: smooth darkening toward edges.
    float d = distance(uv, vec2(0.5));
    float v = smoothstep(0.85, 0.35, d * (1.0 + uIntensity));
    outRgb = src.rgb * mix(1.0, v, uIntensity);
  } else if (mode == 1) {
    // Animated film grain.
    float g = hash(FlutterFragCoord().xy + vec2(uTime * 60.0)) - 0.5;
    outRgb = src.rgb + g * 0.25 * uIntensity;
  } else if (mode == 2) {
    // Pixelate.
    float cells = mix(220.0, 36.0, uIntensity);
    vec2 grid = vec2(cells, cells * uSize.y / uSize.x);
    vec2 quv = (floor(uv * grid) + 0.5) / grid;
    outRgb = texture(uImage, quv).rgb;
  } else if (mode == 3) {
    // Duotone by luminance.
    float l = dot(src.rgb, vec3(0.299, 0.587, 0.114));
    vec3 duo = mix(uColorA, uColorB, smoothstep(0.1, 0.9, l));
    outRgb = mix(src.rgb, duo, uIntensity);
  } else if (mode == 4) {
    // Glow: screen-blend with a cheap 4-tap bright blur.
    vec2 px = 3.0 / uSize;
    vec3 blur = (texture(uImage, uv + vec2(px.x, 0.0)).rgb +
                 texture(uImage, uv - vec2(px.x, 0.0)).rgb +
                 texture(uImage, uv + vec2(0.0, px.y)).rgb +
                 texture(uImage, uv - vec2(0.0, px.y)).rgb) * 0.25;
    vec3 glow = 1.0 - (1.0 - src.rgb) * (1.0 - blur);
    outRgb = mix(src.rgb, glow, uIntensity);
  }

  fragColor = vec4(clamp(outRgb, 0.0, 1.0), src.a);
}
