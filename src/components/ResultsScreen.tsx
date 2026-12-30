import { useState } from 'react';
import { Check, ChevronDown, ChevronUp, Copy, History, Home, RotateCcw } from 'lucide-react';
import { GameEvaluation, QuotientId, SavedSession } from '../types/game';
import { QUOTIENT_META, QUOTIENT_ORDER } from '../data/quotients';
import { buildClipboardSummary, getPersonalBestByQuotient } from '../utils/scoring';
import { HeptagonRadar } from './HeptagonRadar';
import { QuotientGlyph } from './QuotientGlyph';

interface ResultsScreenProps {
  evaluation: GameEvaluation;
  history: SavedSession[];
  onPlayAgain: () => void;
  onHome: () => void;
  onOpenHistory: () => void;
}

const CREST_URL = '/src/assets/images/trophy_heptagon_crest_1798593252036.jpg';

export function ResultsScreen({ evaluation, history, onPlayAgain, onHome, onOpenHistory }: ResultsScreenProps) {
  const [selectedId, setSelectedId] = useState<QuotientId>('AQ');
  const [expandedId, setExpandedId] = useState<QuotientId | null>('AQ');
  const [copied, setCopied] = useState(false);
  const [crestFailed, setCrestFailed] = useState(false);

  const personalBest = history.length > 1 ? getPersonalBestByQuotient(history.slice(1)) : null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(buildClipboardSummary(evaluation));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Clipboard blocked in restricted iframe; silently ignore
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#0F1722] text-[#F5F2EB]">
      {/* Clean top bar */}
      <header className="sticky top-0 z-20 border-b border-[#F5F2EB]/10 bg-[#0F1722]/95 px-6 sm:px-10 py-3.5">
        <div className="mx-auto max-w-6xl flex items-center justify-between gap-4">
          <span className="font-display text-lg font-semibold text-[#F5F2EB] whitespace-nowrap shrink-0">
            Laporan Tujuh Q
          </span>
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={onOpenHistory}
              className="min-h-[40px] px-3 sm:px-4 py-2 rounded-lg text-sm font-medium text-[#C6CFD9] hover:text-[#F5F2EB] hover:bg-[#F5F2EB]/8 transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
            >
              <History className="w-4 h-4" />
              <span className="hidden sm:inline">Sejarah ({history.length})</span>
            </button>
            <button
              type="button"
              onClick={onPlayAgain}
              className="min-h-[40px] px-4 py-2 rounded-lg bg-[#D9A441] text-[#0F1722] text-sm font-semibold hover:bg-[#E5B65A] transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Main Semula</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 sm:px-10 py-8 sm:py-12 space-y-12">
        {/* Top Hero Summary */}
        <section className="grid grid-cols-1 lg:grid-cols-[1.15fr_0.85fr] gap-8 lg:gap-12 items-center border-b border-[#F5F2EB]/10 pb-10">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
            <div className="w-24 h-24 sm:w-28 sm:h-28 shrink-0 rounded-full overflow-hidden border border-[#D9A441]/50 bg-[#172231] flex items-center justify-center shadow-lg">
              {!crestFailed ? (
                <img
                  src={CREST_URL}
                  alt="Lambang Tujuh Q"
                  referrerPolicy="no-referrer"
                  onError={() => setCrestFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="font-display text-3xl font-bold text-[#D9A441]">7Q</span>
              )}
            </div>

            <div className="min-w-0">
              <p className="text-xs text-[#D9A441] font-medium tracking-wide">
                Profil Dominan · {evaluation.archetype.primaryPair.join(' + ')}
                {evaluation.speedrunMode ? ' · Mod Speedrun (12s)' : ''}
              </p>
              <h1 className="mt-1 font-display text-3xl sm:text-4xl font-semibold text-[#F5F2EB] leading-tight">
                {evaluation.archetype.title}
              </h1>
              <p className="mt-2 text-sm sm:text-base text-[#C6CFD9] leading-relaxed max-w-[54ch]">
                {evaluation.archetype.tagline} {evaluation.archetype.description}
              </p>
            </div>
          </div>

          {/* Key Quantitative Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-4">
            <div className="rounded-xl bg-[#172231] border border-[#F5F2EB]/10 p-4">
              <div className="text-xs text-[#9AA8B8]">Indeks 7Q Keseluruhan</div>
              <div className="mt-1 flex items-baseline gap-1">
                <span className="font-mono-nums text-3xl font-semibold text-[#D9A441]">
                  {evaluation.overallScore}
                </span>
                <span className="text-xs text-[#9AA8B8]">/100</span>
              </div>
            </div>

            <div className="rounded-xl bg-[#172231] border border-[#F5F2EB]/10 p-4">
              <div className="text-xs text-[#9AA8B8]">Anggaran Skala IQ</div>
              <div className="mt-1 font-mono-nums text-3xl font-semibold text-[#F5F2EB]">
                {evaluation.classicIq}
              </div>
            </div>

            <div className="rounded-xl bg-[#172231] border border-[#F5F2EB]/10 p-4">
              <div className="text-xs text-[#9AA8B8]">Peningkatan AQ</div>
              <div className="mt-1 font-mono-nums text-3xl font-semibold text-[#34B387]">
                {evaluation.aqGainTotal >= 0 ? `+${evaluation.aqGainTotal}` : evaluation.aqGainTotal}
              </div>
            </div>

            <div className="rounded-xl bg-[#172231] border border-[#F5F2EB]/10 p-4">
              <div className="text-xs text-[#9AA8B8]">Ulangan &amp; Rombakan</div>
              <div className="mt-1 font-mono-nums text-2xl font-semibold text-[#F5F2EB]">
                {evaluation.retriesCompleted} <span className="text-sm font-normal text-[#9AA8B8]">/ {evaluation.botEventsSurvived} bot</span>
              </div>
            </div>
          </div>
        </section>

        {/* Radar Chart + 7-Quotient Breakdown */}
        <section className="grid grid-cols-1 lg:grid-cols-[1.05fr_0.95fr] gap-10 lg:gap-12 items-start">
          <div className="rounded-xl bg-[#172231] border border-[#F5F2EB]/10 p-5 sm:p-6">
            <h2 className="font-display text-xl font-semibold text-[#F5F2EB] mb-1">
              Graf Spiderweb 7Q
            </h2>
            <p className="text-xs text-[#9AA8B8] mb-3">
              Semua 7 dimensi (IQ, AQ, SQ, MQ, EQ, PQ, TQ) digabungkan pada satu jaring labah-labah. Klik atau halakan tetikus pada mana-mana bucu.
            </p>
            <HeptagonRadar
              quotients={evaluation.quotients}
              personalBest={personalBest}
              selectedId={selectedId}
              onSelect={(id) => {
                setSelectedId(id);
                setExpandedId(id);
              }}
            />
          </div>

          <div>
            <div className="flex items-baseline justify-between mb-4">
              <h2 className="font-display text-xl font-semibold text-[#F5F2EB]">
                Penilaian Komprehensif
              </h2>
              <span className="text-xs text-[#9AA8B8] font-mono-nums">
                Jumlah masa: {evaluation.totalTimeSec}s
              </span>
            </div>

            <div className="divide-y divide-[#F5F2EB]/10 border-t border-b border-[#F5F2EB]/10">
              {QUOTIENT_ORDER.map((id) => {
                const q = evaluation.quotients[id];
                const meta = QUOTIENT_META[id];
                const isOpen = expandedId === id;
                return (
                  <div key={id} className="py-3.5">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedId(id);
                        setExpandedId(isOpen ? null : id);
                      }}
                      className="w-full text-left flex items-center gap-3.5 cursor-pointer group"
                    >
                      <div className="w-9 h-9 rounded-lg bg-[#172231] flex items-center justify-center shrink-0">
                        <QuotientGlyph id={id} className="w-5 h-5" color={meta.accentColor} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-sm font-semibold text-[#F5F2EB] group-hover:text-[#D9A441] transition-colors">
                            {id} · {meta.name}
                          </span>
                          <span className="text-xs text-[#9AA8B8]">
                            {q.levelLabel} ·{' '}
                            <span className="font-mono-nums text-sm font-semibold text-[#F5F2EB]">{q.score}</span>/100
                          </span>
                        </div>
                        <div className="mt-2 h-1.5 w-full rounded-full bg-[#1D2A3C] overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{ width: `${q.score}%`, backgroundColor: meta.accentColor }}
                          />
                        </div>
                      </div>
                      <span className="text-[#9AA8B8] shrink-0">
                        {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </span>
                    </button>

                    {isOpen && (
                      <div className="mt-3 pl-[50px] pr-2 space-y-2 text-xs text-[#C6CFD9]">
                        <p className="text-[#9AA8B8] leading-relaxed">
                          Tepat percubaan pertama:{' '}
                          <span className="font-mono-nums text-[#F5F2EB]">{q.correctFirstTry}/{q.answeredCount}</span>
                          {' · '}Tepat akhir:{' '}
                          <span className="font-mono-nums text-[#F5F2EB]">{q.correctTotal}/{q.answeredCount}</span>
                          {' · '}Purata masa:{' '}
                          <span className="font-mono-nums text-[#F5F2EB]">{q.avgTimeSec}s</span>
                          {q.bonusPoints !== 0 && (
                            <>
                              {' · '}Bonus:{' '}
                              <span className={`font-mono-nums ${q.bonusPoints > 0 ? 'text-[#34B387]' : 'text-[#E07A5F]'}`}>
                                {q.bonusPoints > 0 ? `+${q.bonusPoints}` : q.bonusPoints}
                              </span>
                            </>
                          )}
                        </p>
                        {q.highlights.length > 0 && (
                          <ul className="space-y-1 text-[#C6CFD9]">
                            {q.highlights.map((h, i) => (
                              <li key={i}>— {h}</li>
                            ))}
                          </ul>
                        )}
                        <p className="text-[#D5DCE4] pt-1 leading-relaxed">
                          {q.score >= 76 ? meta.adviceHigh : meta.adviceLow}
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* AQ Recovery Journey Log + Action Plan */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-10 border-t border-[#F5F2EB]/10 pt-10">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#F5F2EB]">
              Jejak Peningkatan AQ
            </h2>
            <p className="mt-1 text-xs text-[#9AA8B8]">
              Rekod ulangan soalan gagal dan gangguan Bot Rombak yang berjaya diharungi.
            </p>

            {evaluation.aqEvents.length === 0 ? (
              <div className="mt-4 rounded-xl bg-[#172231] border border-[#F5F2EB]/10 p-5 text-sm text-[#C6CFD9]">
                Sesi ini berjalan tanpa soalan ulangan atau penalti. Cuba mod{' '}
                <span className="text-[#E07A5F] font-medium">Bot Rombak Agresif</span> untuk cabaran ketabahan yang lebih sengit.
              </div>
            ) : (
              <div className="mt-4 divide-y divide-[#F5F2EB]/10 rounded-xl bg-[#172231] border border-[#F5F2EB]/10 px-5 py-2 max-h-80 overflow-y-auto">
                {evaluation.aqEvents.map((ev) => (
                  <div key={ev.id} className="py-3 flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#F5F2EB]">{ev.note}</p>
                      <p className="text-xs text-[#9AA8B8] truncate mt-0.5">
                        {ev.quotient} · {ev.questionSnippet}
                      </p>
                    </div>
                    <span
                      className={`font-mono-nums text-sm font-semibold shrink-0 ${
                        ev.delta > 0 ? 'text-[#34B387]' : ev.delta < 0 ? 'text-[#E07A5F]' : 'text-[#9AA8B8]'
                      }`}
                    >
                      {ev.delta > 0 ? `+${ev.delta}` : ev.delta} AQ
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-6">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#F5F2EB]">
                Kekuatan &amp; Ruang Pertumbuhan
              </h2>
              <div className="mt-4 space-y-4">
                <div className="rounded-xl bg-[#172231] border border-[#F5F2EB]/10 p-5">
                  <p className="text-xs text-[#34B387] font-medium">Kekuatan Utama</p>
                  {evaluation.strengths.map((id) => (
                    <div key={id} className="mt-2">
                      <p className="text-sm font-semibold text-[#F5F2EB]">
                        {id} — {QUOTIENT_META[id].name}{' '}
                        <span className="font-mono-nums text-[#D9A441]">({evaluation.quotients[id].score}/100)</span>
                      </p>
                      <p className="text-xs text-[#C6CFD9] mt-0.5 leading-relaxed">{QUOTIENT_META[id].adviceHigh}</p>
                    </div>
                  ))}
                </div>

                <div className="rounded-xl bg-[#172231] border border-[#F5F2EB]/10 p-5">
                  <p className="text-xs text-[#D9A441] font-medium">Fokus Penambahbaikan</p>
                  {evaluation.growthAreas.map((id) => (
                    <div key={id} className="mt-2">
                      <p className="text-sm font-semibold text-[#F5F2EB]">
                        {id} — {QUOTIENT_META[id].name}{' '}
                        <span className="font-mono-nums text-[#9AA8B8]">({evaluation.quotients[id].score}/100)</span>
                      </p>
                      <p className="text-xs text-[#C6CFD9] mt-0.5 leading-relaxed">{QUOTIENT_META[id].adviceLow}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {evaluation.avgReflexMs !== null && (
              <p className="text-xs text-[#9AA8B8]">
                Purata ujian refleks fizikal (PQ):{' '}
                <span className="font-mono-nums text-[#F5F2EB]">{evaluation.avgReflexMs} ms</span>
              </p>
            )}
          </div>
        </section>

        {/* Bottom Actions */}
        <section className="flex flex-wrap items-center justify-between gap-4 border-t border-[#F5F2EB]/10 pt-8 pb-6">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onPlayAgain}
              className="min-h-[48px] px-7 py-2.5 rounded-lg bg-[#D9A441] text-[#0F1722] font-semibold text-sm hover:bg-[#E5B65A] transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Main Semula</span>
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className="min-h-[48px] px-5 py-2.5 rounded-lg border border-[#F5F2EB]/15 bg-[#172231] text-[#F5F2EB] font-medium text-sm hover:bg-[#1D2A3C] transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              {copied ? <Check className="w-4 h-4 text-[#34B387]" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? 'Disalin!' : 'Salin Ringkasan'}</span>
            </button>
          </div>
          <button
            type="button"
            onClick={onHome}
            className="min-h-[44px] px-4 py-2 text-sm font-medium text-[#9AA8B8] hover:text-[#F5F2EB] transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <Home className="w-4 h-4" />
            <span>Kembali ke Tajuk</span>
          </button>
        </section>
      </main>
    </div>
  );
}
