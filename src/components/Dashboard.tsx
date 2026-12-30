import { createEffect, createMemo, createSignal, For, JSX, Show } from 'solid-js';
import type { FactStat, Grade, Learner, SessionRecord, TopicCategory, TopicProgress } from '../types';
import { TOPICS_BY_GRADE, getTopic } from '../curriculum';
import {
  avatarBg,
  computeDayStreak,
  formatClock,
  formatMinutes,
  gradeMastery,
  levelInfo,
  masteredFactCount,
  recentSessionsForLearner,
  relativeDayLabel,
  todayActiveSeconds,
  topicMastery,
  totalStars,
} from '../progress';
import { BrandMark, Icon } from './Icon';
import { InstallButton } from './InstallButton';

interface Props {
  learner: Learner;
  grade: Grade;
  progressMap: Record<string, TopicProgress>;
  factsMap: Record<string, FactStat>;
  sessions: SessionRecord[];
  sessionSeconds: number;
  soundEnabled: boolean;
  onGradeChange: (grade: Grade) => void;
  onSessionDurationChange: (seconds: number) => void;
  onOpenTopic: (topicId: string) => void;
  onOpenFacts: (topicId: string) => void;
  onStartMix: () => void;
  onOpenParent: (tab?: 'progress' | 'settings' | 'profiles') => void;
  onSwitchLearner: () => void;
  onToggleSound: () => void;
}

type FilterKey = 'all' | TopicCategory;

export function Dashboard(props: Props): JSX.Element {
  const [filter, setFilter] = createSignal<FilterKey>('all');

  createEffect(() => {
    props.grade;
    setFilter('all');
  });

  const topics = createMemo(() => TOPICS_BY_GRADE[props.grade]);
  const filteredTopics = createMemo(() => {
    if (filter() === 'all') return topics();
    return topics().filter((t) => t.category === filter());
  });

  const mySessions = createMemo(() => props.sessions.filter((s) => s.learnerId === props.learner.id));
  const recent = createMemo(() => recentSessionsForLearner(mySessions(), props.learner.id, 5));
  const todaySec = createMemo(() => todayActiveSeconds(mySessions(), props.learner.id));
  const goalSec = createMemo(() => props.learner.dailyGoalMinutes * 60);
  const goalPct = createMemo(() => Math.min(100, Math.round((todaySec() / goalSec()) * 100)));
  const streak = createMemo(() => computeDayStreak(mySessions(), props.learner.id));
  const stars = createMemo(() => totalStars(mySessions(), props.learner.id));
  const mastered = createMemo(() => masteredFactCount(props.factsMap));
  const gMastery = createMemo(() => gradeMastery(props.progressMap, props.grade));

  const ringRadius = 50;
  const circumference = 2 * Math.PI * ringRadius;
  const dashOffset = () => circumference * (1 - goalPct() / 100);

  const filters = createMemo(() => {
    const list: Array<{ key: FilterKey; label: string }> = [
      { key: 'all', label: 'All topics' },
      { key: 'addition', label: 'Addition' },
      { key: 'subtraction', label: 'Subtraction' },
      { key: 'number-sense', label: 'Number sense' },
    ];
    if (props.grade === 2) {
      list.push({ key: 'multiplication', label: 'Multiplication' });
      list.push({ key: 'word-problems', label: 'Word problems' });
    }
    return list;
  });

  const firstName = () => props.learner.name.split(' ')[0];
  const mixMinutesLabel = () => (props.sessionSeconds / 60 === Math.round(props.sessionSeconds / 60) ? `${props.sessionSeconds / 60} min` : `${props.sessionSeconds}s`);

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  };

  const milestones = createMemo(() => [
    { title: 'First Fact!', desc: 'Master 1 math fact', done: mastered() >= 1, progress: `${Math.min(1, mastered())}/1`, icon: 'sparkles' as const },
    { title: '3-Day Streak', desc: 'Practice 3 days in a row', done: streak().days >= 3, progress: `${Math.min(3, streak().days)}/3 days`, icon: 'flame' as const },
    { title: 'Star Collector', desc: 'Earn 100 stars', done: stars() >= 100, progress: `${Math.min(100, stars())}/100`, icon: 'star' as const },
    { title: `Grade ${props.grade} Pro`, desc: 'Reach 50% grade mastery', done: gMastery() >= 50, progress: `${gMastery()}%`, icon: 'trophy' as const },
  ]);

  return (
    <div class="app-shell">
      <header class="topbar">
        <div class="topbar-inner">
          <div class="topbar-left">
            <div class="brand-lockup sm">
              <BrandMark size={40} />
              <div>
                <div class="brand-word sm">
                  stx<span>math</span>
                </div>
                <div class="brand-byline">stxedu learning hub</div>
              </div>
            </div>
            <div class="subject-nav" aria-label="Subjects">
              <span class="subject-tab active">Math</span>
              <span class="subject-tab soon" title="Coming in a future update of stxedu">
                Reading <em>soon</em>
              </span>
              <span class="subject-tab soon" title="Coming in a future update of stxedu">
                Science <em>soon</em>
              </span>
            </div>
          </div>

          <div class="topbar-right">
            <button
              class="icon-btn bordered"
              onClick={props.onToggleSound}
              title={props.soundEnabled ? 'Turn sound off' : 'Turn sound on'}
              aria-label={props.soundEnabled ? 'Turn sound off' : 'Turn sound on'}
            >
              <Show when={props.soundEnabled} fallback={<SoundOffIcon />}>
                <Icon name="volume" size={20} />
              </Show>
            </button>
            <InstallButton />
            <button class="btn btn-ghost btn-parent" onClick={() => props.onOpenParent('progress')}>
              <Icon name="chart" size={18} /> Grown-ups
            </button>
            <button class="profile-chip" onClick={props.onSwitchLearner} title="Switch or add learner">
              <span class="profile-chip-avatar" style={{ background: avatarBg(props.learner.avatar) }}>
                {props.learner.avatar}
              </span>
              <span class="profile-chip-text">
                <strong>{props.learner.name}</strong>
                <small>Grade {props.grade} · Switch</small>
              </span>
              <Icon name="chevronDown" size={16} color="#64748b" />
            </button>
          </div>
        </div>
      </header>

      <main class="dashboard-main">
        <div class="dash-controls-row">
          <div>
            <h1 class="dash-greeting">
              {greeting()}, {firstName()}! <span class="wave-emoji">👋</span>
            </h1>
            <p class="dash-subtitle">Short, focused practice today builds big math muscles tomorrow.</p>
          </div>
          <div class="controls-right">
            <div class="segmented-control" role="group" aria-label="Grade">
              <button
                class={props.grade === 1 ? 'active grade1-active' : ''}
                onClick={() => props.onGradeChange(1)}
                aria-pressed={props.grade === 1}
              >
                Grade 1
              </button>
              <button
                class={props.grade === 2 ? 'active grade2-active' : ''}
                onClick={() => props.onGradeChange(2)}
                aria-pressed={props.grade === 2}
              >
                Grade 2
              </button>
            </div>
            <div class="duration-control-wrap">
              <span class="duration-control-label"><Icon name="clock" size={15} /> Session</span>
              <div class="segmented-control small" role="group" aria-label="Default session time">
                <For each={[60, 180, 300]}>
                  {(sec) => (
                    <button
                      class={props.sessionSeconds === sec ? 'active' : ''}
                      onClick={() => props.onSessionDurationChange(sec)}
                      aria-pressed={props.sessionSeconds === sec}
                    >
                      {sec / 60}m
                    </button>
                  )}
                </For>
              </div>
            </div>
          </div>
        </div>

        <section class="hero-grid">
          <div class="mix-hero-card">
            <div class="mix-decoration deco-1">+</div>
            <div class="mix-decoration deco-2">×</div>
            <div class="mix-decoration deco-3">=</div>
            <div class="mix-hero-content">
              <div class="mix-badge">
                <Icon name="sparkles" size={15} /> DAILY MIX · GRADE {props.grade}
              </div>
              <h2>One {mixMinutesLabel()} mix, all the right skills.</h2>
              <p>
                We blend {props.grade === 1 ? 'addition, subtraction, place value, and number bonds' : 'addition, subtraction, place value, skip counting, and more'} — focusing on the skills you’re still learning.
              </p>
              <div class="mix-skill-chips">
                <For each={topics().slice(0, 4)}>
                  {(t) => <span>{t.shortTitle}</span>}
                </For>
                <span>+ more</span>
              </div>
              <div class="mix-hero-actions">
                <button class="btn btn-white btn-lg btn-lip-white" onClick={props.onStartMix}>
                  <Icon name="play" size={20} /> Start Daily Mix
                </button>
                <span class="mix-time-note"><Icon name="clock" size={15} /> {mixMinutesLabel()} countdown</span>
              </div>
            </div>
            <div class="mix-hero-art" aria-hidden="true">
              <div class="art-circle">
                <div class="art-grade">G{props.grade}</div>
                <div class="art-tiles">
                  <span class="tile t1">{props.grade === 1 ? '7+5' : '6×4'}</span>
                  <span class="tile t2">★</span>
                  <span class="tile t3">{props.grade === 1 ? '12−4' : '36+8'}</span>
                </div>
              </div>
            </div>
          </div>

          <div class="daily-goal-card card">
            <div class="card-top-row">
              <h3>Today’s goal</h3>
              <button class="text-btn small" onClick={() => props.onOpenParent('settings')}>Edit</button>
            </div>
            <div class="goal-ring-wrap">
              <svg class="goal-ring" viewBox="0 0 124 124" aria-label={`${goalPct()} percent of today's goal completed`}>
                <circle cx="62" cy="62" r={ringRadius} fill="none" stroke="#eef2f6" stroke-width="11" />
                <circle
                  cx="62"
                  cy="62"
                  r={ringRadius}
                  fill="none"
                  stroke={goalPct() >= 100 ? '#22c55e' : '#0d9488'}
                  stroke-width="11"
                  stroke-linecap="round"
                  stroke-dasharray={String(circumference)}
                  stroke-dashoffset={String(dashOffset())}
                  transform="rotate(-90 62 62)"
                  class="ring-progress"
                />
              </svg>
              <div class="goal-ring-center">
                <strong>{Math.floor(todaySec() / 60)}</strong>
                <span>/ {props.learner.dailyGoalMinutes} min</span>
              </div>
            </div>
            <div class="goal-status">
              <Show
                when={goalPct() >= 100}
                fallback={
                  <p>
                    <strong>{props.learner.dailyGoalMinutes - Math.floor(todaySec() / 60)} min</strong> left to hit today’s goal. You’ve got this!
                  </p>
                }
              >
                <p class="goal-complete-text"><Icon name="check" size={16} /> Daily goal crushed!</p>
              </Show>
              <div class="mini-streak-row">
                <Icon name="flame" size={18} color="#f97316" />
                <span>{streak().days}-day streak</span>
              </div>
            </div>
          </div>
        </section>

        <section class="stats-grid" aria-label="Learner stats">
          <div class="stat-card card">
            <div class="stat-icon amber-bg"><Icon name="star" size={24} /></div>
            <div>
              <div class="stat-value">{stars()}</div>
              <div class="stat-label">Stars earned</div>
            </div>
          </div>
          <div class="stat-card card">
            <div class="stat-icon orange-bg"><Icon name="flame" size={24} /></div>
            <div>
              <div class="stat-value">{streak().days}</div>
              <div class="stat-label">Day streak</div>
            </div>
          </div>
          <div class="stat-card card">
            <div class="stat-icon violet-bg"><Icon name="sparkles" size={24} /></div>
            <div>
              <div class="stat-value">{mastered()}</div>
              <div class="stat-label">Facts mastered</div>
            </div>
          </div>
          <div class="stat-card card">
            <div class="stat-icon teal-bg"><Icon name="trophy" size={24} /></div>
            <div>
              <div class="stat-value">{gMastery()}%</div>
              <div class="stat-label">Grade {props.grade} mastery</div>
            </div>
          </div>
        </section>

        <section class="topics-section">
          <div class="section-head">
            <div>
              <h2>Practice by topic</h2>
              <p class="muted-sm">Every topic generates fresh questions and adjusts to how you’re doing.</p>
            </div>
            <div class="filter-pills" role="group" aria-label="Filter topics">
              <For each={filters()}>
                {(f) => (
                  <button
                    class={`filter-pill ${filter() === f.key ? 'active' : ''}`}
                    onClick={() => setFilter(f.key)}
                    aria-pressed={filter() === f.key}
                  >
                    {f.label}
                  </button>
                )}
              </For>
            </div>
          </div>

          <div class="topics-grid">
            <For each={filteredTopics()}>
              {(topic) => {
                const prog = () => props.progressMap[topic.id];
                const mastery = () => topicMastery(prog());
                const level = () => levelInfo(mastery());
                const factCount = () => {
                  if (!topic.factGrid) return null;
                  let m = 0;
                  for (const k in props.factsMap) {
                    if (k.startsWith(`${topic.id}:`) && props.factsMap[k].mastered) m++;
                  }
                  return `${m}/${topic.factGrid.totalCells}`;
                };
                return (
                  <article
                    class="topic-card card"
                    onClick={(e) => {
                      if ((e.target as HTMLElement).closest('button')) return;
                      props.onOpenTopic(topic.id);
                    }}
                  >
                    <div class="topic-card-top">
                      <div class="topic-icon-badge" style={{ background: topic.softColor, color: topic.darkColor }}>
                        <Icon name={topic.icon} size={27} />
                      </div>
                      <div class="topic-badges-right">
                        <Show when={topic.factGrid}>
                          <button
                            class="fact-map-icon-btn"
                            onClick={() => props.onOpenFacts(topic.id)}
                            title="Open Fact Mastery Map"
                            aria-label={`Open fact mastery map for ${topic.title}`}
                          >
                            <Icon name="grid" size={18} />
                          </button>
                        </Show>
                        <span class="topic-level-tag" style={{ background: topic.softColor, color: topic.darkColor }}>
                          Lvl {level().level}
                        </span>
                      </div>
                    </div>
                    <h3 class="topic-card-title">{topic.title}</h3>
                    <p class="topic-card-desc">{topic.description}</p>

                    <div class="topic-progress-block">
                      <div class="topic-progress-labels">
                        <span>{level().title}</span>
                        <span>{mastery()}%</span>
                      </div>
                      <div class="progress-track">
                        <div class="progress-fill" style={{ width: `${mastery()}%`, background: topic.color }} />
                      </div>
                      <div class="topic-meta-row">
                        <span>∞ fresh questions</span>
                        <Show when={factCount()} fallback={<span>3 levels</span>}>
                          <span class="fact-mini-count">{factCount()} facts</span>
                        </Show>
                      </div>
                    </div>

                    <button
                      class="btn topic-practice-btn"
                      style={{ background: topic.softColor, color: topic.darkColor }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background = topic.accentShadow;
                        e.currentTarget.style.color = '#fff';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = topic.softColor;
                        e.currentTarget.style.color = topic.darkColor;
                      }}
                      onClick={() => props.onOpenTopic(topic.id)}
                    >
                      Practice <Icon name="arrowRight" size={18} />
                    </button>
                  </article>
                );
              }}
            </For>
          </div>
        </section>

        <section class="bottom-grid">
          <div class="card recent-card">
            <div class="card-top-row">
              <h3>Recent practice</h3>
              <button class="text-btn small" onClick={() => props.onOpenParent('progress')}>Full report</button>
            </div>
            <Show
              when={recent().length > 0}
              fallback={
                <div class="empty-recent">
                  <div class="empty-icon">🚀</div>
                  <strong>No sessions yet!</strong>
                  <span>Start a Daily Mix or pick a topic above to earn your first stars.</span>
                </div>
              }
            >
              <div class="recent-list">
                <For each={recent()}>
                  {(s) => {
                    const topic = () => (s.topicId === 'daily-mix' ? null : getTopic(s.topicId));
                    const accuracy = () => (s.answered > 0 ? Math.round((s.correct / s.answered) * 100) : 0);
                    return (
                      <div class="recent-row">
                        <div
                          class="recent-icon"
                          style={{
                            background: topic()?.softColor ?? '#ccfbf1',
                            color: topic()?.darkColor ?? '#0f766e',
                          }}
                        >
                          <Icon name={topic()?.icon ?? 'sparkles'} size={20} />
                        </div>
                        <div class="recent-info">
                          <strong>{s.topicTitle}</strong>
                          <span>{relativeDayLabel(s.endedAt)} · {formatClock(s.activeSeconds)}</span>
                        </div>
                        <div class="recent-metrics">
                          <span class={`accuracy-pill ${accuracy() >= 80 ? 'good' : accuracy() >= 60 ? 'ok' : 'low'}`}>
                            {accuracy()}%
                          </span>
                          <span class="star-earned">+{s.stars} <Icon name="star" size={13} color="#d97706" /></span>
                        </div>
                      </div>
                    );
                  }}
                </For>
              </div>
            </Show>
          </div>

          <div class="card milestones-card">
            <div class="card-top-row">
              <h3>Badges to unlock</h3>
              <Icon name="award" size={20} color="#f59e0b" />
            </div>
            <div class="milestones-list">
              <For each={milestones()}>
                {(m) => (
                  <div class={`milestone-row ${m.done ? 'unlocked' : ''}`}>
                    <div class={`milestone-badge ${m.done ? 'on' : 'off'}`}>
                      <Show when={m.done} fallback={<Icon name="lock" size={17} color="#94a3b8" />}>
                        <Icon name={m.icon} size={20} />
                      </Show>
                    </div>
                    <div class="milestone-text">
                      <strong>{m.title}</strong>
                      <span>{m.desc}</span>
                    </div>
                    <span class={`milestone-progress ${m.done ? 'done' : ''}`}>{m.done ? 'Done!' : m.progress}</span>
                  </div>
                )}
              </For>
            </div>
            <div class="practice-time-footer">
              Total time practiced: <strong>{formatMinutes(mySessions().reduce((a, s) => a + s.activeSeconds, 0))}</strong>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

function SoundOffIcon(): JSX.Element {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M11 5L6 9H3v6h3l5 4V5z" />
      <path d="M16 9l5 5M21 9l-5 5" />
    </svg>
  );
}
