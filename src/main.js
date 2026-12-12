import { generateWordList, generateWeakKeyDrill } from './content/words.js';
import { CODE_LANGUAGES, getNextSnippet } from './content/snippets.js';
import { getQuote, normalizeCustomText } from './content/quotes.js';
import { computeMedianLatency, getWeakestKeys, scoreKey, summarizeHeatmap } from './engine/heatmap.js';
import {
  exportStateToJson,
  formatLocalDateKey,
  getDisplayStreak,
  getModeKey,
  importStateFromJson,
  loadState,
  recordCompletedRun,
  saveState,
  createDefaultState,
} from './engine/storage.js';
import { createTypingEngine } from './engine/typing-engine.js';
import { createSoundEngine, SOUND_PROFILES } from './audio/sound.js';
import { renderWpmChart } from './ui/chart.js';
import { renderKeyboardHeatmap } from './ui/keyboard.js';

const MODE_SUBOPTIONS = {
  timed: [
    { id: '15', label: '15s' },
    { id: '30', label: '30s' },
    { id: '60', label: '60s' },
    { id: '120', label: '120s' },
  ],
  words: [
    { id: '25', label: '25' },
    { id: '50', label: '50' },
    { id: '100', label: '100' },
  ],
  code: CODE_LANGUAGES,
  quotes: [
    { id: 'short', label: 'Short' },
    { id: 'medium', label: 'Medium' },
    { id: 'long', label: 'Long' },
    { id: 'custom', label: 'Custom' },
  ],
  'weak-keys': [
    { id: '25', label: '25 words' },
    { id: '50', label: '50 words' },
  ],
};

const MODE_LABELS = {
  timed: 'Timed',
  words: 'Words',
  code: 'Code',
  quotes: 'Quotes',
  custom: 'Custom',
  'weak-keys': 'Weak Keys',
};

const DEFAULT_CUSTOM_TEXT =
  'Focus on clean rhythm and accuracy first. Speed follows naturally when every finger returns smoothly to home row.';

function formatDurationMs(ms) {
  const sec = Math.max(0.1, ms / 1000);
  return sec < 10 ? `${sec.toFixed(1)}s` : `${Math.round(sec)}s`;
}

function formatModeLabel(mode, subOption) {
  if (mode === 'timed') return `Timed ${subOption}s`;
  if (mode === 'words') return `Words ${subOption}`;
  if (mode === 'code') {
    const lang = CODE_LANGUAGES.find((l) => l.id === subOption);
    return `Code · ${lang ? lang.label : subOption}`;
  }
  if (mode === 'quotes') {
    return subOption === 'custom' ? 'Custom Text' : `Quotes · ${subOption}`;
  }
  if (mode === 'custom') return 'Custom Text';
  if (mode === 'weak-keys') return `Weak Keys · ${subOption}w`;
  return mode;
}

function formatKeyDisplay(key) {
  if (key === 'space') return 'Space';
  if (key === 'enter') return 'Enter';
  if (key === 'tab') return 'Tab';
  return key.length === 1 ? key.toUpperCase() : key;
}

export function initApp() {
  let appState = loadState(null, 'dark');
  const sound = createSoundEngine(appState.settings.sound);

  let activeView = 'arena';
  let activeMode = appState.settings.lastMode || 'timed';
  let activeSubOption = appState.settings.lastSubOption || '30';
  if (activeMode === 'custom') {
    activeMode = 'quotes';
    activeSubOption = 'custom';
  }
  if (!MODE_SUBOPTIONS[activeMode]) {
    activeMode = 'timed';
    activeSubOption = '30';
  }
  if (!MODE_SUBOPTIONS[activeMode].some((o) => o.id === activeSubOption)) {
    activeSubOption = MODE_SUBOPTIONS[activeMode][0].id;
  }

  let currentPrompt = null; // { mode, subOption, words, text, title, author, id, targetKeys }
  let engine = null;
  let rafId = null;
  let tabArmed = false;
  let tabArmTimeout = null;
  let isComposing = false;
  let heatmapMetric = 'weakness';
  let selectedHeatmapKey = null;
  let historyFilter = 'all';
  let resetHeatmapArmed = false;
  let resetAllArmed = false;

  // DOM References
  const el = {
    body: document.body,
    html: document.documentElement,
    navTabs: document.querySelectorAll('.nav-tab'),
    views: {
      arena: document.getElementById('view-arena'),
      heatmap: document.getElementById('view-heatmap'),
      history: document.getElementById('view-history'),
    },
    headerStreak: document.getElementById('header-streak'),
    headerStreakText: document.getElementById('header-streak-text'),
    btnSound: document.getElementById('btn-sound'),
    btnSoundLabel: document.getElementById('btn-sound-label'),
    btnTheme: document.getElementById('btn-theme'),
    btnThemeLabel: document.getElementById('btn-theme-label'),

    modeButtons: document.querySelectorAll('#mode-bar .seg-btn'),
    subBar: document.getElementById('sub-bar'),
    btnAutoIndent: document.getElementById('btn-auto-indent'),
    contextStrip: document.getElementById('context-strip'),
    contextInfo: document.getElementById('context-info'),
    contextActions: document.getElementById('context-actions'),

    customPanel: document.getElementById('custom-panel'),
    customTextarea: document.getElementById('custom-textarea'),
    customWordCount: document.getElementById('custom-word-count'),
    btnCustomStart: document.getElementById('btn-custom-start'),
    btnCustomCancel: document.getElementById('btn-custom-cancel'),

    arenaStage: document.getElementById('arena-stage'),
    hudPrimary: document.getElementById('hud-primary'),
    hudWpm: document.getElementById('hud-wpm'),
    hudRaw: document.getElementById('hud-raw'),
    hudAcc: document.getElementById('hud-acc'),
    progressFill: document.getElementById('progress-fill'),
    typingStage: document.getElementById('typing-stage'),
    typingInput: document.getElementById('typing-input'),
    typingSurface: document.getElementById('typing-surface'),
    typingCaret: document.getElementById('typing-caret'),
    typingWords: document.getElementById('typing-words'),
    focusOverlay: document.getElementById('focus-overlay'),
    btnRestart: document.getElementById('btn-restart'),
    tabArmedPill: document.getElementById('tab-armed-pill'),

    resultsPanel: document.getElementById('results-panel'),
    resWpm: document.getElementById('res-wpm'),
    resAcc: document.getElementById('res-acc'),
    resPbBadge: document.getElementById('res-pb-badge'),
    resRaw: document.getElementById('res-raw'),
    resConsistency: document.getElementById('res-consistency'),
    resChars: document.getElementById('res-chars'),
    resMode: document.getElementById('res-mode'),
    resStreak: document.getElementById('res-streak'),
    resultsChart: document.getElementById('results-chart'),
    resWeakKeys: document.getElementById('res-weak-keys'),
    btnNextTest: document.getElementById('btn-next-test'),
    btnRepeatTest: document.getElementById('btn-repeat-test'),
    btnDrillWeak: document.getElementById('btn-drill-weak'),

    heatmapMetricButtons: document.querySelectorAll('#heatmap-metric-bar .seg-btn'),
    btnHeatmapDrill: document.getElementById('btn-heatmap-drill'),
    hmSummaryKeys: document.getElementById('hm-summary-keys'),
    hmSummaryAcc: document.getElementById('hm-summary-acc'),
    hmSummaryLatency: document.getElementById('hm-summary-latency'),
    keyboardHeatmap: document.getElementById('keyboard-heatmap'),
    keyInspectorBody: document.getElementById('key-inspector-body'),
    weakKeysList: document.getElementById('weak-keys-list'),

    histStreakCurrent: document.getElementById('hist-streak-current'),
    histStreakLongest: document.getElementById('hist-streak-longest'),
    histTotalRuns: document.getElementById('hist-total-runs'),
    histActivityDots: document.getElementById('hist-activity-dots'),
    pbGrid: document.getElementById('pb-grid'),
    historyFilterButtons: document.querySelectorAll('#history-filters .seg-btn'),
    historyTableBody: document.getElementById('history-table-body'),
    btnExportJson: document.getElementById('btn-export-json'),
    btnImportJson: document.getElementById('btn-import-json'),
    importFileInput: document.getElementById('import-file-input'),
    importModeSelect: document.getElementById('import-mode-select'),
    btnResetHeatmap: document.getElementById('btn-reset-heatmap'),
    btnResetAll: document.getElementById('btn-reset-all'),

    toastRegion: document.getElementById('toast-region'),
  };

  function showToast(message, isError = false) {
    const toast = document.createElement('div');
    toast.className = isError ? 'toast is-error' : 'toast';
    toast.textContent = message;
    el.toastRegion.appendChild(toast);
    setTimeout(() => {
      toast.remove();
    }, 3200);
  }

  function persistState() {
    saveState(appState);
  }

  function applyTheme(theme) {
    const safeTheme = theme === 'light' ? 'light' : 'dark';
    el.html.setAttribute('data-theme', safeTheme);
    el.btnThemeLabel.textContent = safeTheme === 'dark' ? 'Light' : 'Dark';
    appState.settings.theme = safeTheme;
  }

  function applySoundLabel() {
    const p = sound.getProfile();
    const label = p === 'off' ? 'Off' : p === 'subtle' ? 'Subtle' : 'Tactile';
    el.btnSoundLabel.textContent = `Sound: ${label}`;
  }

  function updateHeaderStreak() {
    const info = getDisplayStreak(appState.streak, formatLocalDateKey(new Date()));
    el.headerStreakText.textContent = `${info.current}d streak`;
    el.headerStreak.classList.toggle('is-active', info.current > 0);
  }

  function setFocusDimming(active) {
    el.body.classList.toggle('is-typing', Boolean(active));
  }

  function cancelLoop() {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function clearTabArm() {
    tabArmed = false;
    el.tabArmedPill.classList.add('hidden');
    if (tabArmTimeout) {
      clearTimeout(tabArmTimeout);
      tabArmTimeout = null;
    }
  }

  function armTabRestart() {
    tabArmed = true;
    el.tabArmedPill.classList.remove('hidden');
    if (tabArmTimeout) clearTimeout(tabArmTimeout);
    tabArmTimeout = setTimeout(() => {
      clearTabArm();
    }, 1500);
  }

  function buildPrompt(mode, subOption, excludeId = null) {
    if (mode === 'timed') {
      const duration = Number(subOption) || 30;
      const initialCount = Math.max(70, Math.round(duration * 2.5));
      const words = generateWordList(initialCount);
      return { mode, subOption, words, text: words.join(' '), id: null };
    }
    if (mode === 'words') {
      const count = Number(subOption) || 25;
      const words = generateWordList(count);
      return { mode, subOption, words, text: words.join(' '), id: null };
    }
    if (mode === 'code') {
      const snippet = getNextSnippet(subOption, excludeId);
      return {
        mode,
        subOption,
        words: [],
        text: snippet.code,
        title: snippet.title,
        id: snippet.id,
      };
    }
    if (mode === 'quotes') {
      if (subOption === 'custom') {
        const stored = normalizeCustomText(appState.settings.customText);
        const text = stored || DEFAULT_CUSTOM_TEXT;
        return {
          mode: 'custom',
          subOption: 'custom',
          words: text.split(/\s+/).filter(Boolean),
          text,
          id: null,
        };
      }
      const quote = getQuote(subOption, excludeId);
      return {
        mode,
        subOption,
        words: quote.text.split(/\s+/).filter(Boolean),
        text: quote.text,
        author: quote.author,
        id: quote.id,
      };
    }
    if (mode === 'weak-keys') {
      const count = Number(subOption) || 25;
      const weakest = getWeakestKeys(appState.heatmap, { limit: 6, minAttempts: 2 });
      const targetKeys = weakest.map((k) => k.key);
      const drill = generateWeakKeyDrill(targetKeys, count);
      return {
        mode,
        subOption,
        words: drill.words,
        text: drill.text,
        targetKeys: drill.targetKeys,
        hasUserData: weakest.length > 0,
        id: null,
      };
    }
    const fallbackWords = generateWordList(30);
    return { mode: 'timed', subOption: '30', words: fallbackWords, text: fallbackWords.join(' '), id: null };
  }

  function renderToolbar() {
    el.modeButtons.forEach((btn) => {
      const isMatch = btn.dataset.mode === activeMode;
      btn.classList.toggle('is-active', isMatch);
      btn.setAttribute('aria-selected', String(isMatch));
    });

    el.subBar.innerHTML = '';
    const options = MODE_SUBOPTIONS[activeMode] || [];
    for (const opt of options) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'seg-btn';
      btn.id = `sub-${activeMode}-${opt.id}`;
      btn.dataset.sub = opt.id;
      btn.textContent = opt.label;
      if (opt.id === activeSubOption) btn.classList.add('is-active');
      btn.addEventListener('click', () => {
        activeSubOption = opt.id;
        appState.settings.lastMode = activeMode;
        appState.settings.lastSubOption = activeSubOption;
        persistState();
        startNewSession();
      });
      el.subBar.appendChild(btn);
    }

    el.btnAutoIndent.classList.toggle('hidden', activeMode !== 'code');
    el.btnAutoIndent.setAttribute('aria-pressed', String(appState.settings.autoIndentCode));
    el.btnAutoIndent.textContent = `Auto-indent: ${appState.settings.autoIndentCode ? 'On' : 'Off'}`;
  }

  function renderContextStrip() {
    el.contextInfo.innerHTML = '';
    el.contextActions.innerHTML = '';

    if (!currentPrompt) {
      el.contextStrip.classList.add('hidden');
      return;
    }

    if (activeMode === 'code') {
      el.contextStrip.classList.remove('hidden');
      el.contextInfo.innerHTML = `<span>Snippet:</span> <strong class="context-title"></strong>`;
      el.contextInfo.querySelector('.context-title').textContent = currentPrompt.title || 'Snippet';
      const nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      nextBtn.className = 'btn-ghost';
      nextBtn.id = 'btn-next-snippet';
      nextBtn.textContent = 'New Snippet';
      nextBtn.addEventListener('click', () => startNewSession());
      el.contextActions.appendChild(nextBtn);
      return;
    }

    if (activeMode === 'quotes' && activeSubOption !== 'custom') {
      el.contextStrip.classList.remove('hidden');
      el.contextInfo.innerHTML = `<span>Author:</span> <strong class="context-title"></strong>`;
      el.contextInfo.querySelector('.context-title').textContent = currentPrompt.author || '';
      const nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      nextBtn.className = 'btn-ghost';
      nextBtn.id = 'btn-next-quote';
      nextBtn.textContent = 'New Quote';
      nextBtn.addEventListener('click', () => startNewSession());
      el.contextActions.appendChild(nextBtn);
      return;
    }

    if (activeMode === 'quotes' && activeSubOption === 'custom') {
      el.contextStrip.classList.remove('hidden');
      el.contextInfo.innerHTML = `<span class="context-title">Custom Text</span> <span>(${currentPrompt.words.length} words)</span>`;
      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'btn-ghost';
      editBtn.id = 'btn-edit-custom';
      editBtn.textContent = 'Edit Custom Text';
      editBtn.addEventListener('click', () => openCustomComposer());
      el.contextActions.appendChild(editBtn);
      return;
    }

    if (activeMode === 'weak-keys') {
      el.contextStrip.classList.remove('hidden');
      const label = document.createElement('span');
      label.textContent = currentPrompt.hasUserData
        ? 'Targeting your weakest keys:'
        : 'Starter agility drill (complete more runs to personalize):';
      el.contextInfo.appendChild(label);
      for (const k of currentPrompt.targetKeys || []) {
        const chip = document.createElement('span');
        chip.className = 'key-chip';
        chip.textContent = formatKeyDisplay(k);
        el.contextInfo.appendChild(chip);
      }
      const regenBtn = document.createElement('button');
      regenBtn.type = 'button';
      regenBtn.className = 'btn-ghost';
      regenBtn.id = 'btn-regen-drill';
      regenBtn.textContent = 'Regenerate';
      regenBtn.addEventListener('click', () => startNewSession());
      el.contextActions.appendChild(regenBtn);
      return;
    }

    el.contextStrip.classList.add('hidden');
  }

  function openCustomComposer() {
    el.customTextarea.value = appState.settings.customText || '';
    updateCustomWordCount();
    el.customPanel.classList.remove('hidden');
    el.customTextarea.focus();
  }

  function closeCustomComposer() {
    el.customPanel.classList.add('hidden');
    focusTypingInput();
  }

  function updateCustomWordCount() {
    const normalized = normalizeCustomText(el.customTextarea.value);
    const count = normalized ? normalized.split(/\s+/).filter(Boolean).length : 0;
    el.customWordCount.textContent = `${count} word${count === 1 ? '' : 's'}`;
  }

  // DOM word/code rendering & fast updates
  let wordNodes = [];
  let codeCharNodes = [];

  function renderTypingPrompt() {
    el.typingWords.innerHTML = '';
    el.typingSurface.scrollTop = 0;
    wordNodes = [];
    codeCharNodes = [];

    if (engine.isCodeMode) {
      el.typingSurface.classList.add('is-code-surface');
      let lineEl = document.createElement('div');
      lineEl.className = 'code-line';

      for (let i = 0; i < engine.codeChars.length; i++) {
        const c = engine.codeChars[i];
        const span = document.createElement('span');
        span.className = 'char';
        if (c.expected === '\n') {
          span.classList.add('char-newline');
          span.textContent = '\u21B5';
          lineEl.appendChild(span);
          el.typingWords.appendChild(lineEl);
          lineEl = document.createElement('div');
          lineEl.className = 'code-line';
        } else {
          span.textContent = c.expected;
          lineEl.appendChild(span);
        }
        codeCharNodes.push(span);
      }
      if (lineEl.childNodes.length > 0 || engine.codeChars.length === 0) {
        el.typingWords.appendChild(lineEl);
      }
    } else {
      el.typingSurface.classList.remove('is-code-surface');
      appendWordElements(0);
    }

    syncTypingVisuals();
  }

  function appendWordElements(fromIndex) {
    const frag = document.createDocumentFragment();
    for (let i = fromIndex; i < engine.words.length; i++) {
      const w = engine.words[i];
      const wordEl = document.createElement('span');
      wordEl.className = 'word';
      const charEls = [];
      for (let c = 0; c < w.chars.length; c++) {
        const span = document.createElement('span');
        span.className = 'char';
        span.textContent = w.chars[c].expected;
        wordEl.appendChild(span);
        charEls.push(span);
      }
      wordNodes.push({ wordEl, charEls, extraEls: [] });
      frag.appendChild(wordEl);
    }
    el.typingWords.appendChild(frag);
  }

  function syncTypingVisuals() {
    if (!engine) return;

    if (engine.isCodeMode) {
      for (let i = 0; i < engine.codeChars.length; i++) {
        const st = engine.codeChars[i].status;
        const node = codeCharNodes[i];
        if (!node) continue;
        node.classList.toggle('is-correct', st === 'correct');
        node.classList.toggle('is-incorrect', st === 'incorrect');
        node.classList.toggle('is-auto', st === 'auto');
      }
    } else {
      if (wordNodes.length < engine.words.length) {
        appendWordElements(wordNodes.length);
      }
      for (let i = 0; i < engine.words.length; i++) {
        const w = engine.words[i];
        const wn = wordNodes[i];
        if (!wn) continue;
        let hasError = w.extras.length > 0;
        for (let c = 0; c < w.chars.length; c++) {
          const st = w.chars[c].status;
          const ce = wn.charEls[c];
          ce.classList.toggle('is-correct', st === 'correct');
          ce.classList.toggle('is-incorrect', st === 'incorrect');
          if (st === 'incorrect') hasError = true;
          if (w.completed && st === 'pending') hasError = true;
        }
        wn.wordEl.classList.toggle('has-error', w.completed && hasError);

        // Sync extra chars cleanly
        while (wn.extraEls.length > w.extras.length) {
          const rem = wn.extraEls.pop();
          rem.remove();
        }
        while (wn.extraEls.length < w.extras.length) {
          const extraSpan = document.createElement('span');
          extraSpan.className = 'char is-extra';
          wn.wordEl.appendChild(extraSpan);
          wn.extraEls.push(extraSpan);
        }
        for (let e = 0; e < w.extras.length; e++) {
          wn.extraEls[e].textContent = w.extras[e];
        }
      }
    }

    positionCaret();
  }

  function positionCaret() {
    if (!engine || activeView !== 'arena' || el.arenaStage.classList.contains('hidden')) return;

    let x = 0;
    let y = 0;
    let height = 0;
    const wordsRect = el.typingWords.getBoundingClientRect();

    if (engine.isCodeMode) {
      const idx = Math.min(engine.codeCursor, Math.max(0, codeCharNodes.length - 1));
      const target = codeCharNodes[idx];
      if (target) {
        const rect = target.getBoundingClientRect();
        if (engine.codeCursor >= codeCharNodes.length) {
          x = rect.right - wordsRect.left;
        } else {
          x = rect.left - wordsRect.left;
        }
        y = rect.top - wordsRect.top;
        height = rect.height;
      }
    } else {
      const wn = wordNodes[engine.wordIndex];
      if (wn) {
        let targetEl = null;
        let atRightEdge = false;
        if (engine.charIndex < wn.charEls.length) {
          targetEl = wn.charEls[engine.charIndex];
        } else if (wn.extraEls.length > 0) {
          targetEl = wn.extraEls[wn.extraEls.length - 1];
          atRightEdge = true;
        } else if (wn.charEls.length > 0) {
          targetEl = wn.charEls[wn.charEls.length - 1];
          atRightEdge = true;
        }
        if (targetEl) {
          const rect = targetEl.getBoundingClientRect();
          x = (atRightEdge ? rect.right : rect.left) - wordsRect.left;
          y = rect.top - wordsRect.top;
          height = rect.height;
        }
      }
    }

    if (height > 0) {
      el.typingCaret.style.height = `${Math.round(height * 0.88)}px`;
      const yCentered = y + Math.round(height * 0.06);
      el.typingCaret.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(yCentered)}px, 0)`;

      // Keep active line comfortably in view inside scroll container
      const surfaceH = el.typingSurface.clientHeight;
      const scrollTop = el.typingSurface.scrollTop;
      const relY = y - scrollTop;
      if (relY > surfaceH * 0.56) {
        el.typingSurface.scrollTop = Math.max(0, y - surfaceH * 0.32);
      } else if (relY < 8 && scrollTop > 0) {
        el.typingSurface.scrollTop = Math.max(0, y - surfaceH * 0.25);
      }
    }

    el.typingCaret.classList.toggle('is-idle', engine.status === 'idle');
  }

  function updateLiveHud(nowMs = performance.now()) {
    if (!engine) return;
    const stats = engine.getLiveStats(nowMs);
    if (engine.mode === 'timed') {
      const secsLeft = Math.ceil((stats.remainingMs ?? 0) / 1000);
      el.hudPrimary.textContent = String(secsLeft);
    } else if (engine.isCodeMode) {
      el.hudPrimary.textContent = `Line ${stats.currentLine} / ${stats.totalLines}`;
    } else {
      el.hudPrimary.textContent = `${stats.wordsTyped} / ${stats.totalWords}`;
    }

    el.hudWpm.textContent = String(Math.round(stats.wpm));
    el.hudRaw.textContent = String(Math.round(stats.rawWpm));
    el.hudAcc.textContent = `${stats.accuracy.toFixed(stats.accuracy === 100 ? 0 : 1)}%`;
    el.progressFill.style.width = `${(stats.progressRatio * 100).toFixed(1)}%`;
  }

  function startFrameLoop() {
    cancelLoop();
    const step = () => {
      if (!engine || engine.status !== 'running') {
        rafId = null;
        return;
      }
      const now = performance.now();
      const finished = engine.tick(now);
      updateLiveHud(now);
      if (finished) {
        completeRun();
        return;
      }
      rafId = requestAnimationFrame(step);
    };
    rafId = requestAnimationFrame(step);
  }

  function completeRun() {
    cancelLoop();
    setFocusDimming(false);
    clearTabArm();
    sound.playComplete();

    const summary = engine.getSummary();
    const storedMode = activeMode === 'quotes' && activeSubOption === 'custom' ? 'custom' : activeMode;
    const storedSub = storedMode === 'custom' ? 'custom' : activeSubOption;

    const { state: nextState, isNewPersonalBest } = recordCompletedRun(
      appState,
      {
        mode: storedMode,
        subOption: storedSub,
        wpm: summary.wpm,
        rawWpm: summary.rawWpm,
        accuracy: summary.accuracy,
        consistency: summary.consistency,
        elapsedMs: summary.elapsedMs,
        chars: summary.chars,
      },
      engine.keyEvents,
      new Date()
    );

    appState = nextState;
    persistState();
    updateHeaderStreak();

    renderResults(summary, isNewPersonalBest, storedMode, storedSub);
  }

  function renderResults(summary, isNewPersonalBest, storedMode, storedSub) {
    el.arenaStage.classList.add('hidden');
    el.resultsPanel.classList.remove('hidden');

    el.resWpm.textContent = String(Math.round(summary.wpm));
    el.resAcc.textContent = `${summary.accuracy.toFixed(1)}%`;
    el.resPbBadge.classList.toggle('hidden', !isNewPersonalBest);
    el.resRaw.textContent = String(Math.round(summary.rawWpm));
    el.resConsistency.textContent = `${summary.consistency.toFixed(1)}%`;
    el.resChars.textContent = `${summary.chars.correct} / ${summary.chars.incorrect} / ${summary.chars.extra} / ${summary.chars.missed}`;
    el.resMode.textContent = `${formatModeLabel(storedMode, storedSub)} · ${formatDurationMs(summary.elapsedMs)}`;

    const streakInfo = getDisplayStreak(appState.streak, formatLocalDateKey(new Date()));
    el.resStreak.textContent = `${streakInfo.current} day${streakInfo.current === 1 ? '' : 's'}`;

    renderWpmChart(el.resultsChart, summary.timeline);

    // Show top weak keys from this run (fallback to global heatmap if clean run)
    const runHeatmap = {};
    for (const ev of engine.keyEvents) {
      if (!ev || !ev.expected) continue;
      const k = ev.expected === ' ' ? 'space' : ev.expected === '\n' ? 'enter' : ev.expected.toLowerCase();
      if (!runHeatmap[k]) runHeatmap[k] = { hits: 0, misses: 0, totalLatencyMs: 0, latencySamples: 0, confusedWith: {} };
      if (ev.typed === ev.expected) runHeatmap[k].hits += 1;
      else runHeatmap[k].misses += 1;
      if (typeof ev.latencyMs === 'number' && ev.latencyMs > 0 && ev.latencyMs <= 2000) {
        runHeatmap[k].totalLatencyMs += ev.latencyMs;
        runHeatmap[k].latencySamples += 1;
      }
    }
    const runWeak = getWeakestKeys(runHeatmap, { limit: 5, minAttempts: 2 })
      .filter((k) => k.misses > 0 || k.weaknessScore >= 20);
    const displayWeak = runWeak.length > 0
      ? runWeak
      : getWeakestKeys(appState.heatmap, { limit: 5, minAttempts: 2 });

    el.resWeakKeys.innerHTML = '';
    if (displayWeak.length === 0) {
      const cleanTag = document.createElement('span');
      cleanTag.className = 'empty-note';
      cleanTag.textContent = 'Clean run — no weak keys flagged yet.';
      el.resWeakKeys.appendChild(cleanTag);
    } else {
      for (const item of displayWeak) {
        const chip = document.createElement('span');
        chip.className = 'key-chip';
        chip.textContent = `${formatKeyDisplay(item.key)} ${item.accuracy}%`;
        el.resWeakKeys.appendChild(chip);
      }
    }
  }

  function startSessionWithPrompt(prompt) {
    cancelLoop();
    clearTabArm();
    setFocusDimming(false);
    currentPrompt = prompt;

    const engineMode = prompt.mode;
    engine = createTypingEngine({
      mode: engineMode,
      durationSec: engineMode === 'timed' ? Number(prompt.subOption) : null,
      words: prompt.words,
      text: prompt.text,
      autoIndent: appState.settings.autoIndentCode,
    });

    el.resultsPanel.classList.add('hidden');
    el.arenaStage.classList.remove('hidden');
    el.customPanel.classList.add('hidden');

    renderToolbar();
    renderContextStrip();
    renderTypingPrompt();
    updateLiveHud(performance.now());
    focusTypingInput();
  }

  function startNewSession() {
    const excludeId = currentPrompt?.id || null;
    const prompt = buildPrompt(activeMode, activeSubOption, excludeId);
    startSessionWithPrompt(prompt);
  }

  function repeatCurrentSession() {
    if (!currentPrompt) {
      startNewSession();
      return;
    }
    startSessionWithPrompt({ ...currentPrompt, words: [...currentPrompt.words] });
  }

  function focusTypingInput() {
    if (activeView !== 'arena' || el.arenaStage.classList.contains('hidden')) return;
    if (!el.customPanel.classList.contains('hidden')) return;
    el.typingInput.focus({ preventScroll: true });
    el.focusOverlay.classList.add('hidden');
  }

  function processTypedChar(char) {
    if (!engine || engine.status === 'finished') return;
    const now = performance.now();
    const wasIdle = engine.status === 'idle';
    const result = engine.handleChar(char, now);

    if (!result.accepted) return;

    if (wasIdle && engine.status === 'running') {
      setFocusDimming(true);
      startFrameLoop();
    }

    if (engine.mode === 'timed' && engine.words.length - engine.wordIndex < 25) {
      engine.appendWords(generateWordList(35));
    }

    sound.playKey({
      isCorrect: result.isCorrect,
      isSpace: result.isSpace,
      isEnter: result.isEnter,
    });

    syncTypingVisuals();
    updateLiveHud(now);

    if (result.finished) {
      completeRun();
    }
  }

  function processBackspace(wordDelete = false) {
    if (!engine || engine.status !== 'running') return;
    const now = performance.now();
    const changed = engine.handleBackspace({ wordDelete }, now);
    if (changed) {
      sound.playKey({ isCorrect: true, isBackspace: true });
      syncTypingVisuals();
      updateLiveHud(now);
    }
  }

  // Heatmap View Rendering
  function renderHeatmapView() {
    el.heatmapMetricButtons.forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.metric === heatmapMetric);
    });

    const summary = summarizeHeatmap(appState.heatmap);
    el.hmSummaryKeys.textContent = String(summary.trackedKeys);
    el.hmSummaryAcc.textContent = `${summary.overallAccuracy.toFixed(1)}%`;
    el.hmSummaryLatency.textContent = `${summary.medianLatencyMs} ms`;

    if (!selectedHeatmapKey) {
      const topWeak = getWeakestKeys(appState.heatmap, { limit: 1, minAttempts: 1 });
      if (topWeak.length > 0) selectedHeatmapKey = topWeak[0].key;
    }

    renderKeyboardHeatmap(el.keyboardHeatmap, appState.heatmap, {
      metric: heatmapMetric,
      theme: appState.settings.theme,
      selectedKey: selectedHeatmapKey,
      onSelectKey: (key) => {
        selectedHeatmapKey = key;
        renderHeatmapView();
      },
    });

    renderKeyInspector(summary.medianLatencyMs);
    renderWeakKeysRank();
  }

  function renderKeyInspector(medianLatencyMs) {
    el.keyInspectorBody.innerHTML = '';
    if (!selectedHeatmapKey) {
      el.keyInspectorBody.innerHTML = `<p class="empty-note">Click or focus any key on the keyboard above to inspect its accuracy, latency, and substitutions.</p>`;
      return;
    }

    const stat = appState.heatmap[selectedHeatmapKey];
    const scored = scoreKey(stat, medianLatencyMs);

    if (scored.attempts === 0) {
      el.keyInspectorBody.innerHTML = `<p class="empty-note">Key <strong>${formatKeyDisplay(selectedHeatmapKey)}</strong> has no recorded keystrokes yet.</p>`;
      return;
    }

    const confusedStr = scored.topMistypedAs
      ? `${formatKeyDisplay(scored.topMistypedAs.key)} (${scored.topMistypedAs.count}x)`
      : 'None';

    el.keyInspectorBody.innerHTML = `
      <div class="inspector-grid">
        <div class="inspector-stat">
          <span class="summary-label">Key</span>
          <span class="summary-val accent">${formatKeyDisplay(selectedHeatmapKey)}</span>
        </div>
        <div class="inspector-stat">
          <span class="summary-label">Accuracy</span>
          <span class="summary-val">${scored.accuracy}%</span>
        </div>
        <div class="inspector-stat">
          <span class="summary-label">Avg Latency</span>
          <span class="summary-val">${scored.avgLatencyMs !== null ? `${scored.avgLatencyMs} ms` : '-'}</span>
        </div>
        <div class="inspector-stat">
          <span class="summary-label">Hits / Misses</span>
          <span class="summary-val">${scored.hits} / ${scored.misses}</span>
        </div>
        <div class="inspector-stat">
          <span class="summary-label">Weakness Score</span>
          <span class="summary-val">${scored.weaknessScore} / 100</span>
        </div>
        <div class="inspector-stat">
          <span class="summary-label">Mistyped As</span>
          <span class="summary-val">${confusedStr}</span>
        </div>
      </div>
    `;
  }

  function renderWeakKeysRank() {
    el.weakKeysList.innerHTML = '';
    const weakest = getWeakestKeys(appState.heatmap, { limit: 6, minAttempts: 2 });
    if (weakest.length === 0) {
      el.weakKeysList.innerHTML = `<p class="empty-note">Complete a typing test to identify your weakest keys.</p>`;
      return;
    }

    for (const item of weakest) {
      const row = document.createElement('div');
      row.className = 'weak-row';

      const chip = document.createElement('span');
      chip.className = 'key-chip';
      chip.textContent = formatKeyDisplay(item.key);

      const track = document.createElement('div');
      track.className = 'weak-bar-track';
      const fill = document.createElement('div');
      fill.className = 'weak-bar-fill';
      fill.style.width = `${Math.max(8, item.weaknessScore)}%`;
      track.appendChild(fill);

      const meta = document.createElement('span');
      meta.className = 'weak-meta';
      const latPart = item.avgLatencyMs !== null ? ` · ${item.avgLatencyMs}ms` : '';
      meta.textContent = `${item.accuracy}% acc${latPart}`;

      row.append(chip, track, meta);
      el.weakKeysList.appendChild(row);
    }
  }

  // History View Rendering
  function renderHistoryView() {
    const todayKey = formatLocalDateKey(new Date());
    const streakInfo = getDisplayStreak(appState.streak, todayKey);
    el.histStreakCurrent.textContent = `${streakInfo.current} day${streakInfo.current === 1 ? '' : 's'}`;
    el.histStreakLongest.textContent = `${streakInfo.longest} day${streakInfo.longest === 1 ? '' : 's'}`;
    el.histTotalRuns.textContent = String(appState.history.length);

    // Last 14 days activity dots
    el.histActivityDots.innerHTML = '';
    const activeSet = new Set(appState.streak.activeDays || []);
    const now = new Date();
    for (let offset = 13; offset >= 0; offset--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset);
      const key = formatLocalDateKey(d);
      const dot = document.createElement('span');
      dot.className = activeSet.has(key) ? 'activity-dot is-active' : 'activity-dot';
      dot.title = `${key}${activeSet.has(key) ? ' (practiced)' : ''}`;
      el.histActivityDots.appendChild(dot);
    }

    // Personal bests
    el.pbGrid.innerHTML = '';
    const pbEntries = Object.entries(appState.personalBests || {}).sort((a, b) => b[1].wpm - a[1].wpm);
    if (pbEntries.length === 0) {
      el.pbGrid.innerHTML = `<p class="empty-note">No personal bests recorded yet. Finish a test in Arena to set your first record.</p>`;
    } else {
      for (const [modeKey, pb] of pbEntries) {
        const [m, s = ''] = modeKey.split(':');
        const card = document.createElement('div');
        card.className = 'pb-card';
        card.innerHTML = `
          <span class="pb-mode"></span>
          <span class="pb-wpm"></span>
          <span class="pb-sub"></span>
        `;
        card.querySelector('.pb-mode').textContent = formatModeLabel(m, s);
        card.querySelector('.pb-wpm').textContent = `${Math.round(pb.wpm)} WPM`;
        card.querySelector('.pb-sub').textContent = `${pb.accuracy.toFixed(1)}% acc · ${Math.round(pb.rawWpm)} raw`;
        el.pbGrid.appendChild(card);
      }
    }

    // Filter tabs
    el.historyFilterButtons.forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.filter === historyFilter);
    });

    // History table
    el.historyTableBody.innerHTML = '';
    const filtered = appState.history.filter((run) => {
      if (historyFilter === 'all') return true;
      if (historyFilter === 'quotes') return run.mode === 'quotes' || run.mode === 'custom';
      return run.mode === historyFilter;
    });

    if (filtered.length === 0) {
      const tr = document.createElement('tr');
      const td = document.createElement('td');
      td.colSpan = 6;
      td.className = 'empty-note';
      td.textContent = 'No completed runs match this filter yet.';
      tr.appendChild(td);
      el.historyTableBody.appendChild(tr);
      return;
    }

    for (const run of filtered.slice(0, 60)) {
      const tr = document.createElement('tr');
      const dateStr = new Date(run.timestamp).toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
      tr.innerHTML = `
        <td></td>
        <td class="mono"></td>
        <td class="mono"></td>
        <td class="mono"></td>
        <td class="mono"></td>
        <td></td>
      `;
      const cells = tr.querySelectorAll('td');
      cells[0].textContent = formatModeLabel(run.mode, run.subOption);
      cells[1].textContent = String(Math.round(run.wpm));
      cells[2].textContent = String(Math.round(run.rawWpm));
      cells[3].textContent = `${run.accuracy.toFixed(1)}%`;
      cells[4].textContent = `${run.consistency.toFixed(1)}%`;
      cells[5].textContent = dateStr;
      el.historyTableBody.appendChild(tr);
    }
  }

  function switchView(nextView) {
    if (!el.views[nextView]) return;
    activeView = nextView;
    if (engine && engine.status === 'running') {
      cancelLoop();
      setFocusDimming(false);
    }

    Object.entries(el.views).forEach(([key, section]) => {
      section.classList.toggle('hidden', key !== nextView);
    });
    el.navTabs.forEach((tab) => {
      tab.classList.toggle('is-active', tab.dataset.view === nextView);
    });

    if (nextView === 'arena') {
      requestAnimationFrame(() => {
        positionCaret();
        focusTypingInput();
      });
    } else if (nextView === 'heatmap') {
      renderHeatmapView();
    } else if (nextView === 'history') {
      renderHistoryView();
    }
  }

  // Event Listeners
  el.brandLink?.addEventListener('click', (e) => {
    e.preventDefault();
    switchView('arena');
  });

  el.navTabs.forEach((tab) => {
    tab.addEventListener('click', () => switchView(tab.dataset.view));
  });

  el.btnTheme.addEventListener('click', () => {
    applyTheme(appState.settings.theme === 'dark' ? 'light' : 'dark');
    persistState();
    if (activeView === 'heatmap') renderHeatmapView();
    if (activeView === 'arena') focusTypingInput();
  });

  el.btnSound.addEventListener('click', () => {
    const idx = SOUND_PROFILES.indexOf(sound.getProfile());
    const next = SOUND_PROFILES[(idx + 1) % SOUND_PROFILES.length];
    sound.setProfile(next);
    appState.settings.sound = next;
    applySoundLabel();
    persistState();
    if (next !== 'off') {
      sound.playKey({ isCorrect: true });
    }
    if (activeView === 'arena') focusTypingInput();
  });

  el.modeButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextMode = btn.dataset.mode;
      if (!MODE_SUBOPTIONS[nextMode]) return;
      activeMode = nextMode;
      activeSubOption = MODE_SUBOPTIONS[nextMode][0].id;
      appState.settings.lastMode = activeMode;
      appState.settings.lastSubOption = activeSubOption;
      persistState();
      startNewSession();
    });
  });

  el.btnAutoIndent.addEventListener('click', () => {
    appState.settings.autoIndentCode = !appState.settings.autoIndentCode;
    persistState();
    startNewSession();
  });

  el.customTextarea.addEventListener('input', updateCustomWordCount);
  el.btnCustomStart.addEventListener('click', () => {
    const normalized = normalizeCustomText(el.customTextarea.value);
    if (!normalized) {
      showToast('Please paste or type some practice text first.', true);
      return;
    }
    appState.settings.customText = normalized;
    persistState();
    startNewSession();
  });
  el.btnCustomCancel.addEventListener('click', closeCustomComposer);

  let lastDocFallback = null;
  let lastShortcutRestartAt = 0;

  el.typingStage.addEventListener('click', () => focusTypingInput());
  el.typingInput.addEventListener('focus', () => {
    el.focusOverlay.classList.add('hidden');
  });
  el.typingInput.addEventListener('blur', () => {
    setFocusDimming(false);
    if (activeView === 'arena' && engine && engine.status !== 'finished' && el.customPanel.classList.contains('hidden')) {
      el.focusOverlay.classList.remove('hidden');
    }
  });

  el.typingInput.addEventListener('paste', (e) => {
    e.preventDefault();
  });

  el.typingInput.addEventListener('compositionstart', () => {
    isComposing = true;
  });
  el.typingInput.addEventListener('compositionend', () => {
    isComposing = false;
    const val = el.typingInput.value;
    el.typingInput.value = '';
    if (val) {
      for (const ch of val.replace(/\r\n?/g, '\n')) {
        if (ch === '\n' && (!engine || !engine.isCodeMode)) continue;
        processTypedChar(ch);
      }
    }
  });

  el.typingInput.addEventListener('keydown', (e) => {
    if (activeView !== 'arena' || el.arenaStage.classList.contains('hidden')) return;

    if (e.key === 'Tab') {
      e.preventDefault();
      armTabRestart();
      return;
    }

    if (e.key === 'Escape') {
      e.preventDefault();
      el.typingInput.value = '';
      lastShortcutRestartAt = performance.now();
      startNewSession();
      return;
    }

    if (tabArmed && e.key === 'Enter') {
      e.preventDefault();
      el.typingInput.value = '';
      lastShortcutRestartAt = performance.now();
      startNewSession();
      return;
    }
    clearTabArm();

    if (e.key === 'Backspace') {
      e.preventDefault();
      el.typingInput.value = '';
      processBackspace(e.ctrlKey || e.metaKey || e.altKey);
      return;
    }

    if (e.key === 'Enter' && (!engine || !engine.isCodeMode)) {
      e.preventDefault();
    }
  });

  el.typingInput.addEventListener('input', () => {
    if (isComposing) return;
    const val = el.typingInput.value;
    if (!val) return;
    el.typingInput.value = '';
    const normalized = val.replace(/\r\n?/g, '\n');
    for (const ch of normalized) {
      if (ch === '\n') {
        if (!engine || !engine.isCodeMode) continue;
        if (performance.now() - lastShortcutRestartAt < 80) continue;
      }
      if (lastDocFallback && ch === lastDocFallback.ch && performance.now() - lastDocFallback.at < 60) {
        lastDocFallback = null;
        continue;
      }
      lastDocFallback = null;
      processTypedChar(ch);
    }
  });

  // Global Arena shortcuts (focus stage on printable keypress, Esc, Tab+Enter, Enter on results)
  document.addEventListener('keydown', (e) => {
    if (activeView !== 'arena') return;
    const targetTag = e.target && e.target.tagName ? e.target.tagName.toLowerCase() : '';
    const inCustom = !el.customPanel.classList.contains('hidden') || (targetTag === 'textarea' && e.target !== el.typingInput);
    if (inCustom) {
      if (e.key === 'Escape') {
        closeCustomComposer();
      }
      return;
    }

    if (document.activeElement === el.typingInput) return;

    if (!el.resultsPanel.classList.contains('hidden')) {
      if (e.key === 'Enter' && targetTag !== 'button') {
        e.preventDefault();
        lastShortcutRestartAt = performance.now();
        startNewSession();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        lastShortcutRestartAt = performance.now();
        startNewSession();
      }
      return;
    }

    if (e.key === 'Escape') {
      e.preventDefault();
      lastShortcutRestartAt = performance.now();
      startNewSession();
      return;
    }

    if (e.key === 'Tab') {
      e.preventDefault();
      armTabRestart();
      focusTypingInput();
      return;
    }

    if (tabArmed && e.key === 'Enter') {
      e.preventDefault();
      lastShortcutRestartAt = performance.now();
      startNewSession();
      return;
    }

    if (e.key && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey && targetTag !== 'button') {
      e.preventDefault();
      lastDocFallback = { ch: e.key, at: performance.now() };
      focusTypingInput();
      processTypedChar(e.key);
    }
  });

  // Mouse movement gently restores dimmed UI during typing
  let mouseRestoreTimer = null;
  document.addEventListener('mousemove', () => {
    if (!el.body.classList.contains('is-typing')) return;
    setFocusDimming(false);
    if (mouseRestoreTimer) clearTimeout(mouseRestoreTimer);
    mouseRestoreTimer = setTimeout(() => {
      if (engine && engine.status === 'running' && activeView === 'arena') {
        setFocusDimming(true);
      }
    }, 1800);
  }, { passive: true });

  window.addEventListener('resize', () => {
    requestAnimationFrame(positionCaret);
  });

  el.btnRestart.addEventListener('click', () => startNewSession());
  el.btnNextTest.addEventListener('click', () => startNewSession());
  el.btnRepeatTest.addEventListener('click', () => repeatCurrentSession());
  el.btnDrillWeak.addEventListener('click', () => {
    activeMode = 'weak-keys';
    activeSubOption = '25';
    appState.settings.lastMode = activeMode;
    appState.settings.lastSubOption = activeSubOption;
    persistState();
    startNewSession();
  });

  // Heatmap controls
  el.heatmapMetricButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      heatmapMetric = btn.dataset.metric;
      renderHeatmapView();
    });
  });

  el.btnHeatmapDrill.addEventListener('click', () => {
    activeMode = 'weak-keys';
    activeSubOption = '25';
    appState.settings.lastMode = activeMode;
    appState.settings.lastSubOption = activeSubOption;
    persistState();
    switchView('arena');
    startNewSession();
  });

  // History controls
  el.historyFilterButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      historyFilter = btn.dataset.filter;
      renderHistoryView();
    });
  });

  el.btnExportJson.addEventListener('click', () => {
    const json = exportStateToJson(appState);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `typing-speed-arena-backup-${formatLocalDateKey(new Date())}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('Backup exported as JSON.');
  });

  el.btnImportJson.addEventListener('click', () => {
    el.importFileInput.value = '';
    el.importFileInput.click();
  });

  el.importFileInput.addEventListener('change', async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    try {
      const text = await file.text();
      const strategy = el.importModeSelect.value === 'replace' ? 'replace' : 'merge';
      appState = importStateFromJson(text, appState, strategy);
      persistState();
      applyTheme(appState.settings.theme);
      sound.setProfile(appState.settings.sound);
      applySoundLabel();
      updateHeaderStreak();
      renderHistoryView();
      showToast(`Stats imported (${strategy}).`);
    } catch (err) {
      showToast(err.message || 'Could not import JSON file.', true);
    }
  });

  el.btnResetHeatmap.addEventListener('click', () => {
    if (!resetHeatmapArmed) {
      resetHeatmapArmed = true;
      el.btnResetHeatmap.textContent = 'Confirm Heatmap Reset';
      setTimeout(() => {
        resetHeatmapArmed = false;
        el.btnResetHeatmap.textContent = 'Reset Heatmap';
      }, 3000);
      return;
    }
    resetHeatmapArmed = false;
    el.btnResetHeatmap.textContent = 'Reset Heatmap';
    appState.heatmap = {};
    selectedHeatmapKey = null;
    persistState();
    showToast('Per-key heatmap cleared.');
  });

  el.btnResetAll.addEventListener('click', () => {
    if (!resetAllArmed) {
      resetAllArmed = true;
      el.btnResetAll.textContent = 'Confirm Clear All';
      setTimeout(() => {
        resetAllArmed = false;
        el.btnResetAll.textContent = 'Clear All Data';
      }, 3000);
      return;
    }
    resetAllArmed = false;
    el.btnResetAll.textContent = 'Clear All Data';
    const currentTheme = appState.settings.theme;
    const currentSound = appState.settings.sound;
    appState = createDefaultState(currentTheme);
    appState.settings.sound = currentSound;
    selectedHeatmapKey = null;
    persistState();
    updateHeaderStreak();
    renderHistoryView();
    showToast('All local stats cleared.');
  });

  // Boot
  applyTheme(appState.settings.theme);
  applySoundLabel();
  updateHeaderStreak();
  startNewSession();
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initApp);
  } else {
    initApp();
  }
}
