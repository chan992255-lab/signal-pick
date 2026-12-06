import { useEffect, useMemo, useRef, useState } from 'react';
import type { Candle } from '../lib/engine';
import type { ForecastPoint } from '../lib/timing';
import { formatAxisLabel, formatDateLabel, formatPrice, formatVolume } from '../lib/format';

type Props = {
  candles: Candle[];
  interval: string;
  currency: string;
  type: 'candle' | 'line';
  height?: number;
  forecast?: ForecastPoint[];
};

const UP = '#F04452';
const DOWN = '#3182F6';
const MA_COLORS = ['#F5C451', '#4CD7B0', '#B490F5'];

function movingAverage(candles: Candle[], n: number): (number | null)[] {
  const out: (number | null)[] = [];
  let sum = 0;
  for (let i = 0; i < candles.length; i++) {
    sum += candles[i].c;
    if (i >= n) sum -= candles[i - n].c;
    out.push(i >= n - 1 ? sum / n : null);
  }
  return out;
}

export default function PriceChart({ candles, interval, currency, type, height = 260, forecast }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(360);
  const [hover, setHover] = useState<number | null>(null);

  useEffect(() => {
    if (!wrapRef.current) return;
    const el = wrapRef.current;
    const ro = new ResizeObserver((entries) => {
      for (const e of entries) setW(Math.max(260, e.contentRect.width));
    });
    ro.observe(el);
    setW(Math.max(260, el.clientWidth));
    return () => ro.disconnect();
  }, []);

  const view = useMemo(() => {
    const data = candles.slice(-260);
    const fc = (forecast || []).filter((p) => isFinite(p.price));
    const ma5 = movingAverage(data, 5);
    const ma20 = movingAverage(data, 20);
    const ma60 = movingAverage(data, 60);

    const padL = 2;
    const padR = 56;
    const padTop = 12;
    const axisH = 18;
    const volH = 42;
    const priceH = Math.max(80, height - padTop - axisH - volH - 6);

    const priceVals: number[] = [];
    for (const c of data) {
      priceVals.push(c.h, c.l);
    }
    for (const arr of [ma5, ma20, ma60]) for (const v of arr) if (v) priceVals.push(v);
    for (const p of fc) priceVals.push(p.hi, p.lo);
    let max = Math.max(...priceVals);
    let min = Math.min(...priceVals);
    if (!isFinite(max) || !isFinite(min)) {
      max = 1;
      min = 0;
    }
    const pad = (max - min) * 0.08 || max * 0.02 || 1;
    max += pad;
    min -= pad;

    const plotW = Math.max(10, w - padL - padR);
    const total = data.length + fc.length;
    const step = plotW / Math.max(1, total);
    const x = (i: number) => padL + step * (i + 0.5);
    const y = (v: number) => padTop + ((max - v) / (max - min)) * priceH;

    // 예상 곡선(점선)과 추정 밴드
    const lastClose = data.length ? data[data.length - 1].c : 0;
    const fx = (day: number) => x(data.length + day - 1);
    let forecastLine = '';
    let forecastBand = '';
    if (fc.length && data.length) {
      forecastLine = `M${x(data.length - 1).toFixed(2)} ${y(lastClose).toFixed(2)}`;
      for (const p of fc) forecastLine += `L${fx(p.day).toFixed(2)} ${y(p.price).toFixed(2)}`;
      forecastBand = `M${x(data.length - 1).toFixed(2)} ${y(lastClose).toFixed(2)}`;
      for (const p of fc) forecastBand += `L${fx(p.day).toFixed(2)} ${y(p.hi).toFixed(2)}`;
      for (let i = fc.length - 1; i >= 0; i -= 1) {
        forecastBand += `L${fx(fc[i].day).toFixed(2)} ${y(fc[i].lo).toFixed(2)}`;
      }
      forecastBand += 'Z';
    }
    const forecastUp = fc.length ? (fc[fc.length - 1].price ?? lastClose) >= lastClose : true;

    const maxVol = Math.max(1, ...data.map((c) => c.v));
    const volTop = padTop + priceH + 8;
    const vy = (v: number) => volTop + volH - (v / maxVol) * volH;

    const linePath = (arr: (number | null)[]) => {
      let d = '';
      let started = false;
      arr.forEach((v, i) => {
        if (v === null) return;
        d += `${started ? 'L' : 'M'}${x(i).toFixed(2)} ${y(v).toFixed(2)}`;
        started = true;
      });
      return d;
    };

    const ticks = 4;
    const gridVals = Array.from({ length: ticks }, (_, i) => min + ((max - min) * (i + 0.5)) / ticks).reverse();

    const xTickIdx = data.length > 1 ? [0, Math.floor(data.length / 3), Math.floor((data.length * 2) / 3), data.length - 1] : [0];

    const barW = Math.max(1.4, Math.min(9, step * 0.62));

    return { data, fc, ma5, ma20, ma60, padL, padR, padTop, priceH, volTop, volH, axisH, plotW, step, x, y, vy, min, max, maxVol, linePath, gridVals, xTickIdx, barW, forecastLine, forecastBand, forecastUp, fx, lastClose };
  }, [candles, height, w, forecast]);

  if (!candles.length) {
    return (
      <div ref={wrapRef} className="flex items-center justify-center" style={{ height }}>
        <div className="h-full w-full animate-pulse rounded-xl bg-white/[0.03]" />
      </div>
    );
  }

  const { data, fc, ma5, ma20, ma60, x, y, vy, volTop, volH, padTop, priceH, gridVals, xTickIdx, barW, linePath, maxVol, forecastLine, forecastBand, forecastUp, fx, lastClose } = view;
  const last = data[data.length - 1];
  const rising = last.c >= data[0].c;
  const h = hover !== null ? data[hover] : null;
  const hoverX = hover !== null ? x(hover) : 0;

  const onMove = (clientX: number) => {
    const el = wrapRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const rel = clientX - rect.left;
    const idx = Math.round((rel - view.padL) / view.step - 0.5);
    setHover(Math.max(0, Math.min(data.length - 1, idx)));
  };

  const tooltipLeft = Math.min(Math.max(hoverX - 74, 4), Math.max(4, w - 158));

  return (
    <div
      ref={wrapRef}
      className="relative select-none"
      style={{ height }}
      onMouseMove={(e) => onMove(e.clientX)}
      onMouseLeave={() => setHover(null)}
      onTouchStart={(e) => onMove(e.touches[0].clientX)}
      onTouchMove={(e) => onMove(e.touches[0].clientX)}
      onTouchEnd={() => setHover(null)}
    >
      <svg width={w} height={height} className="block">
        <defs>
          <linearGradient id="areaFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={rising ? UP : DOWN} stopOpacity="0.22" />
            <stop offset="100%" stopColor={rising ? UP : DOWN} stopOpacity="0" />
          </linearGradient>
        </defs>

        {gridVals.map((v, i) => (
          <g key={i}>
            <line x1={0} x2={w - view.padR + 2} y1={y(v)} y2={y(v)} className="grid-line" />
            <text x={w - 2} y={y(v) + 3.5} textAnchor="end" fontSize="10" fill="#68717E" className="num">
              {formatPrice(v, currency)}
            </text>
          </g>
        ))}

        {type === 'line' ? (
          <>
            <path
              d={`${linePath(data.map((c) => c.c))}L${x(data.length - 1)} ${padTop + priceH}L${x(0)} ${padTop + priceH}Z`}
              fill="url(#areaFill)"
            />
            <path
              d={linePath(data.map((c) => c.c))}
              fill="none"
              stroke={rising ? UP : DOWN}
              strokeWidth="1.9"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          </>
        ) : (
          data.map((c, i) => {
            const up = c.c >= c.o;
            const color = up ? UP : DOWN;
            const bw = Math.max(1.2, barW);
            const yO = y(c.o);
            const yC = y(c.c);
            const top = Math.min(yO, yC);
            const bodyH = Math.max(1.1, Math.abs(yC - yO));
            return (
              <g key={c.t}>
                <line x1={x(i)} x2={x(i)} y1={y(c.h)} y2={y(c.l)} stroke={color} strokeWidth={bw > 4 ? 1.1 : 0.9} opacity="0.9" />
                <rect x={x(i) - bw / 2} y={top} width={bw} height={bodyH} fill={color} opacity={up ? 0.95 : 0.95} rx={0.6} />
              </g>
            );
          })
        )}

        {[
          { arr: ma5, color: MA_COLORS[0] },
          { arr: ma20, color: MA_COLORS[1] },
          { arr: ma60, color: MA_COLORS[2] },
        ].map((m, i) => (
          <path key={i} d={linePath(m.arr)} fill="none" stroke={m.color} strokeWidth="1.25" opacity="0.9" strokeLinejoin="round" />
        ))}

        {fc.length > 0 && (
          <g>
            <path d={forecastBand} fill={forecastUp ? 'rgba(95,216,184,0.10)' : 'rgba(125,176,255,0.10)'} stroke="none" />
            <path
              d={forecastLine}
              fill="none"
              stroke={forecastUp ? '#5FD8B8' : '#7DB0FF'}
              strokeWidth="1.5"
              strokeDasharray="4 3.5"
              strokeLinecap="round"
              opacity="0.95"
            />
            <circle
              cx={fx(fc[fc.length - 1].day)}
              cy={y(fc[fc.length - 1].price)}
              r="2.6"
              fill={forecastUp ? '#5FD8B8' : '#7DB0FF'}
            />
            <text x={fx(1)} y={Math.min(y(fc[0].hi) - 6, padTop + 10)} fontSize="9" fill={forecastUp ? '#5FD8B8' : '#7DB0FF'} opacity="0.8">
              예상
            </text>
          </g>
        )}

        {data.map((c, i) => {
          const color = c.c >= c.o ? UP : DOWN;
          const bh = Math.max(0.6, (c.v / maxVol) * volH);
          return <rect key={`v${c.t}`} x={x(i) - barW / 2} y={volTop + volH - bh} width={Math.max(1, barW)} height={bh} fill={color} opacity="0.28" rx={0.5} />;
        })}

        {xTickIdx.map((i, ti) => {
          const isFirst = ti === 0;
          const isLast = ti === xTickIdx.length - 1;
          const spanDays = (data[data.length - 1].t - data[0].t) / 86400;
          return (
            <text
              key={`x${i}`}
              x={isFirst ? 0 : x(i)}
              y={height - 3}
              textAnchor={isFirst ? 'start' : 'middle'}
              fontSize="10"
              fill="#68717E"
              className="num"
            >
              {formatAxisLabel(data[i].t, interval, spanDays)}
            </text>
          );
        })}

        {hover !== null && h && (
          <>
            <line x1={hoverX} x2={hoverX} y1={padTop} y2={volTop + volH} stroke="rgba(255,255,255,0.28)" strokeDasharray="3 3" />
            <circle cx={hoverX} cy={y(h.c)} r="3.4" fill="#fff" stroke={h.c >= h.o ? UP : DOWN} strokeWidth="2" />
          </>
        )}
      </svg>

      {hover !== null && h && (
        <div
          className="pointer-events-none absolute top-1 z-10 w-[152px] rounded-xl border border-white/10 bg-[#0E1116]/95 px-3 py-2 shadow-lg backdrop-blur"
          style={{ left: tooltipLeft }}
        >
          <div className="num mb-1 text-[10px] text-[#8A94A2]">{formatDateLabel(h.t, interval)}</div>
          <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 text-[10.5px]">
            <span className="text-[#6E7783]">시가</span>
            <span className="num text-right text-[#DDE3EC]">{formatPrice(h.o, currency)}</span>
            <span className="text-[#6E7783]">고가</span>
            <span className="num text-right text-[#F04452]">{formatPrice(h.h, currency)}</span>
            <span className="text-[#6E7783]">저가</span>
            <span className="num text-right text-[#3182F6]">{formatPrice(h.l, currency)}</span>
            <span className="text-[#6E7783]">종가</span>
            <span className="num text-right font-semibold text-white">{formatPrice(h.c, currency)}</span>
            <span className="text-[#6E7783]">거래량</span>
            <span className="num text-right text-[#DDE3EC]">{formatVolume(h.v)}</span>
          </div>
        </div>
      )}
    </div>
  );
}
