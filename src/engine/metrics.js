export function clamp(value, min, max) {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function round1(value) {
  return Math.round(value * 10) / 10;
}

export function calculateWpm(correctChars, elapsedMs) {
  if (!Number.isFinite(correctChars) || !Number.isFinite(elapsedMs)) return 0;
  if (correctChars <= 0 || elapsedMs <= 0) return 0;
  const minutes = elapsedMs / 60000;
  return round1((correctChars / 5) / minutes);
}

export function calculateRawWpm(totalKeystrokes, elapsedMs) {
  if (!Number.isFinite(totalKeystrokes) || !Number.isFinite(elapsedMs)) return 0;
  if (totalKeystrokes <= 0 || elapsedMs <= 0) return 0;
  const minutes = elapsedMs / 60000;
  return round1((totalKeystrokes / 5) / minutes);
}

export function calculateAccuracy(correctKeystrokes, totalKeystrokes) {
  if (!Number.isFinite(totalKeystrokes) || totalKeystrokes <= 0) return 100;
  const safeCorrect = Number.isFinite(correctKeystrokes) ? Math.max(0, correctKeystrokes) : 0;
  return round1(clamp((safeCorrect / totalKeystrokes) * 100, 0, 100));
}

export function calculateConsistency(rawWpmSamples) {
  if (!Array.isArray(rawWpmSamples)) return 0;
  const samples = rawWpmSamples.filter((n) => typeof n === 'number' && Number.isFinite(n) && n >= 0);
  if (samples.length === 0) return 0;
  if (samples.length === 1) return samples[0] > 0 ? 100 : 0;

  const mean = samples.reduce((sum, val) => sum + val, 0) / samples.length;
  if (mean <= 0) return 0;

  const variance = samples.reduce((sum, val) => sum + (val - mean) ** 2, 0) / samples.length;
  const stdDev = Math.sqrt(variance);
  const cv = stdDev / mean;

  return round1(clamp((1 - cv) * 100, 0, 100));
}

export function computeRunSummary({
  correctChars = 0,
  incorrectChars = 0,
  extraChars = 0,
  missedChars = 0,
  correctKeystrokes = 0,
  totalKeystrokes = 0,
  elapsedMs = 0,
  timeline = [],
} = {}) {
  const safeElapsedMs = Math.max(0, Math.round(elapsedMs));
  const safeCorrectChars = Math.max(0, Math.round(correctChars));
  const safeIncorrectChars = Math.max(0, Math.round(incorrectChars));
  const safeExtraChars = Math.max(0, Math.round(extraChars));
  const safeMissedChars = Math.max(0, Math.round(missedChars));
  const safeTotalKeys = Math.max(0, Math.round(totalKeystrokes));
  const safeCorrectKeys = clamp(Math.round(correctKeystrokes), 0, safeTotalKeys);

  const rawSamples = Array.isArray(timeline)
    ? timeline.map((point) => (point && typeof point.rawWpm === 'number' ? point.rawWpm : 0))
    : [];

  return {
    wpm: calculateWpm(safeCorrectChars, safeElapsedMs),
    rawWpm: calculateRawWpm(safeTotalKeys, safeElapsedMs),
    accuracy: calculateAccuracy(safeCorrectKeys, safeTotalKeys),
    consistency: calculateConsistency(rawSamples),
    elapsedMs: safeElapsedMs,
    chars: {
      correct: safeCorrectChars,
      incorrect: safeIncorrectChars,
      extra: safeExtraChars,
      missed: safeMissedChars,
    },
    keystrokes: {
      correct: safeCorrectKeys,
      incorrect: safeTotalKeys - safeCorrectKeys,
      total: safeTotalKeys,
    },
    timeline: Array.isArray(timeline) ? timeline.map((pt) => ({ ...pt })) : [],
  };
}

export function calculatePaceCharOffset(elapsedMs, paceWpm) {
  if (!Number.isFinite(elapsedMs) || !Number.isFinite(paceWpm)) return 0;
  if (elapsedMs <= 0 || paceWpm <= 0) return 0;
  return (elapsedMs / 60000) * (paceWpm * 5);
}

export function computeMovingAverage(values, windowSize = 5) {
  if (!Array.isArray(values) || values.length === 0) return [];
  const win = Math.max(1, Math.floor(windowSize));
  const out = [];
  for (let i = 0; i < values.length; i++) {
    const start = Math.max(0, i - win + 1);
    let sum = 0;
    let count = 0;
    for (let j = start; j <= i; j++) {
      if (typeof values[j] === 'number' && Number.isFinite(values[j])) {
        sum += values[j];
        count += 1;
      }
    }
    out.push(count > 0 ? round1(sum / count) : 0);
  }
  return out;
}

