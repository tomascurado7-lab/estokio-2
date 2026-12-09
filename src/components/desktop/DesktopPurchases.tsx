import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { usePurchases, PurchaseOrder, PurchaseStatus } from '../../hooks/usePurchases';
import { ShoppingCart, Plus, Sparkles, Send, FileText, CheckCircle2, Clock, Trash2, Share2, AlertTriangle, ArrowRight, Users, Calendar } from 'lucide-react';
import { GoogleContactsModal } from '../common/GoogleContactsModal';
import { GoogleCalendarModal } from '../common/GoogleCalendarModal';

export const DesktopPurchases: React.FC = () => {
  const { products, showToast } = useApp();
  const { orders, suggestedReorders, createOrder, updateOrderStatus, deleteOrder } = usePurchases();

  const [isNewOrderModalOpen, setIsNewOrderModalOpen] = useState(false);
  const [isGoogleContactsOpen, setIsGoogleContactsOpen] = useState(false);
  const [isGoogleCalendarOpen, setIsGoogleCalendarOpen] = useState(false);
  const [calendarPrefill, setCalendarPrefill] = useState<{
    summary?: string;
    description?: string;
    date?: string;
    eventType?: 'delivery' | 'inventory_audit' | 'report' | 'supplier_meeting';
  }>({});
  const [selectedSupplier, setSelectedSupplier] = useState('Hortas do Vale do Infulene');
  const [expectedDate, setExpectedDate] = useState(
    new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  );
  const [notes, setNotes] = useState('');
  const [selectedItems, setSelectedItems] = useState<{ productId: string; quantity: number }[]>([]);

  const handleOpenNewOrderWithSuggestions = () => {
    // Pre-populate with suggested items
    const items = suggestedReorders.slice(0, 3).map((s) => ({
      productId: s.product.id,
      quantity: s.suggestedQuantity,
    }));
    setSelectedItems(items);
    setIsNewOrderModalOpen(true);
  };

  const handleCreateOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedItems.length === 0) {
      showToast('Selecione pelo menos um produto para encomendar', 'warning');
      return;
    }

    const orderItems = selectedItems.map((item) => {
      const prod = products.find((p) => p.id === item.productId);
      const price = prod ? prod.pricePerUnit : 100;
      return {
        productId: item.productId,
        productName: prod ? prod.name : 'Produto',
        quantity: item.quantity,
        unit: prod ? prod.unit : 'un',
        pricePerUnit: price,
        total: item.quantity * price,
      };
    });

    const totalVal = orderItems.reduce((acc, curr) => acc + curr.total, 0);

    createOrder({
      supplier: selectedSupplier,
      status: 'enviado',
      items: orderItems,
      totalValue: totalVal,
      expectedDate,
      notes,
      createdBy: 'Chef Carlos',
    });

    setIsNewOrderModalOpen(false);
    setSelectedItems([]);
    setNotes('');
  };

  const handleShareWhatsApp = (order: PurchaseOrder) => {
    const text = `*ESTOKIO - Ordem de Compra ${order.orderNumber}*\n` +
      `Fornecedor: ${order.supplier}\n` +
      `Data Prevista: ${order.expectedDate}\n\n` +
      `*Itens:*\n` +
      order.items.map((i) => `- ${i.productName}: ${i.quantity} ${i.unit} (${i.total.toLocaleString()} MT)`).join('\n') +
      `\n\n*Total Estimado: ${order.totalValue.toLocaleString()} MT*\n` +
      (order.notes ? `Notas: ${order.notes}\n` : '') +
      `Enviado por: ${order.createdBy} via ESTOKIO Control Room`;

    navigator.clipboard.writeText(text);
    showToast('Texto da encomenda copiado para a área de transferência! Cole no WhatsApp.', 'success');
  };

  return (
    <div className="w-full max-w-[1600px] mx-auto p-4 sm:p-6 lg:p-8 flex flex-col gap-6 select-none">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-[28px] font-extrabold text-[#121b2e] dark:text-white tracking-tight">
              Gestão de Compras &amp; Encomendas
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#246bfd]/10 text-[#246bfd] dark:bg-white/10 dark:text-blue-300">
              Fornecedores
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[#4d5f7b] dark:text-[#8ea3bf] mt-0.5 font-medium">
            Previsões inteligentes de ruptura, ordens de compra e cotações em Meticais (MT)
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setIsGoogleContactsOpen(true)}
            className="flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-blue-50 dark:bg-blue-900/30 text-[#246bfd] hover:bg-blue-100 dark:hover:bg-blue-900/50 text-xs font-bold transition-all cursor-pointer border border-blue-200 dark:border-blue-800/40"
            title="Sincronizar contactos com Google People API"
          >
            <Users className="w-4 h-4" />
            <span>Google Contacts</span>
          </button>

          <button
            onClick={() => {
              setCalendarPrefill({
                summary: 'Receção de Mercadorias - Fornecedor',
                description: 'Conferência física de faturas e guias de entrega no Restaurante Central.',
                eventType: 'delivery',
              });
              setIsGoogleCalendarOpen(true);
            }}
            className="flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-blue-50 dark:bg-blue-900/30 text-[#246bfd] hover:bg-blue-100 dark:hover:bg-blue-900/50 text-xs font-bold transition-all cursor-pointer border border-blue-200 dark:border-blue-800/40"
            title="Sincronizar agenda no Google Calendar"
          >
            <Calendar className="w-4 h-4" />
            <span>Google Calendar</span>
          </button>

          <button
            onClick={handleOpenNewOrderWithSuggestions}
            className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-[#246bfd] hover:bg-blue-600 text-white text-xs font-bold shadow-md shadow-blue-500/20 transition-all cursor-pointer active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>Nova Ordem de Compra</span>
          </button>
        </div>
      </div>

      {/* Automatic Reorder Suggestions Banner */}
      {suggestedReorders.length > 0 && (
        <div className="bg-gradient-to-r from-blue-900/90 to-indigo-900/90 text-white rounded-3xl p-5 shadow-lg border border-blue-500/30 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-2xl bg-blue-500/30 flex items-center justify-center shrink-0 border border-blue-400/40">
              <Sparkles className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-extrabold text-white">
                  Alertas de Reposição Automática: {suggestedReorders.length} produtos em nível crítico
                </span>
                <span className="text-[10px] bg-amber-400 text-amber-950 px-2 py-0.5 rounded-full font-bold">
                  Risco de Ruptura
                </span>
              </div>
              <p className="text-xs text-blue-200 mt-0.5">
                Calculado com base no consumo médio diário e stock de segurança para garantir os turnos de hoje e amanhã.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleOpenNewOrderWithSuggestions}
              className="px-3.5 py-2 rounded-xl bg-white text-[#101b2f] hover:bg-blue-50 text-xs font-bold shadow-sm transition-all cursor-pointer whitespace-nowrap"
            >
              Gerar Encomenda Rápida
            </button>
          </div>
        </div>
      )}

      {/* Orders List Table */}
      <div className="bg-white dark:bg-[#101b2f] rounded-3xl border border-slate-200/80 dark:border-white/10 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-100 dark:border-white/10 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-[#121b2e] dark:text-white">Ordens de Compra Emitidas</h2>
            <p className="text-xs text-slate-500">Histórico de pedidos a fornecedores com controlo de receção</p>
          </div>
          <span className="text-xs font-bold text-slate-500">{orders.length} Ordens</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-white/5 border-b border-slate-200 dark:border-white/10 text-slate-500 font-bold uppercase text-[11px]">
                <th className="py-3 px-4">Nº Ordem</th>
                <th className="py-3 px-4">Fornecedor</th>
                <th className="py-3 px-4">Itens</th>
                <th className="py-3 px-4">Valor Total</th>
                <th className="py-3 px-4">Data Prevista</th>
                <th className="py-3 px-4">Estado</th>
                <th className="py-3 px-4 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/5">
              {orders.map((ord) => (
                <tr key={ord.id} className="hover:bg-slate-50 dark:hover:bg-white/5 transition-colors">
                  <td className="py-3.5 px-4 font-mono font-bold text-[#246bfd]">{ord.orderNumber}</td>
                  <td className="py-3.5 px-4 font-bold text-slate-800 dark:text-white">{ord.supplier}</td>
                  <td className="py-3.5 px-4">
                    <span className="text-slate-600 dark:text-slate-300">
                      {ord.items.map((i) => `${i.productName} (${i.quantity}${i.unit})`).join(', ')}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 font-bold text-slate-900 dark:text-white">
                    {ord.totalValue.toLocaleString()} MT
                  </td>
                  <td className="py-3.5 px-4 text-slate-500">
                    {new Date(ord.expectedDate).toLocaleDateString('pt-PT')}
                  </td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        ord.status === 'recebido'
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300'
                          : ord.status === 'enviado'
                          ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'
                          : ord.status === 'parcial'
                          ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300'
                          : 'bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-slate-300'
                      }`}
                    >
                      {ord.status.toUpperCase()}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => handleShareWhatsApp(ord)}
                        className="p-1.5 rounded-xl text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 transition-colors cursor-pointer"
                        title="Partilhar no WhatsApp"
                      >
                        <Share2 className="w-4 h-4" />
                      </button>

                      <button
                        onClick={() => {
                          setCalendarPrefill({
                            summary: `Receção de Encomenda - ${ord.supplier} (${ord.orderNumber || ord.id})`,
                            date: ord.expectedDate,
                            description: `Conferência de encomenda: ${ord.items.map((i) => `${i.quantity}x ${i.productName}`).join(', ')}. Valor Total: ${ord.totalValue.toLocaleString('pt-PT')} MT.`,
                            eventType: 'delivery',
                          });
                          setIsGoogleCalendarOpen(true);
                        }}
                        className="p-1.5 rounded-xl text-slate-500 hover:text-[#246bfd] hover:bg-blue-50 dark:hover:bg-blue-950/30 transition-colors cursor-pointer"
                        title="Agendar entrega no Google Calendar"
                      >
                        <Calendar className="w-4 h-4" />
                      </button>

                      {ord.status !== 'recebido' && (
                        <button
                          onClick={() => updateOrderStatus(ord.id, 'recebido')}
                          className="px-2.5 py-1 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-100 text-xs font-bold transition-colors cursor-pointer"
                        >
                          Conferir
                        </button>
                      )}

                      <button
                        onClick={() => deleteOrder(ord.id)}
                        className="p-1.5 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
                        title="Eliminar"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* New Purchase Order Modal */}
      {isNewOrderModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="w-full max-w-xl bg-white dark:bg-[#121c2e] rounded-3xl shadow-2xl border border-slate-200 dark:border-white/10 overflow-hidden">
            <form onSubmit={handleCreateOrder} className="p-6 flex flex-col gap-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-white/10">
                <h3 className="text-lg font-extrabold text-[#121b2e] dark:text-white flex items-center gap-2">
                  <ShoppingCart className="w-5 h-5 text-[#246bfd]" />
                  Criar Nova Ordem de Compra
                </h3>
                <button
                  type="button"
                  onClick={() => setIsNewOrderModalOpen(false)}
                  className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600"
                >
                  ✕
                </button>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Fornecedor
                </label>
                <select
                  value={selectedSupplier}
                  onChange={(e) => setSelectedSupplier(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-xs text-slate-800 dark:text-white"
                >
                  <option value="Hortas do Vale do Infulene">Hortas do Vale do Infulene (Vegetais)</option>
                  <option value="Laticínios de Manhiça">Laticínios de Manhiça (Queijos & Leite)</option>
                  <option value="Cervejas de Moçambique (2M)">Cervejas de Moçambique (2M & Bebidas)</option>
                  <option value="Talho Central de Maputo">Talho Central de Maputo (Carnes Bovinas)</option>
                  <option value="Peixaria & Marisco da Costa do Sol">Peixaria da Costa do Sol (Marisco)</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Data Prevista de Entrega
                </label>
                <input
                  type="date"
                  value={expectedDate}
                  onChange={(e) => setExpectedDate(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-xs text-slate-800 dark:text-white"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Produtos Sugeridos a Incluir
                </label>
                <div className="max-h-40 overflow-y-auto space-y-2 border border-slate-200 dark:border-white/10 p-2 rounded-xl">
                  {suggestedReorders.map((s) => {
                    const isChecked = selectedItems.some((i) => i.productId === s.product.id);
                    return (
                      <div key={s.product.id} className="flex items-center justify-between p-2 rounded-lg bg-slate-50 dark:bg-white/5 text-xs">
                        <label className="flex items-center gap-2 cursor-pointer flex-1">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedItems((prev) => [...prev, { productId: s.product.id, quantity: s.suggestedQuantity }]);
                              } else {
                                setSelectedItems((prev) => prev.filter((i) => i.productId !== s.product.id));
                              }
                            }}
                            className="rounded text-blue-600"
                          />
                          <span className="font-bold text-slate-800 dark:text-white">{s.product.name}</span>
                        </label>
                        <span className="text-slate-500 font-mono">
                          {s.suggestedQuantity} {s.product.unit} (~{s.estimatedCost.toLocaleString()} MT)
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Observações / Instruções
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Ex: Entregar pela porta de serviço do restaurante antes das 10h."
                  rows={2}
                  className="w-full p-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-xs text-slate-800 dark:text-white resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-white/10">
                <button
                  type="button"
                  onClick={() => setIsNewOrderModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#246bfd] hover:bg-blue-600 text-white text-xs font-bold shadow-md shadow-blue-500/20 cursor-pointer"
                >
                  Emitir Encomenda
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Google Contacts Integration Modal */}
      <GoogleContactsModal
        isOpen={isGoogleContactsOpen}
        onClose={() => setIsGoogleContactsOpen(false)}
        onImportContact={(contact) => {
          setSelectedSupplier(contact.organization || contact.name);
          showToast(`Fornecedor "${contact.organization || contact.name}" selecionado a partir do Google Contacts!`, 'success');
        }}
      />

      {/* Google Calendar Integration Modal */}
      <GoogleCalendarModal
        isOpen={isGoogleCalendarOpen}
        onClose={() => setIsGoogleCalendarOpen(false)}
        initialEventType={calendarPrefill.eventType || 'delivery'}
        initialSummary={calendarPrefill.summary || 'Receção de Mercadorias - Fornecedor'}
        initialDescription={calendarPrefill.description || 'Conferência física e conferência de guia de remessa no Restaurante Central.'}
        initialDate={calendarPrefill.date}
      />
    </div>
  );
};
