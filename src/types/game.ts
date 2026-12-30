export type QuotientId = 'IQ' | 'AQ' | 'SQ' | 'MQ' | 'EQ' | 'PQ' | 'TQ';

export type GameState =
  | 'TITLE_MENU'
  | 'PLAYING'
  | 'AQ_TRANSITION'
  | 'PAUSED'
  | 'GAME_OVER';

export type SessionLengthMode = 'short' | 'standard' | 'comprehensive';

export type BotIntensity = 'normal' | 'aggressive';

export type Difficulty = 1 | 2 | 3;

export type BotDisruptionType = 'SHUFFLE_OPTIONS' | 'HIJACK_QUESTION' | 'FOG_CHOICES';

export type InteractiveKind = 'reflex' | 'logic_gate' | 'pattern_grid';

export interface LogicGateSpec {
  gateType: 'AND' | 'OR' | 'XOR' | 'NAND';
  targetOutput: 0 | 1;
  hint: string;
}

export interface PatternGridSpec {
  cells: Array<{ shape: 'circle' | 'square' | 'triangle' | 'diamond'; count: number; rotation: number; filled: boolean } | null>;
}

export interface Question {
  id: string;
  quotient: QuotientId;
  difficulty: Difficulty;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  /** Optional subtle scenario label like 'Situasi Kerja', 'Logik', 'Etika' */
  subtopic: string;
  /** For IQ/PQ/TQ interactive challenges */
  interactiveKind?: InteractiveKind;
  logicGateSpec?: LogicGateSpec;
  patternGridSpec?: PatternGridSpec;
  /** True for IQ math/calculation questions where correctness should remain hidden */
  isCalculation?: boolean;
  /** For AQ/EQ/SQ/MQ questions that reward nuanced judgment (still have a best answer) */
  aqBonusHint?: string;
}

export interface ActiveQuestionInstance {
  uid: string;
  question: Question;
  /** Current permutation of option indices mapped to display order */
  optionOrder: number[];
  isRetry: boolean;
  retryReason?: 'WRONG' | 'BOT_HIJACK';
  retryAttempt: number;
  isBotDisrupted: boolean;
  botDisruptionType?: BotDisruptionType;
  fogActive: boolean;
  fogIndices: number[];
  startedAtMs: number;
}

export interface AQEventLog {
  id: string;
  timestamp: number;
  kind: 'RETRY_INITIATED' | 'RETRY_SOLVED' | 'RETRY_PERSISTED' | 'BOT_SURVIVED' | 'BOT_HIJACK_REDEEMED' | 'SKIPPED_RETRY';
  quotient: QuotientId;
  delta: number;
  note: string;
  questionSnippet: string;
}

export interface QuestionAttemptRecord {
  questionId: string;
  quotient: QuotientId;
  difficulty: Difficulty;
  isCorrect: boolean;
  isRetry: boolean;
  retryReason?: 'WRONG' | 'BOT_HIJACK';
  isBotDisrupted: boolean;
  botDisruptionType?: BotDisruptionType;
  timeMs: number;
  interactiveMetric?: number; // e.g., avg reflex ms for PQ
  promptSnippet: string;
}

export interface QuotientMeta {
  id: QuotientId;
  name: string;
  englishRef: string;
  shortDesc: string;
  accentColor: string;
  adviceHigh: string;
  adviceLow: string;
}

export interface QuotientEvaluation {
  id: QuotientId;
  score: number; // 0-100 normalized
  classicIqEquivalent?: number; // 70-145 for IQ
  levelLabel: string;
  answeredCount: number;
  correctFirstTry: number;
  correctTotal: number;
  avgTimeSec: number;
  bonusPoints: number;
  /** Extra detail notes shown in expandable breakdown */
  highlights: string[];
}

export interface ArchetypeResult {
  title: string;
  tagline: string;
  description: string;
  primaryPair: [QuotientId, QuotientId];
}

export interface SavedSession {
  id: string;
  completedAt: string;
  mode: SessionLengthMode;
  botIntensity: BotIntensity;
  speedrunMode?: boolean;
  overallScore: number;
  classicIq: number;
  archetypeTitle: string;
  quotientScores: Record<QuotientId, number>;
  aqGainTotal: number;
  botEventsSurvived: number;
  retriesCompleted: number;
  totalQuestions: number;
}

export interface GameEvaluation {
  overallScore: number;
  classicIq: number;
  quotients: Record<QuotientId, QuotientEvaluation>;
  archetype: ArchetypeResult;
  strengths: QuotientId[];
  growthAreas: QuotientId[];
  aqGainTotal: number;
  aqEvents: AQEventLog[];
  botEventsTriggered: number;
  botEventsSurvived: number;
  retriesCompleted: number;
  retriesSucceeded: number;
  skippedRetries: number;
  totalTimeSec: number;
  avgReflexMs: number | null;
  sessionMode: SessionLengthMode;
  botIntensity: BotIntensity;
  speedrunMode: boolean;
}

export interface SessionConfig {
  mode: SessionLengthMode;
  botIntensity: BotIntensity;
  timerEnabled: boolean;
  speedrunMode: boolean;
}

export interface AQFloatingToast {
  id: number;
  delta: number;
  label: string;
}
