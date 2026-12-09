import React, { useState, useRef, useEffect } from 'react';
import { ReceivingFilters } from '../../../hooks/useReceivingTable';
import { SlidersHorizontal, X, RotateCcw, Check } from 'lucide-react';

interface ReceptionFilterPopoverProps {
  filters: ReceivingFilters;
  setFilters: React.Dispatch<React.SetStateAction<ReceivingFilters>>;
  suppliers: string[];
  activeFiltersCount: number;
  clearFilters: () => void;
}

export const ReceptionFilterPopover: React.FC<ReceptionFilterPopoverProps> = ({
  filters,
  setFilters,
  suppliers,
  activeFiltersCount,
  clearFilters
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  return (
    <div className="relative inline-block" ref={popoverRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-[13px] font-semibold transition-all cursor-pointer ${
          activeFiltersCount > 0
            ? 'bg-[#246bfd]/10 border-[#246bfd] text-[#0052d6] dark:text-[#508aff] shadow-xs'
            : 'bg-white dark:bg-[#121f35] border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5'
        }`}
        title="Filtrar receções e compras"
      >
        <SlidersHorizontal className="w-4 h-4" />
        <span>Filtrar</span>
        {activeFiltersCount > 0 && (
          <span className="w-5 h-5 rounded-full bg-[#246bfd] text-white text-[11px] font-bold flex items-center justify-center">
            {activeFiltersCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-84 sm:w-96 bg-white dark:bg-[#16233b] border border-slate-200 dark:border-white/15 rounded-2xl shadow-xl z-50 p-5 space-y-4 animate-in fade-in zoom-in-95">
          {/* Header */}
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-white/10">
            <span className="font-bold text-[15px] text-[#121b2e] dark:text-white">Filtros de Receção</span>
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

          {/* Supplier */}
          <div>
            <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
              Fornecedor
            </label>
            <select
              value={filters.supplier}
              onChange={(e) => setFilters((prev: ReceivingFilters) => ({ ...prev, supplier: e.target.value }))}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-white/10 rounded-xl text-xs font-semibold text-[#121b2e] dark:text-white focus:outline-none focus:border-[#246bfd]"
            >
              {suppliers.map((sup) => (
                <option key={sup} value={sup}>
                  {sup}
                </option>
              ))}
            </select>
          </div>

          {/* Status buttons */}
          <div>
            <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
              Estado da Entrega
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {[
                { id: 'todos', label: 'Todos' },
                { id: 'em_conferencia', label: 'Em conferência' },
                { id: 'agendada', label: 'Agendada' },
                { id: 'concluida', label: 'Concluída' },
                { id: 'com_discrepancia', label: 'Com discrepância' }
              ].map((st) => (
                <button
                  key={st.id}
                  onClick={() => setFilters((prev: ReceivingFilters) => ({ ...prev, status: st.id }))}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all text-left cursor-pointer ${
                    filters.status === st.id
                      ? 'bg-[#246bfd] text-white shadow-2xs'
                      : 'bg-slate-50 dark:bg-white/5 border border-slate-200/60 dark:border-white/5 text-slate-700 dark:text-slate-300 hover:bg-slate-100'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>

          {/* Discrepancies Only Checkbox */}
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/60 dark:border-white/5">
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={filters.discrepanciesOnly}
                onChange={(e) =>
                  setFilters((prev: ReceivingFilters) => ({ ...prev, discrepanciesOnly: e.target.checked }))
                }
                className="w-4 h-4 rounded text-[#246bfd] focus:ring-[#246bfd] border-slate-300 dark:border-white/20"
              />
              <span className="text-xs font-bold text-[#121b2e] dark:text-white">
                Mostrar apenas entregas com discrepâncias
              </span>
            </label>
          </div>

          {/* Destination Location */}
          <div>
            <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
              Local de Descarga
            </label>
            <select
              value={filters.destinationLocation}
              onChange={(e) => setFilters((prev: ReceivingFilters) => ({ ...prev, destinationLocation: e.target.value }))}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-white/10 rounded-xl text-xs font-semibold text-[#121b2e] dark:text-white focus:outline-none focus:border-[#246bfd]"
            >
              <option value="Todas">Todas as áreas</option>
              <option value="Armazém Central">Armazém Central</option>
              <option value="Cozinha Central">Cozinha Central</option>
              <option value="Bar Balcão">Bar Balcão</option>
            </select>
          </div>

          {/* Done Button */}
          <div className="pt-2 border-t border-slate-100 dark:border-white/10 flex justify-end">
            <button
              onClick={() => setIsOpen(false)}
              className="px-4 py-2 bg-[#246bfd] hover:bg-[#0052d6] text-white text-xs font-bold rounded-xl transition-all shadow-xs cursor-pointer"
            >
              Aplicar Filtros
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
