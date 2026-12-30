import { useState } from 'react';
import { Trash2, X } from 'lucide-react';
import { SavedSession } from '../types/game';
import { QUOTIENT_ORDER } from '../data/quotients';

interface HistoryDrawerProps {
  visible: boolean;
  sessions: SavedSession[];
  onClose: () => void;
  onClearAll: () => void;
}

function formatDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('ms-MY', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function HistoryDrawer({ visible, sessions, onClose, onClearAll }: HistoryDrawerProps) {
  const [confirmClear, setConfirmClear] = useState(false);

  if (!visible) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#090E16]/82 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Sejarah Penilaian"
    >
      <div className="animate-card-enter w-full max-w-2xl max-h-[85vh] flex flex-col rounded-xl border border-[#F5F2EB]/15 bg-[#172231] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#F5F2EB]/10">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#F5F2EB]">Sejarah Sesi</h2>
            <p className="text-xs text-[#9AA8B8] mt-0.5">{sessions.length} rekod disimpan dalam pelayar ini</p>
          </div>
          <button
            type="button"
            onClick={() => {
              setConfirmClear(false);
              onClose();
            }}
            aria-label="Tutup sejarah"
            className="min-h-[40px] min-w-[40px] rounded-lg text-[#9AA8B8] hover:text-[#F5F2EB] hover:bg-[#F5F2EB]/10 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          {sessions.length === 0 ? (
            <div className="py-12 text-center text-sm text-[#9AA8B8]">
              Belum ada sesi penilaian yang selesai. Lengkapkan satu ujian untuk mula merekod perkembangan anda.
            </div>
          ) : (
            <div className="divide-y divide-[#F5F2EB]/10">
              {sessions.map((s) => (
                <div key={s.id} className="py-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-[#F5F2EB]">{s.archetypeTitle}</p>
                      <p className="text-xs text-[#9AA8B8] mt-0.5">
                        {formatDate(s.completedAt)} · {s.totalQuestions} soalan
                        {s.speedrunMode ? ' · Speedrun' : ''} · AQ{' '}
                        <span className="font-mono-nums text-[#34B387]">
                          {s.aqGainTotal >= 0 ? `+${s.aqGainTotal}` : s.aqGainTotal}
                        </span>
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="font-mono-nums text-lg font-semibold text-[#D9A441]">
                        {s.overallScore}
                      </span>
                      <span className="text-xs text-[#9AA8B8]">/100 · IQ ~{s.classicIq}</span>
                    </div>
                  </div>
                  <div className="mt-3 grid grid-cols-7 gap-2 text-center">
                    {QUOTIENT_ORDER.map((id) => (
                      <div key={id} className="rounded-md bg-[#0F1722]/70 py-1.5 px-1">
                        <div className="text-[10px] text-[#9AA8B8]">{id}</div>
                        <div className="font-mono-nums text-xs font-semibold text-[#F5F2EB]">
                          {s.quotientScores[id] ?? '-'}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {sessions.length > 0 && (
          <div className="px-6 py-3.5 border-t border-[#F5F2EB]/10 flex items-center justify-between gap-4 bg-[#121C29]">
            {!confirmClear ? (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="min-h-[40px] px-3 py-1.5 text-xs font-medium text-[#E07A5F] hover:text-[#F09279] flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Padam Semua Rekod</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <span className="text-xs text-[#E5E0D6]">Pasti padam?</span>
                <button
                  type="button"
                  onClick={() => {
                    onClearAll();
                    setConfirmClear(false);
                  }}
                  className="min-h-[36px] px-3 py-1 rounded-md bg-[#E05D44] text-[#F5F2EB] text-xs font-semibold cursor-pointer"
                >
                  Ya, Padam
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="min-h-[36px] px-3 py-1 text-xs text-[#9AA8B8] hover:text-[#F5F2EB] cursor-pointer"
                >
                  Batal
                </button>
              </div>
            )}
            <button
              type="button"
              onClick={() => {
                setConfirmClear(false);
                onClose();
              }}
              className="min-h-[40px] px-5 py-2 rounded-lg bg-[#243449] text-sm font-medium text-[#F5F2EB] hover:bg-[#2F425B] cursor-pointer"
            >
              Tutup
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
