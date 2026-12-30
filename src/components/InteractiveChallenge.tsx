import { useEffect, useRef, useState } from 'react';
import { LogicGateSpec, PatternGridSpec } from '../types/game';
import { soundEngine } from '../utils/audio';

interface ReflexChallengeProps {
  onComplete: (avgMs: number) => void;
  disabled: boolean;
}

const TOTAL_TARGETS = 3;

export function ReflexChallenge({ onComplete, disabled }: ReflexChallengeProps) {
  const [phase, setPhase] = useState<'ready' | 'active' | 'done'>('ready');
  const [hits, setHits] = useState<number[]>([]);
  const [targetPos, setTargetPos] = useState<{ x: number; y: number }>({ x: 50, y: 50 });
  const spawnedAtRef = useRef<number>(0);

  const spawnTarget = () => {
    const x = 16 + Math.random() * 68;
    const y = 20 + Math.random() * 60;
    setTargetPos({ x, y });
    spawnedAtRef.current = performance.now();
  };

  const handleStart = () => {
    if (disabled) return;
    soundEngine.playClick();
    setHits([]);
    setPhase('active');
    spawnTarget();
  };

  const handleHit = () => {
    if (phase !== 'active' || disabled) return;
    const dt = Math.round(performance.now() - spawnedAtRef.current);
    soundEngine.playReflexHit();
    const nextHits = [...hits, Math.max(120, Math.min(2500, dt))];
    setHits(nextHits);
    if (nextHits.length >= TOTAL_TARGETS) {
      setPhase('done');
      const avg = Math.round(nextHits.reduce((a, b) => a + b, 0) / nextHits.length);
      onComplete(avg);
    } else {
      spawnTarget();
    }
  };

  const avgMs = hits.length > 0 ? Math.round(hits.reduce((a, b) => a + b, 0) / hits.length) : 0;

  return (
    <div className="mt-4">
      <div className="flex items-center justify-between text-xs text-[#9AA8B8] mb-2">
        <span>Sasaran disentuh: <span className="font-mono-nums text-[#F5F2EB]">{hits.length}/{TOTAL_TARGETS}</span></span>
        {hits.length > 0 && (
          <span>Purata tindak balas: <span className="font-mono-nums text-[#34B387]">{avgMs} ms</span></span>
        )}
      </div>

      <div className="relative h-56 sm:h-64 w-full rounded-xl border border-[#F5F2EB]/12 bg-[#0F1722]/90 overflow-hidden select-none">
        {/* Subtle crosshair guide lines */}
        <div className="pointer-events-none absolute inset-0 opacity-20">
          <div className="absolute left-1/2 top-0 h-full w-px bg-[#F5F2EB]/30" />
          <div className="absolute top-1/2 left-0 w-full h-px bg-[#F5F2EB]/30" />
        </div>

        {phase === 'ready' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
            <p className="text-sm text-[#C6CFD9] mb-4">
              Tekan butang di bawah apabila anda bersedia. Klik 3 cakera tembaga yang muncul secepat mungkin.
            </p>
            <button
              type="button"
              onClick={handleStart}
              disabled={disabled}
              className="min-h-[44px] px-6 py-2.5 rounded-lg bg-[#34B387] text-[#0F1722] font-semibold text-sm hover:bg-[#43C799] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Mula Ujian Refleks
            </button>
          </div>
        )}

        {phase === 'active' && (
          <button
            type="button"
            onClick={handleHit}
            style={{
              left: `${targetPos.x}%`,
              top: `${targetPos.y}%`,
              transform: 'translate(-50%, -50%)',
            }}
            aria-label={`Sasaran ${hits.length + 1}`}
            className="absolute w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-[#D9A441] text-[#0F1722] font-mono-nums font-bold text-lg shadow-lg border-4 border-[#F5F2EB] flex items-center justify-center hover:scale-105 active:scale-95 transition-transform cursor-pointer"
          >
            {hits.length + 1}
          </button>
        )}

        {phase === 'done' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
            <p className="font-display text-2xl text-[#34B387] font-semibold">Selesai</p>
            <p className="mt-1 text-sm text-[#C6CFD9] font-mono-nums">
              Masa tindak balas purata: {avgMs} ms ({hits.map((h) => `${h}ms`).join(' · ')})
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

interface LogicGateChallengeProps {
  spec: LogicGateSpec;
  onComplete: (correct: boolean) => void;
  disabled: boolean;
}

function evalGate(type: LogicGateSpec['gateType'], a: 0 | 1, b: 0 | 1): 0 | 1 {
  switch (type) {
    case 'AND':
      return a === 1 && b === 1 ? 1 : 0;
    case 'OR':
      return a === 1 || b === 1 ? 1 : 0;
    case 'XOR':
      return a !== b ? 1 : 0;
    case 'NAND':
      return a === 1 && b === 1 ? 0 : 1;
  }
}

export function LogicGateChallenge({ spec, onComplete, disabled }: LogicGateChallengeProps) {
  // Start in a state that is NOT already the target output
  const initial = useRef<{ a: 0 | 1; b: 0 | 1 } | null>(null);
  if (!initial.current) {
    const candidates: Array<{ a: 0 | 1; b: 0 | 1 }> = [
      { a: 0, b: 0 },
      { a: 0, b: 1 },
      { a: 1, b: 0 },
      { a: 1, b: 1 },
    ];
    const wrong = candidates.filter((c) => evalGate(spec.gateType, c.a, c.b) !== spec.targetOutput);
    initial.current = wrong[Math.floor(Math.random() * wrong.length)] ?? { a: 0, b: 0 };
  }

  const [swA, setSwA] = useState<0 | 1>(initial.current.a);
  const [swB, setSwB] = useState<0 | 1>(initial.current.b);

  // Reset if spec changes
  useEffect(() => {
    const candidates: Array<{ a: 0 | 1; b: 0 | 1 }> = [
      { a: 0, b: 0 },
      { a: 0, b: 1 },
      { a: 1, b: 0 },
      { a: 1, b: 1 },
    ];
    const wrong = candidates.filter((c) => evalGate(spec.gateType, c.a, c.b) !== spec.targetOutput);
    const pick = wrong[0] ?? { a: 0, b: 0 };
    setSwA(pick.a);
    setSwB(pick.b);
  }, [spec.gateType, spec.targetOutput]);

  const currentOut = evalGate(spec.gateType, swA, swB);

  const toggleA = () => {
    if (disabled) return;
    soundEngine.playClick();
    setSwA((v) => (v === 1 ? 0 : 1));
  };

  const toggleB = () => {
    if (disabled) return;
    soundEngine.playClick();
    setSwB((v) => (v === 1 ? 0 : 1));
  };

  const handleSubmit = () => {
    if (disabled) return;
    onComplete(currentOut === spec.targetOutput);
  };

  return (
    <div className="mt-4 rounded-xl border border-[#F5F2EB]/12 bg-[#0F1722]/90 p-5">
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4">
        {/* Input Switches */}
        <div className="flex flex-col gap-3">
          <button
            type="button"
            onClick={toggleA}
            disabled={disabled}
            className={`min-h-[48px] px-4 py-2 rounded-lg border text-sm font-medium flex items-center justify-between transition-colors cursor-pointer ${
              swA === 1
                ? 'bg-[#D9A441]/20 border-[#D9A441] text-[#F5F2EB]'
                : 'bg-[#172231] border-[#F5F2EB]/15 text-[#9AA8B8]'
            }`}
          >
            <span>Suis A</span>
            <span className="font-mono-nums font-semibold">{swA === 1 ? '1 (ON)' : '0 (OFF)'}</span>
          </button>
          <button
            type="button"
            onClick={toggleB}
            disabled={disabled}
            className={`min-h-[48px] px-4 py-2 rounded-lg border text-sm font-medium flex items-center justify-between transition-colors cursor-pointer ${
              swB === 1
                ? 'bg-[#D9A441]/20 border-[#D9A441] text-[#F5F2EB]'
                : 'bg-[#172231] border-[#F5F2EB]/15 text-[#9AA8B8]'
            }`}
          >
            <span>Suis B</span>
            <span className="font-mono-nums font-semibold">{swB === 1 ? '1 (ON)' : '0 (OFF)'}</span>
          </button>
        </div>

        {/* SVG Gate diagram */}
        <div className="flex flex-col items-center">
          <svg viewBox="0 0 110 80" className="w-24 sm:w-28 h-20" aria-hidden="true">
            <line x1="0" y1="24" x2="30" y2="24" stroke={swA === 1 ? '#D9A441' : '#536478'} strokeWidth="3" />
            <line x1="0" y1="56" x2="30" y2="56" stroke={swB === 1 ? '#D9A441' : '#536478'} strokeWidth="3" />
            <rect x="28" y="12" width="54" height="56" rx="10" fill="#1D2A3C" stroke="#56B4B8" strokeWidth="2.2" />
            <text x="55" y="45" textAnchor="middle" fill="#F5F2EB" className="text-[13px] font-mono-nums font-bold">
              {spec.gateType}
            </text>
            <line x1="82" y1="40" x2="110" y2="40" stroke={currentOut === 1 ? '#34B387' : '#536478'} strokeWidth="3" />
          </svg>
        </div>

        {/* Output Readout */}
        <div className="flex flex-col items-center justify-center rounded-lg border border-[#F5F2EB]/12 bg-[#172231] p-3 text-center">
          <span className="text-xs text-[#9AA8B8]">Output Semasa</span>
          <span className={`font-mono-nums text-3xl font-semibold mt-0.5 ${currentOut === 1 ? 'text-[#34B387]' : 'text-[#C6CFD9]'}`}>
            {currentOut}
          </span>
          <span className="text-[11px] text-[#9AA8B8] mt-1">
            Sasaran: <span className="font-mono-nums text-[#D9A441]">{spec.targetOutput}</span>
          </span>
        </div>
      </div>

      {!disabled && (
        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={handleSubmit}
            className="min-h-[44px] px-6 py-2.5 rounded-lg bg-[#D9A441] text-[#0F1722] font-semibold text-sm hover:bg-[#E5B65A] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Sahkan Litar
          </button>
        </div>
      )}
    </div>
  );
}

interface PatternGridVisualProps {
  spec: PatternGridSpec;
}

function renderCellShapes(
  shape: 'circle' | 'square' | 'triangle' | 'diamond',
  count: number,
  rotation: number,
  filled: boolean
) {
  const fill = filled ? '#D9A441' : 'none';
  const stroke = '#D9A441';
  const positions: Array<[number, number]> =
    count === 1
      ? [[30, 30]]
      : count === 2
      ? [[20, 30], [40, 30]]
      : [[18, 22], [42, 22], [30, 42]];

  return positions.map(([cx, cy], idx) => {
    const transform = rotation ? `rotate(${rotation} ${cx} ${cy})` : undefined;
    if (shape === 'circle') {
      return <circle key={idx} cx={cx} cy={cy} r="7.5" fill={fill} stroke={stroke} strokeWidth="2" />;
    }
    if (shape === 'square') {
      return <rect key={idx} x={cx - 7} y={cy - 7} width="14" height="14" rx="2" fill={fill} stroke={stroke} strokeWidth="2" transform={transform} />;
    }
    if (shape === 'diamond') {
      return (
        <polygon
          key={idx}
          points={`${cx},${cy - 8.5} ${cx + 8.5},${cy} ${cx},${cy + 8.5} ${cx - 8.5},${cy}`}
          fill={fill}
          stroke={stroke}
          strokeWidth="2"
          transform={transform}
        />
      );
    }
    return (
      <polygon
        key={idx}
        points={`${cx},${cy - 8} ${cx + 8},${cy + 7} ${cx - 8},${cy + 7}`}
        fill={fill}
        stroke={stroke}
        strokeWidth="2"
        transform={transform}
      />
    );
  });
}

export function PatternGridVisual({ spec }: PatternGridVisualProps) {
  return (
    <div className="mt-4 flex justify-center">
      <div className="grid grid-cols-3 gap-2.5 p-3 rounded-xl border border-[#F5F2EB]/12 bg-[#0F1722]/90">
        {spec.cells.map((cell, idx) => (
          <div
            key={idx}
            className={`w-20 h-20 sm:w-24 sm:h-24 rounded-lg border flex items-center justify-center ${
              cell === null
                ? 'border-dashed border-[#D9A441]/60 bg-[#D9A441]/10'
                : 'border-[#F5F2EB]/12 bg-[#172231]'
            }`}
          >
            {cell === null ? (
              <span className="font-display text-3xl text-[#D9A441] font-semibold">?</span>
            ) : (
              <svg viewBox="0 0 60 60" className="w-16 h-16" aria-hidden="true">
                {renderCellShapes(cell.shape, cell.count, cell.rotation, cell.filled)}
              </svg>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
