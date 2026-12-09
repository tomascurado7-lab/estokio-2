import React, { useState } from 'react';
import { motion } from 'motion/react';
import { useApp } from '../../../context/AppContext';
import { useSettings } from '../../../hooks/useSettings';
import { 
  ArrowLeft, 
  Trash2, 
  AlertTriangle, 
  TrendingDown, 
  Plus, 
  Check, 
  Percent, 
  Sliders 
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ReferenceLine 
} from 'recharts';

interface WasteManagementSubScreenProps {
  onBack: () => void;
  showToast: (msg: string, type?: 'success' | 'info' | 'warning' | 'error') => void;
  embedded?: boolean;
}

export const WasteManagementSubScreen: React.FC<WasteManagementSubScreenProps> = ({ onBack, showToast, embedded = false }) => {
  const { wasteRecords, setActiveQuickModal, wastePercentageToday, setMobileScreen, setDesktopView } = useApp();
  const { settings, updateSettings } = useSettings();
  
  const [toleranceTarget, setToleranceTarget] = useState(settings.wasteToleranceTarget || 3.0);
  const [isEditingTarget, setIsEditingTarget] = useState(false);

  const handleSaveTarget = () => {
    updateSettings({ wasteToleranceTarget: toleranceTarget });
    setIsEditingTarget(false);
    showToast(`Meta de tolerância de quebras atualizada para ${toleranceTarget}%!`, 'success');
  };

  // 7-day waste trend data
  const trendData = [
    { day: '29 Jun', waste: 2.1 },
    { day: '30 Jun', waste: 2.8 },
    { day: '01 Jul', waste: 1.9 },
    { day: '02 Jul', waste: 3.4 },
    { day: '03 Jul', waste: 2.5 },
    { day: '04 Jul', waste: 2.2 },
    { day: 'Hoje (05)', waste: wastePercentageToday || 2.6 }
  ];

  const wasteReasons = [
    { label: 'Validade / Expirado', count: 12, pct: 45, color: 'bg-rose-500' },
    { label: 'Queima / Erro de Preparo', count: 6, pct: 25, color: 'bg-amber-500' },
    { label: 'Queda / Danificado', count: 4, pct: 15, color: 'bg-blue-500' },
    { label: 'Devolução de Cliente', count: 2, pct: 10, color: 'bg-purple-500' },
    { label: 'Contaminação', count: 1, pct: 5, color: 'bg-emerald-500' }
  ];

  const totalWasteValue = wasteRecords.reduce((acc, r) => acc + (r.cost || 0), 0) + 1240;

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={{ duration: 0.2 }}
      className={embedded ? 'w-full text-[#121b2e] dark:text-white space-y-4' : 'min-h-screen bg-[#F0F3F8] dark:bg-[#070d18] pb-28 text-[#121b2e] dark:text-white'}
    >
      {/* Top Header */}
      {embedded ? (
        <div className="bg-white dark:bg-[#101b2f] rounded-2xl p-4 sm:p-5 border border-[#E7ECF3] dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-bold leading-tight">Gestão de Quebras &amp; Metas</h2>
            <p className="text-xs text-[#4d5f7b] dark:text-[#8ea3bf] mt-0.5">
              Metas de tolerância e análise de causas
            </p>
          </div>
          <button
            onClick={() => {
              setDesktopView('waste');
              setMobileScreen('waste');
            }}
            className="px-3.5 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold flex items-center gap-1.5 hover:bg-rose-700 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Abrir Controlo de Quebras</span>
          </button>
        </div>
      ) : (
        <header className="sticky top-0 z-30 bg-white/95 dark:bg-[#101b2f]/95 backdrop-blur-md px-4 py-3.5 shadow-sm border-b border-[#E7ECF3] dark:border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={onBack}
              className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-white/10 flex items-center justify-center text-[#121b2e] dark:text-white hover:bg-slate-200 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-base font-bold leading-tight">Gestão de Quebras &amp; Desperdício</h1>
              <p className="text-[11px] text-[#4d5f7b] dark:text-[#8ea3bf]">
                Metas de tolerância e motivos de perda
              </p>
            </div>
          </div>

          <button
            onClick={() => setMobileScreen('waste')}
            className="px-3 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-bold flex items-center gap-1 shadow-sm hover:bg-rose-700 active:scale-95 transition-all cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Novo Registo</span>
          </button>
        </header>
      )}

      <main className={embedded ? 'space-y-4 w-full' : 'p-4 space-y-4 max-w-lg mx-auto'}>
        {/* Tolerance Target Settings Card */}
        <div className="bg-white dark:bg-[#121f35] rounded-2xl border border-[#E7ECF3] dark:border-white/10 p-4 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 dark:bg-rose-950/30 flex items-center justify-center">
                <Sliders className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#4d5f7b] dark:text-[#8ea3bf]">
                  Meta Operacional de Tolerância
                </h3>
                <p className="text-xs font-semibold text-[#121b2e] dark:text-white">
                  Limite máximo aceitável sobre o consumo diário
                </p>
              </div>
            </div>

            <button
              onClick={() => setIsEditingTarget(!isEditingTarget)}
              className="text-xs font-bold text-[#246bfd] hover:underline cursor-pointer"
            >
              {isEditingTarget ? 'Cancelar' : 'Alterar Meta'}
            </button>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/5 flex items-center justify-between">
            <div>
              <span className="text-xs text-[#555e68] dark:text-[#8ea3bf]">Meta Atual:</span>
              <div className="text-xl font-extrabold text-[#246bfd] flex items-center gap-1">
                <span>&lt; {toleranceTarget}%</span>
              </div>
            </div>

            <div className="text-right">
              <span className="text-xs text-[#555e68] dark:text-[#8ea3bf]">Desperdício Hoje:</span>
              <div className="text-xl font-extrabold text-emerald-600 dark:text-emerald-400">
                {wastePercentageToday}%
              </div>
            </div>
          </div>

          {isEditingTarget && (
            <div className="pt-2 space-y-2">
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min="1.0"
                  max="6.0"
                  step="0.1"
                  value={toleranceTarget}
                  onChange={(e) => setToleranceTarget(parseFloat(e.target.value))}
                  className="flex-1 accent-[#246bfd]"
                />
                <span className="font-bold text-xs w-12 text-right">{toleranceTarget}%</span>
              </div>
              <button
                onClick={handleSaveTarget}
                className="w-full py-2 bg-[#246bfd] text-white text-xs font-bold rounded-xl flex items-center justify-center gap-1 shadow-sm active:scale-98 cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Guardar Nova Meta</span>
              </button>
            </div>
          )}
        </div>

        {/* 7-Day Trend Chart */}
        <div className="bg-white dark:bg-[#121f35] rounded-2xl border border-[#E7ECF3] dark:border-white/10 p-4 shadow-sm space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#4d5f7b] dark:text-[#8ea3bf]">
              Tendência de Desperdício vs. Meta ({toleranceTarget}%)
            </h3>
            <span className="text-[10px] text-emerald-600 font-bold bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-full">
              Dentro da meta
            </span>
          </div>

          <div className="h-44 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <XAxis dataKey="day" stroke="#8ea3bf" fontSize={10} tickLine={false} />
                <YAxis stroke="#8ea3bf" fontSize={10} domain={[0, 5]} unit="%" tickLine={false} />
                <Tooltip
                  formatter={(val: any) => [`${val}%`, 'Desperdício']}
                  contentStyle={{ backgroundColor: '#10243D', borderRadius: '12px', color: '#fff', fontSize: '11px', border: 'none' }}
                />
                <ReferenceLine y={toleranceTarget} stroke="#ba1a1a" strokeDasharray="3 3" label={{ value: `Meta: ${toleranceTarget}%`, fill: '#ba1a1a', fontSize: 10, position: 'top' }} />
                <Line
                  type="monotone"
                  dataKey="waste"
                  stroke="#246bfd"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#246bfd' }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Reasons Distribution */}
        <div className="bg-white dark:bg-[#121f35] rounded-2xl border border-[#E7ECF3] dark:border-white/10 p-4 shadow-sm space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#4d5f7b] dark:text-[#8ea3bf]">
            Distribuição por Motivo de Quebra
          </h3>

          <div className="space-y-2">
            {wasteReasons.map(r => (
              <div key={r.label} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold">{r.label}</span>
                  <span className="font-bold text-[#4d5f7b] dark:text-[#8ea3bf]">{r.pct}% ({r.count} ocorrências)</span>
                </div>
                <div className="w-full h-2 bg-slate-100 dark:bg-white/5 rounded-full overflow-hidden">
                  <div className={`h-full ${r.color} rounded-full`} style={{ width: `${r.pct}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Records */}
        <div className="space-y-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#4d5f7b] dark:text-[#8ea3bf] px-1">
            Registos Recentes de Perdas
          </h3>
          <div className="bg-white dark:bg-[#121f35] rounded-2xl border border-[#E7ECF3] dark:border-white/10 divide-y divide-slate-100 dark:divide-white/5 overflow-hidden shadow-sm">
            <div className="p-3 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center font-bold">
                  <Trash2 className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold">Tomate Fresco</h4>
                  <p className="text-[11px] text-[#4d5f7b] dark:text-[#8ea3bf]">2,0 kg • Expirado (Lote #2501)</p>
                </div>
              </div>
              <span className="font-extrabold text-rose-600">
                1.240 MT
              </span>
            </div>

            <div className="p-3 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
                  <Trash2 className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold">Camarão Tigre de Maputo</h4>
                  <p className="text-[11px] text-[#4d5f7b] dark:text-[#8ea3bf]">2,0 kg • Quebra na cadeia de frio</p>
                </div>
              </div>
              <span className="font-extrabold text-rose-600">
                2.900 MT
              </span>
            </div>
          </div>
        </div>
      </main>
    </motion.div>
  );
};
