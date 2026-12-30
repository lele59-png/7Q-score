import { ArrowRight, CheckCircle2, Pause, RotateCcw, SkipForward, Timer, Volume2, VolumeX, XCircle, Zap } from 'lucide-react';
import { ActiveQuestionInstance, QuotientId } from '../types/game';
import { QUOTIENT_META, QUOTIENT_ORDER } from '../data/quotients';
import { QuotientGlyph } from './QuotientGlyph';
import { LogicGateChallenge, PatternGridVisual, ReflexChallenge } from './InteractiveChallenge';
import { BotOverlay } from './BotOverlay';

export interface AnswerFeedbackState {
  /** Only true for IQ non-calculation questions; false for all other Qs & IQ calculation */
  revealCorrectness: boolean;
  isCorrect: boolean;
  chosenDisplayIndex: number;
  correctDisplayIndex: number;
  message: string;
  explanation: string;
  canRetryNow: boolean;
  timedOut?: boolean;
}

interface PlayingArenaProps {
  current: ActiveQuestionInstance;
  phase: 'MAIN' | 'AQ_PHASE';
  currentIndex: number;
  totalInPhase: number;
  queueCount: number;
  timeLeft: number | null;
  timerLimitSec: number;
  timerEnabled: boolean;
  speedrunMode: boolean;
  muted: boolean;
  shaking: boolean;
  shuffleAnimKey: number;
  botBannerVisible: boolean;
  feedback: AnswerFeedbackState | null;
  completedByQuotient: Record<QuotientId, number>;
  onSelectOption: (displayIndex: number) => void;
  onReflexComplete: (avgMs: number) => void;
  onLogicGateComplete: (correct: boolean) => void;
  onNext: () => void;
  onRetryNow: () => void;
  onSkipToLater: () => void;
  onToggleMute: () => void;
  onPause: () => void;
}

const DIFFICULTY_LABEL: Record<1 | 2 | 3, string> = {
  1: 'Asas',
  2: 'Sederhana',
  3: 'Mencabar',
};

export function PlayingArena({
  current,
  phase,
  currentIndex,
  totalInPhase,
  queueCount,
  timeLeft,
  timerLimitSec,
  timerEnabled,
  speedrunMode,
  muted,
  shaking,
  shuffleAnimKey,
  botBannerVisible,
  feedback,
  completedByQuotient,
  onSelectOption,
  onReflexComplete,
  onLogicGateComplete,
  onNext,
  onRetryNow,
  onSkipToLater,
  onToggleMute,
  onPause,
}: PlayingArenaProps) {
  const { question, optionOrder, isRetry, retryReason, isBotDisrupted, botDisruptionType, fogActive, fogIndices } =
    current;
  const meta = QUOTIENT_META[question.quotient];
  const progressPct = Math.min(100, Math.round(((currentIndex + (feedback ? 1 : 0)) / Math.max(1, totalInPhase)) * 100));

  return (
    <div className={`min-h-screen w-full bg-[#0F1722] flex flex-col relative overflow-x-hidden ${shaking ? 'animate-arena-shake' : ''}`}>
      {/* Subtle ambient background grid */}
      <div
        className="pointer-events-none fixed inset-0 opacity-[0.04]"
        style={{
          backgroundImage: 'radial-gradient(circle at 1px 1px, #F5F2EB 1px, transparent 0)',
          backgroundSize: '32px 32px',
        }}
        aria-hidden="true"
      />

      {/* Bot Rombak Disruption Telegraph */}
      {botDisruptionType && <BotOverlay disruptionType={botDisruptionType} visible={botBannerVisible} />}

      {/* Low-occlusion Top HUD Bar (no AQ / streak leaks during gameplay) */}
      <header className="relative z-20 border-b border-[#F5F2EB]/10 bg-[#0F1722]/90 px-4 sm:px-8 py-3">
        <div className="mx-auto max-w-4xl flex items-center justify-between gap-3">
          {/* Left: Phase & progress */}
          <div className="min-w-0 flex items-center gap-3">
            <span className="font-display text-base font-semibold text-[#F5F2EB] hidden sm:inline whitespace-nowrap">
              Tujuh Q
            </span>
            <span className="text-xs sm:text-sm text-[#C6CFD9] font-mono-nums whitespace-nowrap">
              {phase === 'AQ_PHASE' ? 'Pusingan Lanjutan · ' : ''}
              Soalan {currentIndex + 1}/{totalInPhase}
            </span>
          </div>

          {/* Center: Timer only (zero leak of AQ or correctness streak) */}
          <div className="flex items-center gap-4 text-xs sm:text-sm">
            {timerEnabled && timeLeft !== null && !question.interactiveKind && (
              <div
                className={`flex items-center gap-1.5 font-mono-nums font-semibold whitespace-nowrap ${
                  timeLeft <= (speedrunMode ? 4 : 8)
                    ? 'text-[#E05D44]'
                    : speedrunMode
                    ? 'text-[#D9A441]'
                    : 'text-[#F5F2EB]'
                }`}
              >
                {speedrunMode ? <Zap className="w-3.5 h-3.5" /> : <Timer className="w-3.5 h-3.5" />}
                {speedrunMode && <span className="hidden sm:inline text-xs font-sans font-medium">Speedrun</span>}
                <span>{timeLeft}s</span>
              </div>
            )}
          </div>

          {/* Right: Audio & Pause */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Aktifkan bunyi' : 'Senyapkan bunyi'}
              className="min-h-[40px] min-w-[40px] rounded-lg text-[#C6CFD9] hover:text-[#F5F2EB] hover:bg-[#F5F2EB]/10 transition-colors flex items-center justify-center cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={onPause}
              aria-label="Jeda permainan"
              className="min-h-[40px] min-w-[40px] rounded-lg text-[#C6CFD9] hover:text-[#F5F2EB] hover:bg-[#F5F2EB]/10 transition-colors flex items-center justify-center cursor-pointer"
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Thin progress line */}
        <div className="mx-auto max-w-4xl mt-2.5 h-1 rounded-full bg-[#1D2A3C] overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${progressPct}%`,
              backgroundColor: '#D9A441',
            }}
          />
        </div>
      </header>

      {/* Center Play Arena */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-4 sm:px-8 py-6 sm:py-10">
        <div key={current.uid} className="animate-card-enter w-full max-w-3xl">
          {/* Neutral retry / bot status strip above card */}
          {(isRetry || isBotDisrupted) && (
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs font-medium px-1">
              {isRetry ? (
                <span className="text-[#C6CFD9]">
                  {retryReason === 'BOT_HIJACK'
                    ? 'Pusingan lanjutan · Soalan asal yang diganti oleh Bot Rombak'
                    : `Semakan semula (Percubaan #${current.retryAttempt + 1})`}
                </span>
              ) : (
                <span className="text-[#E07A5F]">Bot Rombak aktif · Teruskan dengan tenang</span>
              )}
              {fogActive && !feedback && (
                <span className="text-[#9AA8B8]">Kesan kabur akan pudar sebentar lagi…</span>
              )}
            </div>
          )}

          {/* Question Card */}
          <div
            className={`relative overflow-hidden rounded-xl border bg-[#172231] p-6 sm:p-8 shadow-xl ${
              isBotDisrupted
                ? 'border-[#E05D44]/55'
                : speedrunMode
                ? 'border-[#D9A441]/35'
                : 'border-[#F5F2EB]/12'
            }`}
          >
            {/* Compositor-only countdown strip for active timer */}
            {timerEnabled && timeLeft !== null && !question.interactiveKind && !feedback && (
              <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-[#0F1722]/80">
                <div
                  className="h-full w-full origin-left transition-transform duration-700 ease-linear"
                  style={{
                    transform: `scaleX(${Math.max(0, Math.min(1, timeLeft / Math.max(1, timerLimitSec)))})`,
                    backgroundColor:
                      timeLeft <= (speedrunMode ? 4 : 8)
                        ? '#E05D44'
                        : speedrunMode
                        ? '#D9A441'
                        : '#56B4B8',
                  }}
                />
              </div>
            )}

            {/* Quiet unboxed metadata header */}
            <div className="flex items-center gap-3 text-xs sm:text-sm text-[#9AA8B8]">
              <QuotientGlyph id={question.quotient} className="w-5 h-5 shrink-0" color={meta.accentColor} />
              <span className="font-semibold" style={{ color: meta.accentColor }}>
                {question.quotient} · {meta.name}
              </span>
              <span aria-hidden="true">·</span>
              <span>{question.subtopic}</span>
              <span aria-hidden="true">·</span>
              <span>Aras {DIFFICULTY_LABEL[question.difficulty]}</span>
            </div>

            {/* Question Prompt */}
            <h2 className="mt-4 font-display text-xl sm:text-2xl font-medium text-[#F5F2EB] leading-snug">
              {question.prompt}
            </h2>

            {/* Interactive challenge visuals */}
            {question.interactiveKind === 'pattern_grid' && question.patternGridSpec && (
              <PatternGridVisual spec={question.patternGridSpec} />
            )}

            {question.interactiveKind === 'reflex' && (
              <ReflexChallenge onComplete={onReflexComplete} disabled={Boolean(feedback)} />
            )}

            {question.interactiveKind === 'logic_gate' && question.logicGateSpec && (
              <LogicGateChallenge
                spec={question.logicGateSpec}
                onComplete={onLogicGateComplete}
                disabled={Boolean(feedback)}
              />
            )}

            {/* Multiple-Choice Answer Buttons (for standard & pattern_grid questions) */}
            {question.interactiveKind !== 'reflex' && question.interactiveKind !== 'logic_gate' && (
              <div
                key={shuffleAnimKey}
                className={`mt-6 grid grid-cols-1 gap-3 ${shuffleAnimKey > 0 ? 'animate-option-shuffle' : ''}`}
              >
                {optionOrder.map((originalIdx, displayIdx) => {
                  const text = question.options[originalIdx];
                  const isBlurred = fogActive && fogIndices.includes(displayIdx) && !feedback;

                  let btnStyle =
                    'bg-[#1D2A3C] border-[#F5F2EB]/12 text-[#F5F2EB] hover:bg-[#243449] hover:border-[#D9A441]/55';
                  let keyStyle = 'bg-[#0F1722]/70 text-[#9AA8B8] border-[#F5F2EB]/10';
                  let statusIcon = null;

                  if (feedback) {
                    const isThisChosen = displayIdx === feedback.chosenDisplayIndex;

                    if (feedback.revealCorrectness) {
                      // IQ non-calculation: show right/wrong indicators
                      const isThisCorrect = displayIdx === feedback.correctDisplayIndex;
                      if (feedback.isCorrect && isThisCorrect) {
                        btnStyle = 'bg-[#143329] border-[#34B387] text-[#F5F2EB]';
                        keyStyle = 'bg-[#34B387] text-[#0F1722] border-[#34B387]';
                        statusIcon = <CheckCircle2 className="w-5 h-5 text-[#34B387] shrink-0" />;
                      } else if (!feedback.isCorrect && isThisChosen) {
                        btnStyle = 'bg-[#331E1B] border-[#E05D44] text-[#F5F2EB]';
                        keyStyle = 'bg-[#E05D44] text-[#F5F2EB] border-[#E05D44]';
                        statusIcon = <XCircle className="w-5 h-5 text-[#E05D44] shrink-0" />;
                      } else if (!feedback.isCorrect && isThisCorrect && !feedback.canRetryNow) {
                        btnStyle = 'bg-[#143329]/80 border-[#34B387]/70 text-[#F5F2EB]';
                        keyStyle = 'bg-[#34B387]/80 text-[#0F1722] border-[#34B387]';
                        statusIcon = <CheckCircle2 className="w-5 h-5 text-[#34B387] shrink-0" />;
                      } else {
                        btnStyle = 'bg-[#172231] border-[#F5F2EB]/6 text-[#8FA0B2] opacity-70';
                      }
                    } else {
                      // Blind / neutral mode: ONLY highlight the user's selected choice in calm brass
                      if (isThisChosen) {
                        btnStyle = 'bg-[#243449] border-[#D9A441] text-[#F5F2EB]';
                        keyStyle = 'bg-[#D9A441] text-[#0F1722] border-[#D9A441]';
                      } else {
                        btnStyle = 'bg-[#172231] border-[#F5F2EB]/6 text-[#8FA0B2] opacity-70';
                      }
                    }
                  }

                  return (
                    <button
                      key={`${originalIdx}-${displayIdx}`}
                      type="button"
                      disabled={Boolean(feedback)}
                      onClick={() => onSelectOption(displayIdx)}
                      className={`min-h-[54px] w-full rounded-lg border px-4 py-3 text-left flex items-center gap-3.5 transition-all duration-150 ${btnStyle} ${
                        !feedback ? 'cursor-pointer active:scale-[0.99]' : 'cursor-default'
                      }`}
                    >
                      <span
                        className={`w-7 h-7 rounded-md border font-mono-nums text-xs font-semibold flex items-center justify-center shrink-0 ${keyStyle}`}
                      >
                        {displayIdx + 1}
                      </span>
                      <span
                        className={`flex-1 text-sm sm:text-base leading-snug transition-[filter] duration-300 ${
                          isBlurred ? 'blur-[6px] select-none' : ''
                        }`}
                      >
                        {text}
                      </span>
                      {statusIcon}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Feedback Panel */}
            {feedback && (
              <div
                className={`mt-6 rounded-lg border p-4 sm:p-5 ${
                  feedback.revealCorrectness
                    ? feedback.isCorrect
                      ? 'bg-[#122922] border-[#34B387]/40'
                      : 'bg-[#2B1B19] border-[#E05D44]/40'
                    : 'bg-[#1D2A3C]/70 border-[#F5F2EB]/15'
                }`}
              >
                <p
                  className={`text-sm sm:text-base font-semibold ${
                    feedback.revealCorrectness
                      ? feedback.isCorrect
                        ? 'text-[#34B387]'
                        : 'text-[#F08770]'
                      : 'text-[#F5F2EB]'
                  }`}
                >
                  {feedback.message}
                </p>

                {/* Show explanation only when correctness is revealed AND no immediate retry pending */}
                {feedback.revealCorrectness && (!feedback.canRetryNow || feedback.isCorrect) && (
                  <p className="mt-2 text-sm text-[#D5DCE4] leading-relaxed">{feedback.explanation}</p>
                )}

                {!feedback.revealCorrectness && (
                  <p className="mt-1.5 text-sm text-[#C6CFD9] leading-relaxed">
                    {feedback.timedOut
                      ? 'Anda boleh mencuba semula soalan ini atau terus ke soalan berikutnya.'
                      : 'Pilihan anda telah direkodkan secara sulit untuk penilaian akhir. Anda boleh mengulang soalan jika mahu menukar jawapan.'}
                  </p>
                )}

                <div className="mt-4 flex flex-wrap items-center gap-3">
                  {feedback.revealCorrectness ? (
                    feedback.canRetryNow && !feedback.isCorrect ? (
                      <>
                        <button
                          type="button"
                          onClick={onRetryNow}
                          className="min-h-[46px] px-5 py-2.5 rounded-lg bg-[#D9A441] text-[#0F1722] font-semibold text-sm hover:bg-[#E5B65A] transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap"
                        >
                          <RotateCcw className="w-4 h-4" />
                          <span>Ulang Soalan</span>
                        </button>
                        <button
                          type="button"
                          onClick={onSkipToLater}
                          className="min-h-[46px] px-5 py-2.5 rounded-lg border border-[#F5F2EB]/20 bg-[#1D2A3C] text-[#F5F2EB] font-medium text-sm hover:bg-[#243449] transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap"
                        >
                          <SkipForward className="w-4 h-4" />
                          <span>Teruskan</span>
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={onNext}
                        className="min-h-[46px] px-6 py-2.5 rounded-lg bg-[#D9A441] text-[#0F1722] font-semibold text-sm hover:bg-[#E5B65A] transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap"
                      >
                        <span>Seterusnya</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    )
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={onNext}
                        className="min-h-[46px] px-6 py-2.5 rounded-lg bg-[#D9A441] text-[#0F1722] font-semibold text-sm hover:bg-[#E5B65A] transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap"
                      >
                        <span>Seterusnya</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                      {feedback.canRetryNow && (
                        <button
                          type="button"
                          onClick={onRetryNow}
                          className="min-h-[46px] px-5 py-2.5 rounded-lg border border-[#F5F2EB]/20 bg-[#1D2A3C] text-[#F5F2EB] font-medium text-sm hover:bg-[#243449] transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap"
                        >
                          <RotateCcw className="w-4 h-4" />
                          <span>Ulang &amp; Fikir Semula</span>
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Quiet Bottom 7-Quotient Coverage Bar (neutral queue label) */}
      <footer className="relative z-10 border-t border-[#F5F2EB]/8 bg-[#0F1722]/90 px-4 sm:px-8 py-3">
        <div className="mx-auto max-w-4xl flex flex-wrap items-center justify-between gap-3 text-xs text-[#9AA8B8]">
          <div className="flex items-center gap-3 sm:gap-5 overflow-x-auto">
            {QUOTIENT_ORDER.map((id) => {
              const active = question.quotient === id;
              const doneCount = completedByQuotient[id] ?? 0;
              return (
                <div
                  key={id}
                  className={`flex items-center gap-1 whitespace-nowrap ${
                    active ? 'text-[#F5F2EB] font-semibold' : 'text-[#8FA0B2]'
                  }`}
                >
                  <span style={{ color: active ? QUOTIENT_META[id].accentColor : undefined }}>{id}</span>
                  <span className="font-mono-nums text-[11px]">{doneCount}</span>
                </div>
              );
            })}
          </div>
          <div className="whitespace-nowrap">
            {queueCount > 0 ? (
              <span>
                Pusingan lanjutan: <span className="font-mono-nums text-[#F5F2EB]">{queueCount}</span> soalan
              </span>
            ) : (
              <span>Laporan akhir selepas selesai</span>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
