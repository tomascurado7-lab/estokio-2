import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Users, 
  X, 
  Search, 
  Download, 
  Upload, 
  ExternalLink, 
  Check, 
  AlertCircle, 
  Phone, 
  Mail, 
  Building2, 
  RefreshCw,
  Plus
} from 'lucide-react';
import { 
  fetchGoogleContacts, 
  createGoogleContact, 
  signInWithWorkspace, 
  hasWorkspaceAccess,
  GoogleContact 
} from '../../services/googleWorkspace';
import { useApp } from '../../context/AppContext';

interface GoogleContactsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportContact?: (contact: GoogleContact) => void;
}

export const GoogleContactsModal: React.FC<GoogleContactsModalProps> = ({
  isOpen,
  onClose,
  onImportContact,
}) => {
  const { showToast } = useApp();
  const [contacts, setContacts] = useState<GoogleContact[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isAuthenticated, setIsAuthenticated] = useState(hasWorkspaceAccess());
  const [selectedContacts, setSelectedContacts] = useState<Set<string>>(new Set());

  // Confirm dialog state for creating contact in Google Contacts (Workspace compliance)
  const [confirmCreateOpen, setConfirmCreateOpen] = useState(false);
  const [newContactName, setNewContactName] = useState('');
  const [newContactPhone, setNewContactPhone] = useState('+258 ');
  const [newContactEmail, setNewContactEmail] = useState('');
  const [newContactOrg, setNewContactOrg] = useState('');

  const loadContacts = async () => {
    setIsLoading(true);
    try {
      const data = await fetchGoogleContacts();
      setContacts(data);
      setIsAuthenticated(true);
    } catch (err: any) {
      console.warn('Failed to load Google Contacts:', err);
      if (err.message?.includes('Sem autenticação') || err.message?.includes('401')) {
        setIsAuthenticated(false);
      } else {
        showToast(err.message || 'Erro ao carregar contactos da Google.', 'error');
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      if (hasWorkspaceAccess()) {
        loadContacts();
      } else {
        setIsAuthenticated(false);
      }
    }
  }, [isOpen]);

  const handleConnectGoogle = async () => {
    setIsLoading(true);
    try {
      await signInWithWorkspace();
      setIsAuthenticated(true);
      await loadContacts();
      showToast('Google Contacts sincronizado com sucesso!', 'success');
    } catch (err: any) {
      showToast('Falha na autorização do Google Contacts.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggleSelect = (resourceName: string) => {
    setSelectedContacts(prev => {
      const next = new Set(prev);
      if (next.has(resourceName)) {
        next.delete(resourceName);
      } else {
        next.add(resourceName);
      }
      return next;
    });
  };

  const handleImportSelected = async () => {
    const toImport = contacts.filter(c => selectedContacts.has(c.resourceName));
    if (toImport.length === 0) return;

    // Save to Cloud SQL & local state
    for (const c of toImport) {
      if (onImportContact) {
        onImportContact(c);
      }
      try {
        await fetch('/api/cloudsql/contacts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: c.name,
            email: c.email,
            phone: c.phone,
            organization: c.organization,
            jobTitle: c.jobTitle,
            photoUrl: c.photoUrl,
            googleContactId: c.resourceName,
          }),
        });
      } catch (e) {
        // Continue with others
      }
    }

    showToast(`${toImport.length} contacto(s) importado(s) com sucesso para o ESTOKIO!`, 'success');
    setSelectedContacts(new Set());
    onClose();
  };

  // Create Contact in Google Contacts with explicit user confirmation dialog
  const handleExecuteCreateContact = async () => {
    setConfirmCreateOpen(false);
    setIsLoading(true);
    try {
      await createGoogleContact({
        givenName: newContactName,
        email: newContactEmail,
        phone: newContactPhone,
        organization: newContactOrg,
      });
      showToast(`Contacto "${newContactName}" adicionado à sua conta Google!`, 'success');
      setNewContactName('');
      setNewContactPhone('+258 ');
      setNewContactEmail('');
      setNewContactOrg('');
      await loadContacts();
    } catch (err: any) {
      showToast(err.message || 'Erro ao criar contacto no Google.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  const filtered = contacts.filter(c => 
    c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.organization.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.phone.includes(searchQuery)
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="w-full max-w-2xl bg-white dark:bg-[#101b2f] rounded-3xl shadow-2xl border border-slate-200 dark:border-white/10 overflow-hidden flex flex-col max-h-[88vh]"
      >
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-slate-100 dark:border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-500/10 text-[#246bfd] flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-[#121b2e] dark:text-white">
                Google Contacts & Fornecedores
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Sincronização com o Google People API & Cloud SQL PostgreSQL
              </p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/5 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        {!isAuthenticated ? (
          <div className="p-8 sm:p-12 text-center flex flex-col items-center justify-center space-y-4">
            <div className="w-16 h-16 rounded-3xl bg-blue-50 dark:bg-blue-900/30 text-[#246bfd] flex items-center justify-center shadow-lg shadow-blue-500/15">
              <Users className="w-8 h-8" />
            </div>
            <div className="max-w-md space-y-2">
              <h3 className="text-base font-bold text-[#121b2e] dark:text-white">
                Ligar ao Google Contacts
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Importe os seus fornecedores, distribuidores e parceiros diretamente da sua conta Google ou sincronize novos contactos com permissão do utilizador.
              </p>
            </div>
            <button
              onClick={handleConnectGoogle}
              disabled={isLoading}
              className="px-6 py-3 rounded-xl bg-[#246bfd] hover:bg-blue-600 text-white font-bold text-xs flex items-center gap-2 shadow-lg shadow-blue-500/30 cursor-pointer active:scale-95 transition-all"
            >
              {isLoading ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <Users className="w-4 h-4" />
              )}
              <span>Autorizar e Sincronizar Google Contacts</span>
            </button>
          </div>
        ) : (
          <div className="flex-1 flex flex-col min-h-0">
            {/* Search and Action Bar */}
            <div className="p-4 border-b border-slate-100 dark:border-white/5 bg-slate-50/50 dark:bg-white/2 flex flex-col sm:flex-row gap-2.5 items-center justify-between">
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                <input
                  type="text"
                  placeholder="Pesquisar contactos..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 bg-white dark:bg-[#14233c] border border-slate-200 dark:border-white/10 rounded-xl text-xs text-[#121b2e] dark:text-white outline-none focus:border-[#246bfd]"
                />
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                <button
                  onClick={loadContacts}
                  disabled={isLoading}
                  className="p-2 rounded-xl border border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/5 text-slate-600 dark:text-slate-300 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  title="Atualizar contactos"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                  <span className="hidden sm:inline">Recarregar</span>
                </button>

                <button
                  onClick={() => setConfirmCreateOpen(true)}
                  className="px-3 py-2 rounded-xl bg-blue-50 dark:bg-blue-900/30 text-[#246bfd] hover:bg-blue-100 dark:hover:bg-blue-900/50 text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Novo Contacto</span>
                </button>

                {selectedContacts.size > 0 && (
                  <button
                    onClick={handleImportSelected}
                    className="px-4 py-2 rounded-xl bg-[#246bfd] hover:bg-blue-600 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-sm"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Importar ({selectedContacts.size})</span>
                  </button>
                )}
              </div>
            </div>

            {/* Contacts List */}
            <div className="flex-1 overflow-y-auto p-4 space-y-2 divide-y divide-slate-100 dark:divide-white/5">
              {filtered.length === 0 ? (
                <div className="text-center py-12 text-slate-400 text-xs">
                  {isLoading ? 'A carregar contactos do Google...' : 'Nenhum contacto encontrado.'}
                </div>
              ) : (
                filtered.map(contact => {
                  const isSelected = selectedContacts.has(contact.resourceName);
                  return (
                    <div 
                      key={contact.resourceName}
                      onClick={() => handleToggleSelect(contact.resourceName)}
                      className={`pt-2.5 pb-2.5 px-3 rounded-2xl flex items-center justify-between cursor-pointer transition-colors ${
                        isSelected 
                          ? 'bg-blue-50/80 dark:bg-blue-950/40 border border-[#246bfd]/30' 
                          : 'hover:bg-slate-50 dark:hover:bg-white/5'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-5 h-5 rounded-md border flex items-center justify-center transition-colors ${
                          isSelected 
                            ? 'bg-[#246bfd] border-[#246bfd] text-white' 
                            : 'border-slate-300 dark:border-slate-600'
                        }`}>
                          {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                        </div>

                        {contact.photoUrl ? (
                          <img 
                            src={contact.photoUrl} 
                            alt={contact.name} 
                            className="w-9 h-9 rounded-full object-cover border border-slate-200 dark:border-white/10" 
                          />
                        ) : (
                          <div className="w-9 h-9 rounded-full bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300 flex items-center justify-center font-bold text-xs">
                            {contact.name.charAt(0).toUpperCase()}
                          </div>
                        )}

                        <div>
                          <div className="text-xs font-bold text-[#121b2e] dark:text-white">
                            {contact.name}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-2 mt-0.5">
                            {contact.organization && (
                              <span className="flex items-center gap-1">
                                <Building2 className="w-3 h-3 text-[#246bfd]" />
                                {contact.organization}
                              </span>
                            )}
                            {contact.phone && (
                              <span className="flex items-center gap-1">
                                <Phone className="w-3 h-3 text-emerald-500" />
                                {contact.phone}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {contact.email && (
                        <div className="hidden sm:flex items-center gap-1 text-[11px] text-slate-400">
                          <Mail className="w-3 h-3" />
                          <span>{contact.email}</span>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="p-4 bg-slate-50 dark:bg-[#0c1422] border-t border-slate-100 dark:border-white/5 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Cloud SQL & People API Ativos</span>
          </div>
          <button 
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/5 font-semibold cursor-pointer"
          >
            Fechar
          </button>
        </div>
      </motion.div>

      {/* Confirmation Dialog for Creating Contact in Google Account (Workspace Safety Requirement) */}
      <AnimatePresence>
        {confirmCreateOpen && (
          <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-md bg-white dark:bg-[#121f35] rounded-3xl p-6 shadow-2xl border border-slate-200 dark:border-white/10 space-y-4"
            >
              <div className="flex items-center gap-2.5 text-[#121b2e] dark:text-white font-bold text-base border-b border-slate-100 dark:border-white/10 pb-3">
                <AlertCircle className="w-5 h-5 text-[#246bfd]" />
                <span>Confirmar Criação no Google Contacts</span>
              </div>

              <p className="text-xs text-slate-500 dark:text-slate-300 leading-relaxed">
                Está prestes a adicionar este fornecedor ou contacto diretamente à sua conta oficial Google Contacts. Deseja prosseguir com a gravação?
              </p>

              <div className="space-y-2.5">
                <div>
                  <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400">Nome do Fornecedor / Pessoa</label>
                  <input
                    type="text"
                    value={newContactName}
                    onChange={(e) => setNewContactName(e.target.value)}
                    placeholder="Ex: Peixaria Central Lda"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-black/20 border border-slate-200 dark:border-white/10 rounded-xl text-xs text-[#121b2e] dark:text-white"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400">Telefone</label>
                    <input
                      type="text"
                      value={newContactPhone}
                      onChange={(e) => setNewContactPhone(e.target.value)}
                      placeholder="+258 84 000 0000"
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-black/20 border border-slate-200 dark:border-white/10 rounded-xl text-xs text-[#121b2e] dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400">Organização</label>
                    <input
                      type="text"
                      value={newContactOrg}
                      onChange={(e) => setNewContactOrg(e.target.value)}
                      placeholder="Fornecedores Maputo"
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-black/20 border border-slate-200 dark:border-white/10 rounded-xl text-xs text-[#121b2e] dark:text-white"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400">E-mail</label>
                  <input
                    type="email"
                    value={newContactEmail}
                    onChange={(e) => setNewContactEmail(e.target.value)}
                    placeholder="fornecedor@maputo.mz"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-black/20 border border-slate-200 dark:border-white/10 rounded-xl text-xs text-[#121b2e] dark:text-white"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-white/10">
                <button
                  type="button"
                  onClick={() => setConfirmCreateOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-500 hover:bg-slate-100 dark:hover:bg-white/5 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={!newContactName.trim()}
                  onClick={handleExecuteCreateContact}
                  className="px-4 py-2 rounded-xl bg-[#246bfd] hover:bg-blue-600 disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
                >
                  Confirmar e Criar
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
