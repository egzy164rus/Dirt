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
varying vec3 vWorldPos;
varying float vDistance;
void main() {
  vec4 world = uModel * vec4(aPosition, 1.0);
  vNormal = normalize(mat3(uModel) * aNormal);
  vColor = aColor;
  vWorldPos = world.xyz;
  vec4 view = uView * world;
  vDistance = length(view.xyz);
  gl_Position = uProj * view;
}`;

export const FRAG_LIT = `
precision mediump float;
varying vec3 vNormal;
varying vec4 vColor;
varying vec3 vWorldPos;
varying float vDistance;
uniform vec3 uLightDir;
uniform float uAmbient;
uniform vec3 uSky;
uniform float uFogNear;
uniform float uFogFar;
uniform vec3 uCameraPos;
void main() {
  vec3 n = normalize(vNormal);
  vec3 L = normalize(uLightDir);
  float ndl = max(dot(n, L), 0.0);
  // warm sunlight, softer sky-fill ambient
  vec3 col = vColor.rgb * (uAmbient + 0.95 * ndl * vec3(1.0, 0.94, 0.82));
  // glossy specular (machine paint / metal sheen)
  vec3 viewDir = normalize(uCameraPos - vWorldPos);
  vec3 halfDir = normalize(viewDir + L);
  float spec = pow(max(dot(n, halfDir), 0.0), 48.0) * 0.42;
  col += spec * vec3(1.0, 0.97, 0.88) * (0.25 + 0.75 * ndl);
  // subtle rim / airlight
  float rim = pow(1.0 - max(dot(n, viewDir), 0.0), 3.0);
  col += rim * uSky * 0.16;
  float fog = clamp((vDistance - uFogNear) / (uFogFar - uFogNear), 0.0, 1.0);
  col = mix(col, uSky, fog);
  gl_FragColor = vec4(col, vColor.a);
}`;

export const FRAG_UNLIT = `
precision mediump float;
varying vec3 vNormal;
varying vec4 vColor;
varying float vDistance;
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
