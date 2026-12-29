import { createMemo, For, JSX, Show } from 'solid-js';
import type { SessionRecord, TopicDefinition } from '../types';
import { getTopic } from '../curriculum';
import { formatClock, formatMinutes, levelInfo } from '../progress';
import { Icon } from './Icon';

interface Props {
  record: SessionRecord;
  learnerName: string;
  avatar: string;
  fluencySeconds: number;
  topic?: TopicDefinition;
  masteryBefore: number;
  masteryAfter: number;
  masteryLabel: string;
  onPracticeAgain: () => void;
  onDashboard: () => void;
}

const CONFETTI_COLORS = ['#14b8a6', '#fbbf24', '#fb7185', '#8b5cf6', '#38bdf8', '#4ade80'];

export function Summary(props: Props): JSX.Element {
  const accuracy = createMemo(() =>
    props.record.answered > 0 ? Math.round((props.record.correct / props.record.answered) * 100) : 0,
  );
  const avgSec = createMemo(() =>
    props.record.answered > 0 ? (props.record.totalMsOnAnswered / props.record.answered / 1000).toFixed(1) : '0.0',
  );
  const levelBefore = createMemo(() => levelInfo(props.masteryBefore));
  const levelAfter = createMemo(() => levelInfo(props.masteryAfter));
  const leveledUp = createMemo(() => levelAfter().level > levelBefore().level);
  const masteryGain = createMemo(() => Math.max(0, props.masteryAfter - props.masteryBefore));

  const heading = () => {
    if (accuracy() >= 90 && props.record.answered >= 5) return 'Amazing math power!';
    if (accuracy() >= 75) return 'Great practice session!';
    return 'Every try makes you stronger!';
  };

  const breakdownTopics = createMemo(() =>
    Object.entries(props.record.topicBreakdown)
      .sort((a, b) => b[1].answered - a[1].answered)
      .map(([id, stat]) => ({ topic: getTopic(id), ...stat })),
  );

  const confetti = Array.from({ length: 44 }, (_, i) => ({
    left: `${(i * 37 + 11) % 100}%`,
    delay: `${((i * 13) % 18) / 10}s`,
    duration: `${2.6 + ((i * 7) % 20) / 10}s`,
    color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
    rotate: `${(i * 53) % 360}deg`,
    round: i % 3 === 0,
  }));

  return (
    <div class="summary-page">
      <Show when={accuracy() >= 80 || props.record.stars >= 20}>
        <div class="confetti-layer" aria-hidden="true">
          <For each={confetti}>
            {(c) => (
              <span
                class={`confetti-piece ${c.round ? 'round' : ''}`}
                style={{
                  left: c.left,
                  'animation-delay': c.delay,
                  'animation-duration': c.duration,
                  background: c.color,
                  transform: `rotate(${c.rotate})`,
                }}
              />
            )}
          </For>
        </div>
      </Show>

      <main class="summary-shell">
        <div class="summary-hero-card card">
          <div class="summary-avatar-ring">{props.avatar}</div>
          <div class="summary-pill">
            <Icon name="trophy" size={16} color="#b45309" />
            {props.record.topicTitle} · Grade {props.record.grade}
          </div>
          <h1>{heading()}</h1>
          <p class="summary-sub">
            {props.learnerName} practiced for <strong>{formatMinutes(props.record.activeSeconds)}</strong> and earned{' '}
            <strong class="star-highlight">{props.record.stars} stars</strong>!
            <Show when={props.record.answered < 5}> Short session — every minute counts!</Show>
          </p>

          <div class="summary-star-banner">
            <div class="big-star-circle">
              <Icon name="star" size={38} color="#fff" />
            </div>
            <div class="big-star-count">+{props.record.stars}</div>
            <div class="big-star-label">stars collected</div>
          </div>

          <div class="summary-metrics-grid">
            <div class="summary-metric">
              <span class="metric-top green"><Icon name="target" size={22} /></span>
              <strong>{accuracy()}%</strong>
              <span>Accuracy</span>
              <small>{props.record.correct} of {props.record.answered} correct</small>
            </div>
            <div class="summary-metric">
              <span class="metric-top amber"><Icon name="flame" size={22} /></span>
              <strong>{props.record.bestStreak}</strong>
              <span>Best streak</span>
              <small>in a row</small>
            </div>
            <div class="summary-metric">
              <span class="metric-top teal"><Icon name="sparkles" size={22} /></span>
              <strong>{props.record.fluent}</strong>
              <span>Fluency stars</span>
              <small>answered within {props.fluencySeconds}s</small>
            </div>
            <div class="summary-metric">
              <span class="metric-top violet"><Icon name="clock" size={22} /></span>
              <strong>{avgSec()}s</strong>
              <span>Average pace</span>
              <small>{formatClock(props.record.activeSeconds)} practiced</small>
            </div>
          </div>

          <div class="summary-actions">
            <button class="btn btn-primary btn-lg btn-lip" onClick={props.onPracticeAgain}>
              <Icon name="refresh" size={20} /> Practice again
            </button>
            <button class="btn btn-outline btn-lg" onClick={props.onDashboard}>
              <Icon name="home" size={20} /> Back to dashboard
            </button>
          </div>
        </div>

        <div class="summary-secondary-grid">
          <div class="card summary-info-card">
            <div class="card-top-row">
              <h3>Mastery progress</h3>
              <span class="mastery-gain-pill">{masteryGain() > 0 ? `+${masteryGain()}%` : 'Keep going!'}</span>
            </div>
            <p class="muted-sm">{props.masteryLabel}</p>
            <div class="summary-level-row">
              <span class="level-pill-before">Level {levelBefore().level} · {levelBefore().title}</span>
              <Icon name="arrowRight" size={18} color="#64748b" />
              <span class="level-pill-after">Level {levelAfter().level} · {levelAfter().title}</span>
            </div>
            <div class="progress-track xl">
              <div class="progress-fill mastery-animated" style={{ width: `${props.masteryAfter}%` }} />
            </div>
            <div class="mastery-bar-labels">
              <span>{props.masteryAfter}% mastered</span>
              <span>5 levels to Champion</span>
            </div>
            <Show when={leveledUp()}>
              <div class="level-up-banner">
                <Icon name="sparkles" size={22} color="#7c3aed" />
                <div>
                  <strong>LEVEL UP! Level {levelAfter().level} unlocked</strong>
                  <span>You are now a {levelAfter().title}!</span>
                </div>
              </div>
            </Show>
          </div>

          <div class="card summary-info-card">
            <Show
              when={props.record.newlyMasteredFacts.length > 0}
              fallback={
                <>
                  <div class="card-top-row">
                    <h3>{props.topic || props.record.topicId !== 'daily-mix' ? 'Skills in this session' : 'Skills you mixed'}</h3>
                  </div>
                  <div class="skill-breakdown-list">
                    <For each={breakdownTopics().slice(0, 6)}>
                      {(b) => {
                        const pct = () => Math.round((b.correct / Math.max(1, b.answered)) * 100);
                        return (
                          <div class="skill-breakdown-row">
                            <span class="sb-icon" style={{ background: b.topic.softColor, color: b.topic.darkColor }}>
                              <Icon name={b.topic.icon} size={17} />
                            </span>
                            <span class="sb-name">{b.topic.shortTitle}</span>
                            <div class="sb-bar progress-track">
                              <div class="progress-fill" style={{ width: `${pct()}%`, background: b.topic.color }} />
                            </div>
                            <span class="sb-count">{b.correct}/{b.answered}</span>
                          </div>
                        );
                      }}
                    </For>
                  </div>
                </>
              }
            >
              <div class="card-top-row">
                <h3>New facts mastered! 🎉</h3>
                <span class="fact-new-count">{props.record.newlyMasteredFacts.length}</span>
              </div>
              <p class="muted-sm">These facts are now in your Fact Mastery Map:</p>
              <div class="mastered-fact-chips">
                <For each={props.record.newlyMasteredFacts.slice(0, 16)}>
                  {(label) => <span class="mastered-fact-chip"><Icon name="check" size={14} /> {label}</span>}
                </For>
                <Show when={props.record.newlyMasteredFacts.length > 16}>
                  <span class="mastered-fact-more">+{props.record.newlyMasteredFacts.length - 16} more</span>
                </Show>
              </div>
            </Show>
          </div>
        </div>

        <div class="card review-card">
          <div class="card-top-row">
            <h3>Question review</h3>
            <Show when={props.record.missed.length > 0}>
              <span class="muted-sm">Mistakes are how brains grow 🌱</span>
            </Show>
          </div>

          <Show
            when={props.record.missed.length > 0}
            fallback={
              <div class="perfect-banner">
                <span class="perfect-emoji">🌟</span>
                <div>
                  <strong>Zero misses — fantastic focus!</strong>
                  <p>You answered every question correctly. Ready for another round?</p>
                </div>
              </div>
            }
          >
            <div class="review-list">
              <For each={props.record.missed}>
                {(m) => (
                  <div class="review-item">
                    <div class="review-item-main">
                      <div class="review-q">
                        <Show when={m.mathText} fallback={<span class="review-q-text">{m.questionPrompt}</span>}>
                          <span class="review-equation">{m.mathText!.replace('□', m.answer)}</span>
                        </Show>
                      </div>
                      <div class="review-answers">
                        <span class="review-given">Your answer: <s>{m.given}</s></span>
                        <span class="review-correct">Correct: <strong>{m.answer}</strong></span>
                        <Show
                          when={m.resolved}
                          fallback={<span class="retry-badge later">Try again next time</span>}
                        >
                          <span class="retry-badge resolved"><Icon name="check" size={13} /> Solved on retry</span>
                        </Show>
                      </div>
                    </div>
                    <div class="review-tip"><Icon name="lightbulb" size={17} color="#d97706" /> <span>{m.tip}</span></div>
                  </div>
                )}
              </For>
            </div>
          </Show>
        </div>
      </main>
    </div>
  );
}
