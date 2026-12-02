import * as THREE from 'three';
import { SeededRNG } from '../utils/rng.js';

const SKY_VERTEX_SHADER = /* glsl */ `
  varying vec3 vWorldPosition;
  void main() {
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vWorldPosition = position;
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

const SKY_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uTopColor;
  uniform vec3 uMidColor;
  uniform vec3 uHorizonColor;
  varying vec3 vWorldPosition;
  void main() {
    float h = normalize(vWorldPosition).y;
    float t1 = smoothstep(-0.08, 0.28, h);
    float t2 = smoothstep(0.22, 0.85, h);
    vec3 col = mix(uHorizonColor, uMidColor, t1);
    col = mix(col, uTopColor, t2);
    gl_FragColor = vec4(col, 1.0);
  }
`;

/**
 * Procedural farm sky: gradient shader dome, sun/moon disc with glow,
 * instanced low-poly clouds, V-formation bird flocks, and night stars.
 */
export class Sky {
  constructor() {
    this.group = new THREE.Group();
    this._uniforms = {
      uTopColor: { value: new THREE.Color(0x2d2463) },
      uMidColor: { value: new THREE.Color(0xd95d52) },
      uHorizonColor: { value: new THREE.Color(0xffb35c) },
    };
    this._dome = null;
    this._sunGroup = null;
    this._sunMat = null;
    this._glowMat = null;
    this._cloudMesh = null;
    this._cloudMat = null;
    this._cloudData = [];
    this._stars = null;
    this._starMat = null;
    this._birds = [];
    this._dummy = new THREE.Object3D();
    this._time = 0;
  }

  init() {
    // 1. Gradient Sky Dome
    const domeGeo = new THREE.SphereGeometry(240, 24, 16);
    const domeMat = new THREE.ShaderMaterial({
      uniforms: this._uniforms,
      vertexShader: SKY_VERTEX_SHADER,
      fragmentShader: SKY_FRAGMENT_SHADER,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });
    this._dome = new THREE.Mesh(domeGeo, domeMat);
    this.group.add(this._dome);

    // 2. Sun / Moon Disc + Halo
    this._sunGroup = new THREE.Group();
    const sunGeo = new THREE.CircleGeometry(10, 24);
    this._sunMat = new THREE.MeshBasicMaterial({
      color: 0xffd580,
      fog: false,
      depthWrite: false,
    });
    const sunMesh = new THREE.Mesh(sunGeo, this._sunMat);
    this._sunGroup.add(sunMesh);

    const glowGeo = new THREE.CircleGeometry(18, 24);
    this._glowMat = new THREE.MeshBasicMaterial({
      color: 0xffd580,
      transparent: true,
      opacity: 0.22,
      fog: false,
      depthWrite: false,
    });
    const glowMesh = new THREE.Mesh(glowGeo, this._glowMat);
    glowMesh.position.z = -0.2;
    this._sunGroup.add(glowMesh);
    this._sunGroup.position.set(-40, 28, -145);
    this.group.add(this._sunGroup);

    // 3. Instanced Low-Poly Clouds (puffs)
    const rng = new SeededRNG(101);
    const cloudCount = 26;
    const puffsPerCloud = 3;
    const totalPuffs = cloudCount * puffsPerCloud;
    const puffGeo = new THREE.DodecahedronGeometry(1, 0);
    this._cloudMat = new THREE.MeshLambertMaterial({
      color: 0xffffff,
      flatShading: true,
      fog: false,
    });
    this._cloudMesh = new THREE.InstancedMesh(puffGeo, this._cloudMat, totalPuffs);
    this._cloudMesh.frustumCulled = false;

    for (let i = 0; i < cloudCount; i += 1) {
      const cx = rng.range(-120, 120);
      const cy = rng.range(24, 52);
      const cz = rng.range(-170, -20);
      const speed = rng.range(0.6, 1.8);
      const baseScale = rng.range(3.2, 6.4);
      const offsets = [
        { ox: 0, oy: 0, oz: 0, sx: 1.2, sy: 0.65, sz: 0.85 },
        { ox: -baseScale * 0.65, oy: -0.3, oz: 0.2, sx: 0.85, sy: 0.55, sz: 0.7 },
        { ox: baseScale * 0.65, oy: -0.2, oz: -0.2, sx: 0.9, sy: 0.55, sz: 0.75 },
      ];
      this._cloudData.push({ cx, cy, cz, speed, baseScale, offsets });
    }
    this._updateCloudMatrices();
    this.group.add(this._cloudMesh);

    // 4. Night Stars
    const starCount = 220;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i += 1) {
      const theta = rng.range(0, Math.PI * 2);
      const phi = rng.range(0.08, Math.PI * 0.46);
      const r = 215;
      starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = r * Math.cos(phi);
      starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    this._starMat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 1.8,
      transparent: true,
      opacity: 0,
      fog: false,
      depthWrite: false,
    });
    this._stars = new THREE.Points(starGeo, this._starMat);
    this.group.add(this._stars);

    // 5. Distant V-Formation Bird Flock
    const birdMat = new THREE.MeshBasicMaterial({ color: 0x2b241d, side: THREE.DoubleSide });
    const wingGeo = new THREE.PlaneGeometry(0.65, 0.22);
    for (let i = 0; i < 5; i += 1) {
      const bird = new THREE.Group();
      const leftWing = new THREE.Mesh(wingGeo, birdMat);
      leftWing.position.x = -0.32;
      const rightWing = new THREE.Mesh(wingGeo, birdMat);
      rightWing.position.x = 0.32;
      bird.add(leftWing, rightWing);
      const row = Math.ceil(i / 2);
      const side = i % 2 === 0 ? -1 : 1;
      bird.userData = {
        leftWing,
        rightWing,
        phase: i * 0.7,
        offsetX: i === 0 ? 0 : side * row * 1.6,
        offsetZ: row * 1.4,
      };
      this.group.add(bird);
      this._birds.push(bird);
    }
  }

  /**
   * Apply blended palette from Environment.
   * @param {object} state
   */
  applyPalette(state) {
    this._uniforms.uTopColor.value.copy(state.skyTop);
    this._uniforms.uMidColor.value.copy(state.skyMid);
    this._uniforms.uHorizonColor.value.copy(state.skyHorizon);
    this._sunMat.color.copy(state.sunColor);
    this._glowMat.color.copy(state.sunColor);
    this._sunGroup.position.set(state.sunDir.x * 2.2, Math.max(state.sunDir.y * 1.6, 14), -145);
    this._sunGroup.lookAt(0, 6, 0);
    this._cloudMat.color.copy(state.cloudColor);
    this._starMat.opacity = state.starOpacity;
  }

  /**
   * Keep sky centered on player Z while animating clouds & birds.
   * @param {number} dt
   * @param {number} anchorZ
   */
  update(dt, anchorZ) {
    this._time += dt;
    this.group.position.z = anchorZ;

    for (let i = 0; i < this._cloudData.length; i += 1) {
      const c = this._cloudData[i];
      c.cx += c.speed * dt;
      if (c.cx > 130) c.cx = -130;
    }
    this._updateCloudMatrices();

    const flockX = ((this._time * 3.8 + 70) % 160) - 80;
    const flockY = 22 + Math.sin(this._time * 0.5) * 1.5;
    const flockZ = -95;
    for (let i = 0; i < this._birds.length; i += 1) {
      const b = this._birds[i];
      const u = b.userData;
      b.position.set(
        flockX + u.offsetX,
        flockY + Math.sin(this._time * 3 + u.phase) * 0.25,
        flockZ + u.offsetZ
      );
      const flap = Math.sin(this._time * 9 + u.phase) * 0.55;
      u.leftWing.rotation.z = flap;
      u.rightWing.rotation.z = -flap;
    }
  }

  _updateCloudMatrices() {
    let idx = 0;
    for (let i = 0; i < this._cloudData.length; i += 1) {
      const c = this._cloudData[i];
      for (let j = 0; j < c.offsets.length; j += 1) {
        const o = c.offsets[j];
        this._dummy.position.set(c.cx + o.ox, c.cy + o.oy, c.cz + o.oz);
        this._dummy.scale.set(c.baseScale * o.sx, c.baseScale * o.sy, c.baseScale * o.sz);
        this._dummy.rotation.set(0, 0, 0);
        this._dummy.updateMatrix();
        this._cloudMesh.setMatrixAt(idx, this._dummy.matrix);
        idx += 1;
      }
    }
    this._cloudMesh.instanceMatrix.needsUpdate = true;
  }

  dispose() {
    if (this._dome) {
      this._dome.geometry.dispose();
      this._dome.material.dispose();
    }
    if (this._cloudMesh) {
      this._cloudMesh.geometry.dispose();
      this._cloudMat.dispose();
    }
    if (this._stars) {
      this._stars.geometry.dispose();
      this._starMat.dispose();
    }
  }
}
