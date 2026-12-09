import React, { useState, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { TransferModal } from '../modals/TransferModal';
import { PurchaseOrderModal } from '../modals/PurchaseOrderModal';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine
} from 'recharts';

export const DesktopDashboard: React.FC = () => {
  const {
    totalStockValue,
    criticalProductsCount,
    wastePercentageToday,
    pendingDeliveriesCount,
    tasks,
    setDesktopView,
    setMobileScreen,
    firestoreConnected,
    setSelectedProduct,
    products,
    setActiveQuickModal
  } = useApp();

  const [timeframe, setTimeframe] = useState<'7' | '30'>('30');
  const [transferModalOpen, setTransferModalOpen] = useState(false);
  const [purchaseModalOpen, setPurchaseModalOpen] = useState(false);

  // Realistic 30-day stock value history data calibrated in Meticais (MT)
  const fullStockHistory30Days = useMemo(() => {
    const data = [
      { date: '01 Out', valor: 162400, items: 120, compras: 14200, consumo: 8400 },
      { date: '02 Out', valor: 168200, items: 124, compras: 12000, consumo: 6200 },
      { date: '03 Out', valor: 165800, items: 122, compras: 4500, consumo: 6900 },
      { date: '04 Out', valor: 171400, items: 126, compras: 18900, consumo: 13300 },
      { date: '05 Out', valor: 169000, items: 125, compras: 5200, consumo: 7600 },
      { date: '06 Out', valor: 164500, items: 123, compras: 2100, consumo: 6600 },
      { date: '07 Out', valor: 173800, items: 128, compras: 16500, consumo: 7200 },
      { date: '08 Out', valor: 172100, items: 127, compras: 6100, consumo: 7800 },
      { date: '09 Out', valor: 170900, items: 126, compras: 4800, consumo: 6000 },
      { date: '10 Out', valor: 178500, items: 130, compras: 15400, consumo: 7800 },
      { date: '11 Out', valor: 176200, items: 129, compras: 7000, consumo: 9300 },
      { date: '12 Out', valor: 174000, items: 128, compras: 3200, consumo: 5400 },
      { date: '13 Out', valor: 179800, items: 131, compras: 14600, consumo: 8800 },
      { date: '14 Out', valor: 177500, items: 130, compras: 5900, consumo: 8200 },
      { date: '15 Out', valor: 182300, items: 133, compras: 16800, consumo: 12000 },
      { date: '16 Out', valor: 180100, items: 132, compras: 6400, consumo: 8600 },
      { date: '17 Out', valor: 185600, items: 135, compras: 17200, consumo: 11700 },
      { date: '18 Out', valor: 183200, items: 134, compras: 5800, consumo: 8200 },
      { date: '19 Out', valor: 181900, items: 133, compras: 4100, consumo: 5400 },
      { date: '20 Out', valor: 187400, items: 136, compras: 18100, consumo: 12600 },
      { date: '21 Out', valor: 185200, items: 135, compras: 6200, consumo: 8400 },
      { date: '22 Out', valor: 184000, items: 134, compras: 4900, consumo: 6100 },
      { date: '23 Out', valor: 189600, items: 137, compras: 19400, consumo: 13800 },
      { date: '24 Out', valor: 188100, items: 136, compras: 7300, consumo: 8800 },
      { date: '25 Out', valor: 186400, items: 135, compras: 5200, consumo: 6900 },
      { date: '26 Out', valor: 191200, items: 139, compras: 16500, consumo: 11700 },
      { date: '27 Out', valor: 189500, items: 138, compras: 6800, consumo: 8500 },
      { date: '28 Out', valor: 187800, items: 137, compras: 5400, consumo: 7100 },
      { date: '29 Out', valor: 193500, items: 141, compras: 17800, consumo: 12100 },
      { date: '30 Out (Hoje)', valor: totalStockValue > 0 ? totalStockValue : 184500, items: products.length || 142, compras: 12400, consumo: 6200 }
    ];
    return data;
  }, [totalStockValue, products.length]);

  const activeChartData = useMemo(() => {
    return timeframe === '7' ? fullStockHistory30Days.slice(-7) : fullStockHistory30Days;
  }, [timeframe, fullStockHistory30Days]);

  // Derived metric calculations
  const values = activeChartData.map(d => d.valor);
  const maxStock = Math.max(...values);
  const minStock = Math.min(...values);
  const avgStock = Math.round(values.reduce((acc, curr) => acc + curr, 0) / values.length);

  return (
    <div className="w-full max-w-[1600px] mx-auto p-4 sm:p-6 lg:p-8 flex flex-col gap-6">
      {/* 1. Header Greeting & Meteo Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-[28px] font-extrabold text-[#121b2e] dark:text-white flex items-center gap-2 tracking-tight">
            Painel Geral de Controlo
          </h1>
          <p className="text-xs sm:text-sm text-[#4d5f7b] dark:text-[#8ea3bf] mt-0.5 font-medium">
            Restaurante Central • Maputo • Visão global das operações de stock
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white dark:bg-[#121f35] border border-[#c2c6d8]/60 dark:border-white/10 text-[#4d5f7b] dark:text-[#8ea3bf] text-xs font-semibold shadow-xs">
            <span className="material-symbols-outlined text-[16px] text-[#246bfd]">calendar_today</span>
            <span>Hoje, 30 Out 2026</span>
          </div>
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white dark:bg-[#121f35] border border-[#c2c6d8]/60 dark:border-white/10 text-[#4d5f7b] dark:text-[#8ea3bf] text-xs font-semibold shadow-xs">
            <span className="material-symbols-outlined text-[16px] text-amber-500">wb_sunny</span>
            <span>26°C Maputo</span>
          </div>
          <button
            onClick={() => setActiveQuickModal('novo_produto')}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#246bfd] hover:bg-[#1a5adb] text-white text-xs font-bold shadow-md shadow-[#246bfd]/25 transition-all active:scale-95 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">add</span>
            <span>Novo Item</span>
          </button>
        </div>
      </div>

      {/* 2. Top 4 KPI Cards (Adaptive 1 / 2 / 4 columns) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 2xl:gap-6">
        {/* KPI 1 */}
        <div
          onClick={() => {
            setDesktopView('inventory');
            setMobileScreen('stock');
          }}
          className="bg-white dark:bg-[#121f35] p-5 rounded-2xl border border-[#c2c6d8]/60 dark:border-white/10 shadow-sm hover:border-[#246bfd]/50 transition-all flex flex-col justify-between cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-bold text-[#4d5f7b] dark:text-[#8ea3bf]">Valor Total em Stock</span>
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <span className="material-symbols-outlined text-xl">inventory_2</span>
            </div>
          </div>
          <div className="mt-3">
            <span className="text-2xl sm:text-[26px] text-[#121b2e] dark:text-white font-black tracking-tight block">
              {totalStockValue.toLocaleString('pt-PT')} MT
            </span>
            <div className="flex items-center gap-1.5 mt-1 text-emerald-600 dark:text-emerald-400 text-xs font-semibold">
              <span className="material-symbols-outlined text-sm font-bold">arrow_upward</span>
              <span className="font-bold">+12%</span>
              <span className="text-[#555e68] dark:text-[#8ea3bf] font-normal">vs. mês anterior</span>
            </div>
          </div>
        </div>

        {/* KPI 2 */}
        <div
          onClick={() => {
            setDesktopView('inventory');
            setMobileScreen('stock');
          }}
          className="bg-white dark:bg-[#121f35] p-5 rounded-2xl border border-[#c2c6d8]/60 dark:border-white/10 shadow-sm hover:border-red-400/50 transition-all flex flex-col justify-between cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-bold text-[#4d5f7b] dark:text-[#8ea3bf]">Produtos Críticos</span>
            <div className="w-9 h-9 rounded-xl bg-red-500/10 text-red-600 dark:text-red-400 flex items-center justify-center">
              <span className="material-symbols-outlined text-xl">warning</span>
            </div>
          </div>
          <div className="mt-3">
            <span className="text-2xl sm:text-[26px] text-red-600 dark:text-red-400 font-black tracking-tight block">
              {criticalProductsCount}
            </span>
            <div className="flex items-center gap-1 mt-1 text-xs text-red-600 dark:text-red-400 font-semibold group-hover:underline">
              <span>Reposição urgente necessária</span>
              <span>→</span>
            </div>
          </div>
        </div>

        {/* KPI 3 */}
        <div
          onClick={() => {
            setDesktopView('waste');
            setMobileScreen('waste');
          }}
          className="bg-white dark:bg-[#121f35] p-5 rounded-2xl border border-[#c2c6d8]/60 dark:border-white/10 shadow-sm hover:border-amber-400/50 transition-all flex flex-col justify-between cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-bold text-[#4d5f7b] dark:text-[#8ea3bf]">Taxa de Desperdício</span>
            <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <span className="material-symbols-outlined text-xl">delete_sweep</span>
            </div>
          </div>
          <div className="mt-3">
            <span className="text-2xl sm:text-[26px] text-[#121b2e] dark:text-white font-black tracking-tight block">
              {wastePercentageToday}%
            </span>
            <div className="flex items-center gap-1.5 mt-1 text-emerald-600 dark:text-emerald-400 text-xs font-semibold">
              <span className="material-symbols-outlined text-sm font-bold">check_circle</span>
              <span>Abaixo da meta de 3.0%</span>
            </div>
          </div>
        </div>

        {/* KPI 4 */}
        <div
          onClick={() => {
            setDesktopView('receptions');
            setMobileScreen('reception');
          }}
          className="bg-white dark:bg-[#121f35] p-5 rounded-2xl border border-[#c2c6d8]/60 dark:border-white/10 shadow-sm hover:border-[#246bfd]/50 transition-all flex flex-col justify-between cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-bold text-[#4d5f7b] dark:text-[#8ea3bf]">Receções Pendentes</span>
            <div className="w-9 h-9 rounded-xl bg-[#246bfd]/10 text-[#246bfd] flex items-center justify-center">
              <span className="material-symbols-outlined text-xl">local_shipping</span>
            </div>
          </div>
          <div className="mt-3">
            <span className="text-2xl sm:text-[26px] text-[#121b2e] dark:text-white font-black tracking-tight block">
              {pendingDeliveriesCount}
            </span>
            <div className="flex items-center gap-1 mt-1 text-xs text-[#246bfd] font-semibold group-hover:underline">
              <span>Conferir entregas em cais</span>
              <span>→</span>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Middle Row: Recharts 30-Day Evolution Chart + Category Donut (Adaptive 12-column grid) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        {/* Recharts 30-Day Stock Value Line Chart (8 columns on XL, full on smaller) */}
        <div className="xl:col-span-8 bg-white dark:bg-[#121f35] p-5 sm:p-6 rounded-2xl border border-[#c2c6d8]/60 dark:border-white/10 shadow-sm flex flex-col justify-between">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[#246bfd] text-xl">show_chart</span>
                <h2 className="text-base sm:text-lg font-bold text-[#121b2e] dark:text-white">
                  Variação do Valor do Estoque ({timeframe === '30' ? 'Últimos 30 Dias' : 'Últimos 7 Dias'})
                </h2>
              </div>
              <p className="text-xs text-[#4d5f7b] dark:text-[#8ea3bf] mt-0.5">
                Evolução monetária em Meticais (MT) calculada a partir de compras, saídas e desperdício diário
              </p>
            </div>

            {/* Timeframe Selector & Stats */}
            <div className="flex items-center gap-2">
              <div className="flex bg-[#f1f3ff] dark:bg-white/10 rounded-xl p-1 text-xs font-bold select-none">
                <button
                  onClick={() => setTimeframe('7')}
                  className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                    timeframe === '7'
                      ? 'bg-white dark:bg-[#246bfd] text-[#246bfd] dark:text-white shadow-xs font-black'
                      : 'text-[#4d5f7b] dark:text-[#8ea3bf] hover:text-[#121b2e]'
                  }`}
                >
                  7 dias
                </button>
                <button
                  onClick={() => setTimeframe('30')}
                  className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                    timeframe === '30'
                      ? 'bg-white dark:bg-[#246bfd] text-[#246bfd] dark:text-white shadow-xs font-black'
                      : 'text-[#4d5f7b] dark:text-[#8ea3bf] hover:text-[#121b2e]'
                  }`}
                >
                  30 dias
                </button>
              </div>
            </div>
          </div>

          {/* Metric Summary Badges Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-4 p-3 bg-slate-50 dark:bg-white/5 rounded-xl border border-slate-100 dark:border-white/5">
            <div>
              <span className="text-[10px] text-[#555e68] dark:text-[#8ea3bf] uppercase font-bold tracking-wider block">
                Valor Atual
              </span>
              <span className="text-sm font-black text-[#121b2e] dark:text-white">
                {totalStockValue.toLocaleString('pt-PT')} MT
              </span>
            </div>
            <div>
              <span className="text-[10px] text-[#555e68] dark:text-[#8ea3bf] uppercase font-bold tracking-wider block">
                Média do Período
              </span>
              <span className="text-sm font-bold text-[#246bfd]">
                {avgStock.toLocaleString('pt-PT')} MT
              </span>
            </div>
            <div>
              <span className="text-[10px] text-[#555e68] dark:text-[#8ea3bf] uppercase font-bold tracking-wider block">
                Pico Máximo
              </span>
              <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                {maxStock.toLocaleString('pt-PT')} MT
              </span>
            </div>
            <div>
              <span className="text-[10px] text-[#555e68] dark:text-[#8ea3bf] uppercase font-bold tracking-wider block">
                Ponto Mais Baixo
              </span>
              <span className="text-sm font-bold text-amber-600 dark:text-amber-400">
                {minStock.toLocaleString('pt-PT')} MT
              </span>
            </div>
          </div>

          {/* Interactive Recharts Line / Area Chart */}
          <div className="w-full h-64 sm:h-72 mt-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={activeChartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="desktopStockGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#246bfd" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#246bfd" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.5} vertical={false} />
                <XAxis
                  dataKey="date"
                  stroke="#8ea3bf"
                  fontSize={11}
                  tickLine={false}
                  interval={timeframe === '30' ? 4 : 0}
                />
                <YAxis
                  stroke="#8ea3bf"
                  fontSize={11}
                  tickLine={false}
                  domain={['dataMin - 8000', 'dataMax + 6000']}
                  tickFormatter={(val) => `${(val / 1000).toFixed(0)}k MT`}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload;
                      return (
                        <div className="bg-[#101b2f] text-white p-3 rounded-xl border border-white/15 shadow-xl text-xs space-y-1">
                          <p className="font-bold text-slate-300">{data.date}</p>
                          <p className="text-sm font-black text-[#508aff]">
                            {data.valor.toLocaleString('pt-PT')} MT
                          </p>
                          <div className="pt-1 border-t border-white/10 flex items-center justify-between gap-3 text-[11px] text-slate-300">
                            <span>Compras: +{data.compras.toLocaleString('pt-PT')} MT</span>
                            <span>Consumo: -{data.consumo.toLocaleString('pt-PT')} MT</span>
                          </div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <ReferenceLine y={avgStock} stroke="#94a3b8" strokeDasharray="3 3" opacity={0.6} />
                <Area
                  type="monotone"
                  dataKey="valor"
                  stroke="#246bfd"
                  strokeWidth={3}
                  fillOpacity={1}
                  fill="url(#desktopStockGradient)"
                  activeDot={{ r: 6, fill: '#246bfd', stroke: '#ffffff', strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right 4 Columns: Custos por Categoria (Donut & Breakdown) */}
        <div className="xl:col-span-4 bg-white dark:bg-[#121f35] p-5 sm:p-6 rounded-2xl border border-[#c2c6d8]/60 dark:border-white/10 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-base font-bold text-[#121b2e] dark:text-white">Custos por Categoria</h3>
                <p className="text-xs text-[#4d5f7b] dark:text-[#8ea3bf]">Distribuição do valor atual do inventário</p>
              </div>
              <span className="material-symbols-outlined text-[#737687]">pie_chart</span>
            </div>

            <div className="flex items-center gap-6 my-3">
              {/* SVG Donut */}
              <div className="relative w-28 h-28 sm:w-32 sm:h-32 shrink-0">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                  <circle cx="50" cy="50" fill="transparent" r="38" stroke="#e9edff" strokeWidth="14"></circle>
                  <circle cx="50" cy="50" fill="transparent" r="38" stroke="#246bfd" strokeDasharray="76.4 162.3" strokeDashoffset="0" strokeWidth="14"></circle>
                  <circle cx="50" cy="50" fill="transparent" r="38" stroke="#53c7b8" strokeDasharray="43.0 195.7" strokeDashoffset="-76.4" strokeWidth="14"></circle>
                  <circle cx="50" cy="50" fill="transparent" r="38" stroke="#ffbe55" strokeDasharray="35.8 202.9" strokeDashoffset="-119.4" strokeWidth="14"></circle>
                  <circle cx="50" cy="50" fill="transparent" r="38" stroke="#7866f6" strokeDasharray="28.6 210.1" strokeDashoffset="-155.2" strokeWidth="14"></circle>
                  <circle cx="50" cy="50" fill="transparent" r="38" stroke="#bfc7d4" strokeDasharray="54.9 183.8" strokeDashoffset="-183.8" strokeWidth="14"></circle>
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-xs sm:text-sm text-[#121b2e] dark:text-white font-extrabold leading-none">
                    {(totalStockValue / 1000).toFixed(0)}k
                  </span>
                  <span className="text-[9px] text-[#555e68] dark:text-[#8ea3bf] font-bold">Total MT</span>
                </div>
              </div>

              {/* Breakdown List */}
              <div className="flex flex-col gap-2 text-xs w-full">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#246bfd]"></span>
                    <span className="text-[#4d5f7b] dark:text-[#8ea3bf]">Carnes &amp; Peixe</span>
                  </div>
                  <span className="font-bold text-[#121b2e] dark:text-white">34%</span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#53c7b8]"></span>
                    <span className="text-[#4d5f7b] dark:text-[#8ea3bf]">Bebidas &amp; Bar</span>
                  </div>
                  <span className="font-bold text-[#121b2e] dark:text-white">24%</span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#ffbe55]"></span>
                    <span className="text-[#4d5f7b] dark:text-[#8ea3bf]">Legumes &amp; Frescos</span>
                  </div>
                  <span className="font-bold text-[#121b2e] dark:text-white">18%</span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#7866f6]"></span>
                    <span className="text-[#4d5f7b] dark:text-[#8ea3bf]">Laticínios</span>
                  </div>
                  <span className="font-bold text-[#121b2e] dark:text-white">14%</span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#bfc7d4]"></span>
                    <span className="text-[#4d5f7b] dark:text-[#8ea3bf]">Mercearia Seca</span>
                  </div>
                  <span className="font-bold text-[#121b2e] dark:text-white">10%</span>
                </div>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-white/10 flex items-center justify-between text-xs text-[#4d5f7b] dark:text-[#8ea3bf]">
            <span>Categorias ativas: 7</span>
            <button
              onClick={() => {
                setDesktopView('reports');
                setMobileScreen('reports');
              }}
              className="text-[#246bfd] font-bold hover:underline"
            >
              Relatório Completo →
            </button>
          </div>
        </div>
      </div>

      {/* 4. Bottom Row: Adaptive 3-Column Widgets Grid (Prevents content stretching on PC) */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 items-start">
        {/* Column 1: Ações Rápidas & Administração */}
        <div className="flex flex-col gap-6">
          {/* Ações Rápidas (2x3 grid) */}
          <div className="bg-white dark:bg-[#121f35] p-5 rounded-2xl border border-[#c2c6d8]/60 dark:border-white/10 shadow-sm">
            <div className="flex items-center gap-2 mb-3.5">
              <span className="material-symbols-outlined text-[#246bfd] text-lg">bolt</span>
              <h3 className="text-base font-bold text-[#121b2e] dark:text-white">Ações Rápidas de Turno</h3>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              <button
                onClick={() => {
                  setDesktopView('inventory');
                  setMobileScreen('count_stock');
                }}
                className="flex flex-col items-center justify-center p-3 rounded-xl bg-[#f9f9ff] dark:bg-white/5 hover:bg-[#e9edff] dark:hover:bg-white/10 border border-[#c2c6d8]/40 dark:border-white/5 transition-all group cursor-pointer"
              >
                <div className="w-9 h-9 rounded-xl bg-[#d4e3ff] dark:bg-[#246bfd]/20 text-[#071c35] dark:text-[#508aff] flex items-center justify-center mb-1.5 group-hover:scale-105 transition-transform">
                  <span className="material-symbols-outlined text-lg">edit_note</span>
                </div>
                <span className="text-[11px] text-[#121b2e] dark:text-white text-center font-bold leading-tight">Contar Stock</span>
              </button>

              <button
                onClick={() => {
                  setDesktopView('receptions');
                  setMobileScreen('reception');
                }}
                className="flex flex-col items-center justify-center p-3 rounded-xl bg-[#f9f9ff] dark:bg-white/5 hover:bg-[#e9edff] dark:hover:bg-white/10 border border-[#c2c6d8]/40 dark:border-white/5 transition-all group cursor-pointer"
              >
                <div className="w-9 h-9 rounded-xl bg-[#d4e3ff] dark:bg-[#246bfd]/20 text-[#071c35] dark:text-[#508aff] flex items-center justify-center mb-1.5 group-hover:scale-105 transition-transform">
                  <span className="material-symbols-outlined text-lg">inbox</span>
                </div>
                <span className="text-[11px] text-[#121b2e] dark:text-white text-center font-bold leading-tight">Receber Carga</span>
              </button>

              <button
                onClick={() => setTransferModalOpen(true)}
                className="flex flex-col items-center justify-center p-3 rounded-xl bg-[#f9f9ff] dark:bg-white/5 hover:bg-[#e9edff] dark:hover:bg-white/10 border border-[#c2c6d8]/40 dark:border-white/5 transition-all group cursor-pointer"
              >
                <div className="w-9 h-9 rounded-xl bg-[#d4e3ff] dark:bg-[#246bfd]/20 text-[#071c35] dark:text-[#508aff] flex items-center justify-center mb-1.5 group-hover:scale-105 transition-transform">
                  <span className="material-symbols-outlined text-lg">move_down</span>
                </div>
                <span className="text-[11px] text-[#121b2e] dark:text-white text-center font-bold leading-tight">Transferir</span>
              </button>

              <button
                onClick={() => setPurchaseModalOpen(true)}
                className="flex flex-col items-center justify-center p-3 rounded-xl bg-[#f9f9ff] dark:bg-white/5 hover:bg-[#e9edff] dark:hover:bg-white/10 border border-[#c2c6d8]/40 dark:border-white/5 transition-all group cursor-pointer"
              >
                <div className="w-9 h-9 rounded-xl bg-[#d4e3ff] dark:bg-[#246bfd]/20 text-[#071c35] dark:text-[#508aff] flex items-center justify-center mb-1.5 group-hover:scale-105 transition-transform">
                  <span className="material-symbols-outlined text-lg">add_shopping_cart</span>
                </div>
                <span className="text-[11px] text-[#121b2e] dark:text-white text-center font-bold leading-tight">Criar Pedido</span>
              </button>

              <button
                onClick={() => {
                  setDesktopView('waste');
                  setMobileScreen('waste');
                }}
                className="flex flex-col items-center justify-center p-3 rounded-xl bg-[#f9f9ff] dark:bg-white/5 hover:bg-[#e9edff] dark:hover:bg-white/10 border border-[#c2c6d8]/40 dark:border-white/5 transition-all group cursor-pointer"
              >
                <div className="w-9 h-9 rounded-xl bg-[#d4e3ff] dark:bg-[#246bfd]/20 text-[#071c35] dark:text-[#508aff] flex items-center justify-center mb-1.5 group-hover:scale-105 transition-transform">
                  <span className="material-symbols-outlined text-lg">delete_forever</span>
                </div>
                <span className="text-[11px] text-[#121b2e] dark:text-white text-center font-bold leading-tight">Quebras</span>
              </button>

              <button
                onClick={() => {
                  setDesktopView('reports');
                  setMobileScreen('reports');
                }}
                className="flex flex-col items-center justify-center p-3 rounded-xl bg-[#f9f9ff] dark:bg-white/5 hover:bg-[#e9edff] dark:hover:bg-white/10 border border-[#c2c6d8]/40 dark:border-white/5 transition-all group cursor-pointer"
              >
                <div className="w-9 h-9 rounded-xl bg-[#d4e3ff] dark:bg-[#246bfd]/20 text-[#071c35] dark:text-[#508aff] flex items-center justify-center mb-1.5 group-hover:scale-105 transition-transform">
                  <span className="material-symbols-outlined text-lg">table_chart</span>
                </div>
                <span className="text-[11px] text-[#121b2e] dark:text-white text-center font-bold leading-tight">Relatórios</span>
              </button>
            </div>
          </div>

          {/* Painel de Administração Total Card */}
          <div className="bg-[#1b263b] rounded-2xl p-5 text-white shadow-lg border border-white/10 relative overflow-hidden">
            <div className="flex items-center gap-2.5 mb-3">
              <div className="w-8 h-8 rounded-xl bg-[#246bfd] text-white flex items-center justify-center shadow-md">
                <span className="material-symbols-outlined text-lg">admin_panel_settings</span>
              </div>
              <div>
                <span className="text-sm text-white font-bold block leading-tight">Painel de Administração Total</span>
                <span className="text-[10px] text-[#8ea3bf] block">Controlo de Dados, Equipa e Sistema</span>
              </div>
            </div>
            <p className="text-xs text-slate-200 leading-relaxed bg-white/5 p-3 rounded-xl border border-white/10">
              {products.length} produtos ativos no inventário · {firestoreConnected ? 'Firestore & Cloud SQL monitorizados em tempo real' : 'A verificar ligação às bases de dados'}.
            </p>
            <button
              onClick={() => {
                setDesktopView('admin');
                setMobileScreen('admin');
              }}
              className="mt-3.5 w-full py-2.5 px-3 rounded-xl bg-[#246bfd] hover:bg-[#1a5adb] text-white text-xs font-bold transition-all flex items-center justify-center gap-2 active:scale-95 shadow-sm cursor-pointer"
            >
              <span>Abrir Administração</span>
              <span className="material-symbols-outlined text-sm">arrow_forward</span>
            </button>
          </div>
        </div>

        {/* Column 2: Tarefas do Turno */}
        <div className="bg-white dark:bg-[#121f35] p-5 rounded-2xl border border-[#c2c6d8]/60 dark:border-white/10 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[#246bfd] text-lg">checklist</span>
                <h3 className="text-base font-bold text-[#121b2e] dark:text-white">Tarefas do Turno</h3>
              </div>
              <button
                onClick={() => {
                  setDesktopView('tasks');
                  setMobileScreen('tasks');
                }}
                className="text-xs text-[#246bfd] hover:underline font-bold"
              >
                Ver todas ({tasks.length}) →
              </button>
            </div>

            <div className="flex flex-col gap-2.5">
              {tasks.slice(0, 4).map((task) => (
                <div
                  key={task.id}
                  onClick={() => {
                    if (task.title.includes('Receber')) {
                      setDesktopView('receptions');
                      setMobileScreen('reception');
                    } else {
                      setDesktopView('inventory');
                      setMobileScreen('tasks');
                    }
                  }}
                  className="p-3 rounded-xl border border-[#c2c6d8]/40 dark:border-white/5 hover:bg-[#f1f3ff] dark:hover:bg-white/5 transition-colors cursor-pointer flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                      task.urgency === 'Alta' ? 'bg-red-500/10 text-red-600 dark:text-red-400' : 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                    }`}>
                      <span className="material-symbols-outlined text-lg">{task.icon}</span>
                    </div>
                    <div className="min-w-0">
                      <span className="text-xs text-[#121b2e] dark:text-white font-bold block truncate">
                        {task.title}
                      </span>
                      <span className="text-[11px] text-[#4d5f7b] dark:text-[#8ea3bf] block truncate">
                        {task.timeSlot} • {task.description}
                      </span>
                    </div>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-black shrink-0 ${
                    task.urgency === 'Alta' ? 'bg-red-500/15 text-red-600 dark:text-red-400' : 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                  }`}>
                    {task.urgency}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-3 mt-3 border-t border-slate-100 dark:border-white/10 flex items-center justify-between text-xs text-[#4d5f7b] dark:text-[#8ea3bf]">
            <span>Turno Atual: Almoço (65% concluído)</span>
            <span className="font-semibold text-emerald-600 dark:text-emerald-400">4 de 6 cumpridas</span>
          </div>
        </div>

        {/* Column 3: Alertas Críticos & Reposição */}
        <div className="bg-white dark:bg-[#121f35] p-5 rounded-2xl border border-[#c2c6d8]/60 dark:border-white/10 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-red-500 text-lg">error_outline</span>
                <h3 className="text-base font-bold text-[#121b2e] dark:text-white">Alertas de Stock</h3>
              </div>
              <button
                onClick={() => {
                  setDesktopView('inventory');
                  setMobileScreen('stock');
                }}
                className="text-xs text-[#4d5f7b] dark:text-[#8ea3bf] hover:text-[#121b2e] hover:underline font-bold"
              >
                Gerir Stock →
              </button>
            </div>

            <div className="flex flex-col gap-2.5">
              {/* Tomate */}
              <div
                onClick={() => {
                  const t = products.find(p => p.id === 'tomate');
                  if (t) setSelectedProduct(t);
                  setDesktopView('inventory');
                  setMobileScreen('stock');
                }}
                className="p-3 rounded-xl border border-red-200 dark:border-red-900/30 bg-red-50/40 dark:bg-red-950/20 flex items-center justify-between gap-3 hover:bg-red-50/70 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-red-500/15 flex items-center justify-center text-red-600 dark:text-red-400 shrink-0">
                    <span className="material-symbols-outlined text-lg">nutrition</span>
                  </div>
                  <div className="min-w-0">
                    <span className="text-xs text-[#121b2e] dark:text-white font-bold block truncate">Tomate Fresco</span>
                    <span className="text-[11px] text-[#4d5f7b] dark:text-[#8ea3bf] block truncate">
                      12.5 kg disponíveis (Mín: 15 kg) • Cozinha
                    </span>
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-full text-[10px] bg-red-500/15 text-red-600 dark:text-red-400 font-black shrink-0">
                  Crítico
                </span>
              </div>

              {/* Frango */}
              <div
                onClick={() => {
                  const f = products.find(p => p.id === 'frango');
                  if (f) setSelectedProduct(f);
                  setDesktopView('inventory');
                  setMobileScreen('stock');
                }}
                className="p-3 rounded-xl border border-amber-200 dark:border-amber-900/30 bg-amber-50/40 dark:bg-amber-950/20 flex items-center justify-between gap-3 hover:bg-amber-50/70 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-amber-500/15 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0">
                    <span className="material-symbols-outlined text-lg">egg_alt</span>
                  </div>
                  <div className="min-w-0">
                    <span className="text-xs text-[#121b2e] dark:text-white font-bold block truncate">Frango Inteiro</span>
                    <span className="text-[11px] text-[#4d5f7b] dark:text-[#8ea3bf] block truncate">
                      Validade a 2 dias • 2.4 kg Armazém
                    </span>
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-full text-[10px] bg-amber-500/15 text-amber-600 dark:text-amber-400 font-black shrink-0">
                  Atenção
                </span>
              </div>

              {/* Cebola */}
              <div
                onClick={() => {
                  const c = products.find(p => p.id === 'cebola');
                  if (c) setSelectedProduct(c);
                  setDesktopView('inventory');
                  setMobileScreen('stock');
                }}
                className="p-3 rounded-xl border border-amber-200 dark:border-amber-900/30 bg-amber-50/40 dark:bg-amber-950/20 flex items-center justify-between gap-3 hover:bg-amber-50/70 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-amber-500/15 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0">
                    <span className="material-symbols-outlined text-lg">spa</span>
                  </div>
                  <div className="min-w-0">
                    <span className="text-xs text-[#121b2e] dark:text-white font-bold block truncate">Cebola Nacional</span>
                    <span className="text-[11px] text-[#4d5f7b] dark:text-[#8ea3bf] block truncate">
                      3.0 kg restantes • Cozinha
                    </span>
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-full text-[10px] bg-amber-500/15 text-amber-600 dark:text-amber-400 font-black shrink-0">
                  Atenção
                </span>
              </div>

              {/* Leite */}
              <div
                onClick={() => {
                  const l = products.find(p => p.id === 'leite');
                  if (l) setSelectedProduct(l);
                  setDesktopView('inventory');
                  setMobileScreen('stock');
                }}
                className="p-3 rounded-xl border border-amber-200 dark:border-amber-900/30 bg-amber-50/40 dark:bg-amber-950/20 flex items-center justify-between gap-3 hover:bg-amber-50/70 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-amber-500/15 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0">
                    <span className="material-symbols-outlined text-lg">local_cafe</span>
                  </div>
                  <div className="min-w-0">
                    <span className="text-xs text-[#121b2e] dark:text-white font-bold block truncate">Leite Gordo UHT</span>
                    <span className="text-[11px] text-[#4d5f7b] dark:text-[#8ea3bf] block truncate">
                      Validade a 1 dia • 5 un Frigorífico
                    </span>
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-full text-[10px] bg-amber-500/15 text-amber-600 dark:text-amber-400 font-black shrink-0">
                  Atenção
                </span>
              </div>
            </div>
          </div>

          <button
            onClick={() => setPurchaseModalOpen(true)}
            className="mt-3.5 w-full py-2.5 px-3 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition-all flex items-center justify-center gap-1.5 active:scale-95 shadow-sm cursor-pointer"
          >
            <span className="material-symbols-outlined text-base">shopping_cart_checkout</span>
            <span>Pedir Reposição aos Fornecedores</span>
          </button>
        </div>
      </div>

      {/* Internal Transfer Modal */}
      <TransferModal
        isOpen={transferModalOpen}
        onClose={() => setTransferModalOpen(false)}
      />

      {/* Purchase Order Modal */}
      <PurchaseOrderModal
        isOpen={purchaseModalOpen}
        onClose={() => setPurchaseModalOpen(false)}
      />
    </div>
  );
};
