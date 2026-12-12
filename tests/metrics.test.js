import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateAccuracy,
  calculateConsistency,
  calculatePaceCharOffset,
  calculateRawWpm,
  calculateWpm,
  clamp,
  computeMovingAverage,
  computeRunSummary,
} from '../src/engine/metrics.js';

describe('metrics calculations', () => {
  it('calculates WPM and Raw WPM accurately using 5 chars = 1 word', () => {
    assert.equal(calculateWpm(300, 60000), 60);
    assert.equal(calculateWpm(150, 30000), 60);
    assert.equal(calculateWpm(212, 30000), 84.8);
    assert.equal(calculateRawWpm(250, 30000), 100);
  });

  it('guards against zero or negative chars and elapsed time', () => {
    assert.equal(calculateWpm(0, 30000), 0);
    assert.equal(calculateWpm(100, 0), 0);
    assert.equal(calculateWpm(-10, 10000), 0);
    assert.equal(calculateRawWpm(0, 10000), 0);
    assert.equal(calculateRawWpm(50, -5), 0);
  });

  it('calculates accuracy cleanly with clamping', () => {
    assert.equal(calculateAccuracy(0, 0), 100);
    assert.equal(calculateAccuracy(95, 100), 95);
    assert.equal(calculateAccuracy(48, 50), 96);
    assert.equal(calculateAccuracy(120, 100), 100);
    assert.equal(clamp(150, 0, 100), 100);
  });

  it('calculates consistency from per-second raw WPM samples', () => {
    assert.equal(calculateConsistency([]), 0);
    assert.equal(calculateConsistency([0]), 0);
    assert.equal(calculateConsistency([75]), 100);
    assert.equal(calculateConsistency([80, 80, 80, 80]), 100);
    // Samples [60, 80] => mean = 70, stdDev = 10, cv = 10/70 = 0.142857 => (1 - cv)*100 = 85.7
    assert.equal(calculateConsistency([60, 80]), 85.7);
    // Extreme instability clamps to 0
    assert.equal(calculateConsistency([0, 0, 0, 200]), 0);
  });

  it('builds a full run summary from counts and timeline', () => {
    const summary = computeRunSummary({
      correctChars: 245,
      incorrectChars: 5,
      extraChars: 2,
      missedChars: 1,
      correctKeystrokes: 245,
      totalKeystrokes: 255,
      elapsedMs: 30000,
      timeline: [
        { second: 1, wpm: 92, rawWpm: 96, errors: 0 },
        { second: 2, wpm: 98, rawWpm: 96, errors: 1 },
      ],
    });

    assert.equal(summary.wpm, 98);
    assert.equal(summary.rawWpm, 102);
    assert.equal(summary.accuracy, 96.1);
    assert.equal(summary.consistency, 100);
    assert.deepEqual(summary.chars, { correct: 245, incorrect: 5, extra: 2, missed: 1 });
    assert.deepEqual(summary.keystrokes, { correct: 245, incorrect: 10, total: 255 });
  });

  it('calculates ghost pace character offsets and trailing moving averages', () => {
    // 60 WPM = 300 chars/min = 5 chars/sec
    assert.equal(calculatePaceCharOffset(1000, 60), 5);
    assert.equal(calculatePaceCharOffset(6000, 100), 50);
    assert.equal(calculatePaceCharOffset(0, 80), 0);
    assert.equal(calculatePaceCharOffset(5000, 0), 0);

    assert.deepEqual(computeMovingAverage([60, 70, 80, 90, 100, 110], 3), [60, 65, 70, 80, 90, 100]);
    assert.deepEqual(computeMovingAverage([], 5), []);
  });
});
