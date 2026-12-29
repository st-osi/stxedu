import { describe, expect, it } from 'vitest';
import {
  TOPICS,
  TOPICS_BY_GRADE,
  TOPIC_MAP,
  generateQuestion,
  questionSignature,
  recommendedBand,
} from './curriculum';
import type { Question } from './types';

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Fast assertion for tight generator loops (avoids Vitest per-call overhead x300k). */
function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) throw new Error(msg);
}

/** Tiny safe parser for +, -, *, parentheses (no eval). */
function evalExpr(src: string): number {
  const s = src.replace(/\s+/g, '');
  let pos = 0;

  function parseExpr(): number {
    let val = parseTerm();
    while (pos < s.length && (s[pos] === '+' || s[pos] === '-')) {
      const op = s[pos++];
      const rhs = parseTerm();
      val = op === '+' ? val + rhs : val - rhs;
    }
    return val;
  }

  function parseTerm(): number {
    let val = parseFactor();
    while (pos < s.length && s[pos] === '*') {
      pos++;
      val *= parseFactor();
    }
    return val;
  }

  function parseFactor(): number {
    if (s[pos] === '(') {
      pos++;
      const v = parseExpr();
      if (s[pos] !== ')') throw new Error(`Unbalanced parens in "${src}"`);
      pos++;
      return v;
    }
    if (s[pos] === '-') {
      pos++;
      return -parseFactor();
    }
    const start = pos;
    while (pos < s.length && s[pos] >= '0' && s[pos] <= '9') pos++;
    if (start === pos) throw new Error(`Expected number at ${pos} in "${src}"`);
    return Number(s.slice(start, pos));
  }

  const result = parseExpr();
  if (pos !== s.length) throw new Error(`Trailing tokens in "${src}"`);
  return result;
}

function checkEquationWithAnswer(mathText: string, answer: string): void {
  const normalized = mathText
    .replace(/(\d+)\s+hundreds?/g, '($1*100)')
    .replace(/(\d+)\s+tens?/g, '($1*10)')
    .replace(/(\d+)\s+ones?/g, '($1)')
    .replace(/−/g, '-')
    .replace(/×/g, '*')
    .replace(/□/g, answer);

  if (normalized.includes(',')) {
    const seq = normalized.split(',').map((part) => Number(part.trim()));
    assert(seq.every((n) => Number.isFinite(n)), `Non-numeric skip-count sequence: ${normalized}`);
    const step = seq[1] - seq[0];
    assert(step !== 0, `Zero step in skip-count sequence: ${normalized}`);
    for (let i = 1; i < seq.length - 1; i++) {
      assert(seq[i + 1] - seq[i] === step, `Non-constant step in skip-count sequence: ${normalized}`);
    }
    return;
  }

  assert(normalized.includes('='), `mathText is neither sequence nor equation: ${normalized}`);
  const [lhs, rhs, extra] = normalized.split('=');
  assert(extra === undefined, `Multiple '=' in mathText: ${normalized}`);
  assert(evalExpr(lhs) === evalExpr(rhs), `Unbalanced equation for answer ${answer}: ${normalized}`);
}

describe('Curriculum structure', () => {
  it('has 12 topics: 6 for Grade 1 and 6 for Grade 2 with unique IDs', () => {
    expect(TOPICS).toHaveLength(12);
    expect(TOPICS_BY_GRADE[1]).toHaveLength(6);
    expect(TOPICS_BY_GRADE[2]).toHaveLength(6);
    expect(new Set(TOPICS.map((t) => t.id)).size).toBe(12);
    for (const t of TOPICS) {
      expect(TOPIC_MAP[t.id]).toBe(t);
      expect(t.bandNames).toHaveLength(3);
      expect(t.bandDescriptions).toHaveLength(3);
      expect(t.title.length).toBeGreaterThan(2);
      expect(t.longDescription.length).toBeGreaterThan(20);
      if (t.grade === 1) expect(TOPICS_BY_GRADE[1]).toContain(t);
      else expect(TOPICS_BY_GRADE[2]).toContain(t);
    }
  });

  it('fact grids have consistent totalCells and makeFactKey', () => {
    const expectedCellCounts: Record<string, number> = {
      'g1-add-10': 66,
      'g1-sub-10': 66,
      'g2-multiply': 100,
    };
    for (const t of TOPICS) {
      if (!t.factGrid) continue;
      const g = t.factGrid;
      let count = 0;
      for (const r of g.rows) {
        for (const c of g.cols) {
          if (g.hasCell(r, c)) {
            count++;
            assert(g.cellLabel(r, c).length > 0, `Empty cellLabel for ${t.id} (${r},${c})`);
            assert(g.makeFactKey(r, c).length > 0, `Empty factKey for ${t.id} (${r},${c})`);
          }
        }
      }
      expect(g.totalCells).toBe(count);
      if (expectedCellCounts[t.id]) expect(count).toBe(expectedCellCounts[t.id]);
    }
  });
});

describe('Question generators across all topics and bands', () => {
  const SAMPLES_PER_BAND = 2500;

  for (const topic of TOPICS) {
    for (const band of [1, 2, 3] as const) {
      it(`${topic.id} band ${band} generates ${SAMPLES_PER_BAND} valid, self-consistent questions`, () => {
        const rng = mulberry32(band * 1000 + topic.id.length * 97 + topic.id.charCodeAt(0) * 13);
        const answers = new Set<number>();

        for (let i = 0; i < SAMPLES_PER_BAND; i++) {
          const q = generateQuestion(topic.id, band, { rng });
          assert(q.topicId === topic.id, `Wrong topicId ${q.topicId} for ${topic.id}`);
          assert(q.band === band, `Wrong band ${q.band} for ${topic.id} band ${band}`);
          assert(q.kind === 'number', `Unexpected kind ${q.kind} for ${topic.id}`);
          assert(Boolean(q.uid), 'Missing uid');
          assert(typeof q.prompt === 'string' && q.prompt.length > 8, `Bad prompt: ${q.prompt}`);
          assert(typeof q.tip === 'string' && q.tip.length > 8, `Bad tip: ${q.tip}`);
          assert(q.answer !== '' && /^\d+$/.test(q.answer), `Non-integer answer: ${q.answer}`);
          assert(q.answerNumeric === Number(q.answer), `answerNumeric mismatch for ${q.answer}`);

          const hasDisplay = Boolean(q.mathText || q.textPrompt || q.story);
          assert(hasDisplay, `Missing display text on question ${i} of ${topic.id}`);

          if (q.mathText) {
            checkEquationWithAnswer(q.mathText, q.answer);
          }

          const ans = Number(q.answer);

          switch (topic.id) {
            case 'g1-add-10':
              assert(ans <= 10 && ans >= 0, `g1-add-10 out of range: ${ans}`);
              assert(q.visual?.kind === 'tenFrame', 'g1-add-10 missing tenFrame visual');
              break;
            case 'g1-sub-10':
              assert(ans <= 10 && ans >= 0, `g1-sub-10 out of range: ${ans}`);
              break;
            case 'g1-add-20':
              assert(ans <= 20 && ans >= 0, `g1-add-20 out of range: ${ans}`);
              break;
            case 'g1-sub-20':
              assert(ans <= 20 && ans >= 0, `g1-sub-20 out of range: ${ans}`);
              break;
            case 'g1-place-value':
              assert(ans <= 100 && ans >= 0, `g1-place-value out of range: ${ans}`);
              break;
            case 'g1-missing':
              assert(ans <= 20 && ans >= 0, `g1-missing out of range: ${ans}`);
              assert(Boolean(q.mathText?.includes('□')), `g1-missing mathText lacks □: ${q.mathText}`);
              break;
            case 'g2-add-100':
              assert(ans <= 100 && ans >= 2, `g2-add-100 out of range: ${ans}`);
              break;
            case 'g2-sub-100':
              assert(ans <= 99 && ans >= 0, `g2-sub-100 out of range: ${ans}`);
              break;
            case 'g2-place-value':
              assert(ans <= 1000 && ans >= 0, `g2-place-value out of range: ${ans}`);
              break;
            case 'g2-skip-count':
              assert(ans >= 0, `g2-skip-count negative: ${ans}`);
              assert(Boolean(q.mathText?.includes(',')), `g2-skip-count missing sequence: ${q.mathText}`);
              break;
            case 'g2-multiply':
              assert(ans <= 100 && ans >= 1, `g2-multiply out of range: ${ans}`);
              break;
            case 'g2-word':
              assert(Boolean(q.story && q.textPrompt), 'g2-word missing story/textPrompt');
              assert(ans >= 1 && ans <= 100, `g2-word out of range: ${ans}`);
              break;
          }

          if (topic.factGrid) {
            assert(q.factKey !== undefined, `${topic.id} question missing factKey`);
            assert(q.factPair !== undefined, `${topic.id} question missing factPair`);
            const [a, b] = q.factPair;
            assert(topic.factGrid.hasCell(a, b), `factPair (${a}, ${b}) not in grid for ${topic.id}`);
            assert(q.factKey === topic.factGrid.makeFactKey(a, b), `factKey mismatch: ${q.factKey}`);
            const pairResult =
              topic.category === 'addition' ? a + b : topic.category === 'subtraction' ? a - b : a * b;
            assert(ans === pairResult, `factPair (${a},${b}) result ${pairResult} != answer ${ans} on "${q.mathText}"`);
          } else {
            assert(q.factKey === undefined, `Unexpected factKey ${q.factKey} on non-grid topic ${topic.id}`);
          }

          answers.add(ans);
        }

        assert(answers.size >= 3, `Too little answer variety for ${topic.id} band ${band}: ${answers.size}`);
      });
    }
  }
});

describe('Focus pairs & anti-repeat behavior', () => {
  it('strongly favors focusPairs when provided for fact topics', () => {
    const focus: Array<[number, number]> = [
      [3, 4],
      [2, 8],
      [6, 4],
    ];
    const rng = mulberry32(12345);
    let onFocus = 0;
    const total = 600;
    for (let i = 0; i < total; i++) {
      const q = generateQuestion('g1-add-10', 3, { rng, focusPairs: focus });
      const [a, b] = q.factPair!;
      if (focus.some(([x, y]) => x === a && y === b)) onFocus++;
    }
    expect(onFocus / total).toBeGreaterThan(0.75);
    expect(onFocus / total).toBeLessThan(0.95);
  });

  it('ignores invalid focusPairs safely', () => {
    const rng = mulberry32(777);
    const invalid: Array<[number, number]> = [
      [-5, 20],
      [50, 80],
    ];
    for (let i = 0; i < 200; i++) {
      const q = generateQuestion('g1-add-10', 1, { rng, focusPairs: invalid });
      expect(Number(q.answer)).toBeLessThanOrEqual(10);
      expect(Number(q.answer)).toBeGreaterThanOrEqual(0);
    }
  });

  it('avoids recent signatures to keep practice fresh (matching session 24-question window)', () => {
    for (const topicId of ['g1-add-10', 'g1-add-20', 'g1-sub-20', 'g2-multiply']) {
      const rng = mulberry32(99);
      const recentSigs = new Set<string>();
      const sigQueue: string[] = [];
      const window: string[] = [];

      for (let i = 0; i < 80; i++) {
        const q: Question = generateQuestion(topicId, 2, { rng, recentSigs });
        const sig = questionSignature(q);
        expect(window.includes(sig), `Immediate repeat of ${sig} in ${topicId}`).toBe(false);
        window.push(sig);
        if (window.length > 12) window.shift();

        sigQueue.push(sig);
        recentSigs.add(sig);
        if (sigQueue.length > 24) {
          const old = sigQueue.shift();
          if (old) recentSigs.delete(old);
        }
      }
    }
  });
});

describe('recommendedBand', () => {
  it('recommends starting bands sensibly from band mastery fractions', () => {
    expect(recommendedBand(null)).toBe(1);
    expect(recommendedBand({ b1: 0, b2: 0, b3: 0 })).toBe(1);
    expect(recommendedBand({ b1: 0.54, b2: 0, b3: 0 })).toBe(1);
    expect(recommendedBand({ b1: 0.6, b2: 0, b3: 0 })).toBe(2);
    expect(recommendedBand({ b1: 1, b2: 0.2, b3: 0 })).toBe(2);
    expect(recommendedBand({ b1: 0.8, b2: 0.6, b3: 0 })).toBe(2);
    expect(recommendedBand({ b1: 1, b2: 0.6, b3: 0 })).toBe(3);
    expect(recommendedBand({ b1: 1, b2: 0.9, b3: 0.5 })).toBe(3);
  });
});
