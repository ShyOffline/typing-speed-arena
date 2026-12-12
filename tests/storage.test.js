import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_HISTORY_ITEMS,
  createDefaultState,
  exportStateToJson,
  formatLocalDateKey,
  getDisplayStreak,
  getModeKey,
  importStateFromJson,
  recordCompletedRun,
  updateStreak,
} from '../src/engine/storage.js';

describe('state, personal bests, streaks, and JSON backup', () => {
  it('updates daily streaks cleanly across consecutive days, same-day repeats, and gaps', () => {
    let streak = createDefaultState().streak;

    streak = updateStreak(streak, '2026-11-29');
    assert.equal(streak.current, 1);
    assert.equal(streak.longest, 1);

    // Same day repeat does not inflate streak
    streak = updateStreak(streak, '2026-11-29');
    assert.equal(streak.current, 1);

    // Consecutive across month boundary
    streak = updateStreak(streak, '2026-11-30');
    streak = updateStreak(streak, '2026-12-01');
    assert.equal(streak.current, 3);
    assert.equal(streak.longest, 3);

    // Display streak remains alive on Dec 2 before practicing, drops to 0 on Dec 3
    assert.equal(getDisplayStreak(streak, '2026-12-02').current, 3);
    assert.equal(getDisplayStreak(streak, '2026-12-03').current, 0);
    assert.equal(getDisplayStreak(streak, '2026-12-03').longest, 3);

    // Practicing after gap resets current to 1 but keeps longest
    streak = updateStreak(streak, '2026-12-05');
    assert.equal(streak.current, 1);
    assert.equal(streak.longest, 3);
  });

  it('tracks personal bests per mode, caps history, and merges heatmap stats', () => {
    let state = createDefaultState('dark');

    const res1 = recordCompletedRun(
      state,
      { mode: 'timed', subOption: '30', wpm: 72, rawWpm: 76, accuracy: 96, consistency: 88, elapsedMs: 30000 },
      [{ expected: 'a', typed: 'a', latencyMs: 140 }],
      new Date(2026, 11, 10, 10, 0)
    );
    state = res1.state;
    assert.equal(res1.isNewPersonalBest, true);
    assert.equal(state.personalBests['timed:30'].wpm, 72);

    // Lower WPM does not replace PB
    const res2 = recordCompletedRun(
      state,
      { mode: 'timed', subOption: '30', wpm: 68, rawWpm: 70, accuracy: 99, consistency: 91, elapsedMs: 30000 },
      [{ expected: 'a', typed: 's', latencyMs: 190 }],
      new Date(2026, 11, 10, 11, 0)
    );
    state = res2.state;
    assert.equal(res2.isNewPersonalBest, false);
    assert.equal(state.personalBests['timed:30'].wpm, 72);

    // Different sub-mode gets its own PB
    const res3 = recordCompletedRun(
      state,
      { mode: 'code', subOption: 'rust', wpm: 54, rawWpm: 58, accuracy: 95, consistency: 84, elapsedMs: 22000 },
      [],
      new Date(2026, 11, 11, 9, 0)
    );
    state = res3.state;
    assert.equal(res3.isNewPersonalBest, true);
    assert.equal(state.personalBests['code:rust'].wpm, 54);
    assert.equal(state.streak.current, 2);
    assert.equal(state.heatmap.a.hits, 1);
    assert.equal(state.heatmap.a.misses, 1);
    assert.equal(state.history.length, 3);
  });

  it('enforces history cap at MAX_HISTORY_ITEMS', () => {
    let state = createDefaultState();
    const baseDate = new Date(2026, 11, 1, 12, 0);
    for (let i = 0; i < MAX_HISTORY_ITEMS + 15; i++) {
      state = recordCompletedRun(
        state,
        { id: `r-${i}`, mode: 'words', subOption: '25', wpm: 60 + (i % 10), rawWpm: 65, accuracy: 97, consistency: 90, elapsedMs: 20000 },
        [],
        baseDate
      ).state;
    }
    assert.equal(state.history.length, MAX_HISTORY_ITEMS);
  });

  it('supports JSON export, merge/replace import, and rejects malformed backups', () => {
    let stateA = createDefaultState('light');
    stateA = recordCompletedRun(
      stateA,
      { id: 'run-a', mode: 'timed', subOption: '15', wpm: 82, rawWpm: 86, accuracy: 97, consistency: 89, elapsedMs: 15000 },
      [
        { expected: 't', typed: 't', latencyMs: null },
        { expected: 'k', typed: 'k', latencyMs: 150 },
      ],
      new Date(2026, 11, 10, 12, 0)
    ).state;

    let stateB = createDefaultState('dark');
    stateB = recordCompletedRun(
      stateB,
      { id: 'run-b', mode: 'timed', subOption: '15', wpm: 75, rawWpm: 80, accuracy: 94, consistency: 84, elapsedMs: 15000 },
      [
        { expected: 't', typed: 't', latencyMs: null },
        { expected: 'k', typed: 'l', latencyMs: 200 },
      ],
      new Date(2026, 11, 11, 12, 0)
    ).state;

    const exportedA = exportStateToJson(stateA);
    const replaced = importStateFromJson(exportedA, stateB, 'replace');
    assert.equal(replaced.settings.theme, 'light');
    assert.equal(replaced.history.length, 1);
    assert.equal(replaced.history[0].id, 'run-a');

    const merged = importStateFromJson(exportedA, stateB, 'merge');
    assert.equal(merged.personalBests['timed:15'].wpm, 82);
    assert.equal(merged.history.length, 2);
    assert.equal(merged.heatmap.k.hits, 1);
    assert.equal(merged.heatmap.k.misses, 1);
    assert.equal(merged.bigrams['t>k'].hits, 1);
    assert.equal(merged.bigrams['t>k'].misses, 1);
    assert.equal(merged.streak.current, 2);

    assert.throws(() => importStateFromJson('{not json', stateA), /Invalid JSON/);
    assert.throws(() => importStateFromJson('{"version": 99}', stateA), /Unsupported backup schema version/);
    assert.throws(() => importStateFromJson('{"history": "bad"}', stateA), /Invalid history/);
    assert.match(formatLocalDateKey(new Date(2026, 0, 5)), /^2026-01-05$/);
  });

  it('maintains v1.0.x backwards compatibility and partitions modifier personal best keys', () => {
    assert.equal(getModeKey('timed', '30'), 'timed:30');
    assert.equal(getModeKey('timed', '30', { punctuation: false, numbers: false }), 'timed:30');
    assert.equal(getModeKey('timed', '30', { punctuation: true, numbers: false }), 'timed:30:p');
    assert.equal(getModeKey('words', '50', { punctuation: true, numbers: true }), 'words:50:pn');

    // Minimal v1.0.x JSON missing v1.1 settings and bigrams
    const legacyJson = JSON.stringify({
      version: 1,
      settings: { theme: 'light', sound: 'subtle', autoIndentCode: true, lastMode: 'timed', lastSubOption: '30', customText: '' },
      personalBests: { 'timed:30': { wpm: 90, accuracy: 98, date: '2026-12-01T00:00:00.000Z' } },
      history: [{ id: 'old-1', timestamp: '2026-12-01T00:00:00.000Z', mode: 'timed', subOption: '30', wpm: 90, accuracy: 98 }],
      streak: { current: 1, longest: 1, lastPracticeDate: '2026-12-01', activeDays: ['2026-12-01'] },
      heatmap: {},
    });

    const normalized = importStateFromJson(legacyJson);
    assert.equal(normalized.settings.paceMode, 'off');
    assert.equal(normalized.settings.caretStyle, 'line');
    assert.equal(normalized.settings.fontScale, 'md');
    assert.equal(normalized.settings.showLiveWpm, true);
    assert.deepEqual(normalized.bigrams, {});
    assert.equal(normalized.personalBests['timed:30'].wpm, 90);
  });
});
