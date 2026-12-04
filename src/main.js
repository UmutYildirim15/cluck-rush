import './ui/styles.css';
import { Game } from './core/Game.js';

const canvas = document.getElementById('game-canvas');
const uiRoot = document.getElementById('ui-root');
const debugRoot = document.getElementById('debug-root');

const game = new Game(canvas, uiRoot, debugRoot);
game.init();

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js')
      .then((reg) => {
        reg.addEventListener('updatefound', () => {
          const nw = reg.installing;
          if (!nw) return;
          nw.addEventListener('statechange', () => {
            if (nw.state === 'installed' && navigator.serviceWorker.controller) {
              // Non-disruptive update banner (never reloads mid-run!)
              const bar = document.createElement('div');
              bar.className = 'hud-pill';
              bar.style.cssText =
                'position:fixed;bottom:14px;left:50%;transform:translateX(-50%);z-index:9999;cursor:pointer;';
              bar.textContent = 'Update available — tap to reload';
              bar.addEventListener('click', () => {
                if (window.__game?.state?.current === 'RUNNING') return;
                window.location.reload();
              });
              document.body.appendChild(bar);
            }
          });
        });
      })
      .catch(() => {});
  });
}
