import React, { useState, useRef, useEffect } from 'react';
import { InventoryFilterState } from '../../../hooks/useInventoryTable';
import { SlidersHorizontal, X, RotateCcw, Check } from 'lucide-react';
import { StockStatus } from '../../../types';

interface InventoryFilterPopoverProps {
  filters: InventoryFilterState;
  setFilters: React.Dispatch<React.SetStateAction<InventoryFilterState>>;
  activeFiltersCount: number;
  clearFilters: () => void;
  categories: string[];
  suppliers: string[];
}

export const InventoryFilterPopover: React.FC<InventoryFilterPopoverProps> = ({
  filters,
  setFilters,
  activeFiltersCount,
  clearFilters,
  categories,
  suppliers
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);

  // Close when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const handleStatusChange = (status: 'todos' | StockStatus) => {
    setFilters((prev: InventoryFilterState) => ({ ...prev, status }));
  };

  const handleExpiryChange = (expiryFilter: InventoryFilterState['expiryFilter']) => {
    setFilters((prev: InventoryFilterState) => ({ ...prev, expiryFilter }));
  };

  return (
    <div className="relative inline-block" ref={popoverRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-[13px] font-semibold transition-all cursor-pointer ${
          activeFiltersCount > 0
            ? 'bg-[#246bfd]/10 border-[#246bfd] text-[#0052d6] dark:text-[#508aff] dark:border-[#246bfd]/60 shadow-xs'
            : 'bg-white dark:bg-[#121f35] border-[#c2c6d8]/60 dark:border-white/10 text-[#4d5f7b] dark:text-slate-300 hover:bg-[#f1f3ff] dark:hover:bg-white/5'
        }`}
        title="Filtros avançados de inventário"
      >
        <SlidersHorizontal className="w-4 h-4" />
        <span>Filtros</span>
        {activeFiltersCount > 0 && (
          <span className="w-5 h-5 rounded-full bg-[#246bfd] text-white text-[11px] font-bold flex items-center justify-center">
            {activeFiltersCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-84 sm:w-96 bg-white dark:bg-[#16233b] border border-[#c2c6d8]/60 dark:border-white/15 rounded-2xl shadow-xl z-50 p-5 space-y-4 animate-in fade-in zoom-in-95">
          {/* Header */}
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-white/10">
            <div className="flex items-center gap-2">
              <span className="font-bold text-[15px] text-[#121b2e] dark:text-white">Filtros de Stock</span>
              {activeFiltersCount > 0 && (
                <span className="text-xs text-[#246bfd] font-semibold">({activeFiltersCount} ativos)</span>
              )}
            </div>
            <div className="flex items-center gap-2">
              {activeFiltersCount > 0 && (
                <button
                  onClick={clearFilters}
                  className="text-xs font-semibold text-rose-500 hover:text-rose-600 flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  Limpar
                </button>
              )}
              <button
                onClick={() => setIsOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Status Filter */}
          <div>
            <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
              Estado de Stock
            </label>
            <div className="grid grid-cols-4 gap-1.5 p-1 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200/60 dark:border-white/5">
              {(['todos', 'normal', 'atencao', 'critico'] as const).map((st) => {
                const isActive = filters.status === st;
                const labels: Record<string, string> = {
                  todos: 'Todos',
                  normal: 'Normal',
                  atencao: 'Atenção',
                  critico: 'Crítico'
                };
                return (
                  <button
                    key={st}
                    onClick={() => handleStatusChange(st)}
                    className={`py-1.5 text-xs font-bold rounded-lg transition-all capitalize cursor-pointer ${
                      isActive
                        ? st === 'critico'
                          ? 'bg-rose-500 text-white shadow-xs'
                          : st === 'atencao'
                          ? 'bg-amber-500 text-white shadow-xs'
                          : st === 'normal'
                          ? 'bg-emerald-500 text-white shadow-xs'
                          : 'bg-[#246bfd] text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-white/10'
                    }`}
                  >
                    {labels[st]}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Category Dropdown */}
          <div>
            <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
              Categoria
            </label>
            <select
              value={filters.category}
              onChange={(e) => setFilters((prev: InventoryFilterState) => ({ ...prev, category: e.target.value }))}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-white/10 rounded-xl text-xs font-semibold text-[#121b2e] dark:text-white focus:outline-none focus:border-[#246bfd]"
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {/* Supplier Dropdown */}
          <div>
            <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
              Fornecedor
            </label>
            <select
              value={filters.supplier}
              onChange={(e) => setFilters((prev: InventoryFilterState) => ({ ...prev, supplier: e.target.value }))}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-white/10 rounded-xl text-xs font-semibold text-[#121b2e] dark:text-white focus:outline-none focus:border-[#246bfd]"
            >
              {suppliers.map((sup) => (
                <option key={sup} value={sup}>
                  {sup}
                </option>
              ))}
            </select>
          </div>

          {/* Expiry Filter Pills */}
          <div>
            <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
              Validade / Vencimento
            </label>
            <div className="flex flex-wrap gap-1.5">
              {[
                { id: 'todos', label: 'Todas as validades' },
                { id: '3_dias', label: '≤ 3 dias' },
                { id: '7_dias', label: '≤ 7 dias' },
                { id: '30_dias', label: '≤ 30 dias' },
                { id: 'expirados', label: 'Expirados' }
              ].map((item) => {
                const isActive = filters.expiryFilter === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleExpiryChange(item.id as any)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-lg border transition-all cursor-pointer ${
                      isActive
                        ? 'bg-[#246bfd] border-[#246bfd] text-white font-bold shadow-2xs'
                        : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quantity Range */}
          <div>
            <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
              Intervalo de Quantidade
            </label>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                placeholder="Mínimo"
                value={filters.minQuantity}
                onChange={(e) => setFilters((prev: InventoryFilterState) => ({ ...prev, minQuantity: e.target.value }))}
                className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-white/10 rounded-xl text-xs text-[#121b2e] dark:text-white focus:outline-none focus:border-[#246bfd]"
              />
              <input
                type="number"
                placeholder="Máximo"
                value={filters.maxQuantity}
                onChange={(e) => setFilters((prev: InventoryFilterState) => ({ ...prev, maxQuantity: e.target.value }))}
                className="w-full px-3 py-1.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-white/10 rounded-xl text-xs text-[#121b2e] dark:text-white focus:outline-none focus:border-[#246bfd]"
              />
            </div>
          </div>

          {/* Footer Action */}
          <div className="pt-2 border-t border-slate-100 dark:border-white/10 flex justify-end">
            <button
              onClick={() => setIsOpen(false)}
              className="px-4 py-2 bg-[#246bfd] hover:bg-[#0052d6] text-white text-xs font-bold rounded-xl transition-all shadow-xs cursor-pointer"
            >
              Concluído
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
