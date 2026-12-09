import React, { useState } from 'react';
import { motion } from 'motion/react';
import { useApp } from '../../../context/AppContext';
import { useAudits } from '../../../hooks/useAudits';
import { 
  ArrowLeft, 
  ClipboardCheck, 
  CheckCircle2, 
  AlertTriangle, 
  TrendingUp, 
  RotateCcw, 
  Play, 
  Check 
} from 'lucide-react';

interface AuditsSubScreenProps {
  onBack: () => void;
  showToast: (msg: string, type?: 'success' | 'info' | 'warning' | 'error') => void;
  embedded?: boolean;
}

export const AuditsSubScreen: React.FC<AuditsSubScreenProps> = ({ onBack, showToast, embedded = false }) => {
  const { setMobileScreen, setDesktopView, updateProductStock, products } = useApp();
  const { audits, adjustAuditDiscrepancies } = useAudits();
  const [selectedAuditId, setSelectedAuditId] = useState(audits[0]?.id || '');
  const [isAdjusting, setIsAdjusting] = useState(false);

  const activeAudit = audits.find(a => a.id === selectedAuditId) || audits[0];

  const handleAdjustAll = async () => {
    if (!activeAudit) return;
    setIsAdjusting(true);

    try {
      const adjustedItems = adjustAuditDiscrepancies(activeAudit.id);
      
      // Update real products stock in AppContext
      for (const item of adjustedItems) {
        await updateProductStock(item.productId, item.newStock);
      }

      showToast(`Stock ajustado com sucesso para ${adjustedItems.length} itens divergentes!`, 'success');
    } catch (e) {
      showToast('Erro ao ajustar stock.', 'error');
    } finally {
      setIsAdjusting(false);
    }
  };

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
            <h2 className="text-base sm:text-lg font-bold leading-tight">Histórico de Auditorias &amp; Contagens</h2>
            <p className="text-xs text-[#4d5f7b] dark:text-[#8ea3bf] mt-0.5">
              Última contagem hoje às 11:30
            </p>
          </div>
          <button
            onClick={() => {
              setDesktopView('inventory');
              setMobileScreen('count_stock');
            }}
            className="px-3.5 py-2 rounded-xl bg-[#246bfd] text-white text-xs font-bold flex items-center gap-1.5 hover:bg-[#0052d6] transition-colors cursor-pointer"
          >
            <Play className="w-3.5 h-3.5 fill-white" />
            <span>Nova Contagem</span>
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
              <h1 className="text-base font-bold leading-tight">Histórico de Auditorias</h1>
              <p className="text-[11px] text-[#4d5f7b] dark:text-[#8ea3bf]">
                Última contagem hoje às 11:30
              </p>
            </div>
          </div>

          <button
            onClick={() => setMobileScreen('count_stock')}
            className="px-3 py-1.5 rounded-xl bg-[#246bfd] text-white text-xs font-bold flex items-center gap-1 shadow-sm hover:bg-[#0052d6] active:scale-95 transition-all cursor-pointer"
          >
            <Play className="w-3.5 h-3.5 fill-white" />
            <span>Contar</span>
          </button>
        </header>
      )}

      <main className={embedded ? 'space-y-4 w-full' : 'p-4 space-y-4 max-w-lg mx-auto'}>
        {/* KPI Summary Banner */}
        <div className="bg-gradient-to-br from-[#10243D] to-[#1E3A5F] rounded-2xl p-4 text-white shadow-md relative overflow-hidden">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-[10px] uppercase font-bold text-blue-200 tracking-wider">
                Auditoria Atual • {activeAudit?.area}
              </span>
              <h2 className="text-xl font-bold mt-0.5">
                {activeAudit?.accuracy}% <span className="text-xs font-normal text-blue-100">conformidade</span>
              </h2>
              <p className="text-xs text-blue-100/80 mt-1">
                {activeAudit?.conformeItems} conformes • {activeAudit?.discrepancyItems} com divergência
              </p>
            </div>

            <div className="w-14 h-14 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/10">
              <ClipboardCheck className="w-8 h-8 text-white" />
            </div>
          </div>

          {/* Quick Action One-Tap Adjust */}
          {activeAudit && activeAudit.discrepancyItems > 0 && (
            <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between gap-2">
              <span className="text-xs text-amber-200 flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5" />
                Diferença detetada no físico
              </span>
              <button
                onClick={handleAdjustAll}
                disabled={isAdjusting}
                className="px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-900 text-xs font-bold flex items-center gap-1 shadow-md active:scale-95 transition-all cursor-pointer"
              >
                <RotateCcw className={`w-3.5 h-3.5 ${isAdjusting ? 'animate-spin' : ''}`} />
                <span>Ajustar stock com um toque</span>
              </button>
            </div>
          )}
        </div>

        {/* Audit Selector Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 custom-scroll">
          {audits.map(aud => (
            <button
              key={aud.id}
              onClick={() => setSelectedAuditId(aud.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                selectedAuditId === aud.id
                  ? 'bg-[#246bfd] text-white shadow-sm'
                  : 'bg-white dark:bg-[#121f35] text-[#555e68] dark:text-[#8ea3bf] border border-[#E7ECF3] dark:border-white/10'
              }`}
            >
              {aud.title} ({aud.date})
            </button>
          ))}
        </div>

        {/* Detailed Item Breakdown */}
        <div className="bg-white dark:bg-[#121f35] rounded-2xl border border-[#E7ECF3] dark:border-white/10 p-3 sm:p-4 shadow-sm space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-1">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#4d5f7b] dark:text-[#8ea3bf]">
              Conferência: Sistema vs. Físico
            </h3>
            <span className="text-[11px] text-slate-400">
              Responsável: {activeAudit?.responsible}
            </span>
          </div>

          <div className="space-y-2">
            {activeAudit?.items.map((it, idx) => {
              const hasDiff = it.difference !== 0;
              return (
                <div
                  key={`${it.productId}-${idx}`}
                  className={`p-3 rounded-xl border transition-all ${
                    hasDiff && !it.adjusted
                      ? 'bg-amber-50/60 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800/40'
                      : 'bg-slate-50 dark:bg-white/5 border-slate-100 dark:border-white/5'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 flex-wrap sm:flex-nowrap">
                    <div className="min-w-0">
                      <h4 className="text-xs font-bold truncate">{it.name}</h4>
                      <p className="text-[11px] text-[#4d5f7b] dark:text-[#8ea3bf] mt-0.5">
                        Sistema: <span className="font-semibold">{it.systemStock} {it.unit}</span> • Físico: <span className="font-semibold">{it.physicalStock} {it.unit}</span>
                      </p>
                    </div>

                    <div className="text-right shrink-0">
                      {hasDiff ? (
                        <div className="flex items-center gap-1.5">
                          <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                            it.status === 'excesso'
                              ? 'bg-blue-100 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300'
                              : 'bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'
                          }`}>
                            {it.difference > 0 ? `+${it.difference}` : it.difference} {it.unit}
                          </span>
                          {it.adjusted && (
                            <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center text-[10px]">
                              <Check className="w-3 h-3" />
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Conforme</span>
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </main>
    </motion.div>
  );
};
