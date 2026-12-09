import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Supplier, SupplierCatalogItem } from '../../../types';
import { useSuppliers } from '../../../hooks/useSuppliers';
import { 
  ArrowLeft, 
  Search, 
  Plus, 
  Store, 
  Phone, 
  MessageCircle, 
  Clock, 
  MapPin, 
  Trash2, 
  Edit3, 
  Check, 
  X,
  ChevronDown,
  ChevronUp,
  Tag,
  Users
} from 'lucide-react';
import { GoogleContactsModal } from '../../common/GoogleContactsModal';
import { GoogleContact } from '../../../services/googleWorkspace';

interface SuppliersSubScreenProps {
  onBack: () => void;
  showToast: (msg: string, type?: 'success' | 'info' | 'warning' | 'error') => void;
  embedded?: boolean;
}

export const SuppliersSubScreen: React.FC<SuppliersSubScreenProps> = ({ onBack, showToast, embedded = false }) => {
  const { suppliers, addSupplier, updateSupplier, deleteSupplier, toggleSupplierStatus } = useSuppliers();
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedSupplierId, setExpandedSupplierId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [googleContactsOpen, setGoogleContactsOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);

  // Form states
  const [formName, setFormName] = useState('');
  const [formContact, setFormContact] = useState('');
  const [formPhone, setFormPhone] = useState('+258 ');
  const [formWhatsapp, setFormWhatsapp] = useState('258');
  const [formLeadTime, setFormLeadTime] = useState('1');
  const [formCategory, setFormCategory] = useState('');
  const [formAddress, setFormAddress] = useState('Maputo');

  const filteredSuppliers = suppliers.filter(s => {
    const term = searchTerm.toLowerCase();
    const matchesName = s.name.toLowerCase().includes(term);
    const matchesCat = s.category.toLowerCase().includes(term);
    const matchesItem = s.catalog?.some(c => c.name.toLowerCase().includes(term));
    return matchesName || matchesCat || matchesItem;
  });

  const totalCatalogItems = suppliers.reduce((acc, s) => acc + (s.catalog?.length || s.itemsCount || 0), 0);

  const openAddModal = () => {
    setEditingSupplier(null);
    setFormName('');
    setFormContact('');
    setFormPhone('+258 84 ');
    setFormWhatsapp('25884');
    setFormLeadTime('1');
    setFormCategory('Frescos & Legumes');
    setFormAddress('Maputo Central');
    setModalOpen(true);
  };

  const openEditModal = (sup: Supplier) => {
    setEditingSupplier(sup);
    setFormName(sup.name);
    setFormContact(sup.contactPerson);
    setFormPhone(sup.phone);
    setFormWhatsapp(sup.whatsapp);
    setFormLeadTime(String(sup.leadTimeDays));
    setFormCategory(sup.category);
    setFormAddress(sup.address);
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) return;

    if (editingSupplier) {
      updateSupplier(editingSupplier.id, {
        name: formName,
        contactPerson: formContact,
        phone: formPhone,
        whatsapp: formWhatsapp.replace(/\D/g, ''),
        leadTimeDays: parseInt(formLeadTime, 10) || 1,
        category: formCategory,
        address: formAddress
      });
      showToast(`Fornecedor "${formName}" atualizado com sucesso!`, 'success');
    } else {
      addSupplier({
        name: formName,
        contactPerson: formContact,
        phone: formPhone,
        whatsapp: formWhatsapp.replace(/\D/g, ''),
        leadTimeDays: parseInt(formLeadTime, 10) || 1,
        category: formCategory,
        itemsCount: 5,
        active: true,
        address: formAddress,
        catalog: [
          { id: `c-${Date.now()}-1`, name: 'Item Padrão 1', unit: 'kg', price: 250 },
          { id: `c-${Date.now()}-2`, name: 'Item Padrão 2', unit: 'un', price: 450 }
        ]
      });
      showToast(`Novo fornecedor "${formName}" adicionado ao catálogo!`, 'success');
    }

    setModalOpen(false);
  };

  const handleDelete = (id: string, name: string) => {
    deleteSupplier(id);
    showToast(`Fornecedor "${name}" removido.`, 'info');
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
            <h2 className="text-base sm:text-lg font-bold leading-tight">Fornecedores &amp; Catálogo</h2>
            <p className="text-xs text-[#4d5f7b] dark:text-[#8ea3bf] tabular-nums mt-0.5">
              {suppliers.length} fornecedores ativos · {totalCatalogItems} itens negociados
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setGoogleContactsOpen(true)}
              className="px-3 py-2 rounded-xl bg-blue-50 dark:bg-blue-900/30 text-[#246bfd] hover:bg-blue-100 dark:hover:bg-blue-900/50 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer border border-blue-200 dark:border-blue-800/40 whitespace-nowrap"
            >
              <Users className="w-4 h-4" />
              <span>Google Contacts</span>
            </button>
            <button
              onClick={openAddModal}
              className="px-3.5 py-2 rounded-xl bg-[#246bfd] text-white text-xs font-bold flex items-center gap-1.5 hover:bg-[#0052d6] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Novo Fornecedor</span>
            </button>
          </div>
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
              <h1 className="text-base font-bold leading-tight">Fornecedores &amp; Catálogo</h1>
              <p className="text-[11px] text-[#4d5f7b] dark:text-[#8ea3bf]">
                {suppliers.length} fornecedores ativos • {totalCatalogItems} itens
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setGoogleContactsOpen(true)}
              className="px-2.5 py-1.5 rounded-xl bg-blue-50 dark:bg-blue-900/30 text-[#246bfd] hover:bg-blue-100 dark:hover:bg-blue-900/50 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer border border-blue-200 dark:border-blue-800/40"
              title="Importar de Google Contacts"
            >
              <Users className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Google Contacts</span>
            </button>

            <button
              onClick={openAddModal}
              className="px-3 py-1.5 rounded-xl bg-[#246bfd] text-white text-xs font-bold flex items-center gap-1 shadow-sm hover:bg-[#0052d6] active:scale-95 transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Novo</span>
            </button>
          </div>
        </header>
      )}

      <main className={embedded ? 'space-y-4 w-full' : 'p-4 space-y-3.5 max-w-lg mx-auto'}>
        {/* Search Bar */}
        <div className="relative">
          <Search className="w-4 h-4 text-[#8ea3bf] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Pesquisar fornecedor ou produto..."
            className="w-full pl-9 pr-4 py-2.5 bg-white dark:bg-[#121f35] rounded-xl text-xs border border-[#E7ECF3] dark:border-white/10 focus:outline-none focus:border-[#246bfd] transition-all placeholder:text-[#8ea3bf]"
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Suppliers List */}
        <div className={embedded ? 'grid grid-cols-1 md:grid-cols-2 gap-4 items-start' : 'space-y-3'}>
          {filteredSuppliers.map((sup) => {
            const isExpanded = expandedSupplierId === sup.id;
            return (
              <motion.div
                key={sup.id}
                layout
                className="bg-white dark:bg-[#121f35] rounded-2xl border border-[#E7ECF3] dark:border-white/10 p-4 shadow-sm transition-all"
              >
                {/* Header Row */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-[#246bfd]/10 text-[#246bfd] dark:bg-[#246bfd]/20 dark:text-[#508aff] flex items-center justify-center font-bold text-sm">
                      <Store className="w-6 h-6" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-bold">{sup.name}</h3>
                        <span className={`w-2 h-2 rounded-full ${sup.active ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                      </div>
                      <p className="text-[11px] text-[#4d5f7b] dark:text-[#8ea3bf] flex items-center gap-1 mt-0.5">
                        <span className="font-medium text-[#121b2e] dark:text-slate-200">{sup.contactPerson}</span>
                        <span>•</span>
                        <span>{sup.category}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => openEditModal(sup)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-[#246bfd] hover:bg-slate-100 dark:hover:bg-white/5 transition-colors"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(sup.id, sup.name)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/20 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Details Strip */}
                <div className="mt-3 pt-3 border-t border-slate-100 dark:border-white/5 grid grid-cols-2 gap-2 text-xs text-[#555e68] dark:text-[#8ea3bf]">
                  <div className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#246bfd]" />
                    <span>Prazo: {sup.leadTimeDays} {sup.leadTimeDays === 1 ? 'dia útil' : 'dias úteis'}</span>
                  </div>
                  <div className="flex items-center gap-1.5 truncate">
                    <MapPin className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                    <span className="truncate">{sup.address}</span>
                  </div>
                </div>

                {/* Direct Action Buttons */}
                <div className="mt-3 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <a
                      href={`https://wa.me/${sup.whatsapp}?text=Ol%C3%A1%20${encodeURIComponent(sup.contactPerson)}%2C%20contacto%20do%20Restaurante%20Central%20(ESTOKIO).`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300 text-xs font-semibold hover:bg-emerald-100 transition-colors"
                    >
                      <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
                      <span>WhatsApp</span>
                    </a>
                    <a
                      href={`tel:${sup.phone}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-white/5 text-slate-700 dark:text-slate-200 text-xs font-medium hover:bg-slate-200 transition-colors"
                    >
                      <Phone className="w-3.5 h-3.5 text-slate-500" />
                      <span>Ligar</span>
                    </a>
                  </div>

                  <button
                    onClick={() => setExpandedSupplierId(isExpanded ? null : sup.id)}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#246bfd] hover:underline"
                  >
                    <span>{sup.catalog?.length || 0} itens</span>
                    {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                  </button>
                </div>

                {/* Expandable Catalog Sub-List */}
                <AnimatePresence>
                  {isExpanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden mt-3 pt-3 border-t border-slate-100 dark:border-white/5 space-y-2"
                    >
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[#4d5f7b] dark:text-[#8ea3bf]">
                        Catálogo de Preços Negociados (MT)
                      </span>
                      <div className="space-y-1.5">
                        {sup.catalog && sup.catalog.length > 0 ? (
                          sup.catalog.map(item => (
                            <div
                              key={item.id}
                              className="flex items-center justify-between p-2 rounded-xl bg-slate-50 dark:bg-white/5 text-xs"
                            >
                              <div className="flex items-center gap-2">
                                <Tag className="w-3.5 h-3.5 text-[#246bfd]" />
                                <span className="font-medium">{item.name}</span>
                              </div>
                              <span className="font-bold text-[#246bfd] dark:text-[#508aff]">
                                {item.price.toLocaleString('pt-MZ')} MT / {item.unit}
                              </span>
                            </div>
                          ))
                        ) : (
                          <p className="text-xs text-slate-400 italic">Sem itens configurados no catálogo.</p>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </div>
      </main>

      {/* Add / Edit Supplier Modal */}
      <AnimatePresence>
        {modalOpen && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setModalOpen(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 280 }}
              className="relative w-full max-w-md bg-white dark:bg-[#121f35] rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl z-10 max-h-[85vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-white/10">
                <h3 className="text-base font-bold">
                  {editingSupplier ? 'Editar Fornecedor' : 'Novo Fornecedor'}
                </h3>
                <button
                  onClick={() => setModalOpen(false)}
                  className="p-1 rounded-full text-slate-400 hover:text-slate-600"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSave} className="mt-4 space-y-3">
                <div>
                  <label className="block text-[11px] font-bold text-[#4d5f7b] dark:text-[#8ea3bf] uppercase mb-1">
                    Nome da Empresa
                  </label>
                  <input
                    type="text"
                    required
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="ex.: Distribuidora Silva"
                    className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-white/5 rounded-xl border border-slate-200 dark:border-white/10 text-xs focus:outline-none focus:border-[#246bfd]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-bold text-[#4d5f7b] dark:text-[#8ea3bf] uppercase mb-1">
                      Pessoa de Contacto
                    </label>
                    <input
                      type="text"
                      value={formContact}
                      onChange={(e) => setFormContact(e.target.value)}
                      placeholder="ex.: Carlos Silva"
                      className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-white/5 rounded-xl border border-slate-200 dark:border-white/10 text-xs focus:outline-none focus:border-[#246bfd]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[#4d5f7b] dark:text-[#8ea3bf] uppercase mb-1">
                      Prazo Entrega (Dias)
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="15"
                      value={formLeadTime}
                      onChange={(e) => setFormLeadTime(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-white/5 rounded-xl border border-slate-200 dark:border-white/10 text-xs focus:outline-none focus:border-[#246bfd]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-bold text-[#4d5f7b] dark:text-[#8ea3bf] uppercase mb-1">
                      Telefone
                    </label>
                    <input
                      type="text"
                      value={formPhone}
                      onChange={(e) => setFormPhone(e.target.value)}
                      placeholder="+258 84 000 0000"
                      className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-white/5 rounded-xl border border-slate-200 dark:border-white/10 text-xs focus:outline-none focus:border-[#246bfd]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[#4d5f7b] dark:text-[#8ea3bf] uppercase mb-1">
                      WhatsApp (DDI+Número)
                    </label>
                    <input
                      type="text"
                      value={formWhatsapp}
                      onChange={(e) => setFormWhatsapp(e.target.value)}
                      placeholder="258840000000"
                      className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-white/5 rounded-xl border border-slate-200 dark:border-white/10 text-xs focus:outline-none focus:border-[#246bfd]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#4d5f7b] dark:text-[#8ea3bf] uppercase mb-1">
                    Categoria de Produtos
                  </label>
                  <input
                    type="text"
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    placeholder="ex.: Carnes &amp; Congelados"
                    className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-white/5 rounded-xl border border-slate-200 dark:border-white/10 text-xs focus:outline-none focus:border-[#246bfd]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#4d5f7b] dark:text-[#8ea3bf] uppercase mb-1">
                    Endereço em Maputo / Matola
                  </label>
                  <input
                    type="text"
                    value={formAddress}
                    onChange={(e) => setFormAddress(e.target.value)}
                    placeholder="ex.: Av. das Indústrias, Maputo"
                    className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-white/5 rounded-xl border border-slate-200 dark:border-white/10 text-xs focus:outline-none focus:border-[#246bfd]"
                  />
                </div>

                <div className="pt-2 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-500 hover:bg-slate-100 transition-colors cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl bg-[#246bfd] text-white text-xs font-bold hover:bg-[#0052d6] active:scale-95 transition-all cursor-pointer shadow-md"
                  >
                    {editingSupplier ? 'Guardar Alterações' : 'Adicionar Fornecedor'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Google Contacts Modal */}
      <GoogleContactsModal
        isOpen={googleContactsOpen}
        onClose={() => setGoogleContactsOpen(false)}
        onImportContact={(contact) => {
          addSupplier({
            name: contact.organization || contact.name,
            contactPerson: contact.name,
            phone: contact.phone || '+258 84 000 0000',
            whatsapp: (contact.phone || '258840000000').replace(/\D/g, ''),
            leadTimeDays: 1,
            category: 'Geral & Distribuição',
            address: 'Maputo',
            itemsCount: 0,
            active: true,
            catalog: []
          });
          showToast(`Fornecedor "${contact.organization || contact.name}" importado do Google Contacts!`, 'success');
        }}
      />
    </motion.div>
  );
};
