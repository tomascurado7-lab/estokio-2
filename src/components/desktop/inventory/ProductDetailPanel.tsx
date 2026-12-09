import React, { useState, useEffect } from 'react';
import { Product, StockStatus } from '../../../types';
import { useApp } from '../../../context/AppContext';
import { getProductExpiryInfo } from '../../../hooks/useInventoryTable';
import {
  X,
  Sparkles,
  ArrowRightLeft,
  Plus,
  Minus,
  Trash2,
  ShoppingCart,
  Calculator,
  Edit3,
  ExternalLink,
  History,
  AlertTriangle,
  CheckCircle2,
  Clock
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface ProductDetailPanelProps {
  product: Product;
  onClose: () => void;
  onOpenFullDetails: () => void;
  onOpenReorganize: () => void;
  onOpenEdit: () => void;
  onOpenWaste: () => void;
  onOpenOrder: () => void;
  onOpenCount: () => void;
}

// Count-up animated number
const AnimatedCount: React.FC<{ value: number; unit: string }> = ({ value, unit }) => {
  const [displayValue, setDisplayValue] = useState(value);

  useEffect(() => {
    let start = displayValue;
    const end = value;
    if (start === end) return;

    const duration = 400; // ms
    const startTime = performance.now();

    const update = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const current = start + (end - start) * progress;
      setDisplayValue(parseFloat(current.toFixed(1)));

      if (progress < 1) {
        requestAnimationFrame(update);
      } else {
        setDisplayValue(end);
      }
    };

    requestAnimationFrame(update);
  }, [value]);

  return (
    <span>
      {displayValue} <span className="text-sm font-semibold text-slate-500">{unit}</span>
    </span>
  );
};

export const ProductDetailPanel: React.FC<ProductDetailPanelProps> = ({
  product,
  onClose,
  onOpenFullDetails,
  onOpenReorganize,
  onOpenEdit,
  onOpenWaste,
  onOpenOrder,
  onOpenCount
}) => {
  const { adjustProductStock, showToast } = useApp();
  const [isQuickAdjusting, setIsQuickAdjusting] = useState(false);
  const [quickAdjustQty, setQuickAdjustQty] = useState('1.0');
  const [adjustMode, setAdjustMode] = useState<'entrada' | 'saida' | null>(null);

  const expiryInfo = getProductExpiryInfo(product);

  // Distribution calculations
  const totalStock = Math.max(0.001, product.currentStock);
  const getQty = (areaName: string) => {
    const item = product.areaDistribution?.find((a) => a.area === areaName);
    if (item !== undefined) return item.quantity;
    return product.location === areaName ? product.currentStock : 0;
  };

  const cozinhaQty = getQty('Cozinha');
  const barQty = getQty('Bar');
  const armazemQty = getQty('Armazém');

  const cozinhaPct = Math.min(100, Math.round((cozinhaQty / totalStock) * 100));
  const barPct = Math.min(100, Math.round((barQty / totalStock) * 100));
  const armazemPct = Math.min(100, Math.round((armazemQty / totalStock) * 100));

  // Last movement
  const lastMovement = product.movements && product.movements.length > 0 ? product.movements[0] : null;

  // Consumption rate estimate & days to rupture
  const dailyBurn = Math.max(0.4, parseFloat((product.currentStock * 0.15).toFixed(1)));
  const daysUntilOut = Math.max(1, Math.round(product.currentStock / dailyBurn));
  const suggestedOrderQty = Math.max(5, Math.ceil(product.minStock * 2 - product.currentStock));

  // Quick adjust handler (+ / -)
  const handleQuickAdjustSubmit = async () => {
    const val = parseFloat(quickAdjustQty);
    if (isNaN(val) || val <= 0) return;

    if (adjustMode === 'entrada') {
      await adjustProductStock(product.id, val);
      showToast(`Entrada de +${val} ${product.unit} de ${product.name} registada!`, 'success');
    } else if (adjustMode === 'saida') {
      await adjustProductStock(product.id, -val);
      showToast(`Saída de -${val} ${product.unit} de ${product.name} registada!`, 'info');
    }
    setAdjustMode(null);
  };

  return (
    <div className="w-full h-full flex flex-col bg-white dark:bg-[#121f35] border-l border-[#c2c6d8]/40 dark:border-white/10 overflow-hidden">
      {/* Panel Header */}
      <div className="p-4 sm:p-5 border-b border-[#c2c6d8]/30 dark:border-white/10 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Ficha de Detalhe
          </span>
          <span className="font-mono text-xs px-2 py-0.5 rounded-md bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300 font-semibold">
            {product.sku}
          </span>
        </div>
        <button
          onClick={onClose}
          className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
          title="Fechar detalhes (Esc)"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Scrollable Content */}
      <div className="flex-1 overflow-y-auto custom-scroll p-5 space-y-6">
        {/* Large Image with Overlaid Status Badge */}
        <div className="relative w-full h-52 rounded-2xl overflow-hidden bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 shadow-xs group">
          <img
            src={product.imageUrl}
            alt={product.name}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
          {/* Status Badge */}
          <div className="absolute top-3 left-3">
            {product.status === 'critico' ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500 text-white font-bold text-xs shadow-md shadow-rose-500/30">
                <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                Crítico
              </span>
            ) : product.status === 'atencao' ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500 text-white font-bold text-xs shadow-md shadow-amber-500/30">
                <span className="w-2 h-2 rounded-full bg-white" />
                Atenção
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500 text-white font-bold text-xs shadow-md shadow-emerald-500/30">
                <span className="w-2 h-2 rounded-full bg-white" />
                Normal
              </span>
            )}
          </div>

          {/* Supplier pill */}
          {product.supplier && (
            <div className="absolute bottom-3 left-3 bg-black/60 backdrop-blur-xs text-white text-[11px] px-2.5 py-1 rounded-lg font-medium">
              {product.supplier}
            </div>
          )}
        </div>

        {/* Product Title, Category, and Action Button */}
        <div>
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-xl font-extrabold text-[#121b2e] dark:text-white tracking-tight">
                {product.name}
              </h2>
              <div className="flex items-center gap-2 mt-1">
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#246bfd]/10 text-[#0052d6] dark:text-[#508aff]">
                  {product.category}
                </span>
                <span className="text-xs text-slate-400">•</span>
                <span className="text-xs text-slate-500 font-medium">
                  {product.pricePerUnit} MT / {product.unit}
                </span>
              </div>
            </div>
            <button
              onClick={onOpenFullDetails}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-[#246bfd]/40 bg-[#246bfd]/5 hover:bg-[#246bfd]/15 text-[#0052d6] dark:text-[#508aff] text-xs font-bold transition-all cursor-pointer shadow-2xs"
            >
              <span>Ver detalhes</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* 2 Main KPI metric cards side-by-side */}
        <div className="grid grid-cols-2 gap-3">
          {/* Stock Atual with count-up */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-1">
              Stock Atual
            </span>
            <div className="text-2xl font-black text-[#121b2e] dark:text-white">
              <AnimatedCount value={product.currentStock} unit={product.unit} />
            </div>
            <span className="text-[11px] text-slate-400 mt-1 block">
              Total em todas as áreas
            </span>
          </div>

          {/* Mínimo Ideal */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block mb-1">
              Mínimo Ideal
            </span>
            <div className="text-2xl font-black text-[#121b2e] dark:text-white">
              {product.minStock} <span className="text-sm font-semibold text-slate-500">{product.unit}</span>
            </div>
            <span className="text-[11px] text-slate-400 mt-1 block">
              Stock de segurança
            </span>
          </div>
        </div>

        {/* Inline Quick Adjust Input if opened */}
        {adjustMode && (
          <div className="p-3.5 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900/40 space-y-2 animate-in fade-in">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-blue-900 dark:text-blue-300">
                {adjustMode === 'entrada' ? 'Registar Entrada (+ Stock)' : 'Registar Saída (- Stock)'}
              </span>
              <button
                onClick={() => setAdjustMode(null)}
                className="text-slate-400 hover:text-slate-600 text-xs"
              >
                ✕
              </button>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="number"
                step="0.5"
                min="0.1"
                value={quickAdjustQty}
                onChange={(e) => setQuickAdjustQty(e.target.value)}
                className="flex-1 px-3 py-1.5 bg-white dark:bg-[#101b2f] border border-blue-300 dark:border-blue-700 rounded-lg text-sm font-bold text-[#121b2e] dark:text-white"
                placeholder="Quantidade"
              />
              <span className="text-xs font-semibold text-slate-500">{product.unit}</span>
              <button
                onClick={handleQuickAdjustSubmit}
                className="px-4 py-1.5 bg-[#246bfd] hover:bg-[#0052d6] text-white text-xs font-bold rounded-lg cursor-pointer"
              >
                Confirmar
              </button>
            </div>
          </div>
        )}

        {/* Section: DISTRIBUIÇÃO POR ÁREAS */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
              Distribuição por Áreas
            </span>
            <button
              onClick={onOpenReorganize}
              className="text-xs font-bold text-[#246bfd] hover:text-[#0052d6] hover:underline flex items-center gap-1 cursor-pointer"
            >
              <ArrowRightLeft className="w-3.5 h-3.5" />
              <span>Reorganizar</span>
            </button>
          </div>

          <div className="space-y-2.5">
            {/* Cozinha */}
            <div>
              <div className="flex justify-between text-xs font-medium mb-1">
                <span className="text-slate-600 dark:text-slate-300 font-semibold">Cozinha</span>
                <span className="text-slate-800 dark:text-white font-bold">
                  {cozinhaQty} {product.unit} ({cozinhaPct}%)
                </span>
              </div>
              <div className="h-2 w-full bg-slate-100 dark:bg-white/10 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#246bfd] rounded-full transition-all duration-500"
                  style={{ width: `${cozinhaPct}%` }}
                />
              </div>
            </div>

            {/* Bar */}
            <div>
              <div className="flex justify-between text-xs font-medium mb-1">
                <span className="text-slate-600 dark:text-slate-300 font-semibold">Bar</span>
                <span className="text-slate-800 dark:text-white font-bold">
                  {barQty} {product.unit} ({barPct}%)
                </span>
              </div>
              <div className="h-2 w-full bg-slate-100 dark:bg-white/10 rounded-full overflow-hidden">
                <div
                  className="h-full bg-amber-500 rounded-full transition-all duration-500"
                  style={{ width: `${barPct}%` }}
                />
              </div>
            </div>

            {/* Armazém */}
            <div>
              <div className="flex justify-between text-xs font-medium mb-1">
                <span className="text-slate-600 dark:text-slate-300 font-semibold">Armazém</span>
                <span className="text-slate-800 dark:text-white font-bold">
                  {armazemQty} {product.unit} ({armazemPct}%)
                </span>
              </div>
              <div className="h-2 w-full bg-slate-100 dark:bg-white/10 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                  style={{ width: `${armazemPct}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Section: ÚLTIMA MOVIMENTAÇÃO */}
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
              Última Movimentação
            </span>
            <button
              onClick={onOpenFullDetails}
              className="text-[11px] font-semibold text-[#246bfd] hover:underline cursor-pointer"
            >
              Ver histórico completo
            </button>
          </div>

          {lastMovement ? (
            <div className="flex items-center justify-between pt-1">
              <div className="flex items-center gap-2.5">
                <div
                  className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs ${
                    lastMovement.amount >= 0
                      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                      : 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                  }`}
                >
                  {lastMovement.amount >= 0 ? '+' : '-'}
                </div>
                <div>
                  <span className="text-xs font-bold text-slate-800 dark:text-white block">
                    {lastMovement.title}
                  </span>
                  <span className="text-[11px] text-slate-400">
                    {lastMovement.location} • {lastMovement.time}
                  </span>
                </div>
              </div>
              <span
                className={`text-xs font-black font-mono ${
                  lastMovement.amount >= 0 ? 'text-emerald-600' : 'text-slate-700 dark:text-slate-300'
                }`}
              >
                {lastMovement.amount >= 0 ? `+${lastMovement.amount}` : lastMovement.amount} {lastMovement.unit}
              </span>
            </div>
          ) : (
            <p className="text-xs text-slate-400 italic">Sem movimentos recentes registados.</p>
          )}
        </div>

        {/* Quick Action Grid */}
        <div className="space-y-2">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 block">
            Ações Rápidas
          </span>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => {
                setAdjustMode('entrada');
                setQuickAdjustQty('2.0');
              }}
              className="flex items-center justify-center gap-1.5 p-2.5 rounded-xl border border-slate-200 dark:border-white/10 hover:border-emerald-500 hover:bg-emerald-50/40 dark:hover:bg-emerald-950/20 text-xs font-bold text-slate-700 dark:text-slate-200 transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4 text-emerald-500" />
              <span>Registar entrada</span>
            </button>

            <button
              onClick={() => {
                setAdjustMode('saida');
                setQuickAdjustQty('1.0');
              }}
              className="flex items-center justify-center gap-1.5 p-2.5 rounded-xl border border-slate-200 dark:border-white/10 hover:border-slate-400 hover:bg-slate-100 dark:hover:bg-white/10 text-xs font-bold text-slate-700 dark:text-slate-200 transition-all cursor-pointer"
            >
              <Minus className="w-4 h-4 text-slate-500" />
              <span>Registar saída</span>
            </button>

            <button
              onClick={onOpenWaste}
              className="flex items-center justify-center gap-1.5 p-2.5 rounded-xl border border-slate-200 dark:border-white/10 hover:border-rose-500 hover:bg-rose-50/40 dark:hover:bg-rose-950/20 text-xs font-bold text-slate-700 dark:text-slate-200 transition-all cursor-pointer"
            >
              <Trash2 className="w-4 h-4 text-rose-500" />
              <span>Desperdício</span>
            </button>

            <button
              onClick={onOpenOrder}
              className="flex items-center justify-center gap-1.5 p-2.5 rounded-xl border border-slate-200 dark:border-white/10 hover:border-[#246bfd] hover:bg-blue-50/40 dark:hover:bg-blue-950/20 text-xs font-bold text-slate-700 dark:text-slate-200 transition-all cursor-pointer"
            >
              <ShoppingCart className="w-4 h-4 text-[#246bfd]" />
              <span>Criar pedido</span>
            </button>

            <button
              onClick={onOpenCount}
              className="flex items-center justify-center gap-1.5 p-2.5 rounded-xl border border-slate-200 dark:border-white/10 hover:border-purple-500 hover:bg-purple-50/40 dark:hover:bg-purple-950/20 text-xs font-bold text-slate-700 dark:text-slate-200 transition-all cursor-pointer"
            >
              <Calculator className="w-4 h-4 text-purple-500" />
              <span>Iniciar contagem</span>
            </button>

            <button
              onClick={onOpenEdit}
              className="flex items-center justify-center gap-1.5 p-2.5 rounded-xl border border-slate-200 dark:border-white/10 hover:border-amber-500 hover:bg-amber-50/40 dark:hover:bg-amber-950/20 text-xs font-bold text-slate-700 dark:text-slate-200 transition-all cursor-pointer"
            >
              <Edit3 className="w-4 h-4 text-amber-500" />
              <span>Editar produto</span>
            </button>
          </div>
        </div>

        {/* Card de Previsão de Consumo e Reposição */}
        <div className="p-4 rounded-2xl bg-gradient-to-br from-[#1e2b47] to-[#121b2e] text-white border border-blue-400/20 shadow-lg space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span className="text-xs font-black tracking-wider uppercase text-blue-300">
                Previsão de Consumo
              </span>
            </div>
          </div>

          <p className="text-xs text-slate-200 leading-relaxed">
            Ritmo de consumo atual: <b>{dailyBurn} {product.unit}/dia</b>. Previsão de esgotamento em{' '}
            <b>{daysUntilOut} dias</b>. Recomenda-se antecipar encomenda de{' '}
            <b className="text-amber-300">{suggestedOrderQty} {product.unit}</b> até sexta-feira com{' '}
            {product.supplier || 'o fornecedor habitual'}.
          </p>

          <button
            onClick={onOpenOrder}
            className="w-full py-2 bg-[#246bfd] hover:bg-[#0052d6] text-white rounded-xl text-xs font-bold shadow-md shadow-[#246bfd]/30 transition-all cursor-pointer flex items-center justify-center gap-2"
          >
            <span>Pedir Reposição</span>
          </button>
        </div>
      </div>
    </div>
  );
};
