import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  FileText, 
  X, 
  ExternalLink, 
  Check, 
  RefreshCw, 
  Clock, 
  Download, 
  Plus, 
  AlertCircle,
  FileCheck2,
  Sparkles
} from 'lucide-react';
import { 
  createGoogleDocReport, 
  signInWithWorkspace, 
  hasWorkspaceAccess,
  CreatedGoogleDoc 
} from '../../services/googleWorkspace';
import { useApp } from '../../context/AppContext';

interface GoogleDocsModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultTitle?: string;
  defaultContent?: string;
}

export const GoogleDocsModal: React.FC<GoogleDocsModalProps> = ({
  isOpen,
  onClose,
  defaultTitle = 'ESTOKIO - Relatório Operacional & Auditoria',
  defaultContent = '',
}) => {
  const { showToast, triggerConfetti } = useApp();
  const [isAuthenticated, setIsAuthenticated] = useState(hasWorkspaceAccess());
  const [docTitle, setDocTitle] = useState(defaultTitle);
  const [docContent, setDocContent] = useState(defaultContent);
  const [isExporting, setIsExporting] = useState(false);
  const [createdDoc, setCreatedDoc] = useState<CreatedGoogleDoc | null>(null);

  // Confirmation dialog state for creating Google Doc (Workspace Safety Requirement)
  const [confirmOpen, setConfirmOpen] = useState(false);

  // Cloud SQL recent documents
  const [savedDocs, setSavedDocs] = useState<any[]>([]);
  const [isLoadingDocs, setIsLoadingDocs] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setDocTitle(defaultTitle);
      setDocContent(defaultContent);
      setCreatedDoc(null);
      setIsAuthenticated(hasWorkspaceAccess());
      loadSavedDocuments();
    }
  }, [isOpen, defaultTitle, defaultContent]);

  const loadSavedDocuments = async () => {
    setIsLoadingDocs(true);
    try {
      const res = await fetch('/api/cloudsql/documents');
      if (res.ok) {
        const data = await res.json();
        setSavedDocs(Array.isArray(data) ? data : []);
      }
    } catch (e) {
      // Ignored if unauthenticated
    } finally {
      setIsLoadingDocs(false);
    }
  };

  const handleConnect = async () => {
    setIsExporting(true);
    try {
      await signInWithWorkspace();
      setIsAuthenticated(true);
      showToast('Autenticado com sucesso no Google Docs!', 'success');
    } catch (err: any) {
      showToast('Falha na autenticação do Google Docs.', 'error');
    } finally {
      setIsExporting(false);
    }
  };

  const handleRequestExport = (e: React.FormEvent) => {
    e.preventDefault();
    if (!docTitle.trim()) return;
    setConfirmOpen(true);
  };

  const handleConfirmCreate = async () => {
    setConfirmOpen(false);
    setIsExporting(true);
    try {
      const result = await createGoogleDocReport(docTitle, docContent);
      setCreatedDoc(result);
      triggerConfetti();
      showToast('Documento criado no Google Docs com sucesso!', 'success');
      loadSavedDocuments();
    } catch (err: any) {
      console.error('Error creating Google Doc:', err);
      showToast(err.message || 'Erro ao exportar documento para Google Docs.', 'error');
    } finally {
      setIsExporting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="w-full max-w-xl bg-white dark:bg-[#101b2f] rounded-3xl shadow-2xl border border-slate-200 dark:border-white/10 overflow-hidden flex flex-col max-h-[90vh]"
      >
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-slate-100 dark:border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-500/10 text-[#246bfd] flex items-center justify-center">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-[#121b2e] dark:text-white">
                Google Docs Hub
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Geração e auditoria de documentos oficiais no Google Drive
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
        <div className="p-5 sm:p-6 space-y-5 overflow-y-auto flex-1">
          {!isAuthenticated ? (
            <div className="p-6 text-center space-y-3 bg-slate-50 dark:bg-white/2 rounded-2xl border border-slate-200 dark:border-white/10">
              <div className="w-12 h-12 rounded-2xl bg-blue-500/10 text-[#246bfd] mx-auto flex items-center justify-center">
                <FileText className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-bold text-[#121b2e] dark:text-white">
                Ligar ao Google Docs & Drive
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
                Permita a criação e formatação direta de relatórios executivos, auditorias de contagem e ordens de fornecedor no Google Docs com a sua conta autorizada.
              </p>
              <button
                onClick={handleConnect}
                disabled={isExporting}
                className="px-5 py-2.5 rounded-xl bg-[#246bfd] hover:bg-blue-600 text-white font-bold text-xs inline-flex items-center gap-2 cursor-pointer shadow-md shadow-blue-500/25"
              >
                {isExporting ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                <span>Ligar Google Docs</span>
              </button>
            </div>
          ) : (
            <form onSubmit={handleRequestExport} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#121b2e] dark:text-white mb-1">
                  Título do Documento
                </label>
                <input
                  type="text"
                  value={docTitle}
                  onChange={(e) => setDocTitle(e.target.value)}
                  placeholder="Ex: ESTOKIO - Relatório Operacional Semanal"
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-black/20 border border-slate-200 dark:border-white/10 rounded-xl text-xs text-[#121b2e] dark:text-white font-semibold outline-none focus:border-[#246bfd]"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#121b2e] dark:text-white mb-1">
                  Conteúdo e Resumo a Exportar
                </label>
                <textarea
                  rows={6}
                  value={docContent}
                  onChange={(e) => setDocContent(e.target.value)}
                  placeholder="Conteúdo a ser inserido no documento..."
                  className="w-full p-3.5 bg-slate-50 dark:bg-black/20 border border-slate-200 dark:border-white/10 rounded-xl text-xs font-mono text-[#121b2e] dark:text-slate-200 outline-none focus:border-[#246bfd] leading-relaxed resize-none"
                />
              </div>

              {createdDoc ? (
                <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-300 dark:border-emerald-800/40 space-y-2">
                  <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 font-bold text-xs">
                    <FileCheck2 className="w-4 h-4" />
                    <span>Documento criado com sucesso no Google Docs!</span>
                  </div>
                  <a
                    href={createdDoc.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm"
                  >
                    <span>Abrir no Google Docs</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              ) : (
                <button
                  type="submit"
                  disabled={isExporting}
                  className="w-full py-3 rounded-xl bg-[#246bfd] hover:bg-blue-600 disabled:opacity-60 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-blue-500/25 cursor-pointer active:scale-98 transition-all"
                >
                  {isExporting ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>A criar documento no Google Docs...</span>
                    </>
                  ) : (
                    <>
                      <Download className="w-4 h-4" />
                      <span>Exportar para Google Docs Agora</span>
                    </>
                  )}
                </button>
              )}
            </form>
          )}

          {/* Recent Synced Documents in Cloud SQL */}
          {savedDocs.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-white/5">
              <div className="flex items-center justify-between text-xs font-bold text-[#121b2e] dark:text-white">
                <span>Histórico em Cloud SQL PostgreSQL</span>
                <span className="text-[11px] text-slate-400 font-normal">{savedDocs.length} ficheiro(s)</span>
              </div>
              <div className="space-y-1.5 max-h-36 overflow-y-auto">
                {savedDocs.map((d: any) => (
                  <div 
                    key={d.id}
                    className="p-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 flex items-center justify-between"
                  >
                    <div className="flex items-center gap-2 truncate pr-2">
                      <FileText className="w-3.5 h-3.5 text-[#246bfd] flex-shrink-0" />
                      <span className="text-xs font-semibold text-[#121b2e] dark:text-white truncate">
                        {d.title}
                      </span>
                    </div>
                    {d.url && (
                      <a
                        href={d.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[11px] text-[#246bfd] hover:underline flex items-center gap-1 font-semibold flex-shrink-0"
                      >
                        <span>Abrir</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 dark:bg-[#0c1422] border-t border-slate-100 dark:border-white/5 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Google Docs API & Cloud SQL Conectados</span>
          </div>
          <button 
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/5 font-semibold cursor-pointer"
          >
            Fechar
          </button>
        </div>
      </motion.div>

      {/* Confirmation Dialog for Creating Google Doc (Workspace Safety Requirement) */}
      <AnimatePresence>
        {confirmOpen && (
          <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-md bg-white dark:bg-[#121f35] rounded-3xl p-6 shadow-2xl border border-slate-200 dark:border-white/10 space-y-4"
            >
              <div className="flex items-center gap-2.5 text-[#121b2e] dark:text-white font-bold text-base border-b border-slate-100 dark:border-white/10 pb-3">
                <AlertCircle className="w-5 h-5 text-[#246bfd]" />
                <span>Confirmar Criação no Google Docs</span>
              </div>

              <p className="text-xs text-slate-500 dark:text-slate-300 leading-relaxed">
                Está prestes a criar um novo documento oficial no seu Google Drive com o título <strong>"{docTitle}"</strong> e registar a referência no Cloud SQL. Deseja prosseguir?
              </p>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-white/10">
                <button
                  type="button"
                  onClick={() => setConfirmOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-500 hover:bg-slate-100 dark:hover:bg-white/5 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleConfirmCreate}
                  className="px-4 py-2 rounded-xl bg-[#246bfd] hover:bg-blue-600 text-white text-xs font-bold cursor-pointer"
                >
                  Confirmar e Criar Documento
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
