import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Send, ShoppingCart, CheckCircle2, Phone, AlertTriangle } from 'lucide-react';
import { Product, Delivery } from '../../../types';
import { useApp } from '../../../context/AppContext';

interface RestockOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  productsToRestock: Product[];
}

export const RestockOrderModal: React.FC<RestockOrderModalProps> = ({
  isOpen,
  onClose,
  productsToRestock
}) => {
  const { addDelivery, showToast } = useApp();
  const [selectedSupplier, setSelectedSupplier] = useState<string>(
    productsToRestock[0]?.supplier || 'Distribuidora Silva'
  );

  // Group items by supplier or filter by active supplier
  const supplierItems = productsToRestock.filter(
    (p) => p.supplier === selectedSupplier
  );

  // Suggested quantity: min * 2 - currentStock
  const [quantities, setQuantities] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = {};
    productsToRestock.forEach((p) => {
      const suggested = Math.max(1, parseFloat((p.minStock * 2 - p.currentStock).toFixed(1)));
      init[p.id] = suggested;
    });
    return init;
  });

  const [deliveryDate, setDeliveryDate] = useState('Amanhã, 08:30');
  const [deliveryNote, setDeliveryNote] = useState('Entrada de serviço - Cais Cozinha Central');

  const suppliersList = Array.from(new Set(productsToRestock.map((p) => p.supplier)));

  const totalEstimatedCost = supplierItems.reduce((acc, p) => {
    const qty = quantities[p.id] || (p.minStock * 2 - p.currentStock);
    return acc + qty * p.pricePerUnit;
  }, 0);

  const supplierPhoneMap: Record<string, string> = {
    'Distribuidora Silva': '258843129000',
    'Lacticínios Sul': '258824551200',
    'Hortas de Maputo': '258879004410',
    'Cervejas de Moçambique': '258848002200',
    'Carnes & Mariscos Lda': '258845503300'
  };

  const supplierPhone = supplierPhoneMap[selectedSupplier] || '258843129000';

  // Format WhatsApp Message
  const generateWhatsAppMessage = () => {
    const itemsText = supplierItems
      .map((p) => {
        const qty = quantities[p.id] || Math.max(1, p.minStock * 2 - p.currentStock);
        return `• ${p.name}: ${qty} ${p.unit} (Atual: ${p.currentStock} ${p.unit})`;
      })
      .join('\n');

    return (
      `*ESTOKIO - PEDIDO DE REPOSIÇÃO URGENTE*\n` +
      `Restaurante Central • Maputo\n` +
      `Chef Executivo: Rafael\n` +
      `Data/Turno Solicitado: ${deliveryDate}\n\n` +
      `*Itens Solicitados:*\n${itemsText}\n\n` +
      `Valor estimado: ${totalEstimatedCost.toLocaleString('pt-PT')} MT\n` +
      `Nota: ${deliveryNote}\n\n` +
      `Por favor confirmar disponibilidade e horário de entrega. Obrigado!`
    );
  };

  const handleSendWhatsApp = () => {
    const msg = generateWhatsAppMessage();
    const encoded = encodeURIComponent(msg);
    const waUrl = `https://wa.me/${supplierPhone}?text=${encoded}`;
    window.open(waUrl, '_blank');
  };

  const handleCreatePendingDelivery = async () => {
    const newDelivery: Delivery = {
      id: `del-${Date.now()}`,
      guideNumber: `PED-${Math.floor(1000 + Math.random() * 9000)}`,
      supplier: selectedSupplier,
      category: 'Reposição de Stock Crítico',
      itemsCount: supplierItems.length,
      totalAmount: totalEstimatedCost,
      date: new Date().toLocaleDateString('pt-PT'),
      time: deliveryDate,
      vehicle: 'Transporte Fornecedor',
      driver: 'A designar',
      status: 'agendada',
      items: supplierItems.map((p) => ({
        id: `it-${p.id}-${Date.now()}`,
        name: p.name,
        category: p.category,
        expected: quantities[p.id] || Math.max(1, p.minStock * 2 - p.currentStock),
        received: 0,
        unit: p.unit,
        checked: false
      }))
    };

    await addDelivery(newDelivery);
    showToast(`Encomenda agendada e adicionada às Tarefas de Receção!`, 'success');
    onClose();
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 overflow-hidden">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-[#061022]/75 backdrop-blur-sm"
        />

        {/* Modal Sheet */}
        <motion.div
          initial={{ y: '100%' }}
          animate={{ y: 0 }}
          exit={{ y: '100%' }}
          transition={{ type: 'spring', damping: 26, stiffness: 280 }}
          className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-white dark:bg-[#101e36] rounded-t-[32px] p-5 pb-8 shadow-2xl border-t border-slate-200 dark:border-white/10 z-50 max-h-[90vh] overflow-y-auto text-[#121b2e] dark:text-white"
        >
          {/* Sheet Handle */}
          <div className="w-12 h-1.5 bg-slate-200 dark:bg-white/20 rounded-full mx-auto mb-4" />

          {/* Header */}
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-white/10">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-blue-600/10 text-blue-600 flex items-center justify-center">
                <ShoppingCart className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-base font-bold">Pedido de Reposição</h3>
                <p className="text-xs text-[#555e68] dark:text-[#8ea3bf]">
                  {productsToRestock.length} {productsToRestock.length === 1 ? 'item crítico' : 'itens críticos'} abaixo do mínimo
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/20 transition-colors flex items-center justify-center text-slate-500"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Supplier Selector Chips if multi-supplier */}
          {suppliersList.length > 1 && (
            <div className="mt-3 flex items-center gap-1.5 overflow-x-auto pb-1">
              {suppliersList.map((sup) => (
                <button
                  key={sup}
                  onClick={() => setSelectedSupplier(sup)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                    selectedSupplier === sup
                      ? 'bg-[#246bfd] text-white shadow-sm'
                      : 'bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {sup} ({productsToRestock.filter((p) => p.supplier === sup).length})
                </button>
              ))}
            </div>
          )}

          {/* Supplier Card */}
          <div className="mt-3 p-3 bg-slate-50 dark:bg-white/5 rounded-2xl border border-slate-200 dark:border-white/10 flex items-center justify-between">
            <div>
              <span className="text-[10px] font-bold uppercase text-[#555e68] dark:text-[#8ea3bf] block">
                Fornecedor Selecionado
              </span>
              <h4 className="text-sm font-bold text-[#121b2e] dark:text-white mt-0.5">
                {selectedSupplier}
              </h4>
            </div>
            <div className="flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400 font-semibold bg-emerald-500/10 px-2.5 py-1 rounded-xl">
              <Phone className="w-3.5 h-3.5" />
              <span>+{supplierPhone}</span>
            </div>
          </div>

          {/* Items to Order List */}
          <div className="mt-4 space-y-2.5">
            <span className="text-xs font-bold uppercase tracking-wider text-[#555e68] dark:text-[#8ea3bf]">
              Quantidades sugeridas (Mín × 2 − Atual):
            </span>

            {supplierItems.map((prod) => {
              const currentVal =
                quantities[prod.id] !== undefined
                  ? quantities[prod.id]
                  : Math.max(1, parseFloat((prod.minStock * 2 - prod.currentStock).toFixed(1)));

              return (
                <div
                  key={prod.id}
                  className="p-3 bg-white dark:bg-white/5 rounded-2xl border border-slate-200 dark:border-white/10 flex items-center justify-between gap-3 shadow-sm"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={prod.imageUrl}
                      alt={prod.name}
                      className="w-10 h-10 rounded-xl object-cover bg-slate-100 flex-shrink-0"
                    />
                    <div className="min-w-0">
                      <h4 className="text-xs font-bold text-[#121b2e] dark:text-white truncate">
                        {prod.name}
                      </h4>
                      <p className="text-[11px] text-red-500 font-medium">
                        Atual: {prod.currentStock} {prod.unit} • Mín: {prod.minStock} {prod.unit}
                      </p>
                    </div>
                  </div>

                  {/* Quantity Stepper */}
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        setQuantities((prev) => ({
                          ...prev,
                          [prod.id]: Math.max(1, parseFloat(((prev[prod.id] || currentVal) - 1).toFixed(1)))
                        }))
                      }
                      className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-white/10 font-bold flex items-center justify-center hover:bg-slate-200 cursor-pointer"
                    >
                      -
                    </button>
                    <input
                      type="number"
                      step="0.5"
                      value={currentVal}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value) || 0;
                        setQuantities((prev) => ({ ...prev, [prod.id]: val }));
                      }}
                      className="w-14 px-1 py-1 rounded-lg border border-slate-200 dark:border-white/10 text-center font-bold text-xs bg-slate-50 dark:bg-white/10"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setQuantities((prev) => ({
                          ...prev,
                          [prod.id]: parseFloat(((prev[prod.id] || currentVal) + 1).toFixed(1))
                        }))
                      }
                      className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-white/10 font-bold flex items-center justify-center hover:bg-slate-200 cursor-pointer"
                    >
                      +
                    </button>
                    <span className="text-xs font-semibold text-[#555e68] dark:text-[#8ea3bf] w-5">
                      {prod.unit}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Delivery Details */}
          <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block font-semibold text-[#555e68] dark:text-[#8ea3bf] mb-1">
                Data/Hora pretendida
              </label>
              <input
                type="text"
                value={deliveryDate}
                onChange={(e) => setDeliveryDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 font-semibold outline-none"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#555e68] dark:text-[#8ea3bf] mb-1">
                Instruções de entrega
              </label>
              <input
                type="text"
                value={deliveryNote}
                onChange={(e) => setDeliveryNote(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 font-semibold outline-none"
              />
            </div>
          </div>

          {/* Estimated Total */}
          <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-950/30 rounded-2xl border border-blue-200 dark:border-blue-900/50 flex items-center justify-between">
            <span className="text-xs font-semibold text-blue-700 dark:text-blue-300">
              Valor estimado do pedido:
            </span>
            <span className="text-base font-extrabold text-[#246bfd]">
              {totalEstimatedCost.toLocaleString('pt-PT')} MT
            </span>
          </div>

          {/* Action Buttons */}
          <div className="mt-4 space-y-2">
            <button
              onClick={handleSendWhatsApp}
              className="w-full py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/30 active:scale-[0.98] transition-all cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>Enviar Pedido via WhatsApp</span>
            </button>

            <button
              onClick={handleCreatePendingDelivery}
              className="w-full py-3 rounded-2xl bg-[#246bfd] hover:bg-[#1d4ed8] text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-[#246bfd]/30 active:scale-[0.98] transition-all cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Confirmar e Agendar Receção Pendente</span>
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
