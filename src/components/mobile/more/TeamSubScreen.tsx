import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { TeamMember } from '../../../types';
import { useTeam } from '../../../hooks/useTeam';
import { 
  ArrowLeft, 
  UserPlus, 
  Shield, 
  Check, 
  X, 
  Mail, 
  Phone, 
  ChevronDown, 
  ChevronUp, 
  Trash2 
} from 'lucide-react';

interface TeamSubScreenProps {
  onBack: () => void;
  showToast: (msg: string, type?: 'success' | 'info' | 'warning' | 'error') => void;
  embedded?: boolean;
}

export const TeamSubScreen: React.FC<TeamSubScreenProps> = ({ onBack, showToast, embedded = false }) => {
  const { team, addMember, removeMember, togglePermission } = useTeam();
  const [expandedMemberId, setExpandedMemberId] = useState<string | null>(team[0]?.id || null);
  const [inviteModalOpen, setInviteModalOpen] = useState(false);

  // Invite Form
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('+258 84 ');
  const [role, setRole] = useState<TeamMember['role']>('Cozinheiro');

  const handleInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;

    addMember({
      name,
      email,
      phone,
      role,
      avatarUrl: `https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop`,
      status: 'convidado',
      permissions: {
        stock: { view: true, edit: role !== 'Barista', approve: false },
        receptions: { view: true, edit: true, approve: role === 'Chef Executivo' || role === 'Gerente' },
        waste: { view: true, edit: true, approve: false },
        reports: { view: role === 'Gerente' || role === 'Chef Executivo', edit: false, approve: false }
      }
    });

    showToast(`Convite enviado para ${name} (${email})!`, 'success');
    setName('');
    setEmail('');
    setInviteModalOpen(false);
  };

  const handleRemove = (id: string, memberName: string) => {
    removeMember(id);
    showToast(`Membro "${memberName}" removido da equipa.`, 'info');
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={{ duration: 0.2 }}
      className={embedded ? 'w-full text-[#121b2e] dark:text-white space-y-4' : 'min-h-screen bg-[#F0F3F8] dark:bg-[#070d18] pb-28 text-[#121b2e] dark:text-white'}
    >
      {/* Top Header */}
      {embedded ? (
        <div className="bg-white dark:bg-[#101b2f] rounded-2xl p-4 sm:p-5 border border-[#E7ECF3] dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-bold leading-tight">Equipa &amp; Permissões</h2>
            <p className="text-xs text-[#4d5f7b] dark:text-[#8ea3bf] mt-0.5 tabular-nums">
              {team.length} membros ativos no Restaurante Central
            </p>
          </div>
          <button
            onClick={() => setInviteModalOpen(true)}
            className="px-3.5 py-2 rounded-xl bg-[#246bfd] text-white text-xs font-bold flex items-center gap-1.5 hover:bg-[#0052d6] transition-colors cursor-pointer whitespace-nowrap"
          >
            <UserPlus className="w-4 h-4" />
            <span>Convidar Membro</span>
          </button>
        </div>
      ) : (
        <header className="sticky top-0 z-30 bg-white/95 dark:bg-[#101b2f]/95 backdrop-blur-md px-4 py-3.5 shadow-sm border-b border-[#E7ECF3] dark:border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={onBack}
              className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-white/10 flex items-center justify-center text-[#121b2e] dark:text-white hover:bg-slate-200 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-base font-bold leading-tight">Equipa &amp; Permissões</h1>
              <p className="text-[11px] text-[#4d5f7b] dark:text-[#8ea3bf]">
                {team.length} membros ativos no Restaurante Central
              </p>
            </div>
          </div>

          <button
            onClick={() => setInviteModalOpen(true)}
            className="px-3 py-1.5 rounded-xl bg-[#246bfd] text-white text-xs font-bold flex items-center gap-1 shadow-sm hover:bg-[#0052d6] active:scale-95 transition-all cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>Convidar</span>
          </button>
        </header>
      )}

      <main className={embedded ? 'grid grid-cols-1 md:grid-cols-2 gap-4 items-start w-full' : 'p-4 space-y-3 max-w-lg mx-auto'}>
        {team.map((member) => {
          const isExpanded = expandedMemberId === member.id;
          const isOwner = member.role === 'Chef Executivo';

          return (
            <motion.div
              key={member.id}
              layout
              className="bg-white dark:bg-[#121f35] rounded-2xl border border-[#E7ECF3] dark:border-white/10 p-4 shadow-sm space-y-3"
            >
              {/* Member Card Header */}
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <img
                    src={member.avatarUrl}
                    alt={member.name}
                    className="w-12 h-12 rounded-xl object-cover ring-2 ring-[#246bfd]/20"
                  />
                  <div>
                    <div className="flex items-center gap-1.5">
                      <h3 className="text-sm font-bold">{member.name}</h3>
                      {member.status === 'convidado' && (
                        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-700 dark:bg-amber-950/40">
                          Pendente
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-medium text-[#246bfd] dark:text-[#508aff] mt-0.5">
                      {member.role}
                    </p>
                    <p className="text-[11px] text-[#4d5f7b] dark:text-[#8ea3bf]">
                      {member.email}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  {!isOwner && (
                    <button
                      onClick={() => handleRemove(member.id, member.name)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    onClick={() => setExpandedMemberId(isExpanded ? null : member.id)}
                    className="p-1.5 rounded-lg text-[#246bfd] hover:bg-slate-50 dark:hover:bg-white/5 transition-colors cursor-pointer"
                  >
                    {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              {/* Permissions Matrix */}
              <AnimatePresence>
                {isExpanded && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden pt-3 border-t border-slate-100 dark:border-white/5 space-y-2.5"
                  >
                    <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#4d5f7b] dark:text-[#8ea3bf]">
                      <span>Matriz de Acessos</span>
                      <div className="flex items-center gap-4 pr-1">
                        <span>Ver</span>
                        <span>Editar</span>
                        <span>Aprovar</span>
                      </div>
                    </div>

                    {(['stock', 'receptions', 'waste', 'reports'] as const).map(modKey => {
                      const modLabels = {
                        stock: 'Inventário & Stock',
                        receptions: 'Receção Fornecedores',
                        waste: 'Quebras & Perdas',
                        reports: 'Relatórios & Custos'
                      };
                      const perms = member.permissions[modKey];

                      return (
                        <div
                          key={modKey}
                          className="flex items-center justify-between p-2 rounded-xl bg-slate-50 dark:bg-white/5 text-xs"
                        >
                          <span className="font-semibold">{modLabels[modKey]}</span>
                          <div className="flex items-center gap-4 pr-2">
                            {/* View */}
                            <button
                              disabled={isOwner}
                              onClick={() => togglePermission(member.id, modKey, 'view')}
                              className={`w-6 h-6 rounded-md flex items-center justify-center transition-colors ${
                                perms.view ? 'bg-[#246bfd] text-white' : 'bg-slate-200 dark:bg-white/10 text-transparent'
                              }`}
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>

                            {/* Edit */}
                            <button
                              disabled={isOwner}
                              onClick={() => togglePermission(member.id, modKey, 'edit')}
                              className={`w-6 h-6 rounded-md flex items-center justify-center transition-colors ${
                                perms.edit ? 'bg-[#246bfd] text-white' : 'bg-slate-200 dark:bg-white/10 text-transparent'
                              }`}
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>

                            {/* Approve */}
                            <button
                              disabled={isOwner}
                              onClick={() => togglePermission(member.id, modKey, 'approve')}
                              className={`w-6 h-6 rounded-md flex items-center justify-center transition-colors ${
                                perms.approve ? 'bg-[#246bfd] text-white' : 'bg-slate-200 dark:bg-white/10 text-transparent'
                              }`}
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          );
        })}
      </main>

      {/* Invite Member Modal */}
      <AnimatePresence>
        {inviteModalOpen && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setInviteModalOpen(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 280 }}
              className="relative w-full max-w-md bg-white dark:bg-[#121f35] rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl z-10"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-white/10">
                <h3 className="text-base font-bold">Convidar Membro da Equipa</h3>
                <button
                  onClick={() => setInviteModalOpen(false)}
                  className="p-1 rounded-full text-slate-400 hover:text-slate-600"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleInvite} className="mt-4 space-y-3">
                <div>
                  <label className="block text-[11px] font-bold text-[#4d5f7b] dark:text-[#8ea3bf] uppercase mb-1">
                    Nome Completo
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="ex.: Tomás Mondlane"
                    className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-white/5 rounded-xl border border-slate-200 dark:border-white/10 text-xs focus:outline-none focus:border-[#246bfd]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#4d5f7b] dark:text-[#8ea3bf] uppercase mb-1">
                    Email Corporativo
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="tomas@restaurantecentral.mz"
                    className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-white/5 rounded-xl border border-slate-200 dark:border-white/10 text-xs focus:outline-none focus:border-[#246bfd]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-bold text-[#4d5f7b] dark:text-[#8ea3bf] uppercase mb-1">
                      Telefone
                    </label>
                    <input
                      type="text"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+258 84 000 0000"
                      className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-white/5 rounded-xl border border-slate-200 dark:border-white/10 text-xs focus:outline-none focus:border-[#246bfd]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[#4d5f7b] dark:text-[#8ea3bf] uppercase mb-1">
                      Função / Papel
                    </label>
                    <select
                      value={role}
                      onChange={(e) => setRole(e.target.value as any)}
                      className="w-full px-2.5 py-2.5 bg-slate-50 dark:bg-white/5 rounded-xl border border-slate-200 dark:border-white/10 text-xs focus:outline-none focus:border-[#246bfd]"
                    >
                      <option value="Cozinheiro">Cozinheiro</option>
                      <option value="Barista">Barista</option>
                      <option value="Sub-Chef">Sub-Chef</option>
                      <option value="Gerente">Gerente</option>
                      <option value="Gestor de Compras">Gestor de Compras</option>
                    </select>
                  </div>
                </div>

                <div className="pt-2 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setInviteModalOpen(false)}
                    className="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-500 hover:bg-slate-100 transition-colors"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl bg-[#246bfd] text-white text-xs font-bold hover:bg-[#0052d6] active:scale-95 transition-all shadow-md"
                  >
                    Enviar Convite
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
