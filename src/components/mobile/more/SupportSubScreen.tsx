import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ArrowLeft, 
  MessageCircle, 
  Search, 
  HelpCircle, 
  ChevronDown, 
  ChevronUp, 
  BookOpen, 
  Phone, 
  FileText 
} from 'lucide-react';

interface SupportSubScreenProps {
  onBack: () => void;
  showToast: (msg: string, type?: 'success' | 'info' | 'warning' | 'error') => void;
  embedded?: boolean;
}

interface FAQItem {
  id: string;
  question: string;
  answer: string;
  category: string;
}

const FAQ_LIST: FAQItem[] = [
  {
    id: 'faq-1',
    question: 'Como efetuar a conferência de receção de mercadorias?',
    answer: 'Aceda ao módulo de Receção ou através da notificação na página inicial. Marque os produtos conferidos, ajuste a quantidade real recebida se houver quebras e clique em "Confirmar receção". O stock é atualizado automaticamente no sistema e o valor é registado no livro-razão.',
    category: 'Receção'
  },
  {
    id: 'faq-2',
    question: 'Como funciona o cálculo da meta de desperdício (<3,0%)?',
    answer: 'O ESTOKIO compara o custo total dos registos de quebra do dia com o valor do consumo faturado no POS Central. Caso o desperdício ultrapasse 3,0%, o indicador do painel inicial passa a vermelho e emite um alerta operacional de prevenção.',
    category: 'Desperdício'
  },
  {
    id: 'faq-3',
    question: 'O que fazer quando há divergência entre a contagem física e o sistema?',
    answer: 'No ecrã "Histórico de Auditorias", prima o botão "Ajustar stock com um toque". O sistema iguala automaticamente as quantidades de inventário à contagem física registada pela equipa, salvando o motivo da divergência.',
    category: 'Auditorias'
  },
  {
    id: 'faq-4',
    question: 'Como são sincronizados os dados com o POS Central?',
    answer: 'A sincronização ocorre em segundo plano a cada 5 minutos. Pode forçar uma atualização instantânea entrando em "Integrações & POS" e clicando em "Sincronizar agora".',
    category: 'POS'
  },
  {
    id: 'faq-5',
    question: 'O que acontece quando ativei as Notificações de Stock Crítico?',
    answer: 'Sempre que qualquer ingrediente desce abaixo do stock mínimo definido, um alerta visual é enviado diretamente para o sino de notificações e para o WhatsApp configurado.',
    category: 'Alertas'
  }
];

export const SupportSubScreen: React.FC<SupportSubScreenProps> = ({ onBack, showToast, embedded = false }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [openFaqId, setOpenFaqId] = useState<string | null>('faq-1');

  const filteredFaqs = FAQ_LIST.filter(f =>
    f.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
    f.answer.toLowerCase().includes(searchQuery.toLowerCase()) ||
    f.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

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
        <div className="bg-white dark:bg-[#101b2f] rounded-2xl p-4 sm:p-5 border border-[#E7ECF3] dark:border-white/10">
          <h2 className="text-base sm:text-lg font-bold leading-tight">Ajuda &amp; Suporte Técnico</h2>
          <p className="text-xs text-[#4d5f7b] dark:text-[#8ea3bf] mt-0.5">
            Linha de apoio dedicada e base de conhecimento operacional
          </p>
        </div>
      ) : (
        <header className="sticky top-0 z-30 bg-white/95 dark:bg-[#101b2f]/95 backdrop-blur-md px-4 py-3.5 shadow-sm border-b border-[#E7ECF3] dark:border-white/10 flex items-center gap-3">
          <button
            onClick={onBack}
            className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-white/10 flex items-center justify-center text-[#121b2e] dark:text-white hover:bg-slate-200 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-base font-bold leading-tight">Ajuda &amp; Suporte Técnico</h1>
            <p className="text-[11px] text-[#4d5f7b] dark:text-[#8ea3bf]">
              Linha de apoio dedicada a restaurantes em Moçambique
            </p>
          </div>
        </header>
      )}

      <main className={embedded ? 'space-y-4 w-full' : 'p-4 space-y-4 max-w-lg mx-auto'}>
        {/* WhatsApp Direct Line Hero Card */}
        <div className="bg-gradient-to-br from-emerald-600 to-teal-700 rounded-2xl p-4 text-white shadow-md space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center">
              <MessageCircle className="w-6 h-6 text-white" />
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-200">
                Linha Direta de Suporte
              </span>
              <h3 className="text-base font-bold">Apoio Técnico via WhatsApp</h3>
              <p className="text-xs text-emerald-100">Disponível de Seg. a Dom. das 07:00 às 23:00</p>
            </div>
          </div>

          <a
            href="https://wa.me/258840000000?text=Ol%C3%A1%20Suporte%20ESTOKIO%2C%20fala%20o%20Chef%20Rafael%20do%20Restaurante%20Central%20em%20Maputo.%20Preciso%20de%20assist%C3%AAncia."
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-2.5 rounded-xl bg-white text-emerald-800 text-xs font-bold shadow-md hover:bg-emerald-50 active:scale-98 transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <MessageCircle className="w-4 h-4 fill-emerald-800" />
            <span>Falar com o Suporte (+258 84 000 0000)</span>
          </a>
        </div>

        {/* Search FAQ */}
        <div className="relative">
          <Search className="w-4 h-4 text-[#8ea3bf] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Pesquisar dúvidas na base de conhecimento..."
            className="w-full pl-9 pr-4 py-2.5 bg-white dark:bg-[#121f35] rounded-xl text-xs border border-[#E7ECF3] dark:border-white/10 focus:outline-none focus:border-[#246bfd] transition-all placeholder:text-[#8ea3bf]"
          />
        </div>

        {/* FAQ Accordion */}
        <div className="space-y-2">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#4d5f7b] dark:text-[#8ea3bf]">
              Perguntas Frequentes (FAQ)
            </h3>
            <span className="text-[11px] text-[#4d5f7b] dark:text-[#8ea3bf]">
              {filteredFaqs.length} artigos
            </span>
          </div>

          <div className="space-y-2">
            {filteredFaqs.map(faq => {
              const isOpen = openFaqId === faq.id;
              return (
                <div
                  key={faq.id}
                  className="bg-white dark:bg-[#121f35] rounded-2xl border border-[#E7ECF3] dark:border-white/10 overflow-hidden shadow-sm transition-all"
                >
                  <button
                    onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                    className="w-full p-3.5 text-left flex items-center justify-between gap-2 hover:bg-slate-50 dark:hover:bg-white/5 transition-colors cursor-pointer"
                  >
                    <span className="text-xs font-bold leading-snug">
                      {faq.question}
                    </span>
                    <span className="text-[#246bfd] shrink-0">
                      {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </span>
                  </button>

                  <AnimatePresence>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden px-3.5 pb-3.5 text-xs text-[#555e68] dark:text-[#8ea3bf] leading-relaxed border-t border-slate-100 dark:border-white/5 pt-2"
                      >
                        <p>{faq.answer}</p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </main>
    </motion.div>
  );
};
