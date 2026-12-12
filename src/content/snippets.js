export const CODE_LANGUAGES = [
  { id: 'javascript', label: 'JavaScript' },
  { id: 'python', label: 'Python' },
  { id: 'typescript', label: 'TypeScript' },
  { id: 'rust', label: 'Rust' },
  { id: 'bash', label: 'Bash' },
];

export const CODE_SNIPPETS = {
  javascript: [
    {
      id: 'js-debounce',
      language: 'javascript',
      title: 'Debounce Utility',
      code: [
        'export function debounce(fn, delayMs = 150) {',
        '  let timer = null;',
        '  return (...args) => {',
        '    clearTimeout(timer);',
        '    timer = setTimeout(() => fn(...args), delayMs);',
        '  };',
        '}',
      ].join('\n'),
    },
    {
      id: 'js-lru',
      language: 'javascript',
      title: 'Map LRU Cache',
      code: [
        'export function createCache(limit = 32) {',
        '  const store = new Map();',
        '  return {',
        '    get(key) {',
        '      if (!store.has(key)) return undefined;',
        '      const value = store.get(key);',
        '      store.delete(key);',
        '      store.set(key, value);',
        '      return value;',
        '    },',
        '    set(key, value) {',
        '      if (store.has(key)) store.delete(key);',
        '      else if (store.size >= limit) store.delete(store.keys().next().value);',
        '      store.set(key, value);',
        '    },',
        '  };',
        '}',
      ].join('\n'),
    },
    {
      id: 'js-retry',
      language: 'javascript',
      title: 'Async Backoff Retry',
      code: [
        'export async function withRetry(task, retries = 3) {',
        '  let lastError;',
        '  for (let attempt = 0; attempt < retries; attempt++) {',
        '    try {',
        '      return await task();',
        '    } catch (err) {',
        '      lastError = err;',
        '      await new Promise((r) => setTimeout(r, 80 * 2 ** attempt));',
        '    }',
        '  }',
        '  throw lastError;',
        '}',
      ].join('\n'),
    },
    {
      id: 'js-group-by',
      language: 'javascript',
      title: 'Group Array By Key',
      code: [
        'export function groupBy(items, selectKey) {',
        '  return items.reduce((groups, item) => {',
        '    const key = selectKey(item);',
        '    if (!groups[key]) groups[key] = [];',
        '    groups[key].push(item);',
        '    return groups;',
        '  }, Object.create(null));',
        '}',
      ].join('\n'),
    },
    {
      id: 'js-binary-search',
      language: 'javascript',
      title: 'Binary Search',
      code: [
        'export function binarySearch(nums, target) {',
        '  let left = 0;',
        '  let right = nums.length - 1;',
        '  while (left <= right) {',
        '    const mid = (left + right) >> 1;',
        '    if (nums[mid] === target) return mid;',
        '    if (nums[mid] < target) left = mid + 1;',
        '    else right = mid - 1;',
        '  }',
        '  return -1;',
        '}',
      ].join('\n'),
    },
  ],

  python: [
    {
      id: 'py-chunk',
      language: 'python',
      title: 'Stream Chunk Generator',
      code: [
        'def chunked(items: list[str], size: int):',
        '    if size <= 0:',
        '        raise ValueError("chunk size must be positive")',
        '    for index in range(0, len(items), size):',
        '        yield items[index : index + size]',
      ].join('\n'),
    },
    {
      id: 'py-dataclass',
      language: 'python',
      title: 'Dataclass Config Loader',
      code: [
        'from dataclasses import dataclass',
        'import json',
        '',
        '@dataclass(frozen=True)',
        'class AppConfig:',
        '    host: str = "127.0.0.1"',
        '    port: int = 8080',
        '    workers: int = 4',
        '',
        '    @classmethod',
        '    def from_json(cls, raw: str) -> "AppConfig":',
        '        return cls(**json.loads(raw))',
      ].join('\n'),
    },
    {
      id: 'py-histogram',
      language: 'python',
      title: 'Frequency Counter',
      code: [
        'def top_tokens(text: str, limit: int = 5) -> list[tuple[str, int]]:',
        '    counts: dict[str, int] = {}',
        '    for word in text.lower().split():',
        '        counts[word] = counts.get(word, 0) + 1',
        '    ranked = sorted(counts.items(), key=lambda kv: (-kv[1], kv[0]))',
        '    return ranked[:limit]',
      ].join('\n'),
    },
    {
      id: 'py-context',
      language: 'python',
      title: 'Timer Context Manager',
      code: [
        'from contextlib import contextmanager',
        'import time',
        '',
        '@contextmanager',
        'def measure_ms(label: str):',
        '    start = time.perf_counter()',
        '    try:',
        '        yield',
        '    finally:',
        '        elapsed = (time.perf_counter() - start) * 1000',
        '        print(f"{label}: {elapsed:.2f}ms")',
      ].join('\n'),
    },
    {
      id: 'py-flatten',
      language: 'python',
      title: 'Nested Dict Flattener',
      code: [
        'def flatten_dict(data: dict, prefix: str = "") -> dict[str, object]:',
        '    out: dict[str, object] = {}',
        '    for key, val in data.items():',
        '        path = f"{prefix}.{key}" if prefix else key',
        '        if isinstance(val, dict):',
        '            out.update(flatten_dict(val, path))',
        '        else:',
        '            out[path] = val',
        '    return out',
      ].join('\n'),
    },
  ],

  typescript: [
    {
      id: 'ts-result',
      language: 'typescript',
      title: 'Discriminated Result Type',
      code: [
        'export type Result<T, E = Error> =',
        '  | { ok: true; value: T }',
        '  | { ok: false; error: E };',
        '',
        'export function unwrapOr<T, E>(res: Result<T, E>, fallback: T): T {',
        '  return res.ok ? res.value : fallback;',
        '}',
      ].join('\n'),
    },
    {
      id: 'ts-fetch',
      language: 'typescript',
      title: 'Typed JSON Fetcher',
      code: [
        'export async function fetchJson<T>(url: string, signal?: AbortSignal): Promise<T> {',
        '  const res = await fetch(url, { signal });',
        '  if (!res.ok) {',
        '    throw new Error(`HTTP ${res.status}: ${res.statusText}`);',
        '  }',
        '  return (await res.json()) as T;',
        '}',
      ].join('\n'),
    },
    {
      id: 'ts-emitter',
      language: 'typescript',
      title: 'Typed Event Emitter',
      code: [
        'type Handler<T> = (payload: T) => void;',
        '',
        'export class Bus<Events extends Record<string, unknown>> {',
        '  private map = new Map<keyof Events, Set<Handler<any>>>();',
        '  on<K extends keyof Events>(event: K, fn: Handler<Events[K]>): () => void {',
        '    const set = this.map.get(event) ?? new Set();',
        '    set.add(fn);',
        '    this.map.set(event, set);',
        '    return () => set.delete(fn);',
        '  }',
        '}',
      ].join('\n'),
    },
    {
      id: 'ts-exhaustive',
      language: 'typescript',
      title: 'Exhaustive Switch Guard',
      code: [
        'type Mode = "timed" | "words" | "code";',
        '',
        'export function modeLabel(mode: Mode): string {',
        '  switch (mode) {',
        '    case "timed": return "Timed Sprint";',
        '    case "words": return "Word Count";',
        '    case "code": return "Code Snippet";',
        '    default:',
        '      throw new Error(`Unhandled mode: ${mode satisfies never}`);',
        '  }',
        '}',
      ].join('\n'),
    },
    {
      id: 'ts-pick',
      language: 'typescript',
      title: 'Generic Object Pick',
      code: [
        'export function pick<T extends object, K extends keyof T>(',
        '  obj: T,',
        '  keys: readonly K[],',
        '): Pick<T, K> {',
        '  const result = {} as Pick<T, K>;',
        '  for (const key of keys) {',
        '    result[key] = obj[key];',
        '  }',
        '  return result;',
        '}',
      ].join('\n'),
    },
  ],

  rust: [
    {
      id: 'rs-stats',
      language: 'rust',
      title: 'Iterator Mean & Min/Max',
      code: [
        'pub fn summarize(samples: &[f64]) -> Option<(f64, f64)> {',
        '    if samples.is_empty() {',
        '        return None;',
        '    }',
        '    let sum: f64 = samples.iter().copied().sum();',
        '    let max = samples.iter().copied().fold(f64::MIN, f64::max);',
        '    Some((sum / samples.len() as f64, max))',
        '}',
      ].join('\n'),
    },
    {
      id: 'rs-parse-port',
      language: 'rust',
      title: 'Config Port Parser',
      code: [
        'use std::num::ParseIntError;',
        '',
        'pub fn parse_port(raw: &str) -> Result<u16, ParseIntError> {',
        '    let trimmed = raw.trim();',
        '    let port: u16 = trimmed.parse()?;',
        '    Ok(port.max(1024))',
        '}',
      ].join('\n'),
    },
    {
      id: 'rs-word-count',
      language: 'rust',
      title: 'HashMap Word Frequency',
      code: [
        'use std::collections::HashMap;',
        '',
        'pub fn word_freq(input: &str) -> HashMap<&str, usize> {',
        '    let mut counts = HashMap::new();',
        '    for token in input.split_whitespace() {',
        '        *counts.entry(token).or_insert(0) += 1;',
        '    }',
        '    counts',
        '}',
      ].join('\n'),
    },
    {
      id: 'rs-ring',
      language: 'rust',
      title: 'Bounded History Struct',
      code: [
        'pub struct RingBuffer<T> {',
        '    items: Vec<T>,',
        '    cap: usize,',
        '}',
        '',
        'impl<T> RingBuffer<T> {',
        '    pub fn push(&mut self, value: T) {',
        '        if self.items.len() == self.cap {',
        '            self.items.remove(0);',
        '        }',
        '        self.items.push(value);',
        '    }',
        '}',
      ].join('\n'),
    },
    {
      id: 'rs-match',
      language: 'rust',
      title: 'Enum Command Dispatch',
      code: [
        'pub enum Action {',
        '    Start(u32),',
        '    Reset,',
        '}',
        '',
        'pub fn describe(action: &Action) -> String {',
        '    match action {',
        '        Action::Start(secs) => format!("run for {secs}s"),',
        '        Action::Reset => String::from("reset session"),',
        '    }',
        '}',
      ].join('\n'),
    },
  ],

  bash: [
    {
      id: 'sh-backup',
      language: 'bash',
      title: 'Safe Archive Script',
      code: [
        '#!/usr/bin/env bash',
        'set -euo pipefail',
        '',
        'SRC_DIR="${1:-./src}"',
        'OUT_ZIP="dist/backup-$(date +%Y%m%d).zip"',
        'mkdir -p dist',
        'zip -rq "$OUT_ZIP" "$SRC_DIR" -x "*.DS_Store"',
        'echo "Created $OUT_ZIP"',
      ].join('\n'),
    },
    {
      id: 'sh-health',
      language: 'bash',
      title: 'Endpoint Readiness Loop',
      code: [
        '#!/usr/bin/env bash',
        'set -euo pipefail',
        '',
        'URL="${1:-http://127.0.0.1:8080/health}"',
        'for i in {1..10}; do',
        '  if curl -fsS "$URL" >/dev/null; then',
        '    echo "Service ready on attempt $i"',
        '    exit 0',
        '  fi',
        '  sleep 1',
        'done',
        'exit 1',
      ].join('\n'),
    },
    {
      id: 'sh-git-clean',
      language: 'bash',
      title: 'Merged Branch Prune',
      code: [
        '#!/usr/bin/env bash',
        'set -euo pipefail',
        '',
        'git fetch --prune origin',
        'git branch --merged main | grep -vE "^(\\*|  main$)" | while read -r branch; do',
        '  git branch -d "$branch"',
        'done',
      ].join('\n'),
    },
    {
      id: 'sh-log-tail',
      language: 'bash',
      title: 'Error Summary Filter',
      code: [
        '#!/usr/bin/env bash',
        'set -euo pipefail',
        '',
        'LOG_FILE="${1:?usage: errors.sh <logfile>}"',
        'grep -i "error" "$LOG_FILE" | sort | uniq -c | sort -nr | head -n 15',
      ].join('\n'),
    },
    {
      id: 'sh-checksum',
      language: 'bash',
      title: 'Release Asset Checksums',
      code: [
        '#!/usr/bin/env bash',
        'set -euo pipefail',
        '',
        'cd dist',
        'for file in *.zip; do',
        '  sha256sum "$file" >> SHA256SUMS.txt',
        'done',
        'cat SHA256SUMS.txt',
      ].join('\n'),
    },
  ],
};

export function getSnippetsByLanguage(language) {
  return CODE_SNIPPETS[language] || CODE_SNIPPETS.javascript;
}

export function getNextSnippet(language = 'javascript', excludeId = null, randomFn = Math.random) {
  const pool = getSnippetsByLanguage(language);
  const filtered = excludeId && pool.length > 1
    ? pool.filter((s) => s.id !== excludeId)
    : pool;
  return filtered[Math.floor(randomFn() * filtered.length)];
}

const KEYWORDS_BY_LANG = {
  javascript: new Set([
    'export', 'import', 'from', 'function', 'const', 'let', 'var', 'return',
    'async', 'await', 'if', 'else', 'for', 'while', 'try', 'catch', 'throw',
    'new', 'typeof', 'undefined', 'null', 'true', 'false', 'class',
  ]),
  typescript: new Set([
    'export', 'import', 'from', 'function', 'const', 'let', 'var', 'return',
    'async', 'await', 'if', 'else', 'for', 'while', 'try', 'catch', 'throw',
    'new', 'type', 'interface', 'class', 'private', 'readonly', 'switch',
    'case', 'default', 'as', 'satisfies', 'never', 'unknown', 'keyof', 'extends',
    'true', 'false', 'null', 'undefined', 'of',
  ]),
  python: new Set([
    'def', 'return', 'if', 'else', 'elif', 'for', 'in', 'while', 'try',
    'except', 'finally', 'raise', 'yield', 'import', 'from', 'as', 'class',
    'with', 'lambda', 'not', 'and', 'or', 'True', 'False', 'None',
  ]),
  rust: new Set([
    'pub', 'fn', 'let', 'mut', 'if', 'else', 'for', 'in', 'while', 'return',
    'use', 'struct', 'enum', 'impl', 'match', 'as', 'where', 'true', 'false',
    'None', 'Some', 'Ok', 'Err',
  ]),
  bash: new Set([
    'set', 'for', 'in', 'do', 'done', 'if', 'then', 'else', 'fi', 'while',
    'read', 'exit', 'echo', 'cd', 'grep', 'sort', 'uniq', 'head', 'cat',
    'mkdir', 'zip', 'curl', 'sleep', 'git', 'sha256sum', 'date',
  ]),
};

const BUILTIN_TYPES = new Set([
  'Map', 'Set', 'Promise', 'Error', 'Array', 'Object', 'AbortSignal',
  'Result', 'Option', 'Vec', 'String', 'HashMap', 'ParseIntError',
  'u16', 'u32', 'usize', 'f64', 'str', 'bool', 'list', 'dict', 'tuple',
  'int', 'float', 'object', 'string', 'number', 'boolean', 'void', 'any',
]);

export function tokenizeCode(code, language = 'javascript') {
  const src = String(code || '');
  const tokens = new Array(src.length).fill('plain');
  const keywords = KEYWORDS_BY_LANG[language] || KEYWORDS_BY_LANG.javascript;
  const hashComments = language === 'python' || language === 'bash';
  const slashComments = language === 'javascript' || language === 'typescript' || language === 'rust';

  let i = 0;
  while (i < src.length) {
    const ch = src[i];

    // Comments
    if ((hashComments && ch === '#') || (slashComments && ch === '/' && src[i + 1] === '/')) {
      while (i < src.length && src[i] !== '\n') {
        tokens[i] = 'comment';
        i += 1;
      }
      continue;
    }

    // String literals
    const isRustChar = language === 'rust' && ch === '\'' && !(
      (i + 2 < src.length && src[i + 2] === '\'') ||
      (i + 3 < src.length && src[i + 1] === '\\' && src[i + 3] === '\'')
    );
    if ((ch === '"' || ch === '\'' || ch === '`') && !isRustChar) {
      const quote = ch;
      tokens[i] = 'string';
      i += 1;
      while (i < src.length && src[i] !== '\n') {
        tokens[i] = 'string';
        if (src[i] === '\\' && i + 1 < src.length && src[i + 1] !== '\n') {
          i += 1;
          tokens[i] = 'string';
          i += 1;
          continue;
        }
        if (src[i] === quote) {
          i += 1;
          break;
        }
        i += 1;
      }
      continue;
    }

    // Numbers at word boundary
    const prevIsIdent = i > 0 && /[A-Za-z0-9_$]/.test(src[i - 1]);
    if (!prevIsIdent && /[0-9]/.test(ch)) {
      const match = /^[0-9]+(?:\.[0-9]+)?/.exec(src.slice(i));
      if (match) {
        for (let k = 0; k < match[0].length; k++) {
          tokens[i + k] = 'number';
        }
        i += match[0].length;
        continue;
      }
    }

    // Identifiers -> keyword or type
    if (/[A-Za-z_$]/.test(ch)) {
      const match = /^[A-Za-z0-9_$]+/.exec(src.slice(i));
      if (match) {
        const word = match[0];
        let tok = 'plain';
        if (keywords.has(word)) {
          tok = 'keyword';
        } else if (BUILTIN_TYPES.has(word) || /^[A-Z][a-z][A-Za-z0-9]*$/.test(word)) {
          tok = 'type';
        }
        for (let k = 0; k < word.length; k++) {
          tokens[i + k] = tok;
        }
        i += word.length;
        continue;
      }
    }

    i += 1;
  }

  return tokens;
}

