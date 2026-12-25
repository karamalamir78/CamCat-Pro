#version 460 core
#include <flutter/runtime_effect.glsl>

// 3D LUT engine: 8x8 grid of 64x64 slices inside a 512x512 image.
// Trilinear interpolation between blue slices + intensity mix with source.

precision mediump float;

uniform vec2 uSize;        // image size in pixels
uniform float uIntensity;  // filter strength 0..1
uniform sampler2D uImage;  // source image (sampler 0)
uniform sampler2D uLut;    // LUT strip (sampler 1)

out vec4 fragColor;

vec3 sampleLut(vec3 color) {
  float blue = color.b * 63.0;
  float sliceLow = floor(blue);
  float sliceHigh = min(sliceLow + 1.0, 63.0);
  float f = blue - sliceLow;

  // Half-texel offset inside the slice to prevent edge bleeding.
  vec2 rg = (color.rg * 63.0 + 0.5) / 512.0;

  vec2 uvLow;
  uvLow.x = (mod(sliceLow, 8.0) * 64.0) / 512.0 + rg.x;
  uvLow.y = (floor(sliceLow / 8.0) * 64.0) / 512.0 + rg.y;

  vec2 uvHigh;
  uvHigh.x = (mod(sliceHigh, 8.0) * 64.0) / 512.0 + rg.x;
  uvHigh.y = (floor(sliceHigh / 8.0) * 64.0) / 512.0 + rg.y;

  vec3 low = texture(uLut, uvLow).rgb;
  vec3 high = texture(uLut, uvHigh).rgb;
  return mix(low, high, f);
}

void main() {
  vec2 uv = FlutterFragCoord().xy / uSize;
  vec4 src = texture(uImage, uv);
  vec3 graded = sampleLut(clamp(src.rgb, 0.0, 1.0));
  fragColor = vec4(mix(src.rgb, graded, uIntensity), src.a);
}
