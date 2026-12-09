import { useState, useEffect, useCallback, useMemo } from 'react';
import { useApp, MobileScreen } from '../context/AppContext';

export interface CommandItem {
  id: string;
  title: string;
  subtitle?: string;
  category: 'Navegação' | 'Ações Rápidas' | 'Produtos' | 'Operações';
  icon: string;
  badge?: string;
  action: () => void;
}

export function useCommandPalette() {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const {
    products,
    setMobileScreen,
    setDesktopView,
    setActiveQuickModal,
    setSelectedProduct,
  } = useApp();

  // Listen to keyboard shortcuts: Ctrl/Cmd+K, /, Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const activeTag = document.activeElement?.tagName.toLowerCase();
      const isInput = activeTag === 'input' || activeTag === 'textarea' || (document.activeElement as HTMLElement)?.isContentEditable;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsOpen((prev) => !prev);
      } else if (e.key === '/' && !isInput) {
        e.preventDefault();
        setIsOpen(true);
      } else if (e.key === 'Escape' && isOpen) {
        e.preventDefault();
        setIsOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  const allCommands: CommandItem[] = useMemo(() => {
    const commands: CommandItem[] = [
      // Navigation
      {
        id: 'nav-dashboard',
        title: 'Painel Geral (Dashboard)',
        subtitle: 'Visão executiva e KPIs de stock',
        category: 'Navegação',
        icon: 'dashboard',
        action: () => {
          setMobileScreen('home');
          setDesktopView('dashboard');
        },
      },
      {
        id: 'nav-inventory',
        title: 'Inventário de Produtos',
        subtitle: 'Gerir 52 produtos em Cozinha, Bar e Armazém',
        category: 'Navegação',
        icon: 'inventory_2',
        action: () => {
          setMobileScreen('stock');
          setDesktopView('inventory');
        },
      },
      {
        id: 'nav-reception',
        title: 'Receção de Mercadorias',
        subtitle: 'Conferência de guias e fornecedores',
        category: 'Navegação',
        icon: 'local_shipping',
        action: () => {
          setMobileScreen('reception');
          setDesktopView('receptions');
        },
      },
      {
        id: 'nav-count',
        title: 'Contar Stock & Auditoria',
        subtitle: 'Auditoria passo-a-passo e recontagens',
        category: 'Navegação',
        icon: 'checklist_rtl',
        action: () => {
          setMobileScreen('count_stock');
        },
      },
      {
        id: 'nav-waste',
        title: 'Quebras & Desperdício',
        subtitle: 'Registo de perdas diárias em MT',
        category: 'Navegação',
        icon: 'delete_outline',
        action: () => {
          setMobileScreen('waste');
          setDesktopView('waste');
        },
      },
      {
        id: 'nav-tasks',
        title: 'Tarefas Operacionais',
        subtitle: 'Quadro Kanban e checklist do turno',
        category: 'Navegação',
        icon: 'checklist',
        action: () => {
          setMobileScreen('tasks');
          setDesktopView('tasks');
        },
      },
      {
        id: 'nav-reports',
        title: 'Relatórios & Análise',
        subtitle: 'Evolução de stock e exportação PDF/CSV',
        category: 'Navegação',
        icon: 'analytics',
        action: () => {
          setMobileScreen('reports');
          setDesktopView('reports');
        },
      },
      {
        id: 'nav-more',
        title: 'Mais & Definições',
        subtitle: 'Equipa, Fornecedores e Perfil',
        category: 'Navegação',
        icon: 'settings',
        action: () => {
          setMobileScreen('more');
          setDesktopView('settings');
        },
      },

      // Quick Actions
      {
        id: 'action-new-product',
        title: 'Adicionar Novo Produto',
        subtitle: 'Registar artigo no catálogo com preço e stock mínimo',
        category: 'Ações Rápidas',
        icon: 'add_circle',
        action: () => setActiveQuickModal('novo_produto'),
      },
      {
        id: 'action-count-quick',
        title: 'Iniciar Contagem de Stock',
        subtitle: 'Auditar produtos da Cozinha ou Bar',
        category: 'Ações Rápidas',
        icon: 'checklist_rtl',
        action: () => setMobileScreen('count_stock'),
      },
      {
        id: 'action-register-waste',
        title: 'Registar Quebra / Desperdício',
        subtitle: 'Inserir perda com foto e motivo',
        category: 'Ações Rápidas',
        icon: 'delete_sweep',
        action: () => setMobileScreen('waste'),
      },
      {
        id: 'action-receive-delivery',
        title: 'Receber Carga / Fornecedor',
        subtitle: 'Conferir produtos de entrega agendada',
        category: 'Ações Rápidas',
        icon: 'local_shipping',
        action: () => setMobileScreen('reception'),
      },
      {
        id: 'nav-admin-panel',
        title: 'Painel de Administração Total',
        subtitle: 'Controlar bancos de dados (SQL + Firestore), produtos, fornecedores e permissões',
        category: 'Operações',
        icon: 'admin_panel_settings',
        badge: 'Admin',
        action: () => {
          setDesktopView('admin');
          setMobileScreen('admin');
        },
      },
    ];

    // Top Critical and High Value Products in index
    products.forEach((p) => {
      commands.push({
        id: `prod-${p.id}`,
        title: p.name,
        subtitle: `Stock: ${p.currentStock} ${p.unit} • ${p.category} • ${p.pricePerUnit} MT`,
        category: 'Produtos',
        icon: 'inventory',
        badge: p.status === 'critico' ? 'Crítico' : p.status === 'atencao' ? 'Atenção' : 'Normal',
        action: () => {
          setSelectedProduct(p);
          setMobileScreen('product_detail');
        },
      });
    });

    return commands;
  }, [products, setMobileScreen, setDesktopView, setActiveQuickModal, setSelectedProduct]);

  const filteredCommands = useMemo(() => {
    if (!query.trim()) return allCommands.slice(0, 16);
    const lower = query.toLowerCase();
    return allCommands.filter(
      (c) =>
        c.title.toLowerCase().includes(lower) ||
        (c.subtitle && c.subtitle.toLowerCase().includes(lower)) ||
        c.category.toLowerCase().includes(lower)
    );
  }, [query, allCommands]);

  const openPalette = useCallback(() => setIsOpen(true), []);
  const closePalette = useCallback(() => {
    setIsOpen(false);
    setQuery('');
  }, []);

  return {
    isOpen,
    openPalette,
    closePalette,
    query,
    setQuery,
    filteredCommands,
  };
}
