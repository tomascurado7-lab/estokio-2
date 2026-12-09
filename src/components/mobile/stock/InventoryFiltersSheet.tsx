import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, SlidersHorizontal, RotateCcw, Check } from 'lucide-react';
import { InventoryFilterOptions } from '../../../hooks/useInventory';
import { StockStatus } from '../../../types';

interface InventoryFiltersSheetProps {
  isOpen: boolean;
  onClose: () => void;
  filters: InventoryFilterOptions;
  onUpdateFilters: (newFilters: Partial<InventoryFilterOptions>) => void;
  onClearFilters: () => void;
  activeCount: number;
}

export const InventoryFiltersSheet: React.FC<InventoryFiltersSheetProps> = ({
  isOpen,
  onClose,
  filters,
  onUpdateFilters,
  onClearFilters,
  activeCount
}) => {
  if (!isOpen) return null;

  const categories = [
    'Todas',
    'Legumes',
    'Carnes',
    'Hortaliças',
    'Mercearia Seca',
    'Óleos & Condimentos',
    'Bebidas',
    'Laticínios'
  ];

  const suppliers = [
    'Todos',
    'Distribuidora Silva',
    'Lacticínios Sul',
    'Hortas de Maputo',
    'Cervejas de Moçambique',
    'Carnes & Mariscos Lda'
  ];

  const statuses: { value: 'todos' | StockStatus; label: string; color: string }[] = [
    { value: 'todos', label: 'Todos os estados', color: 'bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-white' },
    { value: 'critico', label: 'Crítico (Abaixo do mín)', color: 'bg-red-500/15 text-red-600 dark:text-red-400' },
    { value: 'atencao', label: 'Atenção (Até +20% do mín)', color: 'bg-amber-500/15 text-amber-600 dark:text-amber-400' },
    { value: 'normal', label: 'Normal (Confortável)', color: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' }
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
          className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-white dark:bg-[#101e36] rounded-t-[32px] p-5 pb-8 shadow-2xl border-t border-slate-200 dark:border-white/10 z-50 max-h-[88vh] overflow-y-auto text-[#121b2e] dark:text-white"
        >
          {/* Sheet Handle */}
          <div className="w-12 h-1.5 bg-slate-200 dark:bg-white/20 rounded-full mx-auto mb-4" />

          {/* Header */}
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-white/10">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-[#246bfd]/10 text-[#246bfd] flex items-center justify-center">
                <SlidersHorizontal className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold">Filtros Avançados</h3>
                  {activeCount > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-[#246bfd] text-white text-[10px] font-extrabold">
                      {activeCount}
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#555e68] dark:text-[#8ea3bf]">Refine a listagem de stock</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {activeCount > 0 && (
                <button
                  onClick={onClearFilters}
                  className="px-2.5 py-1 rounded-xl bg-slate-100 dark:bg-white/10 hover:bg-slate-200 text-xs font-bold text-slate-600 dark:text-slate-300 flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Limpar</span>
                </button>
              )}
              <button
                onClick={onClose}
                className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/20 transition-colors flex items-center justify-center text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="mt-4 space-y-4">
            {/* 1. Status Filter */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#555e68] dark:text-[#8ea3bf] mb-2">
                Estado do Stock
              </label>
              <div className="grid grid-cols-2 gap-2">
                {statuses.map((st) => {
                  const isSelected = filters.status === st.value;
                  return (
                    <button
                      key={st.value}
                      onClick={() => onUpdateFilters({ status: st.value })}
                      className={`p-2.5 rounded-xl border text-xs font-bold text-left flex items-center justify-between transition-all cursor-pointer ${
                        isSelected
                          ? 'border-[#246bfd] bg-[#246bfd]/10 text-[#246bfd] dark:text-white shadow-sm ring-1 ring-[#246bfd]'
                          : 'border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-[#555e68] dark:text-slate-300'
                      }`}
                    >
                      <span className="truncate">{st.label}</span>
                      {isSelected && <Check className="w-3.5 h-3.5 text-[#246bfd]" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Category Filter */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#555e68] dark:text-[#8ea3bf] mb-2">
                Categoria
              </label>
              <div className="flex flex-wrap gap-1.5">
                {categories.map((cat) => {
                  const isSelected = filters.category === cat;
                  return (
                    <button
                      key={cat}
                      onClick={() => onUpdateFilters({ category: cat })}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-[#246bfd] text-white shadow-sm shadow-[#246bfd]/30'
                          : 'bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. Supplier Filter */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#555e68] dark:text-[#8ea3bf] mb-2">
                Fornecedor
              </label>
              <select
                value={filters.supplier}
                onChange={(e) => onUpdateFilters({ supplier: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-[#192742] text-xs font-bold outline-none focus:border-[#246bfd]"
              >
                {suppliers.map((sup) => (
                  <option key={sup} value={sup}>
                    {sup}
                  </option>
                ))}
              </select>
            </div>

            {/* 4. Expiry Filter */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#555e68] dark:text-[#8ea3bf] mb-2">
                Validade de Lotes
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { value: 'all', label: 'Todos os prazos' },
                  { value: '3_days', label: 'Expira em 3 dias' },
                  { value: '7_days', label: 'Expira em 7 dias' }
                ].map((exp) => {
                  const isSelected = filters.expiryFilter === exp.value;
                  return (
                    <button
                      key={exp.value}
                      onClick={() => onUpdateFilters({ expiryFilter: exp.value as any })}
                      className={`p-2 rounded-xl border text-[11px] font-bold transition-all text-center cursor-pointer ${
                        isSelected
                          ? 'border-[#246bfd] bg-[#246bfd]/10 text-[#246bfd] dark:text-white ring-1 ring-[#246bfd]'
                          : 'border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {exp.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Action Button */}
            <div className="pt-2">
              <button
                onClick={onClose}
                className="w-full py-3 rounded-xl bg-[#246bfd] hover:bg-[#1d4ed8] text-white font-bold text-sm shadow-lg shadow-[#246bfd]/30 active:scale-[0.98] transition-all cursor-pointer"
              >
                Aplicar Filtros
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
