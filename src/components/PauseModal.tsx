import { Play, RotateCcw, Home, Volume2, VolumeX } from 'lucide-react';

interface PauseModalProps {
  visible: boolean;
  muted: boolean;
  onResume: () => void;
  onRestart: () => void;
  onHome: () => void;
  onToggleMute: () => void;
}

export function PauseModal({ visible, muted, onResume, onRestart, onHome, onToggleMute }: PauseModalProps) {
  if (!visible) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#090E16]/80 px-4"
      role="dialog"
      aria-modal="true"
      aria-label="Permainan Dijeda"
    >
      <div className="animate-card-enter w-full max-w-sm rounded-xl border border-[#F5F2EB]/15 bg-[#172231] p-6 sm:p-7 shadow-2xl">
        <h2 className="font-display text-2xl font-semibold text-[#F5F2EB]">Dijeda</h2>
        <p className="mt-1.5 text-sm text-[#9AA8B8]">
          Tarik nafas seketika. Kemajuan ujian semasa anda masih tersimpan.
        </p>

        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="min-h-[46px] w-full px-5 py-2.5 rounded-lg bg-[#D9A441] text-[#0F1722] font-semibold text-sm hover:bg-[#E5B65A] transition-colors flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Teruskan</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            className="min-h-[44px] w-full px-5 py-2.5 rounded-lg border border-[#F5F2EB]/15 bg-[#1D2A3C] text-[#F5F2EB] font-medium text-sm hover:bg-[#243449] transition-colors flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            <span>{muted ? 'Aktifkan Bunyi' : 'Senyapkan Bunyi'}</span>
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="min-h-[44px] w-full px-5 py-2.5 rounded-lg border border-[#F5F2EB]/15 bg-transparent text-[#D5DCE4] font-medium text-sm hover:bg-[#F5F2EB]/8 transition-colors flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Mula Semula</span>
          </button>

          <button
            type="button"
            onClick={onHome}
            className="min-h-[44px] w-full px-5 py-2.5 rounded-lg text-[#9AA8B8] hover:text-[#F5F2EB] font-medium text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <Home className="w-4 h-4" />
            <span>Kembali ke Skrin Utama</span>
          </button>
        </div>
      </div>
    </div>
  );
}
