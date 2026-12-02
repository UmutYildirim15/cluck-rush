import * as THREE from 'three';
import { SeededRNG } from '../utils/rng.js';

/**
 * Generates lightweight procedural PBR CanvasTextures at load time (0 kB network payload):
 * dirt road with pebbles, meadow grass, wood grain, golden hay strands, galvanized metal, fabric.
 */
const _texCache = new Map();

function makeCanvasTexture(key, size, drawFn, repeatX = 1, repeatY = 1, isColor = true) {
  if (_texCache.has(key)) return _texCache.get(key);
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  _texCache.set(key, tex);
  return tex;
}

export function getProceduralTexture(name) {
  if (name === 'dirt') {
    return makeCanvasTexture(
      'dirt',
      256,
      (ctx, s) => {
        const rng = new SeededRNG(101);
        ctx.fillStyle = '#c89b62';
        ctx.fillRect(0, 0, s, s);
        for (let i = 0; i < 900; i += 1) {
          const x = rng.range(0, s);
          const y = rng.range(0, s);
          const r = rng.range(1, 3.5);
          ctx.fillStyle =
            rng.next() > 0.5 ? 'rgba(130, 88, 42, 0.25)' : 'rgba(235, 205, 155, 0.22)';
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fill();
        }
        // Subtle vertical wheel-track streaks
        ctx.fillStyle = 'rgba(120, 80, 38, 0.14)';
        for (let i = 0; i < 24; i += 1) {
          ctx.fillRect(rng.range(0, s), 0, rng.range(1, 3), s);
        }
      },
      2,
      8
    );
  }

  if (name === 'grass') {
    return makeCanvasTexture(
      'grass',
      256,
      (ctx, s) => {
        const rng = new SeededRNG(202);
        ctx.fillStyle = '#68a93b';
        ctx.fillRect(0, 0, s, s);
        for (let i = 0; i < 1200; i += 1) {
          const x = rng.range(0, s);
          const y = rng.range(0, s);
          ctx.fillStyle =
            rng.next() > 0.45 ? 'rgba(130, 195, 70, 0.28)' : 'rgba(65, 118, 34, 0.26)';
          ctx.fillRect(x, y, 2, rng.range(4, 10));
        }
      },
      10,
      6
    );
  }

  if (name === 'hay') {
    return makeCanvasTexture(
      'hay',
      128,
      (ctx, s) => {
        const rng = new SeededRNG(303);
        ctx.fillStyle = '#e4b63c';
        ctx.fillRect(0, 0, s, s);
        for (let i = 0; i < 420; i += 1) {
          ctx.strokeStyle = rng.next() > 0.5 ? '#c6931e' : '#f7d66b';
          ctx.lineWidth = rng.range(1, 2.2);
          ctx.beginPath();
          const x = rng.range(0, s);
          const y = rng.range(0, s);
          ctx.moveTo(x, y);
          ctx.lineTo(x + rng.range(-18, 18), y + rng.range(-5, 5));
          ctx.stroke();
        }
      },
      1,
      1
    );
  }

  if (name === 'wood') {
    return makeCanvasTexture(
      'wood',
      128,
      (ctx, s) => {
        const rng = new SeededRNG(404);
        ctx.fillStyle = '#8b5a2b';
        ctx.fillRect(0, 0, s, s);
        for (let y = 0; y < s; y += 3) {
          ctx.fillStyle = rng.next() > 0.5 ? 'rgba(60, 34, 14, 0.16)' : 'rgba(170, 120, 68, 0.12)';
          ctx.fillRect(0, y, s, 2);
        }
      },
      1,
      1
    );
  }

  if (name === 'fabric') {
    return makeCanvasTexture(
      'fabric',
      64,
      (ctx, s) => {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, s, s);
        ctx.fillStyle = 'rgba(0,0,0,0.08)';
        for (let i = 0; i < s; i += 6) {
          ctx.fillRect(i, 0, 2, s);
          ctx.fillRect(0, i, s, 2);
        }
      },
      2,
      2
    );
  }

  return null;
}

export function disposeProceduralTextures() {
  for (const tex of _texCache.values()) {
    tex.dispose();
  }
  _texCache.clear();
}
