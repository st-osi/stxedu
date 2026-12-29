import { createEffect, createMemo, createSignal, onCleanup, onMount, Show } from 'solid-js';
import { createStore, produce } from 'solid-js/store';
import type {
  Grade,
  Learner,
  PersistedState,
  PracticeConfig,
  Preferences,
  SessionRecord,
  TopicProgress,
} from './types';
import { getTopic } from './curriculum';
import {
  applyAnswerToProgress,
  createInitialState,
  createLearner,
  emptyTopicProgress,
  gradeMastery,
  recordFactAnswer,
  topicMastery,
} from './progress';
import {
  clearPersistedState,
  exportJson,
  getStorageBackend,
  loadPersistedState,
  parseImportedJson,
  savePersistedState,
  saveSyncToLocalStorage,
} from './storage';
import { playClick, unlockAudio } from './sound';
import { Onboarding } from './components/Onboarding';
import { Dashboard } from './components/Dashboard';
import { TopicModal } from './components/TopicModal';
import { FactMatrix } from './components/FactMatrix';
import { PracticeSession, type AnswerReport } from './components/PracticeSession';
import { Summary } from './components/Summary';
import { ParentModal } from './components/ParentModal';
import { BrandMark, Icon } from './components/Icon';

type ModalState =
  | { kind: 'topic'; topicId: string }
  | { kind: 'facts'; topicId: string; fromTopic?: boolean }
  | { kind: 'parent'; tab: 'progress' | 'settings' | 'profiles' }
  | { kind: 'switch'; newForm?: boolean };

type Screen = 'dashboard' | 'practice' | 'summary';

export function App() {
  const [state, setState] = createStore<PersistedState>(createInitialState());
  const [hydrated, setHydrated] = createSignal(false);
  const [storageBackend, setStorageBackend] = createSignal<'indexeddb' | 'localstorage'>('indexeddb');
  const [screen, setScreen] = createSignal<Screen>('dashboard');
  const [modal, setModal] = createSignal<ModalState | null>(null);
  const [practiceConfig, setPracticeConfig] = createSignal<PracticeConfig | null>(null);
  const [practiceRunKey, setPracticeRunKey] = createSignal(1);
  const [sessionMasteryBefore, setSessionMasteryBefore] = createSignal(0);
  const [lastCompleted, setLastCompleted] = createSignal<{
    record: SessionRecord;
    before: number;
    after: number;
  } | null>(null);
  const [toast, setToast] = createSignal<{ message: string; error?: boolean } | null>(null);
  let toastTimer: ReturnType<typeof setTimeout> | undefined;

  const showToast = (message: string, error = false) => {
    setToast({ message, error });
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => setToast(null), 3600);
  };

  const activeLearner = createMemo<Learner | undefined>(() => {
    const found = state.learners.find((l) => l.id === state.activeLearnerId);
    return found ?? state.learners[0];
  });

  onMount(() => {
    loadPersistedState().then((loaded) => {
      setState(loaded);
      setStorageBackend(getStorageBackend());
      setHydrated(true);
    });

    const onPageHide = () => {
      if (hydrated()) saveSyncToLocalStorage(JSON.parse(JSON.stringify(state)));
    };
    window.addEventListener('pagehide', onPageHide);
    onCleanup(() => {
      window.removeEventListener('pagehide', onPageHide);
      clearTimeout(toastTimer);
    });
  });

  // Debounced persistence of reactive store changes
  createEffect(() => {
    if (!hydrated()) return;
    const snapshot = JSON.parse(JSON.stringify(state)) as PersistedState;
    const t = setTimeout(() => {
      savePersistedState(snapshot).then(() => setStorageBackend(getStorageBackend()));
    }, 350);
    onCleanup(() => clearTimeout(t));
  });

  // Lock background scroll when a modal is open
  createEffect(() => {
    document.body.style.overflow = modal() ? 'hidden' : '';
    return;
  });
  onCleanup(() => {
    document.body.style.overflow = '';
  });

  const progressFor = (topicId: string): TopicProgress | undefined => {
    const l = activeLearner();
    if (!l) return undefined;
    return state.progressByLearner[l.id]?.[topicId];
  };

  const factsForActive = () => {
    const l = activeLearner();
    return l ? state.factsByLearner[l.id] ?? {} : {};
  };

  const handleCreateLearner = (name: string, grade: Grade, avatar: string) => {
    unlockAudio();
    playClick(state.preferences.sound);
    const learner = createLearner(name, grade, avatar);
    setState(
      produce((s) => {
        s.learners.push(learner);
        s.activeLearnerId = learner.id;
      }),
    );
    setModal(null);
    setScreen('dashboard');
  };

  const handleSelectLearner = (id: string) => {
    playClick(state.preferences.sound);
    setState('activeLearnerId', id);
    setModal(null);
    setScreen('dashboard');
  };

  const handleGradeChange = (grade: Grade) => {
    const l = activeLearner();
    if (!l) return;
    playClick(state.preferences.sound);
    setState(
      produce((s) => {
        const target = s.learners.find((x) => x.id === l.id);
        if (target) target.grade = grade;
      }),
    );
  };

  const startPractice = (cfg: PracticeConfig) => {
    const l = activeLearner();
    if (!l) return;
    unlockAudio();
    const pm = state.progressByLearner[l.id];
    const before = cfg.mode === 'topic' ? topicMastery(pm?.[cfg.topicId!]) : gradeMastery(pm, cfg.grade);
    setSessionMasteryBefore(before);
    setPracticeConfig(cfg);
    setModal(null);
    setPracticeRunKey((k) => k + 1);
    setScreen('practice');
    window.scrollTo({ top: 0 });
  };

  const handleAnswer = (report: AnswerReport): { newlyMasteredFact: boolean } => {
    const l = activeLearner();
    if (!l) return { newlyMasteredFact: false };
    let newlyMasteredFact = false;
    const q = report.question;
    setState(
      produce((s) => {
        const lp = s.progressByLearner[l.id] ?? (s.progressByLearner[l.id] = {});
        const tp = lp[q.topicId] ?? (lp[q.topicId] = emptyTopicProgress());
        applyAnswerToProgress(tp, {
          band: q.band,
          correct: report.correct,
          fluent: report.fluent,
          isRetry: report.isRetry,
          currentStreak: report.currentStreak,
        });
        if (q.factKey) {
          const fm = s.factsByLearner[l.id] ?? (s.factsByLearner[l.id] = {});
          newlyMasteredFact = recordFactAnswer(fm, q.topicId, q.factKey, {
            correct: report.correct,
            fluent: report.fluent,
          });
        }
      }),
    );
    return { newlyMasteredFact };
  };

  const handleComplete = (record: SessionRecord) => {
    const l = activeLearner();
    setState(
      produce((s) => {
        s.sessions.push(record);
        const lp = s.progressByLearner[record.learnerId] ?? (s.progressByLearner[record.learnerId] = {});
        for (const tid of Object.keys(record.topicBreakdown)) {
          const tp = lp[tid] ?? (lp[tid] = emptyTopicProgress());
          tp.sessions += 1;
        }
        // Keep max 160 newest sessions per learner
        const mine = s.sessions.filter((x) => x.learnerId === record.learnerId).sort((a, b) => b.endedAt - a.endedAt);
        if (mine.length > 160) {
          const removeIds = new Set(mine.slice(160).map((x) => x.id));
          s.sessions = s.sessions.filter((x) => !removeIds.has(x.id));
        }
      }),
    );
    const lid = l?.id ?? record.learnerId;
    const after =
      record.topicId === 'daily-mix'
        ? gradeMastery(state.progressByLearner[lid], record.grade)
        : topicMastery(state.progressByLearner[lid]?.[record.topicId]);
    setLastCompleted({ record, before: sessionMasteryBefore(), after });
    setScreen('summary');
    window.scrollTo({ top: 0 });
    // Save right away so closing the tab on the summary screen never loses scores.
    void savePersistedState(JSON.parse(JSON.stringify(state))).then(() => setStorageBackend(getStorageBackend()));
  };

  const handleExport = () => {
    const json = exportJson(JSON.parse(JSON.stringify(state)));
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const date = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `stxmath-backup-${date}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    showToast('Backup downloaded!');
  };

  const handleImport = (file: File) => {
    file
      .text()
      .then((text) => {
        const parsed = parseImportedJson(text);
        setState(parsed);
        setModal(null);
        setScreen('dashboard');
        setLastCompleted(null);
        void savePersistedState(parsed).then(() => setStorageBackend(getStorageBackend()));
        showToast('Backup restored! Welcome back.');
      })
      .catch((err: unknown) => {
        showToast(err instanceof Error ? err.message : 'Could not read that backup file.', true);
      });
  };

  const handleEraseAll = () => {
    void clearPersistedState().then(() => {
      setState(createInitialState());
      setModal(null);
      setScreen('dashboard');
      setLastCompleted(null);
      showToast('All data on this device has been erased.');
    });
  };

  const handleDeleteLearner = (id: string) => {
    setState(
      produce((s) => {
        s.learners = s.learners.filter((l) => l.id !== id);
        delete s.progressByLearner[id];
        delete s.factsByLearner[id];
        s.sessions = s.sessions.filter((x) => x.learnerId !== id);
        if (s.activeLearnerId === id) s.activeLearnerId = s.learners[0]?.id ?? null;
      }),
    );
    if (!activeLearner()) {
      setModal(null);
      setScreen('dashboard');
    }
  };

  const handleStartMix = () => {
    const l = activeLearner();
    if (!l) return;
    startPractice({
      mode: 'mix',
      grade: l.grade,
      durationSeconds: state.preferences.sessionSeconds,
    });
  };

  return (
    <>
      <Show
        when={hydrated()}
        fallback={
          <div class="loading-screen">
            <BrandMark size={60} />
            <h2>stx<span class="text-teal">math</span></h2>
            <p>Sharpening pencils…</p>
          </div>
        }
      >
        <Show
          when={activeLearner()}
          fallback={
            <Onboarding
              mode="welcome"
              learners={state.learners}
              activeLearnerId={state.activeLearnerId}
              onCreate={handleCreateLearner}
              onSelect={handleSelectLearner}
            />
          }
        >
          {(learner) => (
            <>
              <Show when={screen() === 'dashboard'}>
                <Dashboard
                  learner={learner()}
                  grade={learner().grade}
                  progressMap={state.progressByLearner[learner().id] ?? {}}
                  factsMap={state.factsByLearner[learner().id] ?? {}}
                  sessions={state.sessions}
                  sessionSeconds={state.preferences.sessionSeconds}
                  soundEnabled={state.preferences.sound}
                  onGradeChange={handleGradeChange}
                  onSessionDurationChange={(sec) =>
                    setState('preferences', 'sessionSeconds', sec)
                  }
                  onOpenTopic={(topicId) => {
                    playClick(state.preferences.sound);
                    setModal({ kind: 'topic', topicId });
                  }}
                  onOpenFacts={(topicId) => {
                    playClick(state.preferences.sound);
                    setModal({ kind: 'facts', topicId });
                  }}
                  onStartMix={handleStartMix}
                  onOpenParent={(tab) => {
                    playClick(state.preferences.sound);
                    setModal({ kind: 'parent', tab: tab ?? 'progress' });
                  }}
                  onSwitchLearner={() => {
                    playClick(state.preferences.sound);
                    setModal({ kind: 'switch' });
                  }}
                  onToggleSound={() =>
                    setState('preferences', 'sound', !state.preferences.sound)
                  }
                />
              </Show>

              <Show when={screen() === 'practice' && practiceConfig()}>
                <Show when={practiceRunKey()} keyed>
                  {(_run) => (
                    <PracticeSession
                      learner={learner()}
                      config={practiceConfig()!}
                      fluencySeconds={state.preferences.fluencySeconds}
                      soundEnabled={state.preferences.sound}
                      getProgress={progressFor}
                      onAnswer={handleAnswer}
                      onComplete={handleComplete}
                      onExit={() => {
                        setScreen('dashboard');
                        setPracticeConfig(null);
                      }}
                      onRestart={() => {
                        const cfg = practiceConfig();
                        if (cfg) startPractice(cfg);
                      }}
                      onToggleSound={() => setState('preferences', 'sound', !state.preferences.sound)}
                    />
                  )}
                </Show>
              </Show>

              <Show when={screen() === 'summary' && lastCompleted()}>
                {(() => {
                  const completed = () => lastCompleted()!;
                  const topicId = completed().record.topicId;
                  const primaryTopic = topicId !== 'daily-mix' ? getTopic(topicId) : undefined;
                  return (
                    <Summary
                      record={completed().record}
                      learnerName={learner().name}
                      avatar={learner().avatar}
                      fluencySeconds={state.preferences.fluencySeconds}
                      topic={primaryTopic}
                      masteryBefore={completed().before}
                      masteryAfter={completed().after}
                      masteryLabel={primaryTopic ? `${primaryTopic.title} topic mastery` : `Overall Grade ${completed().record.grade} curriculum mastery`}
                      onPracticeAgain={() => {
                        const cfg = practiceConfig();
                        if (cfg) startPractice(cfg);
                      }}
                      onDashboard={() => {
                        setScreen('dashboard');
                        window.scrollTo({ top: 0 });
                      }}
                    />
                  );
                })()}
              </Show>

              {/* Modals */}
              <Show
                when={modal()?.kind === 'topic' ? (modal() as Extract<ModalState, { kind: 'topic' }>) : undefined}
                keyed
              >
                {(m) => {
                  const topic = getTopic(m.topicId);
                  return (
                    <TopicModal
                      topic={topic}
                      progress={progressFor(topic.id)}
                      mastery={topicMastery(progressFor(topic.id))}
                      fluencySeconds={state.preferences.fluencySeconds}
                      defaultDuration={state.preferences.sessionSeconds}
                      facts={factsForActive()}
                      onClose={() => setModal(null)}
                      onDurationChange={(sec) => setState('preferences', 'sessionSeconds', sec)}
                      onStart={(opts) =>
                        startPractice({
                          mode: 'topic',
                          topicId: topic.id,
                          grade: topic.grade,
                          durationSeconds: opts.durationSeconds,
                          focusPairs: opts.focusPairs,
                          focusLabel: opts.focusLabel,
                        })
                      }
                      onOpenFacts={() => setModal({ kind: 'facts', topicId: topic.id, fromTopic: true })}
                    />
                  );
                }}
              </Show>

              <Show
                when={modal()?.kind === 'facts' ? (modal() as Extract<ModalState, { kind: 'facts' }>) : undefined}
                keyed
              >
                {(m) => {
                  const topic = getTopic(m.topicId);
                  return (
                    <FactMatrix
                      topic={topic}
                      facts={factsForActive()}
                      onClose={() => setModal(null)}
                      onBackToTopic={m.fromTopic ? () => setModal({ kind: 'topic', topicId: topic.id }) : undefined}
                      onPracticeFacts={(pairs, label) =>
                        startPractice({
                          mode: 'topic',
                          topicId: topic.id,
                          grade: topic.grade,
                          durationSeconds: state.preferences.sessionSeconds,
                          focusPairs: pairs,
                          focusLabel: label,
                        })
                      }
                    />
                  );
                }}
              </Show>

              <Show
                when={modal()?.kind === 'parent' ? (modal() as Extract<ModalState, { kind: 'parent' }>) : undefined}
                keyed
              >
                {(m) => (
                    <ParentModal
                      initialTab={m.tab}
                      learner={learner()}
                      learners={state.learners}
                      progressMap={state.progressByLearner[learner().id] ?? {}}
                      factsMap={factsForActive()}
                      sessions={state.sessions}
                      preferences={state.preferences}
                      storageBackend={storageBackend()}
                      onClose={() => setModal(null)}
                      onUpdatePreferences={(patch: Partial<Preferences>) => setState('preferences', (prev) => ({ ...prev, ...patch }))}
                      onUpdateLearner={(patch: Partial<Learner>) =>
                        setState(
                          produce((s) => {
                            const target = s.learners.find((x) => x.id === learner().id);
                            if (target) Object.assign(target, patch);
                          }),
                        )
                      }
                      onSelectLearner={handleSelectLearner}
                      onAddLearner={() => setModal({ kind: 'switch', newForm: true })}
                      onDeleteLearner={handleDeleteLearner}
                      onExport={handleExport}
                      onImport={handleImport}
                      onEraseAll={handleEraseAll}
                      onOpenFacts={(topicId) => setModal({ kind: 'facts', topicId })}
                    />
                )}
              </Show>

              <Show
                when={modal()?.kind === 'switch' ? (modal() as Extract<ModalState, { kind: 'switch' }>) : undefined}
                keyed
              >
                {(m) => (
                  <div class="switch-overlay">
                    <Onboarding
                      mode="switch"
                      learners={state.learners}
                      activeLearnerId={state.activeLearnerId}
                      initialShowForm={m.newForm}
                      onCreate={handleCreateLearner}
                      onSelect={handleSelectLearner}
                      onCancel={() => setModal(null)}
                    />
                  </div>
                )}
              </Show>
            </>
          )}
        </Show>
      </Show>

      <Show when={toast()}>
        {(t) => (
          <div class={`app-toast ${t().error ? 'error' : ''}`} role="status">
            <Icon name={t().error ? 'x' : 'check'} size={18} />
            <span>{t().message}</span>
          </div>
        )}
      </Show>

      {/* Screen-reader-only live label for current route */}
      <span class="sr-only" aria-live="polite">
        {screen() === 'practice' ? 'Practice session' : screen() === 'summary' ? 'Session summary' : 'STXMath dashboard'}
      </span>
    </>
  );
}
