// ============================================================
// gl.js — WebGL2 bootstrap + capability probe.
// Honest situation in this environment: WebGL2 is what the
// browser preview supports; Metal/Vulkan are the native roadmap.
// The abstraction here (RenderDevice) is designed so that a
// native backend can be substituted behind the same signature.
// ============================================================

export function createGL(canvas) {
  const gl = canvas.getContext('webgl2', {
    antialias: true,
    alpha: false,
    depth: true,
    stencil: false,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: false,
    failIfMajorPerformanceCaveat: false,
  });
  if (!gl) throw new Error('WebGL2 context unavailable — the browser does not support it (needs a modern desktop or mobile browser).');
  return gl;
}

export function createGLFailClean(canvas) {
  try { return createGL(canvas); } catch (e) {
    return null;
  }
}
