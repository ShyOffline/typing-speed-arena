import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_BIGRAM_LATENCY_MS,
  MAX_TRACKED_LATENCY_MS,
  computeFingerStats,
  getWeakestBigrams,
  getWeakestKeys,
  mergeBigramEvents,
  mergeKeyEvents,
  normalizeKey,
  scoreKey,
} from '../src/engine/heatmap.js';
import { generateWeakKeyDrill } from '../src/content/words.js';

describe('heatmap scoring and weak-key drills', () => {
  it('normalizes shifted characters, whitespace, and uppercase letters to base physical keys', () => {
    assert.equal(normalizeKey('A'), 'a');
    assert.equal(normalizeKey(' '), 'space');
    assert.equal(normalizeKey('\n'), 'enter');
    assert.equal(normalizeKey('{'), '[');
    assert.equal(normalizeKey(':'), ';');
    assert.equal(normalizeKey('!'), '1');
    assert.equal(normalizeKey('"'), '\'');
  });

  it('merges key events immutably and rejects latency outliers above threshold', () => {
    const initial = {};
    const next = mergeKeyEvents(initial, [
      { expected: 'p', typed: 'p', latencyMs: 160 },
      { expected: 'p', typed: 'o', latencyMs: 210 },
      { expected: 'p', typed: 'p', latencyMs: MAX_TRACKED_LATENCY_MS + 1500 }, // ignored pause
      { expected: 'P', typed: 'p', latencyMs: 180 },
    ]);

    assert.deepEqual(initial, {});
    assert.equal(next.p.hits, 2);
    assert.equal(next.p.misses, 2);
    assert.equal(next.p.latencySamples, 3);
    assert.equal(next.p.totalLatencyMs, 550);
    assert.equal(next.p.confusedWith.o, 1);
    assert.equal(next.p.confusedWith.p, 1);
  });

  it('ranks genuine high-error/slow keys ahead of 1-sample flukes using confidence weighting', () => {
    let heatmap = {};
    const events = [
      // 'q': 1 miss out of 1 attempt (fluke)
      { expected: 'q', typed: 'w', latencyMs: 180 },
      // 'z': 6 misses out of 10 attempts + slow latency
      ...Array.from({ length: 4 }, () => ({ expected: 'z', typed: 'z', latencyMs: 360 })),
      ...Array.from({ length: 6 }, () => ({ expected: 'z', typed: 'x', latencyMs: 380 })),
      // 'e': fast and clean baseline
      ...Array.from({ length: 20 }, () => ({ expected: 'e', typed: 'e', latencyMs: 120 })),
      // ' ': excluded from default weak-key ranking
      ...Array.from({ length: 10 }, () => ({ expected: ' ', typed: 'x', latencyMs: 250 })),
    ];
    heatmap = mergeKeyEvents(heatmap, events);

    const weakest = getWeakestKeys(heatmap, { limit: 5, minAttempts: 1, excludeWhitespace: true });
    assert.equal(weakest[0].key, 'z');
    assert.equal(weakest[0].topMistypedAs.key, 'x');
    assert.equal(weakest[0].topMistypedAs.count, 6);
    assert.ok(weakest.every((item) => item.key !== 'space'));

    const eScore = scoreKey(heatmap.e, 180);
    const zScore = scoreKey(heatmap.z, 180);
    assert.ok(zScore.weaknessScore > eScore.weaknessScore);
  });

  it('generates targeted weak-key drills incorporating target letters and symbols', () => {
    const drill = generateWeakKeyDrill(['z', 'q', ';'], 30, () => 0.25);
    assert.equal(drill.words.length, 30);
    assert.deepEqual(drill.targetKeys, ['z', 'q', ';']);

    const matchesTarget = drill.words.filter((w) => w.includes('z') || w.includes('q') || w.includes(';'));
    assert.ok(matchesTarget.length >= 18, `expected heavy target coverage, got ${matchesTarget.length}`);

    const fallbackDrill = generateWeakKeyDrill([], 20);
    assert.equal(fallbackDrill.words.length, 20);
    assert.ok(fallbackDrill.targetKeys.length > 0);
  });

  it('normalizes shifted code punctuation consistently for run-level weak-key inspection', () => {
    const runMap = mergeKeyEvents({}, [
      { expected: '{', typed: '[', latencyMs: 210 },
      { expected: '{', typed: '{', latencyMs: 180 },
      { expected: ':', typed: ';', latencyMs: 240 },
      { expected: ':', typed: ':', latencyMs: 190 },
      { expected: '"', typed: '\'', latencyMs: 260 },
      { expected: '"', typed: '"', latencyMs: 200 },
    ]);

    assert.equal(runMap['['].hits, 1);
    assert.equal(runMap['['].misses, 1);
    assert.equal(runMap[';'].hits, 1);
    assert.equal(runMap[';'].misses, 1);
    assert.equal(runMap['\''].hits, 1);
    assert.equal(runMap['\''].misses, 1);
  });

  it('aggregates per-finger accuracy, hand balance, and bigram transition bottlenecks', () => {
    const hm = mergeKeyEvents({}, [
      { expected: 'a', typed: 'a', latencyMs: 140 },
      { expected: 'q', typed: 'w', latencyMs: 220 },
      { expected: 'j', typed: 'j', latencyMs: 110 },
      { expected: 'k', typed: 'k', latencyMs: 120 },
    ]);

    const { fingers, handBalance } = computeFingerStats(hm);
    const lPinky = fingers.find((f) => f.id === 'l-pinky');
    assert.equal(lPinky.attempts, 2);
    assert.equal(lPinky.accuracy, 50);
    assert.equal(handBalance.leftAttempts, 2);
    assert.equal(handBalance.rightAttempts, 2);
    assert.equal(handBalance.leftAccuracy, 50);
    assert.equal(handBalance.rightAccuracy, 100);

    const bigrams = mergeBigramEvents({}, [
      { expected: 'p', typed: 'p', latencyMs: null },
      { expected: 'r', typed: 't', latencyMs: 320 },
      { expected: ' ', typed: ' ', latencyMs: 120 }, // excluded from bigram pairs
      { expected: 'p', typed: 'p', latencyMs: 140 },
      { expected: 'r', typed: 't', latencyMs: MAX_BIGRAM_LATENCY_MS + 500 }, // outlier latency ignored
      { expected: 't', typed: 't', latencyMs: 110 },
      { expected: 'h', typed: 'h', latencyMs: 100 },
    ]);

    assert.equal(bigrams['p>r'].misses, 2);
    assert.equal(bigrams['p>r'].latencySamples, 1);
    assert.equal(bigrams['r> '], undefined);

    const weakestBigrams = getWeakestBigrams(bigrams, { limit: 5, minAttempts: 1 });
    assert.equal(weakestBigrams[0].pair, 'p>r');
    assert.equal(weakestBigrams[0].accuracy, 0);
  });
});
