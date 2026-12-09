import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowLeft,
  MoreVertical,
  Trash2,
  AlertTriangle,
  Repeat,
  Camera,
  Search,
  Check,
  CheckCircle2,
  Sparkles,
  Sliders,
  FileDown,
  History,
  X,
  Plus,
  Scale,
  DollarSign,
  ShieldAlert,
  ArrowRight,
  RotateCcw,
  UploadCloud,
  CheckSquare
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Product, WasteRecord, WasteReason } from '../../types';

interface WasteDraft {
  productId: string;
  quantity: string;
  unit: 'kg' | 'un' | 'g';
  reason: WasteReason;
  otherReasonText: string;
  note: string;
  location: string;
}

export const MobileWaste: React.FC = () => {
  const {
    products,
    selectedProduct,
    setSelectedProduct,
    setMobileScreen,
    registerWaste,
    revertWaste,
    createTask,
    wasteRecords,
    wastePercentageToday,
    showToast
  } = useApp();

  // Load draft or default
  const savedDraft = useMemo<WasteDraft | null>(() => {
    try {
      const data = localStorage.getItem('estokio_waste_draft');
      if (data) return JSON.parse(data);
    } catch (e) {}
    return null;
  }, []);

  // Initial product resolution: selectedProduct -> draft -> "Tomate" -> first product
  const initialProduct = useMemo(() => {
    if (selectedProduct) return selectedProduct;
    if (savedDraft?.productId) {
      const p = products.find((prod) => prod.id === savedDraft.productId);
      if (p) return p;
    }
    const tomate = products.find((p) => p.name.toLowerCase().includes('tomate'));
    return tomate || products[0] || null;
  }, [selectedProduct, savedDraft, products]);

  const [currentProduct, setCurrentProduct] = useState<Product | null>(initialProduct);
  const [selectedLocation, setSelectedLocation] = useState<string>(
    savedDraft?.location || initialProduct?.location || 'Cozinha'
  );
  const [quantity, setQuantity] = useState<string>(savedDraft?.quantity || '2,0');
  const [unit, setUnit] = useState<'kg' | 'un' | 'g'>(savedDraft?.unit || (initialProduct?.unit === 'un' ? 'un' : 'kg'));
  const [selectedReason, setSelectedReason] = useState<WasteReason>(savedDraft?.reason || 'Expirado');
  const [otherReasonText, setOtherReasonText] = useState<string>(savedDraft?.otherReasonText || '');
  const [note, setNote] = useState<string>(savedDraft?.note || '');
  const [evidencePhoto, setEvidencePhoto] = useState<string | null>(null);

  // UI state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [lastRegisteredWaste, setLastRegisteredWaste] = useState<{
    id: string;
    productName: string;
    productId: string;
    quantity: number;
    unit: string;
    cost: number;
    reason: string;
  } | null>(null);

  // Undo Banner state (8s timer)
  const [undoBanner, setUndoBanner] = useState<{
    wasteId: string;
    productId: string;
    quantity: number;
    productName: string;
    secondsLeft: number;
  } | null>(null);

  // Modals & Sheets
  const [menuOpen, setMenuOpen] = useState(false);
  const [locationSheetOpen, setLocationSheetOpen] = useState(false);
  const [productPickerOpen, setProductPickerOpen] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const [targetModalOpen, setTargetModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [toleranceTarget, setToleranceTarget] = useState(3.0);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [taskCreatedFeedback, setTaskCreatedFeedback] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Sync draft to localStorage on change
  useEffect(() => {
    if (isSuccess || !currentProduct) return;
    const draft: WasteDraft = {
      productId: currentProduct.id,
      quantity,
      unit,
      reason: selectedReason,
      otherReasonText,
      note,
      location: selectedLocation
    };
    localStorage.setItem('estokio_waste_draft', JSON.stringify(draft));
  }, [currentProduct, quantity, unit, selectedReason, otherReasonText, note, selectedLocation, isSuccess]);

  // Undo countdown timer
  useEffect(() => {
    if (!undoBanner) return;
    if (undoBanner.secondsLeft <= 0) {
      setUndoBanner(null);
      return;
    }
    const timer = setInterval(() => {
      setUndoBanner((prev) => (prev ? { ...prev, secondsLeft: prev.secondsLeft - 1 } : null));
    }, 1000);
    return () => clearInterval(timer);
  }, [undoBanner]);

  if (!currentProduct) {
    return (
      <div className="p-8 text-center text-slate-500">
        <p>Nenhum produto encontrado no inventário.</p>
        <button
          onClick={() => setMobileScreen('stock')}
          className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-bold"
        >
          Ir para Inventário
        </button>
      </div>
    );
  }

  // Unit conversion helper to product base unit
  const parsedQty = parseFloat(quantity.replace(',', '.')) || 0;
  let effectiveQtyInBaseUnit = parsedQty;
  if (currentProduct.unit === 'kg' && unit === 'g') {
    effectiveQtyInBaseUnit = parsedQty / 1000;
  } else if (currentProduct.unit === 'kg' && unit === 'un') {
    // Standard piece weight conversion (approx. 0.15kg for fruit/vegetables)
    effectiveQtyInBaseUnit = parsedQty * 0.15;
  }

  const currentStock = currentProduct.currentStock || 0;
  const cost = Math.round(effectiveQtyInBaseUnit * (currentProduct.pricePerUnit || 0));

  // Percentage of current lot impact
  const lotImpactPct = currentStock > 0 ? (effectiveQtyInBaseUnit / currentStock) * 100 : 0;
  const isExceedingStock = effectiveQtyInBaseUnit > currentStock;

  // Audit requirement rule: Expirado, Contaminação, or loss > 5kg, or > 5% of lot
  const requiresAudit =
    selectedReason === 'Expirado' ||
    selectedReason === 'Contaminação' ||
    effectiveQtyInBaseUnit > 5 ||
    lotImpactPct > 5;

  // Remaining stock and loss risk for preventive card
  const remainingStockAfterWaste = Math.max(0, currentStock - effectiveQtyInBaseUnit);
  const potentialRemainingLoss = Math.round(remainingStockAfterWaste * currentProduct.pricePerUnit);

  // Quick Chips
  const reasonChips: WasteReason[] = [
    'Expirado',
    'Danificado',
    'Queima na confeção',
    'Contaminação',
    'Erro de preparo',
    'Devolução',
    'Outro'
  ];

  // Reasons full descriptions for dropdown
  const reasonLabels: Record<WasteReason, string> = {
    Expirado: 'Produto fora da validade (Expirado)',
    Danificado: 'Danificado por manuseio ou transporte',
    'Queima na confeção': 'Queima / carbonização no fogão / forno',
    Contaminação: 'Contaminação cruzada / odor impróprio',
    'Erro de preparo': 'Erro de receita, corte ou dosagem',
    Devolução: 'Devolvido pelo cliente no salão',
    Outro: 'Outro motivo operacional (especificar)'
  };

  // Image Upload handler
  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        setEvidencePhoto(reader.result as string);
        showToast('Foto da evidência anexada com sucesso!', 'info');
      };
      reader.readAsDataURL(file);
    }
  };

  // Form submission
  const handleSubmit = async () => {
    if (effectiveQtyInBaseUnit <= 0) {
      setValidationError('Insira uma quantidade válida maior que zero.');
      return;
    }
    if (isExceedingStock) {
      setValidationError(`Quantidade excede o stock disponível. Só tens ${currentStock} ${currentProduct.unit}!`);
      return;
    }
    if (selectedReason === 'Outro' && !otherReasonText.trim()) {
      setValidationError('Por favor especifique o motivo da quebra no campo de texto.');
      return;
    }

    setValidationError(null);
    setIsSubmitting(true);

    try {
      const finalReason = selectedReason === 'Outro' ? `Outro: ${otherReasonText.trim()}` : selectedReason;
      const finalNote = [
        note.trim(),
        unit !== currentProduct.unit ? `(Convertido de ${quantity} ${unit})` : ''
      ]
        .filter(Boolean)
        .join(' ');

      const wasteId = await registerWaste(
        currentProduct.id,
        effectiveQtyInBaseUnit,
        currentProduct.unit,
        finalReason,
        cost,
        {
          note: finalNote,
          evidencePhoto: evidencePhoto || undefined,
          requiresAudit
        }
      );

      // If Audit is mandatory, automatically spawn a high-priority audit task
      if (requiresAudit) {
        await createTask({
          title: `Auditar quebra: ${currentProduct.name} (${effectiveQtyInBaseUnit.toFixed(1)} ${currentProduct.unit})`,
          urgency: 'Alta',
          timeSlot: '11:00 - 12:30',
          assignee: 'Chef Rafael',
          category: 'Cozinha'
        });
      }

      // Check if daily waste exceeds threshold
      if (wastePercentageToday > toleranceTarget) {
        showToast(`Alerta: Desperdício de hoje (${wastePercentageToday}%) excedeu a meta (${toleranceTarget}%)!`, 'warning');
      }

      // Setup Undo Banner
      setUndoBanner({
        wasteId,
        productId: currentProduct.id,
        quantity: effectiveQtyInBaseUnit,
        productName: currentProduct.name,
        secondsLeft: 8
      });

      // Clear draft
      localStorage.removeItem('estokio_waste_draft');

      setLastRegisteredWaste({
        id: wasteId,
        productName: currentProduct.name,
        productId: currentProduct.id,
        quantity: effectiveQtyInBaseUnit,
        unit: currentProduct.unit,
        cost,
        reason: finalReason
      });

      setIsSuccess(true);
      showToast('Desperdício registado com sucesso!', 'success');
    } catch (err) {
      showToast('Erro ao registar desperdício. Tente novamente.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Undo Handler
  const handleUndo = async () => {
    if (!undoBanner) return;
    await revertWaste(undoBanner.wasteId, undoBanner.productId, undoBanner.quantity);
    setUndoBanner(null);
    setIsSuccess(false);
  };

  // Preventive task creator
  const handleCreatePreventiveTask = async () => {
    await createTask({
      title: `Preparar molho base com excedente de ${currentProduct.name}`,
      urgency: 'Alta',
      timeSlot: '11:00 - 12:30',
      assignee: 'Chef Rafael',
      category: 'Cozinha'
    });
    setTaskCreatedFeedback(true);
    showToast(`Tarefa de prevenção criada para ${currentProduct.name}!`, 'success');
    setTimeout(() => setTaskCreatedFeedback(false), 3000);
  };

  // Export CSV
  const handleExportCSV = () => {
    const headers = ['ID', 'Data/Hora', 'Produto', 'Quantidade', 'Unidade', 'Custo (MT)', 'Motivo', 'Local', 'Auditoria'];
    const rows = wasteRecords.map((r) => [
      r.id,
      r.timestamp,
      `"${r.productName}"`,
      r.quantity,
      r.unit,
      r.cost,
      `"${r.reason}"`,
      `"${r.location}"`,
      r.requiresAudit ? 'Sim' : 'Não'
    ]);
    const csvContent = [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `desperdicio-estokio-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setMenuOpen(false);
    showToast('Ficheiro CSV exportado com sucesso!', 'info');
  };

  // Filtered products for picker
  const filteredProducts = products.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.category.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSearch;
  });

  return (
    <div className="w-full min-h-screen bg-[#F4F6FB] dark:bg-[#09111e] pb-28">
      {/* 1. Header */}
      <header className="sticky top-0 z-30 bg-white dark:bg-[#121f35] border-b border-[#c2c6d8]/40 dark:border-white/10 px-4 py-3 flex items-center justify-between shadow-xs">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setMobileScreen('home')}
            aria-label="Voltar"
            className="w-10 h-10 rounded-xl flex items-center justify-center text-[#246bfd] hover:bg-blue-50 dark:hover:bg-blue-900/20 active:scale-95 transition-all cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5 stroke-[2.4]" />
          </button>
          <div>
            <h1 className="text-lg font-bold text-[#121b2e] dark:text-white tracking-tight">Desperdício</h1>
            <p className="text-[11px] text-[#555e68] dark:text-[#8ea3bf]">Controlo de quebras diárias</p>
          </div>
        </div>

        {/* 3-dots Menu Button */}
        <div className="relative">
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Mais opções"
            className="w-10 h-10 rounded-xl flex items-center justify-center text-[#555e68] dark:text-[#8ea3bf] hover:bg-slate-100 dark:hover:bg-white/10 active:scale-95 transition-all cursor-pointer"
          >
            <MoreVertical className="w-5 h-5" />
          </button>

          {/* Dropdown Menu */}
          <AnimatePresence>
            {menuOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: -8 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: -8 }}
                  className="absolute right-0 mt-2 w-56 bg-white dark:bg-[#121f35] rounded-2xl shadow-xl border border-[#c2c6d8]/30 dark:border-white/10 py-1.5 z-50 overflow-hidden"
                >
                  <button
                    onClick={() => {
                      setMenuOpen(false);
                      setHistoryModalOpen(true);
                    }}
                    className="w-full px-4 py-2.5 text-left text-xs font-semibold text-[#121b2e] dark:text-white hover:bg-slate-50 dark:hover:bg-white/5 flex items-center gap-2.5 transition-colors cursor-pointer"
                  >
                    <History className="w-4 h-4 text-[#246bfd]" />
                    <span>Histórico de quebras</span>
                  </button>
                  <button
                    onClick={() => {
                      setMenuOpen(false);
                      setTargetModalOpen(true);
                    }}
                    className="w-full px-4 py-2.5 text-left text-xs font-semibold text-[#121b2e] dark:text-white hover:bg-slate-50 dark:hover:bg-white/5 flex items-center gap-2.5 transition-colors cursor-pointer"
                  >
                    <Sliders className="w-4 h-4 text-amber-500" />
                    <span>Definir meta ({toleranceTarget}%)</span>
                  </button>
                  <div className="h-px bg-slate-100 dark:bg-white/10 my-1" />
                  <button
                    onClick={handleExportCSV}
                    className="w-full px-4 py-2.5 text-left text-xs font-semibold text-[#121b2e] dark:text-white hover:bg-slate-50 dark:hover:bg-white/5 flex items-center gap-2.5 transition-colors cursor-pointer"
                  >
                    <FileDown className="w-4 h-4 text-emerald-600" />
                    <span>Exportar CSV</span>
                  </button>
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>
      </header>

      {/* Floating Undo Banner (8-second countdown) */}
      <AnimatePresence>
        {undoBanner && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="sticky top-14 z-20 px-4 pt-2"
          >
            <div className="bg-[#121f35] text-white rounded-2xl p-3 shadow-xl border border-rose-500/30 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse shrink-0" />
                <p className="text-xs truncate">
                  <span className="font-bold">{undoBanner.productName}</span> (-{undoBanner.quantity} un) registado.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={handleUndo}
                  className="px-3 py-1 bg-white text-[#121f35] hover:bg-slate-100 rounded-lg text-xs font-extrabold flex items-center gap-1 active:scale-95 transition-all shadow-sm cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Desfazer ({undoBanner.secondsLeft}s)</span>
                </button>
              </div>
            </div>
            {/* Progress countdown line */}
            <div className="w-full bg-rose-900/40 h-1 rounded-full overflow-hidden mt-1">
              <motion.div
                initial={{ width: '100%' }}
                animate={{ width: '0%' }}
                transition={{ duration: 8, ease: 'linear' }}
                className="h-full bg-rose-500"
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 2. Success Summary View */}
      {isSuccess && lastRegisteredWaste ? (
        <main className="px-4 pt-6 max-w-lg mx-auto space-y-4">
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white dark:bg-[#121f35] rounded-3xl p-6 border border-[#c2c6d8]/40 dark:border-white/10 shadow-lg text-center space-y-4"
          >
            <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 mx-auto flex items-center justify-center shadow-inner">
              <CheckCircle2 className="w-10 h-10 stroke-[2.5]" />
            </div>

            <div>
              <h2 className="text-xl font-black text-[#121b2e] dark:text-white">Quebra Registada!</h2>
              <p className="text-xs text-[#555e68] dark:text-[#8ea3bf] mt-1">
                Stock atualizado e movimento auditado no livro-razão.
              </p>
            </div>

            <div className="bg-[#F4F6FB] dark:bg-[#09111e] rounded-2xl p-4 text-left space-y-2 border border-slate-200 dark:border-white/5">
              <div className="flex justify-between items-center text-xs">
                <span className="text-[#555e68] dark:text-[#8ea3bf]">Produto</span>
                <span className="font-bold text-[#121b2e] dark:text-white">{lastRegisteredWaste.productName}</span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-[#555e68] dark:text-[#8ea3bf]">Quantidade descartada</span>
                <span className="font-bold text-rose-600">
                  -{lastRegisteredWaste.quantity} {lastRegisteredWaste.unit}
                </span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-[#555e68] dark:text-[#8ea3bf]">Impacto financeiro</span>
                <span className="font-black text-rose-600 text-sm">
                  {lastRegisteredWaste.cost.toLocaleString('pt-PT')} MT
                </span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-[#555e68] dark:text-[#8ea3bf]">Motivo</span>
                <span className="font-semibold text-[#121b2e] dark:text-white">{lastRegisteredWaste.reason}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                onClick={() => {
                  setIsSuccess(false);
                  setQuantity('1,0');
                  setNote('');
                  setEvidencePhoto(null);
                }}
                className="py-3 px-4 rounded-xl border border-slate-300 dark:border-white/10 font-bold text-xs text-[#121b2e] dark:text-white hover:bg-slate-100 dark:hover:bg-white/5 transition-all active:scale-95 cursor-pointer"
              >
                Registar outro
              </button>
              <button
                onClick={() => setMobileScreen('home')}
                className="py-3 px-4 rounded-xl bg-[#246bfd] text-white font-bold text-xs hover:bg-blue-600 transition-all active:scale-95 shadow-md cursor-pointer"
              >
                Voltar ao Início
              </button>
            </div>
          </motion.div>
        </main>
      ) : (
        /* 3. Main Form */
        <main className="px-4 pt-4 max-w-lg mx-auto space-y-4">
          {/* Validation Alert */}
          <AnimatePresence>
            {validationError && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 p-3 rounded-2xl flex items-center gap-2.5 text-xs font-semibold shadow-xs"
              >
                <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
                <span className="flex-1">{validationError}</span>
                <button onClick={() => setValidationError(null)} className="p-1 hover:bg-rose-200/50 rounded-lg">
                  <X className="w-3.5 h-3.5" />
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Context Line */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center shadow-xs">
                <Trash2 className="w-3.5 h-3.5 stroke-[2.2]" />
              </span>
              <span className="text-xs font-bold text-[#4d5f7b] dark:text-[#8ea3bf]">
                Registo de quebras &amp; perdas
              </span>
            </div>

            {/* Clickable Location Pill */}
            <button
              onClick={() => setLocationSheetOpen(true)}
              className="text-[11px] font-black uppercase px-2.5 py-1 rounded-full bg-blue-50 dark:bg-blue-950/40 text-[#246bfd] border border-blue-200 dark:border-blue-800/40 hover:bg-blue-100 transition-all active:scale-95 cursor-pointer flex items-center gap-1"
            >
              <span>{selectedLocation.toUpperCase()} CENTRAL</span>
              <span className="text-[10px]">▼</span>
            </button>
          </div>

          {/* Product Selection Card */}
          <div className="bg-white dark:bg-[#121f35] rounded-2xl p-4 border border-[#c2c6d8]/40 dark:border-white/10 shadow-xs flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-13 h-13 rounded-2xl bg-[#f1f3ff] dark:bg-white/5 border border-slate-200 dark:border-white/10 flex items-center justify-center overflow-hidden shrink-0 shadow-xs">
                {currentProduct.imageUrl ? (
                  <img
                    src={currentProduct.imageUrl}
                    alt={currentProduct.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Scale className="w-6 h-6 text-[#246bfd]" />
                )}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-base font-extrabold text-[#121b2e] dark:text-white truncate">
                    {currentProduct.name}
                  </h2>
                  <span className="px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-900/40 text-[#246bfd] dark:text-blue-300 font-black text-[9px] uppercase tracking-wider">
                    {currentProduct.category}
                  </span>
                </div>
                <p className="text-xs text-[#555e68] dark:text-[#8ea3bf] mt-0.5 truncate">
                  Stock atual: <span className="font-extrabold text-[#121b2e] dark:text-white">{currentStock} {currentProduct.unit}</span> · Forn: {currentProduct.supplier}
                </p>
              </div>
            </div>

            {/* Swap Product Button */}
            <button
              onClick={() => setProductPickerOpen(true)}
              aria-label="Trocar produto"
              title="Trocar produto"
              className="w-10 h-10 rounded-xl bg-slate-50 dark:bg-white/5 hover:bg-blue-50 dark:hover:bg-blue-900/20 text-[#246bfd] flex items-center justify-center shrink-0 border border-slate-200 dark:border-white/10 active:scale-95 transition-all cursor-pointer"
            >
              <Repeat className="w-5 h-5" />
            </button>
          </div>

          {/* Quantity Card */}
          <div className="bg-white dark:bg-[#121f35] rounded-2xl p-4 border border-[#c2c6d8]/40 dark:border-white/10 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold uppercase tracking-wider text-[#4d5f7b] dark:text-[#8ea3bf]">
                Quantidade
              </label>
              {isExceedingStock && (
                <span className="text-[11px] font-bold text-rose-600 dark:text-rose-400 flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Só tens {currentStock} {currentProduct.unit}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-[140px]">
                <input
                  type="text"
                  value={quantity}
                  onChange={(e) => {
                    setQuantity(e.target.value);
                    setValidationError(null);
                  }}
                  className={`w-full h-13 bg-slate-50 dark:bg-[#09111e] border rounded-2xl px-4 text-2xl font-black text-right pr-20 text-[#121b2e] dark:text-white focus:ring-2 transition-all outline-none tabular-nums ${
                    isExceedingStock
                      ? 'border-rose-500 focus:ring-rose-500/20 text-rose-600'
                      : 'border-slate-200 dark:border-white/10 focus:border-[#246bfd] focus:ring-blue-500/20'
                  }`}
                  placeholder="0,0"
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400 pointer-events-none">
                  perdido
                </span>
              </div>

              {/* Segmented Unit Selector */}
              <div className="flex bg-slate-100 dark:bg-[#09111e] p-1 rounded-2xl border border-slate-200 dark:border-white/10 h-13 items-center shrink-0">
                {(['kg', 'un', 'g'] as const).map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => setUnit(u)}
                    className={`h-11 px-3 rounded-xl font-extrabold text-xs transition-all cursor-pointer ${
                      unit === u
                        ? 'bg-[#246bfd] text-white shadow-sm'
                        : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
                    }`}
                  >
                    {u}
                  </button>
                ))}
              </div>
            </div>

            {/* Impact Calculation */}
            <div className="space-y-1.5 pt-1 tabular-nums">
              <div className="flex justify-between items-center text-xs">
                <span className="text-[#555e68] dark:text-[#8ea3bf]">Impacto no stock diário:</span>
                <span
                  className={`font-black ${
                    lotImpactPct > 5 ? 'text-rose-600 dark:text-rose-400' : 'text-amber-600 dark:text-amber-400'
                  }`}
                >
                  -{lotImpactPct.toFixed(1)}% do lote
                </span>
              </div>

              {/* Animated Progress Bar */}
              <div className="w-full bg-slate-100 dark:bg-white/10 h-2.5 rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min(100, Math.max(0, lotImpactPct))}%` }}
                  transition={{ duration: 0.4 }}
                  className={`h-full rounded-full ${
                    lotImpactPct > 50
                      ? 'bg-rose-600'
                      : lotImpactPct > 15
                      ? 'bg-rose-500'
                      : 'bg-amber-500'
                  }`}
                />
              </div>
            </div>
          </div>

          {/* Reason Card */}
          <div className="bg-white dark:bg-[#121f35] rounded-2xl p-4 border border-[#c2c6d8]/40 dark:border-white/10 shadow-xs space-y-3">
            <div className="flex justify-between items-center">
              <label className="text-xs font-bold uppercase tracking-wider text-[#4d5f7b] dark:text-[#8ea3bf]">
                Motivo da Perda
              </label>

              {/* "Auditoria Obrigatória" Badge */}
              {requiresAudit && (
                <span className="text-[10px] font-black uppercase tracking-wider text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 px-2 py-0.5 rounded-full border border-rose-200 dark:border-rose-900/40 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-600 dark:bg-rose-400 animate-ping" />
                  Auditoria Obrigatória
                </span>
              )}
            </div>

            {/* Main Dropdown Select */}
            <div className="relative">
              <select
                value={selectedReason}
                onChange={(e) => setSelectedReason(e.target.value as WasteReason)}
                className="w-full h-12 bg-slate-50 dark:bg-[#09111e] border border-slate-200 dark:border-white/10 rounded-2xl px-3.5 text-xs font-bold text-[#121b2e] dark:text-white appearance-none outline-none focus:border-[#246bfd] cursor-pointer pr-10"
              >
                {reasonChips.map((r) => (
                  <option key={r} value={r}>
                    {reasonLabels[r]}
                  </option>
                ))}
              </select>
              <span className="material-symbols-outlined text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none text-lg">
                expand_more
              </span>
            </div>

            {/* Quick Chips */}
            <div className="flex flex-wrap gap-1.5 pt-1">
              {reasonChips.map((r) => {
                const isActive = selectedReason === r;
                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setSelectedReason(r)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      isActive
                        ? 'bg-rose-50 text-rose-700 border-rose-400 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-500/40 shadow-xs'
                        : 'bg-slate-50 hover:bg-slate-100 dark:bg-white/5 dark:hover:bg-white/10 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/5'
                    }`}
                  >
                    {r}
                  </button>
                );
              })}
            </div>

            {/* "Outro" Custom Text Field (Mandatory if Outro) */}
            {selectedReason === 'Outro' && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="pt-2"
              >
                <label className="text-[11px] font-bold text-rose-600 dark:text-rose-400 block mb-1">
                  Especifique o motivo detalhado *
                </label>
                <input
                  type="text"
                  value={otherReasonText}
                  onChange={(e) => setOtherReasonText(e.target.value)}
                  placeholder="Ex: Quebra do termóstato do frigorífico 2 durante a noite..."
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-[#09111e] border border-rose-300 dark:border-rose-900/50 rounded-xl text-xs text-[#121b2e] dark:text-white outline-none focus:ring-2 focus:ring-rose-500/20 font-medium"
                />
              </motion.div>
            )}

            {/* Optional Photo Attachment and Internal Note */}
            <div className="pt-2 border-t border-slate-100 dark:border-white/5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 shrink-0">
                <input
                  type="file"
                  accept="image/*"
                  ref={fileInputRef}
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 hover:bg-slate-100 text-slate-700 dark:text-slate-300 text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap"
                >
                  <Camera className="w-3.5 h-3.5 text-[#246bfd]" />
                  <span>{evidencePhoto ? 'Foto anexada ✓' : 'Anexar evidência'}</span>
                </button>

                {evidencePhoto && (
                  <button
                    type="button"
                    onClick={() => setEvidencePhoto(null)}
                    className="p-1 text-slate-400 hover:text-rose-500"
                    title="Remover foto"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Nota interna opcional..."
                className="flex-1 min-w-[160px] text-xs px-3 py-2 bg-slate-50 dark:bg-[#09111e] border border-slate-200 dark:border-white/10 rounded-xl text-[#121b2e] dark:text-white outline-none"
              />
            </div>

            {/* Evidence Photo Preview */}
            {evidencePhoto && (
              <div className="relative mt-2 w-24 h-24 rounded-xl overflow-hidden border border-slate-200 dark:border-white/10">
                <img src={evidencePhoto} alt="Evidência" className="w-full h-full object-cover" />
              </div>
            )}
          </div>

          {/* Financial Cost Preview Card */}
          <div className="bg-white dark:bg-[#121f35] rounded-2xl p-4 border border-[#c2c6d8]/40 dark:border-white/10 shadow-xs relative overflow-hidden">
            <div className="flex justify-between items-center">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#4d5f7b] dark:text-[#8ea3bf]">
                  Custo estimado
                </p>
                <div className="flex items-baseline gap-1.5 mt-0.5 tabular-nums">
                  <span className="text-3xl font-black text-[#121b2e] dark:text-white tracking-tight">
                    {cost.toLocaleString('pt-PT')}
                  </span>
                  <span className="text-base font-extrabold text-[#246bfd]">MT</span>
                </div>
              </div>

              <div className="text-right space-y-1">
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-300 text-[10px] font-black uppercase tracking-wider">
                  Perda Financeira
                </span>
                <p className="text-[11px] text-[#555e68] dark:text-[#8ea3bf]">
                  Preço médio: {currentProduct.pricePerUnit} MT / {currentProduct.unit}
                </p>
              </div>
            </div>
          </div>

          {/* Preventive Stock Recovery Card */}
          <div className="bg-[#121f35] dark:bg-[#0b1525] rounded-2xl p-4 text-white shadow-md border border-blue-500/20 space-y-3">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-xl bg-[#246bfd] text-white flex items-center justify-center shrink-0 mt-0.5 shadow-sm">
                <Sparkles className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-black uppercase tracking-wider text-blue-300">Recomendação Preventiva</p>
                  <span className="text-[10px] font-semibold text-blue-200/70">Aproveitamento de Lote</span>
                </div>
                <p className="text-xs text-slate-200 mt-1 leading-relaxed">
                  <span className="font-bold text-white">{currentProduct.name}</span> tem{' '}
                  <span className="font-bold text-amber-300">{remainingStockAfterWaste.toFixed(1)} {currentProduct.unit}</span>{' '}
                  deste lote no frigorífico de {currentProduct.location}. Se não for usado hoje, risco de perda adicional de{' '}
                  <span className="font-bold text-rose-300">{potentialRemainingLoss.toLocaleString('pt-PT')} MT</span>.
                  Sugestão: preparar molho base ou antecipar o prato do dia.
                </p>
              </div>
            </div>

            <div className="pt-1 flex justify-end">
              <button
                type="button"
                onClick={handleCreatePreventiveTask}
                disabled={taskCreatedFeedback}
                className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer shadow-xs disabled:opacity-75"
              >
                {taskCreatedFeedback ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Tarefa Criada!</span>
                  </>
                ) : (
                  <>
                    <CheckSquare className="w-3.5 h-3.5" />
                    <span>Criar tarefa preventiva</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Main Action Button */}
          <div className="pt-2">
            <button
              onClick={handleSubmit}
              disabled={isSubmitting || isExceedingStock}
              className={`w-full h-13 text-white font-black text-sm rounded-2xl shadow-lg transition-all active:scale-[0.98] duration-150 flex items-center justify-center gap-2 cursor-pointer ${
                isExceedingStock
                  ? 'bg-slate-400 dark:bg-slate-700 cursor-not-allowed opacity-70'
                  : 'bg-rose-600 hover:bg-rose-700 active:bg-rose-800'
              }`}
            >
              {isSubmitting ? (
                <>
                  <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>A registar perda...</span>
                </>
              ) : (
                <>
                  <Trash2 className="w-5 h-5 stroke-[2.2]" />
                  <span>Registar Desperdício</span>
                </>
              )}
            </button>
          </div>
        </main>
      )}

      {/* MODAL 1: Product Picker Modal with Search */}
      <AnimatePresence>
        {productPickerOpen && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setProductPickerOpen(false)}
              className="fixed inset-0 bg-[#061022]/70 backdrop-blur-xs"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 280 }}
              className="relative w-full max-w-md bg-white dark:bg-[#121f35] rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl z-10 border border-slate-200 dark:border-white/10 max-h-[85vh] flex flex-col"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-white/5">
                <div>
                  <h3 className="text-base font-bold text-[#121b2e] dark:text-white">Selecionar Produto</h3>
                  <p className="text-xs text-[#555e68] dark:text-[#8ea3bf]">Pesquise no inventário ou faça scan</p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => {
                      setProductPickerOpen(false);
                      setScannerOpen(true);
                    }}
                    className="p-2 rounded-xl bg-blue-50 dark:bg-blue-900/30 text-[#246bfd] hover:bg-blue-100 cursor-pointer"
                    title="Leitor de Código de Barras"
                  >
                    <Camera className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setProductPickerOpen(false)}
                    className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-white"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Search Bar */}
              <div className="relative my-3">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Pesquisar produto ou categoria..."
                  className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-[#09111e] border border-slate-200 dark:border-white/10 rounded-xl text-xs text-[#121b2e] dark:text-white outline-none focus:border-[#246bfd]"
                />
              </div>

              {/* List */}
              <div className="flex-1 overflow-y-auto space-y-2 pr-1">
                {filteredProducts.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => {
                      setCurrentProduct(p);
                      setSelectedProduct(p);
                      setUnit(p.unit === 'un' ? 'un' : 'kg');
                      setProductPickerOpen(false);
                    }}
                    className={`w-full p-3 rounded-2xl border text-left flex items-center justify-between transition-all cursor-pointer ${
                      currentProduct.id === p.id
                        ? 'border-[#246bfd] bg-blue-50/50 dark:bg-blue-950/20'
                        : 'border-slate-100 dark:border-white/5 hover:bg-slate-50 dark:hover:bg-white/5'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-white/5 flex items-center justify-center shrink-0 overflow-hidden">
                        {p.imageUrl ? (
                          <img src={p.imageUrl} alt={p.name} className="w-full h-full object-cover" />
                        ) : (
                          <Scale className="w-5 h-5 text-slate-400" />
                        )}
                      </div>
                      <div>
                        <p className="text-xs font-bold text-[#121b2e] dark:text-white">{p.name}</p>
                        <p className="text-[11px] text-[#555e68] dark:text-[#8ea3bf]">
                          {p.category} · {p.location}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-bold text-[#121b2e] dark:text-white">
                        {p.currentStock} {p.unit}
                      </p>
                      <p className="text-[10px] text-[#246bfd] font-semibold">{p.pricePerUnit} MT/{p.unit}</p>
                    </div>
                  </button>
                ))}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL 2: Barcode Scanner Simulation */}
      <AnimatePresence>
        {scannerOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setScannerOpen(false)}
              className="fixed inset-0 bg-[#061022]/80 backdrop-blur-xs"
            />
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative w-full max-w-sm bg-[#121f35] rounded-3xl p-6 text-white border border-white/10 shadow-2xl text-center space-y-4 z-10"
            >
              <div className="flex justify-between items-center">
                <h3 className="text-sm font-bold flex items-center gap-2">
                  <Camera className="w-4 h-4 text-blue-400" />
                  <span>Leitor de Código de Barras</span>
                </h3>
                <button onClick={() => setScannerOpen(false)} className="text-slate-400 hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Viewfinder simulator */}
              <div className="relative w-full h-48 bg-black/60 rounded-2xl overflow-hidden border-2 border-dashed border-blue-400/60 flex items-center justify-center">
                <div className="w-40 h-28 border-2 border-red-500 rounded-lg relative">
                  <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-red-500 animate-pulse" />
                </div>
                <p className="absolute bottom-3 text-[11px] text-slate-300">Aponte para o código de barras do lote</p>
              </div>

              <div className="space-y-2">
                <p className="text-xs text-slate-400">Ou selecione um código detetado:</p>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {products.slice(0, 4).map((p) => (
                    <button
                      key={p.id}
                      onClick={() => {
                        setCurrentProduct(p);
                        setSelectedProduct(p);
                        setScannerOpen(false);
                        showToast(`Código detetado: ${p.name}`, 'info');
                      }}
                      className="p-2 rounded-xl bg-white/10 hover:bg-blue-600 transition-all font-semibold truncate text-left"
                    >
                      {p.name}
                    </button>
                  ))}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL 3: Location Switcher Sheet */}
      <AnimatePresence>
        {locationSheetOpen && (
          <div className="fixed inset-0 z-50 flex items-end justify-center">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setLocationSheetOpen(false)}
              className="fixed inset-0 bg-[#061022]/70 backdrop-blur-xs"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 280 }}
              className="relative w-full max-w-md bg-white dark:bg-[#121f35] rounded-t-3xl p-5 shadow-2xl z-10 border-t border-slate-200 dark:border-white/10 space-y-3"
            >
              <div className="w-12 h-1.5 bg-slate-200 dark:bg-white/20 rounded-full mx-auto mb-2" />
              <h3 className="text-base font-bold text-[#121b2e] dark:text-white">Selecionar Área Operacional</h3>
              <p className="text-xs text-[#555e68] dark:text-[#8ea3bf]">
                Filtrar produtos e atribuir perdas ao centro de custo correto:
              </p>

              <div className="space-y-2 pt-2">
                {(['Cozinha', 'Bar', 'Armazém'] as const).map((loc) => (
                  <button
                    key={loc}
                    onClick={() => {
                      setSelectedLocation(loc);
                      // Pick first product from that area if available
                      const prodInArea = products.find((p) => p.location.toLowerCase() === loc.toLowerCase());
                      if (prodInArea) {
                        setCurrentProduct(prodInArea);
                        setSelectedProduct(prodInArea);
                      }
                      setLocationSheetOpen(false);
                    }}
                    className={`w-full p-3.5 rounded-2xl border text-left flex items-center justify-between transition-all cursor-pointer ${
                      selectedLocation === loc
                        ? 'border-[#246bfd] bg-blue-50 dark:bg-blue-950/30 text-[#246bfd] font-bold'
                        : 'border-slate-200 dark:border-white/10 hover:bg-slate-50 dark:hover:bg-white/5 text-[#121b2e] dark:text-white'
                    }`}
                  >
                    <span>{loc} Central</span>
                    {selectedLocation === loc && <Check className="w-4 h-4 text-[#246bfd]" />}
                  </button>
                ))}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL 4: Waste History Modal */}
      <AnimatePresence>
        {historyModalOpen && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setHistoryModalOpen(false)}
              className="fixed inset-0 bg-[#061022]/70 backdrop-blur-xs"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 280 }}
              className="relative w-full max-w-lg bg-white dark:bg-[#121f35] rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl z-10 border border-slate-200 dark:border-white/10 max-h-[85vh] flex flex-col"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-white/5">
                <div>
                  <h3 className="text-base font-bold text-[#121b2e] dark:text-white">Histórico de Quebras</h3>
                  <p className="text-xs text-[#555e68] dark:text-[#8ea3bf]">{wasteRecords.length} registos gravados</p>
                </div>
                <button
                  onClick={() => setHistoryModalOpen(false)}
                  className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto space-y-2.5 py-3 pr-1">
                {wasteRecords.length === 0 ? (
                  <p className="text-center py-8 text-xs text-slate-400">Nenhum registo de quebra encontrado.</p>
                ) : (
                  wasteRecords.map((r) => (
                    <div
                      key={r.id}
                      className="p-3 bg-slate-50 dark:bg-white/5 rounded-2xl border border-slate-200/60 dark:border-white/5 flex items-center justify-between"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="text-xs font-bold text-[#121b2e] dark:text-white">{r.productName}</p>
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950/50 text-rose-600 font-bold">
                            -{r.quantity} {r.unit}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#555e68] dark:text-[#8ea3bf] mt-0.5">
                          {r.reason} · {r.timestamp}
                        </p>
                      </div>
                      <div className="text-right">
                        <span className="text-xs font-black text-rose-600">{r.cost.toLocaleString('pt-PT')} MT</span>
                        <p className="text-[10px] text-slate-400">{r.location}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL 5: Tolerance Target Modal */}
      <AnimatePresence>
        {targetModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setTargetModalOpen(false)}
              className="fixed inset-0 bg-[#061022]/70 backdrop-blur-xs"
            />
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative w-full max-w-sm bg-white dark:bg-[#121f35] rounded-3xl p-6 shadow-2xl z-10 border border-slate-200 dark:border-white/10 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-[#121b2e] dark:text-white">Definir Meta de Tolerância</h3>
                <button onClick={() => setTargetModalOpen(false)} className="text-slate-400 hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <p className="text-xs text-[#555e68] dark:text-[#8ea3bf]">
                Percentagem máxima aceitável de quebras sobre o valor total consumido:
              </p>

              <div className="flex items-center justify-center gap-3 py-2">
                <button
                  onClick={() => setToleranceTarget((prev) => Math.max(1, parseFloat((prev - 0.5).toFixed(1))))}
                  className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-white/10 font-black text-base hover:bg-slate-200 cursor-pointer"
                >
                  -
                </button>
                <div className="text-3xl font-black text-[#246bfd]">{toleranceTarget}%</div>
                <button
                  onClick={() => setToleranceTarget((prev) => Math.min(10, parseFloat((prev + 0.5).toFixed(1))))}
                  className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-white/10 font-black text-base hover:bg-slate-200 cursor-pointer"
                >
                  +
                </button>
              </div>

              <button
                onClick={() => {
                  setTargetModalOpen(false);
                  showToast(`Meta atualizada para < ${toleranceTarget}%`, 'success');
                }}
                className="w-full py-3 bg-[#246bfd] text-white font-bold rounded-xl text-xs hover:bg-blue-600 transition-all cursor-pointer shadow-md"
              >
                Guardar Meta
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
