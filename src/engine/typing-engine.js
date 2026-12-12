import {
  calculateAccuracy,
  calculateRawWpm,
  calculateWpm,
  computeRunSummary,
} from './metrics.js';

function createWordEntries(wordList) {
  return wordList.map((text) => ({
    text,
    chars: Array.from(text).map((expected) => ({ expected, status: 'pending' })),
    extras: [],
    completed: false,
    spaceTyped: false,
  }));
}

export function createTypingEngine(config = {}) {
  const mode = config.mode || 'timed';
  const isCodeMode = mode === 'code';
  const durationSec = mode === 'timed' ? Math.max(1, Number(config.durationSec) || 30) : null;
  const autoIndent = Boolean(config.autoIndent);

  let status = 'idle'; // 'idle' | 'running' | 'finished'
  let startTimeMs = null;
  let endTimeMs = null;
  let lastKeystrokeMs = null;

  let totalKeystrokes = 0;
  let correctKeystrokes = 0;
  let incorrectKeystrokes = 0;

  const keyEvents = [];
  const timeline = [];
  let lastSampledSecond = 0;
  let prevSampleTotalKeys = 0;
  let prevSampleIncorrectKeys = 0;

  // Word/Prose state
  const rawWords = !isCodeMode
    ? (Array.isArray(config.words) && config.words.length > 0
        ? config.words.map((w) => String(w)).filter(Boolean)
        : String(config.text || '').trim().split(/\s+/).filter(Boolean))
    : [];
  const words = !isCodeMode ? createWordEntries(rawWords.length > 0 ? rawWords : ['ready']) : [];
  let wordIndex = 0;
  let charIndex = 0;

  // Code state
  const codeText = isCodeMode ? String(config.text || '').replace(/\r\n?/g, '\n') : '';
  const codeChars = isCodeMode
    ? Array.from(codeText).map((expected) => ({ expected, status: 'pending' }))
    : [];
  let codeCursor = 0;
  const totalLines = isCodeMode ? Math.max(1, codeText.split('\n').length) : 1;

  function computeCharCounts() {
    if (isCodeMode) {
      let correct = 0;
      let incorrect = 0;
      for (let i = 0; i < codeChars.length; i++) {
        const st = codeChars[i].status;
        if (st === 'correct') correct += 1;
        else if (st === 'incorrect') incorrect += 1;
      }
      return { correct, incorrect, extra: 0, missed: 0 };
    }

    let correct = 0;
    let incorrect = 0;
    let extra = 0;
    let missed = 0;

    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      if (w.completed) {
        for (let c = 0; c < w.chars.length; c++) {
          const st = w.chars[c].status;
          if (st === 'correct') correct += 1;
          else if (st === 'incorrect') incorrect += 1;
          else missed += 1;
        }
        if (w.spaceTyped) correct += 1;
        extra += w.extras.length;
      } else if (i === wordIndex) {
        for (let c = 0; c < w.chars.length; c++) {
          const st = w.chars[c].status;
          if (st === 'correct') correct += 1;
          else if (st === 'incorrect') incorrect += 1;
        }
        extra += w.extras.length;
      }
    }

    return { correct, incorrect, extra, missed };
  }

  function sampleUpTo(effectiveNowMs) {
    if (status === 'idle' || startTimeMs === null) return;
    const elapsedMs = Math.max(0, effectiveNowMs - startTimeMs);
    const wholeSeconds = Math.floor(elapsedMs / 1000);
    if (wholeSeconds <= lastSampledSecond) return;

    const span = wholeSeconds - lastSampledSecond;
    const deltaKeys = totalKeystrokes - prevSampleTotalKeys;
    const deltaErrors = incorrectKeystrokes - prevSampleIncorrectKeys;
    const perSecKeys = deltaKeys / span;
    const counts = computeCharCounts();

    for (let sec = lastSampledSecond + 1; sec <= wholeSeconds; sec++) {
      timeline.push({
        second: sec,
        wpm: calculateWpm(counts.correct, sec * 1000),
        rawWpm: calculateRawWpm(perSecKeys, 1000),
        errors: sec === wholeSeconds ? deltaErrors : 0,
      });
    }

    lastSampledSecond = wholeSeconds;
    prevSampleTotalKeys = totalKeystrokes;
    prevSampleIncorrectKeys = incorrectKeystrokes;
  }

  function finish(nowMs) {
    if (status === 'finished') return;
    const safeNow = Number.isFinite(nowMs) ? nowMs : Date.now();
    if (startTimeMs === null) startTimeMs = safeNow;

    const cappedEnd = mode === 'timed' && durationSec
      ? Math.min(safeNow, startTimeMs + durationSec * 1000)
      : safeNow;
    endTimeMs = Math.max(startTimeMs, cappedEnd);

    sampleUpTo(endTimeMs);

    const elapsedMs = endTimeMs - startTimeMs;
    const remainderMs = elapsedMs - lastSampledSecond * 1000;
    if (timeline.length === 0 || remainderMs >= 250) {
      const counts = computeCharCounts();
      const deltaKeys = totalKeystrokes - prevSampleTotalKeys;
      const deltaErrors = incorrectKeystrokes - prevSampleIncorrectKeys;
      const windowMs = timeline.length === 0 ? Math.max(1, elapsedMs) : Math.max(250, remainderMs);
      const secLabel = timeline.length === 0
        ? Math.max(0.5, Math.round(elapsedMs / 100) / 10)
        : Math.round((elapsedMs / 1000) * 10) / 10;

      timeline.push({
        second: secLabel,
        wpm: calculateWpm(counts.correct, Math.max(1, elapsedMs)),
        rawWpm: calculateRawWpm(deltaKeys, windowMs),
        errors: deltaErrors,
      });
    }

    status = 'finished';
  }

  function ensureRunning(nowMs) {
    if (status === 'idle') {
      status = 'running';
      startTimeMs = nowMs;
      lastKeystrokeMs = nowMs;
    }
  }

  function recordKeystroke(expected, typed, nowMs) {
    const latencyMs = lastKeystrokeMs !== null ? Math.max(0, nowMs - lastKeystrokeMs) : null;
    lastKeystrokeMs = nowMs;
    totalKeystrokes += 1;
    const isCorrect = typed === expected;
    if (isCorrect) {
      correctKeystrokes += 1;
    } else {
      incorrectKeystrokes += 1;
    }
    keyEvents.push({
      expected,
      typed,
      latencyMs,
      timestampMs: nowMs,
    });
    return isCorrect;
  }

  function handleChar(rawChar, nowMs = Date.now()) {
    if (status === 'finished') return { accepted: false, finished: true };
    const char = rawChar === '\r' ? '\n' : rawChar;
    if (typeof char !== 'string' || char.length !== 1) {
      return { accepted: false, finished: false };
    }

    if (mode === 'timed' && status === 'running' && startTimeMs !== null) {
      const limitMs = startTimeMs + durationSec * 1000;
      if (nowMs >= limitMs) {
        finish(limitMs);
        return { accepted: false, finished: true };
      }
    }

    if (!isCodeMode) {
      const currentWord = words[wordIndex];
      if (!currentWord) return { accepted: false, finished: true };

      if (char === ' ') {
        if (charIndex === 0 && currentWord.extras.length === 0) {
          return { accepted: false, ignored: true, finished: false };
        }
        ensureRunning(nowMs);
        sampleUpTo(nowMs);

        const isCorrect = recordKeystroke(' ', ' ', nowMs);
        currentWord.completed = true;
        currentWord.spaceTyped = true;
        wordIndex += 1;
        charIndex = 0;

        if (wordIndex >= words.length) {
          finish(nowMs);
        }
        return { accepted: true, isCorrect, isSpace: true, finished: status === 'finished' };
      }

      ensureRunning(nowMs);
      sampleUpTo(nowMs);

      let isCorrect = false;
      if (charIndex < currentWord.chars.length) {
        const expected = currentWord.chars[charIndex].expected;
        isCorrect = recordKeystroke(expected, char, nowMs);
        currentWord.chars[charIndex].status = isCorrect ? 'correct' : 'incorrect';
        charIndex += 1;
      } else {
        const expected = currentWord.chars[currentWord.chars.length - 1]?.expected || '';
        isCorrect = false;
        recordKeystroke(expected, char, nowMs);
        if (currentWord.extras.length < 12) {
          currentWord.extras.push(char);
        }
      }

      const onLastWord = wordIndex === words.length - 1;
      if (
        mode !== 'timed' &&
        onLastWord &&
        charIndex === currentWord.chars.length &&
        currentWord.extras.length === 0 &&
        currentWord.chars.every((c) => c.status === 'correct')
      ) {
        currentWord.completed = true;
        finish(nowMs);
      }

      return { accepted: true, isCorrect, isSpace: false, finished: status === 'finished' };
    }

    // Code mode
    if (codeCursor >= codeChars.length) {
      finish(nowMs);
      return { accepted: false, finished: true };
    }

    ensureRunning(nowMs);
    sampleUpTo(nowMs);

    const expected = codeChars[codeCursor].expected;
    const isCorrect = recordKeystroke(expected, char, nowMs);

    if (char === '\n') {
      if (expected === '\n') {
        codeChars[codeCursor].status = 'correct';
        codeCursor += 1;
        if (autoIndent) {
          while (codeCursor < codeChars.length && codeChars[codeCursor].expected === ' ') {
            codeChars[codeCursor].status = 'auto';
            codeCursor += 1;
          }
        }
      } else {
        codeChars[codeCursor].status = 'incorrect';
        // Stay on line or advance? Keep cursor at current position only on wrong Enter?
        // Advancing only when expected !== '\n' causes misalignment; keep cursor in place on wrong Enter.
      }
    } else {
      codeChars[codeCursor].status = isCorrect ? 'correct' : 'incorrect';
      codeCursor += 1;
    }

    if (codeCursor >= codeChars.length) {
      finish(nowMs);
    }

    return { accepted: true, isCorrect, isEnter: char === '\n', finished: status === 'finished' };
  }

  function handleBackspace({ wordDelete = false } = {}, nowMs = Date.now()) {
    if (status !== 'running') return false;
    sampleUpTo(nowMs);

    if (!isCodeMode) {
      let w = words[wordIndex];
      if (!w) return false;

      if (wordDelete) {
        if (charIndex === 0 && w.extras.length === 0 && wordIndex > 0) {
          const prev = words[wordIndex - 1];
          const prevHasErrors = prev.extras.length > 0 || prev.chars.some((c) => c.status !== 'correct');
          if (!prevHasErrors) return false;
          wordIndex -= 1;
          w = prev;
          w.completed = false;
          w.spaceTyped = false;
        }
        w.extras.length = 0;
        for (let i = 0; i < w.chars.length; i++) {
          w.chars[i].status = 'pending';
        }
        charIndex = 0;
        return true;
      }

      if (w.extras.length > 0) {
        w.extras.pop();
        return true;
      }
      if (charIndex > 0) {
        charIndex -= 1;
        w.chars[charIndex].status = 'pending';
        return true;
      }
      if (wordIndex > 0) {
        const prev = words[wordIndex - 1];
        const prevHasIssue = prev.extras.length > 0 || prev.chars.some((c) => c.status !== 'correct');
        if (!prevHasIssue) return false;
        wordIndex -= 1;
        prev.completed = false;
        prev.spaceTyped = false;
        let typedCount = 0;
        for (let i = 0; i < prev.chars.length; i++) {
          if (prev.chars[i].status !== 'pending') typedCount = i + 1;
        }
        charIndex = typedCount;
        return true;
      }
      return false;
    }

    // Code mode backspace
    if (codeCursor <= 0) return false;

    if (wordDelete) {
      if (codeChars[codeCursor - 1].status === 'auto') {
        while (codeCursor > 0 && codeChars[codeCursor - 1].status === 'auto') {
          codeChars[codeCursor - 1].status = 'pending';
          codeCursor -= 1;
        }
        if (codeCursor > 0) {
          codeChars[codeCursor - 1].status = 'pending';
          codeCursor -= 1;
        }
        return true;
      }
      let moved = false;
      while (codeCursor > 0 && codeChars[codeCursor - 1].expected !== '\n' && codeChars[codeCursor - 1].expected !== ' ') {
        codeChars[codeCursor - 1].status = 'pending';
        codeCursor -= 1;
        moved = true;
      }
      if (!moved && codeCursor > 0) {
        codeChars[codeCursor - 1].status = 'pending';
        codeCursor -= 1;
      }
      return true;
    }

    if (codeChars[codeCursor - 1].status === 'auto') {
      while (codeCursor > 0 && codeChars[codeCursor - 1].status === 'auto') {
        codeChars[codeCursor - 1].status = 'pending';
        codeCursor -= 1;
      }
      if (codeCursor > 0 && codeChars[codeCursor - 1].expected === '\n') {
        codeChars[codeCursor - 1].status = 'pending';
        codeCursor -= 1;
      }
      return true;
    }

    codeCursor -= 1;
    codeChars[codeCursor].status = 'pending';
    return true;
  }

  function appendWords(extraWordList) {
    if (isCodeMode || !Array.isArray(extraWordList) || extraWordList.length === 0) return;
    const clean = extraWordList.map((w) => String(w)).filter(Boolean);
    words.push(...createWordEntries(clean));
  }

  function tick(nowMs = Date.now()) {
    if (status !== 'running' || startTimeMs === null) return false;
    if (mode === 'timed' && durationSec) {
      const limitMs = startTimeMs + durationSec * 1000;
      if (nowMs >= limitMs) {
        finish(limitMs);
        return true;
      }
    }
    sampleUpTo(nowMs);
    return false;
  }

  function getLiveStats(nowMs = Date.now()) {
    const elapsedMs = status === 'idle' || startTimeMs === null
      ? 0
      : status === 'finished' && endTimeMs !== null
        ? endTimeMs - startTimeMs
        : Math.max(0, nowMs - startTimeMs);

    const effectiveElapsedMs = mode === 'timed' && durationSec
      ? Math.min(elapsedMs, durationSec * 1000)
      : elapsedMs;

    const remainingMs = mode === 'timed' && durationSec
      ? Math.max(0, durationSec * 1000 - effectiveElapsedMs)
      : null;

    let progressRatio = 0;
    if (mode === 'timed' && durationSec) {
      progressRatio = Math.min(1, effectiveElapsedMs / (durationSec * 1000));
    } else if (isCodeMode) {
      progressRatio = codeChars.length > 0 ? Math.min(1, codeCursor / codeChars.length) : 0;
    } else {
      progressRatio = words.length > 0 ? Math.min(1, wordIndex / words.length) : 0;
    }

    const counts = computeCharCounts();
    let currentLine = 1;
    if (isCodeMode) {
      for (let i = 0; i < Math.min(codeCursor, codeChars.length); i++) {
        if (codeChars[i].expected === '\n') currentLine += 1;
      }
    }

    return {
      status,
      elapsedMs: effectiveElapsedMs,
      remainingMs,
      progressRatio,
      wpm: calculateWpm(counts.correct, effectiveElapsedMs),
      rawWpm: calculateRawWpm(totalKeystrokes, effectiveElapsedMs),
      accuracy: calculateAccuracy(correctKeystrokes, totalKeystrokes),
      wordsTyped: wordIndex,
      totalWords: words.length,
      currentLine,
      totalLines,
    };
  }

  function getSummary() {
    const counts = computeCharCounts();
    const elapsedMs = startTimeMs !== null && endTimeMs !== null
      ? Math.max(1, endTimeMs - startTimeMs)
      : 0;

    return computeRunSummary({
      correctChars: counts.correct,
      incorrectChars: counts.incorrect,
      extraChars: counts.extra,
      missedChars: counts.missed,
      correctKeystrokes,
      totalKeystrokes,
      elapsedMs,
      timeline,
    });
  }

  return {
    mode,
    isCodeMode,
    durationSec,
    get status() {
      return status;
    },
    get words() {
      return words;
    },
    get wordIndex() {
      return wordIndex;
    },
    get charIndex() {
      return charIndex;
    },
    get codeChars() {
      return codeChars;
    },
    get codeCursor() {
      return codeCursor;
    },
    get keyEvents() {
      return keyEvents;
    },
    get timeline() {
      return timeline;
    },
    handleChar,
    handleBackspace,
    appendWords,
    tick,
    finish,
    getLiveStats,
    getSummary,
  };
}
