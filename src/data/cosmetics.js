import * as THREE from 'three';
import { getToonMaterial } from '../utils/geometry.js';

/**
 * 20 Procedural Hats + 10 Particle Trails for V4-B Cosmetic Slots.
 */
export const HATS = [
  { id: 'none', name: 'No Hat', rarity: 'common', color: 0xffffff, accent: 0xffffff, price: 0 },
  {
    id: 'propeller',
    name: 'Propeller Beanie',
    rarity: 'common',
    color: 0x2563eb,
    accent: 0xfacc15,
    price: 120,
  },
  {
    id: 'crown',
    name: 'Royal Crown',
    rarity: 'epic',
    color: 0xfbbf24,
    accent: 0xef4444,
    price: 650,
  },
  {
    id: 'party',
    name: 'Party Hat',
    rarity: 'common',
    color: 0xec4899,
    accent: 0xfef08a,
    price: 100,
  },
  {
    id: 'straw',
    name: 'Farmer Straw Hat',
    rarity: 'common',
    color: 0xe6b83a,
    accent: 0xb8332a,
    price: 140,
  },
  {
    id: 'chef',
    name: 'Chef Toque',
    rarity: 'common',
    color: 0xf8fafc,
    accent: 0xe2e8f0,
    price: 160,
  },
  {
    id: 'viking',
    name: 'Viking Helmet',
    rarity: 'rare',
    color: 0x64748b,
    accent: 0xfef3c7,
    price: 320,
  },
  {
    id: 'wizard',
    name: 'Wizard Hat',
    rarity: 'rare',
    color: 0x4f46e5,
    accent: 0xfde047,
    price: 360,
  },
  {
    id: 'pirate',
    name: 'Pirate Bandana',
    rarity: 'rare',
    color: 0x991b1b,
    accent: 0xf8fafc,
    price: 280,
  },
  {
    id: 'top_hat',
    name: 'Gentleman Top Hat',
    rarity: 'rare',
    color: 0x1e293b,
    accent: 0xd97706,
    price: 340,
  },
  {
    id: 'flower_crown',
    name: 'Flower Crown',
    rarity: 'common',
    color: 0x22c55e,
    accent: 0xf472b6,
    price: 150,
  },
  {
    id: 'pumpkin_helm',
    name: 'Pumpkin Helm',
    rarity: 'epic',
    color: 0xea580c,
    accent: 0x15803d,
    price: 520,
  },
  {
    id: 'winter_cap',
    name: 'Winter Knit Cap',
    rarity: 'common',
    color: 0x0ea5e9,
    accent: 0xf8fafc,
    price: 180,
  },
  {
    id: 'sombrero',
    name: 'Fiesta Sombrero',
    rarity: 'rare',
    color: 0xd97706,
    accent: 0xef4444,
    price: 350,
  },
  {
    id: 'alpine_hat',
    name: 'Alpine Feather Hat',
    rarity: 'rare',
    color: 0x15803d,
    accent: 0xfef08a,
    price: 300,
  },
  {
    id: 'laurel',
    name: 'Golden Laurel',
    rarity: 'epic',
    color: 0xeab308,
    accent: 0xfef08a,
    price: 580,
  },
  {
    id: 'headphones',
    name: 'DJ Headphones',
    rarity: 'rare',
    color: 0x0f172a,
    accent: 0x38bdf8,
    price: 380,
  },
  {
    id: 'halo',
    name: 'Golden Halo',
    rarity: 'legendary',
    color: 0xfde047,
    accent: 0xffffff,
    price: 950,
  },
  {
    id: 'mini_barn',
    name: 'Miniature Barn',
    rarity: 'epic',
    color: 0xb8332a,
    accent: 0xf8fafc,
    price: 620,
  },
  {
    id: 'goggles',
    name: 'Aviator Goggles',
    rarity: 'common',
    color: 0x78350f,
    accent: 0x38bdf8,
    price: 190,
  },
  {
    id: 'detective',
    name: 'Detective Cap',
    rarity: 'rare',
    color: 0x92400e,
    accent: 0x451a03,
    price: 290,
  },
];

export const TRAILS = [
  { id: 'feather', name: 'Soft Feathers', rarity: 'common', color: 0xfff8e1, price: 0 },
  { id: 'stars', name: 'Golden Stars', rarity: 'common', color: 0xfbbf24, price: 140 },
  { id: 'hearts', name: 'Rosy Hearts', rarity: 'common', color: 0xf43f5e, price: 160 },
  { id: 'rainbow', name: 'Rainbow Ribbon', rarity: 'epic', color: 0x38bdf8, price: 620 },
  { id: 'flames', name: 'Blaze Sparks', rarity: 'epic', color: 0xf97316, price: 680 },
  { id: 'bubbles', name: 'Soap Bubbles', rarity: 'common', color: 0x7dd3fc, price: 150 },
  { id: 'leaves', name: 'Autumn Leaves', rarity: 'rare', color: 0xea580c, price: 280 },
  { id: 'snow', name: 'Frost Flakes', rarity: 'rare', color: 0xe0f2fe, price: 280 },
  { id: 'notes', name: 'Music Notes', rarity: 'rare', color: 0xa855f7, price: 340 },
  { id: 'sparkles', name: 'Starlight Dust', rarity: 'legendary', color: 0xfef08a, price: 900 },
];

export function createHatVisual(hatId) {
  const hat = HATS.find((h) => h.id === hatId);
  const g = new THREE.Group();
  if (!hat || hat.id === 'none') return g;

  const mainMat = getToonMaterial(hat.color, { roughness: 0.45 });
  const accMat = getToonMaterial(hat.accent, { roughness: 0.35 });
  g.position.set(0, 1.32, 0.05);

  if (hat.id === 'halo' || hat.id === 'flower_crown' || hat.id === 'laurel') {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.045, 8, 16), mainMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = hat.id === 'halo' ? 0.22 : 0.04;
    g.add(ring);
  } else if (hat.id === 'wizard' || hat.id === 'party') {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.52, 8), mainMat);
    cone.position.y = 0.24;
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.04, 10), accMat);
    g.add(cone, brim);
  } else if (hat.id === 'straw' || hat.id === 'sombrero') {
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.48, 0.05, 12), mainMat);
    const dome = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.22, 10), mainMat);
    dome.position.y = 0.12;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.06, 10), accMat);
    band.position.y = 0.05;
    g.add(brim, dome, band);
  } else {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.24, 10), mainMat);
    cap.position.y = 0.12;
    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.06, 0.34), accMat);
    trim.position.y = 0.02;
    g.add(cap, trim);
  }
  return g;
}
