import React, { useState } from 'react';
import { motion, PanInfo } from 'motion/react';
import { ChevronRight, Plus, Minus, Edit, Trash2, ArrowDownLeft } from 'lucide-react';
import { Product, StockStatus } from '../../../types';
import { calculateStockStatus } from '../../../hooks/useInventory';

interface ProductCardProps {
  product: Product;
  onClick: () => void;
  onAdjustStock: (delta: number) => void;
  onEdit: () => void;
  onDelete: () => void;
  onQuickIn: () => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  onClick,
  onAdjustStock,
  onEdit,
  onDelete,
  onQuickIn
}) => {
  const [dragOffset, setDragOffset] = useState(0);

  // Compute status according to exact rules:
  // Normal: > minStock * 1.2
  // Atenção: <= minStock * 1.2 && >= minStock
  // Crítico: < minStock
  const status: StockStatus = calculateStockStatus(product.currentStock, product.minStock);
  const isCritical = status === 'critico';
  const isWarning = status === 'atencao';

  // Stock percentage for progress bar
  const percentOfMin = Math.min(
    100,
    Math.round((product.currentStock / (product.minStock || 1)) * 100)
  );

  const handleDragEnd = (_: any, info: PanInfo) => {
    if (info.offset.x < -80) {
      setDragOffset(-100);
    } else if (info.offset.x > 80) {
      setDragOffset(100);
    } else {
      setDragOffset(0);
    }
  };

  return (
    <div className="relative overflow-hidden rounded-2xl">
      {/* Background Revealed Actions for Swipe */}
      <div className="absolute inset-0 flex items-center justify-between px-3 z-0 rounded-2xl bg-slate-100 dark:bg-white/5">
        {/* Left Side (Revealed on Swipe Right) -> Quick Stock In */}
        <div className="flex items-center gap-1">
          <button
            onClick={() => {
              onQuickIn();
              setDragOffset(0);
            }}
            className="h-10 px-3 rounded-xl bg-emerald-600 text-white font-bold text-xs flex items-center gap-1 shadow-md active:scale-95 transition-all cursor-pointer"
          >
            <ArrowDownLeft className="w-4 h-4" />
            <span>Entrada +</span>
          </button>
        </div>

        {/* Right Side (Revealed on Swipe Left) -> Edit & Delete */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => {
              onEdit();
              setDragOffset(0);
            }}
            className="w-10 h-10 rounded-xl bg-[#246bfd] text-white flex items-center justify-center shadow-md active:scale-95 transition-all cursor-pointer"
            title="Editar produto"
          >
            <Edit className="w-4 h-4" />
          </button>
          <button
            onClick={() => {
              onDelete();
              setDragOffset(0);
            }}
            className="w-10 h-10 rounded-xl bg-rose-600 text-white flex items-center justify-center shadow-md active:scale-95 transition-all cursor-pointer"
            title="Eliminar produto"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Foreground Card with Drag / Motion */}
      <motion.div
        drag="x"
        dragConstraints={{ left: -110, right: 110 }}
        dragElastic={0.15}
        onDragEnd={handleDragEnd}
        animate={{
          x: dragOffset
        }}
        transition={{
          type: 'spring',
          stiffness: 400,
          damping: 30
        }}
        className={`relative z-10 p-3.5 bg-white dark:bg-[#121f35] rounded-2xl border transition-colors shadow-sm select-none ${
          isCritical
            ? 'border-red-400/60 dark:border-red-500/50 shadow-red-500/5'
            : isWarning
            ? 'border-amber-400/60 dark:border-amber-500/50'
            : 'border-[#E7ECF3] dark:border-white/10'
        }`}
      >
        {/* Top Product Information */}
        <div className="flex items-center justify-between cursor-pointer group" onClick={onClick}>
          <div className="flex items-center gap-3 min-w-0">
            {/* Product Thumbnail */}
            <div className="w-12 h-12 rounded-xl overflow-hidden bg-slate-100 dark:bg-white/10 flex-shrink-0 border border-slate-200 dark:border-white/10 relative">
              <img
                src={product.imageUrl}
                alt={product.name}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                onError={(e: any) => {
                  e.target.src =
                    'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&auto=format&fit=crop';
                }}
              />
            </div>

            {/* Name, Supplier, Min Stock */}
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h3 className="text-sm font-bold text-[#121b2e] dark:text-white truncate group-hover:text-[#246bfd] transition-colors">
                  {product.name}
                </h3>
                {isCritical && (
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
                  </span>
                )}
              </div>
              <p className="text-xs text-[#555e68] dark:text-[#8ea3bf] truncate">
                {product.currentStock} {product.unit}
              </p>
            </div>
          </div>

          {/* Status Badge & Chevron */}
          <div className="flex items-center gap-2 flex-shrink-0">
            <span
              className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold capitalize ${
                isCritical
                  ? 'bg-red-500/15 text-red-600 dark:text-red-400'
                  : isWarning
                  ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                  : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
              }`}
            >
              {isCritical ? 'Crítico' : isWarning ? 'Atenção' : 'Normal'}
            </span>
            <ChevronRight className="w-4 h-4 text-[#737687] group-hover:translate-x-0.5 transition-transform" />
          </div>
        </div>

        {/* Quantity Controls & Stepper Row */}
        <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-white/5 flex items-center justify-between">
          <div className="flex items-baseline gap-1 text-xs">
            <span className="text-[#555e68] dark:text-[#8ea3bf] font-medium">Stock:</span>
            <span className="font-extrabold text-[#121b2e] dark:text-white">
              {product.currentStock} {product.unit}
            </span>
            <span className="text-[10px] text-[#737687]">
              (Mín: {product.minStock})
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onAdjustStock(-1);
              }}
              className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/20 active:scale-90 transition-all flex items-center justify-center text-slate-700 dark:text-white font-bold cursor-pointer"
              title="Diminuir stock em 1 unidade"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onAdjustStock(1);
              }}
              className="w-7 h-7 rounded-lg bg-[#246bfd] hover:bg-[#1a5adb] active:scale-90 transition-all flex items-center justify-center text-white font-bold cursor-pointer shadow-sm shadow-[#246bfd]/30"
              title="Aumentar stock em 1 unidade"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Animated Stock Level Bar on Card Bottom */}
        <div className="w-full mt-2.5 h-1 bg-slate-100 dark:bg-white/10 rounded-full overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${Math.min(100, percentOfMin)}%` }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
            className={`h-full rounded-full ${
              isCritical
                ? 'bg-red-500'
                : isWarning
                ? 'bg-amber-500'
                : 'bg-emerald-500'
            }`}
          />
        </div>
      </motion.div>
    </div>
  );
};
