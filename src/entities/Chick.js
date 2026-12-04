import * as THREE from 'three';
import { getSkinById } from '../data/skins.js';
import { createBlobShadow, getCachedGeometry, getToonMaterial } from '../utils/geometry.js';
import { damp } from '../utils/math.js';
import { animateGearVisual, createGearVisual } from './GearFactory.js';
import { getEmoteById } from '../data/emotes.js';
import { applyEmotePose } from './ChickEmoteAnim.js';
import { createHatVisual } from '../data/cosmetics.js';

/**
 * Procedural low-poly Baby Chick hero with 5 skins and full procedural animations:
 * idle, run, jump, roll, stumble, fly (wings grow!), and caught.
 */
export class Chick {
  constructor(skinId = 'pip') {
    this.group = new THREE.Group();
    this.bodyPivot = new THREE.Group();
    this.group.add(this.bodyPivot);

    this.skin = getSkinById(skinId);
    this._animTime = 0;
    this._state = 'idle';
    this._flyBlend = 0;
    this._rainbowHue = 0;
    this._emoteTimer = 0;
    this.highContrast = false;
    this._outlineMat = null;

    // Animated limb references
    this._bodyMesh = null;
    this._headGroup = null;
    this._leftWing = null;
    this._rightWing = null;
    this._leftLeg = null;
    this._rightLeg = null;
    this._tail = null;
    this._accessoryGroup = null;
    this._bootsGroup = null;
    this._shadow = null;
    this._neonBodyMat = null;
    this._neonWingMat = null;
    this._gearMount = new THREE.Group();
    this._gearVisuals = { wings: null, magnet: null, boots: null, sled: null };
    this._hatVisual = null;
    this._previewGearPose = null;
    this._activeEmote = null;
    this._emoteCooldown = 0;
  }

  init() {
    this._shadow = createBlobShadow(0.55, 0.3);
    this.group.add(this._shadow);
    this._buildModel();
    this.bodyPivot.add(this._gearMount);
  }

  setGearSlot(slot, skinId) {
    if (this._gearVisuals[slot]) {
      this._gearMount.remove(this._gearVisuals[slot]);
      this._gearVisuals[slot] = null;
    }
    if (skinId) {
      const vis = createGearVisual(slot, skinId);
      this._gearMount.add(vis);
      this._gearVisuals[slot] = vis;
    }
  }

  clearAllGear() {
    for (const slot of ['wings', 'magnet', 'boots', 'sled']) {
      this.setGearSlot(slot, null);
    }
    this._previewGearPose = null;
  }

  setHat(hatId) {
    if (this._hatVisual) {
      this._gearMount.remove(this._hatVisual);
      this._hatVisual = null;
    }
    if (hatId && hatId !== 'none') {
      this._hatVisual = createHatVisual(hatId);
      this._gearMount.add(this._hatVisual);
    }
  }

  playEmote(emoteId) {
    const emote = getEmoteById(emoteId);
    this._activeEmote = emote;
    this._emoteDuration = emote.duration || 1.2;
    this._emoteTimer = this._emoteDuration;
  }

  setPreviewGearPose(slot) {
    this._previewGearPose = slot || null;
  }

  /**
   * Switch to another skin and rebuild procedural geometry/accessories.
   * @param {string} skinId
   */
  setSkin(skinId) {
    this.skin = getSkinById(skinId);
    this._clearBody();
    this._buildModel();
    this.bodyPivot.add(this._gearMount);
  }

  /**
   * Toggle Rubber Boots visual on feet.
   * @param {boolean} active
   */
  setBootsVisible(active) {
    if (this._bootsGroup) {
      this._bootsGroup.visible = active;
    }
  }

  _clearBody() {
    while (this.bodyPivot.children.length > 0) {
      this.bodyPivot.remove(this.bodyPivot.children[0]);
    }
    if (this._neonBodyMat) {
      this._neonBodyMat.dispose();
      this._neonBodyMat = null;
    }
    if (this._neonWingMat) {
      this._neonWingMat.dispose();
      this._neonWingMat = null;
    }
  }

  _buildModel() {
    const s = this.skin;
    let bodyMat;
    let wingMat;
    if (s.rainbow) {
      this._neonBodyMat = new THREE.MeshLambertMaterial({
        color: s.bodyColor,
        flatShading: true,
        emissive: 0x1e293b,
      });
      this._neonWingMat = new THREE.MeshLambertMaterial({
        color: s.wingColor,
        flatShading: true,
        emissive: 0x6d28d9,
        emissiveIntensity: 0.55,
      });
      bodyMat = this._neonBodyMat;
      wingMat = this._neonWingMat;
    } else {
      bodyMat = getToonMaterial(s.bodyColor);
      wingMat = getToonMaterial(s.wingColor);
    }
    const bellyMat = getToonMaterial(s.bellyColor);
    const beakMat = getToonMaterial(s.beakColor);
    const eyeMat = getToonMaterial(0x111111, { flatShading: false });
    const glintMat = getToonMaterial(0xffffff, { flatShading: false });

    // Round fluffy torso
    const bodyGeo = getCachedGeometry('chick_body', () => new THREE.SphereGeometry(0.42, 12, 10));
    this._bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
    this._bodyMesh.position.set(0, 0.52, 0);
    this._bodyMesh.scale.set(1.0, 0.96, 1.08);
    this._bodyMesh.castShadow = true;
    this.bodyPivot.add(this._bodyMesh);

    // Belly tuft
    const bellyGeo = getCachedGeometry('chick_belly', () => new THREE.SphereGeometry(0.3, 10, 8));
    const belly = new THREE.Mesh(bellyGeo, bellyMat);
    belly.position.set(0, 0.45, -0.18);
    belly.scale.set(0.92, 0.85, 0.72);
    this.bodyPivot.add(belly);

    // Tail tuft
    const tailGeo = getCachedGeometry('chick_tail', () => new THREE.ConeGeometry(0.14, 0.28, 6));
    this._tail = new THREE.Mesh(tailGeo, wingMat);
    this._tail.position.set(0, 0.58, 0.42);
    this._tail.rotation.x = 0.85;
    this.bodyPivot.add(this._tail);

    // Head group
    this._headGroup = new THREE.Group();
    this._headGroup.position.set(0, 0.96, -0.1);
    const headGeo = getCachedGeometry('chick_head', () => new THREE.SphereGeometry(0.32, 12, 10));
    const headMesh = new THREE.Mesh(headGeo, bodyMat);
    headMesh.castShadow = true;
    this._headGroup.add(headMesh);

    // Cute beak pointing forward (-Z)
    const beakGeo = getCachedGeometry('chick_beak', () => new THREE.ConeGeometry(0.11, 0.24, 6));
    const beak = new THREE.Mesh(beakGeo, beakMat);
    beak.rotation.x = -Math.PI / 2;
    beak.position.set(0, -0.02, -0.35);
    this._headGroup.add(beak);

    // Eyes
    const eyeGeo = getCachedGeometry('chick_eye', () => new THREE.SphereGeometry(0.055, 8, 8));
    const glintGeo = getCachedGeometry('chick_glint', () => new THREE.SphereGeometry(0.02, 6, 6));
    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(eyeGeo, eyeMat);
      eye.position.set(side * 0.14, 0.06, -0.26);
      this._headGroup.add(eye);
      const glint = new THREE.Mesh(glintGeo, glintMat);
      glint.position.set(side * 0.155, 0.08, -0.305);
      this._headGroup.add(glint);
    }

    // Skin-specific accessories
    this._accessoryGroup = new THREE.Group();
    this._buildAccessories(s.id, bodyMat);
    this._headGroup.add(this._accessoryGroup);
    this.bodyPivot.add(this._headGroup);

    // Wings (pivoted at shoulders so they flap & grow during Wing Boost)
    const wingGeo = getCachedGeometry('chick_wing', () => new THREE.BoxGeometry(0.26, 0.08, 0.34));
    this._leftWing = new THREE.Group();
    this._leftWing.position.set(-0.4, 0.58, 0);
    const lwMesh = new THREE.Mesh(wingGeo, wingMat);
    lwMesh.position.set(-0.12, 0, 0);
    this._leftWing.add(lwMesh);

    this._rightWing = new THREE.Group();
    this._rightWing.position.set(0.4, 0.58, 0);
    const rwMesh = new THREE.Mesh(wingGeo, wingMat);
    rwMesh.position.set(0.12, 0, 0);
    this._rightWing.add(rwMesh);
    this.bodyPivot.add(this._leftWing, this._rightWing);

    // Legs & feet
    const legGeo = getCachedGeometry(
      'chick_leg',
      () => new THREE.CylinderGeometry(0.035, 0.035, 0.24, 6)
    );
    const footGeo = getCachedGeometry('chick_foot', () => new THREE.BoxGeometry(0.13, 0.05, 0.2));
    this._leftLeg = new THREE.Group();
    this._leftLeg.position.set(-0.15, 0.24, 0);
    const lLegM = new THREE.Mesh(legGeo, beakMat);
    lLegM.position.y = -0.1;
    const lFootM = new THREE.Mesh(footGeo, beakMat);
    lFootM.position.set(0, -0.22, -0.05);
    this._leftLeg.add(lLegM, lFootM);

    this._rightLeg = new THREE.Group();
    this._rightLeg.position.set(0.15, 0.24, 0);
    const rLegM = new THREE.Mesh(legGeo, beakMat);
    rLegM.position.y = -0.1;
    const rFootM = new THREE.Mesh(footGeo, beakMat);
    rFootM.position.set(0, -0.22, -0.05);
    this._rightLeg.add(rLegM, rFootM);
    this.bodyPivot.add(this._leftLeg, this._rightLeg);

    // Optional Rubber Boots power-up overlay
    const bootMat = getToonMaterial(0x22c55e);
    const bootGeo = getCachedGeometry('rubber_boot', () => new THREE.BoxGeometry(0.18, 0.16, 0.26));
    this._bootsGroup = new THREE.Group();
    const lb = new THREE.Mesh(bootGeo, bootMat);
    lb.position.set(-0.15, 0.08, -0.04);
    const rb = new THREE.Mesh(bootGeo, bootMat);
    rb.position.set(0.15, 0.08, -0.04);
    this._bootsGroup.add(lb, rb);
    this._bootsGroup.visible = false;
    this.bodyPivot.add(this._bootsGroup);

    // Subtle inverted-hull readability outline so the player always pops at high speed
    this._outlineMat = new THREE.MeshBasicMaterial({
      color: this.highContrast ? 0xffffff : 0x231b14,
      side: THREE.BackSide,
    });
    const bodyOutline = new THREE.Mesh(bodyGeo, this._outlineMat);
    bodyOutline.position.copy(this._bodyMesh.position);
    bodyOutline.scale.set(1.09, 1.05, 1.16);
    this.bodyPivot.add(bodyOutline);

    const headOutline = new THREE.Mesh(headGeo, this._outlineMat);
    headOutline.scale.setScalar(1.1);
    this._headGroup.add(headOutline);

    // Prioritize player render order above the Giant Hen
    this.group.traverse((obj) => {
      if (obj.isMesh) obj.renderOrder = 5;
    });
  }

  /**
   * Trigger a joyful menu/wardrobe idle emote (hop + spin + wing flutter).
   */
  triggerEmote() {
    this._emoteTimer = 0.75;
  }

  /**
   * Toggle high-contrast accessibility outline on the player.
   * @param {boolean} enabled
   */
  setHighContrast(enabled) {
    this.highContrast = Boolean(enabled);
    if (this._outlineMat) {
      this._outlineMat.color.setHex(this.highContrast ? 0xffffff : 0x231b14);
    }
  }

  _buildAccessories(skinId, bodyMat) {
    if (skinId === 'pip') {
      // Cute tiny head fluff tuft
      const tuftGeo = getCachedGeometry('pip_tuft', () => new THREE.ConeGeometry(0.06, 0.16, 5));
      const tuft = new THREE.Mesh(tuftGeo, bodyMat);
      tuft.position.set(0, 0.34, 0.02);
      tuft.rotation.x = -0.2;
      this._accessoryGroup.add(tuft);
    } else if (skinId === 'spark') {
      // Spiky mohawk crest + punk goggles
      const spikeGeo = getCachedGeometry(
        'spark_spike',
        () => new THREE.ConeGeometry(0.07, 0.24, 5)
      );
      const spikeMat = getToonMaterial(0xffd166);
      for (let i = 0; i < 3; i += 1) {
        const sp = new THREE.Mesh(spikeGeo, spikeMat);
        sp.position.set(0, 0.35 - i * 0.03, -0.08 + i * 0.12);
        sp.rotation.x = -0.25 + i * 0.28;
        this._accessoryGroup.add(sp);
      }
      const goggleMat = getToonMaterial(0x1e293b);
      const lensMat = getToonMaterial(0x38bdf8, { emissive: 0x0284c7, emissiveIntensity: 0.4 });
      const strap = new THREE.Mesh(
        getCachedGeometry('spark_strap', () => new THREE.BoxGeometry(0.66, 0.07, 0.62)),
        goggleMat
      );
      strap.position.set(0, 0.16, 0);
      this._accessoryGroup.add(strap);
      for (const side of [-1, 1]) {
        const lens = new THREE.Mesh(
          getCachedGeometry('spark_lens', () => new THREE.CylinderGeometry(0.09, 0.09, 0.06, 10)),
          lensMat
        );
        lens.rotation.x = Math.PI / 2;
        lens.position.set(side * 0.13, 0.16, -0.31);
        this._accessoryGroup.add(lens);
      }
    } else if (skinId === 'cloud') {
      // Round professor glasses + red bow tie
      const frameMat = getToonMaterial(0x334155);
      const glassGeo = getCachedGeometry(
        'cloud_ring',
        () => new THREE.TorusGeometry(0.09, 0.018, 6, 12)
      );
      for (const side of [-1, 1]) {
        const ring = new THREE.Mesh(glassGeo, frameMat);
        ring.position.set(side * 0.14, 0.06, -0.3);
        this._accessoryGroup.add(ring);
      }
      const bridge = new THREE.Mesh(
        getCachedGeometry('cloud_bridge', () => new THREE.BoxGeometry(0.1, 0.02, 0.02)),
        frameMat
      );
      bridge.position.set(0, 0.06, -0.3);
      this._accessoryGroup.add(bridge);

      const bowMat = getToonMaterial(0xd9483b);
      const bowGeo = getCachedGeometry('cloud_bow', () => new THREE.ConeGeometry(0.08, 0.14, 4));
      for (const side of [-1, 1]) {
        const b = new THREE.Mesh(bowGeo, bowMat);
        b.position.set(side * 0.07, -0.28, -0.26);
        b.rotation.z = side * (Math.PI / 2);
        this._accessoryGroup.add(b);
      }
    } else if (skinId === 'dusty') {
      // Cowboy hat + purple bandana
      const hatMat = getToonMaterial(0x6b4423);
      const brim = new THREE.Mesh(
        getCachedGeometry('dusty_brim', () => new THREE.CylinderGeometry(0.46, 0.48, 0.05, 12)),
        hatMat
      );
      brim.position.set(0, 0.28, 0);
      const crown = new THREE.Mesh(
        getCachedGeometry('dusty_crown', () => new THREE.CylinderGeometry(0.24, 0.28, 0.24, 10)),
        hatMat
      );
      crown.position.set(0, 0.41, 0);
      const band = new THREE.Mesh(
        getCachedGeometry('dusty_band', () => new THREE.CylinderGeometry(0.27, 0.27, 0.06, 10)),
        getToonMaterial(0x8d5a97)
      );
      band.position.set(0, 0.32, 0);
      this._accessoryGroup.add(brim, crown, band);
    } else if (skinId === 'neon') {
      // Cool dark sunglasses
      const shadeMat = getToonMaterial(0x0f172a);
      const visor = new THREE.Mesh(
        getCachedGeometry('neon_visor', () => new THREE.BoxGeometry(0.44, 0.12, 0.08)),
        shadeMat
      );
      visor.position.set(0, 0.07, -0.31);
      this._accessoryGroup.add(visor);
    } else if (skinId === 'waddles' || skinId === 'honk') {
      // Wide flat duck/goose bill
      const bill = new THREE.Mesh(
        getCachedGeometry('duck_bill', () => new THREE.BoxGeometry(0.26, 0.08, 0.3)),
        getToonMaterial(this.skin.beakColor)
      );
      bill.position.set(0, -0.04, -0.38);
      this._accessoryGroup.add(bill);
    } else if (skinId === 'gobbles') {
      // Colorful autumn turkey fan tail
      const fanColors = [0xdc2626, 0xea580c, 0xeab308];
      const fanGeo = getCachedGeometry('turkey_fan', () => new THREE.BoxGeometry(0.16, 0.45, 0.06));
      for (let i = -2; i <= 2; i += 1) {
        const f = new THREE.Mesh(fanGeo, getToonMaterial(fanColors[Math.abs(i) % 3]));
        f.position.set(i * 0.12, -0.22, 0.56);
        f.rotation.z = -i * 0.25;
        this._accessoryGroup.add(f);
      }
    } else if (skinId === 'hoot') {
      // Owl ear tufts & glowing yellow night eyes
      const tuftGeo = getCachedGeometry('owl_tuft', () => new THREE.ConeGeometry(0.08, 0.22, 5));
      for (const side of [-1, 1]) {
        const t = new THREE.Mesh(tuftGeo, bodyMat);
        t.position.set(side * 0.22, 0.28, -0.02);
        t.rotation.z = -side * 0.35;
        this._accessoryGroup.add(t);
      }
    } else if (skinId === 'truffle') {
      // Pink piglet snout disc + floppy ears
      const snout = new THREE.Mesh(
        getCachedGeometry('pig_snout', () => new THREE.CylinderGeometry(0.13, 0.14, 0.12, 10)),
        getToonMaterial(0xf472b6)
      );
      snout.rotation.x = Math.PI / 2;
      snout.position.set(0, -0.03, -0.35);
      this._accessoryGroup.add(snout);
      const earGeo = getCachedGeometry('pig_ear', () => new THREE.BoxGeometry(0.14, 0.18, 0.08));
      for (const side of [-1, 1]) {
        const e = new THREE.Mesh(earGeo, bodyMat);
        e.position.set(side * 0.26, 0.22, -0.05);
        e.rotation.z = -side * 0.45;
        this._accessoryGroup.add(e);
      }
    } else if (skinId === 'clover') {
      // Tall flopping bunny ears
      const earGeo = getCachedGeometry('bunny_ear', () => new THREE.BoxGeometry(0.11, 0.52, 0.09));
      for (const side of [-1, 1]) {
        const e = new THREE.Mesh(earGeo, bodyMat);
        e.position.set(side * 0.14, 0.48, 0.02);
        e.rotation.z = -side * 0.15;
        this._accessoryGroup.add(e);
      }
    } else if (skinId === 'sprout' || skinId === 'ember') {
      // Curved horns (goat / baby dragon) + dragon dorsal spikes
      const hornGeo = getCachedGeometry('horn_geo', () => new THREE.ConeGeometry(0.06, 0.26, 5));
      const hornMat = getToonMaterial(skinId === 'ember' ? 0xfde047 : 0xe5dec9);
      for (const side of [-1, 1]) {
        const h = new THREE.Mesh(hornGeo, hornMat);
        h.position.set(side * 0.16, 0.34, 0.02);
        h.rotation.z = -side * 0.32;
        this._accessoryGroup.add(h);
      }
    } else if (skinId === 'woolly') {
      // Fluffy wool head puff
      const wool = new THREE.Mesh(
        getCachedGeometry('lamb_wool', () => new THREE.DodecahedronGeometry(0.24, 0)),
        getToonMaterial(0xffffff)
      );
      wool.position.set(0, 0.28, 0.02);
      this._accessoryGroup.add(wool);
    }
  }

  /**
   * Update procedural animation and transform from PlayerController state.
   * @param {number} dt
   * @param {object} ctrlState
   */
  update(dt, ctrlState) {
    this._animTime += dt;

    // Rainbow color cycling for Neon skin
    if (this._neonBodyMat && this._neonWingMat) {
      this._rainbowHue = (this._rainbowHue + dt * 0.25) % 1;
      this._neonBodyMat.color.setHSL(this._rainbowHue, 0.85, 0.6);
      this._neonWingMat.color.setHSL((this._rainbowHue + 0.35) % 1, 0.9, 0.58);
    }

    const state = ctrlState.animState || 'idle';
    this._state = state;

    // Position & shadow height
    if (!this._prevPos) {
      this._prevPos = new THREE.Vector3(ctrlState.x, ctrlState.y, ctrlState.z);
      this._currPos = new THREE.Vector3(ctrlState.x, ctrlState.y, ctrlState.z);
    } else {
      this._prevPos.copy(this._currPos);
      this._currPos.set(ctrlState.x, ctrlState.y, ctrlState.z);
    }
    this.group.position.copy(this._currPos);
    if (this._shadow) {
      const groundH = ctrlState.groundY || 0;
      const heightAboveGround = Math.max(0, ctrlState.y - groundH);
      this._shadow.position.y = -heightAboveGround + 0.03;
      const sScale = Math.max(0.2, 0.55 - heightAboveGround * 0.05);
      this._shadow.scale.set(sScale, 1, sScale);
      this._shadow.visible = heightAboveGround < 6.5;
    }

    // Smooth lane roll tilt + wing growth blend
    const targetFly = state === 'fly' ? 1 : 0;
    this._flyBlend = damp(this._flyBlend, targetFly, 10, dt);

    const wingScaleX = 1 + this._flyBlend * 2.1;
    const wingScaleZ = 1 + this._flyBlend * 0.8;
    this._leftWing.scale.set(wingScaleX, 1, wingScaleZ);
    this._rightWing.scale.set(wingScaleX, 1, wingScaleZ);

    // Reset base pivot transforms before applying state animation
    this.bodyPivot.rotation.set(0, 0, ctrlState.tiltZ || 0);
    this.bodyPivot.scale.set(1, 1, 1);
    this.bodyPivot.position.set(0, 0, 0);

    const speedRatio = ctrlState.speed ? ctrlState.speed / 16 : 1;

    if (state === 'idle') {
      if (this._emoteTimer > 0) {
        this._emoteTimer = Math.max(0, this._emoteTimer - dt);
        const dur = this._emoteDuration || 1.2;
        const p = Math.min(1, Math.max(0, 1 - this._emoteTimer / dur));
        applyEmotePose(this._activeEmote?.pose || 'wave', p, {
          bodyPivot: this.bodyPivot,
          headGroup: this._headGroup,
          leftWing: this._leftWing,
          rightWing: this._rightWing,
          leftLeg: this._leftLeg,
          rightLeg: this._rightLeg,
        });
      } else {
        const bob = Math.sin(this._animTime * 3.2) * 0.05;
        this.bodyPivot.position.y = bob;
        this._headGroup.rotation.y = Math.sin(this._animTime * 1.4) * 0.22;
        this._leftWing.rotation.z = 0.25 + Math.sin(this._animTime * 3.2) * 0.08;
        this._rightWing.rotation.z = -0.25 - Math.sin(this._animTime * 3.2) * 0.08;
        this._leftLeg.rotation.x = 0;
        this._rightLeg.rotation.x = 0;
      }
    } else if (state === 'run') {
      const freq = 14 * speedRatio;
      const stride = Math.sin(this._animTime * freq);
      this.bodyPivot.position.y = Math.abs(stride) * 0.1;
      this.bodyPivot.rotation.x = -0.14;
      this._headGroup.rotation.y = stride * 0.06;
      this._leftLeg.rotation.x = stride * 0.85;
      this._rightLeg.rotation.x = -stride * 0.85;
      this._leftWing.rotation.z = 0.2 + Math.sin(this._animTime * freq) * 0.28;
      this._rightWing.rotation.z = -0.2 - Math.sin(this._animTime * freq) * 0.28;
    } else if (state === 'jump') {
      this.bodyPivot.scale.set(0.92, 1.12, 0.94);
      this.bodyPivot.rotation.x = -0.2;
      this._leftWing.rotation.z = -0.55 + Math.sin(this._animTime * 22) * 0.35;
      this._rightWing.rotation.z = 0.55 - Math.sin(this._animTime * 22) * 0.35;
      this._leftLeg.rotation.x = 0.45;
      this._rightLeg.rotation.x = -0.35;
    } else if (state === 'roll') {
      if (this.skin.bellySlideRoll) {
        // Frost the Penguin does a slick belly-slide roll!
        this.bodyPivot.scale.set(1.05, 0.56, 1.35);
        this.bodyPivot.position.y = 0.08;
        this.bodyPivot.rotation.x = -Math.PI * 0.42;
      } else {
        this.bodyPivot.scale.set(1.12, 0.52, 1.12);
        this.bodyPivot.position.y = 0.05;
        this.bodyPivot.rotation.x = -(this._animTime * 15) % (Math.PI * 2);
      }
      this._leftWing.rotation.z = 0.8;
      this._rightWing.rotation.z = -0.8;
    } else if (state === 'fly') {
      const flap = Math.sin(this._animTime * 18) * 0.72;
      this.bodyPivot.position.y = Math.sin(this._animTime * 6) * 0.12;
      this.bodyPivot.rotation.x = -0.28;
      this._leftWing.rotation.z = flap;
      this._rightWing.rotation.z = -flap;
      this._leftLeg.rotation.x = 0.7;
      this._rightLeg.rotation.x = 0.7;
    } else if (state === 'stumble') {
      this.bodyPivot.rotation.z += Math.sin(this._animTime * 35) * 0.35;
      this.bodyPivot.rotation.x = 0.25;
      this._leftWing.rotation.z = -0.8;
      this._rightWing.rotation.z = 0.8;
    } else if (state === 'caught') {
      this.bodyPivot.rotation.z = Math.sin(this._animTime * 26) * 0.4;
      this.bodyPivot.scale.set(1.1, 0.85, 1.1);
      this._leftWing.rotation.z = -0.9;
      this._rightWing.rotation.z = 0.9;
    }

    // Animate mounted 3D gear visuals (Wardrobe preview + In-Run parity)
    for (const slot of ['wings', 'magnet', 'boots', 'sled']) {
      if (this._gearVisuals[slot]) {
        animateGearVisual(this._gearVisuals[slot], this._animTime);
      }
    }
    if (state === 'idle' && this._previewGearPose) {
      if (this._previewGearPose === 'wings') {
        this.bodyPivot.position.y = 0.35 + Math.sin(this._animTime * 4.5) * 0.1;
      } else if (this._previewGearPose === 'boots') {
        this.bodyPivot.position.y = Math.max(0, Math.sin(this._animTime * 4.2)) * 0.42;
      } else if (this._previewGearPose === 'sled') {
        this.bodyPivot.position.y = 0.22 + Math.sin(this._animTime * 5) * 0.04;
      }
    }

    // Blink visibility when invulnerable or Wing Boost ending
    if (ctrlState.blink) {
      this.bodyPivot.visible = Math.floor(this._animTime * 16) % 2 === 0;
    } else {
      this.bodyPivot.visible = true;
    }
  }

  shiftZ(deltaZ) {
    if (this._prevPos) this._prevPos.z += deltaZ;
    if (this._currPos) this._currPos.z += deltaZ;
    this.group.position.z += deltaZ;
  }

  applyInterpolation(alpha) {
    if (this._prevPos && this._currPos) {
      this.group.position.lerpVectors(this._prevPos, this._currPos, alpha);
    }
  }

  reset() {
    this._animTime = 0;
    this._flyBlend = 0;
    this._prevPos = null;
    this._currPos = null;
    this.clearAllGear();
    this.bodyPivot.visible = true;
    this.setBootsVisible(false);
  }

  dispose() {
    this._clearBody();
  }
}
