import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowLeft,
  MoreVertical,
  Edit3,
  Trash2,
  Copy,
  Archive,
  FileDown,
  Printer,
  ShoppingCart,
  Calculator,
  ArrowRightLeft,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Sparkles,
  Search,
  Calendar,
  Layers,
  ChevronRight,
  TrendingDown,
  Building2,
  Package,
  X,
  Check,
  Plus,
  Minus,
  Maximize2
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Product, ProductLot, ProductMovement, StockStatus } from '../../types';
import { getProductExpiryInfo } from '../../hooks/useInventoryTable';
import { TransferModal } from '../modals/TransferModal';
import { PurchaseOrderModal } from '../modals/PurchaseOrderModal';

export const MobileProductDetail: React.FC = () => {
  const {
    selectedProduct,
    setSelectedProduct,
    setMobileScreen,
    editProduct,
    deleteProduct,
    registerStockIn,
    registerStockOut,
    registerWaste,
    showToast,
    triggerConfetti
  } = useApp();

  const product = selectedProduct;

  // Active Tab
  const [activeTab, setActiveTab] = useState<'resumo' | 'lotes' | 'movimentos'>('resumo');

  // Menu popover
  const [menuOpen, setMenuOpen] = useState(false);

  // Modals
  const [transferModalOpen, setTransferModalOpen] = useState(false);
  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [photoModalOpen, setPhotoModalOpen] = useState(false);
  const [movementDetailModal, setMovementDetailModal] = useState<ProductMovement | null>(null);

  // Movement filter
  const [movementFilter, setMovementFilter] = useState<'todos' | 'entradas' | 'saidas' | 'desperdicio' | 'transferencias'>('todos');
  const [movementSearch, setMovementSearch] = useState('');

  // Edit fields
  const [editName, setEditName] = useState(product?.name || '');
  const [editMinStock, setEditMinStock] = useState(String(product?.minStock || 8));
  const [editPrice, setEditPrice] = useState(String(product?.pricePerUnit || 620));
  const [editSupplier, setEditSupplier] = useState(product?.supplier || '');

  useEffect(() => {
    if (product) {
      setEditName(product.name);
      setEditMinStock(String(product.minStock));
      setEditPrice(String(product.pricePerUnit));
      setEditSupplier(product.supplier || '');
    }
  }, [product]);

  if (!product) {
    return (
      <div className="p-6 text-center text-slate-500">
        <p>Nenhum produto selecionado.</p>
        <button
          onClick={() => setMobileScreen('stock')}
          className="mt-4 px-4 py-2 bg-[#246bfd] text-white rounded-xl text-xs font-bold"
        >
          Voltar ao Inventário
        </button>
      </div>
    );
  }

  // Stock status calculations
  const minStock = product.minStock || 8.0;
  const currentStock = product.currentStock;
  const deficit = parseFloat((minStock - currentStock).toFixed(1));
  const isBelowMin = currentStock < minStock;
  const percentOfRecommended = Math.min(100, Math.round((currentStock / minStock) * 100));

  const status: StockStatus =
    currentStock < minStock ? 'critico' : currentStock <= minStock * 1.2 ? 'atencao' : 'normal';

  const expiryInfo = getProductExpiryInfo(product);

  // Suggested reorder quantity (min * 2 - currentStock)
  const suggestedOrderQty = Math.max(1, Math.ceil(minStock * 2 - currentStock));
  const avgDailyBurn = Math.max(0.4, parseFloat((minStock * 0.2).toFixed(1)));
  const daysToRupture = Math.max(1, Math.round(currentStock / avgDailyBurn));

  // FEFO lot consumption handler
  const handleUseFirstFEFO = async (lot: ProductLot) => {
    // Consume from the lot
    const useAmount = Math.min(lot.quantity, 1.0);
    const updatedLots = product.lots.map((l) =>
      l.id === lot.id ? { ...l, quantity: parseFloat((l.quantity - useAmount).toFixed(1)) } : l
    );
    const newStock = Math.max(0, parseFloat((currentStock - useAmount).toFixed(1)));

    const newMov: ProductMovement = {
      id: `mov-${Date.now()}`,
      type: 'consumo',
      title: `Consumo FEFO (${lot.code})`,
      time: 'Hoje, ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      amount: -useAmount,
      unit: product.unit,
      location: product.location || 'Cozinha'
    };

    await editProduct(product.id, {
      currentStock: newStock,
      lots: updatedLots,
      movements: [newMov, ...(product.movements || [])]
    });
    setSelectedProduct({
      ...product,
      currentStock: newStock,
      lots: updatedLots,
      movements: [newMov, ...(product.movements || [])]
    });
    showToast(`Consumo de ${useAmount} ${product.unit} descontado via FEFO de ${lot.code}`, 'success');
  };

  // Movement filtering
  const filteredMovements = (product.movements || []).filter((mov) => {
    if (movementFilter === 'entradas' && mov.amount < 0) return false;
    if (movementFilter === 'saidas' && (mov.amount >= 0 || mov.type === 'desperdicio')) return false;
    if (movementFilter === 'desperdicio' && mov.type !== 'desperdicio') return false;
    if (movementFilter === 'transferencias' && mov.type !== 'transferencia') return false;

    if (movementSearch) {
      const term = movementSearch.toLowerCase();
      return mov.title.toLowerCase().includes(term) || mov.location.toLowerCase().includes(term);
    }
    return true;
  });

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const minVal = parseFloat(editMinStock) || minStock;
    const priceVal = parseFloat(editPrice) || product.pricePerUnit;
    const updates = {
      name: editName.trim(),
      minStock: minVal,
      pricePerUnit: priceVal,
      supplier: editSupplier.trim()
    };
    await editProduct(product.id, updates);
    setSelectedProduct({ ...product, ...updates });
    setEditModalOpen(false);
    showToast('Produto atualizado com sucesso!', 'success');
  };

  const handleDuplicateProduct = () => {
    showToast(`Produto ${product.name} duplicado no rascunho de inventário`, 'info');
    setMenuOpen(false);
  };

  const handleArchiveProduct = () => {
    showToast(`Produto ${product.name} arquivado com sucesso`, 'info');
    setMenuOpen(false);
    setMobileScreen('stock');
  };

  const handleDeleteProduct = async () => {
    await deleteProduct(product.id);
    setMenuOpen(false);
    setMobileScreen('stock');
  };

  const handlePrintBarcode = () => {
    showToast(`Etiqueta com código de barras enviada para impressão (${product.sku})`, 'success');
    setMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#f4f6fa] dark:bg-[#0c1527] pb-24 text-[#121b2e] dark:text-white">
      {/* ======================================================== */}
      {/* 1. CABEÇALHO */}
      {/* ======================================================== */}
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-[#101b2f]/95 backdrop-blur-md border-b border-slate-200/80 dark:border-white/10 px-4 py-3 flex items-center justify-between shadow-2xs">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setMobileScreen('stock')}
            className="p-2 rounded-xl bg-blue-50 dark:bg-white/5 text-[#246bfd] hover:bg-blue-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
            title="Voltar ao Inventário"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-base font-extrabold text-[#121b2e] dark:text-white leading-tight">
              Detalhes do produto
            </h1>
            <span className="text-[11px] font-mono font-bold text-slate-500 dark:text-slate-400">
              {product.sku || 'LEG-001'}
            </span>
          </div>
        </div>

        {/* 3-dots Menu */}
        <div className="relative">
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-white/10 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
          >
            <MoreVertical className="w-5 h-5" />
          </button>

          {menuOpen && (
            <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-[#16233b] border border-slate-200 dark:border-white/15 rounded-2xl shadow-xl z-50 p-2 space-y-1 text-xs font-semibold animate-in fade-in zoom-in-95">
              <button
                onClick={() => {
                  setMenuOpen(false);
                  setEditModalOpen(true);
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/10 text-left"
              >
                <Edit3 className="w-4 h-4 text-blue-500" />
                <span>Editar produto</span>
              </button>
              <button
                onClick={handleDuplicateProduct}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/10 text-left"
              >
                <Copy className="w-4 h-4 text-emerald-500" />
                <span>Duplicar</span>
              </button>
              <button
                onClick={handlePrintBarcode}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/10 text-left"
              >
                <Printer className="w-4 h-4 text-purple-500" />
                <span>Imprimir etiqueta barcode</span>
              </button>
              <button
                onClick={handleArchiveProduct}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/10 text-left"
              >
                <Archive className="w-4 h-4 text-amber-500" />
                <span>Arquivar</span>
              </button>
              <div className="border-t border-slate-100 dark:border-white/10 my-1" />
              <button
                onClick={handleDeleteProduct}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/20 text-left font-bold"
              >
                <Trash2 className="w-4 h-4 text-rose-600" />
                <span>Apagar produto</span>
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Main Container */}
      <main className="p-4 space-y-4 max-w-xl mx-auto">
        {/* ======================================================== */}
        {/* 2. CARTÃO DO PRODUTO */}
        {/* ======================================================== */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white dark:bg-[#121f35] p-4 rounded-3xl border border-slate-200/80 dark:border-white/10 shadow-xs flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3.5">
            {/* Foto tocável */}
            <div
              onClick={() => setPhotoModalOpen(true)}
              className="relative w-16 h-16 rounded-2xl overflow-hidden bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 shrink-0 cursor-pointer shadow-xs group"
            >
              <img
                src={product.imageUrl}
                alt={product.name}
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110"
              />
              <span className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition-opacity">
                <Maximize2 className="w-4 h-4" />
              </span>
            </div>

            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-black text-[#121b2e] dark:text-white tracking-tight">
                  {product.name}
                </h2>
                <button
                  onClick={() => setEditModalOpen(true)}
                  className="p-1 rounded-lg text-slate-400 hover:text-[#246bfd] transition-colors cursor-pointer"
                  title="Editar produto"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex items-center gap-2 mt-1">
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                  {product.category}
                </span>
                <span className="text-slate-300 dark:text-slate-600">•</span>
                <span className="inline-flex items-center gap-1 text-xs text-slate-600 dark:text-slate-300 font-semibold">
                  <span className="material-symbols-outlined text-[14px] text-[#246bfd]">
                    location_on
                  </span>
                  <span>{product.location || 'Cozinha'}</span>
                </span>
              </div>

              {/* Status Pill */}
              <div className="mt-2">
                {status === 'critico' ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black tracking-wider uppercase bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-300 dark:border-rose-800/40">
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
                    STOCK CRÍTICO
                  </span>
                ) : status === 'atencao' ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black tracking-wider uppercase bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-300 dark:border-amber-800/40">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                    ATENÇÃO
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black tracking-wider uppercase bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800/40">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    NORMAL
                  </span>
                )}
              </div>
            </div>
          </div>
        </motion.div>

        {/* ======================================================== */}
        {/* 3. STOCK DISPONÍVEL */}
        {/* ======================================================== */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="bg-white dark:bg-[#121f35] p-5 rounded-3xl border border-slate-200/80 dark:border-white/10 shadow-xs space-y-4"
        >
          {/* Top Amount & Deficit Badge */}
          <div className="flex items-start justify-between">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block mb-1">
                Stock disponível
              </span>
              <div className="text-3xl font-black text-[#121b2e] dark:text-white">
                {currentStock} <span className="text-lg font-bold text-slate-500">{product.unit}</span>
              </div>
              <span className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 block">
                Mínimo: {minStock} {product.unit}
              </span>
            </div>

            {/* Difference Badge */}
            <div>
              {isBelowMin ? (
                <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 text-rose-600 dark:text-rose-300 font-extrabold text-xs">
                  <span>↓</span>
                  <span>{deficit} {product.unit} abaixo do mínimo</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/50 text-emerald-600 dark:text-emerald-300 font-extrabold text-xs">
                  <span>↑</span>
                  <span>{Math.abs(deficit)} {product.unit} acima do mínimo</span>
                </span>
              )}
            </div>
          </div>

          {/* Level Progress Gauge */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-semibold">
              <span className="text-slate-600 dark:text-slate-400">
                {percentOfRecommended}% do nível recomendado
              </span>
              <span className="text-slate-400 font-normal">Meta: {minStock} {product.unit}</span>
            </div>
            <div className="h-3 w-full bg-slate-100 dark:bg-white/10 rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${percentOfRecommended}%` }}
                transition={{ type: 'spring', damping: 20 }}
                className={`h-full rounded-full ${
                  isBelowMin
                    ? 'bg-rose-500'
                    : percentOfRecommended <= 120
                    ? 'bg-amber-500'
                    : 'bg-emerald-500'
                }`}
              />
            </div>
          </div>

          {/* Contextual Alert Banner */}
          {status === 'critico' && (
            <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/40 flex items-center gap-2.5 text-xs text-rose-700 dark:text-rose-300 font-bold">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>É necessário repor este produto com urgência.</span>
            </div>
          )}

          {status === 'atencao' && (
            <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/40 flex items-center gap-2.5 text-xs text-amber-700 dark:text-amber-300 font-bold">
              <Clock className="w-4 h-4 text-amber-600 shrink-0" />
              <span>Stock próximo do limiar de segurança ou validade a expirar em breve.</span>
            </div>
          )}

          {/* Primary Action Button: Criar Pedido de Compra */}
          <button
            onClick={() => setOrderModalOpen(true)}
            className="w-full py-3.5 px-4 bg-[#246bfd] hover:bg-[#0052d6] text-white rounded-2xl font-bold text-sm shadow-md shadow-[#246bfd]/25 transition-all active:scale-98 cursor-pointer flex items-center justify-center gap-2"
          >
            <ShoppingCart className="w-4 h-4" />
            <span>Criar pedido de compra (+{suggestedOrderQty} {product.unit})</span>
          </button>

          {/* Secondary Buttons: Contar Stock & Transferir */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              onClick={() => {
                showToast(`Iniciada contagem de stock para ${product.name}`, 'info');
                setMobileScreen('count_stock');
              }}
              className="py-2.5 px-3 rounded-xl border border-slate-200 dark:border-white/10 hover:bg-slate-50 dark:hover:bg-white/5 text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Calculator className="w-4 h-4 text-purple-500" />
              <span>Contar stock</span>
            </button>

            <button
              onClick={() => setTransferModalOpen(true)}
              className="py-2.5 px-3 rounded-xl border border-slate-200 dark:border-white/10 hover:bg-slate-50 dark:hover:bg-white/5 text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <ArrowRightLeft className="w-4 h-4 text-[#246bfd]" />
              <span>Transferir</span>
            </button>
          </div>
        </motion.div>

        {/* ======================================================== */}
        {/* 4. ABAS SEGMENTADAS (Resumo | Lotes | Movimentos) */}
        {/* ======================================================== */}
        <div className="p-1 bg-slate-200/70 dark:bg-white/5 rounded-2xl flex relative">
          {(['resumo', 'lotes', 'movimentos'] as const).map((tab) => {
            const isActive = activeTab === tab;
            const labels = {
              resumo: 'Resumo',
              lotes: `Lotes (${product.lots?.length || 0})`,
              movimentos: `Movimentos (${product.movements?.length || 0})`
            };
            return (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`relative flex-1 py-2 text-xs font-bold rounded-xl transition-colors cursor-pointer z-10 capitalize ${
                  isActive
                    ? 'text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {isActive && (
                  <motion.div
                    layoutId="mobile-detail-tab"
                    className="absolute inset-0 bg-[#246bfd] rounded-xl shadow-xs -z-10"
                    transition={{ type: 'spring', damping: 25, stiffness: 350 }}
                  />
                )}
                <span>{labels[tab]}</span>
              </button>
            );
          })}
        </div>

        {/* ======================================================== */}
        {/* TAB 1: RESUMO (Ficha Técnica + Previsão) */}
        {/* ======================================================== */}
        {activeTab === 'resumo' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="space-y-4"
          >
            {/* FICHA TÉCNICA 2-column grid */}
            <div className="bg-white dark:bg-[#121f35] p-5 rounded-3xl border border-slate-200/80 dark:border-white/10 shadow-xs space-y-3">
              <span className="text-xs font-black uppercase tracking-wider text-slate-400 block">
                Ficha Técnica
              </span>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-white/5">
                  <span className="text-[10px] text-slate-400 block uppercase font-bold">Código</span>
                  <span className="font-mono font-bold text-slate-800 dark:text-white">
                    {product.sku || 'LEG-001'}
                  </span>
                </div>

                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-white/5">
                  <span className="text-[10px] text-slate-400 block uppercase font-bold">Unidade Base</span>
                  <span className="font-bold text-slate-800 dark:text-white">
                    {product.unit} (Quilograma)
                  </span>
                </div>

                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-white/5">
                  <span className="text-[10px] text-slate-400 block uppercase font-bold">Localização</span>
                  <span className="font-bold text-slate-800 dark:text-white">
                    {product.location || 'Cozinha'}
                  </span>
                </div>

                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-white/5">
                  <span className="text-[10px] text-slate-400 block uppercase font-bold">Stock Mínimo</span>
                  <span className="font-bold text-slate-800 dark:text-white">
                    {minStock} {product.unit}
                  </span>
                </div>

                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-white/5 col-span-2 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-slate-400 block uppercase font-bold">
                      Fornecedor Habitual
                    </span>
                    <span className="font-bold text-[#246bfd] hover:underline cursor-pointer">
                      {product.supplier || 'Distribuidora Silva'}
                    </span>
                  </div>
                  <span className="text-[10px] font-bold text-slate-400">
                    Última atualização: Hoje, 09:15
                  </span>
                </div>
              </div>
            </div>

            {/* Preview of Lotes */}
            <div className="bg-white dark:bg-[#121f35] p-5 rounded-3xl border border-slate-200/80 dark:border-white/10 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase tracking-wider text-slate-400">
                  Lotes e Validade
                </span>
                <button
                  onClick={() => setActiveTab('lotes')}
                  className="text-xs font-bold text-[#246bfd] hover:underline cursor-pointer"
                >
                  Ver todos ({product.lots?.length || 0})
                </button>
              </div>

              <div className="space-y-2">
                {product.lots?.map((lot) => (
                  <div
                    key={lot.id}
                    className="p-3 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200/60 dark:border-white/5 flex items-center justify-between text-xs"
                  >
                    <div>
                      <span className="font-mono font-bold text-slate-800 dark:text-white block">
                        {lot.code}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        {lot.quantity} {product.unit} • {lot.expiry}
                      </span>
                    </div>

                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        lot.status === 'expira_breve'
                          ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                          : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                      }`}
                    >
                      {lot.status === 'expira_breve' ? 'Expira breve' : 'Válido'}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Operational Forecast Card */}
            <div className="p-5 rounded-3xl bg-gradient-to-br from-[#1e2b47] to-[#121b2e] text-white border border-blue-400/20 shadow-lg space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <TrendingDown className="w-4 h-4 text-amber-400" />
                  <span className="text-xs font-black tracking-wider uppercase text-blue-300">
                    Previsão de Consumo &amp; Reposição
                  </span>
                </div>
                <span className="text-[10px] bg-blue-500/20 border border-blue-400/30 px-2 py-0.5 rounded-full text-blue-200 font-bold">
                  Projeção
                </span>
              </div>

              <p className="text-xs text-slate-200 leading-relaxed">
                Consumo médio diário: <b>{avgDailyBurn} {product.unit}/dia</b>. Dias até rutura de stock:{' '}
                <b className="text-rose-300">{daysToRupture} dias</b>. Sugere-se encomendar{' '}
                <b className="text-amber-300">{suggestedOrderQty} {product.unit}</b> hoje para entrega até sexta-feira com a{' '}
                {product.supplier || 'Distribuidora Silva'}.
              </p>

              <button
                onClick={() => setOrderModalOpen(true)}
                className="w-full py-2.5 bg-[#246bfd] hover:bg-[#0052d6] text-white rounded-xl text-xs font-bold shadow-md shadow-[#246bfd]/30 transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                <ShoppingCart className="w-3.5 h-3.5" />
                <span>Criar Pedido de Reposição (+{suggestedOrderQty} {product.unit})</span>
              </button>
            </div>
          </motion.div>
        )}

        {/* ======================================================== */}
        {/* TAB 2: LOTES (FEFO Actions) */}
        {/* ======================================================== */}
        {activeTab === 'lotes' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="space-y-3"
          >
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-bold text-slate-500">
                Gestão FEFO (First Expired, First Out)
              </span>
              <span className="text-xs font-bold text-[#246bfd]">
                Total: {product.lots?.reduce((a, b) => a + b.quantity, 0).toFixed(1)} {product.unit}
              </span>
            </div>

            {product.lots && product.lots.length > 0 ? (
              product.lots.map((lot) => (
                <div
                  key={lot.id}
                  className="bg-white dark:bg-[#121f35] p-4 rounded-3xl border border-slate-200/80 dark:border-white/10 shadow-xs space-y-3"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="font-mono font-bold text-sm text-[#121b2e] dark:text-white">
                        {lot.code}
                      </span>
                      <div className="flex items-center gap-2 mt-0.5 text-xs text-slate-500">
                        <span className="font-extrabold text-[#121b2e] dark:text-white">
                          {lot.quantity} {product.unit}
                        </span>
                        <span>•</span>
                        <span>Validade: {lot.expiry}</span>
                      </div>
                    </div>

                    <span
                      className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${
                        lot.status === 'expira_breve'
                          ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                          : lot.status === 'expirado'
                          ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                          : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                      }`}
                    >
                      {lot.status === 'expira_breve'
                        ? 'Expira breve'
                        : lot.status === 'expirado'
                        ? 'Expirado'
                        : 'Válido'}
                    </span>
                  </div>

                  {/* Actions per lot: Usar Primeiro (FEFO), Desperdício, Transferir */}
                  <div className="pt-2 border-t border-slate-100 dark:border-white/10 grid grid-cols-3 gap-2">
                    <button
                      onClick={() => handleUseFirstFEFO(lot)}
                      className="py-1.5 px-2 bg-blue-50 dark:bg-white/5 hover:bg-blue-100 text-[#246bfd] rounded-xl text-[11px] font-bold transition-colors cursor-pointer"
                    >
                      Usar primeiro
                    </button>
                    <button
                      onClick={() => {
                        registerWaste(
                          product.id,
                          1.0,
                          product.unit,
                          'Expirado',
                          product.pricePerUnit,
                          { note: `Desperdício do lote ${lot.code}` }
                        );
                        showToast(`Quebra de 1.0 ${product.unit} registada para ${lot.code}`, 'warning');
                      }}
                      className="py-1.5 px-2 bg-rose-50 dark:bg-rose-950/20 hover:bg-rose-100 text-rose-600 rounded-xl text-[11px] font-bold transition-colors cursor-pointer"
                    >
                      Desperdício
                    </button>
                    <button
                      onClick={() => setTransferModalOpen(true)}
                      className="py-1.5 px-2 bg-slate-100 dark:bg-white/5 hover:bg-slate-200 text-slate-700 dark:text-slate-200 rounded-xl text-[11px] font-bold transition-colors cursor-pointer"
                    >
                      Transferir
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-xs text-slate-400 italic text-center p-4">Sem lotes registados.</p>
            )}
          </motion.div>
        )}

        {/* ======================================================== */}
        {/* TAB 3: MOVIMENTOS (Histórico Completo) */}
        {/* ======================================================== */}
        {activeTab === 'movimentos' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="space-y-3"
          >
            {/* Filter Pills */}
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
              {[
                { id: 'todos', label: 'Todos' },
                { id: 'entradas', label: 'Entradas' },
                { id: 'saidas', label: 'Saídas' },
                { id: 'desperdicio', label: 'Desperdício' },
                { id: 'transferencias', label: 'Transferências' }
              ].map((f) => (
                <button
                  key={f.id}
                  onClick={() => setMovementFilter(f.id as any)}
                  className={`px-3 py-1 rounded-full text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                    movementFilter === f.id
                      ? 'bg-[#246bfd] text-white shadow-2xs'
                      : 'bg-white dark:bg-[#121f35] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-white/10'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {/* Movements List */}
            <div className="bg-white dark:bg-[#121f35] rounded-3xl border border-slate-200/80 dark:border-white/10 shadow-xs divide-y divide-slate-100 dark:divide-white/5 overflow-hidden">
              {filteredMovements.length > 0 ? (
                filteredMovements.map((mov) => (
                  <div
                    key={mov.id}
                    onClick={() => setMovementDetailModal(mov)}
                    className="p-3.5 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-white/5 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-8 h-8 rounded-xl flex items-center justify-center font-black text-sm shrink-0 ${
                          mov.amount >= 0
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                            : 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                        }`}
                      >
                        {mov.amount >= 0 ? '+' : '−'}
                      </div>
                      <div>
                        <span className="font-bold text-xs text-slate-800 dark:text-white block">
                          {mov.title}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {mov.location} • {mov.time}
                        </span>
                      </div>
                    </div>

                    <div className="text-right">
                      <span
                        className={`font-mono font-extrabold text-sm block ${
                          mov.amount >= 0 ? 'text-emerald-600' : 'text-slate-800 dark:text-slate-200'
                        }`}
                      >
                        {mov.amount >= 0 ? `+${mov.amount}` : mov.amount} {mov.unit}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {mov.amount >= 0 ? 'Entrada' : mov.location}
                      </span>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-xs text-slate-400 italic text-center p-6">
                  Nenhum movimento correspondente aos filtros.
                </p>
              )}
            </div>
          </motion.div>
        )}
      </main>

      {/* ======================================================== */}
      {/* 5. MODALS */}
      {/* ======================================================== */}
      {/* Photo Enlarge Modal */}
      {photoModalOpen && (
        <div
          onClick={() => setPhotoModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm cursor-pointer"
        >
          <div className="relative max-w-sm w-full bg-white dark:bg-[#142036] rounded-3xl overflow-hidden shadow-2xl p-2">
            <img src={product.imageUrl} alt={product.name} className="w-full h-72 object-cover rounded-2xl" />
            <div className="p-3 text-center">
              <h3 className="font-bold text-base">{product.name}</h3>
              <p className="text-xs text-slate-400">{product.category} • {product.sku}</p>
            </div>
          </div>
        </div>
      )}

      {/* Edit Product Modal */}
      {editModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-[#142036] w-full max-w-md rounded-3xl p-5 shadow-2xl border border-slate-200 dark:border-white/10 space-y-4 animate-in fade-in">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-base">Editar Produto</h3>
              <button onClick={() => setEditModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleEditSubmit} className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-500 block mb-1">Nome</label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-white/5 border rounded-xl"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-500 block mb-1">Mínimo ({product.unit})</label>
                  <input
                    type="number"
                    step="0.1"
                    value={editMinStock}
                    onChange={(e) => setEditMinStock(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-white/5 border rounded-xl font-mono"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-500 block mb-1">Preço (MT)</label>
                  <input
                    type="number"
                    value={editPrice}
                    onChange={(e) => setEditPrice(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-white/5 border rounded-xl font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="font-bold text-slate-500 block mb-1">Fornecedor</label>
                <input
                  type="text"
                  value={editSupplier}
                  onChange={(e) => setEditSupplier(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-white/5 border rounded-xl"
                />
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditModalOpen(false)}
                  className="px-4 py-2 text-slate-500 font-bold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#246bfd] text-white rounded-xl font-bold"
                >
                  Guardar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Movement Detail Dialog */}
      {movementDetailModal && (
        <div
          onClick={() => setMovementDetailModal(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white dark:bg-[#142036] w-full max-w-sm rounded-3xl p-5 shadow-2xl border border-slate-200 dark:border-white/10 space-y-3"
          >
            <div className="flex items-center justify-between border-b pb-2">
              <h4 className="font-bold text-sm">Detalhe do Movimento</h4>
              <button onClick={() => setMovementDetailModal(null)}>
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-400">Tipo:</span>
                <span className="font-bold capitalize">{movementDetailModal.title}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Quantidade:</span>
                <span className="font-mono font-bold">
                  {movementDetailModal.amount > 0 ? `+${movementDetailModal.amount}` : movementDetailModal.amount}{' '}
                  {movementDetailModal.unit}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Data/Hora:</span>
                <span className="font-semibold">{movementDetailModal.time}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Local:</span>
                <span className="font-semibold">{movementDetailModal.location}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Responsável:</span>
                <span className="font-semibold">Chef Rafael</span>
              </div>
            </div>
            <button
              onClick={() => setMovementDetailModal(null)}
              className="w-full py-2 bg-slate-100 dark:bg-white/10 text-xs font-bold rounded-xl mt-2"
            >
              Fechar
            </button>
          </div>
        </div>
      )}

      {/* Transfer & Purchase Order Modals */}
      <TransferModal
        isOpen={transferModalOpen}
        onClose={() => setTransferModalOpen(false)}
        defaultProductId={product.id}
      />

      <PurchaseOrderModal
        isOpen={orderModalOpen}
        onClose={() => setOrderModalOpen(false)}
      />
    </div>
  );
};
