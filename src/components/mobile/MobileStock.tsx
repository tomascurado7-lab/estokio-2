import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useApp } from '../../context/AppContext';
import { Product, StockStatus } from '../../types';
import { useInventory, InventoryArea, calculateStockStatus } from '../../hooks/useInventory';
import { ProductCard } from './stock/ProductCard';
import { BarcodeScannerModal } from './stock/BarcodeScannerModal';
import { InventorySortSheet } from './stock/InventorySortSheet';
import { InventoryFiltersSheet } from './stock/InventoryFiltersSheet';
import { RestockOrderModal } from './stock/RestockOrderModal';
import {
  ArrowLeft,
  SlidersHorizontal,
  MoreVertical,
  Search,
  Barcode,
  ArrowUpDown,
  AlertTriangle,
  Download,
  Printer,
  ClipboardList,
  CheckSquare,
  X,
  Plus,
  RefreshCw,
  Package
} from 'lucide-react';

export const MobileStock: React.FC = () => {
  const {
    products,
    setSelectedProduct,
    setMobileScreen,
    adjustProductStock,
    deleteProduct,
    setActiveQuickModal,
    showToast
  } = useApp();

  const {
    selectedArea,
    setSelectedArea,
    searchTerm,
    setSearchTerm,
    sortField,
    setSortField,
    sortDirection,
    setSortDirection,
    filters,
    setFilters,
    activeFiltersCount,
    clearFilters,
    areaProducts,
    filteredProducts,
    itemsNeedingRestock
  } = useInventory(products, 'Cozinha');

  // Modals & Sheets
  const [barcodeModalOpen, setBarcodeModalOpen] = useState(false);
  const [sortSheetOpen, setSortSheetOpen] = useState(false);
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [restockModalOpen, setRestockModalOpen] = useState(false);

  // Multi-select mode
  const [isMultiSelectMode, setIsMultiSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Sort labels map
  const sortLabels = {
    name: 'Nome',
    stock: 'Quantidade',
    status: 'Estado',
    expiry: 'Validade',
    value: 'Valor MT'
  };

  const handleProductClick = (prod: Product) => {
    if (isMultiSelectMode) {
      toggleSelectProduct(prod.id);
      return;
    }
    setSelectedProduct(prod);
    setMobileScreen('product_detail');
  };

  const toggleSelectProduct = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // Export CSV
  const handleExportCSV = () => {
    setMenuOpen(false);
    const headers = ['SKU', 'Nome', 'Categoria', 'Localizacao', 'Stock_Atual', 'Unidade', 'Stock_Minimo', 'Preco_MT', 'Fornecedor', 'Estado'];
    const rows = filteredProducts.map((p) => [
      p.sku,
      `"${p.name}"`,
      `"${p.category}"`,
      `"${p.location}"`,
      p.currentStock,
      p.unit,
      p.minStock,
      p.pricePerUnit,
      `"${p.supplier}"`,
      calculateStockStatus(p.currentStock, p.minStock)
    ]);

    const csvContent = '\uFEFF' + [headers.join(';'), ...rows.map((r) => r.join(';'))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `estokio_inventario_${selectedArea.toLowerCase()}_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Ficheiro CSV do inventário descarregado!', 'success');
  };

  // Print List
  const handlePrint = () => {
    setMenuOpen(false);
    window.print();
  };

  // Start Count
  const handleStartCount = () => {
    setMenuOpen(false);
    setMobileScreen('count_stock');
  };

  // Restock message text for banner
  const firstRestockItem = itemsNeedingRestock[0];
  const restockBannerSub = firstRestockItem
    ? `${firstRestockItem.name} está abaixo do mínimo (${firstRestockItem.minStock} ${firstRestockItem.unit})`
    : 'Todos os níveis de stock estão em conformidade';

  return (
    <div className="w-full pb-32 text-[#121b2e] dark:text-white transition-colors duration-200">
      {/* 1. Header Bar */}
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-[#0c1626]/95 backdrop-blur-md border-b border-[#E7ECF3] dark:border-white/10 px-4 py-3 h-14 flex justify-between items-center">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setMobileScreen('home')}
            aria-label="Voltar para início"
            className="w-9 h-9 flex items-center justify-center rounded-xl text-[#121b2e] dark:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition-colors active:scale-95 cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-[17px] font-bold tracking-tight">Inventário</h1>
        </div>

        {/* Right Header Actions: Filter button & 3-dots Menu */}
        <div className="flex items-center gap-1.5 relative">
          <button
            onClick={() => setFilterSheetOpen(true)}
            aria-label="Filtros"
            className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all cursor-pointer relative ${
              activeFiltersCount > 0
                ? 'bg-[#246bfd] text-white shadow-sm shadow-[#246bfd]/30'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10'
            }`}
          >
            <SlidersHorizontal className="w-4.5 h-4.5" />
            {activeFiltersCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-500 text-white text-[10px] font-extrabold flex items-center justify-center border-2 border-white dark:border-[#0c1626]">
                {activeFiltersCount}
              </span>
            )}
          </button>

          <button
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Opções adicionais"
            className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            <MoreVertical className="w-4.5 h-4.5" />
          </button>

          {/* 3-dots Dropdown Menu */}
          <AnimatePresence>
            {menuOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setMenuOpen(false)}
                />
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: -10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: -10 }}
                  className="absolute right-0 top-11 z-50 w-52 bg-white dark:bg-[#121f35] rounded-2xl shadow-xl border border-slate-200 dark:border-white/10 p-1.5 text-xs text-[#121b2e] dark:text-white"
                >
                  <button
                    onClick={handleExportCSV}
                    className="w-full px-3 py-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-white/10 flex items-center gap-2.5 font-semibold text-left transition-colors cursor-pointer"
                  >
                    <Download className="w-4 h-4 text-[#246bfd]" />
                    <span>Exportar CSV</span>
                  </button>

                  <button
                    onClick={handlePrint}
                    className="w-full px-3 py-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-white/10 flex items-center gap-2.5 font-semibold text-left transition-colors cursor-pointer"
                  >
                    <Printer className="w-4 h-4 text-emerald-600" />
                    <span>Imprimir lista</span>
                  </button>

                  <button
                    onClick={handleStartCount}
                    className="w-full px-3 py-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-white/10 flex items-center gap-2.5 font-semibold text-left transition-colors cursor-pointer"
                  >
                    <ClipboardList className="w-4 h-4 text-indigo-600" />
                    <span>Iniciar contagem</span>
                  </button>

                  <button
                    onClick={() => {
                      setIsMultiSelectMode(!isMultiSelectMode);
                      setSelectedIds([]);
                      setMenuOpen(false);
                    }}
                    className="w-full px-3 py-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-white/10 flex items-center gap-2.5 font-semibold text-left transition-colors cursor-pointer"
                  >
                    <CheckSquare className="w-4 h-4 text-amber-600" />
                    <span>{isMultiSelectMode ? 'Sair da seleção' : 'Selecionar vários'}</span>
                  </button>
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>
      </header>

      {/* Multi-select Header Banner if Active */}
      {isMultiSelectMode && (
        <div className="bg-[#246bfd] text-white px-4 py-2 flex items-center justify-between text-xs sticky top-14 z-20 shadow-md">
          <div className="flex items-center gap-2">
            <span className="font-bold">{selectedIds.length} selecionados</span>
            <button
              onClick={() => {
                if (selectedIds.length === filteredProducts.length) {
                  setSelectedIds([]);
                } else {
                  setSelectedIds(filteredProducts.map((p) => p.id));
                }
              }}
              className="underline text-[11px] opacity-90"
            >
              {selectedIds.length === filteredProducts.length ? 'Desmarcar todos' : 'Selecionar todos'}
            </button>
          </div>

          <div className="flex items-center gap-2">
            {selectedIds.length > 0 && (
              <button
                onClick={() => setRestockModalOpen(true)}
                className="px-2.5 py-1 rounded-lg bg-white text-[#246bfd] font-bold text-[11px] shadow-sm active:scale-95"
              >
                Pedir ({selectedIds.length})
              </button>
            )}
            <button
              onClick={() => {
                setIsMultiSelectMode(false);
                setSelectedIds([]);
              }}
              className="w-6 h-6 rounded-lg bg-white/20 flex items-center justify-center text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="px-4 pt-3 flex flex-col gap-3">
        {/* 2. Realtime Search Bar with Barcode Scanner Icon */}
        <div className="relative flex items-center">
          <Search className="absolute left-3.5 text-[#737687] w-4.5 h-4.5 pointer-events-none" />
          <input
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-white dark:bg-[#121f35] border border-slate-200 dark:border-white/15 rounded-2xl pl-10 pr-11 py-2.5 text-[14px] text-[#121b2e] dark:text-white placeholder:text-[#737687] focus:outline-none focus:border-[#246bfd] shadow-sm transition-all"
            placeholder="Pesquisar produtos..."
            type="text"
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              className="absolute right-10 text-slate-400 hover:text-slate-600 p-1"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <button
            onClick={() => setBarcodeModalOpen(true)}
            aria-label="Escanear Código de Barras"
            className="absolute right-3 text-[#737687] hover:text-[#246bfd] transition-colors p-1 cursor-pointer"
            title="Leitor de Código de Barras"
          >
            <Barcode className="w-5 h-5" />
          </button>
        </div>

        {/* 3. Segmented Tabs: Bar | Cozinha | Armazém with Sliding Blue Indicator */}
        <div className="relative flex bg-slate-100 dark:bg-white/10 p-1 rounded-2xl select-none">
          {(['Bar', 'Cozinha', 'Armazém'] as const).map((area) => {
            const isTabActive = selectedArea === area;
            return (
              <button
                key={area}
                onClick={() => setSelectedArea(area)}
                className={`relative flex-1 py-2 rounded-xl text-xs font-bold transition-colors duration-150 z-10 cursor-pointer ${
                  isTabActive
                    ? 'text-white'
                    : 'text-[#555e68] dark:text-[#8ea3bf] hover:text-[#121b2e]'
                }`}
              >
                {area}
                {isTabActive && (
                  <motion.div
                    layoutId="stockAreaTab"
                    transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                    className="absolute inset-0 bg-[#246bfd] rounded-xl -z-10 shadow-sm"
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* 4. Dynamic Counter Header & "Ordenar por: Nome" Link */}
        <div className="flex items-center justify-between px-1 pt-1">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#555e68] dark:text-[#8ea3bf]">
            STOCK NA {selectedArea.toUpperCase()} • {areaProducts.length} {areaProducts.length === 1 ? 'ITEM' : 'ITENS'}
          </span>

          <button
            onClick={() => setSortSheetOpen(true)}
            className="flex items-center gap-1 text-xs font-bold text-[#246bfd] hover:underline cursor-pointer"
          >
            <span>Ordenar por: {sortLabels[sortField]}</span>
            <ArrowUpDown className="w-3.5 h-3.5 stroke-[2.2]" />
          </button>
        </div>

        {/* Active Filters Summary if any */}
        {activeFiltersCount > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-[11px]">
            <span className="text-slate-500 font-semibold">Filtros:</span>
            {filters.status !== 'todos' && (
              <span className="px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-white/10 font-bold capitalize">
                Estado: {filters.status}
              </span>
            )}
            {filters.category !== 'Todas' && (
              <span className="px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-white/10 font-bold">
                {filters.category}
              </span>
            )}
            {filters.supplier !== 'Todos' && (
              <span className="px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-white/10 font-bold">
                {filters.supplier}
              </span>
            )}
            <button
              onClick={clearFilters}
              className="text-[#246bfd] font-bold underline ml-1 cursor-pointer"
            >
              Limpar todos
            </button>
          </div>
        )}

        {/* 5. Product Cards List (Responsive Grid: 1 col on mobile, 2 cols on tablet, 3 cols on PC) */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          <AnimatePresence mode="popLayout">
            {filteredProducts.length === 0 ? (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="col-span-full py-16 text-center space-y-2 bg-white dark:bg-[#121f35] rounded-3xl p-6 border border-slate-200 dark:border-white/10"
              >
                <Package className="w-10 h-10 text-slate-400 mx-auto" />
                <p className="text-sm font-bold text-[#121b2e] dark:text-white">
                  Nenhum produto encontrado
                </p>
                <p className="text-xs text-[#555e68] dark:text-[#8ea3bf]">
                  Tente alterar os termos da pesquisa ou os filtros ativos.
                </p>
                <button
                  onClick={clearFilters}
                  className="mt-2 px-3 py-1.5 rounded-xl bg-[#246bfd] text-white text-xs font-bold cursor-pointer"
                >
                  Limpar Filtros
                </button>
              </motion.div>
            ) : (
              filteredProducts.map((prod) => (
                <div key={prod.id} className="relative flex items-center gap-2">
                  {/* Multi-select checkbox */}
                  {isMultiSelectMode && (
                    <button
                      onClick={() => toggleSelectProduct(prod.id)}
                      className={`w-6 h-6 rounded-lg flex items-center justify-center transition-all flex-shrink-0 cursor-pointer ${
                        selectedIds.includes(prod.id)
                          ? 'bg-[#246bfd] text-white'
                          : 'border-2 border-slate-300 dark:border-white/20'
                      }`}
                    >
                      {selectedIds.includes(prod.id) && <CheckSquare className="w-4 h-4" />}
                    </button>
                  )}

                  <div className="flex-1 min-w-0">
                    <ProductCard
                      product={prod}
                      onClick={() => handleProductClick(prod)}
                      onAdjustStock={(delta) => adjustProductStock(prod.id, delta)}
                      onEdit={() => {
                        setSelectedProduct(prod);
                        setMobileScreen('product_detail');
                      }}
                      onDelete={() => {
                        if (confirm(`Tem a certeza que deseja remover ${prod.name}?`)) {
                          deleteProduct(prod.id);
                        }
                      }}
                      onQuickIn={() => {
                        setSelectedProduct(prod);
                        setActiveQuickModal('entrada');
                      }}
                    />
                  </div>
                </div>
              ))
            )}
          </AnimatePresence>
        </div>

        {/* 6. Replenishment Banner at List Bottom */}
        {itemsNeedingRestock.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-3.5 bg-blue-50/80 dark:bg-blue-950/30 rounded-2xl border border-blue-200/80 dark:border-blue-900/50 flex items-center justify-between gap-3 shadow-sm"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-[#246bfd]/15 text-[#246bfd] flex items-center justify-center flex-shrink-0">
                <AlertTriangle className="w-5 h-5 stroke-[2.2]" />
              </div>
              <div className="min-w-0">
                <h4 className="text-xs font-bold text-[#121b2e] dark:text-white truncate">
                  {itemsNeedingRestock.length}{' '}
                  {itemsNeedingRestock.length === 1
                    ? 'item precisa de reposição'
                    : 'itens precisam de reposição'}
                </h4>
                <p className="text-[11px] text-[#555e68] dark:text-[#8ea3bf] truncate">
                  {restockBannerSub}
                </p>
              </div>
            </div>

            <button
              onClick={() => setRestockModalOpen(true)}
              className="px-3.5 py-1.5 rounded-xl bg-white dark:bg-[#246bfd] text-[#246bfd] dark:text-white text-xs font-bold shadow-sm active:scale-95 transition-all flex-shrink-0 cursor-pointer hover:bg-slate-50"
            >
              Pedir
            </button>
          </motion.div>
        )}
      </main>

      {/* Barcode Scanner Modal */}
      <BarcodeScannerModal
        isOpen={barcodeModalOpen}
        onClose={() => setBarcodeModalOpen(false)}
        products={products}
        onSelectProduct={(p) => {
          setSelectedProduct(p);
          setMobileScreen('product_detail');
        }}
      />

      {/* Sort Sheet */}
      <InventorySortSheet
        isOpen={sortSheetOpen}
        onClose={() => setSortSheetOpen(false)}
        sortField={sortField}
        onSelectSortField={setSortField}
        sortDirection={sortDirection}
        onToggleSortDirection={() =>
          setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc')
        }
      />

      {/* Filters Sheet */}
      <InventoryFiltersSheet
        isOpen={filterSheetOpen}
        onClose={() => setFilterSheetOpen(false)}
        filters={filters}
        onUpdateFilters={(updates) => setFilters((prev) => ({ ...prev, ...updates }))}
        onClearFilters={clearFilters}
        activeCount={activeFiltersCount}
      />

      {/* Replenishment Order Modal (WhatsApp + Pending Delivery) */}
      <RestockOrderModal
        isOpen={restockModalOpen}
        onClose={() => setRestockModalOpen(false)}
        productsToRestock={
          selectedIds.length > 0
            ? products.filter((p) => selectedIds.includes(p.id))
            : itemsNeedingRestock.length > 0
            ? itemsNeedingRestock
            : products.slice(0, 3)
        }
      />
    </div>
  );
};
