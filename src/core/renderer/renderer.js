// ============================================================
// renderer.js — the scene renderer.
// Two shader programs cover the whole scene (lit + unlit) to
// keep the API small and the draw calls cheap: terrain,
// machine parts, props, clouds and beacons all go through
// the lit path; only the blob shadow and clouds are unlit.
// ============================================================

import { RenderDevice } from './rhi.js';
import { mat4Model } from '../../engine/math.js';

export const VERT = `
attribute vec3 aPosition;
attribute vec3 aNormal;
attribute vec4 aColor;
uniform mat4 uProj;
uniform mat4 uView;
uniform mat4 uModel;
varying vec3 vNormal;
varying vec4 vColor;
varying float vDistance;
varying vec3 vViewPos;
void main() {
  vec4 world = uModel * vec4(aPosition, 1.0);
  vNormal = normalize(mat3(uModel) * aNormal);
  vColor = aColor;
  vec4 view = uView * world;
  vViewPos = view.xyz;
  vDistance = length(view.xyz);
  gl_Position = uProj * view;
}`;

export const FRAG_LIT = `
precision mediump float;
varying vec3 vNormal;
varying vec4 vColor;
varying float vDistance;
varying vec3 vViewPos;
uniform vec3 uLightDir;
uniform float uAmbient;
uniform vec3 uSky;
uniform float uFogNear;
uniform float uFogFar;
void main() {
  vec3 n = normalize(vNormal);
  vec3 L = normalize(uLightDir);
  float ndl = max(dot(n, L), 0.0);
  vec3 V = normalize(-vViewPos);
  vec3 H = normalize(L + V);
  float bright = max(vColor.r, max(vColor.g, vColor.b));
  float specMask = smoothstep(0.28, 0.78, bright);
  float spec = pow(max(dot(n, H), 0.0), 28.0) * 0.13 * specMask;
  vec3 col = vColor.rgb * (uAmbient + 0.95 * ndl * vec3(1.0, 0.94, 0.82));
  col += spec * vec3(1.0, 0.91, 0.76);
  float fog = clamp((vDistance - uFogNear) / (uFogFar - uFogNear), 0.0, 1.0);
  col = mix(col, uSky, fog);
  gl_FragColor = vec4(col, vColor.a);
}`;

export const FRAG_UNLIT = `
precision mediump float;
varying vec3 vNormal;
varying vec4 vColor;
varying float vDistance;
varying vec3 vViewPos;
void main() {
  gl_FragColor = vec4(vColor.rgb, vColor.a);
}`;

export class Renderer {
  constructor(canvas) {
    this.device = new RenderDevice(canvas);
    this.lit = this.device.compileProgram('lit', VERT, FRAG_LIT);
    this.unlit = this.device.compileProgram('unlit', VERT, FRAG_UNLIT);
  }

  resize(w, h, dpr) {
    this.device.resize(Math.round(w * dpr), Math.round(h * dpr));
  }

  setClearColor(r, g, b, a) { this.device.setClearColor(r, g, b, a); }
  clear() { this.device.clear(); }
  enableCulling(mode) { this.device.enableCulling(mode); }
  disableCulling() { this.device.disableCulling(); }
  setBlend(on) { this.device.setBlend(on); }

  disableCulling() { this.device.disableCulling(); }
  setDepthMask(on) { this.device.setDepthMask(on); }
  setDepthTest(on) { if (on) this.device.enableDepthTest(); else this.device.disableDepthTest(); }

  get program() { return this.lit; }

  drawMesh(mesh, modelMatrix, { shader = this.lit } = {}) {
    const shaderRef = shader;
    shaderRef.use();
    shaderRef.setMat4('uModel', modelMatrix);
    this.device.drawMesh(mesh, shaderRef);
  }

  // Convenience: draw a part with a full world transform.
  drawAt(mesh, x, y, z, yaw = 0, pitch = 0, roll = 0) {
    this.drawMesh(mesh, mat4Model(x, y, z, yaw, pitch, roll));
  }
}
