import { createEffect, createMemo, For, JSX, onCleanup, Show } from 'solid-js';
import type { FactStat, TopicDefinition } from '../types';
import { Icon } from './Icon';

interface Props {
  topic: TopicDefinition;
  facts: Record<string, FactStat>;
  onClose: () => void;
  onPracticeFacts: (pairs: Array<[number, number]>, label: string) => void;
  onBackToTopic?: () => void;
}

export function FactMatrix(props: Props): JSX.Element {
  const grid = () => props.topic.factGrid!;

  createEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') props.onClose();
    };
    window.addEventListener('keydown', handler);
    onCleanup(() => window.removeEventListener('keydown', handler));
  });

  const getStat = (r: number, c: number): FactStat | undefined =>
    props.facts[`${props.topic.id}:${grid().makeFactKey(r, c)}`];

  const cellsInfo = createMemo(() => {
    const g = grid();
    let mastered = 0;
    let practicing = 0;
    const focusCandidates: Array<{ r: number; c: number; priority: number; lastSeenAt: number }> = [];
    for (const r of g.rows) {
      for (const c of g.cols) {
        if (!g.hasCell(r, c)) continue;
        const s = getStat(r, c);
        if (s?.mastered) mastered++;
        else if (s && s.seen > 0) practicing++;
        const priority = s?.mastered && s.needsReview ? 0 : !s?.mastered && s && s.seen > 0 ? 1 : s?.mastered ? 4 : 2;
        focusCandidates.push({ r, c, priority, lastSeenAt: s?.lastSeenAt ?? 0 });
      }
    }
    focusCandidates.sort((a, b) => a.priority - b.priority || a.lastSeenAt - b.lastSeenAt);
    return {
      mastered,
      practicing,
      total: g.totalCells,
      suggested: focusCandidates.slice(0, 24),
    };
  });

  const opSymbol = () => (props.topic.category === 'subtraction' ? '−' : props.topic.category === 'multiplication' ? '×' : '+');

  const fullEquation = (r: number, c: number) => {
    const symbol = props.topic.category === 'subtraction' ? '−' : props.topic.category === 'multiplication' ? '×' : '+';
    const ans = props.topic.category === 'subtraction' ? r - c : props.topic.category === 'multiplication' ? r * c : r + c;
    return `${r} ${symbol} ${c} = ${ans}`;
  };

  const practiceSuggested = () => {
    const pairs = cellsInfo().suggested.map(({ r, c }) => [r, c] as [number, number]);
    props.onPracticeFacts(pairs, `${cellsInfo().suggested.length} focus facts`);
  };

  return (
    <div
      class="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`${props.topic.title} fact mastery map`}
      onClick={(e) => {
        if (e.target === e.currentTarget) props.onClose();
      }}
    >
      <div class="modal-card fact-matrix-modal">
        <div class="modal-head">
          <div class="modal-head-title">
            <div class="topic-icon-badge sm" style={{ background: props.topic.softColor, color: props.topic.darkColor }}>
              <Icon name="grid" size={24} />
            </div>
            <div>
              <div class="eyebrow" style={{ color: props.topic.darkColor }}>
                Fact Mastery Map · Grade {props.topic.grade}
              </div>
              <h2>{props.topic.shortTitle}</h2>
            </div>
          </div>
          <button class="icon-btn" onClick={props.onClose} aria-label="Close fact map">
            <Icon name="x" />
          </button>
        </div>

        <div class="fact-summary-banner" style={{ background: props.topic.softColor }}>
          <div class="fact-summary-numbers">
            <div>
              <strong class="fact-big-num" style={{ color: props.topic.darkColor }}>
                {cellsInfo().mastered}
              </strong>
              <span class="fact-sub">of {cellsInfo().total} facts mastered</span>
            </div>
            <div class="fact-summary-side">
              <span>{cellsInfo().practicing} learning</span>
              <span>·</span>
              <span>{cellsInfo().total - cellsInfo().mastered - cellsInfo().practicing} not tried yet</span>
            </div>
          </div>
          <div class="progress-track large">
            <div
              class="progress-fill"
              style={{
                width: `${Math.round((cellsInfo().mastered / Math.max(1, cellsInfo().total)) * 100)}%`,
                background: props.topic.color,
              }}
            />
          </div>
        </div>

        <div class="fact-legend">
          <span><i class="legend-dot mastered" /> Mastered</span>
          <span><i class="legend-dot review" /> Review</span>
          <span><i class="legend-dot learning" /> Practicing</span>
          <span><i class="legend-dot new" /> Not tried</span>
        </div>

        <p class="muted-sm fact-explainer">
          A fact becomes <strong>Mastered</strong> after 3 correct answers in a row within the fluency time (or 7 fast answers total), without hints. It stays mastered!
        </p>

        <div class="fact-grid-scroll">
          <div
            class="fact-grid"
            style={{ 'grid-template-columns': `34px repeat(${grid().cols.length}, minmax(40px, 1fr))` }}
          >
            <div class="fact-head-cell corner">{opSymbol()}</div>
            <For each={grid().cols}>
              {(c) => <div class="fact-head-cell">{c}</div>}
            </For>
            <For each={grid().rows}>
              {(r) => (
                <>
                  <div class="fact-head-cell row-head">{r}</div>
                  <For each={grid().cols}>
                    {(c) => {
                      const active = () => grid().hasCell(r, c);
                      const stat = () => getStat(r, c);
                      const cls = () => {
                        if (!active()) return 'na';
                        const s = stat();
                        if (s?.mastered) return s.needsReview ? 'mastered review' : 'mastered';
                        if (s && s.seen > 0) return 'learning';
                        return 'new';
                      };
                      return (
                        <div
                          class={`fact-cell ${cls()}`}
                          title={active() ? `${fullEquation(r, c)} · ${
                            stat()?.mastered
                              ? stat()?.needsReview ? 'Mastered — review suggested' : 'Mastered'
                              : stat()?.seen ? 'Practicing' : 'Not tried yet'
                          }` : 'Not part of this skill'}
                        >
                          {active() ? grid().cellLabel(r, c) : '·'}
                        </div>
                      );
                    }}
                  </For>
                </>
              )}
            </For>
          </div>
        </div>

        <div class="fact-focus-footer">
          <div class="fact-focus-info">
            <Icon name="target" size={22} color={props.topic.darkColor} />
            <div>
              <strong>Smart focus practice</strong>
              <span>We will pick questions that need the most work.</span>
            </div>
          </div>
          <div class="modal-actions-row">
            <Show when={props.onBackToTopic}>
              <button class="btn btn-ghost" onClick={props.onBackToTopic}>
                Back
              </button>
            </Show>
            <button class="btn btn-primary" style={{ background: props.topic.accentShadow }} onClick={practiceSuggested}>
              Practice focus facts <Icon name="arrowRight" size={19} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
