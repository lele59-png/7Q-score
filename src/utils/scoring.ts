import {
  AQEventLog,
  BotIntensity,
  GameEvaluation,
  QuestionAttemptRecord,
  QuotientEvaluation,
  QuotientId,
  SavedSession,
  SessionLengthMode,
} from '../types/game';
import { getLevelLabel, QUOTIENT_META, QUOTIENT_ORDER, resolveArchetype } from '../data/quotients';

const STORAGE_KEY = 'tujuh_q_history_v1';

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function evaluateGame(params: {
  attempts: QuestionAttemptRecord[];
  aqEvents: AQEventLog[];
  botEventsTriggered: number;
  botEventsSurvived: number;
  retriesCompleted: number;
  retriesSucceeded: number;
  skippedRetries: number;
  sessionMode: SessionLengthMode;
  botIntensity: BotIntensity;
  speedrunMode: boolean;
}): GameEvaluation {
  const {
    attempts,
    aqEvents,
    botEventsTriggered,
    botEventsSurvived,
    retriesCompleted,
    retriesSucceeded,
    skippedRetries,
    sessionMode,
    botIntensity,
    speedrunMode,
  } = params;

  const quotients = {} as Record<QuotientId, QuotientEvaluation>;
  const aqGainTotal = aqEvents.reduce((sum, ev) => sum + ev.delta, 0);
  let totalTimeMs = 0;
  const reflexMeasurements: number[] = [];

  for (const qId of QUOTIENT_ORDER) {
    const qAttempts = attempts.filter((a) => a.quotient === qId);
    const firstTryAttempts = qAttempts.filter((a) => !a.isRetry);
    const answeredCount = firstTryAttempts.length;
    const correctFirstTry = firstTryAttempts.filter((a) => a.isCorrect).length;

    // Count unique questions ultimately solved (either first try or retry)
    const questionOutcome = new Map<string, boolean>();
    let qTimeMs = 0;
    let difficultyWeightedNum = 0;
    let difficultyWeightedDen = 0;

    for (const att of qAttempts) {
      qTimeMs += att.timeMs;
      totalTimeMs += att.timeMs;
      if (att.interactiveMetric !== undefined && qId === 'PQ') {
        reflexMeasurements.push(att.interactiveMetric);
      }
      const prev = questionOutcome.get(att.questionId) ?? false;
      questionOutcome.set(att.questionId, prev || att.isCorrect);
    }

    for (const att of firstTryAttempts) {
      const weight = att.difficulty === 3 ? 1.3 : att.difficulty === 2 ? 1.15 : 1.0;
      difficultyWeightedDen += weight;
      const ultimatelySolved = questionOutcome.get(att.questionId) ?? false;
      if (att.isCorrect) {
        difficultyWeightedNum += weight;
      } else if (ultimatelySolved) {
        // Redeemed on retry grants strong partial credit on core quotient
        difficultyWeightedNum += weight * 0.72;
      }
    }

    const correctTotal = Array.from(questionOutcome.values()).filter(Boolean).length;
    const rawAccuracy =
      difficultyWeightedDen > 0 ? difficultyWeightedNum / difficultyWeightedDen : answeredCount > 0 ? correctTotal / answeredCount : 0;
    const avgTimeSec = qAttempts.length > 0 ? Number((qTimeMs / qAttempts.length / 1000).toFixed(1)) : 0;

    // Compute normalized 0–100 score per quotient
    let baseScore = 24 + rawAccuracy * 66; // Base floor 24 so chart always legible
    let bonusPoints = 0;
    const highlights: string[] = [];

    if (qId === 'IQ') {
      // Speed & hard-question bonus
      const hardSolved = firstTryAttempts.filter((a) => a.difficulty === 3 && a.isCorrect).length;
      if (hardSolved > 0) {
        bonusPoints += Math.min(8, hardSolved * 4);
        highlights.push(`${hardSolved} soalan aras mencabar diselesaikan tepat`);
      }
      if (avgTimeSec > 0 && avgTimeSec <= (speedrunMode ? 7.5 : 12) && correctFirstTry > 0) {
        bonusPoints += speedrunMode ? 7 : 5;
        highlights.push(
          speedrunMode
            ? `Penaakulan Speedrun sangat pantas (${avgTimeSec}s purata)`
            : `Penaakulan pantas (${avgTimeSec}s purata)`
        );
      }
    }

    if (qId === 'AQ') {
      // Core signature mechanic: AQ directly grows from retrying failed questions and surviving bot disruptions!
      const aqBonus = clamp(Math.round(aqGainTotal * 0.78), -8, 36);
      bonusPoints += aqBonus;
      baseScore = 28 + rawAccuracy * 42;
      if (retriesCompleted > 0) {
        highlights.push(`Mengulang ${retriesCompleted} soalan gagal (${retriesSucceeded} berjaya ditebus)`);
      }
      if (botEventsSurvived > 0) {
        highlights.push(`Kekal fokus mengharungi ${botEventsSurvived} rombakan Bot Rombak`);
      }
      if (skippedRetries > 0) {
        highlights.push(`${skippedRetries} ulangan dilangkau`);
      }
      if (highlights.length === 0) {
        highlights.push('Tiada gangguan atau ulangan tambahan berlaku');
      }
    }

    if (qId === 'PQ' && reflexMeasurements.length > 0) {
      const avgReflex = Math.round(reflexMeasurements.reduce((a, b) => a + b, 0) / reflexMeasurements.length);
      if (avgReflex < 480) {
        bonusPoints += 9;
        highlights.push(`Refleks sangat pantas (${avgReflex} ms)`);
      } else if (avgReflex < 680) {
        bonusPoints += 5;
        highlights.push(`Refleks tangkas (${avgReflex} ms)`);
      } else {
        highlights.push(`Purata masa tindak balas: ${avgReflex} ms`);
      }
    }

    if (qId !== 'AQ') {
      const botSurvivedInQ = qAttempts.filter((a) => a.isBotDisrupted && a.isCorrect).length;
      if (botSurvivedInQ > 0) {
        bonusPoints += Math.min(6, botSurvivedInQ * 3);
        highlights.push(`Berjaya menewaskan ${botSurvivedInQ} gangguan bot`);
      }
      if (correctTotal > correctFirstTry) {
        highlights.push(`${correctTotal - correctFirstTry} soalan berjaya diperbetul melalui ulangan`);
      }
    }

    const score = clamp(Math.round(baseScore + bonusPoints), 18, 100);
    const evaluation: QuotientEvaluation = {
      id: qId,
      score,
      levelLabel: getLevelLabel(score),
      answeredCount: Math.max(answeredCount, questionOutcome.size),
      correctFirstTry,
      correctTotal,
      avgTimeSec,
      bonusPoints,
      highlights,
    };

    if (qId === 'IQ') {
      // Classic estimated IQ equivalent (mapped sensibly to 75–142 range)
      evaluation.classicIqEquivalent = clamp(Math.round(74 + (score / 100) * 68), 75, 142);
    }

    quotients[qId] = evaluation;
  }

  const allScores = QUOTIENT_ORDER.map((id) => quotients[id].score);
  const overallScore = Math.round(allScores.reduce((a, b) => a + b, 0) / allScores.length);

  const sortedByScore = [...QUOTIENT_ORDER].sort((a, b) => quotients[b].score - quotients[a].score);
  const strengths = sortedByScore.slice(0, 2);
  const growthAreas = sortedByScore.slice(-2).reverse();

  const archetype = resolveArchetype(strengths[0], strengths[1], overallScore, aqGainTotal);
  const avgReflexMs =
    reflexMeasurements.length > 0
      ? Math.round(reflexMeasurements.reduce((a, b) => a + b, 0) / reflexMeasurements.length)
      : null;

  return {
    overallScore,
    classicIq: quotients.IQ.classicIqEquivalent ?? 100,
    quotients,
    archetype,
    strengths,
    growthAreas,
    aqGainTotal,
    aqEvents,
    botEventsTriggered,
    botEventsSurvived,
    retriesCompleted,
    retriesSucceeded,
    skippedRetries,
    totalTimeSec: Math.round(totalTimeMs / 1000),
    avgReflexMs,
    sessionMode,
    botIntensity,
    speedrunMode,
  };
}

export function loadSavedSessions(): SavedSession[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveSessionToHistory(evaluation: GameEvaluation): SavedSession[] {
  const quotientScores = {} as Record<QuotientId, number>;
  for (const id of QUOTIENT_ORDER) {
    quotientScores[id] = evaluation.quotients[id].score;
  }
  const entry: SavedSession = {
    id: `run-${Date.now()}`,
    completedAt: new Date().toISOString(),
    mode: evaluation.sessionMode,
    botIntensity: evaluation.botIntensity,
    speedrunMode: evaluation.speedrunMode,
    overallScore: evaluation.overallScore,
    classicIq: evaluation.classicIq,
    archetypeTitle: evaluation.archetype.title,
    quotientScores,
    aqGainTotal: evaluation.aqGainTotal,
    botEventsSurvived: evaluation.botEventsSurvived,
    retriesCompleted: evaluation.retriesCompleted,
    totalQuestions:
      evaluation.sessionMode === 'short' ? 14 : evaluation.sessionMode === 'comprehensive' ? 42 : 28,
  };
  const existing = loadSavedSessions();
  const updated = [entry, ...existing].slice(0, 20);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota issues safely
  }
  return updated;
}

export function clearSavedHistory(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors safely
  }
}

export function getPersonalBestByQuotient(history: SavedSession[]): Record<QuotientId, number> | null {
  if (history.length === 0) return null;
  const best = {} as Record<QuotientId, number>;
  for (const id of QUOTIENT_ORDER) {
    best[id] = Math.max(...history.map((s) => s.quotientScores[id] ?? 0));
  }
  return best;
}

export function buildClipboardSummary(ev: GameEvaluation): string {
  const lines = [
    `Keputusan Tujuh Q — ${ev.archetype.title}${ev.speedrunMode ? ' (Mod Speedrun · 12s)' : ''}`,
    `Indeks 7Q Keseluruhan: ${ev.overallScore}/100 | Anggaran IQ: ${ev.classicIq}`,
    `Peningkatan AQ: ${ev.aqGainTotal >= 0 ? '+' : ''}${ev.aqGainTotal} (${ev.retriesCompleted} ulangan, ${ev.botEventsSurvived} rombakan bot diharungi)`,
    '',
    'Pecahan Skor:',
    ...QUOTIENT_ORDER.map((id) => {
      const q = ev.quotients[id];
      return `- ${id} (${QUOTIENT_META[id].name}): ${q.score}/100 [${q.levelLabel}]`;
    }),
  ];
  return lines.join('\n');
}
