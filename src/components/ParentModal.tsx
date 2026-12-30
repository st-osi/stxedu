import { createEffect, createMemo, createSignal, For, JSX, onCleanup, Show } from 'solid-js';
import type { FactStat, Learner, Preferences, SessionRecord, TopicProgress } from '../types';
import { TOPICS, getTopic } from '../curriculum';
import {
  avatarBg,
  bandMasteryFraction,
  formatClock,
  formatMinutes,
  levelInfo,
  localDateKey,
  relativeDayLabel,
  topicMastery,
} from '../progress';
import { Icon } from './Icon';
import { InstallButton } from './InstallButton';
import { isStandalone } from '../install';

type Tab = 'progress' | 'settings' | 'profiles';

interface Props {
  initialTab: Tab;
  learner: Learner;
  learners: Learner[];
  progressMap: Record<string, TopicProgress>;
  factsMap: Record<string, FactStat>;
  sessions: SessionRecord[];
  preferences: Preferences;
  storageBackend: string;
  onClose: () => void;
  onUpdatePreferences: (patch: Partial<Preferences>) => void;
  onUpdateLearner: (patch: Partial<Learner>) => void;
  onSelectLearner: (id: string) => void;
  onAddLearner: () => void;
  onDeleteLearner: (id: string) => void;
  onExport: () => void;
  onImport: (file: File) => void;
  onEraseAll: () => void;
  onOpenFacts: (topicId: string) => void;
}

export function ParentModal(props: Props): JSX.Element {
  const [tab, setTab] = createSignal<Tab>(props.initialTab);
  const [confirmErase, setConfirmErase] = createSignal(false);
  const [confirmDeleteId, setConfirmDeleteId] = createSignal<string | null>(null);
  const [editName, setEditName] = createSignal(props.learner.name);
  const [nameSaved, setNameSaved] = createSignal(false);
  let fileInput: HTMLInputElement | undefined;

  createEffect(() => {
    setEditName(props.learner.name);
  });

  createEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') props.onClose();
    };
    window.addEventListener('keydown', handler);
    onCleanup(() => window.removeEventListener('keydown', handler));
  });

  const mySessions = createMemo(() => props.sessions.filter((s) => s.learnerId === props.learner.id));
  const totalSeconds = createMemo(() => mySessions().reduce((a, s) => a + s.activeSeconds, 0));
  const avgAccuracy = createMemo(() => {
    const s = mySessions();
    const ans = s.reduce((a, r) => a + r.answered, 0);
    const cor = s.reduce((a, r) => a + r.correct, 0);
    return ans > 0 ? Math.round((cor / ans) * 100) : 0;
  });

  const chartDays = createMemo(() => {
    const DAY = 86_400_000;
    const now = new Date();
    now.setHours(12, 0, 0, 0);
    const out: Array<{ key: string; label: string; sub: string; minutes: number; isToday: boolean }> = [];
    for (let i = 13; i >= 0; i--) {
      const t = now.getTime() - i * DAY;
      const key = localDateKey(t);
      const secs = mySessions().reduce((acc, s) => (localDateKey(s.endedAt) === key ? acc + s.activeSeconds : acc), 0);
      const d = new Date(t);
      out.push({
        key,
        label: d.toLocaleDateString([], { weekday: 'narrow' }),
        sub: String(d.getDate()),
        minutes: Math.round((secs / 60) * 10) / 10,
        isToday: i === 0,
      });
    }
    return out;
  });

  const maxMinutes = createMemo(() => Math.max(props.learner.dailyGoalMinutes, ...chartDays().map((d) => d.minutes), 5));

  return (
    <div
      class="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Grown-ups progress and settings"
      onClick={(e) => {
        if (e.target === e.currentTarget) props.onClose();
      }}
    >
      <div class="modal-card parent-modal">
        <div class="modal-head parent-head">
          <div>
            <div class="eyebrow">STXEDU GROWN-UPS AREA</div>
            <h2>Progress & settings</h2>
          </div>
          <button class="icon-btn" onClick={props.onClose} aria-label="Close">
            <Icon name="x" />
          </button>
        </div>

        <div class="parent-tabs" role="tablist">
          <button role="tab" aria-selected={tab() === 'progress'} class={tab() === 'progress' ? 'active' : ''} onClick={() => setTab('progress')}>
            <Icon name="chart" size={18} /> Progress
          </button>
          <button role="tab" aria-selected={tab() === 'settings'} class={tab() === 'settings' ? 'active' : ''} onClick={() => setTab('settings')}>
            <Icon name="settings" size={18} /> Settings & backup
          </button>
          <button role="tab" aria-selected={tab() === 'profiles'} class={tab() === 'profiles' ? 'active' : ''} onClick={() => setTab('profiles')}>
            <Icon name="users" size={18} /> Learners
          </button>
        </div>

        <div class="parent-body">
          <Show when={tab() === 'progress'}>
            <div class="parent-section">
              <div class="report-learner-bar">
                <span class="profile-chip-avatar" style={{ background: avatarBg(props.learner.avatar) }}>{props.learner.avatar}</span>
                <strong>{props.learner.name}</strong>
                <span class={`grade-chip grade-${props.learner.grade}`}>Grade {props.learner.grade}</span>
                <span class="muted-sm spacer">All topics & grades included below</span>
              </div>

              <div class="report-stats-row">
                <div class="report-stat"><strong>{formatMinutes(totalSeconds())}</strong><span>Total practice time</span></div>
                <div class="report-stat"><strong>{mySessions().length}</strong><span>Sessions completed</span></div>
                <div class="report-stat"><strong>{avgAccuracy()}%</strong><span>Overall accuracy</span></div>
              </div>

              <div class="report-block">
                <div class="card-top-row">
                  <h4>Last 14 days (minutes per day)</h4>
                  <span class="muted-sm">Goal: {props.learner.dailyGoalMinutes} min/day</span>
                </div>
                <div class="activity-chart">
                  <For each={chartDays()}>
                    {(d) => (
                      <div class="chart-col" title={`${d.sub} · ${d.minutes} min practiced`}>
                        <div class="chart-bar-wrap">
                          <div
                            class={`chart-bar ${d.isToday ? 'today' : d.minutes > 0 ? 'active' : 'empty'}`}
                            style={{ height: `${d.minutes > 0 ? Math.max(8, (d.minutes / maxMinutes()) * 100) : 4}%` }}
                          />
                        </div>
                        <span class="chart-day">{d.label}</span>
                        <small class="chart-date">{d.sub}</small>
                      </div>
                    )}
                  </For>
                </div>
              </div>

              <div class="report-block">
                <h4>Topic mastery</h4>
                <div class="topic-report-table">
                  <For each={TOPICS}>
                    {(t) => {
                      const p = () => props.progressMap[t.id];
                      const m = () => topicMastery(p());
                      const lvl = () => levelInfo(m());
                      const acc = () => {
                        const pr = p();
                        if (!pr) return 0;
                        const seen = pr.bands[1].seen + pr.bands[2].seen + pr.bands[3].seen;
                        const cor = pr.bands[1].correct + pr.bands[2].correct + pr.bands[3].correct;
                        return seen > 0 ? Math.round((cor / seen) * 100) : 0;
                      };
                      const b1 = () => Math.round(bandMasteryFraction(p(), 1) * 100);
                      const b2 = () => Math.round(bandMasteryFraction(p(), 2) * 100);
                      const b3 = () => Math.round(bandMasteryFraction(p(), 3) * 100);
                      return (
                        <div class="topic-report-row">
                          <div class="tr-topic">
                            <span class="sb-icon" style={{ background: t.softColor, color: t.darkColor }}>
                              <Icon name={t.icon} size={18} />
                            </span>
                            <div>
                              <strong>{t.title}</strong>
                              <small>Grade {t.grade} · {lvl().title}</small>
                            </div>
                          </div>
                          <div class="tr-bands" title={`Level 1: ${b1()}% · Level 2: ${b2()}% · Level 3: ${b3()}%`}>
                            <span class={`band-dot ${b1() >= 60 ? 'on' : ''}`}>L1</span>
                            <span class={`band-dot ${b2() >= 60 ? 'on' : ''}`}>L2</span>
                            <span class={`band-dot ${b3() >= 60 ? 'on' : ''}`}>L3</span>
                          </div>
                          <div class="tr-bar">
                            <div class="progress-track">
                              <div class="progress-fill" style={{ width: `${m()}%`, background: t.color }} />
                            </div>
                            <span>{m()}%</span>
                          </div>
                          <div class="tr-acc">{p() ? `${acc()}% acc` : '—'}</div>
                          <Show when={t.factGrid}>
                            <button class="btn btn-small btn-outline tr-map-btn" onClick={() => props.onOpenFacts(t.id)}>
                              Fact map
                            </button>
                          </Show>
                        </div>
                      );
                    }}
                  </For>
                </div>
              </div>

              <div class="report-block">
                <h4>Recent sessions</h4>
                <Show
                  when={mySessions().length > 0}
                  fallback={<p class="muted-sm">No completed sessions yet.</p>}
                >
                  <div class="sessions-table">
                    <For each={[...mySessions()].sort((a, b) => b.endedAt - a.endedAt).slice(0, 10)}>
                      {(s) => (
                        <div class="session-table-row">
                          <div class="st-topic">
                            <strong>{s.topicTitle}</strong>
                            <small>{relativeDayLabel(s.endedAt)}</small>
                          </div>
                          <span class="st-cell">{s.correct}/{s.answered} correct</span>
                          <span class="st-cell">{s.fluent} fluent</span>
                          <span class="st-cell">{formatClock(s.activeSeconds)}</span>
                          <span class="st-stars">+{s.stars} ★</span>
                        </div>
                      )}
                    </For>
                  </div>
                </Show>
              </div>
            </div>
          </Show>

          <Show when={tab() === 'settings'}>
            <div class="parent-section">
              <div class="setting-row">
                <div>
                  <strong>Sound effects & celebrations</strong>
                  <p class="muted-sm">Cheerful chimes for correct answers and session finish. Question read-aloud still works.</p>
                </div>
                <button
                  type="button"
                  class={`toggle-switch ${props.preferences.sound ? 'on' : ''}`}
                  role="switch"
                  aria-checked={props.preferences.sound}
                  aria-label="Sound effects"
                  onClick={() => props.onUpdatePreferences({ sound: !props.preferences.sound })}
                >
                  <span class="toggle-knob" />
                </button>
              </div>

              <div class="setting-block">
                <strong>Fluency star time per question</strong>
                <p class="muted-sm">How fast should a correct answer be (with no hint) to earn a fluency star and build Fact Mastery? The session countdown is unaffected.</p>
                <div class="choice-cards-3">
                  <For each={[{ s: 5, name: 'Speedy', desc: 'For confident kids' }, { s: 8, name: 'Balanced', desc: 'Great default' }, { s: 12, name: 'Relaxed', desc: 'Less clock pressure' }]}>
                    {(opt) => (
                      <button
                        type="button"
                        class={`setting-choice-card ${props.preferences.fluencySeconds === opt.s ? 'selected' : ''}`}
                        onClick={() => props.onUpdatePreferences({ fluencySeconds: opt.s })}
                      >
                        <strong>{opt.s}s</strong>
                        <span>{opt.name}</span>
                        <small>{opt.desc}</small>
                      </button>
                    )}
                  </For>
                </div>
              </div>

              <div class="setting-block">
                <strong>Daily practice goal for {props.learner.name}</strong>
                <p class="muted-sm">Teachers and child-development experts usually recommend short daily bursts for young learners.</p>
                <div class="duration-goal-pills">
                  <For each={[5, 10, 15, 20]}>
                    {(m) => (
                      <button
                        type="button"
                        class={`filter-pill ${props.learner.dailyGoalMinutes === m ? 'active' : ''}`}
                        onClick={() => props.onUpdateLearner({ dailyGoalMinutes: m })}
                      >
                        {m} minutes
                      </button>
                    )}
                  </For>
                </div>
              </div>

              <Show when={!isStandalone()}>
                <div class="setting-block">
                  <strong>Install stxmath on this device</strong>
                  <p class="muted-sm">
                    Add stxmath to your Home Screen or desktop and keep practicing offline — no app
                    store needed. On an iPad or iPhone you'll get step-by-step Add to Home Screen
                    instructions.
                  </p>
                  <div class="install-setting-actions">
                    <InstallButton class="btn btn-outline install-settings-btn" />
                  </div>
                </div>
              </Show>

              <div class="local-data-card">
                <div class="local-data-head">
                  <Icon name="lock" size={22} color="#0f766e" />
                  <div>
                    <strong>Your scores stay on this device</strong>
                    <span>Saved in {props.storageBackend === 'indexeddb' ? 'IndexedDB (with a localStorage backup)' : 'localStorage (fallback mode)'} · No cloud, no tracking, no sign-in.</span>
                  </div>
                </div>
                <p class="muted-sm">
                  Progress is stored per browser profile. Clearing browser site data removes saved scores, so download a backup if you share devices or switch computers.
                </p>
                <div class="backup-actions">
                  <button type="button" class="btn btn-outline" onClick={props.onExport}>
                    <Icon name="download" size={18} /> Download backup (.json)
                  </button>
                  <button type="button" class="btn btn-outline" onClick={() => fileInput?.click()}>
                    <Icon name="upload" size={18} /> Restore backup
                  </button>
                  <input
                    ref={fileInput}
                    type="file"
                    accept=".json,application/json"
                    style={{ display: 'none' }}
                    onChange={(e) => {
                      const f = e.currentTarget.files?.[0];
                      if (f) props.onImport(f);
                      e.currentTarget.value = '';
                    }}
                  />
                </div>
              </div>

              <div class="danger-zone">
                <strong>Erase all data</strong>
                <p class="muted-sm">Removes every learner, score, and mastery record from this browser.</p>
                <Show
                  when={confirmErase()}
                  fallback={
                    <button type="button" class="btn btn-danger-soft" onClick={() => setConfirmErase(true)}>
                      <Icon name="trash" size={17} /> Erase everything…
                    </button>
                  }
                >
                  <div class="confirm-inline">
                    <span>Are you absolutely sure? This cannot be undone.</span>
                    <div class="modal-actions-row">
                      <button type="button" class="btn btn-small btn-outline" onClick={() => setConfirmErase(false)}>Cancel</button>
                      <button type="button" class="btn btn-small btn-danger" onClick={props.onEraseAll}>Yes, erase all</button>
                    </div>
                  </div>
                </Show>
              </div>
            </div>
          </Show>

          <Show when={tab() === 'profiles'}>
            <div class="parent-section">
              <h4>Learners on this device</h4>
              <p class="muted-sm">Each child gets their own progress, mastery maps, and scores. Switching is instant.</p>
              <div class="manage-learners-grid">
                <For each={props.learners}>
                  {(l) => (
                    <div class={`manage-learner-card ${l.id === props.learner.id ? 'current' : ''}`}>
                      <div class="manage-learner-top">
                        <div class="learner-avatar lg" style={{ background: avatarBg(l.avatar) }}>{l.avatar}</div>
                        <Show when={l.id === props.learner.id}>
                          <span class="current-pill">Current</span>
                        </Show>
                      </div>
                      <strong class="manage-name">{l.name}</strong>
                      <span class={`grade-chip grade-${l.grade}`}>Grade {l.grade}</span>
                      <div class="manage-actions">
                        <button
                          type="button"
                          class="btn btn-small btn-primary"
                          disabled={l.id === props.learner.id}
                          onClick={() => {
                            props.onSelectLearner(l.id);
                            props.onClose();
                          }}
                        >
                          {l.id === props.learner.id ? 'Active' : 'Switch to'}
                        </button>
                        <Show
                          when={confirmDeleteId() === l.id}
                          fallback={
                            <button
                              type="button"
                              class="icon-btn bordered danger-hover"
                              onClick={() => setConfirmDeleteId(l.id)}
                              title="Remove learner"
                              aria-label={`Remove ${l.name}`}
                            >
                              <Icon name="trash" size={17} />
                            </button>
                          }
                        >
                          <div class="delete-confirm-mini">
                            <button type="button" class="btn btn-small btn-danger" onClick={() => { props.onDeleteLearner(l.id); setConfirmDeleteId(null); }}>Delete</button>
                            <button type="button" class="btn btn-small btn-ghost" onClick={() => setConfirmDeleteId(null)}>Keep</button>
                          </div>
                        </Show>
                      </div>
                    </div>
                  )}
                </For>
                <button type="button" class="add-learner-tile" onClick={props.onAddLearner}>
                  <div class="add-circle"><Icon name="plus" size={26} /></div>
                  <strong>Add a learner</strong>
                </button>
              </div>

              <div class="setting-block rename-block">
                <strong>Rename {props.learner.name}</strong>
                <form
                  class="rename-form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const clean = editName().trim();
                    if (clean) {
                      props.onUpdateLearner({ name: clean.slice(0, 24) });
                      setNameSaved(true);
                      setTimeout(() => setNameSaved(false), 1800);
                    }
                  }}
                >
                  <input
                    class="text-input"
                    type="text"
                    maxLength={24}
                    value={editName()}
                    onInput={(e) => setEditName(e.currentTarget.value)}
                  />
                  <button type="submit" class="btn btn-primary">{nameSaved() ? 'Saved ✓' : 'Save name'}</button>
                </form>
              </div>
            </div>
          </Show>
        </div>
      </div>
    </div>
  );
}
