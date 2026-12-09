import React, { useState } from 'react';
import { useApp } from '../../../context/AppContext';
import { X, Plus, Check } from 'lucide-react';
import { ALL_PRODUCT_CATEGORIES, Product } from '../../../types';
import { ProductImageSection } from '../../common/ProductImageSection';

interface NewProductModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultArea?: 'Cozinha' | 'Bar' | 'Armazém';
}

export const NewProductModal: React.FC<NewProductModalProps> = ({
  isOpen,
  onClose,
  defaultArea = 'Cozinha',
}) => {
  const { addProduct } = useApp();

  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [variant, setVariant] = useState('');
  const [sizeWeight, setSizeWeight] = useState('');
  const [description, setDescription] = useState('');
  const [sku, setSku] = useState(() => `SKU-${Math.floor(1000 + Math.random() * 9000)}`);
  const [category, setCategory] = useState<Product['category']>('Alimentos');
  const [unit, setUnit] = useState<Product['unit']>('un');
  const [minStock, setMinStock] = useState('5.0');
  const [pricePerUnit, setPricePerUnit] = useState('250');
  const [supplier, setSupplier] = useState('Distribuidora Silva');
  const [expiryDate, setExpiryDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    return d.toISOString().split('T')[0];
  });

  // Area distribution initial values
  const [cozinhaQty, setCozinhaQty] = useState(defaultArea === 'Cozinha' ? '10.0' : '0.0');
  const [barQty, setBarQty] = useState(defaultArea === 'Bar' ? '10.0' : '0.0');
  const [armazemQty, setArmazemQty] = useState(defaultArea === 'Armazém' ? '10.0' : '0.0');

  // Product Image Section state
  const [imageUrl, setImageUrl] = useState('');
  const [imageSource, setImageSource] = useState<'ai' | 'upload' | 'url' | 'default'>('default');
  const [imageIllustrative, setImageIllustrative] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  if (!isOpen) return null;

  const totalCalculatedStock =
    (parseFloat(cozinhaQty) || 0) + (parseFloat(barQty) || 0) + (parseFloat(armazemQty) || 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: Record<string, string> = {};

    if (!name.trim()) newErrors.name = 'O nome do produto é obrigatório';
    if (!sku.trim()) newErrors.sku = 'O SKU é obrigatório';
    const minVal = parseFloat(minStock);
    if (isNaN(minVal) || minVal < 0) newErrors.minStock = 'Stock mínimo inválido';
    const priceVal = parseFloat(pricePerUnit);
    if (isNaN(priceVal) || priceVal < 0) newErrors.pricePerUnit = 'Preço unitário inválido';

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    const defaultImg =
      imageUrl.trim() ||
      'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&auto=format&fit=crop';

    const cVal = parseFloat(cozinhaQty) || 0;
    const bVal = parseFloat(barQty) || 0;
    const aVal = parseFloat(armazemQty) || 0;
    const total = cVal + bVal + aVal;

    const newProdData: Partial<Product> = {
      id: `prod-${Date.now()}`,
      sku: sku.trim(),
      name: name.trim(),
      brand: brand.trim() || undefined,
      variant: variant.trim() || undefined,
      sizeWeight: sizeWeight.trim() || undefined,
      description: description.trim() || undefined,
      category,
      unit,
      currentStock: total,
      minStock: minVal,
      location: defaultArea,
      status: total < minVal ? 'critico' : total <= minVal * 1.2 ? 'atencao' : 'normal',
      expiryDate,
      supplier: supplier.trim() || 'Fornecedor Local',
      pricePerUnit: priceVal,
      imageUrl: defaultImg,
      imageSource: imageUrl.trim() ? imageSource : 'default',
      imageIllustrative: imageUrl.trim() ? imageIllustrative : false,
      areaDistribution: [
        { area: 'Cozinha', quantity: cVal },
        { area: 'Bar', quantity: bVal },
        { area: 'Armazém', quantity: aVal },
      ],
      lots: [
        {
          id: `lot-${Date.now()}`,
          code: `LOT-${sku.replace('SKU-', '')}-01`,
          quantity: total,
          expiry: 'Em 30 dias',
          status: 'valido',
        },
      ],
    };

    await addProduct(newProdData);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white dark:bg-[#142036] w-full max-w-2xl rounded-2xl shadow-2xl border border-[#c2c6d8]/60 dark:border-white/10 overflow-hidden animate-in fade-in zoom-in-95 my-8">
        {/* Modal Header */}
        <div className="px-6 py-4 bg-slate-50 dark:bg-white/5 border-b border-slate-200/80 dark:border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#2563EB] text-white flex items-center justify-center shadow-xs">
              <Plus className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#121b2e] dark:text-white">
                Criar Novo Produto
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Preencha os dados do catálogo, imagem do produto e distribuição inicial
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form
          onSubmit={handleSubmit}
          className="p-6 space-y-5 max-h-[82vh] overflow-y-auto custom-scroll"
        >
          {/* Row 1: Name and SKU */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                Nome do Produto *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (errors.name) setErrors((prev) => ({ ...prev, name: '' }));
                }}
                placeholder="ex.: Coca-Cola 350 ml, Arroz 5 kg, Samsung Galaxy A56, Cimento 50 kg"
                className={`w-full px-3.5 py-2.5 bg-slate-50 dark:bg-[#101b2f] border rounded-xl text-sm text-[#121b2e] dark:text-white focus:outline-none focus:border-[#2563EB] ${
                  errors.name ? 'border-rose-500' : 'border-slate-200 dark:border-white/10'
                }`}
              />
              {errors.name && <p className="text-xs text-rose-500 mt-1">{errors.name}</p>}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                SKU / Código
              </label>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  required
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-50 dark:bg-[#101b2f] border border-slate-200 dark:border-white/10 rounded-xl text-sm font-mono text-[#121b2e] dark:text-white focus:outline-none focus:border-[#2563EB]"
                />
                <button
                  type="button"
                  onClick={() => setSku(`SKU-${Math.floor(1000 + Math.random() * 9000)}`)}
                  title="Gerar novo SKU"
                  className="px-2.5 bg-slate-200 dark:bg-white/10 hover:bg-slate-300 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                >
                  ↻
                </button>
              </div>
            </div>
          </div>

          {/* Row 1b: Brand, Variant, Size/Weight (Enhances Catalog & AI Image Precision) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                Marca
              </label>
              <input
                type="text"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                placeholder="ex.: Mimosa, Nike, OMO"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-[#101b2f] border border-slate-200 dark:border-white/10 rounded-xl text-xs text-[#121b2e] dark:text-white focus:outline-none focus:border-[#2563EB]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                Variante
              </label>
              <input
                type="text"
                value={variant}
                onChange={(e) => setVariant(e.target.value)}
                placeholder="ex.: Original, Preto, Integral"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-[#101b2f] border border-slate-200 dark:border-white/10 rounded-xl text-xs text-[#121b2e] dark:text-white focus:outline-none focus:border-[#2563EB]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                Tamanho / Peso
              </label>
              <input
                type="text"
                value={sizeWeight}
                onChange={(e) => setSizeWeight(e.target.value)}
                placeholder="ex.: 350 ml, 5 kg, 1 L, 50 kg"
                className="w-full px-3 py-2 bg-slate-50 dark:bg-[#101b2f] border border-slate-200 dark:border-white/10 rounded-xl text-xs text-[#121b2e] dark:text-white focus:outline-none focus:border-[#2563EB]"
              />
            </div>
          </div>

          {/* Product Image Section (Gerar com IA / Carregar imagem / Inserir URL) */}
          <ProductImageSection
            imageUrl={imageUrl}
            imageSource={imageSource}
            imageIllustrative={imageIllustrative}
            onChangeImage={({ imageUrl: nextUrl, imageSource: nextSrc, imageIllustrative: nextIll }) => {
              setImageUrl(nextUrl);
              setImageSource(nextSrc);
              setImageIllustrative(nextIll);
            }}
            productContext={{
              productName: name,
              brand,
              category,
              variant,
              sizeWeight,
              description,
              productId: sku,
            }}
            onUpdateDetails={(details) => {
              if (details.brand !== undefined) setBrand(details.brand);
              if (details.variant !== undefined) setVariant(details.variant);
              if (details.sizeWeight !== undefined) setSizeWeight(details.sizeWeight);
              if (details.description !== undefined) setDescription(details.description);
            }}
          />

          {/* Row 2: Category, Unit, Min Stock, Unit Price */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                Categoria
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-[#101b2f] border border-slate-200 dark:border-white/10 rounded-xl text-xs font-semibold text-[#121b2e] dark:text-white focus:outline-none focus:border-[#2563EB]"
              >
                {ALL_PRODUCT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                Unidade
              </label>
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-[#101b2f] border border-slate-200 dark:border-white/10 rounded-xl text-xs font-semibold text-[#121b2e] dark:text-white focus:outline-none focus:border-[#2563EB]"
              >
                <option value="un">un (Unidade)</option>
                <option value="kg">kg (Quilograma)</option>
                <option value="l">l (Litro)</option>
                <option value="ml">ml (Mililitro)</option>
                <option value="g">g (Grama)</option>
                <option value="cx">cx (Caixa)</option>
                <option value="pct">pct (Pacote)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                Stock Mínimo
              </label>
              <input
                type="number"
                step="0.1"
                required
                value={minStock}
                onChange={(e) => setMinStock(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-[#101b2f] border border-slate-200 dark:border-white/10 rounded-xl text-xs text-[#121b2e] dark:text-white focus:outline-none focus:border-[#2563EB]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                Preço Unit. (MT)
              </label>
              <input
                type="number"
                required
                value={pricePerUnit}
                onChange={(e) => setPricePerUnit(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-[#101b2f] border border-slate-200 dark:border-white/10 rounded-xl text-xs text-[#121b2e] dark:text-white focus:outline-none focus:border-[#2563EB]"
              />
            </div>
          </div>

          {/* Row 3: Supplier, Expiry Date, Additional Description */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                Fornecedor Preferencial
              </label>
              <input
                type="text"
                value={supplier}
                onChange={(e) => setSupplier(e.target.value)}
                placeholder="ex.: Distribuidora Silva, Hortas de Maputo"
                className="w-full px-3.5 py-2 bg-slate-50 dark:bg-[#101b2f] border border-slate-200 dark:border-white/10 rounded-xl text-xs text-[#121b2e] dark:text-white focus:outline-none focus:border-[#2563EB]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                Data de Validade (Opcional)
              </label>
              <input
                type="date"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                className="w-full px-3.5 py-2 bg-slate-50 dark:bg-[#101b2f] border border-slate-200 dark:border-white/10 rounded-xl text-xs text-[#121b2e] dark:text-white focus:outline-none focus:border-[#2563EB]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1.5">
              Descrição Adicional (Opcional)
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="ex.: lata metálica refrigerada, saco selado de 50 kg, caixa original..."
              className="w-full px-3.5 py-2 bg-slate-50 dark:bg-[#101b2f] border border-slate-200 dark:border-white/10 rounded-xl text-xs text-[#121b2e] dark:text-white focus:outline-none focus:border-[#2563EB]"
            />
          </div>

          {/* Row 4: Initial Area Distribution */}
          <div className="p-4 bg-slate-50 dark:bg-white/5 rounded-2xl border border-slate-200/80 dark:border-white/10 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider">
                Distribuição Inicial de Stock
              </span>
              <span className="text-xs font-bold font-mono tabular-nums text-[#2563EB]">
                Total: {totalCalculatedStock.toFixed(1)} {unit}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Cozinha ({unit})
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={cozinhaQty}
                  onChange={(e) => setCozinhaQty(e.target.value)}
                  className="w-full px-3 py-1.5 bg-white dark:bg-[#101b2f] border border-slate-200 dark:border-white/10 rounded-xl text-xs font-semibold text-[#121b2e] dark:text-white focus:outline-none focus:border-[#2563EB]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Bar ({unit})
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={barQty}
                  onChange={(e) => setBarQty(e.target.value)}
                  className="w-full px-3 py-1.5 bg-white dark:bg-[#101b2f] border border-slate-200 dark:border-white/10 rounded-xl text-xs font-semibold text-[#121b2e] dark:text-white focus:outline-none focus:border-[#2563EB]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Armazém ({unit})
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={armazemQty}
                  onChange={(e) => setArmazemQty(e.target.value)}
                  className="w-full px-3 py-1.5 bg-white dark:bg-[#101b2f] border border-slate-200 dark:border-white/10 rounded-xl text-xs font-semibold text-[#121b2e] dark:text-white focus:outline-none focus:border-[#2563EB]"
                />
              </div>
            </div>
          </div>

          {/* Action Buttons */}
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
              className="px-6 py-2.5 bg-[#2563EB] hover:bg-[#1d4ed8] text-white text-xs font-bold rounded-xl transition-all shadow-md shadow-blue-600/25 cursor-pointer flex items-center gap-2"
            >
              <Check className="w-4 h-4" />
              <span>Guardar Produto</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
