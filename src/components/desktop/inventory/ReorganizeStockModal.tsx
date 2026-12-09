import React, { useState, useEffect } from 'react';
import { useApp } from '../../../context/AppContext';
import { X, ArrowRightLeft, Check, AlertTriangle } from 'lucide-react';
import { Product } from '../../../types';

interface ReorganizeStockModalProps {
  isOpen: boolean;
  onClose: () => void;
  product: Product | null;
}

export const ReorganizeStockModal: React.FC<ReorganizeStockModalProps> = ({
  isOpen,
  onClose,
  product
}) => {
  const { editProduct, setSelectedProduct, showToast } = useApp();

  const [cozinha, setCozinha] = useState('0');
  const [bar, setBar] = useState('0');
  const [armazem, setArmazem] = useState('0');

  useEffect(() => {
    if (product) {
      const getQty = (area: string) => {
        const item = product.areaDistribution?.find((a) => a.area === area);
        if (item !== undefined) return item.quantity;
        return product.location === area ? product.currentStock : 0;
      };

      setCozinha(String(getQty('Cozinha')));
      setBar(String(getQty('Bar')));
      setArmazem(String(getQty('Armazém')));
    }
  }, [product]);

  if (!isOpen || !product) return null;

  const totalStock = product.currentStock;
  const cVal = parseFloat(cozinha) || 0;
  const bVal = parseFloat(bar) || 0;
  const aVal = parseFloat(armazem) || 0;
  const currentSum = parseFloat((cVal + bVal + aVal).toFixed(2));
  const difference = parseFloat((currentSum - totalStock).toFixed(2));
  const isBalanced = Math.abs(difference) < 0.01;

  const handleSave = async () => {
    if (!isBalanced) return;

    const newDist = [
      { area: 'Cozinha' as const, quantity: cVal },
      { area: 'Bar' as const, quantity: bVal },
      { area: 'Armazém' as const, quantity: aVal }
    ];

    const timestamp =
      'Hoje, ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const newMovement = {
      id: `mov-${Date.now()}`,
      type: 'transferencia' as const,
      title: 'Reorganização física entre áreas',
      time: timestamp,
      amount: 0,
      unit: product.unit,
      location: 'Cozinha / Bar / Armazém'
    };

    const updatedProduct: Product = {
      ...product,
      areaDistribution: newDist,
      movements: [newMovement, ...(product.movements || [])]
    };

    await editProduct(product.id, {
      areaDistribution: newDist,
      movements: updatedProduct.movements
    });
    setSelectedProduct(updatedProduct);
    showToast(`Distribuição de "${product.name}" reorganizada com sucesso!`, 'success');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white dark:bg-[#142036] w-full max-w-lg rounded-2xl shadow-2xl border border-[#c2c6d8]/60 dark:border-white/10 overflow-hidden animate-in fade-in zoom-in-95 my-8">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-50 dark:bg-white/5 border-b border-slate-200/80 dark:border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#246bfd] text-white flex items-center justify-center shadow-xs">
              <ArrowRightLeft className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#121b2e] dark:text-white">
                Reorganizar Existências
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Redistribua o stock de {product.name} entre as 3 áreas operacionais
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-5">
          {/* Total Stock Banner */}
          <div className="p-4 rounded-xl bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800/40 flex items-center justify-between">
            <div>
              <span className="text-xs text-blue-800 dark:text-blue-300 font-semibold block">
                Stock Total em Existência
              </span>
              <span className="text-xl font-black text-blue-950 dark:text-white">
                {totalStock} {product.unit}
              </span>
            </div>
            <div className="text-right">
              <span className="text-xs text-slate-500 dark:text-slate-400 block font-semibold">
                Soma Atual
              </span>
              <span
                className={`text-xl font-black ${
                  isBalanced ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'
                }`}
              >
                {currentSum} {product.unit}
              </span>
            </div>
          </div>

          {!isBalanced && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/40 flex items-center gap-2.5 text-xs text-rose-700 dark:text-rose-300 font-medium">
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-500" />
              <span>
                A soma das áreas difere em <b>{difference > 0 ? `+${difference}` : difference} {product.unit}</b>. Ajuste as quantidades para perfazer exatamente {totalStock} {product.unit}.
              </span>
            </div>
          )}

          {/* Area inputs */}
          <div className="space-y-3">
            {/* Cozinha */}
            <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/70 dark:border-white/10">
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-[#246bfd] text-xl">soup_kitchen</span>
                <div>
                  <span className="text-xs font-bold text-[#121b2e] dark:text-white block">Cozinha</span>
                  <span className="text-[11px] text-slate-400">Preparação e linha quente</span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  value={cozinha}
                  onChange={(e) => setCozinha(e.target.value)}
                  className="w-24 px-3 py-1.5 text-right font-mono font-bold text-sm bg-white dark:bg-[#101b2f] border border-slate-300 dark:border-white/10 rounded-lg text-[#121b2e] dark:text-white focus:outline-none focus:border-[#246bfd]"
                />
                <span className="text-xs text-slate-500 font-semibold w-6">{product.unit}</span>
              </div>
            </div>

            {/* Bar */}
            <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/70 dark:border-white/10">
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-[#246bfd] text-xl">local_bar</span>
                <div>
                  <span className="text-xs font-bold text-[#121b2e] dark:text-white block">Bar</span>
                  <span className="text-[11px] text-slate-400">Balcão e refrigeração</span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  value={bar}
                  onChange={(e) => setBar(e.target.value)}
                  className="w-24 px-3 py-1.5 text-right font-mono font-bold text-sm bg-white dark:bg-[#101b2f] border border-slate-300 dark:border-white/10 rounded-lg text-[#121b2e] dark:text-white focus:outline-none focus:border-[#246bfd]"
                />
                <span className="text-xs text-slate-500 font-semibold w-6">{product.unit}</span>
              </div>
            </div>

            {/* Armazém */}
            <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/70 dark:border-white/10">
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-[#246bfd] text-xl">warehouse</span>
                <div>
                  <span className="text-xs font-bold text-[#121b2e] dark:text-white block">Armazém</span>
                  <span className="text-[11px] text-slate-400">Stock central e despensa</span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  value={armazem}
                  onChange={(e) => setArmazem(e.target.value)}
                  className="w-24 px-3 py-1.5 text-right font-mono font-bold text-sm bg-white dark:bg-[#101b2f] border border-slate-300 dark:border-white/10 rounded-lg text-[#121b2e] dark:text-white focus:outline-none focus:border-[#246bfd]"
                />
                <span className="text-xs text-slate-500 font-semibold w-6">{product.unit}</span>
              </div>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="pt-3 border-t border-slate-200 dark:border-white/10 flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                // Auto-balance remaining into Armazém
                const targetArmazem = Math.max(0, totalStock - cVal - bVal);
                setArmazem(String(parseFloat(targetArmazem.toFixed(2))));
              }}
              className="text-xs font-semibold text-[#246bfd] hover:underline cursor-pointer"
            >
              Ajustar saldo no Armazém
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={!isBalanced}
                className="px-5 py-2.5 bg-[#246bfd] hover:bg-[#0052d6] disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold rounded-xl transition-all shadow-md shadow-[#246bfd]/25 cursor-pointer flex items-center gap-1.5"
              >
                <Check className="w-4 h-4" />
                <span>Confirmar Distribuição</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
