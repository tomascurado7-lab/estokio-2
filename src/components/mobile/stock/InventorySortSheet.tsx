import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, ArrowUpDown, Check, ArrowUp, ArrowDown } from 'lucide-react';
import { InventorySortField, SortDirection } from '../../../hooks/useInventory';

interface InventorySortSheetProps {
  isOpen: boolean;
  onClose: () => void;
  sortField: InventorySortField;
  onSelectSortField: (field: InventorySortField) => void;
  sortDirection: SortDirection;
  onToggleSortDirection: () => void;
}

export const InventorySortSheet: React.FC<InventorySortSheetProps> = ({
  isOpen,
  onClose,
  sortField,
  onSelectSortField,
  sortDirection,
  onToggleSortDirection
}) => {
  if (!isOpen) return null;

  const sortOptions: { field: InventorySortField; label: string; desc: string }[] = [
    { field: 'name', label: 'Nome do Produto', desc: 'Ordem alfabética (A-Z)' },
    { field: 'stock', label: 'Quantidade em Stock', desc: 'Menor ou maior volume disponível' },
    { field: 'status', label: 'Estado de Gravidade', desc: 'Críticos e em Atenção primeiro' },
    { field: 'expiry', label: 'Validade mais próxima', desc: 'Produtos com lotes a expirar brevemente' },
    { field: 'value', label: 'Valor Total em Stock (MT)', desc: 'Preço unitário × quantidade' }
  ];

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 overflow-hidden">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-[#061022]/70 backdrop-blur-sm"
        />

        {/* Bottom Sheet */}
        <motion.div
          initial={{ y: '100%' }}
          animate={{ y: 0 }}
          exit={{ y: '100%' }}
          transition={{ type: 'spring', damping: 26, stiffness: 280 }}
          className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-white dark:bg-[#101e36] rounded-t-[32px] p-5 pb-8 shadow-2xl border-t border-slate-200 dark:border-white/10 z-50 text-[#121b2e] dark:text-white"
        >
          {/* Sheet Handle */}
          <div className="w-12 h-1.5 bg-slate-200 dark:bg-white/20 rounded-full mx-auto mb-4" />

          {/* Header */}
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-white/10">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-[#246bfd]/10 text-[#246bfd] flex items-center justify-center">
                <ArrowUpDown className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-base font-bold">Ordenar Inventário</h3>
                <p className="text-xs text-[#555e68] dark:text-[#8ea3bf]">Escolha o critério de visualização</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/20 transition-colors flex items-center justify-center text-slate-500"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Direction Toggle */}
          <div className="mt-3 flex items-center justify-between p-2.5 bg-slate-50 dark:bg-white/5 rounded-2xl border border-slate-200 dark:border-white/10">
            <span className="text-xs font-semibold text-[#555e68] dark:text-[#8ea3bf]">Sentido da ordenação:</span>
            <button
              onClick={onToggleSortDirection}
              className="px-3 py-1.5 rounded-xl bg-white dark:bg-white/10 border border-slate-200 dark:border-white/10 text-xs font-bold text-[#246bfd] flex items-center gap-1.5 shadow-sm active:scale-95 transition-all cursor-pointer"
            >
              {sortDirection === 'asc' ? (
                <>
                  <ArrowUp className="w-3.5 h-3.5" />
                  <span>Crescente (A → Z / Menor)</span>
                </>
              ) : (
                <>
                  <ArrowDown className="w-3.5 h-3.5" />
                  <span>Decrescente (Z → A / Maior)</span>
                </>
              )}
            </button>
          </div>

          {/* Sort Options List */}
          <div className="mt-4 space-y-2">
            {sortOptions.map((opt) => {
              const isSelected = sortField === opt.field;
              return (
                <button
                  key={opt.field}
                  onClick={() => {
                    onSelectSortField(opt.field);
                    onClose();
                  }}
                  className={`w-full p-3.5 rounded-2xl border text-left flex items-center justify-between transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#246bfd]/10 border-[#246bfd] text-[#246bfd] dark:text-white shadow-sm'
                      : 'bg-slate-50 dark:bg-white/5 border-slate-200 dark:border-white/10 hover:border-slate-300 text-[#121b2e] dark:text-white'
                  }`}
                >
                  <div>
                    <h4 className="text-sm font-bold">{opt.label}</h4>
                    <p className="text-xs text-[#555e68] dark:text-[#8ea3bf] mt-0.5">{opt.desc}</p>
                  </div>
                  {isSelected && (
                    <div className="w-6 h-6 rounded-full bg-[#246bfd] text-white flex items-center justify-center flex-shrink-0">
                      <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
