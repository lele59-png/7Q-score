import { useMemo, useState } from 'react';
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { QuotientEvaluation, QuotientId } from '../types/game';
import { QUOTIENT_META, QUOTIENT_ORDER } from '../data/quotients';

interface HeptagonRadarProps {
  quotients: Record<QuotientId, QuotientEvaluation>;
  personalBest?: Record<QuotientId, number> | null;
  selectedId: QuotientId;
  onSelect: (id: QuotientId) => void;
}

interface RadarDatum {
  id: QuotientId;
  axisLabel: string;
  fullName: string;
  score: number;
  best: number | null;
  target: number;
  levelLabel: string;
  correctFirstTry: number;
  correctTotal: number;
  answeredCount: number;
  avgTimeSec: number;
  bonusPoints: number;
}

const TARGET_BENCHMARK = 75;

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: RadarDatum }>;
  showBest: boolean;
  showTarget: boolean;
}

function RadarTooltip({ active, payload, showBest, showTarget }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const d = payload[0].payload;
  const meta = QUOTIENT_META[d.id];
  const deltaBest = d.best !== null ? d.score - d.best : null;

  return (
    <div className="rounded-lg border border-[#F5F2EB]/20 bg-[#0F1722]/95 px-3.5 py-3 shadow-2xl text-left min-w-[215px]">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-sm font-semibold" style={{ color: meta.accentColor }}>
          {d.id} · {d.fullName}
        </span>
        <span className="text-xs text-[#C6CFD9]">{d.levelLabel}</span>
      </div>

      <div className="mt-2 space-y-1 text-xs">
        <div className="flex items-center justify-between gap-3">
          <span className="text-[#9AA8B8]">Skor sesi ini</span>
          <span className="font-mono-nums font-semibold text-[#D9A441]">{d.score}/100</span>
        </div>

        {showBest && d.best !== null && (
          <div className="flex items-center justify-between gap-3">
            <span className="text-[#9AA8B8]">Rekod terbaik</span>
            <span className="font-mono-nums text-[#34B387]">
              {d.best}/100
              {deltaBest !== null && deltaBest !== 0 && (
                <span className={deltaBest > 0 ? ' text-[#34B387]' : ' text-[#E07A5F]'}>
                  {' '}
                  ({deltaBest > 0 ? `+${deltaBest}` : deltaBest})
                </span>
              )}
            </span>
          </div>
        )}

        {showTarget && (
          <div className="flex items-center justify-between gap-3">
            <span className="text-[#9AA8B8]">Sasaran seimbang</span>
            <span className="font-mono-nums text-[#6EA8D9]">{d.target}/100</span>
          </div>
        )}

        <div className="mt-1.5 border-t border-[#F5F2EB]/10 pt-1.5 flex items-center justify-between gap-3 text-[#C6CFD9]">
          <span>Ketepatan akhir</span>
          <span className="font-mono-nums">
            {d.correctTotal}/{d.answeredCount}
          </span>
        </div>

        <div className="flex items-center justify-between gap-3 text-[#C6CFD9]">
          <span>Masa purata</span>
          <span className="font-mono-nums">{d.avgTimeSec}s</span>
        </div>

        {d.bonusPoints !== 0 && (
          <div className="flex items-center justify-between gap-3 text-[#C6CFD9]">
            <span>Bonus / pelarasan</span>
            <span className={`font-mono-nums font-medium ${d.bonusPoints > 0 ? 'text-[#34B387]' : 'text-[#E07A5F]'}`}>
              {d.bonusPoints > 0 ? `+${d.bonusPoints}` : d.bonusPoints}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

interface CustomDotProps {
  cx?: number;
  cy?: number;
  payload?: RadarDatum;
  selectedId: QuotientId;
  onSelect: (id: QuotientId) => void;
}

function ColoredVertexDot({ cx, cy, payload, selectedId, onSelect }: CustomDotProps) {
  if (cx === undefined || cy === undefined || !payload) return null;
  const meta = QUOTIENT_META[payload.id];
  const isActive = payload.id === selectedId;
  return (
    <g
      className="cursor-pointer"
      onClick={(e) => {
        e.stopPropagation();
        onSelect(payload.id);
      }}
    >
      {isActive && (
        <circle cx={cx} cy={cy} r={10} fill={meta.accentColor} fillOpacity={0.22} />
      )}
      <circle
        cx={cx}
        cy={cy}
        r={isActive ? 6.2 : 4.8}
        fill={meta.accentColor}
        stroke="#0F1722"
        strokeWidth={2}
      />
    </g>
  );
}

interface CustomAngleTickProps {
  x?: number;
  y?: number;
  textAnchor?: 'start' | 'middle' | 'end' | 'inherit';
  payload?: { value?: string };
  selectedId: QuotientId;
  quotients: Record<QuotientId, QuotientEvaluation>;
  onSelect: (id: QuotientId) => void;
}

function SpiderwebAxisTick({
  x = 0,
  y = 0,
  textAnchor = 'middle',
  payload,
  selectedId,
  quotients,
  onSelect,
}: CustomAngleTickProps) {
  const raw = payload?.value ?? '';
  const id = raw.split(' ')[0] as QuotientId;
  if (!QUOTIENT_ORDER.includes(id)) return null;
  const meta = QUOTIENT_META[id];
  const q = quotients[id];
  const isActive = id === selectedId;

  return (
    <g className="cursor-pointer" onClick={() => onSelect(id)}>
      <text
        x={x}
        y={y - 5}
        textAnchor={textAnchor}
        fill={isActive ? '#F5F2EB' : meta.accentColor}
        className="text-[13px] font-bold tracking-wide"
      >
        {id}
      </text>
      <text
        x={x}
        y={y + 11}
        textAnchor={textAnchor}
        fill={isActive ? '#D9A441' : '#C6CFD9'}
        className="text-[11px] font-mono-nums font-medium"
      >
        {q.score}
      </text>
    </g>
  );
}

export function HeptagonRadar({ quotients, personalBest, selectedId, onSelect }: HeptagonRadarProps) {
  // Default to ONE clean, unmistakable spiderweb uniting all 7 Qs; optional overlays toggled on demand
  const [showBest, setShowBest] = useState(false);
  const [showTarget, setShowTarget] = useState(false);

  const data = useMemo<RadarDatum[]>(
    () =>
      QUOTIENT_ORDER.map((id) => {
        const q = quotients[id];
        return {
          id,
          axisLabel: `${id} (${q.score})`,
          fullName: QUOTIENT_META[id].name,
          score: q.score,
          best: personalBest ? personalBest[id] ?? null : null,
          target: TARGET_BENCHMARK,
          levelLabel: q.levelLabel,
          correctFirstTry: q.correctFirstTry,
          correctTotal: q.correctTotal,
          answeredCount: q.answeredCount,
          avgTimeSec: q.avgTimeSec,
          bonusPoints: q.bonusPoints,
        };
      }),
    [quotients, personalBest]
  );

  const activeData = quotients[selectedId];
  const activeMeta = QUOTIENT_META[selectedId];

  const handleChartClick = (state: { activeLabel?: string | number } | null | undefined) => {
    const raw = state?.activeLabel;
    if (!raw) return;
    const prefix = String(raw).split(' ')[0] as QuotientId;
    if (QUOTIENT_ORDER.includes(prefix)) {
      onSelect(prefix);
    }
  };

  return (
    <div className="flex flex-col items-center w-full">
      {/* Single Prominent 7Q Spiderweb Chart */}
      <div
        className="w-full h-[380px] sm:h-[430px]"
        role="img"
        aria-label="Graf spiderweb tunggal memaparkan skor IQ, AQ, SQ, MQ, EQ, PQ, dan TQ"
      >
        <ResponsiveContainer width="100%" height="100%">
          <RadarChart
            cx="50%"
            cy="50%"
            outerRadius="70%"
            data={data}
            onClick={handleChartClick}
          >
            {/* Classic concentric spiderweb polygon grid with radial spokes */}
            <PolarGrid
              gridType="polygon"
              radialLines={true}
              stroke="rgba(245, 242, 235, 0.2)"
              strokeWidth={1}
            />
            <PolarAngleAxis
              dataKey="axisLabel"
              tick={(tickProps) => (
                <SpiderwebAxisTick
                  x={Number(tickProps.x)}
                  y={Number(tickProps.y)}
                  textAnchor={tickProps.textAnchor}
                  payload={tickProps.payload}
                  selectedId={selectedId}
                  quotients={quotients}
                  onSelect={onSelect}
                />
              )}
            />
            <PolarRadiusAxis
              angle={90}
              domain={[0, 100]}
              tickCount={6}
              tick={{ fill: '#8FA0B2', fontSize: 10 }}
              axisLine={false}
            />

            {showTarget && (
              <Radar
                name="Sasaran Seimbang"
                dataKey="target"
                stroke="#6EA8D9"
                strokeWidth={1.5}
                strokeDasharray="3 4"
                fill="#6EA8D9"
                fillOpacity={0.06}
                isAnimationActive={true}
                animationDuration={400}
              />
            )}

            {personalBest && showBest && (
              <Radar
                name="Rekod Terbaik"
                dataKey="best"
                stroke="#34B387"
                strokeWidth={2}
                strokeDasharray="5 4"
                fill="#34B387"
                fillOpacity={0.1}
                isAnimationActive={true}
                animationDuration={450}
              />
            )}

            {/* Main single unified 7Q spiderweb shape */}
            <Radar
              name="Profil 7Q"
              dataKey="score"
              stroke="#D9A441"
              strokeWidth={2.75}
              fill="#D9A441"
              fillOpacity={0.3}
              dot={(dotProps) => (
                <ColoredVertexDot
                  key={dotProps.payload?.id}
                  cx={dotProps.cx}
                  cy={dotProps.cy}
                  payload={dotProps.payload}
                  selectedId={selectedId}
                  onSelect={onSelect}
                />
              )}
              activeDot={{ r: 7, fill: '#F0C76B', stroke: '#0F1722', strokeWidth: 2 }}
              isAnimationActive={true}
              animationDuration={550}
            />

            <Tooltip
              content={<RadarTooltip showBest={Boolean(personalBest && showBest)} showTarget={showTarget} />}
            />
          </RadarChart>
        </ResponsiveContainer>
      </div>

      {/* Optional comparison overlay toggles (off by default to keep one clean spiderweb) */}
      <div className="mt-1 flex flex-wrap items-center justify-center gap-2 text-xs">
        <button
          type="button"
          onClick={() => setShowTarget((v) => !v)}
          className={`min-h-[34px] px-3 py-1 rounded-md border transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap ${
            showTarget
              ? 'border-[#6EA8D9]/55 bg-[#6EA8D9]/15 text-[#F5F2EB]'
              : 'border-[#F5F2EB]/12 bg-transparent text-[#9AA8B8] hover:text-[#F5F2EB]'
          }`}
        >
          <span className="inline-block w-2.5 h-0 border-t-2 border-dotted border-[#6EA8D9]" aria-hidden="true" />
          <span>{showTarget ? 'Sembunyi Sasaran 75' : 'Banding Sasaran 75'}</span>
        </button>

        {personalBest && (
          <button
            type="button"
            onClick={() => setShowBest((v) => !v)}
            className={`min-h-[34px] px-3 py-1 rounded-md border transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap ${
              showBest
                ? 'border-[#34B387]/55 bg-[#34B387]/15 text-[#F5F2EB]'
                : 'border-[#F5F2EB]/12 bg-transparent text-[#9AA8B8] hover:text-[#F5F2EB]'
            }`}
          >
            <span className="inline-block w-2.5 h-0 border-t-2 border-dashed border-[#34B387]" aria-hidden="true" />
            <span>{showBest ? 'Sembunyi Rekod Terbaik' : 'Banding Rekod Terbaik'}</span>
          </button>
        )}
      </div>

      {/* All 7 Q quick-select row synced with spiderweb vertices */}
      <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5">
        {QUOTIENT_ORDER.map((id) => {
          const isActive = selectedId === id;
          const meta = QUOTIENT_META[id];
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelect(id)}
              className={`min-h-[34px] px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                isActive
                  ? 'bg-[#243449] text-[#F5F2EB] border border-[#D9A441]/60'
                  : 'text-[#C6CFD9] border border-transparent hover:text-[#F5F2EB] hover:bg-[#F5F2EB]/6'
              }`}
            >
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: meta.accentColor }}
                aria-hidden="true"
              />
              <span>{id}</span>
              <span className="font-mono-nums text-[#D9A441]">{quotients[id].score}</span>
            </button>
          );
        })}
      </div>

      {/* Active Selection Summary */}
      <div className="mt-4 w-full border-t border-[#F5F2EB]/10 pt-3.5 text-center">
        <p className="text-sm font-medium text-[#F5F2EB]">
          {selectedId} — {activeMeta.name}{' '}
          <span className="font-mono-nums text-[#D9A441]">({activeData.score}/100)</span>
          <span className="text-xs text-[#9AA8B8]"> · {activeData.levelLabel}</span>
        </p>
        <p className="mt-1 text-xs text-[#9AA8B8] leading-relaxed max-w-[46ch] mx-auto">
          {activeMeta.shortDesc}
        </p>
      </div>
    </div>
  );
}
