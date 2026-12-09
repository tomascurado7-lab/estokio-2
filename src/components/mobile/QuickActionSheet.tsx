import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useApp } from '../../context/AppContext';
import { QuickActionModalType, Product, ALL_PRODUCT_CATEGORIES } from '../../types';
import { X } from 'lucide-react';
import { ProductImageSection } from '../common/ProductImageSection';

export const QuickActionSheet: React.FC = () => {
  const {
    quickActionOpen,
    setQuickActionOpen,
    activeQuickModal,
    setActiveQuickModal,
    products,
    addProduct,
    registerStockIn,
    registerStockOut,
    registerWaste,
    createTask,
    showToast,
    setMobileScreen,
  } = useApp();

  // 0. Nova venda
  const [saleProdId, setSaleProdId] = useState(products[0]?.id || '');
  const [saleQty, setSaleQty] = useState('1');
  const [saleCustomer, setSaleCustomer] = useState('');

  // 1. Novo produto
  const [newProdName, setNewProdName] = useState('');
  const [newProdBrand, setNewProdBrand] = useState('');
  const [newProdVariant, setNewProdVariant] = useState('');
  const [newProdSizeWeight, setNewProdSizeWeight] = useState('');
  const [newProdDescription, setNewProdDescription] = useState('');
  const [newProdCat, setNewProdCat] = useState<Product['category']>('Alimentos');
  const [newProdStock, setNewProdStock] = useState('10');
  const [newProdUnit, setNewProdUnit] = useState<Product['unit']>('un');
  const [newProdMin, setNewProdMin] = useState('5');
  const [newProdPrice, setNewProdPrice] = useState('150');
  const [newProdLoc, setNewProdLoc] = useState<Product['location']>('Cozinha');
  const [newProdSupplier, setNewProdSupplier] = useState('Distribuidora Silva');
  const [newProdImageUrl, setNewProdImageUrl] = useState('');
  const [newProdImageSource, setNewProdImageSource] = useState<'ai' | 'upload' | 'url' | 'default'>('default');
  const [newProdImageIllustrative, setNewProdImageIllustrative] = useState(false);

  // 2. Registar entrada
  const [entryProdId, setEntryProdId] = useState(products[0]?.id || '');
  const [entryQty, setEntryQty] = useState('5');
  const [entrySupplier, setEntrySupplier] = useState('Distribuidora Silva');

  // 3. Registar saída
  const [exitProdId, setExitProdId] = useState(products[0]?.id || '');
  const [exitQty, setExitQty] = useState('2');
  const [exitReason, setExitReason] = useState('Consumo no turno de almoço');

  // 4. Registar desperdício
  const [wasteProdId, setWasteProdId] = useState(products[0]?.id || '');
  const [wasteQty, setWasteQty] = useState('1');
  const [wasteReason, setWasteReason] = useState<
    'Expirado' | 'Danificado' | 'Queima na confeção' | 'Contaminação' | 'Outro'
  >('Expirado');

  // 5. Nova tarefa
  const [taskTitle, setTaskTitle] = useState('');
  const [taskUrgency, setTaskUrgency] = useState<'Alta' | 'Média' | 'Baixa'>('Alta');
  const [taskTimeSlot, setTaskTimeSlot] = useState('10:00 - 11:30');
  const [taskAssignee, setTaskAssignee] = useState('Chef Rafael');

  // Close Quick Menu or active modal on Escape key
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (quickActionOpen) setQuickActionOpen(false);
        if (activeQuickModal) setActiveQuickModal(null);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [quickActionOpen, activeQuickModal, setQuickActionOpen, setActiveQuickModal]);

  const selectedSaleProd = products.find((p) => p.id === (saleProdId || products[0]?.id));
  const estimatedSaleTotal = selectedSaleProd
    ? (parseFloat(saleQty) || 0) * selectedSaleProd.pricePerUnit
    : 0;

  const selectedWasteProd = products.find((p) => p.id === (wasteProdId || products[0]?.id));
  const estimatedWasteCost = selectedWasteProd
    ? (parseFloat(wasteQty) || 0) * selectedWasteProd.pricePerUnit
    : 0;

  const handleOpenAction = (action: QuickActionModalType) => {
    setQuickActionOpen(false);
    if (action === 'desperdicio') {
      setMobileScreen('waste');
      return;
    }
    setActiveQuickModal(action);
  };

  const handleRegisterSale = async (e: React.FormEvent) => {
    e.preventDefault();
    const qty = parseFloat(saleQty);
    const targetProd = selectedSaleProd || products[0];
    if (!qty || qty <= 0 || !targetProd) return;
    const note = saleCustomer.trim()
      ? `Venda — ${saleCustomer.trim()}`
      : 'Venda direta';
    await registerStockOut(targetProd.id, qty, note);
    showToast(
      `Venda registada: ${qty} ${targetProd.unit} de ${targetProd.name} (${(
        qty * targetProd.pricePerUnit
      ).toLocaleString('pt-PT')} MT).`,
      'success'
    );
    setSaleQty('1');
    setSaleCustomer('');
    setActiveQuickModal(null);
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProdName.trim()) return;
    await addProduct({
      sku: `SKU-${Math.floor(1000 + Math.random() * 9000)}`,
      name: newProdName.trim(),
      brand: newProdBrand.trim() || undefined,
      variant: newProdVariant.trim() || undefined,
      sizeWeight: newProdSizeWeight.trim() || undefined,
      description: newProdDescription.trim() || undefined,
      category: newProdCat,
      unit: newProdUnit,
      currentStock: parseFloat(newProdStock) || 0,
      minStock: parseFloat(newProdMin) || 1,
      location: newProdLoc,
      supplier: newProdSupplier,
      pricePerUnit: parseFloat(newProdPrice) || 50,
      imageUrl:
        newProdImageUrl.trim() ||
        'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&auto=format&fit=crop',
      imageSource: newProdImageUrl.trim() ? newProdImageSource : 'default',
      imageIllustrative: newProdImageUrl.trim() ? newProdImageIllustrative : false,
    });
    setNewProdName('');
    setNewProdBrand('');
    setNewProdVariant('');
    setNewProdSizeWeight('');
    setNewProdDescription('');
    setNewProdImageUrl('');
    setNewProdImageSource('default');
    setNewProdImageIllustrative(false);
    setActiveQuickModal(null);
  };

  const handleStockIn = async (e: React.FormEvent) => {
    e.preventDefault();
    const qty = parseFloat(entryQty);
    if (!qty || qty <= 0 || !products[0]) return;
    await registerStockIn(entryProdId || products[0].id, qty, entrySupplier);
    setActiveQuickModal(null);
  };

  const handleStockOut = async (e: React.FormEvent) => {
    e.preventDefault();
    const qty = parseFloat(exitQty);
    if (!qty || qty <= 0 || !products[0]) return;
    await registerStockOut(exitProdId || products[0].id, qty, exitReason);
    setActiveQuickModal(null);
  };

  const handleRegisterWaste = async (e: React.FormEvent) => {
    e.preventDefault();
    const qty = parseFloat(wasteQty);
    if (!qty || qty <= 0 || !selectedWasteProd) return;
    await registerWaste(
      selectedWasteProd.id,
      qty,
      selectedWasteProd.unit,
      wasteReason,
      estimatedWasteCost
    );
    setActiveQuickModal(null);
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    await createTask({
      title: taskTitle.trim(),
      urgency: taskUrgency,
      timeSlot: taskTimeSlot,
      assignee: taskAssignee,
    });
    setTaskTitle('');
    setActiveQuickModal(null);
  };

  return (
    <>
      {/* Safe Stock Quick Action Sheet Overlay & Floating Menu */}
      <AnimatePresence>
        {quickActionOpen && (
          <>
            {/* Overlay */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22 }}
              onClick={() => setQuickActionOpen(false)}
              className="fixed inset-0 bg-[#0f172a]/[0.28] backdrop-blur-[3px] z-40 lg:hidden"
            />

            {/* Quick Action Sheet Card */}
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Ações rápidas"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              transition={{ duration: 0.24, ease: 'easeOut' }}
              className="fixed bottom-[98px] md:bottom-[115px] left-1/2 -translate-x-1/2 w-[min(440px,calc(100%-28px))] bg-white dark:bg-[#121f35] rounded-[22px] p-[22px] z-[55] shadow-[0_15px_50px_rgba(15,23,42,0.15)] border border-[#edf0f4] dark:border-white/10 lg:hidden"
            >
              {/* Heading */}
              <div className="flex justify-between items-center mb-5">
                <div>
                  <h3 className="text-[19px] font-bold text-[#252b36] dark:text-white leading-tight">
                    O que pretende fazer?
                  </h3>
                  <p className="text-xs text-[#8992a2] dark:text-[#8ea3bf] mt-1">
                    Escolha uma operação rápida
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setQuickActionOpen(false)}
                  aria-label="Fechar menu rápido"
                  className="w-[34px] h-[34px] border-0 rounded-full bg-[#f3f5f8] dark:bg-white/10 text-[#64748b] dark:text-slate-300 grid place-items-center cursor-pointer hover:bg-[#e7ebf1] dark:hover:bg-white/20 transition-colors shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* 2x2 Action Grid */}
              <div className="grid grid-cols-2 gap-[11px]">
                {/* Nova venda */}
                <button
                  type="button"
                  onClick={() => handleOpenAction('nova_venda')}
                  className="border border-[#edf0f4] dark:border-white/10 bg-white dark:bg-white/[0.03] rounded-[14px] px-[13px] py-4 text-left cursor-pointer transition-all duration-200 hover:border-[#bfdbfe] dark:hover:border-blue-500/40 hover:bg-[#f8fbff] dark:hover:bg-blue-500/10 hover:-translate-y-0.5 active:scale-[0.98]"
                >
                  <div className="w-[39px] h-[39px] bg-[#eff6ff] dark:bg-blue-500/15 text-[#2563eb] dark:text-[#60a5fa] rounded-[11px] grid place-items-center mb-3">
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      className="w-[21px] h-[21px]"
                    >
                      <circle cx="9" cy="21" r="1" />
                      <circle cx="20" cy="21" r="1" />
                      <path d="M1 1h4l2.68 13.39a2 2 0 002 1.61h9.72a2 2 0 002-1.61L23 6H6" />
                    </svg>
                  </div>
                  <strong className="block text-[13px] font-bold text-[#252b36] dark:text-white mb-[5px]">
                    Nova venda
                  </strong>
                  <span className="block text-[11px] text-[#8992a2] dark:text-[#8ea3bf] leading-[1.4]">
                    Registar uma venda
                  </span>
                </button>

                {/* Adicionar produto */}
                <button
                  type="button"
                  onClick={() => handleOpenAction('novo_produto')}
                  className="border border-[#edf0f4] dark:border-white/10 bg-white dark:bg-white/[0.03] rounded-[14px] px-[13px] py-4 text-left cursor-pointer transition-all duration-200 hover:border-[#bfdbfe] dark:hover:border-blue-500/40 hover:bg-[#f8fbff] dark:hover:bg-blue-500/10 hover:-translate-y-0.5 active:scale-[0.98]"
                >
                  <div className="w-[39px] h-[39px] bg-[#eff6ff] dark:bg-blue-500/15 text-[#2563eb] dark:text-[#60a5fa] rounded-[11px] grid place-items-center mb-3">
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      className="w-[21px] h-[21px]"
                    >
                      <path d="M12 3v18M3 12h18" />
                      <rect x="3" y="3" width="18" height="18" rx="4" />
                    </svg>
                  </div>
                  <strong className="block text-[13px] font-bold text-[#252b36] dark:text-white mb-[5px]">
                    Adicionar produto
                  </strong>
                  <span className="block text-[11px] text-[#8992a2] dark:text-[#8ea3bf] leading-[1.4]">
                    Cadastrar novo produto
                  </span>
                </button>

                {/* Entrada de stock */}
                <button
                  type="button"
                  onClick={() => handleOpenAction('entrada')}
                  className="border border-[#edf0f4] dark:border-white/10 bg-white dark:bg-white/[0.03] rounded-[14px] px-[13px] py-4 text-left cursor-pointer transition-all duration-200 hover:border-[#bfdbfe] dark:hover:border-blue-500/40 hover:bg-[#f8fbff] dark:hover:bg-blue-500/10 hover:-translate-y-0.5 active:scale-[0.98]"
                >
                  <div className="w-[39px] h-[39px] bg-[#eff6ff] dark:bg-blue-500/15 text-[#2563eb] dark:text-[#60a5fa] rounded-[11px] grid place-items-center mb-3">
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      className="w-[21px] h-[21px]"
                    >
                      <path d="M12 16V4m-5 5 5-5 5 5" />
                      <path d="M4 16v4h16v-4" />
                    </svg>
                  </div>
                  <strong className="block text-[13px] font-bold text-[#252b36] dark:text-white mb-[5px]">
                    Entrada de stock
                  </strong>
                  <span className="block text-[11px] text-[#8992a2] dark:text-[#8ea3bf] leading-[1.4]">
                    Registar mercadoria recebida
                  </span>
                </button>

                {/* Saída de stock */}
                <button
                  type="button"
                  onClick={() => handleOpenAction('saida')}
                  className="border border-[#edf0f4] dark:border-white/10 bg-white dark:bg-white/[0.03] rounded-[14px] px-[13px] py-4 text-left cursor-pointer transition-all duration-200 hover:border-[#bfdbfe] dark:hover:border-blue-500/40 hover:bg-[#f8fbff] dark:hover:bg-blue-500/10 hover:-translate-y-0.5 active:scale-[0.98]"
                >
                  <div className="w-[39px] h-[39px] bg-[#eff6ff] dark:bg-blue-500/15 text-[#2563eb] dark:text-[#60a5fa] rounded-[11px] grid place-items-center mb-3">
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      className="w-[21px] h-[21px]"
                    >
                      <path d="M12 4v12m-5-5 5 5 5-5" />
                      <path d="M4 16v4h16v-4" />
                    </svg>
                  </div>
                  <strong className="block text-[13px] font-bold text-[#252b36] dark:text-white mb-[5px]">
                    Saída de stock
                  </strong>
                  <span className="block text-[11px] text-[#8992a2] dark:text-[#8ea3bf] leading-[1.4]">
                    Registar uma saída
                  </span>
                </button>
              </div>

              {/* Full-width action: Criar tarefa */}
              <button
                type="button"
                onClick={() => handleOpenAction('nova_tarefa')}
                className="w-full flex items-center gap-[13px] mt-[11px] p-[14px] bg-[#f8fafc] dark:bg-white/[0.04] border border-[#edf0f4] dark:border-white/10 rounded-[13px] text-left cursor-pointer transition-all duration-200 hover:border-[#bfdbfe] dark:hover:border-blue-500/40 hover:bg-[#f1f6ff] dark:hover:bg-blue-500/10 active:scale-[0.99]"
              >
                <div className="w-[39px] h-[39px] bg-[#eff6ff] dark:bg-blue-500/15 text-[#2563eb] dark:text-[#60a5fa] rounded-[11px] grid place-items-center shrink-0">
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    className="w-[21px] h-[21px]"
                  >
                    <path d="M9 11l3 3L22 4" />
                    <path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11" />
                  </svg>
                </div>
                <div>
                  <strong className="block text-[13px] font-bold text-[#252b36] dark:text-white">
                    Criar tarefa
                  </strong>
                  <span className="block text-[11px] text-[#8992a2] dark:text-[#8ea3bf] mt-1">
                    Atribuir uma atividade a um funcionário
                  </span>
                </div>
              </button>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Action Modals */}
      <AnimatePresence>
        {activeQuickModal && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setActiveQuickModal(null)}
              className="absolute inset-0 bg-[#07111e]/75 backdrop-blur-sm"
            />

            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 10 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 10 }}
              className="relative w-full max-w-md bg-white dark:bg-[#121f35] rounded-3xl p-6 shadow-2xl border border-[#E7ECF3] dark:border-white/10 z-10 max-h-[90vh] overflow-y-auto"
            >
              {/* Modal Header */}
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-white/10 mb-4">
                <div className="flex items-center gap-2.5">
                  <span className="text-lg font-bold text-[#121b2e] dark:text-white">
                    {activeQuickModal === 'nova_venda' && 'Registar Nova Venda'}
                    {activeQuickModal === 'novo_produto' && 'Novo Produto de Stock'}
                    {activeQuickModal === 'entrada' && 'Registar Entrada de Mercadoria'}
                    {activeQuickModal === 'saida' && 'Registar Saída / Consumo'}
                    {activeQuickModal === 'desperdicio' && 'Registar Desperdício & Quebras'}
                    {activeQuickModal === 'nova_tarefa' && 'Criar Nova Tarefa Operacional'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveQuickModal(null)}
                  className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/20 transition-colors flex items-center justify-center text-slate-500 dark:text-slate-300 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* 0. Modal: Nova Venda */}
              {activeQuickModal === 'nova_venda' && (
                <form
                  onSubmit={handleRegisterSale}
                  className="space-y-3.5 text-xs text-[#121b2e] dark:text-white"
                >
                  <div>
                    <label className="block font-semibold mb-1">Produto Vendido</label>
                    <select
                      value={saleProdId}
                      onChange={(e) => setSaleProdId(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-[#192742] outline-none text-sm font-semibold"
                    >
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({p.currentStock} {p.unit} — {p.pricePerUnit} MT/{p.unit})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold mb-1">Quantidade</label>
                      <input
                        type="number"
                        step="0.1"
                        min="0.1"
                        required
                        value={saleQty}
                        onChange={(e) => setSaleQty(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 outline-none text-sm font-bold font-mono tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Cliente / Mesa (opcional)</label>
                      <input
                        type="text"
                        placeholder="Ex: Balcão, Mesa 4..."
                        value={saleCustomer}
                        onChange={(e) => setSaleCustomer(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 outline-none"
                      />
                    </div>
                  </div>

                  <div className="p-3 rounded-2xl bg-[#eff6ff] dark:bg-blue-950/30 border border-blue-200/70 dark:border-blue-900/50 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#2563eb] dark:text-[#60a5fa]">
                        Total da Venda
                      </span>
                      <p className="text-xs text-[#555e68] dark:text-[#8ea3bf] font-mono tabular-nums">
                        {selectedSaleProd?.pricePerUnit || 0} MT / {selectedSaleProd?.unit || 'un'}
                      </p>
                    </div>
                    <span className="text-base font-extrabold font-mono tabular-nums text-[#2563eb] dark:text-[#60a5fa]">
                      {estimatedSaleTotal.toLocaleString('pt-PT')} MT
                    </span>
                  </div>

                  <button
                    type="submit"
                    className="w-full mt-2 py-3 rounded-xl bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-bold text-sm shadow-lg shadow-blue-600/25 transition-all cursor-pointer"
                  >
                    Confirmar Venda
                  </button>
                </form>
              )}

              {/* 1. Modal: Novo Produto */}
              {activeQuickModal === 'novo_produto' && (
                <form
                  onSubmit={handleCreateProduct}
                  className="space-y-3.5 text-xs text-[#121b2e] dark:text-white"
                >
                  <div>
                    <label className="block font-semibold mb-1">Nome do Produto</label>
                    <input
                      type="text"
                      required
                      placeholder="Ex: Coca-Cola 350 ml, Arroz 5 kg, Samsung Galaxy A56..."
                      value={newProdName}
                      onChange={(e) => setNewProdName(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 outline-none focus:border-[#2563EB]"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold mb-1">Marca (opcional)</label>
                      <input
                        type="text"
                        placeholder="Ex: Mimosa, Nike, OMO"
                        value={newProdBrand}
                        onChange={(e) => setNewProdBrand(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 outline-none focus:border-[#2563EB]"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Tamanho / Peso</label>
                      <input
                        type="text"
                        placeholder="Ex: 350 ml, 5 kg, 1 L"
                        value={newProdSizeWeight}
                        onChange={(e) => setNewProdSizeWeight(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 outline-none focus:border-[#2563EB]"
                      />
                    </div>
                  </div>

                  {/* Imagem do Produto (Gerar com IA / Carregar / URL) */}
                  <ProductImageSection
                    compact
                    imageUrl={newProdImageUrl}
                    imageSource={newProdImageSource}
                    imageIllustrative={newProdImageIllustrative}
                    onChangeImage={({ imageUrl: nextUrl, imageSource: nextSrc, imageIllustrative: nextIll }) => {
                      setNewProdImageUrl(nextUrl);
                      setNewProdImageSource(nextSrc);
                      setNewProdImageIllustrative(nextIll);
                    }}
                    productContext={{
                      productName: newProdName,
                      brand: newProdBrand,
                      category: newProdCat,
                      variant: newProdVariant,
                      sizeWeight: newProdSizeWeight,
                      description: newProdDescription,
                    }}
                    onUpdateDetails={(details) => {
                      if (details.brand !== undefined) setNewProdBrand(details.brand);
                      if (details.variant !== undefined) setNewProdVariant(details.variant);
                      if (details.sizeWeight !== undefined) setNewProdSizeWeight(details.sizeWeight);
                      if (details.description !== undefined) setNewProdDescription(details.description);
                    }}
                  />

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold mb-1">Categoria</label>
                      <select
                        value={newProdCat}
                        onChange={(e) => setNewProdCat(e.target.value as Product['category'])}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-[#192742] outline-none"
                      >
                        {ALL_PRODUCT_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Localização</label>
                      <select
                        value={newProdLoc}
                        onChange={(e) => setNewProdLoc(e.target.value as Product['location'])}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-[#192742] outline-none"
                      >
                        <option value="Cozinha">Cozinha</option>
                        <option value="Bar">Bar</option>
                        <option value="Armazém">Armazém</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block font-semibold mb-1">Qtd Inicial</label>
                      <input
                        type="number"
                        step="0.1"
                        required
                        value={newProdStock}
                        onChange={(e) => setNewProdStock(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Unidade</label>
                      <select
                        value={newProdUnit}
                        onChange={(e) => setNewProdUnit(e.target.value as Product['unit'])}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-[#192742] outline-none"
                      >
                        <option value="un">un</option>
                        <option value="kg">kg</option>
                        <option value="l">l</option>
                        <option value="ml">ml</option>
                        <option value="g">g</option>
                        <option value="cx">cx</option>
                        <option value="pct">pct</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Mínimo</label>
                      <input
                        type="number"
                        step="0.1"
                        required
                        value={newProdMin}
                        onChange={(e) => setNewProdMin(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold mb-1">Preço Unitário (MT)</label>
                      <input
                        type="number"
                        required
                        value={newProdPrice}
                        onChange={(e) => setNewProdPrice(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Fornecedor</label>
                      <select
                        value={newProdSupplier}
                        onChange={(e) => setNewProdSupplier(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-[#192742] outline-none"
                      >
                        <option value="Distribuidora Silva">Distribuidora Silva</option>
                        <option value="Lacticínios Sul">Lacticínios Sul</option>
                        <option value="Hortas de Maputo">Hortas de Maputo</option>
                        <option value="Cervejas de Moçambique">Cervejas de Moçambique</option>
                      </select>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full mt-2 py-3 rounded-xl bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-bold text-sm shadow-lg shadow-blue-600/30 transition-all cursor-pointer"
                  >
                    Guardar Produto
                  </button>
                </form>
              )}

              {/* 2. Modal: Registar Entrada */}
              {activeQuickModal === 'entrada' && (
                <form
                  onSubmit={handleStockIn}
                  className="space-y-3.5 text-xs text-[#121b2e] dark:text-white"
                >
                  <div>
                    <label className="block font-semibold mb-1">Produto a Receber</label>
                    <select
                      value={entryProdId}
                      onChange={(e) => setEntryProdId(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-[#192742] outline-none text-sm font-semibold"
                    >
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({p.currentStock} {p.unit} atuais)
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold mb-1">Quantidade Recebida</label>
                      <input
                        type="number"
                        step="0.1"
                        required
                        value={entryQty}
                        onChange={(e) => setEntryQty(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 outline-none text-sm font-bold"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Fornecedor</label>
                      <select
                        value={entrySupplier}
                        onChange={(e) => setEntrySupplier(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-[#192742] outline-none text-xs"
                      >
                        <option value="Distribuidora Silva">Distribuidora Silva</option>
                        <option value="Lacticínios Sul">Lacticínios Sul</option>
                        <option value="Hortas de Maputo">Hortas de Maputo</option>
                        <option value="Cervejas de Moçambique">Cervejas de Moçambique</option>
                      </select>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full mt-2 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-lg shadow-emerald-600/30 transition-all cursor-pointer"
                  >
                    Confirmar Entrada de Stock
                  </button>
                </form>
              )}

              {/* 3. Modal: Registar Saída */}
              {activeQuickModal === 'saida' && (
                <form
                  onSubmit={handleStockOut}
                  className="space-y-3.5 text-xs text-[#121b2e] dark:text-white"
                >
                  <div>
                    <label className="block font-semibold mb-1">Produto a Retirar</label>
                    <select
                      value={exitProdId}
                      onChange={(e) => setExitProdId(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-[#192742] outline-none text-sm font-semibold"
                    >
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({p.currentStock} {p.unit} disponíveis)
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold mb-1">Quantidade para Saída</label>
                    <input
                      type="number"
                      step="0.1"
                      required
                      value={exitQty}
                      onChange={(e) => setExitQty(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 outline-none text-sm font-bold"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold mb-1">Finalidade / Motivo</label>
                    <input
                      type="text"
                      value={exitReason}
                      onChange={(e) => setExitReason(e.target.value)}
                      placeholder="Ex: Turno de Almoço, Bar, Reposição..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full mt-2 py-3 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-sm shadow-lg shadow-amber-600/30 transition-all cursor-pointer"
                  >
                    Confirmar Saída para Produção
                  </button>
                </form>
              )}

              {/* 4. Modal: Registar Desperdício */}
              {activeQuickModal === 'desperdicio' && (
                <form
                  onSubmit={handleRegisterWaste}
                  className="space-y-3.5 text-xs text-[#121b2e] dark:text-white"
                >
                  <div>
                    <label className="block font-semibold mb-1">Item com Quebra / Perda</label>
                    <select
                      value={wasteProdId}
                      onChange={(e) => setWasteProdId(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-[#192742] outline-none text-sm font-semibold"
                    >
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({p.currentStock} {p.unit})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold mb-1">Quantidade Descartada</label>
                      <input
                        type="number"
                        step="0.1"
                        required
                        value={wasteQty}
                        onChange={(e) => setWasteQty(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 outline-none text-sm font-bold text-rose-600"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Motivo da Quebra</label>
                      <select
                        value={wasteReason}
                        onChange={(e) =>
                          setWasteReason(
                            e.target.value as
                              | 'Expirado'
                              | 'Danificado'
                              | 'Queima na confeção'
                              | 'Contaminação'
                              | 'Outro'
                          )
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-[#192742] outline-none text-xs"
                      >
                        <option value="Expirado">Expirado</option>
                        <option value="Danificado">Danificado</option>
                        <option value="Queima na confeção">Queima na confeção</option>
                        <option value="Contaminação">Contaminação</option>
                        <option value="Outro">Outro</option>
                      </select>
                    </div>
                  </div>

                  <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-rose-600">
                        Perda Financeira Calculada
                      </span>
                      <p className="text-xs text-[#555e68] dark:text-[#8ea3bf]">
                        Preço médio: {selectedWasteProd?.pricePerUnit || 0} MT /{' '}
                        {selectedWasteProd?.unit || 'un'}
                      </p>
                    </div>
                    <span className="text-base font-extrabold font-mono tabular-nums text-rose-600">
                      {estimatedWasteCost.toLocaleString('pt-PT')} MT
                    </span>
                  </div>

                  <button
                    type="submit"
                    className="w-full mt-2 py-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-sm shadow-lg shadow-rose-600/30 transition-all cursor-pointer"
                  >
                    Registar Desperdício no Relatório
                  </button>
                </form>
              )}

              {/* 5. Modal: Nova Tarefa */}
              {activeQuickModal === 'nova_tarefa' && (
                <form
                  onSubmit={handleCreateTask}
                  className="space-y-3.5 text-xs text-[#121b2e] dark:text-white"
                >
                  <div>
                    <label className="block font-semibold mb-1">Título da Tarefa</label>
                    <input
                      type="text"
                      required
                      placeholder="Ex: Contar stock do bar, Limpeza câmara..."
                      value={taskTitle}
                      onChange={(e) => setTaskTitle(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 outline-none text-sm font-semibold"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold mb-1">Horário / Turno</label>
                      <input
                        type="text"
                        value={taskTimeSlot}
                        onChange={(e) => setTaskTimeSlot(e.target.value)}
                        placeholder="Ex: 10:00 - 11:30"
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Prioridade</label>
                      <select
                        value={taskUrgency}
                        onChange={(e) =>
                          setTaskUrgency(e.target.value as 'Alta' | 'Média' | 'Baixa')
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-[#192742] outline-none font-semibold"
                      >
                        <option value="Alta">Alta</option>
                        <option value="Média">Média</option>
                        <option value="Baixa">Baixa</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block font-semibold mb-1">Responsável</label>
                    <select
                      value={taskAssignee}
                      onChange={(e) => setTaskAssignee(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-[#192742] outline-none"
                    >
                      <option value="Chef Rafael">Chef Rafael</option>
                      <option value="Sub-chefe João">Sub-chefe João</option>
                      <option value="Equipa Cozinha">Equipa Cozinha</option>
                      <option value="Equipa Bar">Equipa Bar</option>
                    </select>
                  </div>

                  <button
                    type="submit"
                    className="w-full mt-2 py-3 rounded-xl bg-[#2563eb] hover:bg-[#1d4ed8] text-white font-bold text-sm shadow-lg shadow-blue-600/30 transition-all cursor-pointer"
                  >
                    Adicionar Tarefa
                  </button>
                </form>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
