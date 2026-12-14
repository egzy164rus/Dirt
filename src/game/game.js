// ============================================================
// game.js — the live game loop: input, physics, contracts,
// scene, HUD/minimap ticks and the 3D render pass.
// ============================================================

import { Renderer } from '../core/renderer/renderer.js';
import { Camera } from '../core/renderer/camera.js';
import { Scene, LIGHT } from './scene.js';
import { Contracts, contractKindRu, contractKindIcon } from './contracts.js';
import { Economy, MACHINES } from './economy.js';
import { SaveManager } from '../save/saver.js';
import { AudioSystem } from '../audio/audio.js';
import { createMachine, drawMachine } from '../vehicles/factory.js';
import { mat4Model } from '../engine/math.js';
import { log } from '../engine/log.js';

const QUALITY_CAPS = { low: 1.15, med: 1.5, high: 2 };

export class Game {
  constructor() {
    this.canvas = null;
    this.renderer = null;
    this.camera = new Camera();
    this.scene = new Scene();
    this.scene.ensureMeshes();
    this.economy = new Economy(1400);
    this.contracts = new Contracts();
    this.audio = new AudioSystem();
    this.saves = new SaveManager();
    this.activeMachine = null;
    this._firstFrameHidden = false;
    this._loopActive = false;
    this._paused = false;
    this._dirty = true;
    this._quality = 'med';
    this._dpr = 1;
    this._camModeIdx = 0;
    this._nextContractAt = 0;
    this._lastSaveAt = 0;
    this._autosaveEnabled = true;
    this.hud = null;
    this.minimap = null;
    this.toast = null;
    this.screens = null;
    this.controls = null;
  }

  // ----- boot / attach --------------------------------------
  attach(canvas) {
    this.canvas = canvas;
    this.renderer = new Renderer(canvas);
    this.resize();
    this.resizeObsObstacles();
  }

  resizeObsObstacles() {
    // called after terrain construction; keep obstacles consistent
  }

  resize() {
    if (!this.canvas) return;
    const cap = QUALITY_CAPS[this._quality] ?? 1.5;
    const dpr = Math.min(window.devicePixelRatio || 1, cap);
    this._dpr = dpr;
    this.canvas.width = Math.round(window.innerWidth * dpr);
    this.canvas.height = Math.round(window.innerHeight * dpr);
    this.canvas.style.width = window.innerWidth + 'px';
    this.canvas.style.height = window.innerHeight + 'px';
    if (this.renderer) this.renderer.resize(window.innerWidth, window.innerHeight, dpr);
  }

  // ----- state --------------------------------------------------
  newGame() {
    this.economy = new Economy(1400);
    this.contracts = new Contracts();
    this.activeMachine = null;
    this._nextContractAt = 0;
    this._dirty = true;
    this.camera.resetTo(0);
    this.camera.mode = 'orbit';
    this._camModeIdx = 0;
    this.scene = new Scene();
    this.scene.ensureMeshes();
    this.resize();
  }

  spawnMachine(id) {
    this.activeMachine = createMachine(id, 18, 18, 0);
    this.activeMachine.step(0.001, { drive: 0, turn: 0, hull: 0, boom: 0, stick: 0, bucket: 0, blade: 0 }, this.scene.ground);
    this.camera.resetTo(this.activeMachine.yaw);
    this.contracts.newContract();
    this.contracts.begin(this.scene.ground);
    this.renderer.resize(window.innerWidth, window.innerHeight, this._dpr);
    this._dirty = true;
  }

  collectSaveData() {
    return {
      terrain: this.scene.ground.toJSON(),
      economy: this.economy?.serialize() ?? null,
      contracts: {
        level: this.contracts.level,
        completed: this.contracts.completed,
        activeZoneIndex: this.contracts.activeZoneIndex,
        current: this.contracts.current ? { ...this.contracts.current } : null,
      },
      machine: this._machineState(this.activeMachine),
    };
  }

  _machineState(m) {
    if (!m) return null;
    const base = { id: m.id, x: m.pos[0], z: m.pos[2], yaw: m.yaw, speed: m.speed };
    if (m.hullYaw !== undefined) {
      return { ...base, hullYaw: m.hullYaw, boomAngle: m.boomAngle, stickAngle: m.stickAngle, bucketAngle: m.bucketAngle, bucketFill: m.bucketFill };
    }
    return { ...base, bladeEngaged: m.bladeEngaged, autoLevel: m.autoLevel, targetSlope: m.targetSlope, bladeHeight: m.bladeHeight, carry: m.carry, dirtMoved: m.dirtMoved };
  }

  applySave(data) {
    if (!data) return;
    if (data.terrain) {
      this.scene.ground.fromJSON(data.terrain);
      this.scene.ensureMeshes();
    }
    if (data.economy) this.economy.deserialize(data.economy);
    if (data.contracts) {
      this.contracts.level = data.contracts.level ?? 1;
      this.contracts.completed = data.contracts.completed ?? 0;
      this.contracts.activeZoneIndex = data.contracts.activeZoneIndex ?? 0;
      this.contracts.current = data.contracts.current ?? null;
    }
    if (data.machine && data.machine.id) {
      this.activeMachine = createMachine(data.machine.id, data.machine.x, data.machine.z, data.machine.yaw);
      const m = this.activeMachine;
      m.speed = data.machine.speed ?? 0;
      if (m.hullYaw !== undefined) {
        m.hullYaw = data.machine.hullYaw ?? 0;
        m.boomAngle = data.machine.boomAngle ?? 0.35;
        m.stickAngle = data.machine.stickAngle ?? 1.5;
        m.bucketAngle = data.machine.bucketAngle ?? 0.5;
        m.bucketFill = data.machine.bucketFill ?? 0;
      } else {
        m.bladeEngaged = data.machine.bladeEngaged ?? false;
        m.autoLevel = data.machine.autoLevel ?? false;
        m.targetSlope = data.machine.targetSlope ?? 0;
        m.bladeHeight = data.machine.bladeHeight ?? 0.55;
        m.carry = data.machine.carry ?? 2.5;
        m.dirtMoved = data.machine.dirtMoved ?? 0;
      }
      m.step(0.001, { drive: 0, turn: 0, hull: 0, boom: 0, stick: 0, bucket: 0, blade: 0 }, this.scene.ground);
      this.camera.resetTo(m.yaw);
    }
    this.resize();
  }

  // ----- game loop --------------------------------------------
  startLoop() {
    if (this._loopActive) return;
    this._loopActive = true;
    let last = performance.now();
    let acc = 0;
    const step = 1 / 60;
    const frame = (now) => {
      if (!this._loopActive) return;
      const dt = (now - last) / 1000;
      last = now;
      if (!this._paused) {
        this._consumeInput();
        acc += Math.min(dt, 0.25);
        while (acc >= step) {
          this.physicsTick(step);
          acc -= step;
        }
      }
      this.tickUI();
      this.renderFrame(dt);
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  _consumeInput() {
    if (!this.controls) return;
    this.controls.update();
    const s = this.controls.state;

    if (s.cameraToggle) {
      const modes = ['orbit', 'cab', 'cinematic'];
      const next = (this._camModeIdx + 1) % modes.length;
      this.camera.mode = modes[next];
      this._camModeIdx = next;
      this.audio.beep(760, 0.06, 0.08);
    }
    if (s.cameraRotateDX) this.camera.orbitDelta(s.cameraRotateDX, 0);
    if (s.zoomDelta) this.camera.zoom(s.zoomDelta);

    // vehicle state toggling happens here (once per frame), not inside
    // the vehicle's step() which may run several times per frame
    if (s.bladeToggle && this.activeMachine && this.activeMachine.hullYaw === undefined) {
      this.activeMachine.bladeEngaged = !this.activeMachine.bladeEngaged;
      this.audio.beep(700, 0.07, 0.1);
    }
    if (s.autoToggle && this.activeMachine && this.activeMachine.hullYaw === undefined) {
      this.activeMachine.autoLevel = !this.activeMachine.autoLevel;
      this.audio.beep(700, 0.07, 0.1);
    }
    if (s.dump && this._activeMachineKind() === 'excavator' && this.activeMachine.bucketFill > 0) {
      this.audio.clank();
      this.activeMachine._pendingDump = true;   // delivered once, inside physicsTick
    }
    if (this._activeMachineKind() === 'excavator' && this.activeMachine && this.activeMachine.justDug) {
      this.audio.rumble(0.3, 0.8);
    }

    // clear one-shot state flags so the vehicle sees a single toggle
    s.dump = false; s.bladeToggle = false; s.autoToggle = false; s.cameraToggle = false;
    this.controls.clearEdges();
    this.controls.clearFrameDeltas();
  }

  stopLoop() { this._loopActive = false; }

  setPaused(p) { this._paused = p; if (p) this.audio.setEngine(0); }

  physicsTick(dt) {
    if (!this.activeMachine) return;
    const s = this.controls.state;
    this.activeMachine.step(dt, s, this.scene.ground);

    // auto engine hum
    this.audio.setEngine(Math.abs(s.drive) * 0.9 + (this._activeMachineKind() === 'excavator' && this.activeMachine && this.activeMachine.justDug ? 0.3 : 0));

    // contracts
    this._updateContracts(dt);

    // autosave (slow, silent)
    if (this._autosaveEnabled) {
      const now = performance.now();
      if (now - this._lastSaveAt > 9000) {
        this._lastSaveAt = now;
        try { this.saves.save('autosave', this.collectSaveData()); } catch (e) { log.warn('autosave failed', e); }
      }
    }
  }

  _activeMachineKind() {
    if (!this.activeMachine) return null;
    return this.activeMachine.hullYaw !== undefined ? 'excavator' : 'bulldozer';
  }

  _updateContracts(dt) {
    const contracts = this.contracts;
    if (!contracts.current) {
      const now = performance.now();
      if (now >= this._nextContractAt) {
        contracts.newContract();
        contracts.begin(this.scene.ground);
        return;
      }
      return;
    }
    const res = contracts.update(this.scene.ground);
    if (res && res.complete) {
      const reward = this.contracts.complete();
      this.economy.earned(reward, 'contract');
      this.toast?.success(`Контракт выполнен! +$${reward}`);
      this.audio.chime();
      this._nextContractAt = performance.now() + 3500;
      return;
    }
  }

  // ----- render -------------------------------------------------
  renderFrame(dt) {
    const gl = this.renderer;
    const camera = this.camera;
    const scene = this.scene;

    if (!gl || !scene) return;
    if (!this._firstFrameHidden) {
      this._firstFrameHidden = true;
      window.dispatchEvent(new Event('dirtree'));
    }

    // camera update
    camera.apply(dt, this.activeMachine);
    if (this.activeMachine) this.activeMachine.cabHidden = camera.mode === 'cab';

    // sky
    gl.disableCulling();
    gl.setClearColor(0, 0, 0, 0);
    gl.clear();

    const uProj = camera.projection(window.innerWidth / window.innerHeight, 0.5, 400);
    const uView = camera.view();
    const lit = this.renderer.lit;
    const unlit = this.renderer.unlit;
    lit.use();
    lit.setMat4('uProj', uProj);
    lit.setMat4('uView', uView);
    lit.setVec3('uLightDir', LIGHT.dir);
    lit.setFloat('uAmbient', LIGHT.ambient);
    lit.setVec3('uSky', LIGHT.sky);
    lit.setFloat('uFogNear', LIGHT.fogNear);
    lit.setFloat('uFogFar', LIGHT.fogFar);
    lit.setVec3('uCameraPos', camera.eye);
    // unlit needs proj/view only (clouds, beacon, shadows)
    unlit.use();
    unlit.setMat4('uProj', uProj);
    unlit.setMat4('uView', uView);
    lit.use();

    // water (translucent, drawn before terrain so the terrain occludes it)
    gl.setBlend(true);
    gl.setDepthMask(false);
    gl.drawMesh(scene._waterMesh, mat4Model(0, -3.3, 0));
    gl.setDepthMask(true);
    gl.setBlend(false);

    // terrain
    gl.drawMesh(scene.terrainMesh, mat4Model(0, 0, 0));

    // obstacles
    for (const o of scene.obstacles) {
      gl.drawMesh(o.mesh, mat4Model(o.x, o.y, o.z, o.yaw, 0, 0));
    }

    // clouds (unlit, translucent) — keep a loose ring of puffs overhead
    const focus = this.camera?.target ?? [120, 0, 120];
    const eye = this.camera?.eye ?? [120, 13, 25];
    const nClouds = scene.clouds.length;
    const fx = focus[0] - eye[0], fz = focus[2] - eye[2];
    const fLen = Math.hypot(fx, fz) || 1;
    const fwdX = fx / fLen, fwdZ = fz / fLen;
    const leftX = -fwdZ, leftZ = fwdX;
    gl.setBlend(true);
    for (let i = 0; i < nClouds; i++) {
      const c = scene.clouds[i];
      const dist = 40 + (i % 3) * 30;
      const lat = ((i * 37) % 130) - 65;
      c.x = focus[0] + fwdX * dist + leftX * lat;
      c.z = focus[2] + fwdZ * dist + leftZ * lat;
      c.y = 14 + (i % 3) * 4;
      gl.drawMesh(c.mesh, mat4Model(c.x, c.y, c.z, c.yaw, 0, 0), { shader: gl.unlit });
    }
    gl.setBlend(false);

    // machines
    if (this.activeMachine) drawMachine(gl, this.activeMachine);

    // beacon (active contract)
    const zone = this.contracts.beacon();
    if (zone) {
      const gy = this.scene.ground.getHeight(zone.x, zone.z);
      const beacon = scene.beaconMesh();
      gl.setBlend(true);
      gl.setDepthMask(false);
      gl.drawMesh(beacon, mat4Model(zone.x, gy + 0.2, zone.z, 0, 0, 0), { shader: gl.unlit });
      gl.setDepthMask(true);
      gl.setBlend(false);
    }
  }

  // ----- UI hooks ---------------------------------------------
  setUI({ hud, minimap, toast, screens, controls }) {
    this.hud = hud; this.minimap = minimap; this.toast = toast; this.screens = screens; this.controls = controls;
  }

  _healthMap() {
    return {
      money: this.economy.money,
      machineName: this.activeMachine ? MACHINES[this.activeMachine.id]?.name ?? '' : '',
      contract: this.contracts.current ? {
        name: contractKindRu(this.contracts.current),
        iconName: contractKindIcon(this.contracts.current),
        progress: this.contracts.current.progress ?? 0,
        reward: this.contracts.current.reward ?? 0,
      } : null,
      time: Date.now(),
    };
  }

  // UI tick at ~5 Hz
  tickUI() {
    this.hud?.update(this._healthMap());
    if (this.minimap) {
      const zones = this.contracts.beacon() ? [this.contracts.beacon()] : [];
      this.minimap.draw({
        hf: this.scene.ground,
        machines: this.activeMachine ? [this.activeMachine] : [],
        beacons: zones,
        cameraYaw: this.camera.yaw,
      });
    }
  }
}
