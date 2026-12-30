import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, ShieldAlert } from 'lucide-react';
import {
  ActiveQuestionInstance,
  AQEventLog,
  BotDisruptionType,
  GameEvaluation,
  GameState,
  Question,
  QuestionAttemptRecord,
  QuotientId,
  SavedSession,
  SessionConfig,
} from './types/game';
import { buildSessionDeck, pickHijackReplacement, shouldRevealCorrectness, shuffle } from './data/questionBank';
import { QUOTIENT_ORDER } from './data/quotients';
import { soundEngine } from './utils/audio';
import {
  clearSavedHistory,
  evaluateGame,
  loadSavedSessions,
  saveSessionToHistory,
} from './utils/scoring';
import { TitleScreen } from './components/TitleScreen';
import { PlayingArena, AnswerFeedbackState } from './components/PlayingArena';
import { PauseModal } from './components/PauseModal';
import { ResultsScreen } from './components/ResultsScreen';
import { HistoryDrawer } from './components/HistoryDrawer';

const QUESTION_TIMER_SEC = 35;
const SPEEDRUN_TIMER_SEC = 12;
const MAX_IMMEDIATE_RETRIES = 2;

function createQuestionInstance(
  question: Question,
  isRetry = false,
  retryReason?: 'WRONG' | 'BOT_HIJACK',
  retryAttempt = 0
): ActiveQuestionInstance {
  const optionOrder = question.interactiveKind
    ? question.options.map((_, i) => i)
    : shuffle(question.options.map((_, i) => i));
  return {
    uid: `${question.id}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    question,
    optionOrder,
    isRetry,
    retryReason,
    retryAttempt,
    isBotDisrupted: false,
    fogActive: false,
    fogIndices: [],
    startedAtMs: performance.now(),
  };
}

function emptyQuotientCounts(): Record<QuotientId, number> {
  return { IQ: 0, AQ: 0, SQ: 0, MQ: 0, EQ: 0, PQ: 0, TQ: 0 };
}

function computeBotTriggerSlots(total: number, intensity: SessionConfig['botIntensity']): Set<number> {
  const slots = new Set<number>();
  if (total < 6) return slots;
  const targetCount =
    intensity === 'aggressive'
      ? Math.max(3, Math.floor(total / 5))
      : Math.max(2, Math.floor(total / 8));
  const candidates: number[] = [];
  for (let i = 2; i < total - 1; i++) {
    candidates.push(i);
  }
  const picked = shuffle(candidates).slice(0, targetCount);
  picked.forEach((idx) => slots.add(idx));
  return slots;
}

export default function App() {
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [previousStateBeforePause, setPreviousStateBeforePause] = useState<'PLAYING' | 'AQ_TRANSITION'>('PLAYING');
  const [config, setConfig] = useState<SessionConfig>({
    mode: 'standard',
    botIntensity: 'normal',
    timerEnabled: false,
    speedrunMode: false,
  });
  const activeTimerLimit = config.speedrunMode ? SPEEDRUN_TIMER_SEC : QUESTION_TIMER_SEC;
  const [muted, setMuted] = useState(false);

  // History
  const [history, setHistory] = useState<SavedSession[]>(() => loadSavedSessions());
  const [historyOpen, setHistoryOpen] = useState(false);

  // Active session state
  const [phase, setPhase] = useState<'MAIN' | 'AQ_PHASE'>('MAIN');
  const [deck, setDeck] = useState<Question[]>([]);
  const [deckIndex, setDeckIndex] = useState(0);
  const [aqQueue, setAqQueue] = useState<Array<{ question: Question; reason: 'WRONG' | 'BOT_HIJACK'; attempts: number }>>([]);
  const [aqPhaseDeck, setAqPhaseDeck] = useState<Array<{ question: Question; reason: 'WRONG' | 'BOT_HIJACK'; attempts: number }>>([]);
  const [aqPhaseIndex, setAqPhaseIndex] = useState(0);

  const [current, setCurrent] = useState<ActiveQuestionInstance | null>(null);
  const [feedback, setFeedback] = useState<AnswerFeedbackState | null>(null);
  const [attempts, setAttempts] = useState<QuestionAttemptRecord[]>([]);
  const [aqEvents, setAqEvents] = useState<AQEventLog[]>([]);
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const [completedByQuotient, setCompletedByQuotient] = useState<Record<QuotientId, number>>(emptyQuotientCounts);

  // Counters
  const [botEventsTriggered, setBotEventsTriggered] = useState(0);
  const [botEventsSurvived, setBotEventsSurvived] = useState(0);
  const [retriesCompleted, setRetriesCompleted] = useState(0);
  const [retriesSucceeded, setRetriesSucceeded] = useState(0);
  const [skippedRetries, setSkippedRetries] = useState(0);

  // Visual / audio FX
  const [shaking, setShaking] = useState(false);
  const [shuffleAnimKey, setShuffleAnimKey] = useState(0);
  const [botBannerVisible, setBotBannerVisible] = useState(false);
  const [evaluation, setEvaluation] = useState<GameEvaluation | null>(null);

  const botSlotsRef = useRef<Set<number>>(new Set());
  const usedIdsRef = useRef<Set<string>>(new Set());
  const botTimeoutRef = useRef<number | null>(null);
  const fogTimeoutRef = useRef<number | null>(null);
  const shakeTimeoutRef = useRef<number | null>(null);

  const clearTimers = useCallback(() => {
    if (botTimeoutRef.current) {
      window.clearTimeout(botTimeoutRef.current);
      botTimeoutRef.current = null;
    }
    if (fogTimeoutRef.current) {
      window.clearTimeout(fogTimeoutRef.current);
      fogTimeoutRef.current = null;
    }
    if (shakeTimeoutRef.current) {
      window.clearTimeout(shakeTimeoutRef.current);
      shakeTimeoutRef.current = null;
    }
  }, []);

  const pushAqEvent = useCallback(
    (kind: AQEventLog['kind'], quotient: QuotientId, delta: number, note: string, questionPrompt: string) => {
      // Track silently behind the scenes — zero UI toast or sound leak during gameplay!
      const ev: AQEventLog = {
        id: `aq-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: Date.now(),
        kind,
        quotient,
        delta,
        note,
        questionSnippet: questionPrompt.slice(0, 62) + (questionPrompt.length > 62 ? '…' : ''),
      };
      setAqEvents((prev) => [...prev, ev]);
    },
    []
  );

  const triggerShake = useCallback(() => {
    setShaking(true);
    if (shakeTimeoutRef.current) window.clearTimeout(shakeTimeoutRef.current);
    shakeTimeoutRef.current = window.setTimeout(() => setShaking(false), 450);
  }, []);

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      return next;
    });
  }, []);

  const maybeTriggerBotDisruption = useCallback(
    (instance: ActiveQuestionInstance, indexInMain: number): ActiveQuestionInstance => {
      // Never disrupt interactive reflex/logic-gate mini-games
      if (instance.question.interactiveKind) return instance;
      // Trigger on scheduled slots OR extra 28% chance on AQ questions!
      const isAqQuestion = instance.question.quotient === 'AQ';
      const extraAqChance = isAqQuestion && Math.random() < (config.botIntensity === 'aggressive' ? 0.52 : 0.34);
      if (!botSlotsRef.current.has(indexInMain) && !extraAqChance) return instance;

      botSlotsRef.current.delete(indexInMain);

      const types: BotDisruptionType[] = ['SHUFFLE_OPTIONS', 'HIJACK_QUESTION', 'FOG_CHOICES'];
      const chosenType = types[Math.floor(Math.random() * types.length)];

      soundEngine.playBotAlert();
      triggerShake();
      setBotEventsTriggered((c) => c + 1);
      setBotBannerVisible(true);
      if (botTimeoutRef.current) window.clearTimeout(botTimeoutRef.current);
      botTimeoutRef.current = window.setTimeout(() => setBotBannerVisible(false), 3600);

      if (chosenType === 'HIJACK_QUESTION') {
        // Move displaced question to AQ Retry Queue so user can redeem it later!
        const displaced = instance.question;
        setAqQueue((prev) => {
          if (prev.some((item) => item.question.id === displaced.id)) return prev;
          return [...prev, { question: displaced, reason: 'BOT_HIJACK', attempts: 0 }];
        });
        const replacement = pickHijackReplacement(displaced.id, displaced.quotient, usedIdsRef.current);
        usedIdsRef.current.add(replacement.id);
        const swapped = createQuestionInstance(replacement, false, undefined, 0);
        return {
          ...swapped,
          isBotDisrupted: true,
          botDisruptionType: 'HIJACK_QUESTION',
        };
      }

      if (chosenType === 'SHUFFLE_OPTIONS') {
        soundEngine.playBotShuffle();
        setShuffleAnimKey((k) => k + 1);
        return {
          ...instance,
          optionOrder: shuffle(instance.optionOrder),
          isBotDisrupted: true,
          botDisruptionType: 'SHUFFLE_OPTIONS',
        };
      }

      // FOG_CHOICES — blur 2 options temporarily (preferring 1 correct + 1 wrong or 2 random)
      const indices = shuffle([0, 1, 2, 3]).slice(0, 2);
      if (fogTimeoutRef.current) window.clearTimeout(fogTimeoutRef.current);
      fogTimeoutRef.current = window.setTimeout(() => {
        setCurrent((cur) => (cur && cur.uid === instance.uid ? { ...cur, fogActive: false } : cur));
      }, 2400);

      return {
        ...instance,
        isBotDisrupted: true,
        botDisruptionType: 'FOG_CHOICES',
        fogActive: true,
        fogIndices: indices,
      };
    },
    [config.botIntensity, triggerShake]
  );

  const startNewGame = useCallback(() => {
    clearTimers();
    soundEngine.playStart();
    const newDeck = buildSessionDeck(config.mode);
    usedIdsRef.current = new Set(newDeck.map((q) => q.id));
    botSlotsRef.current = computeBotTriggerSlots(newDeck.length, config.botIntensity);

    setDeck(newDeck);
    setDeckIndex(0);
    setPhase('MAIN');
    setAqQueue([]);
    setAqPhaseDeck([]);
    setAqPhaseIndex(0);
    setFeedback(null);
    setAttempts([]);
    setAqEvents([]);
    setCompletedByQuotient(emptyQuotientCounts());
    setBotEventsTriggered(0);
    setBotEventsSurvived(0);
    setRetriesCompleted(0);
    setRetriesSucceeded(0);
    setSkippedRetries(0);
    setBotBannerVisible(false);
    setEvaluation(null);
    setShuffleAnimKey(0);
    setTimeLeft(config.timerEnabled ? activeTimerLimit : null);

    const firstInst = createQuestionInstance(newDeck[0]);
    setCurrent(firstInst);
    setGameState('PLAYING');
  }, [clearTimers, config, activeTimerLimit]);

  const finishGame = useCallback(
    (finalSkippedExtra = 0, extraAqEvent?: AQEventLog) => {
      clearTimers();
      soundEngine.playComplete();
      const finalEvents = extraAqEvent ? [...aqEvents, extraAqEvent] : aqEvents;
      const ev = evaluateGame({
        attempts,
        aqEvents: finalEvents,
        botEventsTriggered,
        botEventsSurvived,
        retriesCompleted,
        retriesSucceeded,
        skippedRetries: skippedRetries + finalSkippedExtra,
        sessionMode: config.mode,
        botIntensity: config.botIntensity,
        speedrunMode: config.speedrunMode,
      });
      setEvaluation(ev);
      const updatedHistory = saveSessionToHistory(ev);
      setHistory(updatedHistory);
      setGameState('GAME_OVER');
    },
    [
      attempts,
      aqEvents,
      botEventsTriggered,
      botEventsSurvived,
      retriesCompleted,
      retriesSucceeded,
      skippedRetries,
      config.mode,
      config.botIntensity,
      config.speedrunMode,
      clearTimers,
    ]
  );

  const resolveAnswer = useCallback(
    (isCorrect: boolean, chosenDisplayIndex: number, interactiveMetric?: number, timedOut = false) => {
      if (!current || feedback) return;
      const elapsedMs = Math.max(250, Math.round(performance.now() - current.startedAtMs));
      const correctDisplayIndex = current.optionOrder.indexOf(current.question.correctIndex);
      const revealCorrectness = shouldRevealCorrectness(current.question);

      const attemptRec: QuestionAttemptRecord = {
        questionId: current.question.id,
        quotient: current.question.quotient,
        difficulty: current.question.difficulty,
        isCorrect,
        isRetry: current.isRetry,
        retryReason: current.retryReason,
        isBotDisrupted: current.isBotDisrupted,
        botDisruptionType: current.botDisruptionType,
        timeMs: elapsedMs,
        interactiveMetric,
        promptSnippet: current.question.prompt.slice(0, 60),
      };
      setAttempts((prev) => [...prev, attemptRec]);

      if (!current.isRetry) {
        setCompletedByQuotient((prev) => ({
          ...prev,
          [current.question.quotient]: prev[current.question.quotient] + 1,
        }));
      }

      if (isCorrect) {
        // Sound only distinguishes right/wrong on IQ non-calculation questions!
        if (revealCorrectness) {
          soundEngine.playCorrect();
        } else {
          soundEngine.playRecord();
        }

        if (current.isBotDisrupted) {
          const boost =
            current.botDisruptionType === 'HIJACK_QUESTION'
              ? 16
              : current.botDisruptionType === 'SHUFFLE_OPTIONS'
              ? 14
              : 12;
          setBotEventsSurvived((c) => c + 1);
          pushAqEvent('BOT_SURVIVED', current.question.quotient, boost, 'Tewaskan Rombakan Bot', current.question.prompt);
        }

        if (current.isRetry) {
          if (phase === 'AQ_PHASE') {
            setRetriesCompleted((c) => c + 1);
          }
          const retryBoost = current.retryReason === 'BOT_HIJACK' ? 12 : 10;
          setRetriesSucceeded((c) => c + 1);
          pushAqEvent(
            current.retryReason === 'BOT_HIJACK' ? 'BOT_HIJACK_REDEEMED' : 'RETRY_SOLVED',
            current.question.quotient,
            retryBoost,
            current.retryReason === 'BOT_HIJACK' ? 'Tebus Rampasan Bot' : 'Bangkit Selepas Salah',
            current.question.prompt
          );
        }

        // For blind questions, also allow manual retry ("Ulang & Fikir Semula") without revealing right/wrong!
        const canRetryNow =
          !revealCorrectness && !current.question.interactiveKind && current.retryAttempt < MAX_IMMEDIATE_RETRIES;

        setFeedback({
          revealCorrectness,
          isCorrect: true,
          chosenDisplayIndex,
          correctDisplayIndex,
          message: revealCorrectness
            ? current.isRetry
              ? 'Jawapan tepat.'
              : 'Jawapan tepat.'
            : 'Jawapan direkodkan.',
          explanation: current.question.explanation,
          canRetryNow,
        });
      } else {
        // Sound & shake only leak wrongness on IQ non-calculation questions!
        if (revealCorrectness) {
          soundEngine.playWrong();
          triggerShake();
        } else {
          soundEngine.playRecord();
        }

        if (current.isRetry && phase === 'AQ_PHASE') {
          setRetriesCompleted((c) => c + 1);
        }

        // Surviving a bot-disrupted question even if wrong still silently grants composure AQ
        if (current.isBotDisrupted) {
          setBotEventsSurvived((c) => c + 1);
          pushAqEvent('BOT_SURVIVED', current.question.quotient, 4, 'Bertahan Gangguan Bot', current.question.prompt);
        }

        const canRetryNow =
          !current.question.interactiveKind && current.retryAttempt < MAX_IMMEDIATE_RETRIES;

        if (!canRetryNow && !current.isRetry) {
          setAqQueue((prev) =>
            prev.some((i) => i.question.id === current.question.id)
              ? prev
              : [...prev, { question: current.question, reason: 'WRONG', attempts: current.retryAttempt }]
          );
        }

        setFeedback({
          revealCorrectness,
          isCorrect: false,
          chosenDisplayIndex,
          correctDisplayIndex,
          message: revealCorrectness
            ? timedOut
              ? 'Masa tamat.'
              : 'Kurang tepat.'
            : timedOut
            ? 'Masa tamat.'
            : 'Jawapan direkodkan.',
          explanation: current.question.explanation,
          canRetryNow,
          timedOut,
        });
      }
    },
    [current, feedback, phase, pushAqEvent, triggerShake]
  );

  const handleSelectOption = useCallback(
    (displayIndex: number) => {
      if (!current || feedback) return;
      const originalIdx = current.optionOrder[displayIndex];
      const isCorrect = originalIdx === current.question.correctIndex;
      resolveAnswer(isCorrect, displayIndex);
    },
    [current, feedback, resolveAnswer]
  );

  const handleReflexComplete = useCallback(
    (avgMs: number) => {
      resolveAnswer(true, 0, avgMs);
    },
    [resolveAnswer]
  );

  const handleLogicGateComplete = useCallback(
    (correct: boolean) => {
      resolveAnswer(correct, correct ? 0 : -1);
    },
    [resolveAnswer]
  );

  const handleRetryNow = useCallback(() => {
    if (!current) return;
    // Neutral click sound so retrying never leaks AQ boost
    soundEngine.playClick();
    setRetriesCompleted((c) => c + 1);

    const courageDelta = current.retryAttempt === 0 ? 4 : 3;
    pushAqEvent(
      current.retryAttempt === 0 ? 'RETRY_INITIATED' : 'RETRY_PERSISTED',
      current.question.quotient,
      courageDelta,
      'Berani Ulang Soalan',
      current.question.prompt
    );

    const nextAttempt = current.retryAttempt + 1;
    const retryInstance = createQuestionInstance(
      current.question,
      true,
      current.retryReason ?? 'WRONG',
      nextAttempt
    );
    setShuffleAnimKey((k) => k + 1);
    setFeedback(null);
    setCurrent(retryInstance);
    setTimeLeft(config.timerEnabled ? activeTimerLimit : null);
  }, [current, pushAqEvent, config.timerEnabled, activeTimerLimit]);

  const advanceNext = useCallback(
    (extraSkipped = 0, extraAqEvent?: AQEventLog) => {
      clearTimers();
      setBotBannerVisible(false);
      setFeedback(null);

      if (phase === 'MAIN') {
        const nextIdx = deckIndex + 1;
        if (nextIdx < deck.length) {
          setDeckIndex(nextIdx);
          const base = createQuestionInstance(deck[nextIdx]);
          const withBot = maybeTriggerBotDisruption(base, nextIdx);
          setCurrent(withBot);
          setTimeLeft(config.timerEnabled ? activeTimerLimit : null);
          return;
        }

        // Main deck done! Check AQ Retry Queue
        if (aqQueue.length > 0) {
          setAqPhaseDeck([...aqQueue]);
          setGameState('AQ_TRANSITION');
          return;
        }

        finishGame(extraSkipped, extraAqEvent);
        return;
      }

      // In AQ_PHASE
      const nextAqIdx = aqPhaseIndex + 1;
      if (nextAqIdx < aqPhaseDeck.length) {
        setAqPhaseIndex(nextAqIdx);
        const item = aqPhaseDeck[nextAqIdx];
        const nextInst = createQuestionInstance(item.question, true, item.reason, item.attempts + 1);
        setCurrent(nextInst);
        setTimeLeft(config.timerEnabled ? activeTimerLimit : null);
        return;
      }

      finishGame(extraSkipped, extraAqEvent);
    },
    [
      clearTimers,
      phase,
      deckIndex,
      deck,
      aqQueue,
      aqPhaseIndex,
      aqPhaseDeck,
      maybeTriggerBotDisruption,
      config.timerEnabled,
      activeTimerLimit,
      finishGame,
    ]
  );

  const handleNextFromFeedback = useCallback(() => {
    if (current && feedback && !feedback.revealCorrectness && !feedback.isCorrect && phase === 'MAIN') {
      setAqQueue((prev) =>
        prev.some((i) => i.question.id === current.question.id)
          ? prev
          : [...prev, { question: current.question, reason: 'WRONG', attempts: current.retryAttempt }]
      );
    }
    advanceNext();
  }, [current, feedback, phase, advanceNext]);

  const handleSaveToAqLater = useCallback(() => {
    if (!current) return;
    if (phase === 'MAIN') {
      setAqQueue((prev) =>
        prev.some((i) => i.question.id === current.question.id)
          ? prev
          : [...prev, { question: current.question, reason: current.retryReason ?? 'WRONG', attempts: current.retryAttempt }]
      );
      pushAqEvent('RETRY_INITIATED', current.question.quotient, 2, 'Dijadual ke Fasa AQ', current.question.prompt);
      advanceNext();
    } else {
      // Skipping inside final AQ phase counts as skipped retry
      const ev: AQEventLog = {
        id: `aq-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: Date.now(),
        kind: 'SKIPPED_RETRY',
        quotient: current.question.quotient,
        delta: -2,
        note: 'Langkau Ulangan AQ',
        questionSnippet: current.question.prompt.slice(0, 62) + (current.question.prompt.length > 62 ? '…' : ''),
      };
      setSkippedRetries((c) => c + 1);
      setAqEvents((prev) => [...prev, ev]);
      advanceNext(1, ev);
    }
  }, [current, phase, pushAqEvent, advanceNext]);

  const startAqPhase = useCallback(() => {
    if (aqPhaseDeck.length === 0) {
      finishGame(0);
      return;
    }
    soundEngine.playClick();
    setPhase('AQ_PHASE');
    setAqPhaseIndex(0);
    const first = aqPhaseDeck[0];
    setCurrent(createQuestionInstance(first.question, true, first.reason, first.attempts + 1));
    setFeedback(null);
    setTimeLeft(config.timerEnabled ? activeTimerLimit : null);
    setGameState('PLAYING');
  }, [aqPhaseDeck, finishGame, config.timerEnabled, activeTimerLimit]);

  const skipAqPhase = useCallback(() => {
    const skippedCount = aqPhaseDeck.length;
    if (skippedCount > 0) {
      const ev: AQEventLog = {
        id: `aq-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: Date.now(),
        kind: 'SKIPPED_RETRY',
        quotient: 'AQ',
        delta: -Math.min(6, skippedCount * 2),
        note: 'Langkau Fasa Ulangan AQ',
        questionSnippet: `${skippedCount} soalan ulangan tidak ditempuh`,
      };
      setSkippedRetries((c) => c + skippedCount);
      setAqEvents((prev) => [...prev, ev]);
      finishGame(skippedCount, ev);
      return;
    }
    finishGame(0);
  }, [aqPhaseDeck.length, finishGame]);

  // Countdown timer effect during active question
  useEffect(() => {
    if (gameState !== 'PLAYING' || !config.timerEnabled || !current || feedback || current.question.interactiveKind) {
      return;
    }
    if (timeLeft === null) return;
    if (timeLeft <= 0) {
      resolveAnswer(false, -1, undefined, true);
      return;
    }
    const id = window.setTimeout(() => {
      if (timeLeft <= 6 && timeLeft > 1) {
        soundEngine.playTick();
      }
      setTimeLeft((t) => (t !== null ? t - 1 : null));
    }, 1000);
    return () => window.clearTimeout(id);
  }, [gameState, config.timerEnabled, current, feedback, timeLeft, resolveAnswer]);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const key = e.key.toLowerCase();

      if (key === 'm') {
        toggleMute();
        return;
      }

      if (key === 'escape') {
        if (historyOpen) {
          setHistoryOpen(false);
          return;
        }
        if (gameState === 'PLAYING' || gameState === 'AQ_TRANSITION') {
          setPreviousStateBeforePause(gameState);
          setGameState('PAUSED');
        } else if (gameState === 'PAUSED') {
          setGameState(previousStateBeforePause);
        }
        return;
      }

      if (gameState === 'TITLE_MENU' && !historyOpen) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          startNewGame();
        }
        return;
      }

      if (gameState === 'AQ_TRANSITION') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          startAqPhase();
        }
        return;
      }

      if (gameState === 'PLAYING' && current) {
        if (!feedback && !current.question.interactiveKind) {
          if (['1', '2', '3', '4'].includes(e.key)) {
            const idx = Number(e.key) - 1;
            if (idx < current.optionOrder.length) {
              handleSelectOption(idx);
            }
          }
          return;
        }
        if (!feedback && current.question.interactiveKind === 'pattern_grid') {
          if (['1', '2', '3', '4'].includes(e.key)) {
            const idx = Number(e.key) - 1;
            if (idx < current.optionOrder.length) {
              handleSelectOption(idx);
            }
          }
          return;
        }
        if (feedback) {
          if (feedback.canRetryNow && key === 'r') {
            handleRetryNow();
            return;
          }
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            if (feedback.revealCorrectness && feedback.canRetryNow && !feedback.isCorrect) {
              handleSaveToAqLater();
            } else {
              handleNextFromFeedback();
            }
          }
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    gameState,
    previousStateBeforePause,
    historyOpen,
    current,
    feedback,
    toggleMute,
    startNewGame,
    startAqPhase,
    handleSelectOption,
    handleRetryNow,
    handleSaveToAqLater,
    handleNextFromFeedback,
  ]);

  // Clean up timers on unmount
  useEffect(() => clearTimers, [clearTimers]);

  const handleClearHistory = () => {
    clearSavedHistory();
    setHistory([]);
  };

  return (
    <div className="min-h-screen w-full bg-[#0F1722] text-[#F5F2EB]">
      {gameState === 'TITLE_MENU' && (
        <TitleScreen
          config={config}
          onChangeConfig={setConfig}
          onStart={startNewGame}
          onOpenHistory={() => setHistoryOpen(true)}
          historyCount={history.length}
          muted={muted}
          onToggleMute={toggleMute}
        />
      )}

      {(gameState === 'PLAYING' || (gameState === 'PAUSED' && previousStateBeforePause === 'PLAYING')) && current && (
        <PlayingArena
          current={current}
          phase={phase}
          currentIndex={phase === 'MAIN' ? deckIndex : aqPhaseIndex}
          totalInPhase={phase === 'MAIN' ? deck.length : aqPhaseDeck.length}
          queueCount={phase === 'MAIN' ? aqQueue.length : Math.max(0, aqPhaseDeck.length - aqPhaseIndex)}
          timeLeft={timeLeft}
          timerLimitSec={activeTimerLimit}
          timerEnabled={config.timerEnabled}
          speedrunMode={config.speedrunMode}
          muted={muted}
          shaking={shaking}
          shuffleAnimKey={shuffleAnimKey}
          botBannerVisible={botBannerVisible}
          feedback={feedback}
          completedByQuotient={completedByQuotient}
          onSelectOption={handleSelectOption}
          onReflexComplete={handleReflexComplete}
          onLogicGateComplete={handleLogicGateComplete}
          onNext={handleNextFromFeedback}
          onRetryNow={handleRetryNow}
          onSkipToLater={handleSaveToAqLater}
          onToggleMute={toggleMute}
          onPause={() => {
            setPreviousStateBeforePause('PLAYING');
            setGameState('PAUSED');
          }}
        />
      )}

      {(gameState === 'AQ_TRANSITION' || (gameState === 'PAUSED' && previousStateBeforePause === 'AQ_TRANSITION')) && (
        <div className="min-h-screen w-full flex items-center justify-center bg-[#0F1722] px-4 py-12">
          <div className="animate-card-enter w-full max-w-lg rounded-xl border border-[#D9A441]/40 bg-[#172231] p-7 sm:p-9 text-center shadow-2xl">
            <div className="mx-auto w-14 h-14 rounded-full bg-[#D9A441]/15 border border-[#D9A441]/40 flex items-center justify-center text-[#D9A441]">
              <ShieldAlert className="w-7 h-7" />
            </div>
            <h2 className="mt-5 font-display text-3xl font-semibold text-[#F5F2EB]">
              Pusingan Lanjutan
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-[#C6CFD9] leading-relaxed">
              Terdapat <span className="font-mono-nums font-semibold text-[#D9A441]">{aqPhaseDeck.length}</span> soalan
              yang disimpan untuk semakan semula atau diganti oleh Bot Rombak sebelum laporan akhir dijana.
            </p>

            <div className="mt-6 flex flex-wrap justify-center gap-2 text-xs text-[#9AA8B8]">
              {QUOTIENT_ORDER.map((id) => {
                const count = aqPhaseDeck.filter((i) => i.question.quotient === id).length;
                if (count === 0) return null;
                return (
                  <span key={id}>
                    {id} ({count})
                  </span>
                );
              })}
            </div>

            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                type="button"
                onClick={startAqPhase}
                className="min-h-[48px] w-full sm:w-auto px-7 py-2.5 rounded-lg bg-[#D9A441] text-[#0F1722] font-semibold text-sm hover:bg-[#E5B65A] transition-colors flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <span>Mula Pusingan Lanjutan</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={skipAqPhase}
                className="min-h-[48px] w-full sm:w-auto px-5 py-2.5 rounded-lg border border-[#F5F2EB]/15 text-[#9AA8B8] hover:text-[#F5F2EB] font-medium text-sm transition-colors cursor-pointer whitespace-nowrap"
              >
                Lihat Laporan Akhir
              </button>
            </div>
          </div>
        </div>
      )}

      {gameState === 'GAME_OVER' && evaluation && (
        <ResultsScreen
          evaluation={evaluation}
          history={history}
          onPlayAgain={startNewGame}
          onHome={() => setGameState('TITLE_MENU')}
          onOpenHistory={() => setHistoryOpen(true)}
        />
      )}

      <PauseModal
        visible={gameState === 'PAUSED'}
        muted={muted}
        onResume={() => setGameState(previousStateBeforePause)}
        onRestart={startNewGame}
        onHome={() => {
          clearTimers();
          setGameState('TITLE_MENU');
        }}
        onToggleMute={toggleMute}
      />

      <HistoryDrawer
        visible={historyOpen}
        sessions={history}
        onClose={() => setHistoryOpen(false)}
        onClearAll={handleClearHistory}
      />
    </div>
  );
}
