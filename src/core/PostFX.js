import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

/**
 * Quality-gated stylized realism post-processing pipeline:
 * RenderPass -> subtle UnrealBloomPass -> OutputPass (ACES + sRGB).
 * Automatically bypassed on Low/Medium quality for 60 FPS on mobile.
 */
export class PostFX {
  /**
   * @param {THREE.WebGLRenderer} renderer
   * @param {THREE.Scene} scene
   * @param {THREE.Camera} camera
   */
  constructor(renderer, scene, camera) {
    this.renderer = renderer;
    this.scene = scene;
    this.camera = camera;
    this.enabled = false;
    this.composer = null;
    this.bloomPass = null;
  }

  init() {
    const size = new THREE.Vector2(window.innerWidth, Math.max(window.innerHeight, 1));
    this.composer = new EffectComposer(this.renderer);
    const renderPass = new RenderPass(this.scene, this.camera);
    this.bloomPass = new UnrealBloomPass(size, 0.28, 0.55, 0.84);
    const outputPass = new OutputPass();

    this.composer.addPass(renderPass);
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(outputPass);
  }

  /**
   * Configure from resolved quality tier in src/data/quality.js.
   * @param {object} tier
   */
  applyQuality(tier) {
    this.enabled = Boolean(tier.postFX && this.composer);
    if (this.bloomPass) {
      this.bloomPass.enabled = Boolean(tier.bloom);
      this.bloomPass.strength = tier.bloomStrength || 0.28;
    }
  }

  setPixelRatio(pr) {
    if (this.composer) {
      this.composer.setPixelRatio(pr);
    }
  }

  setSize(w, h) {
    if (this.composer) {
      this.composer.setSize(w, Math.max(h, 1));
    }
  }

  render() {
    if (this.enabled && this.composer) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  dispose() {
    if (this.composer) {
      this.composer.dispose();
      this.composer = null;
    }
  }
}
