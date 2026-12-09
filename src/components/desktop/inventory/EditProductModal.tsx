import React, { useState, useEffect } from 'react';
import { useApp } from '../../../context/AppContext';
import { X, Check, Edit3 } from 'lucide-react';
import { Product } from '../../../types';

interface EditProductModalProps {
  isOpen: boolean;
  onClose: () => void;
  product: Product | null;
}

export const EditProductModal: React.FC<EditProductModalProps> = ({ isOpen, onClose, product }) => {
  const { editProduct, setSelectedProduct } = useApp();

  const [name, setName] = useState('');
  const [sku, setSku] = useState('');
  const [category, setCategory] = useState<Product['category']>('Legumes');
  const [unit, setUnit] = useState<Product['unit']>('kg');
  const [minStock, setMinStock] = useState('5.0');
  const [pricePerUnit, setPricePerUnit] = useState('250');
  const [supplier, setSupplier] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [imageUrl, setImageUrl] = useState('');

  useEffect(() => {
    if (product) {
      setName(product.name);
      setSku(product.sku);
      setCategory(product.category);
      setUnit(product.unit);
      setMinStock(String(product.minStock));
      setPricePerUnit(String(product.pricePerUnit));
      setSupplier(product.supplier || '');
      setExpiryDate(product.expiryDate || '');
      setImageUrl(product.imageUrl || '');
    }
  }, [product]);

  if (!isOpen || !product) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const minVal = parseFloat(minStock) || 0;
    const priceVal = parseFloat(pricePerUnit) || 0;

    const updates: Partial<Product> = {
      name: name.trim(),
      sku: sku.trim(),
      category,
      unit,
      minStock: minVal,
      pricePerUnit: priceVal,
      supplier: supplier.trim(),
      expiryDate: expiryDate.trim(),
      imageUrl: imageUrl.trim() || product.imageUrl
    };

    await editProduct(product.id, updates);
    setSelectedProduct({ ...product, ...updates });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white dark:bg-[#142036] w-full max-w-xl rounded-2xl shadow-2xl border border-[#c2c6d8]/60 dark:border-white/10 overflow-hidden animate-in fade-in zoom-in-95 my-8">
        <div className="px-6 py-4 bg-slate-50 dark:bg-white/5 border-b border-slate-200/80 dark:border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#246bfd] text-white flex items-center justify-center shadow-xs">
              <Edit3 className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#121b2e] dark:text-white">Editar Produto</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {product.name} • {product.sku}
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

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1">
                Nome
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-[#101b2f] border border-slate-200 dark:border-white/10 rounded-xl text-xs text-[#121b2e] dark:text-white focus:outline-none focus:border-[#246bfd]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1">
                SKU
              </label>
              <input
                type="text"
                required
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-[#101b2f] border border-slate-200 dark:border-white/10 rounded-xl text-xs font-mono text-[#121b2e] dark:text-white focus:outline-none focus:border-[#246bfd]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1">
                Categoria
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as any)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-[#101b2f] border border-slate-200 dark:border-white/10 rounded-xl text-xs font-semibold text-[#121b2e] dark:text-white focus:outline-none focus:border-[#246bfd]"
              >
                <option value="Legumes">Legumes</option>
                <option value="Carnes">Carnes</option>
                <option value="Hortaliças">Hortaliças</option>
                <option value="Mercearia Seca">Mercearia Seca</option>
                <option value="Óleos & Condimentos">Óleos & Condimentos</option>
                <option value="Bebidas">Bebidas</option>
                <option value="Laticínios">Laticínios</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1">
                Unidade
              </label>
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value as any)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-[#101b2f] border border-slate-200 dark:border-white/10 rounded-xl text-xs font-semibold text-[#121b2e] dark:text-white focus:outline-none focus:border-[#246bfd]"
              >
                <option value="kg">kg</option>
                <option value="un">un</option>
                <option value="l">l</option>
                <option value="g">g</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1">
                Mínimo
              </label>
              <input
                type="number"
                step="0.1"
                required
                value={minStock}
                onChange={(e) => setMinStock(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-[#101b2f] border border-slate-200 dark:border-white/10 rounded-xl text-xs text-[#121b2e] dark:text-white focus:outline-none focus:border-[#246bfd]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1">
                Preço (MT)
              </label>
              <input
                type="number"
                required
                value={pricePerUnit}
                onChange={(e) => setPricePerUnit(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-[#101b2f] border border-slate-200 dark:border-white/10 rounded-xl text-xs text-[#121b2e] dark:text-white focus:outline-none focus:border-[#246bfd]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1">
                Fornecedor
              </label>
              <input
                type="text"
                value={supplier}
                onChange={(e) => setSupplier(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-[#101b2f] border border-slate-200 dark:border-white/10 rounded-xl text-xs text-[#121b2e] dark:text-white focus:outline-none focus:border-[#246bfd]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1">
                Validade
              </label>
              <input
                type="text"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                placeholder="ex.: 12/05/2025 ou Amanhã"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-[#101b2f] border border-slate-200 dark:border-white/10 rounded-xl text-xs text-[#121b2e] dark:text-white focus:outline-none focus:border-[#246bfd]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1">
              URL da Imagem
            </label>
            <input
              type="url"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-[#101b2f] border border-slate-200 dark:border-white/10 rounded-xl text-xs text-[#121b2e] dark:text-white focus:outline-none focus:border-[#246bfd]"
            />
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-white/10 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 bg-[#246bfd] hover:bg-[#0052d6] text-white text-xs font-bold rounded-xl transition-all shadow-xs cursor-pointer flex items-center gap-2"
            >
              <Check className="w-4 h-4" />
              <span>Guardar Alterações</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
