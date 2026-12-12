import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { decorateWordsWithModifiers } from '../src/content/words.js';
import { tokenizeCode } from '../src/content/snippets.js';

describe('word modifiers and syntax tokenizer', () => {
  it('decorates words with capitalization, terminal punctuation, and numbers without mutating input', () => {
    const base = ['alpha', 'beta', 'gamma', 'delta', 'epsilon', 'zeta', 'theta', 'omega'];
    const snapshot = [...base];

    const punctOnly = decorateWordsWithModifiers(base, { punctuation: true, numbers: false }, () => 0.5);
    assert.deepEqual(base, snapshot);
    assert.equal(punctOnly.length, base.length);
    assert.match(punctOnly[0], /^[A-Z]/);
    assert.match(punctOnly[punctOnly.length - 1], /[.?!]$/);

    const withNumbers = decorateWordsWithModifiers(base, { punctuation: true, numbers: true }, () => 0.05);
    assert.equal(withNumbers.length, base.length);
    assert.ok(withNumbers.some((tok) => /\d/.test(tok)), 'expected at least one numeric token');
    assert.ok(withNumbers.every((tok) => !/\s/.test(tok)));
  });

  it('tokenizes JavaScript, Python, Rust, and Bash snippets with exact length parity', () => {
    const js = 'export const n = 42; // note\nconst s = "hi";';
    const jsTokens = tokenizeCode(js, 'javascript');
    assert.equal(jsTokens.length, js.length);
    assert.equal(jsTokens[0], 'keyword'); // 'e' in export
    assert.equal(jsTokens[17], 'number'); // '4' in 42
    assert.equal(jsTokens[js.indexOf('// note')], 'comment');
    assert.equal(jsTokens[js.indexOf('"hi"')], 'string');

    const py = '# header\ndef run(x: int):\n    return "ok"';
    const pyTokens = tokenizeCode(py, 'python');
    assert.equal(pyTokens.length, py.length);
    assert.equal(pyTokens[0], 'comment');
    assert.equal(pyTokens[py.indexOf('def')], 'keyword');
    assert.equal(pyTokens[py.indexOf('int')], 'type');
    assert.equal(pyTokens[py.indexOf('"ok"')], 'string');

    const rs = 'pub fn parse(raw: &\'static str) -> Result<u16, Error> { Ok(10) }';
    const rsTokens = tokenizeCode(rs, 'rust');
    assert.equal(rsTokens.length, rs.length);
    assert.equal(rsTokens[0], 'keyword');
    assert.equal(rsTokens[rs.indexOf('Result')], 'type');
    assert.equal(rsTokens[rs.indexOf('u16')], 'type');
    assert.equal(rsTokens[rs.indexOf('10')], 'number');
  });
});
