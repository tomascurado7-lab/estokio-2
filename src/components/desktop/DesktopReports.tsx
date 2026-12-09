import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  LineChart,
  Line,
  ReferenceLine
} from 'recharts';
import {
  Sliders,
  TrendingUp,
  TrendingDown,
  Sparkles,
  FileDown,
  Share2,
  Calendar,
  Check,
  ChevronRight,
  X,
  DollarSign,
  AlertTriangle,
  Package,
  Clock,
  Copy,
  Send,
  Phone,
  FileText,
  ExternalLink,
  FileSpreadsheet,
  Download,
  Bell,
  CheckCircle2,
  Truck
} from 'lucide-react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

import { useApp } from '../../context/AppContext';
import { useReports, CategoryCostItem } from '../../hooks/useReports';
import { AnimatedNumber } from '../common/AnimatedNumber';
import { GoogleDocsModal } from '../common/GoogleDocsModal';
import { GoogleCalendarModal } from '../common/GoogleCalendarModal';
import { ScheduledReportConfig } from '../mobile/MobileReports';

export const DesktopReports: React.FC = () => {
  const {
    setDesktopView,
    setMobileScreen,
    createTask,
    showToast,
    triggerConfetti,
    products,
    deliveries,
    wasteRecords,
    wastePercentageToday,
    criticalProductsCount
  } = useApp();

  const {
    period,
    setPeriod,
    filters,
    setFilters,
    resetFilters,
    activeFiltersCount,
    currentTotalStockValue,
    variationVsPreviousPeriod,
    stockHistory,
    categoryCosts,
    totalMonthlyCategoryCosts,
    consumptionVsReception,
    wasteTrend,
    top5Products,
    supplierDiscrepancies,
    operationalInsight,
    isLoadingInsight
  } = useReports();

  // Interactive States
  const [selectedCategory, setSelectedCategory] = useState<CategoryCostItem | null>(null);
  const [filterModalOpen, setFilterModalOpen] = useState(false);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [activeDetailsModal, setActiveDetailsModal] = useState<string | null>(null);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [taskCreatedFeedback, setTaskCreatedFeedback] = useState(false);

  // WhatsApp Modal
  const [isWhatsAppModalOpen, setIsWhatsAppModalOpen] = useState(false);
  const [whatsAppPhone, setWhatsAppPhone] = useState('+258 84 990 1200');
  const [copiedWhatsApp, setCopiedWhatsApp] = useState(false);

  // Google Workspace Modals
  const [isGoogleDocsModalOpen, setIsGoogleDocsModalOpen] = useState(false);
  const [isGoogleCalendarModalOpen, setIsGoogleCalendarModalOpen] = useState(false);

  // Schedule Modal
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [isTestingSchedule, setIsTestingSchedule] = useState(false);
  const [scheduleConfig, setScheduleConfig] = useState<ScheduledReportConfig>(() => {
    try {
      const saved = localStorage.getItem('estokio_scheduled_report');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return {
      enabled: true,
      frequency: 'segunda',
      time: '08:00',
      whatsappNumber: '+258 84 990 1200',
      email: 'tomascurado7@gmail.com',
      includePdf: true,
      includeExecutiveSummary: true,
      sendWhatsApp: true,
      sendEmail: true,
      sendNotification: true
    };
  });

  const reportContainerRef = useRef<HTMLDivElement | null>(null);

  const generateVectorPDF = () => {
    const pdf = new jsPDF('p', 'mm', 'a4');
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 14;

    pdf.setFillColor(12, 22, 38);
    pdf.rect(0, 0, pageWidth, 28, 'F');
    pdf.setTextColor(255, 255, 255);
    pdf.setFontSize(15);
    pdf.setFont('helvetica', 'bold');
    pdf.text('ESTOKIO CONTROL ROOM — MAPUTO', margin, 12);

    pdf.setFontSize(8);
    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(142, 163, 191);
    pdf.text('RELATÓRIO FINANCEIRO & OPERACIONAL DE GESTÃO DE STOCK', margin, 18);
    pdf.text(`Restaurante Central · Emitido: ${new Date().toLocaleDateString('pt-PT')} às ${new Date().toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' })}`, margin, 23);

    pdf.setFillColor(36, 107, 253);
    pdf.roundedRect(pageWidth - margin - 34, 8, 34, 12, 2, 2, 'F');
    pdf.setTextColor(255, 255, 255);
    pdf.setFontSize(9);
    pdf.setFont('helvetica', 'bold');
    pdf.text(`${period} DIAS`, pageWidth - margin - 25, 15.5);

    let y = 35;
    const cardWidth = (pageWidth - margin * 2 - 9) / 4;
    const cardHeight = 19;

    const kpis = [
      { label: 'VALOR DO STOCK', val: `${currentTotalStockValue.toLocaleString('pt-PT')} MT`, sub: variationVsPreviousPeriod, color: [36, 107, 253] },
      { label: 'DESPERDÍCIO', val: `${wastePercentageToday}%`, sub: 'Meta < 3,0%', color: [16, 185, 129] },
      { label: 'ITENS CRÍTICOS', val: `${criticalProductsCount} Produtos`, sub: 'Risco de Rutura', color: [244, 63, 94] },
      { label: 'GUIAS RECEÇÃO', val: `${deliveries.length} Entregas`, sub: 'Conferência OK', color: [168, 85, 247] }
    ];

    kpis.forEach((kpi, idx) => {
      const x = margin + idx * (cardWidth + 3);
      pdf.setFillColor(248, 250, 252);
      pdf.setDrawColor(226, 232, 240);
      pdf.roundedRect(x, y, cardWidth, cardHeight, 2, 2, 'FD');

      pdf.setFontSize(6.5);
      pdf.setFont('helvetica', 'bold');
      pdf.setTextColor(100, 116, 139);
      pdf.text(kpi.label, x + 3, y + 4.8);

      pdf.setFontSize(9.5);
      pdf.setTextColor(18, 27, 46);
      pdf.text(kpi.val, x + 3, y + 11);

      pdf.setFontSize(6.5);
      pdf.setTextColor(kpi.color[0], kpi.color[1], kpi.color[2]);
      pdf.text(kpi.sub, x + 3, y + 16);
    });

    y += cardHeight + 7;

    pdf.setFillColor(241, 245, 249);
    pdf.setDrawColor(203, 213, 225);
    pdf.roundedRect(margin, y, pageWidth - margin * 2, 24, 2, 2, 'FD');
    pdf.setFontSize(8);
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(36, 107, 253);
    pdf.text('PARECER EXECUTIVO OPERACIONAL', margin + 4, y + 5.5);
    pdf.setFontSize(7.5);
    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(51, 65, 85);
    const cleanInsight = operationalInsight.replace(/\*\*/g, '');
    const splitInsight = pdf.splitTextToSize(cleanInsight, pageWidth - margin * 2 - 8);
    pdf.text(splitInsight.slice(0, 3), margin + 4, y + 11.5);

    y += 29;
    pdf.setFontSize(9.5);
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(18, 27, 46);
    pdf.text('1. Repartição de Custos por Categoria', margin, y);
    y += 3.5;
    pdf.setFillColor(234, 238, 246);
    pdf.rect(margin, y, pageWidth - margin * 2, 5.5, 'F');
    pdf.setFontSize(7);
    pdf.setTextColor(71, 85, 105);
    pdf.text('CATEGORIA', margin + 3, y + 3.8);
    pdf.text('CUSTO TOTAL (MT)', margin + 70, y + 3.8);
    pdf.text('IMPACTO %', margin + 120, y + 3.8);
    pdf.text('ESTADO', margin + 160, y + 3.8);

    y += 5.5;
    categoryCosts.forEach((cat, idx) => {
      if (idx % 2 === 1) {
        pdf.setFillColor(248, 250, 252);
        pdf.rect(margin, y, pageWidth - margin * 2, 5, 'F');
      }
      pdf.setFontSize(7);
      pdf.setFont('helvetica', 'normal');
      pdf.setTextColor(30, 41, 59);
      pdf.text(cat.name, margin + 3, y + 3.5);
      pdf.text(`${cat.value.toLocaleString('pt-PT')} MT`, margin + 70, y + 3.5);
      pdf.text(`${cat.percentage}%`, margin + 120, y + 3.5);
      pdf.setTextColor(cat.percentage > 35 ? 220 : 16, cat.percentage > 35 ? 38 : 149, cat.percentage > 35 ? 38 : 193);
      pdf.text(cat.percentage > 35 ? 'Consumo Elevado' : 'Equilibrado', margin + 160, y + 3.5);
      y += 5;
    });

    y += 6;
    pdf.setFontSize(9.5);
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(18, 27, 46);
    pdf.text('2. Top 5 Produtos com Maior Consumo', margin, y);
    y += 3.5;
    pdf.setFillColor(234, 238, 246);
    pdf.rect(margin, y, pageWidth - margin * 2, 5.5, 'F');
    pdf.setFontSize(7);
    pdf.setTextColor(71, 85, 105);
    pdf.text('PRODUTO', margin + 3, y + 3.8);
    pdf.text('CATEGORIA', margin + 50, y + 3.8);
    pdf.text('QUANTIDADE', margin + 95, y + 3.8);
    pdf.text('VARIAÇÃO', margin + 130, y + 3.8);
    pdf.text('VALOR (MT)', margin + 165, y + 3.8);

    y += 5.5;
    top5Products.slice(0, 5).forEach((prod, idx) => {
      if (idx % 2 === 1) {
        pdf.setFillColor(248, 250, 252);
        pdf.rect(margin, y, pageWidth - margin * 2, 5, 'F');
      }
      pdf.setFontSize(7);
      pdf.setFont('helvetica', 'normal');
      pdf.setTextColor(30, 41, 59);
      pdf.text(prod.name, margin + 3, y + 3.5);
      pdf.text(prod.category, margin + 50, y + 3.5);
      pdf.text(`${prod.quantity} ${prod.unit}`, margin + 95, y + 3.5);
      pdf.text(prod.variation, margin + 130, y + 3.5);
      pdf.text(`${prod.value.toLocaleString('pt-PT')} MT`, margin + 165, y + 3.5);
      y += 5;
    });

    pdf.setFontSize(7);
    pdf.setTextColor(148, 163, 184);
    pdf.text('ESTOKIO Control Room · Restaurante Central Maputo · Relatório Oficial', margin, pageHeight - 8);
    const fileName = `relatorio-estokio-${period}dias-${new Date().toISOString().slice(0, 10)}.pdf`;
    pdf.save(fileName);
    return fileName;
  };

  const handleExportPDF = async () => {
    setExportMenuOpen(false);
    setIsExportingPdf(true);
    showToast('A gerar relatório executivo em PDF...', 'info');
    try {
      let generatedViaCanvas = false;
      if (reportContainerRef.current) {
        try {
          const canvas = await html2canvas(reportContainerRef.current, {
            scale: 1.5,
            useCORS: true,
            logging: false,
            backgroundColor: '#F4F6FB'
          });
          const imgData = canvas.toDataURL('image/png');
          const pdf = new jsPDF('p', 'mm', 'a4');
          const pdfWidth = pdf.internal.pageSize.getWidth();
          const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
          pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
          pdf.save(`relatorio-estokio-${period}dias-${new Date().toISOString().slice(0, 10)}.pdf`);
          generatedViaCanvas = true;
        } catch (e) {}
      }
      if (!generatedViaCanvas) generateVectorPDF();
      triggerConfetti();
      showToast('Relatório PDF exportado com sucesso!', 'success');
    } catch {
      generateVectorPDF();
      triggerConfetti();
      showToast('Relatório PDF exportado com sucesso!', 'success');
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleExportCSV = () => {
    setExportMenuOpen(false);
    const csvSections: string[] = [
      '"ESTOKIO CONTROL ROOM — RELATÓRIO OPERACIONAL & FINANCEIRO"',
      `"Restaurante:","Restaurante Central Maputo"`,
      `"Período:","${period} Dias"`,
      `"Valor Total do Stock (MT):",${currentTotalStockValue}`,
      '',
      '"--- CUSTOS POR CATEGORIA ---"',
      '"Categoria","Valor (MT)","Impacto %"',
      ...categoryCosts.map((c) => `"${c.name}",${c.value},"${c.percentage}%"`),
      '',
      '"--- INVENTÁRIO ATUAL ---"',
      '"SKU","Nome","Categoria","Stock Atual","Unidade","Preço Unitário (MT)","Local"',
      ...products.map((p) => `"${p.sku}","${p.name}","${p.category}",${p.currentStock},"${p.unit}",${p.pricePerUnit},"${p.location}"`)
    ];
    const blob = new Blob(['\uFEFF' + csvSections.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `relatorio-estokio-${period}dias-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    triggerConfetti();
    showToast('Ficheiro CSV exportado com sucesso!', 'success');
  };

  const getWhatsAppReportText = () => {
    const cleanSummary = operationalInsight.replace(/\*\*/g, '').slice(0, 220);
    return `*Safe Stock - Relatório Operacional (${period} dias)*
*Unidade:* Restaurante Central Maputo
*Data:* ${new Date().toLocaleDateString('pt-PT')}

- *Valor Total do Stock:* ${currentTotalStockValue.toLocaleString('pt-PT')} MT (${variationVsPreviousPeriod})
- *Top Categoria:* ${categoryCosts[0]?.name || 'Carnes'} (${categoryCosts[0]?.percentage || '45'}%)
- *Desperdício:* ${wastePercentageToday}% (Meta: < 3,0%)
- *Receções:* ${deliveries.length} guias conferidas
- *Produtos Críticos:* ${criticalProductsCount} itens

*Resumo Operacional:*
"${cleanSummary}..."`;
  };

  const getGoogleDocFormattedContent = () => {
    return `ESTOKIO CONTROL ROOM — MAPUTO
RELATÓRIO FINANCEIRO & OPERACIONAL DE GESTÃO DE STOCK
Restaurante Central · Emitido a ${new Date().toLocaleDateString('pt-PT')} às ${new Date().toLocaleTimeString('pt-PT')}
Período Analisado: ${period} Dias

============================================================
1. INDICADORES CHAVE DE DESEMPENHO (KPIS)
============================================================
• Valor Total em Stock: ${currentTotalStockValue.toLocaleString('pt-PT')} MT (${variationVsPreviousPeriod})
• Taxa de Desperdício Operacional: ${wastePercentageToday}% (Meta estabelecida: 3.0%)
• Produtos em Risco / Abaixo do Mínimo: ${criticalProductsCount} itens
• Guias de Entrada Processadas: ${deliveries.length} receções conferidas

============================================================
2. PARECER EXECUTIVO OPERACIONAL
============================================================
${operationalInsight.replace(/\*\*/g, '')}

============================================================
3. REPARTIÇÃO DE CUSTOS POR CATEGORIA
============================================================
${categoryCosts.map((c) => `• ${c.name}: ${c.value.toLocaleString('pt-PT')} MT (${c.percentage}%)`).join('\n')}

============================================================
4. REGISTOS RECENTES DE QUEBRAS & DESPERDÍCIO
============================================================
${wasteRecords.slice(0, 8).map((w) => `• ${w.timestamp} | ${w.productName} | ${w.quantity} ${w.unit} | Custo: ${w.cost.toLocaleString('pt-PT')} MT | Motivo: ${w.reason}`).join('\n')}`;
  };

  const handleCopyWhatsAppMessage = async () => {
    try {
      await navigator.clipboard.writeText(getWhatsAppReportText());
      setCopiedWhatsApp(true);
      showToast('Mensagem copiada!', 'success');
      setTimeout(() => setCopiedWhatsApp(false), 2500);
    } catch {
      showToast('Erro ao copiar texto.', 'warning');
    }
  };

  const handleCreatePreventiveTask = async () => {
    await createTask({
      title: `Antecipar encomenda recomendada (${categoryCosts[0]?.name || 'Carnes'})`,
      urgency: 'Alta',
      timeSlot: '11:00 - 12:30',
      assignee: 'Chef Rafael',
      category: 'Compras'
    });
    setTaskCreatedFeedback(true);
    showToast('Tarefa de reposição adicionada ao turno!', 'success');
    setTimeout(() => setTaskCreatedFeedback(false), 3000);
  };

  const handleSaveSchedule = async () => {
    try {
      localStorage.setItem('estokio_scheduled_report', JSON.stringify(scheduleConfig));
      if (scheduleConfig.enabled) {
        await createTask({
          title: `Envio de Relatório Automático (${scheduleConfig.frequency} às ${scheduleConfig.time})`,
          urgency: 'Média',
          timeSlot: scheduleConfig.time,
          assignee: 'Sistema ESTOKIO',
          category: 'Relatórios'
        });
        triggerConfetti();
        showToast('Agendamento automático guardado!', 'success');
      } else {
        showToast('Agendamento desativado.', 'info');
      }
      setIsScheduleModalOpen(false);
    } catch {
      showToast('Erro ao guardar agendamento.', 'error');
    }
  };

  const handleSimulateScheduleDispatch = () => {
    setIsTestingSchedule(true);
    setTimeout(() => {
      setIsTestingSchedule(false);
      generateVectorPDF();
      triggerConfetti();
      showToast('Relatório de teste gerado com sucesso!', 'success');
    }, 800);
  };

  const formatMT = (val: number) => (val >= 1000 ? `${Math.round(val / 1000)}k` : `${val}`);

  const renderInsightText = (text: string) => {
    const parts = text.split(/(\*\*[^*]+\*\*)/g);
    return parts.map((part, idx) =>
      part.startsWith('**') && part.endsWith('**') ? (
        <span key={idx} className="font-bold text-white underline decoration-blue-400 decoration-2 underline-offset-2">
          {part.slice(2, -2)}
        </span>
      ) : (
        <span key={idx}>{part}</span>
      )
    );
  };

  const avgConformityRate = Math.round(
    supplierDiscrepancies.reduce((acc, s) => acc + s.conformityRate, 0) / (supplierDiscrepancies.length || 1)
  );

  return (
    <div className="w-full max-w-[1600px] mx-auto p-4 sm:p-6 lg:p-8 space-y-6 select-none">
      {/* 1. CONTROL ROOM HEADER */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-[#4d5f7b] dark:text-[#8ea3bf] font-medium mb-1">
            <span>Análise Financeira</span>
            <span aria-hidden="true">·</span>
            <span>Restaurante Central Maputo</span>
            {scheduleConfig.enabled && (
              <>
                <span aria-hidden="true">·</span>
                <button
                  onClick={() => setIsScheduleModalOpen(true)}
                  className="text-[#246bfd] dark:text-[#508aff] hover:underline font-semibold cursor-pointer"
                >
                  Agendado ({scheduleConfig.frequency} {scheduleConfig.time})
                </button>
              </>
            )}
          </div>
          <h1 className="text-2xl lg:text-[28px] font-extrabold text-[#121b2e] dark:text-white tracking-tight text-balance">
            Relatórios &amp; Custos Operacionais
          </h1>
        </div>

        {/* Action Toolbar */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Segmented Period Selector */}
          <div className="bg-slate-200/80 dark:bg-white/10 p-1 rounded-xl flex items-center shrink-0">
            {(['7', '30', '90'] as const).map((p) => {
              const active = period === p;
              return (
                <button
                  key={p}
                  onClick={() => setPeriod(p)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                    active
                      ? 'bg-white dark:bg-[#246bfd] text-[#121b2e] dark:text-white shadow-xs'
                      : 'text-[#555e68] dark:text-[#8ea3bf] hover:text-[#121b2e] dark:hover:text-white'
                  }`}
                >
                  {p} dias
                </button>
              );
            })}
          </div>

          {/* Filter Trigger */}
          <button
            onClick={() => setFilterModalOpen(true)}
            className={`px-3.5 py-2 rounded-xl border text-xs font-bold flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeFiltersCount > 0
                ? 'bg-blue-50 border-[#246bfd] text-[#246bfd] dark:bg-blue-950/40 dark:text-blue-300'
                : 'bg-white dark:bg-[#101b2f] border-[#E7ECF3] dark:border-white/10 text-[#121b2e] dark:text-white hover:bg-slate-50 dark:hover:bg-white/5'
            }`}
          >
            <Sliders className="w-4 h-4" />
            <span>Filtros{activeFiltersCount > 0 ? ` (${activeFiltersCount})` : ''}</span>
          </button>

          {/* Google Calendar Sync */}
          <button
            onClick={() => setIsGoogleCalendarModalOpen(true)}
            className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E7ECF3] dark:border-white/10 bg-white dark:bg-[#101b2f] text-[#121b2e] dark:text-white hover:bg-slate-50 dark:hover:bg-white/5 text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <Calendar className="w-4 h-4 text-[#246bfd]" />
            <span>Google Calendar</span>
          </button>

          {/* Export / Share Dropdown */}
          <div className="relative">
            <button
              onClick={() => setExportMenuOpen(!exportMenuOpen)}
              disabled={isExportingPdf}
              className="px-4 py-2 rounded-xl bg-[#246bfd] hover:bg-[#0052d6] text-white text-xs font-bold flex items-center gap-2 whitespace-nowrap shrink-0 shadow-sm shadow-[#246bfd]/25 transition-all cursor-pointer active:scale-95 disabled:opacity-60"
            >
              <FileDown className="w-4 h-4" />
              <span>{isExportingPdf ? 'A gerar PDF...' : 'Exportar & Partilhar'}</span>
            </button>

            <AnimatePresence>
              {exportMenuOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setExportMenuOpen(false)} />
                  <motion.div
                    initial={{ opacity: 0, scale: 0.96, y: -4 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.96, y: -4 }}
                    transition={{ duration: 0.15 }}
                    className="absolute right-0 mt-2 w-64 bg-white dark:bg-[#121f35] rounded-2xl shadow-xl border border-[#E7ECF3] dark:border-white/10 py-2 z-50"
                  >
                    <button
                      onClick={handleExportPDF}
                      className="w-full px-4 py-2.5 text-left text-xs font-semibold text-[#121b2e] dark:text-white hover:bg-slate-50 dark:hover:bg-white/5 flex items-center gap-3 cursor-pointer"
                    >
                      <FileDown className="w-4 h-4 text-rose-500" />
                      <span>Exportar PDF Executivo</span>
                    </button>
                    <button
                      onClick={handleExportCSV}
                      className="w-full px-4 py-2.5 text-left text-xs font-semibold text-[#121b2e] dark:text-white hover:bg-slate-50 dark:hover:bg-white/5 flex items-center gap-3 cursor-pointer"
                    >
                      <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                      <span>Exportar CSV (Excel)</span>
                    </button>
                    <button
                      onClick={() => {
                        setExportMenuOpen(false);
                        setIsGoogleDocsModalOpen(true);
                      }}
                      className="w-full px-4 py-2.5 text-left text-xs font-semibold text-[#121b2e] dark:text-white hover:bg-slate-50 dark:hover:bg-white/5 flex items-center gap-3 cursor-pointer"
                    >
                      <FileText className="w-4 h-4 text-[#246bfd]" />
                      <span>Exportar para Google Docs</span>
                    </button>
                    <button
                      onClick={() => {
                        setExportMenuOpen(false);
                        setIsWhatsAppModalOpen(true);
                      }}
                      className="w-full px-4 py-2.5 text-left text-xs font-semibold text-[#121b2e] dark:text-white hover:bg-slate-50 dark:hover:bg-white/5 flex items-center gap-3 cursor-pointer"
                    >
                      <Share2 className="w-4 h-4 text-emerald-500" />
                      <span>Partilhar por WhatsApp</span>
                    </button>
                    <div className="h-px bg-[#E7ECF3] dark:bg-white/10 my-1.5 mx-3" />
                    <button
                      onClick={() => {
                        setExportMenuOpen(false);
                        setIsGoogleCalendarModalOpen(true);
                      }}
                      className="sm:hidden w-full px-4 py-2.5 text-left text-xs font-semibold text-[#121b2e] dark:text-white hover:bg-slate-50 dark:hover:bg-white/5 flex items-center gap-3 cursor-pointer"
                    >
                      <Calendar className="w-4 h-4 text-[#246bfd]" />
                      <span>Sincronizar no Google Calendar</span>
                    </button>
                    <button
                      onClick={() => {
                        setExportMenuOpen(false);
                        setIsScheduleModalOpen(true);
                      }}
                      className="w-full px-4 py-2.5 text-left text-xs font-semibold text-[#121b2e] dark:text-white hover:bg-slate-50 dark:hover:bg-white/5 flex items-center gap-3 cursor-pointer"
                    >
                      <Clock className="w-4 h-4 text-[#246bfd]" />
                      <span>Agendar Relatório Automático</span>
                    </button>
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Main Content Wrapper for PDF capture */}
      <div ref={reportContainerRef} className="space-y-6">
        {/* 2. TOP 4 KPI STRIP (1 col mobile / 2 col tablet / 4 col desktop) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* KPI 1: Stock Value */}
          <div className="bg-white dark:bg-[#101b2f] rounded-2xl p-5 border border-[#E7ECF3] dark:border-white/10 flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#4d5f7b] dark:text-[#8ea3bf]">Valor do Stock</span>
              <DollarSign className="w-4 h-4 text-[#246bfd]" />
            </div>
            <div className="flex items-baseline gap-1.5 tabular-nums">
              <span className="text-2xl lg:text-3xl font-extrabold text-[#121b2e] dark:text-white">
                <AnimatedNumber value={currentTotalStockValue} />
              </span>
              <span className="text-sm font-bold text-[#246bfd]">MT</span>
            </div>
            <div className="flex items-center gap-1.5 text-xs font-semibold">
              {variationVsPreviousPeriod.startsWith('+') ? (
                <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <TrendingDown className="w-3.5 h-3.5 text-rose-600" />
              )}
              <span className={variationVsPreviousPeriod.startsWith('+') ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}>
                {variationVsPreviousPeriod}
              </span>
            </div>
          </div>

          {/* KPI 2: Waste Rate */}
          <button
            onClick={() => {
              setDesktopView('waste');
              setMobileScreen('waste');
            }}
            className="bg-white dark:bg-[#101b2f] rounded-2xl p-5 border border-[#E7ECF3] dark:border-white/10 flex flex-col justify-between gap-3 text-left hover:border-[#246bfd] transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between w-full">
              <span className="text-xs font-semibold text-[#4d5f7b] dark:text-[#8ea3bf]">Desperdício Hoje</span>
              <AlertTriangle className={`w-4 h-4 ${wastePercentageToday > 3 ? 'text-rose-500' : 'text-emerald-600'}`} />
            </div>
            <div className="flex items-baseline gap-2 tabular-nums">
              <span className="text-2xl lg:text-3xl font-extrabold text-[#121b2e] dark:text-white">
                {wastePercentageToday.toFixed(1)}%
              </span>
              <span className="text-xs font-medium text-[#555e68] dark:text-[#8ea3bf]">Meta &lt; 3,0%</span>
            </div>
            <div className={`text-xs font-semibold ${wastePercentageToday > 3 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
              {wastePercentageToday > 3 ? 'Acima da meta operacional' : 'Dentro do limite controlado'}
            </div>
          </button>

          {/* KPI 3: Critical Products */}
          <button
            onClick={() => {
              setDesktopView('inventory');
              setMobileScreen('stock');
            }}
            className="bg-white dark:bg-[#101b2f] rounded-2xl p-5 border border-[#E7ECF3] dark:border-white/10 flex flex-col justify-between gap-3 text-left hover:border-[#246bfd] transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between w-full">
              <span className="text-xs font-semibold text-[#4d5f7b] dark:text-[#8ea3bf]">Itens Críticos</span>
              <Package className="w-4 h-4 text-rose-500" />
            </div>
            <div className="flex items-baseline gap-2 tabular-nums">
              <span className="text-2xl lg:text-3xl font-extrabold text-[#121b2e] dark:text-white">
                {criticalProductsCount}
              </span>
              <span className="text-xs font-medium text-[#555e68] dark:text-[#8ea3bf]">produtos</span>
            </div>
            <div className="text-xs font-semibold text-rose-600 dark:text-rose-400">
              {criticalProductsCount > 0 ? 'Abaixo do stock mínimo' : 'Sem roturas previstas'}
            </div>
          </button>

          {/* KPI 4: Deliveries & Conformity */}
          <button
            onClick={() => {
              setDesktopView('receptions');
              setMobileScreen('reception');
            }}
            className="bg-white dark:bg-[#101b2f] rounded-2xl p-5 border border-[#E7ECF3] dark:border-white/10 flex flex-col justify-between gap-3 text-left hover:border-[#246bfd] transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between w-full">
              <span className="text-xs font-semibold text-[#4d5f7b] dark:text-[#8ea3bf]">Conformidade Fornecedores</span>
              <Truck className="w-4 h-4 text-[#246bfd]" />
            </div>
            <div className="flex items-baseline gap-2 tabular-nums">
              <span className="text-2xl lg:text-3xl font-extrabold text-[#121b2e] dark:text-white">
                {avgConformityRate}%
              </span>
              <span className="text-xs font-medium text-[#555e68] dark:text-[#8ea3bf]">{deliveries.length} guias</span>
            </div>
            <div className="text-xs font-semibold text-[#246bfd] dark:text-[#508aff]">
              Conferência ativa no hub Maputo
            </div>
          </button>
        </div>

        {/* 3. PRIMARY ANALYTICS ROW: Stock Evolution (8 cols) + Operational Summary (4 cols) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Stock Value Evolution AreaChart */}
          <div className="lg:col-span-8 bg-white dark:bg-[#101b2f] rounded-2xl p-5 lg:p-6 border border-[#E7ECF3] dark:border-white/10 flex flex-col justify-between gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[#121b2e] dark:text-white">
                  Evolução Diária do Valor em Stock (MT)
                </h2>
                <p className="text-xs text-[#4d5f7b] dark:text-[#8ea3bf]">
                  Histórico calculado dos últimos {period} dias · Local: {filters.location}
                </p>
              </div>
              <div className="text-xs text-[#4d5f7b] dark:text-[#8ea3bf] tabular-nums flex items-center gap-3">
                <span>Mín: <strong className="text-[#121b2e] dark:text-white">{Math.min(...stockHistory.map((h) => h.valor)).toLocaleString('pt-PT')} MT</strong></span>
                <span aria-hidden="true">·</span>
                <span>Máx: <strong className="text-[#121b2e] dark:text-white">{Math.max(...stockHistory.map((h) => h.valor)).toLocaleString('pt-PT')} MT</strong></span>
              </div>
            </div>

            <div className="h-64 sm:h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={stockHistory} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                  <defs>
                    <linearGradient id="desktopStockGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#246bfd" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#246bfd" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E7ECF3" opacity={0.5} />
                  <XAxis
                    dataKey="displayDate"
                    stroke="#8ea3bf"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    interval={Math.max(0, Math.floor(stockHistory.length / 6))}
                  />
                  <YAxis stroke="#8ea3bf" fontSize={11} tickLine={false} axisLine={false} tickFormatter={formatMT} />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const data = payload[0].payload;
                        return (
                          <div className="bg-[#121f35] text-white p-3 rounded-xl shadow-xl border border-white/10 text-xs tabular-nums">
                            <p className="text-[11px] text-slate-300 font-semibold">{data.displayDate} ({data.date})</p>
                            <p className="text-sm font-extrabold text-blue-400 mt-0.5">
                              {data.valor.toLocaleString('pt-PT')} MT
                            </p>
                            <p className={`text-[11px] font-bold ${data.variationDaily >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                              {data.variationDaily >= 0 ? `+${data.variationDaily}%` : `${data.variationDaily}%`} diário
                            </p>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="valor"
                    stroke="#246bfd"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#desktopStockGradient)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Operational Analysis Panel */}
          <div className="lg:col-span-4 bg-[#121f35] dark:bg-[#0b1525] rounded-2xl p-6 text-white border border-blue-500/25 flex flex-col justify-between gap-5">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#246bfd] text-white flex items-center justify-center shrink-0">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-white">Analista Operacional</h2>
                    <p className="text-xs text-slate-400">Parecer Automático · {period} Dias</p>
                  </div>
                </div>
              </div>

              <p className="text-sm text-slate-200 leading-relaxed">
                {isLoadingInsight ? 'A calcular indicadores financeiros...' : renderInsightText(operationalInsight)}
              </p>

              <div className="pt-3 border-t border-white/10 space-y-2 text-xs text-slate-300 tabular-nums">
                <div className="flex items-center justify-between">
                  <span>Categoria dominante</span>
                  <span className="font-bold text-white">{categoryCosts[0]?.name} ({categoryCosts[0]?.percentage}%)</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Produto com maior custo</span>
                  <span className="font-bold text-white">{top5Products[0]?.name || '—'}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Quebras registadas</span>
                  <span className="font-bold text-white">{wasteRecords.length} ocorrências</span>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5">
              <button
                onClick={() => {
                  setDesktopView('inventory');
                  setMobileScreen('stock');
                }}
                className="w-full py-2.5 px-4 rounded-xl bg-[#246bfd] hover:bg-blue-500 text-white font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <span>Gerir Inventário Crítico</span>
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                onClick={handleCreatePreventiveTask}
                disabled={taskCreatedFeedback}
                className="w-full py-2.5 px-4 rounded-xl border border-blue-400/30 hover:bg-white/10 text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-70"
              >
                {taskCreatedFeedback ? <Check className="w-4 h-4 text-emerald-400" /> : <Clock className="w-4 h-4" />}
                <span>{taskCreatedFeedback ? 'Tarefa Criada' : 'Criar Tarefa Preventiva'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* 4. SECONDARY ANALYTICS ROW: Category Costs (5 cols) + Consumption vs Reception (7 cols) */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-6 items-stretch">
          {/* Category Cost Breakdown Donut */}
          <div className="lg:col-span-5 bg-white dark:bg-[#101b2f] rounded-2xl p-5 lg:p-6 border border-[#E7ECF3] dark:border-white/10 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-[#121b2e] dark:text-white">Custos por Categoria</h2>
                <p className="text-xs text-[#4d5f7b] dark:text-[#8ea3bf]">Clique numa categoria para detalhar produtos</p>
              </div>
              <span className="text-xs font-bold text-[#246bfd] tabular-nums">
                {totalMonthlyCategoryCosts.toLocaleString('pt-PT')} MT
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 items-center gap-4">
              <div className="h-48 relative flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryCosts}
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={76}
                      paddingAngle={3}
                      dataKey="value"
                      cursor="pointer"
                      onClick={(entry: any) => {
                        const cat = categoryCosts.find((c) => c.name === entry?.name) || (entry?.payload as CategoryCostItem) || categoryCosts[0];
                        setSelectedCategory(cat);
                      }}
                    >
                      {categoryCosts.map((entry, idx) => (
                        <Cell key={`cell-${idx}`} fill={entry.color} stroke="none" />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center tabular-nums">
                  <span className="text-sm font-extrabold text-[#121b2e] dark:text-white">
                    {formatMT(totalMonthlyCategoryCosts)}
                  </span>
                  <span className="text-[11px] font-semibold text-[#246bfd]">MT Total</span>
                </div>
              </div>

              <div className="space-y-1.5">
                {categoryCosts.map((cat) => (
                  <button
                    key={cat.name}
                    onClick={() => setSelectedCategory(cat)}
                    className="w-full flex items-center justify-between p-2 rounded-xl hover:bg-slate-50 dark:hover:bg-white/5 transition-colors text-xs text-left cursor-pointer group tabular-nums"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: cat.color }} />
                      <span className="font-semibold text-[#121b2e] dark:text-white group-hover:text-[#246bfd] truncate">
                        {cat.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="font-bold text-slate-700 dark:text-slate-300">{cat.percentage}%</span>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Consumption vs Reception BarChart */}
          <div className="lg:col-span-7 bg-white dark:bg-[#101b2f] rounded-2xl p-5 lg:p-6 border border-[#E7ECF3] dark:border-white/10 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[#121b2e] dark:text-white">Consumo vs. Receção</h2>
                <p className="text-xs text-[#4d5f7b] dark:text-[#8ea3bf]">Saídas de cozinha/bar vs. Entradas de compras</p>
              </div>
              <div className="flex items-center gap-4 text-xs font-semibold">
                <span className="flex items-center gap-1.5 text-[#4d5f7b] dark:text-[#8ea3bf]">
                  <span className="w-2.5 h-2.5 rounded-sm bg-orange-500 inline-block" /> Saídas
                </span>
                <span className="flex items-center gap-1.5 text-[#4d5f7b] dark:text-[#8ea3bf]">
                  <span className="w-2.5 h-2.5 rounded-sm bg-[#246bfd] inline-block" /> Entradas
                </span>
              </div>
            </div>

            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={consumptionVsReception} margin={{ top: 10, right: 10, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E7ECF3" opacity={0.5} />
                  <XAxis dataKey="day" stroke="#8ea3bf" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="#8ea3bf" fontSize={11} tickLine={false} axisLine={false} tickFormatter={formatMT} />
                  <Tooltip
                    formatter={(val: any, name: any) => [
                      `${Number(val).toLocaleString('pt-PT')} MT`,
                      name === 'saidas' ? 'Consumo (Saídas)' : 'Receção (Entradas)'
                    ]}
                  />
                  <Bar dataKey="saidas" name="saidas" fill="#f97316" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="entradas" name="entradas" fill="#246bfd" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* 5. THIRD ROW: Waste Trend (4 cols) + Top 5 Products (4 cols) + Supplier Conformity Table (4 cols) */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-6 items-stretch">
          {/* Waste Trend vs Tolerance */}
          <div className="lg:col-span-4 bg-white dark:bg-[#101b2f] rounded-2xl p-5 border border-[#E7ECF3] dark:border-white/10 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-[#121b2e] dark:text-white">Desperdício vs. Meta (3,0%)</h2>
                <p className="text-xs text-[#4d5f7b] dark:text-[#8ea3bf]">Taxa diária de quebras</p>
              </div>
              <button
                onClick={() => {
                  setDesktopView('waste');
                  setMobileScreen('waste');
                }}
                className="text-xs font-bold text-[#246bfd] hover:underline cursor-pointer"
              >
                Abrir módulo
              </button>
            </div>

            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={wasteTrend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E7ECF3" opacity={0.5} />
                  <XAxis dataKey="day" stroke="#8ea3bf" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="#8ea3bf" fontSize={11} tickLine={false} axisLine={false} unit="%" />
                  <Tooltip formatter={(val: any) => [`${val}%`, 'Taxa de Quebra']} />
                  <ReferenceLine y={3.0} stroke="#ef4444" strokeDasharray="3 3" />
                  <Line type="monotone" dataKey="taxa" stroke="#f43f5e" strokeWidth={2.5} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Top 5 Products */}
          <div className="lg:col-span-4 bg-white dark:bg-[#101b2f] rounded-2xl p-5 border border-[#E7ECF3] dark:border-white/10 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#121b2e] dark:text-white">Top 5 Produtos em Valor</h2>
              <button
                onClick={() => setActiveDetailsModal('top5')}
                className="text-xs font-bold text-[#246bfd] hover:underline cursor-pointer"
              >
                Detalhes
              </button>
            </div>

            <div className="space-y-3 tabular-nums">
              {top5Products.map((p) => {
                const maxVal = top5Products[0]?.value || 1;
                const barWidth = Math.round((p.value / maxVal) * 100);
                return (
                  <div key={p.id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs gap-2">
                      <span className="font-semibold text-[#121b2e] dark:text-white truncate">{p.name}</span>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-bold text-[#121b2e] dark:text-white">
                          {p.value.toLocaleString('pt-PT')} MT
                        </span>
                        <span className={`text-[11px] font-bold ${p.variation.startsWith('+') ? 'text-rose-500' : 'text-emerald-500'}`}>
                          {p.variation}
                        </span>
                      </div>
                    </div>
                    <div className="w-full bg-slate-100 dark:bg-white/10 h-1.5 rounded-full overflow-hidden">
                      <div className="bg-[#246bfd] h-full rounded-full" style={{ width: `${barWidth}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Supplier Conformity Table */}
          <div className="md:col-span-2 lg:col-span-4 bg-white dark:bg-[#101b2f] rounded-2xl p-5 border border-[#E7ECF3] dark:border-white/10 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#121b2e] dark:text-white">Conformidade por Fornecedor</h2>
              <button
                onClick={() => {
                  setDesktopView('receptions');
                  setMobileScreen('reception');
                }}
                className="text-xs font-bold text-[#246bfd] hover:underline cursor-pointer"
              >
                Ver receções
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs tabular-nums">
                <thead>
                  <tr className="border-b border-[#E7ECF3] dark:border-white/10 text-[#555e68] dark:text-[#8ea3bf]">
                    <th className="py-2 font-semibold">Fornecedor</th>
                    <th className="py-2 font-semibold text-right">Entregas</th>
                    <th className="py-2 font-semibold text-right">Conformidade</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E7ECF3]/60 dark:divide-white/5">
                  {supplierDiscrepancies.map((s) => (
                    <tr key={s.supplier} className="hover:bg-slate-50 dark:hover:bg-white/5">
                      <td className="py-2.5 pr-2">
                        <p className="font-semibold text-[#121b2e] dark:text-white truncate">{s.supplier}</p>
                        <p className="text-[11px] text-[#555e68] dark:text-[#8ea3bf]">{s.discrepanciesCount} discrepâncias</p>
                      </td>
                      <td className="py-2.5 text-right font-medium text-[#4d5f7b] dark:text-slate-300">
                        {s.totalDeliveries}
                      </td>
                      <td className={`py-2.5 text-right font-bold ${
                        s.conformityRate >= 90 ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'
                      }`}>
                        {s.conformityRate}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Category Drilldown Modal */}
      <AnimatePresence>
        {selectedCategory && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div onClick={() => setSelectedCategory(null)} className="fixed inset-0 bg-[#061022]/70 backdrop-blur-xs" />
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="relative w-full max-w-lg bg-white dark:bg-[#121f35] rounded-2xl p-6 shadow-2xl z-10 border border-[#E7ECF3] dark:border-white/10 space-y-4"
            >
              <div className="flex items-center justify-between pb-3 border-b border-[#E7ECF3] dark:border-white/10">
                <div className="flex items-center gap-2.5">
                  <span className="w-3.5 h-3.5 rounded-full" style={{ backgroundColor: selectedCategory.color }} />
                  <div>
                    <h3 className="text-base font-bold text-[#121b2e] dark:text-white">{selectedCategory.name}</h3>
                    <p className="text-xs text-[#4d5f7b] dark:text-[#8ea3bf] tabular-nums">
                      Total: {selectedCategory.value.toLocaleString('pt-PT')} MT · {selectedCategory.percentage}% do stock
                    </p>
                  </div>
                </div>
                <button onClick={() => setSelectedCategory(null)} className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="space-y-2 max-h-80 overflow-y-auto tabular-nums">
                {selectedCategory.topProducts.map((p, idx) => (
                  <div key={p.name} className="p-3 rounded-xl bg-slate-50 dark:bg-white/5 flex items-center justify-between text-xs border border-[#E7ECF3] dark:border-white/5">
                    <span className="font-semibold text-[#121b2e] dark:text-white">
                      {idx + 1}. {p.name}
                    </span>
                    <div className="text-right">
                      <p className="font-bold text-[#121b2e] dark:text-white">{p.value.toLocaleString('pt-PT')} MT</p>
                      <span className={`text-[11px] font-semibold ${p.variation.startsWith('+') ? 'text-rose-500' : 'text-emerald-500'}`}>
                        {p.variation} vs. anterior
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Filter Modal */}
      <AnimatePresence>
        {filterModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div onClick={() => setFilterModalOpen(false)} className="fixed inset-0 bg-[#061022]/70 backdrop-blur-xs" />
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="relative w-full max-w-md bg-white dark:bg-[#121f35] rounded-2xl p-6 shadow-2xl z-10 border border-[#E7ECF3] dark:border-white/10 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-[#121b2e] dark:text-white">Filtros de Relatório</h3>
                {activeFiltersCount > 0 && (
                  <button onClick={resetFilters} className="text-xs font-bold text-rose-500 hover:underline cursor-pointer">
                    Limpar ({activeFiltersCount})
                  </button>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#4d5f7b] dark:text-[#8ea3bf]">Local Operacional</label>
                <div className="grid grid-cols-4 gap-1.5">
                  {(['Todos', 'Cozinha', 'Bar', 'Armazém'] as const).map((loc) => (
                    <button
                      key={loc}
                      onClick={() => setFilters({ ...filters, location: loc })}
                      className={`py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                        filters.location === loc
                          ? 'bg-[#246bfd] text-white border-transparent'
                          : 'bg-slate-50 dark:bg-white/5 border-[#E7ECF3] dark:border-white/10 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {loc}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#4d5f7b] dark:text-[#8ea3bf]">Categoria</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['Todas', 'Carnes', 'Bebidas', 'Legumes', 'Laticínios', 'Outros'] as const).map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setFilters({ ...filters, category: cat })}
                      className={`py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                        filters.category === cat
                          ? 'bg-[#246bfd] text-white border-transparent'
                          : 'bg-slate-50 dark:bg-white/5 border-[#E7ECF3] dark:border-white/10 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#4d5f7b] dark:text-[#8ea3bf]">Fornecedor</label>
                <select
                  value={filters.supplier}
                  onChange={(e) => setFilters({ ...filters, supplier: e.target.value })}
                  className="w-full h-11 px-3 bg-slate-50 dark:bg-white/5 border border-[#E7ECF3] dark:border-white/10 rounded-xl text-xs font-bold text-[#121b2e] dark:text-white outline-none"
                >
                  <option value="Todos">Todos os Fornecedores</option>
                  <option value="Distribuidora Silva">Distribuidora Silva</option>
                  <option value="Lacticínios Sul">Lacticínios Sul</option>
                  <option value="Hortas de Maputo">Hortas de Maputo</option>
                  <option value="Carnes & Mariscos Lda">Carnes &amp; Mariscos Lda</option>
                </select>
              </div>

              <button
                onClick={() => setFilterModalOpen(false)}
                className="w-full py-2.5 bg-[#246bfd] text-white font-bold rounded-xl text-xs hover:bg-blue-600 transition-colors cursor-pointer"
              >
                Aplicar Filtros
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Details Modal */}
      <AnimatePresence>
        {activeDetailsModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div onClick={() => setActiveDetailsModal(null)} className="fixed inset-0 bg-[#061022]/70 backdrop-blur-xs" />
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="relative w-full max-w-md bg-white dark:bg-[#121f35] rounded-2xl p-6 shadow-2xl z-10 border border-[#E7ECF3] dark:border-white/10 space-y-4"
            >
              <div className="flex items-center justify-between border-b border-[#E7ECF3] dark:border-white/10 pb-2">
                <h3 className="text-sm font-bold text-[#121b2e] dark:text-white">Detalhe Top 5 Produtos</h3>
                <button onClick={() => setActiveDetailsModal(null)} className="text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="space-y-2 tabular-nums">
                {top5Products.map((p) => (
                  <div key={p.id} className="flex items-center justify-between text-xs p-2.5 rounded-xl bg-slate-50 dark:bg-white/5">
                    <div>
                      <p className="font-bold text-[#121b2e] dark:text-white">{p.name}</p>
                      <p className="text-[11px] text-[#555e68] dark:text-[#8ea3bf]">{p.category} · {p.quantity} {p.unit}</p>
                    </div>
                    <span className="font-bold text-[#246bfd]">{p.value.toLocaleString('pt-PT')} MT</span>
                  </div>
                ))}
              </div>
              <button
                onClick={() => setActiveDetailsModal(null)}
                className="w-full py-2.5 bg-[#246bfd] text-white text-xs font-bold rounded-xl cursor-pointer"
              >
                Fechar
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* WhatsApp Share Modal */}
      <AnimatePresence>
        {isWhatsAppModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div onClick={() => setIsWhatsAppModalOpen(false)} className="fixed inset-0 bg-[#061022]/75 backdrop-blur-xs" />
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="relative w-full max-w-md bg-white dark:bg-[#121f35] rounded-2xl p-6 shadow-2xl z-10 border border-[#E7ECF3] dark:border-white/10 space-y-4"
            >
              <div className="flex items-center justify-between border-b border-[#E7ECF3] dark:border-white/10 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#25D366]/15 text-[#25D366] flex items-center justify-center">
                    <Share2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-[#121b2e] dark:text-white">Partilhar por WhatsApp</h3>
                    <p className="text-xs text-[#555e68] dark:text-[#8ea3bf]">Relatório operacional ({period} dias)</p>
                  </div>
                </div>
                <button onClick={() => setIsWhatsAppModalOpen(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="tel"
                  value={whatsAppPhone}
                  onChange={(e) => setWhatsAppPhone(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-black/20 border border-[#E7ECF3] dark:border-white/10 rounded-xl text-xs font-semibold text-[#121b2e] dark:text-white"
                />
              </div>

              <div className="rounded-xl p-3.5 bg-[#DCF8C6]/60 dark:bg-[#07362f] border border-emerald-300/40 dark:border-emerald-700/30 font-mono text-[11px] text-[#121b2e] dark:text-emerald-100 whitespace-pre-line">
                {getWhatsAppReportText()}
              </div>

              <div className="flex items-center gap-2">
                <a
                  href={`https://api.whatsapp.com/send?phone=${whatsAppPhone.replace(/[^0-9]/g, '')}&text=${encodeURIComponent(getWhatsAppReportText())}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setIsWhatsAppModalOpen(false)}
                  className="flex-1 py-2.5 bg-[#25D366] hover:bg-[#20bd5a] text-white font-bold rounded-xl text-xs flex items-center justify-center gap-2"
                >
                  <Send className="w-4 h-4" />
                  <span>Abrir WhatsApp</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <button
                  onClick={handleCopyWhatsAppMessage}
                  className="px-4 py-2.5 bg-slate-100 dark:bg-white/5 text-[#121b2e] dark:text-white font-bold rounded-xl text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedWhatsApp ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                  <span>{copiedWhatsApp ? 'Copiado' : 'Copiar'}</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Schedule Automatic Report Modal */}
      <AnimatePresence>
        {isScheduleModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div onClick={() => setIsScheduleModalOpen(false)} className="fixed inset-0 bg-[#061022]/75 backdrop-blur-xs" />
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="relative w-full max-w-md bg-white dark:bg-[#121f35] rounded-2xl p-6 shadow-2xl z-10 border border-[#E7ECF3] dark:border-white/10 space-y-4 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between border-b border-[#E7ECF3] dark:border-white/10 pb-3">
                <h3 className="text-base font-bold text-[#121b2e] dark:text-white">Agendar Relatório Automático</h3>
                <button onClick={() => setIsScheduleModalOpen(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-3 bg-slate-50 dark:bg-white/5 rounded-xl flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-[#121b2e] dark:text-white">
                    {scheduleConfig.enabled ? 'Agendamento Ativo' : 'Agendamento Pausado'}
                  </p>
                  <p className="text-[11px] text-[#555e68] dark:text-[#8ea3bf]">Envio periódico de PDF e resumo</p>
                </div>
                <button
                  type="button"
                  onClick={() => setScheduleConfig((p) => ({ ...p, enabled: !p.enabled }))}
                  className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer ${scheduleConfig.enabled ? 'bg-[#246bfd]' : 'bg-slate-300 dark:bg-slate-700'}`}
                >
                  <div className={`w-5 h-5 rounded-full bg-white transition-transform absolute top-0.5 ${scheduleConfig.enabled ? 'translate-x-5' : 'translate-x-0.5'}`} />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'segunda', label: 'Toda Segunda' },
                  { id: 'sexta', label: 'Toda Sexta' },
                  { id: 'diario', label: 'Diário' },
                  { id: 'mensal', label: 'Mensal' }
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setScheduleConfig((p) => ({ ...p, frequency: f.id as any }))}
                    className={`p-2.5 rounded-xl border text-xs font-bold text-left cursor-pointer ${
                      scheduleConfig.frequency === f.id
                        ? 'bg-blue-50 dark:bg-blue-900/30 border-[#246bfd] text-[#246bfd] dark:text-white'
                        : 'bg-slate-50 dark:bg-white/5 border-[#E7ECF3] dark:border-white/10 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-[#4d5f7b] dark:text-[#8ea3bf] block mb-1">Horário</label>
                  <input
                    type="time"
                    value={scheduleConfig.time}
                    onChange={(e) => setScheduleConfig((p) => ({ ...p, time: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-black/20 border border-[#E7ECF3] dark:border-white/10 rounded-xl text-xs font-semibold text-[#121b2e] dark:text-white"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-[#4d5f7b] dark:text-[#8ea3bf] block mb-1">Email</label>
                  <input
                    type="email"
                    value={scheduleConfig.email}
                    onChange={(e) => setScheduleConfig((p) => ({ ...p, email: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-black/20 border border-[#E7ECF3] dark:border-white/10 rounded-xl text-xs font-semibold text-[#121b2e] dark:text-white"
                  />
                </div>
              </div>

              <div className="space-y-2 pt-2">
                <button
                  onClick={handleSaveSchedule}
                  className="w-full py-2.5 bg-[#246bfd] hover:bg-blue-600 text-white font-bold rounded-xl text-xs cursor-pointer"
                >
                  Guardar Configuração
                </button>
                <button
                  onClick={handleSimulateScheduleDispatch}
                  disabled={isTestingSchedule}
                  className="w-full py-2 bg-slate-100 dark:bg-white/5 text-[#121b2e] dark:text-white font-bold rounded-xl text-xs cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5 text-emerald-500" />
                  <span>{isTestingSchedule ? 'A gerar PDF...' : 'Testar Envio Agora (PDF)'}</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Google Docs & Calendar Modals */}
      <GoogleDocsModal
        isOpen={isGoogleDocsModalOpen}
        onClose={() => setIsGoogleDocsModalOpen(false)}
        defaultTitle={`ESTOKIO - Relatório Operacional Central (${period} Dias)`}
        defaultContent={getGoogleDocFormattedContent()}
      />

      <GoogleCalendarModal
        isOpen={isGoogleCalendarModalOpen}
        onClose={() => setIsGoogleCalendarModalOpen(false)}
        initialEventType="report"
        initialSummary={`Revisão Executiva de Relatório (${period} Dias)`}
        initialDescription={`Revisão de indicadores de desempenho, custos operacionais e inventário do Restaurante Central. Valor total em stock: ${currentTotalStockValue.toLocaleString('pt-PT')} MT.`}
      />
    </div>
  );
};
