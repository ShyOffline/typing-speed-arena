import {
  decorateWordsWithModifiers,
  generateWeakKeyDrill,
  generateWordList,
} from './content/words.js';
import { CODE_LANGUAGES, getNextSnippet, tokenizeCode } from './content/snippets.js';
import { getQuote, normalizeCustomText } from './content/quotes.js';
import {
  computeFingerStats,
  getWeakestBigrams,
  getWeakestKeys,
  mergeKeyEvents,
  scoreKey,
  summarizeHeatmap,
} from './engine/heatmap.js';
import { calculatePaceCharOffset } from './engine/metrics.js';
import {
  createDefaultState,
  exportStateToJson,
  formatLocalDateKey,
  getDisplayStreak,
  getModeKey,
  importStateFromJson,
  loadState,
  recordCompletedRun,
  saveState,
} from './engine/storage.js';
import { createTypingEngine } from './engine/typing-engine.js';
import { createSoundEngine, SOUND_PROFILES } from './audio/sound.js';
import { renderHistoryTrendChart, renderWpmChart } from './ui/chart.js';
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

const THEME_ICONS = {
  dark: '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="8" cy="8" r="3"/><path d="M8 1.5v1.5M8 13v1.5M1.5 8H3M13 8h1.5M3.4 3.4l1.1 1.1M11.5 11.5l1.1 1.1M12.6 3.4l-1.1 1.1M4.5 11.5l-1.1 1.1"/></svg>',
  light: '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M13.2 9.8A5.5 5.5 0 0 1 6.2 2.8a5.5 5.5 0 1 0 7 7Z"/></svg>',
};

const SOUND_ICONS = {
  off: '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6.2H5.5L9 3.3v9.4L5.5 9.8H3V6.2Z"/><path d="M11.5 6l3 4M14.5 6l-3 4"/></svg>',
  subtle: '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6.2H5.5L9 3.3v9.4L5.5 9.8H3V6.2Z"/><path d="M11.5 5.8a3.2 3.2 0 0 1 0 4.4"/></svg>',
  tactile: '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 6.2H5L8.5 3.3v9.4L5 9.8H2.5V6.2Z"/><path d="M11 5.6a3.4 3.4 0 0 1 0 4.8M13 3.8a6 6 0 0 1 0 8.4"/></svg>',
  typewriter: '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="6" width="11" height="7" rx="1.5"/><path d="M5 6V3.5h6V6M5.5 9.5h5M6.5 11.3h3"/></svg>',
};

const SOUND_LABELS = {
  off: 'Off',
  subtle: 'Subtle',
  tactile: 'Tactile',
  typewriter: 'Typewriter',
};

const DEFAULT_CUSTOM_TEXT =
  'Focus on clean rhythm and accuracy first. Speed follows naturally when every finger returns smoothly to home row.';

function formatDurationMs(ms) {
  const sec = Math.max(0.1, ms / 1000);
  return sec < 10 ? `${sec.toFixed(1)}s` : `${Math.round(sec)}s`;
}

function formatModeLabel(mode, subOption, modifiers = null) {
  let label = mode;
  if (mode === 'timed') label = `Timed ${subOption}s`;
  else if (mode === 'words') label = `Words ${subOption}`;
  else if (mode === 'code') {
    const lang = CODE_LANGUAGES.find((l) => l.id === subOption);
    label = `Code · ${lang ? lang.label : subOption}`;
  } else if (mode === 'quotes') {
    label = subOption === 'custom' ? 'Custom Text' : `Quotes · ${subOption}`;
  } else if (mode === 'custom') {
    label = 'Custom Text';
  } else if (mode === 'weak-keys') {
    label = `Weak Keys · ${subOption}w`;
  }

  if ((mode === 'timed' || mode === 'words') && modifiers) {
    const tags = [];
    if (modifiers.punctuation) tags.push('P');
    if (modifiers.numbers) tags.push('N');
    if (tags.length > 0) label += ` [${tags.join('+')}]`;
  }
  return label;
}

function formatPbKeyLabel(modeKey) {
  const parts = modeKey.split(':');
  const m = parts[0];
  const s = parts[1] || '';
  const modStr = parts[2] || '';
  const modifiers = modStr
    ? { punctuation: modStr.includes('p'), numbers: modStr.includes('n') }
    : null;
  return formatModeLabel(m, s, modifiers);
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

  let currentPrompt = null; // { mode, subOption, words, text, title, author, id, targetKeys, modifiers }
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
  let activePaceWpm = 0;
  let paceCharMetrics = [];
  let lastSummaryText = '';

  const el = {
    body: document.body,
    html: document.documentElement,
    brandLink: document.getElementById('brand-link'),
    navTabs: document.querySelectorAll('.nav-tab'),
    views: {
      arena: document.getElementById('view-arena'),
      heatmap: document.getElementById('view-heatmap'),
      history: document.getElementById('view-history'),
    },
    headerStreak: document.getElementById('header-streak'),
    headerStreakText: document.getElementById('header-streak-text'),
    btnSound: document.getElementById('btn-sound'),
    btnSoundIcon: document.getElementById('btn-sound-icon'),
    btnSoundLabel: document.getElementById('btn-sound-label'),
    btnTheme: document.getElementById('btn-theme'),
    btnThemeIcon: document.getElementById('btn-theme-icon'),
    btnThemeLabel: document.getElementById('btn-theme-label'),

    btnSettings: document.getElementById('btn-settings'),
    settingsPopover: document.getElementById('settings-popover'),
    prefPaceButtons: document.querySelectorAll('#pref-pace-group .seg-btn'),
    prefCaretButtons: document.querySelectorAll('#pref-caret-group .seg-btn'),
    prefScaleButtons: document.querySelectorAll('#pref-scale-group .seg-btn'),
    prefLiveWpmButtons: document.querySelectorAll('#pref-live-wpm-group .seg-btn'),

    modeButtons: document.querySelectorAll('#mode-bar .seg-btn'),
    subBar: document.getElementById('sub-bar'),
    modDivider: document.getElementById('mod-divider'),
    modGroup: document.getElementById('mod-group'),
    btnModPunct: document.getElementById('btn-mod-punct'),
    btnModNumbers: document.getElementById('btn-mod-numbers'),
    btnAutoIndent: document.getElementById('btn-auto-indent'),
    contextStrip: document.getElementById('context-strip'),
    contextInfo: document.getElementById('context-info'),
    contextActions: document.getElementById('context-actions'),

    customPanel: document.getElementById('custom-panel'),
    customTextarea: document.getElementById('custom-textarea'),
    customWordCount: document.getElementById('custom-word-count'),
    btnCustomStart: document.getElementById('btn-custom-start'),
    btnCustomClear: document.getElementById('btn-custom-clear'),
    btnCustomCancel: document.getElementById('btn-custom-cancel'),

    arenaStage: document.getElementById('arena-stage'),
    hudPrimary: document.getElementById('hud-primary'),
    capsWarning: document.getElementById('caps-warning'),
    hudWpmWrap: document.getElementById('hud-wpm-wrap'),
    hudRawWrap: document.getElementById('hud-raw-wrap'),
    hudWpm: document.getElementById('hud-wpm'),
    hudRaw: document.getElementById('hud-raw'),
    hudAcc: document.getElementById('hud-acc'),
    hudPbWrap: document.getElementById('hud-pb-wrap'),
    hudPb: document.getElementById('hud-pb'),
    progressFill: document.getElementById('progress-fill'),
    typingStage: document.getElementById('typing-stage'),
    typingInput: document.getElementById('typing-input'),
    typingSurface: document.getElementById('typing-surface'),
    typingTrack: document.getElementById('typing-track'),
    paceCaret: document.getElementById('pace-caret'),
    typingCaret: document.getElementById('typing-caret'),
    typingWords: document.getElementById('typing-words'),
    focusOverlay: document.getElementById('focus-overlay'),
    btnRestart: document.getElementById('btn-restart'),
    tabArmedPill: document.getElementById('tab-armed-pill'),

    resultsPanel: document.getElementById('results-panel'),
    resWpm: document.getElementById('res-wpm'),
    resAcc: document.getElementById('res-acc'),
    resPbBadge: document.getElementById('res-pb-badge'),
    resDelta: document.getElementById('res-delta'),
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
    btnCopyResult: document.getElementById('btn-copy-result'),

    heatmapMetricButtons: document.querySelectorAll('#heatmap-metric-bar .seg-btn'),
    btnHeatmapDrill: document.getElementById('btn-heatmap-drill'),
    hmSummaryKeys: document.getElementById('hm-summary-keys'),
    hmSummaryAcc: document.getElementById('hm-summary-acc'),
    hmSummaryLatency: document.getElementById('hm-summary-latency'),
    keyboardHeatmap: document.getElementById('keyboard-heatmap'),
    keyInspectorBody: document.getElementById('key-inspector-body'),
    weakKeysList: document.getElementById('weak-keys-list'),
    handBalanceSummary: document.getElementById('hand-balance-summary'),
    fingerStatsList: document.getElementById('finger-stats-list'),
    bigramStatsList: document.getElementById('bigram-stats-list'),

    histStreakCurrent: document.getElementById('hist-streak-current'),
    histStreakLongest: document.getElementById('hist-streak-longest'),
    histTotalRuns: document.getElementById('hist-total-runs'),
    histActivityDots: document.getElementById('hist-activity-dots'),
    historyTrendChart: document.getElementById('history-trend-chart'),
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
      toast.classList.add('is-leaving');
      setTimeout(() => toast.remove(), 220);
    }, 2900);
  }

  function persistState() {
    saveState(appState);
  }

  function getActiveModifiers() {
    if (activeMode !== 'timed' && activeMode !== 'words') {
      return { punctuation: false, numbers: false };
    }
    return {
      punctuation: Boolean(appState.settings.punctuation),
      numbers: Boolean(appState.settings.numbers),
    };
  }

  function resolveStoredModeInfo() {
    const storedMode = activeMode === 'quotes' && activeSubOption === 'custom' ? 'custom' : activeMode;
    const storedSub = storedMode === 'custom' ? 'custom' : activeSubOption;
    const modifiers = getActiveModifiers();
    return {
      storedMode,
      storedSub,
      modifiers,
      modeKey: getModeKey(storedMode, storedSub, modifiers),
    };
  }

  function applyTheme(theme) {
    const safeTheme = theme === 'light' ? 'light' : 'dark';
    el.html.setAttribute('data-theme', safeTheme);
    el.btnThemeLabel.textContent = safeTheme === 'dark' ? 'Light' : 'Dark';
    if (el.btnThemeIcon) {
      el.btnThemeIcon.innerHTML = THEME_ICONS[safeTheme];
    }
    appState.settings.theme = safeTheme;
  }

  function applySoundLabel() {
    const p = sound.getProfile();
    const label = SOUND_LABELS[p] || 'Off';
    el.btnSoundLabel.textContent = `Sound: ${label}`;
    if (el.btnSoundIcon) {
      el.btnSoundIcon.innerHTML = SOUND_ICONS[p] || SOUND_ICONS.off;
    }
  }

  function applyPreferences() {
    const { paceMode, caretStyle, fontScale, showLiveWpm } = appState.settings;
    el.html.setAttribute('data-font-scale', fontScale || 'md');

    el.typingCaret.classList.remove('style-line', 'style-block', 'style-underline');
    el.typingCaret.classList.add(`style-${caretStyle || 'line'}`);

    el.hudWpmWrap.classList.toggle('hidden', showLiveWpm === false);
    el.hudRawWrap.classList.toggle('hidden', showLiveWpm === false);

    el.prefPaceButtons.forEach((b) => b.classList.toggle('is-active', b.dataset.pace === String(paceMode)));
    el.prefCaretButtons.forEach((b) => b.classList.toggle('is-active', b.dataset.caret === caretStyle));
    el.prefScaleButtons.forEach((b) => b.classList.toggle('is-active', b.dataset.scale === fontScale));
    el.prefLiveWpmButtons.forEach((b) => b.classList.toggle('is-active', b.dataset.livewpm === String(showLiveWpm !== false)));

    resolvePaceWpm();
    updatePaceCaret(engine && engine.status === 'running' ? engine.getLiveStats(performance.now()).elapsedMs : 0);
  }

  function resolvePaceWpm() {
    const paceMode = appState.settings.paceMode || 'off';
    if (paceMode === 'off') {
      activePaceWpm = 0;
    } else if (paceMode === 'pb') {
      const { modeKey } = resolveStoredModeInfo();
      const pb = appState.personalBests?.[modeKey];
      activePaceWpm = pb && Number.isFinite(pb.wpm) && pb.wpm > 0 ? pb.wpm : 0;
    } else {
      activePaceWpm = Math.max(0, Number(paceMode) || 0);
    }
    el.paceCaret.classList.toggle('hidden', activePaceWpm <= 0 || !engine || engine.status === 'finished');
  }

  function toggleSettingsPopover(forceState = null) {
    const willOpen = forceState !== null ? Boolean(forceState) : el.settingsPopover.classList.contains('hidden');
    el.settingsPopover.classList.toggle('hidden', !willOpen);
    el.btnSettings.setAttribute('aria-expanded', String(willOpen));
  }

  function updateHeaderStreak() {
    const info = getDisplayStreak(appState.streak, formatLocalDateKey(new Date()));
    el.headerStreakText.textContent = `${info.current}d streak`;
    el.headerStreak.classList.toggle('is-active', info.current > 0);
  }

  function updateHudPb() {
    const { modeKey } = resolveStoredModeInfo();
    const pb = appState.personalBests?.[modeKey];
    if (pb && Number.isFinite(pb.wpm)) {
      el.hudPb.textContent = String(Math.round(pb.wpm));
      el.hudPbWrap.classList.remove('hidden');
    } else {
      el.hudPbWrap.classList.add('hidden');
    }
    resolvePaceWpm();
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

  function updateCapsWarning(e) {
    if (!e || typeof e.getModifierState !== 'function') return;
    const isOn = Boolean(e.getModifierState('CapsLock'));
    el.capsWarning.classList.toggle('hidden', !isOn);
  }

  function buildPrompt(mode, subOption, excludeId = null) {
    const modifiers = getActiveModifiers();
    if (mode === 'timed') {
      const duration = Number(subOption) || 30;
      const initialCount = Math.max(70, Math.round(duration * 2.5));
      const words = decorateWordsWithModifiers(generateWordList(initialCount), modifiers);
      return { mode, subOption, words, text: words.join(' '), modifiers, id: null };
    }
    if (mode === 'words') {
      const count = Number(subOption) || 25;
      const words = decorateWordsWithModifiers(generateWordList(count), modifiers);
      return { mode, subOption, words, text: words.join(' '), modifiers, id: null };
    }
    if (mode === 'code') {
      const snippet = getNextSnippet(subOption, excludeId);
      return {
        mode,
        subOption,
        words: [],
        text: snippet.code,
        title: snippet.title,
        modifiers: { punctuation: false, numbers: false },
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
          modifiers: { punctuation: false, numbers: false },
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
        modifiers: { punctuation: false, numbers: false },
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
        modifiers: { punctuation: false, numbers: false },
        id: null,
      };
    }
    const fallbackWords = generateWordList(30);
    return {
      mode: 'timed',
      subOption: '30',
      words: fallbackWords,
      text: fallbackWords.join(' '),
      modifiers: { punctuation: false, numbers: false },
      id: null,
    };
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
        if (activeMode === 'quotes' && activeSubOption === 'custom' && !normalizeCustomText(appState.settings.customText)) {
          openCustomComposer();
        }
      });
      el.subBar.appendChild(btn);
    }

    const showModifiers = activeMode === 'timed' || activeMode === 'words';
    el.modDivider.classList.toggle('hidden', !showModifiers);
    el.modGroup.classList.toggle('hidden', !showModifiers);
    el.btnModPunct.setAttribute('aria-pressed', String(Boolean(appState.settings.punctuation)));
    el.btnModNumbers.setAttribute('aria-pressed', String(Boolean(appState.settings.numbers)));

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
    const wordsCount = normalized ? normalized.split(/\s+/).filter(Boolean).length : 0;
    const charsCount = normalized.length;
    el.customWordCount.textContent = `${wordsCount} word${wordsCount === 1 ? '' : 's'} · ${charsCount} char${charsCount === 1 ? '' : 's'}`;
  }

  function startCustomPractice() {
    const normalized = normalizeCustomText(el.customTextarea.value);
    if (!normalized) {
      showToast('Please paste or type some practice text first.', true);
      return;
    }
    appState.settings.customText = normalized;
    persistState();
    startNewSession();
  }

  let wordNodes = [];
  let codeCharNodes = [];
  let codeLineNodes = [];

  function rebuildPaceMetrics() {
    paceCharMetrics = [];
    if (!engine || activeView !== 'arena' || el.arenaStage.classList.contains('hidden')) return;

    const trackRect = el.typingTrack.getBoundingClientRect();
    if (trackRect.width <= 0) return;

    if (engine.isCodeMode) {
      for (let i = 0; i < codeCharNodes.length; i++) {
        const node = codeCharNodes[i];
        const c = engine.codeChars[i];
        if (!node || !c) continue;
        // Skip leading indentation spaces if auto-indent skips them
        if (appState.settings.autoIndentCode && c.expected === ' ' && i > 0) {
          let isLeading = true;
          for (let j = i - 1; j >= 0 && engine.codeChars[j].expected !== '\n'; j--) {
            if (engine.codeChars[j].expected !== ' ') {
              isLeading = false;
              break;
            }
          }
          if (isLeading && (i === 0 || engine.codeChars[i - 1].expected === '\n' || paceCharMetrics.length > 0)) {
            if (engine.codeChars[i - 1]?.expected === '\n' || (i > 0 && engine.codeChars[i - 1]?.expected === ' ')) {
              continue;
            }
          }
        }
        const rect = node.getBoundingClientRect();
        paceCharMetrics.push({
          x: rect.left - trackRect.left,
          y: rect.top - trackRect.top,
          w: rect.width,
          h: rect.height,
        });
      }
      return;
    }

    for (let i = 0; i < wordNodes.length; i++) {
      const wn = wordNodes[i];
      if (!wn || wn.charEls.length === 0) continue;
      let lastRect = null;
      for (let c = 0; c < wn.charEls.length; c++) {
        const rect = wn.charEls[c].getBoundingClientRect();
        paceCharMetrics.push({
          x: rect.left - trackRect.left,
          y: rect.top - trackRect.top,
          w: rect.width,
          h: rect.height,
        });
        lastRect = rect;
      }
      if (lastRect && i < wordNodes.length - 1) {
        paceCharMetrics.push({
          x: lastRect.right - trackRect.left,
          y: lastRect.top - trackRect.top,
          w: Math.max(6, lastRect.width * 0.6),
          h: lastRect.height,
        });
      }
    }
  }

  function updatePaceCaret(elapsedMs) {
    if (activePaceWpm <= 0 || paceCharMetrics.length === 0 || !engine || engine.status === 'finished') {
      el.paceCaret.classList.add('hidden');
      return;
    }
    el.paceCaret.classList.remove('hidden');

    const charOffset = calculatePaceCharOffset(elapsedMs, activePaceWpm);
    const total = paceCharMetrics.length;
    let x = 0;
    let y = 0;
    let h = 24;

    if (charOffset >= total) {
      const last = paceCharMetrics[total - 1];
      x = last.x + last.w;
      y = last.y;
      h = last.h;
    } else {
      const idx = Math.max(0, Math.floor(charOffset));
      const frac = charOffset - idx;
      const m = paceCharMetrics[idx];
      x = m.x + m.w * frac;
      y = m.y;
      h = m.h;
    }

    if (h > 0) {
      el.paceCaret.style.height = `${Math.round(h * 0.88)}px`;
      const yCentered = y + Math.round(h * 0.06);
      el.paceCaret.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(yCentered)}px, 0)`;
    }
  }

  function renderTypingPrompt() {
    el.typingWords.innerHTML = '';
    el.typingSurface.scrollTop = 0;
    wordNodes = [];
    codeCharNodes = [];
    codeLineNodes = [];

    if (engine.isCodeMode) {
      el.typingSurface.classList.add('is-code-surface');
      const tokens = tokenizeCode(currentPrompt.text, currentPrompt.subOption);
      let lineEl = document.createElement('div');
      lineEl.className = 'code-line';

      for (let i = 0; i < engine.codeChars.length; i++) {
        const c = engine.codeChars[i];
        const span = document.createElement('span');
        span.className = 'char';
        if (tokens[i] && tokens[i] !== 'plain') {
          span.dataset.tok = tokens[i];
        }
        if (c.expected === '\n') {
          span.classList.add('char-newline');
          span.textContent = '\u21B5';
          lineEl.appendChild(span);
          el.typingWords.appendChild(lineEl);
          codeLineNodes.push(lineEl);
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
        codeLineNodes.push(lineEl);
      }
    } else {
      el.typingSurface.classList.remove('is-code-surface');
      appendWordElements(0);
    }

    syncTypingVisuals({ instant: true });
    rebuildPaceMetrics();
    updatePaceCaret(0);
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

  function syncTypingVisuals({ instant = false } = {}) {
    if (!engine) return;
    let widthMutated = false;

    if (engine.isCodeMode) {
      let activeLineIdx = 0;
      const limit = Math.min(engine.codeCursor, engine.codeChars.length);
      for (let i = 0; i < engine.codeChars.length; i++) {
        if (i < limit && engine.codeChars[i].expected === '\n') {
          activeLineIdx += 1;
        }
        const st = engine.codeChars[i].status;
        const node = codeCharNodes[i];
        if (!node) continue;
        node.classList.toggle('is-correct', st === 'correct');
        node.classList.toggle('is-incorrect', st === 'incorrect');
        node.classList.toggle('is-auto', st === 'auto');
      }
      for (let l = 0; l < codeLineNodes.length; l++) {
        codeLineNodes[l].classList.toggle('is-active-line', l === activeLineIdx);
      }
    } else {
      if (wordNodes.length < engine.words.length) {
        appendWordElements(wordNodes.length);
        widthMutated = true;
      }
      for (let i = 0; i < engine.words.length; i++) {
        const w = engine.words[i];
        const wn = wordNodes[i];
        if (!wn) continue;
        wn.wordEl.classList.toggle('is-active', i === engine.wordIndex);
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

        while (wn.extraEls.length > w.extras.length) {
          const rem = wn.extraEls.pop();
          rem.remove();
          widthMutated = true;
        }
        while (wn.extraEls.length < w.extras.length) {
          const extraSpan = document.createElement('span');
          extraSpan.className = 'char is-extra';
          wn.wordEl.appendChild(extraSpan);
          wn.extraEls.push(extraSpan);
          widthMutated = true;
        }
        for (let e = 0; e < w.extras.length; e++) {
          wn.extraEls[e].textContent = w.extras[e];
        }
      }
    }

    positionCaret({ instant });
    if (widthMutated && activePaceWpm > 0) {
      rebuildPaceMetrics();
    }
  }

  function positionCaret({ instant = false } = {}) {
    if (!engine || activeView !== 'arena' || el.arenaStage.classList.contains('hidden')) return;

    if (instant) {
      el.typingCaret.classList.add('no-transition');
      el.typingTrack.classList.add('no-transition');
    }

    let x = 0;
    let y = 0;
    let height = 0;
    let charWidth = 12;
    const trackRect = el.typingTrack.getBoundingClientRect();

    if (engine.isCodeMode) {
      const idx = Math.min(engine.codeCursor, Math.max(0, codeCharNodes.length - 1));
      const target = codeCharNodes[idx];
      if (target) {
        const rect = target.getBoundingClientRect();
        x = (engine.codeCursor >= codeCharNodes.length ? rect.right : rect.left) - trackRect.left;
        y = rect.top - trackRect.top;
        height = rect.height;
        charWidth = rect.width || 10;
      }
      el.typingTrack.style.transform = 'translate3d(0, 0, 0)';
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
          x = (atRightEdge ? rect.right : rect.left) - trackRect.left;
          y = rect.top - trackRect.top;
          height = rect.height;
          charWidth = rect.width || 12;
        }
      }
    }

    if (height > 0) {
      const caretStyle = appState.settings.caretStyle || 'line';
      if (caretStyle === 'block') {
        el.typingCaret.style.width = `${Math.max(8, Math.round(charWidth))}px`;
        el.typingCaret.style.height = `${Math.round(height * 0.92)}px`;
        const yBlock = y + Math.round(height * 0.04);
        el.typingCaret.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(yBlock)}px, 0)`;
      } else if (caretStyle === 'underline') {
        el.typingCaret.style.width = `${Math.max(8, Math.round(charWidth))}px`;
        el.typingCaret.style.height = '2.5px';
        const yUnder = y + Math.round(height * 0.88);
        el.typingCaret.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(yUnder)}px, 0)`;
      } else {
        el.typingCaret.style.width = '2.5px';
        el.typingCaret.style.height = `${Math.round(height * 0.88)}px`;
        const yCentered = y + Math.round(height * 0.06);
        el.typingCaret.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(yCentered)}px, 0)`;
      }

      if (engine.isCodeMode) {
        const surfaceH = el.typingSurface.clientHeight;
        const scrollTop = el.typingSurface.scrollTop;
        const relY = y - scrollTop;
        if (relY > surfaceH * 0.62) {
          el.typingSurface.scrollTop = Math.max(0, y - surfaceH * 0.35);
        } else if (relY < 8 && scrollTop > 0) {
          el.typingSurface.scrollTop = Math.max(0, y - surfaceH * 0.25);
        }
      } else {
        const lineStep = wordNodes[0]?.wordEl.getBoundingClientRect().height || Math.max(height, 40);
        const activeRow = Math.max(0, Math.round(y / lineStep));
        const scrollRow = Math.max(0, activeRow - 1);
        el.typingTrack.style.transform = `translate3d(0, ${-Math.round(scrollRow * lineStep)}px, 0)`;
      }
    }

    if (instant) {
      void el.typingTrack.offsetHeight;
      el.typingCaret.classList.remove('no-transition');
      el.typingTrack.classList.remove('no-transition');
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

    const showWpm = engine.status === 'finished' || stats.elapsedMs >= 400 || stats.wordsTyped >= 1;
    el.hudWpm.textContent = showWpm ? String(Math.round(stats.wpm)) : '0';
    el.hudRaw.textContent = showWpm ? String(Math.round(stats.rawWpm)) : '0';
    el.hudAcc.textContent = `${stats.accuracy.toFixed(stats.accuracy === 100 ? 0 : 1)}%`;
    el.progressFill.style.width = `${(stats.progressRatio * 100).toFixed(1)}%`;

    if (activePaceWpm > 0 && engine.status === 'running') {
      updatePaceCaret(stats.elapsedMs);
    }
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
    const { storedMode, storedSub, modifiers } = resolveStoredModeInfo();

    const { state: nextState, isNewPersonalBest, previousBestWpm } = recordCompletedRun(
      appState,
      {
        mode: storedMode,
        subOption: storedSub,
        modifiers,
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
    updateHudPb();

    renderResults(summary, isNewPersonalBest, previousBestWpm, storedMode, storedSub, modifiers);
  }

  function renderResults(summary, isNewPersonalBest, previousBestWpm, storedMode, storedSub, modifiers) {
    el.arenaStage.classList.add('hidden');
    el.resultsPanel.classList.remove('hidden');

    const wpmRounded = Math.round(summary.wpm);
    const rawRounded = Math.round(summary.rawWpm);
    const modeLabel = formatModeLabel(storedMode, storedSub, modifiers);

    el.resWpm.textContent = String(wpmRounded);
    el.resAcc.textContent = `${summary.accuracy.toFixed(1)}%`;
    el.resPbBadge.classList.toggle('hidden', !isNewPersonalBest);

    el.resDelta.classList.remove('is-up', 'is-down');
    if (previousBestWpm !== null && Number.isFinite(previousBestWpm)) {
      const diff = wpmRounded - Math.round(previousBestWpm);
      el.resDelta.classList.remove('hidden');
      if (diff > 0) {
        el.resDelta.textContent = `+${diff} vs PB`;
        el.resDelta.classList.add('is-up');
      } else if (diff < 0) {
        el.resDelta.textContent = `${diff} vs PB`;
        el.resDelta.classList.add('is-down');
      } else {
        el.resDelta.textContent = 'Matched PB';
      }
    } else {
      el.resDelta.classList.add('hidden');
    }

    el.resRaw.textContent = String(rawRounded);
    el.resConsistency.textContent = `${summary.consistency.toFixed(1)}%`;
    el.resChars.textContent = `${summary.chars.correct} / ${summary.chars.incorrect} / ${summary.chars.extra} / ${summary.chars.missed}`;
    el.resMode.textContent = `${modeLabel} · ${formatDurationMs(summary.elapsedMs)}`;

    const streakInfo = getDisplayStreak(appState.streak, formatLocalDateKey(new Date()));
    el.resStreak.textContent = `${streakInfo.current} day${streakInfo.current === 1 ? '' : 's'}`;

    lastSummaryText =
      `Typing Speed Arena · ${modeLabel} · ${wpmRounded} WPM (${rawRounded} Raw) · ` +
      `${summary.accuracy.toFixed(1)}% Acc · ${summary.consistency.toFixed(1)}% Consistency`;

    renderWpmChart(el.resultsChart, summary.timeline);

    const runHeatmap = mergeKeyEvents({}, engine.keyEvents);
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
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'key-chip is-clickable';
        chip.title = `Inspect ${formatKeyDisplay(item.key)} in Heatmap`;
        chip.textContent = `${formatKeyDisplay(item.key)} ${item.accuracy}%`;
        chip.addEventListener('click', () => {
          selectedHeatmapKey = item.key;
          switchView('heatmap');
        });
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
    updateHudPb();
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
      const moreWords = decorateWordsWithModifiers(generateWordList(35), getActiveModifiers());
      engine.appendWords(moreWords);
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
    renderFingerAnalytics();
    renderBigramAnalytics();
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
      const row = document.createElement('button');
      row.type = 'button';
      row.className = item.key === selectedHeatmapKey ? 'weak-row is-selected' : 'weak-row';
      row.setAttribute('aria-label', `Inspect key ${formatKeyDisplay(item.key)}`);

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
      row.addEventListener('click', () => {
        selectedHeatmapKey = item.key;
        renderHeatmapView();
      });
      el.weakKeysList.appendChild(row);
    }
  }

  function renderFingerAnalytics() {
    el.fingerStatsList.innerHTML = '';
    const { fingers, handBalance } = computeFingerStats(appState.heatmap);
    const hasSamples = fingers.some((f) => f.attempts > 0);

    if (!hasSamples) {
      el.handBalanceSummary.textContent = '';
      el.fingerStatsList.innerHTML = `<p class="empty-note">Complete a typing test to inspect per-finger speed and accuracy.</p>`;
      return;
    }

    const leftLat = handBalance.leftAvgLatencyMs !== null ? `${handBalance.leftAvgLatencyMs}ms` : '-';
    const rightLat = handBalance.rightAvgLatencyMs !== null ? `${handBalance.rightAvgLatencyMs}ms` : '-';
    el.handBalanceSummary.textContent =
      `L ${handBalance.leftAccuracy}% (${leftLat}) · R ${handBalance.rightAccuracy}% (${rightLat})`;

    for (const f of fingers) {
      if (f.attempts === 0) continue;
      const row = document.createElement('div');
      row.className = 'finger-row';

      const nameEl = document.createElement('span');
      nameEl.className = 'finger-label';
      nameEl.textContent = f.label;

      const track = document.createElement('div');
      track.className = 'weak-bar-track';
      const fill = document.createElement('div');
      fill.className = 'finger-bar-fill';
      if (f.accuracy < 90) fill.classList.add('is-weak');
      else if (f.accuracy < 96) fill.classList.add('is-warn');
      fill.style.width = `${Math.max(10, f.accuracy)}%`;
      track.appendChild(fill);

      const meta = document.createElement('span');
      meta.className = 'weak-meta';
      const latStr = f.avgLatencyMs !== null ? ` · ${f.avgLatencyMs}ms` : '';
      meta.textContent = `${f.accuracy}%${latStr}`;

      row.append(nameEl, track, meta);
      el.fingerStatsList.appendChild(row);
    }
  }

  function renderBigramAnalytics() {
    el.bigramStatsList.innerHTML = '';
    const weakest = getWeakestBigrams(appState.bigrams, { limit: 8, minAttempts: 2 });
    if (weakest.length === 0) {
      el.bigramStatsList.innerHTML = `<p class="empty-note">Complete a typing test to discover your slowest two-key transitions.</p>`;
      return;
    }

    for (const item of weakest) {
      const card = document.createElement('div');
      card.className = 'bigram-item';

      const pairEl = document.createElement('span');
      pairEl.className = 'bigram-pair';
      pairEl.textContent = `${formatKeyDisplay(item.from)} → ${formatKeyDisplay(item.to)}`;

      const metaEl = document.createElement('span');
      metaEl.className = 'bigram-meta';
      const lat = item.avgLatencyMs !== null ? `${item.avgLatencyMs}ms` : '-';
      metaEl.textContent = `${item.accuracy}% · ${lat}`;

      card.append(pairEl, metaEl);
      el.bigramStatsList.appendChild(card);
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
        const card = document.createElement('div');
        card.className = 'pb-card';
        card.innerHTML = `
          <span class="pb-mode"></span>
          <span class="pb-wpm"></span>
          <span class="pb-sub"></span>
        `;
        card.querySelector('.pb-mode').textContent = formatPbKeyLabel(modeKey);
        card.querySelector('.pb-wpm').textContent = `${Math.round(pb.wpm)} WPM`;
        card.querySelector('.pb-sub').textContent = `${pb.accuracy.toFixed(1)}% acc · ${Math.round(pb.rawWpm)} raw`;
        el.pbGrid.appendChild(card);
      }
    }

    // Filter tabs
    el.historyFilterButtons.forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.filter === historyFilter);
    });

    // History table + trend chart
    el.historyTableBody.innerHTML = '';
    const filtered = appState.history.filter((run) => {
      if (historyFilter === 'all') return true;
      if (historyFilter === 'quotes') return run.mode === 'quotes' || run.mode === 'custom';
      return run.mode === historyFilter;
    });

    renderHistoryTrendChart(el.historyTrendChart, filtered);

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
      cells[0].textContent = formatModeLabel(run.mode, run.subOption, run.modifiers);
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
    toggleSettingsPopover(false);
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
        positionCaret({ instant: true });
        rebuildPaceMetrics();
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

  el.btnSettings.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleSettingsPopover();
  });

  document.addEventListener('click', (e) => {
    if (el.settingsPopover.classList.contains('hidden')) return;
    if (el.settingsPopover.contains(e.target) || el.btnSettings.contains(e.target)) return;
    toggleSettingsPopover(false);
    if (activeView === 'arena') focusTypingInput();
  });

  el.prefPaceButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      appState.settings.paceMode = btn.dataset.pace;
      persistState();
      applyPreferences();
    });
  });

  el.prefCaretButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      appState.settings.caretStyle = btn.dataset.caret;
      persistState();
      applyPreferences();
      positionCaret({ instant: true });
    });
  });

  el.prefScaleButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      appState.settings.fontScale = btn.dataset.scale;
      persistState();
      applyPreferences();
      requestAnimationFrame(() => {
        positionCaret({ instant: true });
        rebuildPaceMetrics();
        updatePaceCaret(engine && engine.status === 'running' ? engine.getLiveStats(performance.now()).elapsedMs : 0);
      });
    });
  });

  el.prefLiveWpmButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      appState.settings.showLiveWpm = btn.dataset.livewpm === 'true';
      persistState();
      applyPreferences();
    });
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

  el.btnModPunct.addEventListener('click', () => {
    appState.settings.punctuation = !appState.settings.punctuation;
    persistState();
    startNewSession();
  });

  el.btnModNumbers.addEventListener('click', () => {
    appState.settings.numbers = !appState.settings.numbers;
    persistState();
    startNewSession();
  });

  el.btnAutoIndent.addEventListener('click', () => {
    appState.settings.autoIndentCode = !appState.settings.autoIndentCode;
    persistState();
    startNewSession();
  });

  el.customTextarea.addEventListener('input', updateCustomWordCount);
  el.customTextarea.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      startCustomPractice();
    }
  });
  el.btnCustomStart.addEventListener('click', startCustomPractice);
  el.btnCustomClear.addEventListener('click', () => {
    el.customTextarea.value = '';
    updateCustomWordCount();
    el.customTextarea.focus();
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
    if (
      activeView === 'arena' &&
      engine &&
      engine.status !== 'finished' &&
      el.customPanel.classList.contains('hidden') &&
      el.settingsPopover.classList.contains('hidden')
    ) {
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
    updateCapsWarning(e);
    if (activeView !== 'arena' || el.arenaStage.classList.contains('hidden')) return;

    if (e.key === 'Tab') {
      e.preventDefault();
      armTabRestart();
      return;
    }

    if (e.key === 'Escape') {
      e.preventDefault();
      if (!el.settingsPopover.classList.contains('hidden')) {
        toggleSettingsPopover(false);
        return;
      }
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

  el.typingInput.addEventListener('keyup', updateCapsWarning);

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

  // Global Arena shortcuts
  document.addEventListener('keydown', (e) => {
    updateCapsWarning(e);

    if (e.key === 'Escape' && !el.settingsPopover.classList.contains('hidden')) {
      e.preventDefault();
      toggleSettingsPopover(false);
      if (activeView === 'arena') focusTypingInput();
      return;
    }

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
    requestAnimationFrame(() => {
      positionCaret({ instant: true });
      rebuildPaceMetrics();
      updatePaceCaret(engine && engine.status === 'running' ? engine.getLiveStats(performance.now()).elapsedMs : 0);
    });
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

  el.btnCopyResult.addEventListener('click', async () => {
    if (!lastSummaryText) return;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(lastSummaryText);
      } else {
        const tmp = document.createElement('textarea');
        tmp.value = lastSummaryText;
        tmp.style.position = 'fixed';
        tmp.style.opacity = '0';
        document.body.appendChild(tmp);
        tmp.select();
        document.execCommand('copy');
        tmp.remove();
      }
      showToast('Results copied to clipboard.');
    } catch {
      showToast('Clipboard copy failed.', true);
    }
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
      applyPreferences();
      updateHeaderStreak();
      updateHudPb();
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
    appState.bigrams = {};
    selectedHeatmapKey = null;
    persistState();
    renderHeatmapView();
    showToast('Per-key heatmap & transitions cleared.');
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
    applyPreferences();
    updateHeaderStreak();
    updateHudPb();
    renderHistoryView();
    showToast('All local stats cleared.');
  });

  // Boot
  applyTheme(appState.settings.theme);
  applySoundLabel();
  applyPreferences();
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
