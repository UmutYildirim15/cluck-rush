/**
 * Finite state machine for high-level game flow.
 * States: LOADING -> MENU -> COUNTDOWN -> RUNNING -> PAUSED -> REVIVE -> GAMEOVER
 */
export const GameState = Object.freeze({
  LOADING: 'LOADING',
  MENU: 'MENU',
  COUNTDOWN: 'COUNTDOWN',
  RUNNING: 'RUNNING',
  PAUSED: 'PAUSED',
  REVIVE: 'REVIVE',
  GAMEOVER: 'GAMEOVER',
});

const ALLOWED_TRANSITIONS = {
  [GameState.LOADING]: [GameState.MENU],
  [GameState.MENU]: [GameState.COUNTDOWN, GameState.RUNNING],
  [GameState.COUNTDOWN]: [GameState.RUNNING, GameState.MENU, GameState.PAUSED],
  [GameState.RUNNING]: [GameState.PAUSED, GameState.REVIVE, GameState.GAMEOVER, GameState.MENU],
  [GameState.PAUSED]: [GameState.COUNTDOWN, GameState.RUNNING, GameState.MENU],
  [GameState.REVIVE]: [GameState.COUNTDOWN, GameState.RUNNING, GameState.GAMEOVER],
  [GameState.GAMEOVER]: [GameState.COUNTDOWN, GameState.RUNNING, GameState.MENU],
};

export class StateMachine {
  /**
   * @param {import('./EventBus.js').EventBus} bus
   * @param {string} [initial=GameState.LOADING]
   */
  constructor(bus, initial = GameState.LOADING) {
    this.bus = bus;
    this.current = initial;
    this.previous = null;
  }

  /**
   * Transition to a new state if allowed.
   * @param {string} next
   * @param {*} [data]
   * @returns {boolean}
   */
  transition(next, data) {
    if (next === this.current) return false;
    const allowed = ALLOWED_TRANSITIONS[this.current] || [];
    if (!allowed.includes(next)) {
      console.warn(`[StateMachine] Invalid transition: ${this.current} -> ${next}`);
      return false;
    }
    this.previous = this.current;
    this.current = next;
    this.bus.emit('state:change', { from: this.previous, to: this.current, data });
    return true;
  }

  /**
   * @param {string} state
   * @returns {boolean}
   */
  is(state) {
    return this.current === state;
  }
}
