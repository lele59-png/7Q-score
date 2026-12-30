import { Question, QuotientId, SessionLengthMode } from '../types/game';
import { HANDCRAFTED_QUESTIONS } from './handcraftedQuestions';
import { QUOTIENT_ORDER } from './quotients';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/**
 * Only non-calculation IQ questions reveal right/wrong feedback during play.
 * All other Q dimensions (AQ, SQ, MQ, EQ, PQ, TQ) and IQ calculation questions remain neutral/blind.
 */
export function shouldRevealCorrectness(question: Question): boolean {
  return question.quotient === 'IQ' && !question.isCalculation;
}

export function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function uniqueNumberOptions(correct: number, spreads: number[]): { options: string[]; correctIndex: number } {
  const set = new Set<number>([correct]);
  for (const s of spreads) {
    if (set.size >= 4) break;
    const candidate = correct + s;
    if (candidate >= 0) set.add(candidate);
  }
  let bump = 1;
  while (set.size < 4) {
    set.add(correct + bump * 2 + 1);
    bump++;
  }
  const vals = shuffle(Array.from(set).slice(0, 4));
  return {
    options: vals.map(String),
    correctIndex: vals.indexOf(correct),
  };
}

/** Procedural IQ arithmetic sequence */
function generateIqSequence(): Question {
  const mode = randInt(0, 2);
  if (mode === 0) {
    // Linear growth with increasing step
    const start = randInt(2, 12);
    const step0 = randInt(2, 5);
    const inc = randInt(1, 3);
    const seq: number[] = [start];
    for (let i = 0; i < 4; i++) {
      seq.push(seq[seq.length - 1] + step0 + i * inc);
    }
    const answer = seq[seq.length - 1] + step0 + 4 * inc;
    const { options, correctIndex } = uniqueNumberOptions(answer, [-inc * 2, inc, inc * 2 + 1, -inc - 1]);
    return {
      id: `proc-iq-seq-${Date.now()}-${randInt(100, 999)}`,
      quotient: 'IQ',
      difficulty: 2,
      subtopic: 'Jujukan Rawak',
      isCalculation: true,
      prompt: `Cari nombor seterusnya dalam jujukan ini: ${seq.join(', ')}, ...?`,
      options,
      correctIndex,
      explanation: `Beza bertambah sebanyak +${inc} pada setiap langkah. Maka langkah seterusnya ialah +${step0 + 4 * inc} (${seq[seq.length - 1]} + ${step0 + 4 * inc} = ${answer}).`,
    };
  }
  if (mode === 1) {
    // Multiply + add
    const start = randInt(2, 6);
    const mult = randInt(2, 3);
    const add = randInt(1, 4);
    const seq: number[] = [start];
    for (let i = 0; i < 3; i++) {
      seq.push(seq[seq.length - 1] * mult + add);
    }
    const answer = seq[seq.length - 1] * mult + add;
    const { options, correctIndex } = uniqueNumberOptions(answer, [-add, mult * 2, add + 3, -mult * 3]);
    return {
      id: `proc-iq-ma-${Date.now()}-${randInt(100, 999)}`,
      quotient: 'IQ',
      difficulty: 3,
      subtopic: 'Pola Operasi',
      isCalculation: true,
      prompt: `Lengkapkan jujukan operasi berganda ini: ${seq.join(', ')}, ...?`,
      options,
      correctIndex,
      explanation: `Polanya ialah (×${mult} kemudian +${add}). Jadi ${seq[seq.length - 1]} × ${mult} + ${add} = ${answer}.`,
    };
  }
  // Simple algebra word problem
  const unit = randInt(4, 14);
  const mult = randInt(2, 4);
  const total = unit + unit * mult;
  const { options, correctIndex } = uniqueNumberOptions(unit, [-2, 2, 4, -1]);
  return {
    id: `proc-iq-alg-${Date.now()}-${randInt(100, 999)}`,
    quotient: 'IQ',
    difficulty: 1,
    subtopic: 'Algebra Pantas',
    isCalculation: true,
    prompt: `Dua buah kotak mengandungi jumlah ${total} biji guli. Kotak kedua mempunyai ${mult} kali ganda bilangan guli kotak pertama. Berapakah guli dalam kotak pertama?`,
    options,
    correctIndex,
    explanation: `Jika kotak pertama = x, maka x + ${mult}x = ${total} → ${mult + 1}x = ${total} → x = ${unit}.`,
  };
}

/** Interactive SVG 3×3 pattern grid for IQ */
function generateIqPatternGrid(): Question {
  const variant = randInt(0, 1);
  if (variant === 0) {
    // Rotation progresses +45° across rows and count matches row+1
    const baseShapes: Array<'triangle' | 'diamond' | 'square'> = ['triangle', 'diamond', 'square'];
    const rowShape = baseShapes[randInt(0, 2)];
    const cells = [];
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        if (r === 2 && c === 2) {
          cells.push(null);
        } else {
          cells.push({
            shape: rowShape,
            count: c + 1,
            rotation: r * 45,
            filled: (r + c) % 2 === 0,
          });
        }
      }
    }
    return {
      id: `proc-iq-grid-count-${Date.now()}-${randInt(100, 999)}`,
      quotient: 'IQ',
      difficulty: 2,
      subtopic: 'Matriks Corak',
      isCalculation: false,
      prompt: 'Perhatikan matriks 3×3 di bawah. Bilangan bentuk bertambah dari kiri ke kanan, manakala warna isian berselang-seli. Pilihan manakah melengkapkan petak tanda soal (?)?',
      options: [
        '3 bentuk terisi penuh',
        '3 bentuk kosong (garisan sahaja)',
        '2 bentuk terisi penuh',
        '4 bentuk kosong (garisan sahaja)',
      ],
      correctIndex: 0,
      explanation: 'Lajur ke-3 sentiasa mempunyai 3 bentuk. Petak (baris 2, lajur 2) mempunyai jumlah indeks genap (2+2=4), maka coraknya terisi penuh.',
      interactiveKind: 'pattern_grid',
      patternGridSpec: { cells },
    };
  }
  // Distinct shape count rule: row 1 circles, row 2 squares, row 3 diamonds; counts 1, 2, 3
  const cells = [];
  const shapes: Array<'circle' | 'square' | 'diamond'> = ['circle', 'square', 'diamond'];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      if (r === 2 && c === 2) {
        cells.push(null);
      } else {
        cells.push({
          shape: shapes[r],
          count: c + 1,
          rotation: 0,
          filled: c !== 1,
        });
      }
    }
  }
  return {
    id: `proc-iq-grid-shape-${Date.now()}-${randInt(100, 999)}`,
    quotient: 'IQ',
    difficulty: 2,
    subtopic: 'Matriks Simetri',
    isCalculation: false,
    prompt: 'Analisis pola baris dan lajur pada matriks 3×3 ini. Apakah ciri petak terakhir (?) yang tepat?',
    options: [
      '3 bentuk berlian terisi penuh',
      '3 bentuk bulat kosong',
      '2 bentuk berlian terisi penuh',
      '3 bentuk segi empat kosong',
    ],
    correctIndex: 0,
    explanation: 'Baris ke-3 semuanya berbentuk berlian. Lajur ke-3 mempunyai 3 bentuk dan semuanya terisi penuh seperti lajur ke-1.',
    interactiveKind: 'pattern_grid',
    patternGridSpec: { cells },
  };
}

/** Procedural TQ binary conversion */
function generateTqBinary(): Question {
  const num = randInt(9, 29);
  const bin = num.toString(2);
  const { options, correctIndex } = uniqueNumberOptions(num, [-2, 2, 4, -4, 1, 3]);
  return {
    id: `proc-tq-bin-${Date.now()}-${randInt(100, 999)}`,
    quotient: 'TQ',
    difficulty: 3,
    subtopic: 'Perduaan (Binary)',
    prompt: `Tukarkan nombor perduaan (binary) ${bin} kepada nilai perpuluhan biasa:`,
    options,
    correctIndex,
    explanation: `Setiap bit mewakili kuasa 2 dari kanan (1, 2, 4, 8, 16). Hasil tambah bagi ${bin} tepat bersamaan ${num}.`,
  };
}

/** Interactive TQ logic gate circuit challenge */
function generateTqLogicGate(): Question {
  const gates: Array<{ gateType: 'AND' | 'OR' | 'XOR' | 'NAND'; targetOutput: 0 | 1; hint: string }> = [
    {
      gateType: 'AND',
      targetOutput: 1,
      hint: 'Get AND hanya menghasilkan output 1 apabila KEDUA-DUA suis A dan B bernilai 1.',
    },
    {
      gateType: 'XOR',
      targetOutput: 1,
      hint: 'Get XOR menghasilkan output 1 apabila nilai suis A dan B adalah BERBEZA.',
    },
    {
      gateType: 'NAND',
      targetOutput: 0,
      hint: 'Get NAND menghasilkan output 0 hanya apabila suis A dan B kedua-duanya bernilai 1.',
    },
    {
      gateType: 'OR',
      targetOutput: 0,
      hint: 'Get OR menghasilkan output 0 hanya apabila kedua-dua suis A dan B dimatikan (0).',
    },
  ];
  const spec = gates[randInt(0, gates.length - 1)];
  return {
    id: `proc-tq-gate-${spec.gateType}-${Date.now()}`,
    quotient: 'TQ',
    difficulty: 2,
    subtopic: 'Litar Logik Interaktif',
    prompt: `Tetapkan suis A dan B di bawah supaya get logik ${spec.gateType} menghasilkan Output = ${spec.targetOutput}.`,
    options: ['Selesai litar'],
    correctIndex: 0,
    explanation: spec.hint,
    interactiveKind: 'logic_gate',
    logicGateSpec: spec,
  };
}

/** Interactive PQ reflex mini-challenge */
function generatePqReflex(): Question {
  return {
    id: `proc-pq-reflex-${Date.now()}-${randInt(100, 999)}`,
    quotient: 'PQ',
    difficulty: 2,
    subtopic: 'Ujian Refleks Live',
    prompt: 'Uji ketangkasan visual-motor anda! Sentuh atau klik 3 sasaran tembaga yang muncul secepat mungkin.',
    options: ['Selesai ujian refleks'],
    correctIndex: 0,
    explanation: 'Koordinasi mata-tangan dan masa tindak balas pantas mencerminkan kecekapan saraf fizikal (PQ).',
    interactiveKind: 'reflex',
  };
}

export function getQuestionsPerQuotient(mode: SessionLengthMode): number {
  if (mode === 'short') return 2; // 14 questions total
  if (mode === 'comprehensive') return 6; // 42 questions total
  return 4; // standard: 28 questions total
}

/**
 * Build a balanced, randomized session covering all 7 quotients evenly,
 * blending handcrafted questions with interactive & procedural challenges.
 */
export function buildSessionDeck(mode: SessionLengthMode): Question[] {
  const perQ = getQuestionsPerQuotient(mode);
  const deck: Question[] = [];

  for (const qId of QUOTIENT_ORDER) {
    const pool = shuffle(HANDCRAFTED_QUESTIONS.filter((q) => q.quotient === qId));
    const chosen: Question[] = [];

    // Inject interactive & procedural challenges cleanly based on quotient
    if (qId === 'IQ') {
      chosen.push(generateIqPatternGrid());
      if (perQ >= 4) {
        chosen.push(generateIqSequence());
      }
    } else if (qId === 'TQ') {
      chosen.push(generateTqLogicGate());
      if (perQ >= 6) {
        chosen.push(generateTqBinary());
      }
    } else if (qId === 'PQ') {
      chosen.push(generatePqReflex());
    }

    // Fill remaining slots with fresh handcrafted questions (balanced difficulty)
    for (const item of pool) {
      if (chosen.length >= perQ) break;
      chosen.push(item);
    }

    deck.push(...chosen);
  }

  // Shuffle order across the deck while ensuring first question is welcoming (difficulty 1 or 2, non-interactive)
  const mixed = shuffle(deck);
  const friendlyIdx = mixed.findIndex((q) => q.difficulty <= 2 && !q.interactiveKind && q.quotient !== 'AQ');
  if (friendlyIdx > 0) {
    const [first] = mixed.splice(friendlyIdx, 1);
    mixed.unshift(first);
  }

  return mixed;
}

/** Pick a fresh replacement question for Bot Rombak's "Tukar Soalan" hijack */
export function pickHijackReplacement(currentId: string, preferredQuotient: QuotientId, usedIds: Set<string>): Question {
  const sameQ = shuffle(
    HANDCRAFTED_QUESTIONS.filter(
      (q) => q.quotient === preferredQuotient && q.id !== currentId && !usedIds.has(q.id)
    )
  );
  if (sameQ.length > 0) return sameQ[0];

  const anyAq = shuffle(
    HANDCRAFTED_QUESTIONS.filter((q) => q.quotient === 'AQ' && q.id !== currentId && !usedIds.has(q.id))
  );
  if (anyAq.length > 0) return anyAq[0];

  return generateIqSequence();
}
