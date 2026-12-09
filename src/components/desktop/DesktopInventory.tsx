import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { Product } from '../../types';
import {
  useInventoryTable,
  getAreaStock,
  calculateEffectiveStatus,
  getProductExpiryInfo,
  InventoryArea,
  InventorySortColumn
} from '../../hooks/useInventoryTable';
import { InventoryFilterPopover } from './inventory/InventoryFilterPopover';
import { NewProductModal } from './inventory/NewProductModal';
import { EditProductModal } from './inventory/EditProductModal';
import { ReorganizeStockModal } from './inventory/ReorganizeStockModal';
import { FullProductDetailModal } from './inventory/FullProductDetailModal';
import { BulkActionsBar } from './inventory/BulkActionsBar';
import { ProductDetailPanel } from './inventory/ProductDetailPanel';
import { TransferModal } from '../modals/TransferModal';
import { PurchaseOrderModal } from '../modals/PurchaseOrderModal';
import {
  Search,
  Plus,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  ChevronRight,
  ChevronLeft,
  ChevronsLeft,
  ChevronsRight,
  PackageOpen,
  Check,
  RotateCcw,
  Sparkles,
  SlidersHorizontal,
  X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export const DesktopInventory: React.FC = () => {
  const {
    products,
    selectedProduct,
    setSelectedProduct,
    setMobileScreen,
    setDesktopView,
    registerWaste,
    showToast
  } = useApp();

  const searchInputRef = useRef<HTMLInputElement>(null);

  // Modals state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isReorganizeModalOpen, setIsReorganizeModalOpen] = useState(false);
  const [isFullDetailsModalOpen, setIsFullDetailsModalOpen] = useState(false);
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
  const [isPurchaseModalOpen, setIsPurchaseModalOpen] = useState(false);

  // Side panel open state (on <1280px drawer overlay, on >=1280px column)
  const [isDetailPanelOpen, setIsDetailPanelOpen] = useState(true);

  // Desktop table hook
  const {
    selectedArea,
    setSelectedArea,
    searchTerm,
    setSearchTerm,
    sortColumn,
    sortOrder,
    handleSort,
    filters,
    setFilters,
    activeFiltersCount,
    clearFilters,
    availableCategories,
    availableSuppliers,
    totalItems,
    totalPages,
    currentPage,
    setCurrentPage,
    pageSize,
    setPageSize,
    paginatedProducts,
    sortedProducts,
    selectedIds,
    toggleSelect,
    toggleSelectAll,
    isAllPageSelected,
    clearSelection,
    keyboardIndex
  } = useInventoryTable(products, 'Cozinha', selectedProduct, (p) => {
    setSelectedProduct(p);
    setIsDetailPanelOpen(true);
  });

  // Shortcut "/" to focus search input, and "Escape" to close drawer/clear
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === '/' && document.activeElement !== searchInputRef.current) {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === 'Escape') {
        if (selectedIds.size > 0) {
          clearSelection();
        } else if (isDetailPanelOpen) {
          setIsDetailPanelOpen(false);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedIds, isDetailPanelOpen, clearSelection]);

  // Bulk actions handlers
  const handleBulkTransfer = () => {
    setIsTransferModalOpen(true);
  };

  const handleBulkOrder = () => {
    setIsPurchaseModalOpen(true);
  };

  const handleBulkWaste = async () => {
    if (selectedProduct) {
      await registerWaste(
        selectedProduct.id,
        1.0,
        selectedProduct.unit,
        'Danificado',
        selectedProduct.pricePerUnit,
        { note: 'Desperdício registado em lote a partir do Inventário Desktop' }
      );
      showToast(`Registo de quebra efetuado para ${selectedProduct.name}`, 'warning');
    }
  };

  const handleQuickCount = () => {
    showToast(`Iniciada auditoria expressa para ${selectedProduct.name}`, 'info');
    setMobileScreen('count_stock');
  };

  const areas: InventoryArea[] = ['Bar', 'Cozinha', 'Armazém'];

  // Helper for sort header aria-sort and icon
  const renderSortHeader = (col: InventorySortColumn, label: string) => {
    const isSorted = sortColumn === col;
    const ariaSort = isSorted ? (sortOrder === 'asc' ? 'ascending' : 'descending') : 'none';

    return (
      <th
        scope="col"
        aria-sort={ariaSort}
        onClick={() => handleSort(col)}
        className="py-3 px-4 font-bold text-xs uppercase tracking-wider text-slate-600 dark:text-slate-300 select-none cursor-pointer hover:text-[#246bfd] dark:hover:text-[#508aff] transition-colors"
      >
        <div className="flex items-center gap-1.5">
          <span>{label}</span>
          {isSorted ? (
            sortOrder === 'asc' ? (
              <ArrowUp className="w-3.5 h-3.5 text-[#246bfd]" />
            ) : (
              <ArrowDown className="w-3.5 h-3.5 text-[#246bfd]" />
            )
          ) : (
            <ArrowUpDown className="w-3.5 h-3.5 opacity-30 group-hover:opacity-100" />
          )}
        </div>
      </th>
    );
  };

  return (
    <div className="w-full flex flex-col xl:flex-row h-[calc(100vh-64px)] overflow-hidden bg-[#f4f6fa] dark:bg-[#0c1527] relative">
      {/* ======================================================== */}
      {/* 1. PRIMARY COLUMN: TABLE CARD (Flexible Width) */}
      {/* ======================================================== */}
      <section className="flex-1 flex flex-col min-w-0 bg-white dark:bg-[#101b2f] border-b xl:border-b-0 xl:border-r border-[#c2c6d8]/40 dark:border-white/10 overflow-hidden shadow-xs">
        {/* Section Header & Segmented Area Selector */}
        <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-4 shrink-0">
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-[#121b2e] dark:text-white tracking-tight">
              Inventário
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Controlo de existências, stock mínimo e estado de conservação
            </p>
          </div>

          {/* Segmented Area Selector (Bar | Cozinha | Armazém) with sliding indicator */}
          <div className="inline-flex p-1 bg-slate-100 dark:bg-white/5 rounded-xl border border-slate-200/80 dark:border-white/10 self-start md:self-auto relative">
            {areas.map((area) => {
              const isActive = selectedArea === area;
              return (
                <button
                  key={area}
                  onClick={() => setSelectedArea(area)}
                  className={`relative px-4 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer z-10 ${
                    isActive
                      ? 'text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {isActive && (
                    <motion.div
                      layoutId="active-area-indicator"
                      className="absolute inset-0 bg-[#246bfd] rounded-lg shadow-sm -z-10"
                      transition={{ type: 'spring', damping: 25, stiffness: 350 }}
                    />
                  )}
                  <span>{area}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Toolbar: Search, Filters Popover, + Adicionar */}
        <div className="px-4 sm:px-5 py-3 bg-slate-50/70 dark:bg-white/5 border-b border-slate-200/70 dark:border-white/10 flex flex-wrap items-center justify-between gap-3 shrink-0">
          {/* Search Input with "/" shortcut */}
          <div className="relative flex-1 min-w-[240px] max-w-md">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Pesquisar produtos (nome, categoria, SKU, fornecedor)..."
              className="w-full pl-9 pr-10 py-2 bg-white dark:bg-[#121f35] rounded-xl border border-slate-200 dark:border-white/10 text-xs text-[#121b2e] dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#246bfd] shadow-2xs"
            />
            <kbd
              title="Pressione / para pesquisar"
              className="absolute right-3 top-1/2 -translate-y-1/2 hidden sm:inline-flex px-1.5 py-0.5 rounded border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/10 text-[10px] font-mono text-slate-400"
            >
              /
            </kbd>
          </div>

          {/* Right Toolbar Actions */}
          <div className="flex items-center gap-2.5">
            {/* Filters Popover */}
            <InventoryFilterPopover
              filters={filters}
              setFilters={setFilters}
              activeFiltersCount={activeFiltersCount}
              clearFilters={clearFilters}
              categories={availableCategories}
              suppliers={availableSuppliers}
            />

            {/* "+ Adicionar" Button */}
            <button
              onClick={() => setIsAddModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#246bfd] hover:bg-[#0052d6] text-white text-xs font-bold transition-all shadow-sm shadow-[#246bfd]/25 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Adicionar Produto</span>
            </button>
          </div>
        </div>

        {/* Dense Table View */}
        <div className="flex-1 overflow-auto custom-scroll relative">
          {sortedProducts.length === 0 ? (
            /* Empty State */
            <div className="h-full flex flex-col items-center justify-center p-8 text-center">
              <div className="w-16 h-16 rounded-2xl bg-blue-50 dark:bg-white/5 border border-blue-100 dark:border-white/10 flex items-center justify-center text-[#246bfd] mb-4">
                <PackageOpen className="w-8 h-8 opacity-80" />
              </div>
              <h3 className="text-base font-bold text-[#121b2e] dark:text-white">
                Nenhum produto encontrado
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mt-1 mb-4">
                Não existem artigos em <b>{selectedArea}</b> correspondentes aos critérios de pesquisa ou filtros aplicados.
              </p>
              <button
                onClick={clearFilters}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 dark:bg-white/10 hover:bg-slate-200 text-xs font-bold text-slate-700 dark:text-white transition-all cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Limpar filtros</span>
              </button>
            </div>
          ) : (
            <table className="w-full text-left border-collapse min-w-[760px]">
              <thead className="sticky top-0 z-10 bg-slate-100/90 dark:bg-[#142036]/90 backdrop-blur-xs border-b border-slate-200/80 dark:border-white/10">
                <tr>
                  {/* Select All Checkbox */}
                  <th scope="col" className="py-3 px-4 w-10">
                    <input
                      type="checkbox"
                      checked={isAllPageSelected}
                      onChange={toggleSelectAll}
                      className="rounded border-slate-300 dark:border-white/20 text-[#246bfd] focus:ring-[#246bfd] cursor-pointer"
                      title="Selecionar todos da página"
                    />
                  </th>
                  {renderSortHeader('name', 'Produto')}
                  {renderSortHeader('stock', 'Stock')}
                  {renderSortHeader('minStock', 'Mínimo')}
                  {renderSortHeader('expiry', 'Validade')}
                  {renderSortHeader('status', 'Status')}
                  <th scope="col" className="py-3 px-3 w-10"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/5 text-xs text-slate-800 dark:text-slate-200">
                {paginatedProducts.map((p, index) => {
                  const isSelected = selectedProduct?.id === p.id;
                  const isChecked = selectedIds.has(p.id);
                  const areaStock = getAreaStock(p, selectedArea);
                  const effectiveStatus = calculateEffectiveStatus(areaStock, p.minStock, p);
                  const expiryInfo = getProductExpiryInfo(p);

                  return (
                    <motion.tr
                      key={p.id}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.15, delay: index * 0.02 }}
                      onClick={() => {
                        setSelectedProduct(p);
                        setIsDetailPanelOpen(true);
                      }}
                      className={`relative cursor-pointer group transition-colors ${
                        isSelected
                          ? 'bg-blue-50/70 dark:bg-[#246bfd]/10'
                          : 'hover:bg-slate-50 dark:hover:bg-white/5'
                      }`}
                    >
                      {/* Left selection bar indicator */}
                      {isSelected && (
                        <td className="absolute left-0 top-0 bottom-0 w-1 bg-[#246bfd] p-0 z-10" />
                      )}

                      {/* Multi-selection Checkbox */}
                      <td
                        className="py-3.5 px-4"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleSelect(p.id);
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => {}}
                          className={`rounded border-slate-300 dark:border-white/20 text-[#246bfd] focus:ring-[#246bfd] cursor-pointer transition-opacity ${
                            isChecked ? 'opacity-100' : 'opacity-20 group-hover:opacity-100'
                          }`}
                        />
                      </td>

                      {/* 1. Produto: Image, Name, Category, SKU */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={p.imageUrl}
                            alt={p.name}
                            className="w-10 h-10 rounded-xl object-cover border border-slate-200 dark:border-white/10 shrink-0 shadow-2xs"
                          />
                          <div>
                            <span className="font-bold text-[#121b2e] dark:text-white group-hover:text-[#246bfd] transition-colors block text-[13px]">
                              {p.name}
                            </span>
                            <div className="flex items-center gap-2 mt-0.5">
                              <span className="text-[11px] text-slate-500 font-medium">
                                {p.category}
                              </span>
                              <span className="text-slate-300 dark:text-slate-600">•</span>
                              <span className="text-[10px] font-mono text-slate-400">
                                {p.sku}
                              </span>
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* 2. Stock in selected area */}
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-sm">
                          <span
                            className={
                              effectiveStatus === 'critico'
                                ? 'text-rose-600 dark:text-rose-400 font-black'
                                : effectiveStatus === 'atencao'
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-[#121b2e] dark:text-white'
                            }
                          >
                            {areaStock}
                          </span>{' '}
                          <span className="text-xs text-slate-500 font-normal">{p.unit}</span>
                        </div>
                      </td>

                      {/* 3. Mínimo */}
                      <td className="py-3.5 px-4">
                        <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                          {p.minStock} {p.unit}
                        </span>
                      </td>

                      {/* 4. Validade (with relative tag and pulse if <= 3 days) */}
                      <td className="py-3.5 px-4">
                        <div className="inline-flex items-center gap-1.5">
                          {expiryInfo.isUrgent ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300">
                              <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
                              {expiryInfo.label}
                            </span>
                          ) : (
                            <span className="text-xs text-slate-600 dark:text-slate-400">
                              {expiryInfo.label}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* 5. Status: Normal green, Atenção amber, Crítico red with pulse */}
                      <td className="py-3.5 px-4">
                        {effectiveStatus === 'critico' ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-100 text-rose-800 dark:bg-rose-950/50 dark:text-rose-300 border border-rose-200 dark:border-rose-800/40">
                            <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                            Crítico
                          </span>
                        ) : effectiveStatus === 'atencao' ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300 border border-amber-200 dark:border-amber-800/40">
                            <span className="w-2 h-2 rounded-full bg-amber-500" />
                            Atenção
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/40">
                            <span className="w-2 h-2 rounded-full bg-emerald-500" />
                            Normal
                          </span>
                        )}
                      </td>

                      {/* 6. Action Arrow */}
                      <td className="py-3.5 px-3 text-right">
                        <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-[#246bfd] transition-colors ml-auto" />
                      </td>
                    </motion.tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Table Footer: Dynamic Counter, Pagination, Items Per Page */}
        <div className="px-5 py-3 border-t border-slate-200/80 dark:border-white/10 bg-slate-50/70 dark:bg-white/5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400 shrink-0">
          {/* Dynamic Counter */}
          <div className="flex items-center gap-2">
            <span>
              A mostrar <b>{paginatedProducts.length}</b> de <b>{totalItems}</b> produtos em {selectedArea}
            </span>
          </div>

          {/* Pagination Controls */}
          <div className="flex items-center gap-4">
            {/* Page Size Selector */}
            <div className="flex items-center gap-1.5">
              <span>Linhas por página:</span>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setCurrentPage(1);
                }}
                className="px-2 py-1 bg-white dark:bg-[#121f35] border border-slate-200 dark:border-white/10 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-200 focus:outline-none focus:border-[#246bfd]"
              >
                <option value={6}>6</option>
                <option value={12}>12</option>
                <option value={24}>24</option>
                <option value={50}>50</option>
              </select>
            </div>

            {/* Prev / Pages / Next */}
            <div className="flex items-center gap-1">
              <button
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="p-1 rounded-lg border border-slate-200 dark:border-white/10 hover:bg-white dark:hover:bg-white/10 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                title="Página anterior"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <span className="px-2 font-bold text-slate-700 dark:text-slate-200">
                {currentPage} / {totalPages}
              </span>

              <button
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="p-1 rounded-lg border border-slate-200 dark:border-white/10 hover:bg-white dark:hover:bg-white/10 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                title="Próxima página"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Floating Bulk Actions Bar when 1+ selected */}
        <BulkActionsBar
          selectedIds={selectedIds}
          products={products}
          clearSelection={clearSelection}
          onBulkTransfer={handleBulkTransfer}
          onBulkOrder={handleBulkOrder}
          onBulkWaste={handleBulkWaste}
        />
      </section>

      {/* ======================================================== */}
      {/* 2. RIGHT COLUMN: PRODUCT DETAIL PANEL (~480px) */}
      {/* ======================================================== */}
      {selectedProduct && isDetailPanelOpen && (
        <aside className="w-full xl:w-[480px] shrink-0 xl:relative fixed inset-y-0 right-0 z-40 bg-white dark:bg-[#121f35] shadow-2xl xl:shadow-none h-full animate-in slide-in-from-right-10 duration-200">
          <ProductDetailPanel
            product={selectedProduct}
            onClose={() => setIsDetailPanelOpen(false)}
            onOpenFullDetails={() => setIsFullDetailsModalOpen(true)}
            onOpenReorganize={() => setIsReorganizeModalOpen(true)}
            onOpenEdit={() => setIsEditModalOpen(true)}
            onOpenWaste={() => {
              registerWaste(
                selectedProduct.id,
                1.0,
                selectedProduct.unit,
                'Danificado',
                selectedProduct.pricePerUnit,
                { note: 'Desperdício rápido via Ficha de Produto' }
              );
            }}
            onOpenOrder={() => setIsPurchaseModalOpen(true)}
            onOpenCount={handleQuickCount}
          />
        </aside>
      )}

      {/* Backdrop for screens <1280px when drawer is open */}
      {selectedProduct && isDetailPanelOpen && (
        <div
          onClick={() => setIsDetailPanelOpen(false)}
          className="xl:hidden fixed inset-0 bg-black/40 backdrop-blur-2xs z-30"
        />
      )}

      {/* ======================================================== */}
      {/* 3. MODALS */}
      {/* ======================================================== */}
      <NewProductModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        defaultArea={selectedArea}
      />

      <EditProductModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        product={selectedProduct}
      />

      <ReorganizeStockModal
        isOpen={isReorganizeModalOpen}
        onClose={() => setIsReorganizeModalOpen(false)}
        product={selectedProduct}
      />

      <FullProductDetailModal
        isOpen={isFullDetailsModalOpen}
        onClose={() => setIsFullDetailsModalOpen(false)}
        product={selectedProduct}
      />

      <TransferModal
        isOpen={isTransferModalOpen}
        onClose={() => setIsTransferModalOpen(false)}
        defaultProductId={selectedProduct?.id}
      />

      <PurchaseOrderModal
        isOpen={isPurchaseModalOpen}
        onClose={() => setIsPurchaseModalOpen(false)}
      />
    </div>
  );
};
