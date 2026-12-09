import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../../context/AppContext';
import { Delivery } from '../../types';
import {
  useReceivingTable,
  ReceivingSortField
} from '../../hooks/useReceivingTable';
import { ReceptionFilterPopover } from './receptions/ReceptionFilterPopover';
import { NewOrderModal } from './receptions/NewOrderModal';
import { ItemChecklistModal } from './receptions/ItemChecklistModal';
import { ActiveConferencePanel } from './receptions/ActiveConferencePanel';
import {
  Search,
  Plus,
  SlidersHorizontal,
  FileDown,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  ChevronLeft,
  ChevronRight,
  Truck,
  CheckCircle2,
  AlertTriangle,
  Clock,
  ExternalLink,
  MessageSquare,
  Repeat,
  Maximize2,
  Columns,
  X,
  Calendar
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { GoogleCalendarModal } from '../common/GoogleCalendarModal';

export const DesktopReceptions: React.FC = () => {
  const { deliveries, confirmDelivery, showToast } = useApp();

  const [selectedDelivery, setSelectedDelivery] = useState<Delivery>(() => {
    return deliveries.find((d) => d.status === 'em_conferencia') || deliveries[0];
  });

  const [isPanelOpen, setIsPanelOpen] = useState(true);
  const [isNewOrderModalOpen, setIsNewOrderModalOpen] = useState(false);
  const [isChecklistModalOpen, setIsChecklistModalOpen] = useState(false);
  const [isGoogleCalendarOpen, setIsGoogleCalendarOpen] = useState(false);
  const [calendarPrefill, setCalendarPrefill] = useState<{
    summary?: string;
    description?: string;
    date?: string;
    eventType?: 'delivery' | 'inventory_audit' | 'report' | 'supplier_meeting';
  }>({});
  const [showColumnToggles, setShowColumnToggles] = useState(false);

  const {
    activeTab,
    setActiveTab,
    tabCounts,
    searchTerm,
    setSearchTerm,
    filters,
    setFilters,
    clearFilters,
    activeFiltersCount,
    availableSuppliers,
    sortField,
    sortDirection,
    handleSort,
    visibleColumns,
    setVisibleColumns,
    totalItems,
    totalPages,
    currentPage,
    setCurrentPage,
    paginatedDeliveries,
    keyboardIndex
  } = useReceivingTable(deliveries, selectedDelivery, (del) => {
    setSelectedDelivery(del);
    setIsPanelOpen(true);
  });

  // Calculate dynamic KPIs
  const todayDeliveries = deliveries.filter(
    (d) => d.date === 'Hoje' || d.date.includes('05/07') || d.status === 'em_conferencia'
  );
  const concludedToday = todayDeliveries.filter((d) => d.status === 'concluida').length;
  const pendingToday = todayDeliveries.filter((d) => d.status !== 'concluida').length;

  const totalAmountInReceiving = deliveries
    .filter((d) => d.status === 'em_conferencia' || d.status === 'agendada' || d.date === 'Hoje')
    .reduce((acc, curr) => acc + curr.totalAmount, 0);

  const severeDiscrepancies = deliveries.filter((d) => d.status === 'com_discrepancia').length;
  const conformityRate =
    deliveries.length > 0
      ? (100 - (severeDiscrepancies / deliveries.length) * 100).toFixed(1)
      : '98.2';

  // Export PDF / CSV
  const handleExportReport = () => {
    const headers = ['Nº Guia', 'Fornecedor', 'Itens', 'Valor (MT)', 'Data/Hora', 'Estado'];
    const rows = deliveries.map((d) => [
      d.guideNumber,
      `"${d.supplier}"`,
      d.itemsCount,
      d.totalAmount,
      `"${d.date} ${d.time}"`,
      d.status
    ]);
    const csvContent =
      'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const link = document.createElement('a');
    link.href = encodeURI(csvContent);
    link.download = `rececoes_estokio_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Relatório de receções exportado para CSV!', 'success');
  };

  // WhatsApp send per row
  const handleSendWhatsAppRow = (del: Delivery) => {
    const msg = `Olá ${del.supplier}, informamos que a receção da guia ${del.guideNumber} (${del.itemsCount} itens) foi processada no ESTOKIO.`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank');
  };

  const renderSortHeader = (field: ReceivingSortField, label: string) => {
    const isSorted = sortField === field;
    return (
      <th
        scope="col"
        onClick={() => handleSort(field)}
        className="py-3 px-4 font-bold text-xs uppercase tracking-wider text-slate-600 dark:text-slate-300 select-none cursor-pointer hover:text-[#246bfd] transition-colors"
      >
        <div className="flex items-center gap-1.5">
          <span>{label}</span>
          {isSorted ? (
            sortDirection === 'asc' ? (
              <ArrowUp className="w-3.5 h-3.5 text-[#246bfd]" />
            ) : (
              <ArrowDown className="w-3.5 h-3.5 text-[#246bfd]" />
            )
          ) : (
            <ArrowUpDown className="w-3.5 h-3.5 opacity-30 hover:opacity-100" />
          )}
        </div>
      </th>
    );
  };

  return (
    <div className="w-full flex flex-col xl:flex-row h-[calc(100vh-64px)] overflow-hidden bg-[#f4f6fa] dark:bg-[#0c1527] relative">
      {/* ======================================================== */}
      {/* 1. PRIMARY COLUMN: TABLE CARD & KPIS */}
      {/* ======================================================== */}
      <section className="flex-1 flex flex-col min-w-0 bg-[#f9f9ff] dark:bg-[#101b2f] border-b xl:border-b-0 xl:border-r border-[#c2c6d8]/40 dark:border-white/10 overflow-y-auto custom-scroll p-4 sm:p-6 lg:p-7 space-y-6">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-[#246bfd]/15 text-[#0052d6] dark:text-[#508aff] font-extrabold tracking-wider uppercase">
                MÓDULO DE ENTRADA
              </span>
              <span className="text-slate-500 dark:text-slate-400 text-xs font-semibold">• Maputo Hub</span>
            </div>
            <h1 className="text-2xl font-black text-[#121b2e] dark:text-white tracking-tight">
              Receções &amp; Compras de Fornecedores
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Registo e conferência de entregas, controlo de guias e discrepâncias
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <ReceptionFilterPopover
              filters={filters}
              setFilters={setFilters}
              suppliers={availableSuppliers}
              activeFiltersCount={activeFiltersCount}
              clearFilters={clearFilters}
            />

            <button
              onClick={handleExportReport}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#121f35] text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5 transition-colors text-xs font-bold shadow-2xs cursor-pointer"
            >
              <FileDown className="w-4 h-4 text-slate-500" />
              <span>Exportar Relatório</span>
            </button>

            <button
              onClick={() => {
                setCalendarPrefill({
                  summary: selectedDelivery ? `Receção: ${selectedDelivery.supplier} (${selectedDelivery.guideNumber})` : 'Receção de Fornecedor - Maputo Hub',
                  description: selectedDelivery ? `Conferência física de mercadorias no Restaurante Central: ${selectedDelivery.items.map(i => `${i.received || i.expected} ${i.unit} ${i.name}`).join(', ')}` : 'Conferência física e verificação de guias de entrega.',
                  eventType: 'delivery',
                });
                setIsGoogleCalendarOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-blue-200 dark:border-blue-900/40 bg-blue-50/70 dark:bg-blue-950/30 text-[#0052d6] dark:text-blue-400 hover:bg-blue-100/60 dark:hover:bg-blue-900/40 transition-colors text-xs font-bold shadow-2xs cursor-pointer"
              title="Sincronizar agenda de receções no Google Calendar"
            >
              <Calendar className="w-4 h-4 text-[#246bfd]" />
              <span>Google Calendar</span>
            </button>

            <button
              onClick={() => setIsNewOrderModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#246bfd] text-white hover:bg-[#0052d6] transition-all text-xs font-bold shadow-md shadow-[#246bfd]/25 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>+ Nova Encomenda / Receção</span>
            </button>
          </div>
        </div>

        {/* 4 Interactive KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* KPI 1: Receções Hoje */}
          <div
            onClick={() => setActiveTab('todas')}
            className="bg-white dark:bg-[#142036] p-4 rounded-2xl border border-slate-200/80 dark:border-white/10 shadow-xs flex flex-col justify-between hover:border-[#246bfd] transition-all cursor-pointer group"
          >
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider">Receções Hoje</span>
              <span className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-white/5 flex items-center justify-center text-[#246bfd]">
                <Clock className="w-4 h-4" />
              </span>
            </div>
            <div>
              <div className="text-2xl font-black text-[#121b2e] dark:text-white">
                3 agendadas
              </div>
              <div className="flex items-center gap-2 mt-1 text-xs">
                <span className="text-[#0052d6] dark:text-[#508aff] font-bold">1 concluída</span>
                <span className="text-slate-400">•</span>
                <span className="text-rose-600 font-bold">2 pendentes</span>
              </div>
            </div>
          </div>

          {/* KPI 2: Valor Total em Receção */}
          <div
            onClick={() => setActiveTab('todas')}
            className="bg-white dark:bg-[#142036] p-4 rounded-2xl border border-slate-200/80 dark:border-white/10 shadow-xs flex flex-col justify-between hover:border-[#246bfd] transition-all cursor-pointer group"
          >
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider">Valor Total em Receção</span>
              <span className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-white/5 flex items-center justify-center text-[#246bfd]">
                <span className="font-mono text-xs font-black">MT</span>
              </span>
            </div>
            <div>
              <div className="text-2xl font-black text-[#121b2e] dark:text-white">
                18.450 MT
              </div>
              <div className="flex items-center gap-1.5 mt-1 text-xs text-slate-500 dark:text-slate-400">
                <span className="w-2 h-2 rounded-full bg-[#246bfd]" />
                <span className="font-semibold">4 faturas associadas</span>
              </div>
            </div>
          </div>

          {/* KPI 3: Taxa de Conformidade */}
          <div
            onClick={() => setFilters((prev) => ({ ...prev, discrepanciesOnly: !prev.discrepanciesOnly }))}
            className="bg-white dark:bg-[#142036] p-4 rounded-2xl border border-slate-200/80 dark:border-white/10 shadow-xs flex flex-col justify-between hover:border-emerald-500 transition-all cursor-pointer group"
          >
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider">Taxa de Conformidade</span>
              <span className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-white/5 flex items-center justify-center text-emerald-600">
                <CheckCircle2 className="w-4 h-4" />
              </span>
            </div>
            <div>
              <div className="text-2xl font-black text-[#121b2e] dark:text-white">
                {conformityRate}%
              </div>
              <div className="flex items-center gap-1.5 mt-1 text-xs text-slate-600 dark:text-slate-300">
                <span className="w-2 h-2 rounded-full bg-[#246bfd]" />
                <span>Sem discrepâncias graves</span>
              </div>
            </div>
          </div>

          {/* KPI 4: Entrega Pendente */}
          <div
            onClick={() => {
              const pending = deliveries.find((d) => d.status === 'em_conferencia');
              if (pending) {
                setSelectedDelivery(pending);
                setIsPanelOpen(true);
              }
            }}
            className="bg-white dark:bg-[#142036] p-4 rounded-2xl border border-slate-200/80 dark:border-white/10 shadow-xs flex flex-col justify-between hover:border-amber-500 transition-all cursor-pointer group"
          >
            <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider">Entrega Pendente</span>
              <span className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-white/5 flex items-center justify-center text-amber-500">
                <Truck className="w-4 h-4" />
              </span>
            </div>
            <div>
              <div className="text-sm font-bold text-[#121b2e] dark:text-white truncate">
                Distribuidora Silva &amp; Lda
              </div>
              <div className="flex items-center gap-1.5 mt-1 text-xs text-slate-500 dark:text-slate-400">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <span>Em trânsito com previsão hoje</span>
              </div>
            </div>
          </div>
        </div>

        {/* Table Container */}
        <div className="bg-white dark:bg-[#142036] rounded-2xl border border-slate-200/80 dark:border-white/10 shadow-xs overflow-hidden">
          {/* Tabs & Search Header */}
          <div className="p-4 border-b border-slate-200/70 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
            {/* Segmented Tabs with Counters and sliding indicator */}
            <div className="inline-flex p-1 bg-slate-100 dark:bg-white/5 rounded-xl border border-slate-200/60 dark:border-white/10 relative">
              {[
                { id: 'todas', label: `Todas (${tabCounts.todas})` },
                { id: 'conferencia', label: `Em Conferência (${tabCounts.conferencia})` },
                { id: 'agendadas', label: `Agendadas (${tabCounts.agendadas})` },
                { id: 'concluidas', label: `Concluídas (${tabCounts.concluidas})` }
              ].map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => {
                      setActiveTab(tab.id as any);
                      setCurrentPage(1);
                    }}
                    className={`relative px-3.5 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer z-10 ${
                      isActive
                        ? 'text-[#246bfd] font-black'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {isActive && (
                      <motion.div
                        layoutId="active-receptions-tab"
                        className="absolute inset-0 bg-white dark:bg-[#101b2f] rounded-lg shadow-sm -z-10"
                        transition={{ type: 'spring', damping: 25, stiffness: 350 }}
                      />
                    )}
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Quick Search and Column Toggles */}
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="Filtrar tabela..."
                  className="pl-8 pr-3 py-1.5 bg-slate-50 dark:bg-[#101b2f] rounded-xl border border-slate-200 dark:border-white/10 text-xs text-[#121b2e] dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#246bfd] w-48 sm:w-60"
                />
              </div>

              {/* Column toggle dropdown */}
              <div className="relative">
                <button
                  onClick={() => setShowColumnToggles(!showColumnToggles)}
                  className="p-1.5 rounded-xl border border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/10 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
                  title="Ajustar colunas visíveis"
                >
                  <Columns className="w-4 h-4" />
                </button>
                {showColumnToggles && (
                  <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-[#16233b] border border-slate-200 dark:border-white/15 rounded-xl shadow-xl z-30 p-2 space-y-1 text-xs">
                    <span className="font-bold text-slate-400 uppercase text-[10px] px-2 block pb-1 border-b">
                      Colunas Visíveis
                    </span>
                    {Object.keys(visibleColumns).map((col) => (
                      <label key={col} className="flex items-center gap-2 px-2 py-1 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={(visibleColumns as any)[col]}
                          onChange={(e) =>
                            setVisibleColumns((prev) => ({ ...prev, [col]: e.target.checked }))
                          }
                          className="rounded text-[#246bfd]"
                        />
                        <span className="capitalize">{col}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[780px]">
              <thead className="bg-slate-100/70 dark:bg-white/5 border-b border-slate-200/80 dark:border-white/10 text-xs">
                <tr>
                  {visibleColumns.guideNumber && renderSortHeader('guideNumber', 'N° Guia / Encomenda')}
                  {visibleColumns.supplier && renderSortHeader('supplier', 'Fornecedor')}
                  {visibleColumns.items && renderSortHeader('itemsCount', 'Itens')}
                  {visibleColumns.totalAmount && renderSortHeader('totalAmount', 'Valor Faturado')}
                  {visibleColumns.date && renderSortHeader('date', 'Data / Hora')}
                  {visibleColumns.status && renderSortHeader('status', 'Estado')}
                  <th scope="col" className="py-3 px-4 font-bold text-xs uppercase tracking-wider text-right">
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/5 text-xs text-[#121b2e] dark:text-slate-200">
                {paginatedDeliveries.map((d, index) => {
                  const isSelected = selectedDelivery?.id === d.id;
                  return (
                    <motion.tr
                      key={d.id}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.15, delay: index * 0.03 }}
                      onClick={() => {
                        setSelectedDelivery(d);
                        setIsPanelOpen(true);
                      }}
                      className={`relative cursor-pointer group transition-colors ${
                        isSelected
                          ? 'bg-blue-50/70 dark:bg-[#246bfd]/10'
                          : 'hover:bg-slate-50 dark:hover:bg-white/5'
                      }`}
                    >
                      {/* Left border indicator */}
                      {isSelected && (
                        <td className="absolute left-0 top-0 bottom-0 w-1 bg-[#246bfd] p-0 z-10" />
                      )}

                      {/* Nº Guia */}
                      {visibleColumns.guideNumber && (
                        <td className="py-3.5 px-4 font-bold text-[#246bfd] font-mono">
                          <div className="flex items-center gap-1.5">
                            <span className="material-symbols-outlined text-[18px]">description</span>
                            <span>{d.guideNumber}</span>
                          </div>
                        </td>
                      )}

                      {/* Fornecedor */}
                      {visibleColumns.supplier && (
                        <td className="py-3.5 px-4">
                          <div className="flex flex-col">
                            <span className="font-bold text-[13px] text-[#121b2e] dark:text-white">
                              {d.supplier}
                            </span>
                            <span className="text-[11px] text-slate-500 font-medium">
                              {d.category}
                            </span>
                          </div>
                        </td>
                      )}

                      {/* Itens */}
                      {visibleColumns.items && (
                        <td className="py-3.5 px-4">
                          <div className="flex flex-col">
                            <span className="font-semibold text-[#121b2e] dark:text-white">
                              {d.itemsCount} itens
                            </span>
                            <span className="text-[11px] text-slate-400 truncate max-w-[170px]">
                              {d.items?.map((it) => it.name).join(', ') || 'Produtos variados'}
                            </span>
                            {d.discrepancyNote && (
                              <span className="text-[10px] font-bold text-rose-600 mt-0.5">
                                {d.discrepancyNote}
                              </span>
                            )}
                          </div>
                        </td>
                      )}

                      {/* Valor Faturado */}
                      {visibleColumns.totalAmount && (
                        <td className="py-3.5 px-4 font-bold text-[13px]">
                          {d.totalAmount.toLocaleString('pt-PT')} MT
                        </td>
                      )}

                      {/* Data / Hora */}
                      {visibleColumns.date && (
                        <td className="py-3.5 px-4 text-slate-600 dark:text-slate-400">
                          <span>{d.date}</span>{' '}
                          <span className="font-bold text-[#121b2e] dark:text-white">{d.time}</span>
                        </td>
                      )}

                      {/* Estado */}
                      {visibleColumns.status && (
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          {d.status === 'em_conferencia' ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-blue-100 text-[#0052d6] dark:bg-blue-900/40 dark:text-[#508aff]">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#246bfd] animate-pulse" />
                              Em conferência
                            </span>
                          ) : d.status === 'concluida' ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Concluída
                            </span>
                          ) : d.status === 'com_discrepancia' ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300">
                              <AlertTriangle className="w-3.5 h-3.5" />
                              Com discrepância
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-slate-300">
                              Agendada
                            </span>
                          )}
                        </td>
                      )}

                      {/* Row Hover Actions */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedDelivery(d);
                              setIsChecklistModalOpen(true);
                            }}
                            className="p-1 rounded-lg text-slate-500 hover:text-[#246bfd] hover:bg-slate-100 dark:hover:bg-white/10"
                            title="Conferir itens da guia"
                          >
                            <span className="material-symbols-outlined text-[16px]">checklist</span>
                          </button>

                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSendWhatsAppRow(d);
                            }}
                            className="p-1 rounded-lg text-slate-500 hover:text-emerald-500 hover:bg-slate-100 dark:hover:bg-white/10"
                            title="Enviar por WhatsApp"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </motion.tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Table Footer with Pagination */}
          <div className="px-5 py-3 border-t border-slate-200/80 dark:border-white/10 bg-slate-50/70 dark:bg-white/5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
            <span>
              A mostrar <b>{paginatedDeliveries.length}</b> de <b>{totalItems}</b> registos ativos
            </span>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-white/10 hover:bg-white dark:hover:bg-white/10 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                Anterior
              </button>

              <span className="px-2 font-bold text-slate-700 dark:text-slate-200">
                {currentPage} de {totalPages}
              </span>

              <button
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-white/10 hover:bg-white dark:hover:bg-white/10 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                Seguinte
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ======================================================== */}
      {/* 2. RIGHT COLUMN: ACTIVE CONFERENCE PANEL (~420px) */}
      {/* ======================================================== */}
      {selectedDelivery && isPanelOpen && (
        <aside className="w-full xl:w-[420px] shrink-0 xl:relative fixed inset-y-0 right-0 z-40 bg-white dark:bg-[#121f35] shadow-2xl xl:shadow-none h-full animate-in slide-in-from-right-10 duration-200">
          <ActiveConferencePanel
            delivery={selectedDelivery}
            onClose={() => setIsPanelOpen(false)}
            onOpenChecklistModal={() => setIsChecklistModalOpen(true)}
          />
        </aside>
      )}

      {/* Backdrop on screens <1280px */}
      {selectedDelivery && isPanelOpen && (
        <div
          onClick={() => setIsPanelOpen(false)}
          className="xl:hidden fixed inset-0 bg-black/40 backdrop-blur-2xs z-30"
        />
      )}

      {/* ======================================================== */}
      {/* 3. MODALS */}
      {/* ======================================================== */}
      <NewOrderModal
        isOpen={isNewOrderModalOpen}
        onClose={() => setIsNewOrderModalOpen(false)}
      />

      <ItemChecklistModal
        isOpen={isChecklistModalOpen}
        onClose={() => setIsChecklistModalOpen(false)}
        delivery={selectedDelivery}
      />

      {/* Google Calendar Integration Modal */}
      <GoogleCalendarModal
        isOpen={isGoogleCalendarOpen}
        onClose={() => setIsGoogleCalendarOpen(false)}
        initialEventType={calendarPrefill.eventType || 'delivery'}
        initialSummary={calendarPrefill.summary || 'Receção de Fornecedor - Maputo Hub'}
        initialDescription={calendarPrefill.description || 'Conferência física e conferência de guia de remessa no Restaurante Central.'}
        initialDate={calendarPrefill.date}
      />
    </div>
  );
};
