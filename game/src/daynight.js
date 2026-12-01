// The clock: one day is DAY_LENGTH seconds, split into dawn, day, dusk and night, and the
// weather: clear spells, rain and fog that roll in and out. Night is when the world turns:
// wolves hunt, warmth drains, and firelight is the only safe ground. Pure state, no drawing.
import { DAY_LENGTH, NIGHT_END, NIGHT_START } from './config.js';

export const PHASE_DAWN = 'dawn';
export const PHASE_DAY = 'day';
export const PHASE_DUSK = 'dusk';
export const PHASE_NIGHT = 'night';

export const WEATHER_CLEAR = 'clear';
export const WEATHER_RAIN = 'rain';
export const WEATHER_FOG = 'fog';

export function createDayNight(random) {
  const state = {
    day: 1,
    /** Seconds into the current day, 0..DAY_LENGTH. Starts at dawn. */
    time: 6,
    phase: PHASE_DAWN,
    weather: WEATHER_CLEAR,
    weatherTimer: 26,
    /** 0..1 rain intensity, eased toward its target. */
    rain: 0,
    rainTarget: 0,
    fog: 0,
    fogTarget: 0,
  };

  function phaseAt(time) {
    const f = time / DAY_LENGTH;
    if (f < 0.08) return PHASE_DAWN;
    if (f < NIGHT_START) return PHASE_DAY;
    if (f < 0.72) return PHASE_DUSK;
    if (f < NIGHT_END) return PHASE_NIGHT;
    return PHASE_DAWN;
  }

  /** 0 at noon, 1 at deep night: how dark the world is. */
  function darkness() {
    const f = state.time / DAY_LENGTH;
    if (f < 0.08) return 0.25 - (f / 0.08) * 0.25;
    if (f < NIGHT_START) return 0;
    if (f < 0.72) return ((f - NIGHT_START) / 0.1) * 0.5;
    if (f < NIGHT_END) return 0.5 + Math.sin(((f - 0.72) / 0.24) * Math.PI) * 0.22;
    return 0.5 - ((f - NIGHT_END) / 0.04) * 0.25;
  }

  function step(dt) {
    state.time += dt;
    if (state.time >= DAY_LENGTH) {
      state.time -= DAY_LENGTH;
      state.day += 1;
    }
    state.phase = phaseAt(state.time);
    state.weatherTimer -= dt;
    if (state.weatherTimer <= 0) {
      const roll = random();
      if (state.weather === WEATHER_CLEAR) {
        state.weather = roll < 0.55 ? WEATHER_RAIN : roll < 0.8 ? WEATHER_FOG : WEATHER_CLEAR;
        state.weatherTimer = 14 + random() * 18;
      } else {
        state.weather = WEATHER_CLEAR;
        state.weatherTimer = 20 + random() * 25;
      }
    }
    state.rainTarget = state.weather === WEATHER_RAIN ? 1 : 0;
    state.fogTarget = state.weather === WEATHER_FOG ? 1 : 0;
    const ease = Math.min(1, dt * 0.8);
    state.rain += (state.rainTarget - state.rain) * ease;
    state.fog += (state.fogTarget - state.fog) * ease;
  }

  function isNight() {
    return state.phase === PHASE_NIGHT || state.phase === PHASE_DUSK;
  }

  function clockLabel() {
    const hours = 6 + (state.time / DAY_LENGTH) * 24;
    const h = Math.floor(hours) % 24;
    const m = Math.floor((hours % 1) * 60);
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }

  return { state, step, isNight, darkness, clockLabel };
}
