// ============================================================
// controls.js — input layer.
// Held buttons (slope, hull) vs edge buttons (dump,
// toggles). Keyboard fallback + camera drag + pinch/wheel zoom.
// ============================================================

const EDGE_BUTTONS = new Set(['dump', 'cameraToggle', 'bladeToggle', 'autoToggle']);

export class Controls {
  constructor(root) {
    this.root = root;
    this.state = {
      drive: 0, turn: 0,
      boom: 0, stick: 0, bucket: 0, hull: 0,
      dump: false,
      blade: 0, bladeToggle: false, autoToggle: false,
      slopeUp: false, slopeDown: false,
      brake: false, cameraToggle: false,
      cameraRotateDX: 0, cameraRotateDY: 0, zoomDelta: 0,
    };

    this._joyLeft = { active: false, dx: 0, dy: 0 };   // dial: boom (dy) + hull (dx)
    this._joyRight = { active: false, dx: 0, dy: 0 };  // dial: stick (dy) + bucket (dx)
    this._joyDrive = { active: false, dx: 0, dy: 0 };  // small joystick: drive/turn
    this._keys = new Set();
    this._held = new Set();
    this._edge = new Set();
    this._attach();
  }

  _attach() {
    const onKeyDown = (e) => {
      if (e.repeat) return;
      this._keys.add(e.code);
      if (e.code === 'Enter' || e.code === 'KeyB') this._edge.add('dump');
      if (e.code === 'KeyM') this._edge.add('cameraToggle');
      if (e.code === 'Digit1') this._edge.add('bladeToggle');
      if (e.code === 'Digit2') this._edge.add('autoToggle');
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Enter'].includes(e.code)) e.preventDefault();
    };
    const onKeyUp = (e) => this._keys.delete(e.code);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    // camera drag + pinch / wheel zoom
    const canvas = this.root;
    let dragging = false, lastX = 0, lastY = 0;
    let pinch0 = 0;
    const pts = new Map();

    canvas.addEventListener('pointerdown', (e) => {
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 1) { dragging = true; lastX = e.clientX; lastY = e.clientY; }
      else if (pts.size === 2) {
        const [a, b] = [...pts.values()];
        pinch0 = Math.hypot(a.x - b.x, a.y - b.y);
        dragging = false;
      }
    }, { passive: true });

    canvas.addEventListener('pointermove', (e) => {
      if (!pts.has(e.pointerId)) return;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 1 && dragging) {
        const dx = e.clientX - lastX;
        lastX = e.clientX; lastY = e.clientY;
        this.state.cameraRotateDX += dx;
      } else if (pts.size === 2) {
        const [a, b] = [...pts.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d > 8 && pinch0 > 8) this.state.zoomDelta += (d / pinch0 - 1) * 5;
        pinch0 = d;
      }
    }, { passive: true });

    const end = (e) => { pts.delete(e.pointerId); if (pts.size < 2) pinch0 = 0; if (pts.size === 0) dragging = false; };
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);
    canvas.addEventListener('pointerleave', end);

    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.state.zoomDelta += Math.sign(e.deltaY) * 1.4;
    }, { passive: false });
  }

  // ----- joysticks (driven by UI via pointer events) ----------
  setJoyLeft(dx, dy, active) {
    this._joyLeft.dx = dx; this._joyLeft.dy = dy; this._joyLeft.active = active;
  }
  setJoyRight(dx, dy, active) {
    this._joyRight.dx = dx; this._joyRight.dy = dy; this._joyRight.active = active;
  }
  setJoyDrive(dx, dy, active) {
    this._joyDrive.dx = dx; this._joyDrive.dy = dy; this._joyDrive.active = active;
  }

  // ----- buttons ----------
  press(name, down) {
    if (down) {
      this._held.add(name);
      if (EDGE_BUTTONS.has(name)) this._edge.add(name);
    } else {
      this._held.delete(name);
    }
  }

  update() {
    const k = this._keys, h = this._held, e = this._edge;

    const kb = {
      drive: (k.has('KeyW') ? 1 : 0) - (k.has('KeyS') ? 1 : 0),
      turn: (k.has('KeyD') ? 1 : 0) - (k.has('KeyA') ? 1 : 0),
      boom: (k.has('ArrowUp') ? 1 : 0) - (k.has('ArrowDown') ? 1 : 0),
      stick: (k.has('ArrowRight') ? 1 : 0) - (k.has('ArrowLeft') ? 1 : 0),
      bucket: (k.has('KeyX') ? 1 : 0) - (k.has('KeyZ') ? 1 : 0),
      hull: (k.has('KeyE') ? 1 : 0) - (k.has('KeyQ') ? 1 : 0),
      brake: k.has('KeyR'),
      slopeUp: k.has('Digit3'),
      slopeDown: k.has('Digit4'),
    };

    // left dial = boom (vertical) + hull (horizontal)
    const boom = Math.abs(this._joyLeft.dy * -1) > Math.abs(kb.boom) ? this._joyLeft.dy * -1 : kb.boom;
    const hull = Math.abs(this._joyLeft.dx) > 0.05 ? this._joyLeft.dx : kb.hull;
    // right dial = stick (vertical) + bucket (horizontal)
    const stick = Math.abs(this._joyRight.dy * -1) > Math.abs(kb.stick) ? this._joyRight.dy * -1 : kb.stick;
    const bucket = Math.abs(this._joyRight.dx) > 0.05 ? this._joyRight.dx : kb.bucket;
    // small joystick = drive/turn
    const drive = Math.abs(this._joyDrive.dy * -1) > Math.abs(kb.drive) ? this._joyDrive.dy * -1 : kb.drive;
    const turn = Math.abs(this._joyDrive.dx) > Math.abs(kb.turn) ? this._joyDrive.dx : kb.turn;

    const s = this.state;
    s.drive = clampIn(drive);
    s.turn = clampIn(turn);
    s.boom = clampIn(boom);
    s.stick = clampIn(stick);
    s.bucket = clampIn(bucket);
    s.hull = clampIn(hull);

    s.dump = e.has('dump');
    // bulldozer keeps blade via the right dial's vertical axis (left drive joystick is bottom-left)
    s.blade = clampIn(Math.abs(this._joyRight.dy * -1) > 0.15 ? this._joyRight.dy * -1 : kb.boom);
    s.bladeToggle = e.has('bladeToggle');
    s.autoToggle = e.has('autoToggle');
    s.slopeUp = h.has('slopeUp') || kb.slopeUp;
    s.slopeDown = h.has('slopeDown') || kb.slopeDown;
    s.brake = h.has('brake') || kb.brake;
    s.cameraToggle = e.has('cameraToggle');

    // clear one-shots after processing — caller reads flags then calls clear()
    s.dump = e.has('dump');
  }

  // consume one-shot edge buttons (called once per physics step)
  clearEdges() { this._edge.clear(); }

  // one-frame clears (rotates + zoom deltas)
  clearFrameDeltas() {
    this.state.cameraRotateDX = 0;
    this.state.cameraRotateDY = 0;
    this.state.zoomDelta = 0;
  }
}

function clampIn(v) { return Math.max(-1, Math.min(1, v)); }
