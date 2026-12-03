import * as THREE from 'three';
import { getGearSkin } from '../data/gearSkins.js';
import { getToonMaterial } from '../utils/geometry.js';

/**
 * Single unified 3D Gear Factory (V3-C Section 4.1) used by Wardrobe live preview,
 * Main Menu showcase, and in-run power-up visuals for 100% visual parity.
 *
 * @param {'wings'|'magnet'|'boots'|'sled'} slot
 * @param {string} skinId
 * @returns {THREE.Group}
 */
export function createGearVisual(slot, skinId) {
  const skin = getGearSkin(slot, skinId);
  const g = new THREE.Group();
  const mainMat = getToonMaterial(skin.color, {
    roughness: skin.rarity === 'legendary' ? 0.25 : 0.45,
    metalness: skin.id === 'steampunk' || skin.id === 'golden_shoe' ? 0.65 : 0.15,
    emissive: skin.rarity === 'legendary' || skin.rarity === 'epic' ? skin.accent : 0x000000,
    emissiveIntensity: skin.rarity === 'legendary' ? 0.45 : skin.rarity === 'epic' ? 0.2 : 0,
  });
  const accMat = getToonMaterial(skin.accent, { roughness: 0.35, metalness: 0.2 });

  if (slot === 'wings') {
    const leftPivot = new THREE.Group();
    const rightPivot = new THREE.Group();
    leftPivot.position.set(-0.36, 0.72, -0.22);
    rightPivot.position.set(0.36, 0.72, -0.22);

    const isWide = skin.id === 'butterfly' || skin.id === 'dragonfly' || skin.id === 'angel';
    const wW = isWide ? 1.05 : 0.9;
    const wH = skin.id === 'butterfly' ? 0.72 : 0.42;

    for (const [pivot, dir] of [
      [leftPivot, -1],
      [rightPivot, 1],
    ]) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(wW, wH, 0.08), mainMat);
      blade.position.set(dir * (wW * 0.5), 0.05, 0);
      blade.rotation.y = dir * 0.22;
      blade.castShadow = true;
      pivot.add(blade);

      const trim = new THREE.Mesh(new THREE.BoxGeometry(wW * 0.75, wH * 0.42, 0.1), accMat);
      trim.position.set(dir * (wW * 0.56), 0.12, 0.02);
      trim.rotation.y = dir * 0.22;
      pivot.add(trim);

      if (skin.id === 'steampunk') {
        const gear = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.04, 6, 12), accMat);
        gear.position.set(dir * 0.35, 0.04, -0.06);
        pivot.add(gear);
      } else if (skin.id === 'angel') {
        const halo = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.04, 8, 16), accMat);
        halo.rotation.x = Math.PI / 2;
        halo.position.set(0, 1.55, 0);
        if (dir === 1) g.add(halo);
      }
    }

    g.add(leftPivot, rightPivot);
    g.userData = { slot: 'wings', skinId: skin.id, leftPivot, rightPivot };
    return g;
  }

  if (slot === 'magnet') {
    const hover = new THREE.Group();
    hover.position.set(0, 1.62, 0);

    if (skin.id === 'carrot') {
      const body = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.56, 8), mainMat);
      body.rotation.z = Math.PI;
      hover.add(body);
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.24, 6), accMat);
      leaf.position.y = 0.34;
      hover.add(leaf);
    } else if (skin.id === 'crystal') {
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), mainMat);
      hover.add(gem);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.03, 6, 16), accMat);
      hover.add(ring);
    } else if (skin.id === 'cheese') {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.16, 10), mainMat);
      wheel.rotation.x = Math.PI / 2;
      hover.add(wheel);
    } else if (skin.id === 'black_hole') {
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), mainMat);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.04, 8, 18), accMat);
      ring.rotation.x = Math.PI * 0.38;
      hover.add(orb, ring);
    } else {
      // Classic U-shaped horseshoe / U-magnet
      const arch = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.07, 8, 16, Math.PI), mainMat);
      hover.add(arch);
      for (const sx of [-0.24, 0.24]) {
        const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.14, 8), accMat);
        tip.position.set(sx, -0.07, 0);
        hover.add(tip);
      }
    }

    // Orbiting mini-feathers to communicate magnetic pull
    const orbiters = new THREE.Group();
    const fGeo = new THREE.BoxGeometry(0.08, 0.16, 0.03);
    for (let i = 0; i < 3; i += 1) {
      const ang = (i / 3) * Math.PI * 2;
      const f = new THREE.Mesh(fGeo, accMat);
      f.position.set(Math.cos(ang) * 0.55, 0, Math.sin(ang) * 0.55);
      orbiters.add(f);
    }
    hover.add(orbiters);

    g.add(hover);
    g.userData = { slot: 'magnet', skinId: skin.id, hover, orbiters };
    return g;
  }

  if (slot === 'boots') {
    const leftBoot = new THREE.Group();
    const rightBoot = new THREE.Group();
    leftBoot.position.set(-0.2, 0.14, 0.04);
    rightBoot.position.set(0.2, 0.14, 0.04);

    for (const b of [leftBoot, rightBoot]) {
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.24, 8), mainMat);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.12, 0.32), mainMat);
      foot.position.set(0, -0.08, 0.08);
      const sole = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 0.34), accMat);
      sole.position.set(0, -0.14, 0.08);
      b.add(shaft, foot, sole);

      if (skin.id === 'rocket' || skin.id === 'jet') {
        const thruster = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 7), accMat);
        thruster.position.set(0, -0.05, -0.14);
        thruster.rotation.x = Math.PI * 0.5;
        b.add(thruster);
      } else if (skin.id === 'spring') {
        const coil = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.025, 6, 12), accMat);
        coil.rotation.x = Math.PI / 2;
        coil.position.y = -0.16;
        b.add(coil);
      }
    }

    g.add(leftBoot, rightBoot);
    g.userData = { slot: 'boots', skinId: skin.id, leftBoot, rightBoot };
    return g;
  }

  // Sled (under character)
  const deck = new THREE.Group();
  deck.position.set(0, 0.08, 0);
  if (skin.id === 'tire_ring') {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.16, 10, 18), mainMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.08;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.1, 12), accMat);
    hub.position.y = 0.06;
    deck.add(ring, hub);
  } else if (skin.id === 'pumpkin') {
    const base = new THREE.Mesh(new THREE.SphereGeometry(0.62, 12, 8), mainMat);
    base.scale.set(1.05, 0.36, 1.35);
    base.position.y = 0.12;
    const trim = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.05, 6, 14), accMat);
    trim.rotation.x = Math.PI / 2;
    trim.position.y = 0.2;
    deck.add(base, trim);
  } else {
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(skin.id === 'surfboard' ? 0.72 : 1.05, 0.16, 1.55),
      mainMat
    );
    board.position.y = 0.08;
    board.castShadow = true;
    deck.add(board);
    for (const sx of [-0.42, 0.42]) {
      const runner = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 1.65), accMat);
      runner.position.set(sx, -0.02, 0);
      deck.add(runner);
    }
  }

  g.add(deck);
  g.userData = { slot: 'sled', skinId: skin.id, deck };
  return g;
}

/**
 * Animate any GearFactory visual smoothly in Wardrobe preview or in-run.
 * @param {THREE.Group} gearGroup
 * @param {number} time
 */
export function animateGearVisual(gearGroup, time) {
  if (!gearGroup || !gearGroup.userData) return;
  const { slot, leftPivot, rightPivot, hover, orbiters, deck } = gearGroup.userData;
  if (slot === 'wings' && leftPivot && rightPivot) {
    const flap = Math.sin(time * 10) * 0.55;
    leftPivot.rotation.z = 0.15 + flap;
    rightPivot.rotation.z = -0.15 - flap;
  } else if (slot === 'magnet' && hover) {
    hover.position.y = 1.62 + Math.sin(time * 4.5) * 0.1;
    hover.rotation.y = time * 2.2;
    if (orbiters) orbiters.rotation.y = -time * 5.0;
  } else if (slot === 'sled' && deck) {
    deck.position.y = 0.08 + Math.sin(time * 5) * 0.04;
    deck.rotation.z = Math.sin(time * 3) * 0.06;
  }
}
