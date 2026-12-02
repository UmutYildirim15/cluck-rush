import './ui/styles.css';
import { Game } from './core/Game.js';

const canvas = document.getElementById('game-canvas');
const uiRoot = document.getElementById('ui-root');
const debugRoot = document.getElementById('debug-root');

const game = new Game(canvas, uiRoot, debugRoot);
game.init();
