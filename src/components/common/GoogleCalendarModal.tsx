import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Calendar, 
  X, 
  ExternalLink, 
  Check, 
  RefreshCw, 
  Clock, 
  Plus, 
  AlertCircle,
  Truck,
  ClipboardList,
  Users,
  FileText,
  MapPin,
  Trash2,
  CalendarCheck2
} from 'lucide-react';
import { 
  fetchGoogleCalendarEvents,
  createGoogleCalendarEvent,
  deleteGoogleCalendarEvent,
  signInWithWorkspace, 
  hasWorkspaceAccess,
  GoogleCalendarEvent
} from '../../services/googleWorkspace';
import { useApp } from '../../context/AppContext';

interface GoogleCalendarModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialEventType?: 'delivery' | 'inventory_audit' | 'report' | 'supplier_meeting';
  initialSummary?: string;
  initialDescription?: string;
  initialDate?: string; // YYYY-MM-DD
}

export const GoogleCalendarModal: React.FC<GoogleCalendarModalProps> = ({
  isOpen,
  onClose,
  initialEventType = 'delivery',
  initialSummary = '',
  initialDescription = '',
  initialDate = '',
}) => {
  const { showToast } = useApp();
  const [isAuthenticated, setIsAuthenticated] = useState(hasWorkspaceAccess());
  const [activeTab, setActiveTab] = useState<'events' | 'create'>('events');
  
  // Events list state
  const [events, setEvents] = useState<GoogleCalendarEvent[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Create event form state
  const [eventType, setEventType] = useState<'delivery' | 'inventory_audit' | 'report' | 'supplier_meeting'>(initialEventType);
  const [summary, setSummary] = useState(initialSummary || 'Receção de Mercadoria - Distribuidora Silva');
  const [location, setLocation] = useState('Restaurante Central, Av. Julius Nyerere, Maputo');
  const [startDate, setStartDate] = useState(initialDate || new Date().toISOString().split('T')[0]);
  const [startTime, setStartTime] = useState('10:00');
  const [endTime, setEndTime] = useState('11:00');
  const [description, setDescription] = useState(
    initialDescription || 'Conferência física de mercadoria, conferência de guia de remessa e temperatura de frio.'
  );

  // Confirmation dialog state (mandatory for Workspace mutation)
  const [confirmCreateOpen, setConfirmCreateOpen] = useState(false);
  const [eventToDelete, setEventToDelete] = useState<GoogleCalendarEvent | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setIsAuthenticated(hasWorkspaceAccess());
      if (initialSummary) setSummary(initialSummary);
      if (initialDescription) setDescription(initialDescription);
      if (initialEventType) setEventType(initialEventType);
      if (initialDate) setStartDate(initialDate);

      if (hasWorkspaceAccess()) {
        loadEvents();
      }
    }
  }, [isOpen, initialSummary, initialDescription, initialEventType, initialDate]);

  const loadEvents = async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const data = await fetchGoogleCalendarEvents();
      setEvents(data);
    } catch (err: any) {
      setErrorMessage(err.message || 'Falha ao carregar eventos do Google Calendar.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleConnect = async () => {
    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      await signInWithWorkspace();
      setIsAuthenticated(true);
      showToast('Conta Google conectada com sucesso!', 'success');
      loadEvents();
    } catch (err: any) {
      setErrorMessage(err.message || 'Falha na autenticação do Google Calendar.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const executeCreateEvent = async () => {
    setIsSubmitting(true);
    setConfirmCreateOpen(false);
    try {
      const startDateTime = new Date(`${startDate}T${startTime}:00`).toISOString();
      const endDateTime = new Date(`${startDate}T${endTime}:00`).toISOString();

      const newEvent = await createGoogleCalendarEvent('primary', {
        summary,
        description,
        location,
        startTime: startDateTime,
        endTime: endDateTime,
        eventType,
      });

      setEvents((prev) => [newEvent, ...prev]);
      setActiveTab('events');
      showToast(`Evento "${summary}" agendado no Google Calendar!`, 'success');
    } catch (err: any) {
      showToast(err.message || 'Falha ao agendar evento no Google Calendar.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const executeDeleteEvent = async () => {
    if (!eventToDelete) return;
    setIsSubmitting(true);
    try {
      await deleteGoogleCalendarEvent('primary', eventToDelete.id);
      setEvents((prev) => prev.filter((e) => e.id !== eventToDelete.id));
      showToast('Evento removido do Google Calendar com sucesso.', 'info');
    } catch (err: any) {
      showToast(err.message || 'Falha ao remover evento do Google Calendar.', 'error');
    } finally {
      setEventToDelete(null);
      setIsSubmitting(false);
    }
  };

  const formatEventDate = (startObj: { dateTime?: string; date?: string }) => {
    if (!startObj.dateTime && !startObj.date) return 'Sem data definida';
    const date = new Date(startObj.dateTime || startObj.date || '');
    return date.toLocaleDateString('pt-MZ', {
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      hour: startObj.dateTime ? '2-digit' : undefined,
      minute: startObj.dateTime ? '2-digit' : undefined,
    });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        className="bg-[#111827] border border-gray-800 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-gray-800 bg-[#162032]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500/15 border border-blue-500/30 flex items-center justify-center text-blue-400">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-bold text-white">Google Calendar</h3>
                <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-blue-900/40 text-blue-300 border border-blue-700/40">
                  Workspace
                </span>
              </div>
              <p className="text-xs text-gray-400">
                Sincronização de receções, entregas e auditorias do Restaurante Central
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-white rounded-lg hover:bg-gray-800/80 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        {!isAuthenticated ? (
          <div className="p-8 flex flex-col items-center text-center">
            <div className="w-16 h-16 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 mb-4">
              <Calendar className="w-8 h-8" />
            </div>
            <h4 className="text-base font-semibold text-white mb-2">Conectar ao Google Calendar</h4>
            <p className="text-sm text-gray-400 max-w-md mb-6 leading-relaxed">
              Consulte e sincronize as chegadas de fornecedores, conferências de guias e rotinas de inventário diretamente na sua agenda Google com total conveniência.
            </p>

            <button
              onClick={handleConnect}
              disabled={isSubmitting}
              className="flex items-center gap-3 px-5 py-2.5 rounded-xl bg-white text-gray-900 font-medium hover:bg-gray-100 transition-all shadow-md active:scale-95 disabled:opacity-50"
            >
              <svg className="w-5 h-5" viewBox="0 0 48 48">
                <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
                <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
                <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
                <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
              </svg>
              {isSubmitting ? 'A conectar...' : 'Iniciar sessão com o Google'}
            </button>
          </div>
        ) : (
          <div className="flex-1 overflow-hidden flex flex-col">
            {/* Tabs */}
            <div className="flex items-center justify-between px-5 pt-3 border-b border-gray-800 bg-[#0f172a]">
              <div className="flex gap-2">
                <button
                  onClick={() => setActiveTab('events')}
                  className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-t-lg border-b-2 transition-colors ${
                    activeTab === 'events'
                      ? 'border-blue-500 text-blue-400 bg-gray-800/40'
                      : 'border-transparent text-gray-400 hover:text-gray-200'
                  }`}
                >
                  <Clock className="w-3.5 h-3.5" />
                  Próximos Eventos ({events.length})
                </button>
                <button
                  onClick={() => setActiveTab('create')}
                  className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-t-lg border-b-2 transition-colors ${
                    activeTab === 'create'
                      ? 'border-blue-500 text-blue-400 bg-gray-800/40'
                      : 'border-transparent text-gray-400 hover:text-gray-200'
                  }`}
                >
                  <Plus className="w-3.5 h-3.5" />
                  + Agendar Novo Evento
                </button>
              </div>

              {activeTab === 'events' && (
                <button
                  onClick={loadEvents}
                  disabled={isLoading}
                  className="p-1.5 text-gray-400 hover:text-blue-400 rounded transition-colors"
                  title="Atualizar eventos"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                </button>
              )}
            </div>

            {/* Tab Body */}
            <div className="p-5 flex-1 overflow-y-auto">
              {errorMessage && (
                <div className="mb-4 p-3 rounded-xl bg-red-950/40 border border-red-800/40 text-red-300 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {activeTab === 'events' ? (
                <div>
                  {isLoading ? (
                    <div className="py-12 flex flex-col items-center justify-center text-gray-400">
                      <RefreshCw className="w-6 h-6 animate-spin text-blue-400 mb-2" />
                      <p className="text-xs">A carregar eventos do Google Calendar...</p>
                    </div>
                  ) : events.length === 0 ? (
                    <div className="py-12 text-center text-gray-400">
                      <Calendar className="w-10 h-10 mx-auto mb-2 text-gray-600" />
                      <p className="text-sm font-medium text-gray-300">Nenhum evento futuro encontrado</p>
                      <p className="text-xs text-gray-500 mt-1">
                        Agende uma receção de fornecedor ou auditoria de inventário.
                      </p>
                      <button
                        onClick={() => setActiveTab('create')}
                        className="mt-4 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-medium hover:bg-blue-500 transition-colors"
                      >
                        + Agendar Primeiro Evento
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {events.map((evt) => (
                        <div
                          key={evt.id}
                          className="p-4 rounded-xl bg-gray-900/60 border border-gray-800/80 hover:border-gray-700 transition-all flex items-start justify-between gap-4"
                        >
                          <div className="flex items-start gap-3 flex-1 min-w-0">
                            <div className="w-8 h-8 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center justify-center flex-shrink-0 mt-0.5">
                              {evt.summary.toLowerCase().includes('rece') || evt.summary.toLowerCase().includes('entrega') ? (
                                <Truck className="w-4 h-4" />
                              ) : evt.summary.toLowerCase().includes('audit') || evt.summary.toLowerCase().includes('cont') ? (
                                <ClipboardList className="w-4 h-4" />
                              ) : (
                                <Calendar className="w-4 h-4" />
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <h4 className="text-sm font-semibold text-white truncate">{evt.summary}</h4>
                              <p className="text-xs text-blue-400 mt-0.5 font-medium flex items-center gap-1">
                                <Calendar className="w-3 h-3 flex-shrink-0" />
                                <span>{formatEventDate(evt.start)}</span>
                              </p>
                              {evt.location && (
                                <p className="text-xs text-gray-400 flex items-center gap-1 mt-1 truncate">
                                  <MapPin className="w-3 h-3 flex-shrink-0 text-gray-500" />
                                  {evt.location}
                                </p>
                              )}
                              {evt.description && (
                                <p className="text-xs text-gray-400 mt-1 line-clamp-2 leading-relaxed">
                                  {evt.description}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-2 flex-shrink-0">
                            {evt.htmlLink && (
                              <a
                                href={evt.htmlLink}
                                target="_blank"
                                rel="noreferrer"
                                className="p-2 rounded-lg bg-gray-800 text-gray-300 hover:text-white hover:bg-gray-700 transition-colors"
                                title="Abrir no Google Calendar"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                              </a>
                            )}
                            <button
                              onClick={() => setEventToDelete(evt)}
                              className="p-2 rounded-lg bg-red-950/30 text-red-400 hover:bg-red-900/40 hover:text-red-300 transition-colors"
                              title="Eliminar evento"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                /* Tab Create */
                <div className="space-y-4">
                  {/* Event Type selector */}
                  <div>
                    <label className="block text-xs font-medium text-gray-400 mb-2">
                      Tipo de Atividade
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEventType('delivery');
                          setSummary('Receção de Mercadoria - Fornecedor');
                        }}
                        className={`p-2.5 rounded-xl border text-xs font-medium flex flex-col items-center gap-1.5 transition-all ${
                          eventType === 'delivery'
                            ? 'bg-blue-600/20 border-blue-500 text-blue-300'
                            : 'bg-gray-900/50 border-gray-800 text-gray-400 hover:border-gray-700'
                        }`}
                      >
                        <Truck className="w-4 h-4" />
                        Receção
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setEventType('inventory_audit');
                          setSummary('Auditoria & Contagem Física Semanal');
                        }}
                        className={`p-2.5 rounded-xl border text-xs font-medium flex flex-col items-center gap-1.5 transition-all ${
                          eventType === 'inventory_audit'
                            ? 'bg-blue-600/20 border-blue-500 text-blue-300'
                            : 'bg-gray-900/50 border-gray-800 text-gray-400 hover:border-gray-700'
                        }`}
                      >
                        <ClipboardList className="w-4 h-4" />
                        Auditoria
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setEventType('supplier_meeting');
                          setSummary('Reunião com Fornecedor');
                        }}
                        className={`p-2.5 rounded-xl border text-xs font-medium flex flex-col items-center gap-1.5 transition-all ${
                          eventType === 'supplier_meeting'
                            ? 'bg-blue-600/20 border-blue-500 text-blue-300'
                            : 'bg-gray-900/50 border-gray-800 text-gray-400 hover:border-gray-700'
                        }`}
                      >
                        <Users className="w-4 h-4" />
                        Fornecedor
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setEventType('report');
                          setSummary('Revisão Executiva de Relatório & Margens');
                        }}
                        className={`p-2.5 rounded-xl border text-xs font-medium flex flex-col items-center gap-1.5 transition-all ${
                          eventType === 'report'
                            ? 'bg-blue-600/20 border-blue-500 text-blue-300'
                            : 'bg-gray-900/50 border-gray-800 text-gray-400 hover:border-gray-700'
                        }`}
                      >
                        <FileText className="w-4 h-4" />
                        Relatório
                      </button>
                    </div>
                  </div>

                  {/* Summary */}
                  <div>
                    <label className="block text-xs font-medium text-gray-400 mb-1">
                      Assunto / Título do Evento
                    </label>
                    <input
                      type="text"
                      value={summary}
                      onChange={(e) => setSummary(e.target.value)}
                      className="w-full px-3 py-2 bg-gray-900 border border-gray-800 rounded-xl text-sm text-white focus:outline-none focus:border-blue-500"
                      placeholder="Ex: Receção de Mercadoria - Distribuidora Silva"
                    />
                  </div>

                  {/* Date & Time */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-400 mb-1">
                        Data
                      </label>
                      <input
                        type="date"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        className="w-full px-3 py-2 bg-gray-900 border border-gray-800 rounded-xl text-xs text-white focus:outline-none focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-400 mb-1">
                        Hora Início
                      </label>
                      <input
                        type="time"
                        value={startTime}
                        onChange={(e) => setStartTime(e.target.value)}
                        className="w-full px-3 py-2 bg-gray-900 border border-gray-800 rounded-xl text-xs text-white focus:outline-none focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-400 mb-1">
                        Hora Fim
                      </label>
                      <input
                        type="time"
                        value={endTime}
                        onChange={(e) => setEndTime(e.target.value)}
                        className="w-full px-3 py-2 bg-gray-900 border border-gray-800 rounded-xl text-xs text-white focus:outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>

                  {/* Location */}
                  <div>
                    <label className="block text-xs font-medium text-gray-400 mb-1">
                      Local
                    </label>
                    <input
                      type="text"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      className="w-full px-3 py-2 bg-gray-900 border border-gray-800 rounded-xl text-xs text-white focus:outline-none focus:border-blue-500"
                      placeholder="Restaurante Central, Maputo"
                    />
                  </div>

                  {/* Description */}
                  <div>
                    <label className="block text-xs font-medium text-gray-400 mb-1">
                      Descrição & Detalhes Operacionais
                    </label>
                    <textarea
                      rows={3}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      className="w-full px-3 py-2 bg-gray-900 border border-gray-800 rounded-xl text-xs text-white focus:outline-none focus:border-blue-500 resize-none"
                      placeholder="Indique os itens a conferir, fornecedor responsável, guia de remessa ou instruções."
                    />
                  </div>

                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => setConfirmCreateOpen(true)}
                      disabled={isSubmitting || !summary.trim() || !startDate}
                      className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-medium text-sm flex items-center justify-center gap-2 transition-all shadow-md active:scale-98 disabled:opacity-50"
                    >
                      <CalendarCheck2 className="w-4 h-4" />
                      Agendar no Google Calendar
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="p-4 border-t border-gray-800 bg-[#162032] flex items-center justify-between text-xs text-gray-400">
          <span>Maputo, Moçambique • Fuso Horário África/Maputo</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-white transition-colors"
          >
            Fechar
          </button>
        </div>
      </motion.div>

      {/* Confirmation Dialog for Create Event (Workspace Safety Guideline) */}
      <AnimatePresence>
        {confirmCreateOpen && (
          <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-[#1f2937] border border-gray-700 rounded-2xl p-6 max-w-md w-full shadow-2xl"
            >
              <div className="w-12 h-12 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center justify-center mb-4">
                <CalendarCheck2 className="w-6 h-6" />
              </div>
              <h4 className="text-base font-bold text-white mb-2">Confirmar Agendamento no Google Calendar?</h4>
              <p className="text-xs text-gray-300 leading-relaxed mb-4">
                Pretende criar o evento <strong className="text-white">"{summary}"</strong> no seu Google Calendar para o dia <strong className="text-white">{startDate}</strong> às <strong className="text-white">{startTime}</strong>?
              </p>
              <div className="p-3 bg-gray-900/60 rounded-xl border border-gray-800 text-xs text-gray-400 mb-6 space-y-1">
                <p><span className="text-gray-500">Local:</span> {location}</p>
                <p><span className="text-gray-500">Lembretes:</span> Notificação 30 min antes e email 1 hora antes</p>
              </div>

              <div className="flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setConfirmCreateOpen(false)}
                  className="px-4 py-2 rounded-xl bg-gray-800 hover:bg-gray-700 text-gray-300 text-xs font-medium transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={executeCreateEvent}
                  disabled={isSubmitting}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium transition-all shadow-md active:scale-95 disabled:opacity-50"
                >
                  {isSubmitting ? 'A agendar...' : 'Sim, Agendar Evento'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Confirmation Dialog for Delete Event (Workspace Safety Guideline) */}
      <AnimatePresence>
        {eventToDelete && (
          <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-[#1f2937] border border-gray-700 rounded-2xl p-6 max-w-md w-full shadow-2xl"
            >
              <div className="w-12 h-12 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 flex items-center justify-center mb-4">
                <Trash2 className="w-6 h-6" />
              </div>
              <h4 className="text-base font-bold text-white mb-2">Eliminar Evento do Google Calendar?</h4>
              <p className="text-xs text-gray-300 leading-relaxed mb-6">
                Tem a certeza de que pretende remover permanentemente o evento <strong className="text-white">"{eventToDelete.summary}"</strong> da sua agenda Google? Esta ação não pode ser desfeita.
              </p>

              <div className="flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setEventToDelete(null)}
                  className="px-4 py-2 rounded-xl bg-gray-800 hover:bg-gray-700 text-gray-300 text-xs font-medium transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={executeDeleteEvent}
                  disabled={isSubmitting}
                  className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-medium transition-all shadow-md active:scale-95 disabled:opacity-50"
                >
                  {isSubmitting ? 'A eliminar...' : 'Eliminar do Google Calendar'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
