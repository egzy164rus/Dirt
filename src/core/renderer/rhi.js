// ============================================================
// rhi.js — RenderDevice: the single choke-point for GL state.
// Knows: context, viewport, program binding, uniform upload,
//       buffer/VAO binding, culling/blending state.
// Nothing else touches WebGL directly — keeps the native port
// (Metal/Vulkan) achievable behind the same `RenderDevice` API.
// ============================================================

import { Shader } from './shader.js';

export class RenderDevice {
  constructor(canvas) {
    const gl = canvas.getContext('webgl2', {
      antialias: true,
      alpha: true,
      premultipliedAlpha: false,
      depth: true,
      stencil: false,
      powerPreference: 'high-performance',
      failIfMajorPerformanceCaveat: false,
    });
    if (!gl) throw new Error('WebGL2 is unavailable');
    this.gl = gl;
    this.canvas = canvas;
    this._programs = new Map();
    this._vaoCache = new Map();
    this.viewport = [0, 0, 1, 1];
  }

  get extensionCap() {
    const caps = [];
    for (const e of ['EXT_color_buffer_float', 'OES_texture_float', 'EXT_frag_depth']) {
      try { const v = this.gl.getExtension(e); if (v) caps.push(e); } catch (_) {}
    }
    return caps;
  }

  resize(w, h) { this.viewport = [0, 0, w, h]; this.gl.viewport(0, 0, w, h); }

  compileProgram(name, vert, frag) {
    if (this._programs.has(name)) return this._programs.get(name);
    const sh = new Shader(this.gl, vert, frag);
    this._programs.set(name, sh);
    return sh;
  }

  // Lazy VAO creation/caching keyed by an object id.
  bindMesh(mesh, shader) {
    const key = mesh.key;
    if (this._vaoCache.has(key)) {
      const entry = this._vaoCache.get(key);
      shader.use();
      this._bindVAO(entry.vao);
      return entry;
    }
    const gl = this.gl;
    const vao = gl.createVertexArray();
    const vbo = gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, mesh.interleaved, gl.STATIC_DRAW);

    const loc_pos = gl.getAttribLocation(shader.program, 'aPosition');
    gl.enableVertexAttribArray(loc_pos);
    gl.vertexAttribPointer(loc_pos, 3, gl.FLOAT, false, 40, 0);

    const loc_n = gl.getAttribLocation(shader.program, 'aNormal');
    gl.enableVertexAttribArray(loc_n);
    gl.vertexAttribPointer(loc_n, 3, gl.FLOAT, false, 40, 12);

    const loc_c = gl.getAttribLocation(shader.program, 'aColor');
    gl.enableVertexAttribArray(loc_c);
    gl.vertexAttribPointer(loc_c, 4, gl.FLOAT, false, 40, 24);

    // index buffer
    const ibo = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indices, gl.STATIC_DRAW);

    gl.bindVertexArray(null);
    const entry = { vao, vbo, ibo, indexCount: mesh.indices.length };
    this._vaoCache.set(key, entry);
    shader.use();
    this._bindVAO(vao);
    return entry;
  }

  _bindVAO(vao) { this.gl.bindVertexArray(vao); }

  drawMesh(mesh, shader) {
    const entry = this.bindMesh(mesh, shader);
    const gl = this.gl;
    if (mesh.indices) {
      const type = mesh.indices instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT;
      gl.drawElements(gl.TRIANGLES, entry.indexCount, type, 0);
    } else {
      gl.drawArrays(gl.TRIANGLES, 0, entry.indexCount);
    }
  }

  unbindMesh() { this.gl.bindVertexArray(null); }

  setClearColor(r, g, b, a) { this.gl.clearColor(r, g, b, a); }
  clear() { this.gl.clear(this.gl.COLOR_BUFFER_BIT | this.gl.DEPTH_BUFFER_BIT); }

  enableCulling(mode) { this.gl.enable(this.gl.CULL_FACE); this.gl.cullFace(mode); }
  disableCulling() { this.gl.disable(this.gl.CULL_FACE); }

  setBlend(on) {
    if (on) {
      this.gl.enable(this.gl.BLEND);
      this.gl.blendFunc(this.gl.SRC_ALPHA, this.gl.ONE_MINUS_SRC_ALPHA);
    } else {
      this.gl.disable(this.gl.BLEND);
    }
  }

  setDepthMask(on) { this.gl.depthMask(on); }
  enableDepthTest() { this.gl.enable(this.gl.DEPTH_TEST); }
  disableDepthTest() { this.gl.disable(this.gl.DEPTH_TEST); }
}

