import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';

interface TransferModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultProductId?: string;
}

export const TransferModal: React.FC<TransferModalProps> = ({ isOpen, onClose, defaultProductId }) => {
  const { products, transferStock } = useApp();

  const [productId, setProductId] = useState(defaultProductId || products[0]?.id || 'tomate');
  const [fromArea, setFromArea] = useState<'Cozinha' | 'Bar' | 'Armazém'>('Armazém');
  const [toArea, setToArea] = useState<'Cozinha' | 'Bar' | 'Armazém'>('Cozinha');
  const [quantity, setQuantity] = useState('2.0');
  const [isSuccess, setIsSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const product = products.find(p => p.id === productId) || products[0];
  const qtyNumber = parseFloat(quantity.replace(',', '.')) || 0;

  const currentDist = product?.areaDistribution || [];
  const fromStock = currentDist.find(a => a.area === fromArea)?.quantity || 0;

  const handleTransfer = async () => {
    setErrorMsg('');
    if (fromArea === toArea) {
      setErrorMsg('A área de origem e destino devem ser diferentes.');
      return;
    }
    if (qtyNumber <= 0) {
      setErrorMsg('Insira uma quantidade maior que zero.');
      return;
    }
    if (qtyNumber > fromStock) {
      setErrorMsg(`Quantidade insuficiente em ${fromArea}. Disponível: ${fromStock} ${product.unit}`);
      return;
    }

    try {
      await transferStock(product.id, fromArea, toArea, qtyNumber);
      setIsSuccess(true);
      setTimeout(() => {
        setIsSuccess(false);
        onClose();
      }, 1000);
    } catch (e: any) {
      setErrorMsg(e.message || 'Erro ao realizar transferência.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-[#c2c6d8] p-5 space-y-4 animate-in fade-in zoom-in-95">
        <div className="flex items-center justify-between border-b border-[#E7ECF3] pb-3">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[#0052d6] text-xl">swap_horiz</span>
            <h3 className="text-base font-bold text-[#121b2e]">Transferência Interna de Stock</h3>
          </div>
          <button onClick={onClose} className="text-[#555e68] hover:text-[#121b2e]">
            <span className="material-symbols-outlined text-xl">close</span>
          </button>
        </div>

        {errorMsg && (
          <div className="p-3 bg-[#ffdad6]/60 border border-[#ba1a1a]/30 rounded-xl text-xs text-[#ba1a1a] flex items-center gap-2">
            <span className="material-symbols-outlined text-base">error</span>
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="space-y-3 text-xs">
          {/* Select Product */}
          <div>
            <label className="font-bold text-[#121b2e] block mb-1">Selecionar Produto</label>
            <select
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
              className="w-full border border-[#c2c6d8] rounded-xl px-3 py-2 text-sm text-[#121b2e]"
            >
              {products.map(p => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.currentStock} {p.unit} total)
                </option>
              ))}
            </select>
          </div>

          {/* Locations */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-bold text-[#121b2e] block mb-1">Origem</label>
              <select
                value={fromArea}
                onChange={(e: any) => setFromArea(e.target.value)}
                className="w-full border border-[#c2c6d8] rounded-xl px-3 py-2 text-sm text-[#121b2e]"
              >
                <option value="Armazém">Armazém ({currentDist.find(a => a.area === 'Armazém')?.quantity || 0} {product.unit})</option>
                <option value="Cozinha">Cozinha ({currentDist.find(a => a.area === 'Cozinha')?.quantity || 0} {product.unit})</option>
                <option value="Bar">Bar ({currentDist.find(a => a.area === 'Bar')?.quantity || 0} {product.unit})</option>
              </select>
            </div>

            <div>
              <label className="font-bold text-[#121b2e] block mb-1">Destino</label>
              <select
                value={toArea}
                onChange={(e: any) => setToArea(e.target.value)}
                className="w-full border border-[#c2c6d8] rounded-xl px-3 py-2 text-sm text-[#121b2e]"
              >
                <option value="Cozinha">Cozinha</option>
                <option value="Bar">Bar</option>
                <option value="Armazém">Armazém</option>
              </select>
            </div>
          </div>

          {/* Quantity */}
          <div>
            <label className="font-bold text-[#121b2e] block mb-1">
              Quantidade a Transferir ({product.unit})
            </label>
            <input
              type="text"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="w-full border border-[#c2c6d8] rounded-xl px-3 py-2 text-base font-bold text-[#121b2e]"
            />
          </div>

          {/* Summary Box */}
          <div className="p-3 bg-[#f1f3ff] rounded-xl border border-[#c2c6d8]/40 space-y-1">
            <span className="text-[11px] font-bold text-[#0052d6] uppercase">Operação Atómica</span>
            <p className="text-[11px] text-[#4d5f7b]">
              Reduzirá <strong>{quantity} {product.unit}</strong> de {fromArea} e somará imediatamente a {toArea}. Transação registada no livro-razão de movimentos (Firestore).
            </p>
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
            onClick={handleTransfer}
            className={`px-4 py-2 rounded-xl text-xs font-bold text-white transition-all flex items-center gap-1.5 ${
              isSuccess ? 'bg-[#169B70]' : 'bg-[#246bfd] hover:bg-[#0052d6]'
            }`}
          >
            <span className="material-symbols-outlined text-[16px]">
              {isSuccess ? 'check' : 'swap_horiz'}
            </span>
            <span>{isSuccess ? 'Transferido!' : 'Confirmar Transferência'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
