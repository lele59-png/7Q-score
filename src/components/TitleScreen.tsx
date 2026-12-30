import { useState } from 'react';
import { History, Play, Volume2, VolumeX, Zap } from 'lucide-react';
import { BotIntensity, SessionConfig, SessionLengthMode } from '../types/game';
import { BrandHeptagonLockup } from './QuotientGlyph';

interface TitleScreenProps {
  config: SessionConfig;
  onChangeConfig: (next: SessionConfig) => void;
  onStart: () => void;
  onOpenHistory: () => void;
  historyCount: number;
  muted: boolean;
  onToggleMute: () => void;
}

const BACKDROP_URL = '/src/assets/images/arena_backdrop_1798593251276.jpg';

const LENGTH_OPTIONS: Array<{ value: SessionLengthMode; label: string; meta: string }> = [
  { value: 'short', label: 'Pantas', meta: '14 soalan' },
  { value: 'standard', label: 'Standard', meta: '28 soalan' },
  { value: 'comprehensive', label: 'Komprehensif', meta: '42 soalan' },
];

const BOT_OPTIONS: Array<{ value: BotIntensity; label: string }> = [
  { value: 'normal', label: 'Biasa' },
  { value: 'aggressive', label: 'Agresif' },
];

export function TitleScreen({
  config,
  onChangeConfig,
  onStart,
  onOpenHistory,
  historyCount,
  muted,
  onToggleMute,
}: TitleScreenProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#0F1722] flex flex-col">
      {/* Full-viewport atmospheric key-art backdrop */}
      {!imgFailed && (
        <img
          src={BACKDROP_URL}
          alt="Arena meja ujian Tujuh Q"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="absolute inset-0 w-full h-full object-cover object-center scale-[1.01]"
        />
      )}

      {/* Measured contrast scrim giving calm negative space on the left */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(96deg, rgba(11,17,26,0.95) 0%, rgba(11,17,26,0.86) 44%, rgba(11,17,26,0.48) 78%, rgba(11,17,26,0.68) 100%)',
        }}
        aria-hidden="true"
      />
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(11,17,26,0.52) 0%, transparent 25%, transparent 72%, rgba(11,17,26,0.92) 100%)',
        }}
        aria-hidden="true"
      />

      {/* Minimal top utility actions (no website navbar) */}
      <div className="relative z-10 flex items-center justify-end gap-3 px-6 sm:px-10 pt-6">
        {historyCount > 0 && (
          <button
            type="button"
            onClick={onOpenHistory}
            className="min-h-[40px] px-4 py-2 rounded-lg text-sm font-medium text-[#E5E0D6] hover:text-[#F5F2EB] hover:bg-[#F5F2EB]/10 transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
          >
            <History className="w-4 h-4" />
            <span>Sejarah ({historyCount})</span>
          </button>
        )}
        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? 'Aktifkan bunyi' : 'Senyapkan bunyi'}
          className="min-h-[40px] min-w-[40px] p-2 rounded-lg text-[#E5E0D6] hover:text-[#F5F2EB] hover:bg-[#F5F2EB]/10 transition-colors flex items-center justify-center cursor-pointer shrink-0"
        >
          {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>
      </div>

      {/* Main Title Stage */}
      <main className="relative z-10 flex-1 flex items-center px-6 sm:px-12 lg:px-20 py-8">
        <div className="w-full max-w-xl">
          <BrandHeptagonLockup />

          <p className="mt-6 text-base sm:text-lg text-[#D5DCE4] leading-relaxed max-w-[54ch]">
            Permainan penilaian interaktif merentasi 7 dimensi kecerdasan daripada lebih 140 soalan
            rawak, cabaran langsung, dan gangguan Bot Rombak. Profil lengkap hanya didedahkan di
            akhir sesi.
          </p>

          {/* Compact setup controls */}
          <div className="mt-8 space-y-5 border-t border-[#F5F2EB]/12 pt-6">
            <div>
              <div className="text-xs text-[#9AA8B8] mb-2">Tempoh Sesi</div>
              <div className="inline-flex flex-wrap gap-1.5 p-1 rounded-lg bg-[#0F1722]/75 border border-[#F5F2EB]/12">
                {LENGTH_OPTIONS.map((opt) => {
                  const active = config.mode === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => onChangeConfig({ ...config, mode: opt.value })}
                      className={`min-h-[40px] px-4 py-1.5 rounded-md text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-[#D9A441] text-[#0F1722]'
                          : 'text-[#C6CFD9] hover:text-[#F5F2EB] hover:bg-[#F5F2EB]/8'
                      }`}
                    >
                      {opt.label} <span className={`font-mono-nums text-xs ${active ? 'text-[#0F1722]/80' : 'text-[#8FA0B2]'}`}>· {opt.meta}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-end gap-6">
              <div>
                <div className="text-xs text-[#9AA8B8] mb-2">Kekerapan Bot Rombak</div>
                <div className="inline-flex gap-1 p-1 rounded-lg bg-[#0F1722]/75 border border-[#F5F2EB]/12">
                  {BOT_OPTIONS.map((opt) => {
                    const active = config.botIntensity === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => onChangeConfig({ ...config, botIntensity: opt.value })}
                        className={`min-h-[40px] px-4 py-1.5 rounded-md text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                          active
                            ? 'bg-[#E05D44] text-[#F5F2EB]'
                            : 'text-[#C6CFD9] hover:text-[#F5F2EB] hover:bg-[#F5F2EB]/8'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="text-xs text-[#9AA8B8] mb-2">Mod &amp; Had Masa Soalan</div>
                <div className="inline-flex flex-wrap gap-1 p-1 rounded-lg bg-[#0F1722]/75 border border-[#F5F2EB]/12">
                  <button
                    type="button"
                    onClick={() => onChangeConfig({ ...config, timerEnabled: false, speedrunMode: false })}
                    className={`min-h-[40px] px-3.5 py-1.5 rounded-md text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      !config.timerEnabled && !config.speedrunMode
                        ? 'bg-[#243449] text-[#F5F2EB]'
                        : 'text-[#C6CFD9] hover:text-[#F5F2EB] hover:bg-[#F5F2EB]/8'
                    }`}
                  >
                    Santai
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeConfig({ ...config, timerEnabled: true, speedrunMode: false })}
                    className={`min-h-[40px] px-3.5 py-1.5 rounded-md text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      config.timerEnabled && !config.speedrunMode
                        ? 'bg-[#243449] text-[#F5F2EB]'
                        : 'text-[#C6CFD9] hover:text-[#F5F2EB] hover:bg-[#F5F2EB]/8'
                    }`}
                  >
                    Standard <span className="font-mono-nums text-xs text-[#9AA8B8]">· 35s</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeConfig({ ...config, timerEnabled: true, speedrunMode: true })}
                    className={`min-h-[40px] px-3.5 py-1.5 rounded-md text-sm font-medium transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                      config.speedrunMode
                        ? 'bg-[#E05D44] text-[#F5F2EB]'
                        : 'text-[#C6CFD9] hover:text-[#F5F2EB] hover:bg-[#F5F2EB]/8'
                    }`}
                  >
                    <Zap className="w-3.5 h-3.5" />
                    <span>Speedrun</span>
                    <span className={`font-mono-nums text-xs ${config.speedrunMode ? 'text-[#F5F2EB]/85' : 'text-[#9AA8B8]'}`}>
                      · 12s
                    </span>
                  </button>
                </div>
                {config.speedrunMode && (
                  <p className="mt-2 text-xs text-[#F08770]">
                    Mod Speedrun aktif: hanya 12 saat bagi setiap soalan dengan bonus kelajuan IQ tambahan.
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Primary Start CTA */}
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={onStart}
              className="min-h-[52px] px-8 py-3 rounded-lg bg-[#D9A441] text-[#0F1722] font-semibold text-base hover:bg-[#E5B65A] active:scale-[0.98] transition-all flex items-center gap-2.5 shadow-lg cursor-pointer whitespace-nowrap shrink-0"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Mula Ujian</span>
            </button>
          </div>
        </div>
      </main>

      {/* Single flat control-hint line */}
      <footer className="relative z-10 px-6 sm:px-12 lg:px-20 pb-6 text-xs text-[#9AA8B8] tracking-wide">
        Enter / Space Mula · Kekunci 1–4 Pilih Jawapan · R Ulang Soalan · M Bunyi · Esc Jeda
      </footer>
    </div>
  );
}
