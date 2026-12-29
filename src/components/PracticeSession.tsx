import { createEffect, createMemo, createSignal, For, JSX, onCleanup, onMount, Show } from 'solid-js';
import type {
  Grade,
  Learner,
  MissedItem,
  PracticeConfig,
  Question,
  SessionRecord,
  TopicProgress,
} from '../types';
import { TOPICS_BY_GRADE, generateQuestion, getTopic, questionSignature, recommendedBand } from '../curriculum';
import { bandMasteryFraction, formatClock, levelInfo, missedSummary, topicMastery } from '../progress';
import {
  playComplete,
  playCorrect,
  playCountdownBeep,
  playKey,
  playRetryCorrect,
  playWrong,
  speakText,
  stopSpeaking,
  unlockAudio,
} from '../sound';
import { Icon } from './Icon';
import { VisualModel } from './VisualModel';

export interface AnswerReport {
  question: Question;
  given: string;
  correct: boolean;
  fluent: boolean;
  isRetry: boolean;
  responseMs: number;
  currentStreak: number;
}

interface Props {
  learner: Learner;
  config: PracticeConfig;
  fluencySeconds: number;
  soundEnabled: boolean;
  getProgress: (topicId: string) => TopicProgress | undefined;
  onAnswer: (report: AnswerReport) => { newlyMasteredFact: boolean };
  onComplete: (record: SessionRecord) => void;
  onExit: () => void;
  onRestart: () => void;
  onToggleSound: () => void;
}

interface FeedbackState {
  correct: boolean;
  fluent: boolean;
  isRetry: boolean;
  given: string;
  correctAnswer: string;
  displayAnswer: string;
  message: string;
  newFact: boolean;
}

const PRAISE_FAST = ['Super speedy!', 'Lightning fast!', 'Fluency star!', 'Wow, so quick!', 'Zoom — nailed it!'];
const PRAISE_GOOD = ['Yes! Nice work!', 'You got it!', 'Spot on!', 'Great thinking!', 'Correct!'];
const PRAISE_RETRY = ['Yes! Second-try success!', 'You figured it out!', 'See? You can do it!'];
const ENCOURAGE_WRONG = ['Almost! Here’s how it works:', 'Good try — take a look:', 'Not quite — check this out:'];

const pickRandom = (arr: string[]) => arr[Math.floor(Math.random() * arr.length)];

export function PracticeSession(props: Props): JSX.Element {
  const plannedMs = props.config.durationSeconds * 1000;
  const targetMs = () => props.fluencySeconds * 1000;
  const wallStart = Date.now();

  const [phase, setPhase] = createSignal<'countdown' | 'active' | 'paused'>('countdown');
  const [countdownNum, setCountdownNum] = createSignal(3);
  const [remainingMs, setRemainingMs] = createSignal(plannedMs);
  const [question, setQuestion] = createSignal<Question | null>(null);
  const [input, setInput] = createSignal('');
  const [feedback, setFeedback] = createSignal<FeedbackState | null>(null);
  const [showVisual, setShowVisual] = createSignal(false);
  const [questionMs, setQuestionMs] = createSignal(0);
  const [autoPausedNote, setAutoPausedNote] = createSignal(false);

  // Session live counters
  const [answered, setAnswered] = createSignal(0);
  const [correctCount, setCorrectCount] = createSignal(0);
  const [fluentCount, setFluentCount] = createSignal(0);
  const [streak, setStreak] = createSignal(0);
  const [bestStreak, setBestStreak] = createSignal(0);
  const [stars, setStars] = createSignal(0);
  const [totalMs, setTotalMs] = createSignal(0);
  const [newFacts, setNewFacts] = createSignal<string[]>([]);
  const [missedLog, setMissedLog] = createSignal<MissedItem[]>([]);
  const [levelToast, setLevelToast] = createSignal<string | null>(null);

  // Non-reactive mutable session state
  let finished = false;
  let endAt = 0;
  let questionStartPerf = performance.now();
  let pausedQuestionMs = 0;
  let currentIsRetry = false;
  let usedHint = false;
  let levelToastTimeout: ReturnType<typeof setTimeout> | undefined;
  let feedbackTimeout: ReturnType<typeof setTimeout> | undefined;
  const missedIndexBySig = new Map<string, number[]>();
  const topicBreakdown: Record<string, { answered: number; correct: number }> = {};
  const bandMap: Record<string, 1 | 2 | 3> = {};
  const historyMap: Record<string, Array<{ correct: boolean; fluent: boolean }>> = {};
  const retryCounts: Record<string, number> = {};
  const pendingRetries: Array<{ question: Question; dueAt: number }> = [];
  const recentSigList: string[] = [];
  const recentSigs = new Set<string>();
  let lastMixTopicId: string | undefined;

  const getBand = (topicId: string): 1 | 2 | 3 => {
    if (bandMap[topicId]) return bandMap[topicId];
    const p = props.getProgress(topicId);
    const b = recommendedBand({
      b1: bandMasteryFraction(p, 1),
      b2: bandMasteryFraction(p, 2),
      b3: bandMasteryFraction(p, 3),
    });
    bandMap[topicId] = b;
    return b;
  };

  const rememberSig = (q: Question) => {
    const sig = questionSignature(q);
    recentSigs.add(sig);
    recentSigList.push(sig);
    if (recentSigList.length > 24) {
      const old = recentSigList.shift();
      if (old) recentSigs.delete(old);
    }
  };

  const chooseMixTopic = () => {
    const topics = TOPICS_BY_GRADE[props.config.grade];
    const weights = topics.map((t) => {
      const m = topicMastery(props.getProgress(t.id));
      let w = 1 + (100 - m) / 28;
      if (t.id === lastMixTopicId && topics.length > 1) w *= 0.12;
      return w;
    });
    const sum = weights.reduce((a, b) => a + b, 0);
    let r = Math.random() * sum;
    for (let i = 0; i < topics.length; i++) {
      r -= weights[i];
      if (r <= 0) {
        lastMixTopicId = topics[i].id;
        return topics[i].id;
      }
    }
    lastMixTopicId = topics[topics.length - 1].id;
    return lastMixTopicId;
  };

  const presentQuestion = (q: Question, isRetry: boolean) => {
    const fresh = { ...q };
    setQuestion(fresh);
    setInput('');
    setFeedback(null);
    setShowVisual(false);
    setQuestionMs(0);
    currentIsRetry = isRetry;
    usedHint = false;
    questionStartPerf = performance.now();
    rememberSig(fresh);
  };

  const pullNextQuestion = () => {
    if (finished) return;
    const lowOnTime = remainingMs() < 22_000;
    const dueIdx = pendingRetries.findIndex((r) => r.dueAt <= answered() || lowOnTime);
    if (dueIdx >= 0) {
      const [item] = pendingRetries.splice(dueIdx, 1);
      presentQuestion(item.question, true);
      return;
    }
    const topicId = props.config.mode === 'mix' ? chooseMixTopic() : props.config.topicId!;
    const band = getBand(topicId);
    const q = generateQuestion(topicId, band, {
      focusPairs: props.config.focusPairs,
      recentSigs,
    });
    presentQuestion(q, false);
  };

  const updateBandAfterAnswer = (topicId: string, isCorr: boolean, isFluent: boolean, isRetry: boolean) => {
    const hist = historyMap[topicId] ?? (historyMap[topicId] = []);
    hist.push({ correct: isCorr, fluent: isFluent });
    if (hist.length > 6) hist.shift();

    const cur = getBand(topicId);
    let next = cur;
    if (!isRetry && !isCorr && hist.length >= 2 && !hist[hist.length - 2].correct) {
      // Two misses in a row — step down right away for confidence.
      next = Math.max(1, cur - 1) as 1 | 2 | 3;
    } else if (hist.length >= 4) {
      const last4 = hist.slice(-4);
      const wrongs = last4.filter((h) => !h.correct).length;
      if (wrongs >= 2) next = Math.max(1, cur - 1) as 1 | 2 | 3;
      else if (hist.length >= 5 && hist.slice(-5).every((h) => h.correct) && hist.slice(-5).filter((h) => h.fluent).length >= 3) {
        next = Math.min(3, cur + 1) as 1 | 2 | 3;
      }
    }

    if (next !== cur) {
      bandMap[topicId] = next;
      const topic = getTopic(topicId);
      const msg = next > cur ? `Level up! ${topic.bandNames[next - 1]}` : `Let’s build with ${topic.bandNames[next - 1]}`;
      setLevelToast(msg);
      clearTimeout(levelToastTimeout);
      levelToastTimeout = setTimeout(() => setLevelToast(null), 2600);
    }
  };

  const scheduleAdvance = (ms: number) => {
    clearTimeout(feedbackTimeout);
    feedbackTimeout = setTimeout(() => advance(), ms);
  };

  const advance = () => {
    clearTimeout(feedbackTimeout);
    if (finished || phase() === 'paused') return;
    if (remainingMs() <= 0) {
      finishSession();
      return;
    }
    pullNextQuestion();
  };

  const submitAnswer = (rawValue?: string) => {
    if (phase() !== 'active' || feedback() || finished) return;
    const q = question();
    if (!q) return;
    const given = (rawValue ?? input()).trim();
    if (!given) return;

    const elapsed = Math.max(180, Math.round(performance.now() - questionStartPerf));
    const isCorr = q.kind === 'number' ? Number(given) === Number(q.answer) && !Number.isNaN(Number(given)) : given === q.answer;
    const isFluent = isCorr && !usedHint && elapsed <= targetMs();

    // Update local counters
    setAnswered((n) => n + 1);
    setTotalMs((t) => t + elapsed);
    const nextStreak = isCorr ? streak() + 1 : 0;
    setStreak(nextStreak);
    if (nextStreak > bestStreak()) setBestStreak(nextStreak);

    let earnedStars = 0;
    if (isCorr) {
      setCorrectCount((n) => n + 1);
      earnedStars = isFluent && !currentIsRetry ? 2 : 1;
      if (isFluent) setFluentCount((n) => n + 1);
    }
    if (earnedStars > 0) setStars((s) => s + earnedStars);

    const tb = topicBreakdown[q.topicId] ?? (topicBreakdown[q.topicId] = { answered: 0, correct: 0 });
    tb.answered += 1;
    if (isCorr) tb.correct += 1;

    updateBandAfterAnswer(q.topicId, isCorr, isFluent, currentIsRetry);

    // Report to persistent store (progress & fact stats)
    const res = props.onAnswer({
      question: q,
      given,
      correct: isCorr,
      fluent: isFluent,
      isRetry: currentIsRetry,
      responseMs: elapsed,
      currentStreak: nextStreak,
    });

    if (res.newlyMasteredFact && q.factKey) {
      const label = formatFactLabel(q.factKey, q.factPair);
      setNewFacts((list) => [...list, label]);
    }

    // Track missed items & resolve when answered correctly later
    if (!isCorr) {
      const key = missKey(q);
      const items = missedLog();
      const entry: MissedItem = {
        questionPrompt: q.story ? `${q.story} ${q.textPrompt ?? ''}` : q.mathText ?? q.textPrompt ?? q.prompt,
        mathText: q.story ? undefined : q.mathText,
        answer: q.answer,
        given,
        tip: q.tip,
        resolved: false,
      };
      const idxs = missedIndexBySig.get(key) ?? [];
      idxs.push(items.length);
      missedIndexBySig.set(key, idxs);
      setMissedLog([...items, entry]);

      const prevRetries = retryCounts[key] ?? 0;
      if (prevRetries < 2) {
        retryCounts[key] = prevRetries + 1;
        pendingRetries.push({
          question: q,
          dueAt: answered() + 4 + Math.floor(Math.random() * 3),
        });
      }
    } else {
      const key = missKey(q);
      const idxs = missedIndexBySig.get(key);
      if (idxs && idxs.length > 0) {
        const items = [...missedLog()];
        for (const i of idxs) {
          if (items[i]) items[i] = { ...items[i], resolved: true };
        }
        setMissedLog(items);
      }
    }

    const msg = isCorr
      ? currentIsRetry
        ? pickRandom(PRAISE_RETRY)
        : isFluent
          ? pickRandom(PRAISE_FAST)
          : pickRandom(PRAISE_GOOD)
      : pickRandom(ENCOURAGE_WRONG);

    setFeedback({
      correct: isCorr,
      fluent: isFluent,
      isRetry: currentIsRetry,
      given,
      correctAnswer: q.answer,
      displayAnswer: q.answer,
      message: msg,
      newFact: res.newlyMasteredFact,
    });

    if (isCorr) {
      if (currentIsRetry) playRetryCorrect(props.soundEnabled);
      else playCorrect(props.soundEnabled, isFluent);
    } else {
      playWrong(props.soundEnabled);
    }

    // Auto-advance on correct answers; on misses, wait for the learner to tap Next (or Enter)
    // so they never lose the explanation before they've read it.
    if (isCorr) scheduleAdvance(isFluent ? 1000 : 1300);
  };

  const pressDigit = (d: string) => {
    if (phase() !== 'active' || feedback()) return;
    const q = question();
    if (!q || q.kind !== 'number') return;
    playKey(props.soundEnabled);
    setInput((cur) => {
      const next = cur === '0' ? d : cur + d;
      return next.slice(0, 4);
    });
  };

  const backspace = () => {
    if (phase() !== 'active' || feedback()) return;
    playKey(props.soundEnabled);
    setInput((cur) => cur.slice(0, -1));
  };

  const clearInput = () => {
    if (phase() !== 'active' || feedback()) return;
    setInput('');
  };

  const toggleVisual = () => {
    if (!question()?.visual || feedback()) return;
    if (!showVisual()) {
      setShowVisual(true);
      usedHint = true;
    } else {
      setShowVisual(false);
    }
  };

  const startTimerLoop = () => {
    endAt = performance.now() + remainingMs();
  };

  const pauseSession = (auto = false) => {
    if (phase() !== 'active' || finished) return;
    const now = performance.now();
    const rem = Math.max(0, endAt - now);
    setRemainingMs(rem);
    pausedQuestionMs = now - questionStartPerf;
    clearTimeout(feedbackTimeout);
    setAutoPausedNote(auto);
    setPhase('paused');
    if (rem <= 0) finishSession();
  };

  const resumeSession = () => {
    if (phase() !== 'paused') return;
    unlockAudio();
    setAutoPausedNote(false);
    startTimerLoop();
    questionStartPerf = performance.now() - pausedQuestionMs;
    setPhase('active');
    if (!question()) {
      pullNextQuestion();
    } else if (feedback()) {
      scheduleAdvance(900);
    }
  };

  const finishSession = () => {
    if (finished) return;
    finished = true;
    clearTimeout(feedbackTimeout);
    clearTimeout(levelToastTimeout);
    stopSpeaking();

    if (answered() === 0) {
      props.onExit();
      return;
    }

    playComplete(props.soundEnabled);
    const activeSeconds = Math.max(1, Math.round((plannedMs - remainingMs()) / 1000));
    const isMix = props.config.mode === 'mix';
    const topic = isMix ? null : getTopic(props.config.topicId!);
    const record: SessionRecord = {
      id: `sess-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
      learnerId: props.learner.id,
      topicId: isMix ? 'daily-mix' : props.config.topicId!,
      topicTitle: isMix
        ? props.config.focusLabel ? `Daily Mix · ${props.config.focusLabel}` : 'Daily Mix'
        : props.config.focusLabel
          ? `${topic!.shortTitle} · Focus`
          : topic!.title,
      grade: (props.config.mode === 'mix' ? props.config.grade : topic!.grade) as Grade,
      startedAt: wallStart,
      endedAt: Date.now(),
      plannedSeconds: props.config.durationSeconds,
      activeSeconds,
      answered: answered(),
      correct: correctCount(),
      fluent: fluentCount(),
      bestStreak: bestStreak(),
      totalMsOnAnswered: totalMs(),
      stars: stars(),
      newlyMasteredFacts: [...new Set(newFacts())],
      missed: missedSummary(missedLog()),
      topicBreakdown: { ...topicBreakdown },
    };
    props.onComplete(record);
  };

  const togglePause = () => {
    if (phase() === 'paused') resumeSession();
    else pauseSession(false);
  };

  // Interval loop for session countdown & per-question elapsed timer
  const interval = setInterval(() => {
    if (phase() !== 'active' || finished) return;
    const now = performance.now();
    const rem = Math.max(0, endAt - now);
    setRemainingMs(rem);
    if (!feedback()) {
      setQuestionMs(Math.max(0, now - questionStartPerf));
    }
    if (rem <= 0) finishSession();
  }, 150);

  // Initial 3-2-1 countdown
  onMount(() => {
    unlockAudio();
    playCountdownBeep(props.soundEnabled, false);
    const t1 = setTimeout(() => {
      setCountdownNum(2);
      playCountdownBeep(props.soundEnabled, false);
    }, 650);
    const t2 = setTimeout(() => {
      setCountdownNum(1);
      playCountdownBeep(props.soundEnabled, false);
    }, 1300);
    const t3 = setTimeout(() => {
      playCountdownBeep(props.soundEnabled, true);
      startTimerLoop();
      setPhase('active');
      pullNextQuestion();
    }, 1950);

    const onVis = () => {
      if (!document.hidden) return;
      if (phase() === 'countdown') {
        clearTimeout(t1);
        clearTimeout(t2);
        clearTimeout(t3);
        setAutoPausedNote(true);
        setPhase('paused');
      } else {
        pauseSession(true);
      }
    };
    document.addEventListener('visibilitychange', onVis);

    onCleanup(() => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearInterval(interval);
      clearTimeout(feedbackTimeout);
      clearTimeout(levelToastTimeout);
      document.removeEventListener('visibilitychange', onVis);
      stopSpeaking();
    });
  });

  // Keyboard controls
  createEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        togglePause();
        return;
      }
      if (phase() === 'paused') {
        if (e.key === 'Enter') {
          e.preventDefault();
          resumeSession();
        }
        return;
      }
      if (phase() !== 'active') return;

      if (feedback()) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          advance();
        }
        return;
      }

      const q = question();
      if (!q) return;

      if (q.kind === 'operator' && q.choices) {
        if (q.choices.includes(e.key)) {
          e.preventDefault();
          submitAnswer(e.key);
          return;
        }
        const idx = Number(e.key) - 1;
        if (idx >= 0 && idx < q.choices.length) {
          e.preventDefault();
          submitAnswer(q.choices[idx]);
        }
        return;
      }

      if (e.key >= '0' && e.key <= '9') {
        e.preventDefault();
        pressDigit(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        backspace();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        submitAnswer();
      }
    };
    window.addEventListener('keydown', handler);
    onCleanup(() => window.removeEventListener('keydown', handler));
  });

  // Derived UI helpers
  const currentTopic = createMemo(() => {
    const q = question();
    return getTopic(q ? q.topicId : props.config.topicId ?? TOPICS_BY_GRADE[props.config.grade][0].id);
  });
  const accuracy = createMemo(() => (answered() > 0 ? Math.round((correctCount() / answered()) * 100) : 100));
  const timePct = createMemo(() => Math.max(0, Math.min(100, (remainingMs() / plannedMs) * 100)));
  const fluencyPacePct = createMemo(() => Math.max(0, Math.min(100, ((targetMs() - questionMs()) / targetMs()) * 100)));
  const lowTime = createMemo(() => remainingMs() <= 20_000 && remainingMs() > 0);
  const hasInlineBlank = createMemo(() => Boolean(question()?.mathText?.includes('□')));
  const blankDisplay = createMemo(() => {
    const f = feedback();
    if (f) return f.displayAnswer;
    return input();
  });
  const mathParts = createMemo(() => {
    const mt = question()?.mathText ?? '';
    const parts = mt.split('□');
    return parts;
  });

  const levelToastBg = () => (levelToast()?.startsWith('Level up') ? '#ecfdf5' : '#fffbeb');

  return (
    <div class="practice-page">
      <header class="practice-topbar">
        <div class="practice-top-left">
          <button class="btn btn-ghost btn-compact" onClick={() => pauseSession(false)} aria-label="Pause or exit">
            <Icon name="pause" size={18} /> <span class="hide-xs">Pause</span>
          </button>
          <div class="practice-topic-chip" style={{ background: currentTopic().softColor, color: currentTopic().darkColor }}>
            <Icon name={currentTopic().icon} size={17} />
            <span>{props.config.mode === 'mix' ? currentTopic().title : currentTopic().shortTitle}</span>
          </div>
        </div>

        <div class={`session-timer-pill ${lowTime() ? 'low-time' : ''}`} aria-label={`Time remaining ${formatClock(remainingMs() / 1000)}`}>
          <div class="session-timer-main">
            <Icon name="clock" size={21} />
            <span class="timer-digits">{formatClock(remainingMs() / 1000)}</span>
          </div>
          <div class="session-timer-bar">
            <div style={{ width: `${timePct()}%` }} />
          </div>
        </div>

        <div class="practice-top-right">
          <div class={`hud-pill streak ${streak() >= 3 ? 'hot' : ''}`} title="Correct answers in a row">
            <Icon name="flame" size={18} color={streak() >= 2 ? '#f97316' : '#94a3b8'} />
            <strong>{streak()}</strong>
          </div>
          <div class="hud-pill stars" title="Stars earned this session">
            <Icon name="star" size={18} color="#d97706" />
            <strong>{stars()}</strong>
          </div>
        </div>
      </header>

      <main class="practice-workspace">
        <div class="practice-subrow">
          <div class="practice-sub-left">
            <span class="band-chip" style={{ background: currentTopic().softColor, color: currentTopic().darkColor }}>
              {props.config.mode === 'mix' ? `Grade ${props.config.grade} · ` : ''}{currentTopic().bandNames[(question()?.band ?? 1) - 1]}
            </span>
            <Show when={props.config.focusLabel}>
              <span class="focus-chip">Focus: {props.config.focusLabel}</span>
            </Show>
          </div>
          <div class="practice-sub-right">
            <Show when={answered() >= 3}>
              <span class="acc-mini">Accuracy {accuracy()}%</span>
            </Show>
            <span class="fluency-target-mini">★ under {props.fluencySeconds}s</span>
          </div>
        </div>

        <div class={`question-card ${feedback() ? (feedback()!.correct ? 'is-correct' : 'is-wrong') : ''}`}>
          <div class="fluency-track" title={`Answer within ${props.fluencySeconds} seconds for a fluency star`}>
            <div
              class={`fluency-fill ${fluencyPacePct() <= 0 ? 'expired' : ''}`}
              style={{ width: `${feedback() ? 0 : fluencyPacePct()}%` }}
            />
          </div>

          <div class="question-toolbar">
            <span class="question-kind-label">{currentTopic().categoryLabel}</span>
            <div class="question-tools">
              <button
                type="button"
                class="tool-btn"
                onClick={() => {
                  const q = question();
                  if (q) speakText(q.story ? `${q.story} ${q.textPrompt ?? ''}` : q.prompt);
                }}
                title="Read question out loud"
                aria-label="Read question out loud"
              >
                <Icon name="volume" size={19} /> <span class="hide-xs">Listen</span>
              </button>
              <Show when={question()?.visual}>
                <button
                  type="button"
                  class={`tool-btn hint-btn ${showVisual() ? 'active' : ''}`}
                  onClick={toggleVisual}
                  disabled={Boolean(feedback())}
                  title="Show a visual model hint"
                  aria-pressed={showVisual()}
                >
                  <Icon name="lightbulb" size={19} /> {showVisual() ? 'Hide hint' : 'Hint'}
                </button>
              </Show>
            </div>
          </div>

          <div class="question-display-area">
            <Show when={phase() !== 'countdown' && question()} fallback={<div class="question-placeholder">Get ready…</div>}>
              {(q) => (
                <>
                  <Show when={q().story}>
                    <div class="story-box">{q().story}</div>
                  </Show>
                  <Show when={q().mathText && q().mathText!.includes('□')}>
                    <div class="math-equation" aria-live="polite">
                      <span>{mathParts()[0]}</span>
                      <span class={`inline-blank ${feedback() ? (feedback()!.correct ? 'correct' : 'wrong-fixed') : ''} ${!blankDisplay() ? 'empty' : ''}`}>
                        {blankDisplay() || '?'}
                      </span>
                      <span>{mathParts().slice(1).join('□')}</span>
                    </div>
                  </Show>
                  <Show when={q().textPrompt && (!q().mathText || !q().mathText!.includes('□'))}>
                    <div class="text-question">{q().textPrompt}</div>
                  </Show>
                  <Show when={!hasInlineBlank()}>
                    <div class={`standalone-answer-box ${feedback() ? (feedback()!.correct ? 'correct' : 'wrong-fixed') : ''}`}>
                      {blankDisplay() || <span class="placeholder-q">?</span>}
                      <Show when={!feedback()}>
                        <span class="caret" />
                      </Show>
                    </div>
                  </Show>
                </>
              )}
            </Show>
          </div>

          <Show when={showVisual() && question()?.visual}>
            <div class="hint-panel">
              <div class="hint-panel-title">
                <Icon name="lightbulb" size={17} color="#d97706" />
                <span>Visual model — count it out! (Hints pause fluency stars, never your learning.)</span>
              </div>
              <VisualModel visual={question()!.visual!} compact />
            </div>
          </Show>

          <Show when={feedback()}>
            {(f) => (
              <div class={`feedback-banner ${f().correct ? 'good' : 'try-again'}`} aria-live="polite">
                <div class="feedback-top">
                  <div class={`feedback-icon ${f().correct ? 'good' : 'try-again'}`}>
                    <Icon name={f().correct ? 'check' : 'lightbulb'} size={24} />
                  </div>
                  <div class="feedback-head-text">
                    <strong>{f().message}</strong>
                    <Show when={f().correct && f().fluent}>
                      <span class="star-bonus">{f().isRetry ? '+1 star' : '+2 stars'} · fluency bonus!</span>
                    </Show>
                    <Show when={f().newFact}>
                      <span class="new-fact-pill">★ New fact mastered!</span>
                    </Show>
                  </div>
                </div>

                <Show when={!f().correct}>
                  <div class="correction-box">
                    <div class="correct-answer-line">
                      <span class="you-wrote">You wrote <s>{f().given}</s></span>
                      <span class="arrow-sep">→</span>
                      <span class="right-answer">
                        Answer: <strong>{f().correctAnswer}</strong>
                      </span>
                    </div>
                    <p class="tip-text">{question()?.tip}</p>
                  </div>
                </Show>
              </div>
            )}
          </Show>

          <div class="answer-controls">
            <Show
              when={!feedback()}
              fallback={
                <button type="button" class={`btn btn-lg btn-full btn-lip next-feedback-btn ${feedback()!.correct ? 'good' : 'neutral'}`} onClick={advance}>
                  {feedback()!.correct ? 'Next question' : 'Got it — next question'} <Icon name="arrowRight" size={21} />
                </button>
              }
            >
              <Show
                when={question()?.kind !== 'operator'}
                fallback={
                  <div class="operator-buttons">
                    <For each={question()?.choices ?? ['<', '=', '>']}>
                      {(choice) => (
                        <button type="button" class="operator-btn" onClick={() => submitAnswer(choice)}>
                          {choice}
                        </button>
                      )}
                    </For>
                  </div>
                }
              >
                <div class="keypad">
                  <For each={['1', '2', '3', '4', '5', '6', '7', '8', '9']}>
                    {(d) => (
                      <button type="button" class="key-btn" onClick={() => pressDigit(d)} aria-label={d}>
                        {d}
                      </button>
                    )}
                  </For>
                  <button type="button" class="key-btn utility" onClick={clearInput} aria-label="Clear">
                    C
                  </button>
                  <button type="button" class="key-btn" onClick={() => pressDigit('0')} aria-label="0">
                    0
                  </button>
                  <button type="button" class="key-btn utility" onClick={backspace} aria-label="Backspace">
                    <Icon name="backspace" size={26} />
                  </button>
                </div>
                <button
                  type="button"
                  class="btn btn-primary btn-lg btn-full btn-lip submit-btn"
                  disabled={!input()}
                  onClick={() => submitAnswer()}
                >
                  Check answer <span class="enter-hint">↵</span>
                </button>
              </Show>
            </Show>
          </div>
        </div>

        <div class="practice-footer-note">
          Keyboard friendly: type numbers, <kbd>Enter</kbd> to submit, <kbd>Esc</kbd> to pause
          <Show when={phase() === 'active' && !feedback()}>
            <span class="per-question-timer"> · {(questionMs() / 1000).toFixed(1)}s</span>
          </Show>
        </div>
      </main>

      <Show when={levelToast()}>
        <div class="level-toast" style={{ background: levelToastBg() }}>
          <Icon name={levelToast()!.startsWith('Level up') ? 'sparkles' : 'target'} size={20} color="#0f766e" />
          <span>{levelToast()}</span>
        </div>
      </Show>

      <Show when={phase() === 'countdown'}>
        <div class="countdown-overlay">
          <div class="countdown-inner">
            <div class="countdown-buddy">{props.learner.avatar}</div>
            <div class="countdown-label">
              {props.config.mode === 'mix' ? 'Daily Mix' : getTopic(props.config.topicId!).title}
            </div>
            <Show when={countdownNum()} keyed>
              {(n) => <div class="countdown-number">{n}</div>}
            </Show>
            <p class="countdown-sub">
              {countdownNum() === 3 ? 'Get comfortable…' : countdownNum() === 2 ? 'Take a deep breath…' : 'You’ve got this!'}
            </p>
            <button class="btn btn-ghost countdown-cancel" onClick={props.onExit}>Cancel</button>
          </div>
        </div>
      </Show>

      <Show when={phase() === 'paused'}>
        <PauseOverlay />
      </Show>
    </div>
  );

  function PauseOverlay(): JSX.Element {
    const [confirmRestart, setConfirmRestart] = createSignal(false);
    return (
      <div class="modal-backdrop pause-backdrop" role="dialog" aria-modal="true" aria-label="Practice paused">
        <div class="modal-card pause-card">
          <div class="pause-buddy">{props.learner.avatar}</div>
          <h2>{autoPausedNote() ? 'Paused while you were away' : 'Taking a breather'}</h2>
          <p class="muted-sm">The countdown clock is paused. Stretch, breathe, come back ready!</p>

          <div class="pause-stats-row">
            <div><strong>{answered()}</strong><span>answered</span></div>
            <div><strong>{stars()}</strong><span>stars</span></div>
            <div><strong>{formatClock(remainingMs() / 1000)}</strong><span>left</span></div>
          </div>

          <button class="btn btn-primary btn-lg btn-full btn-lip" onClick={resumeSession} autofocus>
            <Icon name="play" size={20} /> Resume practice
          </button>

          <div class="pause-secondary-actions">
            <button class="btn btn-outline btn-full" onClick={finishSession}>
              Finish early & see results
            </button>
            <Show
              when={confirmRestart()}
              fallback={
                <button class="text-btn pause-text-btn" onClick={() => setConfirmRestart(true)}>
                  <Icon name="refresh" size={16} /> Start over fresh
                </button>
              }
            >
              <button class="btn btn-danger-soft btn-full" onClick={() => props.onRestart()}>
                Tap again to confirm restart (current score won’t save)
              </button>
            </Show>
          </div>

          <div class="pause-bottom-row">
            <button class="icon-btn bordered" onClick={props.onToggleSound} aria-label="Toggle sound">
              <Icon name={props.soundEnabled ? 'volume' : 'x'} size={19} />
            </button>
            <span class="muted-sm">Level {levelInfo(topicMastery(props.getProgress(currentTopic().id))).level} · {props.learner.name}</span>
          </div>
        </div>
      </div>
    );
  }
}

function missKey(q: Question): string {
  return `${q.topicId}|${q.story ?? ''}|${q.mathText ?? q.textPrompt ?? q.prompt}|${q.answer}`;
}

function formatFactLabel(factKey: string, pair?: [number, number]): string {
  if (pair) {
    const op = factKey.includes('×') ? '×' : factKey.includes('-') ? '−' : '+';
    return `${pair[0]} ${op} ${pair[1]}`;
  }
  return factKey.replace('-', ' − ').replace('+', ' + ');
}
