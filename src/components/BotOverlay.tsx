import { useState } from 'react';
import { BotDisruptionType } from '../types/game';

interface BotOverlayProps {
  disruptionType: BotDisruptionType;
  visible: boolean;
}

const BOT_IMAGE_URL = '/src/assets/images/bot_rombak_emblem_1798593252419.jpg';

const DISRUPTION_COPY: Record<BotDisruptionType, { title: string; desc: string }> = {
  SHUFFLE_OPTIONS: {
    title: 'Bot Rombak: Susunan Pilihan Dirombak',
    desc: 'Bot telah mengocok semula kedudukan semua pilihan jawapan. Bertenang dan baca setiap pilihan dengan teliti.',
  },
  HIJACK_QUESTION: {
    title: 'Bot Rombak: Soalan Dirampas!',
    desc: 'Soalan asal dipindahkan ke pusingan lanjutan dan diganti dengan soalan baharu.',
  },
  FOG_CHOICES: {
    title: 'Bot Rombak: Gangguan Kabur Taktikal',
    desc: 'Dua pilihan dikaburkan seketika. Teruskan dengan tenang.',
  },
};

export function BotOverlay({ disruptionType, visible }: BotOverlayProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (!visible) return null;
  const copy = DISRUPTION_COPY[disruptionType];

  return (
    <div
      className="pointer-events-none fixed inset-x-0 top-16 sm:top-20 z-40 flex justify-center px-4"
      role="status"
      aria-live="assertive"
    >
      <div className="animate-bot-in w-full max-w-lg rounded-xl border border-[#E05D44]/60 bg-[#1B1F2A]/95 shadow-2xl p-4 flex items-center gap-4">
        <div className="w-16 h-16 shrink-0 rounded-lg overflow-hidden border border-[#D9A441]/50 bg-[#0F1722] flex items-center justify-center">
          {!imgFailed ? (
            <img
              src={BOT_IMAGE_URL}
              alt="Bot Rombak"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <svg viewBox="0 0 40 40" className="w-10 h-10 text-[#E05D44]" fill="none" aria-hidden="true">
              <rect x="8" y="10" width="24" height="20" rx="4" stroke="currentColor" strokeWidth="2.2" />
              <circle cx="16" cy="20" r="2.5" fill="#D9A441" />
              <circle cx="24" cy="20" r="2.5" fill="#D9A441" />
              <path d="M20 4V10" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
            </svg>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-[#F5F2EB] leading-snug">{copy.title}</p>
          <p className="mt-0.5 text-xs text-[#C6CFD9] leading-relaxed">{copy.desc}</p>
        </div>
      </div>
    </div>
  );
}
