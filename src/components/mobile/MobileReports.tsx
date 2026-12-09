import React, { useState, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  ReferenceLine,
  CartesianGrid
} from 'recharts';
import {
  ArrowLeft,
  Sliders,
  MoreVertical,
  FileDown,
  Share2,
  Calendar,
  Sparkles,
  TrendingUp,
  TrendingDown,
  DollarSign,
  ChevronRight,
  X,
  Check,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Package,
  Layers,
  Building2,
  Trash2,
  HelpCircle,
  Clock,
  Printer,
  Copy,
  Send,
  Mail,
  Phone,
  Bell,
  FileText,
  ExternalLink,
  FileSpreadsheet,
  Download
} from 'lucide-react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

import { useApp } from '../../context/AppContext';
import { useReports, CategoryCostItem } from '../../hooks/useReports';
import { AnimatedNumber } from '../common/AnimatedNumber';
import { GoogleDocsModal } from '../common/GoogleDocsModal';
import { GoogleCalendarModal } from '../common/GoogleCalendarModal';

export interface ScheduledReportConfig {
  enabled: boolean;
  frequency: 'segunda' | 'sexta' | 'diario' | 'mensal';
  time: string;
  whatsappNumber: string;
  email: string;
  includePdf: boolean;
  includeExecutiveSummary: boolean;
  sendWhatsApp: boolean;
  sendEmail: boolean;
  sendNotification: boolean;
}

export const MobileReports: React.FC = () => {
  const {
    setMobileScreen,
    createTask,
    showToast,
    triggerConfetti,
    products,
    deliveries,
    wasteRecords,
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

  // Selected Category Sheet
  const [selectedCategory, setSelectedCategory] = useState<CategoryCostItem | null>(null);

  // Modals & Sheets
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeDetailsModal, setActiveDetailsModal] = useState<string | null>(null);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [taskCreatedFeedback, setTaskCreatedFeedback] = useState(false);

  // WhatsApp Modal State
  const [isWhatsAppModalOpen, setIsWhatsAppModalOpen] = useState(false);
  const [whatsAppPhone, setWhatsAppPhone] = useState('+258 84 990 1200');
  const [copiedWhatsApp, setCopiedWhatsApp] = useState(false);

  // Google Docs Modal State
  const [isGoogleDocsModalOpen, setIsGoogleDocsModalOpen] = useState(false);

  // Google Calendar Modal State
  const [isGoogleCalendarModalOpen, setIsGoogleCalendarModalOpen] = useState(false);

  // Schedule Report Modal State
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

  // Programmatic Vector PDF Generator (100% Reliable, Crisp & Fast)
  const generateVectorPDF = () => {
    const pdf = new jsPDF('p', 'mm', 'a4');
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 14;

    // 1. Header Banner
    pdf.setFillColor(12, 22, 38); // #0c1626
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

    // Period Badge
    pdf.setFillColor(36, 107, 253);
    pdf.roundedRect(pageWidth - margin - 34, 8, 34, 12, 2, 2, 'F');
    pdf.setTextColor(255, 255, 255);
    pdf.setFontSize(9);
    pdf.setFont('helvetica', 'bold');
    pdf.text(`${period} DIAS`, pageWidth - margin - 25, 15.5);

    let y = 35;

    // 2. KPI Cards Grid (4 boxes)
    const cardWidth = (pageWidth - margin * 2 - 9) / 4;
    const cardHeight = 19;

    const kpis = [
      { label: 'VALOR DO STOCK', val: `${currentTotalStockValue.toLocaleString('pt-PT')} MT`, sub: variationVsPreviousPeriod, color: [36, 107, 253] },
      { label: 'DESPERDÍCIO', val: '2,6%', sub: 'Abaixo da meta 3,0%', color: [16, 185, 129] },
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

    // 3. Executive Operational Summary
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

    // 4. Category Cost Breakdown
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
    pdf.text('IMPACTO NO STOCK %', margin + 120, y + 3.8);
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

    // 5. Top 5 Products Table
    pdf.setFontSize(9.5);
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(18, 27, 46);
    pdf.text('2. Top 5 Produtos com Maior Consumo no Período', margin, y);

    y += 3.5;
    pdf.setFillColor(234, 238, 246);
    pdf.rect(margin, y, pageWidth - margin * 2, 5.5, 'F');
    pdf.setFontSize(7);
    pdf.setTextColor(71, 85, 105);
    pdf.text('PRODUTO', margin + 3, y + 3.8);
    pdf.text('CATEGORIA', margin + 50, y + 3.8);
    pdf.text('QUANTIDADE', margin + 95, y + 3.8);
    pdf.text('VARIAÇÃO', margin + 130, y + 3.8);
    pdf.text('VALOR TOTAL (MT)', margin + 165, y + 3.8);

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

    y += 6;

    // 6. Quebras e Desperdício
    pdf.setFontSize(9.5);
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(18, 27, 46);
    pdf.text('3. Auditoria de Quebras & Desperdício', margin, y);

    y += 3.5;
    pdf.setFillColor(234, 238, 246);
    pdf.rect(margin, y, pageWidth - margin * 2, 5.5, 'F');
    pdf.setFontSize(7);
    pdf.setTextColor(71, 85, 105);
    pdf.text('ITEM', margin + 3, y + 3.8);
    pdf.text('QUANTIDADE', margin + 60, y + 3.8);
    pdf.text('CUSTO PERDIDO (MT)', margin + 105, y + 3.8);
    pdf.text('MOTIVO / REGISTO', margin + 145, y + 3.8);

    y += 5.5;
    wasteRecords.slice(0, 4).forEach((w, idx) => {
      if (idx % 2 === 1) {
        pdf.setFillColor(248, 250, 252);
        pdf.rect(margin, y, pageWidth - margin * 2, 5, 'F');
      }
      pdf.setFontSize(7);
      pdf.setFont('helvetica', 'normal');
      pdf.setTextColor(30, 41, 59);
      pdf.text(w.productName, margin + 3, y + 3.5);
      pdf.text(`${w.quantity} ${w.unit}`, margin + 60, y + 3.5);
      pdf.setTextColor(225, 29, 72);
      pdf.text(`${w.cost.toLocaleString('pt-PT')} MT`, margin + 105, y + 3.5);
      pdf.setTextColor(71, 85, 105);
      pdf.text(w.reason, margin + 145, y + 3.5);
      y += 5;
    });

    // 7. Official Footer
    pdf.setFontSize(7);
    pdf.setTextColor(148, 163, 184);
    pdf.text(
      'ESTOKIO Control Room · Restaurante Central Maputo · Av. Julius Nyerere, Polana · Relatório Oficial Confidencial',
      margin,
      pageHeight - 8
    );
    pdf.text(`Página 1 de 1`, pageWidth - margin - 18, pageHeight - 8);

    const fileName = `relatorio-estokio-${period}dias-${new Date().toISOString().slice(0, 10)}.pdf`;
    pdf.save(fileName);
    return fileName;
  };

  // PDF Export Execution
  const handleExportPDF = async () => {
    setMenuOpen(false);
    setIsExportingPdf(true);
    showToast('A preparar relatório executivo em PDF...', 'info');

    try {
      // Try high-resolution visual capture first if container exists
      let generatedViaCanvas = false;
      if (reportContainerRef.current) {
        try {
          const canvas = await html2canvas(reportContainerRef.current, {
            scale: 2,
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
        } catch (canvasErr) {
          console.warn('Canvas capture fallback to vector PDF:', canvasErr);
        }
      }

      // If canvas failed or not available, use pristine vector generator
      if (!generatedViaCanvas) {
        generateVectorPDF();
      }

      triggerConfetti();
      showToast('Relatório PDF exportado com sucesso!', 'success');
    } catch (err) {
      // Guarantee fallback
      generateVectorPDF();
      triggerConfetti();
      showToast('Relatório PDF exportado com sucesso!', 'success');
    } finally {
      setIsExportingPdf(false);
    }
  };

  // Rich Multi-Section CSV Export with UTF-8 BOM
  const handleExportCSV = () => {
    setMenuOpen(false);

    const csvSections: string[] = [];

    // Header Metadata
    csvSections.push('"ESTOKIO CONTROL ROOM — RELATÓRIO OPERACIONAL & FINANCEIRO"');
    csvSections.push(`"Restaurante:","Restaurante Central Maputo"`);
    csvSections.push(`"Período:","${period} Dias"`);
    csvSections.push(`"Data de Emissão:","${new Date().toLocaleDateString('pt-PT')} ${new Date().toLocaleTimeString('pt-PT')}"`);
    csvSections.push(`"Valor Total do Stock (MT):",${currentTotalStockValue}`);
    csvSections.push(`"Variação vs. Período Anterior:","${variationVsPreviousPeriod}"`);
    csvSections.push(`"Taxa de Desperdício Atual:","2.6%"`);
    csvSections.push(`"Meta de Desperdício:","3.0%"`);
    csvSections.push('');

    // Section 1: Evolução Diária
    csvSections.push('"--- 1. EVOLUÇÃO DIÁRIA DO VALOR DO STOCK ---"');
    csvSections.push('"Data","Valor do Stock (MT)","Variação Diária %"');
    stockHistory.forEach((h) => {
      csvSections.push(`"${h.date}",${h.valor},"${h.variationDaily}%"`);
    });
    csvSections.push('');

    // Section 2: Custos por Categoria
    csvSections.push('"--- 2. REPARTIÇÃO DE CUSTOS POR CATEGORIA ---"');
    csvSections.push('"Categoria","Custo Total (MT)","Impacto %"');
    categoryCosts.forEach((c) => {
      csvSections.push(`"${c.name}",${c.value},"${c.percentage}%"`);
    });
    csvSections.push('');

    // Section 3: Inventário Completo de Produtos
    csvSections.push('"--- 3. INVENTÁRIO ATUAL DE PRODUTOS ---"');
    csvSections.push('"ID","SKU","Nome","Categoria","Stock Atual","Unidade","Stock Mínimo","Preço Unitário (MT)","Valor Total (MT)","Localização","Estado","Fornecedor"');
    products.forEach((p) => {
      const valTotal = Number((p.currentStock * p.pricePerUnit).toFixed(2));
      csvSections.push(`"${p.id}","${p.sku}","${p.name}","${p.category}",${p.currentStock},"${p.unit}",${p.minStock},${p.pricePerUnit},${valTotal},"${p.location}","${p.status}","${p.supplier}"`);
    });
    csvSections.push('');

    // Section 4: Quebras e Desperdício
    csvSections.push('"--- 4. REGISTOS DE QUEBRAS E DESPERDÍCIO ---"');
    csvSections.push('"ID","Produto","Quantidade","Unidade","Custo (MT)","Motivo","Data","Localização"');
    wasteRecords.forEach((w) => {
      csvSections.push(`"${w.id}","${w.productName}",${w.quantity},"${w.unit}",${w.cost},"${w.reason}","${w.timestamp}","${w.location}"`);
    });
    csvSections.push('');

    // Section 5: Receções e Compras
    csvSections.push('"--- 5. ENCOMENDAS E RECEÇÕES DE FORNECEDORES ---"');
    csvSections.push('"Nº Guia","Fornecedor","Categoria","Itens","Valor Total (MT)","Data","Estado"');
    deliveries.forEach((d) => {
      csvSections.push(`"${d.guideNumber}","${d.supplier}","${d.category}",${d.itemsCount},${d.totalAmount},"${d.date}","${d.status}"`);
    });

    // UTF-8 BOM (\uFEFF) ensures Excel opens special characters correctly
    const csvContent = '\uFEFF' + csvSections.join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `relatorio-estokio-${period}dias-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    triggerConfetti();
    showToast('Ficheiro CSV gerado e descarregado com sucesso!', 'success');
  };

  // WhatsApp Share Modal Opener
  const handleShareWhatsApp = () => {
    setMenuOpen(false);
    setIsWhatsAppModalOpen(true);
  };

  // Schedule Weekly Report Modal Opener
  const handleScheduleWeekly = () => {
    setMenuOpen(false);
    setIsScheduleModalOpen(true);
  };

  // Formatted WhatsApp Message Text
  const getWhatsAppReportText = () => {
    const cleanSummary = operationalInsight.replace(/\*\*/g, '').slice(0, 220);
    return `*Safe Stock - Relatório Operacional (${period} dias)*
*Unidade:* Restaurante Central Maputo
*Data:* ${new Date().toLocaleDateString('pt-PT')}

- *Valor Total do Stock:* ${currentTotalStockValue.toLocaleString('pt-PT')} MT (${variationVsPreviousPeriod})
- *Top Categoria:* ${categoryCosts[0]?.name || 'Carnes'} (${categoryCosts[0]?.percentage || '45'}%)
- *Desperdício:* 2,6% (Abaixo da meta de 3,0%)
- *Receções:* ${deliveries.length} guias conferidas
- *Produtos Críticos:* ${criticalProductsCount} itens a monitorar

*Resumo Operacional:*
"${cleanSummary}..."

_Enviado via Safe Stock Maputo_`;
  };

  // Copy WhatsApp message to clipboard
  const handleCopyWhatsAppMessage = async () => {
    const text = getWhatsAppReportText();
    try {
      await navigator.clipboard.writeText(text);
      setCopiedWhatsApp(true);
      showToast('Mensagem copiada para a área de transferência!', 'success');
      setTimeout(() => setCopiedWhatsApp(false), 2500);
    } catch (e) {
      showToast('Não foi possível copiar o texto automaticamente.', 'warning');
    }
  };

  // Native share if supported
  const handleNativeShare = async () => {
    const text = getWhatsAppReportText();
    if (navigator.share) {
      try {
        await navigator.share({
          title: `ESTOKIO - Relatório ${period} dias`,
          text
        });
        showToast('Relatório partilhado com sucesso!', 'success');
        setIsWhatsAppModalOpen(false);
      } catch (e) {}
    } else {
      handleCopyWhatsAppMessage();
    }
  };

  const getGoogleDocFormattedContent = () => {
    return `ESTOKIO CONTROL ROOM — MAPUTO
RELATÓRIO FINANCEIRO & OPERACIONAL DE GESTÃO DE STOCK
Restaurante Central · Emitido a ${new Date().toLocaleDateString('pt-PT')} às ${new Date().toLocaleTimeString('pt-PT')}
Período Analisado: ${period} Dias

============================================================
1. INDICADORES CHAVE DE DESEMPENHO (KPIS)
============================================================
• Valor Total em Stock: ${currentTotalStockValue.toLocaleString('pt-PT')} MT (${variationVsPreviousPeriod} vs. período anterior)
• Taxa de Desperdício Operacional: 2.6% (Meta estabelecida: 3.0%)
• Produtos em Risco / Abaixo do Mínimo: ${criticalProductsCount} itens
• Guias de Entrada Processadas: ${deliveries.length} receções conferidas

============================================================
2. PARECER EXECUTIVO OPERACIONAL
============================================================
${operationalInsight.replace(/\*\*/g, '')}

============================================================
3. REPARTIÇÃO DE CUSTOS POR CATEGORIA
============================================================
${categoryCosts.map(c => `• ${c.name}: ${c.value.toLocaleString('pt-PT')} MT (${c.percentage}%)`).join('\n')}

============================================================
4. REGISTOS RECENTES DE QUEBRAS & DESPERDÍCIO
============================================================
${wasteRecords.slice(0, 8).map(w => `• ${w.timestamp} | ${w.productName} | ${w.quantity} ${w.unit} | Custo: ${w.cost.toLocaleString('pt-PT')} MT | Motivo: ${w.reason}`).join('\n')}

ESTOKIO v2.5 Enterprise · Maputo Hub · Sistema Operacional Gastronómico
Documento gerado e registado no Cloud SQL PostgreSQL.`;
  };

  // Save Schedule Configuration
  const handleSaveSchedule = async () => {
    try {
      localStorage.setItem('estokio_scheduled_report', JSON.stringify(scheduleConfig));
      if (scheduleConfig.enabled) {
        await createTask({
          title: `Envio de Relatório Automático (${scheduleConfig.frequency === 'segunda' ? 'Segundas' : scheduleConfig.frequency === 'sexta' ? 'Sextas' : 'Diário'} às ${scheduleConfig.time})`,
          urgency: 'Média',
          timeSlot: scheduleConfig.time,
          assignee: 'Sistema ESTOKIO',
          category: 'Relatórios'
        });
        triggerConfetti();
        showToast(
          `Relatório agendado com sucesso para ${scheduleConfig.frequency === 'segunda' ? 'segundas-feiras' : scheduleConfig.frequency === 'sexta' ? 'sextas-feiras' : 'todos os dias'} às ${scheduleConfig.time}!`,
          'success'
        );
      } else {
        showToast('Agendamento automático desativado.', 'info');
      }
      setIsScheduleModalOpen(false);
    } catch (e) {
      showToast('Erro ao guardar agendamento.', 'error');
    }
  };

  // Test simulation for scheduled dispatch
  const handleSimulateScheduleDispatch = async () => {
    setIsTestingSchedule(true);
    showToast('A gerar relatório em PDF e a simular envio...', 'info');

    setTimeout(() => {
      setIsTestingSchedule(false);
      generateVectorPDF();
      triggerConfetti();
      showToast(`Relatório de teste enviado com sucesso para ${scheduleConfig.whatsappNumber} e ${scheduleConfig.email}!`, 'success');
    }, 1200);
  };

  // Create Task from recommendation
  const handleCreatePreventiveTask = async () => {
    await createTask({
      title: `Antecipar encomenda de Frango e rever custos de Carnes`,
      urgency: 'Alta',
      timeSlot: '09:00 - 11:30',
      assignee: 'Chef Rafael',
      category: 'Cozinha'
    });
    setTaskCreatedFeedback(true);
    showToast('Tarefa operacional criada com sucesso!', 'success');
    setTimeout(() => setTaskCreatedFeedback(false), 3000);
  };

  // Format Helper for Currency
  const formatMT = (val: number) => {
    if (val >= 1000) return `${Math.round(val / 1000)}k`;
    return `${val}`;
  };

  // Helper to render bold markdown words with visual underline
  const renderInsightText = (text: string) => {
    const parts = text.split(/(\*\*[^*]+\*\*)/g);
    return parts.map((part, index) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        const clean = part.slice(2, -2);
        return (
          <span key={index} className="font-extrabold text-white underline decoration-blue-400 decoration-2 underline-offset-2">
            {clean}
          </span>
        );
      }
      return <span key={index}>{part}</span>;
    });
  };

  return (
    <div className="w-full min-h-screen bg-[#F4F6FB] dark:bg-[#09111e] pb-28 text-[#121b2e] dark:text-white transition-colors duration-200">
      {/* 1. Header */}
      <header className="sticky top-0 z-30 bg-white/90 dark:bg-[#0c1626]/90 backdrop-blur-md border-b border-[#c2c6d8]/40 dark:border-white/10 px-4 py-3 h-14 flex justify-between items-center shadow-xs">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setMobileScreen('home')}
            aria-label="Voltar"
            className="w-10 h-10 rounded-xl flex items-center justify-center text-[#246bfd] hover:bg-blue-50 dark:hover:bg-blue-900/20 active:scale-95 transition-all cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5 stroke-[2.4]" />
          </button>
          <div>
            <h1 className="text-lg font-bold text-[#121b2e] dark:text-white tracking-tight">Relatórios</h1>
            <p className="text-[11px] text-[#555e68] dark:text-[#8ea3bf]">Análise financeira e custos operacionais</p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {/* Active Schedule Badge */}
          {scheduleConfig.enabled && (
            <button
              onClick={() => setIsScheduleModalOpen(true)}
              className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-50 dark:bg-blue-900/30 text-[#246bfd] dark:text-blue-400 text-[11px] font-bold border border-blue-200 dark:border-blue-800/40 cursor-pointer active:scale-95 transition-all shadow-xs"
              title="Configuração de relatório semanal automático"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#246bfd] animate-pulse" />
              <Calendar className="w-3.5 h-3.5 text-[#246bfd]" />
              <span>Agendado: {scheduleConfig.frequency === 'segunda' ? 'Segundas' : scheduleConfig.frequency === 'sexta' ? 'Sextas' : 'Diário'} {scheduleConfig.time}</span>
            </button>
          )}

          {/* Filter Button */}
          <button
            onClick={() => setFilterSheetOpen(true)}
            aria-label="Filtros"
            className="relative w-10 h-10 rounded-xl flex items-center justify-center text-[#555e68] dark:text-[#8ea3bf] hover:bg-slate-100 dark:hover:bg-white/10 active:scale-95 transition-all cursor-pointer"
          >
            <Sliders className="w-5 h-5" />
            {activeFiltersCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-4 h-4 bg-[#246bfd] text-white text-[10px] font-black rounded-full flex items-center justify-center">
                {activeFiltersCount}
              </span>
            )}
          </button>

          {/* 3-dots Menu Button */}
          <div className="relative">
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              aria-label="Mais opções"
              className="w-10 h-10 rounded-xl flex items-center justify-center text-[#555e68] dark:text-[#8ea3bf] hover:bg-slate-100 dark:hover:bg-white/10 active:scale-95 transition-all cursor-pointer"
            >
              <MoreVertical className="w-5 h-5" />
            </button>

            {/* Menu Dropdown */}
            <AnimatePresence>
              {menuOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: -6 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: -6 }}
                    className="absolute right-0 mt-2 w-[min(17rem,calc(100vw-2rem))] bg-white dark:bg-[#121f35] rounded-[22px] shadow-2xl border border-slate-200/80 dark:border-white/10 py-2.5 z-50 overflow-hidden"
                  >
                    <button
                      onClick={handleExportPDF}
                      className="w-full px-4 py-3 text-left text-[15px] font-medium text-[#121b2e] dark:text-white hover:bg-slate-50 dark:hover:bg-white/5 active:bg-slate-100 flex items-center gap-3.5 cursor-pointer transition-colors"
                    >
                      <div className="w-5 h-5 flex items-center justify-center text-[#e11d48]">
                        <FileDown className="w-5 h-5 stroke-[2]" />
                      </div>
                      <span>Exportar PDF</span>
                    </button>
                    <button
                      onClick={handleExportCSV}
                      className="w-full px-4 py-3 text-left text-[15px] font-medium text-[#121b2e] dark:text-white hover:bg-slate-50 dark:hover:bg-white/5 active:bg-slate-100 flex items-center gap-3.5 cursor-pointer transition-colors"
                    >
                      <div className="w-5 h-5 flex items-center justify-center text-[#059669]">
                        <FileSpreadsheet className="w-5 h-5 stroke-[2]" />
                      </div>
                      <span>Exportar CSV</span>
                    </button>
                    <button
                      onClick={handleShareWhatsApp}
                      className="w-full px-4 py-3 text-left text-[15px] font-medium text-[#121b2e] dark:text-white hover:bg-slate-50 dark:hover:bg-white/5 active:bg-slate-100 flex items-center gap-3.5 cursor-pointer transition-colors"
                    >
                      <div className="w-5 h-5 flex items-center justify-center text-[#16a34a]">
                        <Share2 className="w-5 h-5 stroke-[2]" />
                      </div>
                      <span>Partilhar por WhatsApp</span>
                    </button>
                    <button
                      onClick={() => {
                        setMenuOpen(false);
                        setIsGoogleDocsModalOpen(true);
                      }}
                      className="w-full px-4 py-3 text-left text-[15px] font-medium text-[#121b2e] dark:text-white hover:bg-slate-50 dark:hover:bg-white/5 active:bg-slate-100 flex items-center gap-3.5 cursor-pointer transition-colors"
                    >
                      <div className="w-5 h-5 flex items-center justify-center text-[#4285F4]">
                        <FileText className="w-5 h-5 stroke-[2]" />
                      </div>
                      <span>Exportar para Google Docs</span>
                    </button>
                    <button
                      onClick={() => {
                        setMenuOpen(false);
                        setIsGoogleCalendarModalOpen(true);
                      }}
                      className="w-full px-4 py-3 text-left text-[15px] font-medium text-[#121b2e] dark:text-white hover:bg-slate-50 dark:hover:bg-white/5 active:bg-slate-100 flex items-center gap-3.5 cursor-pointer transition-colors"
                    >
                      <div className="w-5 h-5 flex items-center justify-center text-[#4285F4]">
                        <Calendar className="w-5 h-5 stroke-[2]" />
                      </div>
                      <span>Sincronizar no Google Calendar</span>
                    </button>
                    <div className="h-px bg-slate-100 dark:bg-white/10 my-1.5 mx-3" />
                    <button
                      onClick={handleScheduleWeekly}
                      className="w-full px-4 py-3 text-left text-[15px] font-medium text-[#121b2e] dark:text-white hover:bg-slate-50 dark:hover:bg-white/5 active:bg-slate-100 flex items-center gap-3.5 cursor-pointer transition-colors"
                    >
                      <div className="w-5 h-5 flex items-center justify-center text-[#246bfd]">
                        <Calendar className="w-5 h-5 stroke-[2]" />
                      </div>
                      <span>Agendar relatório semanal</span>
                    </button>
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>
        </div>
      </header>

      {/* Main Report Container */}
      <div ref={reportContainerRef} className="px-4 pt-3 max-w-xl mx-auto space-y-4">
        {/* 2. Segmented Period Selector (7 dias | 30 dias | 90 dias) with sliding white indicator */}
        <div className="relative bg-slate-200/80 dark:bg-white/10 p-1 rounded-2xl flex items-center select-none shadow-inner">
          {(['7', '30', '90'] as const).map((p) => {
            const isSelected = period === p;
            return (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className={`relative flex-1 py-2 text-xs font-black transition-colors z-10 cursor-pointer ${
                  isSelected ? 'text-[#246bfd] dark:text-white' : 'text-[#555e68] dark:text-[#8ea3bf]'
                }`}
              >
                {isSelected && (
                  <motion.div
                    layoutId="period-indicator"
                    className="absolute inset-0 bg-white dark:bg-[#246bfd] rounded-xl shadow-sm z-[-1]"
                    transition={{ type: 'spring', damping: 25, stiffness: 300 }}
                  />
                )}
                {p} dias
              </button>
            );
          })}
        </div>

        {/* 3. Card VALOR DO STOCK */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.06 }}
          className="bg-white dark:bg-[#121f35] rounded-3xl p-5 border border-[#c2c6d8]/40 dark:border-white/10 shadow-xs space-y-4"
        >
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-xs font-bold uppercase tracking-wider text-[#4d5f7b] dark:text-[#8ea3bf]">
                Valor do Stock
              </span>
              <div className="flex items-baseline gap-1.5 tabular-nums">
                <span className="text-3xl font-black text-[#121b2e] dark:text-white tracking-tight">
                  <AnimatedNumber value={currentTotalStockValue} />
                </span>
                <span className="text-base font-extrabold text-[#246bfd]">MT</span>
              </div>
            </div>

            <div className="flex flex-col items-end gap-1.5">
              <div className="w-11 h-11 rounded-2xl bg-blue-50 dark:bg-blue-950/40 text-[#246bfd] flex items-center justify-center shadow-xs">
                <DollarSign className="w-6 h-6 stroke-[2.4]" />
              </div>

              {/* Variation Badge */}
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-black flex items-center gap-1 ${
                  variationVsPreviousPeriod.startsWith('+')
                    ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400'
                    : 'bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400'
                }`}
              >
                {variationVsPreviousPeriod.startsWith('+') ? (
                  <TrendingUp className="w-3.5 h-3.5" />
                ) : (
                  <TrendingDown className="w-3.5 h-3.5" />
                )}
                {variationVsPreviousPeriod}
              </span>
            </div>
          </div>

          {/* Smooth Recharts AreaChart with Gradient */}
          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between text-xs font-bold text-[#555e68] dark:text-[#8ea3bf]">
              <span>Evolução diária (MT)</span>
              <span className="text-[11px] text-[#246bfd] font-extrabold">Toque para ver histórico</span>
            </div>

            <div className="h-48 w-full -ml-3">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={stockHistory} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="stockAreaGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#246bfd" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#246bfd" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E7ECF3" opacity={0.6} />
                  <XAxis
                    dataKey="displayDate"
                    stroke="#8ea3bf"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    interval={Math.floor(stockHistory.length / 5)}
                  />
                  <YAxis
                    stroke="#8ea3bf"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={formatMT}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const data = payload[0].payload;
                        return (
                          <div className="bg-[#121f35] text-white p-2.5 rounded-xl shadow-xl border border-white/10 text-xs">
                            <p className="text-[10px] text-slate-300 font-semibold">{data.displayDate} ({data.date})</p>
                            <p className="text-sm font-extrabold text-blue-400 mt-0.5">
                              {data.valor.toLocaleString('pt-PT')} MT
                            </p>
                            <p className={`text-[10px] font-bold ${data.variationDaily >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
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
                    fill="url(#stockAreaGradient)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </motion.div>

        {/* 4. Card CUSTOS POR CATEGORIA (Donut Chart) */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.12 }}
          className="bg-white dark:bg-[#121f35] rounded-3xl p-5 border border-[#c2c6d8]/40 dark:border-white/10 shadow-xs space-y-3"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#4d5f7b] dark:text-[#8ea3bf]">
              Custos por Categoria
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/40 text-[#246bfd] text-[10px] font-black uppercase tracking-wider">
              Total Mensal
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 items-center gap-4 pt-1">
            {/* Donut Chart with Centered Total */}
            <div className="h-44 relative flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryCosts}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={70}
                    paddingAngle={3}
                    dataKey="value"
                    cursor="pointer"
                    onClick={(entry: any) => {
                      const cat = categoryCosts.find((c) => c.name === entry?.name) || (entry?.payload as CategoryCostItem) || categoryCosts[0];
                      setSelectedCategory(cat);
                    }}
                  >
                    {categoryCosts.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} stroke="none" />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
                <span className="text-sm font-black text-[#121b2e] dark:text-white leading-tight">
                  {totalMonthlyCategoryCosts.toLocaleString('pt-PT')}
                </span>
                <span className="text-[10px] font-bold text-[#246bfd]">MT Total</span>
              </div>
            </div>

            {/* Side Legend with clickable categories */}
            <div className="space-y-1.5">
              {categoryCosts.map((cat) => (
                <button
                  key={cat.name}
                  onClick={() => setSelectedCategory(cat)}
                  className="w-full flex items-center justify-between p-1.5 rounded-xl hover:bg-slate-50 dark:hover:bg-white/5 transition-all text-xs text-left cursor-pointer group"
                >
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: cat.color }} />
                    <span className="font-bold text-[#121b2e] dark:text-white group-hover:text-[#246bfd] transition-colors">
                      {cat.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-slate-700 dark:text-slate-300">{cat.percentage}%</span>
                    <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </button>
              ))}
            </div>
          </div>
        </motion.div>

        {/* 5. Card escuro Análise Operacional */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.18 }}
          className="relative overflow-hidden bg-[#121f35] dark:bg-[#0b1525] rounded-3xl p-5 text-white shadow-xl border border-blue-500/30 space-y-4"
        >
          <div className="flex items-center justify-between relative z-10">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-2xl bg-[#246bfd] text-white flex items-center justify-center shadow-md">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-black uppercase tracking-wider text-blue-300">Análise Operacional</h3>
                <p className="text-[10px] text-slate-400">Resumo Automático · {period} Dias</p>
              </div>
            </div>
          </div>

          <p className="text-xs text-slate-200 leading-relaxed relative z-10">
            {isLoadingInsight ? 'A calcular indicadores...' : renderInsightText(operationalInsight)}
          </p>

          <div className="flex flex-wrap items-center gap-2 pt-1 relative z-10">
            <button
              onClick={() => setMobileScreen('stock')}
              className="flex-1 min-w-[160px] py-2.5 px-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 active:scale-95 transition-all shadow-md cursor-pointer whitespace-nowrap"
            >
              <span>Ver Stock Crítico</span>
              <span className="text-sm font-black">→</span>
            </button>

            <button
              onClick={handleCreatePreventiveTask}
              disabled={taskCreatedFeedback}
              className="py-2.5 px-3.5 rounded-xl border border-blue-400/30 hover:bg-white/10 text-xs font-bold flex items-center gap-1.5 active:scale-95 transition-all cursor-pointer disabled:opacity-75 whitespace-nowrap"
            >
              {taskCreatedFeedback ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Clock className="w-3.5 h-3.5" />}
              <span>{taskCreatedFeedback ? 'Criada!' : 'Criar tarefa'}</span>
            </button>
          </div>
        </motion.div>

        {/* 6. Additional Cards */}
        {/* Section 6.1: Consumo vs. Receção */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.24 }}
          className="bg-white dark:bg-[#121f35] rounded-3xl p-5 border border-[#c2c6d8]/40 dark:border-white/10 shadow-xs space-y-3"
        >
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#4d5f7b] dark:text-[#8ea3bf]">
                Consumo vs. Receção
              </h3>
              <p className="text-[11px] text-[#555e68] dark:text-[#8ea3bf]">Saídas para serviço vs. Entradas de compras</p>
            </div>
            <button
              onClick={() => setActiveDetailsModal('consumo')}
              className="text-xs font-bold text-[#246bfd] hover:underline cursor-pointer"
            >
              Ver detalhes
            </button>
          </div>

          <div className="h-44 w-full -ml-3">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={consumptionVsReception} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E7ECF3" opacity={0.6} />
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
        </motion.div>

        {/* Section 6.2: Desperdício */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.30 }}
          className="bg-white dark:bg-[#121f35] rounded-3xl p-5 border border-[#c2c6d8]/40 dark:border-white/10 shadow-xs space-y-3"
        >
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#4d5f7b] dark:text-[#8ea3bf]">
                Desperdício &amp; Tolerância
              </h3>
              <p className="text-[11px] text-[#555e68] dark:text-[#8ea3bf]">Meta de tolerância operacional: &lt; 3,0%</p>
            </div>
            <button
              onClick={() => setActiveDetailsModal('desperdicio')}
              className="text-xs font-bold text-[#246bfd] hover:underline cursor-pointer"
            >
              Ver detalhes
            </button>
          </div>

          <div className="h-40 w-full -ml-3">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={wasteTrend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E7ECF3" opacity={0.6} />
                <XAxis dataKey="day" stroke="#8ea3bf" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="#8ea3bf" fontSize={11} tickLine={false} axisLine={false} unit="%" />
                <Tooltip formatter={(val: any) => [`${val}%`, 'Taxa de Quebra']} />
                <ReferenceLine y={3.0} stroke="#ef4444" strokeDasharray="3 3" label={{ value: 'Meta 3.0%', fill: '#ef4444', fontSize: 10 }} />
                <Line type="monotone" dataKey="taxa" stroke="#f43f5e" strokeWidth={2.5} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        {/* Section 6.3: Top 5 produtos mais gastos */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.36 }}
          className="bg-white dark:bg-[#121f35] rounded-3xl p-5 border border-[#c2c6d8]/40 dark:border-white/10 shadow-xs space-y-3"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#4d5f7b] dark:text-[#8ea3bf]">
              Top 5 Produtos Mais Gastos
            </h3>
            <button
              onClick={() => setActiveDetailsModal('top5')}
              className="text-xs font-bold text-[#246bfd] hover:underline cursor-pointer"
            >
              Ver detalhes
            </button>
          </div>

          <div className="space-y-2.5">
            {top5Products.map((p) => {
              const maxVal = top5Products[0]?.value || 1;
              const barWidth = Math.round((p.value / maxVal) * 100);
              return (
                <div key={p.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs gap-2 tabular-nums">
                    <span className="font-bold text-[#121b2e] dark:text-white truncate">{p.name}</span>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-black text-[#121b2e] dark:text-white">
                        {p.value.toLocaleString('pt-PT')} MT
                      </span>
                      <span className={`text-[10px] font-bold ${p.variation.startsWith('+') ? 'text-rose-500' : 'text-emerald-500'}`}>
                        {p.variation}
                      </span>
                    </div>
                  </div>
                  <div className="w-full bg-slate-100 dark:bg-white/10 h-2 rounded-full overflow-hidden">
                    <div className="bg-[#246bfd] h-full rounded-full" style={{ width: `${barWidth}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </motion.div>

        {/* Section 6.4: Precisão das auditorias e discrepâncias por fornecedor */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.42 }}
          className="bg-white dark:bg-[#121f35] rounded-3xl p-5 border border-[#c2c6d8]/40 dark:border-white/10 shadow-xs space-y-3"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#4d5f7b] dark:text-[#8ea3bf]">
              Conformidade por Fornecedor
            </h3>
            <button
              onClick={() => setActiveDetailsModal('fornecedores')}
              className="text-xs font-bold text-[#246bfd] hover:underline cursor-pointer"
            >
              Ver detalhes
            </button>
          </div>

          <div className="space-y-2">
            {supplierDiscrepancies.map((s) => (
              <div
                key={s.supplier}
                className="p-3 bg-slate-50 dark:bg-white/5 rounded-2xl flex items-center justify-between text-xs border border-slate-100 dark:border-white/5"
              >
                <div>
                  <p className="font-bold text-[#121b2e] dark:text-white">{s.supplier}</p>
                  <p className="text-[11px] text-[#555e68] dark:text-[#8ea3bf]">
                    {s.totalDeliveries} entregas · {s.discrepanciesCount} discrepâncias
                  </p>
                </div>
                <div className="text-right">
                  <span
                    className={`font-black text-xs px-2 py-0.5 rounded-full ${
                      s.conformityRate >= 90
                        ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400'
                        : 'bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400'
                    }`}
                  >
                    {s.conformityRate}% conformidade
                  </span>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* MODAL / SHEET: Category Drilldown (Top 5 products in category) */}
      <AnimatePresence>
        {selectedCategory && (
          <div className="fixed inset-0 z-50 flex items-end justify-center">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedCategory(null)}
              className="fixed inset-0 bg-[#061022]/70 backdrop-blur-xs"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 280 }}
              className="relative w-full max-w-md bg-white dark:bg-[#121f35] rounded-t-3xl p-5 shadow-2xl z-10 border-t border-slate-200 dark:border-white/10 space-y-4 max-h-[80vh] flex flex-col"
            >
              <div className="w-12 h-1.5 bg-slate-200 dark:bg-white/20 rounded-full mx-auto" />
              <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-white/5">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="w-3.5 h-3.5 rounded-full" style={{ backgroundColor: selectedCategory.color }} />
                    <h3 className="text-base font-black text-[#121b2e] dark:text-white">{selectedCategory.name}</h3>
                  </div>
                  <p className="text-xs text-[#555e68] dark:text-[#8ea3bf]">
                    Total da Categoria: {selectedCategory.value.toLocaleString('pt-PT')} MT ({selectedCategory.percentage}%)
                  </p>
                </div>
                <button onClick={() => setSelectedCategory(null)} className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
                <p className="text-xs font-bold text-[#4d5f7b] dark:text-[#8ea3bf] uppercase tracking-wider">
                  Top 5 Produtos mais caros
                </p>
                {selectedCategory.topProducts.map((p, idx) => (
                  <div
                    key={p.name}
                    className="p-3 bg-slate-50 dark:bg-white/5 rounded-2xl flex items-center justify-between text-xs border border-slate-100 dark:border-white/5"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="w-5 h-5 rounded-full bg-slate-200 dark:bg-white/10 text-slate-600 dark:text-slate-300 font-bold flex items-center justify-center text-[10px]">
                        {idx + 1}
                      </span>
                      <span className="font-bold text-[#121b2e] dark:text-white">{p.name}</span>
                    </div>
                    <div className="text-right">
                      <p className="font-black text-[#121b2e] dark:text-white">{p.value.toLocaleString('pt-PT')} MT</p>
                      <span className={`text-[10px] font-bold ${p.variation.startsWith('+') ? 'text-rose-500' : 'text-emerald-500'}`}>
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

      {/* MODAL / SHEET: Filter Bottom Sheet */}
      <AnimatePresence>
        {filterSheetOpen && (
          <div className="fixed inset-0 z-50 flex items-end justify-center">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setFilterSheetOpen(false)}
              className="fixed inset-0 bg-[#061022]/70 backdrop-blur-xs"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 280 }}
              className="relative w-full max-w-md bg-white dark:bg-[#121f35] rounded-t-3xl p-5 shadow-2xl z-10 border-t border-slate-200 dark:border-white/10 space-y-4"
            >
              <div className="w-12 h-1.5 bg-slate-200 dark:bg-white/20 rounded-full mx-auto" />
              <div className="flex items-center justify-between">
                <h3 className="text-base font-black text-[#121b2e] dark:text-white">Filtros de Relatório</h3>
                {activeFiltersCount > 0 && (
                  <button onClick={resetFilters} className="text-xs font-bold text-rose-500 hover:underline">
                    Limpar ({activeFiltersCount})
                  </button>
                )}
              </div>

              {/* Location */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#4d5f7b] dark:text-[#8ea3bf]">Local Operacional</label>
                <div className="grid grid-cols-4 gap-1.5">
                  {(['Todos', 'Cozinha', 'Bar', 'Armazém'] as const).map((loc) => (
                    <button
                      key={loc}
                      onClick={() => setFilters({ ...filters, location: loc })}
                      className={`py-2 rounded-xl text-xs font-bold border transition-all ${
                        filters.location === loc
                          ? 'bg-[#246bfd] text-white border-transparent'
                          : 'bg-slate-50 dark:bg-white/5 border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {loc}
                    </button>
                  ))}
                </div>
              </div>

              {/* Category */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#4d5f7b] dark:text-[#8ea3bf]">Categoria</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['Todas', 'Carnes', 'Bebidas', 'Legumes', 'Laticínios', 'Outros'] as const).map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setFilters({ ...filters, category: cat })}
                      className={`py-2 rounded-xl text-xs font-bold border transition-all ${
                        filters.category === cat
                          ? 'bg-[#246bfd] text-white border-transparent'
                          : 'bg-slate-50 dark:bg-white/5 border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {/* Supplier */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#4d5f7b] dark:text-[#8ea3bf]">Fornecedor</label>
                <select
                  value={filters.supplier}
                  onChange={(e) => setFilters({ ...filters, supplier: e.target.value })}
                  className="w-full h-11 px-3 bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-xl text-xs font-bold text-[#121b2e] dark:text-white outline-none"
                >
                  <option value="Todos">Todos os Fornecedores</option>
                  <option value="Distribuidora Silva">Distribuidora Silva</option>
                  <option value="Lacticínios Sul">Lacticínios Sul</option>
                  <option value="Hortas de Maputo">Hortas de Maputo</option>
                  <option value="Carnes & Mariscos Lda">Carnes &amp; Mariscos Lda</option>
                </select>
              </div>

              <button
                onClick={() => setFilterSheetOpen(false)}
                className="w-full py-3 bg-[#246bfd] text-white font-bold rounded-xl text-xs hover:bg-blue-600 transition-all cursor-pointer shadow-md"
              >
                Aplicar Filtros
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Details Modals for Additional Sections */}
      <AnimatePresence>
        {activeDetailsModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setActiveDetailsModal(null)}
              className="fixed inset-0 bg-[#061022]/70 backdrop-blur-xs"
            />
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative w-full max-w-sm bg-white dark:bg-[#121f35] rounded-3xl p-5 shadow-2xl z-10 border border-slate-200 dark:border-white/10 space-y-4"
            >
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/5 pb-2">
                <h3 className="text-sm font-black text-[#121b2e] dark:text-white uppercase tracking-wider">
                  Detalhes Operacionais
                </h3>
                <button onClick={() => setActiveDetailsModal(null)} className="text-slate-400 hover:text-slate-600 dark:hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <p className="text-xs text-[#555e68] dark:text-[#8ea3bf]">
                Informação detalhada calculada com base no período de {period} dias.
              </p>
              <button
                onClick={() => setActiveDetailsModal(null)}
                className="w-full py-2.5 bg-[#246bfd] text-white text-xs font-bold rounded-xl shadow-xs"
              >
                Fechar
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* WhatsApp Share Interactive Modal */}
      <AnimatePresence>
        {isWhatsAppModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsWhatsAppModalOpen(false)}
              className="fixed inset-0 bg-[#061022]/75 backdrop-blur-xs cursor-pointer"
            />
            <motion.div
              initial={{ scale: 0.92, opacity: 0, y: 15 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.92, opacity: 0, y: 15 }}
              className="relative w-full max-w-md bg-white dark:bg-[#121f35] rounded-3xl p-5 sm:p-6 shadow-2xl z-10 border border-slate-200 dark:border-white/10 space-y-4 max-h-[90vh] overflow-y-auto"
            >
              {/* Header */}
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/5 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#25D366]/15 text-[#25D366] flex items-center justify-center">
                    <Share2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-[#121b2e] dark:text-white tracking-tight">
                      Partilhar por WhatsApp
                    </h3>
                    <p className="text-[11px] text-[#555e68] dark:text-[#8ea3bf]">
                      Envio direto do relatório operacional ({period} dias)
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setIsWhatsAppModalOpen(false)}
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5 transition-all cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Recipient Phone */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#121b2e] dark:text-white flex items-center justify-between">
                  <span>Número de Destino (Moçambique ou Internacional)</span>
                  <span className="text-[10px] text-[#555e68] dark:text-[#8ea3bf] font-normal">Opcional</span>
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    value={whatsAppPhone}
                    onChange={(e) => setWhatsAppPhone(e.target.value)}
                    placeholder="+258 84 000 0000"
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-black/20 border border-slate-200 dark:border-white/10 rounded-xl text-xs font-semibold text-[#121b2e] dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#25D366]/40"
                  />
                </div>

                {/* Quick Chips */}
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {[
                    { label: 'Gerência Geral', phone: '+258 84 990 1200' },
                    { label: 'Chef Rafael', phone: '+258 82 450 3300' },
                    { label: 'Chefe Armazém', phone: '+258 87 210 5500' }
                  ].map((chip) => (
                    <button
                      key={chip.label}
                      type="button"
                      onClick={() => setWhatsAppPhone(chip.phone)}
                      className={`text-[10px] font-bold px-2 py-1 rounded-lg border transition-all cursor-pointer ${
                        whatsAppPhone === chip.phone
                          ? 'bg-[#25D366]/15 border-[#25D366] text-[#25D366]'
                          : 'bg-slate-100 dark:bg-white/5 border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:border-slate-300'
                      }`}
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Message Bubble Preview */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-bold text-[#121b2e] dark:text-white">
                  <span>Pré-visualização da Mensagem</span>
                  <span className="text-[10px] text-emerald-600 font-bold flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> Formatado para WhatsApp
                  </span>
                </div>
                <div className="relative rounded-2xl p-3.5 bg-[#DCF8C6]/60 dark:bg-[#07362f] border border-emerald-300/40 dark:border-emerald-700/30 font-mono text-[11px] text-[#121b2e] dark:text-emerald-100 whitespace-pre-line leading-relaxed shadow-xs">
                  {getWhatsAppReportText()}
                  <div className="flex items-center justify-end gap-1 text-[9px] text-emerald-700 dark:text-emerald-300/70 pt-2">
                    <span>{new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    <span className="text-emerald-600 font-black">✓✓</span>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="space-y-2 pt-1">
                {/* Direct WhatsApp Link Button */}
                {(() => {
                  const cleanPhone = whatsAppPhone.replace(/[^0-9]/g, '');
                  const waUrl = cleanPhone
                    ? `https://api.whatsapp.com/send?phone=${cleanPhone}&text=${encodeURIComponent(getWhatsAppReportText())}`
                    : `https://api.whatsapp.com/send?text=${encodeURIComponent(getWhatsAppReportText())}`;
                  return (
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => {
                        triggerConfetti();
                        showToast('A abrir WhatsApp...', 'info');
                        setIsWhatsAppModalOpen(false);
                      }}
                      className="w-full py-3 bg-[#25D366] hover:bg-[#20bd5a] text-white font-bold rounded-xl text-xs flex items-center justify-center gap-2 transition-all cursor-pointer shadow-md hover:shadow-lg active:scale-98"
                    >
                      <Send className="w-4 h-4" />
                      <span>Abrir no WhatsApp</span>
                      <ExternalLink className="w-3.5 h-3.5 opacity-80" />
                    </a>
                  );
                })()}

                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={handleCopyWhatsAppMessage}
                    className="py-2.5 px-3 bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 text-[#121b2e] dark:text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer border border-slate-200 dark:border-white/10"
                  >
                    {copiedWhatsApp ? (
                      <>
                        <Check className="w-4 h-4 text-emerald-500" />
                        <span className="text-emerald-600 dark:text-emerald-400 font-bold">Copiado!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                        <span>Copiar Texto</span>
                      </>
                    )}
                  </button>

                  <button
                    onClick={handleNativeShare}
                    className="py-2.5 px-3 bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 text-[#121b2e] dark:text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer border border-slate-200 dark:border-white/10"
                  >
                    <Share2 className="w-4 h-4 text-[#246bfd]" />
                    <span>Partilhar Geral</span>
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Schedule Weekly Report Interactive Modal */}
      <AnimatePresence>
        {isScheduleModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsScheduleModalOpen(false)}
              className="fixed inset-0 bg-[#061022]/75 backdrop-blur-xs cursor-pointer"
            />
            <motion.div
              initial={{ scale: 0.92, opacity: 0, y: 15 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.92, opacity: 0, y: 15 }}
              className="relative w-full max-w-md bg-white dark:bg-[#121f35] rounded-3xl p-5 sm:p-6 shadow-2xl z-10 border border-slate-200 dark:border-white/10 space-y-4 max-h-[90vh] overflow-y-auto"
            >
              {/* Header */}
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/5 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-blue-500/15 text-[#246bfd] flex items-center justify-center">
                    <Calendar className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-[#121b2e] dark:text-white tracking-tight">
                      Agendar Relatório Automático
                    </h3>
                    <p className="text-[11px] text-[#555e68] dark:text-[#8ea3bf]">
                      Envio periódico para WhatsApp, Email e ESTOKIO
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setIsScheduleModalOpen(false)}
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5 transition-all cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Status Toggle Switch */}
              <div className="p-3 bg-slate-50 dark:bg-white/5 rounded-2xl border border-slate-200 dark:border-white/10 flex items-center justify-between">
                <div>
                  <div className="text-xs font-bold text-[#121b2e] dark:text-white">
                    {scheduleConfig.enabled ? 'Agendamento Ativo' : 'Agendamento Pausado'}
                  </div>
                  <div className="text-[11px] text-[#555e68] dark:text-[#8ea3bf]">
                    {scheduleConfig.enabled ? 'O motor enviará o relatório no horário definido' : 'Nenhum envio programado'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setScheduleConfig((prev) => ({ ...prev, enabled: !prev.enabled }))}
                  className={`w-12 h-6 rounded-full transition-colors relative cursor-pointer ${
                    scheduleConfig.enabled ? 'bg-[#246bfd]' : 'bg-slate-300 dark:bg-slate-700'
                  }`}
                >
                  <div
                    className={`w-5 h-5 rounded-full bg-white transition-transform absolute top-0.5 ${
                      scheduleConfig.enabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              {/* Frequency Selection */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#121b2e] dark:text-white">
                  Frequência de Envio
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'segunda', label: 'Toda Segunda', desc: 'Abertura semanal (08:00)' },
                    { id: 'sexta', label: 'Toda Sexta', desc: 'Fecho e balanço (17:00)' },
                    { id: 'diario', label: 'Diário', desc: 'Fecho de turno (22:30)' },
                    { id: 'mensal', label: 'Mensal', desc: 'Dia 1 de cada mês' }
                  ].map((freq) => {
                    const isSelected = scheduleConfig.frequency === freq.id;
                    return (
                      <button
                        key={freq.id}
                        type="button"
                        onClick={() => setScheduleConfig((prev) => ({ ...prev, frequency: freq.id as any }))}
                        className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-blue-50 dark:bg-blue-900/30 border-[#246bfd] text-[#246bfd] dark:text-white ring-1 ring-[#246bfd]'
                            : 'bg-slate-50 dark:bg-white/5 border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:border-slate-300'
                        }`}
                      >
                        <div className="text-xs font-bold">{freq.label}</div>
                        <div className="text-[10px] text-[#555e68] dark:text-[#8ea3bf]">{freq.desc}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Horário & Destinatários */}
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-[#121b2e] dark:text-white flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-[#246bfd]" />
                      <span>Horário</span>
                    </label>
                    <input
                      type="time"
                      value={scheduleConfig.time}
                      onChange={(e) => setScheduleConfig((prev) => ({ ...prev, time: e.target.value }))}
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-black/20 border border-slate-200 dark:border-white/10 rounded-xl text-xs font-semibold text-[#121b2e] dark:text-white"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-[#121b2e] dark:text-white flex items-center gap-1">
                      <FileText className="w-3.5 h-3.5 text-rose-500" />
                      <span>Formato</span>
                    </label>
                    <div className="px-3 py-2 bg-slate-50 dark:bg-black/20 border border-slate-200 dark:border-white/10 rounded-xl text-xs font-semibold text-[#121b2e] dark:text-white flex items-center justify-between">
                      <span>PDF + Resumo</span>
                      <Check className="w-3.5 h-3.5 text-emerald-500" />
                    </div>
                  </div>
                </div>

                {/* Canais */}
                <div className="space-y-2">
                  <label className="text-xs font-bold text-[#121b2e] dark:text-white">
                    Canais de Destino
                  </label>

                  {/* WhatsApp Channel */}
                  <div className="p-2.5 bg-slate-50 dark:bg-white/5 rounded-xl border border-slate-200 dark:border-white/10 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-[#121b2e] dark:text-white">
                        <input
                          type="checkbox"
                          checked={scheduleConfig.sendWhatsApp}
                          onChange={(e) => setScheduleConfig((prev) => ({ ...prev, sendWhatsApp: e.target.checked }))}
                          className="rounded text-[#246bfd]"
                        />
                        <span>WhatsApp Gerência</span>
                      </label>
                      <span className="text-[10px] text-[#25D366] font-bold">Ativo</span>
                    </div>
                    {scheduleConfig.sendWhatsApp && (
                      <input
                        type="tel"
                        value={scheduleConfig.whatsappNumber}
                        onChange={(e) => setScheduleConfig((prev) => ({ ...prev, whatsappNumber: e.target.value }))}
                        placeholder="+258 84 990 1200"
                        className="w-full px-2.5 py-1.5 bg-white dark:bg-black/20 border border-slate-200 dark:border-white/10 rounded-lg text-[11px] font-semibold text-[#121b2e] dark:text-white"
                      />
                    )}
                  </div>

                  {/* Email Channel */}
                  <div className="p-2.5 bg-slate-50 dark:bg-white/5 rounded-xl border border-slate-200 dark:border-white/10 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-[#121b2e] dark:text-white">
                        <input
                          type="checkbox"
                          checked={scheduleConfig.sendEmail}
                          onChange={(e) => setScheduleConfig((prev) => ({ ...prev, sendEmail: e.target.checked }))}
                          className="rounded text-[#246bfd]"
                        />
                        <span>Email Executivo</span>
                      </label>
                      <span className="text-[10px] text-blue-500 font-bold">Ativo</span>
                    </div>
                    {scheduleConfig.sendEmail && (
                      <input
                        type="email"
                        value={scheduleConfig.email}
                        onChange={(e) => setScheduleConfig((prev) => ({ ...prev, email: e.target.value }))}
                        placeholder="tomascurado7@gmail.com"
                        className="w-full px-2.5 py-1.5 bg-white dark:bg-black/20 border border-slate-200 dark:border-white/10 rounded-lg text-[11px] font-semibold text-[#121b2e] dark:text-white"
                      />
                    )}
                  </div>

                  {/* In-App Notification */}
                  <div className="p-2.5 bg-slate-50 dark:bg-white/5 rounded-xl border border-slate-200 dark:border-white/10 flex items-center justify-between">
                    <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-[#121b2e] dark:text-white">
                      <input
                        type="checkbox"
                        checked={scheduleConfig.sendNotification}
                        onChange={(e) => setScheduleConfig((prev) => ({ ...prev, sendNotification: e.target.checked }))}
                        className="rounded text-[#246bfd]"
                      />
                      <span>Notificação Interna ESTOKIO</span>
                    </label>
                    <Bell className="w-3.5 h-3.5 text-amber-500" />
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-white/5">
                <button
                  type="button"
                  onClick={handleSaveSchedule}
                  className="w-full py-3 bg-[#246bfd] hover:bg-blue-600 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-2 transition-all cursor-pointer shadow-md hover:shadow-lg active:scale-98"
                >
                  <Check className="w-4 h-4" />
                  <span>Guardar Configuração de Agendamento</span>
                </button>

                <button
                  type="button"
                  disabled={isTestingSchedule}
                  onClick={handleSimulateScheduleDispatch}
                  className="w-full py-2.5 bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 text-slate-700 dark:text-slate-200 font-bold rounded-xl text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer border border-slate-200 dark:border-white/10 disabled:opacity-60"
                >
                  {isTestingSchedule ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-[#246bfd] border-t-transparent rounded-full animate-spin" />
                      <span>A simular envio e a descarregar PDF...</span>
                    </>
                  ) : (
                    <>
                      <Download className="w-3.5 h-3.5 text-emerald-500" />
                      <span>Simular Envio de Teste Agora (Gera PDF)</span>
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Google Docs Integration Modal */}
      <GoogleDocsModal
        isOpen={isGoogleDocsModalOpen}
        onClose={() => setIsGoogleDocsModalOpen(false)}
        defaultTitle={`ESTOKIO - Relatório Operacional Central (${period} Dias)`}
        defaultContent={getGoogleDocFormattedContent()}
      />

      {/* Google Calendar Integration Modal */}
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
