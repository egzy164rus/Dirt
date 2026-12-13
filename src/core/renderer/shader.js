// ============================================================
// shader.js — tiny shader compiler + uniform cache.
// ============================================================

export class Shader {
  constructor(gl, vertSrc, fragSrc) {
    this.gl = gl;
    this.program = this._compile(vertSrc, fragSrc);
    this.uniformLocations = new Map();
  }

  _shader(type, src) {
    const gl = this.gl;
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(s);
      throw new Error('Shader compile failed [' + gl.getShaderInfoLog(s) + ']\n' + src);
    }
    return s;
  }

  _compile(vertSrc, fragSrc) {
    const gl = this.gl;
    const v = this._shader(gl.VERTEX_SHADER, vertSrc);
    const f = this._shader(gl.FRAGMENT_SHADER, fragSrc);
    const p = gl.createProgram();
    gl.attachShader(p, v); gl.attachShader(p, f);
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      throw new Error('Program link failed: ' + gl.getProgramInfoLog(p));
    }
    gl.deleteShader(v); gl.deleteShader(f);
    return p;
  }

  _loc(name) {
    if (!this.uniformLocations.has(name)) {
      this.uniformLocations.set(name, this.gl.getUniformLocation(this.program, name));
    }
    return this.uniformLocations.get(name);
  }

  setMat4(name, m) {
    this.gl.useProgram(this.program);
    this.gl.uniformMatrix4fv(this._loc(name), false, m);
  }

  setFloat(name, v) {
    this.gl.useProgram(this.program);
    this.gl.uniform1f(this._loc(name), v);
  }

  setVec3(name, v) {
    this.gl.useProgram(this.program);
    this.gl.uniform3f(this._loc(name), v[0], v[1], v[2]);
  }

  use() { this.gl.useProgram(this.program); }
}
