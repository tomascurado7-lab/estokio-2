import React, { useState } from 'react';
import { useApp } from '../../../context/AppContext';
import { Delivery, DeliveryItem } from '../../../types';
import { X, Sparkles, Send, Plus, Check, Truck, ShoppingCart, MessageSquare, AlertCircle } from 'lucide-react';

interface NewOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const NewOrderModal: React.FC<NewOrderModalProps> = ({ isOpen, onClose }) => {
  const { products, addDelivery, showToast } = useApp();

  const [mode, setMode] = useState<'order' | 'direct_reception'>('order');
  const [supplier, setSupplier] = useState('Distribuidora Silva');
  const [guideNumber, setGuideNumber] = useState(() => `FT-${new Date().getFullYear()}/${Math.floor(10 + Math.random() * 89)}`);
  const [expectedDate, setExpectedDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().split('T')[0];
  });
  const [vehicle, setVehicle] = useState('Veículo refrigerado nº 04 (Matrícula: AB-92-MC)');
  const [driver, setDriver] = useState('Carlos Mondlane');

  // Items list
  const criticalProducts = products.filter((p) => p.status === 'critico' || p.currentStock < p.minStock);
  const [items, setItems] = useState<DeliveryItem[]>(() => {
    return [
      { id: 'it-1', name: 'Tomate Fresco', category: 'Legumes', expected: 10, received: 10, unit: 'kg', checked: true, unitPrice: 620 },
      { id: 'it-2', name: 'Frango do Campo', category: 'Carnes', expected: 12, received: 12, unit: 'kg', checked: true, unitPrice: 350 },
      { id: 'it-3', name: 'Azeite Extra Virgem', category: 'Óleos & Condimentos', expected: 4, received: 4, unit: 'un', checked: true, unitPrice: 850 }
    ];
  });

  if (!isOpen) return null;

  const totalAmount = items.reduce((acc, it) => acc + (it.unitPrice || 200) * it.expected, 0);

  const handleAddSuggestedItems = () => {
    const newItems: DeliveryItem[] = criticalProducts.slice(0, 3).map((p, idx) => ({
      id: `sug-${Date.now()}-${idx}`,
      name: p.name,
      category: p.category,
      expected: Math.max(5, Math.ceil(p.minStock * 2 - p.currentStock)),
      received: 0,
      unit: p.unit,
      checked: false,
      unitPrice: p.pricePerUnit
    }));
    setItems((prev) => [...prev, ...newItems]);
    showToast('Itens com stock crítico adicionados automaticamente!', 'success');
  };

  const handleSendWhatsApp = () => {
    const msg = `Olá ${supplier}, segue pedido de mercadoria ESTOKIO:\n${items
      .map((it) => `• ${it.name}: ${it.expected} ${it.unit}`)
      .join('\n')}\nPrevisão: ${expectedDate}\nObrigado!`;
    const url = `https://wa.me/?text=${encodeURIComponent(msg)}`;
    window.open(url, '_blank');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const newDelivery: Delivery = {
      id: `del-${Date.now()}`,
      guideNumber: guideNumber.trim() || `FT-2025/${Math.floor(10 + Math.random() * 89)}`,
      supplier: supplier.trim(),
      category: mode === 'order' ? 'Encomenda Programada' : 'Receção Direta',
      itemsCount: items.length,
      totalAmount,
      date: 'Hoje',
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      vehicle,
      driver,
      status: mode === 'direct_reception' ? 'em_conferencia' : 'agendada',
      items
    };

    await addDelivery(newDelivery);
    showToast(
      mode === 'order'
        ? `Encomenda ${newDelivery.guideNumber} registada e agendada!`
        : `Receção direta da guia ${newDelivery.guideNumber} aberta em conferência!`,
      'success'
    );
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white dark:bg-[#142036] w-full max-w-2xl rounded-2xl shadow-2xl border border-slate-200 dark:border-white/10 overflow-hidden animate-in fade-in zoom-in-95 my-8">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-50 dark:bg-white/5 border-b border-slate-200/80 dark:border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#246bfd] text-white flex items-center justify-center shadow-xs">
              <Plus className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#121b2e] dark:text-white">
                Nova Encomenda / Receção
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Crie um pedido a fornecedor ou registe uma entrada direta de mercadoria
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

        {/* Mode Selector */}
        <div className="p-4 bg-slate-100/70 dark:bg-white/5 border-b border-slate-200 dark:border-white/10 flex gap-2">
          <button
            type="button"
            onClick={() => setMode('order')}
            className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-2 ${
              mode === 'order'
                ? 'bg-white dark:bg-[#121f35] text-[#246bfd] shadow-xs border border-[#246bfd]/30'
                : 'text-slate-600 dark:text-slate-400 hover:bg-white/40'
            }`}
          >
            <ShoppingCart className="w-4 h-4" />
            <span>1. Nova Encomenda a Fornecedor</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('direct_reception')}
            className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-2 ${
              mode === 'direct_reception'
                ? 'bg-white dark:bg-[#121f35] text-[#246bfd] shadow-xs border border-[#246bfd]/30'
                : 'text-slate-600 dark:text-slate-400 hover:bg-white/40'
            }`}
          >
            <Truck className="w-4 h-4" />
            <span>2. Registar Receção sem Encomenda</span>
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto custom-scroll">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1">
                Fornecedor
              </label>
              <select
                value={supplier}
                onChange={(e) => setSupplier(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-[#101b2f] border border-slate-200 dark:border-white/10 rounded-xl text-xs font-semibold text-[#121b2e] dark:text-white focus:outline-none focus:border-[#246bfd]"
              >
                <option value="Distribuidora Silva">Distribuidora Silva</option>
                <option value="Lacticínios Sul">Lacticínios Sul</option>
                <option value="Hortas de Maputo">Hortas de Maputo</option>
                <option value="Hortas do Vale do Infulene">Hortas do Vale do Infulene</option>
                <option value="Carnes & Mariscos Lda">Carnes & Mariscos Lda</option>
                <option value="Cervejas de Moçambique">Cervejas de Moçambique</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1">
                Nº da Guia / Fatura
              </label>
              <input
                type="text"
                required
                value={guideNumber}
                onChange={(e) => setGuideNumber(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-[#101b2f] border border-slate-200 dark:border-white/10 rounded-xl text-xs font-mono font-bold text-[#121b2e] dark:text-white focus:outline-none focus:border-[#246bfd]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1">
                Data Prevista / Chegada
              </label>
              <input
                type="date"
                value={expectedDate}
                onChange={(e) => setExpectedDate(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-[#101b2f] border border-slate-200 dark:border-white/10 rounded-xl text-xs text-[#121b2e] dark:text-white focus:outline-none focus:border-[#246bfd]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1">
                Motorista & Veículo
              </label>
              <input
                type="text"
                value={driver}
                onChange={(e) => setDriver(e.target.value)}
                placeholder="Nome do condutor"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-[#101b2f] border border-slate-200 dark:border-white/10 rounded-xl text-xs text-[#121b2e] dark:text-white focus:outline-none focus:border-[#246bfd]"
              />
            </div>
          </div>

          {/* Items Section */}
          <div className="p-4 bg-slate-50 dark:bg-white/5 rounded-2xl border border-slate-200/80 dark:border-white/10 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                Itens a Encomendar / Conferir ({items.length})
              </span>
              <button
                type="button"
                onClick={handleAddSuggestedItems}
                className="text-xs font-bold text-[#246bfd] hover:underline flex items-center gap-1 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                <span>Adicionar itens críticos</span>
              </button>
            </div>

            <div className="space-y-2 max-h-48 overflow-y-auto custom-scroll">
              {items.map((it, idx) => (
                <div
                  key={it.id}
                  className="flex items-center justify-between p-2 rounded-xl bg-white dark:bg-[#101b2f] border border-slate-200 dark:border-white/10 text-xs"
                >
                  <span className="font-bold text-[#121b2e] dark:text-white">{it.name}</span>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-600 dark:text-slate-400">
                      {it.expected} {it.unit}
                    </span>
                    <span className="text-slate-400">×</span>
                    <span className="font-mono text-slate-700 dark:text-slate-300">
                      {it.unitPrice || 200} MT
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-2 border-t border-slate-200 dark:border-white/10 flex justify-between text-xs font-bold">
              <span>Valor Total Estimado:</span>
              <span className="text-sm text-[#246bfd]">{totalAmount.toLocaleString('pt-PT')} MT</span>
            </div>
          </div>

          {/* WhatsApp Action */}
          {mode === 'order' && (
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/40 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-emerald-600" />
                <span className="text-xs text-emerald-800 dark:text-emerald-300 font-semibold">
                  Enviar cópia da encomenda por WhatsApp ao fornecedor
                </span>
              </div>
              <button
                type="button"
                onClick={handleSendWhatsApp}
                className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold cursor-pointer"
              >
                Enviar WhatsApp
              </button>
            </div>
          )}

          {/* Footer Actions */}
          <div className="pt-3 border-t border-slate-200 dark:border-white/10 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 bg-[#246bfd] hover:bg-[#0052d6] text-white text-xs font-bold rounded-xl transition-all shadow-md shadow-[#246bfd]/25 cursor-pointer flex items-center gap-1.5"
            >
              <Check className="w-4 h-4" />
              <span>{mode === 'order' ? 'Criar Encomenda' : 'Iniciar Conferência'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
