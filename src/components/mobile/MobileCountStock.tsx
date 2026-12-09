import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import confetti from 'canvas-confetti';
import {
  ArrowLeft,
  MoreVertical,
  Check,
  AlertTriangle,
  Scale,
  RotateCcw,
  ChevronRight,
  ChevronLeft,
  CheckCircle2,
  FileText,
  Download,
  Share2,
  Trash2,
  HelpCircle,
  TrendingDown,
  TrendingUp,
  X,
  Play
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAudits } from '../../hooks/useAudits';
import { Product, AuditItem } from '../../types';

interface CountItemState {
  product: Product;
  physicalStock: number | null;
  rawInput: string;
  selectedUnit: 'kg' | 'un' | 'g';
  skipped: boolean;
  markedForRecount: boolean;
  reason?: string;
  note?: string;
}

export const MobileCountStock: React.FC = () => {
  const {
    products,
    updateProductStock,
    tasks,
    toggleTaskStatus,
    createTask,
    setMobileScreen,
    setMobileTab,
    showToast,
    darkMode
  } = useApp();

  const { createAudit } = useAudits();

  // Audit setup state
  const [isSetupOpen, setIsSetupOpen] = useState(false);
  const [auditArea, setAuditArea] = useState<'Cozinha' | 'Bar' | 'Armazém'>('Cozinha');
  const [auditTitle, setAuditTitle] = useState('Auditoria Cozinha Geral');
  const [auditCategory, setAuditCategory] = useState<string>('Todas');

  // Step 1 (Count), Step 2 (Review Discrepancies), Step 3 (Confirmation/Success)
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3>(1);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [items, setItems] = useState<CountItemState[]>([]);
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [showLargeDiffWarning, setShowLargeDiffWarning] = useState(false);
  const [pendingNextAction, setPendingNextAction] = useState<(() => void) | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [reviewFilter, setReviewFilter] = useState<'all' | 'diff_only'>('all');
  const [activeNoteModalIndex, setActiveNoteModalIndex] = useState<number | null>(null);
  const [tempNoteText, setTempNoteText] = useState('');
  const [shakeCard, setShakeCard] = useState(false);

  // Initialize or check draft in localStorage
  useEffect(() => {
    try {
      const savedDraft = localStorage.getItem('estokio_count_stock_draft');
      if (savedDraft) {
        const parsed = JSON.parse(savedDraft);
        if (parsed && Array.isArray(parsed.items) && parsed.items.length > 0) {
          setAuditArea(parsed.area || 'Cozinha');
          setAuditTitle(parsed.title || 'Auditoria Cozinha Geral');
          setItems(parsed.items);
          setCurrentIndex(parsed.currentIndex || 0);
          setCurrentStep(parsed.currentStep || 1);
          setIsSetupOpen(false);
          return;
        }
      }
    } catch (e) {
      console.warn('Erro ao carregar rascunho de contagem:', e);
    }
    // If no draft, open setup sheet
    setIsSetupOpen(true);
  }, []);

  // Save draft whenever items or index change
  useEffect(() => {
    if (items.length > 0 && !isSuccess) {
      try {
        localStorage.setItem(
          'estokio_count_stock_draft',
          JSON.stringify({
            area: auditArea,
            title: auditTitle,
            items,
            currentIndex,
            currentStep,
            updatedAt: new Date().toISOString()
          })
        );
      } catch (e) {}
    }
  }, [items, currentIndex, currentStep, auditArea, auditTitle, isSuccess]);

  // Generate item list from products when setup is confirmed
  const startAuditSession = (area: 'Cozinha' | 'Bar' | 'Armazém', title: string, category: string) => {
    let filtered = products.filter((p) => {
      const matchArea =
        p.location === area ||
        (area === 'Cozinha' && p.areaDistribution?.some((a) => a.area === 'Cozinha' && a.quantity > 0));
      const matchCat = category === 'Todas' || p.category === category;
      return matchArea && matchCat;
    });

    if (filtered.length === 0) {
      filtered = products.slice(0, 14); // Fallback to ensure items to count
    }

    const generatedItems: CountItemState[] = filtered.map((p) => {
      const baseUnit: 'kg' | 'un' | 'g' = p.unit === 'kg' ? 'kg' : p.unit === 'g' ? 'g' : 'un';
      return {
        product: p,
        physicalStock: null,
        rawInput: '',
        selectedUnit: baseUnit,
        skipped: false,
        markedForRecount: false
      };
    });

    setAuditArea(area);
    setAuditTitle(title);
    setAuditCategory(category);
    setItems(generatedItems);
    setCurrentIndex(0);
    setCurrentStep(1);
    setIsSetupOpen(false);
    showToast(`Auditoria iniciada com ${generatedItems.length} itens.`, 'info');
  };

  const currentItem = items[currentIndex];

  // Unit conversion helper
  const calculateEffectiveStock = useCallback(
    (rawStr: string, unit: 'kg' | 'un' | 'g', baseUnit: string) => {
      if (!rawStr) return 0;
      const num = parseFloat(rawStr.replace(',', '.')) || 0;
      if (baseUnit === 'kg' && unit === 'g') {
        return num / 1000;
      }
      if (baseUnit === 'g' && unit === 'kg') {
        return num * 1000;
      }
      return num;
    },
    []
  );

  const currentEffectiveStock = useMemo(() => {
    if (!currentItem || !currentItem.rawInput) return null;
    return calculateEffectiveStock(
      currentItem.rawInput,
      currentItem.selectedUnit,
      currentItem.product.unit
    );
  }, [currentItem, calculateEffectiveStock]);

  const expectedStock = currentItem?.product.currentStock ?? 0;
  const difference = currentEffectiveStock !== null ? currentEffectiveStock - expectedStock : 0;
  const differencePercent =
    expectedStock > 0 && currentEffectiveStock !== null
      ? (difference / expectedStock) * 100
      : 0;

  // Numpad key handlers
  const handleVibrate = () => {
    try {
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate(20);
      }
    } catch (e) {}
  };

  const handleDigit = (digit: string) => {
    handleVibrate();
    setItems((prev) => {
      const copy = [...prev];
      const it = { ...copy[currentIndex] };
      let cur = it.rawInput;
      if (cur === '0') {
        cur = digit;
      } else {
        // Prevent exceeding 3 decimals or length > 8
        if (cur.includes(',') && cur.split(',')[1]?.length >= 3) return prev;
        if (cur.length >= 8) return prev;
        cur += digit;
      }
      it.rawInput = cur;
      it.physicalStock = calculateEffectiveStock(cur, it.selectedUnit, it.product.unit);
      copy[currentIndex] = it;
      return copy;
    });
  };

  const handleSeparator = () => {
    handleVibrate();
    setItems((prev) => {
      const copy = [...prev];
      const it = { ...copy[currentIndex] };
      let cur = it.rawInput;
      if (!cur) cur = '0,';
      else if (!cur.includes(',')) cur += ',';
      it.rawInput = cur;
      it.physicalStock = calculateEffectiveStock(cur, it.selectedUnit, it.product.unit);
      copy[currentIndex] = it;
      return copy;
    });
  };

  const handleDelete = () => {
    handleVibrate();
    setItems((prev) => {
      const copy = [...prev];
      const it = { ...copy[currentIndex] };
      let cur = it.rawInput;
      if (cur.length > 1) {
        cur = cur.slice(0, -1);
      } else {
        cur = '';
      }
      it.rawInput = cur;
      it.physicalStock = cur ? calculateEffectiveStock(cur, it.selectedUnit, it.product.unit) : null;
      copy[currentIndex] = it;
      return copy;
    });
  };

  const handleClear = () => {
    handleVibrate();
    setShakeCard(true);
    setTimeout(() => setShakeCard(false), 300);
    setItems((prev) => {
      const copy = [...prev];
      const it = { ...copy[currentIndex] };
      it.rawInput = '';
      it.physicalStock = null;
      copy[currentIndex] = it;
      return copy;
    });
  };

  const handleQuickAdd = (amount: number) => {
    handleVibrate();
    setItems((prev) => {
      const copy = [...prev];
      const it = { ...copy[currentIndex] };
      const current = parseFloat(it.rawInput.replace(',', '.')) || 0;
      const next = Math.max(0, current + amount);
      const str = (Math.round(next * 100) / 100).toString().replace('.', ',');
      it.rawInput = str;
      it.physicalStock = calculateEffectiveStock(str, it.selectedUnit, it.product.unit);
      copy[currentIndex] = it;
      return copy;
    });
  };

  const handleUnitChange = (newUnit: 'kg' | 'un' | 'g') => {
    setItems((prev) => {
      const copy = [...prev];
      const it = { ...copy[currentIndex] };
      it.selectedUnit = newUnit;
      if (it.rawInput) {
        it.physicalStock = calculateEffectiveStock(it.rawInput, newUnit, it.product.unit);
      }
      copy[currentIndex] = it;
      return copy;
    });
  };

  // Keyboard physical listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (currentStep !== 1 || isSetupOpen || showExitConfirm || showLargeDiffWarning) return;
      if (e.key >= '0' && e.key <= '9') {
        handleDigit(e.key);
      } else if (e.key === ',' || e.key === '.') {
        handleSeparator();
      } else if (e.key === 'Backspace') {
        handleDelete();
      } else if (e.key === 'Enter') {
        handleNextItem();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentStep, isSetupOpen, showExitConfirm, showLargeDiffWarning, currentIndex, items]);

  // Navigate to Next Item or Step 2
  const handleNextItem = () => {
    if (!currentItem || currentEffectiveStock === null) return;

    // Check large difference > 50%
    if (Math.abs(differencePercent) > 50 && !showLargeDiffWarning) {
      setPendingNextAction(() => proceedToNext);
      setShowLargeDiffWarning(true);
      return;
    }

    proceedToNext();
  };

  const proceedToNext = () => {
    setShowLargeDiffWarning(false);
    if (currentIndex < items.length - 1) {
      setCurrentIndex((prev) => prev + 1);
    } else {
      // Finished all items!
      try {
        confetti({ particleCount: 50, spread: 60, origin: { y: 0.7 } });
      } catch (e) {}
      setCurrentStep(2);
      showToast('Contagem finalizada! Reveja as discrepâncias.', 'success');
    }
  };

  // Skip item
  const handleSkipItem = () => {
    setShowMenu(false);
    setItems((prev) => {
      const copy = [...prev];
      const it = { ...copy[currentIndex] };
      it.skipped = true;
      it.physicalStock = null;
      it.rawInput = '';
      copy[currentIndex] = it;
      return copy;
    });
    if (currentIndex < items.length - 1) {
      setCurrentIndex((prev) => prev + 1);
    } else {
      setCurrentStep(2);
    }
  };

  // Mark for recount
  const handleMarkForRecount = () => {
    setShowMenu(false);
    setItems((prev) => {
      const copy = [...prev];
      copy[currentIndex] = { ...copy[currentIndex], markedForRecount: true };
      return copy;
    });
    showToast('Item marcado para recontagem.', 'info');
  };

  // Finish audit early
  const handleFinishEarly = () => {
    setShowMenu(false);
    setCurrentStep(2);
  };

  // Calculate discrepancies in Step 2
  const discrepancyItems = useMemo(() => {
    return items
      .filter((it) => it.physicalStock !== null && it.physicalStock !== it.product.currentStock)
      .map((it) => {
        const diff = (it.physicalStock || 0) - it.product.currentStock;
        const diffPerc =
          it.product.currentStock > 0 ? (diff / it.product.currentStock) * 100 : 0;
        const valueDiff = diff * (it.product.pricePerUnit || 150);
        return {
          ...it,
          diff,
          diffPerc,
          valueDiff
        };
      })
      .sort((a, b) => Math.abs(b.diffPerc) - Math.abs(a.diffPerc));
  }, [items]);

  const totalValueDiff = useMemo(() => {
    return discrepancyItems.reduce((acc, it) => acc + it.valueDiff, 0);
  }, [discrepancyItems]);

  const countAccuracy = useMemo(() => {
    const counted = items.filter((it) => it.physicalStock !== null);
    if (counted.length === 0) return 100;
    const conformes = counted.filter(
      (it) => it.physicalStock === it.product.currentStock
    ).length;
    return Math.round((conformes / counted.length) * 1000) / 10;
  }, [items]);

  const uncountedCount = items.filter((it) => it.physicalStock === null || it.skipped).length;

  // Confirm and Apply Stock Adjustments (Step 3)
  const handleConfirmAndApply = async () => {
    setIsSubmitting(true);

    try {
      // 1. Update stock in inventory and firestore
      for (const it of items) {
        if (it.physicalStock !== null && it.physicalStock !== it.product.currentStock) {
          await updateProductStock(it.product.id, it.physicalStock);
        }
      }

      // 2. Mark "Contar stock" task as completed if present
      const countTask = tasks.find(
        (t) =>
          t.title.toLowerCase().includes('contar') ||
          t.title.toLowerCase().includes('contagem')
      );
      if (countTask && countTask.status !== 'concluida') {
        await toggleTaskStatus(countTask.id);
      }

      // 3. If any items were skipped, create a recount task
      if (uncountedCount > 0) {
        await createTask({
          title: `Recontagem de Stock (${uncountedCount} itens) - ${auditArea}`,
          timeSlot: 'Próximo Turno',
          urgency: 'Alta',
          assignee: 'Chef Rafael',
          category: 'prioridade_alta'
        });
      }

      // 4. Save audit in localStorage / useAudits
      const auditItemsPayload: AuditItem[] = items.map((it) => {
        const physical = it.physicalStock !== null ? it.physicalStock : it.product.currentStock;
        const diff = physical - it.product.currentStock;
        return {
          productId: it.product.id,
          name: it.product.name,
          unit: it.product.unit,
          systemStock: it.product.currentStock,
          physicalStock: physical,
          difference: diff,
          status: diff === 0 ? 'conforme' : diff > 0 ? 'excesso' : 'falta',
          adjusted: true,
          reason: it.reason,
          note: it.note,
          skipped: it.skipped,
          valueDiff: diff * (it.product.pricePerUnit || 150),
          category: it.product.category,
          location: it.product.location,
          imageUrl: it.product.imageUrl
        };
      });

      createAudit({
        title: auditTitle,
        date: 'Hoje',
        time: new Date().toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' }),
        area: auditArea,
        responsible: 'Chef Rafael',
        totalItems: items.length,
        conformeItems: items.length - discrepancyItems.length,
        discrepancyItems: discrepancyItems.length,
        accuracy: countAccuracy,
        status: 'concluida',
        items: auditItemsPayload
      });

      // 5. Clear draft
      localStorage.removeItem('estokio_count_stock_draft');

      // 6. Celebration Confetti
      try {
        confetti({
          particleCount: 100,
          spread: 80,
          origin: { y: 0.6 }
        });
      } catch (e) {}

      setIsSubmitting(false);
      setIsSuccess(true);
      showToast('Auditoria confirmada! Stock e histórico atualizados.', 'success');
    } catch (e) {
      console.error('Erro ao confirmar auditoria:', e);
      setIsSubmitting(false);
      showToast('Ocorreu um erro ao atualizar o stock.', 'error');
    }
  };

  // Export CSV
  const exportAuditCSV = () => {
    const headers = ['Produto', 'Categoria', 'Localização', 'Stock Sistema', 'Stock Físico', 'Diferença', 'Unidade', 'Motivo', 'Nota'];
    const rows = items.map((it) => [
      `"${it.product.name}"`,
      `"${it.product.category}"`,
      `"${it.product.location}"`,
      it.product.currentStock,
      it.physicalStock ?? 'Não contado',
      (it.physicalStock ?? it.product.currentStock) - it.product.currentStock,
      it.product.unit,
      `"${it.reason || ''}"`,
      `"${it.note || ''}"`
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `auditoria_${auditArea.toLowerCase()}_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Relatório CSV descarregado!', 'success');
  };

  // If in Setup state
  if (isSetupOpen) {
    const existingDraft = localStorage.getItem('estokio_count_stock_draft');
    let draftMeta: any = null;
    if (existingDraft) {
      try {
        draftMeta = JSON.parse(existingDraft);
      } catch (e) {}
    }

    return (
      <div className="min-h-screen bg-[#F4F6FB] dark:bg-[#09111e] flex flex-col justify-center items-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-md bg-white dark:bg-[#121f35] rounded-3xl p-6 border border-[#E7ECF3] dark:border-white/10 shadow-2xl space-y-5"
        >
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-white/10">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-[#246bfd] text-white flex items-center justify-center shadow-md shadow-[#246bfd]/30">
                <Scale className="w-5 h-5 stroke-[2.4]" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-[#121b2e] dark:text-white">Iniciar Contagem de Stock</h2>
                <p className="text-xs text-[#555e68] dark:text-[#8ea3bf]">Auditoria passo a passo do restaurante</p>
              </div>
            </div>
            <button
              onClick={() => setMobileScreen('stock')}
              className="p-1 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Pending Draft Resume Option */}
          {draftMeta && draftMeta.items && (
            <div className="p-3.5 rounded-2xl bg-blue-50 dark:bg-[#246bfd]/15 border border-[#246bfd]/30 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-[#246bfd] dark:text-[#508aff]">
                <RotateCcw className="w-4 h-4" />
                <span>Rascunho de Contagem em Curso</span>
              </div>
              <p className="text-xs text-[#4d5f7b] dark:text-slate-300">
                {draftMeta.title} • {draftMeta.items.length} itens (Item {draftMeta.currentIndex + 1} de {draftMeta.items.length})
              </p>
              <div className="flex gap-2 pt-1">
                <button
                  onClick={() => {
                    setAuditArea(draftMeta.area || 'Cozinha');
                    setAuditTitle(draftMeta.title || 'Auditoria Cozinha Geral');
                    setItems(draftMeta.items);
                    setCurrentIndex(draftMeta.currentIndex || 0);
                    setCurrentStep(draftMeta.currentStep || 1);
                    setIsSetupOpen(false);
                    showToast('Rascunho retomado com sucesso!', 'info');
                  }}
                  className="flex-1 py-2 rounded-xl bg-[#246bfd] text-white text-xs font-bold shadow-xs active:scale-95"
                >
                  Retomar Contagem
                </button>
                <button
                  onClick={() => {
                    localStorage.removeItem('estokio_count_stock_draft');
                    showToast('Rascunho anterior apagado.', 'info');
                  }}
                  className="px-3 py-2 rounded-xl bg-slate-200 dark:bg-white/10 text-xs font-bold text-slate-600 dark:text-slate-300"
                >
                  Descartar
                </button>
              </div>
            </div>
          )}

          {/* Setup Form */}
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-[#4d5f7b] dark:text-[#8ea3bf] uppercase mb-1.5">
                Local de Contagem
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(['Cozinha', 'Bar', 'Armazém'] as const).map((area) => (
                  <button
                    key={area}
                    type="button"
                    onClick={() => {
                      setAuditArea(area);
                      setAuditTitle(`Auditoria ${area} Geral`);
                    }}
                    className={`py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      auditArea === area
                        ? 'bg-[#246bfd] text-white shadow-md shadow-[#246bfd]/25'
                        : 'bg-slate-100 dark:bg-white/5 text-[#555e68] dark:text-[#8ea3bf]'
                    }`}
                  >
                    {area}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#4d5f7b] dark:text-[#8ea3bf] uppercase mb-1.5">
                Nome da Auditoria
              </label>
              <input
                type="text"
                value={auditTitle}
                onChange={(e) => setAuditTitle(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-white/5 text-sm font-bold text-[#121b2e] dark:text-white focus:outline-none focus:border-[#246bfd]"
                placeholder="Ex: Auditoria Cozinha Geral"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#4d5f7b] dark:text-[#8ea3bf] uppercase mb-1.5">
                Produtos a Contar
              </label>
              <select
                value={auditCategory}
                onChange={(e) => setAuditCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#121f35] text-xs font-bold text-[#121b2e] dark:text-white focus:outline-none focus:border-[#246bfd]"
              >
                <option value="Todas">Todos os Produtos da Área</option>
                <option value="Carnes">Apenas Carnes &amp; Peixes</option>
                <option value="Legumes">Apenas Legumes &amp; Frescos</option>
                <option value="Laticínios">Apenas Laticínios</option>
                <option value="Bebidas">Apenas Bebidas</option>
                <option value="Mercearia Seca">Apenas Mercearia Seca</option>
              </select>
            </div>
          </div>

          <div className="pt-2 flex gap-3">
            <button
              onClick={() => setMobileScreen('stock')}
              className="flex-1 py-3 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-bold text-[#555e68] dark:text-[#8ea3bf]"
            >
              Cancelar
            </button>
            <button
              onClick={() => startAuditSession(auditArea, auditTitle, auditCategory)}
              className="flex-1 py-3 rounded-xl bg-[#246bfd] hover:bg-[#1a5adb] text-white text-xs font-bold shadow-md shadow-[#246bfd]/30 active:scale-95 transition-all flex items-center justify-center gap-1.5"
            >
              <Play className="w-4 h-4 fill-white" />
              <span>Começar Contagem</span>
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  // Success view (Step 3 completed)
  if (isSuccess) {
    return (
      <div className="min-h-screen bg-[#F4F6FB] dark:bg-[#09111e] flex flex-col items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-md bg-white dark:bg-[#121f35] rounded-3xl p-6 border border-[#E7ECF3] dark:border-white/10 shadow-2xl text-center space-y-5"
        >
          <div className="w-16 h-16 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 mx-auto flex items-center justify-center shadow-inner">
            <Check className="w-8 h-8 stroke-[3]" />
          </div>

          <div>
            <h2 className="text-xl font-black text-[#121b2e] dark:text-white">Auditoria Concluída com Sucesso!</h2>
            <p className="text-xs text-[#555e68] dark:text-[#8ea3bf] mt-1">
              Todos os ajustes foram aplicados ao stock real e registados no livro-razão.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2.5 p-3.5 bg-slate-50 dark:bg-white/5 rounded-2xl border border-slate-100 dark:border-white/5 text-center">
            <div>
              <span className="text-[10px] text-[#555e68] dark:text-[#8ea3bf] font-bold block uppercase">Precisão</span>
              <span className="text-base font-black text-emerald-600 dark:text-emerald-400">{countAccuracy}%</span>
            </div>
            <div>
              <span className="text-[10px] text-[#555e68] dark:text-[#8ea3bf] font-bold block uppercase">Ajustados</span>
              <span className="text-base font-black text-[#246bfd]">{discrepancyItems.length}</span>
            </div>
            <div>
              <span className="text-[10px] text-[#555e68] dark:text-[#8ea3bf] font-bold block uppercase">Impacto MT</span>
              <span className={`text-base font-black ${totalValueDiff >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                {totalValueDiff > 0 ? `+${totalValueDiff}` : totalValueDiff} MT
              </span>
            </div>
          </div>

          <div className="space-y-2.5 pt-2">
            <button
              onClick={() => setShowReportModal(true)}
              className="w-full py-3 rounded-xl bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/20 text-[#121b2e] dark:text-white text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <FileText className="w-4 h-4 text-[#246bfd]" />
              <span>Ver Relatório da Auditoria</span>
            </button>

            <button
              onClick={() => {
                setMobileScreen('home');
                setMobileTab('inicio');
              }}
              className="w-full py-3 rounded-xl bg-[#246bfd] hover:bg-[#1a5adb] text-white text-xs font-bold shadow-md shadow-[#246bfd]/30 transition-all cursor-pointer"
            >
              Voltar ao Início
            </button>

            <button
              onClick={() => {
                setMobileScreen('stock');
                setMobileTab('stock');
              }}
              className="w-full py-2.5 text-xs text-[#246bfd] font-bold hover:underline"
            >
              Ver no Inventário
            </button>
          </div>
        </motion.div>

        {/* Report Modal */}
        {showReportModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="w-full max-w-lg bg-white dark:bg-[#121f35] rounded-3xl p-6 border border-slate-200 dark:border-white/10 shadow-2xl space-y-4 max-h-[85vh] flex flex-col"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-white/10">
                <div>
                  <h3 className="text-base font-bold text-[#121b2e] dark:text-white">Relatório de Discrepâncias</h3>
                  <p className="text-xs text-[#555e68] dark:text-[#8ea3bf]">{auditTitle} • {items.length} itens auditados</p>
                </div>
                <button
                  onClick={() => setShowReportModal(false)}
                  className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
                {items.map((it) => {
                  const diff = (it.physicalStock ?? it.product.currentStock) - it.product.currentStock;
                  return (
                    <div
                      key={it.product.id}
                      className="p-3 rounded-xl border border-slate-100 dark:border-white/5 bg-slate-50 dark:bg-white/5 flex items-center justify-between text-xs"
                    >
                      <div>
                        <span className="font-bold text-[#121b2e] dark:text-white block">{it.product.name}</span>
                        <span className="text-[11px] text-[#555e68] dark:text-[#8ea3bf]">
                          Sistema: {it.product.currentStock} {it.product.unit} • Físico: {it.physicalStock ?? 'Não contado'} {it.product.unit}
                        </span>
                      </div>
                      <span className={`px-2 py-0.5 rounded-full font-bold ${
                        diff === 0 ? 'bg-emerald-100 text-emerald-700' : diff > 0 ? 'bg-blue-100 text-blue-700' : 'bg-red-100 text-red-700'
                      }`}>
                        {diff > 0 ? `+${diff}` : diff} {it.product.unit}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-white/10 flex gap-2">
                <button
                  onClick={exportAuditCSV}
                  className="flex-1 py-2.5 rounded-xl bg-slate-100 dark:bg-white/10 font-bold text-xs flex items-center justify-center gap-1.5"
                >
                  <Download className="w-4 h-4" />
                  <span>Exportar CSV</span>
                </button>
                <button
                  onClick={() => setShowReportModal(false)}
                  className="px-5 py-2.5 rounded-xl bg-[#246bfd] text-white font-bold text-xs"
                >
                  Fechar
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </div>
    );
  }

  // Top Progress Calculation
  const progressPercent = items.length > 0 ? ((currentIndex + 1) / items.length) * 100 : 0;
  const countedItemsCount = items.filter((it) => it.physicalStock !== null).length;

  return (
    <div className="w-full min-h-screen bg-[#F4F6FB] dark:bg-[#09111e] text-[#121b2e] dark:text-white flex flex-col justify-between selection:bg-[#246bfd] selection:text-white transition-colors duration-200">
      {/* 1. Header */}
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-[#101b2f]/95 backdrop-blur-md border-b border-[#E7ECF3] dark:border-white/10 px-4 py-3 h-14 flex items-center justify-between shadow-2xs">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowExitConfirm(true)}
            aria-label="Voltar e guardar rascunho"
            className="w-9 h-9 flex items-center justify-center rounded-xl text-[#121b2e] dark:text-white hover:bg-slate-100 dark:hover:bg-white/10 active:scale-95 transition-transform cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-[17px] font-black tracking-tight leading-tight">
              {currentStep === 1 ? 'Contar Stock' : currentStep === 2 ? 'Rever Diferenças' : 'Confirmar Auditoria'}
            </h1>
            <p className="text-[10px] text-[#4d5f7b] dark:text-[#8ea3bf] font-semibold truncate max-w-[190px]">
              {auditTitle} • {auditArea}
            </p>
          </div>
        </div>

        {/* 3-dots actions menu */}
        <div className="relative">
          <button
            onClick={() => setShowMenu(!showMenu)}
            aria-label="Opções da contagem"
            className="w-9 h-9 flex items-center justify-center rounded-xl text-[#555e68] dark:text-[#8ea3bf] hover:bg-slate-100 dark:hover:bg-white/10 active:scale-95 transition-colors cursor-pointer"
          >
            <MoreVertical className="w-5 h-5" />
          </button>

          <AnimatePresence>
            {showMenu && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: -10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: -10 }}
                className="absolute right-0 mt-1 w-56 bg-white dark:bg-[#121f35] rounded-2xl shadow-xl border border-slate-200 dark:border-white/10 p-1.5 z-50 text-xs font-semibold space-y-1"
              >
                <button
                  onClick={handleSkipItem}
                  className="w-full px-3 py-2 text-left rounded-xl hover:bg-slate-100 dark:hover:bg-white/10 flex items-center gap-2 text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-base">redo</span>
                  <span>Saltar este item</span>
                </button>
                <button
                  onClick={handleMarkForRecount}
                  className="w-full px-3 py-2 text-left rounded-xl hover:bg-slate-100 dark:hover:bg-white/10 flex items-center gap-2 text-amber-600 dark:text-amber-400 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-base">flag</span>
                  <span>Marcar para recontagem</span>
                </button>
                <button
                  onClick={() => {
                    setShowMenu(false);
                    setActiveNoteModalIndex(currentIndex);
                    setTempNoteText(currentItem?.note || '');
                  }}
                  className="w-full px-3 py-2 text-left rounded-xl hover:bg-slate-100 dark:hover:bg-white/10 flex items-center gap-2 text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-base">edit_note</span>
                  <span>Adicionar nota</span>
                </button>
                <div className="h-px bg-slate-100 dark:bg-white/10 my-1" />
                <button
                  onClick={handleFinishEarly}
                  className="w-full px-3 py-2 text-left rounded-xl hover:bg-blue-50 dark:hover:bg-blue-950/30 text-[#246bfd] flex items-center gap-2 cursor-pointer font-bold"
                >
                  <span className="material-symbols-outlined text-base">done_all</span>
                  <span>Terminar auditoria agora</span>
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </header>

      {/* Fine Horizontal Progress Bar */}
      <div className="w-full bg-slate-200 dark:bg-white/10 h-1">
        <motion.div
          className="bg-[#246bfd] h-full"
          animate={{ width: `${currentStep === 1 ? progressPercent : currentStep === 2 ? 80 : 100}%` }}
          transition={{ duration: 0.3 }}
        />
      </div>

      {/* Step Indicator Header Pills */}
      <div className="px-4 py-2 bg-slate-50 dark:bg-white/5 border-b border-slate-200/60 dark:border-white/5 flex items-center justify-center gap-2 select-none">
        <button
          onClick={() => setCurrentStep(1)}
          className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold transition-all ${
            currentStep === 1
              ? 'bg-[#246bfd] text-white shadow-xs'
              : 'text-[#4d5f7b] dark:text-[#8ea3bf] hover:bg-white/10'
          }`}
        >
          <span className="w-4 h-4 rounded-full bg-white/20 flex items-center justify-center text-[10px]">1</span>
          <span>Contar</span>
        </button>

        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />

        <button
          onClick={() => countedItemsCount > 0 && setCurrentStep(2)}
          className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold transition-all ${
            currentStep === 2
              ? 'bg-[#246bfd] text-white shadow-xs'
              : 'text-[#4d5f7b] dark:text-[#8ea3bf] hover:bg-white/10'
          }`}
        >
          <span className="w-4 h-4 rounded-full bg-white/20 flex items-center justify-center text-[10px]">2</span>
          <span>Rever ({discrepancyItems.length})</span>
        </button>

        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />

        <button
          onClick={() => countedItemsCount > 0 && setCurrentStep(3)}
          className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold transition-all ${
            currentStep === 3
              ? 'bg-[#246bfd] text-white shadow-xs'
              : 'text-[#4d5f7b] dark:text-[#8ea3bf] hover:bg-white/10'
          }`}
        >
          <span className="w-4 h-4 rounded-full bg-white/20 flex items-center justify-center text-[10px]">3</span>
          <span>Confirmar</span>
        </button>
      </div>

      {/* Main Container */}
      <main className="flex-1 max-w-md w-full mx-auto px-4 py-3 flex flex-col justify-between">
        {currentStep === 1 && currentItem && (
          <div className="space-y-3 flex-1 flex flex-col justify-between">
            {/* ITEM CARD */}
            <motion.div
              key={currentItem.product.id}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.25 }}
              className="bg-white dark:bg-[#121f35] rounded-2xl p-4 border border-[#E7ECF3] dark:border-white/10 shadow-sm"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-14 h-14 rounded-2xl overflow-hidden bg-slate-100 dark:bg-white/10 flex-shrink-0 border border-slate-200 dark:border-white/10 relative">
                    <img
                      src={currentItem.product.imageUrl}
                      alt={currentItem.product.name}
                      className="w-full h-full object-cover"
                      onError={(e: any) => {
                        e.target.src =
                          'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&auto=format&fit=crop';
                      }}
                    />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[10px] px-2 py-0.5 rounded-md bg-[#246bfd]/10 text-[#246bfd] dark:text-[#508aff] font-extrabold uppercase">
                      {currentItem.product.category}
                    </span>
                    <h3 className="text-base font-extrabold text-[#121b2e] dark:text-white truncate mt-1">
                      {currentItem.product.name}
                    </h3>
                    <p className="text-[11px] text-[#555e68] dark:text-[#8ea3bf] truncate">
                      Área: {currentItem.product.location}
                    </p>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <span className="text-[10px] text-[#555e68] dark:text-[#8ea3bf] font-bold block uppercase">
                    Esperado
                  </span>
                  <span className="text-sm font-black text-[#121b2e] dark:text-white">
                    {currentItem.product.currentStock.toLocaleString('pt-PT')} {currentItem.product.unit}
                  </span>
                </div>
              </div>
            </motion.div>

            {/* PHYSICAL QUANTITY CARD */}
            <motion.div
              animate={shakeCard ? { x: [-4, 4, -3, 3, 0] } : {}}
              className="bg-white dark:bg-[#121f35] rounded-2xl p-4 border border-[#E7ECF3] dark:border-white/10 shadow-sm space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-[#4d5f7b] dark:text-[#8ea3bf] flex items-center gap-1.5">
                  <Scale className="w-4 h-4 text-[#246bfd]" />
                  <span>Quantidade Física</span>
                </span>

                {/* Unit Segmented Selector */}
                <div className="flex p-0.5 bg-slate-100 dark:bg-white/10 rounded-xl text-xs font-bold">
                  {(['kg', 'un', 'g'] as const).map((u) => (
                    <button
                      key={u}
                      type="button"
                      onClick={() => handleUnitChange(u)}
                      className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                        currentItem.selectedUnit === u
                          ? 'bg-white dark:bg-[#246bfd] text-[#246bfd] dark:text-white shadow-xs font-black'
                          : 'text-[#555e68] dark:text-[#8ea3bf]'
                      }`}
                    >
                      {u}
                    </button>
                  ))}
                </div>
              </div>

              {/* Large Typed Display */}
              <div className="flex items-baseline justify-center gap-1.5 py-2">
                <span className="text-4xl sm:text-5xl font-black text-[#121b2e] dark:text-white tracking-tight">
                  {currentItem.rawInput || '0'}
                </span>
                <motion.span
                  animate={{ opacity: [0, 1, 0] }}
                  transition={{ repeat: Infinity, duration: 0.8 }}
                  className="w-1 h-9 bg-[#246bfd] rounded-full inline-block"
                />
                <span className="text-lg font-bold text-[#4d5f7b] dark:text-[#8ea3bf] ml-1">
                  {currentItem.selectedUnit}
                </span>
              </div>

              {/* Realtime Difference Badge */}
              <div className="pt-2 border-t border-slate-100 dark:border-white/5 flex items-center justify-between text-xs">
                <span className="text-[#555e68] dark:text-[#8ea3bf] font-medium">Diferença em stock:</span>
                {currentEffectiveStock === null ? (
                  <span className="text-slate-400 font-semibold italic">Aguardando valor...</span>
                ) : difference === 0 ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-black">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Sem diferença ✓</span>
                  </span>
                ) : (
                  <motion.span
                    initial={{ scale: 0.9 }}
                    animate={{ scale: 1 }}
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-black ${
                      Math.abs(differencePercent) <= 2
                        ? 'bg-blue-500/15 text-blue-600 dark:text-blue-400'
                        : Math.abs(differencePercent) <= 5
                        ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                        : 'bg-red-500/15 text-red-600 dark:text-red-400 animate-pulse'
                    }`}
                  >
                    {difference > 0 ? (
                      <TrendingUp className="w-3.5 h-3.5" />
                    ) : (
                      <TrendingDown className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {difference > 0 ? `+${difference.toFixed(2)}` : difference.toFixed(2)} {currentItem.product.unit} (
                      {differencePercent > 0 ? `+${differencePercent.toFixed(1)}%` : `${differencePercent.toFixed(1)}%`})
                    </span>
                  </motion.span>
                )}
              </div>
            </motion.div>

            {/* QUICK SHORTCUTS ROW */}
            <div className="grid grid-cols-4 gap-2">
              <button
                type="button"
                onClick={() => handleQuickAdd(currentItem.selectedUnit === 'g' ? 50 : 0.5)}
                className="py-2 rounded-xl bg-white dark:bg-[#121f35] border border-slate-200 dark:border-white/10 hover:border-[#246bfd] text-xs font-bold text-[#121b2e] dark:text-white active:scale-95 transition-all shadow-xs"
              >
                +{currentItem.selectedUnit === 'g' ? '50g' : '0.5'}
              </button>
              <button
                type="button"
                onClick={() => handleQuickAdd(currentItem.selectedUnit === 'g' ? 100 : 1.0)}
                className="py-2 rounded-xl bg-white dark:bg-[#121f35] border border-slate-200 dark:border-white/10 hover:border-[#246bfd] text-xs font-bold text-[#121b2e] dark:text-white active:scale-95 transition-all shadow-xs"
              >
                +{currentItem.selectedUnit === 'g' ? '100g' : '1.0'}
              </button>
              <button
                type="button"
                onClick={() => handleQuickAdd(currentItem.selectedUnit === 'g' ? 500 : 5.0)}
                className="py-2 rounded-xl bg-white dark:bg-[#121f35] border border-slate-200 dark:border-white/10 hover:border-[#246bfd] text-xs font-bold text-[#121b2e] dark:text-white active:scale-95 transition-all shadow-xs"
              >
                +{currentItem.selectedUnit === 'g' ? '500g' : '5.0'}
              </button>
              <button
                type="button"
                onClick={handleClear}
                className="py-2 rounded-xl bg-red-50 dark:bg-red-950/25 border border-red-200 dark:border-red-900/30 text-xs font-bold text-red-600 dark:text-red-400 active:scale-95 transition-all shadow-xs"
              >
                Limpar
              </button>
            </div>

            {/* ON-SCREEN NUMPAD (3x4 Grid) */}
            <div className="grid grid-cols-3 gap-2 select-none">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                <button
                  key={digit}
                  type="button"
                  onClick={() => handleDigit(digit)}
                  className="h-12 sm:h-13 rounded-2xl bg-white dark:bg-[#121f35] border border-slate-200/80 dark:border-white/10 text-xl font-black text-[#121b2e] dark:text-white hover:bg-slate-100 dark:hover:bg-white/10 active:scale-94 transition-all shadow-2xs flex items-center justify-center cursor-pointer"
                >
                  {digit}
                </button>
              ))}
              <button
                type="button"
                onClick={handleSeparator}
                className="h-12 sm:h-13 rounded-2xl bg-white dark:bg-[#121f35] border border-slate-200/80 dark:border-white/10 text-xl font-black text-[#121b2e] dark:text-white hover:bg-slate-100 dark:hover:bg-white/10 active:scale-94 transition-all shadow-2xs flex items-center justify-center cursor-pointer"
              >
                ,
              </button>
              <button
                type="button"
                onClick={() => handleDigit('0')}
                className="h-12 sm:h-13 rounded-2xl bg-white dark:bg-[#121f35] border border-slate-200/80 dark:border-white/10 text-xl font-black text-[#121b2e] dark:text-white hover:bg-slate-100 dark:hover:bg-white/10 active:scale-94 transition-all shadow-2xs flex items-center justify-center cursor-pointer"
              >
                0
              </button>
              <button
                type="button"
                onClick={handleDelete}
                aria-label="Apagar dígito"
                className="h-12 sm:h-13 rounded-2xl bg-slate-100 dark:bg-white/10 border border-slate-200/80 dark:border-white/10 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-white/20 active:scale-94 transition-all shadow-2xs flex items-center justify-center cursor-pointer"
              >
                <span className="material-symbols-outlined text-2xl">backspace</span>
              </button>
            </div>

            {/* ACTION & NAVIGATION ROW */}
            <div className="space-y-2 pt-1">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={currentIndex === 0}
                  onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
                  className="w-12 h-12 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#121f35] flex items-center justify-center text-slate-600 dark:text-slate-300 disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
                  title="Item Anterior"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>

                <button
                  type="button"
                  disabled={currentEffectiveStock === null}
                  onClick={handleNextItem}
                  className="flex-1 h-12 rounded-2xl bg-[#246bfd] hover:bg-[#1a5adb] disabled:bg-slate-300 dark:disabled:bg-white/20 text-white font-black text-sm shadow-md shadow-[#246bfd]/30 transition-all flex items-center justify-center gap-2 active:scale-98 cursor-pointer"
                >
                  <span>{currentIndex === items.length - 1 ? 'Rever Diferenças' : 'Próximo Item'}</span>
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>

              <div className="flex items-center justify-between text-[11px] text-[#555e68] dark:text-[#8ea3bf] px-1 font-semibold">
                <span>
                  Item {currentIndex + 1} de {items.length}
                </span>
                <span>{auditTitle}</span>
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: REVER DIFERENÇAS */}
        {currentStep === 2 && (
          <div className="space-y-4 flex-1 flex flex-col justify-between">
            <div className="space-y-4">
              {/* Summary Banner */}
              <div className="bg-white dark:bg-[#121f35] rounded-2xl p-4 border border-[#E7ECF3] dark:border-white/10 shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#4d5f7b] dark:text-[#8ea3bf] uppercase">
                    Resumo da Contagem
                  </span>
                  <span className="text-xs font-black px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                    {countAccuracy}% Precisão
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center pt-1">
                  <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-white/5">
                    <span className="text-[10px] text-slate-500 uppercase block font-bold">Contados</span>
                    <span className="text-sm font-black">{countedItemsCount} / {items.length}</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-white/5">
                    <span className="text-[10px] text-slate-500 uppercase block font-bold">Com Diferença</span>
                    <span className="text-sm font-black text-amber-600 dark:text-amber-400">{discrepancyItems.length}</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-white/5">
                    <span className="text-[10px] text-slate-500 uppercase block font-bold">Impacto MT</span>
                    <span className={`text-sm font-black ${totalValueDiff >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                      {totalValueDiff > 0 ? `+${totalValueDiff}` : totalValueDiff} MT
                    </span>
                  </div>
                </div>
              </div>

              {/* Filter Tabs */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex bg-slate-100 dark:bg-white/10 p-1 rounded-xl text-xs font-bold select-none">
                  <button
                    onClick={() => setReviewFilter('all')}
                    className={`px-3 py-1 rounded-lg transition-all ${
                      reviewFilter === 'all'
                        ? 'bg-white dark:bg-[#246bfd] text-[#246bfd] dark:text-white shadow-xs font-black'
                        : 'text-[#555e68] dark:text-[#8ea3bf]'
                    }`}
                  >
                    Todos ({items.length})
                  </button>
                  <button
                    onClick={() => setReviewFilter('diff_only')}
                    className={`px-3 py-1 rounded-lg transition-all ${
                      reviewFilter === 'diff_only'
                        ? 'bg-white dark:bg-[#246bfd] text-[#246bfd] dark:text-white shadow-xs font-black'
                        : 'text-[#555e68] dark:text-[#8ea3bf]'
                    }`}
                  >
                    Só com Diferença ({discrepancyItems.length})
                  </button>
                </div>

                <span className="text-[11px] text-slate-400">Toque para recontar</span>
              </div>

              {/* Items List */}
              <div className="space-y-2.5 max-h-[50vh] overflow-y-auto pr-1">
                {(reviewFilter === 'diff_only' ? discrepancyItems : items).map((it, idx) => {
                  const physical = it.physicalStock;
                  const diff = physical !== null ? physical - it.product.currentStock : 0;
                  const diffPerc =
                    it.product.currentStock > 0 && physical !== null
                      ? (diff / it.product.currentStock) * 100
                      : 0;
                  const isHighDiff = Math.abs(diffPerc) > 5;

                  return (
                    <motion.div
                      key={it.product.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.03 }}
                      onClick={() => {
                        const targetIdx = items.findIndex((x) => x.product.id === it.product.id);
                        if (targetIdx !== -1) {
                          setCurrentIndex(targetIdx);
                          setCurrentStep(1);
                        }
                      }}
                      className={`p-3.5 rounded-2xl border transition-all cursor-pointer group ${
                        physical === null
                          ? 'bg-slate-50 dark:bg-white/5 border-slate-200 dark:border-white/10'
                          : diff === 0
                          ? 'bg-emerald-50/40 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/30'
                          : isHighDiff
                          ? 'bg-red-50/40 dark:bg-red-950/20 border-red-200 dark:border-red-900/30'
                          : 'bg-amber-50/40 dark:bg-amber-950/20 border-amber-200 dark:border-amber-900/30'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="min-w-0">
                          <h4 className="text-xs font-bold text-[#121b2e] dark:text-white truncate">
                            {it.product.name}
                          </h4>
                          <p className="text-[11px] text-[#555e68] dark:text-[#8ea3bf]">
                            Sistema: {it.product.currentStock} {it.product.unit} • Contado:{' '}
                            <span className="font-bold">
                              {physical !== null ? `${physical} ${it.product.unit}` : 'Saltado'}
                            </span>
                          </p>
                        </div>

                        <div className="text-right shrink-0">
                          {physical === null ? (
                            <span className="px-2 py-0.5 rounded-full text-[10px] bg-slate-200 dark:bg-white/10 text-slate-500 font-bold">
                              Não contado
                            </span>
                          ) : diff === 0 ? (
                            <span className="px-2 py-0.5 rounded-full text-[10px] bg-emerald-100 text-emerald-700 font-bold">
                              Conforme
                            </span>
                          ) : (
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                                isHighDiff
                                  ? 'bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300'
                                  : 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                              }`}
                            >
                              {diff > 0 ? `+${diff.toFixed(2)}` : diff.toFixed(2)} {it.product.unit} (
                              {diffPerc > 0 ? `+${diffPerc.toFixed(1)}%` : `${diffPerc.toFixed(1)}%`})
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Mandatory reason for differences > 5% */}
                      {isHighDiff && (
                        <div
                          className="mt-2.5 pt-2 border-t border-red-200/60 dark:border-red-900/30"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <label className="block text-[10px] font-bold text-red-600 dark:text-red-400 uppercase mb-1">
                            Motivo da Discrepância (&gt; 5%)
                          </label>
                          <select
                            value={it.reason || 'Quebra'}
                            onChange={(e) => {
                              const reason = e.target.value;
                              setItems((prev) =>
                                prev.map((item) =>
                                  item.product.id === it.product.id ? { ...item, reason } : item
                                )
                              );
                            }}
                            className="w-full px-2.5 py-1.5 rounded-xl border border-red-300 dark:border-red-800 bg-white dark:bg-[#121f35] text-xs font-semibold text-[#121b2e] dark:text-white"
                          >
                            <option value="Quebra">Quebra / Danificado</option>
                            <option value="Validade">Fora da Validade</option>
                            <option value="Erro de registo">Erro de Registo de Entrada</option>
                            <option value="Roubo/Perda">Perda Não Identificada</option>
                            <option value="Outro">Outro Motivo</option>
                          </select>
                        </div>
                      )}
                    </motion.div>
                  );
                })}
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCurrentStep(1)}
                className="flex-1 py-3 rounded-2xl border border-slate-200 dark:border-white/10 font-bold text-xs text-[#555e68] dark:text-[#8ea3bf]"
              >
                ← Voltar à Contagem
              </button>
              <button
                type="button"
                onClick={() => setCurrentStep(3)}
                className="flex-1 py-3 rounded-2xl bg-[#246bfd] hover:bg-[#1a5adb] text-white font-bold text-xs shadow-md shadow-[#246bfd]/30"
              >
                Avançar para Confirmar →
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: CONFIRMAR & GRAVAR */}
        {currentStep === 3 && (
          <div className="space-y-4 flex-1 flex flex-col justify-between">
            <div className="bg-white dark:bg-[#121f35] rounded-3xl p-5 border border-[#E7ECF3] dark:border-white/10 shadow-sm space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-[#246bfd] text-white flex items-center justify-center shadow-md">
                  <CheckCircle2 className="w-6 h-6 stroke-[2.4]" />
                </div>
                <div>
                  <h3 className="text-base font-black text-[#121b2e] dark:text-white">Confirmação Final da Auditoria</h3>
                  <p className="text-xs text-[#555e68] dark:text-[#8ea3bf]">{auditTitle}</p>
                </div>
              </div>

              <div className="space-y-2 text-xs divide-y divide-slate-100 dark:divide-white/5">
                <div className="flex justify-between py-2">
                  <span className="text-[#555e68] dark:text-[#8ea3bf]">Responsável</span>
                  <span className="font-bold text-[#121b2e] dark:text-white">Chef Rafael</span>
                </div>
                <div className="flex justify-between py-2">
                  <span className="text-[#555e68] dark:text-[#8ea3bf]">Local Auditado</span>
                  <span className="font-bold text-[#121b2e] dark:text-white">{auditArea}</span>
                </div>
                <div className="flex justify-between py-2">
                  <span className="text-[#555e68] dark:text-[#8ea3bf]">Total de Itens</span>
                  <span className="font-bold text-[#121b2e] dark:text-white">{items.length} itens</span>
                </div>
                <div className="flex justify-between py-2">
                  <span className="text-[#555e68] dark:text-[#8ea3bf]">Itens com Ajuste</span>
                  <span className="font-bold text-amber-600 dark:text-amber-400">{discrepancyItems.length} itens</span>
                </div>
                <div className="flex justify-between py-2">
                  <span className="text-[#555e68] dark:text-[#8ea3bf]">Precisão Calculada</span>
                  <span className="font-black text-emerald-600 dark:text-emerald-400">{countAccuracy}%</span>
                </div>
                <div className="flex justify-between py-2">
                  <span className="text-[#555e68] dark:text-[#8ea3bf]">Impacto Financeiro Estimado</span>
                  <span className={`font-black ${totalValueDiff >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                    {totalValueDiff > 0 ? `+${totalValueDiff}` : totalValueDiff} MT
                  </span>
                </div>
              </div>

              {uncountedCount > 0 && (
                <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-900/30 text-xs text-amber-800 dark:text-amber-300">
                  <span className="font-bold">Aviso: </span>
                  {uncountedCount} item(ns) não foram contados e gerarão automaticamente uma tarefa de recontagem.
                </div>
              )}
            </div>

            <div className="space-y-2 pt-2">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleConfirmAndApply}
                className="w-full py-3.5 rounded-2xl bg-[#246bfd] hover:bg-[#1a5adb] text-white font-black text-sm shadow-lg shadow-[#246bfd]/30 transition-all flex items-center justify-center gap-2 active:scale-98 cursor-pointer disabled:opacity-60"
              >
                {isSubmitting ? (
                  <>
                    <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>A aplicar ajustes no Firestore...</span>
                  </>
                ) : (
                  <>
                    <Check className="w-5 h-5 stroke-[2.8]" />
                    <span>Confirmar e Ajustar Stock</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setCurrentStep(2)}
                className="w-full py-2.5 text-xs text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 font-bold"
              >
                ← Rever itens novamente
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Confirmation Exit Modal */}
      {showExitConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-sm bg-white dark:bg-[#121f35] rounded-3xl p-5 border border-slate-200 dark:border-white/10 shadow-2xl space-y-4"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#246bfd] flex items-center justify-center">
                <HelpCircle className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-[#121b2e] dark:text-white">Guardar e sair?</h4>
                <p className="text-xs text-slate-500">O progresso atual fica guardado no telemóvel.</p>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setShowExitConfirm(false)}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-bold"
              >
                Continuar a Contar
              </button>
              <button
                onClick={() => {
                  setShowExitConfirm(false);
                  setMobileScreen('stock');
                }}
                className="flex-1 py-2.5 rounded-xl bg-[#246bfd] text-white text-xs font-bold"
              >
                Guardar e Sair
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Large Difference Warning Modal (>50%) */}
      {showLargeDiffWarning && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-sm bg-white dark:bg-[#121f35] rounded-3xl p-5 border border-red-200 dark:border-red-900/40 shadow-2xl space-y-4"
          >
            <div className="flex items-center gap-3 text-red-600">
              <div className="w-10 h-10 rounded-xl bg-red-100 dark:bg-red-950/40 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-[#121b2e] dark:text-white">Diferença Elevada (&gt; 50%)</h4>
                <p className="text-xs text-red-600 font-semibold">
                  Esperado: {expectedStock} {currentItem?.product.unit} • Digitado: {currentEffectiveStock} {currentItem?.product.unit}
                </p>
              </div>
            </div>
            <p className="text-xs text-[#555e68] dark:text-[#8ea3bf]">
              A quantidade física difere muito da quantidade esperada pelo sistema. Confirma que este valor está correto?
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setShowLargeDiffWarning(false)}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-bold"
              >
                Recontar
              </button>
              <button
                onClick={() => {
                  if (pendingNextAction) pendingNextAction();
                  setShowLargeDiffWarning(false);
                }}
                className="flex-1 py-2.5 rounded-xl bg-red-600 text-white text-xs font-bold shadow-md"
              >
                Confirmar Valor
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Note Modal */}
      {activeNoteModalIndex !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-sm bg-white dark:bg-[#121f35] rounded-3xl p-5 border border-slate-200 dark:border-white/10 shadow-2xl space-y-3"
          >
            <h4 className="text-sm font-bold text-[#121b2e] dark:text-white">Adicionar Nota ao Item</h4>
            <textarea
              value={tempNoteText}
              onChange={(e) => setTempNoteText(e.target.value)}
              className="w-full h-24 p-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-xs focus:outline-none focus:border-[#246bfd]"
              placeholder="Ex.: Embalagem danificada, lote conferido manualmente..."
            />
            <div className="flex gap-2">
              <button
                onClick={() => setActiveNoteModalIndex(null)}
                className="flex-1 py-2 rounded-xl border text-xs font-bold"
              >
                Cancelar
              </button>
              <button
                onClick={() => {
                  setItems((prev) => {
                    const copy = [...prev];
                    copy[activeNoteModalIndex] = { ...copy[activeNoteModalIndex], note: tempNoteText };
                    return copy;
                  });
                  setActiveNoteModalIndex(null);
                  showToast('Nota adicionada ao item.', 'info');
                }}
                className="flex-1 py-2 rounded-xl bg-[#246bfd] text-white text-xs font-bold"
              >
                Guardar Nota
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
};
