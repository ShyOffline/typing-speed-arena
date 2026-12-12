import { computeMovingAverage } from '../engine/metrics.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

function createSvgEl(tag, attrs = {}) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, String(v));
  }
  return el;
}

function buildSmoothPath(points) {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

export function renderWpmChart(container, timeline = []) {
  if (!container) return;
  container.innerHTML = '';

  let pointsData = Array.isArray(timeline) && timeline.length > 0
    ? timeline.map((pt) => ({ ...pt }))
    : [{ second: 1, wpm: 0, rawWpm: 0, errors: 0 }];

  if (pointsData.length === 1) {
    const only = pointsData[0];
    pointsData = [
      { second: 0, wpm: only.wpm, rawWpm: only.rawWpm, errors: 0 },
      only,
    ];
  }

  const width = 720;
  const height = 220;
  const pad = { top: 20, right: 20, bottom: 32, left: 46 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  let maxVal = 40;
  for (const pt of pointsData) {
    if (pt.wpm > maxVal) maxVal = pt.wpm;
    if (pt.rawWpm > maxVal) maxVal = pt.rawWpm;
  }
  const yStep = maxVal <= 60 ? 20 : maxVal <= 140 ? 30 : 40;
  const yMax = Math.ceil((maxVal * 1.12) / yStep) * yStep;

  const minSec = pointsData[0].second;
  const maxSec = pointsData[pointsData.length - 1].second;
  const secSpan = Math.max(0.5, maxSec - minSec);

  const mapX = (sec) => pad.left + ((sec - minSec) / secSpan) * plotW;
  const mapY = (val) => {
    const clamped = Math.max(0, Math.min(yMax, val));
    return pad.top + plotH - (clamped / yMax) * plotH;
  };

  const svg = createSvgEl('svg', {
    class: 'wpm-chart-svg',
    viewBox: `0 0 ${width} ${height}`,
    role: 'img',
    'aria-label': 'WPM and Raw WPM over time chart',
  });

  const defs = createSvgEl('defs');
  const grad = createSvgEl('linearGradient', {
    id: 'wpm-area-grad',
    x1: '0',
    y1: '0',
    x2: '0',
    y2: '1',
  });
  grad.appendChild(createSvgEl('stop', { offset: '0%', 'stop-color': 'var(--accent)', 'stop-opacity': '0.24' }));
  grad.appendChild(createSvgEl('stop', { offset: '100%', 'stop-color': 'var(--accent)', 'stop-opacity': '0.01' }));
  defs.appendChild(grad);
  svg.appendChild(defs);

  // Horizontal grid lines & Y labels
  const gridTicks = 4;
  for (let i = 0; i <= gridTicks; i++) {
    const val = Math.round((yMax / gridTicks) * i);
    const y = mapY(val);
    svg.appendChild(createSvgEl('line', {
      x1: pad.left,
      y1: y.toFixed(1),
      x2: width - pad.right,
      y2: y.toFixed(1),
      class: i === 0 ? 'chart-baseline' : 'chart-grid-line',
    }));
    const label = createSvgEl('text', {
      x: pad.left - 10,
      y: (y + 4).toFixed(1),
      'text-anchor': 'end',
      class: 'chart-axis-label',
    });
    label.textContent = String(val);
    svg.appendChild(label);
  }

  // X axis labels
  const maxXLabels = Math.min(8, pointsData.length);
  const stepIdx = pointsData.length <= 1 ? 1 : Math.max(1, Math.floor((pointsData.length - 1) / (maxXLabels - 1)));
  for (let i = 0; i < pointsData.length; i += stepIdx) {
    const pt = pointsData[i];
    const x = mapX(pt.second);
    const label = createSvgEl('text', {
      x: x.toFixed(1),
      y: height - 10,
      'text-anchor': 'middle',
      class: 'chart-axis-label',
    });
    label.textContent = `${pt.second}s`;
    svg.appendChild(label);
  }

  const wpmPts = pointsData.map((pt) => ({ x: mapX(pt.second), y: mapY(pt.wpm) }));
  const rawPts = pointsData.map((pt) => ({ x: mapX(pt.second), y: mapY(pt.rawWpm) }));

  // Area fill under WPM line
  if (wpmPts.length > 1) {
    const lineD = buildSmoothPath(wpmPts);
    const areaD = `${lineD} L ${wpmPts[wpmPts.length - 1].x.toFixed(1)} ${(pad.top + plotH).toFixed(1)} L ${wpmPts[0].x.toFixed(1)} ${(pad.top + plotH).toFixed(1)} Z`;
    svg.appendChild(createSvgEl('path', { d: areaD, fill: 'url(#wpm-area-grad)' }));
  }

  // Raw WPM dashed curve
  if (rawPts.length > 1) {
    svg.appendChild(createSvgEl('path', {
      d: buildSmoothPath(rawPts),
      class: 'chart-line-raw',
    }));
  } else {
    svg.appendChild(createSvgEl('circle', {
      cx: rawPts[0].x.toFixed(1),
      cy: rawPts[0].y.toFixed(1),
      r: 4,
      class: 'chart-dot-raw',
    }));
  }

  // Net WPM solid curve
  if (wpmPts.length > 1) {
    svg.appendChild(createSvgEl('path', {
      d: buildSmoothPath(wpmPts),
      class: 'chart-line-wpm',
    }));
  } else {
    svg.appendChild(createSvgEl('circle', {
      cx: wpmPts[0].x.toFixed(1),
      cy: wpmPts[0].y.toFixed(1),
      r: 5,
      class: 'chart-dot-wpm',
    }));
  }

  // Error markers
  pointsData.forEach((pt, idx) => {
    if (pt.errors > 0) {
      const p = wpmPts[idx];
      const errGroup = createSvgEl('g', { class: 'chart-error-marker' });
      const size = 3.5;
      errGroup.appendChild(createSvgEl('line', {
        x1: (p.x - size).toFixed(1),
        y1: (p.y - size).toFixed(1),
        x2: (p.x + size).toFixed(1),
        y2: (p.y + size).toFixed(1),
      }));
      errGroup.appendChild(createSvgEl('line', {
        x1: (p.x + size).toFixed(1),
        y1: (p.y - size).toFixed(1),
        x2: (p.x - size).toFixed(1),
        y2: (p.y + size).toFixed(1),
      }));
      svg.appendChild(errGroup);
    }
  });

  // Hover crosshair & active dots
  const crosshair = createSvgEl('line', {
    x1: 0,
    y1: pad.top,
    x2: 0,
    y2: pad.top + plotH,
    class: 'chart-crosshair',
    style: 'display:none',
  });
  const activeDot = createSvgEl('circle', {
    cx: 0,
    cy: 0,
    r: 4.5,
    class: 'chart-dot-wpm',
    style: 'display:none',
  });
  svg.appendChild(crosshair);
  svg.appendChild(activeDot);

  const tooltip = document.createElement('div');
  tooltip.className = 'chart-tooltip hidden';

  const overlay = createSvgEl('rect', {
    x: pad.left,
    y: pad.top,
    width: plotW,
    height: plotH,
    fill: 'transparent',
    style: 'cursor: crosshair',
  });
  svg.appendChild(overlay);

  const showAtClientX = (clientX) => {
    const rect = svg.getBoundingClientRect();
    if (rect.width <= 0) return;
    const svgX = ((clientX - rect.left) / rect.width) * width;
    let nearestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < wpmPts.length; i++) {
      const dist = Math.abs(wpmPts[i].x - svgX);
      if (dist < bestDist) {
        bestDist = dist;
        nearestIdx = i;
      }
    }

    const pt = pointsData[nearestIdx];
    const coords = wpmPts[nearestIdx];
    crosshair.setAttribute('x1', coords.x.toFixed(1));
    crosshair.setAttribute('x2', coords.x.toFixed(1));
    crosshair.style.display = '';
    activeDot.setAttribute('cx', coords.x.toFixed(1));
    activeDot.setAttribute('cy', coords.y.toFixed(1));
    activeDot.style.display = '';

    tooltip.innerHTML = `
      <div class="chart-tt-sec">${pt.second}s</div>
      <div class="chart-tt-row"><span>WPM</span><strong>${pt.wpm}</strong></div>
      <div class="chart-tt-row"><span>Raw</span><strong>${pt.rawWpm}</strong></div>
      <div class="chart-tt-row"><span>Errors</span><strong>${pt.errors}</strong></div>
    `;
    tooltip.classList.remove('hidden');

    const pctX = (coords.x / width) * 100;
    tooltip.style.left = `${Math.min(84, Math.max(16, pctX))}%`;
  };

  overlay.addEventListener('mousemove', (e) => showAtClientX(e.clientX));
  overlay.addEventListener('touchmove', (e) => {
    if (e.touches[0]) showAtClientX(e.touches[0].clientX);
  }, { passive: true });
  overlay.addEventListener('mouseleave', () => {
    crosshair.style.display = 'none';
    activeDot.style.display = 'none';
    tooltip.classList.add('hidden');
  });

  container.appendChild(svg);
  container.appendChild(tooltip);
}

export function renderHistoryTrendChart(container, runs = []) {
  if (!container) return;
  container.innerHTML = '';

  const chrono = Array.isArray(runs) ? runs.slice(0, 30).reverse() : [];
  if (chrono.length < 2) {
    const note = document.createElement('p');
    note.className = 'empty-note';
    note.textContent = 'Complete at least 2 runs to view your speed trend.';
    container.appendChild(note);
    return;
  }

  const wpms = chrono.map((r) => Math.round(r.wpm || 0));
  const avgWpms = computeMovingAverage(wpms, 5);

  const width = 720;
  const height = 190;
  const pad = { top: 18, right: 20, bottom: 28, left: 46 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const maxWpm = Math.max(40, ...wpms, ...avgWpms);
  const yStep = maxWpm <= 60 ? 20 : maxWpm <= 140 ? 30 : 40;
  const yMax = Math.ceil((maxWpm * 1.12) / yStep) * yStep;

  const mapX = (idx) => pad.left + (idx / (chrono.length - 1)) * plotW;
  const mapY = (val) => {
    const clamped = Math.max(0, Math.min(yMax, val));
    return pad.top + plotH - (clamped / yMax) * plotH;
  };

  const svg = createSvgEl('svg', {
    class: 'wpm-chart-svg',
    viewBox: `0 0 ${width} ${height}`,
    role: 'img',
    'aria-label': 'Session speed trend over recent runs',
  });

  const defs = createSvgEl('defs');
  const grad = createSvgEl('linearGradient', {
    id: 'trend-area-grad',
    x1: '0',
    y1: '0',
    x2: '0',
    y2: '1',
  });
  grad.appendChild(createSvgEl('stop', { offset: '0%', 'stop-color': 'var(--accent)', 'stop-opacity': '0.20' }));
  grad.appendChild(createSvgEl('stop', { offset: '100%', 'stop-color': 'var(--accent)', 'stop-opacity': '0.01' }));
  defs.appendChild(grad);
  svg.appendChild(defs);

  // Horizontal grid lines
  const gridTicks = 3;
  for (let i = 0; i <= gridTicks; i++) {
    const val = Math.round((yMax / gridTicks) * i);
    const y = mapY(val);
    svg.appendChild(createSvgEl('line', {
      x1: pad.left,
      y1: y.toFixed(1),
      x2: width - pad.right,
      y2: y.toFixed(1),
      class: i === 0 ? 'chart-baseline' : 'chart-grid-line',
    }));
    const label = createSvgEl('text', {
      x: pad.left - 10,
      y: (y + 4).toFixed(1),
      'text-anchor': 'end',
      class: 'chart-axis-label',
    });
    label.textContent = String(val);
    svg.appendChild(label);
  }

  // X axis run markers
  const maxXLabels = Math.min(6, chrono.length);
  const stepIdx = Math.max(1, Math.floor((chrono.length - 1) / (maxXLabels - 1)));
  for (let i = 0; i < chrono.length; i += stepIdx) {
    const label = createSvgEl('text', {
      x: mapX(i).toFixed(1),
      y: height - 8,
      'text-anchor': 'middle',
      class: 'chart-axis-label',
    });
    label.textContent = `#${i + 1}`;
    svg.appendChild(label);
  }

  const wpmPts = wpms.map((val, idx) => ({ x: mapX(idx), y: mapY(val) }));
  const avgPts = avgWpms.map((val, idx) => ({ x: mapX(idx), y: mapY(val) }));

  const lineD = buildSmoothPath(wpmPts);
  const areaD = `${lineD} L ${wpmPts[wpmPts.length - 1].x.toFixed(1)} ${(pad.top + plotH).toFixed(1)} L ${wpmPts[0].x.toFixed(1)} ${(pad.top + plotH).toFixed(1)} Z`;
  svg.appendChild(createSvgEl('path', { d: areaD, fill: 'url(#trend-area-grad)' }));

  // Moving average curve
  svg.appendChild(createSvgEl('path', {
    d: buildSmoothPath(avgPts),
    class: 'chart-line-avg',
  }));

  // Main WPM line & dots
  svg.appendChild(createSvgEl('path', {
    d: lineD,
    class: 'chart-line-wpm',
  }));

  for (const pt of wpmPts) {
    svg.appendChild(createSvgEl('circle', {
      cx: pt.x.toFixed(1),
      cy: pt.y.toFixed(1),
      r: 3,
      class: 'chart-dot-wpm',
    }));
  }

  const crosshair = createSvgEl('line', {
    x1: 0,
    y1: pad.top,
    x2: 0,
    y2: pad.top + plotH,
    class: 'chart-crosshair',
    style: 'display:none',
  });
  const activeDot = createSvgEl('circle', {
    cx: 0,
    cy: 0,
    r: 5,
    class: 'chart-dot-wpm',
    style: 'display:none',
  });
  svg.appendChild(crosshair);
  svg.appendChild(activeDot);

  const tooltip = document.createElement('div');
  tooltip.className = 'chart-tooltip hidden';

  const overlay = createSvgEl('rect', {
    x: pad.left,
    y: pad.top,
    width: plotW,
    height: plotH,
    fill: 'transparent',
    style: 'cursor: crosshair',
  });
  svg.appendChild(overlay);

  const showAtClientX = (clientX) => {
    const rect = svg.getBoundingClientRect();
    if (rect.width <= 0) return;
    const svgX = ((clientX - rect.left) / rect.width) * width;
    let nearestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < wpmPts.length; i++) {
      const dist = Math.abs(wpmPts[i].x - svgX);
      if (dist < bestDist) {
        bestDist = dist;
        nearestIdx = i;
      }
    }

    const run = chrono[nearestIdx];
    const coords = wpmPts[nearestIdx];
    const avg = avgWpms[nearestIdx];

    crosshair.setAttribute('x1', coords.x.toFixed(1));
    crosshair.setAttribute('x2', coords.x.toFixed(1));
    crosshair.style.display = '';
    activeDot.setAttribute('cx', coords.x.toFixed(1));
    activeDot.setAttribute('cy', coords.y.toFixed(1));
    activeDot.style.display = '';

    const shortDate = new Date(run.timestamp).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
    });

    tooltip.innerHTML = '';
    const head = document.createElement('div');
    head.className = 'chart-tt-sec';
    head.textContent = `Run #${nearestIdx + 1} · ${shortDate}`;

    const rows = [
      ['WPM', String(Math.round(run.wpm || 0))],
      ['Avg (5)', String(avg)],
      ['Accuracy', `${(run.accuracy ?? 100).toFixed(1)}%`],
    ];
    tooltip.appendChild(head);
    for (const [k, v] of rows) {
      const rowEl = document.createElement('div');
      rowEl.className = 'chart-tt-row';
      const labelSpan = document.createElement('span');
      labelSpan.textContent = k;
      const valStrong = document.createElement('strong');
      valStrong.textContent = v;
      rowEl.append(labelSpan, valStrong);
      tooltip.appendChild(rowEl);
    }

    tooltip.classList.remove('hidden');
    const pctX = (coords.x / width) * 100;
    tooltip.style.left = `${Math.min(84, Math.max(16, pctX))}%`;
  };

  overlay.addEventListener('mousemove', (e) => showAtClientX(e.clientX));
  overlay.addEventListener('touchmove', (e) => {
    if (e.touches[0]) showAtClientX(e.touches[0].clientX);
  }, { passive: true });
  overlay.addEventListener('mouseleave', () => {
    crosshair.style.display = 'none';
    activeDot.style.display = 'none';
    tooltip.classList.add('hidden');
  });

  container.appendChild(svg);
  container.appendChild(tooltip);
}
