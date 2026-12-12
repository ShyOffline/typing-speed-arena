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

export const FINGER_ORDER = [
  'l-pinky',
  'l-ring',
  'l-middle',
  'l-index',
  'thumb',
  'r-index',
  'r-middle',
  'r-ring',
  'r-pinky',
];

export const FINGER_LABELS = {
  'l-pinky': { label: 'L Pinky', hand: 'left' },
  'l-ring': { label: 'L Ring', hand: 'left' },
  'l-middle': { label: 'L Middle', hand: 'left' },
  'l-index': { label: 'L Index', hand: 'left' },
  'thumb': { label: 'Thumbs', hand: 'thumb' },
  'r-index': { label: 'R Index', hand: 'right' },
  'r-middle': { label: 'R Middle', hand: 'right' },
  'r-ring': { label: 'R Ring', hand: 'right' },
  'r-pinky': { label: 'R Pinky', hand: 'right' },
};

export const KEY_TO_FINGER = {
  '`': 'l-pinky', '1': 'l-pinky', 'q': 'l-pinky', 'a': 'l-pinky', 'z': 'l-pinky', 'tab': 'l-pinky',
  '2': 'l-ring', 'w': 'l-ring', 's': 'l-ring', 'x': 'l-ring',
  '3': 'l-middle', 'e': 'l-middle', 'd': 'l-middle', 'c': 'l-middle',
  '4': 'l-index', '5': 'l-index', 'r': 'l-index', 't': 'l-index',
  'f': 'l-index', 'g': 'l-index', 'v': 'l-index', 'b': 'l-index',
  'space': 'thumb',
  '6': 'r-index', '7': 'r-index', 'y': 'r-index', 'u': 'r-index',
  'h': 'r-index', 'j': 'r-index', 'n': 'r-index', 'm': 'r-index',
  '8': 'r-middle', 'i': 'r-middle', 'k': 'r-middle', ',': 'r-middle',
  '9': 'r-ring', 'o': 'r-ring', 'l': 'r-ring', '.': 'r-ring',
  '0': 'r-pinky', '-': 'r-pinky', '=': 'r-pinky', 'p': 'r-pinky',
  '[': 'r-pinky', ']': 'r-pinky', '\\': 'r-pinky', ';': 'r-pinky',
  '\'': 'r-pinky', '/': 'r-pinky', 'enter': 'r-pinky',
};

export function computeFingerStats(heatmap) {
  const buckets = {};
  for (const id of FINGER_ORDER) {
    buckets[id] = { hits: 0, misses: 0, totalLatencyMs: 0, latencySamples: 0 };
  }

  if (heatmap && typeof heatmap === 'object') {
    for (const [key, stat] of Object.entries(heatmap)) {
      const finger = KEY_TO_FINGER[key];
      if (!finger || !stat) continue;
      buckets[finger].hits += stat.hits || 0;
      buckets[finger].misses += stat.misses || 0;
      buckets[finger].totalLatencyMs += stat.totalLatencyMs || 0;
      buckets[finger].latencySamples += stat.latencySamples || 0;
    }
  }

  const medianLatency = computeMedianLatency(heatmap);
  const fingers = FINGER_ORDER.map((id) => {
    const b = buckets[id];
    const scored = scoreKey(b, medianLatency);
    const meta = FINGER_LABELS[id];
    return {
      id,
      label: meta.label,
      hand: meta.hand,
      ...scored,
    };
  });

  const leftBucket = { hits: 0, misses: 0, totalLatencyMs: 0, latencySamples: 0 };
  const rightBucket = { hits: 0, misses: 0, totalLatencyMs: 0, latencySamples: 0 };
  for (const f of fingers) {
    const target = f.hand === 'left' ? leftBucket : f.hand === 'right' ? rightBucket : null;
    if (!target) continue;
    target.hits += f.hits;
    target.misses += f.misses;
    target.totalLatencyMs += buckets[f.id].totalLatencyMs;
    target.latencySamples += buckets[f.id].latencySamples;
  }

  const leftAttempts = leftBucket.hits + leftBucket.misses;
  const rightAttempts = rightBucket.hits + rightBucket.misses;

  return {
    fingers,
    handBalance: {
      leftAttempts,
      rightAttempts,
      leftAccuracy: leftAttempts > 0 ? round1((leftBucket.hits / leftAttempts) * 100) : 100,
      rightAccuracy: rightAttempts > 0 ? round1((rightBucket.hits / rightAttempts) * 100) : 100,
      leftAvgLatencyMs: leftBucket.latencySamples > 0
        ? Math.round(leftBucket.totalLatencyMs / leftBucket.latencySamples)
        : null,
      rightAvgLatencyMs: rightBucket.latencySamples > 0
        ? Math.round(rightBucket.totalLatencyMs / rightBucket.latencySamples)
        : null,
    },
  };
}

export const MAX_BIGRAM_LATENCY_MS = 1500;

export function mergeBigramEvents(existingBigrams, events) {
  const next = {};
  if (existingBigrams && typeof existingBigrams === 'object') {
    for (const [pair, stat] of Object.entries(existingBigrams)) {
      if (!stat || typeof stat !== 'object') continue;
      next[pair] = {
        hits: Number.isFinite(stat.hits) ? Math.max(0, Math.floor(stat.hits)) : 0,
        misses: Number.isFinite(stat.misses) ? Math.max(0, Math.floor(stat.misses)) : 0,
        totalLatencyMs: Number.isFinite(stat.totalLatencyMs) ? Math.max(0, Math.round(stat.totalLatencyMs)) : 0,
        latencySamples: Number.isFinite(stat.latencySamples) ? Math.max(0, Math.floor(stat.latencySamples)) : 0,
      };
    }
  }

  if (!Array.isArray(events) || events.length < 2) return next;

  for (let i = 1; i < events.length; i++) {
    const prevEv = events[i - 1];
    const currEv = events[i];
    if (!prevEv || !currEv) continue;

    const fromKey = normalizeKey(prevEv.expected);
    const toKey = normalizeKey(currEv.expected);
    if (!fromKey || !toKey) continue;
    if (
      fromKey === 'space' || fromKey === 'enter' || fromKey === 'tab' ||
      toKey === 'space' || toKey === 'enter' || toKey === 'tab'
    ) {
      continue;
    }

    const pair = `${fromKey}>${toKey}`;
    if (!next[pair]) {
      next[pair] = { hits: 0, misses: 0, totalLatencyMs: 0, latencySamples: 0 };
    }
    const stat = next[pair];
    if (currEv.typed === currEv.expected) {
      stat.hits += 1;
    } else {
      stat.misses += 1;
    }
    if (
      typeof currEv.latencyMs === 'number' &&
      Number.isFinite(currEv.latencyMs) &&
      currEv.latencyMs > 0 &&
      currEv.latencyMs <= MAX_BIGRAM_LATENCY_MS
    ) {
      stat.totalLatencyMs += Math.round(currEv.latencyMs);
      stat.latencySamples += 1;
    }
  }

  return next;
}

export function getWeakestBigrams(bigrams, { limit = 8, minAttempts = 2 } = {}) {
  if (!bigrams || typeof bigrams !== 'object') return [];
  const averages = [];
  for (const stat of Object.values(bigrams)) {
    if (stat && stat.latencySamples > 0 && stat.totalLatencyMs > 0) {
      averages.push(stat.totalLatencyMs / stat.latencySamples);
    }
  }
  averages.sort((a, b) => a - b);
  const medianLatency = averages.length > 0
    ? Math.round(averages[Math.floor(averages.length / 2)])
    : 180;

  const collect = (threshold) => {
    const list = [];
    for (const [pair, stat] of Object.entries(bigrams)) {
      const sep = pair.indexOf('>');
      if (sep <= 0) continue;
      const from = pair.slice(0, sep);
      const to = pair.slice(sep + 1);
      const scored = scoreKey(stat, medianLatency);
      if (scored.attempts >= threshold) {
        list.push({
          pair,
          from,
          to,
          attempts: scored.attempts,
          hits: scored.hits,
          misses: scored.misses,
          accuracy: scored.accuracy,
          errorRate: scored.errorRate,
          avgLatencyMs: scored.avgLatencyMs,
          score: scored.rankScore,
        });
      }
    }
    return list;
  };

  let candidates = collect(minAttempts);
  if (candidates.length < 2 && minAttempts > 1) {
    candidates = collect(1);
  }

  candidates.sort((a, b) => (
    b.score - a.score ||
    (b.avgLatencyMs || 0) - (a.avgLatencyMs || 0) ||
    b.errorRate - a.errorRate ||
    b.attempts - a.attempts
  ));

  return candidates.slice(0, Math.max(1, limit));
}

