export type Grade = 1 | 2;

export type TopicCategory = 'addition' | 'subtraction' | 'number-sense' | 'multiplication' | 'word-problems';

export type IconName =
  | 'plus'
  | 'minus'
  | 'multiply'
  | 'blocks'
  | 'puzzle'
  | 'steps'
  | 'compare'
  | 'book'
  | 'clock'
  | 'star'
  | 'flame'
  | 'trophy'
  | 'check'
  | 'x'
  | 'backspace'
  | 'volume'
  | 'pause'
  | 'play'
  | 'arrowRight'
  | 'arrowLeft'
  | 'settings'
  | 'users'
  | 'grid'
  | 'sparkles'
  | 'lock'
  | 'download'
  | 'upload'
  | 'trash'
  | 'refresh'
  | 'target'
  | 'lightbulb'
  | 'chart'
  | 'chevronDown'
  | 'plusCircle'
  | 'calendar'
  | 'award'
  | 'home';

export type VisualSpec =
  | { kind: 'tenFrame'; a: number; b: number; mode: 'add' | 'subtract' | 'compare' }
  | { kind: 'blocks'; hundreds: number; tens: number; ones: number; label?: string }
  | { kind: 'array'; rows: number; cols: number }
  | { kind: 'numberLine'; start: number; step: number; hops: number; endPad?: number }
  | { kind: 'groups'; groups: number; perGroup: number }
  | { kind: 'compareBars'; a: number; b: number };

export interface Question {
  uid: string;
  topicId: string;
  band: 1 | 2 | 3;
  kind: 'number' | 'operator';
  /** Full accessible / read-aloud question */
  prompt: string;
  /** Big equation with □ for the unknown, e.g. "8 + □ = 15" */
  mathText?: string;
  /** Text-based prompt (used when mathText is absent or as a subtitle) */
  textPrompt?: string;
  /** Optional story paragraph for word problems */
  story?: string;
  /** Canonical answer string ("15", "<", etc.) */
  answer: string;
  answerNumeric?: number;
  choices?: string[];
  /** Short strategy explanation shown when reviewing a mistake */
  tip: string;
  visual?: VisualSpec;
  /** Fact identity for mastery matrix, scoped by topicId */
  factKey?: string;
  factPair?: [number, number];
}

export interface FactGridSpec {
  rows: number[];
  cols: number[];
  hasCell: (row: number, col: number) => boolean;
  cellLabel: (row: number, col: number) => string;
  makeFactKey: (row: number, col: number) => string;
  totalCells: number;
  summaryLabel: string;
}

export interface TopicDefinition {
  id: string;
  grade: Grade;
  title: string;
  shortTitle: string;
  description: string;
  longDescription: string;
  category: TopicCategory;
  categoryLabel: string;
  icon: IconName;
  color: string;
  softColor: string;
  darkColor: string;
  accentShadow: string;
  bandNames: [string, string, string];
  bandDescriptions: [string, string, string];
  sample: string;
  defaultTargetMs: number;
  factGrid?: FactGridSpec;
}

export interface BandStat {
  seen: number;
  correct: number;
  score: number;
}

export interface TopicProgress {
  bands: Record<1 | 2 | 3, BandStat>;
  bestStreak: number;
  sessions: number;
}

export interface FactStat {
  seen: number;
  correct: number;
  fastCorrect: number;
  streakFast: number;
  mastered: boolean;
  needsReview: boolean;
  lastSeenAt: number;
}

export interface MissedItem {
  questionPrompt: string;
  mathText?: string;
  answer: string;
  given: string;
  tip: string;
  resolved: boolean;
}

export interface SessionRecord {
  id: string;
  learnerId: string;
  topicId: string;
  topicTitle: string;
  grade: Grade;
  startedAt: number;
  endedAt: number;
  plannedSeconds: number;
  activeSeconds: number;
  answered: number;
  correct: number;
  fluent: number;
  bestStreak: number;
  totalMsOnAnswered: number;
  stars: number;
  newlyMasteredFacts: string[];
  missed: MissedItem[];
  topicBreakdown: Record<string, { answered: number; correct: number }>;
}

export interface Learner {
  id: string;
  name: string;
  grade: Grade;
  avatar: string;
  createdAt: number;
  dailyGoalMinutes: number;
}

export interface Preferences {
  sound: boolean;
  fluencySeconds: number;
  sessionSeconds: number;
}

export interface PersistedState {
  version: 1;
  learners: Learner[];
  activeLearnerId: string | null;
  progressByLearner: Record<string, Record<string, TopicProgress>>;
  factsByLearner: Record<string, Record<string, FactStat>>;
  sessions: SessionRecord[];
  preferences: Preferences;
}

export interface PracticeConfig {
  mode: 'topic' | 'mix';
  topicId?: string;
  grade: Grade;
  durationSeconds: number;
  focusPairs?: Array<[number, number]>;
  focusLabel?: string;
}
