import * as THREE from 'three';
import {
  ANIMAL_SPEC,
  LIVESTOCK_SPECIES,
  animateLivestockAnimal,
  buildLivestockAnimal,
} from '../entities/LivestockMesh.js';
import { REGIONS } from '../data/regions.js';

/**
 * Lazy-loaded Bestiary Turntable Viewer (?debug=1&bestiary=1) for reviewing V3-B livestock
 * silhouettes, poses (idle/gallop/grazing), region coats, and gameplay hitboxes.
 */
export class BestiaryViewer {
  constructor(root) {
    this.root = root;
    this.el = null;
    this._raf = null;
    this._renderer = null;
    this._scene = null;
    this._camera = null;
    this._animal = null;
    this._hitbox = null;
    this._species = 'cow';
    this._pose = 'gallop';
    this._region = 'meadow';
    this._silhouette = false;
    this._showHitbox = false;
    this._t = 0;
  }

  show() {
    this.hide();
    const wrap = document.createElement('div');
    wrap.className = 'overlay-backdrop';
    const card = document.createElement('div');
    card.className = 'modal-card modal-wide';

    const title = document.createElement('h2');
    title.textContent = 'V3-B Livestock Bestiary Viewer';
    card.appendChild(title);

    const canvas = document.createElement('canvas');
    canvas.width = 480;
    canvas.height = 300;
    canvas.style.width = '100%';
    canvas.style.borderRadius = '10px';
    canvas.style.background = '#e0f2fe';
    card.appendChild(canvas);

    const row = document.createElement('div');
    row.className = 'debug-row';
    for (const sp of LIVESTOCK_SPECIES) {
      const b = document.createElement('button');
      b.className = 'btn btn-sm btn-secondary';
      b.textContent = sp;
      b.addEventListener('click', () => {
        this._species = sp;
        this._rebuild();
      });
      row.appendChild(b);
    }
    for (const pose of ['idle', 'gallop', 'grazing']) {
      const b = document.createElement('button');
      b.className = 'btn btn-sm btn-secondary';
      b.textContent = pose;
      b.addEventListener('click', () => (this._pose = pose));
      row.appendChild(b);
    }
    const silBtn = document.createElement('button');
    silBtn.className = 'btn btn-sm btn-secondary';
    silBtn.textContent = 'Silhouette';
    silBtn.addEventListener('click', () => {
      this._silhouette = !this._silhouette;
      this._rebuild();
    });
    const hbBtn = document.createElement('button');
    hbBtn.className = 'btn btn-sm btn-secondary';
    hbBtn.textContent = 'Hitbox';
    hbBtn.addEventListener('click', () => {
      this._showHitbox = !this._showHitbox;
      if (this._hitbox) this._hitbox.visible = this._showHitbox;
    });
    const regSel = document.createElement('select');
    for (const r of REGIONS) {
      const o = document.createElement('option');
      o.value = r.id;
      o.textContent = r.id;
      regSel.appendChild(o);
    }
    regSel.addEventListener('change', () => {
      this._region = regSel.value;
      this._rebuild();
    });
    row.append(silBtn, hbBtn, regSel);
    card.appendChild(row);

    const close = document.createElement('button');
    close.className = 'btn btn-primary';
    close.textContent = 'Close';
    close.addEventListener('click', () => this.hide());
    card.appendChild(close);

    wrap.appendChild(card);
    this.root.appendChild(wrap);
    this.el = wrap;

    this._renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
    this._renderer.setSize(480, 300, false);
    this._scene = new THREE.Scene();
    this._scene.background = new THREE.Color(0xdbeafe);
    this._camera = new THREE.PerspectiveCamera(45, 480 / 300, 0.1, 50);
    this._camera.position.set(3.2, 2.2, 3.6);
    this._camera.lookAt(0, 1.1, 0);

    const hemi = new THREE.HemisphereLight(0xffffff, 0x8b7355, 1.1);
    const dir = new THREE.DirectionalLight(0xfff5e4, 1.2);
    dir.position.set(4, 7, 5);
    this._scene.add(hemi, dir);

    this._rebuild();
    const tick = () => {
      this._raf = requestAnimationFrame(tick);
      this._t += 0.016;
      if (this._animal) {
        this._animal.rotation.y = this._t * 0.55;
        animateLivestockAnimal(this._animal, this._t, this._pose, 14);
      }
      this._renderer.render(this._scene, this._camera);
    };
    tick();
  }

  _rebuild() {
    if (this._animal) this._scene.remove(this._animal);
    if (this._hitbox) this._scene.remove(this._hitbox);
    this._animal = buildLivestockAnimal(this._species, 0, this._region);
    if (this._silhouette) {
      const black = new THREE.MeshBasicMaterial({ color: 0x000000 });
      this._animal.traverse((obj) => {
        if (obj.isMesh) obj.material = black;
      });
    }
    this._scene.add(this._animal);

    const spec = ANIMAL_SPEC[this._species];
    this._hitbox = new THREE.Mesh(
      new THREE.BoxGeometry(2.0, spec.topY, 3.4),
      new THREE.MeshBasicMaterial({ color: 0xef4444, wireframe: true })
    );
    this._hitbox.position.y = spec.topY * 0.5;
    this._hitbox.visible = this._showHitbox;
    this._scene.add(this._hitbox);
  }

  hide() {
    if (this._raf) cancelAnimationFrame(this._raf);
    if (this._renderer) this._renderer.dispose();
    if (this.el) this.el.remove();
    this.el = null;
  }
}
