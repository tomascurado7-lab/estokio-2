import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine
} from 'recharts';
import {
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
  X,
  Scale,
  RotateCcw,
  CheckSquare,
  ShieldAlert,
  TrendingDown,
  DollarSign,
  FileText,
  Eye
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useSettings } from '../../hooks/useSettings';
import { Product, WasteRecord, WasteReason } from '../../types';
import { AnimatedNumber } from '../common/AnimatedNumber';

interface WasteDraft {
  productId: string;
  quantity: string;
  unit: 'kg' | 'un' | 'g';
  reason: WasteReason;
  otherReasonText: string;
  note: string;
  location: string;
}

export const DesktopWaste: React.FC = () => {
  const {
    products,
    selectedProduct,
    setSelectedProduct,
    setDesktopView,
    setMobileScreen,
    registerWaste,
    revertWaste,
    createTask,
    wasteRecords,
    wastePercentageToday,
    showToast
  } = useApp();

  const { settings, updateSettings } = useSettings();

  // Load draft or default
  const savedDraft = useMemo<WasteDraft | null>(() => {
    try {
      const data = localStorage.getItem('estokio_waste_draft');
      if (data) return JSON.parse(data);
    } catch (e) {}
    return null;
  }, []);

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
  const [unit, setUnit] = useState<'kg' | 'un' | 'g'>(
    savedDraft?.unit || (initialProduct?.unit === 'un' ? 'un' : 'kg')
  );
  const [selectedReason, setSelectedReason] = useState<WasteReason>(savedDraft?.reason || 'Expirado');
  const [otherReasonText, setOtherReasonText] = useState<string>(savedDraft?.otherReasonText || '');
  const [note, setNote] = useState<string>(savedDraft?.note || '');
  const [evidencePhoto, setEvidencePhoto] = useState<string | null>(null);

  // Submission & Feedback state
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

  // Filters, Modals & Tools
  const [areaFilter, setAreaFilter] = useState<'Todos' | 'Cozinha' | 'Bar' | 'Armazém'>('Todos');
  const [ledgerSearch, setLedgerSearch] = useState('');
  const [productPickerOpen, setProductPickerOpen] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [targetModalOpen, setTargetModalOpen] = useState(false);
  const [selectedRecordModal, setSelectedRecordModal] = useState<WasteRecord | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [toleranceTarget, setToleranceTarget] = useState<number>(settings.wasteToleranceTarget || 3.0);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [taskCreatedFeedback, setTaskCreatedFeedback] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Keep currentProduct synced if products load async
  useEffect(() => {
    if (!currentProduct && initialProduct) {
      setCurrentProduct(initialProduct);
    }
  }, [currentProduct, initialProduct]);

  // Sync draft to localStorage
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

  // Filtered waste records for analytics & table
  const filteredWasteRecords = useMemo(() => {
    return wasteRecords.filter((r) => {
      const matchesArea = areaFilter === 'Todos' || r.location.toLowerCase().includes(areaFilter.toLowerCase());
      const q = ledgerSearch.trim().toLowerCase();
      const matchesSearch =
        !q ||
        r.productName.toLowerCase().includes(q) ||
        r.reason.toLowerCase().includes(q) ||
        r.location.toLowerCase().includes(q);
      return matchesArea && matchesSearch;
    });
  }, [wasteRecords, areaFilter, ledgerSearch]);

  const totalWasteCost = useMemo(
    () => filteredWasteRecords.reduce((acc, r) => acc + (r.cost || 0), 0),
    [filteredWasteRecords]
  );

  const auditRequiredCount = useMemo(
    () => filteredWasteRecords.filter((r) => r.requiresAudit).length,
    [filteredWasteRecords]
  );

  // Reason distribution computed from real wasteRecords
  const reasonBreakdown = useMemo(() => {
    const counts: Record<string, { label: string; cost: number; count: number }> = {};
    const source = filteredWasteRecords.length > 0 ? filteredWasteRecords : wasteRecords;
    source.forEach((r) => {
      const key = r.reason.startsWith('Outro:') ? 'Outro' : r.reason;
      if (!counts[key]) {
        counts[key] = { label: key, cost: 0, count: 0 };
      }
      counts[key].count += 1;
      counts[key].cost += r.cost || 0;
    });
    const list = Object.values(counts).sort((a, b) => b.cost - a.cost || b.count - a.count);
    const totalCount = list.reduce((acc, item) => acc + item.count, 0) || 1;
    const colors = ['bg-rose-500', 'bg-amber-500', 'bg-[#246bfd]', 'bg-purple-500', 'bg-emerald-500'];
    return list.slice(0, 5).map((item, idx) => ({
      ...item,
      pct: Math.round((item.count / totalCount) * 100),
      color: colors[idx % colors.length]
    }));
  }, [filteredWasteRecords, wasteRecords]);

  // 7-day Waste Trend
  const trendData = useMemo(
    () => [
      { day: 'Seg', waste: 2.1 },
      { day: 'Ter', waste: 2.8 },
      { day: 'Qua', waste: 1.9 },
      { day: 'Qui', waste: 3.4 },
      { day: 'Sex', waste: 2.5 },
      { day: 'Sáb', waste: 2.2 },
      { day: 'Hoje', waste: wastePercentageToday || 2.4 }
    ],
    [wastePercentageToday]
  );

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const q = searchQuery.toLowerCase();
      return p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q);
    });
  }, [products, searchQuery]);

  if (!currentProduct) {
    return (
      <div className="w-full max-w-[1600px] mx-auto p-6 lg:p-8">
        <div className="bg-white dark:bg-[#101b2f] rounded-2xl border border-[#E7ECF3] dark:border-white/10 p-12 text-center space-y-3">
          <p className="text-sm font-semibold text-[#4d5f7b] dark:text-[#8ea3bf]">
            Nenhum produto encontrado no inventário.
          </p>
          <button
            onClick={() => {
              setDesktopView('inventory');
              setMobileScreen('stock');
            }}
            className="px-4 py-2 bg-[#246bfd] text-white rounded-xl text-xs font-bold cursor-pointer"
          >
            Ir para Inventário
          </button>
        </div>
      </div>
    );
  }

  // Unit conversion helper
  const parsedQty = parseFloat(quantity.replace(',', '.')) || 0;
  let effectiveQtyInBaseUnit = parsedQty;
  if (currentProduct.unit === 'kg' && unit === 'g') {
    effectiveQtyInBaseUnit = parsedQty / 1000;
  } else if (currentProduct.unit === 'kg' && unit === 'un') {
    effectiveQtyInBaseUnit = parsedQty * 0.15;
  }

  const currentStock = currentProduct.currentStock || 0;
  const cost = Math.round(effectiveQtyInBaseUnit * (currentProduct.pricePerUnit || 0));
  const lotImpactPct = currentStock > 0 ? (effectiveQtyInBaseUnit / currentStock) * 100 : 0;
  const isExceedingStock = effectiveQtyInBaseUnit > currentStock;

  const requiresAudit =
    selectedReason === 'Expirado' ||
    selectedReason === 'Contaminação' ||
    effectiveQtyInBaseUnit > 5 ||
    lotImpactPct > 5;

  const remainingStockAfterWaste = Math.max(0, currentStock - effectiveQtyInBaseUnit);
  const potentialRemainingLoss = Math.round(remainingStockAfterWaste * currentProduct.pricePerUnit);

  const reasonChips: WasteReason[] = [
    'Expirado',
    'Danificado',
    'Queima na confeção',
    'Contaminação',
    'Erro de preparo',
    'Devolução',
    'Outro'
  ];

  const reasonLabels: Record<WasteReason, string> = {
    Expirado: 'Produto fora da validade (Expirado)',
    Danificado: 'Danificado por manuseio ou transporte',
    'Queima na confeção': 'Queima / carbonização no fogão / forno',
    Contaminação: 'Contaminação cruzada / odor impróprio',
    'Erro de preparo': 'Erro de receita, corte ou dosagem',
    Devolução: 'Devolvido pelo cliente no salão',
    Outro: 'Outro motivo operacional (especificar)'
  };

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

  const handleSubmit = async () => {
    if (effectiveQtyInBaseUnit <= 0) {
      setValidationError('Insira uma quantidade válida maior que zero.');
      return;
    }
    if (isExceedingStock) {
      setValidationError(`Quantidade excede o stock disponível. Só tens ${currentStock} ${currentProduct.unit}.`);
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

      if (requiresAudit) {
        await createTask({
          title: `Auditar quebra: ${currentProduct.name} (${effectiveQtyInBaseUnit.toFixed(1)} ${currentProduct.unit})`,
          urgency: 'Alta',
          timeSlot: '11:00 - 12:30',
          assignee: 'Chef Rafael',
          category: 'Cozinha'
        });
      }

      if (wastePercentageToday > toleranceTarget) {
        showToast(`Alerta: Desperdício de hoje (${wastePercentageToday}%) excedeu a meta (${toleranceTarget}%)!`, 'warning');
      }

      setUndoBanner({
        wasteId,
        productId: currentProduct.id,
        quantity: effectiveQtyInBaseUnit,
        productName: currentProduct.name,
        secondsLeft: 8
      });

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
    } catch {
      showToast('Erro ao registar desperdício. Tente novamente.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUndo = async () => {
    if (!undoBanner) return;
    await revertWaste(undoBanner.wasteId, undoBanner.productId, undoBanner.quantity);
    setUndoBanner(null);
    setIsSuccess(false);
  };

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

  const handleExportCSV = () => {
    const headers = ['ID', 'Data/Hora', 'Produto', 'Quantidade', 'Unidade', 'Custo (MT)', 'Motivo', 'Local', 'Auditoria'];
    const rows = filteredWasteRecords.map((r) => [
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
    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `desperdicio-estokio-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('Ficheiro CSV exportado com sucesso!', 'success');
  };

  const handleSaveTarget = () => {
    updateSettings({ wasteToleranceTarget: toleranceTarget });
    setTargetModalOpen(false);
    showToast(`Meta de tolerância atualizada para < ${toleranceTarget}%`, 'success');
  };

  return (
    <div className="w-full max-w-[1600px] mx-auto p-4 sm:p-6 lg:p-8 space-y-6 select-none">
      {/* 1. CONTROL ROOM HEADER */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-[#4d5f7b] dark:text-[#8ea3bf] font-medium mb-1">
            <span>Controlo Operacional</span>
            <span aria-hidden="true">·</span>
            <span>Restaurante Central Maputo</span>
            <span aria-hidden="true">·</span>
            <span className="text-[#121b2e] dark:text-white font-semibold tabular-nums">
              Meta &lt; {toleranceTarget.toFixed(1)}%
            </span>
          </div>
          <h1 className="text-2xl lg:text-[28px] font-extrabold text-[#121b2e] dark:text-white tracking-tight">
            Desperdício &amp; Controlo de Quebras
          </h1>
        </div>

        {/* Action Toolbar */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Segmented Location Filter */}
          <div className="bg-slate-200/80 dark:bg-white/10 p-1 rounded-xl flex items-center shrink-0">
            {(['Todos', 'Cozinha', 'Bar', 'Armazém'] as const).map((loc) => {
              const active = areaFilter === loc;
              return (
                <button
                  key={loc}
                  onClick={() => setAreaFilter(loc)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                    active
                      ? 'bg-white dark:bg-[#246bfd] text-[#121b2e] dark:text-white shadow-xs'
                      : 'text-[#555e68] dark:text-[#8ea3bf] hover:text-[#121b2e] dark:hover:text-white'
                  }`}
                >
                  {loc}
                </button>
              );
            })}
          </div>

          <button
            onClick={() => setTargetModalOpen(true)}
            className="px-3.5 py-2 rounded-xl border border-[#E7ECF3] dark:border-white/10 bg-white dark:bg-[#101b2f] text-[#121b2e] dark:text-white hover:bg-slate-50 dark:hover:bg-white/5 text-xs font-bold flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <Sliders className="w-4 h-4 text-amber-500" />
            <span className="tabular-nums">Meta ({toleranceTarget}%)</span>
          </button>

          <button
            onClick={handleExportCSV}
            className="px-4 py-2 rounded-xl bg-[#246bfd] hover:bg-[#0052d6] text-white text-xs font-bold flex items-center gap-2 whitespace-nowrap shrink-0 shadow-sm shadow-[#246bfd]/25 transition-all cursor-pointer active:scale-95"
          >
            <FileDown className="w-4 h-4" />
            <span>Exportar CSV</span>
          </button>
        </div>
      </div>

      {/* Undo Banner (8s countdown) */}
      <AnimatePresence>
        {undoBanner && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="bg-[#121f35] text-white rounded-2xl p-3.5 border border-rose-500/30 flex items-center justify-between gap-4 shadow-md"
          >
            <div className="flex items-center gap-3 min-w-0">
              <Trash2 className="w-4 h-4 text-rose-400 shrink-0" />
              <p className="text-xs sm:text-sm truncate tabular-nums">
                Quebra de <span className="font-bold">{undoBanner.productName}</span> (-{undoBanner.quantity.toFixed(1)}) registada e descontada do inventário.
              </p>
            </div>
            <button
              onClick={handleUndo}
              className="px-3.5 py-1.5 bg-white text-[#121f35] hover:bg-slate-100 rounded-xl text-xs font-extrabold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all cursor-pointer tabular-nums"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Desfazer ({undoBanner.secondsLeft}s)</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 2. TOP 4 KPI STRIP */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#101b2f] rounded-2xl p-5 border border-[#E7ECF3] dark:border-white/10 flex flex-col justify-between gap-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#4d5f7b] dark:text-[#8ea3bf]">Taxa Desperdício Hoje</span>
            <TrendingDown className={`w-4 h-4 ${wastePercentageToday > toleranceTarget ? 'text-rose-500' : 'text-emerald-600'}`} />
          </div>
          <div className="flex items-baseline gap-2 tabular-nums">
            <span className="text-2xl lg:text-3xl font-extrabold text-[#121b2e] dark:text-white">
              {wastePercentageToday.toFixed(1)}%
            </span>
            <span className="text-xs font-medium text-[#555e68] dark:text-[#8ea3bf]">
              Meta &lt; {toleranceTarget.toFixed(1)}%
            </span>
          </div>
          <p className={`text-xs font-semibold ${wastePercentageToday > toleranceTarget ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
            {wastePercentageToday > toleranceTarget ? 'Acima da meta configurada' : 'Dentro do limite controlado'}
          </p>
        </div>

        <div className="bg-white dark:bg-[#101b2f] rounded-2xl p-5 border border-[#E7ECF3] dark:border-white/10 flex flex-col justify-between gap-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#4d5f7b] dark:text-[#8ea3bf]">Custo Total Perdido</span>
            <DollarSign className="w-4 h-4 text-rose-500" />
          </div>
          <div className="flex items-baseline gap-1.5 tabular-nums">
            <span className="text-2xl lg:text-3xl font-extrabold text-rose-600 dark:text-rose-400">
              <AnimatedNumber value={totalWasteCost} />
            </span>
            <span className="text-sm font-bold text-[#4d5f7b] dark:text-[#8ea3bf]">MT</span>
          </div>
          <p className="text-xs text-[#4d5f7b] dark:text-[#8ea3bf]">
            Área: {areaFilter}
          </p>
        </div>

        <div className="bg-white dark:bg-[#101b2f] rounded-2xl p-5 border border-[#E7ECF3] dark:border-white/10 flex flex-col justify-between gap-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#4d5f7b] dark:text-[#8ea3bf]">Ocorrências Registadas</span>
            <FileText className="w-4 h-4 text-[#246bfd]" />
          </div>
          <div className="flex items-baseline gap-2 tabular-nums">
            <span className="text-2xl lg:text-3xl font-extrabold text-[#121b2e] dark:text-white">
              {filteredWasteRecords.length}
            </span>
            <span className="text-xs font-medium text-[#555e68] dark:text-[#8ea3bf]">movimentos</span>
          </div>
          <p className="text-xs text-[#4d5f7b] dark:text-[#8ea3bf]">
            Persistidos no livro-razão
          </p>
        </div>

        <div className="bg-white dark:bg-[#101b2f] rounded-2xl p-5 border border-[#E7ECF3] dark:border-white/10 flex flex-col justify-between gap-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#4d5f7b] dark:text-[#8ea3bf]">Auditorias Obrigatórias</span>
            <ShieldAlert className="w-4 h-4 text-amber-500" />
          </div>
          <div className="flex items-baseline gap-2 tabular-nums">
            <span className="text-2xl lg:text-3xl font-extrabold text-[#121b2e] dark:text-white">
              {auditRequiredCount}
            </span>
            <span className="text-xs font-medium text-[#555e68] dark:text-[#8ea3bf]">ocorrências</span>
          </div>
          <p className="text-xs font-semibold text-amber-600 dark:text-amber-400">
            Expirado, Contaminação ou &gt;5% lote
          </p>
        </div>
      </div>

      {/* 3. MAIN WORKSPACE: Form (5 cols) + Analytics & Ledger (7 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: REGISTRATION FORM */}
        <div className="lg:col-span-5 space-y-4">
          {isSuccess && lastRegisteredWaste ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-white dark:bg-[#101b2f] rounded-2xl p-6 border border-[#E7ECF3] dark:border-white/10 text-center space-y-4"
            >
              <div className="w-14 h-14 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 mx-auto flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <div>
                <h2 className="text-lg font-extrabold text-[#121b2e] dark:text-white">Quebra Registada</h2>
                <p className="text-xs text-[#4d5f7b] dark:text-[#8ea3bf] mt-1">
                  Stock atualizado e movimento registado no livro-razão.
                </p>
              </div>
              <div className="bg-slate-50 dark:bg-white/5 rounded-xl p-4 text-left space-y-2 border border-[#E7ECF3] dark:border-white/5 text-xs tabular-nums">
                <div className="flex justify-between">
                  <span className="text-[#4d5f7b] dark:text-[#8ea3bf]">Produto</span>
                  <span className="font-bold text-[#121b2e] dark:text-white">{lastRegisteredWaste.productName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#4d5f7b] dark:text-[#8ea3bf]">Quantidade descartada</span>
                  <span className="font-bold text-rose-600 dark:text-rose-400">
                    -{lastRegisteredWaste.quantity} {lastRegisteredWaste.unit}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#4d5f7b] dark:text-[#8ea3bf]">Impacto financeiro</span>
                  <span className="font-extrabold text-rose-600 dark:text-rose-400">
                    {lastRegisteredWaste.cost.toLocaleString('pt-PT')} MT
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#4d5f7b] dark:text-[#8ea3bf]">Motivo</span>
                  <span className="font-semibold text-[#121b2e] dark:text-white">{lastRegisteredWaste.reason}</span>
                </div>
              </div>
              <button
                onClick={() => {
                  setIsSuccess(false);
                  setQuantity('1,0');
                  setNote('');
                  setEvidencePhoto(null);
                }}
                className="w-full py-2.5 px-4 rounded-xl bg-[#246bfd] hover:bg-[#0052d6] text-white font-bold text-xs transition-colors cursor-pointer"
              >
                Registar Nova Quebra
              </button>
            </motion.div>
          ) : (
            <div className="bg-white dark:bg-[#101b2f] rounded-2xl p-5 lg:p-6 border border-[#E7ECF3] dark:border-white/10 space-y-5">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E7ECF3] dark:border-white/10">
                <div>
                  <h2 className="text-base font-bold text-[#121b2e] dark:text-white">Registar Nova Quebra</h2>
                  <p className="text-xs text-[#4d5f7b] dark:text-[#8ea3bf]">Baixa imediata de stock com cálculo de custo</p>
                </div>

                <select
                  value={selectedLocation}
                  onChange={(e) => setSelectedLocation(e.target.value)}
                  className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-[#E7ECF3] dark:border-white/10 text-xs font-bold text-[#246bfd] dark:text-[#508aff] outline-none cursor-pointer"
                >
                  <option value="Cozinha">Cozinha Central</option>
                  <option value="Bar">Bar Central</option>
                  <option value="Armazém">Armazém Central</option>
                </select>
              </div>

              {/* Validation Error */}
              <AnimatePresence>
                {validationError && (
                  <motion.div
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    className="bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 p-3 rounded-xl flex items-center gap-2.5 text-xs font-semibold"
                  >
                    <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
                    <span className="flex-1">{validationError}</span>
                    <button onClick={() => setValidationError(null)} className="p-1 rounded-lg hover:bg-rose-200/40 cursor-pointer">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Selected Product Card */}
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-[#E7ECF3] dark:border-white/10 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-12 h-12 rounded-xl bg-white dark:bg-[#121f35] border border-[#E7ECF3] dark:border-white/10 flex items-center justify-center overflow-hidden shrink-0">
                    {currentProduct.imageUrl ? (
                      <img src={currentProduct.imageUrl} alt={currentProduct.name} className="w-full h-full object-cover" />
                    ) : (
                      <Scale className="w-5 h-5 text-[#246bfd]" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#121b2e] dark:text-white truncate">{currentProduct.name}</p>
                    <p className="text-xs text-[#4d5f7b] dark:text-[#8ea3bf] truncate tabular-nums">
                      {currentProduct.category} · Stock: <strong className="text-[#121b2e] dark:text-white">{currentStock} {currentProduct.unit}</strong>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setScannerOpen(true)}
                    title="Leitor de Código de Barras"
                    className="w-9 h-9 rounded-xl border border-[#E7ECF3] dark:border-white/10 bg-white dark:bg-[#121f35] text-[#4d5f7b] dark:text-[#8ea3bf] hover:text-[#246bfd] flex items-center justify-center cursor-pointer"
                  >
                    <Camera className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setProductPickerOpen(true)}
                    className="px-3 py-2 rounded-xl bg-white dark:bg-[#121f35] border border-[#E7ECF3] dark:border-white/10 text-[#246bfd] text-xs font-bold flex items-center gap-1.5 hover:bg-blue-50 dark:hover:bg-blue-900/20 cursor-pointer whitespace-nowrap"
                  >
                    <Repeat className="w-3.5 h-3.5" />
                    <span>Trocar</span>
                  </button>
                </div>
              </div>

              {/* Quantity & Unit Conversion */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold uppercase tracking-wider text-[#4d5f7b] dark:text-[#8ea3bf]">
                    Quantidade Perdida
                  </label>
                  {isExceedingStock && (
                    <span className="text-xs font-bold text-rose-600 dark:text-rose-400 flex items-center gap-1 tabular-nums">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      Máx: {currentStock} {currentProduct.unit}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <input
                      type="text"
                      value={quantity}
                      onChange={(e) => {
                        setQuantity(e.target.value);
                        setValidationError(null);
                      }}
                      className={`w-full h-12 bg-slate-50 dark:bg-[#09111e] border rounded-xl px-4 text-xl font-extrabold text-right pr-16 text-[#121b2e] dark:text-white outline-none tabular-nums ${
                        isExceedingStock
                          ? 'border-rose-500 text-rose-600'
                          : 'border-[#E7ECF3] dark:border-white/10 focus:border-[#246bfd]'
                      }`}
                      placeholder="0,0"
                    />
                    <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400 pointer-events-none">
                      {unit}
                    </span>
                  </div>

                  <div className="flex bg-slate-100 dark:bg-[#09111e] p-1 rounded-xl border border-[#E7ECF3] dark:border-white/10 h-12 items-center shrink-0">
                    {(['kg', 'un', 'g'] as const).map((u) => (
                      <button
                        key={u}
                        type="button"
                        onClick={() => setUnit(u)}
                        className={`h-9 px-3 rounded-lg font-bold text-xs transition-all cursor-pointer ${
                          unit === u
                            ? 'bg-[#246bfd] text-white shadow-xs'
                            : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
                        }`}
                      >
                        {u}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5 pt-1 tabular-nums">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-[#4d5f7b] dark:text-[#8ea3bf]">Impacto no lote atual</span>
                    <span className={`font-bold ${lotImpactPct > 5 ? 'text-rose-600 dark:text-rose-400' : 'text-amber-600 dark:text-amber-400'}`}>
                      -{lotImpactPct.toFixed(1)}% ({effectiveQtyInBaseUnit.toFixed(2)} {currentProduct.unit})
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 dark:bg-white/10 h-2 rounded-full overflow-hidden">
                    <div
                      style={{ width: `${Math.min(100, Math.max(0, lotImpactPct))}%` }}
                      className={`h-full rounded-full transition-all duration-300 ${
                        lotImpactPct > 50 ? 'bg-rose-600' : lotImpactPct > 15 ? 'bg-rose-500' : 'bg-amber-500'
                      }`}
                    />
                  </div>
                </div>
              </div>

              {/* Reason Selection */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-[#4d5f7b] dark:text-[#8ea3bf]">
                    Motivo da Quebra
                  </label>
                  {requiresAudit && (
                    <span className="text-[11px] font-bold text-rose-600 dark:text-rose-400 flex items-center gap-1">
                      <ShieldAlert className="w-3.5 h-3.5" />
                      Auditoria Obrigatória
                    </span>
                  )}
                </div>

                <select
                  value={selectedReason}
                  onChange={(e) => setSelectedReason(e.target.value as WasteReason)}
                  className="w-full h-11 bg-slate-50 dark:bg-[#09111e] border border-[#E7ECF3] dark:border-white/10 rounded-xl px-3.5 text-xs font-semibold text-[#121b2e] dark:text-white outline-none focus:border-[#246bfd] cursor-pointer"
                >
                  {reasonChips.map((r) => (
                    <option key={r} value={r}>
                      {reasonLabels[r]}
                    </option>
                  ))}
                </select>

                <div className="flex flex-wrap gap-1.5">
                  {reasonChips.map((r) => {
                    const isActive = selectedReason === r;
                    return (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setSelectedReason(r)}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-rose-50 text-rose-700 border-rose-400 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-500/40'
                            : 'bg-slate-50 hover:bg-slate-100 dark:bg-white/5 dark:hover:bg-white/10 text-slate-600 dark:text-slate-300 border-[#E7ECF3] dark:border-white/10'
                        }`}
                      >
                        {r}
                      </button>
                    );
                  })}
                </div>

                {selectedReason === 'Outro' && (
                  <div className="pt-1">
                    <input
                      type="text"
                      value={otherReasonText}
                      onChange={(e) => setOtherReasonText(e.target.value)}
                      placeholder="Especifique o motivo operacional..."
                      className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-[#09111e] border border-rose-300 dark:border-rose-900/50 rounded-xl text-xs text-[#121b2e] dark:text-white outline-none"
                    />
                  </div>
                )}

                {/* Photo & Note */}
                <div className="flex items-center gap-2 pt-1">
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
                    className="px-3 py-2 rounded-xl border border-[#E7ECF3] dark:border-white/10 bg-slate-50 dark:bg-white/5 hover:bg-slate-100 text-slate-700 dark:text-slate-300 text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <Camera className="w-3.5 h-3.5 text-[#246bfd]" />
                    <span>{evidencePhoto ? 'Foto anexada' : 'Evidência'}</span>
                  </button>
                  {evidencePhoto && (
                    <button
                      type="button"
                      onClick={() => setEvidencePhoto(null)}
                      className="p-2 text-slate-400 hover:text-rose-500 cursor-pointer"
                      title="Remover foto"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                  <input
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Observação interna opcional..."
                    className="flex-1 min-w-0 text-xs px-3 py-2 bg-slate-50 dark:bg-[#09111e] border border-[#E7ECF3] dark:border-white/10 rounded-xl text-[#121b2e] dark:text-white outline-none focus:border-[#246bfd]"
                  />
                </div>

                {evidencePhoto && (
                  <div className="w-20 h-20 rounded-xl overflow-hidden border border-[#E7ECF3] dark:border-white/10">
                    <img src={evidencePhoto} alt="Evidência" className="w-full h-full object-cover" />
                  </div>
                )}
              </div>

              {/* Financial Impact Preview & Submit */}
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-white/5 border border-[#E7ECF3] dark:border-white/10 flex items-center justify-between gap-4 tabular-nums">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#4d5f7b] dark:text-[#8ea3bf] block">
                    Custo Estimado
                  </span>
                  <span className="text-2xl font-extrabold text-[#121b2e] dark:text-white">
                    {cost.toLocaleString('pt-PT')} <span className="text-sm text-[#246bfd]">MT</span>
                  </span>
                </div>
                <div className="text-right text-xs text-[#4d5f7b] dark:text-[#8ea3bf]">
                  <span>Preço médio</span>
                  <p className="font-bold text-[#121b2e] dark:text-white">
                    {currentProduct.pricePerUnit} MT / {currentProduct.unit}
                  </p>
                </div>
              </div>

              <button
                onClick={handleSubmit}
                disabled={isSubmitting || isExceedingStock}
                className={`w-full h-12 text-white font-bold text-sm rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer ${
                  isExceedingStock
                    ? 'bg-slate-400 dark:bg-slate-700 cursor-not-allowed opacity-70'
                    : 'bg-rose-600 hover:bg-rose-700 active:scale-[0.99]'
                }`}
              >
                {isSubmitting ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>A registar quebra...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-4 h-4" />
                    <span>Registar Desperdício</span>
                  </>
                )}
              </button>
            </div>
          )}

          {/* Preventive Recommendation Card */}
          <div className="bg-[#121f35] dark:bg-[#0b1525] rounded-2xl p-5 text-white border border-blue-500/20 space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-[#246bfd] text-white flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-blue-300">Alerta Preventivo de Quebras</h3>
                <p className="text-[11px] text-slate-400">Sugestão preventiva de aproveitamento</p>
              </div>
            </div>

            <p className="text-xs text-slate-200 leading-relaxed tabular-nums">
              <strong className="text-white">{currentProduct.name}</strong> mantém{' '}
              <strong className="text-amber-300">{remainingStockAfterWaste.toFixed(1)} {currentProduct.unit}</strong> em{' '}
              {currentProduct.location}. Risco adicional de{' '}
              <strong className="text-rose-300">{potentialRemainingLoss.toLocaleString('pt-PT')} MT</strong> se não for escoado hoje.
            </p>

            <button
              type="button"
              onClick={handleCreatePreventiveTask}
              disabled={taskCreatedFeedback}
              className="w-full py-2 px-3.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-75"
            >
              {taskCreatedFeedback ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Tarefa Preventiva Criada</span>
                </>
              ) : (
                <>
                  <CheckSquare className="w-3.5 h-3.5" />
                  <span>Criar Tarefa Preventiva na Cozinha</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* RIGHT COLUMN: ANALYTICS & LEDGER TABLE */}
        <div className="lg:col-span-7 space-y-6 min-w-0">
          {/* Analytics Pair */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* 7-Day Trend LineChart */}
            <div className="bg-white dark:bg-[#101b2f] rounded-2xl p-5 border border-[#E7ECF3] dark:border-white/10 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-[#121b2e] dark:text-white">Evolução 7 Dias</h3>
                  <p className="text-xs text-[#4d5f7b] dark:text-[#8ea3bf]">% diário vs. meta ({toleranceTarget}%)</p>
                </div>
                <span className="text-xs font-bold text-[#246bfd] tabular-nums">Hoje: {wastePercentageToday}%</span>
              </div>

              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={trendData} margin={{ top: 10, right: 12, left: -24, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E7ECF3" opacity={0.5} />
                    <XAxis dataKey="day" stroke="#8ea3bf" fontSize={11} tickLine={false} axisLine={false} />
                    <YAxis stroke="#8ea3bf" fontSize={11} tickLine={false} axisLine={false} domain={[0, 5]} unit="%" />
                    <Tooltip
                      formatter={(val: any) => [`${val}%`, 'Desperdício']}
                      contentStyle={{
                        backgroundColor: '#121f35',
                        border: 'none',
                        borderRadius: '10px',
                        fontSize: '11px',
                        color: '#fff'
                      }}
                    />
                    <ReferenceLine y={toleranceTarget} stroke="#f43f5e" strokeDasharray="4 4" />
                    <Line
                      type="monotone"
                      dataKey="waste"
                      stroke="#246bfd"
                      strokeWidth={2.5}
                      dot={{ r: 3.5, fill: '#246bfd' }}
                      activeDot={{ r: 5, fill: '#f43f5e' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Breakdown by Reason */}
            <div className="bg-white dark:bg-[#101b2f] rounded-2xl p-5 border border-[#E7ECF3] dark:border-white/10 space-y-3">
              <div>
                <h3 className="text-sm font-bold text-[#121b2e] dark:text-white">Principais Motivos</h3>
                <p className="text-xs text-[#4d5f7b] dark:text-[#8ea3bf]">Distribuição por causa registada</p>
              </div>

              {reasonBreakdown.length === 0 ? (
                <p className="text-xs text-[#4d5f7b] dark:text-[#8ea3bf] py-12 text-center">
                  Sem quebras registadas para analisar.
                </p>
              ) : (
                <div className="space-y-3 pt-1">
                  {reasonBreakdown.map((item) => (
                    <div key={item.label} className="space-y-1 tabular-nums">
                      <div className="flex justify-between text-xs">
                        <span className="font-semibold text-[#121b2e] dark:text-white truncate pr-2">{item.label}</span>
                        <span className="font-bold text-[#4d5f7b] dark:text-[#8ea3bf] shrink-0">
                          {item.count}x · {item.cost.toLocaleString('pt-PT')} MT ({item.pct}%)
                        </span>
                      </div>
                      <div className="h-2 w-full bg-slate-100 dark:bg-white/10 rounded-full overflow-hidden">
                        <div className={`h-full rounded-full ${item.color}`} style={{ width: `${item.pct}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Searchable Ledger Table */}
          <div className="bg-white dark:bg-[#101b2f] rounded-2xl border border-[#E7ECF3] dark:border-white/10 overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-[#E7ECF3] dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-[#121b2e] dark:text-white">Histórico de Quebras</h3>
                <p className="text-xs text-[#4d5f7b] dark:text-[#8ea3bf] tabular-nums">
                  {filteredWasteRecords.length} registos · Clique numa linha para ver detalhes
                </p>
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={ledgerSearch}
                  onChange={(e) => setLedgerSearch(e.target.value)}
                  placeholder="Filtrar produto ou motivo..."
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-[#09111e] border border-[#E7ECF3] dark:border-white/10 rounded-xl text-xs text-[#121b2e] dark:text-white outline-none focus:border-[#246bfd]"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#E7ECF3] dark:border-white/10 text-[11px] font-bold uppercase text-[#555e68] dark:text-[#8ea3bf] bg-slate-50/70 dark:bg-white/5">
                    <th className="py-3 px-4">Produto</th>
                    <th className="py-3 px-3">Área</th>
                    <th className="py-3 px-3">Qtd.</th>
                    <th className="py-3 px-3">Motivo</th>
                    <th className="py-3 px-3 text-right">Custo</th>
                    <th className="py-3 px-4 text-right">Auditoria</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E7ECF3] dark:divide-white/5 tabular-nums">
                  {filteredWasteRecords.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-[#555e68] dark:text-[#8ea3bf]">
                        Nenhum registo de desperdício encontrado para os filtros aplicados.
                      </td>
                    </tr>
                  ) : (
                    filteredWasteRecords.map((rec) => (
                      <tr
                        key={rec.id}
                        onClick={() => setSelectedRecordModal(rec)}
                        className="hover:bg-slate-50 dark:hover:bg-white/5 transition-colors cursor-pointer"
                      >
                        <td className="py-3 px-4">
                          <div className="font-bold text-[#121b2e] dark:text-white">{rec.productName}</div>
                          <div className="text-[11px] text-[#4d5f7b] dark:text-[#8ea3bf]">{rec.timestamp}</div>
                        </td>
                        <td className="py-3 px-3 text-[#4d5f7b] dark:text-[#8ea3bf]">{rec.location}</td>
                        <td className="py-3 px-3 font-bold text-rose-600 dark:text-rose-400 whitespace-nowrap">
                          -{rec.quantity} {rec.unit}
                        </td>
                        <td className="py-3 px-3 text-[#121b2e] dark:text-slate-200 max-w-[180px] truncate">
                          {rec.reason}
                        </td>
                        <td className="py-3 px-3 text-right font-extrabold text-[#121b2e] dark:text-white whitespace-nowrap">
                          {rec.cost.toLocaleString('pt-PT')} MT
                        </td>
                        <td className="py-3 px-4 text-right">
                          <span
                            className={`inline-flex items-center gap-1 text-[11px] font-bold ${
                              rec.requiresAudit
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-emerald-600 dark:text-emerald-400'
                            }`}
                          >
                            {rec.requiresAudit ? 'Obrigatória' : 'Normal'}
                            <Eye className="w-3.5 h-3.5 opacity-60" />
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* MODAL 1: Product Picker */}
      <AnimatePresence>
        {productPickerOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setProductPickerOpen(false)}
              className="fixed inset-0 bg-[#061022]/70 backdrop-blur-xs"
            />
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="relative w-full max-w-lg bg-white dark:bg-[#121f35] rounded-2xl p-6 shadow-2xl z-10 border border-[#E7ECF3] dark:border-white/10 max-h-[80vh] flex flex-col"
            >
              <div className="flex items-center justify-between pb-3 border-b border-[#E7ECF3] dark:border-white/10">
                <div>
                  <h3 className="text-base font-bold text-[#121b2e] dark:text-white">Selecionar Produto</h3>
                  <p className="text-xs text-[#4d5f7b] dark:text-[#8ea3bf]">Pesquise no inventário ativo</p>
                </div>
                <button
                  onClick={() => setProductPickerOpen(false)}
                  className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="relative my-3">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Pesquisar produto ou categoria..."
                  className="w-full pl-9 pr-4 py-2.5 bg-slate-50 dark:bg-[#09111e] border border-[#E7ECF3] dark:border-white/10 rounded-xl text-xs text-[#121b2e] dark:text-white outline-none focus:border-[#246bfd]"
                />
              </div>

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
                    className={`w-full p-3 rounded-xl border text-left flex items-center justify-between transition-colors cursor-pointer ${
                      currentProduct.id === p.id
                        ? 'border-[#246bfd] bg-blue-50/70 dark:bg-blue-950/30'
                        : 'border-[#E7ECF3] dark:border-white/10 hover:bg-slate-50 dark:hover:bg-white/5'
                    }`}
                  >
                    <div className="min-w-0 pr-3">
                      <p className="text-xs font-bold text-[#121b2e] dark:text-white truncate">{p.name}</p>
                      <p className="text-[11px] text-[#4d5f7b] dark:text-[#8ea3bf] truncate">
                        {p.category} · {p.location} · {p.pricePerUnit} MT/{p.unit}
                      </p>
                    </div>
                    <span className="text-xs font-extrabold text-[#246bfd] tabular-nums shrink-0">
                      {p.currentStock} {p.unit}
                    </span>
                  </button>
                ))}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL 2: Barcode Scanner */}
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
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              className="relative w-full max-w-sm bg-[#121f35] rounded-2xl p-6 text-white border border-white/10 shadow-2xl space-y-4 z-10"
            >
              <div className="flex justify-between items-center">
                <h3 className="text-sm font-bold flex items-center gap-2">
                  <Camera className="w-4 h-4 text-blue-400" />
                  <span>Leitor de Código de Barras</span>
                </h3>
                <button onClick={() => setScannerOpen(false)} className="text-slate-400 hover:text-white cursor-pointer">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="relative w-full h-44 bg-black/60 rounded-xl overflow-hidden border-2 border-dashed border-blue-400/60 flex items-center justify-center">
                <div className="w-40 h-24 border-2 border-rose-500 rounded-lg relative">
                  <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-rose-500" />
                </div>
                <p className="absolute bottom-3 text-[11px] text-slate-300">Selecione um lote lido abaixo</p>
              </div>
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
                    className="p-2.5 rounded-xl bg-white/10 hover:bg-[#246bfd] transition-colors font-semibold truncate text-left cursor-pointer"
                  >
                    {p.name}
                  </button>
                ))}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL 3: Tolerance Target */}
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
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              className="relative w-full max-w-sm bg-white dark:bg-[#121f35] rounded-2xl p-6 shadow-2xl z-10 border border-[#E7ECF3] dark:border-white/10 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-[#121b2e] dark:text-white">Definir Meta de Tolerância</h3>
                <button onClick={() => setTargetModalOpen(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <p className="text-xs text-[#4d5f7b] dark:text-[#8ea3bf]">
                Limite máximo aceitável de desperdício diário sobre o valor consumido:
              </p>
              <div className="flex items-center justify-center gap-4 py-2 tabular-nums">
                <button
                  onClick={() => setToleranceTarget((prev) => Math.max(1, parseFloat((prev - 0.5).toFixed(1))))}
                  className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-white/10 font-black text-base hover:bg-slate-200 cursor-pointer"
                >
                  -
                </button>
                <div className="text-3xl font-black text-[#246bfd]">{toleranceTarget.toFixed(1)}%</div>
                <button
                  onClick={() => setToleranceTarget((prev) => Math.min(10, parseFloat((prev + 0.5).toFixed(1))))}
                  className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-white/10 font-black text-base hover:bg-slate-200 cursor-pointer"
                >
                  +
                </button>
              </div>
              <button
                onClick={handleSaveTarget}
                className="w-full py-2.5 bg-[#246bfd] hover:bg-[#0052d6] text-white font-bold rounded-xl text-xs transition-colors cursor-pointer"
              >
                Guardar Meta
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL 4: Record Detail */}
      <AnimatePresence>
        {selectedRecordModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedRecordModal(null)}
              className="fixed inset-0 bg-[#061022]/70 backdrop-blur-xs"
            />
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="relative w-full max-w-md bg-white dark:bg-[#121f35] rounded-2xl p-6 shadow-2xl z-10 border border-[#E7ECF3] dark:border-white/10 space-y-4"
            >
              <div className="flex items-center justify-between border-b border-[#E7ECF3] dark:border-white/10 pb-3">
                <div>
                  <h3 className="text-base font-bold text-[#121b2e] dark:text-white">{selectedRecordModal.productName}</h3>
                  <p className="text-xs text-[#4d5f7b] dark:text-[#8ea3bf] tabular-nums">{selectedRecordModal.timestamp}</p>
                </div>
                <button onClick={() => setSelectedRecordModal(null)} className="text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-2.5 text-xs tabular-nums">
                <div className="flex justify-between">
                  <span className="text-[#4d5f7b] dark:text-[#8ea3bf]">Área Operacional</span>
                  <span className="font-bold text-[#121b2e] dark:text-white">{selectedRecordModal.location}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#4d5f7b] dark:text-[#8ea3bf]">Quantidade Perdida</span>
                  <span className="font-bold text-rose-600 dark:text-rose-400">
                    -{selectedRecordModal.quantity} {selectedRecordModal.unit}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#4d5f7b] dark:text-[#8ea3bf]">Custo Financeiro</span>
                  <span className="font-extrabold text-[#121b2e] dark:text-white">
                    {selectedRecordModal.cost.toLocaleString('pt-PT')} MT
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#4d5f7b] dark:text-[#8ea3bf]">Motivo</span>
                  <span className="font-semibold text-[#121b2e] dark:text-white">{selectedRecordModal.reason}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#4d5f7b] dark:text-[#8ea3bf]">Auditoria</span>
                  <span className="font-bold text-amber-600 dark:text-amber-400">
                    {selectedRecordModal.requiresAudit ? 'Obrigatória' : 'Standard'}
                  </span>
                </div>
                {selectedRecordModal.note && (
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-[#E7ECF3] dark:border-white/10">
                    <span className="text-[11px] font-bold uppercase text-[#4d5f7b] dark:text-[#8ea3bf] block mb-1">Nota</span>
                    <p className="text-[#121b2e] dark:text-white">{selectedRecordModal.note}</p>
                  </div>
                )}
                {selectedRecordModal.evidencePhoto && (
                  <div className="rounded-xl overflow-hidden border border-[#E7ECF3] dark:border-white/10 max-h-48">
                    <img src={selectedRecordModal.evidencePhoto} alt="Evidência" className="w-full h-full object-cover" />
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
