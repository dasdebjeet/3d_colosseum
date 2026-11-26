// Shared timing and calculations for the accelerated 24-hour environment cycle.

// One complete in-world day lasts 160 real-time seconds.
export const DAY_LENGTH = 160;

// Smoothly interpolate between two thresholds, clamping the input to [0, 1].
// This avoids abrupt lighting changes at dawn, dusk, and golden hour.
export function smoothstep(edge0, edge1, value) {
  const t = Math.min(1, Math.max(0, (value - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

// Convert minutes since midnight into the normalized solar and lighting state.
// The returned values drive the sky, directional lights, fog, and night lighting.
export function dayState(minutes) {
  const phase = (minutes / 1440) % 1;
  const sunAltitude = Math.sin((phase - 0.25) * Math.PI * 2);
  const daylight = smoothstep(-0.19, 0.15, sunAltitude);
  const golden = daylight * (1 - smoothstep(0.12, 0.82, Math.abs(sunAltitude)));

  return {
    phase,
    sunAltitude,
    daylight,
    golden,
    night: 1 - daylight,
  };
}

// Keep the weather panel's clock display consistent with the minute-based slider.
export function formatClock(minutes) {
  return `${String(Math.floor(minutes / 60) % 24).padStart(2, '0')}:${String(Math.floor(minutes) % 60).padStart(2, '0')}`;
}
