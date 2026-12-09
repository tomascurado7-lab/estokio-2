import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { saveDeliveryToFirestore } from '../../firebase/firestoreService';
import { Delivery } from '../../types';

interface PurchaseOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultProductId?: string;
}

export const PurchaseOrderModal: React.FC<PurchaseOrderModalProps> = ({ isOpen, onClose, defaultProductId }) => {
  const { products } = useApp();

  const [supplier, setSupplier] = useState('Distribuidora Silva');
  const [selectedProductId, setSelectedProductId] = useState(defaultProductId || 'frango');
  const [quantity, setQuantity] = useState('10');
  const [notes, setNotes] = useState('Entrega urgente para reposição de stock do almoço');
  const [isSuccess, setIsSuccess] = useState(false);

  if (!isOpen) return null;

  const product = products.find(p => p.id === selectedProductId) || products[1];
  const qtyNum = parseFloat(quantity) || 0;
  const estimatedTotal = Math.round(qtyNum * product.pricePerUnit);

  const handleSubmitOrder = async () => {
    const newDelivery: Delivery = {
      id: `del-${Date.now()}`,
      guideNumber: `ENC-${Math.floor(1000 + Math.random() * 9000)}`,
      supplier,
      category: product.category,
      itemsCount: 1,
      totalAmount: estimatedTotal,
      date: 'Hoje',
      time: 'Previsão 14:30',
      vehicle: 'Transporte Fornecedor',
      driver: 'A definir pelo fornecedor',
      status: 'agendada',
      items: [
        {
          id: `item-${Date.now()}`,
          name: product.name,
          category: product.category,
          expected: qtyNum,
          received: 0,
          unit: product.unit,
          checked: false
        }
      ]
    };

    await saveDeliveryToFirestore(newDelivery);
    setIsSuccess(true);
    setTimeout(() => {
      setIsSuccess(false);
      onClose();
    }, 1200);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-[#c2c6d8] p-5 space-y-4 animate-in fade-in zoom-in-95">
        <div className="flex items-center justify-between border-b border-[#E7ECF3] pb-3">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[#0052d6] text-xl">add_shopping_cart</span>
            <h3 className="text-base font-bold text-[#121b2e]">Criar Pedido de Compra</h3>
          </div>
          <button onClick={onClose} className="text-[#555e68] hover:text-[#121b2e]">
            <span className="material-symbols-outlined text-xl">close</span>
          </button>
        </div>

        <div className="space-y-3 text-xs">
          {/* Supplier */}
          <div>
            <label className="font-bold text-[#121b2e] block mb-1">Fornecedor</label>
            <select
              value={supplier}
              onChange={(e) => setSupplier(e.target.value)}
              className="w-full border border-[#c2c6d8] rounded-xl px-3 py-2 text-sm text-[#121b2e]"
            >
              <option value="Distribuidora Silva">Distribuidora Silva (Frescos &amp; Carnes)</option>
              <option value="Lacticínios Sul">Lacticínios Sul (Frio &amp; Laticínios)</option>
              <option value="Hortas de Maputo">Hortas de Maputo (Legumes &amp; Hortaliças)</option>
              <option value="Carnes & Mariscos Lda">Carnes &amp; Mariscos Lda (Congelados)</option>
            </select>
          </div>

          {/* Product */}
          <div>
            <label className="font-bold text-[#121b2e] block mb-1">Produto a Encomendar</label>
            <select
              value={selectedProductId}
              onChange={(e) => setSelectedProductId(e.target.value)}
              className="w-full border border-[#c2c6d8] rounded-xl px-3 py-2 text-sm text-[#121b2e]"
            >
              {products.map(p => (
                <option key={p.id} value={p.id}>
                  {p.name} (Stock atual: {p.currentStock} {p.unit} • Mín: {p.minStock} {p.unit})
                </option>
              ))}
            </select>
          </div>

          {/* Quantity */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-bold text-[#121b2e] block mb-1">Quantidade ({product.unit})</label>
              <input
                type="number"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full border border-[#c2c6d8] rounded-xl px-3 py-2 text-sm font-bold text-[#121b2e]"
              />
            </div>
            <div>
              <label className="font-bold text-[#121b2e] block mb-1">Preço Estimado</label>
              <div className="w-full bg-[#f1f3ff] rounded-xl px-3 py-2 text-sm font-bold text-[#0052d6] border border-[#c2c6d8]/40">
                {estimatedTotal.toLocaleString('pt-PT')} MT
              </div>
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="font-bold text-[#121b2e] block mb-1">Observações da Entrega</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full border border-[#c2c6d8] rounded-xl px-3 py-2 text-xs text-[#121b2e]"
            />
          </div>

          {/* Safety Rule Note from Master Prompt */}
          <div className="p-3 bg-[#e9edff] rounded-xl border border-[#c2c6d8]/40 text-[11px] text-[#4d5f7b]">
            <strong>Regra de Integridade:</strong> O pedido será emitido e agendado em <em>Receções Pendentes</em>. O stock físico só será incrementado após a conferência e confirmação da receção real da mercadoria.
          </div>
        </div>

        <div className="pt-2 flex justify-end gap-2 border-t border-[#E7ECF3]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-[#4d5f7b] hover:bg-[#f1f3ff]"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleSubmitOrder}
            className={`px-4 py-2 rounded-xl text-xs font-bold text-white transition-all flex items-center gap-1.5 ${
              isSuccess ? 'bg-[#169B70]' : 'bg-[#246bfd] hover:bg-[#0052d6]'
            }`}
          >
            <span className="material-symbols-outlined text-[16px]">
              {isSuccess ? 'check' : 'send'}
            </span>
            <span>{isSuccess ? 'Pedido Enviado!' : 'Emitir Pedido de Compra'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
