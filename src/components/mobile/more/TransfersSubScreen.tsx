import React, { useState } from 'react';
import { motion } from 'motion/react';
import { useApp } from '../../../context/AppContext';
import { useTransfers } from '../../../hooks/useTransfers';
import { 
  ArrowLeft, 
  ArrowRightLeft, 
  CheckCircle2, 
  Clock, 
  MapPin, 
  Layers, 
  AlertCircle 
} from 'lucide-react';

interface TransfersSubScreenProps {
  onBack: () => void;
  showToast: (msg: string, type?: 'success' | 'info' | 'warning' | 'error') => void;
  embedded?: boolean;
}

export const TransfersSubScreen: React.FC<TransfersSubScreenProps> = ({ onBack, showToast, embedded = false }) => {
  const { products, transferStock } = useApp();
  const { transfers, recordTransfer } = useTransfers();

  const [fromArea, setFromArea] = useState<'Cozinha' | 'Bar' | 'Armazém'>('Armazém');
  const [toArea, setToArea] = useState<'Cozinha' | 'Bar' | 'Armazém'>('Cozinha');
  const [selectedProdId, setSelectedProdId] = useState(products[0]?.id || '');
  const [quantity, setQuantity] = useState('2');
  const [reason, setReason] = useState('Reposição de turno');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const selectedProduct = products.find(p => p.id === selectedProdId) || products[0];

  // Calculate available stock in selected area
  const areaDist = selectedProduct?.areaDistribution?.find(a => a.area === fromArea);
  const availableInArea = areaDist ? areaDist.quantity : (selectedProduct?.location === fromArea ? selectedProduct.currentStock : 0);

  const handleTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct) return;
    const qtyNum = parseFloat(quantity);
    if (isNaN(qtyNum) || qtyNum <= 0) {
      showToast('Insira uma quantidade válida.', 'warning');
      return;
    }

    if (fromArea === toArea) {
      showToast('A origem e o destino têm de ser diferentes.', 'warning');
      return;
    }

    setIsSubmitting(true);
    try {
      await transferStock(selectedProduct.id, fromArea, toArea, qtyNum);
      recordTransfer({
        productId: selectedProduct.id,
        productName: selectedProduct.name,
        fromArea,
        toArea,
        quantity: qtyNum,
        unit: selectedProduct.unit,
        responsible: 'Chef Rafael',
        reason
      });
      showToast(`Transferência de ${qtyNum} ${selectedProduct.unit} de ${selectedProduct.name} concluída!`, 'success');
      setQuantity('1');
    } catch (err: any) {
      showToast('Erro ao processar transferência.', 'error');
    } finally {
      setIsSubmitting(false);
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
        <div className="bg-white dark:bg-[#101b2f] rounded-2xl p-4 sm:p-5 border border-[#E7ECF3] dark:border-white/10">
          <h2 className="text-base sm:text-lg font-bold leading-tight">Transferências Internas</h2>
          <p className="text-xs text-[#4d5f7b] dark:text-[#8ea3bf] mt-0.5">
            Movimentação entre Cozinha, Bar e Armazém Central
          </p>
        </div>
      ) : (
        <header className="sticky top-0 z-30 bg-white/95 dark:bg-[#101b2f]/95 backdrop-blur-md px-4 py-3.5 shadow-sm border-b border-[#E7ECF3] dark:border-white/10 flex items-center gap-3">
          <button
            onClick={onBack}
            className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-white/10 flex items-center justify-center text-[#121b2e] dark:text-white hover:bg-slate-200 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-base font-bold leading-tight">Transferências Internas</h1>
            <p className="text-[11px] text-[#4d5f7b] dark:text-[#8ea3bf]">
              Entre Cozinha, Bar e Armazém
            </p>
          </div>
        </header>
      )}

      <main className={embedded ? 'grid grid-cols-1 xl:grid-cols-12 gap-5 items-start w-full' : 'p-4 space-y-4 max-w-lg mx-auto'}>
        {/* Create Transfer Card */}
        <div className={`${embedded ? 'xl:col-span-5 ' : ''}bg-white dark:bg-[#121f35] rounded-2xl border border-[#E7ECF3] dark:border-white/10 p-4 sm:p-5 shadow-sm space-y-4`}>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[#246bfd]/10 text-[#246bfd] flex items-center justify-center">
              <ArrowRightLeft className="w-4 h-4" />
            </div>
            <h2 className="text-sm font-bold">Nova Movimentação de Stock</h2>
          </div>

          <form onSubmit={handleTransfer} className="space-y-3.5">
            {/* Origin & Destination */}
            <div className="grid grid-cols-2 gap-3 bg-slate-50 dark:bg-white/5 p-3 rounded-xl border border-slate-200 dark:border-white/5">
              <div>
                <label className="block text-[10px] font-bold text-[#4d5f7b] dark:text-[#8ea3bf] uppercase mb-1">
                  Origem
                </label>
                <select
                  value={fromArea}
                  onChange={(e) => {
                    const val = e.target.value as any;
                    setFromArea(val);
                    if (val === toArea) {
                      setToArea(val === 'Cozinha' ? 'Armazém' : 'Cozinha');
                    }
                  }}
                  className="w-full px-2.5 py-2 bg-white dark:bg-[#182744] rounded-lg border border-slate-200 dark:border-white/10 text-xs font-semibold focus:outline-none focus:border-[#246bfd]"
                >
                  <option value="Armazém">Armazém</option>
                  <option value="Cozinha">Cozinha</option>
                  <option value="Bar">Bar</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-[#4d5f7b] dark:text-[#8ea3bf] uppercase mb-1">
                  Destino
                </label>
                <select
                  value={toArea}
                  onChange={(e) => setToArea(e.target.value as any)}
                  className="w-full px-2.5 py-2 bg-white dark:bg-[#182744] rounded-lg border border-slate-200 dark:border-white/10 text-xs font-semibold focus:outline-none focus:border-[#246bfd]"
                >
                  {['Cozinha', 'Bar', 'Armazém'].filter(a => a !== fromArea).map(a => (
                    <option key={a} value={a}>{a}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Product Picker */}
            <div>
              <label className="block text-[11px] font-bold text-[#4d5f7b] dark:text-[#8ea3bf] uppercase mb-1">
                Produto a Transferir
              </label>
              <select
                value={selectedProdId}
                onChange={(e) => setSelectedProdId(e.target.value)}
                className="w-full px-3 py-2.5 bg-slate-50 dark:bg-white/5 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-medium focus:outline-none focus:border-[#246bfd]"
              >
                {products.map(p => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.currentStock} {p.unit} total)
                  </option>
                ))}
              </select>
            </div>

            {/* Quantity and stock in origin info */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] font-bold text-[#4d5f7b] dark:text-[#8ea3bf] uppercase">
                  Quantidade a Mover
                </label>
                <span className="text-[11px] text-[#246bfd] font-semibold">
                  Disponível em {fromArea}: {availableInArea} {selectedProduct?.unit}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  step="any"
                  min="0.1"
                  required
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  className="flex-1 px-3.5 py-2.5 bg-slate-50 dark:bg-white/5 rounded-xl border border-slate-200 dark:border-white/10 text-sm font-bold focus:outline-none focus:border-[#246bfd]"
                />
                <span className="px-3 py-2.5 bg-slate-100 dark:bg-white/10 rounded-xl text-xs font-bold text-[#4d5f7b] dark:text-slate-300">
                  {selectedProduct?.unit}
                </span>
              </div>
            </div>

            {/* Reason */}
            <div>
              <label className="block text-[11px] font-bold text-[#4d5f7b] dark:text-[#8ea3bf] uppercase mb-1">
                Motivo / Justificação
              </label>
              <input
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="ex.: Reposição de praça para almoço"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-white/5 rounded-xl border border-slate-200 dark:border-white/10 text-xs focus:outline-none focus:border-[#246bfd]"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 rounded-xl bg-[#246bfd] hover:bg-[#0052d6] text-white text-xs font-bold shadow-md active:scale-98 transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <ArrowRightLeft className="w-4 h-4" />
              <span>{isSubmitting ? 'A transferir...' : `Confirmar Transferência (${fromArea} → ${toArea})`}</span>
            </button>
          </form>
        </div>

        {/* History List */}
        <div className={`${embedded ? 'xl:col-span-7 ' : ''}space-y-2.5`}>
          <div className="flex items-center justify-between px-1">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#4d5f7b] dark:text-[#8ea3bf]">
              Histórico Recente de Transferências
            </h3>
            <span className="text-[11px] text-[#555e68] dark:text-slate-400">
              {transfers.length} registos
            </span>
          </div>

          <div className="space-y-2">
            {transfers.map(tr => (
              <div
                key={tr.id}
                className="bg-white dark:bg-[#121f35] rounded-2xl border border-[#E7ECF3] dark:border-white/10 p-3.5 shadow-sm space-y-1.5"
              >
                <div className="flex items-center justify-between flex-wrap gap-1.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-bold text-xs truncate">{tr.productName}</span>
                    <span className="text-xs font-bold text-[#246bfd] shrink-0">
                      {tr.quantity} {tr.unit}
                    </span>
                  </div>
                  <span className="text-[10px] text-[#8ea3bf] flex items-center gap-1 shrink-0">
                    <Clock className="w-3 h-3" />
                    {tr.timestamp}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 text-xs text-[#555e68] dark:text-[#8ea3bf] flex-wrap">
                  <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-white/5 font-medium">
                    {tr.fromArea}
                  </span>
                  <span>→</span>
                  <span className="px-2 py-0.5 rounded-md bg-blue-50 text-[#246bfd] dark:bg-blue-950/30 font-medium">
                    {tr.toArea}
                  </span>
                  <span className="text-[10px] ml-auto text-slate-400 truncate">• por {tr.responsible}</span>
                </div>

                {tr.reason && (
                  <p className="text-[11px] text-slate-400 italic">
                    "{tr.reason}"
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      </main>
    </motion.div>
  );
};
