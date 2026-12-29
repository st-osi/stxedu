import { describe, expect, it } from 'vitest';
import type { MissedItem, SessionRecord } from './types';
import {
  AVATARS,
  applyAnswerToProgress,
  avatarBg,
  bandMasteryFraction,
  computeDayStreak,
  createInitialState,
  createLearner,
  emptyTopicProgress,
  formatClock,
  formatMinutes,
  gradeMastery,
  levelInfo,
  localDateKey,
  masteredFactCount,
  missedSummary,
  recentSessionsForLearner,
  recordFactAnswer,
  relativeDayLabel,
  todayActiveSeconds,
  topicMastery,
  totalPracticeSeconds,
  totalStars,
} from './progress';
import { TOPICS_BY_GRADE } from './curriculum';
import { exportJson, parseImportedJson } from './storage';

function makeSession(overrides: Partial<SessionRecord> = {}): SessionRecord {
  const now = new Date(2026, 4, 20, 15, 30, 0).getTime();
  return {
    id: `s-${Math.random().toString(36).slice(2, 10)}`,
    learnerId: 'L1',
    topicId: 'g1-add-10',
    topicTitle: 'Adding to 10',
    grade: 1,
    startedAt: now - 180_000,
    endedAt: now,
    plannedSeconds: 180,
    activeSeconds: 180,
    answered: 20,
    correct: 18,
    fluent: 14,
    bestStreak: 8,
    totalMsOnAnswered: 20 * 3500,
    stars: 30,
    newlyMasteredFacts: [],
    missed: [],
    topicBreakdown: { 'g1-add-10': { answered: 20, correct: 18 } },
    ...overrides,
  };
}

describe('Learner & initial state', () => {
  it('creates a clean initial state with sensible defaults', () => {
    const s = createInitialState();
    expect(s.version).toBe(1);
    expect(s.learners).toEqual([]);
    expect(s.activeLearnerId).toBeNull();
    expect(s.preferences.fluencySeconds).toBe(8);
    expect(s.preferences.sessionSeconds).toBe(180);
    expect(s.preferences.sound).toBe(true);
  });

  it('creates learners with sanitized name and valid avatar', () => {
    const l = createLearner('  Maya  ', 2, '🦄');
    expect(l.name).toBe('Maya');
    expect(l.grade).toBe(2);
    expect(l.avatar).toBe('🦄');
    expect(l.dailyGoalMinutes).toBe(10);

    expect(createLearner('   ', 1, 'not-an-avatar').name).toBe('Learner');
    expect(AVATARS).toContain(createLearner('A', 1, 'bad').avatar as (typeof AVATARS)[number]);
    expect(createLearner('a'.repeat(40), 1, '🐼').name).toHaveLength(24);
    expect(avatarBg('🐼')).toBe(avatarBg('🐼'));
  });
});

describe('Topic mastery & levels', () => {
  it('scores band mastery and weighted topic mastery correctly', () => {
    const p = emptyTopicProgress();
    expect(topicMastery(undefined)).toBe(0);
    expect(topicMastery(p)).toBe(0);
    expect(bandMasteryFraction(p, 1)).toBe(0);

    applyAnswerToProgress(p, { band: 1, correct: true, fluent: true, isRetry: false, currentStreak: 1 });
    expect(p.bands[1].seen).toBe(1);
    expect(p.bands[1].correct).toBe(1);
    expect(p.bands[1].score).toBe(1);

    applyAnswerToProgress(p, { band: 1, correct: true, fluent: false, isRetry: false, currentStreak: 2 });
    expect(p.bands[1].score).toBeCloseTo(1.7);

    applyAnswerToProgress(p, { band: 2, correct: true, fluent: false, isRetry: true, currentStreak: 3 });
    expect(p.bands[2].score).toBeCloseTo(0.35);
    expect(p.bands[2].correct).toBe(1);
    expect(p.bestStreak).toBe(3);

    applyAnswerToProgress(p, { band: 1, correct: false, fluent: false, isRetry: false, currentStreak: 0 });
    expect(p.bands[1].seen).toBe(3);
    expect(p.bands[1].correct).toBe(2);
    expect(p.bands[1].score).toBeCloseTo(1.7);

    // Fill band 1 only (goal = 16 score) -> weighted 25% of total = 25
    for (let i = 0; i < 16; i++) {
      applyAnswerToProgress(p, { band: 1, correct: true, fluent: true, isRetry: false, currentStreak: 1 });
    }
    expect(bandMasteryFraction(p, 1)).toBe(1);
    const b1Only = topicMastery(emptyWithBand1Full());
    expect(b1Only).toBe(25);
    expect(topicMastery(p)).toBeGreaterThan(b1Only);

    // Fill all bands -> 100 and capped at 100 even with extra answers
    for (const band of [2, 3] as const) {
      for (let i = 0; i < 50; i++) {
        applyAnswerToProgress(p, { band, correct: true, fluent: true, isRetry: false, currentStreak: 5 });
      }
    }
    expect(topicMastery(p)).toBe(100);
  });

  function emptyWithBand1Full() {
    const p = emptyTopicProgress();
    p.bands[1].score = 16;
    return p;
  }

  it('is monotonic as correct answers accumulate', () => {
    const p = emptyTopicProgress();
    let prev = topicMastery(p);
    const bandCycle: Array<1 | 2 | 3> = [1, 2, 3];
    for (let i = 0; i < 120; i++) {
      applyAnswerToProgress(p, {
        band: bandCycle[i % 3],
        correct: true,
        fluent: i % 2 === 0,
        isRetry: false,
        currentStreak: i + 1,
      });
      const m = topicMastery(p);
      expect(m).toBeGreaterThanOrEqual(prev);
      expect(m).toBeLessThanOrEqual(100);
      prev = m;
    }
  });

  it('maps mastery percentages to 5 named levels with clear boundaries', () => {
    expect(levelInfo(0)).toEqual({ level: 1, title: 'Explorer' });
    expect(levelInfo(19)).toEqual({ level: 1, title: 'Explorer' });
    expect(levelInfo(20)).toEqual({ level: 2, title: 'Builder' });
    expect(levelInfo(39)).toEqual({ level: 2, title: 'Builder' });
    expect(levelInfo(40)).toEqual({ level: 3, title: 'Achiever' });
    expect(levelInfo(60)).toEqual({ level: 4, title: 'Star' });
    expect(levelInfo(80)).toEqual({ level: 5, title: 'Champion' });
    expect(levelInfo(100)).toEqual({ level: 5, title: 'Champion' });
  });

  it('computes grade mastery as average across the 6 grade topics', () => {
    const pm: Record<string, ReturnType<typeof emptyTopicProgress>> = {};
    for (const t of TOPICS_BY_GRADE[1]) {
      const p = emptyTopicProgress();
      p.bands[1].score = 16; // each topic 25%
      pm[t.id] = p;
    }
    expect(gradeMastery(pm, 1)).toBe(25);
    expect(gradeMastery(pm, 2)).toBe(0);
    expect(gradeMastery(undefined, 1)).toBe(0);
  });
});

describe('Fact mastery tracking', () => {
  it('masters a fact after 3 fluent answers in a row and fires newlyMastered once', () => {
    const facts: Record<string, ReturnType<typeof emptyFact>> = {};
    expect(recordFactAnswer(facts, 'g1-add-10', '4+5', { correct: true, fluent: true })).toBe(false);
    expect(recordFactAnswer(facts, 'g1-add-10', '4+5', { correct: true, fluent: true })).toBe(false);
    expect(recordFactAnswer(facts, 'g1-add-10', '4+5', { correct: true, fluent: true })).toBe(true);

    const stat = facts['g1-add-10:4+5'];
    expect(stat.mastered).toBe(true);
    expect(stat.needsReview).toBe(false);
    expect(recordFactAnswer(facts, 'g1-add-10', '4+5', { correct: true, fluent: true })).toBe(false);
  });

  function emptyFact() {
    return {
      seen: 0,
      correct: 0,
      fastCorrect: 0,
      streakFast: 0,
      mastered: false,
      needsReview: false,
      lastSeenAt: 0,
    };
  }

  it('masters via 7 cumulative fast answers even when not consecutive', () => {
    const facts = {} as Record<string, ReturnType<typeof emptyFact>>;
    for (let i = 0; i < 6; i++) {
      recordFactAnswer(facts, 'g1-sub-10', '8-3', { correct: true, fluent: true });
      recordFactAnswer(facts, 'g1-sub-10', '8-3', { correct: false, fluent: false });
    }
    expect(facts['g1-sub-10:8-3'].mastered).toBe(false);
    const seventh = recordFactAnswer(facts, 'g1-sub-10', '8-3', { correct: true, fluent: true });
    expect(seventh).toBe(true);
    expect(facts['g1-sub-10:8-3'].fastCorrect).toBe(7);
  });

  it('does not master from slow (non-fluent) answers alone', () => {
    const facts = {} as Record<string, ReturnType<typeof emptyFact>>;
    for (let i = 0; i < 20; i++) {
      recordFactAnswer(facts, 'g1-add-10', '1+1', { correct: true, fluent: false });
    }
    expect(facts['g1-add-10:1+1'].mastered).toBe(false);
  });

  it('keeps mastered facts mastered when missed later, flagging needsReview until correct again', () => {
    const facts = {} as Record<string, ReturnType<typeof emptyFact>>;
    for (let i = 0; i < 3; i++) {
      recordFactAnswer(facts, 'g2-multiply', '6×7', { correct: true, fluent: true });
    }
    const key = 'g2-multiply:6×7';
    expect(facts[key].mastered).toBe(true);

    recordFactAnswer(facts, 'g2-multiply', '6×7', { correct: false, fluent: false });
    expect(facts[key].mastered).toBe(true);
    expect(facts[key].needsReview).toBe(true);
    expect(facts[key].streakFast).toBe(0);

    recordFactAnswer(facts, 'g2-multiply', '6×7', { correct: true, fluent: false });
    expect(facts[key].needsReview).toBe(false);
  });

  it('scopes fact keys by topicId and counts mastered facts', () => {
    const facts = {} as Record<string, ReturnType<typeof emptyFact>>;
    for (let i = 0; i < 3; i++) {
      recordFactAnswer(facts, 'g1-add-10', '2+3', { correct: true, fluent: true });
    }
    expect(masteredFactCount(facts)).toBe(1);
    expect(facts['g1-add-10:2+3']).toBeDefined();
    expect(facts['g1-add-20:2+3']).toBeUndefined();
    expect(masteredFactCount(undefined)).toBe(0);
  });
});

describe('Sessions, streaks & stats', () => {
  const NOON_TODAY = new Date(2026, 5, 15, 12, 0, 0).getTime();
  const DAY = 86_400_000;

  it('computes day streaks with today-or-yesterday grace and date gaps', () => {
    const sessions = [
      makeSession({ endedAt: NOON_TODAY - 3 * 3_600_000 }),
      makeSession({ endedAt: NOON_TODAY - DAY }),
      makeSession({ endedAt: NOON_TODAY - 2 * DAY }),
      makeSession({ endedAt: NOON_TODAY - 4 * DAY }), // gap at 3 days ago
      makeSession({ learnerId: 'OTHER', endedAt: NOON_TODAY - 4 * DAY }),
      makeSession({ answered: 0, endedAt: NOON_TODAY - 5 * DAY }),
    ];
    const s1 = computeDayStreak(sessions, 'L1', NOON_TODAY);
    expect(s1).toEqual({ days: 3, practicedToday: true });

    // Without today, yesterday + day-before still counts as active streak
    const s2 = computeDayStreak(sessions.slice(1), 'L1', NOON_TODAY);
    expect(s2.days).toBe(2);
    expect(s2.practicedToday).toBe(false);

    // Only a session 2 days ago -> streak 0
    const s3 = computeDayStreak([makeSession({ endedAt: NOON_TODAY - 2 * DAY })], 'L1', NOON_TODAY);
    expect(s3).toEqual({ days: 0, practicedToday: false });
  });

  it('computes today active seconds, total stars, and recent sessions per learner', () => {
    const yesterday = NOON_TODAY - DAY;
    const sessions = [
      makeSession({ endedAt: NOON_TODAY - 3600_000, activeSeconds: 120, stars: 10 }),
      makeSession({ endedAt: NOON_TODAY - 60_000, activeSeconds: 60, stars: 15 }),
      makeSession({ endedAt: yesterday, activeSeconds: 200, stars: 20 }),
      makeSession({ learnerId: 'L2', endedAt: NOON_TODAY - 30_000, activeSeconds: 90, stars: 99 }),
    ];
    expect(todayActiveSeconds(sessions, 'L1', NOON_TODAY)).toBe(180);
    expect(totalStars(sessions, 'L1')).toBe(45);
    expect(totalStars(sessions, 'L2')).toBe(99);
    expect(totalPracticeSeconds(sessions, 'L1')).toBe(380);
    const recent = recentSessionsForLearner(sessions, 'L1', 2);
    expect(recent).toHaveLength(2);
    expect(recent[0].endedAt).toBe(NOON_TODAY - 60_000);
  });

  it('formats clocks, durations and relative day labels cleanly', () => {
    expect(formatClock(0)).toBe('0:00');
    expect(formatClock(65)).toBe('1:05');
    expect(formatClock(180)).toBe('3:00');
    expect(formatClock(-5)).toBe('0:00');
    expect(formatMinutes(42)).toBe('42s');
    expect(formatMinutes(60)).toBe('1 min');
    expect(formatMinutes(125)).toBe('2m 5s');

    const ts = NOON_TODAY - 2 * 3600_000;
    expect(relativeDayLabel(ts, NOON_TODAY).startsWith('Today')).toBe(true);
    expect(relativeDayLabel(ts - DAY, NOON_TODAY).startsWith('Yesterday')).toBe(true);
    expect(localDateKey(NOON_TODAY)).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('deduplicates missed items and merges resolved status', () => {
    const items: MissedItem[] = [
      { questionPrompt: 'What is 8 minus 5?', mathText: '8 − 5 = □', answer: '3', given: '4', tip: 'tip', resolved: false },
      { questionPrompt: 'What is 8 minus 5?', mathText: '8 − 5 = □', answer: '3', given: '3', tip: 'tip', resolved: true },
      { questionPrompt: 'What is 8 minus 5?', mathText: '8 − 5 = □', answer: '3', given: '2', tip: 'tip', resolved: false },
      { questionPrompt: 'What is 2 plus 2?', mathText: '2 + 2 = □', answer: '4', given: '5', tip: 'tip2', resolved: false },
    ];
    const summary = missedSummary(items);
    expect(summary).toHaveLength(2);
    expect(summary[0].resolved).toBe(true);
    expect(summary[1].resolved).toBe(false);
    expect(items[0].resolved).toBe(false); // original array untouched
  });
});

describe('Backup export / import round-trip', () => {
  it('round-trips state through JSON and validates malformed imports', () => {
    const state = createInitialState();
    const learner = createLearner('Arjun', 2, '🦁');
    state.learners.push(learner);
    state.activeLearnerId = learner.id;
    state.sessions.push(makeSession({ learnerId: learner.id, grade: 2 }));
    state.preferences.fluencySeconds = 5;
    state.preferences.sound = false;

    const json = exportJson(state);
    const parsed = parseImportedJson(json);
    expect(parsed.learners).toHaveLength(1);
    expect(parsed.learners[0].name).toBe('Arjun');
    expect(parsed.learners[0].grade).toBe(2);
    expect(parsed.activeLearnerId).toBe(learner.id);
    expect(parsed.sessions).toHaveLength(1);
    expect(parsed.preferences.fluencySeconds).toBe(5);
    expect(parsed.preferences.sound).toBe(false);

    // Raw state JSON (without wrapper) also accepted
    const rawParsed = parseImportedJson(JSON.stringify(state));
    expect(rawParsed.learners[0].id).toBe(learner.id);

    expect(() => parseImportedJson('{"foo": 1}')).toThrow();
    expect(() => parseImportedJson('not json')).toThrow();
  });

  it('sanitizes broken fields during import', () => {
    const dirty = {
      learners: [
        { id: 'ok', name: 'Kid', grade: 5, avatar: '🦊' },
        { name: 'no-id' },
        null,
      ],
      activeLearnerId: 'missing-id',
      preferences: { fluencySeconds: 12 },
    };
    const clean = parseImportedJson(JSON.stringify(dirty));
    expect(clean.learners).toHaveLength(1);
    expect(clean.learners[0].grade).toBe(1);
    expect(clean.learners[0].dailyGoalMinutes).toBe(10);
    expect(clean.activeLearnerId).toBe('ok');
    expect(clean.preferences.fluencySeconds).toBe(12);
    expect(clean.preferences.sound).toBe(true);
  });
});
