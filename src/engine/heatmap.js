import { clamp, round1 } from './metrics.js';

export const MAX_TRACKED_LATENCY_MS = 2000;

export const SHIFT_TO_BASE_KEY = {
  '!': '1',
  '@': '2',
  '#': '3',
  '$': '4',
  '%': '5',
  '^': '6',
  '&': '7',
  '*': '8',
  '(': '9',
  ')': '0',
  '_': '-',
  '+': '=',
  '{': '[',
  '}': ']',
  '|': '\\',
  ':': ';',
  '"': '\'',
  '<': ',',
  '>': '.',
  '?': '/',
  '~': '`',
};

export function normalizeKey(char) {
  if (typeof char !== 'string' || char.length === 0) return null;
  if (char === ' ') return 'space';
  if (char === '\n' || char === '\r') return 'enter';
  if (char === '\t') return 'tab';
  if (char.length > 1) {
    const lower = char.toLowerCase();
    if (lower === 'space' || lower === 'enter' || lower === 'tab') return lower;
    return null;
  }
  if (Object.prototype.hasOwnProperty.call(SHIFT_TO_BASE_KEY, char)) {
    return SHIFT_TO_BASE_KEY[char];
  }
  const code = char.charCodeAt(0);
  if (code < 32 || code === 127) return null;
  return char.toLowerCase();
}

export function createEmptyKeyStat() {
  return {
    hits: 0,
    misses: 0,
    totalLatencyMs: 0,
    latencySamples: 0,
    confusedWith: {},
  };
}

function cloneKeyStat(stat) {
  return {
    hits: Number.isFinite(stat?.hits) ? Math.max(0, Math.floor(stat.hits)) : 0,
    misses: Number.isFinite(stat?.misses) ? Math.max(0, Math.floor(stat.misses)) : 0,
    totalLatencyMs: Number.isFinite(stat?.totalLatencyMs) ? Math.max(0, Math.round(stat.totalLatencyMs)) : 0,
    latencySamples: Number.isFinite(stat?.latencySamples) ? Math.max(0, Math.floor(stat.latencySamples)) : 0,
    confusedWith: stat?.confusedWith && typeof stat.confusedWith === 'object'
      ? { ...stat.confusedWith }
      : {},
  };
}

function cloneHeatmap(heatmap) {
  const next = {};
  if (!heatmap || typeof heatmap !== 'object') return next;
  for (const [key, stat] of Object.entries(heatmap)) {
    next[key] = cloneKeyStat(stat);
  }
  return next;
}

function applyEventToMap(map, event) {
  if (!event || typeof event !== 'object') return;
  const canonicalExpected = normalizeKey(event.expected);
  if (!canonicalExpected) return;

  if (!map[canonicalExpected]) {
    map[canonicalExpected] = createEmptyKeyStat();
  }
  const stat = map[canonicalExpected];
  const isHit = event.typed === event.expected;

  if (isHit) {
    stat.hits += 1;
  } else {
    stat.misses += 1;
    const confusedKey = normalizeKey(event.typed) || (typeof event.typed === 'string' && event.typed ? event.typed : '?');
    stat.confusedWith[confusedKey] = (stat.confusedWith[confusedKey] || 0) + 1;
  }

  if (
    typeof event.latencyMs === 'number' &&
    Number.isFinite(event.latencyMs) &&
    event.latencyMs > 0 &&
    event.latencyMs <= MAX_TRACKED_LATENCY_MS
  ) {
    stat.totalLatencyMs += Math.round(event.latencyMs);
    stat.latencySamples += 1;
  }
}

export function mergeKeyEvents(existingHeatmap, events) {
  const next = cloneHeatmap(existingHeatmap);
  if (!Array.isArray(events) || events.length === 0) return next;
  for (const event of events) {
    applyEventToMap(next, event);
  }
  return next;
}

export function recordKeyEvent(heatmap, expectedChar, typedChar, latencyMs) {
  return mergeKeyEvents(heatmap, [{ expected: expectedChar, typed: typedChar, latencyMs }]);
}

export function computeMedianLatency(heatmap) {
  if (!heatmap || typeof heatmap !== 'object') return 180;
  const averages = [];
  for (const [key, stat] of Object.entries(heatmap)) {
    if (key === 'space' || key === 'enter') continue;
    if (stat && stat.latencySamples > 0 && stat.totalLatencyMs > 0) {
      averages.push(stat.totalLatencyMs / stat.latencySamples);
    }
  }
  if (averages.length === 0) return 180;
  averages.sort((a, b) => a - b);
  const mid = Math.floor(averages.length / 2);
  if (averages.length % 2 === 1) return Math.round(averages[mid]);
  return Math.round((averages[mid - 1] + averages[mid]) / 2);
}

export function scoreKey(stat, medianLatencyMs = 180) {
  const hits = Number.isFinite(stat?.hits) ? Math.max(0, stat.hits) : 0;
  const misses = Number.isFinite(stat?.misses) ? Math.max(0, stat.misses) : 0;
  const attempts = hits + misses;
  const accuracy = attempts > 0 ? round1((hits / attempts) * 100) : 100;
  const errorRate = attempts > 0 ? misses / attempts : 0;
  const avgLatencyMs = stat && stat.latencySamples > 0
    ? Math.round(stat.totalLatencyMs / stat.latencySamples)
    : null;

  // Bayesian-smoothed error rate prevents a 1-sample fluke from skewing scores.
  const smoothedError = (misses + 0.15) / (attempts + 3);
  const errorComponent = clamp(smoothedError / 0.30, 0, 1);

  const safeMedian = clamp(medianLatencyMs || 180, 60, 600);
  const latencyPenalty = avgLatencyMs !== null
    ? clamp((avgLatencyMs / safeMedian - 1) / 1.5, 0, 1)
    : 0;

  const rawWeakness = (errorComponent * 0.70 + latencyPenalty * 0.30) * 100;
  const confidence = Math.min(1, attempts / 5);
  const weaknessScore = attempts > 0 ? Math.round(clamp(rawWeakness, 0, 100)) : 0;
  const rankScore = attempts > 0
    ? Math.round(clamp(rawWeakness * (0.4 + 0.6 * confidence), 0, 100))
    : 0;

  let topMistypedAs = null;
  if (stat?.confusedWith && typeof stat.confusedWith === 'object') {
    let bestKey = null;
    let bestCount = 0;
    for (const [k, count] of Object.entries(stat.confusedWith)) {
      if (typeof count === 'number' && count > bestCount) {
        bestCount = count;
        bestKey = k;
      }
    }
    if (bestKey !== null) {
      topMistypedAs = { key: bestKey, count: bestCount };
    }
  }

  return {
    attempts,
    hits,
    misses,
    accuracy,
    errorRate,
    avgLatencyMs,
    weaknessScore,
    rankScore,
    topMistypedAs,
  };
}

export function getWeakestKeys(
  heatmap,
  { limit = 6, minAttempts = 2, excludeWhitespace = true } = {}
) {
  if (!heatmap || typeof heatmap !== 'object') return [];
  const medianLatency = computeMedianLatency(heatmap);

  const buildList = (threshold) => {
    const entries = [];
    for (const [key, stat] of Object.entries(heatmap)) {
      if (excludeWhitespace && (key === 'space' || key === 'enter' || key === 'tab')) {
        continue;
      }
      const scored = scoreKey(stat, medianLatency);
      if (scored.attempts >= threshold) {
        entries.push({ key, ...scored });
      }
    }
    return entries;
  };

  let candidates = buildList(minAttempts);
  if (candidates.length < 2 && minAttempts > 1) {
    candidates = buildList(1);
  }

  candidates.sort((a, b) => (
    b.rankScore - a.rankScore ||
    b.errorRate - a.errorRate ||
    (b.avgLatencyMs || 0) - (a.avgLatencyMs || 0) ||
    b.attempts - a.attempts
  ));

  return candidates.slice(0, Math.max(1, limit));
}

export function summarizeHeatmap(heatmap) {
  if (!heatmap || typeof heatmap !== 'object') {
    return { trackedKeys: 0, totalKeystrokes: 0, overallAccuracy: 100, medianLatencyMs: 180 };
  }
  let trackedKeys = 0;
  let totalHits = 0;
  let totalMisses = 0;
  for (const stat of Object.values(heatmap)) {
    const attempts = (stat?.hits || 0) + (stat?.misses || 0);
    if (attempts > 0) {
      trackedKeys += 1;
      totalHits += stat.hits || 0;
      totalMisses += stat.misses || 0;
    }
  }
  const totalKeystrokes = totalHits + totalMisses;
  const overallAccuracy = totalKeystrokes > 0 ? round1((totalHits / totalKeystrokes) * 100) : 100;
  return {
    trackedKeys,
    totalKeystrokes,
    overallAccuracy,
    medianLatencyMs: computeMedianLatency(heatmap),
  };
}
