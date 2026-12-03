import * as THREE from 'three';
import { BALANCE } from '../data/balance.js';
import { getCachedGeometry, getToonMaterial } from '../utils/geometry.js';

export const LIVESTOCK_SPECIES = ['cow', 'horse', 'donkey', 'sheep'];

const COAT_PALETTES = {
  cow: {
    meadow: [0xf7f7f5, 0xf2efe9, 0x8b5a2b],
    autumn: [0x8b5a2b, 0xa16207, 0xf5f0e6],
    winter: [0xf4f4f5, 0x6b4423, 0xe2e8f0],
    ranch: [0x9a4c28, 0xb45309, 0xd97706],
    alpine: [0x7c4a24, 0x925930, 0xf5f0e6],
    lavender: [0xf7f5f0, 0xd6c7b2, 0x8b5a2b],
  },
  horse: {
    meadow: [0x8b4513, 0x5c3317, 0xd4a373, 0x2c2520],
    autumn: [0x9a3412, 0x7c2d12, 0xb45309],
    winter: [0xe2e8f0, 0x64748b, 0x334155],
    ranch: [0xb45309, 0xd97706, 0x451a03],
    alpine: [0x78350f, 0x57534e, 0xd6d3d1],
    lavender: [0xf8fafc, 0xf1f5f9, 0xd6c7b2],
  },
  donkey: {
    meadow: [0x7c7f85, 0x6b7280, 0x8b8680],
    autumn: [0x857f74, 0x78716c],
    winter: [0x94a3b8, 0x64748b],
    ranch: [0x8c7b6b, 0x78685a],
    alpine: [0x71717a, 0x64748b],
    lavender: [0x9ca3af, 0x8b8680],
  },
  sheep: {
    meadow: [0xf8f6f0, 0xf1ede4, 0xe7e2d5],
    autumn: [0xf3ead8, 0xe8dcc4],
    winter: [0xf8fafc, 0xe0f2fe],
    ranch: [0xede0c8, 0xd6c7b2],
    alpine: [0xf8fafc, 0xf1f5f9],
    lavender: [0xfaf5ff, 0xf3e8ff],
  },
};

export const ANIMAL_SPEC = {
  sheep: { topY: BALANCE.HERD_HEIGHTS.sheep, legH: 0.56, bodyR: 0.54, bodyL: 1.15, saddleH: 0.0 },
  donkey: {
    topY: BALANCE.HERD_HEIGHTS.donkey,
    legH: 0.96,
    bodyR: 0.44,
    bodyL: 1.28,
    saddleH: 0.24,
  },
  cow: { topY: BALANCE.HERD_HEIGHTS.cow, legH: 1.02, bodyR: 0.62, bodyL: 1.45, saddleH: 0.3 },
  horse: { topY: BALANCE.HERD_HEIGHTS.horse, legH: 1.38, bodyR: 0.52, bodyL: 1.5, saddleH: 0.3 },
};

/**
 * Builds an articulated, unmistakable procedural farm animal (V3-B):
 * - Rounded torso / wool puffs with daylight under belly
 * - 4 pivoted legs with dark hooves (no foot sliding when driven by ground speed)
 * - Neck, sculpted head, muzzle/snout, eyes with specular highlight, species ears, animated tail
 * - Clearly readable rope-strapped hay pack-saddle (or woolly back for sheep) at topY
 */
export function buildLivestockAnimal(species, variantIdx = 0, regionId = 'meadow') {
  const spec = ANIMAL_SPEC[species] || ANIMAL_SPEC.cow;
  const g = new THREE.Group();
  const bodyPivot = new THREE.Group();
  g.add(bodyPivot);

  const pal = COAT_PALETTES[species]?.[regionId] || COAT_PALETTES[species]?.meadow || [0xf5f5f5];
  const coatHex = pal[variantIdx % pal.length];
  const coatMat = getToonMaterial(coatHex, { roughness: species === 'sheep' ? 0.95 : 0.8 });
  const darkMat = getToonMaterial(0x231c18, { roughness: 0.65 });
  const hoofMat = getToonMaterial(0x1e1916, { roughness: 0.55 });
  const eyeWhiteMat = getToonMaterial(0xffffff, { roughness: 0.2, metalness: 0.05 });
  const snoutMat = getToonMaterial(
    species === 'cow' ? 0xf2b5b5 : species === 'donkey' ? 0xd6cfc7 : 0x3b2f2a,
    { roughness: 0.6 }
  );

  const bellyY = spec.legH + spec.bodyR * 0.85;

  // 1. Organic torso (daylight clearly visible under belly)
  if (species === 'sheep') {
    const woolGeo = getCachedGeometry(
      'sheep_wool_ball',
      () => new THREE.IcosahedronGeometry(0.42, 1)
    );
    const puffs = [
      [0, bellyY, 0, 1.35, 1.15, 1.55],
      [-0.28, bellyY + 0.08, 0.26, 0.9, 0.88, 0.95],
      [0.28, bellyY + 0.08, 0.26, 0.9, 0.88, 0.95],
      [-0.26, bellyY + 0.06, -0.32, 0.88, 0.85, 0.95],
      [0.26, bellyY + 0.06, -0.32, 0.88, 0.85, 0.95],
      [0, bellyY + 0.24, 0, 1.18, 0.72, 1.35],
    ];
    for (const [px, py, pz, sx, sy, sz] of puffs) {
      const m = new THREE.Mesh(woolGeo, coatMat);
      m.position.set(px, py, pz);
      m.scale.set(sx, sy, sz);
      m.castShadow = true;
      m.receiveShadow = true;
      bodyPivot.add(m);
    }
  } else {
    const torsoGeo = getCachedGeometry(
      `livestock_torso_${species}`,
      () => new THREE.CapsuleGeometry(spec.bodyR, spec.bodyL * 0.65, 6, 12)
    );
    const torso = new THREE.Mesh(torsoGeo, coatMat);
    torso.rotation.x = Math.PI / 2;
    torso.scale.set(species === 'cow' ? 1.12 : 0.92, 1.0, 1.0);
    torso.position.set(0, bellyY, 0);
    torso.castShadow = true;
    torso.receiveShadow = true;
    bodyPivot.add(torso);

    // Cow patches + udder
    if (species === 'cow') {
      const spotMat = getToonMaterial(regionId === 'ranch' ? 0x5c2b12 : 0x26211e);
      const spotGeo = getCachedGeometry('cow_patch_v3', () => new THREE.SphereGeometry(0.48, 8, 6));
      for (const [sx, sy, sz] of [
        [-0.36, bellyY + 0.14, 0.22],
        [0.34, bellyY + 0.06, -0.32],
      ]) {
        const sp = new THREE.Mesh(spotGeo, spotMat);
        sp.position.set(sx, sy, sz);
        sp.scale.set(0.75, 0.72, 1.15);
        bodyPivot.add(sp);
      }
      const udder = new THREE.Mesh(
        getCachedGeometry('cow_udder', () => new THREE.SphereGeometry(0.22, 8, 6)),
        snoutMat
      );
      udder.position.set(0, spec.legH + 0.08, -0.35);
      bodyPivot.add(udder);
    }
  }

  // 2. Four articulated legs with hooves
  const legs = [];
  const legR = species === 'sheep' ? 0.095 : species === 'cow' ? 0.125 : 0.105;
  const legGeo = getCachedGeometry(
    `livestock_leg_${species}`,
    () => new THREE.CylinderGeometry(legR * 1.15, legR * 0.85, spec.legH, 7)
  );
  const hoofGeo = getCachedGeometry(
    `livestock_hoof_${species}`,
    () => new THREE.CylinderGeometry(legR * 0.95, legR * 1.1, 0.14, 7)
  );
  const legColorMat = species === 'sheep' ? darkMat : coatMat;
  const legX = species === 'cow' ? 0.42 : species === 'sheep' ? 0.32 : 0.34;
  const legZ = spec.bodyL * 0.42;
  const legCoords = [
    [-legX, legZ],
    [legX, legZ],
    [-legX, -legZ],
    [legX, -legZ],
  ];
  for (let i = 0; i < 4; i += 1) {
    const hip = new THREE.Group();
    hip.position.set(legCoords[i][0], spec.legH, legCoords[i][1]);
    const legMesh = new THREE.Mesh(legGeo, legColorMat);
    legMesh.position.y = -spec.legH * 0.5;
    legMesh.castShadow = true;
    hip.add(legMesh);
    const hoof = new THREE.Mesh(hoofGeo, hoofMat);
    hoof.position.y = -spec.legH + 0.07;
    hip.add(hoof);
    bodyPivot.add(hip);
    legs.push(hip);
  }

  // 3. Neck & Head group (pivoted for grazing / gallop bob)
  const headGroup = new THREE.Group();
  const neckZ = spec.bodyL * 0.54;
  headGroup.position.set(0, bellyY + spec.bodyR * 0.28, neckZ);
  bodyPivot.add(headGroup);

  const neckLen =
    species === 'horse' ? 0.85 : species === 'donkey' ? 0.62 : species === 'cow' ? 0.45 : 0.3;
  const neckMesh = new THREE.Mesh(
    getCachedGeometry(
      `livestock_neck_${species}`,
      () => new THREE.CylinderGeometry(0.22, 0.32, neckLen, 8)
    ),
    species === 'sheep' ? darkMat : coatMat
  );
  neckMesh.position.set(0, neckLen * 0.28, neckLen * 0.28);
  neckMesh.rotation.x = Math.PI * 0.24;
  headGroup.add(neckMesh);

  const headMat = species === 'sheep' ? darkMat : coatMat;
  const headY = neckLen * 0.55;
  const headZ = neckLen * 0.58;
  const headMesh = new THREE.Mesh(
    getCachedGeometry(
      `livestock_head_${species}`,
      () =>
        new THREE.BoxGeometry(
          species === 'cow' ? 0.56 : 0.42,
          species === 'cow' ? 0.52 : 0.44,
          species === 'horse' ? 0.78 : 0.6
        )
    ),
    headMat
  );
  headMesh.position.set(0, headY, headZ);
  headMesh.castShadow = true;
  headGroup.add(headMesh);

  // Muzzle / Snout
  const muzzle = new THREE.Mesh(
    getCachedGeometry(`livestock_muzzle_${species}`, () => new THREE.BoxGeometry(0.38, 0.26, 0.24)),
    snoutMat
  );
  muzzle.position.set(0, headY - 0.1, headZ + (species === 'horse' ? 0.42 : 0.34));
  headGroup.add(muzzle);

  // Glossy eyes with white catchlights
  const eyeGeo = getCachedGeometry('livestock_eye', () => new THREE.SphereGeometry(0.065, 6, 6));
  const glintGeo = getCachedGeometry(
    'livestock_glint',
    () => new THREE.SphereGeometry(0.025, 5, 5)
  );
  const eyeOffX = species === 'cow' ? 0.26 : 0.2;
  for (const sx of [-eyeOffX, eyeOffX]) {
    const eye = new THREE.Mesh(eyeGeo, darkMat);
    eye.position.set(sx, headY + 0.08, headZ + 0.18);
    headGroup.add(eye);
    const glint = new THREE.Mesh(glintGeo, eyeWhiteMat);
    glint.position.set(sx + Math.sign(sx) * 0.02, headY + 0.1, headZ + 0.23);
    headGroup.add(glint);
  }

  // Species ears / horns / mane / bell
  if (species === 'cow') {
    const hornGeo = getCachedGeometry('cow_horn_v3', () => new THREE.ConeGeometry(0.065, 0.36, 6));
    const hornMat = getToonMaterial(0xe7e0cc);
    for (const sx of [-0.26, 0.26]) {
      const horn = new THREE.Mesh(hornGeo, hornMat);
      horn.position.set(sx, headY + 0.3, headZ - 0.06);
      horn.rotation.z = -Math.sign(sx) * (regionId === 'ranch' ? 1.05 : 0.55);
      headGroup.add(horn);
      const ear = new THREE.Mesh(
        getCachedGeometry('cow_ear_v3', () => new THREE.BoxGeometry(0.24, 0.1, 0.12)),
        headMat
      );
      ear.position.set(sx * 1.45, headY + 0.12, headZ - 0.08);
      ear.rotation.z = -Math.sign(sx) * 0.3;
      headGroup.add(ear);
    }
    if (regionId === 'alpine') {
      const bell = new THREE.Mesh(
        getCachedGeometry('cow_bell', () => new THREE.CylinderGeometry(0.09, 0.13, 0.18, 7)),
        getToonMaterial(0xd97706, { metalness: 0.65, roughness: 0.3 })
      );
      bell.position.set(0, headY - 0.36, headZ - 0.12);
      headGroup.add(bell);
    }
  } else if (species === 'donkey') {
    const earGeo = getCachedGeometry('donkey_ear_v3', () => new THREE.ConeGeometry(0.09, 0.62, 6));
    for (const sx of [-0.18, 0.18]) {
      const ear = new THREE.Mesh(earGeo, coatMat);
      ear.position.set(sx, headY + 0.44, headZ - 0.08);
      ear.rotation.z = -Math.sign(sx) * 0.22;
      headGroup.add(ear);
    }
  } else if (species === 'horse') {
    const maneMat = getToonMaterial(0x1f1712);
    const mane = new THREE.Mesh(
      getCachedGeometry('horse_mane_v3', () => new THREE.BoxGeometry(0.14, 0.56, 0.72)),
      maneMat
    );
    mane.position.set(0, headY - 0.05, headZ - 0.38);
    mane.rotation.x = 0.55;
    headGroup.add(mane);
    const earGeo = getCachedGeometry('horse_ear_v3', () => new THREE.ConeGeometry(0.06, 0.24, 5));
    for (const sx of [-0.15, 0.15]) {
      const ear = new THREE.Mesh(earGeo, coatMat);
      ear.position.set(sx, headY + 0.28, headZ - 0.14);
      headGroup.add(ear);
    }
  } else if (species === 'sheep') {
    const cap = new THREE.Mesh(
      getCachedGeometry('sheep_cap_v3', () => new THREE.SphereGeometry(0.28, 7, 6)),
      coatMat
    );
    cap.position.set(0, headY + 0.24, headZ - 0.02);
    cap.scale.set(1.1, 0.72, 1.0);
    headGroup.add(cap);
    for (const sx of [-0.26, 0.26]) {
      const ear = new THREE.Mesh(
        getCachedGeometry('sheep_ear_v3', () => new THREE.BoxGeometry(0.22, 0.1, 0.12)),
        darkMat
      );
      ear.position.set(sx, headY + 0.06, headZ - 0.08);
      ear.rotation.z = -Math.sign(sx) * 0.45;
      headGroup.add(ear);
    }
  }

  // 4. Articulated Tail
  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, bellyY + spec.bodyR * 0.22, -spec.bodyL * 0.62);
  bodyPivot.add(tailGroup);
  const tailLen = species === 'sheep' ? 0.26 : species === 'horse' ? 0.95 : 0.72;
  const tailMesh = new THREE.Mesh(
    getCachedGeometry(
      `livestock_tail_${species}`,
      () => new THREE.CylinderGeometry(0.05, 0.09, tailLen, 6)
    ),
    species === 'horse' ? darkMat : coatMat
  );
  tailMesh.position.set(0, -tailLen * 0.45, -0.08);
  tailMesh.rotation.x = 0.25;
  tailGroup.add(tailMesh);

  // 5. Clearly walkable rope-strapped Hay Pack-Saddle on cow/horse/donkey (NOT a slab!)
  if (spec.saddleH > 0) {
    const saddleMat = getToonMaterial(0xd99b26, { texture: 'hay', roughness: 0.85 });
    const strapMat = getToonMaterial(0x7c2d12, { roughness: 0.7 });
    const padY = spec.topY - spec.saddleH * 0.5;
    const pad = new THREE.Mesh(
      getCachedGeometry(
        `livestock_pack_${species}`,
        () => new THREE.BoxGeometry(1.15, spec.saddleH, 1.38)
      ),
      saddleMat
    );
    pad.position.set(0, padY, -0.05);
    pad.castShadow = true;
    pad.receiveShadow = true;
    bodyPivot.add(pad);

    const strap = new THREE.Mesh(
      getCachedGeometry(
        `livestock_strap_${species}`,
        () => new THREE.BoxGeometry(1.22, 0.09, 0.16)
      ),
      strapMat
    );
    strap.position.set(0, padY + spec.saddleH * 0.35, -0.05);
    bodyPivot.add(strap);
  }

  g.userData = { bodyPivot, legs, headGroup, tailGroup, species, phase: variantIdx * 1.37 };
  return g;
}

/**
 * Animate an individual animal (4-beat gallop tied to speed, or breathing/grazing idle).
 * @param {THREE.Group} animal
 * @param {number} time
 * @param {'idle'|'gallop'|'grazing'} pose
 * @param {number} [speed=14]
 */
export function animateLivestockAnimal(animal, time, pose = 'idle', speed = 14) {
  const { bodyPivot, legs, headGroup, tailGroup, species, phase } = animal.userData;
  if (!bodyPivot || !legs) return;
  const t = time + phase;

  if (pose === 'gallop') {
    const gaitMult = species === 'sheep' ? 1.25 : species === 'horse' ? 1.1 : 0.95;
    const stride = t * speed * 0.65 * gaitMult;
    const bounce = Math.abs(Math.sin(stride)) * (species === 'sheep' ? 0.2 : 0.14);
    bodyPivot.position.y = bounce;
    bodyPivot.rotation.x = Math.sin(stride) * 0.08;
    // Four-beat gallop leg swing
    legs[0].rotation.x = Math.sin(stride) * 0.72;
    legs[1].rotation.x = Math.sin(stride + 0.55) * 0.72;
    legs[2].rotation.x = Math.sin(stride + Math.PI) * 0.72;
    legs[3].rotation.x = Math.sin(stride + Math.PI + 0.55) * 0.72;
    headGroup.rotation.x = Math.sin(stride) * 0.12;
    tailGroup.rotation.x = 0.65 + Math.sin(stride * 1.5) * 0.18;
  } else if (pose === 'grazing') {
    bodyPivot.position.y = Math.sin(t * 1.8) * 0.02;
    bodyPivot.rotation.x = 0;
    for (let i = 0; i < 4; i += 1) legs[i].rotation.x = 0;
    headGroup.rotation.x = 0.62 + Math.sin(t * 2.5) * 0.08;
    tailGroup.rotation.z = Math.sin(t * 2.4) * 0.28;
  } else {
    // Idle breathing + ear/head turn + tail flick
    bodyPivot.position.y = Math.sin(t * 2.4) * 0.025;
    bodyPivot.rotation.x = 0;
    for (let i = 0; i < 4; i += 1) legs[i].rotation.x = 0;
    headGroup.rotation.x = Math.sin(t * 1.5) * 0.05;
    headGroup.rotation.y = Math.sin(t * 0.9) * 0.16;
    tailGroup.rotation.x = 0.15;
    tailGroup.rotation.z = Math.sin(t * 3.1) * 0.26;
  }
}
