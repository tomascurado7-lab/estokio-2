import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from 'recharts';
import { ArrowDownLeft, ArrowUpRight, Activity, X } from 'lucide-react';
import { StockLedgerEntry } from '../../firebase/firestoreService';

export interface DailyStockPoint {
  dateKey: string; // YYYY-MM-DD (local)
  label: string; // e.g., "30 nov"
  fullDate: string; // e.g., "30 de novembro de 2026"
  entradas: number;
  saidas: number;
  saldo: number;
  movimentos: number;
  entradasCount: number;
  saidasCount: number;
}

interface DesktopLedgerChartProps {
  entries: StockLedgerEntry[];
  darkMode: boolean;
  selectedDateKey: string | null;
  onSelectDateKey: (dateKey: string | null) => void;
}

export function getLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatQty(value: number): string {
  return value.toLocaleString('pt-PT', {
    minimumFractionDigits: Number.isInteger(value) ? 0 : 1,
    maximumFractionDigits: 1,
  });
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    dataKey?: string;
    value?: number;
    color?: string;
    payload?: DailyStockPoint;
  }>;
}

const LedgerTooltip: React.FC<CustomTooltipProps> = ({ active, payload }) => {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0]?.payload;
  if (!point) return null;

  return (
    <div className="bg-white dark:bg-[#0d1627] border border-[#c2c6d8]/70 dark:border-white/15 rounded-xl shadow-lg px-3.5 py-3 min-w-[210px] text-xs">
      <div className="flex items-center justify-between gap-4 pb-2 mb-2 border-b border-[#c2c6d8]/30 dark:border-white/10">
        <span className="font-semibold text-[#121b2e] dark:text-white capitalize">
          {point.fullDate}
        </span>
        <span className="text-[11px] font-mono tabular-nums text-[#555e68] dark:text-[#8ea3bf]">
          {point.movimentos} {point.movimentos === 1 ? 'mov.' : 'movs.'}
        </span>
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-2 text-[#4d5f7b] dark:text-[#b4c3d9]">
            <span className="w-2 h-2 rounded-sm bg-[#169B70]" />
            Entradas
          </span>
          <span className="font-mono font-semibold tabular-nums text-[#169B70]">
            +{formatQty(point.entradas)}
          </span>
        </div>

        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-2 text-[#4d5f7b] dark:text-[#b4c3d9]">
            <span className="w-2 h-2 rounded-sm bg-[#e11d48]" />
            Saídas
          </span>
          <span className="font-mono font-semibold tabular-nums text-[#e11d48]">
            -{formatQty(point.saidas)}
          </span>
        </div>

        <div className="pt-1.5 mt-1.5 border-t border-[#c2c6d8]/25 dark:border-white/10 flex items-center justify-between gap-4">
          <span className="flex items-center gap-2 text-[#4d5f7b] dark:text-[#b4c3d9] font-medium">
            <span className="w-2 h-0.5 bg-[#246bfd]" />
            Saldo do Dia
          </span>
          <span
            className={`font-mono font-bold tabular-nums ${
              point.saldo > 0
                ? 'text-[#169B70]'
                : point.saldo < 0
                ? 'text-[#e11d48]'
                : 'text-[#555e68] dark:text-[#8ea3bf]'
            }`}
          >
            {point.saldo > 0 ? `+${formatQty(point.saldo)}` : formatQty(point.saldo)}
          </span>
        </div>
      </div>

      {point.movimentos > 0 && (
        <p className="mt-2 pt-1.5 border-t border-[#c2c6d8]/20 dark:border-white/5 text-[10px] text-[#555e68] dark:text-[#8ea3bf]">
          Clique para filtrar a tabela neste dia
        </p>
      )}
    </div>
  );
};

interface CustomDotProps {
  cx?: number;
  cy?: number;
  value?: number;
  payload?: DailyStockPoint;
  stroke?: string;
  selectedDateKey: string | null;
}

const SelectiveDot: React.FC<CustomDotProps> = ({
  cx,
  cy,
  value,
  payload,
  stroke,
  selectedDateKey,
}) => {
  if (cx === undefined || cy === undefined || !payload) return null;
  const isSelected = selectedDateKey === payload.dateKey;
  if (!isSelected && (!value || value === 0)) return null;

  return (
    <circle
      cx={cx}
      cy={cy}
      r={isSelected ? 5 : 3}
      fill={isSelected ? '#ffffff' : stroke}
      stroke={stroke}
      strokeWidth={isSelected ? 2.5 : 1.5}
    />
  );
};

export const DesktopLedgerChart: React.FC<DesktopLedgerChartProps> = ({
  entries,
  darkMode,
  selectedDateKey,
  onSelectDateKey,
}) => {
  const [showEntradas, setShowEntradas] = useState(true);
  const [showSaidas, setShowSaidas] = useState(true);
  const [showSaldo, setShowSaldo] = useState(false);

  const { chartData, totals } = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const shortFmt = new Intl.DateTimeFormat('pt-PT', {
      day: '2-digit',
      month: 'short',
    });
    const fullFmt = new Intl.DateTimeFormat('pt-PT', {
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

    const daysMap = new Map<string, DailyStockPoint>();
    const orderedKeys: string[] = [];

    for (let offset = 29; offset >= 0; offset -= 1) {
      const d = new Date(today);
      d.setDate(today.getDate() - offset);
      const key = getLocalDateKey(d);
      orderedKeys.push(key);
      daysMap.set(key, {
        dateKey: key,
        label: shortFmt.format(d).replace('.', ''),
        fullDate: fullFmt.format(d),
        entradas: 0,
        saidas: 0,
        saldo: 0,
        movimentos: 0,
        entradasCount: 0,
        saidasCount: 0,
      });
    }

    for (const entry of entries) {
      const parsed = new Date(entry.timestamp);
      if (Number.isNaN(parsed.getTime())) continue;
      const key = getLocalDateKey(parsed);
      const bucket = daysMap.get(key);
      if (!bucket) continue;

      const qty = Number(entry.amount) || 0;
      if (qty > 0) {
        bucket.entradas = Number((bucket.entradas + qty).toFixed(2));
        bucket.entradasCount += 1;
      } else if (qty < 0) {
        bucket.saidas = Number((bucket.saidas + Math.abs(qty)).toFixed(2));
        bucket.saidasCount += 1;
      }
      bucket.movimentos += 1;
      bucket.saldo = Number((bucket.entradas - bucket.saidas).toFixed(2));
    }

    const series = orderedKeys.map((k) => daysMap.get(k)!);
    let totalEntradas = 0;
    let totalSaidas = 0;
    let totalMovimentos = 0;
    let activeDays = 0;

    for (const pt of series) {
      totalEntradas += pt.entradas;
      totalSaidas += pt.saidas;
      totalMovimentos += pt.movimentos;
      if (pt.movimentos > 0) activeDays += 1;
    }

    return {
      chartData: series,
      totals: {
        entradas: Number(totalEntradas.toFixed(1)),
        saidas: Number(totalSaidas.toFixed(1)),
        saldo: Number((totalEntradas - totalSaidas).toFixed(1)),
        movimentos: totalMovimentos,
        activeDays,
      },
    };
  }, [entries]);

  const selectedPoint = useMemo(
    () => (selectedDateKey ? chartData.find((d) => d.dateKey === selectedDateKey) ?? null : null),
    [chartData, selectedDateKey]
  );

  const toggleSeries = (series: 'entradas' | 'saidas' | 'saldo') => {
    const activeCount = Number(showEntradas) + Number(showSaidas) + Number(showSaldo);
    if (series === 'entradas') {
      if (showEntradas && activeCount === 1) return;
      setShowEntradas((v) => !v);
    } else if (series === 'saidas') {
      if (showSaidas && activeCount === 1) return;
      setShowSaidas((v) => !v);
    } else {
      if (showSaldo && activeCount === 1) return;
      setShowSaldo((v) => !v);
    }
  };

  const handleChartClick = (state: {
    activeLabel?: string | number;
    activeTooltipIndex?: number | string | null;
  }) => {
    const idx =
      typeof state?.activeTooltipIndex === 'number'
        ? state.activeTooltipIndex
        : typeof state?.activeTooltipIndex === 'string'
        ? Number(state.activeTooltipIndex)
        : -1;

    const clicked =
      (Number.isInteger(idx) && idx >= 0 && idx < chartData.length ? chartData[idx] : undefined) ??
      (state?.activeLabel !== undefined
        ? chartData.find((d) => d.label === String(state.activeLabel))
        : undefined);

    if (!clicked) return;
    if (selectedDateKey === clicked.dateKey) {
      onSelectDateKey(null);
    } else {
      onSelectDateKey(clicked.dateKey);
    }
  };

  const gridStroke = darkMode ? 'rgba(255, 255, 255, 0.08)' : 'rgba(148, 163, 184, 0.25)';
  const tickColor = darkMode ? '#8ea3bf' : '#555e68';
  const refLineStroke = darkMode ? 'rgba(255, 255, 255, 0.16)' : 'rgba(100, 116, 139, 0.35)';

  return (
    <section
      aria-label="Gráfico de variação diária de stock nos últimos 30 dias"
      className="bg-white dark:bg-[#101b2f] rounded-2xl border border-[#c2c6d8]/40 dark:border-white/10 shadow-sm overflow-hidden"
    >
      {/* Top Header & Interactive Series Controls */}
      <div className="px-5 py-4 border-b border-[#c2c6d8]/30 dark:border-white/10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h2 className="text-sm font-bold text-[#121b2e] dark:text-white tracking-tight">
              Variação Diária de Stock — Últimos 30 Dias
            </h2>
            {selectedPoint && (
              <button
                type="button"
                onClick={() => onSelectDateKey(null)}
                className="inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[11px] font-semibold rounded-md bg-[#246bfd]/10 text-[#246bfd] dark:text-[#6ea2ff] border border-[#246bfd]/25 hover:bg-[#246bfd]/20 transition-colors whitespace-nowrap shrink-0"
              >
                Filtro: {selectedPoint.label}
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
          <p className="text-xs text-[#555e68] dark:text-[#8ea3bf] mt-0.5">
            Entradas e saídas diárias agregadas em tempo real a partir do livro-razão
          </p>
        </div>

        {/* Interactive Legend / Series Toggle Buttons */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            aria-pressed={showEntradas}
            onClick={() => toggleSeries('entradas')}
            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 ${
              showEntradas
                ? 'bg-[#169B70]/10 border-[#169B70]/35 text-[#127a58] dark:text-[#34d399]'
                : 'bg-transparent border-[#c2c6d8]/50 dark:border-white/10 text-[#555e68] dark:text-[#8ea3bf] opacity-60 hover:opacity-100'
            }`}
          >
            <span className="w-2.5 h-0.5 bg-[#169B70] rounded-full" />
            Entradas
          </button>

          <button
            type="button"
            aria-pressed={showSaidas}
            onClick={() => toggleSeries('saidas')}
            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 ${
              showSaidas
                ? 'bg-[#e11d48]/10 border-[#e11d48]/35 text-[#be123c] dark:text-[#fb7185]'
                : 'bg-transparent border-[#c2c6d8]/50 dark:border-white/10 text-[#555e68] dark:text-[#8ea3bf] opacity-60 hover:opacity-100'
            }`}
          >
            <span className="w-2.5 h-0.5 bg-[#e11d48] rounded-full" />
            Saídas
          </button>

          <button
            type="button"
            aria-pressed={showSaldo}
            onClick={() => toggleSeries('saldo')}
            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 ${
              showSaldo
                ? 'bg-[#246bfd]/10 border-[#246bfd]/35 text-[#1d58d8] dark:text-[#6ea2ff]'
                : 'bg-transparent border-[#c2c6d8]/50 dark:border-white/10 text-[#555e68] dark:text-[#8ea3bf] opacity-70 hover:opacity-100'
            }`}
          >
            <span className="w-2.5 h-0.5 border-t-2 border-dashed border-[#246bfd]" />
            Saldo Líquido
          </button>
        </div>
      </div>

      {/* Flat Hairline KPI Summary Strip (Zero Nested Cards) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x divide-[#c2c6d8]/25 dark:divide-white/10 border-b border-[#c2c6d8]/30 dark:border-white/10 bg-[#f9f9ff]/60 dark:bg-white/[0.02]">
        <div className="px-5 py-3">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#555e68] dark:text-[#8ea3bf]">
            <ArrowDownLeft className="w-3.5 h-3.5 text-[#169B70]" />
            Entradas (30d)
          </div>
          <div className="mt-1 text-lg font-bold font-mono tabular-nums text-[#169B70]">
            +{formatQty(totals.entradas)}
          </div>
        </div>

        <div className="px-5 py-3">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#555e68] dark:text-[#8ea3bf]">
            <ArrowUpRight className="w-3.5 h-3.5 text-[#e11d48]" />
            Saídas (30d)
          </div>
          <div className="mt-1 text-lg font-bold font-mono tabular-nums text-[#e11d48]">
            -{formatQty(totals.saidas)}
          </div>
        </div>

        <div className="px-5 py-3">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#555e68] dark:text-[#8ea3bf]">
            <Activity className="w-3.5 h-3.5 text-[#246bfd]" />
            Saldo Líquido (30d)
          </div>
          <div
            className={`mt-1 text-lg font-bold font-mono tabular-nums ${
              totals.saldo > 0
                ? 'text-[#169B70]'
                : totals.saldo < 0
                ? 'text-[#e11d48]'
                : 'text-[#121b2e] dark:text-white'
            }`}
          >
            {totals.saldo > 0 ? `+${formatQty(totals.saldo)}` : formatQty(totals.saldo)}
          </div>
        </div>

        <div className="px-5 py-3">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-[#555e68] dark:text-[#8ea3bf]">
            Atividade no Período
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-lg font-bold font-mono tabular-nums text-[#121b2e] dark:text-white">
              {totals.movimentos}
            </span>
            <span className="text-xs text-[#555e68] dark:text-[#8ea3bf] tabular-nums">
              movs. em {totals.activeDays} {totals.activeDays === 1 ? 'dia' : 'dias'}
            </span>
          </div>
        </div>
      </div>

      {/* Interactive Recharts LineChart */}
      <div className="px-3 sm:px-5 pt-5 pb-4">
        <div className="w-full h-[280px]">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={chartData}
              margin={{ top: 8, right: 16, left: 0, bottom: 4 }}
              onClick={handleChartClick}
            >
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridStroke} />

              <XAxis
                dataKey="label"
                tick={{ fill: tickColor, fontSize: 11, fontFamily: 'monospace' }}
                tickLine={false}
                axisLine={false}
                minTickGap={26}
                dy={6}
              />

              <YAxis
                tick={{ fill: tickColor, fontSize: 11, fontFamily: 'monospace' }}
                tickLine={false}
                axisLine={false}
                width={44}
                tickFormatter={(val: number) => formatQty(val)}
              />

              <ReferenceLine y={0} stroke={refLineStroke} strokeWidth={1} />

              {selectedPoint && (
                <ReferenceLine
                  x={selectedPoint.label}
                  stroke="#246bfd"
                  strokeDasharray="4 4"
                  strokeWidth={1.5}
                />
              )}

              <Tooltip
                content={<LedgerTooltip />}
                cursor={{
                  stroke: darkMode ? 'rgba(148, 163, 184, 0.35)' : 'rgba(100, 116, 139, 0.35)',
                  strokeWidth: 1,
                  strokeDasharray: '4 4',
                }}
              />

              {showEntradas && (
                <Line
                  type="monotone"
                  dataKey="entradas"
                  name="Entradas"
                  stroke="#169B70"
                  strokeWidth={2.25}
                  dot={(props) => (
                    <SelectiveDot
                      key={`in-${props.index}`}
                      cx={props.cx}
                      cy={props.cy}
                      value={props.value}
                      payload={props.payload}
                      stroke="#169B70"
                      selectedDateKey={selectedDateKey}
                    />
                  )}
                  activeDot={{ r: 5, fill: '#169B70', stroke: '#ffffff', strokeWidth: 2 }}
                  isAnimationActive={true}
                  animationDuration={450}
                />
              )}

              {showSaidas && (
                <Line
                  type="monotone"
                  dataKey="saidas"
                  name="Saídas"
                  stroke="#e11d48"
                  strokeWidth={2.25}
                  dot={(props) => (
                    <SelectiveDot
                      key={`out-${props.index}`}
                      cx={props.cx}
                      cy={props.cy}
                      value={props.value}
                      payload={props.payload}
                      stroke="#e11d48"
                      selectedDateKey={selectedDateKey}
                    />
                  )}
                  activeDot={{ r: 5, fill: '#e11d48', stroke: '#ffffff', strokeWidth: 2 }}
                  isAnimationActive={true}
                  animationDuration={450}
                />
              )}

              {showSaldo && (
                <Line
                  type="monotone"
                  dataKey="saldo"
                  name="Saldo Líquido"
                  stroke="#246bfd"
                  strokeWidth={2}
                  strokeDasharray="5 4"
                  dot={(props) => (
                    <SelectiveDot
                      key={`net-${props.index}`}
                      cx={props.cx}
                      cy={props.cy}
                      value={props.value}
                      payload={props.payload}
                      stroke="#246bfd"
                      selectedDateKey={selectedDateKey}
                    />
                  )}
                  activeDot={{ r: 5, fill: '#246bfd', stroke: '#ffffff', strokeWidth: 2 }}
                  isAnimationActive={true}
                  animationDuration={450}
                />
              )}
            </LineChart>
          </ResponsiveContainer>
        </div>

        {totals.movimentos === 0 && (
          <p className="text-center text-xs text-[#555e68] dark:text-[#8ea3bf] pt-2">
            Ainda não existem movimentos registados nos últimos 30 dias. Novas receções, consumos ou ajustes aparecerão automaticamente no gráfico.
          </p>
        )}
      </div>
    </section>
  );
};
