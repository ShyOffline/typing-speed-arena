import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createTypingEngine } from '../src/engine/typing-engine.js';

describe('typing engine behavior', () => {
  it('handles prose typing, leading space guard, extras, backspace, and auto-completion', () => {
    const engine = createTypingEngine({
      mode: 'words',
      words: ['fast', 'code'],
    });

    assert.equal(engine.status, 'idle');

    // Leading space at word start is ignored and does not start timer
    const ignored = engine.handleChar(' ', 1000);
    assert.equal(ignored.accepted, false);
    assert.equal(engine.status, 'idle');

    // Type "fasx" + extra "y", then backspace twice and fix "t"
    engine.handleChar('f', 1000);
    assert.equal(engine.status, 'running');
    engine.handleChar('a', 1150);
    engine.handleChar('s', 1300);
    engine.handleChar('x', 1450); // typo
    engine.handleChar('y', 1600); // extra

    assert.deepEqual(engine.words[0].extras, ['y']);
    assert.equal(engine.words[0].chars[3].status, 'incorrect');

    assert.equal(engine.handleBackspace({}, 1700), true); // removes 'y'
    assert.equal(engine.handleBackspace({}, 1800), true); // resets 'x'
    engine.handleChar('t', 1950);
    engine.handleChar(' ', 2100);

    assert.equal(engine.wordIndex, 1);
    assert.equal(engine.words[0].completed, true);

    // Type final word "code" -> auto completes on 'e' without trailing space
    engine.handleChar('c', 2250);
    engine.handleChar('o', 2400);
    engine.handleChar('d', 2550);
    const last = engine.handleChar('e', 2700);

    assert.equal(last.finished, true);
    assert.equal(engine.status, 'finished');

    const summary = engine.getSummary();
    assert.equal(summary.chars.correct, 9); // "fast" (4) + space (1) + "code" (4)
    assert.equal(summary.chars.incorrect, 0);
    assert.equal(summary.elapsedMs, 1700);
  });

  it('samples per-second timeline and finishes timed mode accurately on expiry', () => {
    const engine = createTypingEngine({
      mode: 'timed',
      durationSec: 5,
      words: ['alpha', 'beta', 'gamma', 'delta'],
    });

    engine.handleChar('a', 10000);
    engine.handleChar('l', 10200);
    engine.handleChar('p', 10400);
    engine.handleChar('h', 10600);
    engine.handleChar('a', 10800);
    engine.handleChar(' ', 11100);

    assert.equal(engine.tick(12500), false);
    assert.equal(engine.timeline.length, 2);

    // Advance past 5s limit
    assert.equal(engine.tick(16000), true);
    assert.equal(engine.status, 'finished');
    const summary = engine.getSummary();
    assert.equal(summary.elapsedMs, 5000);
    assert.equal(summary.timeline.length, 5);
  });

  it('handles code mode newlines, auto-indent exclusion from WPM, and auto-indent backspace', () => {
    const engine = createTypingEngine({
      mode: 'code',
      text: 'if x:\n    y()',
      autoIndent: true,
    });

    for (const ch of ['i', 'f', ' ', 'x', ':']) {
      engine.handleChar(ch, 1000 + engine.codeCursor * 100);
    }
    engine.handleChar('\n', 1600);

    // 4 leading spaces should be marked 'auto' and cursor placed at 'y'
    assert.equal(engine.codeCursor, 10);
    assert.equal(engine.codeChars[6].status, 'auto');
    assert.equal(engine.codeChars[9].status, 'auto');

    // Backspace from start of indented line rolls back auto-spaces + newline cleanly
    assert.equal(engine.handleBackspace({}, 1700), true);
    assert.equal(engine.codeCursor, 5);
    assert.equal(engine.codeChars[5].status, 'pending');
    assert.equal(engine.codeChars[6].status, 'pending');

    // Re-enter newline and finish snippet
    engine.handleChar('\n', 1800);
    engine.handleChar('y', 1950);
    engine.handleChar('(', 2100);
    const done = engine.handleChar(')', 2250);

    assert.equal(done.finished, true);
    const summary = engine.getSummary();
    // Auto-indented spaces do NOT inflate correct character count
    assert.equal(summary.chars.correct, 9);
  });
});
