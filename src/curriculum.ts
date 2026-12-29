import type { FactGridSpec, Grade, Question, TopicDefinition } from './types';

export function range(from: number, to: number): number[] {
  const out: number[] = [];
  for (let i = from; i <= to; i++) out.push(i);
  return out;
}

function buildFactGrid(
  rows: number[],
  cols: number[],
  hasCell: (r: number, c: number) => boolean,
  cellLabel: (r: number, c: number) => string,
  makeFactKey: (r: number, c: number) => string,
  summaryLabel: string,
): FactGridSpec {
  let total = 0;
  for (const r of rows) {
    for (const c of cols) {
      if (hasCell(r, c)) total++;
    }
  }
  return { rows, cols, hasCell, cellLabel, makeFactKey, totalCells: total, summaryLabel };
}

const teal = { color: '#14b8a6', softColor: '#e6fbf7', darkColor: '#0f766e', accentShadow: '#0d9488' };
const coral = { color: '#fb7185', softColor: '#fff0f2', darkColor: '#be123c', accentShadow: '#e11d48' };
const sky = { color: '#0ea5e9', softColor: '#eaf7ff', darkColor: '#0369a1', accentShadow: '#0284c7' };
const violet = { color: '#8b5cf6', softColor: '#f3efff', darkColor: '#6d28d9', accentShadow: '#7c3aed' };
const amber = { color: '#f59e0b', softColor: '#fff7e0', darkColor: '#92400e', accentShadow: '#d97706' };
const green = { color: '#22c55e', softColor: '#ecfdf2', darkColor: '#15803d', accentShadow: '#16a34a' };

export const TOPICS: TopicDefinition[] = [
  // ───────────────────────────── GRADE 1 ─────────────────────────────
  {
    id: 'g1-add-10',
    grade: 1,
    title: 'Adding to 10',
    shortTitle: 'Add to 10',
    description: 'Sums up to 10 with speedy recall',
    longDescription: 'Master basic addition facts with sums from 0 to 10. Ten-frame hints help you see the parts inside every number.',
    category: 'addition',
    categoryLabel: 'Addition',
    icon: 'plus',
    ...teal,
    bandNames: ['Sums to 5', 'Sums to 10', 'Mixed Facts'],
    bandDescriptions: [
      'Small numbers and sums up to 5 to build confidence.',
      'Sums from 4 to 10 with all combinations.',
      'All addition facts to 10, focusing on tricky ones.',
    ],
    sample: '4 + 5 = □',
    defaultTargetMs: 7000,
    factGrid: buildFactGrid(
      range(0, 10),
      range(0, 10),
      (a, b) => a + b <= 10,
      (a, b) => `${a}+${b}`,
      (a, b) => `${a}+${b}`,
      'Sums up to 10',
    ),
  },
  {
    id: 'g1-sub-10',
    grade: 1,
    title: 'Subtracting within 10',
    shortTitle: 'Subtract to 10',
    description: 'Take-away facts with answers 0 to 10',
    longDescription: 'Practice taking away numbers within 10. See counters disappear and learn related addition facts.',
    category: 'subtraction',
    categoryLabel: 'Subtraction',
    icon: 'minus',
    ...coral,
    bandNames: ['Within 5', 'Within 10', 'Tricky Take-Aways'],
    bandDescriptions: [
      'Take away from numbers up to 5.',
      'Subtract 0–5 from numbers up to 10.',
      'All subtraction facts with numbers up to 10.',
    ],
    sample: '9 − 4 = □',
    defaultTargetMs: 7000,
    factGrid: buildFactGrid(
      range(0, 10),
      range(0, 10),
      (a, b) => b <= a,
      (a, b) => `${a}−${b}`,
      (a, b) => `${a}-${b}`,
      'Differences within 10',
    ),
  },
  {
    id: 'g1-add-20',
    grade: 1,
    title: 'Adding to 20',
    shortTitle: 'Add to 20',
    description: 'Doubles, teen sums & making ten',
    longDescription: 'Grow from sums to 12 into bridging across 10 with sums up to 20. Learn the “make a ten” strategy.',
    category: 'addition',
    categoryLabel: 'Addition',
    icon: 'plus',
    ...sky,
    bandNames: ['Friendly Tens', 'Sums to 16', 'Bridge to 20'],
    bandDescriptions: [
      'Make tens, doubles, and adding 1 or 2.',
      'Sums from 9 to 16 using make-a-ten.',
      'Larger sums from 12 to 20 at full speed.',
    ],
    sample: '8 + 7 = □',
    defaultTargetMs: 8000,
    factGrid: buildFactGrid(
      range(1, 10),
      range(1, 10),
      (a, b) => a + b <= 20,
      (a, b) => `${a}+${b}`,
      (a, b) => `${a}+${b}`,
      'Facts with addends 1–10',
    ),
  },
  {
    id: 'g1-sub-20',
    grade: 1,
    title: 'Subtracting within 20',
    shortTitle: 'Subtract to 20',
    description: 'Crossing ten and counting back',
    longDescription: 'Practice teen subtraction by going back to ten first. Visual ten-frames make tricky problems click.',
    category: 'subtraction',
    categoryLabel: 'Subtraction',
    icon: 'minus',
    ...violet,
    bandNames: ['Back to 10', 'Teen Facts', 'Bridge Down'],
    bandDescriptions: [
      'Count back small amounts and subtract 10.',
      'Subtract from numbers 11 to 18.',
      'Trickier take-aways from numbers up to 20.',
    ],
    sample: '14 − 6 = □',
    defaultTargetMs: 8500,
    factGrid: buildFactGrid(
      range(1, 20),
      range(1, 10),
      (a, b) => b <= a,
      (a, b) => `${a}−${b}`,
      (a, b) => `${a}-${b}`,
      'Minuends 1–20, subtrahends 1–10',
    ),
  },
  {
    id: 'g1-place-value',
    grade: 1,
    title: 'Tens & Ones',
    shortTitle: 'Tens & Ones',
    description: 'Place value and expanded form to 100',
    longDescription: 'Build two-digit numbers from tens and ones, spot digits, and connect expanded form like 40 + 7 to 47.',
    category: 'number-sense',
    categoryLabel: 'Number Sense',
    icon: 'blocks',
    ...amber,
    bandNames: ['Tens & Ones', 'Expanded Form', 'Number Builder'],
    bandDescriptions: [
      'Recognize tens and ones in numbers to 50.',
      'Connect tens + ones to two-digit numbers.',
      'Mix of expanded form and place value to 100.',
    ],
    sample: '40 + □ = 47',
    defaultTargetMs: 11000,
  },
  {
    id: 'g1-missing',
    grade: 1,
    title: 'Number Bonds',
    shortTitle: 'Missing Numbers',
    description: 'Find the missing number to make 20',
    longDescription: 'Solve puzzles like 8 + □ = 15 by thinking about part-part-whole and inverse operations.',
    category: 'number-sense',
    categoryLabel: 'Number Bonds',
    icon: 'puzzle',
    ...green,
    bandNames: ['Bonds to 10', 'Bonds to 20', 'Puzzle Mix'],
    bandDescriptions: [
      'Missing addends in sums up to 10.',
      'Missing numbers in addition and subtraction to 20.',
      'All three positions of the missing number.',
    ],
    sample: '8 + □ = 15',
    defaultTargetMs: 11000,
  },

  // ───────────────────────────── GRADE 2 ─────────────────────────────
  {
    id: 'g2-add-100',
    grade: 2,
    title: 'Add within 100',
    shortTitle: 'Add to 100',
    description: 'Two-digit sums with & without regrouping',
    longDescription: 'Add ones, tens, and two-digit numbers within 100. Build mental strategies from no-regrouping to carrying tens.',
    category: 'addition',
    categoryLabel: 'Addition',
    icon: 'plus',
    ...teal,
    bandNames: ['Add Ones & Tens', 'Start Regrouping', 'Regroup Master'],
    bandDescriptions: [
      'Two-digit plus one-digit without regrouping, and tens.',
      'Regrouping ones or adding two two-digit numbers.',
      'Two-digit plus two-digit with regrouping to 99.',
    ],
    sample: '36 + 27 = □',
    defaultTargetMs: 10000,
  },
  {
    id: 'g2-sub-100',
    grade: 2,
    title: 'Subtract within 100',
    shortTitle: 'Subtract to 100',
    description: 'Two-digit differences & regrouping',
    longDescription: 'Subtract within 100 using place value and breaking numbers apart. Hints show base-ten blocks.',
    category: 'subtraction',
    categoryLabel: 'Subtraction',
    icon: 'minus',
    ...coral,
    bandNames: ['Friendly Take-Aways', 'Borrow Ones', 'Two-Digit Mix'],
    bandDescriptions: [
      'Subtract tens or ones without borrowing.',
      'Borrow a ten from a two-digit number.',
      'Two-digit minus two-digit with regrouping.',
    ],
    sample: '52 − 18 = □',
    defaultTargetMs: 10000,
  },
  {
    id: 'g2-place-value',
    grade: 2,
    title: 'Place Value to 1,000',
    shortTitle: 'Place Value',
    description: 'Hundreds, tens, ones & zero placeholders',
    longDescription: 'Understand three-digit numbers with base-ten blocks, expanded form, and tricky zero placeholders like 407.',
    category: 'number-sense',
    categoryLabel: 'Number Sense',
    icon: 'blocks',
    ...amber,
    bandNames: ['Hundreds', 'Expanded Form', 'Zero Detectives'],
    bandDescriptions: [
      'Build and read numbers up to 500.',
      'Break 3-digit numbers into hundreds, tens, and ones.',
      'Master zero placeholders and mixed forms.',
    ],
    sample: '300 + 40 + □ = 346',
    defaultTargetMs: 12000,
  },
  {
    id: 'g2-skip-count',
    grade: 2,
    title: 'Skip Counting',
    shortTitle: 'Skip Count',
    description: 'Count by 2s, 3s, 5s, 10s, 25s & 100s',
    longDescription: 'Hop forward and backward along number lines. Skip counting builds the foundation for multiplication.',
    category: 'number-sense',
    categoryLabel: 'Patterns',
    icon: 'steps',
    ...sky,
    bandNames: ['2s, 5s & 10s', 'New Starters', 'Super Hops'],
    bandDescriptions: [
      'Count by 2s, 5s, and 10s from multiples.',
      'Skip from odd numbers, 5s endings, and count back.',
      'Count by 3s, 4s, 25s, 100s, and backward.',
    ],
    sample: '15, 25, 35, □',
    defaultTargetMs: 10000,
  },
  {
    id: 'g2-multiply',
    grade: 2,
    title: 'Multiply Basics',
    shortTitle: 'Multiply',
    description: 'Equal groups, arrays & early facts',
    longDescription: 'Explore multiplication as equal groups and arrays, then build fluency with facts from 1 × 1 to 10 × 10.',
    category: 'multiplication',
    categoryLabel: 'Multiplication',
    icon: 'multiply',
    ...violet,
    bandNames: ['Equal Groups', 'Core Factors', 'Fact Builder'],
    bandDescriptions: [
      'Multiply by 1, 2, 5, and 10 with small groups.',
      'Factors 2, 3, 4, 5, and 10 up to 10.',
      'Mix all multiplication facts up to 10 × 10.',
    ],
    sample: '4 × 5 = □',
    defaultTargetMs: 9000,
    factGrid: buildFactGrid(
      range(1, 10),
      range(1, 10),
      () => true,
      (a, b) => `${a}×${b}`,
      (a, b) => `${a}×${b}`,
      'Facts from 1×1 to 10×10',
    ),
  },
  {
    id: 'g2-word',
    grade: 2,
    title: 'Story Problems',
    shortTitle: 'Word Problems',
    description: 'Everyday stories with +, − and groups',
    longDescription: 'Read short stories about stickers, seashells, and rockets, decide the operation, and solve step by step.',
    category: 'word-problems',
    categoryLabel: 'Word Problems',
    icon: 'book',
    ...green,
    bandNames: ['Stories to 20', 'Stories to 80', 'Challenge Stories'],
    bandDescriptions: [
      'One-step join, take-away, and missing-number stories.',
      'Larger numbers and “how many more” comparisons.',
      'Regrouping stories and equal groups.',
    ],
    sample: 'Mia has 12 shells. She finds 5 more…',
    defaultTargetMs: 15000,
  },
];

export const TOPICS_BY_GRADE: Record<Grade, TopicDefinition[]> = {
  1: TOPICS.filter((t) => t.grade === 1),
  2: TOPICS.filter((t) => t.grade === 2),
};

export const TOPIC_MAP: Record<string, TopicDefinition> = Object.fromEntries(
  TOPICS.map((t) => [t.id, t]),
);

export function getTopic(id: string): TopicDefinition {
  return TOPIC_MAP[id] ?? TOPICS[0];
}

export function questionSignature(q: Question): string {
  return `${q.topicId}|${q.mathText ?? q.textPrompt ?? q.story}|${q.answer}`;
}

// ───────────────────────────── RNG helpers ─────────────────────────────

type Rng = () => number;

const ri = (min: number, max: number, rng: Rng): number => {
  if (max <= min) return min;
  return Math.floor(rng() * (max - min + 1)) + min;
};

const pick = <T,>(arr: readonly T[], rng: Rng): T => arr[Math.floor(rng() * arr.length)];

let uidCounter = 0;
function nextUid(): string {
  uidCounter += 1;
  return `q-${Date.now().toString(36)}-${uidCounter.toString(36)}-${Math.floor(Math.random() * 1e5).toString(36)}`;
}

function makeNumberQ(args: {
  topicId: string;
  band: 1 | 2 | 3;
  prompt: string;
  answer: number;
  tip: string;
  mathText?: string;
  textPrompt?: string;
  story?: string;
  visual?: Question['visual'];
  factKey?: string;
  factPair?: [number, number];
}): Question {
  return {
    uid: nextUid(),
    topicId: args.topicId,
    band: args.band,
    kind: 'number',
    prompt: args.prompt,
    mathText: args.mathText,
    textPrompt: args.textPrompt,
    story: args.story,
    answer: String(args.answer),
    answerNumeric: args.answer,
    tip: args.tip,
    visual: args.visual,
    factKey: args.factKey,
    factPair: args.factPair,
  };
}

function speakableMath(a: number, op: string, b: number): string {
  const opWord = op === '+' ? 'plus' : op === '-' ? 'minus' : 'times';
  return `What is ${a} ${opWord} ${b}?`;
}

function addTip(a: number, b: number, sum: number): string {
  if (b === 0) return `Adding 0 keeps a number the same: ${a} + 0 = ${a}.`;
  if (a === b) return `${a} + ${a} is a doubles fact. Double ${a} is ${sum}!`;
  if (sum === 10) return `${a} and ${b} are best friends to 10! They always make 10 together.`;
  if (a === 10 || b === 10) {
    const other = a === 10 ? b : a;
    return `When you add to 10, the tens digit stays 1: 10 + ${other} = ${sum}.`;
  }
  if (a > 10 && b > 10) {
    return `Add tens and ones separately: ${a} + ${b} = ${sum}. Try counting on by tens first.`;
  }
  if (sum > 10 && Math.max(a, b) >= 5 && Math.min(a, b) >= 2) {
    const big = Math.max(a, b);
    const small = Math.min(a, b);
    const need = 10 - big;
    const rest = small - need;
    if (need > 0 && rest >= 0) {
      return `Make a ten! ${big} needs ${need} to make 10. Take ${need} from ${small}, leaving ${rest}. So 10 + ${rest} = ${sum}.`;
    }
  }
  const big = Math.max(a, b);
  const small = Math.min(a, b);
  return `Put ${big} in your head and count on ${small} more to land on ${sum}.`;
}

function subTip(a: number, b: number, diff: number): string {
  if (b === 0) return `Taking away 0 leaves everything: ${a} − 0 = ${a}.`;
  if (a === b) return `Taking a number away from itself leaves 0: ${a} − ${a} = 0.`;
  if (a > 10 && b > a - 10 && b < a) {
    const toTen = a - 10;
    const remaining = b - toTen;
    return `Go back to 10 first: ${a} − ${toTen} = 10. Then take away ${remaining} more: 10 − ${remaining} = ${diff}.`;
  }
  if (b === 10) return `Subtracting 10 removes one ten: ${a} − 10 = ${diff}.`;
  if (b <= 3) return `Count back ${b} from ${a}: ${Array.from({ length: b }, (_, i) => a - i - 1).join(', ')}. You land on ${diff}!`;
  return `Think of the related addition fact: ${diff} + ${b} = ${a}, so ${a} − ${b} = ${diff}.`;
}

function validPairForSum(
  sum: number,
  minA: number,
  maxA: number,
  minB: number,
  maxB: number,
  rng: Rng,
): [number, number] {
  const lo = Math.max(minA, sum - maxB);
  const hi = Math.min(maxA, sum - minB);
  const a = ri(lo, Math.max(lo, hi), rng);
  return [a, sum - a];
}

function validFocusPair(
  topicId: string,
  focusPairs: Array<[number, number]> | undefined,
  fallback: () => [number, number],
  rng: Rng,
): [number, number] {
  if (focusPairs && focusPairs.length > 0 && rng() < 0.85) {
    const chosen = pick(focusPairs, rng);
    return [chosen[0], chosen[1]];
  }
  void topicId;
  return fallback();
}

// ───────────────────────────── Topic generators ─────────────────────────────

function genG1Add10(band: 1 | 2 | 3, rng: Rng, focus?: Array<[number, number]>): Question {
  const [a, b] = validFocusPair(
    'g1-add-10',
    focus?.filter(([x, y]) => x >= 0 && x <= 10 && y >= 0 && y <= 10 && x + y <= 10),
    () => {
      if (band === 1) {
        const sum = ri(0, 5, rng);
        const x = ri(0, sum, rng);
        return [x, sum - x];
      }
      if (band === 2) {
        const sum = ri(4, 10, rng);
        const x = ri(0, sum, rng);
        return [x, sum - x];
      }
      return validPairForSum(ri(2, 10, rng), 0, 10, 0, 10, rng);
    },
    rng,
  );
  const sum = a + b;
  return makeNumberQ({
    topicId: 'g1-add-10',
    band,
    prompt: speakableMath(a, '+', b),
    mathText: `${a} + ${b} = □`,
    answer: sum,
    tip: addTip(a, b, sum),
    visual: { kind: 'tenFrame', a, b, mode: 'add' },
    factKey: `${a}+${b}`,
    factPair: [a, b],
  });
}

function genG1Sub10(band: 1 | 2 | 3, rng: Rng, focus?: Array<[number, number]>): Question {
  const [a, b] = validFocusPair(
    'g1-sub-10',
    focus?.filter(([x, y]) => x >= 0 && x <= 10 && y >= 0 && y <= x),
    () => {
      if (band === 1) {
        const x = ri(1, 5, rng);
        return [x, ri(0, x, rng)];
      }
      if (band === 2) {
        const x = ri(4, 10, rng);
        return [x, ri(0, Math.min(5, x), rng)];
      }
      const x = ri(5, 10, rng);
      return [x, ri(2, x, rng)];
    },
    rng,
  );
  const diff = a - b;
  return makeNumberQ({
    topicId: 'g1-sub-10',
    band,
    prompt: speakableMath(a, '-', b),
    mathText: `${a} − ${b} = □`,
    answer: diff,
    tip: subTip(a, b, diff),
    visual: { kind: 'tenFrame', a, b, mode: 'subtract' },
    factKey: `${a}-${b}`,
    factPair: [a, b],
  });
}

function genG1Add20(band: 1 | 2 | 3, rng: Rng, focus?: Array<[number, number]>): Question {
  const [a, b] = validFocusPair(
    'g1-add-20',
    focus?.filter(([x, y]) => x >= 1 && x <= 10 && y >= 1 && y <= 10 && x + y <= 20),
    () => {
      if (band === 1) {
        const roll = rng();
        if (roll < 0.35) return [10, ri(1, 9, rng)];
        if (roll < 0.6) {
          const d = ri(2, 7, rng);
          return [d, d];
        }
        const small = ri(1, 2, rng);
        const big = ri(3, 9, rng);
        return rng() < 0.5 ? [big, small] : [small, big];
      }
      if (band === 2) return validPairForSum(ri(9, 16, rng), 2, 8, 2, 10, rng);
      return validPairForSum(ri(12, 20, rng), 3, 10, 2, 10, rng);
    },
    rng,
  );
  const sum = a + b;
  return makeNumberQ({
    topicId: 'g1-add-20',
    band,
    prompt: speakableMath(a, '+', b),
    mathText: `${a} + ${b} = □`,
    answer: sum,
    tip: addTip(a, b, sum),
    visual: { kind: 'tenFrame', a, b, mode: 'add' },
    factKey: `${a}+${b}`,
    factPair: [a, b],
  });
}

function genG1Sub20(band: 1 | 2 | 3, rng: Rng, focus?: Array<[number, number]>): Question {
  const [a, b] = validFocusPair(
    'g1-sub-20',
    focus?.filter(([x, y]) => x >= 1 && x <= 20 && y >= 1 && y <= 10 && y <= x),
    () => {
      if (band === 1) {
        if (rng() < 0.3) {
          const x = ri(10, 20, rng);
          return [x, 10];
        }
        const x = ri(6, 14, rng);
        return [x, ri(1, Math.min(5, x), rng)];
      }
      if (band === 2) {
        const x = ri(11, 18, rng);
        return [x, ri(2, 9, rng)];
      }
      const x = ri(11, 20, rng);
      return [x, ri(5, 10, rng)];
    },
    rng,
  );
  const diff = a - b;
  return makeNumberQ({
    topicId: 'g1-sub-20',
    band,
    prompt: speakableMath(a, '-', b),
    mathText: `${a} − ${b} = □`,
    answer: diff,
    tip: subTip(a, b, diff),
    visual: { kind: 'tenFrame', a, b, mode: 'subtract' },
    factKey: `${a}-${b}`,
    factPair: [a, b],
  });
}

function genG1PlaceValue(band: 1 | 2 | 3, rng: Rng): Question {
  const roll = rng();
  if (band === 1) {
    if (roll < 0.55) {
      const t = ri(1, 4, rng);
      const o = ri(0, 9, rng);
      const n = t * 10 + o;
      return makeNumberQ({
        topicId: 'g1-place-value',
        band,
        prompt: `What number has ${t} tens and ${o} ones?`,
        textPrompt: `What number has ${t} ${t === 1 ? 'ten' : 'tens'} and ${o} ${o === 1 ? 'one' : 'ones'}?`,
        answer: n,
        tip: `${t} ${t === 1 ? 'ten' : 'tens'} make ${t * 10}, and ${o} ${o === 1 ? 'one' : 'ones'} add ${o}. So ${t * 10} + ${o} = ${n}.`,
        visual: { kind: 'blocks', hundreds: 0, tens: t, ones: o },
      });
    }
    const n = ri(11, 50, rng);
    const askTens = roll < 0.8;
    const ans = askTens ? Math.floor(n / 10) : n % 10;
    return makeNumberQ({
      topicId: 'g1-place-value',
      band,
      prompt: askTens ? `How many tens are in ${n}?` : `What is the ones digit in ${n}?`,
      textPrompt: askTens ? `How many tens are in ${n}?` : `What is the ones digit in ${n}?`,
      answer: ans,
      tip: askTens
        ? `In ${n}, the digit on the left is in the tens place. There are ${Math.floor(n / 10)} tens (${Math.floor(n / 10) * 10}).`
        : `In ${n}, the digit on the right is in the ones place. The ones digit is ${n % 10}.`,
      visual: { kind: 'blocks', hundreds: 0, tens: Math.floor(n / 10), ones: n % 10 },
    });
  }

  if (band === 2) {
    const t = ri(1, 9, rng);
    const o = ri(1, 9, rng);
    const n = t * 10 + o;
    if (roll < 0.4) {
      return makeNumberQ({
        topicId: 'g1-place-value',
        band,
        prompt: `What is ${t * 10} plus what number to make ${n}?`,
        mathText: `${t * 10} + □ = ${n}`,
        answer: o,
        tip: `${n} has ${t} tens (${t * 10}) and ${o} ones. What is left after ${t * 10}? Just ${o}!`,
        visual: { kind: 'blocks', hundreds: 0, tens: t, ones: o },
      });
    }
    if (roll < 0.75) {
      return makeNumberQ({
        topicId: 'g1-place-value',
        band,
        prompt: `${t * 10} plus blank equals ${n}. What number goes in the blank?`,
        mathText: `□ + ${o} = ${n}`,
        answer: t * 10,
        tip: `${n} has ${t} tens, which is ${t * 10}. So ${t * 10} + ${o} = ${n}.`,
        visual: { kind: 'blocks', hundreds: 0, tens: t, ones: o },
      });
    }
    return makeNumberQ({
      topicId: 'g1-place-value',
      band,
      prompt: `What number has ${t} tens and ${o} ones?`,
      textPrompt: `What number has ${t} tens and ${o} ones?`,
      answer: n,
      tip: `${t} tens = ${t * 10} and ${o} ones = ${o}. Put them together: ${t * 10} + ${o} = ${n}.`,
      visual: { kind: 'blocks', hundreds: 0, tens: t, ones: o },
    });
  }

  // Band 3
  const t = ri(1, 9, rng);
  const o = ri(0, 9, rng);
  const n = t * 10 + o;
  if (roll < 0.34) {
    return makeNumberQ({
      topicId: 'g1-place-value',
      band,
      prompt: `${t} tens plus ${o} ones equals what number?`,
      mathText: `${t} tens + ${o} ones = □`,
      answer: n,
      tip: `${t} tens make ${t * 10}. Add ${o} ones: ${t * 10} + ${o} = ${n}.`,
      visual: { kind: 'blocks', hundreds: 0, tens: t, ones: o },
    });
  }
  if (roll < 0.68) {
    const missingTens = rng() < 0.5;
    return missingTens
      ? makeNumberQ({
          topicId: 'g1-place-value',
          band,
          prompt: `What number plus ${o} equals ${n}?`,
          mathText: `□ + ${o} = ${n}`,
          answer: t * 10,
          tip: `Only the ones are shown separately. The tens part of ${n} is ${t * 10}.`,
          visual: { kind: 'blocks', hundreds: 0, tens: t, ones: o },
        })
      : makeNumberQ({
          topicId: 'g1-place-value',
          band,
          prompt: `${t * 10} plus what number equals ${n}?`,
          mathText: `${t * 10} + □ = ${n}`,
          answer: o,
          tip: `${n} = ${t * 10} + ${o}. The ones part is ${o}.`,
          visual: { kind: 'blocks', hundreds: 0, tens: t, ones: o },
        });
  }
  const askTens = rng() < 0.5;
  return makeNumberQ({
    topicId: 'g1-place-value',
    band,
    prompt: askTens ? `How many tens are in ${n}?` : `How many ones are in ${n}?`,
    textPrompt: askTens ? `How many tens are in ${n}?` : `How many ones are in ${n}?`,
    answer: askTens ? t : o,
    tip: askTens
      ? `In ${n}, the tens digit is ${t} (worth ${t * 10}).`
      : `In ${n}, the ones digit is ${o} (the rightmost digit).`,
    visual: { kind: 'blocks', hundreds: 0, tens: t, ones: o },
  });
}

function genG1Missing(band: 1 | 2 | 3, rng: Rng): Question {
  if (band === 1) {
    const sum = ri(4, 10, rng);
    const known = ri(0, sum, rng);
    const missing = sum - known;
    const leftBlank = rng() < 0.4;
    return makeNumberQ({
      topicId: 'g1-missing',
      band,
      prompt: leftBlank
        ? `Blank plus ${known} equals ${sum}. What is the missing number?`
        : `${known} plus blank equals ${sum}. What is the missing number?`,
      mathText: leftBlank ? `□ + ${known} = ${sum}` : `${known} + □ = ${sum}`,
      answer: missing,
      tip: `Use the opposite operation! ${sum} − ${known} = ${missing}. Check: ${known} + ${missing} = ${sum}.`,
      visual: { kind: 'tenFrame', a: Math.min(known, sum), b: Math.min(missing, sum), mode: 'add' },
    });
  }

  if (band === 2) {
    if (rng() < 0.55) {
      const sum = ri(10, 20, rng);
      const known = ri(1, sum - 1, rng);
      const missing = sum - known;
      const leftBlank = rng() < 0.35;
      return makeNumberQ({
        topicId: 'g1-missing',
        band,
        prompt: leftBlank
          ? `Blank plus ${known} equals ${sum}. What is missing?`
          : `${known} plus blank equals ${sum}. What is missing?`,
        mathText: leftBlank ? `□ + ${known} = ${sum}` : `${known} + □ = ${sum}`,
        answer: missing,
        tip: `Part + part = whole. Whole − known part: ${sum} − ${known} = ${missing}.`,
        visual: { kind: 'tenFrame', a: known, b: missing, mode: 'add' },
      });
    }
    const total = ri(8, 18, rng);
    const left = ri(1, total - 1, rng);
    const taken = total - left;
    return makeNumberQ({
      topicId: 'g1-missing',
      band,
      prompt: `${total} minus blank equals ${left}. What is missing?`,
      mathText: `${total} − □ = ${left}`,
      answer: taken,
      tip: `To find how much was taken away, subtract what is left from the start: ${total} − ${left} = ${taken}.`,
      visual: { kind: 'tenFrame', a: left, b: taken, mode: 'add' },
    });
  }

  // Band 3 — three forms
  const form = ri(0, 2, rng);
  if (form === 0) {
    const b = ri(2, 9, rng);
    const diff = ri(2, 11, rng);
    const start = b + diff;
    if (start > 20) {
      return genG1Missing(2, rng);
    }
    return makeNumberQ({
      topicId: 'g1-missing',
      band,
      prompt: `Blank minus ${b} equals ${diff}. What is the starting number?`,
      mathText: `□ − ${b} = ${diff}`,
      answer: start,
      tip: `Work backwards! Add the two numbers you know: ${diff} + ${b} = ${start}. Check: ${start} − ${b} = ${diff}.`,
      visual: { kind: 'tenFrame', a: diff, b, mode: 'add' },
    });
  }
  if (form === 1) {
    const total = ri(10, 20, rng);
    const left = ri(1, total - 1, rng);
    const taken = total - left;
    return makeNumberQ({
      topicId: 'g1-missing',
      band,
      prompt: `${total} minus blank equals ${left}. What is missing?`,
      mathText: `${total} − □ = ${left}`,
      answer: taken,
      tip: `Subtract what is left from the starting number: ${total} − ${left} = ${taken}.`,
      visual: { kind: 'tenFrame', a: left, b: taken, mode: 'add' },
    });
  }
  const sum = ri(10, 20, rng);
  const a = ri(2, sum - 2, rng);
  const b = sum - a;
  const blankFirst = rng() < 0.4;
  return makeNumberQ({
    topicId: 'g1-missing',
    band,
    prompt: blankFirst
      ? `Blank plus ${b} equals ${sum}. What is missing?`
      : `${a} plus blank equals ${sum}. What is missing?`,
    mathText: blankFirst ? `□ + ${b} = ${sum}` : `${a} + □ = ${sum}`,
    answer: blankFirst ? a : b,
    tip: `Subtract to find the missing part: ${sum} − ${blankFirst ? b : a} = ${blankFirst ? a : b}.`,
    visual: { kind: 'tenFrame', a, b, mode: 'add' },
  });
}

// ───────────────────────────── Grade 2 generators ─────────────────────────────

function genG2Add100(band: 1 | 2 | 3, rng: Rng): Question {
  let a = 0;
  let b = 0;
  if (band === 1) {
    if (rng() < 0.35) {
      a = ri(1, 7, rng) * 10;
      const maxB = Math.max(1, Math.min(9, 10 - a / 10 - 1));
      b = ri(1, maxB, rng) * 10;
    } else {
      b = ri(1, 9, rng);
      const aOnes = ri(0, 9 - b, rng);
      const aTens = ri(1, 8, rng);
      a = aTens * 10 + aOnes;
    }
  } else if (band === 2) {
    if (rng() < 0.5) {
      const bOnes = ri(2, 9, rng);
      const aOnes = ri(Math.max(2, 11 - bOnes), 9, rng);
      const onesSum = aOnes + bOnes;
      const maxTensSum = Math.floor((99 - onesSum) / 10);
      const aTens = ri(1, Math.max(1, maxTensSum - 1), rng);
      const bTens = ri(0, Math.max(0, maxTensSum - aTens), rng);
      a = aTens * 10 + aOnes;
      b = bTens * 10 + bOnes;
      if (b === 0 || a + b > 99) b = bOnes;
    } else {
      const onesSum = ri(1, 8, rng);
      const aOnes = ri(0, onesSum, rng);
      const bOnes = onesSum - aOnes;
      const tensSum = ri(2, 8, rng);
      const aTens = ri(1, tensSum - 1, rng);
      const bTens = tensSum - aTens;
      a = aTens * 10 + aOnes;
      b = bTens * 10 + bOnes;
    }
  } else {
    const bOnes = ri(2, 9, rng);
    const aOnes = ri(11 - bOnes, 9, rng);
    const onesSum = aOnes + bOnes; // always 11..18
    const tensLimit = 8; // 8*10 + 18 = 98 <= 99
    const aTens = ri(1, tensLimit - 1, rng);
    const bTens = ri(1, tensLimit - aTens, rng);
    a = aTens * 10 + aOnes;
    b = bTens * 10 + bOnes;
  }
  const sum = a + b;
  const tensA = Math.floor(a / 10) * 10;
  const tip =
    b >= 10
      ? `Break apart ${b} into ${Math.floor(b / 10) * 10} and ${b % 10}: ${a} + ${Math.floor(b / 10) * 10} = ${a + Math.floor(b / 10) * 10}, then + ${b % 10} = ${sum}.`
      : a % 10 + b >= 10
        ? `Make the next ten! ${a} needs ${10 - (a % 10)} to reach ${tensA + 10}. Take ${10 - (a % 10)} from ${b}, leaving ${b - (10 - (a % 10))}. Answer: ${sum}.`
        : `Add tens and ones: ${a} + ${b} = ${sum}.`;
  return makeNumberQ({
    topicId: 'g2-add-100',
    band,
    prompt: speakableMath(a, '+', b),
    mathText: `${a} + ${b} = □`,
    answer: sum,
    tip,
    visual: { kind: 'numberLine', start: a, step: b, hops: 1 },
  });
}

function genG2Sub100(band: 1 | 2 | 3, rng: Rng): Question {
  let a = 0;
  let b = 0;
  if (band === 1) {
    if (rng() < 0.4) {
      a = ri(3, 9, rng) * 10;
      b = ri(1, a / 10, rng) * 10;
    } else {
      const t = ri(2, 9, rng);
      const o = ri(1, 9, rng);
      a = t * 10 + o;
      b = ri(1, o, rng);
    }
  } else if (band === 2) {
    if (rng() < 0.5) {
      const t = ri(2, 9, rng);
      const o = ri(1, 8, rng);
      a = t * 10 + o;
      b = ri(o + 1, 9, rng);
    } else {
      const aT = ri(2, 9, rng);
      const bT = ri(1, aT - 1, rng);
      const aO = ri(2, 9, rng);
      const bO = ri(0, aO, rng);
      a = aT * 10 + aO;
      b = bT * 10 + bO;
    }
  } else {
    const aT = ri(2, 9, rng);
    const aO = ri(0, 8, rng);
    a = aT * 10 + aO;
    b = 0;
    // Find a bOnes > aO such that a valid bTens >= 1 exists
    for (let attempt = 0; attempt < 30; attempt++) {
      const bO = ri(aO + 1, 9, rng);
      const maxBT = Math.floor((a - bO - 1) / 10);
      if (maxBT >= 1) {
        const bT = ri(1, maxBT, rng);
        b = bT * 10 + bO;
        break;
      }
    }
    if (b === 0 || b >= a) {
      a = 52;
      b = 18;
    }
  }
  const diff = a - b;
  const tensB = Math.floor(b / 10) * 10;
  const onesB = b % 10;
  const tip =
    b >= 10
      ? `Break apart ${b}: ${a} − ${tensB} = ${a - tensB}, then take away ${onesB} more: ${a - tensB} − ${onesB} = ${diff}.`
      : a % 10 < b
        ? `Borrow a ten! ${a} becomes ${Math.floor(a / 10) - 1} tens and ${a % 10 + 10} ones. ${a % 10 + 10} − ${b} = ${a % 10 + 10 - b}, so the answer is ${diff}.`
        : `Count back or subtract ones: ${a} − ${b} = ${diff}.`;
  return makeNumberQ({
    topicId: 'g2-sub-100',
    band,
    prompt: speakableMath(a, '-', b),
    mathText: `${a} − ${b} = □`,
    answer: diff,
    tip,
    visual: { kind: 'blocks', hundreds: 0, tens: Math.floor(a / 10), ones: a % 10 },
  });
}

function genG2PlaceValue(band: 1 | 2 | 3, rng: Rng): Question {
  const roll = rng();
  if (band === 1) {
    const h = ri(1, 4, rng);
    const t = ri(1, 9, rng);
    const o = ri(0, 9, rng);
    const n = h * 100 + t * 10 + o;
    if (roll < 0.5) {
      return makeNumberQ({
        topicId: 'g2-place-value',
        band,
        prompt: `What number has ${h} hundreds, ${t} tens, and ${o} ones?`,
        textPrompt: `What number is ${h} ${h === 1 ? 'hundred' : 'hundreds'}, ${t} tens, and ${o} ${o === 1 ? 'one' : 'ones'}?`,
        answer: n,
        tip: `${h} hundreds = ${h * 100}, ${t} tens = ${t * 10}, and ${o} ones = ${o}. Add them: ${h * 100} + ${t * 10} + ${o} = ${n}.`,
        visual: { kind: 'blocks', hundreds: h, tens: t, ones: o },
      });
    }
    const place = roll < 0.75 ? 'hundreds' : 'tens';
    const ans = place === 'hundreds' ? h : t;
    return makeNumberQ({
      topicId: 'g2-place-value',
      band,
      prompt: `How many ${place} are in ${n}?`,
      textPrompt: `How many ${place} are in ${n}?`,
      answer: ans,
      tip: `Write ${n} with places labeled: ${h} hundred${h === 1 ? '' : 's'} (${h * 100}), ${t} tens, and ${o} ones. The ${place} digit is ${ans}.`,
      visual: { kind: 'blocks', hundreds: h, tens: t, ones: o },
    });
  }

  if (band === 2) {
    const h = ri(1, 9, rng);
    const t = ri(1, 9, rng);
    const o = ri(1, 9, rng);
    const n = h * 100 + t * 10 + o;
    if (roll < 0.35) {
      return makeNumberQ({
        topicId: 'g2-place-value',
        band,
        prompt: `What number is ${h} hundreds plus ${t} tens plus blank? The total is ${n}.`,
        mathText: `${h * 100} + ${t * 10} + □ = ${n}`,
        answer: o,
        tip: `The hundreds (${h * 100}) and tens (${t * 10}) are already there. What is missing from ${n}? The ${o} ones!`,
        visual: { kind: 'blocks', hundreds: h, tens: t, ones: o },
      });
    }
    if (roll < 0.68) {
      const missingHundreds = rng() < 0.5;
      return missingHundreds
        ? makeNumberQ({
            topicId: 'g2-place-value',
            band,
            prompt: `Blank plus ${t * 10} plus ${o} equals ${n}. Find the missing number.`,
            mathText: `□ + ${t * 10} + ${o} = ${n}`,
            answer: h * 100,
            tip: `Look at the hundreds digit of ${n}: it is ${h}, which is worth ${h * 100}.`,
            visual: { kind: 'blocks', hundreds: h, tens: t, ones: o },
          })
        : makeNumberQ({
            topicId: 'g2-place-value',
            band,
            prompt: `${h * 100} plus blank plus ${o} equals ${n}. Find the missing number.`,
            mathText: `${h * 100} + □ + ${o} = ${n}`,
            answer: t * 10,
            tip: `Look at the tens digit of ${n}: it is ${t} tens, which is ${t * 10} (not just ${t}).`,
            visual: { kind: 'blocks', hundreds: h, tens: t, ones: o },
          });
    }
    return makeNumberQ({
      topicId: 'g2-place-value',
      band,
      prompt: `${h} hundreds plus ${t} tens plus ${o} ones equals what number?`,
      mathText: `${h} hundreds + ${t} tens + ${o} ones = □`,
      answer: n,
      tip: `Count each group of blocks: ${h} hundreds make ${h * 100}, plus ${t * 10}, plus ${o} makes ${n}.`,
      visual: { kind: 'blocks', hundreds: h, tens: t, ones: o },
    });
  }

  // Band 3 — zeros and tricky parts
  const h = ri(1, 9, rng);
  const t = ri(0, 9, rng);
  const o = t === 0 ? ri(1, 9, rng) : 0;
  const n = h * 100 + t * 10 + o;
  if (roll < 0.4) {
    return makeNumberQ({
      topicId: 'g2-place-value',
      band,
      prompt: `${h * 100} plus blank equals ${n}. What is the missing number?`,
      mathText: `${h * 100} + □ = ${n}`,
      answer: n - h * 100,
      tip: `${n} is ${h} hundreds plus ${n - h * 100}. Watch out for zero in the tens place if you see it!`,
      visual: { kind: 'blocks', hundreds: h, tens: t, ones: o },
    });
  }
  if (roll < 0.7) {
    const askTens = t === 0 || rng() < 0.6;
    return makeNumberQ({
      topicId: 'g2-place-value',
      band,
      prompt: askTens ? `How many tens are in ${n}?` : `How many ones are in ${n}?`,
      textPrompt: askTens ? `How many tens are in ${n}?` : `How many ones are in ${n}?`,
      answer: askTens ? t : o,
      tip: askTens
        ? `In ${n}, the middle digit is tens. There are ${t} tens (${t === 0 ? 'zero tens — the tens place is empty!' : t * 10}).`
        : `In ${n}, the last digit is the ones place. There are ${o} ones.`,
      visual: { kind: 'blocks', hundreds: h, tens: t, ones: o },
    });
  }
  return makeNumberQ({
    topicId: 'g2-place-value',
    band,
    prompt: `Write ${n} in expanded form. What number goes in the blank?`,
    mathText: `${h * 100} + □ + ${o} = ${n}`,
    answer: t * 10,
    tip: t === 0
      ? `There are 0 tens in ${n}! A zero placeholder keeps the hundreds and ones in their right spots, so the blank is 0.`
      : `The tens place in ${n} has ${t}, worth ${t * 10}.`,
    visual: { kind: 'blocks', hundreds: h, tens: t, ones: o },
  });
}

function genG2SkipCount(band: 1 | 2 | 3, rng: Rng): Question {
  let start = 0;
  let step = 2;
  if (band === 1) {
    step = pick([2, 5, 10], rng);
    start = ri(1, 10, rng) * step;
  } else if (band === 2) {
    const kind = ri(0, 3, rng);
    if (kind === 0) {
      step = 10;
      start = ri(1, 12, rng) * 10 + 5; // 15, 25...
    } else if (kind === 1) {
      step = 2;
      start = ri(0, 15, rng) * 2 + 1; // odd numbers
    } else if (kind === 2) {
      step = -10;
      start = ri(5, 15, rng) * 10; // count back by tens
    } else {
      step = pick([3, 4, 5], rng);
      start = ri(1, 10, rng) * step;
    }
  } else {
    const kind = ri(0, 4, rng);
    if (kind === 0) {
      step = 25;
      start = ri(1, 12, rng) * 25;
    } else if (kind === 1) {
      step = 100;
      start = ri(10, 60, rng) * 10 + ri(1, 9, rng); // e.g. 237 -> 337, 437...
    } else if (kind === 2) {
      step = pick([-2, -5], rng);
      start = ri(30, 90, rng);
    } else if (kind === 3) {
      step = pick([3, 4], rng);
      start = ri(2, 15, rng); // arbitrary start, not multiple
    } else {
      step = 10;
      start = ri(10, 70, rng); // e.g. 43, 53, 63...
    }
  }
  const v0 = start;
  const v1 = start + step;
  const v2 = start + step * 2;
  const v3 = start + step * 3;
  return makeNumberQ({
    topicId: 'g2-skip-count',
    band,
    prompt: `Count by ${Math.abs(step)}s ${step > 0 ? 'forward' : 'backward'}. What number comes next after ${v0}, ${v1}, ${v2}?`,
    mathText: `${v0}, ${v1}, ${v2}, □`,
    answer: v3,
    tip: `The pattern ${step > 0 ? 'adds' : 'subtracts'} ${Math.abs(step)} each time. Start at ${v2} and ${step > 0 ? 'add' : 'take away'} ${Math.abs(step)} to get ${v3}.`,
    visual: {
      kind: 'numberLine',
      start: v0,
      step,
      hops: 2,
    },
  });
}

function genG2Multiply(band: 1 | 2 | 3, rng: Rng, focus?: Array<[number, number]>): Question {
  const [a, b] = validFocusPair(
    'g2-multiply',
    focus?.filter(([x, y]) => x >= 1 && x <= 10 && y >= 1 && y <= 10),
    () => {
      if (band === 1) return [ri(1, 5, rng), pick([1, 2, 5, 10], rng)];
      if (band === 2) return [ri(1, 10, rng), pick([2, 3, 4, 5, 10], rng)];
      return [ri(1, 10, rng), ri(1, 10, rng)];
    },
    rng,
  );
  const product = a * b;
  let tip: string;
  if (b === 1) tip = `Multiplying by 1 keeps ${a} the same: ${a} × 1 = ${a}.`;
  else if (b === 10) tip = `To multiply by 10, put a zero on the end of ${a}: ${product}!`;
  else if (b === 2) tip = `${a} × 2 is a double: ${a} + ${a} = ${product}.`;
  else if (b > 5) {
    const rest = b - 5;
    tip = `Break ${b} into 5 and ${rest}: ${a} × 5 = ${a * 5} and ${a} × ${rest} = ${a * rest}. Add them: ${a * 5} + ${a * rest} = ${product}.`;
  } else {
    tip = `Think of ${a} groups of ${b}: that is ${Array(a).fill(b).join(' + ')} = ${product}.`;
  }

  if (rng() < 0.22) {
    const rowWord = a === 1 ? 'row' : 'rows';
    return makeNumberQ({
      topicId: 'g2-multiply',
      band,
      prompt: `There are ${a} ${rowWord} of ${b} dots. How many dots are there altogether?`,
      textPrompt: `${a} ${rowWord} of ${b} dots — how many dots altogether?`,
      answer: product,
      tip,
      visual: { kind: 'array', rows: a, cols: b },
      factKey: `${a}×${b}`,
      factPair: [a, b],
    });
  }

  return makeNumberQ({
    topicId: 'g2-multiply',
    band,
    prompt: speakableMath(a, '×', b),
    mathText: `${a} × ${b} = □`,
    answer: product,
    tip,
    visual: { kind: 'array', rows: a, cols: b },
    factKey: `${a}×${b}`,
    factPair: [a, b],
  });
}

const NAMES = ['Mia', 'Leo', 'Ava', 'Noah', 'Zara', 'Kai', 'Priya', 'Ben', 'Lina', 'Theo', 'Nia', 'Sam'];
const ITEMS = [
  { noun: 'stickers', emoji: '⭐' },
  { noun: 'seashells', emoji: '🐚' },
  { noun: 'marbles', emoji: '🔮' },
  { noun: 'crayons', emoji: '🖍️' },
  { noun: 'grapes', emoji: '🍇' },
  { noun: 'strawberries', emoji: '🍓' },
  { noun: 'buttons', emoji: '🔘' },
  { noun: 'coins', emoji: '🪙' },
  { noun: 'blocks', emoji: '🧱' },
];

function genG2Word(band: 1 | 2 | 3, rng: Rng): Question {
  const name = pick(NAMES, rng);
  let name2 = pick(NAMES, rng);
  if (name2 === name) name2 = name === 'Mia' ? 'Leo' : 'Mia';
  const item = pick(ITEMS, rng);
  const kindRoll = ri(0, band === 3 ? 4 : 3, rng);

  if (kindRoll === 4) {
    // Equal groups multiplication
    const groups = ri(2, 5, rng);
    const perGroup = ri(2, 10, rng);
    const total = groups * perGroup;
    const container = pick(['bags', 'baskets', 'boxes', 'plates'], rng);
    const story = `There are ${groups} ${container}, with ${perGroup} ${item.noun} in each ${container.slice(0, -1)}. ${name} counts all the ${item.noun}.`;
    return makeNumberQ({
      topicId: 'g2-word',
      band,
      prompt: `${story} How many ${item.noun} are there altogether?`,
      textPrompt: `How many ${item.noun} are there altogether?`,
      story,
      answer: total,
      tip: `${groups} equal groups of ${perGroup} means ${groups} × ${perGroup}. Add them up: ${Array(groups).fill(perGroup).join(' + ')} = ${total}.`,
      visual: { kind: 'array', rows: groups, cols: perGroup },
    });
  }

  if (kindRoll === 0) {
    // Join
    const a = band === 1 ? ri(3, 12, rng) : band === 2 ? ri(12, 45, rng) : ri(26, 62, rng);
    const b = band === 1 ? ri(2, 20 - a, rng) : band === 2 ? ri(5, Math.min(30, 85 - a), rng) : ri(16, Math.min(33, 98 - a), rng);
    const sum = a + b;
    const story = `${name} has ${a} ${item.noun} ${item.emoji}. ${name2} gives ${name} ${b} more ${item.noun}.`;
    return makeNumberQ({
      topicId: 'g2-word',
      band,
      prompt: `${story} How many ${item.noun} does ${name} have now?`,
      textPrompt: `How many ${item.noun} does ${name} have now?`,
      story,
      answer: sum,
      tip: `“More” means join the amounts together: ${a} + ${b} = ${sum}. Start at ${a} and add ${b}.`,
      visual: band === 1
        ? { kind: 'tenFrame', a, b, mode: 'add' }
        : { kind: 'numberLine', start: a, step: b, hops: 1 },
    });
  }

  if (kindRoll === 1) {
    // Take away
    const a = band === 1 ? ri(8, 20, rng) : band === 2 ? ri(25, 80, rng) : ri(45, 99, rng);
    const b = band === 1 ? ri(2, a - 2, rng) : band === 2 ? ri(6, a - 5, rng) : ri(17, a - 11, rng);
    const diff = a - b;
    const story = `${name} has ${a} ${item.noun} ${item.emoji}. ${name} gives ${b} ${item.noun} to ${name2}.`;
    return makeNumberQ({
      topicId: 'g2-word',
      band,
      prompt: `${story} How many ${item.noun} does ${name} have left?`,
      textPrompt: `How many ${item.noun} does ${name} have left?`,
      story,
      answer: diff,
      tip: `“Gives away” and “left” tell us to subtract: ${a} − ${b} = ${diff}.`,
      visual: band === 1
        ? { kind: 'tenFrame', a, b, mode: 'subtract' }
        : { kind: 'blocks', hundreds: Math.floor(a / 100), tens: Math.floor(a / 10) % 10, ones: a % 10 },
    });
  }

  if (kindRoll === 2) {
    // Compare difference
    const a = band === 1 ? ri(12, 20, rng) : band === 2 ? ri(28, 75, rng) : ri(45, 99, rng);
    const b = band === 1 ? ri(2, a - 3, rng) : band === 2 ? ri(8, a - 4, rng) : ri(14, a - 10, rng);
    const diff = a - b;
    const story = `${name} collected ${a} ${item.noun} ${item.emoji}. ${name2} collected ${b} ${item.noun}.`;
    return makeNumberQ({
      topicId: 'g2-word',
      band,
      prompt: `${story} How many more ${item.noun} does ${name} have than ${name2}?`,
      textPrompt: `How many more ${item.noun} does ${name} have?`,
      story,
      answer: diff,
      tip: `To compare two amounts and find “how many more”, subtract the smaller from the larger: ${a} − ${b} = ${diff}.`,
      visual: { kind: 'compareBars', a, b },
    });
  }

  // Missing amount to reach a goal
  const target = band === 1 ? ri(12, 20, rng) : band === 2 ? ri(30, 70, rng) : ri(55, 100, rng);
  const have = band === 1 ? ri(3, target - 3, rng) : band === 2 ? ri(10, target - 5, rng) : ri(15, target - 15, rng);
  const needed = target - have;
  const story = `${name} wants ${target} ${item.noun} ${item.emoji} for a project. ${name} already has ${have}.`;
  return makeNumberQ({
    topicId: 'g2-word',
    band,
    prompt: `${story} How many more ${item.noun} does ${name} need?`,
    textPrompt: `How many more ${item.noun} does ${name} need?`,
    story,
    answer: needed,
    tip: `Find the gap between what ${name} has and the goal: ${target} − ${have} = ${needed}. Check: ${have} + ${needed} = ${target}.`,
    visual: band === 1
      ? { kind: 'tenFrame', a: have, b: needed, mode: 'add' }
      : { kind: 'compareBars', a: target, b: have },
  });
}

// ───────────────────────────── Public API ─────────────────────────────

export interface GenOptions {
  rng?: Rng;
  focusPairs?: Array<[number, number]>;
  recentSigs?: Set<string>;
}

export function generateQuestion(topicId: string, band: 1 | 2 | 3, options: GenOptions = {}): Question {
  const rng = options.rng ?? Math.random;
  const recent = options.recentSigs ?? new Set<string>();
  const focus = options.focusPairs;

  let question: Question = null as unknown as Question;
  for (let attempt = 0; attempt < 16; attempt++) {
    switch (topicId) {
      case 'g1-add-10':
        question = genG1Add10(band, rng, focus);
        break;
      case 'g1-sub-10':
        question = genG1Sub10(band, rng, focus);
        break;
      case 'g1-add-20':
        question = genG1Add20(band, rng, focus);
        break;
      case 'g1-sub-20':
        question = genG1Sub20(band, rng, focus);
        break;
      case 'g1-place-value':
        question = genG1PlaceValue(band, rng);
        break;
      case 'g1-missing':
        question = genG1Missing(band, rng);
        break;
      case 'g2-add-100':
        question = genG2Add100(band, rng);
        break;
      case 'g2-sub-100':
        question = genG2Sub100(band, rng);
        break;
      case 'g2-place-value':
        question = genG2PlaceValue(band, rng);
        break;
      case 'g2-skip-count':
        question = genG2SkipCount(band, rng);
        break;
      case 'g2-multiply':
        question = genG2Multiply(band, rng, focus);
        break;
      case 'g2-word':
        question = genG2Word(band, rng);
        break;
      default:
        question = genG1Add10(1, rng);
        break;
    }
    if (!recent.has(questionSignature(question))) break;
  }

  question.band = band;
  return question;
}

/** Recommended starting difficulty band (1, 2, or 3) from stored progress. */
export function recommendedBand(
  bandScores: { b1: number; b2: number; b3: number } | null,
): 1 | 2 | 3 {
  if (!bandScores) return 1;
  const { b1, b2, b3 } = bandScores;
  if (b1 < 0.55) return 1;
  if (b2 < 0.55 || (b1 < 0.95 && b3 < 0.2)) return 2;
  return 3;
}
