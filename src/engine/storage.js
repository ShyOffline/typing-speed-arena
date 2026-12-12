import { mergeKeyEvents } from './heatmap.js';

export const STORAGE_KEY = 'typing-speed-arena:v1';
export const SCHEMA_VERSION = 1;
export const MAX_HISTORY_ITEMS = 250;

const VALID_MODES = new Set(['timed', 'words', 'code', 'quotes', 'custom', 'weak-keys']);
const VALID_THEMES = new Set(['dark', 'light']);
const VALID_SOUNDS = new Set(['off', 'subtle', 'tactile']);

export function formatLocalDateKey(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseDateKeyUtcMs(dateKey) {
  if (typeof dateKey !== 'string') return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const utc = Date.UTC(year, month, day);
  const check = new Date(utc);
  if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month || check.getUTCDate() !== day) {
    return null;
  }
  return utc;
}

export function daysBetweenDateKeys(dateKeyA, dateKeyB) {
  const msA = parseDateKeyUtcMs(dateKeyA);
  const msB = parseDateKeyUtcMs(dateKeyB);
  if (msA === null || msB === null) return null;
  return Math.round((msB - msA) / 86400000);
}

export function createDefaultState(preferredTheme = 'dark') {
  const theme = VALID_THEMES.has(preferredTheme) ? preferredTheme : 'dark';
  return {
    version: SCHEMA_VERSION,
    settings: {
      theme,
      sound: 'off',
      autoIndentCode: true,
      lastMode: 'timed',
      lastSubOption: '30',
      customText: '',
    },
    personalBests: {},
    history: [],
    streak: {
      current: 0,
      longest: 0,
      lastPracticeDate: null,
      activeDays: [],
    },
    heatmap: {},
  };
}

export function getModeKey(mode, subOption = '') {
  if (mode === 'custom' || mode === 'weak-keys') {
    return mode;
  }
  const cleanSub = String(subOption || '').trim();
  return cleanSub ? `${mode}:${cleanSub}` : mode;
}

function normalizeActiveDays(days) {
  if (!Array.isArray(days)) return [];
  const valid = new Set();
  for (const d of days) {
    if (parseDateKeyUtcMs(d) !== null) valid.add(d);
  }
  return [...valid].sort().slice(-365);
}

function computeStreakFromActiveDays(activeDays) {
  const sorted = normalizeActiveDays(activeDays);
  if (sorted.length === 0) {
    return { current: 0, longest: 0, lastPracticeDate: null, activeDays: [] };
  }
  let longest = 1;
  let run = 1;
  for (let i = 1; i < sorted.length; i++) {
    const diff = daysBetweenDateKeys(sorted[i - 1], sorted[i]);
    if (diff === 1) {
      run += 1;
      if (run > longest) longest = run;
    } else {
      run = 1;
    }
  }
  return {
    current: run,
    longest,
    lastPracticeDate: sorted[sorted.length - 1],
    activeDays: sorted,
  };
}

export function updateStreak(streak, dateKey) {
  if (parseDateKeyUtcMs(dateKey) === null) {
    return streak ? { ...streak, activeDays: normalizeActiveDays(streak.activeDays) } : createDefaultState().streak;
  }

  const prev = streak && typeof streak === 'object' ? streak : createDefaultState().streak;
  const activeDaysSet = new Set(normalizeActiveDays(prev.activeDays));
  activeDaysSet.add(dateKey);
  const activeDays = [...activeDaysSet].sort().slice(-365);

  const prevDate = prev.lastPracticeDate;
  if (!prevDate || parseDateKeyUtcMs(prevDate) === null) {
    return {
      current: 1,
      longest: Math.max(1, Number.isFinite(prev.longest) ? prev.longest : 0),
      lastPracticeDate: dateKey,
      activeDays,
    };
  }

  const diff = daysBetweenDateKeys(prevDate, dateKey);
  if (diff === 0) {
    const current = Math.max(1, Number.isFinite(prev.current) ? prev.current : 1);
    return {
      current,
      longest: Math.max(current, Number.isFinite(prev.longest) ? prev.longest : 0),
      lastPracticeDate: prevDate,
      activeDays,
    };
  }

  if (diff === 1) {
    const current = Math.max(1, Number.isFinite(prev.current) ? prev.current : 0) + 1;
    return {
      current,
      longest: Math.max(current, Number.isFinite(prev.longest) ? prev.longest : 0),
      lastPracticeDate: dateKey,
      activeDays,
    };
  }

  if (diff > 1) {
    return {
      current: 1,
      longest: Math.max(1, Number.isFinite(prev.longest) ? prev.longest : 0),
      lastPracticeDate: dateKey,
      activeDays,
    };
  }

  // Out-of-order past date: recompute cleanly from activeDays
  return computeStreakFromActiveDays(activeDays);
}

export function getDisplayStreak(streak, todayDateKey = formatLocalDateKey(new Date())) {
  const safe = streak && typeof streak === 'object' ? streak : createDefaultState().streak;
  const longest = Number.isFinite(safe.longest) ? Math.max(0, safe.longest) : 0;
  const lastDate = safe.lastPracticeDate;
  if (!lastDate) {
    return { current: 0, longest, practicedToday: false };
  }
  const diff = daysBetweenDateKeys(lastDate, todayDateKey);
  const current = diff !== null && diff >= 0 && diff <= 1
    ? Math.max(0, Number.isFinite(safe.current) ? safe.current : 0)
    : 0;
  return {
    current,
    longest: Math.max(longest, current),
    practicedToday: diff === 0,
  };
}

export function recordCompletedRun(state, runPayload, keyEvents = [], now = new Date()) {
  const baseState = state || createDefaultState();
  const timestamp = now instanceof Date ? now : new Date(now);
  const dateKey = formatLocalDateKey(timestamp);
  const modeKey = getModeKey(runPayload.mode, runPayload.subOption);

  const runRecord = {
    id: runPayload.id || `run-${timestamp.getTime()}-${Math.floor(Math.random() * 100000)}`,
    timestamp: timestamp.toISOString(),
    mode: runPayload.mode,
    subOption: String(runPayload.subOption || ''),
    modeKey,
    wpm: Number(runPayload.wpm) || 0,
    rawWpm: Number(runPayload.rawWpm) || 0,
    accuracy: Number(runPayload.accuracy) || 0,
    consistency: Number(runPayload.consistency) || 0,
    elapsedMs: Number(runPayload.elapsedMs) || 0,
    chars: {
      correct: runPayload.chars?.correct || 0,
      incorrect: runPayload.chars?.incorrect || 0,
      extra: runPayload.chars?.extra || 0,
      missed: runPayload.chars?.missed || 0,
    },
  };

  const prevBest = baseState.personalBests[modeKey] || null;
  const isNewPersonalBest =
    !prevBest ||
    runRecord.wpm > prevBest.wpm ||
    (runRecord.wpm === prevBest.wpm && runRecord.accuracy > prevBest.accuracy);

  const nextPersonalBests = { ...baseState.personalBests };
  if (isNewPersonalBest) {
    nextPersonalBests[modeKey] = {
      wpm: runRecord.wpm,
      rawWpm: runRecord.rawWpm,
      accuracy: runRecord.accuracy,
      consistency: runRecord.consistency,
      date: runRecord.timestamp,
    };
  }

  const nextHistory = [runRecord, ...(baseState.history || [])].slice(0, MAX_HISTORY_ITEMS);
  const nextStreak = updateStreak(baseState.streak, dateKey);
  const nextHeatmap = mergeKeyEvents(baseState.heatmap, keyEvents);

  return {
    state: {
      ...baseState,
      version: SCHEMA_VERSION,
      personalBests: nextPersonalBests,
      history: nextHistory,
      streak: nextStreak,
      heatmap: nextHeatmap,
    },
    isNewPersonalBest,
    previousBestWpm: prevBest ? prevBest.wpm : null,
    runRecord,
  };
}

function assertFiniteNonNegative(val, label) {
  if (typeof val !== 'number' || !Number.isFinite(val) || val < 0) {
    throw new Error(`Invalid numeric value for ${label}.`);
  }
  return val;
}

export function validateAndNormalizeState(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('Backup data must be a JSON object.');
  }
  if (raw.version !== undefined && (typeof raw.version !== 'number' || raw.version > SCHEMA_VERSION)) {
    throw new Error(`Unsupported backup schema version: ${raw.version}.`);
  }

  const defaults = createDefaultState();
  const s = raw.settings && typeof raw.settings === 'object' ? raw.settings : {};

  const settings = {
    theme: VALID_THEMES.has(s.theme) ? s.theme : defaults.settings.theme,
    sound: VALID_SOUNDS.has(s.sound) ? s.sound : defaults.settings.sound,
    autoIndentCode: typeof s.autoIndentCode === 'boolean' ? s.autoIndentCode : defaults.settings.autoIndentCode,
    lastMode: VALID_MODES.has(s.lastMode) ? s.lastMode : defaults.settings.lastMode,
    lastSubOption: typeof s.lastSubOption === 'string' ? s.lastSubOption : defaults.settings.lastSubOption,
    customText: typeof s.customText === 'string' ? s.customText : '',
  };

  if (raw.personalBests !== undefined && (typeof raw.personalBests !== 'object' || Array.isArray(raw.personalBests) || raw.personalBests === null)) {
    throw new Error('Invalid personalBests section in backup.');
  }
  const personalBests = {};
  for (const [modeKey, pb] of Object.entries(raw.personalBests || {})) {
    if (!pb || typeof pb !== 'object') throw new Error(`Invalid personal best entry for ${modeKey}.`);
    personalBests[modeKey] = {
      wpm: assertFiniteNonNegative(pb.wpm, `personalBests.${modeKey}.wpm`),
      rawWpm: pb.rawWpm !== undefined ? assertFiniteNonNegative(pb.rawWpm, `personalBests.${modeKey}.rawWpm`) : pb.wpm,
      accuracy: assertFiniteNonNegative(pb.accuracy, `personalBests.${modeKey}.accuracy`),
      consistency: pb.consistency !== undefined ? assertFiniteNonNegative(pb.consistency, `personalBests.${modeKey}.consistency`) : 0,
      date: typeof pb.date === 'string' ? pb.date : new Date().toISOString(),
    };
  }

  if (raw.history !== undefined && !Array.isArray(raw.history)) {
    throw new Error('Invalid history array in backup.');
  }
  const history = (raw.history || []).slice(0, MAX_HISTORY_ITEMS).map((item, idx) => {
    if (!item || typeof item !== 'object') throw new Error(`Invalid history entry at index ${idx}.`);
    const mode = VALID_MODES.has(item.mode) ? item.mode : 'timed';
    const subOption = typeof item.subOption === 'string' ? item.subOption : '';
    return {
      id: typeof item.id === 'string' && item.id ? item.id : `imported-${idx}-${Date.now()}`,
      timestamp: typeof item.timestamp === 'string' ? item.timestamp : new Date().toISOString(),
      mode,
      subOption,
      modeKey: typeof item.modeKey === 'string' ? item.modeKey : getModeKey(mode, subOption),
      wpm: assertFiniteNonNegative(item.wpm, `history[${idx}].wpm`),
      rawWpm: item.rawWpm !== undefined ? assertFiniteNonNegative(item.rawWpm, `history[${idx}].rawWpm`) : item.wpm,
      accuracy: assertFiniteNonNegative(item.accuracy, `history[${idx}].accuracy`),
      consistency: item.consistency !== undefined ? assertFiniteNonNegative(item.consistency, `history[${idx}].consistency`) : 0,
      elapsedMs: item.elapsedMs !== undefined ? assertFiniteNonNegative(item.elapsedMs, `history[${idx}].elapsedMs`) : 0,
      chars: {
        correct: Math.max(0, Math.floor(item.chars?.correct || 0)),
        incorrect: Math.max(0, Math.floor(item.chars?.incorrect || 0)),
        extra: Math.max(0, Math.floor(item.chars?.extra || 0)),
        missed: Math.max(0, Math.floor(item.chars?.missed || 0)),
      },
    };
  });

  if (raw.heatmap !== undefined && (typeof raw.heatmap !== 'object' || Array.isArray(raw.heatmap) || raw.heatmap === null)) {
    throw new Error('Invalid heatmap section in backup.');
  }
  const heatmap = {};
  for (const [key, stat] of Object.entries(raw.heatmap || {})) {
    if (!stat || typeof stat !== 'object') throw new Error(`Invalid heatmap entry for ${key}.`);
    const confusedWith = {};
    if (stat.confusedWith && typeof stat.confusedWith === 'object') {
      for (const [ck, count] of Object.entries(stat.confusedWith)) {
        if (typeof count === 'number' && Number.isFinite(count) && count > 0) {
          confusedWith[ck] = Math.floor(count);
        }
      }
    }
    heatmap[key] = {
      hits: Math.floor(assertFiniteNonNegative(stat.hits ?? 0, `heatmap.${key}.hits`)),
      misses: Math.floor(assertFiniteNonNegative(stat.misses ?? 0, `heatmap.${key}.misses`)),
      totalLatencyMs: Math.round(assertFiniteNonNegative(stat.totalLatencyMs ?? 0, `heatmap.${key}.totalLatencyMs`)),
      latencySamples: Math.floor(assertFiniteNonNegative(stat.latencySamples ?? 0, `heatmap.${key}.latencySamples`)),
      confusedWith,
    };
  }

  const rawStreak = raw.streak && typeof raw.streak === 'object' ? raw.streak : {};
  const activeDays = normalizeActiveDays(rawStreak.activeDays);
  const lastPracticeDate = parseDateKeyUtcMs(rawStreak.lastPracticeDate) !== null
    ? rawStreak.lastPracticeDate
    : (activeDays.length > 0 ? activeDays[activeDays.length - 1] : null);
  const current = Number.isFinite(rawStreak.current) ? Math.max(0, Math.floor(rawStreak.current)) : 0;
  const longest = Number.isFinite(rawStreak.longest) ? Math.max(current, Math.floor(rawStreak.longest)) : current;

  return {
    version: SCHEMA_VERSION,
    settings,
    personalBests,
    history,
    streak: {
      current,
      longest,
      lastPracticeDate,
      activeDays,
    },
    heatmap,
  };
}

export function exportStateToJson(state) {
  const normalized = validateAndNormalizeState(state || createDefaultState());
  return JSON.stringify(
    {
      app: 'typing-speed-arena',
      exportedAt: new Date().toISOString(),
      ...normalized,
    },
    null,
    2
  );
}

function mergeStates(existing, incoming) {
  const personalBests = { ...existing.personalBests };
  for (const [modeKey, pb] of Object.entries(incoming.personalBests)) {
    const prev = personalBests[modeKey];
    if (!prev || pb.wpm > prev.wpm || (pb.wpm === prev.wpm && pb.accuracy > prev.accuracy)) {
      personalBests[modeKey] = { ...pb };
    }
  }

  const seenIds = new Set();
  const combinedHistory = [...incoming.history, ...existing.history]
    .filter((item) => {
      if (seenIds.has(item.id)) return false;
      seenIds.add(item.id);
      return true;
    })
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, MAX_HISTORY_ITEMS);

  const heatmap = {};
  const allKeys = new Set([...Object.keys(existing.heatmap), ...Object.keys(incoming.heatmap)]);
  for (const key of allKeys) {
    const a = existing.heatmap[key];
    const b = incoming.heatmap[key];
    const confusedWith = { ...(a?.confusedWith || {}) };
    for (const [ck, cnt] of Object.entries(b?.confusedWith || {})) {
      confusedWith[ck] = (confusedWith[ck] || 0) + cnt;
    }
    heatmap[key] = {
      hits: (a?.hits || 0) + (b?.hits || 0),
      misses: (a?.misses || 0) + (b?.misses || 0),
      totalLatencyMs: (a?.totalLatencyMs || 0) + (b?.totalLatencyMs || 0),
      latencySamples: (a?.latencySamples || 0) + (b?.latencySamples || 0),
      confusedWith,
    };
  }

  const mergedDays = normalizeActiveDays([
    ...(existing.streak?.activeDays || []),
    ...(incoming.streak?.activeDays || []),
  ]);
  const computedStreak = computeStreakFromActiveDays(mergedDays);
  const longest = Math.max(
    computedStreak.longest,
    existing.streak?.longest || 0,
    incoming.streak?.longest || 0
  );

  return {
    version: SCHEMA_VERSION,
    settings: { ...existing.settings, ...incoming.settings },
    personalBests,
    history: combinedHistory,
    streak: {
      ...computedStreak,
      longest,
    },
    heatmap,
  };
}

export function importStateFromJson(jsonString, existingState = null, mode = 'replace') {
  if (typeof jsonString !== 'string' || !jsonString.trim()) {
    throw new Error('Import file is empty.');
  }
  let parsed;
  try {
    parsed = JSON.parse(jsonString);
  } catch (err) {
    throw new Error(`Invalid JSON syntax: ${err.message}`);
  }
  const incoming = validateAndNormalizeState(parsed);
  if (mode === 'merge' && existingState) {
    const normalizedExisting = validateAndNormalizeState(existingState);
    return mergeStates(normalizedExisting, incoming);
  }
  return incoming;
}

export function loadState(storageAdapter, preferredTheme = 'dark') {
  try {
    const adapter = storageAdapter || (typeof window !== 'undefined' ? window.localStorage : null);
    if (!adapter) return createDefaultState(preferredTheme);
    const raw = adapter.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState(preferredTheme);
    return validateAndNormalizeState(JSON.parse(raw));
  } catch {
    return createDefaultState(preferredTheme);
  }
}

export function saveState(state, storageAdapter) {
  try {
    const adapter = storageAdapter || (typeof window !== 'undefined' ? window.localStorage : null);
    if (!adapter) return false;
    adapter.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}
