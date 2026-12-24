// Shared glucose classification util — used by both the Express server (CJS)
// and the React client (ESM). Keep this file dependency-free.
//
// Ranges (mg/dl), a common clinical convention:
//   Fasting (Morning):  Low < 70, Normal 70-99, High >= 100
//   Post-meal slots:    Low < 70, Normal < 140, High >= 140
// Assumption documented in README.

export const FASTING_SLOT = 'Morning (fasting)';

export const GLUCOSE_RANGES = {
  fasting: { lowMax: 70, highMin: 100 },  // normal: 70-99
  postMeal: { lowMax: 70, highMin: 140 }, // normal: <140
};

export function isFastingSlot(slot) {
  return slot === FASTING_SLOT;
}

/**
 * Classify a glucose reading.
 * @param {string} slot  one of the 4 time-slot labels
 * @param {number|string} value  glucose value in mg/dl
 * @returns {'low'|'normal'|'high'}
 */
export function classifyGlucose(slot, value) {
  const v = Number(value);
  if (!Number.isFinite(v)) return 'normal';
  const range = isFastingSlot(slot) ? GLUCOSE_RANGES.fasting : GLUCOSE_RANGES.postMeal;
  if (v < range.lowMax) return 'low';
  if (v >= range.highMin) return 'high';
  return 'normal';
}

export const STATUS_META = {
  low: { label: 'Low', badgeClass: 'bg-blue-100 text-blue-700' },
  normal: { label: 'Normal', badgeClass: 'bg-green-100 text-green-700' },
  high: { label: 'High', badgeClass: 'bg-red-100 text-red-700' },
};
