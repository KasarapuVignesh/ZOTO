"use client";

import { useState } from "react";
import { formatLakh } from "@/lib/format";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const W = 640;
const H = 220;
const PAD = { l: 54, r: 80, t: 12, b: 28 };
const IW = W - PAD.l - PAD.r;
const IH = H - PAD.t - PAD.b;

// Validated pair (scripts/validate_palette.js): brand blue + mint. Mint is under 3:1 on white,
// so both charts carry visible labels/legend and a table view.
const SERIES_A = "var(--color-brand-600)";
const SERIES_B = "var(--color-accent)";
const REFERENCE = "#a8949f";

function niceMax(v: number): number {
  if (v <= 0) return 100000;
  const exp = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / exp;
  const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10;
  return step * exp;
}

function Grid({ max }: { max: number }) {
  const ticks = [0, 0.25, 0.5, 0.75, 1];
  return (
    <g>
      {ticks.map((t) => {
        const y = PAD.t + IH - t * IH;
        return (
          <g key={t}>
            <line x1={PAD.l} x2={PAD.l + IW} y1={y} y2={y} stroke="#f1eae6" strokeWidth={1} />
            <text x={PAD.l - 8} y={y + 4} textAnchor="end" className="fill-muted text-[12px]">{formatLakh(max * t)}</text>
          </g>
        );
      })}
      {MONTHS.map((m, i) => (
        <text key={m} x={PAD.l + (i + 0.5) * (IW / 12)} y={H - 8} textAnchor="middle" className="fill-muted text-[12px]">{m}</text>
      ))}
    </g>
  );
}

function Tooltip({ index, rows }: { index: number; rows: { label: string; value: number; color: string }[] }) {
  const leftPct = ((PAD.l + (index + 0.5) * (IW / 12)) / W) * 100;
  const flip = index > 7;
  return (
    <div
      className="pointer-events-none absolute top-2 z-10 rounded-lg border border-line bg-white px-3 py-2 text-xs shadow-lg"
      style={{ left: `${leftPct}%`, transform: flip ? "translateX(calc(-100% - 12px))" : "translateX(12px)" }}
    >
      <p className="mb-1 font-semibold text-ink">{MONTHS[index]}</p>
      {rows.map((r) => (
        <p key={r.label} className="flex items-center gap-2 whitespace-nowrap text-ink-soft">
          <span className="h-2 w-2 rounded-full" style={{ background: r.color }} />
          {r.label}: <span className="font-medium text-ink">{formatLakh(r.value)}</span>
        </p>
      ))}
    </div>
  );
}

function Legend({ items }: { items: { label: string; color: string; dashed?: boolean }[] }) {
  return (
    <div className="mb-2 flex flex-wrap gap-4 text-xs text-ink-soft">
      {items.map((i) => (
        <span key={i.label} className="flex items-center gap-1.5">
          <svg width="16" height="8" aria-hidden>
            <line x1="0" x2="16" y1="4" y2="4" stroke={i.color} strokeWidth={i.dashed ? 2 : 3} strokeDasharray={i.dashed ? "4 3" : undefined} />
          </svg>
          {i.label}
        </span>
      ))}
    </div>
  );
}

type Month = { month: number; invoiced: number; collected: number; cumulative_invoiced: number; cumulative_target: number };

/** Cumulative invoiced revenue against the ramped yearly plan. Shows actuals only up to the current month. */
export function CumulativeChart({ months, lastMonth }: { months: Month[]; lastMonth: number }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = niceMax(Math.max(...months.map((m) => Math.max(m.cumulative_target, m.cumulative_invoiced))));
  const x = (i: number) => PAD.l + (i + 0.5) * (IW / 12);
  const y = (v: number) => PAD.t + IH - (v / max) * IH;
  const actual = months.slice(0, Math.max(lastMonth, 0));
  const path = (pts: number[]) => pts.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const lastActual = actual[actual.length - 1];

  return (
    <div>
      <Legend items={[{ label: "Invoiced (cumulative)", color: SERIES_A }, { label: "Plan", color: REFERENCE, dashed: true }]} />
      <div className="relative" onMouseLeave={() => setHover(null)}>
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Cumulative invoiced revenue versus plan by month">
          <Grid max={max} />
          <path d={path(months.map((m) => m.cumulative_target))} fill="none" stroke={REFERENCE} strokeWidth={2} strokeDasharray="5 4" />
          <text x={x(11) + 8} y={y(months[11].cumulative_target) + 4} className="fill-muted text-[12px]">Plan {formatLakh(months[11].cumulative_target)}</text>
          {actual.length > 0 && (
            <>
              <path d={path(actual.map((m) => m.cumulative_invoiced))} fill="none" stroke={SERIES_A} strokeWidth={2} strokeLinejoin="round" />
              <circle cx={x(actual.length - 1)} cy={y(lastActual.cumulative_invoiced)} r={4} fill={SERIES_A} stroke="white" strokeWidth={2} />
              <text x={x(actual.length - 1) + 8} y={y(lastActual.cumulative_invoiced) - 8} className="fill-ink text-[11px] font-semibold">
                {formatLakh(lastActual.cumulative_invoiced)}
              </text>
            </>
          )}
          {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={PAD.t} y2={PAD.t + IH} stroke="#d8c9d1" strokeWidth={1} />}
          {months.map((m, i) => (
            <rect key={m.month} x={PAD.l + i * (IW / 12)} y={PAD.t} width={IW / 12} height={IH} fill="transparent" onMouseEnter={() => setHover(i)} />
          ))}
        </svg>
        {hover !== null && (
          <Tooltip
            index={hover}
            rows={[
              ...(hover < actual.length ? [{ label: "Invoiced", value: months[hover].cumulative_invoiced, color: SERIES_A }] : []),
              { label: "Plan", value: months[hover].cumulative_target, color: REFERENCE },
            ]}
          />
        )}
      </div>
    </div>
  );
}

/** Monthly invoiced vs collected, grouped bars with a 2px gap. */
export function MonthlyBars({ months }: { months: Month[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = niceMax(Math.max(...months.map((m) => Math.max(m.invoiced, m.collected))));
  const slot = IW / 12;
  const bw = Math.min(14, (slot - 10) / 2);
  const y = (v: number) => PAD.t + IH - (v / max) * IH;

  const bar = (cx: number, v: number, color: string) => {
    if (v <= 0) return null;
    const top = y(v);
    const h = PAD.t + IH - top;
    const r = Math.min(4, h);
    // Rounded at the data end, square at the baseline.
    const d = `M${cx},${PAD.t + IH} V${top + r} Q${cx},${top} ${cx + r},${top} H${cx + bw - r} Q${cx + bw},${top} ${cx + bw},${top + r} V${PAD.t + IH} Z`;
    return <path d={d} fill={color} />;
  };

  return (
    <div>
      <Legend items={[{ label: "Invoiced", color: SERIES_A }, { label: "Collected", color: SERIES_B }]} />
      <div className="relative" onMouseLeave={() => setHover(null)}>
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Monthly invoiced and collected revenue">
          <Grid max={max} />
          {months.map((m, i) => {
            const cx = PAD.l + i * slot + slot / 2;
            return (
              <g key={m.month} opacity={hover === null || hover === i ? 1 : 0.45}>
                {bar(cx - bw - 1, m.invoiced, SERIES_A)}
                {bar(cx + 1, m.collected, SERIES_B)}
                <rect x={PAD.l + i * slot} y={PAD.t} width={slot} height={IH} fill="transparent" onMouseEnter={() => setHover(i)} />
              </g>
            );
          })}
        </svg>
        {hover !== null && (
          <Tooltip
            index={hover}
            rows={[
              { label: "Invoiced", value: months[hover].invoiced, color: SERIES_A },
              { label: "Collected", value: months[hover].collected, color: SERIES_B },
            ]}
          />
        )}
      </div>
    </div>
  );
}

/** A single-measure meter with an optional "expected by now" tick. */
export function Meter({ value, max, expected }: { value: number; max: number; expected?: number }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  return (
    <div className="relative h-2.5 rounded-full bg-canvas ring-1 ring-line" role="meter" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
      <div className="h-full rounded-full bg-brand-600" style={{ width: `${pct}%` }} />
      {expected !== undefined && (
        <div className="absolute -top-1 h-4.5 w-0.5 bg-ink" style={{ left: `${Math.min(100, expected)}%` }} title={`Plan by today: ${expected.toFixed(1)}%`} />
      )}
    </div>
  );
}
