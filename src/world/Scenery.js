import * as THREE from 'three';
import { COLORS } from '../utils/colors.js';
import { getCachedGeometry, getToonMaterial } from '../utils/geometry.js';
import { SeededRNG } from '../utils/rng.js';

function createBarn() {
  const g = new THREE.Group();
  const red = getToonMaterial(COLORS.BARN_RED);
  const trim = getToonMaterial(COLORS.BARN_TRIM);
  const roof = getToonMaterial(0x5c2c24);

  const body = new THREE.Mesh(
    getCachedGeometry('sc_barn_body', () => new THREE.BoxGeometry(7.5, 5.2, 8.5)),
    red
  );
  body.position.y = 2.6;
  g.add(body);

  const roofMesh = new THREE.Mesh(
    getCachedGeometry('sc_barn_roof', () => new THREE.ConeGeometry(6.4, 3.2, 4)),
    roof
  );
  roofMesh.position.y = 6.7;
  roofMesh.rotation.y = Math.PI / 4;
  g.add(roofMesh);

  const door = new THREE.Mesh(
    getCachedGeometry('sc_barn_door', () => new THREE.BoxGeometry(2.4, 3.0, 0.2)),
    trim
  );
  door.position.set(0, 1.5, 4.3);
  g.add(door);

  return g;
}

function createSilo() {
  const g = new THREE.Group();
  const metal = getToonMaterial(COLORS.SILO_METAL);
  const cap = getToonMaterial(COLORS.BARN_RED);

  const cyl = new THREE.Mesh(
    getCachedGeometry('sc_silo_cyl', () => new THREE.CylinderGeometry(2.1, 2.2, 9.5, 10)),
    metal
  );
  cyl.position.y = 4.75;
  g.add(cyl);

  const dome = new THREE.Mesh(
    getCachedGeometry(
      'sc_silo_dome',
      () => new THREE.SphereGeometry(2.15, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2)
    ),
    cap
  );
  dome.position.y = 9.5;
  g.add(dome);
  return g;
}

function createWindmill() {
  const g = new THREE.Group();
  const towerMat = getToonMaterial(0xe7e5e4);
  const bladeMat = getToonMaterial(COLORS.WOOD_BEAM);

  const tower = new THREE.Mesh(
    getCachedGeometry('sc_wm_tower', () => new THREE.CylinderGeometry(1.1, 2.0, 10.5, 8)),
    towerMat
  );
  tower.position.y = 5.25;
  g.add(tower);

  const hub = new THREE.Group();
  hub.position.set(0, 9.4, 1.35);
  const bladeGeo = getCachedGeometry('sc_wm_blade', () => new THREE.BoxGeometry(0.45, 4.2, 0.12));
  for (let i = 0; i < 4; i += 1) {
    const b = new THREE.Mesh(bladeGeo, bladeMat);
    b.rotation.z = (i * Math.PI) / 2;
    b.position.set(Math.sin((i * Math.PI) / 2) * 2.0, Math.cos((i * Math.PI) / 2) * 2.0, 0);
    hub.add(b);
  }
  g.add(hub);
  g.userData.hub = hub;
  return g;
}

function createTree() {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    getCachedGeometry('sc_tree_trunk', () => new THREE.CylinderGeometry(0.32, 0.45, 2.6, 6)),
    getToonMaterial(COLORS.TREE_TRUNK)
  );
  trunk.position.y = 1.3;
  const crown = new THREE.Mesh(
    getCachedGeometry('sc_tree_crown', () => new THREE.DodecahedronGeometry(1.9, 0)),
    getToonMaterial(COLORS.TREE_LEAF)
  );
  crown.position.y = 3.5;
  g.add(trunk, crown);
  return g;
}

function createScarecrow() {
  const g = new THREE.Group();
  const wood = getToonMaterial(COLORS.WOOD_BEAM);
  const shirt = getToonMaterial(0x3b82f6);
  const head = getToonMaterial(COLORS.HAY_BASE);
  const hat = getToonMaterial(0x78350f);

  const post = new THREE.Mesh(
    getCachedGeometry('sc_sc_post', () => new THREE.CylinderGeometry(0.08, 0.1, 2.6, 5)),
    wood
  );
  post.position.y = 1.3;
  const arms = new THREE.Mesh(
    getCachedGeometry('sc_sc_arms', () => new THREE.BoxGeometry(2.0, 0.25, 0.25)),
    shirt
  );
  arms.position.y = 1.9;
  const torso = new THREE.Mesh(
    getCachedGeometry('sc_sc_torso', () => new THREE.BoxGeometry(0.7, 0.9, 0.4)),
    shirt
  );
  torso.position.y = 1.65;
  const h = new THREE.Mesh(
    getCachedGeometry('sc_sc_head', () => new THREE.SphereGeometry(0.34, 8, 6)),
    head
  );
  h.position.y = 2.4;
  const brim = new THREE.Mesh(
    getCachedGeometry('sc_sc_hat', () => new THREE.ConeGeometry(0.55, 0.45, 7)),
    hat
  );
  brim.position.y = 2.75;
  g.add(post, arms, torso, h, brim);
  return g;
}

const WATER_VERT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldPos;
  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const WATER_FRAG = /* glsl */ `
  uniform float uTime;
  uniform vec3 uDeepColor;
  uniform vec3 uSkyTint;
  varying vec2 vUv;
  varying vec3 vWorldPos;
  void main() {
    float wave1 = sin(vWorldPos.x * 2.6 + uTime * 2.2) * 0.5 + 0.5;
    float wave2 = cos(vWorldPos.z * 3.1 - uTime * 1.8) * 0.5 + 0.5;
    float ripple = (wave1 + wave2) * 0.5;
    float edge = smoothstep(0.32, 0.5, length(vUv - 0.5));
    vec3 col = mix(uDeepColor, uSkyTint, 0.25 + ripple * 0.28 + edge * 0.25);
    gl_FragColor = vec4(col, 0.92);
  }
`;

const _waterUniforms = {
  uTime: { value: 0 },
  uDeepColor: { value: new THREE.Color(0x2277aa) },
  uSkyTint: { value: new THREE.Color(0x9be2ff) },
};

function createPond() {
  const g = new THREE.Group();
  const waterMat = new THREE.ShaderMaterial({
    uniforms: _waterUniforms,
    vertexShader: WATER_VERT,
    fragmentShader: WATER_FRAG,
    transparent: true,
  });
  const water = new THREE.Mesh(
    getCachedGeometry('sc_pond', () => new THREE.CylinderGeometry(4.2, 4.2, 0.08, 16)),
    waterMat
  );
  water.position.y = 0.04;
  g.add(water);
  const duckMat = getToonMaterial(0xfef08a);
  const duckGeo = getCachedGeometry('sc_duck', () => new THREE.SphereGeometry(0.28, 7, 6));
  for (const [dx, dz] of [
    [-1.1, 0.6],
    [1.3, -0.7],
  ]) {
    const d = new THREE.Mesh(duckGeo, duckMat);
    d.position.set(dx, 0.24, dz);
    g.add(d);
  }
  return g;
}

function createTractor() {
  const g = new THREE.Group();
  const red = getToonMaterial(0xdc2626);
  const tire = getToonMaterial(0x1f2937);
  const body = new THREE.Mesh(
    getCachedGeometry('sc_tr_body', () => new THREE.BoxGeometry(1.9, 1.3, 3.0)),
    red
  );
  body.position.set(0, 1.15, 0);
  const cab = new THREE.Mesh(
    getCachedGeometry('sc_tr_cab', () => new THREE.BoxGeometry(1.6, 1.2, 1.3)),
    red
  );
  cab.position.set(0, 2.2, -0.6);
  const wheelGeo = getCachedGeometry(
    'sc_tr_wheel',
    () => new THREE.CylinderGeometry(0.65, 0.65, 0.42, 10)
  );
  for (const [wx, wz] of [
    [-1.05, -0.8],
    [1.05, -0.8],
    [-1.05, 0.9],
    [1.05, 0.9],
  ]) {
    const w = new THREE.Mesh(wheelGeo, tire);
    w.rotation.z = Math.PI / 2;
    w.position.set(wx, 0.65, wz);
    g.add(w);
  }
  g.add(body, cab);
  return g;
}

/**
 * Rich, lively farm scenery attached to road chunks + distant parallax hills + night fireflies.
 */
export class SceneryManager {
  /**
   * @param {THREE.Scene} scene
   */
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this._windmills = [];
    this._chunkProps = [];
    this._hills = null;
    this._fireflies = null;
    this._fireflyData = [];
    this._fireflyDummy = new THREE.Object3D();
    this._time = 0;
  }

  /**
   * Populate props for each streamed chunk from ChunkManager.
   * @param {Array<{ mesh: THREE.Group, z: number, index: number }>} chunks
   */
  init(chunks) {
    this.scene.add(this.group);

    for (let i = 0; i < chunks.length; i += 1) {
      const c = chunks[i];
      const rng = new SeededRNG(900 + i * 97);
      const container = new THREE.Group();

      // Left & right side landmark props
      const leftPick = i % 4;
      const rightPick = (i + 2) % 4;

      const buildLandmark = (pick, side) => {
        const x = side * rng.range(13, 21);
        const z = rng.range(-12, 12);
        let prop;
        if (pick === 0) {
          prop = createBarn();
          const silo = createSilo();
          silo.position.set(side * 5.8, 0, -1.5);
          prop.add(silo);
        } else if (pick === 1) {
          prop = createWindmill();
          this._windmills.push(prop.userData.hub);
        } else if (pick === 2) {
          prop = createPond();
        } else {
          prop = createTractor();
        }
        prop.position.set(x, 0, z);
        prop.rotation.y = side > 0 ? -Math.PI * 0.45 : Math.PI * 0.45;
        container.add(prop);
      };

      buildLandmark(leftPick, -1);
      buildLandmark(rightPick, 1);

      // Trees & scarecrow
      for (const side of [-1, 1]) {
        const tree = createTree();
        tree.position.set(side * rng.range(8.5, 13.5), 0, rng.range(-16, 16));
        const s = rng.range(0.85, 1.3);
        tree.scale.set(s, s, s);
        container.add(tree);
      }

      if (i % 2 === 0) {
        const sc = createScarecrow();
        sc.position.set((i % 4 === 0 ? -1 : 1) * 7.2, 0, rng.range(-10, 10));
        container.add(sc);
      }

      // Instanced golden wheat stalks along fields (1 draw call per chunk)
      const wheatCount = 36;
      const wheatGeo = getCachedGeometry('sc_wheat', () => new THREE.ConeGeometry(0.18, 1.3, 4));
      const wheatMat = getToonMaterial(COLORS.WHEAT_GOLD);
      const wheatInst = new THREE.InstancedMesh(wheatGeo, wheatMat, wheatCount);
      const dummy = new THREE.Object3D();
      for (let w = 0; w < wheatCount; w += 1) {
        const side = w % 2 === 0 ? -1 : 1;
        dummy.position.set(side * rng.range(6.2, 16), 0.65, rng.range(-18, 18));
        dummy.rotation.set(0, rng.range(0, Math.PI), rng.range(-0.1, 0.1));
        const sc = rng.range(0.8, 1.35);
        dummy.scale.set(sc, sc, sc);
        dummy.updateMatrix();
        wheatInst.setMatrixAt(w, dummy.matrix);
      }
      wheatInst.instanceMatrix.needsUpdate = true;
      container.add(wheatInst);

      c.mesh.add(container);
      this._chunkProps.push(container);
    }

    // Distant rolling hills (anchor to player Z)
    this._hills = new THREE.Group();
    const hillMat = getToonMaterial(0x4b8a2f);
    const hillGeo = new THREE.SphereGeometry(28, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2);
    for (let i = 0; i < 6; i += 1) {
      const h = new THREE.Mesh(hillGeo, hillMat);
      const side = i % 2 === 0 ? -1 : 1;
      h.position.set(side * (55 + (i % 3) * 18), -4, -50 - i * 24);
      h.scale.set(1.4, 0.55 + (i % 3) * 0.12, 1.6);
      this._hills.add(h);
    }
    this.group.add(this._hills);

    // Night Tour glowing fireflies (InstancedMesh = 1 draw call)
    const ffCount = 48;
    const ffGeo = new THREE.SphereGeometry(0.12, 6, 6);
    const ffMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    this._fireflies = new THREE.InstancedMesh(ffGeo, ffMat, ffCount);
    this._fireflies.visible = false;
    const fRng = new SeededRNG(404);
    for (let i = 0; i < ffCount; i += 1) {
      this._fireflyData.push({
        x: (i % 2 === 0 ? -1 : 1) * fRng.range(4.5, 16),
        y: fRng.range(0.8, 4.5),
        z: fRng.range(-75, 5),
        phase: fRng.range(0, Math.PI * 2),
      });
    }
    this.group.add(this._fireflies);
  }

  /**
   * Adjust scenery density for Low/Medium/High quality tiers.
   * @param {'low'|'medium'|'high'} quality
   */
  setQuality(quality) {
    const show = quality !== 'low';
    for (let i = 0; i < this._chunkProps.length; i += 1) {
      this._chunkProps[i].visible = show || i % 2 === 0;
    }
  }

  /**
   * Animate windmill blades, parallax hills, and night fireflies.
   * @param {number} dt
   * @param {number} playerZ
   * @param {boolean} isNight
   */
  update(dt, playerZ, isNight) {
    this._time += dt;
    _waterUniforms.uTime.value = this._time;
    for (let i = 0; i < this._windmills.length; i += 1) {
      this._windmills[i].rotation.z -= dt * 0.9;
    }

    if (this._hills) {
      this._hills.position.z = playerZ;
    }

    if (this._fireflies) {
      this._fireflies.visible = isNight;
      if (isNight) {
        for (let i = 0; i < this._fireflyData.length; i += 1) {
          const f = this._fireflyData[i];
          const s = 0.65 + Math.sin(this._time * 5 + f.phase) * 0.45;
          this._fireflyDummy.position.set(
            f.x + Math.sin(this._time * 1.4 + f.phase) * 0.8,
            f.y + Math.cos(this._time * 2.1 + f.phase) * 0.5,
            playerZ + f.z
          );
          this._fireflyDummy.scale.set(s, s, s);
          this._fireflyDummy.updateMatrix();
          this._fireflies.setMatrixAt(i, this._fireflyDummy.matrix);
        }
        this._fireflies.instanceMatrix.needsUpdate = true;
      }
    }
  }

  dispose() {
    this.scene.remove(this.group);
    this._windmills.length = 0;
    this._chunkProps.length = 0;
  }
}
