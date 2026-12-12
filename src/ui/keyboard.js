import { clamp } from '../engine/metrics.js';
import { computeMedianLatency, scoreKey } from '../engine/heatmap.js';

export const KEYBOARD_ROWS = [
  [
    { key: '`', label: '`', shift: '~', u: 1 },
    { key: '1', label: '1', shift: '!', u: 1 },
    { key: '2', label: '2', shift: '@', u: 1 },
    { key: '3', label: '3', shift: '#', u: 1 },
    { key: '4', label: '4', shift: '$', u: 1 },
    { key: '5', label: '5', shift: '%', u: 1 },
    { key: '6', label: '6', shift: '^', u: 1 },
    { key: '7', label: '7', shift: '&', u: 1 },
    { key: '8', label: '8', shift: '*', u: 1 },
    { key: '9', label: '9', shift: '(', u: 1 },
    { key: '0', label: '0', shift: ')', u: 1 },
    { key: '-', label: '-', shift: '_', u: 1 },
    { key: '=', label: '=', shift: '+', u: 1 },
    { key: 'backspace', label: 'Backspace', u: 2, decorative: true },
  ],
  [
    { key: 'tab', label: 'Tab', u: 1.5, decorative: true },
    { key: 'q', label: 'Q', u: 1 },
    { key: 'w', label: 'W', u: 1 },
    { key: 'e', label: 'E', u: 1 },
    { key: 'r', label: 'R', u: 1 },
    { key: 't', label: 'T', u: 1 },
    { key: 'y', label: 'Y', u: 1 },
    { key: 'u', label: 'U', u: 1 },
    { key: 'i', label: 'I', u: 1 },
    { key: 'o', label: 'O', u: 1 },
    { key: 'p', label: 'P', u: 1 },
    { key: '[', label: '[', shift: '{', u: 1 },
    { key: ']', label: ']', shift: '}', u: 1 },
    { key: '\\', label: '\\', shift: '|', u: 1.5 },
  ],
  [
    { key: 'caps', label: 'Caps', u: 1.75, decorative: true },
    { key: 'a', label: 'A', u: 1 },
    { key: 's', label: 'S', u: 1 },
    { key: 'd', label: 'D', u: 1 },
    { key: 'f', label: 'F', u: 1, homeBump: true },
    { key: 'g', label: 'G', u: 1 },
    { key: 'h', label: 'H', u: 1 },
    { key: 'j', label: 'J', u: 1, homeBump: true },
    { key: 'k', label: 'K', u: 1 },
    { key: 'l', label: 'L', u: 1 },
    { key: ';', label: ';', shift: ':', u: 1 },
    { key: '\'', label: '\'', shift: '"', u: 1 },
    { key: 'enter', label: 'Enter', u: 2.25 },
  ],
  [
    { key: 'lshift', label: 'Shift', u: 2.25, decorative: true },
    { key: 'z', label: 'Z', u: 1 },
    { key: 'x', label: 'X', u: 1 },
    { key: 'c', label: 'C', u: 1 },
    { key: 'v', label: 'V', u: 1 },
    { key: 'b', label: 'B', u: 1 },
    { key: 'n', label: 'N', u: 1 },
    { key: 'm', label: 'M', u: 1 },
    { key: ',', label: ',', shift: '<', u: 1 },
    { key: '.', label: '.', shift: '>', u: 1 },
    { key: '/', label: '/', shift: '?', u: 1 },
    { key: 'rshift', label: 'Shift', u: 2.75, decorative: true },
  ],
  [
    { key: 'lctrl', label: 'Ctrl', u: 1.25, decorative: true },
    { key: 'lalt', label: 'Alt', u: 1.25, decorative: true },
    { key: 'lmeta', label: 'Cmd', u: 1.25, decorative: true },
    { key: 'space', label: 'Space', u: 6.25 },
    { key: 'rmeta', label: 'Cmd', u: 1.25, decorative: true },
    { key: 'ralt', label: 'Alt', u: 1.25, decorative: true },
    { key: 'menu', label: 'Fn', u: 1.25, decorative: true },
    { key: 'rctrl', label: 'Ctrl', u: 1.25, decorative: true },
  ],
];

export function getHeatColor(score, attempts, theme = 'dark') {
  const isLight = theme === 'light';
  if (!attempts || attempts <= 0) {
    return isLight
      ? { bg: '#eeebe3', border: '#d9d4c7', fg: '#78736a', sub: '#928c80' }
      : { bg: '#22211e', border: '#34322d', fg: '#9a958b', sub: '#716c63' };
  }

  const s = clamp(score, 0, 100);
  if (s < 18) {
    return isLight
      ? { bg: '#d9ecdf', border: '#9fc9ad', fg: '#19492f', sub: '#2b6747' }
      : { bg: '#1e3529', border: '#35684d', fg: '#b5ebd0', sub: '#7ec4a2' };
  }
  if (s < 38) {
    return isLight
      ? { bg: '#e8ecd2', border: '#c4cc92', fg: '#394119', sub: '#5a642c' }
      : { bg: '#2c311f', border: '#545f35', fg: '#dde6b0', sub: '#adb879' };
  }
  if (s < 62) {
    return isLight
      ? { bg: '#f6e1c1', border: '#dfae6a', fg: '#543308', sub: '#7c4c0f' }
      : { bg: '#3e2d17', border: '#7b5523', fg: '#f8d398', sub: '#d6a45b' };
  }
  return isLight
    ? { bg: '#f5cdc8', border: '#dc8a81', fg: '#621914', sub: '#8a2b24' }
    : { bg: '#45201e', border: '#8e3d38', fg: '#ffc8c2', sub: '#e4928a' };
}

export function renderKeyboardHeatmap(
  container,
  heatmap = {},
  { metric = 'weakness', theme = 'dark', selectedKey = null, onSelectKey = null } = {}
) {
  if (!container) return;
  container.innerHTML = '';

  const medianLatency = computeMedianLatency(heatmap);
  const board = document.createElement('div');
  board.className = 'ansi-keyboard';
  board.setAttribute('role', 'group');
  board.setAttribute('aria-label', 'Interactive ANSI keyboard heatmap');

  for (const row of KEYBOARD_ROWS) {
    const rowEl = document.createElement('div');
    rowEl.className = 'kb-row';

    for (const def of row) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'kb-key';
      btn.style.setProperty('--u', String(def.u));

      if (def.decorative) {
        btn.classList.add('is-decorative');
        btn.disabled = true;
        btn.tabIndex = -1;
        const labelEl = document.createElement('span');
        labelEl.className = 'kb-legend';
        labelEl.textContent = def.label;
        btn.appendChild(labelEl);
        rowEl.appendChild(btn);
        continue;
      }

      const stat = heatmap[def.key];
      const scored = scoreKey(stat, medianLatency);
      let metricScore = scored.weaknessScore;
      let subLabel = '-';

      if (scored.attempts > 0) {
        if (metric === 'error') {
          metricScore = Math.round(clamp((scored.errorRate / 0.25) * 100, 0, 100));
          subLabel = `${scored.accuracy}%`;
        } else if (metric === 'latency') {
          metricScore = scored.avgLatencyMs !== null
            ? Math.round(clamp(((scored.avgLatencyMs / Math.max(80, medianLatency)) - 0.85) / 1.15 * 100, 0, 100))
            : 0;
          subLabel = scored.avgLatencyMs !== null ? `${scored.avgLatencyMs}ms` : '-';
        } else {
          metricScore = scored.weaknessScore;
          subLabel = `${scored.accuracy}%`;
        }
      }

      const colors = getHeatColor(metricScore, scored.attempts, theme);
      btn.style.backgroundColor = colors.bg;
      btn.style.borderColor = colors.border;
      btn.style.color = colors.fg;
      btn.dataset.key = def.key;

      if (selectedKey === def.key) {
        btn.classList.add('is-selected');
        btn.setAttribute('aria-pressed', 'true');
      } else {
        btn.setAttribute('aria-pressed', 'false');
      }

      if (def.homeBump) {
        btn.classList.add('has-bump');
      }

      btn.setAttribute(
        'aria-label',
        scored.attempts > 0
          ? `Key ${def.label}: ${scored.accuracy}% accuracy, ${scored.attempts} attempts${scored.avgLatencyMs ? `, ${scored.avgLatencyMs} milliseconds average latency` : ''}`
          : `Key ${def.label}: no samples yet`
      );

      if (def.shift) {
        const shiftEl = document.createElement('span');
        shiftEl.className = 'kb-shift';
        shiftEl.textContent = def.shift;
        btn.appendChild(shiftEl);
      }

      const mainEl = document.createElement('span');
      mainEl.className = 'kb-legend';
      mainEl.textContent = def.label;
      btn.appendChild(mainEl);

      const statEl = document.createElement('span');
      statEl.className = 'kb-stat';
      statEl.style.color = colors.sub;
      statEl.textContent = subLabel;
      btn.appendChild(statEl);

      if (typeof onSelectKey === 'function') {
        btn.addEventListener('click', () => onSelectKey(def.key));
        btn.addEventListener('focus', () => onSelectKey(def.key));
      }

      rowEl.appendChild(btn);
    }

    board.appendChild(rowEl);
  }

  container.appendChild(board);
}
