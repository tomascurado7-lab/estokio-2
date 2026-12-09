import React, { useRef, useState } from 'react';
import {
  Sparkles,
  Upload,
  Link2,
  Image as ImageIcon,
  X,
  Check,
  AlertTriangle,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { DEFAULT_RESTAURANT_ID } from '../../firebase/firestoreService';
import {
  compressImageForStorage,
  validateExternalImageUrl,
} from '../../utils/imageCompression';
import {
  AIProductImageModal,
  AIProductImageContext,
} from './AIProductImageModal';

export interface ProductImageSelection {
  imageUrl: string;
  imageSource: 'ai' | 'upload' | 'url' | 'default';
  imageIllustrative: boolean;
}

interface ProductImageSectionProps {
  imageUrl: string;
  imageSource?: 'ai' | 'upload' | 'url' | 'default';
  imageIllustrative?: boolean;
  onChangeImage: (selection: ProductImageSelection) => void;
  productContext: Omit<AIProductImageContext, 'existingImageUrl'>;
  onUpdateDetails?: (details: {
    brand?: string;
    variant?: string;
    sizeWeight?: string;
    description?: string;
  }) => void;
  compact?: boolean;
}

export const ProductImageSection: React.FC<ProductImageSectionProps> = ({
  imageUrl,
  imageSource = 'default',
  imageIllustrative = false,
  onChangeImage,
  productContext,
  onUpdateDetails,
  compact = false,
}) => {
  const { userEmail, showToast } = useApp();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [urlInputOpen, setUrlInputOpen] = useState(false);
  const [urlDraft, setUrlDraft] = useState('');
  const [urlError, setUrlError] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [previewFailed, setPreviewFailed] = useState(false);

  const handleOpenAIModal = () => {
    if (!productContext.productName.trim()) {
      showToast('Introduza primeiro o nome do produto para gerar a imagem com IA.', 'warning');
      return;
    }
    setAiModalOpen(true);
  };

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showToast('Selecione um ficheiro de imagem válido (PNG, JPG ou WebP).', 'error');
      return;
    }

    setIsUploading(true);
    setPreviewFailed(false);
    try {
      const compressed = await compressImageForStorage(file, 1024, 0.82);

      const uploadRes = await fetch('/api/media/product-images', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-email': userEmail || '',
        },
        body: JSON.stringify({
          dataUrl: compressed.dataUrl,
          restaurantId: DEFAULT_RESTAURANT_ID,
          ownerId: userEmail || 'owner-default',
          productId: productContext.productId || 'upload',
        }),
      });

      const data = await uploadRes.json().catch(() => ({}));
      const persistedUrl = uploadRes.ok && data?.imageUrl ? data.imageUrl : compressed.dataUrl;

      onChangeImage({
        imageUrl: persistedUrl,
        imageSource: 'upload',
        imageIllustrative: false,
      });
      setUrlInputOpen(false);
      showToast('Imagem carregada e otimizada com sucesso!', 'success');
    } catch (err: any) {
      showToast(err?.message || 'Não foi possível carregar a imagem selecionada.', 'error');
    } finally {
      setIsUploading(false);
    }
  };

  const handleApplyUrl = () => {
    const check = validateExternalImageUrl(urlDraft);
    if (!check.valid) {
      setUrlError(check.error || 'URL inválido.');
      return;
    }
    setUrlError('');
    setPreviewFailed(false);
    onChangeImage({
      imageUrl: check.normalizedUrl,
      imageSource: 'url',
      imageIllustrative: false,
    });
    setUrlInputOpen(false);
    setUrlDraft('');
    showToast('Imagem externa aplicada ao produto.', 'success');
  };

  const handleClearImage = () => {
    setPreviewFailed(false);
    onChangeImage({
      imageUrl: '',
      imageSource: 'default',
      imageIllustrative: false,
    });
  };

  const sourceLabel =
    imageSource === 'ai'
      ? 'Gerada com IA'
      : imageSource === 'upload'
      ? 'Carregada'
      : imageSource === 'url'
      ? 'URL externa'
      : null;

  return (
    <div
      className={`rounded-2xl border border-[#dce8fc] dark:border-white/10 bg-[#F7FAFF]/80 dark:bg-white/[0.03] ${
        compact ? 'p-3.5 space-y-3' : 'p-4 space-y-3.5'
      }`}
    >
      {/* Hidden device file picker */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={handleFileSelected}
        className="hidden"
      />

      {/* Section Title */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <span className="text-xs font-bold text-[#10234F] dark:text-white block">
            Imagem do Produto
          </span>
          <span className="text-[11px] text-[#71809A] dark:text-[#8ea3bf]">
            Gere uma fotografia profissional por IA, carregue do dispositivo ou cole um URL
          </span>
        </div>
        {sourceLabel && imageUrl && (
          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-[#EAF3FF] dark:bg-blue-500/15 text-[#2563EB] dark:text-[#60a5fa] shrink-0">
            {sourceLabel}
          </span>
        )}
      </div>

      {/* Preview + 3 Options Layout */}
      <div className={`flex ${compact ? 'flex-col gap-3' : 'flex-col sm:flex-row gap-3.5'}`}>
        {/* Live Image Preview */}
        <div
          className={`relative rounded-xl bg-white dark:bg-[#101b2f] border border-[#dce8fc] dark:border-white/10 overflow-hidden flex items-center justify-center shrink-0 ${
            compact ? 'w-full h-36' : 'w-full sm:w-28 h-28'
          }`}
        >
          {imageUrl && !previewFailed ? (
            <>
              <img
                src={imageUrl}
                alt={productContext.productName || 'Pré-visualização do produto'}
                onError={() => setPreviewFailed(true)}
                className="w-full h-full object-contain bg-white"
              />
              <button
                type="button"
                onClick={handleClearImage}
                title="Remover imagem"
                aria-label="Remover imagem"
                className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-slate-900/70 hover:bg-slate-900 text-white grid place-items-center cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center text-center px-2 text-[#71809A] dark:text-[#8ea3bf]">
              <ImageIcon className="w-6 h-6 opacity-60 mb-1" />
              <span className="text-[10px] font-medium leading-tight">
                {previewFailed ? 'Erro ao carregar imagem' : 'Sem imagem'}
              </span>
            </div>
          )}
        </div>

        {/* Three Options: 1. Gerar com IA (Highlighted), 2. Carregar imagem, 3. Inserir URL */}
        <div className="flex-1 space-y-2">
          {/* Option 1: Featured AI Generator Button */}
          <button
            type="button"
            onClick={handleOpenAIModal}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1d4ed8] text-white shadow-sm shadow-blue-600/25 transition-all flex items-center justify-between gap-2.5 cursor-pointer group"
          >
            <div className="flex items-center gap-2.5 min-w-0 text-left">
              <div className="w-8 h-8 rounded-lg bg-white/15 grid place-items-center shrink-0">
                <Sparkles className="w-4 h-4 text-white" />
              </div>
              <div className="min-w-0">
                <span className="block text-xs font-bold leading-tight">
                  Gerar com IA
                </span>
                <span className="block text-[10px] text-blue-100 truncate">
                  {imageUrl
                    ? 'Criar nova fotografia de estúdio'
                    : 'Fotografia realista automática do produto'}
                </span>
              </div>
            </div>
            <span className="text-[11px] font-bold bg-white/15 px-2 py-1 rounded-lg whitespace-nowrap shrink-0">
              Abrir
            </span>
          </button>

          {/* Options 2 & 3: Carregar imagem + Inserir URL */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={isUploading}
              onClick={() => fileInputRef.current?.click()}
              className="px-3 py-2 rounded-xl border border-[#dce8fc] dark:border-white/10 bg-white dark:bg-[#101b2f] hover:border-[#2563EB]/50 text-[#10234F] dark:text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              {isUploading ? (
                <>
                  <span className="w-3.5 h-3.5 border-2 border-[#2563EB] border-t-transparent rounded-full animate-spin" />
                  <span>A otimizar...</span>
                </>
              ) : (
                <>
                  <Upload className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#60a5fa]" />
                  <span>Carregar imagem</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setUrlInputOpen((prev) => !prev);
                setUrlError('');
              }}
              className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                urlInputOpen
                  ? 'border-[#2563EB] bg-[#EAF3FF] dark:bg-blue-500/15 text-[#2563EB] dark:text-[#60a5fa]'
                  : 'border-[#dce8fc] dark:border-white/10 bg-white dark:bg-[#101b2f] hover:border-[#2563EB]/50 text-[#10234F] dark:text-white'
              }`}
            >
              <Link2 className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#60a5fa]" />
              <span>Inserir URL</span>
            </button>
          </div>
        </div>
      </div>

      {/* Inline External URL Panel */}
      {urlInputOpen && (
        <div className="pt-1 space-y-1.5">
          <div className="flex gap-2">
            <input
              type="url"
              value={urlDraft}
              onChange={(e) => {
                setUrlDraft(e.target.value);
                if (urlError) setUrlError('');
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleApplyUrl();
                }
              }}
              placeholder="https://exemplo.com/imagem-do-produto.jpg"
              className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-white dark:bg-[#101b2f] border border-slate-200 dark:border-white/15 text-xs text-[#121b2e] dark:text-white outline-none focus:border-[#2563EB]"
            />
            <button
              type="button"
              onClick={handleApplyUrl}
              className="px-3.5 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1d4ed8] text-white text-xs font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              Aplicar
            </button>
          </div>
          {urlError && (
            <p className="text-[11px] text-rose-600 dark:text-rose-400">{urlError}</p>
          )}
        </div>
      )}

      {/* Illustrative image notice if approved from AI with brand cue */}
      {imageUrl && imageIllustrative && (
        <div className="px-3 py-2 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-700/40 flex items-center gap-2 text-[11px] text-amber-900 dark:text-amber-200">
          <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
          <span>Imagem ilustrativa gerada por IA (verifique correspondência com a embalagem real).</span>
        </div>
      )}

      {/* AI Generation Modal (On-Demand Only) */}
      <AIProductImageModal
        isOpen={aiModalOpen}
        onClose={() => setAiModalOpen(false)}
        context={{
          ...productContext,
          existingImageUrl: imageUrl || undefined,
        }}
        onAcceptImage={({ imageUrl: acceptedUrl, isIllustrative: illustrative, details }) => {
          setPreviewFailed(false);
          onChangeImage({
            imageUrl: acceptedUrl,
            imageSource: 'ai',
            imageIllustrative: illustrative,
          });
          if (details && onUpdateDetails) {
            onUpdateDetails(details);
          }
        }}
        onFallbackUpload={() => fileInputRef.current?.click()}
        onFallbackUrl={() => setUrlInputOpen(true)}
      />
    </div>
  );
};
