/**
 * 42 Madam Cluck comic taunts across 8 contexts + 5 family-friendly Caught variants (V4-C).
 * Rate-limited to at most 1 taunt every 12 seconds so it never clutters gameplay.
 */
export const HEN_TAUNTS = {
  start: [
    'Back to the coop, little fuzzball!',
    'Naptime is NOT optional!',
    'Wait till I catch those tiny feet!',
    'Who left the coop latch open?!',
    'Get back here before supper!',
    'You call that running?!',
  ],
  near_miss: [
    'WHOA! Too close, little nugget!',
    'Watch those tail feathers!',
    'Lucky hop, tiny beak!',
    'That bale had your name on it!',
    'Show-off!',
  ],
  stumble: [
    'AHA! Tripped on your own toes!',
    'Almost gotcha!',
    'One more trip and it is bedtime!',
    'Cluck-cluck-GOTCHA almost!',
    'Stumble again, I dare you!',
  ],
  caught: [
    'SCOOPED! Right under my wing!',
    'Bedtime for speedy chicks!',
    'Caught you fair and square!',
    'Back to the nest you go!',
    'No more midnight snacks for you!',
  ],
  revive: [
    'WAIT — how did you slip out?!',
    'Golden Egg magic?! Not fair!',
    'Round two, tiny troublemaker!',
    'Oh, you want MORE running?!',
    'My knees are not ready for this!',
  ],
  region_gate: [
    'Hey! Wait! I have to pay the toll!',
    'Ooh, shiny corn kernel — WAIT COME BACK!',
    'Are we REALLY leaving the farm?!',
    'New fence, same chase!',
    'My feathers are NOT dressed for this weather!',
  ],
  big_combo: [
    'Stop collecting all my best feathers!',
    'Where are all those feathers coming from?!',
    'Okay, that combo was pretty slick...',
    'Slow down, speedster!',
    'Save some sparkle for the rest of us!',
  ],
  calm: [
    'Huff... puff... cardio day!',
    'Are we there yet?!',
    'Why is this road so long?!',
    'My drumsticks are burning!',
    'You must have springs in those feet!',
    'Wait till Mr. Rooster hears about this!',
  ],
};

export const CAUGHT_VARIANTS = [
  'peck_launch',
  'burp_feather',
  'tuck_under_wing',
  'sit_on_chick',
  'toss_in_air',
];

export class TauntDirector {
  constructor(cooldownSec = 12) {
    this.cooldownSec = cooldownSec;
    this._lastTime = -999;
    this.enabled = true;
  }

  tryTaunt(context, nowSec, rngVal = Math.random()) {
    if (!this.enabled) return null;
    if (nowSec - this._lastTime < this.cooldownSec) return null;
    const pool = HEN_TAUNTS[context];
    if (!pool || pool.length === 0) return null;
    this._lastTime = nowSec;
    return pool[Math.floor(rngVal * pool.length) % pool.length];
  }
}
