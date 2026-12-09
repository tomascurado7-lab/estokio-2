import React, { useState } from 'react';
import { Delivery, DeliveryItem } from '../../../types';
import { useApp } from '../../../context/AppContext';
import { X, Check, AlertTriangle, Thermometer, Calendar, Camera, CheckCircle2 } from 'lucide-react';

interface ItemChecklistModalProps {
  isOpen: boolean;
  onClose: () => void;
  delivery: Delivery | null;
}

export const ItemChecklistModal: React.FC<ItemChecklistModalProps> = ({ isOpen, onClose, delivery }) => {
  const { toggleDeliveryItem, showToast } = useApp();
  const [items, setItems] = useState<DeliveryItem[]>(() => delivery?.items || []);

  if (!isOpen || !delivery) return null;

  const handleToggleCheck = (itemId: string) => {
    toggleDeliveryItem(delivery.id, itemId);
    setItems((prev) =>
      prev.map((it) => (it.id === itemId ? { ...it, checked: !it.checked, received: !it.checked ? it.expected : 0 } : it))
    );
  };

  const handleUpdateReceived = (itemId: string, qty: number) => {
    setItems((prev) =>
      prev.map((it) => {
        if (it.id !== itemId) return it;
        const validQty = Math.max(0, qty);
        return {
          ...it,
          received: validQty,
          checked: validQty > 0
        };
      })
    );
  };

  const checkedCount = items.filter((it) => it.checked).length;
  const totalCount = items.length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white dark:bg-[#142036] w-full max-w-3xl rounded-2xl shadow-2xl border border-slate-200 dark:border-white/10 overflow-hidden animate-in fade-in zoom-in-95 my-8">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-50 dark:bg-white/5 border-b border-slate-200/80 dark:border-white/10 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-[#121b2e] dark:text-white">
                Conferência de Itens da Guia {delivery.guideNumber}
              </h2>
              <span className="text-xs px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300 font-bold">
                {checkedCount} de {totalCount} conferidos
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Fornecedor: {delivery.supplier} • Transporte: {delivery.vehicle}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Items List */}
        <div className="p-6 space-y-3 max-h-[75vh] overflow-y-auto custom-scroll">
          {items.map((item) => {
            const hasDiscrepancy = item.checked && item.received !== item.expected;
            return (
              <div
                key={item.id}
                className={`p-3.5 rounded-2xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  item.checked
                    ? hasDiscrepancy
                      ? 'bg-rose-50/70 dark:bg-rose-950/20 border-rose-300 dark:border-rose-800/40'
                      : 'bg-emerald-50/70 dark:bg-emerald-950/20 border-emerald-300 dark:border-emerald-800/40'
                    : 'bg-slate-50 dark:bg-white/5 border-slate-200 dark:border-white/10'
                }`}
              >
                {/* Checkbox and Name */}
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => handleToggleCheck(item.id)}
                    className={`w-6 h-6 rounded-lg flex items-center justify-center font-bold text-xs transition-colors cursor-pointer ${
                      item.checked
                        ? 'bg-[#246bfd] text-white shadow-xs'
                        : 'border-2 border-slate-300 dark:border-white/20 hover:border-[#246bfd]'
                    }`}
                  >
                    {item.checked && <Check className="w-4 h-4" />}
                  </button>

                  <div>
                    <span className="font-bold text-xs text-[#121b2e] dark:text-white block">
                      {item.name}
                    </span>
                    <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      <span>{item.category}</span>
                      <span>•</span>
                      <span>Previsto: {item.expected} {item.unit}</span>
                      {item.batchExpiry && (
                        <>
                          <span>•</span>
                          <span className="flex items-center gap-0.5 text-amber-600 dark:text-amber-400 font-semibold">
                            <Calendar className="w-3 h-3" />
                            {item.batchExpiry}
                          </span>
                        </>
                      )}
                      {item.temperature && (
                        <>
                          <span>•</span>
                          <span className="flex items-center gap-0.5 text-blue-600 dark:text-blue-400 font-semibold">
                            <Thermometer className="w-3 h-3" />
                            {item.temperature}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Right: Quantity Stepper */}
                <div className="flex items-center gap-3 self-end sm:self-center">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs text-slate-500 font-semibold">Recebido:</span>
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      value={item.received}
                      onChange={(e) => handleUpdateReceived(item.id, parseFloat(e.target.value) || 0)}
                      className="w-16 px-2 py-1 bg-white dark:bg-[#101b2f] border border-slate-200 dark:border-white/10 rounded-lg text-xs font-mono font-bold text-right text-[#121b2e] dark:text-white focus:outline-none focus:border-[#246bfd]"
                    />
                    <span className="text-xs font-semibold text-slate-500">{item.unit}</span>
                  </div>

                  {item.checked && (
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        hasDiscrepancy
                          ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                          : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                      }`}
                    >
                      {hasDiscrepancy ? 'Divergência' : 'Conforme'}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-slate-50 dark:bg-white/5 border-t border-slate-200 dark:border-white/10 flex items-center justify-between">
          <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
            Todos os itens conferidos atualizarão o inventário central automaticamente.
          </span>
          <button
            onClick={onClose}
            className="px-5 py-2 bg-[#246bfd] hover:bg-[#0052d6] text-white text-xs font-bold rounded-xl transition-all shadow-xs cursor-pointer"
          >
            Concluir Verificação
          </button>
        </div>
      </div>
    </div>
  );
};
