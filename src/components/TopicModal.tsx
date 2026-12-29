import { createEffect, For, JSX, onCleanup, Show } from 'solid-js';
import type { FactStat, TopicDefinition, TopicProgress } from '../types';
import { Icon } from './Icon';
import { levelInfo } from '../progress';

interface Props {
  topic: TopicDefinition;
  progress?: TopicProgress;
  mastery: number;
  fluencySeconds: number;
  defaultDuration: number;
  facts: Record<string, FactStat>;
  onClose: () => void;
  onDurationChange: (seconds: number) => void;
  onStart: (opts: { durationSeconds: number; focusPairs?: Array<[number, number]>; focusLabel?: string }) => void;
  onOpenFacts: () => void;
}

const DURATION_OPTIONS = [
  { seconds: 60, title: '1-Minute Sprint', subtitle: 'Quick warm-up', tag: 'FAST' },
  { seconds: 180, title: '3-Minute Practice', subtitle: 'Builds lasting fluency', tag: 'RECOMMENDED' },
  { seconds: 300, title: '5-Minute Deep Dive', subtitle: 'Extra mastery time', tag: 'DEEP' },
];

export function TopicModal(props: Props): JSX.Element {
  const duration = () => props.defaultDuration;
  const level = () => levelInfo(props.mastery);

  const factStats = () => {
    const g = props.topic.factGrid;
    if (!g) return null;
    let mastered = 0;
    const unmasteredPairs: Array<[number, number]> = [];
    for (const r of g.rows) {
      for (const c of g.cols) {
        if (!g.hasCell(r, c)) continue;
        const s = props.facts[`${props.topic.id}:${g.makeFactKey(r, c)}`];
        if (s?.mastered) mastered++;
        else unmasteredPairs.push([r, c]);
      }
    }
    return { total: g.totalCells, mastered, unmasteredPairs };
  };

  createEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') props.onClose();
    };
    window.addEventListener('keydown', handler);
    onCleanup(() => window.removeEventListener('keydown', handler));
  });

  const handleStart = () => {
    props.onStart({ durationSeconds: duration() });
  };

  const practiceUnmastered = () => {
    const fs = factStats();
    if (!fs || fs.unmasteredPairs.length === 0) return;
    props.onStart({
      durationSeconds: duration(),
      focusPairs: fs.unmasteredPairs,
      focusLabel: 'Unmastered facts',
    });
  };

  return (
    <div
      class="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`${props.topic.title} practice setup`}
      onClick={(e) => {
        if (e.target === e.currentTarget) props.onClose();
      }}
    >
      <div class="modal-card topic-modal">
        <div class="modal-head">
          <div class="modal-head-title">
            <div class="topic-icon-badge" style={{ background: props.topic.softColor, color: props.topic.darkColor }}>
              <Icon name={props.topic.icon} size={28} />
            </div>
            <div>
              <div class="eyebrow" style={{ color: props.topic.darkColor }}>
                Grade {props.topic.grade} · {props.topic.categoryLabel}
              </div>
              <h2>{props.topic.title}</h2>
            </div>
          </div>
          <button class="icon-btn" onClick={props.onClose} aria-label="Close">
            <Icon name="x" />
          </button>
        </div>

        <p class="topic-modal-desc">{props.topic.longDescription}</p>

        <div class="topic-mastery-strip">
          <div class="mastery-level-pill" style={{ background: props.topic.softColor, color: props.topic.darkColor }}>
            <Icon name="award" size={18} /> Level {level().level} · {level().title}
          </div>
          <div class="topic-mastery-bar-wrap">
            <div class="progress-track">
              <div class="progress-fill" style={{ width: `${props.mastery}%`, background: props.topic.color }} />
            </div>
            <span class="mastery-pct">{props.mastery}%</span>
          </div>
          <span class="infinite-pill" title="Questions are generated fresh, so you never run out">∞ questions</span>
        </div>

        <div class="sample-question-box" style={{ 'border-color': props.topic.softColor, background: props.topic.softColor }}>
          <span class="sample-label">Sample question</span>
          <div class="sample-equation" style={{ color: props.topic.darkColor }}>{props.topic.sample}</div>
        </div>

        <div class="setup-section">
          <div class="setup-label">
            <Icon name="clock" size={19} /> How much time do you have?
          </div>
          <div class="duration-options">
            <For each={DURATION_OPTIONS}>
              {(opt) => (
                <button
                  type="button"
                  class={`duration-option ${duration() === opt.seconds ? 'selected' : ''}`}
                  style={
                    duration() === opt.seconds
                      ? { 'border-color': props.topic.color, background: props.topic.softColor }
                      : undefined
                  }
                  onClick={() => props.onDurationChange(opt.seconds)}
                >
                  <span class={`duration-tag ${opt.tag === 'RECOMMENDED' ? 'recommended' : ''}`}>{opt.tag}</span>
                  <strong>{opt.seconds}s</strong>
                  <span class="duration-title">{opt.title.split(' ').slice(1).join(' ')}</span>
                  <small>{opt.subtitle}</small>
                </button>
              )}
            </For>
          </div>
        </div>

        <div class="level-path-box">
          <div class="setup-label">
            <Icon name="steps" size={19} /> Adaptive levels inside every session
          </div>
          <div class="level-path-grid">
            <For each={[1, 2, 3] as const}>
              {(b) => (
                <div class="level-path-item">
                  <strong style={{ color: props.topic.darkColor }}>{b}. {props.topic.bandNames[b - 1]}</strong>
                  <span>{props.topic.bandDescriptions[b - 1]}</span>
                </div>
              )}
            </For>
          </div>
        </div>

        <Show when={props.topic.factGrid && factStats()}>
          <div class="fact-map-promo">
            <div class="fact-map-promo-left">
              <div class="fact-map-mini-title">
                <Icon name="grid" size={20} color={props.topic.darkColor} />
                <strong>Fact Mastery Map</strong>
              </div>
              <p>
                <strong>{factStats()!.mastered}</strong> of {factStats()!.total} facts mastered. Missed questions come back for a second try!
              </p>
            </div>
            <div class="fact-map-promo-actions">
              <button type="button" class="btn btn-small btn-outline" onClick={props.onOpenFacts}>
                View map
              </button>
              <Show when={factStats()!.unmasteredPairs.length > 0}>
                <button type="button" class="btn btn-small btn-soft" style={{ color: props.topic.darkColor, background: props.topic.softColor }} onClick={practiceUnmastered}>
                  Practice unmastered
                </button>
              </Show>
            </div>
          </div>
        </Show>

        <div class="fluency-note">
          <Icon name="star" size={18} color="#d97706" />
          <span>
            <strong>Fluency star:</strong> answer correctly within <strong>{props.fluencySeconds}s</strong> without a hint. The session countdown keeps going — no pressure per question!
          </span>
        </div>

        <div class="modal-footer-actions">
          <button type="button" class="btn btn-ghost" onClick={props.onClose}>
            Not now
          </button>
          <button
            type="button"
            class="btn btn-lg btn-lip"
            style={{ background: props.topic.accentShadow, color: '#fff' }}
            onClick={handleStart}
          >
            <Icon name="play" size={20} /> Start {Math.round(duration() / 60) === duration() / 60 ? `${duration() / 60} min` : `${duration()}s`} practice
          </button>
        </div>
      </div>
    </div>
  );
}
