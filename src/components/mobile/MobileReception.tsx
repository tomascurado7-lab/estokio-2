import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import confetti from 'canvas-confetti';
import {
  ArrowLeft,
  MoreVertical,
  Check,
  AlertTriangle,
  Truck,
  Calendar,
  FileText,
  Camera,
  Share2,
  CheckCircle2,
  ChevronDown,
  X,
  Plus,
  Thermometer,
  Clock,
  ExternalLink,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  Package
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Delivery, DeliveryItem, Product } from '../../types';

export const MobileReception: React.FC = () => {
  const {
    deliveries,
    confirmDelivery,
    setMobileScreen,
    setMobileTab,
    products,
    updateProductStock,
    tasks,
    toggleTaskStatus,
    createTask,
    showToast
  } = useApp();

  // Selected delivery
  const pendingList = useMemo(() => deliveries.filter(d => d.status !== 'concluida'), [deliveries]);
  const [selectedDeliveryId, setSelectedDeliveryId] = useState<string>(
    pendingList[0]?.id || deliveries[0]?.id || 'del-1'
  );

  const activeDelivery = useMemo(() => {
    return deliveries.find(d => d.id === selectedDeliveryId) || deliveries[0];
  }, [deliveries, selectedDeliveryId]);

  // Delivery form state
  const [guideNumber, setGuideNumber] = useState(activeDelivery.guideNumber || 'FT-2025/89');
  const [deliveryDate, setDeliveryDate] = useState(
    new Date().toLocaleDateString('pt-PT', { day: '2-digit', month: '2-digit', year: 'numeric' })
  );
  const [deliveryTime, setDeliveryTime] = useState(activeDelivery.time || '10:45 MAP');
  const [vehicle, setVehicle] = useState(activeDelivery.vehicle || 'Veículo refrigerado nº 04');

  // Working items list
  const [items, setItems] = useState<DeliveryItem[]>(() => {
    // Check saved draft
    try {
      const draft = localStorage.getItem(`estokio_reception_draft_${selectedDeliveryId}`);
      if (draft) {
        const parsed = JSON.parse(draft);
        if (Array.isArray(parsed.items) && parsed.items.length > 0) return parsed.items;
      }
    } catch (e) {}

    return (activeDelivery.items || []).map((it, idx) => ({
      ...it,
      unitPrice: it.unitPrice || (idx === 0 ? 120 : idx === 1 ? 350 : 280),
      temperature: it.temperature || (it.category.includes('congeladas') ? '-18°C' : it.category.includes('frescos') ? '4.2°C' : undefined)
    }));
  });

  // When selectedDeliveryId changes, refresh items from draft or delivery
  useEffect(() => {
    setGuideNumber(activeDelivery.guideNumber || 'FT-2025/89');
    setDeliveryTime(activeDelivery.time || '10:45 MAP');
    setVehicle(activeDelivery.vehicle || 'Veículo refrigerado nº 04');

    try {
      const draft = localStorage.getItem(`estokio_reception_draft_${selectedDeliveryId}`);
      if (draft) {
        const parsed = JSON.parse(draft);
        if (Array.isArray(parsed.items) && parsed.items.length > 0) {
          setItems(parsed.items);
          if (parsed.guideNumber) setGuideNumber(parsed.guideNumber);
          return;
        }
      }
    } catch (e) {}

    setItems(
      (activeDelivery.items || []).map((it, idx) => ({
        ...it,
        unitPrice: it.unitPrice || (idx === 0 ? 120 : idx === 1 ? 350 : 280),
        temperature: it.temperature || (it.category.includes('congeladas') ? '-18°C' : it.category.includes('frescos') ? '4.2°C' : undefined)
      }))
    );
  }, [selectedDeliveryId, activeDelivery]);

  // Save draft automatically on any item change
  useEffect(() => {
    try {
      localStorage.setItem(
        `estokio_reception_draft_${selectedDeliveryId}`,
        JSON.stringify({
          deliveryId: selectedDeliveryId,
          guideNumber,
          deliveryDate,
          items,
          updatedAt: new Date().toISOString()
        })
      );
    } catch (e) {}
  }, [items, guideNumber, deliveryDate, selectedDeliveryId]);

  // UI sheets & modals state
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [showDeliverySelector, setShowDeliverySelector] = useState(false);
  const [showDiscrepancyModal, setShowDiscrepancyModal] = useState(false);
  const [showAddItemModal, setShowAddItemModal] = useState(false);
  const [showInvoicePhotoModal, setShowInvoicePhotoModal] = useState(false);
  const [invoicePhoto, setInvoicePhoto] = useState<string | null>(null);
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  // Bottom Sheet Numpad state for adjusting quantity
  const [editingItemIndex, setEditingItemIndex] = useState<number | null>(null);
  const [tempQtyInput, setTempQtyInput] = useState<string>('');

  // Discrepancy Form state
  const [discrepancyTargetItemId, setDiscrepancyTargetItemId] = useState<string>('');
  const [discrepancyType, setDiscrepancyType] = useState<'Falta' | 'Excesso' | 'Produto danificado' | 'Fora da validade' | 'Temperatura incorreta' | 'Produto errado'>('Falta');
  const [discrepancyQty, setDiscrepancyQty] = useState<string>('1');
  const [discrepancyNote, setDiscrepancyNote] = useState<string>('');

  // Add unexpected item form state
  const [unplannedName, setUnplannedName] = useState('');
  const [unplannedCategory, setUnplannedCategory] = useState('Mercearia fina');
  const [unplannedQty, setUnplannedQty] = useState('5');
  const [unplannedUnit, setUnplannedUnit] = useState('kg');
  const [unplannedPrice, setUnplannedPrice] = useState('150');

  // File upload refs
  const invoicePhotoInputRef = useRef<HTMLInputElement>(null);
  const itemPhotoInputRef = useRef<HTMLInputElement>(null);

  // Counters & Calculations
  const checkedCount = items.filter(it => it.checked).length;
  const totalCount = items.length;
  const allChecked = totalCount > 0 && checkedCount === totalCount;

  // Discrepancies list
  const discrepancies = useMemo(() => {
    return items.filter(
      it => it.received !== it.expected || Boolean(it.discrepancyType)
    );
  }, [items]);

  // Invoiced Total MT
  const totalInvoiced = useMemo(() => {
    return items.reduce((acc, it) => {
      const price = it.unitPrice || 150;
      return acc + (it.received * price);
    }, 0);
  }, [items]);

  // Toggle item check
  const handleToggleCheck = (itemId: string) => {
    setItems(prev =>
      prev.map(it => {
        if (it.id === itemId) {
          const nextChecked = !it.checked;
          // If checking for the first time and received is 0, set to expected
          const nextReceived = nextChecked && it.received === 0 ? it.expected : it.received;
          return { ...it, checked: nextChecked, received: nextReceived };
        }
        return it;
      })
    );
  };

  // Open quantity editor
  const handleOpenQtyEditor = (index: number) => {
    setEditingItemIndex(index);
    setTempQtyInput(items[index].received.toString().replace('.', ','));
  };

  // Numpad key handlers
  const handleNumpadDigit = (digit: string) => {
    setTempQtyInput(prev => {
      if (prev === '0') return digit;
      if (prev.includes(',') && prev.split(',')[1]?.length >= 2) return prev;
      if (prev.length >= 6) return prev;
      return prev + digit;
    });
  };

  const handleNumpadSeparator = () => {
    setTempQtyInput(prev => {
      if (!prev) return '0,';
      if (!prev.includes(',')) return prev + ',';
      return prev;
    });
  };

  const handleNumpadDelete = () => {
    setTempQtyInput(prev => {
      if (prev.length > 1) return prev.slice(0, -1);
      return '';
    });
  };

  const handleSaveQty = () => {
    if (editingItemIndex === null) return;
    const num = parseFloat(tempQtyInput.replace(',', '.')) || 0;
    setItems(prev => {
      const copy = [...prev];
      copy[editingItemIndex] = {
        ...copy[editingItemIndex],
        received: Math.max(0, num),
        checked: true // Automatically marks checked when quantity is entered
      };
      return copy;
    });
    setEditingItemIndex(null);
  };

  // Save Discrepancy Record
  const handleSaveDiscrepancy = () => {
    const targetItem = items.find(it => it.id === discrepancyTargetItemId) || items[0];
    if (!targetItem) return;

    const qty = parseFloat(discrepancyQty) || 1;
    setItems(prev =>
      prev.map(it => {
        if (it.id === targetItem.id) {
          return {
            ...it,
            discrepancyType,
            discrepancyQty: qty,
            discrepancyNote,
            checked: true
          };
        }
        return it;
      })
    );

    setShowDiscrepancyModal(false);
    showToast(`Discrepância registada para ${targetItem.name}.`, 'warning');
  };

  // Send WhatsApp Report to Supplier
  const handleSendWhatsAppDiscrepancy = () => {
    const text = `*ESTOKIO - Registo de Discrepância na Entrega*\n` +
      `Fornecedor: ${activeDelivery.supplier}\n` +
      `Guia/Fatura: ${guideNumber}\n` +
      `Data: ${deliveryDate}\n\n` +
      `*Itens com Divergência:*\n` +
      discrepancies.map(d => `• ${d.name}: Recebido ${d.received} ${d.unit} (Esperado: ${d.expected} ${d.unit}) - Motivo: ${d.discrepancyType || 'Diferença de quantidade'}`).join('\n') +
      `\n\nPor favor confirme a regularização com o Restaurante Central.`;

    const encoded = encodeURIComponent(text);
    window.open(`https://wa.me/258840000000?text=${encoded}`, '_blank');
  };

  // Add Unexpected Item
  const handleAddUnplannedItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!unplannedName.trim()) return;

    const newItem: DeliveryItem = {
      id: `unplanned-${Date.now()}`,
      name: unplannedName.trim(),
      category: unplannedCategory,
      expected: 0,
      received: parseFloat(unplannedQty) || 1,
      unit: unplannedUnit,
      checked: true,
      unitPrice: parseFloat(unplannedPrice) || 150
    };

    setItems(prev => [...prev, newItem]);
    setShowAddItemModal(false);
    setUnplannedName('');
    showToast(`Item "${newItem.name}" adicionado à guia!`, 'info');
  };

  // Confirm Reception
  const handleConfirmReceptionClick = () => {
    if (!guideNumber.trim()) {
      showToast('Por favor introduza o Nº da Fatura / Guia.', 'warning');
      return;
    }

    if (!allChecked) {
      showToast('Por favor confira todos os itens antes de confirmar.', 'warning');
      return;
    }

    if (discrepancies.length > 0) {
      setConfirmDialogOpen(true);
      return;
    }

    executeConfirmation();
  };

  const executeConfirmation = async () => {
    setConfirmDialogOpen(false);
    setIsSubmitting(true);

    try {
      // 1. Update product stocks in inventory
      for (const item of items) {
        const prod = products.find(p => p.name.toLowerCase() === item.name.toLowerCase());
        if (prod) {
          const newTotal = prod.currentStock + item.received;
          await updateProductStock(prod.id, newTotal);
        }
      }

      // 2. Mark delivery as confirmed in AppContext
      await confirmDelivery(selectedDeliveryId);

      // 3. Complete task "Receber mercadoria" if exists
      const receptionTask = tasks.find(
        t => t.title.toLowerCase().includes('receber') || t.title.toLowerCase().includes('encomenda')
      );
      if (receptionTask && receptionTask.status !== 'concluida') {
        await toggleTaskStatus(receptionTask.id);
      }

      // 4. If discrepancies exist, create follow-up task
      if (discrepancies.length > 0) {
        await createTask({
          title: `Reclamar Discrepância (${activeDelivery.supplier} - ${guideNumber})`,
          timeSlot: 'Hoje às 15:00',
          urgency: 'Alta',
          assignee: 'Chef Rafael',
          category: 'prioridade_alta'
        });
      }

      // 5. Clear draft
      localStorage.removeItem(`estokio_reception_draft_${selectedDeliveryId}`);

      // 6. Confetti
      try {
        confetti({
          particleCount: discrepancies.length === 0 ? 80 : 40,
          spread: 70,
          origin: { y: 0.65 }
        });
      } catch (e) {}

      setIsSubmitting(false);
      setIsSuccess(true);
      showToast(`Receção da ${activeDelivery.supplier} concluída!`, 'success');
    } catch (e) {
      console.error('Erro na confirmação da receção:', e);
      setIsSubmitting(false);
      showToast('Erro ao confirmar a receção.', 'error');
    }
  };

  // Success view
  if (isSuccess) {
    return (
      <div className="min-h-screen bg-[#F4F6FB] dark:bg-[#09111e] flex flex-col items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-md bg-white dark:bg-[#121f35] rounded-3xl p-6 border border-[#E7ECF3] dark:border-white/10 shadow-2xl text-center space-y-5"
        >
          <div className="w-16 h-16 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 mx-auto flex items-center justify-center shadow-inner">
            <Check className="w-8 h-8 stroke-[3]" />
          </div>

          <div>
            <h2 className="text-xl font-black text-[#121b2e] dark:text-white">Receção Confirmada!</h2>
            <p className="text-xs text-[#555e68] dark:text-[#8ea3bf] mt-1">
              Guia <span className="font-bold">{guideNumber}</span> de {activeDelivery.supplier}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2.5 p-3.5 bg-slate-50 dark:bg-white/5 rounded-2xl border border-slate-100 dark:border-white/5 text-center">
            <div>
              <span className="text-[10px] text-slate-500 font-bold block uppercase">Conferidos</span>
              <span className="text-base font-black text-emerald-600 dark:text-emerald-400">
                {items.length} itens
              </span>
            </div>
            <div>
              <span className="text-[10px] text-slate-500 font-bold block uppercase">Total Faturado</span>
              <span className="text-base font-black text-[#246bfd]">
                {totalInvoiced.toLocaleString('pt-PT')} MT
              </span>
            </div>
            <div>
              <span className="text-[10px] text-slate-500 font-bold block uppercase">Discrepâncias</span>
              <span className={`text-base font-black ${discrepancies.length > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>
                {discrepancies.length}
              </span>
            </div>
          </div>

          {discrepancies.length > 0 && (
            <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-900/30 text-xs text-amber-800 dark:text-amber-300 text-left space-y-1">
              <span className="font-bold flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5" />
                Seguimento criado na aba Tarefas
              </span>
              <p className="text-[11px] text-amber-700 dark:text-amber-400">
                Uma tarefa foi atribuída ao Chef para reconciliar as {discrepancies.length} divergências com a {activeDelivery.supplier}.
              </p>
            </div>
          )}

          <div className="space-y-2.5 pt-2">
            <button
              onClick={() => {
                setMobileScreen('stock');
                setMobileTab('stock');
              }}
              className="w-full py-3 rounded-xl bg-[#246bfd] hover:bg-[#1a5adb] text-white text-xs font-bold shadow-md shadow-[#246bfd]/30 transition-all cursor-pointer"
            >
              Ver Stock Atualizado no Inventário
            </button>

            <button
              onClick={() => {
                setMobileScreen('home');
                setMobileTab('inicio');
              }}
              className="w-full py-2.5 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5 transition-all cursor-pointer"
            >
              Voltar ao Início
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="w-full min-h-screen bg-[#F4F6FB] dark:bg-[#09111e] text-[#121b2e] dark:text-white flex flex-col justify-between selection:bg-[#246bfd] selection:text-white transition-colors duration-200 pb-24">
      {/* 1. Top Header */}
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-[#101b2f]/95 backdrop-blur-md border-b border-[#E7ECF3] dark:border-white/10 px-4 py-3 h-14 flex items-center justify-between shadow-2xs">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowExitConfirm(true)}
            aria-label="Voltar"
            className="w-9 h-9 flex items-center justify-center rounded-xl text-[#121b2e] dark:text-white hover:bg-slate-100 dark:hover:bg-white/10 active:scale-95 transition-transform cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-[17px] font-black tracking-tight leading-tight">Receção de mercadoria</h1>
            <button
              onClick={() => setShowDeliverySelector(true)}
              className="text-[11px] text-[#246bfd] dark:text-[#508aff] font-bold flex items-center gap-1 hover:underline"
            >
              <span>{activeDelivery.supplier}</span>
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* 3-dots Menu */}
        <div className="relative">
          <button
            onClick={() => setShowMenu(!showMenu)}
            aria-label="Opções da receção"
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
                className="absolute right-0 mt-1 w-60 bg-white dark:bg-[#121f35] rounded-2xl shadow-xl border border-slate-200 dark:border-white/10 p-1.5 z-50 text-xs font-semibold space-y-1"
              >
                <button
                  onClick={() => {
                    setShowMenu(false);
                    setShowAddItemModal(true);
                  }}
                  className="w-full px-3 py-2 text-left rounded-xl hover:bg-slate-100 dark:hover:bg-white/10 flex items-center gap-2 text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  <Plus className="w-4 h-4 text-[#246bfd]" />
                  <span>Adicionar item não previsto</span>
                </button>
                <button
                  onClick={() => {
                    setShowMenu(false);
                    invoicePhotoInputRef.current?.click();
                  }}
                  className="w-full px-3 py-2 text-left rounded-xl hover:bg-slate-100 dark:hover:bg-white/10 flex items-center gap-2 text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  <Camera className="w-4 h-4 text-[#246bfd]" />
                  <span>Anexar foto da guia</span>
                </button>
                <button
                  onClick={() => {
                    setShowMenu(false);
                    setShowDiscrepancyModal(true);
                  }}
                  className="w-full px-3 py-2 text-left rounded-xl hover:bg-slate-100 dark:hover:bg-white/10 flex items-center gap-2 text-amber-600 dark:text-amber-400 cursor-pointer"
                >
                  <AlertTriangle className="w-4 h-4" />
                  <span>Registar discrepância</span>
                </button>
                <div className="h-px bg-slate-100 dark:bg-white/10 my-1" />
                <button
                  onClick={() => {
                    setShowMenu(false);
                    if (confirm('Deseja cancelar esta receção de carga?')) {
                      localStorage.removeItem(`estokio_reception_draft_${selectedDeliveryId}`);
                      setMobileScreen('home');
                    }
                  }}
                  className="w-full px-3 py-2 text-left rounded-xl hover:bg-red-50 dark:hover:bg-red-950/30 text-red-600 dark:text-red-400 flex items-center gap-2 cursor-pointer font-bold"
                >
                  <X className="w-4 h-4" />
                  <span>Cancelar receção</span>
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </header>

      {/* Hidden File Input for Invoice Photo */}
      <input
        type="file"
        ref={invoicePhotoInputRef}
        accept="image/*"
        capture="environment"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) {
            const reader = new FileReader();
            reader.onload = (ev) => {
              if (typeof ev.target?.result === 'string') {
                setInvoicePhoto(ev.target.result);
                setShowInvoicePhotoModal(true);
                showToast('Foto da guia anexada!', 'success');
              }
            };
            reader.readAsDataURL(file);
          }
        }}
        className="hidden"
      />

      {/* Top Fine Progress Bar */}
      <div className="w-full bg-slate-200 dark:bg-white/10 h-1">
        <motion.div
          className="bg-[#246bfd] h-full"
          animate={{ width: `${totalCount > 0 ? (checkedCount / totalCount) * 100 : 0}%` }}
          transition={{ duration: 0.3 }}
        />
      </div>

      <main className="max-w-md w-full mx-auto px-4 pt-3 space-y-4">
        {/* 2. Cartão do Fornecedor */}
        <section className="bg-white dark:bg-[#121f35] rounded-3xl p-4 sm:p-5 border border-[#E7ECF3] dark:border-white/10 shadow-sm space-y-3 relative overflow-hidden">
          <div className="flex items-start justify-between">
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider text-[#4d5f7b] dark:text-[#8ea3bf] block">
                FORNECEDOR
              </span>
              <div className="flex items-center gap-2 mt-0.5">
                <h2 className="text-lg font-black text-[#121b2e] dark:text-white">
                  {activeDelivery.supplier}
                </h2>
                {/* Verified Blue Badge with shimmer */}
                <motion.span
                  animate={{ scale: [1, 1.15, 1] }}
                  transition={{ repeat: 1, duration: 0.6, delay: 0.2 }}
                  className="material-symbols-outlined text-base text-[#246bfd] fill-icon"
                  title="Fornecedor Homologado"
                >
                  verified
                </motion.span>
              </div>
            </div>

            <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-black capitalize ${
              activeDelivery.status === 'concluida'
                ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                : discrepancies.length > 0
                ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                : 'bg-[#246bfd]/15 text-[#246bfd] dark:text-[#508aff]'
            }`}>
              {activeDelivery.status === 'concluida'
                ? 'Concluída'
                : discrepancies.length > 0
                ? 'Com discrepâncias'
                : 'Em conferência'}
            </span>
          </div>

          {/* Delivery Metadata Grid */}
          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100 dark:border-white/5 text-xs">
            <div>
              <span className="text-[10px] text-[#555e68] dark:text-[#8ea3bf] uppercase font-bold block mb-1">
                Data de Entrega
              </span>
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#121b2e] dark:text-white">
                <Calendar className="w-3.5 h-3.5 text-[#246bfd]" />
                <input
                  type="text"
                  value={deliveryDate}
                  onChange={(e) => setDeliveryDate(e.target.value)}
                  className="bg-transparent border-b border-transparent hover:border-slate-300 dark:hover:border-white/20 focus:outline-none focus:border-[#246bfd] w-24 text-xs font-bold"
                />
              </div>
            </div>

            <div>
              <span className="text-[10px] text-[#555e68] dark:text-[#8ea3bf] uppercase font-bold block mb-1">
                Nº Fatura / Guia *
              </span>
              <div className="flex items-center gap-1.5 text-xs font-bold">
                <FileText className="w-3.5 h-3.5 text-[#246bfd]" />
                <input
                  type="text"
                  required
                  value={guideNumber}
                  onChange={(e) => setGuideNumber(e.target.value)}
                  placeholder="Ex: FT-2025/89"
                  className={`bg-slate-50 dark:bg-white/5 px-2 py-0.5 rounded-lg border text-xs font-bold focus:outline-none focus:border-[#246bfd] w-full ${
                    !guideNumber.trim() ? 'border-red-400' : 'border-slate-200 dark:border-white/10'
                  }`}
                />
              </div>
            </div>
          </div>

          {/* Truck Arrival Banner with Gentle Rocking Motion */}
          <div className="p-3 bg-blue-50/70 dark:bg-[#246bfd]/10 rounded-2xl border border-[#246bfd]/20 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2 text-[#121b2e] dark:text-white">
              <motion.div
                animate={{ rotate: [-2, 2, -2] }}
                transition={{ repeat: Infinity, duration: 2.2, ease: 'easeInOut' }}
              >
                <Truck className="w-4.5 h-4.5 text-[#246bfd]" />
              </motion.div>
              <span className="font-bold text-[12px] truncate max-w-[190px]">{vehicle}</span>
            </div>
            <span className="text-[11px] font-black text-[#246bfd] dark:text-[#508aff] bg-white dark:bg-white/10 px-2 py-0.5 rounded-lg shadow-2xs">
              {deliveryTime}
            </span>
          </div>
        </section>

        {/* 3. Section Header: Itens para conferência */}
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2">
            <span className="text-xs font-black uppercase tracking-wider text-[#4d5f7b] dark:text-[#8ea3bf]">
              Itens para Conferência
            </span>
            <span className="px-2 py-0.5 rounded-full bg-[#246bfd] text-white text-[11px] font-black">
              {totalCount}
            </span>
          </div>

          <div className="text-xs font-bold text-[#246bfd] dark:text-[#508aff]">
            {checkedCount} de {totalCount} conferidos
          </div>
        </div>

        {/* 4. Cartões de Item */}
        <div className="space-y-3">
          {items.map((item, index) => {
            const hasDiscrepancy = item.received !== item.expected || Boolean(item.discrepancyType);
            const diff = item.received - item.expected;

            return (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.06 }}
                className={`p-4 rounded-3xl bg-white dark:bg-[#121f35] border transition-all shadow-sm ${
                  !item.checked
                    ? 'border-[#E7ECF3] dark:border-white/10'
                    : hasDiscrepancy
                    ? diff < 0
                      ? 'border-amber-400 dark:border-amber-500/60 bg-amber-50/20 dark:bg-amber-950/10'
                      : 'border-blue-400 dark:border-blue-500/60 bg-blue-50/20 dark:bg-blue-950/10'
                    : 'border-emerald-300 dark:border-emerald-800/40 bg-emerald-50/20 dark:bg-emerald-950/10'
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  {/* Category icon & Name */}
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-2xl bg-slate-100 dark:bg-white/10 flex items-center justify-center shrink-0 border border-slate-200/60 dark:border-white/10">
                      <Package className="w-5 h-5 text-[#246bfd]" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
                        {item.category}
                      </span>
                      <h4 className="text-sm font-black text-[#121b2e] dark:text-white truncate">
                        {item.name}
                      </h4>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-[11px] text-[#555e68] dark:text-[#8ea3bf] font-medium">
                          Esp: <span className="font-bold">{item.expected} {item.unit}</span>
                        </span>
                        {item.temperature && (
                          <span className="text-[10px] text-blue-600 dark:text-blue-400 font-bold flex items-center gap-0.5 bg-blue-50 dark:bg-white/5 px-1.5 py-0.5 rounded-md">
                            <Thermometer className="w-3 h-3" />
                            {item.temperature}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Quantity and Check Button */}
                  <div className="flex items-center gap-3 shrink-0">
                    {/* Tapping quantity opens numpad sheet */}
                    <div
                      onClick={() => handleOpenQtyEditor(index)}
                      className="cursor-pointer text-right group"
                      title="Toque para alterar quantidade recebida"
                    >
                      <span className="text-[10px] text-slate-400 uppercase font-bold block">
                        Recebido
                      </span>
                      <span className="text-lg font-black text-[#121b2e] dark:text-white group-hover:text-[#246bfd] transition-colors">
                        {item.received} {item.unit}
                      </span>
                    </div>

                    {/* Circular Check Button */}
                    <motion.button
                      whileTap={{ scale: 0.88 }}
                      onClick={() => handleToggleCheck(item.id)}
                      className={`w-9 h-9 rounded-full flex items-center justify-center transition-all cursor-pointer shadow-xs ${
                        item.checked
                          ? 'bg-[#246bfd] text-white shadow-md shadow-[#246bfd]/30'
                          : 'border-2 border-slate-300 dark:border-white/20 hover:border-[#246bfd]'
                      }`}
                      aria-label={item.checked ? 'Desmarcar item' : 'Conferir item'}
                    >
                      <AnimatePresence>
                        {item.checked && (
                          <motion.div
                            initial={{ scale: 0, rotate: -45 }}
                            animate={{ scale: 1, rotate: 0 }}
                            exit={{ scale: 0 }}
                            transition={{ type: 'spring', stiffness: 450, damping: 22 }}
                          >
                            <Check className="w-4 h-4 stroke-[3]" />
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </motion.button>
                  </div>
                </div>

                {/* Discrepancy indicator badge */}
                {hasDiscrepancy && (
                  <div className="mt-3 pt-2 border-t border-slate-100 dark:border-white/5 flex items-center justify-between text-xs">
                    <span className="text-[11px] text-[#555e68] dark:text-[#8ea3bf] font-medium flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
                      <span>{item.discrepancyType || 'Diferença na entrega'}</span>
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                      diff < 0 ? 'bg-amber-100 text-amber-800' : 'bg-blue-100 text-blue-800'
                    }`}>
                      {diff > 0 ? `+${diff}` : diff} {item.unit}
                    </span>
                  </div>
                )}
              </motion.div>
            );
          })}
        </div>

        {/* 5. Cartão Resumo */}
        <section className="bg-white dark:bg-[#121f35] rounded-3xl p-5 border border-[#E7ECF3] dark:border-white/10 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileText className="w-5 h-5 text-[#246bfd]" />
              <span className="text-xs font-black uppercase text-[#4d5f7b] dark:text-[#8ea3bf]">
                Resumo Faturado
              </span>
            </div>

            {/* Badge SEM QUEBRAS or N DISCREPÂNCIAS with flip animation */}
            <motion.span
              key={discrepancies.length}
              initial={{ rotateX: 90 }}
              animate={{ rotateX: 0 }}
              className={`px-3 py-1 rounded-full text-xs font-black flex items-center gap-1 ${
                discrepancies.length === 0
                  ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                  : 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
              }`}
            >
              {discrepancies.length === 0 ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>SEM QUEBRAS</span>
                </>
              ) : (
                <>
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>{discrepancies.length} DISCREPÂNCIAS</span>
                </>
              )}
            </motion.span>
          </div>

          <div className="flex items-baseline justify-between pt-1">
            <span className="text-xs text-[#555e68] dark:text-[#8ea3bf]">Valor Total em Meticais</span>
            <span className="text-2xl font-black text-[#121b2e] dark:text-white">
              {totalInvoiced.toLocaleString('pt-PT')} MT
            </span>
          </div>
        </section>

        {/* 6. Ações Principais */}
        <div className="space-y-2.5 pt-1">
          {/* Botão Secundário: Registar Discrepâncias */}
          <button
            type="button"
            onClick={() => setShowDiscrepancyModal(true)}
            className="w-full py-3 rounded-2xl bg-blue-50 dark:bg-[#246bfd]/15 hover:bg-blue-100 dark:hover:bg-[#246bfd]/25 text-[#246bfd] dark:text-[#508aff] font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-98"
          >
            <AlertTriangle className="w-4 h-4" />
            <span>Registar Discrepâncias / Enviar WhatsApp</span>
          </button>

          {/* Botão Principal: Confirmar Receção */}
          <button
            type="button"
            disabled={!allChecked || !guideNumber.trim() || isSubmitting}
            onClick={handleConfirmReceptionClick}
            className={`w-full py-3.5 rounded-2xl font-black text-sm flex items-center justify-center gap-2 transition-all shadow-md active:scale-98 cursor-pointer ${
              allChecked && guideNumber.trim()
                ? 'bg-[#246bfd] hover:bg-[#1a5adb] text-white shadow-[#246bfd]/30'
                : 'bg-slate-300 dark:bg-white/10 text-slate-500 cursor-not-allowed opacity-70'
            }`}
          >
            {isSubmitting ? (
              <>
                <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>A atualizar stock no sistema...</span>
              </>
            ) : (
              <>
                <Check className="w-5 h-5 stroke-[2.8]" />
                <span>Confirmar Receção de Mercadoria</span>
              </>
            )}
          </button>
        </div>
      </main>

      {/* MODAL 1: Delivery Selector Drawer */}
      <AnimatePresence>
        {showDeliverySelector && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowDeliverySelector(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              className="relative w-full max-w-md bg-white dark:bg-[#121f35] rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl z-10 space-y-4 max-h-[80vh] flex flex-col"
            >
              <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-white/10">
                <h3 className="text-base font-bold">Selecionar Receção</h3>
                <button onClick={() => setShowDeliverySelector(false)}>
                  <X className="w-5 h-5 text-slate-400" />
                </button>
              </div>

              <div className="space-y-2 overflow-y-auto">
                {deliveries.map(del => (
                  <div
                    key={del.id}
                    onClick={() => {
                      setSelectedDeliveryId(del.id);
                      setShowDeliverySelector(false);
                    }}
                    className={`p-3.5 rounded-2xl border transition-all cursor-pointer ${
                      selectedDeliveryId === del.id
                        ? 'border-[#246bfd] bg-blue-50/50 dark:bg-[#246bfd]/15'
                        : 'border-slate-100 dark:border-white/5 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-sm text-[#121b2e] dark:text-white">{del.supplier}</span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        del.status === 'concluida' ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'
                      }`}>
                        {del.status === 'concluida' ? 'Concluída' : 'Pendente'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      Guia {del.guideNumber} • {del.itemsCount} itens • {del.totalAmount.toLocaleString('pt-PT')} MT
                    </p>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL 2: On-Screen Numpad Bottom Sheet for Quantity Correction */}
      <AnimatePresence>
        {editingItemIndex !== null && items[editingItemIndex] && (
          <div className="fixed inset-0 z-50 flex items-end justify-center">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setEditingItemIndex(null)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              className="relative w-full max-w-md bg-white dark:bg-[#121f35] rounded-t-3xl p-5 shadow-2xl z-10 space-y-4"
            >
              <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-white/10">
                <div>
                  <h3 className="text-base font-bold">{items[editingItemIndex].name}</h3>
                  <p className="text-xs text-slate-500">
                    Esperado na guia: {items[editingItemIndex].expected} {items[editingItemIndex].unit}
                  </p>
                </div>
                <button onClick={() => setEditingItemIndex(null)}>
                  <X className="w-5 h-5 text-slate-400" />
                </button>
              </div>

              {/* Display */}
              <div className="p-4 bg-slate-50 dark:bg-white/5 rounded-2xl text-center">
                <span className="text-xs text-slate-400 font-bold uppercase block mb-1">Quantidade Recebida</span>
                <span className="text-4xl font-black text-[#121b2e] dark:text-white">
                  {tempQtyInput || '0'} {items[editingItemIndex].unit}
                </span>
              </div>

              {/* Shortcuts */}
              <div className="grid grid-cols-4 gap-2">
                <button
                  onClick={() => setTempQtyInput(items[editingItemIndex].expected.toString().replace('.', ','))}
                  className="py-1.5 rounded-xl bg-slate-100 dark:bg-white/10 text-xs font-bold"
                >
                  Esperado
                </button>
                <button
                  onClick={() => {
                    const cur = parseFloat(tempQtyInput.replace(',', '.')) || 0;
                    setTempQtyInput((cur + 1).toString().replace('.', ','));
                  }}
                  className="py-1.5 rounded-xl bg-slate-100 dark:bg-white/10 text-xs font-bold"
                >
                  +1
                </button>
                <button
                  onClick={() => {
                    const cur = parseFloat(tempQtyInput.replace(',', '.')) || 0;
                    setTempQtyInput((cur + 5).toString().replace('.', ','));
                  }}
                  className="py-1.5 rounded-xl bg-slate-100 dark:bg-white/10 text-xs font-bold"
                >
                  +5
                </button>
                <button
                  onClick={() => setTempQtyInput('0')}
                  className="py-1.5 rounded-xl bg-red-50 text-red-600 dark:bg-red-950/30 text-xs font-bold"
                >
                  Limpar
                </button>
              </div>

              {/* 3x4 Numpad */}
              <div className="grid grid-cols-3 gap-2">
                {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map(d => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => handleNumpadDigit(d)}
                    className="h-12 rounded-2xl bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 text-xl font-black active:scale-95"
                  >
                    {d}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={handleNumpadSeparator}
                  className="h-12 rounded-2xl bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 text-xl font-black"
                >
                  ,
                </button>
                <button
                  type="button"
                  onClick={() => handleNumpadDigit('0')}
                  className="h-12 rounded-2xl bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 text-xl font-black"
                >
                  0
                </button>
                <button
                  type="button"
                  onClick={handleNumpadDelete}
                  className="h-12 rounded-2xl bg-slate-100 dark:bg-white/10 border border-slate-200 dark:border-white/10 flex items-center justify-center"
                >
                  <span className="material-symbols-outlined text-xl">backspace</span>
                </button>
              </div>

              <button
                type="button"
                onClick={handleSaveQty}
                className="w-full py-3.5 rounded-2xl bg-[#246bfd] text-white font-bold text-xs shadow-md"
              >
                Confirmar Quantidade
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL 3: Registar Discrepâncias & Enviar WhatsApp */}
      <AnimatePresence>
        {showDiscrepancyModal && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowDiscrepancyModal(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              className="relative w-full max-w-md bg-white dark:bg-[#121f35] rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl z-10 space-y-4 max-h-[85vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-white/10">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-amber-500" />
                  <h3 className="text-base font-bold">Registar Discrepância</h3>
                </div>
                <button onClick={() => setShowDiscrepancyModal(false)}>
                  <X className="w-5 h-5 text-slate-400" />
                </button>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-bold text-slate-500 uppercase mb-1">Selecionar Item</label>
                  <select
                    value={discrepancyTargetItemId}
                    onChange={(e) => setDiscrepancyTargetItemId(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#121f35] font-bold"
                  >
                    {items.map(it => (
                      <option key={it.id} value={it.id}>
                        {it.name} (Esp: {it.expected} {it.unit} • Rec: {it.received} {it.unit})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-500 uppercase mb-1">Tipo de Discrepância</label>
                  <select
                    value={discrepancyType}
                    onChange={(e: any) => setDiscrepancyType(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#121f35] font-bold"
                  >
                    <option value="Falta">Falta de Quantidade</option>
                    <option value="Excesso">Excesso de Quantidade</option>
                    <option value="Produto danificado">Produto Danificado / Avariado</option>
                    <option value="Fora da validade">Fora da Validade</option>
                    <option value="Temperatura incorreta">Temperatura Incorreta (Cadeia de Frio)</option>
                    <option value="Produto errado">Produto Errado / Troca</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-500 uppercase mb-1">Quantidade Afetada</label>
                  <input
                    type="number"
                    value={discrepancyQty}
                    onChange={(e) => setDiscrepancyQty(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#121f35] font-bold"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-500 uppercase mb-1">Observações / Nota</label>
                  <textarea
                    value={discrepancyNote}
                    onChange={(e) => setDiscrepancyNote(e.target.value)}
                    placeholder="Ex: Embalagem rasgada à chegada, lote rejeitado..."
                    className="w-full h-20 p-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#121f35]"
                  />
                </div>
              </div>

              <div className="pt-2 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={handleSaveDiscrepancy}
                  className="w-full py-3 rounded-2xl bg-[#246bfd] text-white font-bold text-xs"
                >
                  Gravar Discrepância no Item
                </button>

                <button
                  type="button"
                  onClick={handleSendWhatsAppDiscrepancy}
                  className="w-full py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1.5"
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>Enviar Relatório por WhatsApp</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL 4: Adicionar Item Não Previsto */}
      <AnimatePresence>
        {showAddItemModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAddItemModal(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              className="relative w-full max-w-sm bg-white dark:bg-[#121f35] rounded-3xl p-5 shadow-2xl z-10 space-y-4"
            >
              <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-white/10">
                <h3 className="text-base font-bold">Adicionar Item Não Previsto</h3>
                <button onClick={() => setShowAddItemModal(false)}>
                  <X className="w-5 h-5 text-slate-400" />
                </button>
              </div>

              <form onSubmit={handleAddUnplannedItem} className="space-y-3 text-xs">
                <div>
                  <label className="block font-bold text-slate-500 uppercase mb-1">Nome do Produto</label>
                  <input
                    type="text"
                    required
                    value={unplannedName}
                    onChange={(e) => setUnplannedName(e.target.value)}
                    placeholder="Ex: Cogumelos Paris"
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-white/10 font-bold"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-bold text-slate-500 uppercase mb-1">Quantidade</label>
                    <input
                      type="number"
                      required
                      value={unplannedQty}
                      onChange={(e) => setUnplannedQty(e.target.value)}
                      className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-white/10 font-bold"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-500 uppercase mb-1">Unidade</label>
                    <select
                      value={unplannedUnit}
                      onChange={(e) => setUnplannedUnit(e.target.value)}
                      className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-white/10 font-bold"
                    >
                      <option value="kg">kg</option>
                      <option value="un">un</option>
                      <option value="l">l</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-500 uppercase mb-1">Preço Unitário (MT)</label>
                  <input
                    type="number"
                    value={unplannedPrice}
                    onChange={(e) => setUnplannedPrice(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-white/10 font-bold"
                  />
                </div>

                <div className="pt-2 flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddItemModal(false)}
                    className="flex-1 py-2.5 rounded-xl border text-xs font-bold"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2.5 rounded-xl bg-[#246bfd] text-white text-xs font-bold"
                  >
                    Adicionar
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Confirmation Dialog before Final Submission if Discrepancies exist */}
      <AnimatePresence>
        {confirmDialogOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="w-full max-w-sm bg-white dark:bg-[#121f35] rounded-3xl p-5 border border-amber-200 dark:border-amber-900/40 shadow-2xl space-y-4"
            >
              <div className="flex items-center gap-3 text-amber-600">
                <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-950/40 flex items-center justify-center">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-[#121b2e] dark:text-white">Confirmar com Discrepâncias?</h4>
                  <p className="text-xs text-amber-600 font-semibold">{discrepancies.length} item(ns) têm divergência</p>
                </div>
              </div>

              <div className="space-y-1.5 max-h-32 overflow-y-auto text-xs p-2 bg-slate-50 dark:bg-white/5 rounded-xl">
                {discrepancies.map(d => (
                  <div key={d.id} className="flex justify-between">
                    <span className="font-bold">{d.name}</span>
                    <span className="text-amber-700 dark:text-amber-400">
                      Rec: {d.received} vs Esp: {d.expected} {d.unit}
                    </span>
                  </div>
                ))}
              </div>

              <p className="text-xs text-[#555e68] dark:text-[#8ea3bf]">
                Uma tarefa de seguimento será criada automaticamente na sua lista de tarefas para reconciliação com o fornecedor.
              </p>

              <div className="flex gap-2">
                <button
                  onClick={() => setConfirmDialogOpen(false)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-bold"
                >
                  Voltar e Rever
                </button>
                <button
                  onClick={executeConfirmation}
                  className="flex-1 py-2.5 rounded-xl bg-amber-600 text-white text-xs font-bold shadow-md"
                >
                  Confirmar Mesmo Assim
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Confirmation Exit Modal */}
      <AnimatePresence>
        {showExitConfirm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="w-full max-w-sm bg-white dark:bg-[#121f35] rounded-3xl p-5 border border-slate-200 dark:border-white/10 shadow-2xl space-y-4"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#246bfd] flex items-center justify-center">
                  <Package className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-[#121b2e] dark:text-white">Guardar e sair?</h4>
                  <p className="text-xs text-slate-500">O progresso da conferência fica guardado como rascunho.</p>
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setShowExitConfirm(false)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-bold"
                >
                  Continuar Conferência
                </button>
                <button
                  onClick={() => {
                    setShowExitConfirm(false);
                    setMobileScreen('home');
                  }}
                  className="flex-1 py-2.5 rounded-xl bg-[#246bfd] text-white text-xs font-bold"
                >
                  Guardar e Sair
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
