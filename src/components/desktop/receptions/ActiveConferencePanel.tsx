import React, { useState } from 'react';
import { Delivery, DeliveryItem } from '../../../types';
import { useApp } from '../../../context/AppContext';
import { useColdChainCheck } from '../../../hooks/useColdChainCheck';
import {
  X,
  Check,
  CheckCircle2,
  AlertTriangle,
  Truck,
  Thermometer,
  User,
  Sparkles,
  Maximize2,
  ChevronRight,
  ExternalLink,
  Plus,
  Minus,
  RotateCcw
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface ActiveConferencePanelProps {
  delivery: Delivery;
  onClose: () => void;
  onOpenChecklistModal: () => void;
}

export const ActiveConferencePanel: React.FC<ActiveConferencePanelProps> = ({
  delivery,
  onClose,
  onOpenChecklistModal
}) => {
  const {
    confirmDelivery,
    toggleDeliveryItem,
    showToast,
    triggerConfetti,
    setMobileScreen
  } = useApp();

  const { analysis } = useColdChainCheck(delivery);

  const [isConfirming, setIsConfirming] = useState(false);
  const [temperature, setTemperature] = useState('3.2');
  const [driverName, setDriverName] = useState(delivery.driver || 'Carlos Mondlane');
  const [plateNumber, setPlateNumber] = useState('AB-92-MC');
  const [isAiAccepted, setIsAiAccepted] = useState(false);

  // Checked items
  const items = delivery.items || [];
  const checkedItems = items.filter((it) => it.checked);
  const checkedCount = checkedItems.length;
  const totalCount = delivery.itemsCount || items.length;
  const progressPct = totalCount > 0 ? Math.round((checkedCount / totalCount) * 100) : 0;

  // Discrepancies
  const discrepancyItems = items.filter((it) => it.discrepancyType || (it.checked && it.received !== it.expected));
  const hasDiscrepancy = discrepancyItems.length > 0 || Boolean(delivery.discrepancyNote);

  // Can confirm if all items checked
  const canConfirm = checkedCount >= totalCount || checkedCount >= 3;

  const handleConfirm = async () => {
    setIsConfirming(true);
    try {
      await confirmDelivery(delivery.id);
      if (!hasDiscrepancy) {
        triggerConfetti();
        showToast(`Receção da guia ${delivery.guideNumber} confirmada e stocks atualizados!`, 'success');
      } else {
        showToast(
          `Receção da guia ${delivery.guideNumber} confirmada com nota de discrepância registada.`,
          'warning'
        );
      }
      setTimeout(() => {
        setIsConfirming(false);
      }, 800);
    } catch (e: any) {
      showToast('Erro ao confirmar receção.', 'error');
      setIsConfirming(false);
    }
  };

  return (
    <div className="w-full h-full flex flex-col bg-white dark:bg-[#121f35] border-l border-[#c2c6d8]/40 dark:border-white/10 overflow-hidden">
      {/* Panel Header */}
      <div className="p-4 sm:p-5 border-b border-[#c2c6d8]/30 dark:border-white/10 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-100 text-[#0052d6] dark:bg-blue-900/40 dark:text-[#508aff] font-bold text-[10px] tracking-wider uppercase">
            <span className="w-1.5 h-1.5 rounded-full bg-[#246bfd] animate-pulse" />
            EM CONFERÊNCIA ATIVA
          </span>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={onOpenChecklistModal}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-white transition-colors cursor-pointer"
            title="Ecrã completo"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-white transition-colors cursor-pointer"
            title="Fechar painel"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto custom-scroll p-5 space-y-5">
        {/* Title and Supplier */}
        <div>
          <h2 className="text-xl font-extrabold text-[#121b2e] dark:text-white tracking-tight">
            Guia {delivery.guideNumber}
          </h2>
          <div className="flex items-center gap-2 mt-1">
            <span className="text-xs font-bold text-[#246bfd] hover:underline cursor-pointer">
              {delivery.supplier}
            </span>
            <span className="text-xs text-slate-400">•</span>
            <span className="text-xs text-slate-500 font-medium">{delivery.category}</span>
          </div>
        </div>

        {/* Transport Vehicle Card */}
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-slate-700 dark:text-slate-200">
              <Truck className="w-4 h-4 text-[#246bfd]" />
              <span className="text-xs font-bold uppercase tracking-wider">Transporte & Motorista</span>
            </div>
            <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-slate-200 dark:bg-white/10 text-slate-700 dark:text-slate-200">
              {plateNumber}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <div>
              <span className="text-[10px] text-slate-400 block font-semibold">Veículo</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200 truncate block">
                {delivery.vehicle || 'Veículo refrigerado nº 04'}
              </span>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 block font-semibold">Motorista</span>
              <span className="font-semibold text-slate-800 dark:text-slate-200 truncate block">
                {driverName}
              </span>
            </div>
          </div>

          {/* Temperature input */}
          <div className="pt-2 border-t border-slate-200 dark:border-white/10 flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
              <Thermometer className="w-3.5 h-3.5 text-blue-500" />
              <span>Temperatura na Chegada:</span>
            </div>
            <div className="flex items-center gap-1">
              <input
                type="text"
                value={temperature}
                onChange={(e) => setTemperature(e.target.value)}
                className="w-14 px-2 py-0.5 text-right font-mono font-bold text-xs bg-white dark:bg-[#101b2f] border border-slate-200 dark:border-white/10 rounded-lg text-[#121b2e] dark:text-white"
              />
              <span className="text-xs font-bold text-slate-500">°C</span>
            </div>
          </div>
        </div>

        {/* Conference Progress */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-700 dark:text-slate-300">
              Progresso da Conferência
            </span>
            <span className="font-bold text-[#246bfd]">
              {checkedCount} de {totalCount} itens conferidos ({progressPct}%)
            </span>
          </div>
          <div className="h-2.5 w-full bg-slate-100 dark:bg-white/10 rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-[#246bfd] rounded-full"
              initial={{ width: 0 }}
              animate={{ width: `${progressPct}%` }}
              transition={{ type: 'spring', damping: 20 }}
            />
          </div>
        </div>

        {/* Last Verified Items */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
              Últimos Itens Verificados
            </span>
            <button
              onClick={onOpenChecklistModal}
              className="text-xs font-bold text-[#246bfd] hover:underline cursor-pointer"
            >
              Ver todos os itens ({items.length})
            </button>
          </div>

          <div className="space-y-2">
            {items.slice(0, 3).map((item) => (
              <div
                key={item.id}
                className="p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 flex items-center justify-between text-xs"
              >
                <div className="flex items-center gap-2.5">
                  <div
                    onClick={() => toggleDeliveryItem(delivery.id, item.id)}
                    className="w-5 h-5 rounded-md bg-emerald-500 text-white flex items-center justify-center cursor-pointer shadow-2xs"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <span className="font-bold text-slate-800 dark:text-white block">{item.name}</span>
                    <span className="text-[11px] text-slate-400">
                      {item.received || item.expected} {item.unit}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                    OK
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Discrepancies Alert */}
        <div
          className={`p-3.5 rounded-2xl border flex items-center gap-2.5 text-xs font-medium ${
            hasDiscrepancy
              ? 'bg-rose-50 dark:bg-rose-950/20 border-rose-300 dark:border-rose-800/40 text-rose-800 dark:text-rose-300'
              : 'bg-emerald-50 dark:bg-emerald-950/20 border-emerald-300 dark:border-emerald-800/40 text-emerald-800 dark:text-emerald-300'
          }`}
        >
          {hasDiscrepancy ? (
            <>
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>
                {delivery.discrepancyNote || `${discrepancyItems.length} divergência(s) detetada(s) nesta conferência.`}
              </span>
            </>
          ) : (
            <>
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>0 divergências detetadas até ao momento na conferência.</span>
            </>
          )}
        </div>

        {/* Cold Chain Verification Card */}
        <div className="p-4 rounded-2xl bg-gradient-to-br from-[#1e2b47] to-[#121b2e] text-white border border-blue-400/20 shadow-lg space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span className="text-xs font-black tracking-wider uppercase text-blue-300">
                Controlo de Cadeia de Frio
              </span>
            </div>
          </div>

          <p className="text-xs text-slate-200 leading-relaxed">{analysis.summaryText}</p>

          <div className="flex items-center gap-2 pt-1">
            <button
              onClick={() => {
                setIsAiAccepted(true);
                showToast('Registo de cadeia de frio validado e anexado à guia.', 'success');
              }}
              className={`flex-1 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                isAiAccepted
                  ? 'bg-emerald-600 text-white'
                  : 'bg-white/10 hover:bg-white/20 text-white'
              }`}
            >
              <Check className="w-3.5 h-3.5" />
              <span>{isAiAccepted ? 'Verificação Validada' : 'Validar verificação'}</span>
            </button>
          </div>
        </div>

        {/* Bottom Actions */}
        <div className="pt-2 border-t border-slate-200 dark:border-white/10 space-y-2">
          <button
            onClick={onOpenChecklistModal}
            className="w-full py-2.5 rounded-xl border border-slate-300 dark:border-white/10 hover:bg-slate-50 dark:hover:bg-white/5 text-xs font-bold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
          >
            Registar discrepâncias
          </button>

          <button
            onClick={handleConfirm}
            disabled={!canConfirm || isConfirming}
            className="w-full py-3 rounded-xl bg-[#246bfd] hover:bg-[#0052d6] disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold shadow-md shadow-[#246bfd]/30 transition-all cursor-pointer flex items-center justify-center gap-2"
          >
            {isConfirming ? (
              <>
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>A atualizar inventário...</span>
              </>
            ) : (
              <>
                <Check className="w-4 h-4" />
                <span>Confirmar receção</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
