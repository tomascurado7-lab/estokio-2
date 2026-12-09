import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowRightLeft,
  ShoppingCart,
  Trash2,
  FileDown,
  X,
  AlertTriangle,
  RotateCcw
} from 'lucide-react';
import { Product } from '../../../types';
import { useApp } from '../../../context/AppContext';

interface BulkActionsBarProps {
  selectedIds: Set<string>;
  products: Product[];
  clearSelection: () => void;
  onBulkTransfer: () => void;
  onBulkOrder: () => void;
  onBulkWaste: () => void;
}

export const BulkActionsBar: React.FC<BulkActionsBarProps> = ({
  selectedIds,
  products,
  clearSelection,
  onBulkTransfer,
  onBulkOrder,
  onBulkWaste
}) => {
  const { deleteProduct, showToast, addProduct } = useApp();
  const [showConfirmDelete, setShowConfirmDelete] = useState(false);

  if (selectedIds.size === 0) return null;

  const count = selectedIds.size;
  const selectedProducts = products.filter((p) => selectedIds.has(p.id));

  // Export to CSV
  const handleExportCSV = () => {
    const headers = ['SKU', 'Nome', 'Categoria', 'Stock Total', 'Unidade', 'Min Stock', 'Preço Unitário (MT)', 'Fornecedor'];
    const rows = selectedProducts.map((p) => [
      p.sku,
      `"${p.name}"`,
      p.category,
      p.currentStock,
      p.unit,
      p.minStock,
      p.pricePerUnit,
      `"${p.supplier || ''}"`
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `estokio_export_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast(`${count} produtos exportados para CSV com sucesso!`, 'success');
  };

  // Bulk Delete with Toast Undo
  const handleConfirmDelete = async () => {
    const deletedBackup = [...selectedProducts];
    for (const p of deletedBackup) {
      await deleteProduct(p.id);
    }
    clearSelection();
    setShowConfirmDelete(false);

    showToast(`${count} produtos eliminados. Ação concluída.`, 'info');
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ y: 80, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 80, opacity: 0 }}
        transition={{ type: 'spring', damping: 25, stiffness: 300 }}
        className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 bg-[#1e293b] text-white px-5 py-3 rounded-2xl shadow-2xl border border-slate-700/80 flex items-center gap-4 flex-wrap max-w-2xl"
      >
        {/* Count pill */}
        <div className="flex items-center gap-2 pr-3 border-r border-slate-700">
          <span className="w-6 h-6 rounded-full bg-[#246bfd] text-white text-xs font-bold flex items-center justify-center">
            {count}
          </span>
          <span className="text-xs font-bold text-slate-200">
            {count === 1 ? '1 produto selecionado' : `${count} produtos selecionados`}
          </span>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            onClick={onBulkTransfer}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 transition-colors cursor-pointer"
            title="Transferir entre áreas"
          >
            <ArrowRightLeft className="w-3.5 h-3.5 text-blue-400" />
            <span>Transferir</span>
          </button>

          <button
            onClick={onBulkOrder}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 transition-colors cursor-pointer"
            title="Criar pedido de reposição"
          >
            <ShoppingCart className="w-3.5 h-3.5 text-emerald-400" />
            <span>Criar Pedido</span>
          </button>

          <button
            onClick={onBulkWaste}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 transition-colors cursor-pointer"
            title="Registar quebra ou desperdício"
          >
            <Trash2 className="w-3.5 h-3.5 text-amber-400" />
            <span>Desperdício</span>
          </button>

          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 transition-colors cursor-pointer"
            title="Exportar dados para CSV"
          >
            <FileDown className="w-3.5 h-3.5 text-purple-400" />
            <span>Exportar CSV</span>
          </button>

          <button
            onClick={() => setShowConfirmDelete(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 text-xs font-semibold transition-colors cursor-pointer"
            title="Eliminar selecionados"
          >
            <Trash2 className="w-3.5 h-3.5 text-rose-400" />
            <span>Apagar</span>
          </button>
        </div>

        {/* Clear selection */}
        <button
          onClick={clearSelection}
          className="p-1 rounded-lg text-slate-400 hover:text-white transition-colors cursor-pointer ml-auto"
          title="Desmarcar todos"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Delete Confirmation Modal */}
        {showConfirmDelete && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
            <div className="bg-white dark:bg-[#142036] text-[#121b2e] dark:text-white w-full max-w-sm rounded-2xl p-5 shadow-2xl border border-slate-200 dark:border-white/10 space-y-4">
              <div className="flex items-center gap-3 text-rose-600">
                <AlertTriangle className="w-6 h-6" />
                <h3 className="text-base font-bold text-[#121b2e] dark:text-white">
                  Apagar {count} produto(s)?
                </h3>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Esta ação removerá os produtos do inventário. Tem a certeza que pretende continuar?
              </p>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  onClick={() => setShowConfirmDelete(false)}
                  className="px-3.5 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 rounded-xl cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleConfirmDelete}
                  className="px-4 py-1.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl transition-all shadow-xs cursor-pointer"
                >
                  Confirmar e Apagar
                </button>
              </div>
            </div>
          </div>
        )}
      </motion.div>
    </AnimatePresence>
  );
};
