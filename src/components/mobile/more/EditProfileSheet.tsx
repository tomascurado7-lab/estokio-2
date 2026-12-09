import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useSettings } from '../../../hooks/useSettings';
import { X, Camera, Upload, Check } from 'lucide-react';

interface EditProfileSheetProps {
  isOpen: boolean;
  onClose: () => void;
  showToast: (msg: string, type?: 'success' | 'info' | 'warning' | 'error') => void;
}

export const EditProfileSheet: React.FC<EditProfileSheetProps> = ({ isOpen, onClose, showToast }) => {
  const { profile, updateProfile } = useSettings();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(profile.name);
  const [role, setRole] = useState(profile.role);
  const [email, setEmail] = useState(profile.email);
  const [avatarUrl, setAvatarUrl] = useState(profile.avatarUrl);

  const sampleAvatars = [
    'https://lh3.googleusercontent.com/aida-public/AB6AXuD2-Fu1-Mau2_DmmkxeL-ODN8mR_ENuHq5YmcI1Mz_WpRTn606iGT-AFQcgPeEDHtx_r8HMi1oF9Cidmede3hqhuYONOE8g9iUTEvKBaHdPkICqin_CVKjw1q26oWLVzhe8GxNhLSM1gMEgABFReoRUnUsXy2H0lxK8_YXekS4Bo3yVY42D9p_5ZgR4XljYhs29CoJsmYHZney0oXIaKJCdshb7SoVRzrWMNHOA7RwP',
    'https://images.unsplash.com/photo-1577219491135-ce391730fb2c?w=200&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&auto=format&fit=crop'
  ];

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      showToast('A imagem deve ter menos de 5MB.', 'warning');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      if (typeof event.target?.result === 'string') {
        setAvatarUrl(event.target.result);
        showToast('Foto carregada do dispositivo!', 'success');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({
      name,
      role,
      email,
      avatarUrl
    });
    showToast('Perfil executivo atualizado com sucesso!', 'success');
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
          />

          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 280 }}
            className="relative w-full max-w-md bg-white dark:bg-[#121f35] rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl z-10 text-[#121b2e] dark:text-white"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-white/10">
              <h3 className="text-base font-bold">Editar Perfil Executivo</h3>
              <button onClick={onClose} className="p-1 rounded-full text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-4 space-y-4">
              {/* Photo preview and file upload */}
              <div className="flex items-center gap-4 p-3 bg-slate-50 dark:bg-white/5 rounded-2xl border border-slate-100 dark:border-white/5">
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="relative group cursor-pointer shrink-0"
                  title="Clique para carregar a sua própria foto"
                >
                  <img
                    src={avatarUrl}
                    alt={name}
                    className="w-16 h-16 rounded-2xl object-cover ring-2 ring-[#246bfd]/40 group-hover:opacity-80 transition-opacity"
                  />
                  <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-[#246bfd] text-white flex items-center justify-center shadow-md">
                    <Camera className="w-3.5 h-3.5" />
                  </div>
                </div>

                <div className="space-y-1.5 flex-1 min-w-0">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#4d5f7b] dark:text-[#8ea3bf] block">
                    Foto de Perfil
                  </span>
                  
                  {/* Real File Input */}
                  <input
                    type="file"
                    ref={fileInputRef}
                    accept="image/*"
                    onChange={handleFileUpload}
                    className="hidden"
                  />

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-3 py-1.5 rounded-xl bg-[#246bfd] hover:bg-[#1a5adb] text-white text-xs font-bold flex items-center gap-1.5 shadow-sm active:scale-95 transition-all cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Carregar do Dispositivo</span>
                  </button>

                  <div className="flex items-center gap-1.5 pt-1">
                    <span className="text-[10px] text-slate-400 mr-1">Predefinidos:</span>
                    {sampleAvatars.map((url, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setAvatarUrl(url)}
                        className={`w-6 h-6 rounded-md overflow-hidden border transition-all cursor-pointer ${
                          avatarUrl === url ? 'border-[#246bfd] scale-110 shadow-xs' : 'border-transparent opacity-50 hover:opacity-100'
                        }`}
                      >
                        <img src={url} alt={`Avatar ${i}`} className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#4d5f7b] dark:text-[#8ea3bf] uppercase mb-1">
                  Nome do Chef / Utilizador
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-white/5 rounded-xl border border-slate-200 dark:border-white/10 text-xs focus:outline-none focus:border-[#246bfd]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#4d5f7b] dark:text-[#8ea3bf] uppercase mb-1">
                  Cargo / Título
                </label>
                <input
                  type="text"
                  required
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-white/5 rounded-xl border border-slate-200 dark:border-white/10 text-xs focus:outline-none focus:border-[#246bfd]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#4d5f7b] dark:text-[#8ea3bf] uppercase mb-1">
                  Email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-white/5 rounded-xl border border-slate-200 dark:border-white/10 text-xs focus:outline-none focus:border-[#246bfd]"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-500 hover:bg-slate-100 dark:hover:bg-white/5 transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-[#246bfd] text-white text-xs font-bold hover:bg-[#0052d6] active:scale-95 transition-all shadow-md cursor-pointer"
                >
                  Guardar Perfil
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
