import type {
  FactStat,
  Grade,
  Learner,
  MissedItem,
  PersistedState,
  SessionRecord,
  TopicProgress,
} from './types';
import { TOPICS_BY_GRADE } from './curriculum';

export const BAND_GOALS: Record<1 | 2 | 3, number> = {
  1: 16,
  2: 24,
  3: 32,
};

export const LEVEL_TITLES = ['Explorer', 'Builder', 'Achiever', 'Star', 'Champion'] as const;

export const AVATARS = ['🦊', '🐼', '🐸', '🦁', '🐰', '🐙', '🦄', '🐨'] as const;

export const AVATAR_COLORS = [
  '#fff1e6',
  '#eef2ff',
  '#ecfdf5',
  '#fef3c7',
  '#fce7f3',
  '#e0f2fe',
  '#f3e8ff',
  '#f1f5f9',
] as const;

export function avatarBg(emoji: string): string {
  const idx = AVATARS.indexOf(emoji as (typeof AVATARS)[number]);
  return AVATAR_COLORS[(idx >= 0 ? idx : 0) % AVATAR_COLORS.length];
}

export function createInitialState(): PersistedState {
  return {
    version: 1,
    learners: [],
    activeLearnerId: null,
    progressByLearner: {},
    factsByLearner: {},
    sessions: [],
    preferences: {
      sound: true,
      fluencySeconds: 8,
      sessionSeconds: 180,
    },
  };
}

export function createLearner(name: string, grade: Grade, avatar: string, goalMinutes = 10): Learner {
  return {
    id: `learner-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    name: name.trim().slice(0, 24) || 'Learner',
    grade,
    avatar: AVATARS.includes(avatar as (typeof AVATARS)[number]) ? avatar : AVATARS[0],
    createdAt: Date.now(),
    dailyGoalMinutes: goalMinutes,
  };
}

export function emptyTopicProgress(): TopicProgress {
  return {
    bands: {
      1: { seen: 0, correct: 0, score: 0 },
      2: { seen: 0, correct: 0, score: 0 },
      3: { seen: 0, correct: 0, score: 0 },
    },
    bestStreak: 0,
    sessions: 0,
  };
}

export function bandMasteryFraction(prog: TopicProgress | undefined, band: 1 | 2 | 3): number {
  if (!prog) return 0;
  const s = prog.bands[band]?.score ?? 0;
  return Math.min(1, s / BAND_GOALS[band]);
}

export function topicMastery(prog: TopicProgress | undefined): number {
  if (!prog) return 0;
  const value =
    0.25 * bandMasteryFraction(prog, 1) +
    0.35 * bandMasteryFraction(prog, 2) +
    0.4 * bandMasteryFraction(prog, 3);
  return Math.max(0, Math.min(100, Math.round(value * 100)));
}

export function levelInfo(mastery: number): { level: number; title: string } {
  const clamped = Math.max(0, Math.min(100, mastery));
  const level = Math.min(5, Math.floor(clamped / 20) + 1);
  return { level, title: LEVEL_TITLES[level - 1] };
}

export function applyAnswerToProgress(
  prog: TopicProgress,
  opts: { band: 1 | 2 | 3; correct: boolean; fluent: boolean; isRetry: boolean; currentStreak: number },
): void {
  const stat = prog.bands[opts.band] ?? (prog.bands[opts.band] = { seen: 0, correct: 0, score: 0 });
  stat.seen += 1;
  if (opts.correct) {
    stat.correct += 1;
    stat.score += opts.isRetry ? 0.35 : opts.fluent ? 1 : 0.7;
  }
  if (opts.currentStreak > prog.bestStreak) prog.bestStreak = opts.currentStreak;
}

export function recordFactAnswer(
  factsMap: Record<string, FactStat>,
  topicId: string,
  factKey: string,
  opts: { correct: boolean; fluent: boolean },
): boolean {
  const key = `${topicId}:${factKey}`;
  const stat: FactStat = factsMap[key] ?? {
    seen: 0,
    correct: 0,
    fastCorrect: 0,
    streakFast: 0,
    mastered: false,
    needsReview: false,
    lastSeenAt: 0,
  };
  stat.seen += 1;
  stat.lastSeenAt = Date.now();
  if (opts.correct) {
    stat.correct += 1;
    stat.needsReview = false;
    if (opts.fluent) {
      stat.fastCorrect += 1;
      stat.streakFast += 1;
    } else {
      stat.streakFast = Math.max(0, stat.streakFast - 1);
    }
  } else {
    stat.streakFast = 0;
    if (stat.mastered) stat.needsReview = true;
  }
  let newlyMastered = false;
  if (!stat.mastered && (stat.streakFast >= 3 || stat.fastCorrect >= 7)) {
    stat.mastered = true;
    newlyMastered = true;
  }
  factsMap[key] = stat;
  return newlyMastered;
}

export function localDateKey(ts: number): string {
  const d = new Date(ts);
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

export function todayActiveSeconds(sessions: SessionRecord[], learnerId: string, now = Date.now()): number {
  const today = localDateKey(now);
  return sessions.reduce(
    (sum, s) => (s.learnerId === learnerId && localDateKey(s.endedAt) === today ? sum + s.activeSeconds : sum),
    0,
  );
}

export function computeDayStreak(
  sessions: SessionRecord[],
  learnerId: string,
  now = Date.now(),
): { days: number; practicedToday: boolean } {
  const dates = new Set<string>();
  for (const s of sessions) {
    if (s.learnerId === learnerId && s.answered > 0) dates.add(localDateKey(s.endedAt));
  }
  const DAY = 86_400_000;
  const todayKey = localDateKey(now);
  let cursor = now;
  if (!dates.has(todayKey)) cursor = now - DAY;
  let days = 0;
  while (dates.has(localDateKey(cursor))) {
    days++;
    cursor -= DAY;
  }
  return { days, practicedToday: dates.has(todayKey) };
}

export function totalStars(sessions: SessionRecord[], learnerId: string): number {
  return sessions.reduce((sum, s) => (s.learnerId === learnerId ? sum + s.stars : sum), 0);
}

export function totalPracticeSeconds(sessions: SessionRecord[], learnerId: string): number {
  return sessions.reduce((sum, s) => (s.learnerId === learnerId ? sum + s.activeSeconds : sum), 0);
}

export function masteredFactCount(factsMap: Record<string, FactStat> | undefined): number {
  if (!factsMap) return 0;
  return Object.values(factsMap).filter((f) => f.mastered).length;
}

export function gradeMastery(progressMap: Record<string, TopicProgress> | undefined, grade: Grade): number {
  const topics = TOPICS_BY_GRADE[grade];
  if (!progressMap) return 0;
  const sum = topics.reduce((acc, t) => acc + topicMastery(progressMap[t.id]), 0);
  return Math.round(sum / topics.length);
}

export function recentSessionsForLearner(
  sessions: SessionRecord[],
  learnerId: string,
  limit = 8,
): SessionRecord[] {
  return sessions
    .filter((s) => s.learnerId === learnerId)
    .sort((a, b) => b.endedAt - a.endedAt)
    .slice(0, limit);
}

export function missedSummary(items: MissedItem[]): MissedItem[] {
  // Keep one row per unique prompt for the review list, marking resolved if later answered right.
  const map = new Map<string, MissedItem>();
  for (const item of items) {
    const key = `${item.questionPrompt}|${item.mathText ?? ''}`;
    const prev = map.get(key);
    if (prev) {
      prev.resolved = prev.resolved || item.resolved;
    } else {
      map.set(key, { ...item });
    }
  }
  return [...map.values()];
}

export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.ceil(totalSeconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, '0')}`;
}

export function formatMinutes(seconds: number): string {
  if (seconds < 60) return `${Math.round(seconds)}s`;
  const mins = Math.floor(seconds / 60);
  const rem = Math.round(seconds % 60);
  return rem > 0 ? `${mins}m ${rem}s` : `${mins} min`;
}

export function relativeDayLabel(ts: number, now = Date.now()): string {
  const diffDays = Math.round((Date.parse(localDateKey(now)) - Date.parse(localDateKey(ts))) / 86_400_000);
  const time = new Date(ts).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  if (diffDays === 0) return `Today · ${time}`;
  if (diffDays === 1) return `Yesterday · ${time}`;
  return `${new Date(ts).toLocaleDateString([], { month: 'short', day: 'numeric' })} · ${time}`;
}
