import { createUniqueId, For, JSX, Show } from 'solid-js';
import type { VisualSpec } from '../types';

interface Props {
  visual: VisualSpec;
  compact?: boolean;
}

export function VisualModel(props: Props): JSX.Element {
  const uid = createUniqueId();

  const renderTenFrame = (v: Extract<VisualSpec, { kind: 'tenFrame' }>) => {
    const totalItems = v.mode === 'subtract' ? Math.max(v.a, 1) : Math.min(20, v.a + v.b);
    const frames = Math.max(1, Math.ceil(totalItems / 10));
    const cells: Array<{ idx: number; state: 'first' | 'second' | 'taken' | 'empty' }> = [];
    for (let i = 0; i < frames * 10; i++) {
      let state: 'first' | 'second' | 'taken' | 'empty' = 'empty';
      if (v.mode === 'subtract') {
        if (i < v.a - v.b) state = 'first';
        else if (i < v.a) state = 'taken';
      } else {
        if (i < v.a) state = 'first';
        else if (i < v.a + v.b) state = 'second';
      }
      cells.push({ idx: i, state });
    }

    return (
      <div class="vm-section">
        <div class="vm-tenframes">
          <For each={Array.from({ length: frames })}>
            {(_, fIdx) => (
              <div class="vm-tenframe">
                <For each={cells.slice(fIdx() * 10, fIdx() * 10 + 10)}>
                  {(cell) => (
                    <div class={`vm-dot-cell ${cell.state}`}>
                      <Show when={cell.state !== 'empty'}>
                        <div class="vm-dot">
                          <Show when={cell.state === 'taken'}>
                            <span class="vm-cross">×</span>
                          </Show>
                        </div>
                      </Show>
                    </div>
                  )}
                </For>
              </div>
            )}
          </For>
        </div>
        <div class="vm-legend">
          <span class="vm-legend-item">
            <i class="vm-swatch first" />
            {v.mode === 'subtract' ? 'Counters left to count' : `First group (${v.a})`}
          </span>
          <span class="vm-legend-item">
            <i class={`vm-swatch ${v.mode === 'subtract' ? 'taken' : 'second'}`} />
            {v.mode === 'subtract' ? `Crossed out (${v.b})` : `Second group (${v.b})`}
          </span>
        </div>
      </div>
    );
  };

  const renderBlocks = (v: Extract<VisualSpec, { kind: 'blocks' }>) => {
    const patternId = `flat-${uid}`;
    return (
      <div class="vm-section">
        <div class="vm-blocks-row">
          <Show when={v.hundreds > 0}>
            <div class="vm-block-group">
              <div class="vm-flats">
                <For each={Array.from({ length: Math.min(10, v.hundreds) })}>
                  {() => (
                    <svg class="vm-flat" viewBox="0 0 50 50" aria-hidden="true">
                      <defs>
                        <pattern id={patternId} width="5" height="5" patternUnits="userSpaceOnUse">
                          <rect width="5" height="5" fill="#fde68a" />
                          <path d="M5 0H0V5" fill="none" stroke="#d97706" stroke-width="0.6" />
                        </pattern>
                      </defs>
                      <rect x="1" y="1" width="48" height="48" rx="3" fill={`url(#${patternId})`} stroke="#d97706" stroke-width="2" />
                    </svg>
                  )}
                </For>
              </div>
              <span class="vm-group-label hundreds">Hundreds</span>
            </div>
          </Show>
          <Show when={v.tens > 0}>
            <div class="vm-block-group">
              <div class="vm-rods">
                <For each={Array.from({ length: Math.min(12, v.tens) })}>
                  {() => (
                    <svg class="vm-rod" viewBox="0 0 14 68" aria-hidden="true">
                      <rect x="1" y="1" width="12" height="66" rx="2" fill="#99f6e4" stroke="#0d9488" stroke-width="1.6" />
                      <For each={Array.from({ length: 9 })}>
                        {(_, i) => <line x1="2" y1={(i() + 1) * 6.8} x2="12" y2={(i() + 1) * 6.8} stroke="#0d9488" stroke-width="0.9" />}
                      </For>
                    </svg>
                  )}
                </For>
              </div>
              <span class="vm-group-label tens">Tens</span>
            </div>
          </Show>
          <Show when={v.ones > 0}>
            <div class="vm-block-group">
              <div class="vm-ones">
                <For each={Array.from({ length: Math.min(20, v.ones) })}>
                  {() => <div class="vm-cube" />}
                </For>
              </div>
              <span class="vm-group-label ones">Ones</span>
            </div>
          </Show>
          <Show when={v.hundreds === 0 && v.tens === 0 && v.ones === 0}>
            <div class="vm-zero-model">0 — nothing in this group yet!</div>
          </Show>
        </div>
        <p class="vm-caption">Count each group of blocks, then put the place values together.</p>
      </div>
    );
  };

  const renderArray = (v: Extract<VisualSpec, { kind: 'array' }>) => (
    <div class="vm-section">
      <div class="vm-array-wrap">
        <div class="vm-array-top-label">{v.cols} in each row</div>
        <div class="vm-array-body">
          <div class="vm-array-side-label">{v.rows} rows</div>
          <div class="vm-array" style={{ 'grid-template-columns': `repeat(${Math.min(12, v.cols)}, 1fr)` }}>
            <For each={Array.from({ length: Math.min(120, v.rows * v.cols) })}>
              {() => <div class="vm-array-dot" />}
            </For>
          </div>
        </div>
      </div>
    </div>
  );

  const renderNumberLine = (v: Extract<VisualSpec, { kind: 'numberLine' }>) => {
    const end = v.start + v.step * Math.max(1, v.hops);
    const lo = Math.min(v.start, end);
    const hi = Math.max(v.start, end);
    const span = Math.max(8, hi - lo);
    const pad = Math.max(2, span * 0.22);
    const minVal = Math.max(0, lo - pad);
    const maxVal = hi + pad;
    const rawStep = (maxVal - minVal) / 6;
    const niceSteps = [1, 2, 5, 10, 20, 25, 50, 100, 200];
    const tickStep = niceSteps.find((s) => s >= rawStep) ?? 500;
    const firstTick = Math.ceil(minVal / tickStep) * tickStep;
    const ticks: number[] = [];
    for (let t = firstTick; t <= maxVal && ticks.length < 14; t += tickStep) ticks.push(t);
    const x = (val: number) => 44 + ((val - minVal) / (maxVal - minVal)) * 472;

    const hops = Array.from({ length: Math.max(1, v.hops) }, (_, i) => ({
      from: v.start + v.step * i,
      to: v.start + v.step * (i + 1),
    }));

    return (
      <div class="vm-section">
        <svg class="vm-numberline" viewBox="0 0 560 142" role="img" aria-label="Number line hint">
          <line x1="30" y1="102" x2="530" y2="102" stroke="#64748b" stroke-width="3" stroke-linecap="round" />
          <path d="M524 96l10 6-10 6" fill="none" stroke="#64748b" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />
          <For each={ticks}>
            {(t) => (
              <g>
                <line x1={x(t)} y1="94" x2={x(t)} y2="110" stroke="#64748b" stroke-width="2.5" />
                <text x={x(t)} y="128" text-anchor="middle" font-size="14" font-weight="700" fill="#475569">
                  {t}
                </text>
              </g>
            )}
          </For>
          <circle cx={x(v.start)} cy="102" r="7" fill="#0d9488" />
          <rect x="36" y="8" width="112" height="24" rx="12" fill="#ccfbf1" />
          <text x="92" y="25" text-anchor="middle" font-size="13" font-weight="800" fill="#0f766e">
            Start at {v.start}
          </text>
          <For each={hops}>
            {(h, idx) => {
              const x1 = x(h.from);
              const x2 = x(h.to);
              const mid = (x1 + x2) / 2;
              const lift = Math.max(22, Math.abs(x2 - x1) * 0.42);
              const arcY = 82 - lift;
              return (
                <g>
                  <path
                    d={`M ${x1} 96 Q ${mid} ${arcY - 18} ${x2} 96`}
                    fill="none"
                    stroke={idx() === 0 ? '#f59e0b' : '#fb923c'}
                    stroke-width="3"
                    stroke-dasharray="5 4"
                  />
                  <rect x={mid - 24} y={arcY - 24} width="48" height="22" rx="11" fill="#fffbeb" stroke="#fbbf24" stroke-width="1.5" />
                  <text x={mid} y={arcY - 8} text-anchor="middle" font-size="13" font-weight="800" fill="#92400e">
                    {v.step > 0 ? `+${v.step}` : `${v.step}`}
                  </text>
                </g>
              );
            }}
          </For>
        </svg>
      </div>
    );
  };

  const renderCompareBars = (v: Extract<VisualSpec, { kind: 'compareBars' }>) => {
    const max = Math.max(v.a, v.b, 1);
    return (
      <div class="vm-section">
        <div class="vm-bars">
          <div class="vm-bar-row">
            <span class="vm-bar-label">{v.a}</span>
            <div class="vm-bar-track">
              <div class="vm-bar fill-a" style={{ width: `${(v.a / max) * 100}%` }} />
            </div>
          </div>
          <div class="vm-bar-row">
            <span class="vm-bar-label">{v.b}</span>
            <div class="vm-bar-track">
              <div class="vm-bar fill-b" style={{ width: `${(v.b / max) * 100}%` }} />
            </div>
          </div>
        </div>
        <p class="vm-caption">Look at the difference between the two bars — how much longer is the top one?</p>
      </div>
    );
  };

  const renderGroups = (v: Extract<VisualSpec, { kind: 'groups' }>) => (
    <div class="vm-section">
      <div class="vm-groups-row">
        <For each={Array.from({ length: v.groups })}>
          {(_, gIdx) => (
            <div class="vm-group-circle">
              <span class="vm-group-num">{gIdx() + 1}</span>
              <div class="vm-group-dots">
                <For each={Array.from({ length: v.perGroup })}>
                  {() => <div class="vm-array-dot" />}
                </For>
              </div>
            </div>
          )}
        </For>
      </div>
      <p class="vm-caption">{v.groups} equal groups of {v.perGroup}.</p>
    </div>
  );

  return (
    <div class={`visual-model ${props.compact ? 'compact' : ''}`}>
      {props.visual.kind === 'tenFrame' && renderTenFrame(props.visual)}
      {props.visual.kind === 'blocks' && renderBlocks(props.visual)}
      {props.visual.kind === 'array' && renderArray(props.visual)}
      {props.visual.kind === 'numberLine' && renderNumberLine(props.visual)}
      {props.visual.kind === 'compareBars' && renderCompareBars(props.visual)}
      {props.visual.kind === 'groups' && renderGroups(props.visual)}
    </div>
  );
}
