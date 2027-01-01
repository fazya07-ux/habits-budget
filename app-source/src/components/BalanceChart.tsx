import React, { useMemo, useRef, useState } from 'react';
import { BarChart3, TrendingUp } from 'lucide-react';
import { MONTHS } from '../data/seed';
import { money, niceStep, pc, shortMoney } from '../lib/helpers';
import type { BudgetStats } from '../lib/helpers';

interface BalanceChartProps {
  year: number;
  stats: BudgetStats;
  compact?: boolean;
  showSummary?: boolean;
}

export const BalanceChart: React.FC<BalanceChartProps> = ({
  stats,
  year,
  compact = false,
  showSummary = true,
}) => {
  const [mode, setMode] = useState<'line' | 'bars'>('line');
  const [sel, setSel] = useState<number>(() => (stats.last ? stats.last - 1 : 0));
  const svgRef = useRef<SVGSVGElement | null>(null);

  const data = useMemo(() => {
    const ci: number[] = [];
    const co: number[] = [];
    let a = 0;
    let b = 0;
    for (let i = 0; i < 12; i++) {
      a += stats.inM[MONTHS[i]] || 0;
      b += stats.outM[MONTHS[i]] || 0;
      ci.push(a);
      co.push(b);
    }
    return {
      ci,
      co,
      net: ci.map((v, k) => v - co[k]),
      mi: MONTHS.map((m) => stats.inM[m] || 0),
      mo: MONTHS.map((m) => stats.outM[m] || 0),
      last: stats.last,
    };
  }, [stats]);

  const activeIdx = Math.max(0, Math.min(11, sel >= 0 ? sel : data.last ? data.last - 1 : 0));
  const activeMode = compact ? 'line' : mode;
  const W = compact ? 520 : 860;
  const H = compact ? 185 : 270;
  const l = compact ? 12 : 52;
  const r = 12;
  const t = 14;
  const b = 26;
  const pw = W - l - r;
  const ph = H - t - b;
  const gw = pw / 12;

  let lo = 0;
  let hi = 0;
  if (activeMode === 'line') {
    for (let i = 0; i < (data.last || 1); i++) {
      hi = Math.max(hi, data.ci[i], data.co[i]);
      lo = Math.min(lo, data.net[i]);
    }
  } else {
    for (let i = 0; i < 12; i++) {
      hi = Math.max(hi, data.mi[i], data.mo[i]);
    }
  }
  const step = niceStep(hi - lo, compact ? 3 : 4);
  lo = Math.floor(lo / step + 1e-9) * step;
  hi = Math.ceil(hi / step + 1e-9) * step;
  if (hi <= lo) hi = lo + step;

  const y = (v: number) => t + ph * (1 - (v - lo) / (hi - lo));
  const cx = (q: number) => l + gw * q + gw / 2;
  const ticks = Math.round((hi - lo) / step);

  const clampedIdx = Math.min(activeIdx, Math.max(data.last - 1, 0));
  const headAmt =
    activeMode === 'line'
      ? data.last
        ? data.net[clampedIdx]
        : 0
      : (data.mi[activeIdx] || 0) - (data.mo[activeIdx] || 0);
  const headInc =
    activeMode === 'line' ? (data.last ? data.ci[clampedIdx] : 0) : data.mi[activeIdx] || 0;
  const headPct = headInc ? headAmt / headInc : 0;
  const headSub =
    activeMode === 'line'
      ? !data.last
        ? 'No transactions yet'
        : activeIdx < data.last
          ? `Through ${MONTHS[activeIdx]} · ${money(data.ci[clampedIdx])} in · ${money(data.co[clampedIdx])} out`
          : `${MONTHS[activeIdx]} · nothing recorded yet`
      : `${MONTHS[activeIdx]} · ${money(data.mi[activeIdx])} in · ${money(data.mo[activeIdx])} out`;

  const handlePointer = (clientX: number) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    if (rect.width <= 0) return;
    const relX = ((clientX - rect.left) / rect.width) * W;
    const idx = Math.floor((relX - l) / gw);
    setSel(Math.max(0, Math.min(11, idx)));
  };

  const linePts = (arr: number[]) =>
    arr
      .slice(0, data.last)
      .map((v, q) => `${cx(q).toFixed(1)},${y(v).toFixed(1)}`)
      .join(' ');

  const bw = Math.max(5, Math.min(18, gw * 0.32));

  return (
    <div className="min-w-0">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
        {showSummary ? (
          <div className="min-w-0">
            <div className="text-xs font-medium text-[var(--muted)]">
              {activeMode === 'line' ? 'Net balance' : 'Net for the month'} · {year}
            </div>
            <div className="num mt-0.5 flex flex-wrap items-baseline gap-2.5">
              <span className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
                {money(headAmt)}
              </span>
              {headInc > 0 && (
                <span
                  className={`text-xs font-semibold ${
                    headPct >= 0 ? 'text-[var(--pos)]' : 'text-[var(--neg)]'
                  }`}
                >
                  {pc(headPct)} saved
                </span>
              )}
            </div>
            <div className="mt-0.5 truncate text-xs text-[var(--muted)]">{headSub}</div>
          </div>
        ) : (
          <div />
        )}

        {!compact && (
          <div
            className="flex items-center gap-1 rounded-xl bg-[var(--line-soft)] p-1"
            role="group"
            aria-label="Chart mode"
          >
            <button
              type="button"
              onClick={() => setMode('line')}
              aria-pressed={mode === 'line'}
              aria-label="Running balance"
              className={`flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg px-2.5 transition-colors ${
                mode === 'line'
                  ? 'bg-[var(--panel)] text-[var(--text)] shadow-sm'
                  : 'text-[var(--muted)] hover:text-[var(--text)]'
              }`}
            >
              <TrendingUp className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setMode('bars')}
              aria-pressed={mode === 'bars'}
              aria-label="Monthly bars"
              className={`flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg px-2.5 transition-colors ${
                mode === 'bars'
                  ? 'bg-[var(--panel)] text-[var(--text)] shadow-sm'
                  : 'text-[var(--muted)] hover:text-[var(--text)]'
              }`}
            >
              <BarChart3 className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        className="block h-auto w-full touch-pan-y select-none"
        role="img"
        aria-label="Income, expenses, and net balance chart by month. Tap or drag to inspect each month."
        onPointerDown={(e) => {
          handlePointer(e.clientX);
        }}
        onPointerMove={(e) => {
          if (e.buttons === 1 || e.pointerType === 'mouse') {
            handlePointer(e.clientX);
          }
        }}
      >
        {Array.from({ length: ticks + 1 }).map((_, k) => {
          const v = lo + k * step;
          const yy = y(v);
          return (
            <g key={k}>
              <line
                x1={l}
                x2={W - r}
                y1={yy}
                y2={yy}
                stroke={Math.abs(v) < 1e-9 ? 'var(--line)' : 'var(--line-soft)'}
                strokeWidth={Math.abs(v) < 1e-9 ? 1.2 : 1}
              />
              {!compact && (
                <text
                  x={l - 8}
                  y={yy + 3.5}
                  textAnchor="end"
                  fill="var(--muted)"
                  fontSize="11"
                  className="num"
                >
                  {shortMoney(v)}
                </text>
              )}
            </g>
          );
        })}

        {activeMode === 'bars' && (
          <rect
            x={l + activeIdx * gw}
            y={t}
            width={gw}
            height={ph}
            rx={8}
            fill="var(--budget-soft)"
            opacity={0.7}
          />
        )}

        {activeMode === 'line' ? (
          <>
            {data.last > 0 && (
              <>
                {data.last < 12 && (
                  <polyline
                    points={`${cx(data.last - 1)},${y(data.net[data.last - 1])} ${cx(11)},${y(
                      data.net[data.last - 1]
                    )}`}
                    fill="none"
                    stroke="var(--budget)"
                    strokeWidth="2"
                    strokeDasharray="4 4"
                    opacity={0.35}
                  />
                )}
                <polyline
                  points={linePts(data.co)}
                  fill="none"
                  stroke="var(--neg)"
                  strokeWidth="2"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  opacity={0.8}
                />
                <polyline
                  points={linePts(data.ci)}
                  fill="none"
                  stroke="var(--pos)"
                  strokeWidth="2"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  opacity={0.85}
                />
                <polyline
                  points={linePts(data.net)}
                  fill="none"
                  stroke="var(--budget)"
                  strokeWidth="3"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
              </>
            )}
            <line
              x1={cx(activeIdx)}
              x2={cx(activeIdx)}
              y1={t}
              y2={t + ph}
              stroke="var(--line)"
              strokeDasharray="3 3"
              strokeWidth="1.2"
            />
            {data.last > 0 && (
              <>
                <circle
                  cx={cx(activeIdx)}
                  cy={y(data.co[clampedIdx])}
                  r="4"
                  fill="var(--neg)"
                  stroke="var(--panel)"
                  strokeWidth="1.5"
                />
                <circle
                  cx={cx(activeIdx)}
                  cy={y(data.ci[clampedIdx])}
                  r="4"
                  fill="var(--pos)"
                  stroke="var(--panel)"
                  strokeWidth="1.5"
                />
                <circle
                  cx={cx(activeIdx)}
                  cy={y(data.net[clampedIdx])}
                  r="5.5"
                  fill="var(--budget)"
                  stroke="var(--panel)"
                  strokeWidth="2"
                />
              </>
            )}
          </>
        ) : (
          MONTHS.map((m, k) => {
            const inc = data.mi[k];
            const out = data.mo[k];
            const hInc = ph * ((inc - lo) / (hi - lo));
            const hOut = ph * ((out - lo) / (hi - lo));
            return (
              <g key={m}>
                {inc > 0 && (
                  <rect
                    x={cx(k) - bw - 1.5}
                    y={t + ph - hInc}
                    width={bw}
                    height={Math.max(2, hInc)}
                    rx="3"
                    fill="var(--pos)"
                  />
                )}
                {out > 0 && (
                  <rect
                    x={cx(k) + 1.5}
                    y={t + ph - hOut}
                    width={bw}
                    height={Math.max(2, hOut)}
                    rx="3"
                    fill="var(--neg)"
                  />
                )}
              </g>
            );
          })
        )}

        {MONTHS.map((m, k) => (
          <text
            key={m}
            x={cx(k)}
            y={H - 7}
            textAnchor="middle"
            fill={k === activeIdx ? 'var(--text)' : 'var(--muted)'}
            fontWeight={k === activeIdx ? '600' : '400'}
            fontSize={compact ? '10' : '11'}
          >
            {compact ? m.charAt(0) : m.slice(0, 3)}
          </text>
        ))}
      </svg>

      <div className="mt-2.5 flex flex-wrap items-center gap-4 text-xs text-[var(--muted)]">
        {activeMode === 'line' && (
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2 w-2 rounded-sm bg-[var(--budget)]" />
            Net balance
          </span>
        )}
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2 w-2 rounded-sm bg-[var(--pos)]" />
          Income
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2 w-2 rounded-sm bg-[var(--neg)]" />
          Expenses
        </span>
      </div>
    </div>
  );
};
